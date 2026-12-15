// Walking through the media center.
//
// The set is modelled in Blender (x east, y north, z up) and drawn in
// Three.js as (x, z, -y). Collision is kept in Three's ground plane: a
// player is a disc of `radius` at (x, z). Every obstacle is a box or an
// upright cylinder. The compact shelving ranges move, so their boxes are
// worked out from the pose each step. The numbers mirror
// art/media_center/*.py: change both together.

export const STAND = 1.58;
export const CROUCH = 1.02;
export const EYE = { stand: 1.475, crouch: 0.86 };
export const radius = 0.19;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const ease = (v) => v * v * (3 - 2 * v);

// Blender box (x0, x1, y0, y1) to a Three ground-plane box.
const B = (x0, x1, y0, y1, name = "") => ({ x0, x1, z0: -y1, z1: -y0, name });
const C = (x, y, r) => ({ x, z: -y, r });

// The compact shelving (shared.py): ranges 0..4 roll, 5 is fixed.
export const RANGE = { x0: 6.05, x1: 8.85, d: 0.62, aisle: 0.9, fixed: 3.62 };
// South face (Blender y) of range i with the open aisle at `a`, which
// may be fractional while the ranges roll: range i moves south as the
// aisle passes it.
export function rangeSouth(i, a) {
  if (i === 5) return RANGE.fixed;
  const y = RANGE.fixed - (5 - i) * RANGE.d;
  return y - RANGE.aisle * clamp(a - i, 0, 1);
}

// The classroom wing behind the half wall (furniture.py ROWS, TABLE_Y).
const ROWS = [10.4, 11.7, 13.0, 14.3];
const TABLE_Y = [-3.3, -1.5, 0.3, 2.1];
const HIGHTOP = [-7.9, 1.6];
const PUZZLE = [-0.9, 3.7];
const STUDY = [-1.475, 2.25];
const STUDY_CY = 7.6;

function build() {
  const out = [
    // Outer walls; the north wall keeps gaps for the two study doors.
    B(-9.4, -9, -6.4, 6.4),
    B(-9.4, 16.8, -6.4, -6),
    B(-9.4, -0.75, 6, 6.2),
    B(0.15, 0.65, 6, 6.2),
    B(1.55, 16.8, 6, 6.2),
    // The half wall to the classroom wing, open south of y = -2, and the
    // wing's window wall.
    B(9, 9.15, -2.0, 6.4),
    B(16.4, 16.8, -6.4, 6.4),
    // Study room partitions and back wall.
    B(-3.3, -3.2, 6, 8.9),
    B(0.34, 0.46, 6, 8.9),
    B(3.95, 4.05, 6, 8.9),
    B(-3.3, 4.05, 8.8, 8.95),
    // Circulation desk: the front counter and the north return.
    B(2.68, 3.48, -1.95, 2.12, "desk"),
    B(2.68, 4.75, 1.33, 2.17, "desk"),
    B(3.48, 4.0, -1.62, -1.08, "drawer"),
    // Copier, Chromebook cart, returns cart, book bin.
    B(1.95, 2.65, -3.33, -2.67, "copier"),
    B(8.28, 8.92, -1.8, -0.8, "chromebooks"),
    B(1.8, 2.3, -0.18, 0.78, "returns"),
    B(1.62, 2.38, -5.95, -5.35, "book-bin"),
    // The classroom wing: lectern, display, fiction bookcase.
    B(14.75, 16.05, 4.8, 5.5, "lectern"),
    B(15.55, 16.35, 3.15, 4.35, "display"),
    B(9.15, 9.55, 4.15, 5.05),
    // By the west windows: the second high-top and a low paperback shelf.
    B(HIGHTOP[0] - 0.5, HIGHTOP[0] + 0.5, HIGHTOP[1] - 1.2, HIGHTOP[1] + 1.2, "hightop"),
    B(-4.0, -2.4, -5.15, -4.65),
    // Low shelving, puzzle table, game shelf, the column.
    B(-8.5, -6.7, 5.35, 5.85),
    B(-6.5, -4.7, 5.35, 5.85),
    B(-4.35, -3.85, 2.6, 4.2),
    B(PUZZLE[0] - 1.2, PUZZLE[0] + 1.2, PUZZLE[1] - 0.5, PUZZLE[1] + 0.5, "puzzle-table"),
    B(4.05, 5.05, 5.6, 6.0, "games"),
    B(1.83, 2.27, 2.93, 3.37),
    // Door B stands open into the main floor.
    B(0.62, 0.98, 5.2, 6.05),
  ];
  for (const x of ROWS) for (const y of TABLE_Y) out.push(B(x - 0.3, x + 0.3, y - 0.75, y + 0.75));
  for (const x of STUDY) out.push(B(x - 0.9, x + 0.9, STUDY_CY - 0.45, STUDY_CY + 0.45));
  return out;
}
const solid = build();
const round = [
  ...ROWS.flatMap((x) => TABLE_Y.flatMap((y) => [C(x - 0.62, y - 0.38, 0.27), C(x - 0.62, y + 0.38, 0.27)])),
  ...[[-2.6, 0.7], [-1.7, 0.7], [-7.3, -1.6], [-6.4, -1.6], [-5.0, -3.9]].map(([x, y]) => C(x, y, 0.42)),
  ...[[-2.6, 0.05], [-1.6, 0.0], [-2.7, 1.35], [-1.5, 1.4], [-7.3, -2.25], [-6.3, -2.3], [-7.4, -0.95], [-6.4, -0.9], [-5.65, -3.95], [-4.35, -3.85]].map(([x, y]) => C(x, y, 0.27)),
  ...[-0.75, 0, 0.75].flatMap((dy) => [C(HIGHTOP[0] - 0.68, HIGHTOP[1] + dy, 0.22), C(HIGHTOP[0] + 0.68, HIGHTOP[1] + dy, 0.22)]),
  ...[-0.75, 0, 0.75].flatMap((dx) => [C(PUZZLE[0] + dx, PUZZLE[1] - 0.68, 0.22), C(PUZZLE[0] + dx, PUZZLE[1] + 0.68, 0.22)]),
  ...STUDY.flatMap((x) => [-0.5, 0.5].flatMap((dx) => [C(x + dx, STUDY_CY - 0.7, 0.26), C(x + dx, STUDY_CY + 0.7, 0.26)])),
  C(3.75, 0.4, 0.28),
  C(2.45, 2.8, 0.2),
];
// Door A shuts its doorway until it is unlocked.
const doorA = B(-0.75, 0.15, 5.98, 6.2, "door-a");
// Open, it swings out over the main floor like door B.
const doorAOpen = B(-0.14, 0.17, 5.18, 5.95, "door-a");

