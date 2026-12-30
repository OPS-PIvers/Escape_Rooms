// The teacher guides against the rooms: every step a room gives hints for,
// every ending a score code can hold, and the codes a guide prints as the
// same for everyone. Run: node verify_guides.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { ROOMS as EVERY } from "./assets/js/kit/scoreCode.js";
// A Room Maker mission is the teacher's own, so its guide is its answer key.
const ROOMS = EVERY.filter((r) => r.page !== "play.html");
const context = { window: {} };
vm.runInNewContext(readFileSync("assets/js/guide/guides.js", "utf8"), context);
// Plain copies, so deepEqual compares values and not realms.
const guides = JSON.parse(JSON.stringify(context.window.GUIDES));
const keys = (g) => g.steps.flatMap(([k]) => k.split(" "));

test("one guide for each room, in the menu's order of names", () => {
  assert.deepEqual(Object.keys(guides).sort(), ROOMS.map((r) => r.page).sort());
  for (const r of ROOMS) assert.equal(guides[r.page].name, r.name);
});
test("every ending is explained, and no others", () => {
  for (const r of ROOMS) assert.deepEqual(guides[r.page].endings.map(([t]) => t).sort(), r.endings.slice().sort(), r.name);
});
test("The Last Lesson, The Ghost Print Job and The Second Copy: the steps in the room's own order", async () => {
  for (const [page, room] of [["lesson.html", "lesson"], ["media.html", "media"], ["second_copy.html", "second_copy"]]) {
    const { trail } = await import(`./assets/js/${room}/story.js`);
    const { makeCase, newGame } = await import(`./assets/js/${room}/case.js`);
    const s = newGame(7);
    if (room === "media") s.proof = { file: 0 };
    const steps = trail(makeCase(7), s).map((row) => row.key || row[0]);
    const mine = keys(guides[page]);
    assert.deepEqual(mine.slice().sort(), [...new Set(steps)].sort(), page);
    if (room !== "second_copy") assert.deepEqual(mine, steps, page);
  }
});
test("Afterlight: every lead with hints", async () => {
  const { hints, makeCase, newWatch } = await import("./assets/js/afterlight/case.js");
  const s = newWatch(7);
  const g = guides["science_lab.html"];
  assert.deepEqual([...keys(g), ...g.more.filter((row) => row.length === 3).map(([k]) => k)].sort(), Object.keys(hints(makeCase(7), { ...s, caller: 0 })).sort());
});
test("Night Shift: every step in the journal's trail", () => {
  const source = readFileSync("assets/js/archive.js", "utf8");
  const story = source.slice(source.indexOf("function story() {"), source.indexOf("function hints()"));
  const steps = [...story.matchAll(/^ {4,10}\[?\s*\[?\n? {6,10}"([a-z-]+)",\n/gm)].map((m) => m[1]);
  assert.deepEqual([...new Set(steps)], keys(guides["archive.html"]));
});
test("answers that are the same for everyone match the room", async () => {
  const { trail, plateText, causeText } = await import("./assets/js/second_copy/story.js");
  const { makeCase, newGame, PLATES } = await import("./assets/js/second_copy/case.js");
  const same = Object.fromEntries(guides["second_copy.html"].steps.map(([k, , , , a]) => [k, a]));
  for (const seed of [7, 8, 900]) {
    const tier = Object.fromEntries(trail(makeCase(seed), newGame(seed)).map((r) => [r.key, r.tiers[2]]));
    assert.ok(tier.timeline.startsWith(same.timeline), tier.timeline);
    assert.ok(tier.causes.includes("2 July 1863"));
    assert.match(tier.folder, /Sibley/);
  }
  for (const y of PLATES) assert.ok(same.plates.includes(y + ": " + plateText[y].name.replace(/^The /, "the ")), y + plateText[y].name);
  assert.ok(causeText);
});
test("the words follow the site's rules for on-screen text", () => {
  for (const [page, g] of Object.entries(guides)) {
    const all = JSON.stringify(g);
    assert.doesNotMatch(all, /—|;|\bturn(ed|s)? in\b|\bChoose\b/, page);
  }
});
