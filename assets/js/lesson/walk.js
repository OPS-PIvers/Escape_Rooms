// Walking, climbing and crawling in the schoolhouse.
//
// The set is modelled in Blender (x east, y north, z up) and drawn in
// Three.js as (x, z, -y). Collision is kept in Three's ground plane: a
// player is a disc of `radius` at (x, z) whose body spans feet .. feet +
// height. Every obstacle is a box with a bottom and a top, so the same
// list gives walls, things to climb onto, and ceilings to duck under.
//
// A box whose bottom is at least a crawl's height above the feet is an
// overhead: it never blocks the way, it only lowers the player. A box
// whose top is within a step of the feet is a floor to stand on. Anything
// else is a wall. The numbers mirror art/last_lesson/*.py.

export const STAND = 1.58;
export const CROUCH = 1.02;
export const CRAWL = 0.56;
export const EYE = { stand: 1.475, crouch: 0.776, crawl: 0.4 };
const STEP = 0.26;
export const radius = 0.19;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const ease = (v) => v * v * (3 - 2 * v);

// Blender box (x0, x1, y0, y1, bottom, top) to a Three ground-plane box.
const B = (x0, x1, y0, y1, bot, top, climb = false, name = "") => ({
  x0,
  x1,
  z0: -y1,
  z1: -y0,
  bot,
  top,
  climb,
  name,
});
// Upright cylinders: posts, the globe stand, the coat stand.
const C = (x, y, r, top, bot = 0) => ({ x, z: -y, r, bot, top });

export const PLATFORM = { y0: 1.95, top: 0.2 };
export const LOFT = { top: 1.72, y0: 2.0 };
// Floors below and above the classroom.
export const CELLAR = { floor: -2.6 };
export const ATTIC = { floor: 3.86, eave: 4.11, ridge: 5.86, half: 3.6 };
// Openings in Blender coordinates (x0, x1, y0, y1), as in classroom.py.
export const TRAP = [-2.55, -1.8417, 2.72, 3.43];
export const HATCH = [2.6, 3.45, -1.35, -0.45];
const CHIMNEY = [-4.0, -3.42, 2.7, 3.6];
// The floor level a player at these feet belongs to.
const base = (feet) => (feet < -1 ? CELLAR.floor : feet > 3 ? ATTIC.floor : 0);

// Ladders, climbed facing north (yaw 0) with W and S. `foot` and `head`
// are the points a player faces to get on at the bottom and the top;
// `z` is where the climber is at the bottom and top of the climb.
const trapX = (TRAP[0] + TRAP[1]) / 2;
const hatchX = (HATCH[0] + HATCH[1]) / 2;
export const LADDERS = {
  loft: { x: -5.975, lo: 0, hi: LOFT.top, foot: -1.66, head: -1.8, z: [-1.36, -1.48], top: { z: -2.3, yaw: Math.PI, pitch: -0.3 }, bottom: { z: -1.3, yaw: Math.PI } },
  // Fixed rungs down the trapdoor shaft. Off at the top onto the dais.
  cellar: { x: trapX, lo: CELLAR.floor, hi: PLATFORM.top, foot: -3.3, head: -3.08, z: [-3.12, -3.12], top: { z: -2.5, yaw: Math.PI, pitch: -0.1 }, bottom: { z: -2.75, yaw: Math.PI }, open: (pose) => pose.trapdoor > 0.95 },
  // The folding ladder under the attic hatch leans north up to it.
  attic: { x: hatchX, lo: 0, hi: ATTIC.floor, foot: 1.75, head: 0.9, z: [2.05, 0.95], top: { z: 0.1, yaw: -Math.PI / 2, pitch: -0.05 }, bottom: { z: 2.3, yaw: 0 }, open: (pose) => pose.hatch > 0.95 },
};
export const LADDER = LADDERS.loft;
const DESK_X = [-2.2, -0.8, 0.8, 2.2];
const DESK_Y = [-2.3, -1.35, -0.4, 0.55];
const SEAT = 0.62;

