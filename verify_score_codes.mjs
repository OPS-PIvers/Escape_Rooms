// The score code (assets/js/kit/scoreCode.js) and the pixel tuner
// (assets/js/kit/detail.js), which every room shares.
//
//   node verify_score_codes.mjs
import assert from "node:assert/strict";
import { ROOMS, scoreCode, readScoreCode, setMark } from "./assets/js/kit/scoreCode.js";
import { FLOOR, FULL, roomDetail } from "./assets/js/kit/detail.js";
import { readLesson } from "./assets/js/archiveQuiz.js";
import { BANK } from "./assets/js/second_copy/bank.js";
import { readFileSync } from "node:fs";

// ---- Endings: the table in scoreCode.js is the rooms' own list, in order ----
for (const [page, file, title] of [
  ["lesson.html", "lesson", (e) => e[1]],
  ["media.html", "media", (e) => e[1]],
  ["second_copy.html", "second_copy", (e) => e[1]],
  ["science_lab.html", "afterlight", (e) => e[0]],
]) {
  const { endings } = await import("./assets/js/" + file + "/story.js");
  assert.deepEqual(ROOMS.find((r) => r.page === page).endings, endings.map(title), page + "'s endings match its story.js");
}
const night = readFileSync("assets/js/archive.js", "utf8");
for (const t of ROOMS[0].endings) assert.ok(night.includes('"' + t + '"'), "Night Shift has an ending called " + t);
assert.ok(ROOMS.every((r) => r.endings.length < 31));

// ---- Codes ---------------------------------------------------------------------
let seed = 7;
const roll = (n) => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 * n) | 0;
const question = (i) => ({ t: "T", q: "Question " + i + "?", o: ["a", "b", "c", "d" + i], c: i % 4 });
let read = 0;
for (const n of [4, 5, 12, 30, 61, 255])
  for (let k = 0; k < 120; k++) {
    const lesson = readLesson({ questions: Array.from({ length: n }, (_, i) => question(i)) });
    const answers = lesson.questions.map(() => roll(4));
    const results = {};
    answers.forEach((a, i) => a && (results[i] = { tries: 1, first: a === 1, right: a < 3 }));
    const room = ROOMS[roll(5)];
    const ending = k % 5 ? room.endings[roll(room.endings.length)] : null;
    const code = scoreCode({ room: room.page, lesson, quiz: { results, flags: k % 9 }, ending, hints: k % 10, seconds: k * 60 });
    assert.match(code, /^([0-9A-Z]{4}-)+[0-9A-Z]{1,4}$/);
    const got = readScoreCode(" " + code.toLowerCase().replaceAll("-", k % 2 ? " " : "–"));
    assert.deepEqual(got.answers, answers);
    assert.deepEqual(
      [got.room, got.finished, got.ending, got.hints, got.rushed, got.minutes, got.set],
      [room.page, !!ending, ending ?? "", Math.min(7, k % 10), Math.min(7, k % 9), Math.min(126, k - (k % 2)), setMark(lesson.questions)],
    );
    assert.equal(got.right + got.fixed + got.wrong, got.asked);
    read++;
  }
const lesson = readLesson({ questions: BANK });
const make = (i) => scoreCode({ room: "second_copy.html", lesson, quiz: { results: { [i % 48]: { first: i % 2 === 0, right: true } }, flags: 0 }, ending: "Wrong Copy", seconds: i });
const digits = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
let slipped = 0;
for (let i = 0; i < 8000; i++) {
  const text = make(i).replaceAll("-", "");
  const at = i % text.length;
  if (readScoreCode(text.slice(0, at) + digits[(digits.indexOf(text[at]) + 1 + (i % 31)) % 32] + text.slice(at + 1))) slipped++;
}
assert.ok(slipped < 40, "a mistyped code is caught: " + slipped + " of 8000 got by");
for (const junk of ["", "hello", "7KQ-4M2", "Ana Lopez", "0000-0000-0000"]) assert.equal(readScoreCode(junk), null, junk);
assert.ok(scoreCode({ room: "archive.html", lesson: { questions: Array.from({ length: 12 }, (_, i) => question(i)) }, quiz: { results: {}, flags: 0 } }).length <= 17, "a 12-question code is short enough to write down");
console.log("score codes: " + read + " read back, " + slipped + " of 8000 slips got by");

