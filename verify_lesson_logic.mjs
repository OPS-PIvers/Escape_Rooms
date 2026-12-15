// The Last Lesson, without a browser: every seed gives a solvable case, and
// the movement rules let a player walk, climb, crawl and use the ladder.
//
//   node verify_lesson_logic.mjs
import assert from "node:assert";
import { makeCase, newGame, places, pupils, sortKey } from "./assets/js/lesson/case.js";
import * as W from "./assets/js/lesson/walk.js";

let checked = 0;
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
  checked++;
}
const g = newGame(7);
assert.strictEqual(g.seed, 7);
assert.deepStrictEqual(g.items, []);
console.log("cases:", checked, "seeds solvable");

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
const reader = at(-5.975, -1.3, 0, 0);
assert.strictEqual(W.ladderTarget(reader), "up");
reader.ladder = { at: 0 };
let out;
for (let i = 0; i < 100 && !out; i++) out = W.climbLadder(reader, 0.02);
assert.strictEqual(out, "top");
assert.strictEqual(reader.feet, W.LOFT.top);
W.clampToWorld(reader, shut);
assert.strictEqual(W.ground(reader, reader.feet), W.LOFT.top, "standing on the loft");
reader.yaw = Math.PI; // facing back over the edge
reader.x = -5.975;
reader.z = -2.3;
assert.strictEqual(W.ladderTarget(reader), "down");
reader.ladder = { at: 1 };
out = null;
for (let i = 0; i < 100 && !out; i++) out = W.climbLadder(reader, -0.02);
assert.strictEqual(out, "bottom");
assert.strictEqual(reader.feet, 0);
console.log("movement: walk, bookcase, crawl, climb and ladder all pass");
