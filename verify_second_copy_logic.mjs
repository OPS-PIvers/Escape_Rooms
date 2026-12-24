// The Second Copy, without a browser: every seed gives a solvable case in
// both kinds of visit, the ledger adds up, the hints and the walls agree
// with the answers, the question bank gives nothing away, completion codes
// read back, and a player can walk to everything the case needs (and not
// through shut doors).
//
//   node verify_second_copy_logic.mjs
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  makeCase, newGame, openGalleries, trayTags, BAYS, TAGS, GALLERIES, LOCK_OF, PLATES, CHANNELS, SEAS, SEA_OF, PRICES, SETTLED, BOX_START, CAUSES,
  CHARGE, CHARGE_START, MONTHS, TOWNS, LETTERS, LINES, PROGRAMS, ON_RADIO, ON_TV, THEORY, TRUTH, EVIDENCE,
} from "./assets/js/second_copy/case.js";
import { trail, looks, documents, plateText, causeText, letterText, programText, endings, endingText, slipText, noteRight, noteText, tagHtml, listening } from "./assets/js/second_copy/story.js";
import { BOARDS, LABELS } from "./assets/js/second_copy/words.js";
import { BANK } from "./assets/js/second_copy/bank.js";
import { writeCode, readCode, setMark } from "./assets/js/second_copy/code.js";
import { readLesson } from "./assets/js/archiveQuiz.js";

const right = (list, want) => list.filter((v, i) => v === want[i]).length;

// ---- Cases ------------------------------------------------------------------
// Nothing starts solved (or one move from it), and every account in the
// ledger comes out at the price board's prices.
const codes = new Set(),
  boxes = new Set();
let left = 0;
for (let seed = 1; seed <= 5000; seed++) {
  const c = makeCase(seed * 2654435761);
  assert.match(c.code, /^[1-9]{6}$/);
  assert.strictEqual(c.code, BAYS.filter((b) => b.tag).map((b) => c.number[b.tag]).join(""), "the code reads along the timeline");
  assert.ok(tagHtml(c, "g3").includes("Object No. " + c.number.g3));
  assert.deepStrictEqual([...c.rack].sort((a, b) => a - b), PLATES);
  assert.ok(right(c.rack, PLATES) <= 1, "the plates start out of order");
  assert.ok(CHANNELS.every((k) => [0, 1, 2].includes(c.gates[k])));
  assert.ok(CHANNELS.filter((k) => c.gates[k] === SEA_OF[k]).length <= 1, "the dials start unsolved");
  assert.deepStrictEqual([...c.causes].sort(), [...CAUSES].sort());
  assert.ok(right(c.causes, CAUSES) <= 1, "the cards start out of order");
  assert.deepStrictEqual([...c.radio].sort(), [...ON_RADIO].sort());
  assert.deepStrictEqual([...c.tv].sort(), [...ON_TV].sort());
  assert.match(c.box, /^[1-9]{3}$/);
  assert.notStrictEqual(c.box, BOX_START.join(""));
  for (const [i, a] of c.ledger.entries()) {
    const spent = a.costs.reduce((x, y) => x + y, 0);
    assert.strictEqual(a.beaver - spent, a.balance, "the account settles");
    assert.strictEqual(String(a.balance), c.box[i]);
    assert.ok(a.text.includes(" " + a.beaver), "the account says what was brought");
  }
  codes.add(c.code);
  boxes.add(c.box);
  if (c.folders[0] === "blue") left++;
}
assert.ok(codes.size > 4000 && boxes.size > 200, "codes vary between games");
assert.ok(left > 2300 && left < 2700, "either folder can be the right one");
console.log("cases: 5000 seeds, " + codes.size + " storage codes, " + boxes.size + " strongbox numbers");

// Reading the ledger as a student would, from its words and the board's.
{
  const c = makeCase(11),
    docs = documents(c, newGame(11));
  const board = Object.fromEntries([...docs.prices[1].matchAll(/<td>([^<]+)<\/td><td>(\d+)<\/td>/g)].map(([, t, n]) => [t.toLowerCase(), +n]));
  assert.strictEqual(Object.keys(board).length, 8);
  const WORDS = { kettle: "copper kettle", blanket: "wool blanket", cloth: "cloth, one fathom", trap: "steel trap", axe: "axe", knife: "knife", knives: "knife", brooches: "silver brooches, four", beads: "beads, one string" };
  for (const [k, n] of Object.entries(PRICES)) assert.strictEqual(board[WORDS[k]], n, "the board's price for " + k);
  const settle = (text) => {
    const [, beaver, goods] = /brings?,? (\d+)[^.]*\. Takes? ([^.]*)\./.exec(text);
    let spent = 0;
    for (const part of goods.split(/, | and /)) {
      const many = /^(two|eight) /.test(part) ? 2 : 1;
      const word = Object.keys(WORDS).find((w) => part.includes(w) || part.includes(w.replace(/e$/, "")));
      assert.ok(word, "a priced good: " + part);
      spent += many * board[WORDS[word]];
    }
    return beaver - spent;
  };
  assert.strictEqual(settle(SETTLED.text), SETTLED.balance, "the settled account agrees with the board");
  for (let seed = 1; seed <= 400; seed++) for (const a of makeCase(seed).ledger) assert.strictEqual(settle(a.text), a.balance, a.text);
}

