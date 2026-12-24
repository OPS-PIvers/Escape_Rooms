// The Ghost Print Job: what changes from one game to the next.
//
// A seed decides Theo's Chromebook and who else had it today, who has the
// cart's laptops out, the word hidden in page 1, which local history book
// holds the envelope and what Kay used to call Jess, the day Jess sent the
// job, where two of the jigsaw's missing pieces are hidden, how they're cut
// and the PIN on their backs. Side B has two editions and its own set of
// puzzle variations.
import { newProof } from "./proof.js";
import { cut } from "./jigsaw.js";

export const SAVE_KEY = "media-center-save";
let gameKey = SAVE_KEY;
export function useGameKey(key) {
  gameKey = key;
}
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
function shuffle(list, r) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const pick = (list, r) => list[Math.floor(r() * list.length)];

// Made-up students for the sign-out sheet. Theo is always on it, and so is
// a Teo from an earlier period, to keep you honest.
export const THEO = "Theo Bergstrom";
const students = [
  "Ava Lindahl",
  "Marcus Oyelaran",
  "Priya Sandoval",
  "Jonah Whitfield",
  "Lily Tran",
  "Teo Marsh",
  "Sam Kowalczyk",
  "Hannah Ricci",
  "Owen Haugland",
  "Grace Mbeki",
  "Eli Nakamura",
  "Maya Quist",
  "Ben Osei",
  "Nora Fitzgerald",
];

// Page 1 is a poem; its first letters spell a word to search the catalog
// for. Each word finds one local history book in the 977s.
export const poems = {
  FERRY: [
    "First thing every summer, we rode it across and back",
    "Even though it went nowhere we hadn't been",
    "Remember the deckhand who let us ring the bell?",
    "Rain the whole way, and we didn't care",
    "You said it was the only boat that never sank on you",
  ],
  MILLS: [
    "Most of our town was built by water, Mr. H. said",
    "In the creek, the old wheel still turns if it rains enough",
    "Leave it to you to fall in trying to touch it",
    "Leave it to me to fall in after you",
    "So that's where we start: where the water made the town",
  ],
  DEPOT: [
    "Down by the tracks, where we waited for trains that never came",
    "Every Saturday, two root beers, one bench",
    "Painted our names under the platform, remember?",
    "Old Mr. Lund chased us off with a broom",
    "That's where we start: where the town met the world",
  ],
  DAIRY: [
    "Dipped cones in June, the line out to the road",
    "All those cows on the sign, and you named every one",
    "I still say the one with the hat was Gertrude",
    "Rode our bikes there the day we got our braces off",
    "You know where we start: where this town got its milk",
  ],
};
// The four books in the catalog. Search any word and you'll find one; only
// the word in the poem finds the right one.
export const locals = {
  FERRY: ["977.651 SOR", "The Last Ferry: Crossing the Narrows, 1889–1961", "Sorensen, Arne"],
  MILLS: ["977.653 BEC", "Water Power: The Mills of Shady Creek", "Becker, Lois M."],
  DEPOT: ["977.656 KAR", "Whistle Stop: Our Town and the Railroad", "Karlsson, Dean"],
  DAIRY: ["977.658 HOL", "Milk Run: A Century of Lakeshore Dairy Farms", "Holm, Ruth"],
};

// Other books on the 900s shelf in aisle 5, in shelf order around the four.
export const shelf900 = [
  ["909.82 GIL", "The Twentieth Century in Pictures"],
  ["940.53 AMB", "D-Day: June 6, 1944"],
  ["951.05 CHA", "Wild Swans"],
  ["970.004 ERD", "American Indian Myths and Legends"],
  ["973.7 FOO", "The Civil War: A Narrative"],
  ["973.92 HAL", "The Fifties"],
  ["977.6 BLE", "Minnesota: A History"],
  ["977.6 TRE", "The State of Lakes"],
  ["977.65 OLS", "Lake Country Place Names"],
  ["977.66 MOR", "Iron Range Country"],
  ["978 STE", "The Big Sky Story"],
  ["979.4 STA", "California: The Golden Dream"],
];