function build() {
  const out = [
    // Classroom walls (with the west opening and the door kept shut).
    B(-4.4, 4.4, 3.6, 3.9, 0, 3.6),
    B(-4.4, 4.4, -3.9, -3.6, 0, 3.6),
    B(4.0, 4.3, -3.9, 3.9, 0, 3.6),
    B(-4.23, -4.0, -3.9, 0.97, 0, 3.6),
    B(-4.23, -4.0, 2.23, 3.9, 0, 3.6),
    B(-4.23, -4.0, 0.97, 2.23, 2.32, 3.6),
    B(...CHIMNEY, 0, 3.6),
    // Nook walls.
    B(-7.5, -4.23, 3.6, 3.9, 0, 4),
    B(-7.5, -4.23, -0.9, -0.6, 0, 4),
    B(-7.5, -7.2, -0.9, 3.9, 0, 4),
    // The dais is a step, the teacher's desk something to climb on.
    B(-3.4, -1.7, 2.32, 3.6, 0, 0.2, true, "platform"),
    B(-1.7, 3.4, 1.95, 3.6, 0, 0.2, true, "platform"),
    B(0.48, 1.92, 2.155, 2.945, 0, 0.96, true, "teacher-desk"),
    B(0.98, 1.42, 2.94, 3.36, 0, 0.67, true, "chair"),
    // Radiators under the windows.
    ...[-2.3, 0, 2.3].map((y) => B(3.74, 4.0, y - 0.5, y + 0.5, 0, 0.8, true, "radiator")),
    // Piano against the west wall and its bench; Miss Avery's coat.
    B(-4.0, -3.36, -3.46, -1.98, 0, 1.3),
    B(-3.52, -3.18, -3.12, -2.32, 0, 0.49, true, "bench"),
    B(1.38, 1.86, -3.6, -3.3, 0.55, 1.75),
    // The nook: catalogue, table, chairs, shelves, ladder, loft and deck.
    B(-6.11, -5.29, -0.54, -0.1, 0, 1.28),
    B(-7.14, -6.82, -0.16, 1.72, 0, 2.35),
    B(-5.16, -4.34, -0.54, -0.21, 0, 2.35),
    B(-7.02, -6.18, -0.54, -0.21, 0, 2.35),
    B(-5.68, -4.72, 0.22, 0.72, 0, 0.76, true, "table"),
    B(-4.72, -4.28, 0.25, 0.69, 0, 0.47, true, "chair"),
    B(-6.24, -5.71, 1.6, 1.98, 0, 2.05, false, "ladder"),
    B(-7.2, -4.23, 2.0, 3.6, 1.62, 1.72),
    B(-7.2, -5.05, 2.72, 3.6, 0.58, 0.7),
    // The loft railing, with the gap at the ladder held by a low guard.
    B(-7.2, -6.31, 1.98, 2.08, 1.72, 2.68),
    B(-5.64, -4.23, 1.98, 2.08, 1.72, 2.68),
    B(-6.31, -5.64, 1.98, 2.02, 1.72, 2.68, false, "ladder-top"),
    // Things on the loft.
    B(-6.98, -6.12, 2.93, 3.43, 1.72, 2.2),
    B(-4.9, -4.4, 2.5, 3.0, 1.72, 2.6),
    B(-5.62, -5.1, 2.38, 3.14, 1.72, 1.86),
    B(-5.12, -4.88, 2.24, 2.88, 1.72, 1.86),
    B(-5.95, -4.89, 3.28, 3.6, 1.72, 2.84),
    B(-4.58, -4.23, 3.28, 3.6, 1.72, 2.96),
    // The boiler room under the dais: walls, boiler, chimney, coal bin,
    // workbench, records shelving, gramophone crate, ladder.
    B(-4.3, -4.0, 0.3, 3.9, -2.6, -0.3),
    B(0.6, 0.9, 0.3, 3.9, -2.6, -0.3),
    B(-4.3, 0.9, 0.3, 0.6, -2.6, -0.3),
    B(-4.3, 0.9, 3.6, 3.9, -2.6, -0.3),
    B(-3.95, -2.66, 1.45, 2.68, -2.6, -1.0, false, "boiler"),
    B(-4.0, -2.85, 2.6, 3.6, -2.6, -0.3),
    B(-3.96, -3.05, 0.64, 1.4, -2.6, -1.8, false, "coal"),
    B(-1.7, -0.3, 3.12, 3.56, -2.6, -1.72, false, "bench"),
    B(0.2, 0.6, 1.25, 3.05, -2.6, -0.5),
    B(-0.06, 0.46, 0.66, 1.18, -2.6, -1.6),
    B(trapX - 0.26, trapX + 0.26, 3.36, 3.6, -2.6, -0.3),
    // The attic: gables, chimney and the junk stored up there.
    B(-4.3, -3.98, -3.9, 3.9, 3.66, 7),
    B(3.98, 4.3, -3.9, 3.9, 3.66, 7),
    B(...CHIMNEY, 3.66, 7),
    B(-2.15, -0.85, -1.72, -1.08, 3.86, 5.3),
    B(1.1, 1.9, 1.12, 1.68, 3.86, 4.6),
    B(0.4, 1.75, -1.36, -0.64, 3.86, 4.4),
    B(-1.33, -0.47, 1.0, 1.5, 3.86, 4.36),
    B(-2.87, -2.33, 0.48, 1.02, 3.86, 5.4),
  ];
  // The roof in bands: the headroom of each band is the rafters over its
  // outer edge, so near the eaves it is too low to crawl and blocks.
  const { floor, eave, ridge, half } = ATTIC;
  for (let y = 0; y < half; y += 0.12) {
    const bot = eave + (ridge - eave) * (1 - Math.min(half, y + 0.12) / half);
    out.push(B(-4.0, 4.0, y, y + 0.12, bot, 7), B(-4.0, 4.0, -y - 0.12, -y, bot, 7));
  }
  if (floor !== 3.86) throw new Error("attic floor");
  for (const x of DESK_X)
    for (const y of DESK_Y) {
      out.push(B(x - 0.3, x + 0.3, y - 0.21, y + 0.21, 0, 0.74, true, "desk"));
      if (y !== DESK_Y[3])
        out.push(B(x - 0.26, x + 0.26, y + SEAT - 0.16, y + SEAT + 0.14, 0, 0.46, true, "seat"));
    }
  for (const x of DESK_X)
    out.push(B(x - 0.26, x + 0.26, DESK_Y[0] - 0.48, DESK_Y[0] - 0.18, 0, 0.46, true, "seat"));
  return out;
}
const solid = build();
const round = [
  C(3.05, 3.05, 0.26, 1.42),
  C(0.2, 2.78, 0.17, 0.55),
  // The school flag's iron stand (flag.js).
  C(3.25, 2.25, 0.2, 2.6),
  C(-7.14, 2.05, 0.06, 1.72),
  C(-5.0, 2.05, 0.06, 1.72),
  C(-4.28, 2.335, 0.06, 1.72),
  C(-5.09, 2.76, 0.04, 0.58),
  C(-7.14, 2.76, 0.04, 0.58),
  C(-6.125, 2.76, 0.04, 0.58),
  // Mr Olsen's chair and the ash can; the dress form in the attic.
  C(-0.91, 2.78, 0.25, -1.55, -2.6),
  C(-2.55, 1.05, 0.23, -2.0, -2.6),
  C(-2.6, 0.75, 0.24, 5.4, 3.86),
];

