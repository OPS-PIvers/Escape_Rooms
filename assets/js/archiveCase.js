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
export const routes = [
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
function stream(seed) {
  let n = seed >>> 0;
  return (max) => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return Math.floor((n / 4294967296) * max);
  };
}
function shuffle(list, next) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = next(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
// The telegram's origin decides which correction the clock needs. `ahead` is
// how many minutes the sender's clock runs ahead of Greenwich. Dutch clocks
// really did run twenty minutes ahead of London until 1940.
export const cities = [
  {
    city: "Hamburg",
    office: "Reichspost",
    desk: "HAMBURG CENTRAL",
    agent: "BRANDT",
    ahead: 60,
  },
  {
    city: "Rotterdam",
    office: "Rijkstelegraaf",
    desk: "ROTTERDAM",
    agent: "DE WIT",
    ahead: 20,
  },
  {
    city: "Port Said",
    office: "Eastern Telegraph Co.",
    desk: "PORT SAID",
    agent: "HADDAD",
    ahead: 120,
  },
];
// Cases saved as edition 2 could be wired from Lisbon, which needed no sum.
const lisbon = {
  city: "Lisbon",
  office: "Correios",
  desk: "LISBOA CENTRAL",
  agent: "MOREIRA",
  ahead: 0,
};
export const aheadText = ({ ahead }) =>
  ahead === 0
    ? "on the same time as"
    : (ahead === 60
        ? "one hour"
        : ahead === 120
          ? "two hours"
          : ahead + " minutes") + " ahead of";
export const deskDrawers = [
  "desk-0-0",
  "desk-0-1",
  "desk-0-2",
  "desk-1-0",
  "desk-1-1",
  "desk-1-2",
];
const deskItems = ["receipt", "passes", "telegram", "winder", "spools", "repair"];
// Hiding places for the optional secrets: the piece that is searched, where
// in the building it is, how the find is described, whether you must crouch
// to reach it, and how a crew member who hid something there would put it.
export const spots = [
  ["inkwell", "office", "under the felt base of the inkwell", false, "under the well Hale dips his pen in"],
  ["stamp", "office", "inside the hollow handle of the rubber stamp", false, "in the thing that says every debt is paid"],
  ["daybooks", "office", "between the stubs of the cut November pages", false, "where the November pages used to be"],
  ["pen", "office", "rolled inside the cap of the fountain pen", false, "inside the pen that struck us off"],
  ["spectacles", "office", "folded small under the reading glasses", false, "with the glasses Hale can’t read without"],
  ["saucer", "office", "taped beneath the saucer", false, "under your coffee"],
  ["chair", "office", "pushed down behind the seat cushion", false, "down the back of the director’s seat"],
  ["painting", "office", "tucked behind the frame of the portrait", false, "behind the Argosy in oils, over the safe"],
  ["map", "office", "slipped behind the lower roller of the old chart", false, "behind the ocean, above the crew cards"],
  ["window", "office", "wedged in the gap under the window sash", false, "in the draught by the river window"],
  ["parcels", "office", "inside the lid of a box file", false, "in with the box files"],
  ["west-case", "office", "behind the bottom row of ledgers", true, "behind the lowest row of ledgers, on your knees"],
  ["ladder", "office", "hooked under the top step of the library ladder", false, "under the highest step in the office"],
  ["palm", "office", "pressed into the soil of the potted palm", true, "in the only soil in the building"],
  ["books", "office", "hollowed into a volume of trade circulars", false, "in a book nobody has ever opened"],
  ["coat", "office", "sewn into the lining of the overcoat", false, "in the coat Hale means to travel in"],
  ["sideboard", "office", "in the cutlery tray of the sideboard", false, "with the spoons"],
  ["cupboard", "office", "behind the cash box in the sideboard cupboard", false, "behind the empty cash box"],
  ["desk", "office", "pinned under the desk’s kneehole", true, "where Hale’s knees go"],
  ["directory", "office", "behind the exchange directory", false, "behind the list of extensions"],
  ["orders", "gallery", "behind a notice on the staff board", false, "behind the notices nobody reads"],
  ["dispatch", "gallery", "inside the wire office pigeonhole", false, "where the wires are pinned up"],
  ["gallery", "gallery", "behind the masters’ board", false, "behind the names in gold"],
  ["freight", "quay", "between the slats of a customs crate", false, "in a crate that rings hollow"],
  ["berths", "quay", "behind the tender signal board", false, "behind the four boats"],
  ["landing", "quay", "under a loose plank of the landing stage", true, "under the boards at Stage 4"],
];
// Evidence turns up where it would have been dropped: the envelope and the
// blotter near the desk, the crumpled note where someone threw it, and the
// page from the porter’s book with the other papers.
const dropped = {
  ink: ["inkwell", "pen", "stamp", "saucer"],
  hand: ["desk", "daybooks", "books", "spectacles"],
  habit: ["chair", "palm", "coat", "window", "freight"],
  shift: ["directory", "orders", "dispatch", "parcels"],
};
// Office staff who could have sold the crew to the director. Each case puts
// four of them in the frame and gives them different particulars. Everyone
// has a reason (third) and a price (fourth), so motive alone settles nothing.
export const staff = [
  ["Edwin Pryce", "Chief clerk", "Twice passed over for the board. Hale has hinted at a seat.", "a seat on the board"],
  ["Mabel Bellamy", "Typist", "Types Hale’s private letters. Her brother owes the company forty pounds.", "her brother’s forty pounds"],
  ["Joseph Doyle", "Night porter", "Found asleep on duty in June. Hale said he’d forget it.", "one night’s sleep in June, forgotten"],
  ["Ruth Marsh", "Cashier", "The till was eleven pounds short in August. Nobody reported it.", "eleven pounds from the till, forgotten"],
  ["Arthur Quill", "Tally clerk", "Wanted Elsie Nash’s post for years. It’s vacant now.", "Elsie Nash’s desk"],
  ["Nora Fenn", "Telephonist", "Works the exchange. Hale tips her for anything interesting.", "a pound for every call she listened to"],
  ["Percy Lumb", "Office boy", "Fifteen. He’s been promised a clerk’s desk by Christmas.", "a clerk’s desk by Christmas"],
  ["Hilda Crane", "Bookkeeper", "Signed the coal docket for a voyage that never happened.", "his silence about the coal docket"],
];
export const traits = {
  ink: ["blue", "black", "violet", "red"],
  hand: ["left", "right"],
  habit: ["peppermints", "lavender water", "liniment", "coal-tar soap"],
  shift: ["day", "late"],
};
// Where the twelve pay their union dues. The cable has to go to the right one.
export const branches = ["Poplar", "Limehouse", "Wapping", "Rotherhithe"];
export const crewSize = 12;
export const talliesPerCase = 5;
function informant(next) {
  const kinds = Object.keys(traits);
  for (;;) {
    const people = shuffle(
      staff.map((_, i) => i),
      next,
    ).slice(0, 4);
    const particulars = people.map(() =>
      Object.fromEntries(kinds.map((k) => [k, next(traits[k].length)])),
    );
    const culprit = next(4);
    const used = shuffle(kinds, next).slice(0, 3);
    const match = (who, list) =>
      list.every((k) => particulars[who][k] === particulars[culprit][k]);
    const alone = [0, 1, 2, 3].filter((who) => match(who, used));
    // Every clue narrows the field, none settles it alone, together they do.
    const fair = used.every((k) => {
      const share = [0, 1, 2, 3].filter((who) => match(who, [k])).length;
      return share > 1 && share < 4;
    });
    if (alone.length === 1 && fair)
      return {
        suspects: people,
        particulars,
        culprit,
        clues: used.map((k) => [k, particulars[culprit][k]]),
      };
  }
}
export const currentEdition = 3;
export function makeCase(seed, edition = currentEdition) {
  const next = stream(seed);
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
  const leg = next(routes.length);
  const route = routes[leg];
  const bearings = route.slice(1).map((to, i) => bearing(route[i], to));
  // Variants draw from their own stream, so a seed keeps its original route.
  let h = (seed ^ 0x5bd1e995) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  const extra = stream(h ^ (h >>> 16));
  const varied = edition >= 2;
  const origin = varied
    ? (edition >= 3 ? cities : [cities[0], lisbon, cities[2]])[extra(3)]
    : cities[0];
  const source = varied && extra(2) ? "ribbon" : "grille";
  const placed = varied ? shuffle(deskItems, extra) : deskItems;
  const drawers = Object.fromEntries(deskDrawers.map((d, i) => [d, placed[i]]));
  const solution = wrap(hamburg - origin.ahead + interval, 720);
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
  // The typist's ribbon keeps the last crew index she typed, backwards.
  const used = new Set([file]);
  const ribbon = shuffle(
    [
      ["WARD A", file],
      ...["KEATING T", "SHAW B", "NASH E", "HOBBS W"].map((name) => {
        let n;
        do n = 111 + extra(889);
        while (used.has(n));
        used.add(n);
        return [name, n];
      }),
    ],
    extra,
  );
  const plot = informant(extra);
  const hides = shuffle(
    spots.map((_, i) => i),
    extra,
  );
  const crew = shuffle(
    Array.from({ length: crewSize }, (_, i) => i),
    extra,
  ).slice(0, talliesPerCase);
  const secrets = {};
  let free = hides.map((i) => spots[i][0]);
  if (edition >= 3)
    for (const [kind] of plot.clues) {
      const spot = free.find((name) => dropped[kind].includes(name));
      secrets[spot] = ["clue", kind];
      free = free.filter((name) => name !== spot);
    }
  crew.forEach((member, i) => (secrets[free[i]] = ["tally", member]));
  if (edition < 3)
    plot.clues.forEach(
      ([kind], i) => (secrets[free[talliesPerCase + i]] = ["clue", kind]),
    );
  // Each of tonight's five knows where the next one hid their tally.
  const leads = Object.fromEntries(
    crew.map((member, i) => [member, { to: crew[(i + 1) % crew.length], spot: free[(i + 1) % crew.length] }]),
  );
  return {
    edition,
    city: origin,
    branch: branches[extra(branches.length)],
    source,
    drawers,
    ribbon,
    ...plot,
    crew,
    secrets,
    leads,
    hamburg,
    interval,
    start,
    turn,
    heading,
    figures,
    file,
    extension,
    leg,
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
    edition: currentEdition,
    found: [],
    accused: null,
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
    cupboardOpen: false,
    liningOpen: false,
    wheels: [0, 0, 0],
    gateOpen: false,
    sent: false,
    escaped: false,
    called: false,
    signals: [0, 0, 0, 0],
    patch: makeCase(seed).patch,
    elapsed: 0,
    limit: 3600,
    warned: [],
    hints: 0,
    // Which step each hint was spent on, and when the last one was read.
    hintLog: [],
    hintAt: 0,
    // Lesson slips that had a wrong answer crossed out.
    struck: [],
    // After dawn the player may carry on without the clock.
    untimed: false,
    notebook: [],
    jotted: "",
    player: null,
  };
}
// A lesson file saves under its own key so it never resumes a home game.
let gameKey = "night-shift-walk-v1";
export function useGameKey(key) {
  gameKey = key;
}
export function readGame() {
  try {
    const saved = JSON.parse(localStorage.getItem(gameKey));
    if (
      Number.isInteger(saved?.seed) &&
      Array.isArray(saved.items) &&
      Array.isArray(saved.seen) &&
      Array.isArray(saved.drawers) &&
      saved.patch?.length === 16
    ) {
      // Saves from before the variants keep their original route.
      // Saves from before the dawn deadline get at least half an hour more.
      return {
        ...newGame(saved.seed),
        edition: 1,
        limit: Math.max(3600, (Number(saved.elapsed) || 0) + 1800),
        ...saved,
      };
    }
  } catch {}
  return null;
}
export function saveGame(state) {
  try {
    localStorage.setItem(gameKey, JSON.stringify(state));
  } catch {}
}

// The crew roll and the endings reached survive from case to case.
const rollKey = "night-shift-roll-v1";
export function readRoll() {
  try {
    const roll = JSON.parse(localStorage.getItem(rollKey));
    if (Array.isArray(roll?.crew) && Array.isArray(roll.endings))
      return { exposed: 0, ...roll };
  } catch {}
  return { crew: [], endings: [], exposed: 0 };
}
export function saveRoll(roll) {
  try {
    localStorage.setItem(rollKey, JSON.stringify(roll));
  } catch {}
}
