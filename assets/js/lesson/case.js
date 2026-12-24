// The Last Lesson: what changes from one game to the next.
//
// A seed decides who sat where in 1947, who missed the last day, where
// Ruth's postcard came from, which books were on Walter's library card,
// what the other desks hold and the word Ruth misspelled. The story and
// the room start in the same place each night.

export const SAVE_KEY = "last-lesson-save";
// A teacher's lesson keeps its own save, so a class file never resumes a home game.
let gameKey = SAVE_KEY;
export function useGameKey(key) {
  gameKey = key;
}
export const VERSION = 1;

// The night in school minutes: from seven in the evening, when the drift
// shut the door, until the wreckers come at seven.
export const START = 19 * 60;
export const NIGHT = 12 * 60;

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

// Grade 7, 1946-47. Ruth and Walter are always in the class.
export const pupils = [
  "Ruth Lindqvist",
  "Walter Pruitt",
  "Margaret Holm",
  "Eddie Kowalski",
  "Lillian Brandt",
  "Arnold Strand",
  "Dorothy Reyes",
  "Harold Moe",
  "Frances Engel",
  "Leonard Haugen",
  "Irene Novak",
  "Clifford Tate",
  "Agnes Dvorak",
  "Raymond Ojala",
  "Jean Whitford",
  "Stanley Berg",
];

// Places Ruth could have written from. Each lies close to a ten-degree
// crossing on the 1946 map, so the globe's rings can be set exactly.
export function turnRings(latitude, longitude) {
  // The school globe has one mark for the date line and no pole stops.
  const lat = Math.min(80, Math.max(-80, Math.round(latitude / 10) * 10)) || 0;
  const wrapped = Math.round(longitude / 10) * 10;
  return [lat, ((((wrapped + 170) % 360) + 360) % 360) - 170];
}

export const places = [
  ["Cairo", "Egypt", 30, 30],
  ["Reykjavik", "Iceland", 60, -20],
  ["Anchorage", "Alaska", 60, -150],
  ["Lima", "Peru", -10, -80],
  ["Rio de Janeiro", "Brazil", -20, -40],
  ["Bombay", "India", 20, 70],
  ["Tokyo", "Japan", 40, 140],
  ["Wellington", "New Zealand", -40, 170],
  ["Honolulu", "Hawaii", 20, -160],
  ["Cape Town", "South Africa", -30, 20],
];

// Library books with Dewey call numbers. Spine labels show the number
// and the first three letters of the author.
const library = [
  ["032", "The Book of Knowledge, Vol. 4", "Mee"],
  ["133.1", "Haunted Houses of the Old World", "Whi"],
  ["292", "Tales of the Greek Heroes", "Kin"],
  ["398.2", "Grimm's Fairy Tales", "Gri"],
  ["423", "The Little Speller's Dictionary", "Web"],
  ["520", "The Stars for Young Explorers", "Rey"],
  ["523.3", "The Moon and Her Mysteries", "Pal"],
  ["551.5", "Weather and Why", "Lyn"],
  ["567.9", "All About Dinosaurs", "And"],
  ["595.7", "Insects of the Prairie", "Cla"],
  ["629.4", "Rockets and Space Travel", "Ley"],
  ["641.5", "The Boys' and Girls' Cook Book", "Bet"],
  ["745.5", "Things to Make on Rainy Days", "Fra"],
  ["796.3", "Baseball's Great Pitchers", "Smi"],
  ["811", "A Child's Garden of Verses", "Ste"],
  ["910.4", "Around the World on a Freighter", "Hal"],
  ["917.76", "Minnesota: Land of Lakes", "Bla"],
  ["973.7", "Abe Lincoln Grows Up", "San"],
  ["Fic Alc", "Little Women", "Alc"],
  ["Fic Twa", "The Adventures of Tom Sawyer", "Twa"],
];
// Numbers first, smallest to largest; then stories, by the author's letters.
export const sortKey = (call) =>
  call.startsWith("Fic")
    ? 1000 + (call.charCodeAt(4) - 64) + (call.charCodeAt(5) - 96) / 30
    : parseFloat(call);