// ---- The tuner, against pretend graphics cards ---------------------------------
const memory = () => {
  const kept = {};
  return { get: (k) => kept[k] ?? null, set: (k, v) => (kept[k] = v), kept };
};
// Each frame takes `ns` for a pixel, or `busy` ms whatever the size, and shows
// on the screen's next tick. `fixed` ms are spent on every frame as well.
function play(tuner, { ns = 0, busy = 0, fixed = 0, hz = 60, seconds = 20, hitch = 0, most = 1810000 }) {
  let now = 1000;
  const shown = [];
  let changes = 0;
  for (let n = 0; now < 1000 + seconds * 1000; n++) {
    const pixels = Math.min(most, tuner.pixels());
    const cost = Math.max(fixed + (pixels * ns) / 1e6, busy) + (hitch && n % hitch === 0 ? 400 : 0);
    now += (Math.max(1, Math.ceil((cost * hz) / 1000)) * 1000) / hz;
    if (tuner.drew(now, true, pixels)) changes++;
    shown.push([now, pixels]);
  }
  const late = shown.filter(([t]) => t > now - 4000);
  return { fps: late.length / 4, pixels: shown.at(-1)[1], changes };
}
for (const ns of [20, 35, 60, 90]) {
  const store = memory();
  const r = play(roomDetail("t", { store }), { ns });
  assert.ok(r.fps >= 29, ns + " ns a pixel settles at 30 frames a second, not " + r.fps);
  assert.ok(r.changes < 9, "and stops changing size: " + r.changes);
  const again = play(roomDetail("t", { store }), { ns, seconds: 5 });
  assert.ok(again.changes <= 2, "the next visit starts where this one ended");
  console.log("tuner: " + ns + " ns a pixel -> " + r.fps + " fps at " + (r.pixels / 1e6).toFixed(2) + " Mpx, " + r.changes + " steps");
}
assert.equal(play(roomDetail("t", { store: memory() }), { ns: 5 }).changes, 0, "a quick card keeps every pixel");
assert.equal(play(roomDetail("t", { store: memory() }), { ns: 5, hitch: 40 }).changes, 0, "and one hitch doesn't cost it any");
assert.ok(play(roomDetail("t", { store: memory() }), { ns: 400, seconds: 40 }).pixels >= FLOOR, "never under the floor");
// Part of a frame costs the same at any size, and a screen may tick at 48 or
// 75: it still gets to 30 where 30 can be had, and never swings back and forth.
for (const [fixed, at] of [[10, 40], [15, 34], [20, 29], [22, 27], [24, 25]])
  for (const hz of [48, 60, 75]) {
    const r = play(roomDetail("t", { store: memory() }), { fixed, ns: (at * 1e6) / 1810000, hz, seconds: 50 });
    assert.ok(r.changes < 9, fixed + "+" + at + " ms at " + hz + " Hz stops changing size: " + r.changes);
    const smallest = fixed + (at * FLOOR) / 1810000;
    const best = hz / Math.ceil((smallest * hz) / 1000);
    assert.ok(r.fps >= Math.min(29, best * 0.9), fixed + "+" + at + " ms at " + hz + " Hz gets " + r.fps + " fps, and could have " + best);
  }
{
  // Something other than pixels is slow: the picture isn't blurred for nothing.
  const r = play(roomDetail("t", { store: memory() }), { ns: 1, busy: 60 });
  assert.ok(r.pixels > 1700000, "detail comes back when it bought nothing: " + r.pixels);
}
{
  const store = memory();
  const tuner = roomDetail("t", { store });
  tuner.mode("sharp");
  play(tuner, { ns: 90, seconds: 5 });
  assert.equal(tuner.pixels(), FULL, "Sharp never steps down");
  assert.equal(roomDetail("t", { store }).mode(), "sharp", "and is remembered");
}
console.log("Score codes and pixel tuner OK");