// The bookcase door hinges at its north front corner (Blender -3.66, 2.224)
// and swings east into the classroom.
export const HINGE = { x: -3.66, z: -2.224, width: 1.248, depth: 0.3 };
export const bookcaseAngle = (v) => 1.45 * ease(v);
function bookcase(p, open, height, feet) {
  const a = bookcaseAngle(open);
  // Project the player into the moving case, behind the hinge line.
  const along = [Math.sin(a), Math.cos(a)];
  const back = [-Math.cos(a), Math.sin(a)];
  const lx = p.x - HINGE.x,
    lz = p.z - HINGE.z;
  const u = lx * along[0] + lz * along[1];
  const v = lx * back[0] + lz * back[1];
  if (feet > 2.4 || feet < -1) return;
  const cu = clamp(u, 0, HINGE.width),
    cv = clamp(v, 0, HINGE.depth);
  const dx = u - cu,
    dv = v - cv;
  const d = Math.hypot(dx, dv);
  if (d >= radius) return;
  if (d < 1e-6) {
    // Inside the slab: leave by the nearest face.
    const out = [
      [cu, -radius - 0.001],
      [cu, HINGE.depth + radius + 0.001],
      [-radius - 0.001, cv],
      [HINGE.width + radius + 0.001, cv],
    ].sort((a2, b2) => Math.hypot(a2[0] - u, a2[1] - v) - Math.hypot(b2[0] - u, b2[1] - v))[0];
    p.x = HINGE.x + out[0] * along[0] + out[1] * back[0];
    p.z = HINGE.z + out[0] * along[1] + out[1] * back[1];
    return;
  }
  const k = radius / d;
  const nu = cu + dx * k,
    nv = cv + dv * k;
  p.x = HINGE.x + nu * along[0] + nv * back[0];
  p.z = HINGE.z + nu * along[1] + nv * back[1];
}

