// The Second Copy's part of the mission builder (builder.html): which
// galleries are open, the museum's own questions, and reading the completion
// codes students hand in.
import { GALLERIES, TAGS } from "./case.js";
import { BANK } from "./bank.js";
import { endings } from "./story.js";
import { readCode, setMark } from "./code.js";
import { readLesson } from "../archiveQuiz.js";

const NAMES = {
  g1: "Land & First Peoples",
  g2: "Fur Trade & Fort Snelling",
  g3: "Treaties, Territory & Statehood",
  g4: "1862 & the Civil War",
  g5: "Railroads, Immigrants & Industry",
  g6: "20th Century to Today",
};
const NOTES = {
  g3: "Always open: the story starts here.",
  g4: "Covers the U.S.-Dakota War, the trials and the camp at Fort Snelling. Read its boards before you assign it.",
};
const START = ["g1", "g2", "g3"];
const minutesFor = (n) => (n <= 3 ? "45" : n <= 5 ? "60" : "75");
const make = (html) => {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};

// A pasted list, one code to a line, with whatever a teacher wrote beside
// each ("Ana 7KQ-4M2"). Names stay on the page; nothing is sent or saved.
export function readList(text) {
  return String(text)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const words = line.split(/[\s,;]+/);
      for (let i = words.length - 1; i >= 0; i--) {
        for (const [from, bit] of [[i, words[i]], [i - 1, (words[i - 1] || "") + words[i]]]) {
          const found = readCode(bit);
          if (found) return { label: words.filter((_, k) => k < from || k > i).join(" "), code: bit.toUpperCase().replace("-", "").replace(/^(...)(...)$/, "$1-$2"), ...found };
        }
      }
      return { label: line, code: "" };
    });
}

export function settings({ place, share, minutes, questions, add, locks }) {
  // ---- Galleries -----------------------------------------------------------
  const box = make(
    '<fieldset id="galleryChoices" style="border:1px solid #ddd;border-radius:4px;padding:10px 14px;margin:6px 0 12px"><legend style="font-weight:bold;padding:0 6px">Galleries to open</legend>' +
      GALLERIES.map(
        (g) =>
          '<label style="font-weight:normal;display:flex;gap:9px;align-items:baseline;margin:7px 0"><input type="checkbox" value="' + g + '" style="width:auto;margin:0"' + (START.includes(g) ? " checked" : "") + (g === "g3" ? " disabled" : "") + "><span><strong>" + TAGS[g].gallery + ". " + NAMES[g].replace("&", "&amp;") + "</strong>" + (NOTES[g] ? '<br><small style="color:#666">' + NOTES[g] + "</small>" : "") + "</span></label>",
      ).join("") +
      '<small id="galleryNote" style="color:#666"></small></fieldset>',
  );
  place.append(box);
  const chosen = () => [...box.querySelectorAll("input:checked")].map((i) => i.value);
  let touched = false;
  minutes.addEventListener("change", () => (touched = true));
  const paint = () => {
    const n = chosen().length;
    box.querySelector("#galleryNote").textContent = n + (n === 1 ? " gallery is" : " galleries are") + " open, about " + minutesFor(n) + " minutes. The curator has already tested the rest, so their tags are waiting on her tray.";
    if (!touched) minutes.value = minutesFor(n);
    use.textContent = "Add the museum’s questions for these galleries (" + BANK.filter((q) => chosen().includes("g" + q.g)).length + ")";
    locks(n);
  };
  // ---- The museum's questions --------------------------------------------------
  const own = make(
    '<div style="margin:0 0 14px"><button type="button" class="btn btn-secondary" id="museumQuestions" style="margin:0"></button><br><small style="color:#666">Written for the 2021 Minnesota social studies standards. Edit or delete any of them below, or mix in your own. A museum question only appears in its own gallery.</small></div>',
  );
  const use = own.querySelector("button");
  use.onclick = () => {
    const have = new Set(questions().map((q) => q.q));
    add(BANK.filter((q) => chosen().includes("g" + q.g) && !have.has(q.q)).map(({ t, q, o, c }) => ({ t, q, o, c })));
  };
  box.after(own);
  box.addEventListener("change", paint);
  paint();

  document.getElementById("modeHelp").textContent =
    "Each open gallery has one lock, with two question cards on it. A wrong answer brings the bus closer and swaps in another question. Missed questions come back later and must be answered before the storage door opens.";

  // ---- Completion codes --------------------------------------------------------------
  const panel = make(
    '<div class="card" id="codeCheck"><h2>Check completion codes</h2><p>Each student gets a six-character code at the end, such as <strong>7KQ-4M2</strong>. Paste them here, one to a line. A name beside a code is fine: nothing leaves this page.</p>' +
      '<textarea id="codeList" rows="4" aria-label="Completion codes" placeholder="7KQ-4M2" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:4px;font-family:monospace;box-sizing:border-box"></textarea>' +
      '<button type="button" class="btn btn-primary" id="codeRead" style="margin-top:10px">Read the codes</button><div id="codeOut" aria-live="polite" style="overflow-x:auto;margin-top:12px"></div></div>',
  );
  share.after(panel);
  panel.querySelector("#codeRead").onclick = () => {
    const out = panel.querySelector("#codeOut");
    out.textContent = "";
    const rows = readList(panel.querySelector("#codeList").value);
    if (!rows.length) return (out.textContent = "Paste at least one code.");
    const mine = questions().length >= 4 ? setMark(readLesson({ questions: questions() })) : -1;
    const museum = setMark(readLesson({ questions: BANK }));
    const table = document.createElement("table");
    table.style.cssText = "border-collapse:collapse;width:100%;font-size:.95em";
    const line = (cells, tag) => {
      const tr = document.createElement("tr");
      for (const text of cells) {
        const td = document.createElement(tag);
        td.style.cssText = "text-align:left;padding:6px 10px 6px 0;border-bottom:1px solid #eee";
        td.textContent = text;
        tr.append(td);
      }
      table.append(tr);
    };
    line(["Student", "Code", "Right first time", "Ending", "Hints", "Questions"], "th");
    for (const r of rows)
      if (!r.code) line([r.label, "not a code", "", "", "", ""], "td");
      else line([r.label, r.code, r.right + " of " + r.asked, endings[r.ending][1], r.hints === 3 ? "3 or more" : String(r.hints), r.set === mine ? "the list above" : r.set === museum ? "the museum’s" : "another list"], "td");
    out.append(table);
  };
  return () => ({ galleries: chosen() });
}
