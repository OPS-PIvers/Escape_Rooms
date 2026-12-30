// The Room Maker without a page: reading missions nobody checked, answers,
// spotting a mission nobody could finish, hints, links, quizzes, AI drafts and
// the ready-made missions. Run: node verify_maker_logic.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { check, clean, dealt, hintsFor, isRight, nearly, neededFor, nextUp, pack, plain, questionsOf, readAny, slim, solve, thingOf, unpackLink, arrowsOf, LIMITS } from "./assets/js/maker/mission.js";
import { fromQuiz, aiPrompt, readDraft, QUIZ_MIN, QUIZ_MAX } from "./assets/js/maker/draft.js";
import { SAMPLES } from "./assets/js/maker/samples.js";
import { SEATS } from "./assets/js/maker/spots.js";
import { STAGES } from "./assets/js/maker/stages.js";

const room = "lesson.html";
const spots = STAGES[room].spots.filter((s) => s.area === STAGES[room].spots[0].area).map((s) => s.id);
const make = (things, more = {}) => clean({ v: 1, room, title: "T", things, ...more }).mission;
const say = (m) => check(m).stops.map((s) => s.say).join("\n");
const code = (id, i, clue, more = {}) => ({ id, spot: spots[i], title: id.toUpperCase(), text: "ok", lock: { kind: "code", ask: "?", answer: "123" }, clue, ...more });

