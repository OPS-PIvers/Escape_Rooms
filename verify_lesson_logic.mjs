// The Last Lesson, without a browser: every seed gives a solvable case, and
// the movement rules let a player walk, climb, crawl and use the ladder.
//
//   node verify_lesson_logic.mjs
import assert from "node:assert";
import { turnRings, makeCase, newGame, places, pupils, sortKey, tunes, roman, wrongLetter, strandsFor, LOOSE_BRICKS, brickFace, START, NIGHT } from "./assets/js/lesson/case.js";
import { clockAfterword, slate } from "./assets/js/lesson/supper.js";
import { slips, endingOf, documents, looks, trail, photoTrail } from "./assets/js/lesson/story.js";
import * as W from "./assets/js/lesson/walk.js";

let checked = 0;
const where = new Set();
const face = brickFace();
for (let seed = 1; seed <= 3000; seed++) {
  const c = makeCase(seed * 2654435761);
  // Seats: everyone has exactly one desk.
  assert.deepStrictEqual([...c.seats].sort((a, b) => a - b), [...pupils.keys()]);
  assert.strictEqual(c.absent[0], 0, "Ruth always misses the last day");
  assert.notStrictEqual(c.absent[1], 0);
  assert.notStrictEqual(c.absent[1], 1, "Walter is never the other absentee");
  // Desk contents: the postcard in Ruth's desk, the lemon sheet in the other.
  assert.strictEqual(c.contents[c.deskOf(0)], "postcard");
  assert.strictEqual(c.contents[c.deskOf(c.absent[1])], "lemon");
  assert.strictEqual(Object.keys(c.contents).length, 16);
  assert.ok(!["postcard", "lemon"].includes(c.contents[c.falseBottom]));
  // The supper exhibit works without the blackboard, whichever two seats hold mail.
  const state = newGame(c.seed);
  const doc = documents(c, state);
  const entry = looks(c, state).table[1];
  assert(entry.includes("<b>" + c.word.toLowerCase() + "</b>"), "the marked dictionary entry follows this spelling bee");
  assert(!entry.includes("Ruth"), "the table does not give away who marked the word");
  assert(doc.register[1].includes(pupils[c.absent[1]]));
  assert(doc.postcard[1].includes(c.place[0]));
  assert(doc.lemon[1].includes(pupils[c.absent[1]]));
  assert(documents(c,{...state,inked:true}).lemon[1].includes("Dear " + pupils[c.absent[1]].split(" ")[0]));
  assert(trail(c,state).find(([id]) => id === "register")[4].includes(pupils[c.absent[1]]));
  // The globe: tens of degrees, from the list.
  assert.ok(places.includes(c.place));
  assert.ok(c.place[2] % 10 === 0);
  assert.ok(c.place[3] % 10 === 0);
  // The shelf: four gaps in order, each fitting its Walter book exactly.
  const gaps = c.shelf.filter((e) => e.gap !== undefined).map((e) => e.gap);
  assert.deepStrictEqual(gaps, [0, 1, 2, 3]);
  assert.ok(c.shelf.length <= 16, "the shelf fits the bookcase");
  const order = c.shelf.map((e) => sortKey(c.library[e.book !== undefined ? e.book : c.walter[e.gap]][0]));
  for (let i = 1; i < order.length; i++) assert.ok(order[i] > order[i - 1], "shelf in call-number order");
  assert.strictEqual(new Set(c.cart).size, 8);
  for (const w of c.walter) assert.ok(c.cart.includes(w), "Walter's books are on the cart");
  for (const e of c.shelf) if (e.book !== undefined) assert.ok(!c.cart.includes(e.book));
  // Part Two. The padlock tune uses only the letters on its wheels.
  assert.ok(tunes.includes(c.tune) && /^[A-G]{4}$/.test(c.tune));
  // Twelve record boxes, one of them 1947, all different.
  assert.strictEqual(c.boxes.length, 12);
  assert.strictEqual(new Set(c.boxes).size, 12);
  assert.strictEqual(c.boxes.filter((y) => y === 1947).length, 1);
  // Seven lettered bricks on different bricks; only the loose one has the
  // letter the judge missed.
  assert.strictEqual(c.bricks.length, 7);
  assert.strictEqual(new Set(c.bricks.map((b) => b.slot.join())).size, 7);
  assert.strictEqual(new Set(c.bricks.map((b) => b.letter)).size, 7);
  for (const { slot, letter } of c.bricks)
    assert.strictEqual(face.filter(([row, , , x]) => slot[0] === row && Math.abs(slot[1] - x) < 0.01).length, 1, "the puzzle draws the brick marked " + letter + " once");
  const loose = c.bricks.filter((b) => b.loose);
  assert.strictEqual(loose.length, 1);
  assert.ok(LOOSE_BRICKS.some((slot) => slot.join() === loose[0].slot.join()), "the key brick is one of the three that close the hollow");
  where.add(loose[0].slot.join());
  assert.strictEqual(loose[0].letter, wrongLetter[c.word]);
  assert.ok(c.bricks.filter((b) => c.word.includes(b.letter) && !b.loose).length >= 3, "decoys come from the word");
  // One strand count lowers the capsule.
  assert.strictEqual(strandsFor(c.load).length, 1);
  checked++;
}
const g = newGame(7);
assert.strictEqual(g.seed, 7);
assert.deepStrictEqual(g.items, []);
assert.strictEqual(where.size, LOOSE_BRICKS.length, "the key brick moves from night to night");
console.log("cases:", checked, "seeds solvable");
assert.strictEqual(START, 19 * 60);
assert.strictEqual(START + NIGHT, 24 * 60 + 7 * 60, "the night ends at seven");
// Hints follow the player. A step stops counting once anything it leads to is
// behind them, so opening the trapdoor early never sends them back to a desk.
{
  const c = makeCase(7);
  const next = (state) => trail(c, { ...newGame(7), ...state }).find(([, done]) => !done)?.[0];
  assert.strictEqual(next({}), "letter");
  assert.strictEqual(next({ globeOpen: true, items: ["card"] }), "bookcase");
  assert.strictEqual(next({ globeOpen: true, bookcaseOpen: true, items: ["torch"], seen: ["diary"] }), "cart");
  assert.strictEqual(next({ bookcaseOpen: true, cartMoved: true, trapOpen: true, boxOpen: true, items: ["torch", "hook"] }), "hatch");
  assert.strictEqual(next({ boxOpen: true, trapOpen: true, cartMoved: true, bookcaseOpen: true, hatchOpen: true, items: ["torch", "hook"] }), "bricks");
  const photos = (state) => photoTrail(c, { ...newGame(7), ...state }).find(([, done]) => !done)?.[0];
  assert.strictEqual(photos({}), "frames");
  assert.strictEqual(photos({ seen: ["developed", "logbook"] }), "slip");
  assert.strictEqual(photos({ seen: ["developed", "logbook", "receipt"], printMatched: true, proved: true }), "deliver");
  for (const rows of [trail(c, newGame(7)), photoTrail(c, newGame(7))])
    for (const row of rows) assert.ok(row.length === 5 && row.slice(2).every((text) => text && !/undefined/.test(text)), row[0] + " has three hints");
}
// The 1947 papers agree with one another: the bee is on the 7th, the letters
// are sealed on the 12th and the last day of school is Friday the 13th.
assert.strictEqual(new Date(Date.UTC(1947, 5, 13)).getUTCDay(), 5);
assert.strictEqual(new Date(Date.UTC(1957, 1, 14)).getUTCDay(), 4);
assert.match(documents(makeCase(7), g).register[1], /Friday, 13 June 1947/);
// Older saves and notebook pins keep the same keys. The secret is optional.
const plain = documents(makeCase(7), g);
// The player can check the exit at any time. Snow holds it shut, and a
// change outside is audible only when the light at the windows changes.
const early = looks(makeCase(7), g);
const late = looks(makeCase(7), { ...g, elapsed: 2398, limit: 2400 });
assert.match(early.door[1], /knob turns freely.*drift/i);
assert.doesNotMatch(early.door[1], /locked|first light|engine|arrive/i);
assert.match(late.door[1], /engine/i);
assert.match(late.window[1], /apricot/i);
assert.match(early.bulletin[1], /Return all library books before the last day/);
assert.match(early.rules[1], /Leave the room better than you found it/);
assert(plain.letter[1].includes("green register"));
assert(!plain.board[1].includes(slate.erased));
assert(!/Roll call|overdue|globe|register|hiding place/i.test(plain.board[1]));
assert.equal(clockAfterword(g), "");
const lit = { ...g, seen: ["board","ghost","secret:ghost"], notebook: ["letter","board"] };
assert(documents(makeCase(7), lit).board[1].includes(slate.erased));
assert(clockAfterword(lit).includes("Pine Hollow clock"));
assert.equal(endingOf(lit), endingOf(g));
console.log("Supper display and optional blackboard secret consistent");
// Each misspelling has one letter too many or one in the wrong place, and
// it is the letter the bricks ask for.
for (const [word, slip] of Object.entries(slips)) {
  const extra = slip.length === word.length + 1;
  let i = 0;
  while (word[i] === slip[i]) i++;
  const letter = slip[i];
  if (!extra) assert.strictEqual(slip.slice(i + 1), word.slice(i + 1), word + " differs by one letter");
  else assert.ok(slip.slice(0, i) + slip.slice(i + 1) === word || slip.slice(0, i + 1) + slip.slice(i + 2) === word, word + " has one extra letter");
  assert.strictEqual(wrongLetter[word], extra ? wrongLetter[word] : letter, word);
  assert.ok(slip.includes(wrongLetter[word]));
}
assert.strictEqual(roman(1947), "MCMXLVII");
assert.strictEqual(roman(1949), "MCMXLIX");
// Endings: the first that fits.
const night = (more) => ({ ...newGame(1), bricksOut: true, ...more });
assert.strictEqual(endingOf(newGame(1)), "dawn");
const mail = { ...newGame(13), seen: ["carbon"], proved: true, delivery: "carbon" };
assert.equal(endingOf(mail), "carbon");
assert.equal(endingOf({ ...mail, proved: false }), "dawn");
assert.equal(endingOf({ ...mail, seen: [] }), "dawn");
assert.equal(endingOf({ ...mail, quiz: {} }), "dawn");
assert.equal(endingOf({ ...mail, quiz: {}, bricksOut: true, capsuleDown: true, capsuleOpen: true }), "carbon");
assert.strictEqual(endingOf(night({ items: ["scorecard", "photo"], trophyLeft: true })), "friends");
assert.strictEqual(endingOf(night({ items: ["photo"], trophyLeft: true, burned: true })), "ashes");
assert.strictEqual(endingOf(night({ sealed: true })), "sealed");
assert.strictEqual(endingOf(night({ items: ["scorecard"] })), "truth");
assert.strictEqual(endingOf(night({})), "dark");