function overlaps(p, s) {
  const x = clamp(p.x, s.x0, s.x1),
    z = clamp(p.z, s.z0, s.z1);
  return Math.hypot(p.x - x, p.z - z) < radius - 1e-4;
}
function pushBox(p, s) {
  const x = clamp(p.x, s.x0, s.x1),
    z = clamp(p.z, s.z0, s.z1);
  if (p.x === x && p.z === z) {
    const edge = Math.min(x - s.x0, s.x1 - x, z - s.z0, s.z1 - z);
    if (x - s.x0 === edge) p.x = s.x0 - radius;
    else if (s.x1 - x === edge) p.x = s.x1 + radius;
    else if (z - s.z0 === edge) p.z = s.z0 - radius;
    else p.z = s.z1 + radius;
    return;
  }
  const dx = p.x - x,
    dz = p.z - z;
  const d = Math.hypot(dx, dz);
  if (d >= radius || d < 1e-8) return;
  p.x = x + (dx / d) * radius;
  p.z = z + (dz / d) * radius;
}
function pushRound(p, c) {
  const dx = p.x - c.x,
    dz = p.z - c.z;
  const d = Math.hypot(dx, dz);
  const r = c.r + radius;
  if (d >= r || d < 1e-8) return;
  p.x = c.x + (dx / d) * r;
  p.z = c.z + (dz / d) * r;
}
// Each range, wheel included, at its current place.
// While they roll, `pose.shift[i]` says how far south range i has gone.
export function ranges(pose) {
  const a = pose?.aisle ?? 0;
  const out = [];
  for (let i = 0; i < 6; i++) {
    const y = pose?.shift && i < 5 ? rangeSouth(i, 0) - pose.shift[i] : rangeSouth(i, a);
    out.push(B(RANGE.x0 - 0.17, RANGE.x1 + 0.2, y, y + RANGE.d, "range-" + i));
  }
  return out;
}
function collide(p, pose) {
  for (const s of solid) if (overlaps(p, s)) pushBox(p, s);
  for (const s of ranges(pose)) if (overlaps(p, s)) pushBox(p, s);
  const door = pose?.doorA > 0.5 ? doorAOpen : doorA;
  if (overlaps(p, door)) pushBox(p, door);
  for (const c of round) pushRound(p, c);
}

// Move the player by (dx, dz) in small steps.
export function walk(player, dx, dz, pose) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.05));
  for (let i = 0; i < steps; i++) {
    player.x += dx / steps;
    player.z += dz / steps;
    collide(player, pose);
    collide(player, pose);
  }
}
// A rolling range can catch the player: push them along with it, or out
// to the open side if they stand where a range is going.
export function shove(player, pose) {
  collide(player, pose);
}
export function settle(player) {
  player.height = player.crouch ? CROUCH : STAND;
  return false;
}
export function posture(player) {
  return player.crouch ? "crouch" : "stand";
}
export function clampToWorld(player, pose) {
  collide(player, pose);
}
// Is the player standing in the open aisle (Blender y between the two
// ranges beside it, x along the ranges)?
export function inAisle(player, pose) {
  const a = Math.round(pose?.aisle ?? 0);
  const y = -player.z;
  if (player.x < RANGE.x0 - 0.1 || player.x > RANGE.x1) return null;
  const south = a === 0 ? -9 : rangeSouth(a - 1, a) + RANGE.d;
  const north = rangeSouth(a, a);
  return y > south && y < north ? a : null;
}

// Research day: you've been at the café tables, and the copier just woke up.
export const startPose = () => ({
  x: -1.6,
  z: 1.2,
  feet: 0,
  height: STAND,
  yaw: 2.0,
  pitch: -0.08,
  crouch: false,
});
