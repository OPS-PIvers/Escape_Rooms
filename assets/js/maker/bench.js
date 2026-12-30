// A device (devices.js) up close on a lock's card, to be worked with a mouse,
// a finger or the keyboard. It has its own small picture, drawn only when
// something moves, so a slow computer keeps up. One drawing surface serves
// every card.
import * as T from "../../vendor/three.module.min.js";
import { h } from "./dom.js";
import { device, hasDevice } from "./devices.js";
import { isRight } from "./mission.js";

let renderer = null,
  light = null,
  broken = false,
  current = () => {};
// A soft studio: a bright window on the left, a long lamp overhead.
function studio() {
  const room = new T.Scene();
  const wall = (colour, w, hgt, x, y, z, k = 1) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, hgt), new T.MeshBasicMaterial({ color: new T.Color(colour).multiplyScalar(k), side: T.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  room.background = new T.Color(0x2b2622);
  wall(0xfff2dc, 5, 7, -8, 3, 4, 5);
  wall(0xffe2b8, 10, 1.6, 0, 8, 2, 7);
  wall(0xbcd2ff, 3, 6, 9, 1, 3, 1.6);
  wall(0x6b4c33, 20, 8, 0, -7, 0, 0.7);
  return room;
}
function start() {
  if (renderer || broken) return !broken;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const mix = new T.PMREMGenerator(renderer);
    light = mix.fromScene(studio(), 0.03).texture;
    mix.dispose();
  } catch {
    broken = true;
    renderer = null;
  }
  return !broken;
}
// Long words need the plain card: a plate has room for a few lines.
export function fits(thing, width) {
  const { lock } = thing;
  if (!hasDevice(lock.kind) || broken) return false;
  if (lock.kind === "match") return width >= 620 && lock.pairs.every((p) => p.every((t) => t.length <= 70));
  if (lock.kind === "switches") return width >= 520;
  return true;
}