// Movement.
const at = (x, z, feet = 0, yaw = 0) => ({ ...W.startPose(), x, z, feet, yaw });
const shut = { bookcase: 0 },
  open = { bookcase: 1 };
// The start spot is clear.
const p0 = W.startPose();
W.clampToWorld(p0, shut);
assert.ok(Math.hypot(p0.x - 0, p0.z - 3.05) < 1e-6, "start pose is free");
// The closed bookcase blocks the way to the library; the open one doesn't.
for (const [pose, through] of [
  [shut, false],
  [open, true],
]) {
  const p = at(-3.0, -1.6, 0, -Math.PI / 2);
  for (let i = 0; i < 120; i++) {
    W.walk(p, -0.03, 0, pose);
    W.settle(p, 0.016);
  }
  assert.strictEqual(p.x < -4.4, through, "bookcase " + (through ? "open" : "shut"));
}
// Under the reading deck the player crawls on their own.
const crawl = at(-6.4, -2.3);
for (let i = 0; i < 60; i++) {
  W.walk(crawl, 0, -0.03, shut);
  W.settle(crawl, 0.016);
}
assert.strictEqual(W.posture(crawl), "crawl");
assert.ok(crawl.z < -2.9, "crawled under the deck");
// Climb onto a front-row desk, then walk off it and land.
const climber = at(0.8, -1.05, 0, Math.PI);
const top = W.mantleTarget(climber);
assert.ok(top && top.name === "desk" && Math.abs(top.feet - 0.74) < 1e-6, "can climb the desk");
Object.assign(climber, { x: top.x, z: top.z, feet: top.feet });
for (let i = 0; i < 80; i++) {
  W.walk(climber, 0, 0.02, shut);
  W.settle(climber, 0.016);
}
assert.strictEqual(climber.feet, 0, "walked off the desk and landed");
// Up onto the teacher's desk from the platform.
const teacher = at(1.0, -2.2, 0.2, 0);
assert.strictEqual(W.mantleTarget(teacher)?.name, "teacher-desk");
// The ladder goes up to the loft and back down.
const climbAll = (p, way) => {
  let out = null;
  for (let i = 0; i < 400 && !out; i++) out = W.climbLadder(p, way === "up" ? 0.02 : -0.02);
  return out;
};
const reader = at(-5.975, -1.3, 0, 0);
assert.deepStrictEqual(W.ladderTarget(reader, shut), { way: "up", id: "loft" });
reader.ladder = { at: 0, id: "loft" };
assert.strictEqual(climbAll(reader, "up"), "top");
assert.strictEqual(reader.feet, W.LOFT.top);
W.clampToWorld(reader, shut);
assert.strictEqual(W.ground(reader, reader.feet), W.LOFT.top, "standing on the loft");
reader.yaw = Math.PI; // facing back over the edge
reader.x = -5.975;
reader.z = -2.3;
assert.deepStrictEqual(W.ladderTarget(reader, shut), { way: "down", id: "loft" });
reader.ladder = { at: 1, id: "loft" };
assert.strictEqual(climbAll(reader, "down"), "bottom");
assert.strictEqual(reader.feet, 0);

