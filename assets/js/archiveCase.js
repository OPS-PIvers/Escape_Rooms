// Case data is generated once per investigation. The same evidence is used by
// the physical documents, the notebook and the mechanisms that check them.
export const compass = ["north", "east", "south", "west"];
// The berth notice is printed for a pilot looking towards the landing.
export const tenders = [
  ["Tern", "RGWW"],
  ["Swift", "GWRG"],
  ["Kestrel", "WRGR"],
  ["Heron", "RRWG"],
];
export const lensNames = ["Off", "Red", "Green", "White"];
export const wrap = (value, period) => ((value % period) + period) % period;
export const hourText = (minutes) => {
  const h = Math.floor(wrap(minutes, 1440) / 60);
  return (
    String(h).padStart(2, "0") +
    ":" +
    String(wrap(minutes, 60)).padStart(2, "0")
  );
};
export const lights = [
  ["Linnet", 196, 74],
  ["Crown", 380, 74],
  ["Sable", 104, 233],
  ["Graves", 288, 233],
  ["Red Hook", 472, 233],
  ["Wick", 196, 392],
  ["Cormorant", 380, 392],
];
export function bearing(from, to) {
  const [, x, y] = lights[from],
    [, endX, endY] = lights[to];
  return (
    wrap(Math.round((Math.atan2(endX - x, y - endY) * 6) / Math.PI), 12) || 12
  );
}
const routes = [
  [2, 0, 4, 6],
  [5, 0, 1, 6],
  [1, 2, 6, 4],
  [0, 5, 4, 3],
  [6, 3, 2, 0],
  [1, 4, 5, 2],
  [3, 4, 0, 2],
  [4, 6, 5, 0],
  [5, 6, 1, 0],
  [0, 3, 2, 5],
];
export const turns = [1, -1, 1];
export function apertures(rotation) {
  return [
    [1, 0],
    [3, 3],
    [0, 2],
  ].map(([x, y]) => {
    for (let i = 0; i < wrap(rotation, 4); i++) [x, y] = [4 - y, x];
    return x + y * 5;
  });
}
export function makeCase(seed) {
  let n = seed >>> 0;
  const next = (max) => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return Math.floor((n / 4294967296) * max);
  };
  const hamburg = 20 * 60 + next(39) * 5;
  const interval = 15 + next(6) * 5;
  const start = next(4);
  const turn = next(2) ? 1 : -1;
  const heading = wrap(start + turn + 2, 4);
  let figures, candidates;
  do {
    figures = Array.from({ length: 25 }, () => 1 + next(9));
    candidates = compass.map((_, face) =>
      Number(
        apertures(face)
          .map((i) => figures[i])
          .join(""),
      ),
    );
  } while (new Set(candidates).size !== 4);
  const file = candidates[heading];
  const extension = 420 + next(196);
  const route = routes[next(routes.length)];
  const bearings = route.slice(1).map((to, i) => bearing(route[i], to));
  const solution = wrap(hamburg - 60 + interval, 720);
  // Telegraphy line tiles are clockwise quarter-turns from their as-wired pose.
  const offsets = Array.from({ length: 16 }, () => 1 + next(3));
  const [boat, call] = tenders[next(tenders.length)];
  const signal = Array.from(call, (letter) => " RGW".indexOf(letter)).reverse();
  // Rows on the range board run from the top down. Each brass sight
  // covers a different row and column from the surveyor's station.
  const scale = Array.from({ length: 35 }, () => next(10));
  const wheels = [8, 24, 19].map((i) => scale[i]);
  if (wheels.every((n) => n === 0)) scale[8] = wheels[0] = 1;
  const wiring = layouts[next(layouts.length)];
  const patch = wiring.map((mask, i) => rotate(mask, offsets[i]));
  return {
    hamburg,
    interval,
    start,
    turn,
    heading,
    figures,
    file,
    extension,
    route,
    bearings,
    solution,
    patch,
    boat,
    signal,
    scale,
    wheels,
    wiring,
  };
}

