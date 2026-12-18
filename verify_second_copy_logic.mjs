// The Second Copy, without a browser: every seed gives a solvable case, the
// question bank is well formed, the hints agree with the timeline, and a
// player can walk to everything the case needs (and not through shut doors).
//
//   node verify_second_copy_logic.mjs
import assert from "node:assert";
import { readFileSync } from "node:fs";
import { makeCase, newGame, BAYS, TAGS, TRAY, PLATES, CHANNELS, SEAS, SEA_OF, BOX_CODE, BOX_START } from "./assets/js/second_copy/case.js";
import { trail, looks, documents, plateText, endings, tagHtml } from "./assets/js/second_copy/story.js";
import { BANK } from "./assets/js/second_copy/bank.js";
import { readLesson } from "./assets/js/archiveQuiz.js";

// Cases: six digits, 1-9, the tags' numbers in bay order; the rack is never
// already sorted; codes vary from game to game.
const codes = new Set();
for (let seed = 1; seed <= 5000; seed++) {
  const c = makeCase(seed * 2654435761);
  assert.match(c.code, /^[1-9]{6}$/);
  assert.strictEqual(c.code, BAYS.filter((b) => b.tag).map((b) => c.number[b.tag]).join(""));
  assert.deepStrictEqual([...c.rack].sort(), PLATES.map(String).sort().map(Number));
  assert.notDeepStrictEqual(c.rack, PLATES);
  assert.ok(tagHtml(c, "g3").includes("Object No. " + c.number.g3));
  // The relief table's dials never start solved: at most one is right.
  assert.ok(CHANNELS.every((k) => [0, 1, 2].includes(c.gates[k])));
  assert.ok(CHANNELS.filter((k) => c.gates[k] === SEA_OF[k]).length <= 1, "the dials start unsolved");
  codes.add(c.code);
}
assert.ok(codes.size > 4000, "codes vary between games");
console.log("cases: 5000 seeds, " + codes.size + " different codes");

// The timeline: eight bays oldest to newest, six tags, each tag once; the
// tray holds every tag but those of the open galleries, I, II and III.
const years = BAYS.map((b) => (/12,000/.test(b.date) ? -10000 : parseInt(b.date)));
assert.deepStrictEqual([...years].sort((a, b) => a - b), years, "bays run oldest to newest");
assert.deepStrictEqual(BAYS.filter((b) => b.tag).map((b) => b.tag).sort(), Object.keys(TAGS).sort());
assert.deepStrictEqual([...TRAY, "g1", "g2", "g3"].sort(), Object.keys(TAGS).sort());
// Three Waters: north to Hudson Bay, south to the Gulf, east to the Atlantic,
// matching the channels and seas the set was built with.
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
assert.deepStrictEqual([...PLATES].sort((a, b) => a - b), PLATES, "plates in signing order");
for (const y of PLATES) assert.ok(plateText[y]?.length === 3, "plate text for " + y);
for (const t of Object.values(TAGS)) assert.ok(!/\b1[0-9]{3}\b/.test(t.event), "a tag gives no date: " + t.event);

