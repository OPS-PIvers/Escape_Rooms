// Teacher questions for the Night Shift. A lesson file adds Ada's cipher
// slips to the big locks. Each slip carries one of the teacher's questions,
// and every answer is printed beside a figure. The right answer's figure is
// the one to set on the lock's ward. Everything here is plain data so it can
// be saved with the game and tested without a browser.

// The locks that carry a ward, in the order a player reaches them.
export const locks = ["clock", "door", "safe", "trunk", "gate", "signal"];
export const lockNames = {
  clock: "Longcase clock",
  door: "Office door",
  safe: "Sterling safe",
  trunk: "Dispatch case",
  gate: "Quay door",
  signal: "Signal bell",
  launch: "The launch",
};
export const modes = ["layered", "quick"];
export const minimumQuestions = 4;
// Twice as many questions as locks means no question has to repeat.
export const recommendedQuestions = locks.length * 2;
const minuteChoices = [30, 45, 60, 75, 90];

const text = (value, max) =>
  typeof value === "string" || typeof value === "number"
    ? String(value).replace(/\s+/g, " ").trim().slice(0, max)
    : "";
// Accept the builder's short keys and the long ones a teacher might write.
function cleanQuestion(raw) {
  if (!raw || typeof raw !== "object") return null;
  const question = text(raw.q ?? raw.question, 400);
  const list = raw.o ?? raw.options;
  // Two options make a true or false question. Four is the most a card holds.
  const options = (Array.isArray(list) ? list : []).slice(0, 4).map((o) => text(o, 160));
  const answer = Number(raw.c ?? raw.answer);
  if (!question || options.length < 2 || options.some((o) => !o)) return null;
  if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) return null;
  const why = text(raw.w ?? raw.why ?? raw.explanation, 400);
  return { t: text(raw.t ?? raw.topic, 60), q: question, o: options, c: answer, ...(why ? { w: why } : {}) };
}
// Where a score is submitted: the teacher's own Google Form, from its
// pre-filled link with CODE typed where the score code goes. Anything else is
// ignored, so a made-up lesson link can't send students to another site.
export function cleanForm(value) {
  try {
    const url = new URL(String(value).trim());
    if (url.protocol !== "https:" || url.hostname !== "docs.google.com" || !/^\/(a\/[^/]+\/)?forms\/.+\/viewform$/.test(url.pathname)) return "";
    const spot = [...url.searchParams].filter(([key, v]) => /^entry\.\d+$/.test(key) && v.trim().toUpperCase() === "CODE");
    return spot.length === 1 ? url.href : "";
  } catch {
    return "";
  }
}
export function formLink(form, code) {
  const url = new URL(form);
  for (const [key, v] of [...url.searchParams]) if (/^entry\.\d+$/.test(key) && v.trim().toUpperCase() === "CODE") url.searchParams.set(key, code);
  return url.href;
}
// Returns null when there is no lesson, or the teacher chose the story alone.
export function readLesson(data) {
  if (!data) return null;
  const list = Array.isArray(data) ? data : data.questions;
  const config = (!Array.isArray(data) && data.config) || {};
  if (config.mode === "story") return null;
  const questions = (Array.isArray(list) ? list : [])
    .map(cleanQuestion)
    .filter(Boolean);
  if (questions.length < minimumQuestions) return null;
  const mode = modes.includes(config.mode) ? config.mode : "layered";
  const minutes = minuteChoices.includes(Number(config.minutes))
    ? Number(config.minutes)
    : mode === "quick"
      ? 45
      : 60;
  const form = cleanForm(config.form);
  return { mode, minutes, title: text(config.title, 80), questions, ...(form ? { form } : {}) };
}
// Lessons keep their own save, so a class file never resumes a home game.
export function lessonKey(lesson, prefix = "night-shift-lesson-") {
  let h = 2166136261;
  // An explanation added later doesn't start a student's game again.
  const source = lesson.mode + JSON.stringify(lesson.questions.map(({ t, q, o, c }) => ({ t, q, o, c })));
  for (let i = 0; i < source.length; i++)
    h = Math.imul(h ^ source.charCodeAt(i), 16777619);
  return prefix + (h >>> 0).toString(36);
}

