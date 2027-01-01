// Walking through the media center.
//
// The set is modelled in Blender (x east, y north, z up) and drawn in
// Three.js as (x, z, -y). Collision is kept in Three's ground plane: a
// player is a disc of `radius` at (x, z). Obstacles are boxes, cylinders
// and moving door segments. The compact shelving ranges move, so their boxes are
// worked out from the pose each step. The numbers mirror
// art/media_center/*.py: change both together.

export const STAND = 1.58;
export const CROUCH = 1.02;
export const EYE = { stand: 1.475, crouch: 0.86 };
export const radius = 0.19;
export const FILE_PULL = .315;
export const DESK_PULL = .4;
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
export const EAST = 0.34;
export const MOVE = -1.98;
const BC = (x0, x1, y0, y1, name = "") => BT(x0, x1, y0 - EAST, y1 - EAST, name);
const CC = (x, y, r) => CT(x, y - EAST, r);
const BM = (x0, x1, y0, y1, name = "") => BC(x0 + MOVE, x1 + MOVE, y0, y1, name);
const CM = (x, y, r) => CC(x + MOVE, y, r);
// A Three point in the plan, back into the turned frame (Three axes).
export const turned = (p) => ({ x: -p.z, y: p.y, z: p.x });

// The compact shelving (shared.py, turned frame): ranges 0..4 roll, 5 is fixed.
export const RANGE = { x0: 6.15, x1: 8.95, d: 0.62, aisle: 0.9, fixed: 0.07 };
// South face (turned Blender y) of range i with the open aisle at `a`,
// which may be fractional while the ranges roll: range i moves as the
// aisle passes it.
export function rangeSouth(i, a) {
  if (i === 5) return RANGE.fixed;
  const y = RANGE.fixed - (5 - i) * RANGE.d;
  return y - RANGE.aisle * clamp(a - i, 0, 1);
}
// Centres of the wheel bearings on the five moving end panels.
export const wheelX = (i, pose) => -rangeSouth(i,0) - RANGE.d/2 + (pose?.shift[i] || 0);

// Plan frame (shared.py), the teacher's detailed plan at full scale.
const CLASS_COLS = [6.6, 9.5, 12.4];
const CLASS_ROWS = [7.15, 5.9, 4.65, 3.4, 2.15];
const SCREEN_X = 8.18;
const HIGHTOPS = [[-2.14, -0.1], [-2.14, -4.15], [-2.14, -8.12]];
// How far each stool was left pulled out and slid along (furniture.py PUSHED).
const STOOLS = [[0, 0.03], [0.13, -0.05], [0.02, -0.02], [-0.03, 0.05], [0.1, 0.04], [0, -0.03], [0.03, 0.05], [-0.02, 0], [0.12, -0.04], [0, 0.03], [0.01, 0.05], [0.08, 0], [-0.03, 0], [0.05, 0.05], [0, -0.05], [0.12, 0.02], [0.02, 0], [-0.02, 0.04]];
// The open floor (art/media_center/furniture.py): low square tables with
// a chair each side, the booths in the middle, lounge chairs in rows of
// three round two oval tables, two tall privacy chairs by the south-east
// pillar, the two sectionals with their face-out displays.
const LOWER = [[3.7, -0.1], [6.0, -0.1], [3.85, -10.0], [6.45, -10.0]];
const BOOTHS = [-1.35, -3.74];
const BOOTH_X = 8.28;
// Keep these in sync with READING, CHEST and LOW_TABLE in furniture.py: the
// middle of the reading group, the games chest and the other low table.
export const READING = { x: 3, z: 4.75 };
export const CHEST = { x: 3, z: 3.92 };
const LOW_TABLE = { x: 2.87, z: 5.52, w: .33, d: .33 };
const LOUNGE_XS = [11.33, 12.35, 13.37];
const LOUNGE_ROWS = [-0.32, -2.54, -3.94, -5.75];
const OVALS = [-1.44, -4.85];
const PRIVACY = [[13.8, -6.68, .46], [13.8, -8.65, .3]];
// Where the floor is hard: behind the desk and under the shelving
// (shared.py PLAN_VINYL), and the Half Caf.
export const hardFloor = (x, y) => (y > 4.35 && x < 4.97) || (y < -11.15 && x < 1.61);
const LUNCH_SHELVES = [[-3.95, -10.95, 0], [-1.86, -11.1, -0.35], [0.02, -11.88, -0.65]];
// Every pillar, the copier's first (shared.py COLUMN, PILLARS).
const PILLARS = [[1.07, 0.78], [7.51, 0.78], [13.73, 0.78], [1.07, -7.68], [7.51, -7.68], [13.73, -7.68]];
// The Half Caf (shared.py HALF_CAF): x0, x1, y0, y1.
const CAF = [-8.96, 1.61, -16.15, -11.15];
// Turned frame: Study Room A (Conference Room A) and B (Conference Room C).
const ROOM_A = [-11.1, -8.77];
const ROOM_B = [-1.82, 1.2];
const DOOR_A = [-9.85, -8.95];
const DOOR_B = [0.2, 1.1];
const STUDY_CY = 7.6;
// The office you can walk into (art/media_center/office.py), turned frame
// as modelled (BM adds MOVE).
const OFFICE = { x0: 3.3, x1: 7.6, back: 9.3, door: [3.45, 4.35] };
const DESK_X = 3.6;
// The office column's front wall (turned x) and its room partitions.
const FRONT = [-11.15, 9.06];
const PARTS = [-11.16, -8.71, -1.88, 1.26, 5.68, 9.06];

