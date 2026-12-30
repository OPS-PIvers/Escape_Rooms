// The coastal laboratory for the Room Maker. The other rooms bring a view
// that walks and draws by itself. This one only draws, so the walking is here.
import { world } from "../afterlight/world.js";
import { makeCase, newWatch, watchMinutes } from "../afterlight/case.js";
import { move, clamp } from "../afterlight/walk.js";
import { sound as makeSound } from "../afterlight/audio.js";
import { bindLook } from "../kit/look.js";
import * as T from "../../vendor/three.module.min.js";

const $ = (s) => document.querySelector(s);
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const START = { x: 0.116, z: 1.99, yaw: 0, pitch: -0.2, crouch: false };

export async function load({ progress, interact, toast, pause, journal, save }) {
  const canvas = $("#room"),
    dialog = $("dialog");
  const c = makeCase(7);
  const w = await world(canvas, c, progress);
  // The set carries its own light. This is for what a teacher puts in it.
  w.scene.add(new T.HemisphereLight(0xfff1de, 0x6d675d, 1.7));
  let s = newWatch(7),
    player = { ...START },
    enabled = false,
    look,
    zoom = false,
    eye = 1.658,
    last = performance.now(),
    lastDraw = 0,
    still = 0,
    stride = 0;
  // The speaker keeps its own switch, whatever mission is loaded.
  const speaker = { muted: false },
    audio = makeSound(speaker);
  const keys = new Set(),
    stick = { x: 0, y: 0 };
  let thumb = null;
  const active = () => enabled && !dialog.open && !document.hidden;
  const key = (...codes) => Number(codes.some((k) => keys.has(k)));

  function orient() {
    const cam = w.camera;
    cam.position.set(player.x, eye, player.z);
    cam.rotation.set(player.pitch, -player.yaw, 0, "YXZ");
    cam.fov = (innerWidth < innerHeight ? 73 : 59) * (zoom ? 0.55 : 1);
    if (cam.view?.enabled) cam.clearViewOffset();
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  function settle() {
    keys.clear();
    thumb = null;
    stick.x = stick.y = 0;
    $("#stick").style.transform = "";
    look?.reset();
    w.invalidate();
  }
  const ray = new T.Raycaster();
  function examine(x = innerWidth / 2, y = innerHeight / 2) {
    if (!active()) return;
    orient();
    w.scene.updateMatrixWorld();
    ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), w.camera);
    ray.far = 4.5;
    const list = [];
    w.scene.traverseVisible((o) => o.isMesh && o.name && o.name !== "borosilicate" && list.push(o));
    const hit = ray.intersectObjects(list, false)[0];
    if (!hit) return;
    if (hit.distance > 2.56) return toast("Out of reach.");
    interact(hit.object.name, hit.point);
    w.invalidate();
  }
  const crouch = () => {
    player.crouch = !player.crouch;
    $("#crouch").setAttribute("aria-pressed", String(player.crouch));
    save();
    w.invalidate();
  };
  const light = () => {
    s.torch = !s.torch;
    $("#torch").setAttribute("aria-pressed", String(s.torch));
    w.invalidate();
  };
  look = bindLook(canvas, {
    active,
    look(turn, tilt) {
      const k = zoom ? 0.476 : 1;
      player.yaw += turn * k;
      player.pitch = clamp(player.pitch - tilt * k, -1.45, 1.41);
      w.invalidate();
    },
    tap: examine,
    end: save,
    button: (e, down) => e.button === 2 && ((zoom = down), w.invalidate()),
    refused: () => toast("Drag the view to look around."),
  });
  dialog.addEventListener("close", () => {
    w.invalidate();
    canvas.focus({ preventScroll: true });
    setTimeout(() => look.resume());
  });
  const actions = { KeyC: crouch, KeyF: light, KeyE: () => examine(), Space: () => examine(), KeyJ: journal, Escape: pause, KeyM: () => look.capture(), KeyZ: () => ((zoom = !zoom), w.invalidate()), Home: () => ((player.pitch = 0), w.invalidate()) };
  addEventListener("keydown", (e) => {
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Space" && e.target.tagName === "BUTTON") return;
    if (actions[e.code]) {
      e.preventDefault();
      if (!e.repeat) actions[e.code]();
    } else if (/^(Key[WASD]|Arrow|Shift|Page)/.test(e.code)) {
      e.preventDefault();
      keys.add(e.code);
    }
  });
  addEventListener("keyup", (e) => keys.delete(e.code) && save());
  addEventListener("blur", settle);
  addEventListener("resize", () => w.invalidate());
  document.addEventListener("visibilitychange", () => {
    audio.volume();
    settle();
  });
  const pad = $("#pad");
  function steer(e) {
    if (thumb !== e.pointerId) return;
    const r = pad.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2,
      reach = 0.36 * r.width,
      far = Math.max(Math.hypot(x, y), reach);
    stick.x = x / far;
    stick.y = y / far;
    $("#stick").style.transform = `translate(${stick.x * reach}px,${stick.y * reach}px)`;
  }
  pad.onpointerdown = (e) => {
    if (!active()) return;
    thumb = e.pointerId;
    pad.setPointerCapture(thumb);
    steer(e);
  };
  pad.onpointermove = steer;
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = (e) => {
    if (e.pointerId !== thumb) return;
    thumb = null;
    stick.x = stick.y = 0;
    $("#stick").style.transform = "";
    save();
  };
  $("#touch-use").onclick = () => examine();
  $("#crouch").onclick = crouch;
  $("#torch").onclick = light;

  function stroll(dt) {
    // The arrow keys look around in every room, so they do here too.
    const ahead = key("KeyW") - key("KeyS") - stick.y,
      side = key("KeyD") - key("KeyA") + stick.x;
    const turn = key("ArrowRight") - key("ArrowLeft"),
      tilt = key("ArrowUp", "PageUp") - key("ArrowDown", "PageDown");
    player.yaw += turn * dt * 1.82;
    player.pitch = clamp(player.pitch + tilt * dt * 1.29, -1.45, 1.41);
    const pace = (dt * (player.crouch ? 1 : key("ShiftLeft", "ShiftRight") ? 3.15 : 1.74)) / Math.max(1, Math.hypot(ahead, side));
    const { x, z } = player;
    move(player, w.motion, pace * (Math.cos(player.yaw) * side + Math.sin(player.yaw) * ahead), pace * (Math.sin(player.yaw) * side - Math.cos(player.yaw) * ahead));
    const far = Math.hypot(player.x - x, player.z - z);
    if (far > 0.001) $("#basics").classList.add("fade");
    stride += far;
    if (stride > 0.71) {
      audio.play("step");
      stride = 0;
    }
    return !!(ahead || side || turn || tilt || look.turning?.());
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = clamp((now - last) / 1000, 0, 0.12);
    last = now;
    if (!enabled || document.hidden) return;
    const t = reduce.matches ? 0 : now / 1000,
      outside = player.z > 6.72;
    w.marine(s, t, outside, s.aim, () => {});
    w.mood(s, t, outside, null);
    audio.storm?.({ outside: player.z > 7.6, open: !!s.signal && player.z > 3.6, bolt: w.rain.bolt.value });
    const changing = w.animate(s, reduce.matches ? 10 : dt);
    const moving = active() && stroll(dt);
    const goal = player.crouch ? 1.02 : 1.658;
    eye = reduce.matches ? goal : eye + (goal - eye) * Math.min(1, dt * 13);
    if (moving || changing || Math.abs(goal - eye) > 0.002) still = now + 135;
    const fast = w.software && now < still;
    const alive = !reduce.matches && !w.software && active() && now - lastDraw > 32;
    if (!moving && !changing && !w.needsDraw() && !alive && !fast && Math.abs(goal - eye) < 0.002) return;
    if (w.busy()) return;
    orient();
    w.uniforms.torch.value = +s.torch;
    w.uniforms.lamp.value = +s.lamp;
    w.draw(t, fast, moving, now);
    if (fast) w.invalidate();
    lastDraw = now;
  }
  requestAnimationFrame(frame);

  const view = {
    camera: w.camera,
    scene: w.scene,
    renderer: w.renderer,
    parts: w.parts,
    pose: w.motion,
    settle,
    mark: w.invalidate,
    examine,
    quality: w.quality,
    apply(state) {
      s = state;
      player = s.player = { ...START, ...(s.player || {}) };
      enabled = !s.done;
      w.animate(s, 10);
      move(player, w.motion);
      eye = player.crouch ? 1.02 : 1.658;
      settle();
      orient();
    },
    teleport(x, z, yaw = 0, pitch = 0, low = false) {
      Object.assign(player, { x, z, yaw, pitch, crouch: low });
      eye = low ? 1.02 : 1.658;
      settle();
    },
    get player() {
      return player;
    },
  };
  return {
    view,
    sound: {
      startSound: () => (audio.start(), !speaker.muted),
      sound: audio.play,
      toggleSound() {
        speaker.muted = !speaker.muted;
        audio.start();
        audio.volume();
        return !speaker.muted;
      },
    },
    step: (p, dx, dz) => move(p, w.motion, dx, dz),
    fresh() {
      const fresh = newWatch(7);
      fresh.reel = true;
      return [fresh, c];
    },
  };
}
