// Where a player can walk in a room, and where to stand to see something.
// Used by the Room Maker to show an object, to warn about a note nobody can
// reach, and by tools/maker_spots.cjs, which measures every spot.
import * as T from "../../vendor/three.module.min.js";
import { spotAt } from "./stages.js";

const CELL = 0.28;
const cellOf = (x, z) => Math.round(x / CELL) + "," + Math.round(z / CELL);

// Every place the player can walk to from here, one per cell.
export function flood(live, from) {
  const found = new Map([[cellOf(from.x, from.z), { x: from.x, z: from.z }]]);
  const queue = [...found.values()];
  for (const at of queue) {
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = { ...from, x: at.x, z: at.z };
      for (let k = 0; k < 4; k++) live.step(p, (dx * CELL) / 4, (dz * CELL) / 4);
      const key = cellOf(p.x, p.z);
      if (found.has(key) || !Number.isFinite(p.x) || !Number.isFinite(p.z)) continue;
      const here = { x: p.x, z: p.z };
      found.set(key, here);
      queue.push(here);
      if (queue.length > 9000) return queue;
    }
  }
  return queue;
}
export function solids(scene) {
  const list = [];
  scene.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    for (let p = o; p; p = p.parent) if (!p.visible) return;
    list.push(o);
  });
  return list;
}
const ray = new T.Raycaster();
export function cast(objects, camera, from, to, far = Infinity) {
  ray.layers.enableAll();
  ray.camera = camera;
  ray.set(from, to.clone().sub(from).normalize());
  ray.near = 0.05;
  ray.far = far;
  return ray.intersectObjects(objects, false).find((h) => !/^(borosilicate|glass|pane)/.test(h.object.name) && !/shadow/i.test(h.object.name));
}
// The best place to stand to click one spot, and the point to aim at.
export function seat(stage, spot, { cells, objects, camera, eye }) {
  const own = objects.filter((o) => o.name && spot.hit.test(o.name));
  if (!own.length) return null;
  const targets = [];
  const box = new T.Box3(),
    v = new T.Vector3();
  for (const o of own) {
    o.updateWorldMatrix(true, false);
    const pos = o.geometry.attributes.position;
    const step = Math.max(1, Math.floor(pos.count / 60));
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (spot.where && !spot.where(v)) continue;
      targets.push(v.clone());
      box.expandByPoint(v);
    }
  }
  if (!targets.length) return null;
  const mid = box.getCenter(new T.Vector3());
  let best = null;
  const near = cells
    .map((c) => ({ c, d: Math.hypot(Math.max(box.min.x - c.x, 0, c.x - box.max.x), Math.max(box.min.z - c.z, 0, c.z - box.max.z)) }))
    .filter((n) => n.d < 1.9)
    .sort((a, b) => Math.abs(a.d - 0.75) - Math.abs(b.d - 0.75))
    .slice(0, 36);
  const from = new T.Vector3();
  for (const { c } of near) {
    from.set(c.x, eye, c.z);
    // Aim at the middle, then at points over the surface closest to it.
    const tries = [mid, ...targets.sort((a, b) => a.distanceTo(mid) - b.distanceTo(mid)).slice(0, 5), ...Array.from({ length: 9 }, (_, i) => targets[Math.floor(((i + 0.5) / 9) * targets.length)])];
    for (const t of tries) {
      const hit = cast(objects, camera, from, t, 2.45);
      if (!hit || !hit.object.name || spotAt(stage, hit.object.name, hit.point) !== spot) continue;
      const score = Math.abs(hit.distance - 1.35) + hit.point.distanceTo(mid) * 0.5 + Math.max(0, Math.abs(hit.point.y - eye) - 0.7) * 0.6;
      if (!best || score < best.score) best = { score, stand: [c.x, c.z], look: hit.point.toArray() };
      break;
    }
  }
  if (!best) return null;
  const r = (n) => Math.round(n * 100) / 100;
  return { stand: best.stand.map(r), look: best.look.map(r) };
}
// The closest place to stand for a point on a surface, or null if there is none.
export function standFor(p, n, { cells, objects, camera, eye }, turn = null) {
  // A machine on a table has a front too.
  const flat = Math.abs(n[1]) > 0.7,
    walls = objects.filter((o) => !o.name.startsWith("maker:")),
    front = flat && turn !== null ? [Math.sin(turn), 0, Math.cos(turn)] : n;
  const target = new T.Vector3(...p).addScaledVector(new T.Vector3(...n), 0.03),
    from = new T.Vector3();
  const near = cells
    .map((c) => ({ c, d: Math.hypot(c.x - p[0], c.z - p[2]) }))
    .filter((k) => Math.hypot(k.d, p[1] - eye) < 2.4 && (k.d > 0.35 || Math.abs(n[1]) > 0.7))
    // About a step away, and as square to a wall as the furniture allows.
    .map((k) => ({ ...k, off: Math.abs(k.d - 1.1) + (flat && front === n ? 0 : 0.8 * (1 - ((k.c.x - p[0]) * front[0] + (k.c.z - p[2]) * front[2]) / k.d)) }))
    .sort((a, b) => a.off - b.off);
  for (const { c } of near.slice(0, 50)) {
    from.set(c.x, eye, c.z);
    if (from.clone().sub(target).dot(new T.Vector3(...n)) < 0.05) continue;
    const far = from.distanceTo(target);
    const hit = cast(walls, camera, from, target, far);
    if (!hit || hit.distance > far - 0.06) return [c.x, c.z];
  }
  return null;
}
export function aimAt([x, z], [tx, ty, tz], eye) {
  const dx = tx - x,
    dz = tz - z;
  return { x, z, yaw: Math.atan2(dx, -dz), pitch: Math.atan2(ty - eye, Math.hypot(dx, dz)), crouch: false };
}
