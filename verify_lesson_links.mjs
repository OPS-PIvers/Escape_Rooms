// Teacher links, short (?data=) and long (#data=): node --test verify_lesson_links.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { findLesson, linkedData } from "./assets/js/archiveQuiz.js";
const questions = Array.from({ length: 60 }, (_, i) => ({ t: "Unit", q: "Qué es ½ × " + i + "?", o: ["a", "b", "c", "d"], c: i % 4 }));
const data = encodeURIComponent(Buffer.from(JSON.stringify({ config: { mode: "quick", minutes: 45 }, questions })).toString("base64"));
const at = (tail) => ({ location: new URL("https://example.test/lesson.html" + tail) });

test("both kinds of link hold the whole lesson", () => {
  for (const mark of ["?", "#"]) {
    const lesson = findLesson(at(mark + "data=" + data));
    assert.equal(lesson.questions.length, 60);
    assert.equal(lesson.questions[7].q, "Qué es ½ × 7?");
    assert.equal(lesson.mode, "quick");
  }
});
test("no link, an ordinary fragment or damaged data is no lesson", () => {
  for (const tail of ["", "#desk-1", "?period=3#desk-1"]) assert.equal(linkedData(at(tail)), null);
  const { error } = console;
  console.error = () => {};
  assert.equal(findLesson(at("#data=%%%")), null);
  console.error = error;
});
test("a query wins over a fragment, and a page's own lesson over both", () => {
  assert.equal(linkedData(at("?data=x#data=y")), "x");
  assert.equal(findLesson({ CUSTOM_GAME_DATA: { questions: questions.slice(0, 4) }, ...at("#data=" + data) }).questions.length, 4);
});