function build() {
  const [cx0, cx1, cy0, cy1] = CAF;
  const out = [
    // Plan: the north and east walls, the closed rooms along the south
    // (Conference Room B, an office, the corner office), the Half Caf's
    // walls, the half wall and the classroom's fittings.
    BP(-9.4, 14.7, 9.0, 9.4),
    BP(14.29, 14.7, -16.4, 9.4),
    BP(11.95, 14.7, -16.4, -9.71),
    BP(1.55, 14.7, -16.4, -11.15),
    BP(cx0 - 0.2, cx0, -16.4, cy1),
    BP(cx0 - 0.2, cx1, cy0 - 0.2, cy0),
    BP(4.97, 5.12, 3.41, 9.0),
    BP(9.65,13.15,8.83,9.0),
    BP(SCREEN_X - 1.0, SCREEN_X + 1.0, 8.42, 9.0, "display"),
    BP(10.25, 11.55, 8.15, 8.85, "lectern"),
    BP(13.9, 14.29, 1.88, 4.17, "shelf-fiction"),
    // The Half Caf: the counter along Conference Room A, the wall booths.
    BP(cx0, cx0 + 3.27, cy1 - 0.71, cy1, "cafe-counter"),
    BP(cx0, cx1 - 0.06, cy0, cy0 + 0.92, "booth"),
    // Turned: the office fronts with the doorways of Study Rooms A and B
    // and the walk-in office; the other office doors stay shut.
    BC(FRONT[0], DOOR_A[0], 6, 6.2),
    BC(DOOR_A[1], -5.18, 6, 6.2),
    BC(-4.28, DOOR_B[0], 6, 6.2),
    BC(-5.45, -5.33, 6.2, 7.72),
    BC(-5.45, -5.33, 8.78, 9.3),
    BC(-5.34, -4.96, 6.31, 6.37),
    BC(-5.34, -4.96, 8.87, 8.93),
    BC(-4.26, -2.06, 8.51, 9.25, "lab-bench"),
    // The flat file and stock added along the wall opposite the track.
    BP(-7.145, -6.025, -2.854, -2.011, "lab-flat-file"),
    BP(-5.95, -5.86, -2.95, -2.03, "lab-flat-file"),
    BP(-8.15, -7.23, -2.452, -2.016, "lab-reams"),
    BP(-8.798, -8.322, -4.887, -4.272, "lab-bin"),
    BC(-8.24, -5.88, 8.355, 9.12, "booth-desk"),
    BC(-8.64, -8.51, 6.2, 9.3),
    BC(-8.6, -6.63, 6.2, 6.33),
    BC(DOOR_B[1], OFFICE.door[0] + MOVE, 6, 6.2),
    BC(OFFICE.door[1] + MOVE, FRONT[1], 6, 6.2),
    ...PARTS.map((x) => BC(x - 0.06, x + 0.06, 6, 9.4)),
    BC(FRONT[0] - 0.1, FRONT[1] + 0.1, OFFICE.back, 9.45),
    // The office: its U-shaped desk (run, leg, peninsula), task chair,
    // guest chair, wastebasket and backpack.
    BM(OFFICE.x1 - 0.7, OFFICE.x1, 6.85, OFFICE.back, "office-desk"),
    BM(OFFICE.x1 - 2.75, OFFICE.x1 - 0.7, OFFICE.back - 0.65, OFFICE.back, "office-desk"),
    BM(OFFICE.x1 - 2.2, OFFICE.x1 - 0.7, 6.85, 7.5, "office-desk"),
    BM(5.25, 5.83, 6.95, 7.55, "office-desk"),
    BM(4.96, 5.24, 7.19, 7.41, "office-bin"),
    // The circulation desk, its drawer, the copier, the Chromebook cart,
    // the returns cart, the book bin, the game shelf.
    BT(DESK_X - 0.07, DESK_X + 0.73, -3.9, 3.07, "desk"),
    BP(2.84, 3.74, 2.92, 3.30, "holds-truck"),
    BT(0.25, 1.37, -1.97, -1.27, "copier"),
    BT(5.0, 5.96, -4.97, -4.31, "chromebooks"),
    BT(4.72, 5.68, 4.82, 5.32, "returns"),
    BT(3.52, 4.28, 4.77, 5.37, "book-bin"),
    // The bins behind the paper shelf, west of the pillar, and the shelf.
    BP(0.41, 0.86, -0.45, 0.52, "bin"),
    BP(0.85, 1.31, -0.37, 0.56, "reams"),
    BC(-3.7, -2.7, 5.6, 6.0, "games"),
    // Door B stands open into the main floor.
    BC(DOOR_B[0] - 0.03, DOOR_B[0] + 0.33, 5.2, 6.05),
    // Study Room B's table, its long axis plan north-south.
    BC((ROOM_B[0] + ROOM_B[1]) / 2 - 0.9, (ROOM_B[0] + ROOM_B[1]) / 2 + 0.9, STUDY_CY + 0.08 - 0.5, STUDY_CY + 0.08 + 0.5),
  ];
  // Both sectionals, their bookshelves and the two low tables.
  const { x, z } = READING;
  const lounge = (a,b,c,d) => BP(x+a,x+b,-z-d,-z-c,"sofa");
  out.push(lounge(-1.97, .6, -2.76, -1.61), lounge(-1.97,-.82,-1.61,-.79),
    lounge(-.6,1.97,1.61,2.76), lounge(.82,1.97,.79,1.61));
  for (const t of [CHEST, LOW_TABLE]) out.push(BP(t.x - (t.w ?? .31), t.x + (t.w ?? .31), -t.z - (t.d ?? .31), -t.z + (t.d ?? .31), "sofa"));
  for (const y of CLASS_ROWS) for (const x of CLASS_COLS) out.push(BP(x - 0.9, x + 0.9, y - 0.3, y + 0.3));
  for (const [x, y] of HIGHTOPS) out.push(BP(x - 0.5, x + 0.5, y - 1.125, y + 1.125));
  for (const [x, y] of LOWER) out.push(BP(x - 0.45, x + 0.45, y - 0.45, y + 0.45));
  for (const y of BOOTHS) out.push(BP(BOOTH_X - 1.06, BOOTH_X + 1.06, y - 1.05, y + 1.05, "booth"));
  for (const y of OVALS) out.push(BP(LOUNGE_XS[1] - 1.0, LOUNGE_XS[1] + 1.0, y - 0.35, y + 0.35));
  for (const [x, y] of PILLARS) out.push(BP(x - 0.22, x + 0.22, y - 0.22, y + 0.22));
  for (const x of [cx0 + 2.25, cx0 + 4.1]) out.push(BP(x - 0.75, x + 0.75, -14.675, -13.925));
  return out;
}
const solid = build();
const ax = (ROOM_A[0] + ROOM_A[1]) / 2;
const bx = (ROOM_B[0] + ROOM_B[1]) / 2;
const round = [
  ...CLASS_ROWS.flatMap((y) => CLASS_COLS.flatMap((x) => [CP(x - 0.42, y - 0.42, 0.25), CP(x + 0.42, y - 0.42, 0.25)])),
  ...LOWER.flatMap(([x, y]) => [CP(x, y + 0.64, 0.25), CP(x, y - 0.64, 0.25), CP(x + 0.64, y, 0.25), CP(x - 0.64, y, 0.25)]),
  ...LOUNGE_ROWS.flatMap((y) => LOUNGE_XS.map((x) => CP(x, y, 0.37))),
  ...PRIVACY.flatMap(([x, y, right]) => [CP(x, y, 0.42), CP(x - 0.75, y - right, 0.2)]),
  ...STOOLS.map(([out, along], i) => {
    const [x, y] = HIGHTOPS[Math.floor(i / 6)];
    return CP(x + (i % 2 ? 1 : -1) * (0.7 + out), y + (Math.floor(i / 2) % 3 - 1) * 0.72 + along, 0.22);
  }),
  // The backpack against the puzzle table's end.
  CP(HIGHTOPS[0][0] + 0.17, HIGHTOPS[0][1] - 1.26, 0.15),
  ...LUNCH_SHELVES.flatMap(([x, y, r]) => [-0.35, 0, 0.35].map((t) => CP(x + t * Math.cos(r), y + t * Math.sin(r), 0.27))),
  // The Half Caf's stools and the chairs round its two tables.
  ...[-1.34, -0.815, -0.29, 0.29, 0.815, 1.34].map((dx) => CP(CAF[0] + 1.645 + dx, CAF[3] - 0.96, 0.23)),
  ...[CAF[0] + 2.25, CAF[0] + 4.1].flatMap((x) => [-0.38, 0.38].map((dx) => CP(x + dx, -13.735, 0.25))),
  // Study Room A's round table and its chairs, Study Room B's chairs.
  CC(ax, STUDY_CY + 0.15, 0.54),
  ...[Math.PI / 2 - 0.48, Math.PI / 2 + 0.48, -Math.PI / 2 - 0.48, -Math.PI / 2 + 0.48].map((a) => CC(ax + 0.77 * Math.cos(a), STUDY_CY + 0.15 + 0.77 * Math.sin(a), 0.26)),
  ...[-0.8, 0.8].flatMap((dy) => [-0.45, 0.45].map((dx) => CC(bx + dx, STUDY_CY + 0.08 + dy, 0.26))),
  CT(DESK_X + 1.0, 0.4, 0.28),
  CM(6.4, 8.15, 0.3),
  CM(6.35, 6.95, 0.27),
  CM(4.5, 9.0, 0.17),
];
// The office door: shut across its doorway, or swung in against the
// office wall beside the window (hinged on its south jamb).
const officeShut = BM(OFFICE.door[0], OFFICE.door[1], 5.98, 6.2, "door-office");
const officeOpen = BM(OFFICE.door[0] - 0.05, OFFICE.door[0] + 0.11, 6.2, 7.12, "door-office");
// Door A shuts its doorway until it is unlocked.
const doorA = BC(DOOR_A[0], DOOR_A[1], 5.98, 6.2, "door-a");
// Open, it swings out over the main floor like door B.
const doorAOpen = BC(DOOR_A[1] - 0.29, DOOR_A[1] + 0.02, 5.18, 5.95, "door-a");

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
    out.push(BT(RANGE.x0 - (i === 5 ? .07 : .185), RANGE.x1 + 0.2, y, y + RANGE.d, "range-" + i));
  }
  return out;
}
// The visitor guide shares the same furniture footprints as the player,
// including the open gap in the movable stacks. Leave door swings clear.
export function mapFootprint(aisle) {
  return {
    boxes: [...solid, ...ranges({ aisle })].filter(b =>
      b.x1 > -8.96 && b.z1 > -9 && b.x0 < 14.29 && b.z0 < 16.15),
    seats: round,
  };
}
// Swing the two leaves from the same pins as the cart's visible hinges.
// Keep the middle clear for reading the work order inside the cabinet.
function cartDoors(p, t) {
  const angle = 1.9*ease(t);
  const dx = -Math.sin(angle), dz = -Math.cos(angle);
  for (const side of [-1,1]) {
    const z = -5.48+side*.475;
    const distance = clamp((p.x-4.334)*dx+(p.z-z)*side*dz,0,.474);
    pushRound(p,{x:4.334+dx*distance,z:z+side*dz*distance,r:.023});
  }
}
function collide(p, pose) {
  for (const s of solid) if (overlaps(p, s)) pushBox(p, s);
  for (const s of ranges(pose)) if (overlaps(p, s)) pushBox(p, s);
  const door = pose?.doorA > 0.5 ? doorAOpen : doorA;
  if (overlaps(p, door)) pushBox(p, door);
  const lab = (pose?.lab ?? 0) > 0.8
    ? BC(-4.42, -4.22, 5.13, 6.04)
    : BC(-5.18, -4.28, 5.98, 6.2);
  if (overlaps(p, lab)) pushBox(p, lab);
  if (pose?.cart && p.x>3.58 && Math.abs(p.z+5.48)<.98) cartDoors(p,pose.cart);
  if (pose?.drawer) {
    const front = DESK_X + .731 + DESK_PULL * ease(pose.drawer);
    const drawer = BT(DESK_X + .19, front, -1.55, -1.15, "drawer");
    if (overlaps(p, drawer)) pushBox(p, drawer);
  }
  if (pose?.files) {
    const extension = FILE_PULL * ease(Math.max(...pose.files));
    if (extension) {
      const tray = BP(-7.065, -6.055, -2.854-extension, -2.011);
      if (overlaps(p, tray)) pushBox(p, tray);
    }
  }
  const center = 8.25 - 1.28 * ease(pose?.booth ?? 0);
  const shelf = BC(-5.32, -4.98, center - .59, center + .59);
  if (overlaps(p, shelf)) pushBox(p, shelf);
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
  x: 3.05,
  z: 1.33,
  feet: 0,
  height: STAND,
  yaw: -0.59,
  pitch: -0.21,
  crouch: false,
});
