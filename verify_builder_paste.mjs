// What teachers paste into the mission builder: node --test verify_builder_paste.mjs
import test from "node:test";
import assert from "node:assert/strict";
import "./assets/js/builder/csv.js";
import "./assets/js/builder/paste.js";
const read = globalThis.readPasted;
const brief = ({ questions }) => questions.map((x) => [x.q, x.o.join("|"), x.c]);

test("a quiz from a document, with the answers under it", () => {
  const got = read(`Unit 3 Quiz        Name: ________

1. What do plants make in
   photosynthesis?
a. Sugar
b. Salt
c. Sand
d. Iron
Answer: A
Explanation: Plants turn light, water and carbon dioxide
into sugar.

2) Which planet is largest?
   A) Mars
   B) Venus
   C) Jupiter
   D) Earth
   Correct answer: C) Jupiter`);
  assert.deepEqual(brief(got), [
    ["What do plants make in photosynthesis?", "Sugar|Salt|Sand|Iron", 0],
    ["Which planet is largest?", "Mars|Venus|Jupiter|Earth", 2],
  ]);
  assert.equal(got.questions[0].w, "Plants turn light, water and carbon dioxide into sugar.");
  assert.deepEqual(got.skipped, []);
});
test("the right answer starred, bold or ticked", () => {
  assert.deepEqual(brief(read("1. One?\nA. a\n*B. b\nC. c\n2. Two?\nA. a\nB. b\n**C. c**\n3. Three?\nA. a (correct)\nB. b\nC. c ")).map((x) => x[2]), [1, 2, 0]);
});
test("an answer key at the end, in columns or in a line", () => {
  const quiz = "1. One?\nA) a\nB) b\n2. Two?\nA) a\nB) b\n3. Three?\nA) a\nB) b\n\n";
  for (const key of ["Answer Key\n1. B\n2. A\n3. B", "Answers:\n1-B, 2-A, 3-B", "1. B  2. A  3. B"]) assert.deepEqual(brief(read(quiz + key)).map((x) => x[2]), [1, 0, 1], key);
});
test("options side by side", () => {
  assert.deepEqual(brief(read("1. What is 2 + 2? A) 3 B) 4 C) 5 D) 6\nAnswer: B\n2. What is 3 + 3?\nA) 5   B) 6   C) 7   D) 8\nAnswer: B")), [
    ["What is 2 + 2?", "3|4|5|6", 1],
    ["What is 3 + 3?", "5|6|7|8", 1],
  ]);
});
test("true or false", () => {
  assert.deepEqual(brief(read("1. The sun is a star.\nAnswer: True\n2. True or False: Whales are fish.\nAnswer: F\n3. T/F: Ice floats.\nA. True\nB. False\nAnswer: A")), [
    ["The sun is a star.", "True|False", 0],
    ["True or false: Whales are fish.", "True|False", 1],
    ["True or false: Ice floats.", "True|False", 0],
  ]);
});
test("no answer marked: the teacher picks it, nothing is guessed", () => {
  assert.deepEqual(brief(read("1. One?\na) x\nb) y\nc) z\n2. Two?\na) x *\nb) y *\nc) z")).map((x) => x[2]), [-1, -1]);
});
test("no numbers, blank lines between", () => {
  assert.deepEqual(brief(read("What is the capital of France?\nA. Paris\nB. Lyon\nANSWER: A\n\nWho wrote Hamlet?\nA. Dickens\nB. Shakespeare\nANSWER: B")), [
    ["What is the capital of France?", "Paris|Lyon", 0],
    ["Who wrote Hamlet?", "Dickens|Shakespeare", 1],
  ]);
});
test("a fifth option goes, but never the right one", () => {
  const got = read("1. One?\nA. a\nB. b\nC. c\nD. d\nE. e\nAnswer: E\n2. Two?\nA. a\nB. b\nC. c\nD. d\nE. e");
  assert.deepEqual(brief(got), [["One?", "a|b|c|e", 3]]);
  assert.match(got.skipped[0].why, /more than 4/);
});
test("words and meanings become questions", () => {
  const got = read("osmosis\tWater moving through a membrane\nenzyme\tA protein that speeds up reactions\nnucleus\tThe part of a cell that holds DNA\nribosome\tThe part of a cell that builds proteins\nvacuole\tThe part of a cell that stores water");
  assert.equal(got.questions.length, 5);
  assert.equal(got.borrowed, 5);
  for (const q of got.questions) {
    assert.equal(new Set(q.o).size, 4);
    assert.equal(q.c, 0);
  }
  assert.equal(got.questions[0].q, "Which word matches this meaning? Water moving through a membrane");
  assert.equal(read("a - one\nb - two\nc - three").questions.length, 0, "three words aren't enough");
});
test("questions with only an answer borrow the other answers", () => {
  const got = read("1. Capital of France?\nAnswer: Paris\n2. Capital of Spain?\nAnswer: Madrid\n3. Capital of Italy?\nAnswer: Rome\n4. Capital of Peru?\nAnswer: Lima");
  assert.deepEqual(got.questions.map((q) => q.o[q.c]), ["Paris", "Madrid", "Rome", "Lima"]);
  assert.equal(got.borrowed, 4);
});
test("quiz sites' own templates, by their headings", () => {
  const got = read('Import template,,,,,,,\n"Question #","Question Text","Answer 1","Answer 2","Answer 3\n(Optional)","Answer 4\n(Optional)","Time Limit (sec)","Correct Answer(s)"\n1,What is 2+2?,3,4,,,20,2\n2,"Red, or blue?",Red,Blue,Green,Pink,20,1');
  assert.deepEqual(brief(got), [["What is 2+2?", "3|4", 1], ["Red, or blue?", "Red|Blue|Green|Pink", 0]]);
  const kahoot = read("\tQuestion - max 120 characters\tAnswer 1 - max 75 characters\tAnswer 2 - max 75 characters\tAnswer 3 - max 75 characters\tAnswer 4 - max 75 characters\tTime limit (sec)\tCorrect answer(s) - choose at least one\n1\tOne?\ta\tb\tc\td\t30\t3\n2\tTwo?\ta\tb\tc\td\t30\t1,2");
  assert.deepEqual(brief(kahoot).map((x) => x[2]), [2, -1]);
});
test("the builder's own template, with explanations and short questions", () => {
  const got = read("Topic,Question,Option 1,Option 2,Option 3,Option 4,Correct Answer (1-4),Explanation\nMath,What is 2+2?,3,4,5,6,2,Two pairs make four.\nBio,Is a whale a fish?,Yes,No,,,2,");
  assert.deepEqual(got.questions, [
    { t: "Math", q: "What is 2+2?", o: ["3", "4", "5", "6"], c: 1, w: "Two pairs make four." },
    { t: "Bio", q: "Is a whale a fish?", o: ["Yes", "No"], c: 1 },
  ]);
});
test("rows without headings still work", () => {
  assert.deepEqual(brief(read("Math,What is 2+2?,3,4,5,6,2")), [["What is 2+2?", "3|4|5|6", 1]]);
});
test("what an AI chat gives back", () => {
  const got = read(`Here are your questions:

**1. What is the powerhouse of the cell?**
A) Nucleus
B) Mitochondrion
C) Ribosome
D) Vacuole
**Answer:** B
**Explanation:** Mitochondria release energy from food.

**2. What stores DNA?**
A) Nucleus
B) Vacuole
C) Wall
D) Ribosome
**Answer: A**
**Explanation: The nucleus holds the DNA.**`);
  assert.deepEqual(brief(got).map((x) => [x[0], x[2]]), [["What is the powerhouse of the cell?", 1], ["What stores DNA?", 0]]);
  assert.equal(got.questions[0].w, "Mitochondria release energy from food.");
  assert.equal(got.questions[1].w, "The nucleus holds the DNA.");
});
test("ordinary writing isn't a quiz", () => {
  assert.equal(read("Dear families,\nWe had a great week. See you soon.\nMs. L").questions.length, 0);
});
test("checkboxes and bullets", () => {
  assert.deepEqual(brief(read("1. Which is a gas?\n- [ ] Iron\n- [x] Helium\n- [ ] Salt\n\n2. Which is a metal?\n○ Water\n○ Copper ✓\n○ Air")), [
    ["Which is a gas?", "Iron|Helium|Salt", 1],
    ["Which is a metal?", "Water|Copper|Air", 1],
  ]);
});
test("math and decimals stay whole", () => {
  assert.deepEqual(brief(read("1. What is 1.5 x 2?\nA. 3\nB. 2.5\nC. 1.52\nD. 0.3\nAnswer: A\n\n2. Vitamin C helps with what? \nA. Scurvy\nB. Colds\nAnswer: A")), [
    ["What is 1.5 x 2?", "3|2.5|1.52|0.3", 0],
    ["Vitamin C helps with what?", "Scurvy|Colds", 0],
  ]);
});
