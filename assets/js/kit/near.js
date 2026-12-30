// Finds what a line meets, and what lies in a small box, in a room of a
// million triangles, quickly enough to ask on every frame.
//
// Three's own raycaster tests every triangle of any object whose box the line
// crosses, and a wall's box is the whole room. Here each object's triangles are
// kept in runs of 96 with a box round each run (built the first time the object
// is met), so a line or a box looks at a few hundred of them.
import * as T from "../../vendor/three.module.min.js";

const RUN = 96;
const kept = new WeakMap();
function runs(geometry) {
  const pos = geometry.attributes.position;
  const version = pos.version ?? pos.data?.version;
  let r = kept.get(geometry);
  // A sheet of paper that bends is measured again when its corners move.
  if (r?.version === version && r.of === pos) return r;
  const index = geometry.index?.array;
  const corners = index ? index.length : pos.count;
  const boxes = new Float32Array(Math.ceil(corners / (RUN * 3)) * 6);
  const plain = !pos.isInterleavedBufferAttribute && !pos.normalized;
  const p = plain ? pos.array : Float32Array.from({ length: pos.count * 3 }, (_, i) => pos.getComponent((i / 3) | 0, i % 3));
  for (let b = 0, i = 0; i < corners; b += 6) {
    boxes.fill(Infinity, b, b + 3);
    boxes.fill(-Infinity, b + 3, b + 6);
    for (const end = Math.min(corners, i + RUN * 3); i < end; i++) {
      const v = (index ? index[i] : i) * 3;
      for (let k = 0; k < 3; k++) {
        const x = p[v + k];
        if (x < boxes[b + k]) boxes[b + k] = x;
        if (x > boxes[b + k + 3]) boxes[b + k + 3] = x;
      }
    }
  }
  // Kept here and not on the geometry, where three's own raycaster would
  // go on trusting it after the corners have moved.
  const whole = new Float32Array([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
  for (let b = 0; b < boxes.length; b++) whole[b % 6] = b % 6 < 3 ? Math.min(whole[b % 6], boxes[b]) : Math.max(whole[b % 6], boxes[b]);
  r = { p, index, corners, boxes, whole, version, of: pos };
  kept.set(geometry, r);
  return r;
}

const inverse = new T.Matrix4(),
  o = new T.Vector3(),
  d = new T.Vector3(),
  box = new T.Box3(),
  world = new T.Box3(),
  a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3();

function crosses(boxes, i, ox, oy, oz, ix, iy, iz, far) {
  let t0 = 0,
    t1 = far;
  let u = (boxes[i] - ox) * ix,
    v = (boxes[i + 3] - ox) * ix;
  t0 = Math.max(t0, Math.min(u, v));
  t1 = Math.min(t1, Math.max(u, v));
  u = (boxes[i + 1] - oy) * iy;
  v = (boxes[i + 4] - oy) * iy;
  t0 = Math.max(t0, Math.min(u, v));
  t1 = Math.min(t1, Math.max(u, v));
  u = (boxes[i + 2] - oz) * iz;
  v = (boxes[i + 5] - oz) * iz;
  return Math.max(t0, Math.min(u, v)) <= Math.min(t1, Math.max(u, v));
}
// The nearest thing a line meets: { object, distance, point, normal, corners,
// weights }, or null. `direction` is a unit vector.
export function meet(objects, origin, direction, far = 5) {
  let best = far,
    found = null;
  for (const object of objects) {
    const { geometry, matrixWorld } = object;
    if (!geometry?.attributes?.position) continue;
    inverse.copy(matrixWorld).invert();
    o.copy(origin).applyMatrix4(inverse);
    // Not made a unit again, so distances stay in the world's metres.
    const e = inverse.elements,
      { x, y, z } = direction;
    d.set(e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z);
    const ix = 1 / (d.x || 1e-12),
      iy = 1 / (d.y || 1e-12),
      iz = 1 / (d.z || 1e-12);
    const { p, index, corners, boxes, whole } = runs(geometry);
    if (!crosses(whole, 0, o.x, o.y, o.z, ix, iy, iz, best)) continue;
    const side = object.material?.side;
    for (let r = 0, i = 0; i < corners; r += 6, i += RUN * 3) {
      if (!crosses(boxes, r, o.x, o.y, o.z, ix, iy, iz, best)) continue;
      for (let j = i, end = Math.min(corners, i + RUN * 3); j < end; j += 3) {
        const A = (index ? index[j] : j) * 3,
          B = (index ? index[j + 1] : j + 1) * 3,
          C = (index ? index[j + 2] : j + 2) * 3;
        const ax = p[A], ay = p[A + 1], az = p[A + 2];
        const ux = p[B] - ax, uy = p[B + 1] - ay, uz = p[B + 2] - az;
        const vx = p[C] - ax, vy = p[C + 1] - ay, vz = p[C + 2] - az;
        const px = d.y * vz - d.z * vy, py = d.z * vx - d.x * vz, pz = d.x * vy - d.y * vx;
        const det = ux * px + uy * py + uz * pz;
        if (side === T.DoubleSide ? Math.abs(det) < 1e-14 : det < 1e-14) continue;
        const sx = o.x - ax, sy = o.y - ay, sz = o.z - az;
        const m = (sx * px + sy * py + sz * pz) / det;
        if (m < 0 || m > 1) continue;
        const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux;
        const n = (d.x * qx + d.y * qy + d.z * qz) / det;
        if (n < 0 || m + n > 1) continue;
        const t = (vx * qx + vy * qy + vz * qz) / det;
        if (t <= 0 || t >= best) continue;
        best = t;
        found = { object, distance: t, corners: [A / 3, B / 3, C / 3], weights: [1 - m - n, m, n] };
      }
    }
  }
  if (!found) return null;
  found.point = new T.Vector3().copy(direction).multiplyScalar(found.distance).add(origin);
  const { p } = runs(found.object.geometry);
  const [A, B, C] = found.corners;
  a.fromArray(p, A * 3);
  b.fromArray(p, B * 3).sub(a);
  c.fromArray(p, C * 3).sub(a);
  found.normal = b.clone().cross(c).transformDirection(found.object.matrixWorld);
  if (found.normal.dot(direction) > 0) found.normal.negate();
  return found;
}
// Every triangle with some part of its own box inside `region` (a Box3), as
// flat world positions, nine numbers each. Leave objects out with `skip`.
export function within(objects, region) {
  const out = [];
  for (const object of objects) {
    const { geometry, matrixWorld } = object;
    if (!geometry?.attributes?.position) continue;
    const { p, index, corners, boxes, whole } = runs(geometry);
    world.min.fromArray(whole);
    world.max.fromArray(whole, 3);
    if (!world.applyMatrix4(matrixWorld).intersectsBox(region)) continue;
    box.copy(region).applyMatrix4(inverse.copy(matrixWorld).invert());
    const { min, max } = box;
    for (let r = 0, i = 0; i < corners; r += 6, i += RUN * 3) {
      if (boxes[r] > max.x || boxes[r + 1] > max.y || boxes[r + 2] > max.z || boxes[r + 3] < min.x || boxes[r + 4] < min.y || boxes[r + 5] < min.z) continue;
      for (let j = i, end = Math.min(corners, i + RUN * 3); j < end; j += 3) {
        a.fromArray(p, (index ? index[j] : j) * 3).applyMatrix4(matrixWorld);
        b.fromArray(p, (index ? index[j + 1] : j + 1) * 3).applyMatrix4(matrixWorld);
        c.fromArray(p, (index ? index[j + 2] : j + 2) * 3).applyMatrix4(matrixWorld);
        if (Math.max(a.x, b.x, c.x) < region.min.x || Math.min(a.x, b.x, c.x) > region.max.x) continue;
        if (Math.max(a.y, b.y, c.y) < region.min.y || Math.min(a.y, b.y, c.y) > region.max.y) continue;
        if (Math.max(a.z, b.z, c.z) < region.min.z || Math.min(a.z, b.z, c.z) > region.max.z) continue;
        out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      }
    }
  }
  return out;
}
// The height of the highest triangle under or over (x, z), or -Infinity.
export function heightAt(tris, x, z) {
  let top = -Infinity;
  for (let i = 0; i < tris.length; i += 9) {
    const ax = tris[i] - x, az = tris[i + 2] - z;
    const bx = tris[i + 3] - x, bz = tris[i + 5] - z;
    const cx = tris[i + 6] - x, cz = tris[i + 8] - z;
    const u = bx * cz - bz * cx, v = cx * az - cz * ax, w = ax * bz - az * bx;
    if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue;
    const s = u + v + w;
    if (Math.abs(s) < 1e-12) continue;
    top = Math.max(top, (u * tris[i + 1] + v * tris[i + 4] + w * tris[i + 7]) / s);
  }
  return top;
}
