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

// ---- Layouts that once put the wrong answer in without a word ------------------
const picked = (text) => read(text).questions.map((q) => (q.c < 0 ? null : q.o[q.c]));
test("numbering that starts again uses the key in order, or not at all", () => {
  const two = (a) => `1. ${a} one?\nA) p1\nB) p2\n2. ${a} two?\nA) r1\nB) r2\n`;
  const quiz = "Section A\n" + two("Sky") + "Section B\n" + two("Sea");
  assert.deepEqual(picked(quiz + "Answer Key\n1. A\n2. A\n1. B\n2. B"), ["p1", "r1", "p2", "r2"]);
  assert.deepEqual(picked(quiz + "Answer Key\n1. A\n2. A"), [null, null, null, null]);
  assert.deepEqual(picked("1. One?\nA) a\nB) b\n1. Two?\nA) a\nB) b\nAnswer Key\n1. A\n2. B"), [null, null]);
});
test("numbered statements and decimals stay in the question", () => {
  const got = read("1. Read the statements:\n1. Water boils at 100 C.\n2. Ice floats.\nWhich are true?\nA) 1\nB) 2\nC) both\n2. Next?\nA) x\nB) y\nAnswer Key\n1. C\n2. B");
  assert.deepEqual(brief(got), [["Read the statements: 1. Water boils at 100 C. 2. Ice floats. Which are true?", "1|2|both", 2], ["Next?", "x|y", 1]]);
  const run = read("1. A runner goes\n2.5 miles in 20 minutes. How fast?\nA) 7 mph\nB) 7.5 mph\n2. Next?\nA) x\nB) y\nC) z\nKey\n1. B\n2. C");
  assert.deepEqual(brief(run), [["A runner goes 2.5 miles in 20 minutes. How fast?", "7 mph|7.5 mph", 1], ["Next?", "x|y|z", 2]]);
  assert.equal(brief(read("3.5 rounded up is\nA) 3\nB) 4\nAnswer: B"))[0][0], "3.5 rounded up is");
});
test("a title and directions aren't question 1", () => {
  assert.deepEqual(picked("Cells quiz\nChoose the best answer.\n\nWhat holds DNA?\nA) wall\nB) nucleus\n\nWhat makes sugar?\nA) chloroplast\nB) wall\n\nAnswer Key\n1. B\n2. A"), ["nucleus", "chloroplast"]);
});
test("a minus sign isn't a bullet", () => {
  assert.deepEqual(brief(read("1. Solve\n-3 + 5\nA. 2\nB. 8\nAnswer: A\n2. Solve\n- 4 + 1 =\nA. -3\nB. -5\nAnswer: A")), [["Solve -3 + 5", "2|8", 0], ["Solve - 4 + 1 =", "-3|-5", 0]]);
});
test("a sheet with the right answer in a column of its own", () => {
  assert.deepEqual(brief(read("Question,Correct Answer,Incorrect Answer 1,Incorrect Answer 2,Incorrect Answer 3\nWhat is 1+1?,2,3,5,6")), [["What is 1+1?", "2|3|5|6", 0]]);
});
test("3: the third option, or the one that says 3?", () => {
  assert.deepEqual(picked("Question,Option 1,Option 2,Option 3,Option 4,Answer\nWhat is 1+2?,4,3,2,1,3\nWhat is 2+2?,4,8,9,7,1"), [null, "4"]);
  assert.deepEqual(picked("Math,What is 1+2?,4,3,2,1,3"), [null]);
  assert.deepEqual(picked("Topic,Question,Option 1,Option 2,Option 3,Option 4,Correct Answer (1-4)\nMath,What is 1+2?,4,3,2,1,2"), ["3"]);
});
test("signs that disagree leave the choice to the teacher", () => {
  const planets = "1. Hottest planet?\nA) Mars\nB) Earth\nC) Venus\n";
  assert.deepEqual(picked(planets + "Answer: B) Venus"), [null]);
  assert.deepEqual(picked(planets.replace("A) Mars", "*A) Mars") + "Answer: C"), [null]);
  assert.deepEqual(picked(planets.replace("C) Venus", "*C) Venus") + "Answer: C"), ["Venus"]);
});
test("other ways to say the answer, never left in an option", () => {
  for (const line of ["Ans. B", "The answer is B", "Correct answer is B", "ans: b", "Key: B", "Answers: B"]) assert.deepEqual(brief(read("1. One?\nA) a\nB) b\nC) none\n" + line)), [["One?", "a|b|none", 1]], line);
  assert.deepEqual(brief(read("1. One?\nA) a\nB) b\nPart 2\n2. Two?\nA) a\nB) b\nAnswers: 1. B 2. A")), [["One?", "a|b", 1], ["Two?", "a|b", 0]]);
});
test("more kinds of answer key", () => {
  const quiz = "1. One?\nA) red car\nB) blue car\n2. Two?\nA) x\nB) y\n3. Three?\nA) p\nB) q\n";
  const want = ["blue car", "x", "q"];
  for (const key of ["Answer Key: 1. B, 2. A, 3. B", "Key: 1-B, 2-A, 3-B", "Answers: B, A, B", "Answer Key\nB\nA\nB", "Answer Key\n1. blue car\n2. A\n3. B", "Answer Key\n1. B - because it is blue\n2. A because of x\n3. B"]) assert.deepEqual(picked(quiz + key), want, key);
  assert.deepEqual(picked("Answer Key\n1. B\n2. A\n3. B\n\n" + quiz), want, "the key first");
  assert.deepEqual(picked(quiz + "Answers: B, A"), [null, null, null], "a key that is too short isn't used");
  assert.equal(read(quiz + "Answer Key\n1. B - because it is blue\n2. A\n3. B").questions[0].w, "because it is blue");
});
test("nothing goes missing without a word", () => {
  const tf = read("1. T F The sun is hot.\n2. What melts?\nA) ice\nB) fire\nAnswer Key\n1. T\n2. A");
  assert.deepEqual(brief(tf), [["True or false: The sun is hot.", "True|False", 0], ["What melts?", "ice|fire", 0]]);
  const essay = read("1. One?\nA) a\nB) b\nAnswer: A\n2. Explain how a cell divides.\n3. Three?\nA) a\nB) b\nC) c\nD) d\nE) e\nAnswer: A");
  assert.deepEqual(essay.skipped.map((s) => [s.row, s.why]), [[2, "has no answer options"]]);
  assert.equal(essay.cut, 1);
});
test("a title over a word list, and two words with one meaning", () => {
  const got = read("Unit 3 Vocabulary\nbig - large in size\nhuge - large in size\ntiny - very small\nfast - quick\nslow - not quick\nloud - making noise");
  assert.equal(got.questions.length, 6);
  assert.ok(!got.questions[0].o.includes("huge"));
});
test("rows with no topic", () => {
  assert.deepEqual(brief(read("What is 2+2?,3,4,5,6,2\nWhat is 3+3?,9,8,6,7,C")), [["What is 2+2?", "3|4|5|6", 1], ["What is 3+3?", "9|8|6|7", 2]]);
});
test("bullets in front of lettered options", () => {
  assert.deepEqual(brief(read("1. One?\n- A) a\n- B) b\nAnswer: B")), [["One?", "a|b", 1]]);
});
test("bold Markdown with bullets, and a key that skips an essay", () => {
  assert.deepEqual(brief(read("**1. What is X?**\n\n- A) one\n- **B) two** ✓\n- C) three\n\n**2. What is Y?**\n\n- A) one\n- B) two\n- C) three ✅")), [["What is X?", "one|two|three", 1], ["What is Y?", "one|two|three", 2]]);
  assert.deepEqual(picked("1. One?\nA) x\nB) y\n2. Explain why.\n3. Three?\nA) x\nB) y\nAnswer Key\n1. A\n2. Answers vary.\n3. B"), ["x", "y"]);
});
test("a question that lost its number is still its own question", () => {
  assert.deepEqual(brief(read("1. One?\nA. red\nB. blue\nAnswer: B\n\nBonus: Two?\nA. cat\nB. dog\nAnswer: A")), [["One?", "red|blue", 1], ["Bonus: Two?", "cat|dog", 0]]);
  assert.deepEqual(brief(read("1. One?\nA. red\n*B. blue\nTwo?\n*A. cat\nB. dog\n3. Three?\nA. x\n*B. y")), [["One?", "red|blue", 1], ["Two?", "cat|dog", 0], ["Three?", "x|y", 1]]);
  assert.deepEqual(brief(read("1.What is 2 + 2?\nA. 4\nB. 5\nAnswer: A\n2.5 + 4 = ?\nA. 9\nB. 8\nAnswer: B")), [["What is 2 + 2?", "4|5", 0], ["5 + 4 = ?", "9|8", 1]]);
});
const four = (make) => [1, 2, 3, 4].map(make).join("\n");
test("options with numbers, or with no letters at all", () => {
  const byNumber = read(four((n) => `${n}. Q${n}?\n1. w${n}\n2. x${n}\n3. y${n}\n4. z${n}\nAnswer: ${n}`));
  assert.deepEqual(brief(byNumber), [1, 2, 3, 4].map((n) => [`Q${n}?`, `w${n}|x${n}|y${n}|z${n}`, n - 1]));
  assert.equal(byNumber.borrowed, 0);
  assert.deepEqual(brief(read(four((n) => `${n}. Q${n}?\nw${n}\nx${n}\ny${n}\nAnswer: x${n}`))), [1, 2, 3, 4].map((n) => [`Q${n}?`, `w${n}|x${n}|y${n}`, 1]));
  assert.deepEqual(brief(read("1. Q?\n(1) a\n(2) b\n(3) c\nAnswer: 2")), [["Q?", "a|b|c", 1]]);
});
test("a number that could be a place or a value is left to the teacher", () => {
  for (const o of [["1 cm", "4 cm", "2 cm", "3 cm"], ["$1", "$4", "$3", "$2"], ["1.0", "4.0", "2.0", "3.0"]]) assert.deepEqual(picked("1. How many?\n" + o.map((x, i) => "ABCD"[i] + ". " + x).join("\n") + "\nAnswer: 2"), [null]);
});
test("marks that are part of the words", () => {
  assert.deepEqual(brief(read("1. Factor.\nA) (x)(x + 2)\nB) (x + 1)^2\nC) (x) times\nD) triangle (right)")), [["Factor.", "(x)(x + 2)|(x + 1)^2|(x) times|triangle (right)", -1]]);
  assert.deepEqual(brief(read("1. One?\n( ) a\n(x) b\n( ) c")), [["One?", "a|b|c", 1]]);
});
test("text between questions stays out of the options", () => {
  const two = "2. Two?\nA. cat\nB. dog\nAnswer: A";
  for (const between of ["\nRead the passage below.\nThe river ran fast.\nIt was cold.\n", "Reading Comprehension", "Page 1 of 2", "\nPart II: Animals\nChoose the best answer."]) assert.deepEqual(brief(read("1. One?\nA. red\n*B. blue\n" + between + "\n" + two)), [["One?", "red|blue", 1], ["Two?", "cat|dog", 0]], between);
  assert.equal(brief(read("1. One?\nA. red\nB. a very long option that goes on to the end of the line\nand then the next\nAnswer: A"))[0][1], "red|a very long option that goes on to the end of the line and then the next");
  assert.equal(read("1. One?\nA. x\nB. y\nAnswer: A\n2. Ice is hot.\n\nMultiple Choice\n3. Three?\nA. x\nB. y\nAnswer: A\nKey\n2. F").questions[1].q, "Ice is hot.");
});
test("two columns, initials and lettered lists", () => {
  assert.deepEqual(brief(read("1. One?\nA. red\tC. green\nB. blue\tD. pink\nAnswer: B")), [["One?", "red|blue|green|pink", 1]]);
  assert.deepEqual(brief(read("1. Who?\nA. Susan B. Anthony\nB. Harriet Tubman\nC. Rosa Parks\nAnswer: B\n2. When?\nA. 44 B.C.\nB. 100 A.D.\nC. 753 B.C.\nAnswer: C")), [["Who?", "Susan B. Anthony|Harriet Tubman|Rosa Parks", 1], ["When?", "44 B.C.|100 A.D.|753 B.C.", 2]]);
  assert.deepEqual(brief(read("1. Order these events:\na. war b. peace c. treaty\nA. a, b, c\nB. b, a, c\nAnswer: A")), [["Order these events: a. war b. peace c. treaty", "a, b, c|b, a, c", 0]]);
  assert.deepEqual(brief(read("1. Order these events:\na. war\nb. peace\nA. a, b\nB. b, a\nAnswer: A")), [["Order these events: a. war b. peace", "a, b|b, a", 0]]);
  assert.deepEqual(picked("1. One?\nA. red\nB. blue\nB. green\nD. pink\nAnswer: B"), [null]);
  assert.deepEqual(brief(read("1. One?\nA. a1\nB. b1\nC. c1\nD. d1\n2. Two?\nF. a2\nG. b2\nH. c2\nJ. d2\nAnswer Key\n1. B\n2. J")), [["One?", "a1|b1|c1|d1", 1], ["Two?", "a2|b2|c2|d2", 3]]);
});
test("answers written in other places", () => {
  for (const end of [" Answer: B", "\nAnswer:\nB", "\n(Answer: B)", " [Answer: B]", "\n- **Answer: B**", "\n**Answer:** B (blue is calm)", "\nAnswer: B because it is"]) assert.deepEqual(brief(read("1. One?\nA. red\nB. blue" + end)), [["One?", "red|blue", 1]], end);
  assert.deepEqual(brief(read("__B__ 1. One?\nA. red\nB. blue\n____ 2. Two?\nA. cat\nB. dog")), [["One?", "red|blue", 1], ["Two?", "cat|dog", -1]]);
  assert.deepEqual(picked("1. True or False: Ice is hot.\nAnswer: False. It is cold."), ["False"]);
  assert.deepEqual(brief(read("1. One?\nA. red\nB. blue\n2. Two?\nA. cat\nB. dog\nUnit 3 Answer Key\n1. B (blue)\n2. A [2 pts]")), [["One?", "red|blue", 1], ["Two?", "cat|dog", 0]]);
  assert.deepEqual(brief(read("1. One?\nA. red\nB. blue\nAnswer: B\nExplanation: Steps:\n1. Mix.\n2. Look.\n2. Two?\nA. cat\nB. dog\nAnswer: A")), [["One?", "red|blue", 1], ["Two?", "cat|dog", 0]]);
});
test("tables and pairs", () => {
  assert.deepEqual(brief(read("Question\tA\tB\tC\tD\tAnswer\nOne?\ta1\tb1\tc1\td1\tC")), [["One?", "a1|b1|c1|d1", 2]]);
  assert.deepEqual(brief(read("| Question | A | B | Answer |\n|---|---|---|---|\n| One? | red | blue | B |")), [["One?", "red|blue", 1]]);
  const capitals = [["France", "Paris"], ["Italy", "Rome"], ["Norway", "Oslo"], ["Spain", "Madrid"]];
  for (const text of ["Question\tAnswer\n" + capitals.map(([c, a]) => `Capital of ${c}?\t${a}`).join("\n"), capitals.map(([c, a]) => `Q: Capital of ${c}?\nA: ${a}`).join("\n\n")]) {
    const got = read(text);
    assert.deepEqual(got.questions.map((q) => [q.q, q.o[q.c]]), capitals.map(([c, a]) => [`Capital of ${c}?`, a]));
    assert.ok(got.questions.every((q) => q.o.length === 4 && !q.o.includes("Answer")));
  }
});
test("two right answers, or a number written as a word, aren't guessed", () => {
  for (const said of ["A, C", "A and C", "A, B and C", "A or C"]) assert.deepEqual(picked("1. Two?\nA. red\nB. blue\nC. x\nAnswer: " + said), [null], said);
  assert.deepEqual(picked("1. Two?\nA. red\nB. blue\nC. x\n2. One?\nA. p\nB. q\nAnswer Key\n1. A, C\n2. B"), [null, "q"]);
  assert.deepEqual(picked("1. 1+1?\nA. two\nB. three\nC. four\nAnswer: 2"), [null]);
  assert.deepEqual(brief(read("1. One?\nA. red (incorrect)\nB. blue (correct)")), [["One?", "red|blue", 1]]);
});
test("a bonus question without a number doesn't cost the others their key", () => {
  assert.deepEqual(picked("1. One?\nA. red\nB. blue\n2. Two?\nA. cat\nB. dog\n\nBonus: Three?\nA. x\nB. y\n\nAnswer Key\n1. B\n2. A"), ["blue", "cat", null]);
});
