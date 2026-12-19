// The Second Copy: what changes from one game to the next, and the save.
//
// A seed decides each object tag's number, so the storage code changes
// every game. The story, the timeline and the treaty dates stay the same.

export const SAVE_KEY = "second-copy-save";
let gameKey = SAVE_KEY;
export function useGameKey(key) {
  gameKey = key;
}
// 2: Gallery I opened (its tag left the tray; the Three Waters table).
// 3: Gallery II opened (its tag left the tray; the trader's strongbox).
export const VERSION = 3;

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
// The tags from galleries that are closed in this build wait on the
// curator's tray in the rotunda.
export const TRAY = ["g4", "g5", "g6"];

// Gallery II's strongbox: the balances of the trader's three open ledger
// entries at the price board's prices (art/second_copy/furnish.py LEDGER_*,
// PRICES; story.js ledger), and its wheels as the last visitor left them.
export const BOX_CODE = "376";
export const BOX_START = [1, 4, 8];

// Gallery I's Three Waters table: a dial where each channel from the Hill
// of Three Waters leaves the map, each set to one of three seas
// (art/second_copy/relief.py, art/kit/props/museum.py selector_plate).
export const CHANNELS = ["north", "south", "east"];
export const SEAS = ["Hudson Bay", "the Gulf of Mexico", "the Atlantic Ocean"];
export const SEA_OF = { north: 0, south: 1, east: 2 };

// The treaty plates, in the order they were signed.
export const PLATES = [1837, 1851, 1854, 1855, 1863];

export function makeCase(seed) {
  const r = rng(seed ^ 0x5eed);
  const number = {};
  for (const id of Object.keys(TAGS)) number[id] = 1 + Math.floor(r() * 9);
  // The storage code: the tags' numbers read left to right along the timeline.
  const code = BAYS.filter((b) => b.tag)
    .map((b) => number[b.tag])
    .join("");
  // The rack holds the plates out of order.
  const rack = PLATES.slice();
  do
    for (let i = rack.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [rack[i], rack[j]] = [rack[j], rack[i]];
    }
  while (rack.every((y, i) => y === PLATES[i]));
  // The dials as the last visitor left them: at most one already right.
  let gates;
  do gates = Object.fromEntries(CHANNELS.map((k) => [k, Math.floor(r() * 3)]));
  while (CHANNELS.filter((k) => gates[k] === SEA_OF[k]).length > 1);
  return { seed, number, code, rack, gates };
}

export function newGame(seed = (Math.random() * 2 ** 32) >>> 0) {
  return {
    version: VERSION,
    seed,
    elapsed: 0,
    limit: 0,
    seen: [],
    items: [],
    notebook: [],
    jotted: "",
    hintLog: [],
    hints: 0,
    warned: [],
    // Plates laid on the map, in order.
    plates: [],
    mapOpen: false,
    // Gallery I: the dials (null until first turned: the case's), the last
    // drop poured ({ n, right: { north, south, east } }) and the drawer.
    gates: null,
    pour: null,
    reliefOpen: false,
    // Gallery II: the strongbox's wheels (null until first set) and lid.
    wheels: null,
    boxOpen: false,
    // Tags in hand, and which tag hangs in which bay.
    held: [],
    hung: {},
    storeOpen: false,
    // "blue", "white" or null: the folder in your hands, the one in the case.
    carrying: null,
    loaded: null,
    note: null,
    done: false,
    over: null,
    player: null,
  };
}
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