// The trapdoor: shut, the platform is solid; open, a guard keeps you out of
// the shaft and the rungs go down to the boiler room.
const shaftEdge = at(-2.2, -2.5, 0.2, 0);
assert.strictEqual(W.ladderTarget(shaftEdge, shut), null, "no way down while the trapdoor is shut");
const trapOpen = { bookcase: 0, trapdoor: 1, hatch: 0 };
const walker = at(-2.2, -2.5, 0.2, 0);
for (let i = 0; i < 40; i++) {
  W.walk(walker, 0, -0.03, trapOpen);
  W.settle(walker, 0.016);
}
assert.ok(walker.z > -2.72 + 0.18 && walker.feet === 0.2, "the guard stops you walking into the shaft");
assert.deepStrictEqual(W.ladderTarget(shaftEdge, trapOpen), { way: "down", id: "cellar" });
shaftEdge.ladder = { at: 1, id: "cellar" };
assert.strictEqual(climbAll(shaftEdge, "down"), "bottom");
assert.strictEqual(shaftEdge.feet, W.CELLAR.floor);
W.settle(shaftEdge, 0.016);
assert.strictEqual(shaftEdge.feet, W.CELLAR.floor, "standing on the boiler room floor");
assert.strictEqual(W.posture(shaftEdge), "stand");
// Walk across the middle of the room to the records shelving.
const across = at(-2.2, -2.2, W.CELLAR.floor, Math.PI / 2);
for (let i = 0; i < 120; i++) {
  W.walk(across, 0.03, 0, trapOpen);
  W.settle(across, 0.016);
}
assert.ok(Math.abs(across.x - (0.2 - 0.19)) < 0.01 && across.feet === W.CELLAR.floor, "stopped by the records shelving");
// And back up.
const cellarFoot = at(-2.2, -2.75, W.CELLAR.floor, 0);
assert.deepStrictEqual(W.ladderTarget(cellarFoot, trapOpen), { way: "up", id: "cellar" });
cellarFoot.ladder = { at: 0, id: "cellar" };
assert.strictEqual(climbAll(cellarFoot, "up"), "top");
assert.strictEqual(cellarFoot.feet, 0.2);
W.settle(cellarFoot, 0.016);
assert.strictEqual(cellarFoot.feet, 0.2, "back on the platform");

