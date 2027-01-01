import { keyboardView } from "./keyboard.js";
import { rigView } from "./rig.js";
import { globeView } from "./globe.js";
import { satchel } from "./satchel.js";
import { shades } from "./shades.js";
import { schoolyard, yardStart, walkYard } from "./yard.js";
import { indoors } from "./indoors.js";
import { atmosphere } from "./atmosphere.js";
import { inspection } from "./inspect.js";
import { verb } from "./focus.js";
import { schoolwork, mapleLids } from "./schoolwork.js";
import { schoolDetail, schoolGrain, schoolLight, schoolPower, schoolSurface } from "./light.js";
import { slideViewer } from "./viewer.js";
// The Last Lesson in 3D: drawing, looking, walking, climbing and crawling.
// Adapted from Night Shift's archiveView.js: same software-GPU detection,
// Smooth/Sharp step-down, drag and pointer-lock looking, and touch pad.
import * as T from "../../vendor/three.module.min.js";
import { bindLook } from "../kit/look.js";
import { roomDetail, sharpness } from "../kit/detail.js";
import { loadSet } from "../archiveModel.js";
import { setAnisotropy } from "../kit/craft.js";
import * as W from "./walk.js";
import { NIGHT } from "./case.js";
import { mixScene } from "./sound.js";
import { flagProps } from "./flag.js";
import { props } from "./props.js";

const { clamp } = T.MathUtils;
const $ = (selector) => document.querySelector(selector);
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const ease = W.ease;
const advance = (value, goal, step) => value + clamp((Number(goal) || 0) - value, -step, step);

