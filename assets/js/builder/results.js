// Class results in the mission builder: a teacher pastes the score codes a
// class handed in and sees which questions went wrong, then each student.
// Everything is worked out on this page. Nothing is sent or saved.
import { ROOMS, readScoreCode, setMark, FIRST_TIME, NOT_TRIED, PUT_RIGHT, WRONG } from "../kit/scoreCode.js";
import { readLesson } from "../archiveQuiz.js";

// One student to a line, with a name before or after the code, as it comes
// out of a spreadsheet, a class stream or a form.
export function readList(text) {
  return String(text)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      // The longest run of words that reads as a code.
      const words = [...line.matchAll(/[^\s,;:|]+/g)];
      for (let size = words.length; size > 0; size--)
        for (let i = 0; i + size <= words.length; i++) {
          const found = readScoreCode(words.slice(i, i + size).map(([w]) => w).join(""));
          if (!found) continue;
          const last = words[i + size - 1];
          const rest = [line.slice(0, words[i].index), line.slice(last.index + last[0].length)];
          // A form's response sheet starts each row with the date and time.
          rest[0] = rest[0].replace(/^"?\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4},?\s+\d{1,2}:\d{2}(:\d{2})?(\s*[AP]\.?M\.?)?/i, "");
          return { name: rest.map((t) => t.replace(/^[\s,;:|"]+|[\s,;:|"]+$/g, "").replace(/\s*\t\s*/g, " ")).filter(Boolean).join(" "), line, ...found };
        }
      return { name: line, line, answers: null };
    });
}
// The same line pasted twice counts once, and a sheet's heading isn't a student.
export function readClass(text) {
  const seen = new Set();
  return readList(text).filter((r, i) => {
    const key = r.answers ? r.name + "\n" + [r.room, r.set, r.ending, r.minutes, r.hints, r.rushed, r.answers] : r.line;
    if (seen.has(key) || (!i && !r.answers && /\b(code|name|student|timestamp)s?\b/i.test(r.line))) return false;
    return seen.add(key);
  });
}
export const lessonOf = (questions) => readLesson({ questions })?.questions ?? [];

