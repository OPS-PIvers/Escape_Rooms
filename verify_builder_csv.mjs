// The builder's question import: node --test verify_builder_csv.mjs
import test from "node:test";
import assert from "node:assert/strict";
import "./assets/js/builder/csv.js";
const { readQuestions } = globalThis;
const head = "Topic,Question,Option 1,Option 2,Option 3,Option 4,Correct Answer (1-4)\n";

test("the template imports whole", () => {
  const { questions, skipped } = readQuestions(head + "Math,What is 2+2?,3,4,5,6,2\nHistory,First President?,Washington,Lincoln,Jefferson,Adams,1");
  assert.deepEqual(questions, [
    { t: "Math", q: "What is 2+2?", o: ["3", "4", "5", "6"], c: 1 },
    { t: "History", q: "First President?", o: ["Washington", "Lincoln", "Jefferson", "Adams"], c: 0 },
  ]);
  assert.deepEqual(skipped, []);
});
test("a letter or the option's own words mark the right answer", () => {
  const { questions } = readQuestions("T,Q?,w,x,y,z,B\nT,Q?,w,x,y,z,d\nT,Q?,Red,Blue,Green,Pink,green");
  assert.deepEqual(questions.map((q) => q.c), [1, 3, 2]);
});
test("a row it can't mark is reported, never guessed", () => {
  const { questions, skipped } = readQuestions(head + "T,Q?,w,x,y,z,7\nT,Q?,w,x,y,z,\nT,Q?,w,x,,z,1\nT,,w,x,y,z,1\nT,Q?,w,x\nT,Q?,same,same,y,z,same\nT,Q?,w,x,y,z,4");
  assert.equal(questions.length, 1);
  assert.deepEqual(skipped.map((s) => s.row), [2, 3, 4, 5, 6, 7]);
  assert.equal(skipped[0].raw, "T,Q?,w,x,y,z,7");
});
test("quoted cells keep commas, quotes and line breaks", () => {
  const { questions } = readQuestions('T,"Which, of\nthese ""two""?",w,"x, y",y,z,2\r\nT,Next?,w,x,y,z,1');
  assert.equal(questions.length, 2);
  assert.equal(questions[0].q, 'Which, of\nthese "two"?');
  assert.equal(questions[0].o[1], "x, y");
});
test("a byte order mark and cells copied from a spreadsheet are fine", () => {
  const { questions } = readQuestions("\uFEFF" + (head + "T,Q?,w,x,y,z,3").replaceAll(",", "\t"));
  assert.deepEqual(questions, [{ t: "T", q: "Q?", o: ["w", "x", "y", "z"], c: 2 }]);
});
test("a stray comma or an unclear letter is reported", () => {
  const { questions, skipped } = readQuestions("Math,If x=1, what is x+1?,4,3,1,2,4\nMusic,Which note?,C,D,E,F,C\nMusic,Which note?,A,B,C,D,C\nT,Q?,w,x,y,z,1,,");
  assert.deepEqual(questions.map((q) => q.c), [2, 0]);
  assert.match(skipped[0].why, /too many columns/);
  assert.deepEqual(skipped.map((s) => s.row), [1, 2]);
});
