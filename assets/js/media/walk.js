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
// The office column (study rooms, offices, their front wall) is built
// EAST metres east in the plan, and the walk-in office MOVE along turned x
// from where office.py models it (shared.py EAST, MY_MOVE).
export const EAST = 1.5;
export const MOVE = -0.9;
const BC = (x0, x1, y0, y1, name = "") => BT(x0, x1, y0 - EAST, y1 - EAST, name);
const CC = (x, y, r) => CT(x, y - EAST, r);
const BM = (x0, x1, y0, y1, name = "") => BC(x0 + MOVE, x1 + MOVE, y0, y1, name);
const CM = (x, y, r) => CC(x + MOVE, y, r);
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
const CLASS_COLS = [2.95, 4.5, 6.6, 8.15];
const CLASS_ROWS = [7.8, 6.45, 5.1, 3.75];
const HIGHTOPS = [[-2.4, 2.4], [-2.4, -0.6], [-2.4, -3.6]];
// The open floor (art/media_center/furniture.py CAFES, SEATS, BOOTHS,
// SECTIONAL): square café tables and their chairs, long tables and bench sofas in
// the middle, lounge chairs and the sectional with its face-out displays.
const CAFES = [[2.15, 1.95], [3.45, 1.95], [1.9, -4.6], [3.4, -4.6]];
const SEATS = [[2.15, 1.25], [2.15, 2.67], [3.45, 1.25], [1.9, -3.88], [1.18, -4.6], [3.4, -3.88]];
const BOOTHS = [0.7, -1.2];
const BOOTH_X = 5.1;
// Lounge chairs in rows of three round two oval tables on the east side,
// two tall privacy chairs by the south-east pillar (furniture.py).
const LOUNGE_XS = [7.45, 8.3, 9.15];
const LOUNGE_ROWS = [1.3, -0.3, -1.14, -2.72];
const OVALS = [0.5, -1.93];
const PRIVACY = [[10.0, -2.62], [10.0, -3.98]];
const SECTIONAL = [2.2, -1.0];
// The pillar grid past the first (shared.py PILLARS).
const PILLARS = [[4.37, 1.95], [10.17, 1.95], [0.3, -3.3], [4.37, -3.3], [10.17, -3.3]];
// Turned frame.
const STUDY = [-1.475, 1.8];
const STUDY_CY = 7.6;
// The office you can walk into (art/media_center/office.py), turned frame.
const OFFICE = { x0: 4.085, x1: 7.6, back: 9.3, door: [4.25, 5.15] };
const DESK_X = 4.3;