// The questions the class got wrong most, first. Untried ones come last.
export function byQuestion(rows, questions) {
  const count = (i, v) => rows.filter((r) => r.answers[i] === v).length;
  return questions
    .map((question, i) => {
      const right = count(i, FIRST_TIME),
        fixed = count(i, PUT_RIGHT),
        wrong = count(i, WRONG);
      return { i, question, right, fixed, wrong, tried: right + fixed + wrong };
    })
    .sort((a, b) => !a.tried - !b.tried || (a.tried && b.tried ? a.right / a.tried - b.right / b.tried : 0) || b.tried - a.tried || a.i - b.i);
}
const cell = (v) => {
  let t = String(v);
  // A spreadsheet runs a cell that starts like a formula.
  if (/^[=+\-@\t]/.test(t)) t = "'" + t;
  return /[",\n]/.test(t) ? '"' + t.replaceAll('"', '""') + '"' : t;
};
const WORDS = { [NOT_TRIED]: "", [FIRST_TIME]: "Right first time", [PUT_RIGHT]: "Corrected", [WRONG]: "Wrong" };
export function toCSV(rows, questions) {
  const head = ["Student", "Right first time", "Questions tried", "Corrected", "Still wrong", "Finished", "Ending", "Minutes", "Hints", ...questions.map((q) => q.q)];
  return [head, ...rows.map((r) => [r.name, r.right, r.asked, r.fixed, r.wrong, r.finished ? "Yes" : "No", r.ending, r.minutes, r.hints, ...r.answers.map((a) => WORDS[a])])].map((line) => line.map(cell).join(",")).join("\r\n");
}

const make = (tag, text, className) => {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
};
const many = (n, one, more = one + "s") => n + " " + (n === 1 ? one : more);
const more = (n, top) => (n >= top ? top + " or more" : String(n));
function table(heads, rows, caption) {
  const t = make("table", undefined, "results");
  t.append(make("caption", caption));
  const line = (cells, tag) => {
    const tr = make("tr");
    for (const c of cells) {
      const td = make(tag);
      td.append(c instanceof Node ? c : document.createTextNode(c));
      tr.append(td);
    }
    return tr;
  };
  const head = make("thead"),
    body = make("tbody");
  head.append(line(heads, "th"));
  body.append(...rows.map((r) => line(r, "td")));
  t.append(head, body);
  return t;
}
function bar(right, tried) {
  const box = make("span", undefined, "score-bar");
  const fill = make("i");
  fill.style.width = (100 * right) / tried + "%";
  box.append(fill);
  const all = make("span");
  all.append(box, " " + right + " of " + tried);
  return all;
}

// room: the page being built for. questions(): the builder's list now.
// shared(): the sets of questions it went out with, before any later edits.
// others(): saved missions, to name the one a code belongs to. spare: the
// room's own questions, used when the teacher hasn't written any. read: turns
// a stored set into the list the codes were made from.
export function results({ place, room, questions, shared = () => [], others = () => [], open = () => {}, spare = [], read = lessonOf, from = "under Saved missions" }) {
  const panel = make("div", undefined, "card");
  panel.id = "classResults";
  panel.innerHTML =
    '<h2>Class results</h2><p>Paste your class’s score codes, one student to a line. Names are fine. Rows copied from a Google Forms response sheet work too. Nothing leaves this page.</p>' +
    '<textarea id="codeList" rows="5" aria-label="Score codes" spellcheck="false" placeholder="Lopez, Ana  7KQ4-M2XP-9D3F-2A"></textarea>' +
    '<div class="actions"><button type="button" class="btn btn-primary" id="codeRead">Show results</button></div><div id="codeOut"></div>';
  place.append(panel);
  const out = panel.querySelector("#codeOut");
  const box = panel.querySelector("#codeList");
  // The codes stay in the box when another mission opens or the page reloads.
  // They leave with the tab.
  const KEPT = "escape-rooms-codes";
  const keep = (value) => {
    try {
      value === undefined ? (box.value = sessionStorage.getItem(KEPT) || "") : sessionStorage.setItem(KEPT, value);
    } catch {}
  };
  box.oninput = () => keep(box.value);
  const show = () => {
    out.textContent = "";
    const list = readClass(box.value);
    if (!list.length) return void out.append(make("p", "Paste at least one score code.", "note warn"));
    const bad = list.filter((r) => !r.answers);
    if (bad.length) {
      const note = make("div", undefined, "note bad");
      note.append(make("strong", bad.length === 1 ? "We can’t read this code. Check it for a typing mistake." : "We can’t read these codes. Check them for typing mistakes."));
      const ul = make("ul");
      ul.append(...bad.map((r) => make("li", r.line)));
      note.append(ul);
      out.append(note);
    }
    // Each set of questions gets results of its own.
    const names = list.map((r) => r.answers && r.name).filter(Boolean);
    const twice = [...new Set(names.filter((n, i) => names.indexOf(n) !== i))];
    if (twice.length) out.append(make("p", (twice.length === 1 ? "This student has" : "These students have") + " more than one code: " + twice.join("; ") + ". Each code counts below.", "note warn"));
    const known = [{ title: "", list: read(questions()), here: true }, { title: "The museum’s questions", list: spare, here: true }, ...shared().map((q) => ({ title: "", list: read(q), here: true })), ...others().flatMap((m) => [m.questions, ...(m.shared || [])].map((q) => ({ id: m.id, room: m.room, title: m.title || "Untitled mission", list: read(q) })))].filter((k) => k.list.length);
    const groups = new Map();
    for (const r of list.filter((r) => r.answers)) {
      const key = r.room + ":" + r.set + ":" + r.answers.length;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    }
    for (const rows of [...groups.values()].sort((a, b) => b.length - a.length)) {
      const first = rows[0];
      const match = known.find((k) => (k.here ? first.room === room : k.room === first.room) && k.list.length === first.answers.length && setMark(k.list) === first.set);
      const section = make("section");
      const name = ROOMS.find((r) => r.page === first.room).name;
      if (groups.size > 1 || first.room !== room || !match?.here) section.append(make("h3", match?.title ? name + ": " + match.title : name));
      const tried = rows.reduce((n, r) => n + r.asked, 0),
        right = rows.reduce((n, r) => n + r.right, 0);
      const sum = make("p", many(rows.length, "code") + " · " + rows.filter((r) => r.finished).length + " finished" + (tried ? " · " + Math.round((100 * right) / tried) + "% right first time" : ""));
      sum.setAttribute("role", "status");
      section.append(sum);
      if (match) {
        const table1 = byQuestion(rows, match.list).map((q) => {
          const words = make("div");
          words.append(make("strong", q.question.q), make("br"), make("small", "Answer: " + q.question.o[q.question.c]));
          return [words, q.tried ? bar(q.right, q.tried) : "Not tried", q.tried ? String(q.fixed) : "", q.tried ? String(q.wrong) : ""];
        });
        section.append(table(["Question", "Right first time", "Corrected", "Still wrong"], table1, "Hardest questions first"));
        if (match.id) {
          const button = make("button", "Open this mission", "btn");
          button.type = "button";
          button.onclick = () => open(match.id);
          section.append(button);
        }
      } else {
        section.append(make("p", `These codes come from a different set of questions. Open that mission from its student link, ${from}.`, "note warn"));
      }
      section.append(
        table(
          ["Student", "Right first time", "Corrected", "Still wrong", "Ending", "Minutes", "Hints"],
          rows.map((r) => [r.name || "No name", r.right + " of " + r.asked, String(r.fixed), String(r.wrong), r.finished ? r.ending : "Not finished", more(r.minutes, 126), more(r.hints, 7)]),
          "Students",
        ),
      );
      const save = make("button", "Download as CSV", "btn");
      save.type = "button";
      save.onclick = () => {
        const a = make("a");
        a.href = URL.createObjectURL(new Blob(["\ufeff" + toCSV(rows, match?.list ?? first.answers.map((_, i) => ({ q: "Question " + (i + 1) })))], { type: "text/csv;charset=utf-8" }));
        a.download = "class-results.csv";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      };
      section.append(save);
      out.append(section);
    }
  };
  panel.querySelector("#codeRead").onclick = show;
  keep();
  if (box.value) show();
}
