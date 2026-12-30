// Teacher-question engine for the Night Shift: run with node --test.
import test from "node:test";
import assert from "node:assert/strict";
import {
  readLesson,
  lessonKey,
  newQuiz,
  card,
  view,
  reveal as show,
  answer,
  strike,
  outstanding,
  report,
  locks,
} from "./assets/js/archiveQuiz.js";

const sample = (n) =>
  Array.from({ length: n }, (_, i) => ({
    t: "Topic " + i,
    q: "Question " + i + "?",
    o: ["a" + i, "b" + i, "c" + i, "d" + i],
    c: i % 4,
  }));
const lesson = readLesson({ config: { mode: "layered" }, questions: sample(12) });
// The game deals a card before its answers appear.
const reveal = (quiz, lock, now) => {
  card(quiz, lock, lesson);
  show(quiz, lock, now);
};
const right = (quiz, lock) => {
  const slip = card(quiz, lock);
  return slip.figures[slip.order.indexOf(lesson.questions[slip.q].c)];
};
const wrong = (quiz, lock) => {
  const slip = card(quiz, lock);
  return slip.figures[slip.order.findIndex((o) => o !== lesson.questions[slip.q].c)];
};

test("lessons are validated and cleaned", () => {
  assert.equal(readLesson(null), null);
  assert.equal(readLesson({ questions: sample(3) }), null);
  assert.equal(readLesson({ config: { mode: "story" }, questions: sample(8) }), null);
  const loose = readLesson([
    ...sample(4),
    { q: "Missing options", o: ["x"], c: 0 },
    { question: "Long keys", options: ["1", "2", "3", "4"], answer: 2, topic: "T" },
  ]);
  assert.equal(loose.questions.length, 5);
  assert.equal(loose.mode, "layered");
  assert.equal(loose.minutes, 60);
  assert.equal(readLesson({ config: { mode: "quick" }, questions: sample(4) }).minutes, 45);
  assert.equal(
    readLesson({ config: { mode: "quick", minutes: 30 }, questions: sample(4) }).minutes,
    30,
  );
  // Office-builder modes fall back to Layered.
  assert.equal(readLesson({ config: { mode: "classic" }, questions: sample(4) }).mode, "layered");
  assert.notEqual(lessonKey(lesson), lessonKey(readLesson({ questions: sample(5) })));
});

test("each slip shuffles answers and figures, and is fixed until answered", () => {
  const quiz = newQuiz(7, lesson);
  const a = card(quiz, "safe");
  assert.deepEqual(card(quiz, "safe"), a);
  assert.equal(new Set(a.figures).size, 4);
  assert.ok(a.figures.every((f) => f >= 1 && f <= 9));
  assert.deepEqual([...a.order].sort(), [0, 1, 2, 3]);
  const shown = view(quiz, lesson, "safe");
  assert.equal(shown.question, lesson.questions[a.q].q);
  // Different players get different first questions.
  const firsts = new Set(
    Array.from({ length: 30 }, (_, seed) => card(newQuiz(seed, lesson), "clock").q),
  );
  assert.ok(firsts.size > 5);
});

test("locks hold different questions at the same time", () => {
  const quiz = newQuiz(3, lesson);
  const asked = locks.map((lock) => card(quiz, lock).q);
  assert.equal(new Set(asked).size, locks.length);
});

test("a correct answer sets the ward and counts first time", () => {
  const quiz = newQuiz(11, lesson);
  reveal(quiz, "door", 0);
  const r = answer(quiz, lesson, "door", right(quiz, "door"), 10000);
  assert.equal(r.correct, true);
  assert.ok(quiz.solved.door);
  assert.equal(report(quiz, lesson).firstTry, 1);
});

test("a wrong answer swaps the question, costs time and the miss comes back elsewhere", () => {
  const quiz = newQuiz(5, lesson);
  reveal(quiz, "safe", 0);
  const first = card(quiz, "safe").q;
  const r = answer(quiz, lesson, "safe", wrong(quiz, "safe"), 20000);
  assert.equal(r.correct, false);
  assert.equal(r.penalty, 60);
  assert.equal(r.flagged, false);
  assert.notEqual(card(quiz, "safe").q, first, "same lock gets a new question");
  assert.equal(outstanding(quiz), 1);
  assert.equal(card(quiz, "trunk").q, first, "the missed question returns at the next lock");
  reveal(quiz, "trunk", 30000);
  answer(quiz, lesson, "trunk", right(quiz, "trunk"), 40000);
  assert.equal(outstanding(quiz), 0);
  const rep = report(quiz, lesson);
  assert.equal(rep.missed.length, 1);
  assert.equal(rep.missed[0].right, true);
});

