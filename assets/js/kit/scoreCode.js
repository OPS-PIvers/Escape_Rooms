// The score code a student hands in, in every room. It holds the score, one
// answer for each question, the ending, the time and the hints. It holds
// nothing about who played, and nothing is sent anywhere: the student gives
// the code to the teacher, and the teacher pastes the class's codes into the
// mission builder (assets/js/builder/results.js).
//
//   7KQ4-M2XP-9D3F      a dash after every four characters
//
//   bits, first to last: check 10 · room 3 · ending 5 · hints 3 · rushed 3 ·
//   minutes 6 (in twos) · question set 8 · questions 8 · then 2 for each
//   question: 0 not tried, 1 right first time, 2 put right later, 3 wrong
//
// The check catches a mistyped or made-up code (one in 1,024 slips through).
import { formLink } from "../archiveQuiz.js";
const DIGITS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford's base 32
const HEAD = [3, 5, 3, 3, 6, 8, 8];
const UNFINISHED = 31;
export const NOT_TRIED = 0,
  FIRST_TIME = 1,
  PUT_RIGHT = 2,
  WRONG = 3;

// Add new rooms and endings at the end: a code stores their places here.
export const ROOMS = [
  { page: "archive.html", name: "Night Shift", endings: ["All hands", "On the record", "The last copy", "Empty hands", "On the wire", "Caught with it", "Dawn"] },
  { page: "lesson.html", name: "The Last Lesson", endings: ["Friends Whatever Happens", "The Whole Truth", "Sealed for June", "Ashes", "Down in the Dark", "First Light", "The First Reader", "Page One", "In Their Own Voices", "The First Loan", "The Carbon Copy"] },
  { page: "media.html", name: "The Ghost Print Job", endings: ["Twenty Years Late", "Case Closed", "Wrong Number", "The Bell", "For Kay Only", "Both Sides Now", "Dead Air", "The Weather Instead", "Two Signatures", "Roll Credits", "Two O’Clock", "Both Mics Live", "Your Move", "Return to Sender"] },
  { page: "science_lab.html", name: "Afterlight", endings: ["The long tow", "A private light", "The wrong name", "A flaw in the pour", "Point down", "On the public record", "Both sides of the tape", "The winter mooring", "A watch of two", "Not proven"] },
  { page: "second_copy.html", name: "The Second Copy", endings: ["The Second Copy", "Half the Story", "It Put Itself Away", "Escorted", "Wrong Copy", "Left on the Cart", "The Alarm", "Closing Time"] },
  { page: "play.html", name: "Room Maker", endings: ["Finished"] },
];

const hash = (list) => {
  let h = 2166136261;
  for (const v of list) h = Math.imul(h ^ v, 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
};
const push = (bits, value, size) => {
  for (let i = size - 1; i >= 0; i--) bits.push((value >>> i) & 1);
};
const take = (bits, at, size) => bits.slice(at, at + size).reduce((n, b) => n * 2 + b, 0);
// Hides the answers behind the check, so near scores don't look alike.
const veil = (bits, check) => bits.map((b, i) => b ^ (hash([check, i, 0x5ec0]) & 1));
const limit = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));

// Eight bits that name a set of questions, so a teacher sees which lesson a
// code came from.
export const setMark = (questions) => hash([...JSON.stringify(questions.map((q) => [q.q, q.o, q.c]))].map((ch) => ch.codePointAt(0))) & 255;