// Words a county bee in 1947 might have used. Ruth misspelled one.
// Keep the order stable so saved seeds still draw the same spelling word.
// Each entry includes the two guide words for the open dictionary.
export const dictionary = {
  SEPARATE: ["adj.", "Set apart. Belonging to one alone.", "sentinel", "sequence"],
  OCCASION: ["n.", "A particular time or event.", "obtain", "ocean"],
  RHYTHM: ["n.", "A regular pattern of beats or sounds.", "reward", "ribbon"],
  CEMETERY: ["n.", "A place set apart for burial.", "cellar", "century"],
  BOUNDARY: ["n.", "A line that marks the limit of a place.", "bough", "bowl"],
  CALENDAR: ["n.", "A table of the days and months of a year.", "cake", "call"],
};
export const words = Object.keys(dictionary);

// The letter the judge should have caught in each of Ruth's slips (story.js).
export const wrongLetter = { SEPARATE: "E", OCCASION: "S", RHYTHM: "Y", CEMETERY: "A", BOUNDARY: "E", CALENDAR: "E" };
// ...and the letter that belonged there, always among the decoys.
const rightLetter = { SEPARATE: "A", CEMETERY: "E", BOUNDARY: "A", CALENDAR: "A" };

// Mr Olsen's whistle: four notes on the treble staff that spell a word.
export const tunes = ["CAGE", "BEAD", "FADE", "FACE", "DEAF", "EDGE", "BEEF", "CAFE"];

// School records in the boiler room, one box a year, labelled in Roman
// numerals. 1946, 1944 and 1949 are always there: they look most like 1947.
export const roman = (n) => {
  let out = "";
  for (const [v, s] of [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]])
    while (n >= v) {
      out += s;
      n -= v;
    }
  return out;
};

// The capsule is too heavy to carry down a ladder. Its weight (lb) and the
// rope (ft) decide how many strands of the tackle to use: each strand
// halves what you hold, and the rope must run the 12 ft drop once per
// strand. You can hold 15 lb. Exactly one count works for each.
export const DROP = 12;
export const HOLD = 15;
export const loads = [
  [25, 30],
  [40, 40],
  [35, 40],
  [55, 50],
];
export const strandsFor = ([weight, rope]) => [1, 2, 3, 4].filter((n) => weight / n <= HOLD && n * DROP <= rope);

// Bricks on the chimney's south face, in courses from the attic floor and
// running bond, as art/last_lesson/shared.py lays them: (course, centre)
// with the centre measured from the face's middle. Three bricks close the
// hollow (attic.py `loose`). Any one of them can be the key brick that has
// to come out first; the other two follow it.
export const LOOSE_BRICKS = [[2, 0.1285], [1, -0.0175], [3, -0.0175]];
const brickSlots = [
  [0, -0.1505], [0, 0.1285], [1, -0.2235], [1, 0.2545], [2, -0.1505], [3, -0.2235],
  [3, 0.2545], [4, -0.1505], [4, 0.1285], [5, -0.0175], [5, 0.2545],
];

// That whole face as the attic shows it, for the puzzle's own drawing of it:
// six courses, each brick as [course, left, right, centre], left and right as
// a share of the width. The last brick of every course turns the corner. On
// odd courses it is the end of a brick from the east side, 133 mm wide, with
// a cut brick beside it.
const COURSES = [[0, 0.279, 0.558, 0.611], [0, 0.133, 0.412, 0.478, 0.611]];
export const brickFace = () =>
  [...Array(6).keys()].flatMap((course) =>
    COURSES[course % 2].slice(1).map((end, i) => {
      const at = COURSES[course % 2][i];
      return [course, at / 0.611, end / 0.611, (at + end) / 2 - 0.29];
    }),
  );