// ---- Visits ------------------------------------------------------------------
// Gallery III is always open. The galleries a visit skips are already
// solved, and their tags wait on the tray.
const pairs = new Set();
for (let seed = 1; seed <= 400; seed++) {
  const open = openGalleries(seed, "period");
  assert.ok(open.length === 3 && open.includes("g3"));
  pairs.add(open.join());
  const s = newGame(seed, "period");
  assert.deepStrictEqual([...s.open, ...trayTags(s)].sort(), GALLERIES);
  const steps = trail(makeCase(seed), s);
  for (const g of GALLERIES) assert.strictEqual(steps.some((r) => r.at === g && r.key !== "note"), s.open.includes(g), "hints only for galleries that are open");
}
assert.strictEqual(pairs.size, 10, "every pair of galleries comes up");
assert.deepStrictEqual(openGalleries(5, "whole"), GALLERIES);
assert.deepStrictEqual(openGalleries(5, ["g6"]), ["g3", "g6"], "a teacher's choice always keeps Gallery III");
assert.deepStrictEqual(Object.keys(LOCK_OF), GALLERIES);
console.log("visits: ok");

// ---- The history ------------------------------------------------------------------
const years = BAYS.map((b) => (/12,000/.test(b.date) ? -10000 : parseInt(b.date)));
assert.deepStrictEqual([...years].sort((a, b) => a - b), years, "bays run oldest to newest");
assert.deepStrictEqual(BAYS.filter((b) => b.tag).map((b) => b.tag), GALLERIES, "one bay for each gallery's tag");
for (const t of Object.values(TAGS)) assert.ok(!/\b1[0-9]{3}\b/.test(t.event), "a tag gives no date: " + t.event);
// Three Waters: matching the channels and seas the set was built with.
const relief = JSON.parse(readFileSync("assets/second_copy/relief.json", "utf8"));
assert.deepStrictEqual(Object.keys(relief.channels).sort(), [...CHANNELS].sort());
for (const k of CHANNELS) {
  assert.strictEqual(SEAS[SEA_OF[k]].replace(/^the /, ""), relief.seas[k], "the " + k + " channel's sea");
  const pts = relief.channels[k];
  assert.ok(pts.length > 40 && pts.every((p) => p.length === 3));
  // Each runs from the hill to the bed's edge, on the table.
  assert.ok(Math.hypot(pts[0][0] - relief.hill[0], pts[0][1] - relief.hill[1]) < 0.01, k + " starts at the hill");
  assert.ok(pts.every(([x, y, z]) => Math.abs(x + 8.6) <= 0.811 && Math.abs(y - 20) <= 0.861 && z > 0.77 && z < 0.86), k + " stays on the bed, under the rim");
}
const ends = Object.fromEntries(CHANNELS.map((k) => [k, relief.channels[k].at(-1)]));
assert.ok(ends.north[1] > 20.8 && ends.south[1] < 19.2 && ends.east[0] > -7.8, "channels leave by the north, south and east edges");
assert.deepStrictEqual(Object.keys(relief.gates).sort(), [...CHANNELS].sort());
// The treaty plates name land, never a year; the board that places them
// counts from 1849 and 1858.
assert.deepStrictEqual([...PLATES].sort((a, b) => a - b), PLATES, "plates in signing order");
const lands = JSON.parse(readFileSync("assets/second_copy/cessions.json", "utf8"));
for (const y of PLATES) {
  assert.ok(plateText[y].name && !/\b1[0-9]{3}\b/.test(plateText[y].name + plateText[y].text), "the plate gives no year: " + y);
  assert.ok(lands.treaties[y].length >= 1, "land for " + y);
}
assert.ok(!/\b18[0-9]{2}\b/.test(BOARDS["g3-treaties"].body), "the board gives no year either");
assert.deepStrictEqual([1849 - 12, 1849 + 2, 1849 + 2 + 3, 1849 + 2 + 3 + 1, 1858 + 5], PLATES, "and its sums come out");
// The cards: each quotes a board in the same gallery, word for word.
const walls = Object.values(BOARDS).filter((b) => b.g === 4).map((b) => b.body + (b.more || "")).join("\n");
assert.deepStrictEqual(Object.keys(causeText).sort(), [...CAUSES].sort());
for (const [k, t] of Object.entries(causeText)) assert.ok(walls.includes(t.quote.replace(/^“|”$/g, "")), "the card “" + k + "” quotes a wall: " + t.quote);
assert.ok(walls.includes("262") && !walls.includes("July 2"), "the walls send you to the battle map for the date");
assert.deepStrictEqual([CHARGE.day, MONTHS[CHARGE.month], CHARGE.year], [2, "July", 1863]);
assert.notDeepStrictEqual(CHARGE, CHARGE_START);
// The letters: each names no town on the map it belongs to.
assert.deepStrictEqual(LINES.flatMap((l) => l.letters).sort(), Object.keys(LETTERS).map(Number));
for (const [n, town] of Object.entries(LETTERS)) {
  assert.ok(TOWNS[town], "a socket for letter " + n);
  assert.ok(!letterText[n].body.includes(TOWNS[town].name) || n === "6", "letter " + n + " doesn't name " + TOWNS[town].name);
}
assert.ok(!/Hinckley/.test(letterText[6].body));
// The broadcasts: none says its own year aloud.
assert.deepStrictEqual([...ON_RADIO, ...ON_TV], PROGRAMS);
for (const k of PROGRAMS) assert.ok(!/\b19[0-9]{2}\b/.test(programText[k].body), k + " gives no year");
// The two folders differ only by chair and signatures, as the label says.
const model = LABELS["label-model"].body;
assert.ok(/Balcombe in the chair\. Fifty-three/.test(model) && /Sibley in the chair\. Fifty-one/.test(model));
assert.ok(slipText.blue.some((t) => /Sibley/.test(t)) && slipText.blue.some((t) => /51/.test(t)));
assert.ok(slipText.white.some((t) => /Balcombe/.test(t)) && slipText.white.some((t) => /53/.test(t)));
assert.ok(!/blue|white|Democrat|Republican/i.test([...slipText.blue, ...slipText.white].join()), "the slips don't name the party or the paper");
for (const part of ["who", "where", "why"]) assert.strictEqual(THEORY[part][0][0], TRUTH[part]);