// room: a page name. ending: its title, or nothing while the game is still on.
export function scoreCode({ room, lesson, quiz, ending = null, hints = 0, seconds = 0 }) {
  const at = ROOMS.findIndex((r) => r.page === room);
  const place = ending ? ROOMS[at].endings.indexOf(ending) : -1;
  const questions = lesson.questions.slice(0, 255);
  const bits = [];
  const head = [at, place < 0 ? UNFINISHED : place, limit(hints, 7), limit(quiz.flags, 7), limit(seconds / 120, 63), setMark(lesson.questions), questions.length];
  head.forEach((v, i) => push(bits, v, HEAD[i]));
  questions.forEach((_, i) => {
    const r = quiz.results[i];
    push(bits, !r ? NOT_TRIED : r.first ? FIRST_TIME : r.right ? PUT_RIGHT : WRONG, 2);
  });
  while ((bits.length + 10) % 5) bits.push(0);
  const check = hash(bits) & 1023;
  const all = [];
  push(all, check, 10);
  all.push(...veil(bits, check));
  let out = "";
  for (let i = 0; i < all.length; i += 5) out += DIGITS[take(all, i, 5)];
  return out.match(/.{1,4}/g).join("-");
}
export function readScoreCode(text) {
  const clean = String(text)
    .toUpperCase()
    .replace(/[\s\u2010-\u2015-]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
  if (clean.length < 10) return null;
  const all = [];
  for (const ch of clean) {
    const v = DIGITS.indexOf(ch);
    if (v < 0) return null;
    push(all, v, 5);
  }
  const check = take(all, 0, 10);
  const bits = veil(all.slice(10), check);
  if ((hash(bits) & 1023) !== check) return null;
  let at = 0;
  const [room, ending, hints, rushed, minutes, set, count] = HEAD.map((size) => take(bits, (at += size) - size, size));
  if (!ROOMS[room] || Math.ceil((at + count * 2) / 5) * 5 !== bits.length) return null;
  const answers = Array.from({ length: count }, (_, i) => take(bits, at + i * 2, 2));
  const tally = (v) => answers.filter((a) => a === v).length;
  return {
    room: ROOMS[room].page,
    finished: ending !== UNFINISHED,
    ending: ROOMS[room].endings[ending] ?? "",
    hints,
    rushed,
    minutes: minutes * 2,
    set,
    answers,
    asked: count - tally(NOT_TRIED),
    right: tally(FIRST_TIME),
    fixed: tally(PUT_RIGHT),
    wrong: tally(WRONG),
  };
}
// The code on a page. The Copy button works wherever this HTML is put.
// form: the teacher's own form, where the Submit button puts the code.
export function scorePanel(code, finished = true, form = "") {
  const { right, asked } = readScoreCode(code);
  return (
    '<section class="finish-code">' +
    (finished ? "<h3>Score code</h3>" : "<p>" + (asked ? right + " of " + asked + " right first time so far." : "No questions answered yet.") + "</p>") +
    '<p class="code" data-silent>' +
    code +
    '</p><button type="button" data-copy-code="' +
    code +
    '">Copy</button>' +
    (form
      ? '<a class="submit-score" target="_blank" rel="noopener" href="' + formLink(form, code).replace(/&/g, "&amp;").replace(/"/g, "&quot;") + '">Submit score</a><p>' + (finished ? "" : "Submit your score here if class ends early. ") + "Your teacher’s form opens with this code filled in. Select Submit on the form to finish.</p>"
      : "<p>" + (finished ? "Give this code to your teacher." : "Give this code to your teacher if class ends early.") + " Write your name beside it.</p>") +
    "</section>"
  );
}
async function copy(button) {
  try {
    await navigator.clipboard.writeText(button.dataset.copyCode);
    return true;
  } catch {}
  // A file opened from a folder has no clipboard of its own. Select the code
  // on the page, so the keyboard can copy it if this can't.
  try {
    getSelection().selectAllChildren(button.parentElement.querySelector(".code"));
    return document.execCommand("copy");
  } catch {
    return false;
  }
}
globalThis.document?.addEventListener("click", async (e) => {
  const button = e.target.closest?.("[data-copy-code]");
  if (!button) return;
  button.textContent = (await copy(button)) ? "Copied" : "Press Ctrl+C to copy";
  setTimeout(() => (button.textContent = "Copy"), 2400);
});