test("answers forgive typing, never arithmetic", () => {
  const word = (answers, given) => isRight({ kind: "word", answers }, given);
  for (const [a, b] of [["The Great Gatsby", "great gatsby"], ["café", "CAFE"], ["Rock & Roll", "rock and roll"], ["don't", "don’t"], ["1,000", "1000"], ["0.5", ".5"], ["-5", "− 5"], ["½", "1/2"], ["1 1/2", "1½"], ["x²", "x^2"], ["<", " < "], ["привет", "Привет"], ["New  York", "newyork"]]) assert.ok(word([a], b), a + " = " + b);
  for (const [a, b] of [["-5", "5"], ["5", "-5"], ["1.5", "15"], ["3/4", "34"], ["1 1/2", "11/2"], ["<", ">"], ["cat", ""], ["cat", "cats"], ["1000", "1,00"], ["-0.5", "0.5"]]) assert.ok(!word([a], b), a + " isn't " + b);
  assert.ok(word(["COVID-19"], "covid 19") && word(["1939-1945"], "1939–1945") && word(["The"], "the"));
  assert.equal(plain("  "), "");
  assert.ok(isRight({ kind: "code", answer: "0420" }, "0420") && !isRight({ kind: "code", answer: "0420" }, "420") && !isRight({ kind: "code", answer: "" }, ""));
  for (const w of ["Up, up, left", "UUL", "↑↑←", ["up", "U", "west"]]) assert.equal(arrowsOf(w), "UUL", String(w));
});
test("nothing in a mission from outside is trusted", () => {
  for (const bad of [null, [], "x", 4, {}, { room: "index.html" }, { room: "__proto__" }, { room: "constructor" }]) assert.equal(clean(bad).mission, null);
  const { mission, notes } = clean({
    room, title: "T".repeat(500), intro: 7, minutes: "9999", things: [
      null, 5,
      { id: "a", spot: "nowhere" }, { id: "b", spot: spots[0], text: "<img src=x onerror=alert(1)>", pic: "javascript:alert(1)", lock: { kind: "constructor" }, evil: 1 },
      { id: "c", spot: spots[0] }, { id: "b", spot: spots[1], clue: ["b", "gone", 4], after: "gone" }, { at: { p: [1, 2], n: [0, 1, 0] } },
      { at: { p: [1, 2, NaN], n: [0, 1, 0] } }, { at: { p: [1, 0.8, 1], n: [0, 1, 0], look: "toString" }, end: true }, { spot: spots[2], end: true },
    ],
  });
  assert.equal(mission.title.length, LIMITS.title);
  assert.equal(mission.minutes, 180);
  assert.equal(mission.things.length, 4);
  assert.equal(new Set(mission.things.map((t) => t.id)).size, 4);
  assert.ok(!mission.things[0].pic && !mission.things[0].lock && !("evil" in mission.things[0]));
  assert.equal(mission.things[2].at.look, "note");
  assert.equal(mission.things.filter((t) => t.end).length, 1);
  assert.equal(notes.length, 5);
  assert.deepEqual(clean(mission).mission, mission, "cleaning twice changes nothing");
  assert.equal(clean({ room, things: Array.from({ length: 90 }, () => ({ at: { p: [0, 1, 0], n: [0, 1, 0] } })) }).mission.things.length, LIMITS.things);
});
test("the right option keeps its words when an empty one goes", () => {
  const q = (o, c) => clean({ room, things: [{ spot: spots[0], lock: { kind: "choice", questions: [{ q: "?", o, c }] } }] }).mission.things[0].lock.questions[0];
  assert.deepEqual(q(["", "a", "b"], 2), { q: "?", o: ["a", "b"], c: 1 });
  assert.equal(q(["", "a", "b"], 0).c, -1);
  for (const c of [null, undefined, "", 7, -1, "x"]) assert.equal(q(["a", "b"], c).c, -1, String(c));
});
test("a mission nobody could finish is stopped, and the cause is named", () => {
  assert.match(say(make([code("a", 0, ["b"], { end: true }), code("b", 1, ["a"])])), /can’t open “A”|can’t open “B”/);
  assert.match(say(make([code("a", 0, [])])), /finishes the mission/);
  assert.match(say(make([])), /Add a clue/);
  assert.match(say(make([{ id: "a", spot: spots[0], title: "A", end: true, lock: { kind: "item", needs: ["b"] } }, { id: "b", spot: spots[1], title: "B", text: "x" }])), /must give an item/);
  const lock = (l) => say(make([{ id: "a", spot: spots[0], title: "A", end: true, lock: l }]));
  for (const l of [{ kind: "code", answer: "1" }, { kind: "word" }, { kind: "choice" }, { kind: "choice", questions: [{ q: "?", o: ["a", "b"] }] }, { kind: "order", items: ["a", "b"] }, { kind: "order", items: ["a", "b", "a"] }, { kind: "match", pairs: [["a", "b"], ["c", "d"], ["e", "b"]] }, { kind: "arrows", answer: "U" }, { kind: "item" }]) assert.ok(lock(l), JSON.stringify(l));
  assert.equal(say(make([{ id: "c", spot: spots[1], text: "123" }, code("a", 0, ["c"], { end: true })])), "");
});
test("the last lock can wait for everything else", () => {
  const m = make([{ id: "n", spot: spots[2], text: "x" }, code("b", 1, []), code("a", 0, [], { end: true, all: true })]);
  assert.deepEqual(check(m).stops, []);
  assert.equal(neededFor(m).size, 3);
  assert.deepEqual(solve(m).order.at(-1).id, "a");
  delete m.things[2].all;
  assert.deepEqual(check(m).notes.find((n) => n.extra).extra, ["n", "b"]);
  // What only turns up after the last lock can't hold it shut.
  const late = make([{ id: "n", spot: spots[2], text: "x", after: "a" }, code("a", 0, [], { end: true, all: true })]);
  assert.deepEqual(check(late).stops, []);
});
test("a spelling slip is not a wrong answer, and a number is never close", () => {
  const near = (a, b) => nearly({ kind: "word", answers: [a] }, b);
  for (const [a, b] of [["phishing", "phising"], ["pentagon", "pentagin"], ["evaporation", "evaportion"], ["thier", "their"]]) assert.ok(near(a, b), a + " ~ " + b);
  for (const [a, b] of [["bias", "bits"], ["1234567", "1234568"], ["mitosis", "meiosis"], ["primary", "secondary"], ["hexagon", "heptagon"], ["exothermic", "endothermic"], ["hypertonic", "hypotonic"], ["effect", ""]]) assert.ok(!near(a, b), a + " !~ " + b);
});
test("what a tool wrote differently is understood, and what was changed is told", () => {
  const read = (things) => readDraft(JSON.stringify({ title: "T", things }), room);
  const a = read([{ id: "x1", spot: spots[0], title: "Water cycle", text: "x" }, { id: "x2", spot: spots[1], title: "W", end: true, clue: ["Water cycle"], lock: { kind: "word", answers: "evaporation" } }]).mission;
  assert.deepEqual([a.things[1].lock.answers, a.things[1].clue], [["evaporation"], ["x1"]]);
  const right = (c) => read([{ id: "q", spot: spots[0], end: true, lock: { kind: "choice", questions: [{ q: "?", o: ["red", "blue", "7"], c }] } }]).mission.things[0].lock.questions[0].c;
  assert.deepEqual([right("B"), right("b)"), right("blue"), right(1), right("1"), right("purple")], [1, 1, 1, 1, 1, -1]);
  for (const answer of ["3.5", "72F", "1234567890"]) assert.match(read([{ id: "x", spot: spots[0], end: true, lock: { kind: "code", answer } }]).notes.join(), /was changed to/);
  assert.match(read([{ id: "x", spot: spots[0], end: true, lock: { kind: "order", items: [..."abcdefghij"] } }]).notes.join(), /first 8/);
  assert.equal(readDraft('{"title":"T","things":[{"id":"a","spot":"' + spots[0] + '","text":"line one\nline two"}]}', room).mission.things[0].text, "line one\nline two");
  assert.match(readDraft('{"title":"T","things":[{"id":"a","spot":"x","text":"cut of', room).notes[0], /stops partway/);
});
test("a thing in a locked place waits for its door", () => {
  let doors = 0;
  for (const [page, stage] of Object.entries(STAGES)) for (const spot of stage.spots) {
    const m = clean({ room: page, title: "T", things: [{ id: "x", spot: spot.id, text: "x", end: true }, ...stage.spots.filter((s) => s.id !== spot.id).slice(0, 59).map((s, i) => ({ id: "k" + i, spot: s.id, text: "x" }))] }).mission;
    const r = solve(m);
    assert.equal(r.stuck.length, 0, page + " " + spot.id);
    doors += neededFor(m).size > 1;
  }
  assert.ok(doors > 10, "some places are behind doors");
});
test("the ready-made missions can be finished, by the hints alone", async () => {
  assert.deepEqual(SAMPLES.map((s) => s.mission.room).sort(), Object.keys(STAGES).sort());
  for (const { mission: raw } of SAMPLES) {
    const { mission, notes } = clean(raw);
    assert.deepEqual(notes, [], raw.title);
    const found = check(mission);
    assert.deepEqual(found.stops, [], raw.title);
    assert.deepEqual(found.notes, [], raw.title);
    const open = new Set();
    for (let t; (t = nextUp(mission, open)); open.add(t.id)) {
      const hints = hintsFor(mission, t);
      assert.ok(hints.length && hints.every((h) => h && !/undefined|\[object/.test(h)), raw.title + ": " + hints);
    }
    assert.equal(open.size, mission.things.length);
    for (const q of questionsOf(mission)) assert.ok(q.o[q.c], q.q);
    const link = await pack(mission);
    assert.ok(link.length < 8000, raw.title + " link is " + link.length);
    assert.deepEqual(clean(await unpackLink(link)).mission, mission);
    assert.deepEqual(await readAny("https://example.org/play.html#m=" + link), mission);
    assert.deepEqual(await readAny(JSON.stringify(slim(mission))), mission);
    for (const n of [2, 3, 4]) {
      const deal = [...dealt(mission, n).values()];
      const each = Array.from({ length: n }, (_, i) => deal.filter((d) => d === i + 1).length);
      assert.ok(Math.max(...each) - Math.min(...each) <= 1 && Math.min(...each) > 0, raw.title + " " + each);
    }
  }
  for (const junk of ["", "hello", "#m=abc", "{", "[]", "https://x/play.html#m="]) assert.equal(await readAny(junk), null, junk);
});
test("a quiz of any length fills any room, with every question in it", () => {
  for (const page of Object.keys(STAGES)) for (let n = QUIZ_MIN; n <= QUIZ_MAX; n++) {
    const questions = Array.from({ length: n }, (_, i) => ({ q: "Q" + i, o: ["a" + i, "b", "c"], c: i % 3 }));
    const m = clean(fromQuiz(page, { title: "Quiz", questions })).mission;
    const r = check(m);
    assert.deepEqual([r.stops, r.notes], [[], []], page + " " + n);
    assert.deepEqual(questionsOf(m).filter((q) => /^Q\d/.test(q.q)).map((q) => q.q).sort(), questions.map((q) => q.q).sort(), page + " " + n);
  }
});
test("an AI answer is read with words round it, and nonsense is refused", () => {
  for (const { mission } of SAMPLES) {
    const { mission: back } = readDraft("Here is your mission:\n```json\n" + JSON.stringify(mission, null, 2) + "\n```\nEnjoy!", mission.room);
    assert.equal(back.things.length, mission.things.length, mission.title);
    const prompt = aiPrompt(mission.room, { topic: "fractions" });
    assert.ok(prompt.includes("fractions") && STAGES[mission.room].spots.every((s) => prompt.includes(s.id)), "the prompt names every place");
  }
  for (const junk of ["", "Sorry, I can't.", "{ \"title\": ", "[]"]) assert.ok(!readDraft(junk, room).mission?.things?.length, junk);
});
test("every place has somewhere to stand", () => {
  for (const [page, stage] of Object.entries(STAGES)) for (const s of stage.spots) assert.ok(SEATS[page]?.[s.id] ?? SEATS[s.id], page + " " + s.id);
  assert.ok(thingOf(make([code("a", 0, [])]), "a"));
});
