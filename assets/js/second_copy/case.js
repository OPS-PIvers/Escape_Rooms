// The Second Copy: what changes from one game to the next, and the save.
//
// A seed decides each object tag's number (so the storage code changes), the
// trader's open accounts, how the puzzle pieces start out, and which of two
// plain folders on the cart holds which copy. The history stays the same.

export const SAVE_KEY = "second-copy-save";
let gameKey = SAVE_KEY;
export function useGameKey(key) {
  gameKey = key;
}
// 4: all six galleries, the cart's story, the clock that runs while you read.
export const VERSION = 4;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffled = (r, list) => {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const inPlace = (list, right) => list.filter((v, i) => v === right[i]).length;

// The timeline's eight bays, oldest on the left (art/second_copy/shared.py
// TIMELINE). Two hold fixed museum objects; each of the other six takes
// one gallery's tag.
export const BAYS = [
  { date: "About 12,000 years ago", tag: "g1" },
  { date: "1820", tag: "g2" },
  { date: "1849", fixed: "Minnesota Territory is created." },
  { date: "1858", tag: "g3" },
  { date: "1862", tag: "g4" },
  { date: "1890", tag: "g5" },
  { date: "1948", fixed: "Humphrey calls for civil rights." },
  { date: "1975 and after", tag: "g6" },
];
// Each gallery's object tag: an event, no date.
export const TAGS = {
  g1: { gallery: "I", event: "Glaciers melt and leave thousands of lakes." },
  g2: { gallery: "II", event: "Soldiers lay the cornerstone of a fort at Bdote." },
  g3: { gallery: "III", event: "Minnesota becomes the 32nd state." },
  g4: { gallery: "IV", event: "War comes to Minnesota, in the state and in the South." },
  g5: { gallery: "V", event: "Iron ore is found on the Mesabi Range." },
  g6: { gallery: "VI", event: "Hmong families begin arriving as refugees." },
};
export const GALLERIES = Object.keys(TAGS);
// The lock in each gallery, and the gallery each lock's questions come from.
export const LOCK_OF = { g1: "relief", g2: "ledger", g3: "map", g4: "causes", g5: "letters", g6: "log" };

// How much of the wing a game uses. Gallery III is always open: it's where
// the case is. A class period leaves three of the others' locks already
// tested by the curator, their tags waiting on the rotunda tray.
export const VISITS = {
  period: { galleries: 3, minutes: 45, label: "One class period", note: "three galleries, 45 minutes" },
  whole: { galleries: 6, minutes: 75, label: "The whole wing", note: "six galleries, 75 minutes" },
};
export function openGalleries(seed, visit) {
  if (Array.isArray(visit)) return GALLERIES.filter((g) => g === "g3" || visit.includes(g));
  if (visit !== "period") return GALLERIES.slice();
  const two = shuffled(rng(seed ^ 0x0a11), GALLERIES.filter((g) => g !== "g3")).slice(0, VISITS.period.galleries - 1);
  return GALLERIES.filter((g) => g === "g3" || two.includes(g));
}

// Gallery I's Three Waters table: a dial where each channel from the Hill
// of Three Waters leaves the map, each set to one of three seas
// (art/second_copy/relief.py, art/kit/props/museum.py selector_plate).
export const CHANNELS = ["north", "south", "east"];
export const SEAS = ["Hudson Bay", "the Gulf of Mexico", "the Atlantic Ocean"];
export const SEA_OF = { north: 0, south: 1, east: 2 };

// Gallery II: the price board (art/second_copy/furnish.py PRICES), and the
// open accounts, whose people stay the same while their goods change.
export const PRICES = {
  kettle: 6,
  blanket: 4,
  cloth: 3,
  trap: 3,
  axe: 2,
  knife: 1,
  brooches: 1,
  beads: 1,
};
const GOODS = {
  kettle: ["a kettle", "two kettles"],
  blanket: ["a blanket", "two blankets"],
  cloth: ["a fathom of cloth", "two fathoms of cloth"],
  trap: ["a steel trap", "two steel traps"],
  axe: ["an axe", "two axes"],
  knife: ["a knife", "two knives"],
  brooches: ["four silver brooches", "eight silver brooches"],
  beads: ["a string of beads", "two strings of beads"],
};
const ACCOUNTS = [
  { date: "May the 4th.", who: "My wife’s father, from the Pigeon River, brings", take: "Takes" },
  { date: "May the 9th.", who: "Her brother and his son, back from the winter hunt, bring", take: "Take" },
  { date: "May the 12th.", who: "Our partner, who winters with my wife’s people, brings", take: "Takes" },
];
export const SETTLED = { date: "May the 1st.", text: "The widow at the rice lake, my wife’s aunt, brings 9 beaver. Takes a blanket and a fathom of cloth.", balance: 2 };
const list = (words) => (words.length > 1 ? words.slice(0, -1).join(", ") + " and " + words.at(-1) : words[0]);
function accounts(r) {
  const balances = shuffled(r, [2, 3, 4, 5, 6, 7, 8]).slice(0, 3);
  return ACCOUNTS.map((a, i) => {
    let goods, cost;
    do {
      goods = shuffled(r, Object.keys(GOODS))
        .slice(0, i ? 3 : 2)
        .map((g) => [g, r() < (i === 2 ? 0.45 : 0.2) ? 2 : 1]);
      cost = goods.reduce((sum, [g, n]) => sum + PRICES[g] * n, 0);
    } while (cost < 6 || cost > 15 || goods.every(([g]) => PRICES[g] === PRICES[goods[0][0]]));
    const beaver = cost + balances[i];
    return {
      date: a.date,
      text: a.who + " " + beaver + (i ? "" : " beaver") + ". " + a.take + " " + list(goods.map(([g, n]) => GOODS[g][n - 1])) + ".",
      beaver,
      costs: goods.map(([g, n]) => PRICES[g] * n),
      balance: balances[i],
    };
  });
}
// The strongbox's wheels as the last visitor left them.
export const BOX_START = [1, 4, 8];

// Gallery III: the five treaty plates by the year each was signed. The
// plates themselves name only the land.
export const PLATES = [1837, 1851, 1854, 1855, 1863];

// Gallery IV: eight cards from the accounts on the walls, from the first
// cause to the last effect.
export const CAUSES = ["treaties", "smaller", "late", "hunger", "war", "trials", "camp", "driven"];
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// The bench drawer's date wheels: the First Minnesota's charge at Gettysburg.
export const CHARGE = { day: 2, month: 6, year: 1863 };
export const CHARGE_START = { day: 14, month: 3, year: 1861 };

// Gallery V: the railroad map's sockets, as fractions of the picture from
// its top left (g5_railroad.jpg), and where each trunk's letter was written.
export const TOWNS = {
  moorhead: { name: "Moorhead", x: 0.0778, y: 0.4708 },
  benson: { name: "Benson", x: 0.2411, y: 0.6874 },
  newulm: { name: "New Ulm", x: 0.4078, y: 0.8293 },
  minneapolis: { name: "Minneapolis", x: 0.5867, y: 0.7369 },
  stpaul: { name: "St. Paul", x: 0.6167, y: 0.7398 },
  hinckley: { name: "Hinckley", x: 0.6311, y: 0.5935 },
  winona: { name: "Winona", x: 0.83, y: 0.8647 },
  duluth: { name: "Duluth", x: 0.7578, y: 0.4819 },
  virginia: { name: "Virginia", x: 0.6744, y: 0.3799 },
};
export const LETTERS = { 1: "benson", 2: "newulm", 3: "virginia", 4: "moorhead", 5: "stpaul", 6: "hinckley" };
export const LINES = [
  { name: "Prairie lines", letters: [1, 4] },
  { name: "Northern lines", letters: [6, 3] },
  { name: "River lines", letters: [2, 5] },
];

// Gallery VI: six broadcasts, oldest first, three on each set.
export const PROGRAMS = ["citizens", "strike", "ration", "speech", "patrol", "families"];
export const ON_RADIO = ["citizens", "strike", "ration"];
export const ON_TV = ["speech", "patrol", "families"];

// What happened to Cart 3. The first of each is what the evidence shows.
export const THEORY = {
  who: [
    ["floor", "The floor crew"],
    ["exhibits", "The exhibits crew"],
    ["guard", "The guard"],
    ["education", "The education staff"],
  ],
  where: [
    ["storage", "Collections storage"],
    ["g5", "Gallery V"],
    ["classroom", "The classroom"],
    ["away", "Out of the building"],
  ],
  why: [
    ["tidy", "The hall floor had to be cleared, and everything on wheels was sent home"],
    ["hide", "Someone wanted to keep the second copy off display"],
    ["photos", "The copies were needed for the new photographs"],
    ["lesson", "A class was going to look at the copies"],
  ],
};
export const TRUTH = { who: "floor", where: "storage", why: "tidy" };

// The notes and slips that say what happened to the cart.
export const EVIDENCE = ["clipboard", "floorSlip", "tracks", "cartBoard", "workOrder"];

export function makeCase(seed) {
  const r = rng(seed ^ 0x5eed);
  const number = {};
  for (const id of GALLERIES) number[id] = 1 + Math.floor(r() * 9);
  // The storage code: the tags' numbers read left to right along the timeline.
  const code = BAYS.filter((b) => b.tag)
    .map((b) => number[b.tag])
    .join("");
  // The rack holds the plates out of order.
  let rack;
  do rack = shuffled(r, PLATES);
  while (inPlace(rack, PLATES) > 1);
  // The dials as the last visitor left them: at most one already right.
  let gates;
  do gates = Object.fromEntries(CHANNELS.map((k) => [k, Math.floor(r() * 3)]));
  while (CHANNELS.filter((k) => gates[k] === SEA_OF[k]).length > 1);
  const ledger = accounts(r);
  let causes;
  do causes = shuffled(r, CAUSES);
  while (inPlace(causes, CAUSES) > 1);
  // Which station and channel each broadcast is on.
  const radio = shuffled(r, ON_RADIO),
    tv = shuffled(r, ON_TV);
  // The folders on the cart, left to right.
  const folders = r() < 0.5 ? ["blue", "white"] : ["white", "blue"];
  return { seed, number, code, rack, gates, ledger, box: ledger.map((a) => a.balance).join(""), causes, radio, tv, folders };
}

export function newGame(seed = (Math.random() * 2 ** 32) >>> 0, visit = "whole") {
  const open = openGalleries(seed, visit);
  const done = (g) => !open.includes(g);
  const c = makeCase(seed);
  return {
    version: VERSION,
    seed,
    visit,
    open,
    elapsed: 0,
    limit: 0,
    seen: [],
    items: [],
    notebook: [],
    jotted: "",
    hintLog: [],
    hints: 0,
    warned: [],
    // Gallery III: which plate hangs beside which year, and the drawer.
    order: {},
    mapOpen: done("g3"),
    // Gallery I: the dials (null until first turned: the case's), the last
    // drop poured ({ n, right: { north, south, east } }) and the drawer.
    gates: done("g1") ? { ...SEA_OF } : null,
    pour: done("g1") ? { n: 1, right: { north: true, south: true, east: true } } : null,
    reliefOpen: done("g1"),
    // Gallery II: the strongbox's wheels (null until first set) and lid.
    wheels: done("g2") ? c.box.split("").map(Number) : null,
    boxOpen: done("g2"),
    // Gallery IV: the cards in their pockets, the bench drawer's date
    // wheels, and the drawer.
    causes: done("g4") ? CAUSES.slice() : null,
    charge: done("g4") ? { ...CHARGE } : null,
    benchOpen: done("g4"),
    // Gallery V: the town each letter is pinned to, and the mail drawer.
    pins: done("g5") ? { ...LETTERS } : {},
    mailOpen: done("g5"),
    // Gallery VI: which set is on, the two dials, the broadcasts heard, the log's rows and
    // the desk drawer.
    on: null,
    station: 0,
    channel: 0,
    heard: done("g6") ? PROGRAMS.slice() : [],
    log: done("g6") ? PROGRAMS.slice() : [null, null, null, null, null, null],
    logOpen: done("g6"),
    // Tags in hand, and which tag hangs in which bay.
    held: [],
    hung: {},
    storeOpen: false,
    // What you think happened to the cart.
    theory: { who: null, where: null, why: null },
    // "blue", "white" or null: the folder in your hands, the one in the case.
    carrying: null,
    loaded: null,
    // Your note to the curator: { who, why, text }.
    note: null,
    doors: 0,
    done: false,
    over: null,
    player: null,
  };
}
// The tags that wait on the rotunda tray: the galleries this visit skips.
export const trayTags = (s) => GALLERIES.filter((g) => !s.open.includes(g));

export function readGame() {
  try {
    const s = JSON.parse(localStorage.getItem(gameKey));
    return s && s.version === VERSION ? s : null;
  } catch {
    return null;
  }
}
export function saveGame(s) {
  try {
    localStorage.setItem(gameKey, JSON.stringify(s));
  } catch {}
}
export function clearGame() {
  try {
    localStorage.removeItem(gameKey);
  } catch {}
}
