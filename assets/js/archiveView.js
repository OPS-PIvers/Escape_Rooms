import * as T from "../vendor/three.module.min.js";
import { loadSet } from "./archiveModel.js";
import { safe } from "./archiveProps.js";
import { atmosphere } from "./archiveAtmosphere.js";
import { ease, safeSwing, startPose, swing, walk } from "./archiveWalk.js";
import { riverScene } from "./archiveRiver.js";
import { mixScene } from "./archiveSound.js";
import { rangeBoard } from "./archiveSight.js";
import { curios } from "./archiveCurios.js";

const { clamp, lerp } = T.MathUtils;
const $ = (selector) => document.querySelector(selector);
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
// The model ships each prop in one drawer. A case can move them around.
const home = {
  "desk-0-0": "receipt",
  "desk-0-1": "passes",
  "desk-0-2": "telegram",
  "desk-1-0": "winder",
  "desk-1-1": "spools",
  "desk-1-2": "repair",
};
let contents = { ...home };
function advance(value, goal, step) {
  return value + clamp(Number(goal) - value, -step, step);
}
function mount(scene, parts) {
  function pivot(name, x, y, z) {
    const obj = new T.Group();
    obj.position.set(x, y, z);
    scene.add(obj);
    obj.attach(parts[name]);
    return obj;
  }
  const office = pivot("office-door", 0.618, 0, 3.079);
  const gate = pivot("gate", 0.593, 0, 10.176);
  const hatch = pivot("clock-hatch", 2.465, 0.383, 1.592);
  const bob = pivot("pendulum", 2.408, 1.812, 1.88);
  const hour = pivot("hour", 2.338, 2.26, 1.856);
  const minute = pivot("minute", 2.338, 2.26, 1.856);
  const lid = pivot(
    "trunk-lid",
    -2.006 - 0.215 * Math.cos(0.195),
    0.296,
    1.568 + 0.215 * Math.sin(0.195),
  );
  const hinge = new T.Vector3(Math.sin(0.195), 0, Math.cos(0.195));
  // The baize false floor hinges along the back of the case, below the lid.
  const lining = pivot(
    "lining",
    -2.006 - 0.2 * Math.cos(0.195),
    0.177,
    1.568 + 0.2 * Math.sin(0.195),
  );
  // Each cupboard door hangs on its outer stile and swings into the room.
  const board = new T.Box3()
    .setFromObject(parts.sideboard)
    .getCenter(new T.Vector3());
  const doors = [0, 1].map((i) => {
    const name = "sideboard-door-" + i;
    const box = new T.Box3().setFromObject(parts[name]);
    const mid = box.getCenter(new T.Vector3());
    const x = mid.x < board.x ? box.min.x : box.max.x;
    const z = Math.abs(box.min.z - board.z) > Math.abs(box.max.z - board.z)
      ? box.min.z
      : box.max.z;
    return [pivot(name, x, mid.y, z), Math.sign(mid.x - x) * Math.sign(board.z - z)];
  });
  const axis = new T.Vector3(-Math.cos(0.34), 0, -Math.sin(0.34));
  const vault = new T.Group();
  vault.rotation.y = -Math.PI / 2;
  scene.add(vault);
  const lock = safe(vault);
  const gleam = new T.PointLight(0xffd192, 1.3, 2.2);
  gleam.position.set(1.32, 1.33, 0.37);
  const fill = new T.DirectionalLight(0xffe0b9, 2.16);
  fill.position.set(-1, 1, -0.29);
  scene.add(new T.HemisphereLight(0xffefd0, 0xc69a77, 1.74), fill, gleam);
  const drawers = new Map();
  const centre = {},
    rest = {};
  for (const name in parts) {
    if (!name.startsWith("file-") && !name.startsWith("desk-")) continue;
    const inside = home[name] || "cards-" + name.slice(5);
    if (home[name]) {
      centre[name] = new T.Box3()
        .setFromObject(parts[name])
        .getCenter(new T.Vector3());
    }
    parts[name].attach(parts[inside]);
    if (home[name]) rest[inside] = parts[inside].position.clone();
    drawers.set(name, 0);
  }
  // Every desk drawer has the same tray, so a prop keeps its place in it.
  function arrange(map) {
    contents = { ...map };
    for (const drawer in map) {
      const prop = parts[map[drawer]];
      const from = Object.keys(home).find((d) => home[d] === map[drawer]);
      parts[drawer].add(prop);
      prop.position
        .copy(rest[map[drawer]])
        .add(centre[drawer])
        .sub(centre[from]);
    }
  }
  const pose = {
    clock: 0,
    office: 0,
    safe: 0,
    trunk: 0,
    gate: 0,
    lamp: 1,
    cupboard: 0,
    lining: 0,
  };
  function animate(s, dt, t) {
    const step = reduce.matches ? 1 : dt;
    let moving = false;
    for (const [name, v] of drawers) {
      const to = s.drawers.includes(name);
      const f = advance(v, to, step / 0.39);
      if (f !== v) moving = true;
      drawers.set(name, f);
      const drawer = parts[name];
      const inside = contents[name] || "cards-" + name.slice(5);
      if (name.startsWith("desk-")) drawer.position.z = -0.39 * ease(f);
      else drawer.position.x = 0.398 * ease(f);
      parts[inside].visible = f > 0.025 && !s.items.includes(inside);
    }
    for (const [key, duration] of [
      ["clock", 0.57],
      ["office", 0.87],
      ["safe", 1.29],
      ["trunk", 0.72],
      ["gate", 1.01],
      ["lamp", 0.13],
      ["cupboard", 0.62],
      ["lining", 0.55],
    ]) {
      const value = advance(
        pose[key],
        key === "lamp" ? s.lamp : s[key + "Open"],
        step / duration,
      );
      moving ||= value !== pose[key];
      pose[key] = value;
    }
    hatch.rotation.y = -1.83 * ease(pose.clock);
    office.rotation.y = swing(pose.office);
    gate.rotation.y = swing(pose.gate);
    lid.quaternion.setFromAxisAngle(hinge, 1.728 * ease(pose.trunk));
    lining.quaternion.setFromAxisAngle(hinge, 1.32 * ease(pose.lining));
    for (const [door, way] of doors)
      door.rotation.y = way * 1.78 * ease(pose.cupboard);
    const bolts = ease(Math.min(1, pose.safe / 0.23));
    lock.handle.rotation.z = -0.93 * bolts;
    lock.retract(bolts);
    lock.hinge.rotation.y = -safeSwing(pose.safe);
    gleam.intensity = 1.61 + pose.safe * 0.36;
    hour.quaternion.setFromAxisAngle(axis, -0.44 - (s.clock * Math.PI) / 360);
    minute.quaternion.setFromAxisAngle(axis, 0.51 - (s.clock * Math.PI) / 30);
    bob.quaternion.setFromAxisAngle(
      axis,
      s.clockOpen ? 0.061 * Math.sin(t * Math.PI) : 0,
    );
    parts.letter.visible = !s.seen.includes("letter");
    parts["office-key"].visible =
      pose.clock > 0.08 && !s.items.includes("office-key");
    parts.register.visible = pose.trunk > 0.05 && !s.items.includes("register");
    parts["gate-key"].visible =
      pose.safe > 0.06 && !s.items.includes("gate-key");
    parts.ship.position.y = s.items.includes("grille") ? 0.004 : 0;
    parts.ship.position.z = s.items.includes("grille") ? 0.096 : 0;
    return moving;
  }
  return { pose, drawers, animate, arrange };
}