// Things kept in the other desks. Some echo the lost-and-found notice.
export const keepsakes = [
  ["marbles", "A cloth bag of marbles", "Clay and glass, with one big blue shooter. A name is stitched on the bag in red thread."],
  ["harmonica", "A harmonica", "A tin harmonica, worn smooth. The lost-and-found notice on the board asked about one of these."],
  ["mitten", "One red mitten", "Hand-knitted, with a darned thumb. Its partner is nowhere to be seen."],
  ["comic", "A comic book", "‘Captain Marvel Adventures’, 1947, the cover soft from rereading. A note inside reads: ‘Give it BACK, Eddie.’"],
  ["note", "A folded note", "‘Do you want to go skating Saturday? Check one: YES / NO / MAYBE.’ Nobody checked anything."],
  ["homework", "Arithmetic homework", "Long division, half finished, with a red pencil remark: ‘Show your working. — E.A.’"],
  ["drawing", "A pencil drawing", "Miss Avery at the blackboard, drawn from the back row. Someone has added a halo, then rubbed it out."],
  ["jacks", "A tin of jacks", "Six jacks and a red rubber ball, rattling in a tobacco tin."],
  ["valentine", "A paper valentine", "Cut from red construction paper, unsigned. ‘To the best speller in Pine Hollow.’"],
  ["recipe", "A recipe card", "‘Grandma Holm's Molasses Cookies.’ The card is spotted with butter."],
  ["ruler", "A wooden ruler", "Twelve inches, with initials carved into the back: W.P. + R.L. Someone has tried to sand it off."],
  ["map", "A hand-drawn map", "The schoolyard, with an X by the flagpole and the words ‘NOT HERE’ written beside it."],
  ["stamps", "A stamp album", "Half full. A gap is labelled ‘New Zealand — Ruth will send one’."],
  ["pencil", "A chewed pencil", "Ticonderoga No. 2, gnawed to the stub. Nothing else."],
];

// The seating chart: rows A (front, by the blackboard) to D (back), seats
// 1 to 4 from the bookcase on the west wall to the windows.
export const ROWS = ["A", "B", "C", "D"];
// Desk index k in the model runs back row first (k = row * 4 + col with
// row 0 at the back). Row A is the front row.
export function deskLabel(k) {
  const back = Math.floor(k / 4);
  const col = k % 4;
  return ROWS[3 - back] + (col + 1);
}