// What Kay called Jess in seventh grade.
export const nicknames = ["MOOSE", "PICKLE", "BISCUIT", "SPROCKET", "JAYBIRD", "WAFFLES"];

// When Jess sent the job: a school day in May 2006 (the 29th was Memorial
// Day). The old printer jammed two minutes later.
const MAY_DAYS = [15, 16, 17, 18, 19, 22, 23, 24, 25, 26, 30, 31];
const TIMES = ["2:41", "2:58", "3:06", "3:12", "3:19"];

// Where Jess hid two of the four jigsaw pieces in 2006: places in the media
// center that haven't changed in twenty years, with a riddle for each in her
// envelope. The first piece is in the envelope itself, and the last is on
// the reel of the girls' own tape.
export const SPOTS = ["games", "fiction", "yearbooks", "label", "lid"];
export const riddles = {
  games: "One is in the box of letters with the dent in it, where you beat me with QUIXOTIC and never let me forget it.",
  fiction: "One is in the book the puzzle is the cover of. Fiction, under H. You know which.",
  yearbooks: "One is behind your sister’s yearbook, 2002, on the low shelf by the lunch tables. She’d kill us.",
  label: "One is behind the card on the end of the range that starts at zero. Slide it out.",
  lid: "One never left the puzzle table. It’s under the liner in the box lid, where nobody looks because nobody ever looks.",
};

export function makeCase(seed) {
  const r = rng(seed);
  // Theo's Chromebook: an asset tag like MC-24-0137. The door code is its last four digits.
  const used = new Set();
  const tag = () => {
    let t;
    do t = "MC-" + String(20 + Math.floor(r() * 6)) + "-" + String(1000 + Math.floor(r() * 8999));
    while (used.has(t.slice(-4)));
    used.add(t.slice(-4));
    return t;
  };
  const theoTag = tag();
  const doorCode = theoTag.slice(-4);
  // 30 slots. Two are still out this period: Theo's and one other's.
  const slots = shuffle([...Array(30).keys()].map((i) => i + 1), r);
  const roster = shuffle(students.filter((n) => n !== "Teo Marsh"), r);
  const rows = [];
  let k = 0;
  const add = (name, period, extra = {}) => rows.push({ name, period, slot: slots[k], tag: extra.tag || tag(), back: true, ...extra, k: k++ });
  // All earlier loans came back before period 4. One has a note instead of a tick.
  add(roster[0], 1);
  add(roster[1], 1);
  add("Teo Marsh", 2);
  add(roster[2], 2);
  add(roster[3], 2);
  add(roster[4], 3, { back: false, note: "returned 10:48, V." });
  add(roster[5], 3);
  const earlier = rows.filter((row) => row.back && row.name !== "Teo Marsh");
  // Period 4: Theo and one other are still out; two others brought theirs back early.
  const fourth = shuffle(
    [
      { name: THEO, tag: theoTag, back: false, smudged: true },
      { name: roster[6], back: false },
      { name: roster[7], back: true },
      { name: roster[8], back: true },
    ],
    r,
  );
  for (const row of fourth) add(row.name, 4, row);
  // Theo signed with snow on his gloves, and the tag in his row has run.
  // But every Chromebook lives in its own numbered slot, and somebody had
  // the same one earlier today.
  const theo = rows.find((row) => row.name === THEO);
  const before = pick(earlier, r);
  before.slot = theo.slot;
  before.tag = theoTag;
  const out = rows.filter((row) => row.period === 4 && !row.back).map((row) => row.slot).sort((a, b) => a - b);
  const cartCode = out.map((n) => String(n).padStart(2, "0")).join("");
  const word = pick(Object.keys(poems), r);
  const nickname = pick(nicknames, r);
  // The bracelet: the nickname's letters around a loop of beads, going
  // counterclockwise from the bead after the heart, with spacer beads between.
  const start = Math.floor(r() * 12);
  // The shelf: the twelve others with the four local books in call-number order.
  // The job's date, the PIN on the pieces and where they are.
  const day = pick(MAY_DAYS, r);
  const sent = { month: 5, day, year: 2006, time: pick(TIMES, r) + " PM" };
  let pin;
  do pin = String(1000 + Math.floor(r() * 9000));
  while (new Set(pin).size < 3);
  const spots = shuffle(SPOTS, r).slice(0, 2);
  const cuts = cut(r);
  // pieces[k]: piece k fits the hole GAP_COLS[pieces[k].gap]; it turns up
  // turned a number of quarter turns. Piece 0 is the one in the envelope,
  // piece 3 the one on the tape reel.
  const gaps = shuffle([0, 1, 2, 3], r);
  const turns = shuffle([0, 1, 2, 3], r);
  const pieces = gaps.map((gap, k) => ({ gap, turn: turns[k], where: ["envelope", ...spots, "reel"][k] }));
  const books = [...shelf900, ...Object.values(locals).map(([call, title]) => [call, title])].sort((a, b) => callKey(a[0]) - callKey(b[0]));
  return { seed, theoTag, doorCode, before, rows, cartCode, out, word, book: locals[word], nickname, start, books, sent, pin, cuts, pieces, spots };
}
export const callKey = (call) => parseFloat(call);

