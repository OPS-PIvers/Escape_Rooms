// Walking through the museum.
//
// The set is modelled in Blender (x east, y north, z up) and drawn in
// Three.js as (x, z, -y). The floor a player can stand on comes from the
// model itself: art/second_copy/walkmap.py writes walk.json, a 5 cm grid
// of every cell a wall or a standing prop blocks. A player is a disc of
// `radius`; a step that would touch a blocked cell slides along it. The
// two doors the game opens (the storage keypad door and the stair door)
// are shut here until their state says otherwise.
import { asset } from "../archiveModel.js";
import { steady } from "../kit/steady.js";

export const STAND = 1.58;
export const CROUCH = 1.02;
export const EYE = { stand: 1.475, crouch: 0.86 };
export const radius = 0.19;
export const ease = (v) => v * v * (3 - 2 * v);

// Plan measurements mirrored from art/second_copy/shared.py.
export const PLAN = {
  storeDoor: { x0: -0.5, x1: 0.5, y0: 37.36, y1: 37.7 },
  stairDoor: { x0: 2.9, x1: 3.32, y0: 43.68, y1: 44.68 },
  // Where each floor is, for footsteps: the galleries' oak boards, three
  // rooms down each side of the hall, and the storage concrete.
  galleries: { x0: 4.4, x1: 12.6, y0: 0.2, y1: 23.8 },
  storeY: 37.68,
};

let grid = null;
// Where legs, bases and trunks stand (walkmap.py): x, y, half sizes, turn,
// 1 for a round one, and the height of the floor under it.
export const feet = () => grid?.feet || [];
export async function loadFloor(url = "assets/second_copy/walk.json") {
  const data = await new Response(await steady(asset(url))).json();
  const cells = new Uint8Array(data.nx * data.ny);
  data.rows.forEach((runs, i) => {
    let j = 0,
      blocked = false;
    for (const n of runs) {
      if (blocked) cells.fill(1, i * data.nx + j, i * data.nx + j + n);
      j += n;
      blocked = !blocked;
    }
  });
  grid = { ...data, cells };
  return grid;
}

function doorBlocks(x, y, pose) {
  for (const [key, box] of [
    ["store", PLAN.storeDoor],
    ["stair", PLAN.stairDoor],
  ]) {
    if ((pose?.[key] ?? 0) > 0.5) continue;
    if (x > box.x0 && x < box.x1 && y > box.y0 && y < box.y1) return true;
  }
  return false;
}
function blocked(x, y, pose) {
  if (!grid) return false;
  const j = Math.floor((x - grid.x0) / grid.cell),
    i = Math.floor((y - grid.y0) / grid.cell);
  if (i < 0 || j < 0 || i >= grid.ny || j >= grid.nx) return true;
  return grid.cells[i * grid.nx + j] === 1 || doorBlocks(x, y, pose);
}
// Furniture the game adds to the modelled set: boxes in Three (x0, x1, z0, z1).
export const added = [];
// Does a disc at Three (x, z) touch anything?
export function hits(x, z, pose) {
  const y = -z;
  if (blocked(x, y, pose)) return true;
  for (const b of added) if (Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.z0 - z, 0, z - b.z1)) < radius) return true;
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    if (blocked(x + Math.cos(a) * radius, y + Math.sin(a) * radius, pose)) return true;
  }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.3;
    if (blocked(x + Math.cos(a) * radius * 0.55, y + Math.sin(a) * radius * 0.55, pose)) return true;
  }
  return false;
}

// Move the player by (dx, dz) in small steps, sliding along whatever blocks.
export function walk(player, dx, dz, pose) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.04));
  const sx = dx / steps,
    sz = dz / steps;
  for (let i = 0; i < steps; i++) {
    if (!hits(player.x + sx, player.z + sz, pose)) {
      player.x += sx;
      player.z += sz;
    } else if (!hits(player.x + sx, player.z, pose)) player.x += sx;
    else if (!hits(player.x, player.z + sz, pose)) player.z += sz;
  }
}
// Nudge a player standing inside something (a restored save, a teleport)
// to the nearest free spot.
export function clampToWorld(player, pose) {
  if (!hits(player.x, player.z, pose)) return;
  for (let r = 0.05; r < 2; r += 0.05)
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const x = player.x + Math.cos(a) * r,
        z = player.z + Math.sin(a) * r;
      if (!hits(x, z, pose)) {
        player.x = x;
        player.z = z;
        return;
      }
    }
}
export function settle(player) {
  player.height = player.crouch ? CROUCH : STAND;
}
export function posture(player) {
  return player.crouch ? "crouch" : "stand";
}
export function floorAt(player) {
  const y = -player.z,
    g = PLAN.galleries;
  const x = Math.abs(player.x);
  if (x > g.x0 && x < g.x1 && y > g.y0 && y < g.y1) return "wood";
  return y > PLAN.storeY ? "concrete" : "stone";
}

// Two o'clock, in Gallery III at the rope before the empty case.
export const startPose = () => ({
  x: -7.75,
  z: -4.0,
  height: STAND,
  yaw: -Math.PI / 2,
  pitch: -0.16,
  crouch: false,
});
