// The Ghost Print Job, without a browser: every seed gives a solvable case,
// and a player can walk to everything the case needs.
//
//   node verify_media_logic.mjs
import assert from "node:assert";
import { makeCase, newGame, beads, poems, locals, nicknames, THEO, SPOTS, callKey } from "./assets/js/media/case.js";
import { fits, sides, GAP_COLS, GAP_ROW, COLS, ROWS } from "./assets/js/media/jigsaw.js";
import { nextCall, calls } from "./assets/js/media/radio.js";
import { endingOf, search, trail, goal, blanks, statement, wrongBlanks, accused, evidence, knowsK, kClues, documents, looks, jamText, pageSix } from "./assets/js/media/story.js";
import { riddles } from "./assets/js/media/case.js";
import { proofCase } from "./assets/js/media/proof.js";
import * as W from "./assets/js/media/walk.js";

let checked = 0;
for (let seed = 1; seed <= 3000; seed++) {
  const c = makeCase(seed * 2654435761);
  // The incident log crosses the hour for the 2:58 submission.
  const [hour, minute] = c.sent.time.split(" ")[0].split(":").map(Number);
  const [, jamHour, jamMinute] = jamText(c).match(/ (\d+):([0-5]\d) PM$/);
  assert.equal(Number(jamHour) * 60 + Number(jamMinute), hour * 60 + minute + 2);
  // Theo: one row, 4th period, still out; the door code is his tag's last four.
  const theo = c.rows.filter((r) => r.name === THEO);
  assert.strictEqual(theo.length, 1);
  assert.strictEqual(theo[0].period, 4);
  assert.strictEqual(theo[0].back, false);
  assert.strictEqual(theo[0].tag, c.theoTag);
  assert.match(c.doorCode, /^\d{4}$/);
  assert.ok(c.theoTag.endsWith(c.doorCode));
  assert.ok(c.rows.some((r) => r.name === "Teo Marsh" && r.period !== 4), "a Teo from another period keeps you honest");
  // The cart: two 4th-period slots still out, smallest first, two digits each.
  const out = c.rows.filter((r) => r.period === 4 && !r.back).map((r) => r.slot);
  assert.strictEqual(out.length, 2);
  assert.strictEqual(c.cartCode, out.sort((a, b) => a - b).map((n) => String(n).padStart(2, "0")).join(""));
  assert.deepStrictEqual(c.out, out, "only current, unsigned returns leave an empty slot");
  // Theo's tag is smeared, but one earlier borrower had the same Chromebook
  // from the same slot, and nobody else shares either.
  assert.ok(theo[0].smudged && c.rows.filter((r) => r.smudged).length === 1);
  const same = c.rows.filter((r) => r !== theo[0] && (r.slot === theo[0].slot || r.tag === theo[0].tag));
  assert.deepStrictEqual(same, [c.before]);
  assert.ok(c.before.period < 4 && c.before.back && c.before.slot === theo[0].slot && c.before.tag === theo[0].tag && c.before.name !== "Teo Marsh");
  assert.strictEqual(new Set(c.rows.map((r) => r.slot)).size, c.rows.length - 1, "every other row has its own slot");
  assert.strictEqual(new Set(c.rows.map((r) => r.tag)).size, c.rows.length - 1, "every other row has its own tag");
  assert.ok(c.rows.some((r) => r.period < 4 && !r.back && r.note === "returned 10:48, V."), "an earlier row without a tick came back before fourth period");
  // Page 1: the first letters spell the word, and searching it finds one book.
  assert.strictEqual(poems[c.word].map((line) => line[0]).join(""), c.word);
  const hits = search(c, c.word);
  assert.strictEqual(hits.length, 1, "the poem's word finds one book");
  assert.strictEqual(hits[0].call, c.book[0]);
  assert.match(hits[0].where, /900/);
  // The 900s shelf: in order, no repeats, the book among them with the other locals.
  const calls = c.books.map(([call]) => call);
  assert.strictEqual(new Set(calls).size, calls.length);
  for (let i = 1; i < calls.length; i++) assert.ok(callKey(calls[i]) >= callKey(calls[i - 1]), "the shelf is in call-number order");
  for (const [call] of Object.values(locals)) assert.ok(calls.includes(call));
  // The bracelet: reading anticlockwise from the bead after the heart,
  // skipping nothing, gives the nickname, then a plain bead.
  const loop = beads(c);
  const n = loop.length;
  const heart = loop.indexOf("♥");
  assert.ok(heart >= 0 && loop.filter((b) => b === "♥").length === 1);
  let word = "";
  for (let i = 1; i <= c.nickname.length; i++) word += loop[(heart - i + n * 4) % n];
  assert.strictEqual(word, c.nickname);
  assert.strictEqual(loop[(heart - c.nickname.length - 1 + n * 4) % n], "•", "a plain bead ends the word");
  assert.ok(nicknames.includes(c.nickname));
  // The jigsaw: four pieces, one in the envelope, two hidden in different
  // places and one on the tape; each fits only its own hole, and only upright.
  assert.match(c.pin, /^\d{4}$/);
  assert.strictEqual(c.pieces.length, 4);
  assert.strictEqual(c.pieces[0].where, "envelope");
  assert.deepStrictEqual(c.pieces.map((p) => p.gap).sort(), [0, 1, 2, 3]);
  assert.strictEqual(new Set(c.pieces.map((p) => p.where)).size, 4);
  for (const p of c.pieces.slice(1, 3)) assert.ok(SPOTS.includes(p.where));
  assert.strictEqual(c.pieces[3].where, "reel");
  for (let k = 0; k < 4; k++)
    for (let g = 0; g < 4; g++)
      for (let t = 0; t < 4; t++) assert.strictEqual(fits(c.cuts, c.pieces[k].gap, t, g), g === c.pieces[k].gap && t === 0, "piece " + k + " only fits its own hole upright");
  // Neighbouring pieces lock together: a tab on one side is a hole on the other.
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) {
      if (col < COLS - 1) assert.strictEqual(sides(c.cuts, col, row)[1], -sides(c.cuts, col + 1, row)[3]);
      if (row < ROWS - 1) assert.strictEqual(sides(c.cuts, col, row)[2], -sides(c.cuts, col, row + 1)[0]);
    }
  assert.ok(GAP_COLS.every((col) => col > 0 && col < COLS - 1) && GAP_ROW > 0, "the holes are inside the corner, not on its edge");
  // The job was sent on a school day in May 2006.
  assert.strictEqual(c.sent.year, 2006);
  assert.strictEqual(c.sent.month, 5);
  assert.ok(![20, 21, 27, 28, 29].includes(c.sent.day), "not a weekend or Memorial Day");
  // The story renders for a fresh and a finished game.
  const s = newGame(seed);
  for (const doc of Object.values(documents(c, s))) assert.strictEqual(doc.length, 4);
  for (const look of Object.values(looks(c, s))) assert.strictEqual(look.length, 2);
  // The letter has a riddle for each hiding place. The queue has the time she
  // hit Print, never the lab's four digits.
  const docs = documents(c, s);
  for (const spot of c.spots) assert.ok(docs.envelope[1].includes(riddles[spot].slice(0, 20)), "each hiding place has a riddle");
  assert.match(docs.queue[1], /4 held/);
  const { code } = proofCase(c);
  assert.ok(docs.queue[1].includes(c.sent.time));
  assert.ok(!docs.queue[1].includes(code) && !docs.envelope[1].includes(code), "nobody gives the lab's code away");
  assert.ok(pageSix(c).transcript.includes("root beers"));
  const delivered = documents(c,{...s,released:true}).queue[1];
  assert.match(delivered,/6 of 6 printed/);
  assert.doesNotMatch(delivered,/4 held|await PIN/);
  const steps = trail(c, s);
  for (const row of steps) assert.strictEqual(row.length, 5);
  assert.ok(steps.every(([, done]) => !done) || steps[0][1] === false);
  // The tape is on the way to the last piece, for everybody.
  const order = steps.map(([id]) => id);
  const road = ["server", "lab", "films", "crank", "drive", "splice", "pieces", "jigsaw", "copier"];
  assert.deepStrictEqual(order.slice(order.indexOf("server"), order.indexOf("copier") + 1), road);
  // Nothing before the server gives Jess's name away.
  for (const id of ["varga", "page1", "page2", "slip", "theo", "envelope", "workorder"])
    assert.doesNotMatch(docs[id].join(" "), /Jess|Moreno/i, id + " keeps the sender's name for the server");
  assert.match(docs.queue[1], /Moreno/);
  checked++;
}
console.log("cases:", checked, "seeds solvable");

