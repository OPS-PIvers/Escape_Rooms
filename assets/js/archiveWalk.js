// Metres in Three.js coordinates. Walls, drawers and hinges use the same
// dimensions as the export. The player is a sliding disc in the XZ plane.
const solid = [
  [-3.4, -3.4, -3.03, 3.4],
  [3.03, -3.4, 3.4, 3.4],
  [-3.4, -3.4, 3.4, -2.95],
  [-3.4, 2.91, -0.591, 3.43],
  [0.591, 2.91, 3.4, 3.43],
  [-3.4, 3.3, -1.22, 10.5],
  [1.22, 3.3, 3.4, 10.5],
  [0.807, 6.245, 1.406, 7.575],
  [-1.22, 9.99, -0.565, 10.9],
  [0.565, 9.99, 1.22, 10.9],
  // Desk, then the tucked chair. Leave an aisle along the window.
  [-1.2, -1.403, 1.2, -0.357],
  [-0.38, -2.068, 0.38, -1.382],
  [-2.96, -3.19, -1.69, -2.671],
  [1.685, -3.19, 2.96, -2.673],
  [-3.21, -1.212, -2.273, 1.211],
  [-3.19, 1.57, -2.392, 2.97],
  [-2.318, 1.157, -1.713, 1.972],
  [-2.644, -2.407, -2.1, -1.763],
  [2.203, -0.783, 3.2, 0.782],
  [2.176, 1.475, 3.057, 2.43],
  [1.36, 2.353, 2.621, 2.972],
  [2.335, -1.739, 2.811, -1.233],
  [-2.02, 2.215, -1.523, 2.727],
  [-4.6, 10.09, -0.58, 10.41],
  [0.58, 10.09, 4.6, 10.41],
  [-4.6, 10.21, -3.787, 15.5],
  [3.896, 10.21, 4.6, 15.5],
  [-4.6, 15.015, 4.6, 15.7],
  [-0.169, 14.451, 0.169, 15.1],
  [1.866, 10.7, 4.11, 11.913],
  [2.831, 11.878, 4.11, 12.86],
  [-3.644, 10.661, -2.708, 11.64],
  [-3.925, 13.098, -2.751, 14.14],
  [3.271, 13.886, 3.71, 14.362],
  ...[2.456, 0.866, -0.866, -2.456].map((x) => [
    x - 0.225,
    14.511,
    x + 0.225,
    15.09,
  ]),
];
const radius = 0.192;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function push(player, x, z) {
  let dx = player.x - x,
    dz = player.z - z;
  const d = Math.hypot(dx, dz);
  if (d >= radius || d < 1e-8) return;
  player.x += dx * (radius / d - 1);
  player.z += dz * (radius / d - 1);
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
function door(p, x, z, length, angle) {
  const dx = Math.cos(angle) * length,
    dz = Math.sin(angle) * length;
  const alpha = clamp(
    ((p.x - x) * dx + (p.z - z) * dz) / (length * length),
    0,
    1,
  );
  push(p, x + alpha * dx, z + alpha * dz);
}
function collisions(p, pose, drawers) {
  for (const bounds of solid) box(p, ...bounds);
  door(p, 0.619, 3.07, 1.242, Math.PI - (pose.office * Math.PI) / 2);
  door(p, 0.59, 10.169, 1.19, Math.PI - (pose.gate * Math.PI) / 2);
  if (pose.safe > 0.01)
    door(p, 2.214, -0.618, 1.223, Math.PI / 2 + pose.safe * 1.88);
  for (const [id, amount] of drawers) {
    if (amount < 0.02) continue;
    if (id.startsWith("file-")) {
      const z = (((Number(id.slice(5)) / 50) % 5) - 2) * -0.431;
      box(p, -2.39, z - 0.204, -2.237 + 0.391 * amount, z + 0.204);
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