// The attic: the hatch opens, the ladder comes down and goes up.
const hatchOpen = { bookcase: 0, trapdoor: 0, hatch: 1 };
const underHatch = at(3.025, 2.3, 0, 0);
assert.strictEqual(W.ladderTarget(underHatch, shut), null, "no ladder while the hatch is shut");
assert.deepStrictEqual(W.ladderTarget(underHatch, hatchOpen), { way: "up", id: "attic" });
underHatch.ladder = { at: 0, id: "attic" };
assert.strictEqual(climbAll(underHatch, "up"), "top");
assert.strictEqual(underHatch.feet, W.ATTIC.floor);
W.clampToWorld(underHatch, hatchOpen);
W.settle(underHatch, 0.016);
assert.strictEqual(underHatch.feet, W.ATTIC.floor, "standing in the attic");
assert.strictEqual(W.posture(underHatch), "stand", "room to stand on the walkway");
// The open hatch is guarded.
const brink = at(3.025, 0.1, W.ATTIC.floor, Math.PI);
for (let i = 0; i < 30; i++) {
  W.walk(brink, 0, 0.03, hatchOpen);
  W.settle(brink, 0.016);
}
assert.ok(brink.z < 0.45 - 0.18 && brink.feet === W.ATTIC.floor, "the guard keeps you out of the hatch");
assert.deepStrictEqual(W.ladderTarget(brink, hatchOpen), { way: "down", id: "attic" });
// The eaves are too low even to crawl: walking north stops short of them.
const eaves = at(0, 0, W.ATTIC.floor, 0);
for (let i = 0; i < 200; i++) {
  W.walk(eaves, 0, -0.03, hatchOpen);
  W.settle(eaves, 0.016);
}
assert.strictEqual(W.posture(eaves), "crawl");
assert.ok(eaves.z > -3.2 && eaves.z < -2.6, "the eaves stop you");
// Crawl along to the chimney's south face.
const chimney = at(-3.71, -0.3, W.ATTIC.floor, 0);
for (let i = 0; i < 120; i++) {
  W.walk(chimney, 0, -0.03, hatchOpen);
  W.settle(chimney, 0.016);
}
assert.strictEqual(W.posture(chimney), "crawl");
assert.ok(Math.abs(chimney.z - (-2.7 + 0.19)) < 0.02, "crawled up to the chimney");
console.log("movement: walk, bookcase, crawl, climb, ladders, boiler room and attic all pass");