function overlaps(p, s) {
  const x = clamp(p.x, s.x0, s.x1),
    z = clamp(p.z, s.z0, s.z1);
  return Math.hypot(p.x - x, p.z - z) < radius - 1e-4;
}
function under(p, s) {
  return p.x >= s.x0 && p.x <= s.x1 && p.z >= s.z0 && p.z <= s.z1;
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
const blocks = (s, feet) => s.top > feet + STEP && s.bot - feet < CRAWL;

// Room above the player's head at (x, z): the lowest overhead.
export function headroom(p, feet) {
  let room = 9;
  for (const s of solid)
    if (s.bot - feet >= CRAWL - 1e-3 && overlaps(p, s)) room = Math.min(room, s.bot - feet);
  return room;
}
// The highest floor under the player's centre within a step of the feet.
export function ground(p, feet) {
  let g = base(feet);
  for (const s of solid)
    if (s.top <= feet + STEP + 1e-3 && s.top > g && under(p, s)) g = s.top;
  return g;
}
// Openings that are open: a guard round the trapdoor shaft and the attic
// hatch, and the folding ladder standing in the classroom.
const trapGuard = B(...TRAP, -0.3, 1.2, false, "trapdoor");
const hatchGuard = B(...HATCH, 3.5, 4.6, false, "hatch");
const atticLadder = B(hatchX - 0.25, hatchX + 0.25, -1.95, -0.45, 0, 3.6, false, "attic-ladder");
function opened(pose) {
  // The returns cart, wherever it has rolled to (eased like view.js).
  const c = pose?.cart || 0;
  const k = 0.9 * ease(c);
  const out = [B(-2.63 + k, -1.77 + k, 2.59, 3.41, 0, 1.08, false, "cart")];
  if (pose?.trapdoor > 0) out.push(trapGuard);
  if (pose?.hatch > 0) out.push(hatchGuard, atticLadder);
  return out;
}
function collide(p, feet, pose) {
  for (const s of solid) if (blocks(s, feet) && overlaps(p, s)) pushBox(p, s);
  for (const s of opened(pose)) if (blocks(s, feet) && overlaps(p, s)) pushBox(p, s);
  for (const c of round) if (c.top > feet + STEP && c.bot - feet < CRAWL) pushRound(p, c);
  if (pose) bookcase(p, pose.bookcase, 0, feet);
}

// Move the player by (dx, dz) in small steps. Returns what stopped them.
export function walk(player, dx, dz, pose) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.05));
  for (let i = 0; i < steps; i++) {
    player.x += dx / steps;
    player.z += dz / steps;
    collide(player, player.feet, pose);
    collide(player, player.feet, pose);
  }
}

