// Where carried things may be, and what counts as out of place. No page needed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { describe, mend, outOfPlace } from "./assets/js/kit/outOfPlace.js";

const list = [{ id: "mug", name: "the mug" }, { id: "key", name: "the key" }, { id: "rock", name: "the rock" }];
const sockets = [{ id: "tray", name: "in the wrong place in the tray", right: (id) => id === "rock" }];
const fixtures = [{ id: "door", name: "A door, open", moved: (s) => s.open }];
const room = { list, sockets, fixtures };
const at = { x: 1, y: 0.8, z: 2, yaw: 0 };

test("a new game has nothing out of place", () => {
  assert.deepEqual(outOfPlace({}, room), []);
  assert.deepEqual(outOfPlace({ things: {} }, room), []);
});
test("in the hand, on the floor, moved, set and open are told apart", () => {
  const found = outOfPlace({ things: { mug: "held", key: { ...at, floor: true }, rock: at }, open: true }, room);
  assert.deepEqual(found.map((f) => [f.id, f.where]), [["mug", "hand"], ["key", "floor"], ["rock", "moved"], ["door", "open"]]);
  assert.deepEqual(found.map(describe), ["The mug, in your hand", "The key, on the floor", "The rock, not where it was", "A door, open"]);
});
test("a thing in the holder made for it is in place, another one isn't", () => {
  assert.deepEqual(outOfPlace({ things: { rock: { in: "tray" } } }, room), []);
  assert.equal(describe(outOfPlace({ things: { key: { in: "tray" } } }, room)[0]), "The key, in the wrong place in the tray");
});
test("a good save comes back as it was", () => {
  const things = { mug: "held", key: { ...at, floor: true }, rock: { in: "tray" } };
  assert.deepEqual(mend(things, list, sockets), things);
});
test("a broken save never loses a thing", () => {
  for (const bad of [null, 5, "x", [], undefined]) assert.deepEqual(mend(bad, list, sockets), {});
  assert.deepEqual(mend({ mug: "held", key: "held" }, list, sockets), { mug: "held" }, "one hand");
  assert.deepEqual(mend({ mug: { in: "tray" }, key: { in: "tray" } }, list, sockets), { mug: { in: "tray" } }, "one thing in a holder");
  assert.deepEqual(mend({ mug: { in: "gone" }, key: { x: 1, y: NaN, z: 0, yaw: 0 }, rock: { ...at, y: -900 }, ghost: at }, list, sockets), {});
});