// The club log must be reachable through the ordinary keepsake path,
// never hidden under Ruth's postcard or the lemon sheet.
const { plateCase, canSign, correctionText } = await import("./assets/js/lesson/plates.js");
const routes = new Set();
for (let seed = 0; seed < 3000; seed++) {
  const c = makeCase(seed);
  const f = plateCase(c);
  assert.deepEqual(f, plateCase(makeCase(seed)));
  assert(!["postcard", "lemon"].includes(c.contents[f.desk]));
  assert.notEqual(c.seats[f.desk], 1);
  assert.match(f.marks, /^[A-D][1-4]1[0-3]$/);
  assert.deepEqual(f.order.slice().sort(), [0, 1, 2, 3]);
  assert.notDeepEqual(f.order, [0, 1, 2, 3]);
  routes.add(f.witness.key);
  const solved = night({ capsuleOpen: true, proved: true, seen: ["diary", "record"], items: ["scorecard"] });
  for (const delivery of ["press", "private", "signed"]) {
    const s = { ...solved, delivery };
    assert.equal(endingOf(s), delivery);
    assert(correctionText(delivery, s, c).includes(f.name));
    assert.equal(endingOf({ ...s, proved: false }), "truth");
    assert.equal(endingOf({ ...s, capsuleOpen: false }), "truth");
  }
  assert(!canSign({ ...solved, burned: true }));
  assert(!canSign({ ...solved, sealed: true }));
  assert(!canSign({ ...solved, seen: ["diary"] }));
}
assert.equal(routes.size, 3);
console.log("Camera club: 3000 reproducible sets, all three witnesses and corrections");

const { loan } = await import("./assets/js/lesson/ledger.js");
for (let seed = 0; seed < 3000; seed++) {
  const { cards, code } = loan({seed});
  const [word, digits] = code.split(" ");
  assert.equal(new Set(cards.map(c=>c.label)).size,4);
  assert.deepEqual(cards.filter(c=>c.match).map(c=>c.label), [word+" · "+roman(Number(digits))+" · 1947"]);
}
const returned = { capsuleOpen:true, trophyLeft:true, seen:["voucher"], delivery:"library" };
assert.equal(endingOf(night(returned)), "library");
assert.equal(endingOf(night({...returned,seen:[]})), "dark");
assert.equal(endingOf(night({...returned,trophyLeft:false})), "dark");
console.log("Property ledger: one matching ticket per case, last return required");

// Each crop lies in the five-by-five movement range, away from the
// initial registration, and the same case always gives the same cut.
const { cropOrigin } = await import("./assets/js/lesson/registerPrint.js");
const origins = new Set();
for (let seed=0;seed<200;seed++){
  const {crop} = plateCase(makeCase(seed));
  assert(crop.every(k=>Number.isInteger(k) && Math.abs(k)<=2));
  assert.notEqual(cropOrigin(crop),cropOrigin([0,0]));
  origins.add(cropOrigin(crop));
}
assert.equal(origins.size,6);

// Both directions through the date line have to reach the same detent.
assert.deepStrictEqual(turnRings(88, 190),[80,-170]);
assert.deepStrictEqual(turnRings(-92,-180),[-80,180]);
assert.deepStrictEqual(turnRings(-1,0),[0,0]);
for (const [, , lat, lon] of places) {
  for (const turns of [-2,-1,0,1,2]) assert.deepStrictEqual(turnRings(lat, lon + 360 * turns), [lat, lon]);
}
