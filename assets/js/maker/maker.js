// The Room Maker: a teacher hides clues and locks in one of the baked rooms.
// The room itself is play.html?edit in a frame (edit.js); this page is the
// panel beside it, the start page, sharing and saving. Everything stays in
// this browser until the teacher shares a link or a file.
import { $, h } from "./dom.js";
import { STAGES, spotOf, doorsTo } from "./stages.js";
import { blank, clean, check, freshId, pack, readAny, slim, thingOf, thingAt, nameOf, placeOf, areaOf, answerText, questionsOf, lockProblem, arrowsOf, LOCKS, LOOKS, ARROWS, LIMITS, isPaint } from "./mission.js";
import { SAMPLES } from "./samples.js";
import { fromQuiz, aiPrompt, readDraft, QUIZ_MIN, QUIZ_MAX } from "./draft.js";
import { cleanForm } from "../archiveQuiz.js";
import { results } from "../builder/results.js";
import { loadMessage } from "../kit/steady.js";

const page = $("#page"),
  tools = $("#tools"),
  box = $("#box");
const btn = (label, onclick, kind = "", more = {}) => h("button", { type: "button", class: "btn" + (kind ? " btn-" + kind : ""), onclick, ...more }, label);
const many = (n, one, more = one + "s") => n + " " + (n === 1 ? one : more);

// ---- Kept in this browser --------------------------------------------------
const KEY = "escape-rooms-made";
const shelf = {
  all() {
    try {
      const list = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(list) ? list.filter((d) => d?.id && d.mission) : [];
    } catch {
      return [];
    }
  },
  write(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
      return true;
    } catch {
      return false;
    }
  },
  get: (id) => shelf.all().find((d) => d.id === id),
  put(doc) {
    const now = { ...shelf.get(doc.id), ...doc, saved: Math.max(Date.now(), seen + 1) };
    const ok = shelf.write([now, ...shelf.all().filter((d) => d.id !== doc.id)]);
    if (ok) seen = now.saved;
    return ok;
  },
  drop: (id) => shelf.write(shelf.all().filter((d) => d.id !== id)),
};
// When this tab last wrote or read a mission, to notice another tab’s changes.
let seen = 0;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

let doc = null, // { id, mission }
  mission = null,
  picked = null, // the thing whose form is open
  settings = false, // or the story's form
  stage = null,
  room = null, // window.stageEditor, once the room is up
  trying = false,
  placing = null;
let past = [],
  future = [],
  burst = "";

// ---- Changes ---------------------------------------------------------------
// Every change goes through here, so each can be undone. Typing in one field
// is one step.
function change(edit, { field = "", form = true } = {}) {
  const before = JSON.stringify(mission);
  edit();
  if (JSON.stringify(mission) === before) return;
  if (!field || field !== burst) {
    past.push(before);
    if (past.length > 80) past.shift();
  }
  future = [];
  burst = field;
  keep();
  refresh(form);
}
function travel(from, to) {
  if (!from.length) return;
  if (placing) arm(null);
  to.push(JSON.stringify(mission));
  mission = JSON.parse(from.pop());
  doc.mission = mission;
  burst = "";
  if (picked && !thingOf(mission, picked)) picked = null;
  keep();
  refresh();
}
const undo = () => travel(past, future),
  redo = () => travel(future, past);
let saving,
  waiting = false, // changes not written yet
  failed = false; // the last write didn't go through
function keep() {
  waiting = true;
  clearTimeout(saving);
  saving = setTimeout(write, 350);
}
function write() {
  clearTimeout(saving);
  if (!waiting || !doc) return;
  waiting = false;
  told(shelf.put({ id: doc.id, mission: slim(mission) }));
}
function told(ok) {
  failed = !ok;
  $("#saved").textContent = ok ? "Saved in this browser" : "Not saved. This browser’s storage is full or switched off. Download the mission file under Share.";
  $("#saved").className = ok ? "" : "bad";
}
addEventListener("pagehide", write);
addEventListener("beforeunload", (e) => doc && failed && e.preventDefault());
// The same mission may be open in two tabs. The last change wins, in both.
addEventListener("storage", (e) => {
  if (e.key !== KEY && e.key !== null) return;
  if (!doc) return home();
  const theirs = shelf.get(doc.id);
  if (waiting || trying || (theirs && theirs.saved <= seen)) return;
  if (!theirs) {
    failed = true;
    $("#saved").textContent = "Deleted in another tab. Change something here to keep it.";
    $("#saved").className = "bad";
    return;
  }
  const now = clean(theirs.mission).mission;
  if (!now) return;
  seen = theirs.saved;
  past.push(JSON.stringify(mission));
  mission = doc.mission = now;
  burst = "";
  if (picked && !thingOf(mission, picked)) picked = null;
  refresh();
  banner("This mission was changed in another tab. You are looking at the newest version.");
});
let drawing;
function refresh(form = true) {
  toolbar();
  if (form) panel();
  else soft();
  // The room follows a moment later, so typing stays quick.
  clearTimeout(drawing);
  drawing = setTimeout(() => {
    if (!room || trying) return;
    room.show(playable(), picked);
    flatSign();
  }, form ? 0 : 400);
}
// A sign on one flat wall reads from anywhere, so it hides nothing.
let judged = "";
function flatSign() {
  const at = picked && thingOf(mission, picked)?.at;
  if (at?.look !== "sight" || judged === JSON.stringify(at) || !thingOf(mission, picked).text) return;
  judged = JSON.stringify(at);
  if (room.slide(picked) < 0.3) banner("Everything there is about the same distance away. Students could read the word from anywhere. Aim past furniture at something behind it.", () => banner(""), "OK");
}
// What the room shows: the mission after the same cleaning a link gets.
const playable = () => clean(JSON.parse(JSON.stringify(slim(mission)))).mission;