test("rushing or repeated misses trigger an escalating pause", () => {
  const quiz = newQuiz(9, lesson);
  reveal(quiz, "gate", 1000);
  const fast = answer(quiz, lesson, "gate", wrong(quiz, "gate"), 2000);
  assert.equal(fast.flagged, true);
  assert.equal(fast.pause, 10000);
  assert.equal(quiz.readFirst, true);
  reveal(quiz, "gate", 20000);
  const again = answer(quiz, lesson, "gate", wrong(quiz, "gate"), 30000);
  assert.equal(again.flagged, true, "second miss in a row at one lock");
  assert.equal(again.pause, 20000);
  assert.equal(again.penalty, 120);
  reveal(quiz, "gate", 60000);
  const third = answer(quiz, lesson, "gate", wrong(quiz, "gate"), 70000);
  assert.equal(third.penalty, 180);
  assert.equal(third.pause, 30000);
  reveal(quiz, "gate", 120000);
  const fourth = answer(quiz, lesson, "gate", wrong(quiz, "gate"), 130000);
  assert.equal(fourth.penalty, 180, "penalty caps at three minutes");
  assert.equal(report(quiz, lesson).flags, 4);
  reveal(quiz, "gate", 200000);
  answer(quiz, lesson, "gate", right(quiz, "gate"), 210000);
  assert.equal(quiz.heat, 0);
  assert.equal(quiz.streak, 0);
});

test("a figure that is on no answer counts as wrong", () => {
  const quiz = newQuiz(2, lesson);
  const spare = [1, 2, 3, 4, 5, 6, 7, 8, 9].find((f) => !card(quiz, "clock").figures.includes(f));
  assert.equal(answer(quiz, lesson, "clock", spare, 99999).correct, false);
});

test("hints strike at most two wrong answers and never the right one", () => {
  const quiz = newQuiz(4, lesson);
  const slip = card(quiz, "signal");
  const a = strike(quiz, lesson, "signal");
  const b = strike(quiz, lesson, "signal");
  assert.equal(strike(quiz, lesson, "signal"), -1);
  assert.notEqual(a, lesson.questions[slip.q].c);
  assert.notEqual(b, lesson.questions[slip.q].c);
  assert.equal(view(quiz, lesson, "signal").answers.filter((x) => x.struck).length, 2);
});

test("a small pool still covers every lock", () => {
  const small = readLesson({ questions: sample(4) });
  const quiz = newQuiz(1, small);
  for (const lock of locks) {
    const slip = card(quiz, lock);
    assert.ok(slip.q >= 0 && slip.q < 4);
    reveal(quiz, lock, 0);
    answer(quiz, small, lock, slip.figures[slip.order.indexOf(small.questions[slip.q].c)], 10000);
  }
  assert.equal(Object.keys(quiz.solved).length, locks.length);
});

test("quiz state survives a save", () => {
  const quiz = newQuiz(8, lesson);
  card(quiz, "safe");
  const copy = JSON.parse(JSON.stringify(quiz));
  assert.deepEqual(card(copy, "safe"), card(quiz, "safe"));
  assert.deepEqual(card(copy, "trunk"), card(quiz, "trunk"));
});

test("the launch keeps asking until every missed question is right", async () => {
  const { clearOthers } = await import("./assets/js/archiveQuiz.js");
  const quiz = newQuiz(6, lesson);
  for (const lock of ["safe", "trunk"]) {
    reveal(quiz, lock, 0);
    answer(quiz, lesson, lock, wrong(quiz, lock), 99999);
  }
  card(quiz, "gate");
  clearOthers(quiz, "launch");
  assert.ok(outstanding(quiz) >= 1);
  let guard = 0;
  while (outstanding(quiz) && guard++ < 20) {
    reveal(quiz, "launch", 0);
    if (guard !== 2) {
      const open = quiz.missed.filter((m) => !quiz.results[m.q]?.right).map((m) => m.q);
      assert.ok(open.includes(card(quiz, "launch").q), "launch asks a missed question");
    }
    // Miss the first one, then answer correctly from there on.
    if (guard === 1) answer(quiz, lesson, "launch", wrong(quiz, "launch"), 99999);
    else answer(quiz, lesson, "launch", right(quiz, "launch"), 99999);
  }
  assert.equal(outstanding(quiz), 0);
  assert.ok(guard < 20);
});

test("the offline packer lists every room asset", async () => {
  const { readdirSync } = await import("node:fs");
  const { roomAssets } = await import("./assets/js/archivePack.js");
  const listed = roomAssets.map(([file]) => file).sort();
  const onDisk = [
    "assets/archive/office.bin",
    "assets/archive/things.bin",
    ...readdirSync("assets/archive/voice").map((f) => "assets/archive/voice/" + f),
    ...readdirSync("assets/archive")
      .filter((f) => f.endsWith(".webp") && f !== "desk.webp" && f !== "thames.webp")
      .map((f) => "assets/archive/" + f),
    ...readdirSync("assets/archive/env")
      .filter((f) => f.endsWith(".webp"))
      .map((f) => "assets/archive/env/" + f),
  ].sort();
  assert.deepEqual(listed, onDisk);
});
test("the report counts the questions nobody reached", () => {
  const quiz = newQuiz(7, lesson);
  assert.deepEqual([report(quiz, lesson).asked, report(quiz, lesson).assigned], [0, 12]);
  const slip = card(quiz, "door");
  reveal(quiz, "door", 1000);
  answer(quiz, lesson, "door", slip.figures[slip.order.indexOf(lesson.questions[slip.q].c)], 9000);
  const r = report(quiz, lesson);
  assert.deepEqual([r.asked, r.assigned, r.firstTry, r.missed.length], [1, 12, 1, 0]);
});