export function onStation(player) {
  return player.crouch && Math.hypot(player.x + 0.49, player.z - 6.91) <= 0.194;
}

// Direction bits are north, east, south, west. The incoming line is the west
// terminal on row 2, the independent receivers are at the top and bottom right.
export function rotate(mask, times = 1) {
  for (let i = 0; i < wrap(times, 4); i++)
    mask = ((mask << 1) & 15) | (mask >> 3);
  return mask;
}
export function trace(board) {
  const power = new Set(),
    leaks = new Set(),
    receivers = new Set();
  const stack = board[4] & 8 ? [4] : [];
  while (stack.length) {
    const i = stack.pop();
    if (power.has(i)) continue;
    power.add(i);
    for (let d = 0; d < 4; d++) {
      if (!(board[i] & (1 << d))) continue;
      if (i === 4 && d === 3) continue;
      if ((i === 3 || i === 15) && d === 1) {
        receivers.add(i);
        continue;
      }
      const next = i + [-4, 1, 4, -1][d];
      if (
        next < 0 ||
        next >= 16 ||
        (d === 1 && i % 4 === 3) ||
        (d === 3 && i % 4 === 0) ||
        !(board[next] & (1 << ((d + 2) % 4)))
      )
        leaks.add(i);
      else stack.push(next);
    }
  }
  return {
    power,
    leaks,
    receivers,
    online: power.size === 16 && leaks.size === 0 && receivers.size === 2,
  };
}

// Fill the board left to right. The top and left neighbours decide
// which incoming pins are required. A single tee splits the line. Reject
// isolated loops even when every adjacent pair of pins agrees.
const layouts = [];
function enumerate(board, tee) {
  const i = board.length;
  if (i === 16) {
    if (trace(board).online) layouts.push(board.slice());
    return;
  }
  const north = !!(board[i - 4] & 4);
  const west = i % 4 === 0 ? i === 4 : !!(board[i - 1] & 2);
  for (const mask of [3, 6, 9, 12, 5, 10, 7, 11, 13, 14]) {
    const junction = [7, 11, 13, 14].includes(mask);
    if (junction && tee) continue;
    if (!!(mask & 1) !== north || !!(mask & 8) !== west) continue;
    if (i % 4 === 3 && !!(mask & 2) !== (i === 3 || i === 15)) continue;
    if (i >= 12 && mask & 4) continue;
    board.push(mask);
    enumerate(board, tee || junction);
    board.pop();
  }
}
enumerate([], false);

export function diagram(wiring) {
  const pieces = {
    3: "└",
    6: "┌",
    9: "┘",
    12: "┐",
    5: "│",
    10: "─",
    7: "├",
    11: "┴",
    13: "┤",
    14: "┬",
  };
  return [0, 4, 8, 12]
    .map((i) =>
      wiring
        .slice(i, i + 4)
        .map((mask) => pieces[mask])
        .join(""),
    )
    .join("\n");
}
export function newGame(seed = crypto.getRandomValues(new Uint32Array(1))[0]) {
  return {
    seed,
    seen: [],
    items: [],
    drawers: [],
    sheet: 0,
    lamp: true,
    clock: 665,
    clockOpen: false,
    officeOpen: false,
    safeOpen: false,
    trunkOpen: false,
    wheels: [0, 0, 0],
    gateOpen: false,
    sent: false,
    escaped: false,
    called: false,
    signals: [0, 0, 0, 0],
    patch: makeCase(seed).patch,
    elapsed: 0,
    hints: 0,
    player: null,
  };
}
export function readGame() {
  try {
    const saved = JSON.parse(localStorage.getItem("night-shift-walk-v1"));
    if (
      Number.isInteger(saved?.seed) &&
      Array.isArray(saved.items) &&
      Array.isArray(saved.seen) &&
      Array.isArray(saved.drawers) &&
      saved.patch?.length === 16
    ) {
      return { ...newGame(saved.seed), ...saved };
    }
  } catch {}
  return null;
}
export function saveGame(state) {
  try {
    localStorage.setItem("night-shift-walk-v1", JSON.stringify(state));
  } catch {}
}