// Endings: only the 2006 job is right, the pages have to be for the right
// person, and page 6 decides between the two good ones.
const g = newGame(7);
assert.strictEqual(g.seed, 7);
assert.strictEqual(endingOf({ ...g, blamed: "theo", forK: "varga" }), "wrong");
assert.strictEqual(endingOf({ ...g, blamed: "seniors", gave: true }), "wrong");
assert.strictEqual(endingOf({ ...g, blamed: "2006", forK: "dale" }), "sender");
assert.strictEqual(endingOf({ ...g, blamed: "2006", forK: "unsure" }), "closed");
assert.strictEqual(endingOf({ ...g, blamed: "2006", forK: "varga" }), "closed");
assert.strictEqual(endingOf({ ...g, blamed: "2006", forK: "varga", gave: true }), "twenty");
console.log("endings: ok");

// Her note has a blank for every part of it. A name, time or place is only
// offered once you have met it, one choice in each blank is right, and what
// you know is written down as facts, never as the answer.
{
  const c = makeCase(7);
  const has = (list, key, id) => list[key][1].some(([k]) => k === id);
  const early = blanks(c, g);
  assert.ok(!has(early, "who", "jess") && !has(early, "when", "may") && !has(early, "where", "server"), "nothing from the server before you've read it");
  const late = blanks(c, { ...g, seen: ["queue", "record", "look:study-b", "secret:flyer", "theo", "sheet"], items: ["workorder", "page6"] });
  assert.deepStrictEqual(Object.keys(late).sort(), statement.filter((_, i) => i % 2).sort());
  const right = Object.fromEntries(Object.entries(late).map(([key, [, , answer]]) => [key, answer]));
  for (const [key, [, options, answer]] of Object.entries(late)) {
    assert.strictEqual(options.filter(([id]) => id === answer).length, 1, key + " can be filled in");
    assert.ok(options.length >= 3, key + " has other choices");
  }
  assert.deepStrictEqual(wrongBlanks(c, g, right), []);
  for (const key of Object.keys(right)) assert.deepStrictEqual(wrongBlanks(c, g, { ...right, [key]: "nobody" }), [key]);
  assert.strictEqual(accused.jess, "2006");
  assert.ok(!evidence(c, g).some(([who]) => /Jess/.test(who)));
}
for (const clue of kClues) assert.ok(knowsK({ ...g, seen: [clue] }), clue + " is enough to place K");