// ---- Hints, documents, endings ----------------------------------------------------------
{
  const s = newGame(11),
    c = makeCase(11);
  const rows = trail(c, s);
  const of = (k) => rows.find((r) => r.key === k).tiers;
  for (const r of rows) assert.ok(r.tiers.length === 3 && r.tiers.every((t) => t.length > 15), "three hints for " + r.key);
  for (const b of BAYS.filter((b) => b.tag)) {
    const word = { g1: "Glaciers", g2: "The fort", g3: "Statehood", g4: "War", g5: "Iron ore", g6: "Hmong families" }[b.tag];
    assert.ok(of("timeline")[2].toLowerCase().includes((word + ": " + b.date).toLowerCase()), "the last hint pairs " + word + " with " + b.date);
  }
  assert.ok(PLATES.every((y) => of("plates")[2].includes(y + ": ")));
  assert.ok(CHANNELS.every((k) => of("relief")[2].includes(SEAS[SEA_OF[k]])));
  assert.ok(of("ledger")[2].includes(c.box.split("").join(" ")));
  assert.ok(of("keypad")[2].includes(c.code) && !of("keypad")[1].includes(c.code), "only the last hint gives the code");
  const docs = documents(c, s);
  for (const id of [...EVIDENCE, "note", "card", "rotation", "tray", "ledger", "prices", "benchNote"]) assert.ok(docs[id]?.[1].length > 40, "a document: " + id);
  assert.ok(!Object.values(docs).some((d) => d.some((t) => /undefined|NaN/.test(t))));
  assert.strictEqual(listening.length, new Set(listening).size);
  for (const id of listening) assert.ok(BOARDS[id], "a listening post reads " + id);
  for (const id of [...Object.keys(LABELS), ...Object.keys(BOARDS).map((k) => "panel-" + k)]) assert.ok(looks(id, c, s)?.[1], "it reads: " + id);
  assert.strictEqual(endings.length, 8);
  for (const loaded of ["blue", "white", null])
    for (const note of [null, { who: "floor", why: "tidy", text: "" }, { who: "guard", why: "hide", text: "<b>" }])
      for (const [k] of endings) {
        const text = endingText(k, { loaded, note });
        assert.ok(text.length > 120 && !/undefined|null|<b>/.test(text), k + " reads: " + text);
      }
  assert.ok(noteRight({ who: "floor", why: "tidy" }) && !noteRight({ who: "floor", why: "hide" }) && !noteRight(null));
  assert.match(noteText({ who: "floor", why: "tidy", text: "Hi." }), /floor crew moved Cart 3 .* Hi\.$/);
}
console.log("history, hints and endings: ok");