// A small deterministic generator whose state is saved with the quiz.
function draw(quiz, max) {
  quiz.n = (Math.imul(1664525, quiz.n) + 1013904223) >>> 0;
  return Math.floor((quiz.n / 4294967296) * max);
}
function shuffled(quiz, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = draw(quiz, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
// final: the last stop, where every missed question must be put right.
export function newQuiz(seed, lesson, final = "launch") {
  const quiz = {
    final,
    n: (seed ^ 0x9e3779b9) >>> 0,
    cursor: 0,
    cards: {},
    solved: {},
    missed: [],
    results: {},
    lastMissed: {},
    wrongAt: {},
    streak: 0,
    heat: 0,
    flags: 0,
    struck: 0,
    until: 0,
    readFirst: false,
  };
  quiz.order = shuffled(
    quiz,
    lesson.questions.map((_, i) => i),
  );
  return quiz;
}
// Pick the question for a lock. A question missed elsewhere comes back
// first, then fresh ones in this player's order, then repeats once the
// pool runs dry. A lock never gets the question that was just missed there.
function pick(quiz, lock) {
  const busy = new Set(Object.values(quiz.cards).map((card) => card.q));
  const avoid = quiz.lastMissed[lock];
  // The last stop (Night Shift's launch) takes back its own misses too.
  const last = lock === (quiz.final || "launch");
  const back = quiz.missed.find(
    (m) =>
      (m.lock !== lock || last) &&
      !busy.has(m.q) &&
      m.q !== avoid &&
      !quiz.results[m.q]?.right,
  );
  if (back) return back.q;
  const n = quiz.order.length;
  const open = (q, allowRight) =>
    !busy.has(q) &&
    (q !== avoid || n <= busy.size + 1) &&
    (allowRight || !quiz.results[q]?.right);
  for (const allowRight of [false, true])
    for (let step = 0; step < n; step++) {
      const q = quiz.order[(quiz.cursor + step) % n];
      if (open(q, allowRight)) {
        quiz.cursor = (quiz.cursor + step + 1) % n;
        return q;
      }
    }
  return quiz.order[quiz.cursor];
}
// The slip currently pinned to a lock. Answer order and figures are drawn
// fresh every time a slip is written, so neither can be memorised.
export function card(quiz, lock, lesson) {
  if (quiz.cards[lock]) return quiz.cards[lock];
  const q = pick(quiz, lock);
  const choices = (lesson?.questions[q].o ?? [0, 0, 0, 0]).map((_, i) => i);
  const figures = shuffled(quiz, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, choices.length);
  quiz.cards[lock] = {
    q,
    order: shuffled(quiz, choices),
    figures,
    struck: [],
    shown: 0,
  };
  return quiz.cards[lock];
}
// Put another question on a slip that hasn't been read yet.
export function redeal(quiz, lock, lesson, q) {
  const slip = card(quiz, lock, lesson);
  slip.q = q;
  if (slip.order.length === lesson.questions[q].o.length) return;
  slip.order = shuffled(quiz, lesson.questions[q].o.map((_, i) => i));
  slip.figures = shuffled(quiz, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, slip.order.length);
}
// Hints cross out wrong answers until one wrong answer is left.
export const canStrike = (answers) => answers.filter((a) => a.struck).length < answers.length - 2;
// What the slip reads, in display order.
export function view(quiz, lesson, lock) {
  const slip = card(quiz, lock, lesson);
  const question = lesson.questions[slip.q];
  return {
    topic: question.t,
    question: question.q,
    answers: slip.order.map((option, i) => ({
      figure: slip.figures[i],
      text: question.o[option],
      struck: slip.struck.includes(option),
    })),
  };
}
// The answers become visible. Rushed answers are timed from here.
export function reveal(quiz, lock, now) {
  const slip = quiz.cards[lock];
  if (!slip) return;
  if (!slip.shown) slip.shown = now;
  quiz.readFirst = false;
}
export const readDelay = 3000;
const rushed = 3000;
export function answer(quiz, lesson, lock, figure, now) {
  const slip = card(quiz, lock, lesson);
  const position = slip.figures.indexOf(figure);
  const chosen = position < 0 ? -1 : slip.order[position];
  const correct = chosen === lesson.questions[slip.q].c;
  const result = (quiz.results[slip.q] ||= { tries: 0, right: false, first: null });
  result.tries++;
  if (result.first === null) result.first = correct;
  if (correct) {
    result.right = true;
    quiz.solved[lock] = figure;
    quiz.streak = 0;
    quiz.heat = 0;
    quiz.wrongAt[lock] = 0;
    delete quiz.lastMissed[lock];
    quiz.missed = quiz.missed.filter((m) => m.q !== slip.q);
    delete quiz.cards[lock];
    return { correct: true, penalty: 0, pause: 0, flagged: false };
  }
  quiz.streak++;
  quiz.wrongAt[lock] = (quiz.wrongAt[lock] || 0) + 1;
  const quick = slip.shown > 0 && now - slip.shown < rushed;
  const flagged = quick || quiz.wrongAt[lock] >= 2;
  let pause = 0;
  if (flagged) {
    quiz.flags++;
    quiz.heat = Math.min(3, quiz.heat + 1);
    pause = 10000 * quiz.heat;
    quiz.until = now + pause;
    quiz.readFirst = true;
  }
  if (!quiz.missed.some((m) => m.q === slip.q)) quiz.missed.push({ q: slip.q, lock });
  quiz.lastMissed[lock] = slip.q;
  delete quiz.cards[lock];
  return {
    correct: false,
    // The teacher's explanation, to read before the next question.
    missed: lesson.questions[slip.q],
    // Each wrong answer in a row brings dawn closer: one, two, then three minutes.
    penalty: 60 * Math.min(3, quiz.streak),
    pause,
    flagged,
  };
}
// A hint crosses out one wrong answer. At most two can go.
export function strike(quiz, lesson, lock) {
  const slip = card(quiz, lock, lesson);
  const right = lesson.questions[slip.q].c;
  const wrong = lesson.questions[slip.q].o.map((_, i) => i).filter(
    (option) => option !== right && !slip.struck.includes(option),
  );
  if (wrong.length <= 1) return -1;
  const option = wrong[draw(quiz, wrong.length)];
  slip.struck.push(option);
  quiz.struck++;
  return option;
}
// Slips left on locks the player never finished are taken down at the end.
export function clearOthers(quiz, keep) {
  for (const lock of Object.keys(quiz.cards))
    if (lock !== keep) delete quiz.cards[lock];
}
// Questions missed somewhere and not yet answered correctly.
export function outstanding(quiz) {
  return quiz.missed.filter((m) => !quiz.results[m.q]?.right).length;
}
export function report(quiz, lesson) {
  const asked = Object.keys(quiz.results).map(Number);
  return {
    assigned: lesson.questions.length,
    asked: asked.length,
    firstTry: asked.filter((q) => quiz.results[q].first).length,
    missed: asked
      .filter((q) => !quiz.results[q].first)
      .map((q) => ({
        question: lesson.questions[q].q,
        answer: lesson.questions[q].o[lesson.questions[q].c],
        ...(lesson.questions[q].w ? { why: lesson.questions[q].w } : {}),
        tries: quiz.results[q].tries,
        right: quiz.results[q].right,
      })),
    flags: quiz.flags,
    struck: quiz.struck,
  };
}
// Short links carry the lesson as ?data=. Long ones carry it as #data=, which
// the browser never sends to the server, so its length limit doesn't apply.
export function linkedData(win = globalThis) {
  const { search = "", hash = "" } = win.location ?? {};
  return new URLSearchParams(search).get("data") || new URLSearchParams(hash.replace(/^#/, "")).get("data");
}
// Pasting another long link into the same tab changes only the hash, and a
// browser doesn't reload for that.
globalThis.addEventListener?.("hashchange", (e) => {
  const data = (url) => linkedData({ location: new URL(url) });
  if (data(e.oldURL) !== data(e.newURL)) globalThis.location.reload();
});
// The lesson can arrive in the page (a downloaded file) or in the link.
export function findLesson(win = globalThis) {
  try {
    if (win.CUSTOM_GAME_DATA) return readLesson(win.CUSTOM_GAME_DATA);
    const encoded = linkedData(win);
    if (!encoded) return null;
    const bytes = Uint8Array.from(atob(encoded), (ch) => ch.charCodeAt(0));
    return readLesson(JSON.parse(new TextDecoder().decode(bytes)));
  } catch (error) {
    console.error("Lesson data could not be read.", error);
    return null;
  }
}
