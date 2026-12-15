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

// The room follows the teacher's floor plan (art/media_center/shared.py).
// The offices, the desk and the shelving were modelled in a frame turned
// a quarter turn from the plan; Blender (x, y) there lands at (-y, x).
// BT and CT take boxes and circles in that turned frame; BP and CP in the
// plan. Both give Three ground-plane shapes in the plan.
const BT = (x0, x1, y0, y1, name = "") => ({ x0: -y1, x1: -y0, z0: -x1, z1: -x0, name });
const CT = (x, y, r) => ({ x: -y, z: -x, r });
const BP = (x0, x1, y0, y1, name = "") => ({ x0, x1, z0: -y1, z1: -y0, name });
const CP = (x, y, r) => ({ x, z: -y, r });
// A Three point in the plan, back into the turned frame (Three axes).
export const turned = (p) => ({ x: -p.z, y: p.y, z: p.x });

// The compact shelving (shared.py, turned frame): ranges 0..4 roll, 5 is fixed.
export const RANGE = { x0: 6.05, x1: 8.85, d: 0.62, aisle: 0.9, fixed: 3.62 };
// South face (turned Blender y) of range i with the open aisle at `a`,
// which may be fractional while the ranges roll: range i moves as the
// aisle passes it.
export function rangeSouth(i, a) {
  if (i === 5) return RANGE.fixed;
  const y = RANGE.fixed - (5 - i) * RANGE.d;
  return y - RANGE.aisle * clamp(a - i, 0, 1);
}

// Plan frame (shared.py).
const CLASS_COLS = [2.9, 4.65, 6.4, 8.15];
const CLASS_ROWS = [7.75, 6.8, 5.85, 4.9];
const HIGHTOPS = [[-3.15, 2.6], [-3.15, 0.25], [-3.15, -2.1]];
const CAFES = [[4.2, -1.2], [5.05, -1.2], [6.9, -2.9], [7.75, -2.9], [6.2, 1.0]];
const SEATS = [[4.2, -1.85], [5.1, -1.9], [4.1, -0.55], [5.0, -0.5], [6.9, -3.55], [7.8, -3.6], [6.8, -2.25], [7.7, -2.2], [5.55, 1.0], [6.85, 1.1]];
// Turned frame.
const STUDY = [-1.475, 2.25];
const STUDY_CY = 7.6;
// The office you can walk into (art/media_center/office.py), turned frame.
const OFFICE = { x0: 4.085, x1: 6.48, back: 9.3, door: [4.25, 5.15] };
const DESK_X = 4.3;