// Each frame: settle onto the floor, fall from a desk, and fit the body
// under whatever is overhead. Returns true while anything is changing.
export function settle(player, dt) {
  if (player.ladder) return false;
  const g = ground(player, player.feet);
  let moving = false;
  if (g > player.feet) {
    player.feet = g;
    player.vy = 0;
  } else if (g < player.feet - 1e-4) {
    player.vy = (player.vy || 0) - 9.8 * dt;
    player.feet = Math.max(g, player.feet + player.vy * dt);
    if (player.feet === g) {
      player.landed = (player.vy || 0) < -2.5;
      player.vy = 0;
    }
    moving = true;
  }
  const want = player.crouch ? CROUCH : STAND;
  const room = headroom(player, player.feet);
  player.height = room < CROUCH ? CRAWL : Math.min(want, room < STAND ? CROUCH : want);
  return moving;
}
export function posture(player) {
  return player.height <= CRAWL ? "crawl" : player.height <= CROUCH ? "crouch" : "stand";
}

// Climb onto a desk, the teacher's desk, a radiator or a chair in front.
// Returns the target point and height, or null.
export function mantleTarget(player) {
  const fx = Math.sin(player.yaw),
    fz = -Math.cos(player.yaw);
  for (const reach of [0.42, 0.6]) {
    const px = player.x + fx * reach,
      pz = player.z + fz * reach;
    let best = null;
    for (const s of solid) {
      if (!s.climb) continue;
      const rise = s.top - player.feet;
      if (rise <= STEP || rise > 1.15) continue;
      if (px < s.x0 - 0.05 || px > s.x1 + 0.05 || pz < s.z0 - 0.05 || pz > s.z1 + 0.05) continue;
      // Stand as far onto the top as the box allows.
      const m = Math.min(radius, (s.x1 - s.x0) / 2 - 0.02, (s.z1 - s.z0) / 2 - 0.02);
      const t = {
        x: clamp(px + fx * 0.12, s.x0 + m, s.x1 - m),
        z: clamp(pz + fz * 0.12, s.z0 + m, s.z1 - m),
        feet: s.top,
        name: s.name,
      };
      if (headroom(t, s.top) < CROUCH) continue;
      if (!best || s.top > best.feet) best = t;
    }
    if (best) return best;
  }
  return null;
}

// Near the foot of a ladder and facing it, or at its head and facing
// out over it. Returns { way, id } or null.
export function ladderTarget(player, pose) {
  const facing = (x, z) => {
    const d = Math.hypot(x, z);
    return d < 1e-3 ? 1 : (Math.sin(player.yaw) * x - Math.cos(player.yaw) * z) / d;
  };
  for (const id in LADDERS) {
    const L = LADDERS[id];
    if (L.open && !L.open(pose || {})) continue;
    const dx = L.x - player.x;
    if (Math.abs(player.feet - L.lo) < 0.3) {
      const dz = L.foot - player.z;
      if (Math.hypot(dx, dz) < 0.85 && facing(dx, dz) > 0.35) return { way: "up", id };
    } else if (Math.abs(player.feet - L.hi) < 0.05) {
      const dz = L.head - player.z;
      if (Math.hypot(dx, dz) < 0.85 && facing(dx, dz) > 0.2) return { way: "down", id };
    }
  }
  return null;
}
// Hold W to climb, S to go down. Leaving at the top steps off the head.
export function climbLadder(player, rise) {
  const l = player.ladder;
  const L = LADDERS[l.id || "loft"];
  l.at = clamp(l.at + rise * (1.72 / (L.hi - L.lo)), 0, 1);
  player.x = L.x;
  player.z = L.z[0] + (L.z[1] - L.z[0]) * l.at;
  player.feet = L.lo + l.at * (L.hi - L.lo + 0.02);
  player.height = STAND;
  if (l.at >= 1 && rise > 0) {
    player.ladder = null;
    player.z = L.top.z;
    player.feet = L.hi;
    player.yaw = L.top.yaw;
    player.pitch = L.top.pitch;
    return "top";
  }
  if (l.at <= 0 && rise < 0) {
    player.ladder = null;
    player.z = L.bottom.z;
    player.feet = L.lo;
    player.yaw = L.bottom.yaw;
    player.pitch = 0;
    return "bottom";
  }
  return null;
}

export function clampToWorld(player, pose) {
  collide(player, player.feet, pose);
}

export const startPose = () => ({
  x: 0,
  z: 3.05,
  feet: 0,
  height: STAND,
  yaw: 0,
  pitch: -0.06,
  crouch: false,
  ladder: null,
  vy: 0,
});