// ---- Dialogs ---------------------------------------------------------------
function ask(title, ...content) {
  box.className = "";
  box.replaceChildren(h("h2", { id: "boxTitle" }, title), h("button", { type: "button", class: "x shut", "aria-label": "Close", onclick: () => box.close() }, "×"), ...content.flat(3).filter(Boolean));
  box.setAttribute("aria-labelledby", "boxTitle");
  if (!box.open) box.showModal();
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
const flash = (button, text) => {
  const was = button.textContent;
  button.textContent = text;
  setTimeout(() => (button.textContent = was), 2200);
};
function save(blob, name) {
  const a = h("a", { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const fileName = (end) => (mission.title.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").toLowerCase() || "mission") + end;

// ---- Start page ------------------------------------------------------------
let wanted = "media.html";
function home() {
  clearTimeout(saving);
  clearTimeout(drawing);
  waiting = failed = false;
  doc = mission = picked = room = null;
  settings = trying = false;
  document.body.className = "";
  document.title = "Room Maker";
  $("#heading").textContent = "Room Maker";
  $("#saved").textContent = "";
  tools.replaceChildren(h("a", { href: "builder.html" }, "Mission Builder"), h("a", { href: "index.html" }, "All rooms"));
  const mine = shelf.all().sort((a, b) => b.saved - a.saved);
  const place = h("div", { class: "home" });
  const paint = () => {
    const s = STAGES[wanted],
      sample = SAMPLES.find((x) => x.mission.room === wanted);
    const way = (title, about, label, go) => h("div", { class: "way" }, h("div", {}, h("b", {}, title), h("small", {}, about)), btn(label, go));
    make.replaceChildren(
      h("h2", {}, "New mission"),
      h("p", { class: "hint", style: "margin: -6px 0 12px" }, "Select a room first. A mission stays in its room."),
      h(
        "div",
        { class: "rooms", role: "group", "aria-label": "Room" },
        Object.entries(STAGES).map(([key, r]) => h("button", { type: "button", class: "room", "aria-pressed": String(key === wanted), onclick: () => ((wanted = key), paint(), make.querySelector('[aria-pressed="true"]').focus()) }, h("img", { src: r.picture, alt: "" }), h("span", {}, h("b", {}, r.name), h("small", {}, r.place)))),
      ),
      h(
        "div",
        { class: "ways" },
        way(`Start from “${sample.mission.title}”`, `Ready to play. ${sample.subject}, ${sample.grades.toLowerCase()}. ${many(sample.mission.things.length, "stop")}, about ${sample.mission.minutes || 35} minutes.`, "Open a copy", () => create(clean(sample.mission).mission)),
        way("Start from a quiz", "Paste questions you already have. The clues, codes and doors are set up for you.", "Paste a quiz", quizBox),
        way("Start from an AI draft", "Copy a prompt into the AI tool your school uses. Paste its answer back.", "Get the prompt", aiBox),
        way("Start from an empty room", s.place + ".", "Start empty", () => create(blank(wanted))),
      ),
    );
  };
  const make = h("section");
  paint();
  place.append(h("p", { class: "lead" }, "Hide your own clues and locks in a 3D room. Students open it from a link. There is nothing to install and no sign-in."), ...(mine.length ? [mineTable(mine), make] : [make]), openOne(), resultsLink(mine));
  page.replaceChildren(place);
}
function mineTable(mine) {
  return h(
    "section",
    {},
    h("h2", {}, "Your missions"),
    h(
      "table",
      { class: "mine" },
      h("thead", {}, h("tr", {}, ["Title", "Room", "Clues and locks", "Last changed", ""].map((t) => h("th", {}, t)))),
      h(
        "tbody",
        {},
        mine.map((d) =>
          h(
            "tr",
            {},
            h("td", {}, h("button", { type: "button", class: "link", onclick: () => open(d.id) }, d.mission.title || "Untitled mission")),
            h("td", {}, STAGES[d.mission.room]?.name || ""),
            h("td", {}, String(d.mission.things.length)),
            h("td", {}, new Date(d.saved).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })),
            h(
              "td",
              {},
              btn("Copy", () => {
                shelf.put({ id: newId(), mission: { ...d.mission, title: copyName(d.mission.title || "Untitled mission", mine.map((m) => m.mission.title)) } });
                home();
              }, "plain"),
              btn("Delete", () => removeOne(d), "quiet"),
            ),
          ),
        ),
      ),
    ),
  );
}
function copyName(title, taken) {
  const root = title.replace(/ \(copy(?: \d+)?\)$/, "").slice(0, LIMITS.title - 10);
  for (let n = 1; ; n++) {
    const name = `${root} (copy${n > 1 ? " " + n : ""})`;
    if (!taken.includes(name)) return name;
  }
}
function removeOne(d) {
  ask(
    `Delete “${d.mission.title || "Untitled mission"}”?`,
    h("p", {}, "It will be deleted from this browser. Links you already shared keep working."),
    h("div", { class: "actions" }, btn("Delete mission", () => (shelf.drop(d.id), box.close(), home()), "danger"), btn("Cancel", () => box.close())),
  );
}
function openOne() {
  const link = h("input", { type: "text", id: "openLink", spellcheck: "false" });
  const note = h("p", { class: "note bad", role: "alert", hidden: true });
  const take = async (text) => {
    const got = await readAny(text);
    if (got) return create(got);
    note.hidden = false;
    note.textContent = "We can’t read this mission. Copy the whole link, or select the mission file.";
  };
  const file = h("input", { type: "file", hidden: true, accept: ".json,application/json", onchange: async () => file.files[0] && take(await file.files[0].text()) });
  return h(
    "section",
    {},
    h("h2", {}, "Open a shared mission"),
    h("label", { for: "openLink" }, "Student link"),
    h("div", { class: "link-row" }, link, btn("Open a copy", () => take(link.value)), btn("Select a file", () => file.click()), file),
    note,
  );
}
function resultsLink(mine) {
  return h("section", {}, h("h2", {}, "Class results"), h("p", {}, "Paste the score codes your students gave you."), h("div", { class: "actions" }, btn("Open class results", () => resultsBox(mine))));
}
function resultsBox(mine = shelf.all()) {
  const place = h("div");
  ask("Class results", place);
  box.className = "wide-box";
  const sets = (d) => [d.mission ? questionsOf(clean(d.mission).mission) : [], ...(d.shared || [])];
  results({
    place,
    room: doc ? "play.html" : "",
    questions: () => (doc ? questionsOf(playable()) : []),
    shared: () => (doc ? shelf.get(doc.id)?.shared || [] : []),
    others: () => mine.filter((d) => d.id !== doc?.id).map((d) => ({ id: d.id, room: "play.html", title: d.mission.title, questions: sets(d)[0], shared: sets(d).slice(1) })),
    open: (id) => (box.close(), open(id)),
    read: (list) => list,
    from: "under Open a shared mission",
  });
}

// ---- From a quiz, from an AI -----------------------------------------------
function quizReader(onDone, label, extra = []) {
  const text = h("textarea", { class: "big", id: "quizText", spellcheck: "false", placeholder: "1. What do plants make in photosynthesis?\nA) Sugar\nB) Salt\nC) Sand\nD) Iron\nAnswer: A" });
  const note = h("div", { class: "note bad", role: "alert", hidden: true });
  const file = h("input", { type: "file", hidden: true, accept: ".csv,.tsv,.txt,text/csv,text/plain", onchange: async () => file.files[0] && (text.value = await file.files[0].text()) });
  const go = btn(
    label,
    () => {
      const read = globalThis.readPasted(text.value);
      const good = read.questions.filter((q) => q.o.length >= 2 && q.c >= 0);
      const unsure = read.questions.length - good.length;
      const lost = unsure + (read.skipped?.length || 0);
      const say = (t) => ((note.hidden = false), (note.textContent = t));
      if (!good.length) return say(text.value.trim() ? "We can’t find any complete questions. Each one needs at least 2 options and a marked answer." : "Paste your questions first.");
      onDone(good, lost, say);
    },
    "primary",
  );
  return [h("label", { for: "quizText" }, "Questions"), text, ...extra, note, h("div", { class: "actions" }, go, btn("Upload CSV or text file", () => file.click()), file)];
}
const lostNote = (lost) => (lost ? `${many(lost, "question")} had no clear answer and ${lost === 1 ? "was" : "were"} left out.` : "");
function quizBox() {
  const title = h("input", { type: "text", id: "quizTitle", maxlength: LIMITS.title });
  let warned = false;
  ask(
    "Start from a quiz",
    h("p", {}, `Paste ${QUIZ_MIN} to ${QUIZ_MAX} multiple choice questions. Each right answer gives students a digit. The digits open the doors.`),
    quizReader(
      (questions, lost, say) => {
        if (questions.length < QUIZ_MIN) return say(`We found ${many(questions.length, "complete question")}. Add at least ${QUIZ_MIN}.`);
        if ((lost || questions.length > QUIZ_MAX) && !warned) {
          warned = true;
          return say([lostNote(lost), questions.length > QUIZ_MAX ? `Only the first ${QUIZ_MAX} questions will be used.` : "", "Select “Make the mission” again to go on."].filter(Boolean).join(" "));
        }
        create(fromQuiz(wanted, { title: title.value.trim(), questions }));
      },
      "Make the mission",
      [h("label", { for: "quizTitle" }, "Title ", h("small", {}, "Optional")), title],
    ),
  );
}
function aiBox() {
  const topic = h("textarea", { id: "aiTopic", rows: "2" }),
    grade = h("input", { type: "text", id: "aiGrade", maxlength: "60" }),
    minutes = h("input", { type: "number", id: "aiMinutes", min: "10", max: "90", value: "30" }),
    answer = h("textarea", { class: "big", id: "aiAnswer", spellcheck: "false" });
  const note = h("p", { class: "note bad", role: "alert", hidden: true }),
    shown = h("textarea", { class: "big", readonly: true, hidden: true, "aria-label": "Prompt" });
  const say = (t) => ((note.hidden = !t), (note.textContent = t));
  answer.oninput = () => say("");
  const copyIt = btn(
    "Copy the prompt",
    async () => {
      if (!topic.value.trim()) return topic.focus(), say("Add a topic first.");
      say("");
      const length = Math.max(10, Math.min(90, Number(minutes.value) || 30));
      const text = aiPrompt(wanted, { topic: topic.value.trim(), grade: grade.value.trim(), minutes: length, count: Math.max(6, Math.min(16, Math.round(length / 3.4))) });
      if (await copy(text)) return flash(copyIt, "Copied");
      shown.hidden = false;
      shown.value = text;
      shown.select();
    },
    "primary",
  );
  ask(
    "Start from an AI draft",
    h("label", { for: "aiTopic" }, "What should students learn or review?"),
    topic,
    h("div", { class: "row" }, h("div", {}, h("label", { for: "aiGrade" }, "Grade or course"), grade), h("div", {}, h("label", { for: "aiMinutes" }, "Minutes"), minutes)),
    h("div", { class: "actions" }, copyIt),
    shown,
    h("label", { for: "aiAnswer" }, "Paste the answer here"),
    answer,
    note,
    h(
      "div",
      { class: "actions" },
      btn("Make the mission", () => {
        const { mission: got, notes } = readDraft(answer.value, wanted);
        if (!got) return say(answer.value.trim() ? notes.join(" ") : "Paste the AI tool’s answer first.");
        create(got, ["Check every clue and answer before class. AI tools make mistakes.", ...notes]);
      }),
    ),
  );
}

// ---- The editor ------------------------------------------------------------
function create(made, notes = []) {
  if (box.open) box.close();
  const id = newId();
  if (!shelf.put({ id, mission: slim(made) })) notes = ["This browser’s storage is full or switched off. Download the mission file under Share before you leave."];
  open(id, made, notes);
}
let news = [];
function open(id, made = null, notes = []) {
  const kept = made || clean(shelf.get(id)?.mission).mission;
  if (!kept) return home();
  mission = kept;
  doc = { id, mission };
  stage = STAGES[mission.room];
  past = [];
  future = [];
  burst = "";
  picked = placing = null;
  settings = trying = false;
  news = notes;
  if (location.hash !== "#" + id) history.pushState(null, "", "#" + id);
  document.body.className = "building";
  const frame = h("iframe", { src: "play.html?edit", title: "The room", class: "loading", allow: "autoplay; fullscreen; pointer-lock" });
  page.replaceChildren(h("div", { id: "panel" }), h("div", { id: "stage" }, frame, h("div", { id: "wait" })));
  room = null;
  seen = shelf.get(id)?.saved || 0;
  waiting = false;
  refresh();
  told(!!seen);
  load(frame);
}
async function load(frame) {
  const mine = doc;
  const bar = h("progress", { max: "1", value: "0", "aria-label": "Loading the room" });
  $("#wait").hidden = false;
  $("#wait").replaceChildren(h("p", {}, `Loading the ${stage.name.toLowerCase()}`), bar);
  try {
    for (let i = 0; !frame.contentWindow?.stageEditor; i++) {
      if (i > 600) throw new Error("The room page didn’t open.");
      await new Promise((done) => setTimeout(done, 50));
    }
    const editor = frame.contentWindow.stageEditor;
    await editor.open(mission.room, (got, total) => (bar.value = Math.min(1, got / (total || 1))));
    if (doc !== mine) return;
    room = editor;
    editor.on.pick = pickSpot;
    editor.on.choose = (id) => {
      const held = placing?.tags && thingOf(mission, id);
      if (!held) return select(id);
      if (held.spot) pickTag(held.spot);
    };
    editor.on.place = put;
    editor.on.escape = () => (placing ? arm(null) : select(null));
    frame.contentWindow.addEventListener("keydown", keys);
    editor.show(playable(), picked);
    $("#wait").hidden = true;
    frame.className = "";
    panel();
    toolbar();
  } catch (error) {
    console.error(error);
    $("#wait")?.replaceChildren(h("p", {}, loadMessage(error, "The room couldn’t open. Close other tabs, then try again.")), btn("Try again", () => open(doc.id, mission)));
  }
}
function keys(e) {
  if (e.key === "Escape" && placing && !box.open) return arm(null);
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z" || trying || !doc) return;
  // A text box undoes its own typing.
  if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
  e.preventDefault();
  e.shiftKey ? redo() : undo();
}
addEventListener("keydown", keys);
addEventListener("popstate", route);
function route() {
  write();
  const id = location.hash.slice(1);
  if (box.open) box.close();
  if (id && shelf.get(id)) open(id);
  else home();
}

function toolbar() {
  document.title = (mission.title || "Untitled mission") + " · Room Maker";
  $("#heading").textContent = mission.title || "Untitled mission";
  tools.replaceChildren(
    ...(trying
      ? [btn("Start over", () => room.play(playable())), btn("Back to editing", stopTrying, "primary")]
      : [
          h("a", { href: "maker.html", onclick: (e) => (e.preventDefault(), leave()) }, "Your missions"),
          btn("Undo", undo, "", { disabled: !past.length, title: "Undo (Ctrl+Z)" }),
          btn("Redo", redo, "", { disabled: !future.length, title: "Redo (Ctrl+Shift+Z)" }),
          btn("Try it", tryIt, "", { disabled: !room || !mission.things.length }),
          btn("Share", shareBox, "primary"),
        ]),
  );
}
function leave() {
  write();
  const go = () => (box.open && box.close(), history.pushState(null, "", location.pathname), home());
  if (!failed) return go();
  ask(
    "This mission isn’t saved",
    h("p", {}, "This browser can’t keep it. Download the mission file first. You can open the file here later."),
    h("div", { class: "actions" }, btn("Download mission file", () => (saveFile(), go()), "primary"), btn("Leave without saving", go, "quiet")),
  );
}
const saveFile = () => save(new Blob([JSON.stringify(slim(playable()), null, 1)], { type: "application/json" }), fileName(".json"));
function tryIt() {
  arm(null);
  trying = true;
  document.body.classList.add("trying");
  room.play(playable());
  toolbar();
  $("#stage iframe").focus();
}
function stopTrying() {
  trying = false;
  document.body.classList.remove("trying");
  room.edit(playable(), picked);
  toolbar();
  panel();
}

// ---- In the room -----------------------------------------------------------
function select(id, { go = false } = {}) {
  picked = id;
  settings = false;
  burst = "";
  if (id !== fresh) fresh = null;
  panel();
  $("#panel").scrollTop = 0;
  room?.choose(id);
  if (id && go) room?.goTo(thingOf(playable(), id));
}
function banner(text, action, label = "Cancel") {
  $("#banner")?.remove();
  if (!text) return;
  const el = h("div", { id: "banner", role: "status" }, h("span", {}, text), action && btn(label, action));
  $("#stage").append(el);
  if (!action) setTimeout(() => el.remove(), 3800);
}
function pickSpot(spot) {
  if (placing?.tags) return pickTag(spot);
  if (!spot) return banner("Nothing can be hidden there. Select a white dot, or place a note.");
  banner("");
  const held = thingAt(mission, spot);
  if (held && placing?.moving) return banner(`“${nameOf(held, stage)}” is already there. Select another place.`, () => arm(null));
  if (held) return arm(null), select(held.id);
  const moving = placing?.moving && thingOf(mission, placing.moving);
  if (placing && !moving) arm(null);
  if (moving) {
    change(() => (delete moving.at, (moving.spot = spot)));
    arm(null);
    return select(moving.id);
  }
  add({ spot, title: "" });
}
// For “Find it in the room”: each object selected joins the list, or leaves it.
function pickTag(spot) {
  const thing = thingOf(mission, placing.tags);
  if (thing?.lock?.kind !== "tags") return arm(null);
  const { spots } = thing.lock;
  if (!spot) return;
  change(() => (spots.includes(spot) ? spots.splice(spots.indexOf(spot), 1) : spots.length < LIMITS.tags && spots.push(spot)));
  arm({ tags: thing.id });
}
// Nothing is wrong yet with a clue that was made a moment ago.
let fresh = null;
function add(where) {
  if (mission.things.length >= LIMITS.things) return banner(`${LIMITS.things} clues and locks is the limit.`);
  const id = freshId(new Set(mission.things.map((t) => t.id)));
  picked = id;
  settings = false;
  fresh = id;
  // A lockbox is there to be locked.
  change(() => mission.things.push({ id, title: "", text: "", lock: ["box", "device"].includes(where.at?.look) ? newLock("code") : null, clue: [], ...where }));
  $("#panel").scrollTop = 0;
  $("#f-title")?.focus();
}
// Placing: the next click in the room puts a new thing there, or moves one.
function arm(next) {
  const list = placing?.tags || next?.tags;
  placing = next;
  if (list) {
    room?.placing(null);
    const n = next ? thingOf(mission, next.tags).lock.spots.length : 0;
    banner(next && (n ? `${many(n, "object")} selected. Select more, or select one again to remove it.` : "Select each object students must find."), next && (() => arm(null)), "Done");
    return panel();
  }
  room?.placing(next?.look || null, !!(next?.moving && thingOf(mission, next.moving)?.spot));
  banner(next && (next.moving && next.look !== "sight" ? "Select the new place in the room, or aim at it and press E." : next.look === "sight" ? "Stand where students should be able to read it. Then select the middle of the word." : `Select where the ${LOOKS[next.look].toLowerCase()} goes, or aim there and press E.`), next && (() => arm(null)));
  soft();
}
function put(at, problem) {
  if (problem === "ceiling") return banner("Students can’t reach the ceiling. Select a wall, a table or the floor.", () => arm(null));
  if (problem === "close") return banner("That is too close. Aim at something farther away.", () => arm(null));
  if (problem === "far") return banner("Students can’t reach that place. Select one closer to where they can walk.", () => arm(null));
  const moving = placing.moving && thingOf(mission, placing.moving);
  arm(null);
  if (moving) {
    change(() => (delete moving.spot, (moving.at = at)));
    return select(moving.id);
  }
  add({ at });
}

// ---- The panel -------------------------------------------------------------
let checked = null;
function panel() {
  const place = $("#panel");
  if (!place) return;
  checked = check(playable());
  const thing = picked && thingOf(mission, picked);
  // The form is built again after a change. Whoever is typing or tabbing
  // through it stays where they were.
  const was = place.contains(document.activeElement) ? document.activeElement : null;
  const mark = (el) => el.tagName + "|" + (el.id || el.getAttribute("aria-label") || el.closest("label")?.textContent || el.textContent);
  const all = () => [...place.querySelectorAll("input, select, textarea, button, summary")];
  const same = was && all().filter((el) => mark(el) === mark(was));
  const nth = same ? same.indexOf(was) : -1,
    key = was && mark(was);
  const top = place.scrollTop;
  place.replaceChildren(...(thing ? thingForm(thing) : settings ? storyForm() : overview()).flat(4).filter(Boolean));
  if (!was) return;
  const again = all().filter((el) => mark(el) === key);
  (again[nth] || again[0])?.focus({ preventScroll: true });
  place.scrollTop = top;
}
// After typing: only the parts that depend on the whole mission.
function soft() {
  checked = check(playable());
  const thing = picked && thingOf(mission, picked);
  const fix = $("#fix");
  if (fix && thing) fix.textContent = problemOf(thing);
  if (!thing && !settings && document.activeElement?.id !== "f-title") panel();
}
const problemOf = (thing) => checked.stops.find((s) => s.id === thing.id)?.say.replace(`“${nameOf(thing, stage)}”`, "This").replace(/^This: /, "").replace(/^This is empty/, "This clue is empty") || "";

function overview() {
  const order = checked.order.concat(checked.stuck);
  const count = checked.stops.length;
  return [
    news.length ? h("div", { class: "note warn", style: "margin: 0 0 16px" }, news.map((n) => h("p", {}, n))) : null,
    field("f-title", "Title", input("title", mission.title, (v) => (mission.title = v), { maxlength: LIMITS.title, onchange: () => setTimeout(panel) })),
    h("div", { class: "story" }, h("div", {}, h("h2", {}, "Story"), h("p", {}, mission.intro || "No story yet.")), btn("Edit story", () => ((settings = true), panel(), ($("#panel").scrollTop = 0)))),
    h("h3", {}, "Place something new"),
    h("p", { class: "hint" }, "Goes on any wall, table or floor."),
    h("div", { class: "place" }, Object.entries(LOOKS).map(([look, name]) => btn(name, () => arm({ look }), "", { disabled: !room, "aria-pressed": String(placing?.look === look && !placing.moving) }))),
    h("h3", {}, "Clues and locks"),
    mission.things.length
      ? h("p", { class: "hint" }, "In the order students can open them.")
      : h("p", {}, room ? "Select a white dot in the room to hide something there. Drag to look around. Walk with W A S D." : "The room is loading."),
    h(
      "ol",
      { class: "things" },
      order.map((t, i) => {
        const bad = checked.stops.some((s) => s.id === t.id) || checked.stuck.some((x) => x.id === t.id);
        return h(
          "li",
          {},
          h(
            "button",
            { type: "button", onclick: () => select(t.id, { go: true }) },
            h("span", { class: "n" }, String(i + 1)),
            h("span", {}, h("b", {}, nameOf(t, stage)), h("small", {}, [t.lock ? (t.gate ? "Questions, then " + LOCKS[t.lock.kind].toLowerCase() : LOCKS[t.lock.kind]) : isPaint(t) ? "Words in the room" : t.gives ? "Item" : "Clue", nameOf(t, stage) !== placeOf(t, stage) && placeOf(t, stage)].filter(Boolean).join(" · "))),
            bad ? h("span", { class: "tag bad" }, "Fix") : t.end ? h("span", { class: "tag" }, "Last lock") : h("span"),
          ),
        );
      }),
    ),
    mission.things.length
      ? [
          h("h3", {}, "Check"),
          count || checked.notes.some((n) => n.lost) ? null : h("p", { class: "ok" }, "Students can finish this mission."),
          h(
            "ul",
            { class: "checks" },
            [...checked.stops.map((s) => ({ ...s, stop: true })), ...checked.notes].map((s) => h("li", { class: s.stop || s.lost ? "stop" : "" }, h("button", { type: "button", class: "link", onclick: () => fixIt(s) }, s.say), s.extra && [h("small", {}, s.extra.map((id) => nameOf(thingOf(mission, id), stage)).join(", ")), btn("Make the last lock wait for everything", () => change(() => (mission.things.find((t) => t.end).all = true)))])),
          ),
          h("div", { class: "actions" }, btn("Answer key", keyBox)),
        ]
      : null,
  ];
}
function fixIt(s) {
  if (s.id) return select(s.id, { go: true });
  if (s.field === "title") {
    select(null);
    return $("#f-title").focus();
  }
  if (s.field === "end") {
    const last = checked.order.filter((t) => t.lock).pop() || checked.order[checked.order.length - 1];
    if (last) select(last.id, { go: true });
    $("#f-end")?.focus();
  }
}

// A labelled field. set(value) changes the mission.
function field(id, label, el, hint) {
  el.id = id;
  return [h("label", { for: id }, label, hint && [" ", h("small", {}, hint)]), el];
}
const input = (key, value, set, more = {}) => h("input", { type: "text", value: value ?? "", oninput: (e) => change(() => set(e.target.value), { field: key, form: false }), ...more });
const area = (key, value, set, more = {}) => {
  const el = h("textarea", { rows: "3", value: value ?? "", ...more });
  const fit = () => {
    el.style.height = "auto";
    el.style.height = Math.min(420, el.scrollHeight + 2) + "px";
  };
  el.oninput = () => {
    change(() => set(el.value), { field: key, form: false });
    fit();
  };
  requestAnimationFrame(fit);
  return el;
};
const back = (label = "All clues and locks") => btn("← " + label, () => select(null), "plain back");

function storyForm() {
  const form = h("input", { type: "text", value: mission.form || "", placeholder: "https://docs.google.com/forms/…", spellcheck: "false" });
  const note = h("p", { class: "note bad", role: "alert", hidden: true });
  form.onchange = () => {
    const good = cleanForm(form.value);
    note.hidden = !form.value.trim() || !!good;
    note.textContent = "This isn’t a pre-filled link with CODE in it. Follow the steps again.";
    change(() => (good ? (mission.form = good) : delete mission.form), { form: false });
  };
  const time = h("select", { onchange: () => change(() => (mission.minutes = Number(time.value))) }, [...new Set([0, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75, 90, mission.minutes])].sort((a, b) => a - b).map((m) => h("option", { value: String(m) }, m ? m + " minutes" : "No limit")));
  time.value = String(mission.minutes);
  return [
    back(),
    h("h2", {}, "Story and settings"),
    field("f-intro", "What students read first", area("intro", mission.intro, (v) => (mission.intro = v), { maxlength: LIMITS.intro, rows: "6" }), "Who they are, what is wrong and what to do"),
    field("f-ending", "What they read at the end", area("ending", mission.ending, (v) => (mission.ending = v), { maxlength: LIMITS.intro })),
    field("f-minutes", "Time limit", time),
    h("label", { class: "tick", style: "margin-top: 14px" }, h("input", { type: "checkbox", checked: mission.marks !== false, onchange: (e) => change(() => (mission.marks = e.target.checked)) }), h("span", {}, "Show rings on things worth a look", h("br"), h("small", {}, "Without them, students have to search the room."))),
    h(
      "details",
      { open: !!mission.form },
      h("summary", {}, "Collect scores in Google Forms"),
      h("p", { class: "hint", style: "margin-top: 8px" }, "Students get a Submit score button that opens your form with their score filled in."),
      h("ol", {}, h("li", {}, "Make a Google Form with a short answer question called Score code. Add a question for names."), h("li", {}, "Open the form’s three-dot menu. Select Pre-fill form."), h("li", {}, "Type CODE as the answer to Score code."), h("li", {}, "Select Get link, then Copy link. Paste the link here.")),
      field("f-form", "Pre-filled link", form),
      note,
    ),
  ];
}

const drawer = {};
const LOCK_GROUPS = {
  "Machines to work by hand": ["code", "match", "switches", "scale", "clock", "gauge", "arrows"],
  "In the room": ["tags", "item"],
  "On a card": ["choice", "word", "order"],
};
// Everything else a teacher can put down looks like an object.
const OBJECTS = Object.fromEntries(Object.entries(LOOKS).filter(([k]) => !["ink", "sight"].includes(k)));
function thingForm(thing) {
  const locked = !!thing.lock;
  const others = mission.things.filter((t) => t !== thing);
  const kind = h(
    "select",
    {
      onchange: () =>
        change(() => {
          const was = thing.lock;
          // Going back to a kind brings back what was typed in it.
          const old = (drawer[thing.id] ||= {});
          const asked = (was?.kind === "choice" ? was.questions : []).filter((q) => q.q || q.o.some(Boolean));
          if (was && !asked.length) old[was.kind] = was;
          thing.lock = kind.value && old[kind.value] ? old[kind.value] : kind.value ? { ...newLock(kind.value), ask: was?.ask || "", ...(was?.hint ? { hint: was.hint } : {}), ...(was?.why ? { why: was.why } : {}) } : null;
          // The questions stay with the lock: in front of it, or as all of it.
          const first = [...asked, ...(thing.gate || old.gate || [])].slice(0, LIMITS.questions);
          delete thing.gate;
          delete old.gate;
          if (first.length && kind.value === "choice") thing.lock = { ...newLock("choice"), ask: was?.ask || "", questions: first };
          else if (first.length && kind.value) thing.gate = first;
          else if (first.length) old.gate = first;
          if (kind.value === "item" || !kind.value) thing.clue = [];
        }),
    },
    h("option", { value: "" }, "No lock"),
    Object.entries(LOCK_GROUPS).map(([label, kinds]) => h("optgroup", { label }, kinds.map((k) => h("option", { value: k }, LOCKS[k])))),
  );
  kind.value = thing.lock?.kind || "";
  const fix = h("p", { class: "fix" + (thing.id === fresh ? " new" : ""), id: "fix", role: "status" }, problemOf(thing));
  const doors = doorsTo(stage, areaOf(thing, stage)).filter((d) => thingAt(mission, d.id));
  const spot = thing.spot && spotOf(stage, thing.spot);
  const head = [
    back(),
    h("h2", {}, placeOf(thing, stage)),
    h("div", { class: "where-row" }, h("span", {}, stage.areas[areaOf(thing, stage)].name + (doors.length ? `, behind “${nameOf(thingAt(mission, doors[doors.length - 1].id), stage)}”` : "")), btn("Show in room", () => room?.goTo(thing), "plain", { disabled: !room }), btn("Move", () => arm({ look: thing.at?.look || "note", moving: thing.id }), "plain", { disabled: !room })),
    fix,
  ];
  const appears = others.length ? field("f-after", "Appears", selectOf({ "": "From the start", ...Object.fromEntries(others.map((t) => [t.id, `After “${nameOf(t, stage)}” is opened`])) }, thing.after || "", (v) => (v ? (thing.after = v) : delete thing.after))) : null;
  const trash = h("div", { class: "actions" }, btn("Delete", () => ((picked = null), change(() => remove(thing)), room?.choose(null)), "quiet"));
  if (isPaint(thing)) return [...head, paintForm(thing, others), appears, trash];
  return [
    ...head,
    field("f-title", "Title", input("title" + thing.id, thing.title, (v) => (thing.title = v), { maxlength: LIMITS.title, placeholder: placeOf(thing, stage) })),
    thing.at && field("f-look", "Looks like", selectOf(OBJECTS, thing.at.look, (v) => (thing.at.look = v))),
    field("f-lock", "Lock", kind, !locked ? "Questions can come before any lock." : ""),
    thing.lock?.kind === "choice" && h("div", { class: "actions", style: "margin-top: 8px" }, btn("Put a lock behind these questions", () => ((kind.value = "code"), kind.onchange()))),
    locked && thing.lock.kind !== "choice" && gateFields(thing),
    locked && lockFields(thing),
    h(
      "fieldset",
      { class: "part" },
      h("legend", {}, locked ? "Once it opens" : "What students find"),
      field("f-text", "Text", area("text" + thing.id, thing.text, (v) => (thing.text = v), { maxlength: LIMITS.text, rows: "4" }), spot?.door && locked ? "Optional. The door opens too." : ""),
      pictureField(thing),
      (thing.text || thing.pic) && h("label", { class: "tick", style: "margin-top: 8px" }, h("input", { type: "checkbox", id: "f-torn", checked: !!thing.torn, onchange: (e) => change(() => (e.target.checked ? (thing.torn = true) : delete thing.torn)) }), h("span", {}, "Tear the page into pieces", h("br"), h("small", {}, `Students put it together first. Up to ${LIMITS.torn} letters.`))),
      field("f-gives", "Item they pick up", input("gives" + thing.id, thing.gives, (v) => (v.trim() ? (thing.gives = v) : delete thing.gives), { maxlength: "60", placeholder: "Brass key" }), "Optional. Another lock can need it."),
      thing.gives && h("label", { class: "tick", style: "margin-top: 8px" }, h("input", { type: "checkbox", id: "f-uv", checked: !!thing.uv, onchange: (e) => change(() => (e.target.checked ? lightIn(thing) : delete thing.uv)) }), h("span", {}, "This item is a UV light", h("br"), h("small", {}, "It shows hidden writing in the room."))),
    ),
    h(
      "fieldset",
      { class: "part" },
      h("legend", {}, "Order"),
      locked && thing.lock.kind !== "item" && others.length
        ? [thing.lost && h("p", { class: "note warn" }, "You deleted a clue for this lock. Check that students can still work out the answer. ", btn("It’s fine", () => change(() => delete thing.lost), "plain")), h("p", { class: "label" }, "Where students find the answer"), h("div", { class: "ticks" }, others.map((t) => tick(nameOf(t, stage), thing.clue.includes(t.id), (on) => (delete thing.lost, (thing.clue = on ? [...thing.clue, t.id] : thing.clue.filter((c) => c !== t.id))))))]
        : null,
      appears,
      h("label", { class: "tick", style: "margin-top: 12px" }, h("input", { type: "checkbox", id: "f-end", checked: !!thing.end, onchange: (e) => change(() => (mission.things.forEach((t) => (delete t.end, delete t.all)), e.target.checked && (thing.end = thing.all = true))) }), h("span", {}, "Opening this finishes the mission")),
      thing.end && h("label", { class: "tick" }, h("input", { type: "checkbox", id: "f-all", checked: !!thing.all, onchange: (e) => change(() => (e.target.checked ? (thing.all = true) : delete thing.all)) }), h("span", {}, "It waits until everything else is open")),
    ),
    trash,
  ];
}
// One UV light in a mission, found with one clue.
function lightIn(thing) {
  for (const t of mission.things) delete t.uv;
  thing.uv = true;
  thing.gives ||= "UV light";
}
// Words painted in the room: hidden writing, or a sign broken across it.
function paintForm(thing, others) {
  const sight = thing.at.look === "sight";
  const holder = mission.things.find((t) => t.uv);
  const holders = others.filter((t) => !isPaint(t));
  return [
    field("f-text", "Words", input("text" + thing.id, thing.text, (v) => (thing.text = v), { maxlength: LIMITS[thing.at.look] }), `Up to ${LIMITS[thing.at.look]} letters`),
    sight
      ? h("p", { class: "hint", style: "margin-top: 8px" }, "The words join up from the place you stood in. From anywhere else they are only strokes. Select “Show in room” to stand there.")
      : [h("p", { class: "hint", style: "margin-top: 8px" }, "Students see this only under a UV light."), holders.length ? field("f-light", "UV light is found in", selectOf({ "": "Select a clue", ...Object.fromEntries(holders.map((t) => [t.id, nameOf(t, stage)])) }, holder?.id || "", (v) => (v ? lightIn(thingOf(mission, v)) : holder && delete holder.uv))) : h("p", { class: "hint" }, "Add another clue first. It will hold the UV light.")],
    field("f-title", "Title in the notebook", input("title" + thing.id, thing.title, (v) => (thing.title = v), { maxlength: LIMITS.title, placeholder: placeOf(thing, stage) })),
  ];
}
function remove(thing) {
  mission.things = mission.things.filter((t) => t !== thing);
  for (const t of mission.things) {
    if (t.clue.includes(thing.id)) {
      t.clue = t.clue.filter((c) => c !== thing.id);
      if (t.lock) t.lost = true;
    }
    if (t.after === thing.id) delete t.after;
    if (t.lock?.kind === "item") t.lock.needs = t.lock.needs.filter((n) => n !== thing.id);
  }
}
const selectOf = (options, value, set) => {
  const el = h("select", { onchange: () => change(() => set(el.value)) }, Object.entries(options).map(([v, label]) => h("option", { value: v }, label)));
  el.value = value;
  return el;
};
const tick = (label, on, set) => h("label", {}, h("input", { type: "checkbox", checked: on, onchange: (e) => change(() => set(e.target.checked)) }), h("span", {}, label));

const newLock = (kind) => ({ kind, ask: "", ...{ code: { answer: "" }, word: { answers: [] }, choice: { questions: [{ q: "", o: ["", "", "", ""], c: -1 }] }, order: { items: ["", "", ""] }, match: { pairs: [["", ""], ["", ""], ["", ""]] }, arrows: { answer: "" }, item: { needs: [] }, tags: { spots: [] }, switches: { rows: [["", true], ["", false], ["", false]] }, scale: { goal: null, weights: [], load: "" }, clock: { answer: "" }, gauge: { min: 0, max: 100, step: 1, answer: null, unit: "" } }[kind] });
const ASKS = { code: "What the lock says", word: "Question", choice: "Before the questions", order: "What to put in order", match: "What to match", arrows: "What the lock says", item: "What the lock says", tags: "What to find", switches: "What the panel says", scale: "What the scale says", clock: "Question", gauge: "Question" };

function lockFields(thing) {
  const lock = thing.lock,
    id = thing.id;
  // An unfinished list was saved without its empty rows.
  if (lock.kind === "order") while (lock.items.length < 3) lock.items.push("");
  if (lock.kind === "match") while (lock.pairs.length < 3) lock.pairs.push(["", ""]);
  if (lock.kind === "choice" && !lock.questions.length) lock.questions.push(newLock("choice").questions[0]);
  if (lock.kind === "switches") while (lock.rows.length < 3) lock.rows.push(["", false]);
  const num = (key, label, hint, more = {}) => h("div", {}, field("f-" + key, label, input(key + id, lock[key], (v) => (lock[key] = v.trim() === "" || !Number.isFinite(Number(v)) ? null : Number(v)), { inputmode: "decimal", ...more }), hint));
  const parts = {
    code: () => field("f-answer", "Code", input("answer" + id, lock.answer, (v) => (lock.answer = v.replace(/\D/g, "").slice(0, 8)), { inputmode: "numeric", maxlength: "8" }), "2 to 8 digits"),
    word: () => field("f-answer", "Answers to accept", area("answer" + id, lock.answers.join("\n"), (v) => (lock.answers = v.split("\n").map((a) => a.trim()).filter(Boolean)), { rows: "2" }), "One to a line. Capitals and punctuation don’t matter."),
    arrows: () => [
      h("p", { class: "label" }, "Arrows ", h("small", {}, "3 to 8")),
      h("p", { id: "arrowsNow" }, lock.answer ? [...lock.answer].map((a) => ARROWS[a]).join(", ") : "None yet"),
      h("div", { class: "arrows", style: "margin-top: 6px" }, Object.entries(ARROWS).map(([a, name]) => btn(name, () => change(() => (lock.answer = arrowsOf(lock.answer + a).slice(0, 8))))), btn("Clear", () => change(() => (lock.answer = "")), "plain")),
    ],
    item: () => {
      const givers = mission.things.filter((t) => t !== thing && t.gives);
      return [h("p", { class: "label" }, "Items that open it"), givers.length ? h("div", { class: "ticks" }, givers.map((t) => tick(`${t.gives}, from “${nameOf(t, stage)}”`, lock.needs.includes(t.id), (on) => (lock.needs = on ? [...lock.needs, t.id] : lock.needs.filter((n) => n !== t.id))))) : h("p", { class: "hint" }, "No items yet."), newItem(thing)];
    },
    order: () => [
      h("p", { class: "label" }, "Items in the right order ", h("small", {}, "Students see them mixed up.")),
      h("div", { class: "rows" }, lock.items.map((item, i) => h("div", { class: "line" }, h("span", { class: "n" }, String(i + 1)), input("item" + id + i, item, (v) => (lock.items[i] = v), { maxlength: "160", "aria-label": `Item ${i + 1}` }), lock.items.length > 3 && cross(() => lock.items.splice(i, 1), `Remove item ${i + 1}`)))),
      lock.items.length < 8 && btn("Add an item", () => (change(() => lock.items.push("")), $(`[aria-label="Item ${lock.items.length}"]`)?.focus()), "plain"),
    ],
    match: () => [
      h("p", { class: "label" }, "Pairs ", h("small", {}, "Students see the right side mixed up.")),
      h("div", { class: "rows" }, lock.pairs.map((p, i) => h("div", { class: "line" }, [0, 1].map((k) => input("pair" + id + i + k, p[k], (v) => (p[k] = v), { maxlength: "160", "aria-label": `Pair ${i + 1}, ${k ? "right" : "left"} side` })), lock.pairs.length > 3 && cross(() => lock.pairs.splice(i, 1), `Remove pair ${i + 1}`)))),
      lock.pairs.length < 8 && btn("Add a pair", () => (change(() => lock.pairs.push(["", ""])), $(`[aria-label="Pair ${lock.pairs.length}, left side"]`)?.focus()), "plain"),
    ],
    choice: () => questionFields(lock.questions, id),
    tags: () => [
      h("p", { class: "label" }, "Objects students must find"),
      lock.spots.length ? h("ol", { class: "picked" }, lock.spots.map((s, i) => h("li", {}, h("span", {}, spotOf(stage, s).name), cross(() => lock.spots.splice(i, 1), "Remove " + spotOf(stage, s).name)))) : h("p", { class: "hint" }, "None yet."),
      h("div", { class: "actions", style: "margin-top: 6px" }, btn("Select objects in the room", () => arm({ tags: id }), "", { disabled: !room || lock.spots.length >= LIMITS.tags, "aria-pressed": String(placing?.tags === id) })),
      lock.spots.length > 1 && h("label", { class: "tick", style: "margin-top: 8px" }, h("input", { type: "checkbox", id: "f-ordered", checked: !!lock.ordered, onchange: (e) => change(() => (e.target.checked ? (lock.ordered = true) : delete lock.ordered)) }), h("span", {}, "The order matters")),
    ],
    switches: () => [
      h("p", { class: "label" }, "Statements ", h("small", {}, "Tick the true ones.")),
      h("div", { class: "rows ticks" }, lock.rows.map((r, i) => h("div", { class: "line" }, h("input", { type: "checkbox", checked: r[1], "aria-label": `Statement ${i + 1} is true`, onchange: (e) => change(() => (r[1] = e.target.checked)) }), input("row" + id + i, r[0], (v) => (r[0] = v), { maxlength: "110", "aria-label": `Statement ${i + 1}` }), lock.rows.length > 3 && cross(() => lock.rows.splice(i, 1), `Remove statement ${i + 1}`)))),
      lock.rows.length < 8 && btn("Add a statement", () => (change(() => lock.rows.push(["", false])), $(`[aria-label="Statement ${lock.rows.length}"]`)?.focus()), "plain"),
    ],
    scale: () => [
      h("div", { class: "row" }, num("goal", "Weight to balance"), h("div", {}, field("f-load", "Shown on the load", input("load" + id, lock.load, (v) => (lock.load = v), { maxlength: "40", placeholder: "3 × 4 + 5" }), "Optional"))),
      field("f-weights", "Weights students can use", input("weights" + id, lock.weights.join(", "), (v) => (lock.weights = v.split(/[,;\s]+/).map(Number).filter((n) => n > 0).slice(0, 8)), { placeholder: "2, 3, 5, 9, 12" }), "2 to 8 numbers"),
    ],
    clock: () => {
      const [hour, minute] = (lock.answer || "12:00").split(":");
      const set = (a, b) => (lock.answer = a + ":" + b);
      const two = (n) => String(n).padStart(2, "0");
      return [h("p", { class: "label" }, "Right time"), h("div", { class: "time" }, Object.assign(selectOf(Object.fromEntries(Array.from({ length: 12 }, (_, i) => ["" + (i + 1), "" + (i + 1)])), hour, (v) => set(v, minute)), { ariaLabel: "Hour" }), ":", Object.assign(minuteOf(two, minute, (v) => set(hour, v)), { ariaLabel: "Minutes" }))];
    },
    gauge: () => [
      h("div", { class: "row three" }, num("min", "Lowest"), num("max", "Highest"), num("step", "Step")),
      h("div", { class: "row" }, num("answer", "Right reading"), h("div", {}, field("f-unit", "Unit", input("unit" + id, lock.unit, (v) => (v.trim() ? (lock.unit = v) : delete lock.unit), { maxlength: "14", placeholder: "°F" }), "Optional"))),
    ],
  };
  const ask1 = field("f-ask", ASKS[lock.kind], area("ask" + id, lock.ask, (v) => (lock.ask = v), { maxlength: LIMITS.ask, rows: "2" }), lock.kind === "choice" ? "Optional" : "");
  return h(
    "fieldset",
    { class: "part" },
    h("legend", {}, LOCKS[lock.kind]),
    ask1,
    parts[lock.kind](),
    ["code", "word", "clock", "gauge"].includes(lock.kind) && stage.facts?.length ? h("div", { class: "actions", style: "margin-top: 8px" }, btn("Use something in the room", () => factBox(thing))) : null,
    lock.seen && h("p", { class: "hint", style: "margin-top: 8px" }, `Students read the answer on this: ${spotOf(stage, lock.seen).name}. `, btn("Remove", () => change(() => delete lock.seen), "plain")),
    lock.kind !== "item" && field("f-hint", "Hint", area("hint" + id, lock.hint, (v) => (v.trim() ? (lock.hint = v) : delete lock.hint), { rows: "2", maxlength: LIMITS.ask }), "Optional. After it, students can ask for the answer."),
    lock.kind !== "item" && lock.kind !== "choice" && field("f-why", "Explanation", area("why" + id, lock.why, (v) => (v.trim() ? (lock.why = v) : delete lock.why), { rows: "2", maxlength: LIMITS.ask }), "Optional. Students read this when they get it right."),
  );
}
// Things that can really be read or counted in the room, as ready questions.
function factBox(thing) {
  ask(
    "Use something in the room",
    h("p", {}, "Students can see each of these answers in the 3D room. They have to walk over and look."),
    h(
      "ul",
      { class: "facts" },
      stage.facts.map((f) =>
        h(
          "li",
          {},
          h("div", {}, h("b", {}, f.ask), h("small", {}, `${f.answer} · ${spotOf(stage, f.spot).name}`)),
          btn("Look", () => (box.close(), room?.goTo({ spot: f.spot }), banner(f.ask, () => (banner(""), factBox(thing)), "Back to the list")), "plain", { disabled: !room }),
          btn("Use", () => {
            box.close();
            change(() => {
              const was = thing.lock;
              const kind = /^\d{2,8}$/.test(f.answer) ? "code" : /^\d{1,2}:\d[05]$/.test(f.answer) ? "clock" : "word";
              thing.lock = { kind, ask: f.ask, seen: f.spot, ...(kind === "word" ? { answers: [f.answer, ...(f.also || [])] } : { answer: f.answer }), ...(was?.why ? { why: was.why } : {}) };
            });
          }),
        ),
      ),
    ),
  );
}
const cross = (go, label) => h("button", { type: "button", class: "x", "aria-label": label, title: label, onclick: () => change(go) }, "×");
const minuteOf = (two, value, set) => {
  const el = h("select", { onchange: () => change(() => set(el.value)) }, Array.from({ length: 12 }, (_, i) => h("option", { value: two(i * 5) }, two(i * 5))));
  el.value = value;
  return el;
};
// Questions in front of a lock. Students answer them, then work the lock.
function gateFields(thing) {
  const { gate } = thing;
  return h(
    "fieldset",
    { class: "part" },
    h("legend", {}, "Questions first"),
    h("p", { class: "hint" }, "Optional. Students answer these before they can touch the lock."),
    gate?.length ? questionFields(gate, thing.id + "g", () => delete thing.gate) : h("div", { class: "actions", style: "margin-top: 8px" }, btn("Add a question", () => (change(() => (thing.gate = [newLock("choice").questions[0]])), $(".gate-q textarea, [aria-label='Question 1'] textarea")?.focus()))),
  );
}
// The boxes for a list of questions. empty: what to do once none are left.
function questionFields(list, id, empty) {
  return [
      list.map((q, i) =>
        h(
          "div",
          { class: "q", role: "group", "aria-label": `Question ${i + 1}` },
          h("div", { class: "q-head" }, `Question ${i + 1}`, (list.length > 1 || empty) && cross(() => (list.splice(i, 1), !list.length && empty()), `Remove question ${i + 1}`)),
          area("q" + id + i, q.q, (v) => (q.q = v), { rows: "2", maxlength: LIMITS.ask, "aria-label": "Question" }),
          h("p", { class: "label" }, "Options ", h("small", {}, "Select the right answer.")),
          h(
            "div",
            { class: "rows" },
            [0, 1, 2, 3].map((k) =>
              h("div", { class: "line" }, h("input", { type: "radio", name: `right-${id}-${i}`, checked: q.c === k, "aria-label": `Option ${k + 1} is right`, onchange: () => change(() => (q.c = k), { form: false }) }), input("o" + id + i + k, q.o[k], (v) => ((q.o[k] = v), fillOptions(q)), { maxlength: "240", "aria-label": `Option ${k + 1}` })),
            ),
          ),
          h("label", {}, "Explanation ", h("small", {}, "Optional. Students read this after a wrong answer."), area("w" + id + i, q.w, (v) => (v.trim() ? (q.w = v) : delete q.w), { rows: "2", maxlength: LIMITS.ask, style: "margin-top: 5px; font-weight: 400" })),
        ),
      ),
      h(
        "div",
        { class: "actions", style: "margin-top: 0" },
        btn("Add a question", () => (change(() => list.push({ q: "", o: ["", "", "", ""], c: -1 })), $(`[aria-label="Question ${list.length}"] textarea`)?.focus()), "", { disabled: list.length >= LIMITS.questions }),
        btn("Paste questions", () =>
          ask(
            "Paste questions",
            quizReader((found, lost, say) => {
              const left = LIMITS.questions - list.filter((q) => q.q).length;
              if (found.length > left) return say(`One lock holds ${LIMITS.questions} questions. There is room for ${left} more.`);
              change(() => list.splice(0, list.length, ...list.filter((q) => q.q), ...found.map(({ q, o, c, w }) => ({ q, o, c, ...(w ? { w } : {}) }))));
              box.close();
              if (lost) banner(lostNote(lost) + " The others were added.", () => banner(""), "OK");
            }, "Add questions"),
          ),
        ),
      ),
  ];
}
// An item can be made here, inside any clue that doesn't hold one yet.
function newItem(thing) {
  const free = mission.things.filter((t) => t !== thing && !t.gives);
  if (!free.length) return h("p", { class: "hint" }, "Add another clue first. It will hold the item.");
  const name = h("input", { type: "text", id: "f-item", maxlength: "60", placeholder: "Brass key" });
  const from = h("select", { id: "f-from" }, free.map((t) => h("option", { value: t.id }, nameOf(t, stage))));
  const go = btn("Add item", () => {
    if (!name.value.trim()) return name.focus();
    change(() => {
      thingOf(mission, from.value).gives = name.value.trim();
      thing.lock.needs = [...thing.lock.needs, from.value];
    });
  });
  return h("div", { class: "new-item" }, h("div", {}, h("label", { for: "f-item" }, "New item"), name), h("div", {}, h("label", { for: "f-from" }, "Found in"), from), go);
}
// The boxes for options are always four. Empty ones go when it is cleaned.
const fillOptions = (q) => {
  for (let k = 0; k < 4; k++) q.o[k] ??= "";
};

function pictureField(thing) {
  const file = h("input", { type: "file", accept: "image/*", hidden: true });
  const note = h("p", { class: "note bad", role: "alert", hidden: true });
  file.onchange = async () => {
    try {
      const pic = await shrink(file.files[0]);
      change(() => (thing.pic = pic));
    } catch {
      note.hidden = false;
      note.textContent = "We can’t open this picture. Use a JPG or PNG file.";
    }
  };
  if (!thing.pic) return [h("div", { class: "actions" }, btn("Add a picture", () => file.click()), file), note];
  return h("div", { class: "pic-row" }, h("img", { src: thing.pic, alt: "" }), h("div", {}, h("label", { for: "f-alt", style: "margin-top: 0" }, "Describe it for students who can’t see it"), Object.assign(input("alt" + thing.id, thing.alt, (v) => (thing.alt = v), { maxlength: "300" }), { id: "f-alt" }), btn("Remove picture", () => change(() => (delete thing.pic, delete thing.alt)), "quiet")));
}
// Small enough to travel inside the link.
async function shrink(file) {
  const bitmap = await createImageBitmap(file);
  for (const [size, quality] of [[820, 0.62], [640, 0.55], [460, 0.5]]) {
    const k = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
    const canvas = h("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * k));
    canvas.height = Math.max(1, Math.round(bitmap.height * k));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL("image/webp", quality);
    const out = url.startsWith("data:image/webp") ? url : canvas.toDataURL("image/jpeg", quality);
    if (out.length < 90000 || size === 460) return out;
  }
}

// ---- Answer key ------------------------------------------------------------
function keyTable() {
  const order = check(playable()).order;
  return h(
    "table",
    { class: "key" },
    h("thead", {}, h("tr", {}, ["", "Where", "Question and answer", "What students find"].map((t) => h("th", {}, t)))),
    h(
      "tbody",
      {},
      order.map((t, i) => h("tr", {}, h("td", {}, String(i + 1)), h("td", {}, h("b", {}, nameOf(t, stage)), nameOf(t, stage) !== placeOf(t, stage) && [h("br"), placeOf(t, stage)], t.lock && [h("br"), h("small", {}, LOCKS[t.lock.kind])]), h("td", {}, t.gate && h("ol", {}, t.gate.map((q) => h("li", {}, q.q, h("br"), h("b", {}, q.o[q.c])))), t.lock?.kind === "choice" ? h("ol", {}, t.lock.questions.map((q) => h("li", {}, q.q, h("br"), h("b", {}, q.o[q.c])))) : t.lock ? [t.lock.ask && h("p", {}, t.lock.ask), h("b", {}, answerText(t, mission))] : ""), h("td", {}, [t.gives && h("p", {}, "Item: ", h("b", {}, t.gives)), t.text && h("p", {}, t.text), t.pic && h("p", {}, "Picture" + (t.alt ? ": " + t.alt : ""))]))),
    ),
  );
}
function keyBox() {
  ask("Answer key", h("p", {}, "In the order students can open things."), keyTable(), h("div", { class: "actions" }, btn("Print", () => (($("#print").replaceChildren(h("h1", {}, mission.title), h("p", {}, "Answer key. " + stage.name + "."), keyTable())), window.print()), "primary")));
  box.className = "wide-box";
}

// ---- Sharing ---------------------------------------------------------------
// Class sites and chat apps cut very long addresses short.
// Google Classroom takes links of about 2,000 characters.
const LONG = 8000,
  CLASSROOM = 2000;
async function shareBox() {
  if (picked || settings) select(null);
  const now = playable();
  const found = check(now);
  if (found.stops.length)
    return ask(
      "Not ready to share",
      h("p", {}, found.stops.length === 1 ? "Fix this first." : "Fix these first."),
      h("ul", { class: "checks" }, found.stops.map((s) => h("li", { class: "stop" }, h("button", { type: "button", class: "link", onclick: () => (box.close(), fixIt(s)) }, s.say)))),
    );
  // A ready-made mission nobody has changed needs only its room’s name.
  const same = SAMPLES.some((s) => s.mission.room === now.room && JSON.stringify(clean(s.mission).mission) === JSON.stringify(now));
  const link = new URL("play.html", location.href).href + (same ? "#ready=" + now.room.replace(".html", "") : "#m=" + (await pack(now)));
  remember(now);
  const field1 = h("input", { type: "text", readonly: true, value: link, id: "shareLink", onclick: (e) => e.target.select() });
  const copyIt = btn("Copy link", async () => ((await copy(link)) ? flash(copyIt, "Copied") : field1.select()), "primary");
  const pics = now.things.filter((t) => t.pic).length;
  const status = h("div", { class: "note", role: "status", hidden: true });
  const offline = btn("Download offline file", async () => {
    offline.disabled = true;
    status.hidden = false;
    const bar = h("progress", { max: "1", value: "0" });
    status.replaceChildren(bar);
    try {
      const { packMission } = await import("../archivePack.js");
      const blob = await packMission({ base: "./", mission: now, picture: stage.picture, progress: (n) => (bar.value = n) });
      save(blob, fileName(".html"));
      status.textContent = `Downloaded. The file is ${Math.round(blob.size / 1e6)} MB.`;
    } catch (error) {
      console.error(error);
      status.textContent = "The download stopped. Check the internet connection, then try again.";
    }
    offline.disabled = false;
  });
  ask(
    "Share",
    h("label", { for: "shareLink", style: "margin-top: 0" }, "Student link"),
    h("div", { class: "link-row" }, field1, copyIt),
    link.length > LONG
      ? h("p", { class: "note warn" }, `This link is very long${pics ? ` because it holds ${many(pics, "picture")}` : ""}. Some class sites cut long links short. Open it once from your class site to check, or share the mission file.`)
      : h("p", { class: "hint", style: "margin-top: 6px" }, "The whole mission is inside the link. Copy a new link after you make changes."),
    link.length > CLASSROOM && link.length <= LONG && h("p", { class: "note warn" }, "Google Classroom may refuse this link under Add link because it is long. Paste it into the assignment’s instructions, or into a Google Doc."),
    h("p", { class: "hint", style: "margin-top: 8px" }, "Anyone with the link can open a copy in Room Maker and see the answers."),
    h("h3", { style: "margin-top: 22px" }, "Other ways to share"),
    h("div", { class: "actions", style: "margin-top: 8px" }, btn("Download mission file", saveFile), offline),
    h("p", { class: "hint", style: "margin-top: 8px" }, "Students open the mission file at ", h("a", { href: "play.html", target: "_blank" }, "the student page"), ". The offline file holds the whole room and needs no internet."),
    status,
    h("h3", { style: "margin-top: 22px" }, "After class"),
    h("p", { class: "hint" }, "Students get a score code when they finish."),
    h("div", { class: "actions", style: "margin-top: 8px" }, btn("Class results", () => resultsBox())),
  );
}
// Score codes match the questions as they were in the link. Keep each set.
function remember(now) {
  const list = questionsOf(now).map(({ q, o, c }) => ({ q, o, c }));
  const same = JSON.stringify(list);
  const kept = (shelf.get(doc.id)?.shared || []).filter((s) => JSON.stringify(s) !== same);
  shelf.put({ id: doc.id, mission: slim(mission), shared: [...kept, list].slice(-8) });
}

window.maker = { get mission() { return mission; }, get room() { return room; }, select, pickSpot, get checked() { return check(playable()); }, lockProblem };
route();