export async function createView({
  progress,
  interact,
  sound,
  toast,
  pause,
  journal,
  save,
}) {
  const canvas = $("#room");
  // Probe the GPU on a throwaway context first. Hardware gets multisampled
  // edges; software WebGL keeps the cheaper single-sample path.
  const software = (() => {
    const probe = document.createElement("canvas").getContext("webgl2");
    const info = probe?.getExtension("WEBGL_debug_renderer_info");
    const name = info ? probe.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|llvmpipe|software/i.test(name);
  })();
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: !software,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene();
  scene.background = new T.Color(0x100d09);
  const camera = new T.PerspectiveCamera(
    68,
    innerWidth / innerHeight,
    0.019,
    26,
  );
  const gl = renderer.getContext();
  const low = software;
  const model = await loadSet(
    scene,
    software,
    Math.min(16, renderer.capabilities.getMaxAnisotropy()),
    { onProgress: progress },
  );
  const { parts, uniforms } = model;
  const water = riverScene(scene, parts, uniforms);
  const setScale = rangeBoard(parts.sight);
  const { pose, drawers, animate, arrange } = mount(scene, parts);
  const air = atmosphere(scene, model.harbour);
  const setDecoy = curios(
    scene,
    Math.min(16, renderer.capabilities.getMaxAnisotropy()),
  );
  const ray = new T.Raycaster();
  const keys = new Set();
  const stick = { x: 0, y: 0 };
  const dialog = $("dialog");
  // Limit queued draws on software-only browsers so mouse input remains
  // responsive. The full image is restored when the camera comes to rest.
  // A real GPU never swaps to the stripped preview: that made every drag
  // flash plain, untextured objects. In Smooth, a GPU that can't keep up
  // loses resolution a step at a time for the whole session, still or
  // moving, down to a soft but fully detailed floor. Sharp keeps full
  // resolution on any device, even if walking gets choppy. The choice is
  // remembered on this device.
  const fullBudget = 3200000,
    floorBudget = 450000;
  let budget = fullBudget;
  let mode = "smooth";
  try {
    if (localStorage.getItem("night-shift-quality") === "sharp") mode = "sharp";
  } catch {}
  let slow = 0,
    lastSubmit = 0,
    fence,
    small = false,
    previewUntil = 0,
    motionTime = 0;
  let s,
    player,
    enabled = false,
    dirty = true,
    drag,
    zoom = false,
    locked = false;
  let travel = 0,
    bob = 0,
    eye = 1.475,
    last = 0,
    since = 0,
    walked = 0,
    arrived = false;
  const active = () =>
    enabled && !dialog.open && !document.hidden && !s.escaped;
  const mark = () => {
    dirty = true;
  };
  function settle() {
    keys.clear();
    drag = null;
    padId = undefined;
    stick.x = stick.y = 0;
    motionTime = performance.now();
    $("#stick").style.setProperty("transform", "");
    zoom = false;
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    locked = false;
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
    const pixels = small ? 98400 : low ? 1100000 : budget;
    const ratio = Math.max(devicePixelRatio, low || budget < fullBudget ? 1 : 1.42);
    const dpr = Math.min(
      ratio,
      2,
      Math.sqrt(pixels / (innerWidth * innerHeight)),
    );
    renderer.setDrawingBufferSize(innerWidth, innerHeight, dpr);
    model.preview(small);
  }
  function orient() {
    const y = eye + (reduce.matches ? 0 : Math.sin(travel * 8.6) * bob * 0.017);
    camera.position.set(player.x, y, player.z);
    camera.rotation.set(player.pitch, -player.yaw, 0, "YXZ");
    const fov = clamp(67 + 36 * (1.05 - camera.aspect), 65, 93);
    camera.fov = zoom ? fov * 0.57 : fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function apply(state, puzzle) {
    settle();
    s = state;
    player = state.player || startPose();
    s.player = player;
    eye = player.crouch ? 0.776 : 1.475;
    enabled = !state.escaped;
    last = performance.now();
    travel = bob = walked = since = 0;
    setScale(puzzle.scale);
    arrange(puzzle.drawers);
    animate(state, 4, 0);
    // A returning player can have a saved position inside a repositioned
    // pedestal. Resolve against the current set before drawing the first frame.
    walk(player, 0, 0, pose, drawers);
    arrived = water(s, 5, 0, s.gateOpen).arrived;
    $("#crouch").setAttribute("aria-pressed", String(player.crouch));
    uniforms.torch.value = 0;
    $("#torch").setAttribute("aria-pressed", "false");
    orient();
    dirty = true;
  }
  function toggleCrouch() {
    player.crouch = !player.crouch;
    toast("");
    save();
    $("#crouch").setAttribute("aria-pressed", String(player.crouch));
    dirty = true;
  }
  function toggleTorch() {
    uniforms.torch.value = 1 - uniforms.torch.value;
    $("#torch").setAttribute("aria-pressed", String(!!uniforms.torch.value));
    sound("switch");
    dirty = true;
  }
  function look(dx, dy) {
    clearView();
    player.yaw += dx * (zoom ? 0.55 : 1);
    player.pitch = clamp(player.pitch - dy * (zoom ? 0.55 : 1), -1.495, 1.41);
    previewUntil = performance.now() + 138;
    dirty = true;
  }
  function examine(x = innerWidth * 0.5, y = innerHeight * 0.5) {
    if (!active()) return;
    clearView();
    orient();
    scene.updateMatrixWorld();
    ray.setFromCamera(
      new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      camera,
    );
    ray.far = 4.7;
    // Raycaster tests invisible meshes too. A letter already in the
    // notebook, for example, must not cover the manifest underneath it.
    if (small) model.preview(false);
    const objects = [];
    scene.traverseVisible((object) => {
      if (object.isMesh && object.name) objects.push(object);
    });
    const hit = ray.intersectObjects(objects, false)[0];
    if (small) model.preview(true);
    if (!hit) return;
    if (
      hit.distance >
      (hit.object.name === "launch"
        ? 3.8
        : hit.object.name === "sight"
          ? 2.55
          : 2.02)
    ) {
      toast("Out of reach.");
      return;
    }
    if (hit.object.name === "launch" && !arrived) {
      toast("The launch is still moving.");
      return;
    }
    interact(hit.object.name, hit.point);
    dirty = true;
  }
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if (!active()) return;
    if (e.button === 2) {
      zoomTo(true);
      return;
    }
    if (e.button !== 0 || drag) return;
    if (!locked) canvas.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      total: 0,
      touch: e.pointerType === "touch",
    };
  };
  canvas.onpointermove = (e) => {
    if (!active()) return;
    if (locked) {
      look(e.movementX * 0.0024, e.movementY * 0.0024);
      return;
    }
    if (e.pointerId !== drag?.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.total += Math.hypot(dx, dy);
    const gain =
      (drag.touch ? 2.46 : 2.18) /
      Math.max(355, Math.min(innerWidth, innerHeight));
    look(-dx * gain, -dy * gain);
  };
  canvas.onpointerup = (e) => {
    if (e.button === 2) {
      zoomTo(false);
      return;
    }
    if (!drag || e.pointerId !== drag.id) return;
    const tap = drag.total < 8;
    drag = null;
    save();
    if (tap) {
      if (locked) examine();
      else examine(e.clientX, e.clientY);
    }
  };
  canvas.onpointercancel = () => {
    drag = null;
    zoomTo(false);
  };
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!active() || e.ctrlKey) return;
      e.preventDefault();
      zoomTo(e.deltaY < 0);
    },
    { passive: false },
  );
  document.addEventListener("pointerlockchange", () => {
    locked = document.pointerLockElement === canvas;
  });
  document.addEventListener("pointerlockerror", () =>
    toast("Drag the view to look around."),
  );
  async function capture() {
    if (locked) return document.exitPointerLock();
    try {
      await canvas.requestPointerLock();
    } catch {
      toast("Drag the view to look around.");
    }
  }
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
    $("#stick").style.transform =
      "translate(" + stick.x * reach + "px," + stick.y * reach + "px)";
  }
  pad.onpointerdown = (e) => {
    if (!active()) return;
    padId = e.pointerId;
    pad.setPointerCapture(padId);
    steer(e);
  };
  pad.onpointermove = steer;
  pad.onlostpointercapture =
    pad.onpointercancel =
    pad.onpointerup =
      (e) => {
        if (e.pointerId !== padId) return;
        updateMovement();
        padId = undefined;
        stick.x = stick.y = 0;
        $("#stick").style.transform = "";
        save();
      };
  $("#touch-use").onclick = () => examine();
  $("#crouch").onclick = toggleCrouch;
  $("#torch").onclick = toggleTorch;
  // Mobile browsers sometimes suppress the first synthetic click after
  // a fast swipe, especially while a second thumb is on the stick.
  const hud = $("#hud");
  let touchButton, lastTap;
  hud.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || !e.target.closest("button")) return;
    touchButton = {
      button: e.target.closest("button"),
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
    };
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
      if (
        e.detail &&
        lastTap?.button === e.target.closest("button") &&
        performance.now() - lastTap.time < 600
      ) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    },
    true,
  );
  const actions = {
    KeyC: toggleCrouch,
    KeyF: toggleTorch,
    KeyE: () => examine(),
    Space: () => examine(),
    KeyJ: journal,
    Escape: pause,
    KeyM: capture,
    KeyZ: () => zoomTo(!zoom),
    Home: () => {
      player.pitch = 0;
      zoomTo(false);
    },
  };
  window.addEventListener("keydown", (e) => {
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Space" && e.target.tagName === "BUTTON") return;
    if (e.code in actions) {
      e.preventDefault();
      if (!e.repeat) actions[e.code]();
    } else if (
      [
        "KeyW",
        "KeyS",
        "KeyA",
        "KeyD",
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "PageUp",
        "PageDown",
        "ShiftLeft",
        "ShiftRight",
      ].includes(e.code)
    ) {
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
  window.addEventListener("blur", settle);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    settle();
    last = performance.now();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    fence = null;
    dirty = true;
  });
  dialog.addEventListener("close", () => {
    dirty = true;
    canvas.focus({ preventScroll: true });
  });
  const key = (...codes) => Number(codes.some((code) => keys.has(code)));
  const basics = $("#basics");
  function clearView() {
    if (!basics.classList.contains("fade")) basics.classList.add("fade");
  }
  // Account for the time held before changing the input state. A press
  // and release can both land between draws on software WebGL. Use the
  // same monotonic clock here and in the frame loop, including after a
  // dialog closes, and cap the stride after a long renderer stall.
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
    // WASD walks and strafes. The arrow keys look around, so the whole
    // view can be steered from the keyboard without a mouse or trackpad.
    const fwd = -stick.y + key("KeyW") - key("KeyS");
    const turn = key("ArrowRight") - key("ArrowLeft");
    const tilt = key("ArrowDown", "PageDown") - key("ArrowUp", "PageUp");
    if (turn || tilt) look(turn * dt * 1.85, tilt * dt * 1.42);
    const speed = player.crouch
      ? 0.974
      : key("ShiftLeft", "ShiftRight")
        ? 2.665
        : 1.565;
    const stride = (speed * dt) / Math.max(1, Math.hypot(side, fwd));
    const sn = Math.sin(player.yaw),
      cs = Math.cos(player.yaw);
    const { x, z } = player;
    walk(
      player,
      (sn * fwd + cs * side) * stride,
      (-cs * fwd + sn * side) * stride,
      pose,
      drawers,
    );
    const distance = Math.hypot(player.x - x, player.z - z);
    if (distance > 0.001) clearView();
    travel += distance;
    walked += distance;
    if (walked > 0.65) {
      sound("foot");
      walked = 0;
    }
    const target = player.crouch ? 0.776 : 1.475;
    const drop = eye !== target;
    eye = advance(eye, target, reduce.matches ? 1 : dt * 2.65);
    bob = advance(bob, distance > 0.001, dt * 5);
    if (distance || drop || bob > 0) dirty = true;
    return distance > 0.0001 || drop || !!turn || !!tilt;
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (!enabled || document.hidden || s.escaped) return;
    const elapsed = Math.max(0, (now - last) / 1000);
    const dt = Math.min(elapsed, 0.12);
    last = now;
    const paused = dialog.open && dialog.classList.contains("paused");
    mixScene(s, player.z, paused);
    if (paused) return;
    since += elapsed;
    if (since > 1) {
      s.elapsed += Math.floor(since);
      since %= 1;
      save();
    }
    if (!active()) return;
    const anim = animate(s, dt, reduce.matches ? 0 : now * 0.001);
    const river = water(
      s,
      reduce.matches ? 5 : dt,
      reduce.matches ? 0 : now * 0.001,
      s.gateOpen,
    );
    if (!arrived && river.arrived) {
      sound("whistle");
      toast("The launch draws alongside.");
    }
    arrived = river.arrived;
    const walking = updateMovement() || !!drag;
    const moving = walking || anim || river.moving;
    // Judge the GPU only from frames drawn while the player is moving.
    // Time spent in a dialog, a hidden tab or a first-use shader compile
    // would otherwise count as slow and cost a capable machine resolution.
    if (
      !software &&
      mode === "smooth" &&
      budget > floorBudget &&
      walking &&
      elapsed > 0.068 &&
      elapsed < 0.39 &&
      ++slow > 6
    ) {
      slow = 0;
      budget = Math.max(floorBudget, budget * 0.66);
      scale(small, true);
    }
    hud.classList.toggle("moving", !!(drag || bob > 0));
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
    if (!dirty && !small && (low || reduce.matches || now - lastSubmit < 34))
      return;
    if (small && !dirty && now < previewUntil) return;
    scale(!!(low && mode === "smooth" && now < previewUntil));
    orient();
    uniforms.lamp.value = pose.lamp;
    uniforms.seconds.value = reduce.matches ? 0 : now * 0.001;
    air(uniforms.seconds.value, pose.lamp);
    renderer.render(scene, camera);
    if (gl.fenceSync) fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    dirty = false;
    lastSubmit = now;
  }
  resize();
  // Compile every shader before the first frame. Otherwise each one compiles
  // the first time its object turns into view, which stalls that turn.
  renderer.compile(scene, camera);
  requestAnimationFrame(loop);
  // Per-case props: the stopped watch and the tide board.
  function decoy(d) {
    setDecoy(d);
    dirty = true;
  }
  // "smooth" or "sharp". Switching to Sharp restores full resolution at once;
  // Smooth starts from full and steps down again only if frames run slow.
  function quality(next) {
    if (next && next !== mode) {
      mode = next;
      budget = fullBudget;
      slow = 0;
      try {
        localStorage.setItem("night-shift-quality", mode);
      } catch {}
      scale(false, true);
      dirty = true;
    }
    return mode;
  }
  return { apply, settle, mark, examine, capture, decoy, quality };
}