export function makeCase(seed) {
  const r = rng(seed);
  const seats = shuffle(pupils.map((_, i) => i), r);
  // seats[k] = pupil sitting at desk k.
  const deskOf = (pupil) => seats.indexOf(pupil);
  const others = shuffle([...pupils.keys()].filter((i) => i > 1), r);
  const absent = [0, others[0]];
  const place = places[Math.floor(r() * places.length)];
  // Walter's four books, then four other returns in the exhibit.
  const pool = shuffle(library.map((b, i) => i), r);
  const walter = pool.slice(0, 4).sort((a, b) => sortKey(library[a][0]) - sortKey(library[b][0]));
  const strays = pool.slice(4, 8);
  // The gap shelf: books already in place around the four gaps.
  const used = new Set([...walter, ...strays]);
  const free = library.map((_, i) => i).filter((i) => !used.has(i));
  const shelf = [];
  const calls = walter.map((i) => sortKey(library[i][0]));
  // Make sure each gap is bounded by shelved books so its place is unique.
  const shelvedFree = free.slice().sort((a, b) => sortKey(library[a][0]) - sortKey(library[b][0]));
  let gap = 0;
  for (const i of shelvedFree) {
    const k = sortKey(library[i][0]);
    while (gap < calls.length && calls[gap] < k) {
      shelf.push({ gap });
      gap++;
    }
    shelf.push({ book: i });
  }
  while (gap < calls.length) shelf.push({ gap: gap++ });
  // Keep the shelf to about a dozen spines: trim from the ends, never
  // removing a book that separates two gaps.
  let trimmed = shelf;
  while (trimmed.length > 12) {
    if (trimmed[0].book !== undefined && trimmed[1].book !== undefined) trimmed = trimmed.slice(1);
    else if (trimmed.at(-1).book !== undefined && trimmed.at(-2).book !== undefined) trimmed = trimmed.slice(0, -1);
    else break;
  }
  const cart = shuffle([...walter, ...strays], r);
  // Desk contents. Ruth's desk holds the postcard, the other absentee's
  // the blank sheet. Everyone else gets a keepsake.
  const contents = {};
  contents[deskOf(absent[0])] = "postcard";
  contents[deskOf(absent[1])] = "lemon";
  const things = shuffle(keepsakes.map((k) => k[0]), r);
  let t = 0;
  for (let k = 0; k < 16; k++) if (!contents[k]) contents[k] = things[t++];
  // One ordinary desk has a false bottom with Walter's practice list.
  const plain = shuffle(
    [...Array(16).keys()].filter((k) => contents[k] !== "postcard" && contents[k] !== "lemon"),
    r,
  );
  const word = words[Math.floor(r() * words.length)];
  // Part Two: the padlock tune, the records boxes, the bricks, the load.
  const tune = tunes[Math.floor(r() * tunes.length)];
  const decoyYears = shuffle([1936, 1937, 1938, 1939, 1940, 1941, 1942, 1943, 1945, 1948, 1950, 1951, 1952, 1953, 1954, 1955, 1956], r).slice(0, 8);
  const boxes = shuffle([1947, 1946, 1944, 1949, ...decoyYears], r);
  const answer = wrongLetter[word];
  // Decoys: the right letter first, then the word's other letters, then
  // a few strangers.
  const own = shuffle([...new Set(word.split(""))].filter((ch) => ch !== answer && ch !== rightLetter[word]), r);
  const strangers = shuffle([..."BDHKLMNOU"].filter((ch) => !word.includes(ch)), r);
  const letters = shuffle([...(rightLetter[word] ? [rightLetter[word]] : []), ...own.slice(0, 4), ...strangers].slice(0, 6), r);
  const slots = shuffle(brickSlots, r).slice(0, 6);
  // A stream of its own, so older seeds keep every other draw.
  const key = LOOSE_BRICKS[Math.floor(rng(seed ^ 0x4b455942)() * LOOSE_BRICKS.length)];
  const bricks = [{ slot: key, letter: answer, loose: true }, ...slots.map((slot, i) => ({ slot, letter: letters[i] }))];
  const load = loads[Math.floor(r() * loads.length)];
  return {
    seed,
    seats,
    absent,
    deskOf,
    place,
    walter,
    strays,
    cart,
    shelf: trimmed,
    contents,
    falseBottom: plain[0],
    word,
    library,
    tune,
    boxes,
    bricks,
    load,
  };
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
  warned: [],
  lids: [],
  drawers: [],
  shelved: [],
  map: false,
  globe: null,
  globeOpen: false,
  drawerOpen: false,
  bookcaseOpen: false,
  trunkOpen: false,
  boardUp: false,
  lamp: 1,
  bulb: 0,
  torch: false,
  inked: false,
  lock: [0, 0, 0, 0],
  cartMoved: false,
  flagDown: false,
  pole: "flag",
  trapOpen: false,
  hatchOpen: false,
  boxOpen: false,
  searched: [],
  bricksOut: false,
  scraped: [],
  misses: 0,
  rig: null,
  capsuleDown: false,
  capsuleOpen: false,
  frames: [],
  shades: [false, false, false],
  projection: null,
  printMatched: false,
  proved: false,
  bagOpen: false,
  delivery: null,
  sealed: false,
  burned: false,
  trophyLeft: false,
  done: false,
  escaped: false,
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
