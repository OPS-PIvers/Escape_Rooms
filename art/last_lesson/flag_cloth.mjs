// Hangs the school flag: a small cloth simulation, run once by hand, whose
// result is the drape in assets/js/lesson/flagCloth.js.
//   node art/last_lesson/flag_cloth.mjs
// The hoist is tied to the staff at x = 0; the free end is let go and falls
// (y up, -x away from the staff, z out into the room).
import { writeFileSync } from "node:fs";

const W = 0.9, H = 0.6, NX = 60, NY = 40, STAFF = 0.016;
const THICK = 0.0105; // cloth keeps this far from itself
const dx = W / NX, dy = H / NY, n = (NX + 1) * (NY + 1);
const at = (i, j) => j * (NX + 1) + i;
const p = new Float64Array(n * 3), q = new Float64Array(n * 3), hold = new Uint8Array(n);
for (let j = 0; j <= NY; j++)
  for (let i = 0; i <= NX; i++) {
    const k = at(i, j) * 3, u = i / NX, v = j / NY;
    p[k] = -(STAFF + 0.004) - i * dx * 0.97;
    p[k + 1] = v * H;
    p[k + 2] = 0.03 * Math.sin(u * 13 + v * 2.2) * Math.min(1, u * 5) + 0.012 * Math.sin(u * 29 - v * 5) * u;
    if (i === 0) hold[at(i, j)] = 1;
  }
q.set(p);
const links = [];
const link = (a, b, stiff, most = false) => {
  const d = Math.hypot(...[0, 1, 2].map((c) => p[a * 3 + c] - p[b * 3 + c]));
  links.push([a, b, most ? most : d, stiff]);
};
for (let j = 0; j <= NY; j++)
  for (let i = 0; i <= NX; i++) {
    if (i < NX) link(at(i, j), at(i + 1, j), 1, dx);
    if (j < NY) link(at(i, j), at(i, j + 1), 1, dy);
    if (i < NX && j < NY) {
      link(at(i, j), at(i + 1, j + 1), 0.25, Math.hypot(dx, dy));
      link(at(i + 1, j), at(i, j + 1), 0.25, Math.hypot(dx, dy));
    }
    // Bending: a woollen bunting resists tight creases.
    for (const s of [2, 4]) {
      if (i + s <= NX) link(at(i, j), at(i + s, j), s === 2 ? 0.2 : 0.03, s * dx);
      if (j + s <= NY) link(at(i, j), at(i, j + s), s === 2 ? 0.2 : 0.03, s * dy);
    }
  }
// The hem is doubled over and holds its line better than the field.
for (let i = 0; i < NX - 1; i++) for (const j of [0, NY]) link(at(i, j), at(i + 2, j), 0.35, 2 * dx);

const dt = 1 / 240, steps = 240 * 7;
for (let s = 0; s < steps; s++) {
  const drag = 1 - 0.006 - (s > steps * 0.7 ? 0.02 : 0);
  for (let i = 0; i < n; i++) {
    if (hold[i]) continue;
    for (let c = 0; c < 3; c++) {
      const k = i * 3 + c, v = (p[k] - q[k]) * drag;
      q[k] = p[k];
      p[k] += Math.max(-0.006, Math.min(0.006, v)) - (c === 1 ? 9.8 * dt * dt : 0);
    }
  }
  const cells = new Map();
  if (s % 2 === 0)
    for (let i = 0; i < n; i++) {
      const key = Math.floor(p[i * 3] / THICK) * 73856093 ^ Math.floor(p[i * 3 + 1] / THICK) * 19349663 ^ Math.floor(p[i * 3 + 2] / THICK) * 83492791;
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(i);
    }
  for (let pass = 0; pass < 14; pass++) {
    for (const [a, b, d, stiff] of links) {
      const A = a * 3, B = b * 3;
      const x = p[B] - p[A], y = p[B + 1] - p[A + 1], z = p[B + 2] - p[A + 2];
      const l = Math.hypot(x, y, z) || 1e-9;
      const wa = hold[a] ? 0 : 1, wb = hold[b] ? 0 : 1;
      if (!wa && !wb) continue;
      const f = (stiff * (l - d)) / l / (wa + wb);
      p[A] += x * f * wa; p[A + 1] += y * f * wa; p[A + 2] += z * f * wa;
      p[B] -= x * f * wb; p[B + 1] -= y * f * wb; p[B + 2] -= z * f * wb;
    }
    if (s % 2 === 0 && pass % 5 === 4)
      for (let i = 0; i < n; i++) {
        const gx = Math.floor(p[i * 3] / THICK), gy = Math.floor(p[i * 3 + 1] / THICK), gz = Math.floor(p[i * 3 + 2] / THICK);
        for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++)
          for (const m of cells.get((gx + a) * 73856093 ^ (gy + b) * 19349663 ^ (gz + c) * 83492791) || []) {
            if (m <= i) continue;
            const x = p[m * 3] - p[i * 3], y = p[m * 3 + 1] - p[i * 3 + 1], z = p[m * 3 + 2] - p[i * 3 + 2];
            const l = Math.hypot(x, y, z) || 1e-9;
            if (l >= THICK) continue;
            const wa = hold[i] ? 0 : 1, wb = hold[m] ? 0 : 1;
            if (!wa && !wb) continue;
            const f = (0.6 * (l - THICK)) / l / (wa + wb);
            p[i * 3] += x * f * wa; p[i * 3 + 1] += y * f * wa; p[i * 3 + 2] += z * f * wa;
            p[m * 3] -= x * f * wb; p[m * 3 + 1] -= y * f * wb; p[m * 3 + 2] -= z * f * wb;
          }
      }
    // The staff.
    for (let i = 0; i < n; i++) {
      if (hold[i]) continue;
      const r = Math.hypot(p[i * 3], p[i * 3 + 2]) || 1e-9, clear = STAFF + 0.005;
      if (r < clear) {
        p[i * 3] *= clear / r;
        p[i * 3 + 2] *= clear / r;
      }
    }
  }
}
const lo = [0, 1, 2].map((c) => Math.min(...p.filter((_, k) => k % 3 === c)));
const hi = [0, 1, 2].map((c) => Math.max(...p.filter((_, k) => k % 3 === c)));
console.log("from", lo.map((v) => v.toFixed(3)), "to", hi.map((v) => v.toFixed(3)));
const out = new Int16Array(n * 3).map((_, k) => Math.round(p[k] * 20000));
writeFileSync(
  new URL("../../assets/js/lesson/flagCloth.js", import.meta.url),
  `// The hanging school flag, draped by art/last_lesson/flag_cloth.mjs (don't edit):\n// (NX + 1) x (NY + 1) points from the bottom of the hoist, as 1/20000 m int16.\nexport const NX = ${NX},\n  NY = ${NY};\nexport const drape =\n  "${Buffer.from(out.buffer).toString("base64")}";\n`,
);