function mount(scene, parts) {
  function pivot(name, x, y, z) {
    const obj = new T.Group();
    obj.position.set(x, y, z);
    scene.add(obj);
    obj.attach(parts[name]);
    return obj;
  }
  const lids = [];
  for (let k = 0; k < 16; k++) {
    const box = new T.Box3().setFromObject(parts["lid-" + k]);
    lids.push(pivot("lid-" + k, (box.min.x + box.max.x) / 2, box.max.y - 0.006, box.min.z));
  }
  // The globe's equator is tilted with its axis. Find the axis from the top
  // half's vertices: their average lies on it, above the centre.
  const centre = new T.Vector3(3.05, 1.12, -3.05);
  const sum = new T.Vector3();
  let count = 0;
  parts["globe-top"].traverse((o) => {
    if (!o.isMesh) return;
    o.updateWorldMatrix(true, false);
    const a = o.geometry.attributes.position;
    const v = new T.Vector3();
    for (let i = 0; i < a.count; i += 3) {
      sum.add(v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld));
      count++;
    }
  });
  const axis = sum.divideScalar(Math.max(1, count)).sub(centre).normalize();
  if (!(axis.y > 0.5)) axis.set(0, 1, 0);
  const pivots = {
    globeAxis: axis,
    globeCentre: centre,
    lids,
    bookcase: pivot("bookcase", W.HINGE.x, 0, W.HINGE.z),
    globe: pivot("globe-top", 3.05, 1.12, -3.27),
    map: pivot("map", 0, 2.29, -3.44),
    trunk: pivot("trunk-lid", -6.55, 2.12, -3.43),
    board: pivot("floorboard", -6.82, 0.012, -3.25),
    clock: pivot("clock", 0, 3.37, -3.5),
    bell: pivot("bell", 0.6, 1.143, -2.37),
    // Trapdoor and attic hatch hinge on their north edges (classroom.py).
    trapdoor: pivot("trapdoor", (W.TRAP[0] + W.TRAP[1]) / 2, 0.2, -W.TRAP[3]),
    hatch: pivot("hatch", (W.HATCH[0] + W.HATCH[1]) / 2, 3.6, -W.HATCH[3]),
  };
  // The three loose bricks (attic.py), each on its own centre, and where the
  // player lays them down on the planks: two side by side, one across.
  const bricks = [
    ["bricks-loose", 1, -0.0175, [-3.835, 3.919, -2.4], 1.69],
    ["bricks-loose-2", 2, 0.1285, [-3.665, 3.919, -2.36], 1.42],
    ["bricks-loose-3", 3, -0.0175, [-3.752, 4.0255, -2.385], 0.2],
  ].map(([name, course, x, rest, turn]) => {
    parts[name].traverse((o) => {
      if (o.isMesh) o.name = "bricks-loose";
    });
    const home = new T.Vector3(-3.71 + x, 3.86 + course * 0.116 + 0.058, -2.7155);
    const obj = pivot(name, home.x, home.y, home.z);
    return { obj, home, out: home.clone().add(new T.Vector3(0, 0, 0.2)), rest: new T.Vector3(...rest), turn };
  });
  // The dummy's piping is its own piece only so it casts no shadow.
  parts["dress-seams"].traverse((o) => {
    if (o.isMesh) o.name = "dress-form";
  });
  // The folding ladder slides up its own length into the attic when stowed.
  const ladderRun = new T.Vector3(0, 3.62, -1.39).normalize();
  const pose = {
    lids: new Array(16).fill(0),
    drawers: new Array(12).fill(0),
    bookcase: 0,
    globe: 0,
    map: 0,
    trunk: 0,
    board: 0,
    clock: 0,
    teacher: 0,
    lamp: 1,
    bulb: 0,
    cart: 0,
    trapdoor: 0,
    hatch: 0,
    bricks: 0,
    capsule: 0,
  };
  const timing = { bookcase: 1.6, globe: 0.9, map: 0.8, trunk: 0.8, board: 0.6, clock: 0.6, teacher: 0.4, lamp: 0.12, bulb: 0.09, cart: 1.4, trapdoor: 1.1, hatch: 2.2, bricks: 2.4, capsule: .72 };
  let bellTime = 1;
  function ringBell() {
    if (!reduce.matches) bellTime = 0;
  }
  function animate(s, dt) {
    const step = reduce.matches ? 1 : dt;
    let moving = false;
    if (bellTime < 1) {
      // Three strokes 320 ms apart, in step with the ringing sound.
      bellTime = Math.min(1, bellTime + (dt > 1 || reduce.matches ? 1 : dt / 1.04));
      const lift = ease(Math.min(1, bellTime * 6, (1 - bellTime) * 4));
      pivots.bell.position.y = 1.143 + 0.135 * lift;
      pivots.bell.rotation.z = lift * 0.44 * Math.cos((bellTime * 1.04 * Math.PI) / 0.32);
      moving = true;
    }
    for (let k = 0; k < 16; k++) {
      const v = advance(pose.lids[k], s.lids.includes(k), step / 0.45);
      moving ||= v !== pose.lids[k];
      pose.lids[k] = v;
      lids[k].rotation.x = -1.25 * ease(v);
    }
    for (let i = 0; i < 12; i++) {
      const v = advance(pose.drawers[i], s.drawers.includes(i), step / 0.35);
      moving ||= v !== pose.drawers[i];
      pose.drawers[i] = v;
      parts["drawer-" + i].position.z = -0.26 * ease(v);
    }
    const goals = {
      bookcase: s.bookcaseOpen,
      globe: s.globeOpen,
      map: s.map,
      trunk: s.trunkOpen,
      board: s.boardUp,
      clock: s.items.includes("photo") || s.clockOpen,
      teacher: s.drawerOpen,
      lamp: s.lamp,
      bulb: s.bulb,
      cart: s.cartMoved,
      trapdoor: s.trapOpen,
      hatch: s.hatchOpen,
      bricks: s.bricksOut,
      capsule: s.capsuleOpen,
    };
    for (const key in timing) {
      const v = advance(pose[key], goals[key], step / timing[key]);
      moving ||= v !== pose[key];
      pose[key] = v;
    }
    pivots.bookcase.rotation.y = W.bookcaseAngle(pose.bookcase);
    pivots.globe.rotation.x = -1.7 * ease(pose.globe);
    pivots.map.scale.y = 0.03 + 0.97 * ease(pose.map);
    parts.map.visible = pose.map > 0.02;
    pivots.trunk.rotation.x = -1.75 * ease(pose.trunk);
    pivots.board.rotation.z = 1.3 * ease(pose.board);
    pivots.clock.rotation.z = 0.75 * ease(pose.clock);
    parts["teacher-drawer"].position.z = -0.26 * ease(pose.teacher);
    // The returns cart rolls east off the trapdoor, books and all.
    parts.cart.position.x = 0.9 * ease(pose.cart);
    parts.padlock.visible = !s.trapOpen;
    pivots.trapdoor.rotation.x = -1.8 * ease(pose.trapdoor);
    // The hatch swings up first, then the ladder slides down.
    pivots.hatch.rotation.x = -1.75 * ease(Math.min(1, pose.hatch * 2));
    const slide = clamp(pose.hatch * 2 - 1, 0, 1);
    parts["attic-ladder"].visible = slide > 0.01;
    parts["attic-ladder"].position.copy(ladderRun).multiplyScalar(2.6 * (1 - ease(slide)));
    // The loose bricks slide out one after another and are laid on the planks.
    bricks.forEach(({ obj, home, out, rest, turn }, i) => {
      const t = clamp((pose.bricks - i * 0.25) / 0.5, 0, 1);
      const draw = ease(clamp(t / 0.45, 0, 1)), lay = ease(clamp((t - 0.42) / 0.58, 0, 1));
      obj.position.lerpVectors(home, out, draw).lerp(rest, lay);
      obj.position.y += 0.05 * Math.sin(Math.PI * lay);
      obj.rotation.y = turn * lay;
    });
    return moving;
  }
  return { pose, pivots, animate, ringBell };
}