// The radio: walk the case in order. Each call comes once, none out of
// turn, and the goal line always names the next step until the report.
{
  const c = makeCase(7);
  const s = { ...newGame(7), items: [], seen: [] };
  const heard = [];
  const listen = () => {
    const call = nextCall(s);
    if (call) (s.heard.push(call[0]), heard.push(call[0]));
    assert.strictEqual(nextCall(s), null, "one call per moment");
  };
  const lines = new Set();
  const step = (change) => {
    change();
    listen();
    lines.add(goal(trail(c, s), s));
  };
  listen();
  assert.deepStrictEqual(heard, [], "nothing on the radio while the lights are on");
  step(() => (s.power = false));
  step(() => (s.trayFull = true));
  step(() => s.seen.push("varga"));
  step(() => s.items.push("page2"));
  step(() => s.seen.push("slip"));
  step(() => s.seen.push("sheet"));
  step(() => (s.studyOpen = true));
  step(() => s.items.push("page1"));
  step(() => (s.found = true));
  step(() => (s.aisle = 5));
  step(() => s.items.push("envelope", "piece-0"));
  step(() => (s.serverIn = true));
  step(() => (s.proof.open = true));
  step(() => (s.proof.registered = true));
  step(() => (s.proof.handle = true));
  step(() => (s.proof.booth = true));
  step(() => (s.proof.restored = true));
  step(() => s.items.push("piece-1", "piece-2", "piece-3"));
  step(() => (s.flipped = true));
  step(() => (s.released = true));
  step(() => (s.power = true));
  step(() => s.seen.push("secret:yearbook"));
  assert.deepStrictEqual(heard, calls.map(([id]) => id), "every call, in order");
  assert.strictEqual(lines.size, trail(c, s).length, "every step has its own goal");
  // Reloading late in the case doesn't replay what she'd have said.
  assert.strictEqual(nextCall({ ...s, heard: ["lights"] }), null);
}
console.log("report, radio and goals: ok");