function build() {
  const out = [
    // Plan: the outer walls, the half wall and the classroom's fittings.
    BP(-9.5, 10.9, 9.0, 9.4),
    BP(10.5, 10.9, -5.9, 9.4),
    BP(-9.5, 10.9, -5.9, -5.5),
    BP(1.95, 2.1, 4.3, 9.0),
    BP(3.6, 5.6, 8.42, 9.0, "display"),
    BP(5.75, 7.05, 8.2, 8.85, "lectern"),
    BP(10.1, 10.5, 6.15, 7.05),
    // The low shelves.
    BP(-4.3, -2.5, -5.35, -4.85),
    BP(-2.2, -0.4, -5.35, -4.85),
    BP(-0.85, -0.35, -2.7, -1.1, "shelf-2"),
    BP(8.35, 8.85, -1.4, 0.2),
    // Turned: the office fronts with the doorways of Study Rooms A and B
    // and the walk-in office.
    BC(-5.6, -0.75, 6, 6.2),
    BC(0.15, 0.65, 6, 6.2),
    BC(1.55, OFFICE.door[0] + MOVE, 6, 6.2),
    BC(OFFICE.door[1] + MOVE, 9.1, 6, 6.2),
    // Study room partitions and back wall.
    BC(-3.3, -3.2, 6, 9.4),
    BC(0.34, 0.46, 6, 9.4),
    BC(3.05, OFFICE.x0 + MOVE, 6, 9.4),
    BC(OFFICE.x1 + MOVE, OFFICE.x1 + MOVE + 0.12, 6, 9.4),
    BC(-5.6, 9.1, OFFICE.back, 9.45),
    // The office: its U-shaped desk (run, leg, peninsula), task chair,
    // guest chair, wastebasket and backpack.
    BM(OFFICE.x1 - 0.7, OFFICE.x1, 6.85, OFFICE.back, "office-desk"),
    BM(OFFICE.x1 - 2.75, OFFICE.x1 - 0.7, OFFICE.back - 0.65, OFFICE.back, "office-desk"),
    BM(OFFICE.x1 - 2.2, OFFICE.x1 - 0.7, 6.85, 7.5, "office-desk"),
    BM(5.25, 5.83, 6.95, 7.55, "office-desk"),
    BM(4.96, 5.24, 7.19, 7.41, "office-bin"),
    // The circulation desk, its drawer, the copier, the Chromebook cart,
    // the returns cart, the book bin, the pillar and the game shelf.
    BT(DESK_X - 0.07, DESK_X + 0.73, -1.95, 3.07, "desk"),
    BT(DESK_X + 0.73, DESK_X + 1.25, -1.62, -1.08, "drawer"),
    BT(1.62, 2.28, -1.2, -0.5, "copier"),
    BT(5.37, 6.33, -1.95, -1.29, "chromebooks"),
    BT(DESK_X - 0.7, DESK_X - 0.2, 3.02, 3.98, "returns"),
    BT(DESK_X - 0.83, DESK_X - 0.07, -1.68, -1.08, "book-bin"),
    BT(1.73, 2.17, -0.52, -0.08),
    // The bins behind the paper shelf, west of the pillar.
    BP(-0.36, 0.08, 0.72, 1.74, "bin"),
    BC(-3.7, -2.7, 5.6, 6.0, "games"),
    // Door B stands open into the main floor.
    BC(0.62, 0.98, 5.2, 6.05),
  ];
  for (const y of CLASS_ROWS) for (const x of CLASS_COLS) out.push(BP(x - 0.75, x + 0.75, y - 0.3, y + 0.3));
  for (const [x, y] of HIGHTOPS) out.push(BP(x - 0.5, x + 0.5, y - 0.9, y + 0.9));
  for (const y of BOOTHS) out.push(BP(BOOTH_X - 0.9, BOOTH_X + 0.9, y - 0.92, y + 0.92, "booth"));
  for (const y of OVALS) out.push(BP(LOUNGE_XS[1] - 0.95, LOUNGE_XS[1] + 0.95, y - 0.28, y + 0.28));
  for (const [x, y] of PILLARS) out.push(BP(x - 0.23, x + 0.23, y - 0.23, y + 0.23));
  // The sectional and its two face-out displays, the paper shelf.
  const [sx, sy] = SECTIONAL;
  out.push(BP(sx - 1.1, sx + 1.1, sy - 0.39, sy + 0.77, "sofa"), BP(sx - 1.48, sx - 0.32, sy - 1.6, sy - 0.39, "sofa"), BP(0.08, 0.54, 0.8, 1.73, "reams"));
  for (const x of STUDY) out.push(BC(x - 0.9, x + 0.9, STUDY_CY - 0.45, STUDY_CY + 0.45));
  return out;
}
const solid = build();
const round = [
  ...CLASS_ROWS.flatMap((y) => CLASS_COLS.flatMap((x) => [CP(x - 0.33, y - 0.55, 0.25), CP(x + 0.33, y - 0.55, 0.25)])),
  ...CAFES.map(([x, y]) => CP(x, y, 0.42)),
  ...SEATS.map(([x, y]) => CP(x, y, 0.27)),
  ...LOUNGE_ROWS.flatMap((y) => LOUNGE_XS.map((x) => CP(x, y, 0.38))),
  ...PRIVACY.map(([x, y]) => CP(x, y, 0.42)),
  CP(SECTIONAL[0] + 0.25, SECTIONAL[1] - 1.0, 0.4),
  ...HIGHTOPS.flatMap(([x, y]) => [-0.45, 0.45].flatMap((dy) => [CP(x - 0.68, y + dy, 0.22), CP(x + 0.68, y + dy, 0.22)])),
  ...STUDY.flatMap((x) => [-0.5, 0.5].flatMap((dx) => [CC(x + dx, STUDY_CY - 0.7, 0.26), CC(x + dx, STUDY_CY + 0.7, 0.26)])),
  CT(DESK_X + 0.8, 0.4, 0.28),
  CM(6.4, 8.15, 0.3),
  CM(5.95, 6.52, 0.27),
  CM(4.5, 9.0, 0.17),
  CP(-0.35, 1.65, 0.2),
];
// The office door: shut across its doorway, or swung in against the
// office wall beside the window (hinged on its north jamb).
const officeShut = BM(OFFICE.door[0], OFFICE.door[1], 5.98, 6.2, "door-office");
const officeOpen = BM(4.2, 4.36, 6.2, 7.12, "door-office");
// Door A shuts its doorway until it is unlocked.
const doorA = BC(-0.75, 0.15, 5.98, 6.2, "door-a");
// Open, it swings out over the main floor like door B.
const doorAOpen = BC(-0.14, 0.17, 5.18, 5.95, "door-a");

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
