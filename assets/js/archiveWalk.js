// Metres in Three.js coordinates. Walls, drawers and hinges use the same
// dimensions as the export. The player is a sliding disc in the XZ plane.
const solid = [
  [-3.4, -3.4, -3.03, 3.4],
  [3.03, -3.4, 3.4, 3.4],
  [-3.4, -3.4, 3.4, -2.95],
  [-3.4, 2.91, -0.591, 3.43],
  [0.591, 2.91, 3.4, 3.43],
  [-3.4, 3.3, -1.22, 10.41],
  [1.22, 3.3, 3.4, 10.41],
  [0.807, 6.245, 1.406, 7.575],
  [1.078, 8.24, 1.22, 9.77],
  // The screen on each side of the quay door.
  [-1.22, 9.97, -0.605, 10.45],
  [0.605, 9.97, 1.22, 10.45],
  // Desk, then the tucked chair. Leave an aisle along the window.
  [-1.2, -1.403, 1.2, -0.357],
  [-0.38, -2.068, 0.38, -1.382],
  [-2.96, -3.19, -1.69, -2.671],
  [1.685, -3.19, 2.96, -2.673],
  [-3.21, -1.212, -2.273, 1.211],
  [-3.19, 1.57, -2.392, 2.97],
  [-2.318, 1.157, -1.713, 1.972],
  [-2.644, -2.407, -2.1, -1.763],
  [-3.16, -2.75, -2.588, -1.632],
  [2.203, -0.783, 3.2, 0.782],
  [2.176, 1.475, 3.057, 2.43],
  [1.36, 2.353, 2.621, 2.972],
  [1.94, -2.165, 3.08, -0.946],
  [-2.07, 2.08, -1.235, 2.727],
  // Stage 4: the brick yard, then the freight and the watchman's corner.
  [-4.6, 10.09, -0.605, 10.45],
  [0.605, 10.09, 4.6, 10.45],
  [-4.6, 10.21, -3.9, 15.5],
  [3.9, 10.21, 4.6, 15.5],
  [-4.6, 13.66, -3.86, 14.1],
  [3.86, 13.66, 4.6, 14.1],
  [-4.6, 15.015, 4.6, 15.7],
  [-0.2, 14.4, 0.2, 15.1],
  [1.79, 10.74, 3.95, 11.83],
  [3.09, 11.88, 3.95, 12.72],
  [1.81, 12.23, 2.59, 13.01],
  [-3.95, 10.62, -2.84, 11.57],
  [-3.95, 11.22, -3.62, 12.99],
  [-3.95, 12.69, -3.2, 13.32],
  [-3.34, 13.1, -2.7, 13.74],
  [-3.65, 14.15, -3.15, 14.65],
  [3.15, 14.15, 3.65, 14.65],
  ...[2.456, 0.866, -0.866, -2.456].map((x) => [
    x - 0.225,
    14.46,
    x + 0.225,
    15.09,
  ]),
];
const radius = 0.192;
// Butt hinges: the pin stands just proud of the face that opens, so the
// slab folds back clear of its posts. `back` is how far behind the pin the
// middle of the slab hangs. The view, the collisions and the tests share these.
export const HINGES = {
  "office-door": { x: 0.6185, z: 3.17, back: 0.091 },
  gate: { x: 0.5965, z: 10.234, back: 0.056 },
};
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const ease = (v) => v * v * (3 - 2 * v);
// Keep the moving collision geometry and the rendered hinges in lockstep.
// A fully swung safe would intersect the right pedestal on the new desk.
export const swing = (v) => Math.PI * 0.5 * ease(v);
export const safeSwing = (v) => 1.2 * ease(Math.max(0, (v - 0.23) / 0.77));
function push(player, x, z, clearance = radius) {
  let dx = player.x - x,
    dz = player.z - z;
  const d = Math.hypot(dx, dz);
  if (d >= clearance || d < 1e-8) return;
  player.x += dx * (clearance / d - 1);
  player.z += dz * (clearance / d - 1);
}
function box(p, loX, loZ, hiX, hiZ) {
  const x = clamp(p.x, loX, hiX),
    z = clamp(p.z, loZ, hiZ);
  if (p.x === x && p.z === z) {
    const edge = Math.min(x - loX, hiX - x, z - loZ, hiZ - z);
    if (x - loX === edge) p.x = loX - radius;
    else if (hiX - x === edge) p.x = hiX + radius;
    else if (z - loZ === edge) p.z = loZ - radius;
    else p.z = hiZ + radius;
  } else push(p, x, z);
}
function door(p, x, z, length, angle, kind) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const dx = c * length,
    dz = s * length;
  const alpha = clamp(
    ((p.x - x) * dx + (p.z - z) * dz) / (length * length),
    0,
    1,
  );
  const ax = x + alpha * dx,
    az = z + alpha * dz;
  if (kind === "safe") {
    // Include the depth of the steel door, rear boltwork and projecting wheel.
    push(p, ax, az, radius + 0.134);
    return;
  }
  const along = kind === "gate" ? 1.048 : 1.11;
  const hx = x + c * along,
    hz = z + s * along;
  for (const side of [-1, 1]) {
    const reach = side * (kind === "gate" ? 0.214 : 0.158);
    push(p, hx + reach * s, hz - reach * c, radius + 0.048);
  }
  push(p, ax, az, radius + 0.026);
}
function hung(p, { x, z, back }, length, turn, kind) {
  const px = x - back * Math.sin(turn),
    pz = z - back * Math.cos(turn);
  door(p, px, pz, length, Math.PI - turn, kind);
}
function collisions(p, pose, drawers) {
  for (const bounds of solid) box(p, ...bounds);
  // The fronds extend considerably further into the aisle than the pot.
  push(p, 2.57, -1.485, radius + 0.638);
  hung(p, HINGES["office-door"], 1.242, swing(pose.office), "office");
  hung(p, HINGES.gate, 1.194, swing(pose.gate), "gate");
  door(p, 2.183, -0.618, 1.223, Math.PI / 2 + safeSwing(pose.safe), "safe");
  for (const [id, progress] of drawers) {
    const amount = ease(progress);
    if (amount < 0.02) continue;
    if (id.startsWith("file-")) {
      const z = (((Number(id.slice(5)) / 50) % 5) - 2) * -0.431;
      box(p, -2.39, z - 0.204, -2.237 + 0.398 * amount, z + 0.204);
    } else {
      const x = id[5] === "1" ? -0.82 : 0.82;
      box(p, x - 0.244, -1.344 - amount * 0.39, x + 0.244, -1.28);
    }
  }
}
export function walk(player, dx, dz, pose, drawers) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.065));
  for (let i = 0; i < steps; i++) {
    player.x += dx / steps;
    player.z += dz / steps;
    collisions(player, pose, drawers);
  }
}
export const startPose = () => ({
  x: 0,
  z: 1.13,
  yaw: 0,
  pitch: -0.211,
  crouch: false,
});