// Walking: from the start, flood the floor in 10 cm steps and make sure every
// place the case needs can be reached, with the shelving open on the 900s
// and Study Room A unlocked. Positions are Three's (x, z).
function reach(pose) {
  const start = W.startPose();
  W.clampToWorld(start, pose);
  const key = (x, z) => Math.round(x * 10) + "," + Math.round(z * 10);
  const seen = new Set([key(start.x, start.z)]);
  const queue = [[start.x, start.z]];
  while (queue.length) {
    const [x, z] = queue.shift();
    for (const [dx, dz] of [[0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]]) {
      const p = { x, z, crouch: false };
      W.walk(p, dx, dz, pose);
      if (Math.hypot(p.x - x - dx, p.z - z - dz) > 0.02) continue;
      const k = key(p.x, p.z);
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push([p.x, p.z]);
    }
  }
  return (x, z, r = 0.3) => [...seen].some((k) => {
    const [a, b] = k.split(",").map(Number);
    return Math.hypot(a / 10 - x, b / 10 - z) < r;
  });
}
const open = reach({ aisle: 5, doorA: 1, office: 1 });
const places = {
  "the copier": [2.4, -0.78],
  "the Chromebook cart": [3.85, -5.48],
  "Study Room A's door": [-5.1, 9.4],
  "inside Study Room A": [-6.2, 9.4],
  "the circulation computer": [-1.0, -4.85],
  "Ms. Varga's note": [0.85, -3.05],
  "the wheel on range 800-899": [0.85, -5.7],
  "the server in the 900s aisle": [0.15, -8.4],
  "Study Room B": [-6.1, -0.65],
  "the yearbook shelf": [0.4, 11.2],
  "the classroom": [8.3, -4.2],
  "the puzzle table": [-2.14, -1.4],
  "the game shelf": [-4.8, 3.2],
  "the fiction bookcase": [13.4, -3.0],
  "inside the staff office": [-6.4, -2.0],
  "the office desk chair": [-7.6, -3.6],
  "the Half Caf": [-4.0, 13.5],
  "the lounge chairs": [11.3, 1.0],
  "the four sides of the reading group, north": [2.45,1.46],
  "the west display": [.24,4.4],
  "the east display": [5.72,5.1],
  "the south display": [3.45,8.3],
  "the open carpet between the couches": [1.6,5.0],
  "between the games chest and the low table": [2.9,4.76],
};
assert.ok(!open(W.CHEST.x,W.CHEST.z), "the games chest has collision");
assert.ok(!open(2.5,2.4), "the north display has moved with the sectional");
assert.ok(!open(3.5,7.2), "the south display has moved with the sectional");
for (const [name, [x, z]] of Object.entries(places)) assert.ok(open(x, z), "can reach " + name);
const shut = reach({ aisle: 0, doorA: 0 });
assert.ok(!shut(-6.2, 9.4), "Study Room A is shut until its code is in");
assert.ok(!shut(0.15, -8.4), "the 900s aisle is shut until the shelving rolls");
assert.ok(!shut(-6.4, -2.0), "the staff office door starts shut");
console.log("walking: ok");

// The leaves move through the aisle. The opened doors allow a central
// approach to the crank on its hook, and block a sideways step through steel.
for (const side of [-1,1]) {
  const p = {x:4.05,z:-5.48}, free = {...p};
  W.walk(free,0,side*.84,{cart:0});
  assert(Math.abs(free.z+5.48)>.83);
  W.walk(p,0,side*.84,{cart:1});
  assert(Math.abs(p.z+5.48)<.49, "open leaf blocks lateral movement");
}
const grip = {x:4.09,z:-5.48};
for (let i=0;i<=20;i++) W.shove(grip,{cart:i/20});
assert(grip.x < 3.9, "the doors push you clear");
W.walk(grip,.9,0,{cart:1});
assert(grip.x>4.07 && grip.x<4.13, "can lean into the opening but not enter the cart");

// The public door of the booth stays shut. The only path is through
// the print lab, and only after the shelf rolls away.
const lab = reach({ lab: 1 });
const studio = reach({ lab: 1, booth: 1 });
assert.ok(!shut(-7.08, 3.6), "no entry through locked lab door");
assert.ok(lab(-7.08, 3.6), "reachable light table");
assert.ok(lab(-6.58, 3.41), "can stand at the flat file");
assert.ok(!lab(-6.59, 2.45, .12), "cannot walk into the trimmer stand");
assert.ok(!lab(-7.68, 2.24, .12), "cannot walk through the paper stock");
assert.ok(!lab(-8.52, 4.57, .12), "recycling bin stays solid");
assert.ok(lab(-7.85, 4.08), "can reach the crank without standing in the bin");
assert.ok(!lab(-7.08, 7.1), "shelf conceals the sound booth");
assert.ok(studio(-7.08, 7.1), "can reach the recorder");
assert.ok(studio(-7.9, 5.39), "passage is clear at full travel");
console.log("print lab and sound booth: interlocks and routes OK");