// ---- The question bank --------------------------------------------------------------------
// 48 questions, 8 per gallery, and no tell: the right answer is seldom the
// longest or the shortest, and sits in each place equally often.
assert.strictEqual(BANK.length, 48);
for (let g = 1; g <= 6; g++) assert.strictEqual(BANK.filter((q) => q.g === g).length, 8, "gallery " + g);
let longest = 0,
  shortest = 0;
const place = [0, 0, 0, 0];
for (const q of BANK) {
  assert.strictEqual(new Set(q.o).size, 4, "four different answers: " + q.q);
  assert.ok(q.c >= 0 && q.c < 4 && q.s && q.why && q.t && q.q);
  const size = q.o.map((o) => o.length);
  const others = size.filter((_, i) => i !== q.c);
  if (size[q.c] > Math.max(...others)) longest++;
  if (size[q.c] < Math.min(...others)) shortest++;
  assert.ok(size[q.c] <= Math.max(...others) * 1.35 + 5, "the right answer stands out by its length: " + q.q);
  place[q.c]++;
}
assert.ok(longest <= 16 && shortest <= 16, "guessing by length doesn't pay: " + longest + " longest, " + shortest + " shortest");
assert.ok(place.every((n) => n >= 8), "right answers are spread out: " + place);
const csv = readFileSync("art/second_copy/question_bank.csv", "utf8").trim().split("\n");
assert.strictEqual(csv.length - 1, BANK.length, "bank.js is made from the CSV (node art/second_copy/make_bank.mjs)");
for (const [i, q] of BANK.entries()) assert.ok(csv[i + 1].replaceAll('""', '"').includes(q.q), "bank.js matches the CSV at " + q.q);
const lesson = readLesson({ questions: BANK, config: { mode: "layered", minutes: 45 } });
assert.ok(lesson && lesson.questions.length === 48 && lesson.minutes === 45 && lesson.mode === "layered");
console.log("question bank: ok (" + longest + " longest, " + shortest + " shortest, places " + place + ")");

// ---- Completion codes ------------------------------------------------------------------------
{
  const set = setMark(lesson);
  let n = 0;
  for (let asked = 0; asked <= 20; asked++)
    for (let r = 0; r <= asked; r++)
      for (let ending = 0; ending < 8; ending++)
        for (let hints = 0; hints < 4; hints++, n++) {
          const text = writeCode({ right: r, asked, ending, hints, set });
          assert.match(text, /^[0-9A-Z]{3}-[0-9A-Z]{3}$/);
          assert.deepStrictEqual(readCode(text.toLowerCase().replace("-", " ")), { right: r, asked, ending, hints, set });
        }
  // One wrong character is nearly always caught.
  let slipped = 0;
  const digits = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  for (let i = 0; i < 6400; i++) {
    const text = writeCode({ right: i % 12, asked: 12, ending: i % 8, hints: i % 4, set }).replace("-", "");
    const at = i % 6,
      was = digits.indexOf(text[at]);
    if (readCode(text.slice(0, at) + digits[(was + 1 + (i % 31)) % 32] + text.slice(at + 1))) slipped++;
  }
  assert.ok(slipped < 6400 * 0.03, "a mistyped code is caught: " + slipped + " of 6400 got by");
  assert.strictEqual(readCode("hello"), null);
  console.log("completion codes: " + n + " read back, " + slipped + " of 6400 slips got by");
}