// Hints: the last timeline hint pairs each event with its bay's date.
const s = newGame(11);
const c = makeCase(11);
const rows = trail(c, s);
const timeline = rows.find(([k]) => k === "timeline")[4];
for (const b of BAYS.filter((b) => b.tag)) {
  const word = { g1: "Glaciers", g2: "Fort at Bdote", g3: "Statehood", g4: "War", g5: "Iron ore", g6: "Hmong families" }[b.tag];
  assert.ok(timeline.toLowerCase().includes((word + ": " + b.date).toLowerCase()), "hint names " + word + " with " + b.date);
}
assert.ok(rows.find(([k]) => k === "plates")[4].includes(PLATES.join(", ")));
const reliefHint = rows.find(([k]) => k === "relief")[4];
for (const k of CHANNELS) assert.ok(reliefHint.includes(SEAS[SEA_OF[k]].replace(/^the /, "")), "relief hint names " + SEAS[SEA_OF[k]]);
assert.ok(rows.find(([k]) => k === "keypad")[4].includes(c.code));
// The Trader's Ledger: settle each open entry at the board's prices; the
// balances, in order, are the strongbox code, and the wheels start wrong.
const docs = documents(c, s);
const board = Object.fromEntries(
  [...docs.prices[1].matchAll(/(?:<br>|>)([A-Z][^<·]*?) · (\d+)/g)].map(([, item, n]) => [item.trim().toLowerCase(), +n]),
);
const priceOf = (word) => {
  const k = Object.keys(board).find((b) => b.split(/[ ,]+/).some((w) => w && word.startsWith(w.replace(/s$/, ""))));
  assert.ok(k, "the board prices " + word);
  return board[k];
};
const count = { a: 1, an: 1, two: 2, three: 3 };
const entries = [...docs.ledger[1].matchAll(/brings? (\d+)[^.]*\. Takes? ([^.]*)\. <b>Balance ([^<]*)<\/b>/g)];
assert.strictEqual(entries.length, 4, "four ledger entries");
const balances = entries.map(([, beaver, goods, shown]) => {
  let spent = 0;
  for (const part of goods.split(/, | and /)) {
    const m = part.trim().match(/^(a|an|two|three) (?:fathom of |string of )?(\w+)/);
    assert.ok(m, "a priced good: " + part);
    const word = m[2].replace(/s$/, "");
    spent += count[m[1]] * priceOf(/^(fathom|cloth)/.test(part.replace(/^(a|an|two|three) /, "")) ? "cloth" : /string of/.test(part) ? "beads" : word);
  }
  const left = +beaver - spent;
  if (!/_/.test(shown)) assert.strictEqual(+shown, left, "the settled entry agrees with the board");
  return [left, /_/.test(shown)];
});
assert.strictEqual(balances.filter(([, open]) => open).map(([n]) => n).join(""), BOX_CODE, "open balances set the box code");
assert.ok(balances.every(([n]) => n >= 1 && n <= 9));
assert.notStrictEqual(BOX_START.join(""), BOX_CODE, "the wheels start wrong");
assert.ok(rows.find(([k]) => k === "ledger")[4].includes(BOX_CODE.split("").join(" ")));
for (const row of rows) assert.strictEqual(row.length, 5, "three hints for " + row[0]);
assert.strictEqual(endings.length, 5);
for (const v of Object.values(looks(c, s))) assert.ok(v[0] && v[1]);
for (const v of Object.values(documents(c, s))) assert.strictEqual(v.length, 4);
console.log("story and hints: ok");

// The bank: 48 questions, 8 per gallery, four options each, one right
// answer, a standard and an explanation; the CSV and bank.js agree.
assert.strictEqual(BANK.length, 48);
for (let g = 1; g <= 6; g++) assert.strictEqual(BANK.filter((q) => q.g === g).length, 8, "gallery " + g);
for (const q of BANK) {
  assert.strictEqual(q.o.length, 4);
  assert.ok(q.c >= 0 && q.c < 4);
  assert.strictEqual(new Set(q.o).size, 4, "four different answers: " + q.q);
  assert.ok(q.s && q.why && q.t && q.q);
}
const csv = readFileSync("art/second_copy/question_bank.csv", "utf8").trim().split("\n");
assert.strictEqual(csv.length - 1, BANK.length, "bank.js is made from the CSV (node art/second_copy/make_bank.mjs)");
const lesson = readLesson({ questions: BANK.filter((q) => q.g <= 3), config: { mode: "layered", minutes: 45 } });
assert.ok(lesson && lesson.questions.length === 24 && lesson.minutes === 45 && lesson.mode === "layered");
console.log("question bank: ok");

// Walking: flood the floor from the start in 10 cm steps.
const walkData = readFileSync("assets/second_copy/walk.json", "utf8");
globalThis.fetch = async () => ({ json: async () => JSON.parse(walkData) });
const W = await import("./assets/js/second_copy/walk.js");
await W.loadFloor();
function reach(pose) {
  const start = W.startPose();
  W.clampToWorld(start, pose);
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
console.log("second copy logic OK");