export function bench(thing, { right, wrong, state, sound, wake = false }) {
  if (!start()) return null;
  current();
  const { lock } = thing;
  const made = device(thing);
  if (state.set !== undefined) {
    try {
      made.set(state.set);
    } catch {}
  }
  const scene = new T.Scene();
  scene.environment = light;
  scene.add(made.group);
  const key = new T.DirectionalLight(0xfff0dc, 2.1);
  const [w, hgt] = made.size;
  const W = w + 1.45,
    H = hgt + 0.5;
  key.position.set(-3.2, 5, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -W / 2 - 1, right: W / 2 + 1, top: H / 2 + 1.4, bottom: -H / 2 - 1.4, near: 1, far: 18 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.015;
  key.shadow.radius = 5;
  made.group.traverse((o) => o.isMesh && o.material.visible !== false && !Array.isArray(o.material) && (o.castShadow = true));
  scene.add(key);
  const camera = new T.PerspectiveCamera(24, 1, 0.5, 60);
  const canvas = renderer.domElement;
  canvas.className = "bench";
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "application");
  const HELP = {
    code: "Turn the wheels, then pull the lever.",
    match: "Drag each cable to its match, then pull the lever.",
    switches: "Turn on every true statement, then pull the lever.",
    scale: "Put weights on the empty pan, then pull the lever to weigh them.",
    clock: "Drag the hands, then pull the lever.",
    gauge: "Drag the needle, then pull the lever.",
    arrows: "Push the stick or press the arrows, then pull the lever.",
  }[lock.kind];
  canvas.setAttribute("aria-label", HELP + (lock.kind === "match" ? " With a keyboard, select Use buttons." : ""));
  const said = h("p", { class: "unseen", role: "status" });
  const shape = () => {
    const width = canvas.parentElement?.clientWidth || 600;
    const aspect = W / H;
    const height = Math.round(Math.min(width / aspect, innerHeight * 0.45, 520));
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    renderer.setSize(width, height);
    camera.aspect = width / height;
    // As far back as it takes to see all of it.
    const t = Math.tan((camera.fov * Math.PI) / 360);
    const d = Math.max(H / 2 / t, W / 2 / t / camera.aspect) + 0.75;
    camera.position.set(0.5 - W * 0.035, d * 0.1, d);
    camera.lookAt(0.5, 0, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    dirty = true;
  };
  let dirty = true,
    last = performance.now(),
    held = null,
    busy = false,
    alive = true;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  function frame(now) {
    if (!alive) return;
    if (!canvas.isConnected || !canvas.closest("dialog")?.open) return end();
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // After the first questions the lights come up on the machine.
    if (power < 1) {
      power = reduce.matches ? 1 : Math.min(1, power + dt / 0.9);
      renderer.toneMappingExposure = 1.3 * (0.06 + 0.94 * power * power);
      dirty = true;
    }
    const moving = made.tick(reduce.matches ? 1 : dt);
    if (moving) dirty = true;
    if (!dirty) return;
    dirty = false;
    renderer.render(scene, camera);
  }
  function end() {
    if (!alive) return;
    alive = false;
    current = () => {};
    removeEventListener("resize", shape);
    scene.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) {
        m.map?.dispose();
        m.dispose();
      }
    });
    key.shadow.map?.dispose();
  }
  current = end;
  let power = wake ? 0 : 0.999;
  // ---- Hands
  const ray = new T.Raycaster(),
    at = new T.Vector2(),
    flat = new T.Plane(new T.Vector3(0, 0, 1), -0.25),
    spot = new T.Vector3();
  const aim = (e) => {
    const r = canvas.getBoundingClientRect();
    at.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(at, camera);
    return ray.ray.intersectPlane(flat, spot).clone();
  };
  const find = (e) => {
    const plane = aim(e);
    // The nearest thing under the hand. A real part wins over the unseen
    // helping area round another one.
    const hits = ray.intersectObjects(made.parts, true).filter((k) => k.object.userData.part);
    const hit = hits.find((k) => k.object.material.visible !== false) || hits[0];
    return hit && { part: hit.object.userData.part, point: hit.point, plane };
  };
  canvas.onpointerdown = (e) => {
    if (busy || e.button > 0) return;
    const hit = find(e);
    if (!hit) return;
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    held = { part: hit.part, from: hit.plane, was: hit.plane, moved: false, id: e.pointerId };
    hit.part.press?.(hit);
    canvas.style.cursor = "grabbing";
    dirty = true;
  };
  canvas.onpointermove = (e) => {
    if (!held) {
      const hit = !busy && find(e);
      canvas.style.cursor = hit ? hit.part.turn || "pointer" : "default";
      return;
    }
    if (e.pointerId !== held.id) return;
    const plane = aim(e);
    if (plane.distanceTo(held.from) > 0.07) held.moved = true;
    if (held.moved) held.part.drag?.({ plane, point: plane }, plane.clone().sub(held.was));
    held.was = plane;
    dirty = true;
  };
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    if (!held || e.pointerId !== held.id) return;
    const { part, moved } = held;
    held = null;
    canvas.style.cursor = "";
    part.drop?.(moved);
    changed();
  };
  canvas.onkeydown = (e) => {
    if (busy || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Enter") {
      e.preventDefault();
      return attempt();
    }
    if (made.key(e)) {
      e.preventDefault();
      changed();
    }
  };
  let before = made.words();
  function changed() {
    dirty = true;
    state.set = made.value();
    const now = made.words();
    if (now === before) return;
    before = now;
    said.textContent = now;
    wrong("", null);
    sound("click");
  }
  made.onPull?.(() => attempt());
  async function attempt() {
    if (busy) return;
    const missing = made.full();
    if (missing) return wrong(missing, null);
    busy = true;
    go.disabled = true;
    const ok = isRight(lock, made.value());
    await made.outcome(ok);
    if (!canvas.isConnected) return;
    if (ok) {
      dirty = true;
      setTimeout(() => canvas.isConnected && right(), 420);
      return;
    }
    busy = false;
    go.disabled = false;
    dirty = true;
    const lean = made.lean?.();
    const [good, all] = made.score?.() || [];
    wrong(lean ? (lean > 0 ? "Too heavy on your side." : "Too light on your side.") : all ? `${good} of ${all} cables are right.` : { code: "Not the right code.", arrows: "Not the right arrows.", clock: "Not the right time.", gauge: "Not the right reading.", switches: "Not yet. At least one switch is wrong." }[lock.kind] || "Not yet.", made.words());
    setTimeout(() => (made.light?.(""), (dirty = true)), 900);
  }
  const go = h("button", { type: "button", class: "main", onclick: attempt }, "Pull the lever");
  const el = h("div", { class: "lock hands" }, h("p", { class: "step" }, HELP), h("div", { class: "bench-box" }, canvas), said, h("div", { class: "row" }, go, h("button", { type: "button", onclick: () => (made.clear(), changed(), canvas.focus({ preventScroll: true })) }, "Clear")));
  addEventListener("resize", shape);
  requestAnimationFrame(() => {
    shape();
    last = performance.now();
    requestAnimationFrame(frame);
  });
  // For the checks: where a part is on the page.
  el.bench = {
    made,
    where(i, dx = 0, dy = 0) {
      const p = new T.Vector3();
      const o = made.parts[i];
      o.updateWorldMatrix(true, true);
      if (o.type === "Group" && !o.position.lengthSq()) new T.Box3().setFromObject(o).getCenter(p);
      else o.getWorldPosition(p);
      p.x += dx;
      p.y += dy;
      return this.point(p.x, p.y, p.z);
    },
    point(x, y, z = 0.25) {
      const p = new T.Vector3(x, y, z).project(camera),
        r = canvas.getBoundingClientRect();
      return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
    },
  };
  return el;
}