export async function createView({ progress, interact, sound, toast, pause, journal, save, minutes, onClimbChange }) {
  const canvas = $("#room");
  const software = (() => {
    const probe = document.createElement("canvas").getContext("webgl2");
    const info = probe?.getExtension("WEBGL_debug_renderer_info");
    const name = info ? probe.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|llvmpipe|software/i.test(name);
  })();
  const renderer = new T.WebGLRenderer({ canvas, antialias: !software, powerPreference: "high-performance" });
  const scene = new T.Scene();
  scene.background = new T.Color(0x0b0d12);
  const camera = new T.PerspectiveCamera(68, innerWidth / innerHeight, 0.02, 30);
  scene.add(camera);
  const gl = renderer.getContext();
  const low = software;
  const anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  setAnisotropy(software ? 1 : anisotropy);
  const model = await loadSet(scene, software, anisotropy, {
    set: "assets/lesson/room.bin",
    textures: { materials: "assets/lesson/materials.webp", thames: "assets/lesson/yard.webp", dawn: "assets/lesson/oculus.webp" },
    probe: "assets/lesson/env",
    customMaterials: Array.from({length:16}, (_,i) => "lid-"+i),
    fineLight: true,
    power: schoolPower,
    lighting: schoolLight,
    surface: schoolSurface,
    grain: schoolGrain,
    detail: schoolDetail,
    uniforms: { bulb: { value: 0 }, morning: { value: 0 }, headlights: { value: 0 }, blinds: { value: new T.Vector3() }, furniture: { value: null } },
    onProgress: progress,
  });
  const { parts, uniforms } = model;
  uniforms.furniture.value = await mapleLids(parts, software ? 1 : anisotropy);
  const { pose, pivots, animate, ringBell } = mount(scene, parts);
  // Live props get simple lights; the baked set lights itself.
  const ambient = new T.HemisphereLight(0xffefd6, 0x5a4a3a, 1.6);
  scene.add(ambient);
  const sun = new T.DirectionalLight(0xffe2b8, 1.3);
  sun.position.set(1, 3, 1);
  scene.add(sun);
  // The flashlight also lights the live props.
  const beam = new T.SpotLight(0xfff0d0, 0, 9, 0.42, 0.5, 1.4);
  beam.position.set(0, -0.05, 0);
  beam.target.position.set(0, -0.05, -1);
  camera.add(beam, beam.target);
  let caseOf = () => null;
  const live = props(scene, parts, pivots, () => caseOf(), uniforms);
  const openBag = satchel(scene);
  const lowerShades = shades(scene, uniforms, live.portrait);
  const flag = flagProps(scene, camera);
  const viewer = slideViewer(scene);
  const openDictionary = schoolwork(scene, pivots);
  const weather = atmosphere(scene, uniforms);

  const ray = new T.Raycaster();
  const keys = new Set();
  const stick = { x: 0, y: 0 };
  const dialog = $("dialog");
  const tuner = roomDetail("last-lesson", { fixed: software });
  let lastSubmit = 0,
    fence,
    small = false,
    // The pixel count changed: resize before the next frame is drawn.
    retune = false,
    previewUntil = 0,
    motionTime = 0;
  let s,
    player,
    enabled = false,
    dirty = true,
    lookInput,
    zoom = false,
    torchOn = false,
    climb = null,
    climbCheck = 0;
  let travel = 0,
    bob = 0,
    eye = 1.475,
    last = 0,
    since = 0,
    walked = 0,
    rungs = 0;
  let yard, outside = false, backToReport;
  // A computer that is short of breath gets stills in the windows instead.
  const inside = low ? null : indoors(renderer, scene, uniforms);
  let vigil = null;
  const active = () => enabled && !vigil && !dialog.open && !document.hidden && (!s.done || outside);
  function settleInput() {
    keys.clear();
    padId = undefined;
    stick.x = stick.y = 0;
    motionTime = performance.now();
    $("#stick").style.setProperty("transform", "");
    zoom = false;
    lookInput?.reset();
    dirty = true;
  }
  function zoomTo(on) {
    zoom = on;
    dirty = true;
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    canvas.style.width = innerWidth + "px";
    canvas.style.height = innerHeight + "px";
    dirty = true;
    scale(small, true);
  }
  function scale(next, force = false) {
    if (next === small && !force) return;
    small = next;
    const pixels = small ? 98400 : low ? 1100000 : tuner.pixels();
    const dpr = sharpness(pixels, innerWidth, innerHeight, low ? 1 : 1.42);
    renderer.setDrawingBufferSize(innerWidth, innerHeight, dpr);
    model.preview(small);
  }
  const eyeTarget = () => player.feet + W.EYE[W.posture(player)];
  function orient() {
    if (vigil) {
      // A slow walk past the desks towards the middle window.
      const k = reduce.matches ? 1 : ease(clamp(vigil.t / vigil.length, 0, 1));
      const mix = T.MathUtils.lerp;
      camera.position.set(mix(-2.5, -1.75, k), 1.52, mix(2.95, 2.5, k));
      camera.rotation.set(mix(0.02, 0.045, k), -mix(0.98, 1.16, k), 0, "YXZ");
      camera.fov = clamp(62 + 30 * (1.05 - camera.aspect), 56, 88);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      return;
    }
    const y = eye + (reduce.matches ? 0 : Math.sin(travel * 8.6) * bob * 0.017);
    camera.position.set(player.x, y, player.z);
    camera.rotation.set(player.pitch, -player.yaw, 0, "YXZ");
    const fov = clamp(67 + 36 * (1.05 - camera.aspect), 65, 93);
    camera.fov = zoom ? fov * 0.57 : fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function apply(state, c) {
    settleInput();
    s = state;
    caseOf = () => c;
    player = { ...W.startPose(), ...(state.player || {}) };
    player.mantle = null;
    s.player = player;
    enabled = !state.done;
    last = performance.now();
    travel = bob = walked = since = 0;
    climb = null;
    openDictionary(c.word);
    live.fillDesks(c);
    live.fillLibrary(c);
    live.placeBooks(c, s.shelved);
    live.fillPartTwo(c);
    animate(state, 4);
    lowerShades(state, 4);
    openBag(state, 4);
    W.clampToWorld(player, pose);
    W.settle(player, 0);
    eye = eyeTarget();
    torchOn = s.torch && s.items.includes("torch");
    uniforms.torch.value = torchOn ? 1 : 0;
    beam.intensity = torchOn ? 7 : 0;
    $("#torch").setAttribute("aria-pressed", String(torchOn));
    $("#crouch").setAttribute("aria-pressed", String(player.crouch));
    hasTorch(s.items.includes("torch"));
    orient();
    dirty = true;
  }
  // First light before the last page: the windows turn, a truck's lights
  // cross the wall, and sleigh bells come up the hill. The player's own
  // place, clock and flashlight are left as they were.
  function watchDawn(tell, done) {
    settleInput();
    if (document.pointerLockElement) document.exitPointerLock();
    resetFocus();
    vigil = { t: 0, length: reduce.matches ? 3.2 : 11, tell, done, from: Math.max(612, Math.min(690, minutes())), cues: new Set(), last: performance.now() };
    beam.intensity = uniforms.torch.value = 0;
    dirty = true;
  }
  function dawnMinute() {
    if (reduce.matches) return NIGHT - 1;
    // Most of the hour goes in the first eight seconds.
    const k = clamp(vigil.t / (vigil.length - 2.2), 0, 1);
    return vigil.from + (NIGHT - 1 - vigil.from) * (k * k * (3 - 2 * k) * 0.35 + k * 0.65);
  }
  function endDawn() {
    if (!vigil) return;
    const { done } = vigil;
    vigil.t = vigil.length;
    vigil = null;
    beam.intensity = torchOn ? 7 : 0;
    uniforms.torch.value = torchOn ? 1 : 0;
    done();
  }
  // Skipping still draws the morning once, so the last page opens over it.
  function skipDawn() {
    if (!vigil) return;
    vigil.t = Math.max(vigil.t, vigil.length - 0.05);
    dirty = true;
  }
  function hasTorch(on) {
    $("#torch").hidden = !on;
  }
  function toggleCrouch() {
    if (player.ladder) return;
    player.crouch = !player.crouch;
    toast("");
    save();
    $("#crouch").setAttribute("aria-pressed", String(player.crouch));
    dirty = true;
  }
  function setTorch(on) {
    if (!s.items.includes("torch")) return;
    s.torch = torchOn = on;
    save();
    uniforms.torch.value = on ? 1 : 0;
    beam.intensity = on ? 7 : 0;
    $("#torch").setAttribute("aria-pressed", String(on));
    sound("torch");
    dirty = true;
  }
  const toggleTorch = () => setTorch(!torchOn);
  function look(dx, dy) {
    clearView();
    if (extra?.look(dx, dy)) return;
    player.yaw += dx * (zoom ? 0.55 : 1);
    player.pitch = clamp(player.pitch - dy * (zoom ? 0.55 : 1), -1.495, 1.41);
    previewUntil = performance.now() + 138;
    dirty = true;
  }
  function pick(x = innerWidth * 0.5, y = innerHeight * 0.5) {
    orient();
    scene.updateMatrixWorld();
    ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), camera);
    ray.far = 4.7;
    if (small) model.preview(false);
    const objects = [];
    scene.traverseVisible((object) => {
      if (object.isMesh && object.name) objects.push(object);
    });
    const hit = ray.intersectObjects(objects, false)[0];
    if (small) model.preview(true);
    if (!hit) return;
    const far = hit.object.name.startsWith("shade-") ? 3.2 : { projection: 3.2, window: 3.2, clock: 2.6, hatch: 3.3, tackle: 2.6 }[hit.object.name] || 2.02;
    return { hit, reachable: hit.distance <= far };
  }
  function examine(x, y) {
    if (!active() || player.mantle) return;
    clearView();
    if (outside) {
      orient();
      return yard.use(camera, x, y);
    }
    orient();
    if (extra?.examine(x, y)) return;
    const result = pick(x, y);
    if (!result) return;
    const { hit, reachable } = result;
    if (!reachable) {
      toast("Move closer to reach it.");
      return;
    }
    interact(hit.object.name, hit.point, { eye: camera.position.y, feet: player.feet, torch: torchOn, posture: W.posture(player), x: player.x, z: player.z });
    dirty = true;
  }
  // Space climbs when there's something to climb, and examines otherwise.
  function target() {
    if (!s || player.ladder || player.mantle) return null;
    const ladder = W.ladderTarget(player, pose);
    if (ladder) return { kind: "ladder", way: ladder.way, id: ladder.id };
    const top = W.mantleTarget(player);
    if (top) return { kind: "mantle", top };
    return null;
  }
  const climbWords = {
    desk: "Climb onto the desk",
    "teacher-desk": "Climb onto Miss Avery’s desk",
    chair: "Climb onto the chair",
    seat: "Climb onto the seat",
    radiator: "Climb onto the radiator",
    bench: "Climb onto the bench",
    table: "Climb onto the table",
    platform: "Step up",
  };
  const ladderWords = {
    loft: ["Climb the ladder", "Climb down the ladder"],
    cellar: ["Climb up to the classroom", "Climb down into the boiler room"],
    attic: ["Climb into the attic", "Climb down to the classroom"],
  };
  function promptFor(t) {
    if (!t) return "";
    if (t.kind === "ladder") return ladderWords[t.id][t.way === "up" ? 0 : 1];
    return climbWords[t.top.name] || "Climb up";
  }
  // The window pole is carried in both hands; it is laid on the floor
  // beside you, running across your view.
  function setDown(quiet = false) {
    if (!s || s.pole !== "held") return false;
    const dx = Math.cos(player.yaw),
      dz = Math.sin(player.yaw);
    s.pole = { x: player.x - dx * 1.1, z: player.z - dz * 1.1, y: player.feet, dx, dz };
    save();
    sound("take");
    if (!quiet) toast("You lay the window pole on the floor.");
    dirty = true;
    return true;
  }
  function doClimb() {
    if (!active()) return;
    const t = target();
    if (!t) return examine();
    clearView();
    if (t.kind === "ladder" && setDown(true)) toast("You lay the window pole down to climb. Your hands are free.");
    if (t.kind === "ladder") {
      player.ladder = { at: t.way === "up" ? 0 : 1, id: t.id };
      player.yaw = 0;
      player.pitch = t.way === "up" ? 0.35 : -0.25;
      W.climbLadder(player, 0);
      sound("climb");
    } else {
      player.mantle = { from: { x: player.x, z: player.z, feet: player.feet }, to: t.top, t: 0 };
      sound("climb");
    }
    dirty = true;
  }
  // Drag, touch and locked mouse look: the shared standard in kit/look.js.
  lookInput = bindLook(canvas, {
    active,
    look,
    tap: (x, y) => examine(x, y),
    end: save,
    button: (e, down) => e.button === 2 && zoomTo(down),
    cancel: () => zoomTo(false),
    refused: () => toast("Drag the view to look around."),
  });
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!active() || e.ctrlKey) return;
      e.preventDefault();
      zoomTo(e.deltaY < 0);
    },
    { passive: false },
  );
  // M: mouse lock on or off. Closing a card brings it back (kit/look.js).
  const capture = () => lookInput.capture();
  const pad = $("#pad");
  let padId;
  function steer(e) {
    if (padId !== e.pointerId) return;
    updateMovement();
    const r = pad.getBoundingClientRect();
    const dx = e.clientX - r.left - r.width * 0.5,
      dy = e.clientY - r.top - r.height * 0.5;
    const reach = 0.36 * r.width,
      dist = Math.max(Math.hypot(dx, dy), reach);
    stick.x = dx / dist;
    stick.y = dy / dist;
    $("#stick").style.transform = "translate(" + stick.x * reach + "px," + stick.y * reach + "px)";
  }
  pad.onpointerdown = (e) => {
    if (!active()) return;
    padId = e.pointerId;
    pad.setPointerCapture(padId);
    steer(e);
  };
  pad.onpointermove = steer;
  pad.onlostpointercapture = pad.onpointercancel = pad.onpointerup = (e) => {
    if (e.pointerId !== padId) return;
    updateMovement();
    padId = undefined;
    stick.x = stick.y = 0;
    $("#stick").style.transform = "";
    save();
  };
  $("#touch-use").onclick = () => examine();
  $("#climb").onclick = doClimb;
  $("#crouch").onclick = toggleCrouch;
  $("#torch").onclick = toggleTorch;
  $("#setdown").onclick = () => setDown();
  const hud = $("#hud");
  let touchButton, lastTap;
  hud.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || !e.target.closest("button")) return;
    touchButton = { button: e.target.closest("button"), id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  hud.addEventListener("pointerup", (e) => {
    if (e.pointerId !== touchButton?.id) return;
    const { x, y, button } = touchButton;
    touchButton = null;
    lastTap = { button, time: performance.now() };
    if (Math.hypot(e.clientX - x, e.clientY - y) < 16) button.click();
  });
  hud.addEventListener(
    "click",
    (e) => {
      if (e.detail && lastTap?.button === e.target.closest("button") && performance.now() - lastTap.time < 600) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    },
    true,
  );
  const actions = {
    KeyC: toggleCrouch,
    KeyF: () => s.items.includes("torch") && toggleTorch(),
    KeyG: () => setDown(),
    KeyE: () => examine(),
    Space: doClimb,
    KeyJ: journal,
    Escape: pause,
    KeyM: capture,
    KeyZ: () => zoomTo(!zoom),
    Home: () => {
      player.pitch = 0;
      zoomTo(false);
    },
  };
  const moveKeys = ["KeyW", "KeyS", "KeyA", "KeyD", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "ShiftLeft", "ShiftRight"];
  window.addEventListener("keydown", (e) => {
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Space" && e.target.tagName === "BUTTON") return;
    if (!outside && !e.repeat && extra?.key(e.code)) return e.preventDefault();
    if (outside) {
      if (["KeyG", "KeyJ", "KeyF"].includes(e.code)) return;
      if (["Space", "Escape"].includes(e.code)) {
        e.preventDefault();
        if (!e.repeat) e.code === "Escape" ? leaveYard() : examine();
        return;
      }
    }
    if (e.code in actions) {
      e.preventDefault();
      if (!e.repeat) actions[e.code]();
    } else if (moveKeys.includes(e.code)) {
      e.preventDefault();
      if (keys.has(e.code)) return;
      updateMovement();
      keys.add(e.code);
    }
  });
  window.addEventListener("keyup", (e) => {
    if (!keys.has(e.code)) return;
    updateMovement();
    keys.delete(e.code);
    save();
  });
  window.addEventListener("blur", settleInput);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    settleInput();
    last = performance.now();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    fence = null;
    dirty = true;
  });
  dialog.addEventListener("close", () => {
    dirty = true;
    canvas.focus({ preventScroll: true });
    // If M had locked the mouse, lock it again once the card is gone, unless
    // another card opens straight away.
    setTimeout(() => lookInput.resume());
  });
  const key = (...codes) => Number(codes.some((code) => keys.has(code)));
  const basics = $("#basics");
  function clearView() {
    if (!basics.classList.contains("fade")) basics.classList.add("fade");
  }
  function updateMovement() {
    const now = performance.now();
    const dt = clamp((now - motionTime) / 1000, 0, 0.2);
    motionTime = now;
    if (!active()) return false;
    const moving = move(dt);
    if (moving) previewUntil = now + 138;
    return moving;
  }
  function move(dt) {
    const side = stick.x + key("KeyD") - key("KeyA");
    const fwd = -stick.y + key("KeyW") - key("KeyS");
    const turn = key("ArrowRight") - key("ArrowLeft");
    const tilt = key("ArrowDown", "PageDown") - key("ArrowUp", "PageUp");
    if (turn || tilt) look(turn * dt * 1.85, tilt * dt * 1.42);
    // A climb onto something: lift, then forward, over a third of a second.
    if (player.mantle) {
      const m = player.mantle;
      m.t = Math.min(1, m.t + dt / (reduce.matches ? 0.05 : 0.42));
      const up = ease(Math.min(1, m.t / 0.6)),
        over = ease(Math.max(0, (m.t - 0.35) / 0.65));
      player.feet = m.from.feet + (m.to.feet - m.from.feet) * up;
      player.x = m.from.x + (m.to.x - m.from.x) * over;
      player.z = m.from.z + (m.to.z - m.from.z) * over;
      if (m.t >= 1) {
        player.mantle = null;
        player.vy = 0;
        save();
      }
      eye = player.feet + W.EYE.stand;
      return true;
    }
    // On the ladder, forward climbs and back goes down.
    if (player.ladder) {
      const rise = fwd * dt * 0.62;
      if (rise) {
        const before = player.ladder.at;
        const out = W.climbLadder(player, rise);
        rungs += Math.abs(rise);
        if (rungs > 0.12) {
          sound("rung");
          rungs = 0;
        }
        if (out) {
          sound("climb");
          save();
        }
        eye = player.feet + W.EYE.stand;
        return before !== player.ladder?.at || !!out;
      }
      return !!(turn || tilt);
    }
    if (outside) player.height = player.crouch ? W.CROUCH : W.STAND;
    const posture = W.posture(player);
    const speed = posture === "crawl" ? 0.55 : posture === "crouch" ? 0.97 : key("ShiftLeft", "ShiftRight") ? 2.6 : 1.55;
    const stride = (speed * dt) / Math.max(1, Math.hypot(side, fwd));
    const sn = Math.sin(player.yaw),
      cs = Math.cos(player.yaw);
    const { x, z } = player;
    const dx = (sn * fwd + cs * side) * stride;
    const dz = (-cs * fwd + sn * side) * stride;
    if (outside) walkYard(player, dx, dz);
    else W.walk(player, dx, dz, pose);
    const falling = !outside && W.settle(player, dt);
    if (player.landed) {
      player.landed = false;
      sound("land");
    }
    const distance = Math.hypot(player.x - x, player.z - z);
    if (distance > 0.001) clearView();
    travel += distance;
    walked += distance;
    if (walked > (posture === "crawl" ? 0.35 : 0.65)) {
      sound(outside && player.feet === 0 ? "snow" : posture === "crawl" ? "crawl" : "foot", player.feet > 0.1);
      walked = 0;
    }
    const goal = eyeTarget();
    const drop = Math.abs(eye - goal) > 1e-4;
    eye = falling ? goal : advance(eye, goal, reduce.matches ? 1 : dt * 2.65);
    bob = advance(bob, distance > 0.001, dt * 5);
    if (distance || drop || bob > 0 || falling) dirty = true;
    return distance > 0.0001 || drop || !!turn || !!tilt || falling;
  }
  // Only cast once the player has settled. The exact same surface and
  // distance rules are used for the hand button, E and the label.
  const focus = $("#focus");
  let refocus = true;
  const resetFocus = () => {
    refocus = true;
    focus.hidden = true;
    $("#reticle").classList.remove("within");
  };
  dialog.addEventListener("close", resetFocus);
  window.addEventListener("resize", resetFocus);
  function updateFocus() {
    const result = outside ? yard.pick(camera) : pick();
    const text = outside ? result?.label || "" : extra?.label() ? "" : result?.reachable ? verb(result.hit.object.name, s) : "";
    $("#reticle").classList.toggle("within", !!text);
    focus.textContent = text;
    focus.hidden = !text;
    refocus = false;
  }
  let shownPrompt = "";
  // Build the exterior only on request and reuse it across outings. The
  // room keeps its lighting, inventory, clock and precise walking pose.
  async function stepOutside(back) {
    if (outside || !s?.done) return;
    yard ??= await schoolyard(low, sound, toast, leaveYard);
    yard.load(s, caseOf());
    backToReport = back;
    settleInput();
    if (document.pointerLockElement) document.exitPointerLock();
    resetFocus();
    clearView();
    toast("");
    showYard(true);
    player = yardStart();
    eye = eyeTarget();
    travel = bob = walked = 0;
    last = performance.now();
    previewUntil = 0;
    orient();
    dialog.close();
    canvas.focus({preventScroll:true});
  }
  function showYard(on) {
    outside = on;
    if (on) {
      enabled = true; // off when a finished game was reopened
      beam.intensity = 0;
      inside?.enter();
    }
    hud.hidden = !on;
    document.body.classList.toggle("outside",on);
    $("#yard-back").hidden = $("#yard-goal").hidden = !on;
    camera.far = on ? 124 : 30;
    renderer.shadowMap.enabled = on;
    // The sun and set stand still. Refresh on each outing for its cargo.
    renderer.shadowMap.autoUpdate = !on;
    renderer.shadowMap.needsUpdate = on;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    $("#crouch").setAttribute("aria-pressed", String(on ? false : s.player.crouch));
    dirty = true;
  }
  function leaveYard() {
    if (!outside) return;
    settleInput();
    if (document.pointerLockElement) document.exitPointerLock();
    resetFocus();
    toast("");
    showYard(false);
    player = s.player;
    eye = eyeTarget();
    travel = bob = walked = 0;
    orient();
    backToReport();
  }
  $("#yard-back").onclick = leaveYard;
  function loop(now) {
    requestAnimationFrame(loop);
    if (!enabled || document.hidden || !s || (s.done && !outside)) return;
    const elapsed = Math.max(0, (now - last) / 1000);
    const dt = Math.min(elapsed, 0.12);
    last = now;
    const paused = dialog.open;
    mixScene(player, dialog.open && dialog.classList.contains("paused"), outside);
    if (vigil) {
      // Wall-clock time, so a slow computer sees the same length of morning.
      vigil.t += Math.min((now - vigil.last) / 1000, 0.5);
      vigil.last = now;
      for (const [at, cue, value] of [[3.4, "bells", 0.35], [6.2, "bells", 1], [6.9, "truck", 1], [9.3, "shovel", 1]])
        if (vigil.t >= at && !vigil.cues.has(at)) {
          vigil.cues.add(at);
          if (!reduce.matches && vigil.t < vigil.length - 0.5) sound(cue, value);
        }
      vigil.tell(vigil.t >= vigil.length - 0.06 ? NIGHT : dawnMinute());
      dirty = true;
    }
    // The clock runs while you're in the room or working on a puzzle, and
    // stops while you read.
    if ((!paused || dialog.classList.contains("ticking")) && !outside && !vigil) {
      since += elapsed;
      if (since > 1) {
        s.elapsed += Math.floor(since);
        since %= 1;
        save();
      }
    }
    // Let a lid finish moving under the document. Walking and the clock
    // remain paused. Render the final rest frame before going idle.
    const shadesMoving = !outside && lowerShades(s, reduce.matches ? 1 : dt);
    const bagMoving = !outside && openBag(s, reduce.matches ? 1 : dt);
    const anim = (!outside && animate(s, dt)) || shadesMoving || bagMoving;
    if (!active() && !anim && !dirty) return;
    const walking = updateMovement() || lookInput.dragging();
    // What Space would climb, checked a few times a second.
    if (!outside && now > climbCheck) {
      climbCheck = now + 150;
      const words = promptFor(target());
      if (words !== shownPrompt) {
        shownPrompt = words;
        onClimbChange(words);
      }
    }
    // The erased question shows in the flashlight’s glancing beam.
    const facingBoard = -Math.cos(player.yaw) < -0.5 && Math.abs(player.pitch) < 0.7;
    const ghost = torchOn && player.z < 1.2 && facingBoard ? 0.85 : 0;
    if (!outside) live.ghostLight(ghost);
    if (!outside && active()) orient();
    const carrying = !outside && active() && !!extra?.step(dt, now);
    const moving = walking || anim || !!player.mantle || carrying;
    hud.classList.toggle("moving", !!(lookInput.dragging() || bob > 0));
    if (paused || moving || dirty) {
      if (!refocus) resetFocus();
    } else if (refocus && now > previewUntil && !player.ladder) updateFocus();
    if (moving) {
      dirty = true;
      previewUntil = performance.now() + 138;
    }
    if (fence) {
      const status = gl.clientWaitSync(fence, 0, 0);
      if (status === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(fence);
      fence = null;
    }
    // The snow keeps falling, so redraw a few times a second even at rest.
    const idle = now - lastSubmit > (low ? 500 : 66);
    if (!dirty && !small && (!idle || (outside && reduce.matches))) return;
    if (small && !dirty && now < previewUntil) return;
    const changed = retune;
    retune = false;
    scale(!!(low && tuner.mode() === "smooth" && now < previewUntil), changed);
    orient();
    if (outside) {
      yard.draw(renderer, camera, now * 0.001, reduce.matches, tuner.pixels() > 1300000 ? inside : null);
    } else {
      uniforms.lamp.value = pose.lamp;
      uniforms.bulb.value = pose.bulb;
      // The live props share the light of the floor you are on.
      const level = camera.position.y < 0 ? 0.24 + 0.86 * pose.bulb : camera.position.y > 3.8 ? 0.16 : 1;
      ambient.intensity = 1.6 * level;
      sun.intensity = 1.3 * level;
      uniforms.seconds.value = reduce.matches ? 0 : now * 0.001;
      const minute = vigil ? dawnMinute() : minutes();
      uniforms.morning.value = T.MathUtils.smoothstep(minute, 612, NIGHT);
      uniforms.headlights.value = reduce.matches ? 0
        : vigil ? clamp((vigil.t - 6.9) / 2.1, 0, 1) % 1
        : minute >= 705 && minute < 708 ? (minute - 705) / 3 : 0;
      live.update(s, pose, reduce.matches ? 0 : now * 0.001, minute);
      flag.update(s);
      viewer(s);
      weather(s);
      renderer.render(scene, camera);
    }
    if (gl.fenceSync) fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    dirty = false;
    // Fewer pixels while walking if the frames come slowly, more if they fly.
    if (tuner.drew(now, walking, gl.drawingBufferWidth * gl.drawingBufferHeight)) retune = true;
    lastSubmit = now;
    if (vigil && vigil.t >= vigil.length) endDawn();
  }
  resize();
  renderer.compile(scene, camera);
  requestAnimationFrame(loop);
  function quality(next) {
    const before = tuner.mode();
    const mode = tuner.mode(next);
    if (mode !== before) {
      scale(false, true);
      dirty = true;
    }
    return mode;
  }
  function books(c) {
    live.placeBooks(c, s.shelved);
    dirty = true;
  }
  function mark() {
    dirty = true;
  }
  // Things carried by hand (kit/things.js) join in here. Room Maker, which
  // opens this same view, leaves it out.
  let extra = null;
  function extend(more) {
    extra = more;
    dirty = true;
  }
  // For tests and screenshots: stand somewhere and look.
  function teleport(x, z, feet = 0, yaw = 0, pitch = 0) {
    Object.assign(player, { x, z, feet, yaw, pitch, ladder: null, mantle: null });
    if (outside) walkYard(player, 0, 0);
    else W.settle(player, 0);
    eye = eyeTarget();
    dirty = true;
  }
  return {
    watchDawn,
    skipDawn,
    stepOutside,
    ringBell,
    keysView: keyboardView(scene.environment),
    rigView: rigView(scene.environment),
    globeView: globeView(scene.environment),
    inspectCup: inspection(live.trophy, scene.environment),
    apply,
    settle: settleInput,
    mark,
    examine,
    capture,
    quality,
    hasTorch,
    setTorch,
    setDown,
    books,
    teleport,
    extend,
    model,
    get player() {
      return player;
    },
    get torch() {
      return torchOn;
    },
    pose,
    parts,
    camera,
    scene,
    renderer,
  };
}