// Walking: flood the floor from the start in 10 cm steps.
const walkData = readFileSync("assets/second_copy/walk.json", "utf8");
globalThis.fetch = async () => ({ json: async () => JSON.parse(walkData) });
const W = await import("./assets/js/second_copy/walk.js");
await W.loadFloor();
function reach(pose) {
  const start = W.startPose();
  W.clampToWorld(start, pose);
  // On the 10 cm grid the steps are counted by.
  start.x = Math.round(start.x * 10) / 10;
  start.z = Math.round(start.z * 10) / 10;
  const key = (x, z) => Math.round(x * 10) + "," + Math.round(z * 10);
  const seen = new Set([key(start.x, start.z)]);
  const queue = [[start.x, start.z]];
  while (queue.length) {
    const [x, z] = queue.shift();
    for (const [dx, dz] of [
      [0.1, 0],
      [-0.1, 0],
      [0, 0.1],
      [0, -0.1],
    ]) {
      const p = { x, z, crouch: false };
      W.walk(p, dx, dz, pose);
      if (Math.hypot(p.x - x - dx, p.z - z - dz) > 0.02) continue;
      const k = key(p.x, p.z);
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push([p.x, p.z]);
    }
  }
  return (x, y, r = 0.35) =>
    [...seen].some((k) => {
      const [a, b] = k.split(",").map(Number);
      return Math.hypot(a / 10 - x, b / 10 + y) < r;
    });
}
// Places in Blender (x, y): x east, y north.
const places = {
  "the front of the constitution case": [-8.3, 4],
  "the back of the case (its loading drawer)": [-11.2, 4],
  "the map table": [-7.6, 3.0],
  "the plate rack": [-9.75, 2.4],
  "the convention model": [-7.6, 5.5],
  "the relief table's east side (its north and east dials)": [-7.15, 20.3],
  "the relief table's south side (its drawer and south dial)": [-8.4, 18.5],
  "the relief table's north side": [-8.8, 21.5],
  "the glacier diorama": [-9.1, 22.9],
  "the canoe": [-8.6, 18.4],
  "the tools case": [-5.85, 22.9],
  "the biome views": [-11.9, 20.0],
  "the Gallery II doorway": [-5.2, 12],
  "the trading post counter": [-10.2, 13.3],
  "the strongbox": [-8.15, 13.55],
  "the price board": [-7.45, 15.0],
  "the fort model's west side": [-9.3, 12.1],
  "the fort model's east side": [-6.7, 12.1],
  "the voyageur canoe": [-9.0, 11.0],
  "the Grand Portage map": [-11.9, 11.85],
  "the Scott portraits": [-5.6, 15.0],
  "the fort picture": [-5.1, 9.5],
  "the listening posts": [8.4, 22.9],
  "the bench drawer": [8.5, 21.1],
  "the card board": [11.8, 20.2],
  "the soldier's kit": [9.1, 19.1],
  "the battle map": [9.6, 17.0],
  "the first trunk": [6.7, 13.2],
  "the railroad map and its drawer": [11.9, 12.4],
  "the flour mill": [11.2, 10.1],
  "the mine car": [7.2, 9.5],
  "the log pile": [6.0, 14.3],
  "the radio": [10.4, 6.9],
  "the television": [10.4, 1.4],
  "the announcer's desk": [11.0, 3.2],
  "the capitol model": [6.8, 4.0],
  "the visitors' book": [6.1, 5.7],
  "the suffrage picture": [6.0, 7.1],
  "the hall's middle": [2, 12],
  "the rotunda bench and its tray": [0, 33.0],
  "the 1820 bay": [-3.6, 34.0],
  "the 1975 bay": [3.6, 34.0],
  "the keypad": [0.6, 36.3],
};
const open = reach({ store: 1, stair: 0 });
const inside = {
  "the cart": [-0.6, 42.6],
  "the phone": [2.2, 41.0],
  "the notepad": [1.0, 44.6],
  "the stair door": [2.2, 44.2],
};
for (const [name, [x, y]] of Object.entries({ ...places, ...inside })) assert.ok(open(x, y), "can reach " + name);
const shut = reach({ store: 0, stair: 0 });
for (const [name, [x, y]] of Object.entries(places)) assert.ok(shut(x, y), "can reach " + name + " before storage opens");
for (const [name, [x, y]] of Object.entries(inside)) assert.ok(!shut(x, y), "storage is shut: can't reach " + name);
assert.ok(!open(3.6, 45.5) && !open(5, 44.2), "the stair door holds until the game ends");
assert.ok(!open(0, -1.0), "the fire doors hold");
console.log("walking: ok");

// ---- The model ----------------------------------------------------------------
// Small graphics chips can't take a light sheet over 4096 texels a side.
const packed = gunzipSync(readFileSync(new URL("./assets/second_copy/room.bin", import.meta.url)));
const sheet = /"atlas": ?\[(\d+), ?(\d+)\]/.exec(packed.subarray(0, 400000).toString("latin1"));
assert.ok(sheet, "the model says how big its light sheet is");
assert.ok(sheet[1] <= 4096 && sheet[2] <= 4096, "the light sheet fits in 4096 texels: " + sheet[1] + " x " + sheet[2]);
console.log("light sheet: " + sheet[1] + " x " + sheet[2]);
console.log("second copy logic OK");