// Where the beads sit on the bracelet: 16 places around the loop. The
// heart is at `start`; the letters follow counterclockwise; the rest are
// plain spacer beads.
export function beads(c) {
  const n = 16;
  const out = new Array(n).fill("•");
  out[c.start % n] = "♥";
  const letters = c.nickname.split("");
  letters.forEach((ch, i) => (out[(c.start - 1 - i + n * 4) % n] = ch));
  // A few decoy letters among the spacers on the far side of the heart, so
  // the word isn't read off at a glance. The bead after the word's last
  // letter stays plain.
  const decoys = "KVJMAE";
  const room = n - letters.length - 1;
  for (let d = 0; d < 3; d++) {
    const offset = 2 + d * 2;
    if (offset < room) out[(c.start + offset) % n] = decoys[(c.seed + d * 5) % decoys.length];
  }
  return out;
}

export const newGame = (seed = crypto.getRandomValues(new Uint32Array(1))[0]) => ({
  version: VERSION,
  seed,
  elapsed: 0,
  limit: 0,
  player: null,
  seen: [],
  items: [],
  notebook: [],
  jotted: "",
  hintLog: [],
  hints: 0,
  // Hints come back over time: how many are left, and when the next is due.
  hintsLeft: 3,
  hintAt: 0,
  warned: [],
  proof: newProof(),
  // The lights are on until the storm takes the power; the copier wakes in
  // the dark. `heard` is what Ms. Varga has said on the radio.
  power: true,
  darkAt: 0,
  torch: false,
  heard: [],
  forK: null,
  // The note for Ms. Varga: a word in each blank, and how many times you've
  // tried to leave it with something wrong.
  answer: {},
  tries: 0,
  trayFull: false,
  lock: [0, 0, 0, 0],
  loans: [],
  column: -1,
  call: "",
  studyOpen: false,
  officeOpen: false,
  // The staff office's drawers (peninsula 0-2, leg 3-5, top to bottom),
  // hutch doors and computer.
  office: { drawers: [false, false, false, false, false, false], hutch: [false, false], screen: true, dark: false },
  cartOpen: false,
  // Which way the bracelet is lying: eighths of a turn, and face down or not.
  bracelet: { turn: 0, over: false },
  // The jigsaw: which hole each piece is in (-1 for in your folder), and
  // how far you've turned the loose ones.
  placed: [-1, -1, -1, -1],
  turned: [0, 0, 0, 0],
  flipped: false,
  drawerOpen: false,
  tinOpen: false,
  searched: [],
  found: false,
  aisle: 0,
  bookOut: false,
  gameOpen: false,
  gameMove: -1,
  leftGame: false,
  serverIn: false,
  released: false,
  blamed: null,
  gave: false,
  gaveReply: false,
  done: false,
});

export function readGame() {
  try {
    const s = JSON.parse(localStorage.getItem(gameKey));
    if (s && s.version === VERSION && Number.isFinite(s.seed)) return { ...newGame(s.seed), ...s };
  } catch {}
  return null;
}
export function saveGame(s) {
  try {
    localStorage.setItem(gameKey, JSON.stringify(s));
  } catch {}
}