function build() {
  const out = [
    // Plan: the outer walls, the half wall and the classroom's fittings.
    BP(-9.5, 10.9, 9.0, 9.4),
    BP(10.5, 10.9, -5.9, 9.4),
    BP(-9.5, 10.9, -5.9, -5.5),
    BP(1.95, 2.1, 4.3, 9.0),
    BP(3.6, 5.6, 8.42, 9.0, "display"),
    BP(2.0, 3.3, 8.2, 8.9, "lectern"),
    BP(10.1, 10.5, 6.15, 7.05),
    // The low shelves.
    BP(-4.5, -2.7, -5.35, -4.85),
    BP(-2.3, -0.5, -5.35, -4.85),
    BP(-0.85, -0.35, -2.7, -1.1, "shelf-2"),
    BP(8.35, 8.85, -1.4, 0.2),
    // Turned: the office fronts with the doorways of Study Rooms A and B.
    BT(-5.6, -0.75, 6, 6.2),
    BT(0.15, 0.65, 6, 6.2),
    BT(1.55, OFFICE.door[0], 6, 6.2),
    BT(OFFICE.door[1], 9.1, 6, 6.2),
    // Study room partitions and back wall.
    BT(-3.3, -3.2, 6, 9.4),
    BT(0.34, 0.46, 6, 9.4),
    BT(3.95, OFFICE.x0, 6, 9.4),
    BT(OFFICE.x1, 6.6, 6, 9.4),
    BT(-5.6, 9.1, OFFICE.back, 9.45),
    // The office: its U-shaped desk (run, leg, peninsula), task chair,
    // guest chair, wastebasket and backpack.
    BT(5.83, OFFICE.x1, 7.2, OFFICE.back, "office-desk"),
    BT(4.75, 5.83, 8.65, OFFICE.back, "office-desk"),
    BT(5.25, 5.83, 7.2, 7.85, "office-desk"),
    BT(4.84, 5.12, 7.44, 7.66, "office-bin"),
    // The circulation desk, its drawer, the copier, the Chromebook cart,
    // the returns cart, the book bin, the pillar and the game shelf.
    BT(DESK_X - 0.07, DESK_X + 0.73, -1.95, 3.07, "desk"),
    BT(DESK_X + 0.73, DESK_X + 1.25, -1.62, -1.08, "drawer"),
    BT(1.6, 2.3, -1.63, -0.97, "copier"),
    BT(5.37, 6.33, -1.95, -1.29, "chromebooks"),
    BT(DESK_X - 0.7, DESK_X - 0.2, 3.02, 3.98, "returns"),
    BT(DESK_X - 0.83, DESK_X - 0.07, -1.68, -1.08, "book-bin"),
    BT(1.73, 2.17, -0.52, -0.08),
    BT(5.3, 6.3, 5.6, 6.0, "games"),
    // Door B stands open into the main floor.
    BT(0.62, 0.98, 5.2, 6.05),
  ];
  for (const y of CLASS_ROWS) for (const x of CLASS_COLS) out.push(BP(x - 0.75, x + 0.75, y - 0.3, y + 0.3));
  for (const [x, y] of HIGHTOPS) out.push(BP(x - 0.5, x + 0.5, y - 0.9, y + 0.9));
  for (const x of STUDY) out.push(BT(x - 0.9, x + 0.9, STUDY_CY - 0.45, STUDY_CY + 0.45));
  return out;
}
const solid = build();
const round = [
  ...CLASS_ROWS.flatMap((y) => CLASS_COLS.flatMap((x) => [CP(x - 0.38, y - 0.42, 0.25), CP(x + 0.38, y - 0.42, 0.25)])),
  ...CAFES.map(([x, y]) => CP(x, y, 0.42)),
  ...SEATS.map(([x, y]) => CP(x, y, 0.27)),
  ...HIGHTOPS.flatMap(([x, y]) => [-0.45, 0.45].flatMap((dy) => [CP(x - 0.68, y + dy, 0.22), CP(x + 0.68, y + dy, 0.22)])),
  ...STUDY.flatMap((x) => [-0.5, 0.5].flatMap((dx) => [CT(x + dx, STUDY_CY - 0.7, 0.26), CT(x + dx, STUDY_CY + 0.7, 0.26)])),
  CT(DESK_X + 0.8, 0.4, 0.28),
  CT(5.2, 8.25, 0.3),
  CT(5.55, 6.72, 0.27),
  CT(4.45, 9.0, 0.17),
  CP(-0.35, 1.65, 0.2),
];
// The office door: shut across its doorway, or swung in against the
// office wall beside the window (hinged on its north jamb).
const officeShut = BT(OFFICE.door[0], OFFICE.door[1], 5.98, 6.2, "door-office");
const officeOpen = BT(5.08, 5.2, 6.05, 6.9, "door-office");
// Door A shuts its doorway until it is unlocked.
const doorA = BT(-0.75, 0.15, 5.98, 6.2, "door-a");
// Open, it swings out over the main floor like door B.
const doorAOpen = BT(-0.14, 0.17, 5.18, 5.95, "door-a");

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
    out.push(BT(RANGE.x0 - 0.17, RANGE.x1 + 0.2, y, y + RANGE.d, "range-" + i));
  }
  return out;
}
function collide(p, pose) {
  for (const s of solid) if (overlaps(p, s)) pushBox(p, s);
  for (const s of ranges(pose)) if (overlaps(p, s)) pushBox(p, s);
  const door = pose?.doorA > 0.5 ? doorAOpen : doorA;
  if (overlaps(p, door)) pushBox(p, door);
  const office = (pose?.office ?? 0) > 0.5 ? officeOpen : officeShut;
  if (overlaps(p, office)) pushBox(p, office);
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
  const t = turned(player);
  const y = -t.z;
  if (t.x < RANGE.x0 - 0.1 || t.x > RANGE.x1) return null;
  const south = a === 0 ? -9 : rangeSouth(a - 1, a) + RANGE.d;
  const north = rangeSouth(a, a);
  return y > south && y < north ? a : null;
}

// Research day: you've been at the café tables, and the copier just woke up.
export const startPose = () => ({
  x: 3.1,
  z: 0.2,
  feet: 0,
  height: STAND,
  yaw: -0.75,
  pitch: -0.08,
  crouch: false,
});
