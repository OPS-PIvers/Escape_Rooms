// The mission builder page (builder.html). A plain script, not a module, so
// the page also opens from a folder. The questions are { t topic, q question,
// o options, c right option or -1 when it isn't picked yet, w explanation }.
const $ = (id) => document.getElementById(id);
const make = (tag, text, className) => {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
};
const plural = (n, one, more = one + "s") => n + " " + (n === 1 ? one : more);
const LIMIT = { q: 400, o: 160, w: 400 };

// ---- Which room ----------------------------------------------------------------
// The baked 3D rooms share one lesson format: questions on cards at the locks
// and on other objects, packed into one offline file.
const bakedRooms = {
  "archive.html": { name: "Night Shift", picture: "assets/archive/desk.webp", cards: "Ada’s cipher slips", end: "before students can leave", pack: "packArchive", file: "about 35 MB" },
  "lesson.html": { name: "The Last Lesson", picture: "assets/lesson/cover.webp", cards: "assignment cards", end: "before students can wait for dawn", pack: "packLesson", file: "about 28 MB" },
  "media.html": { name: "The Ghost Print Job", picture: "assets/media/cover.webp", cards: "research cards", end: "before students can leave their note", deadline: "the bell", pack: "packMedia", file: "about 32 MB" },
  "science_lab.html": { name: "Afterlight", picture: "assets/afterlight/bench.webp", cards: "station check cards", places: "six instruments", end: "before the final signal can be sent", sooner: "Moth drift closer to the reef", clock: "Time before Moth reaches the reef", pack: "packAfterlight", file: "about 18 MB" },
  // extras: which galleries are open, and the museum's own questions.
  "second_copy.html": { name: "The Second Copy", picture: "assets/second_copy/cover.webp", cards: "question cards", end: "before the storage door opens", deadline: "the bus", pack: "packSecondCopy", file: "about 45 MB", extras: "../second_copy/builder.js" },
};
const urlParams = new URLSearchParams(location.search);
const room = urlParams.get("room") || "archive.html";
const targetRoomFile = room === "classroom.html" ? "lesson.html" : room;
const baked = bakedRooms[targetRoomFile];
const roomName = baked ? baked.name : targetRoomFile === "classic_classroom.html" ? "Classic classroom" : targetRoomFile.replace(".html", "").replace(/^./, (c) => c.toUpperCase());
const local = location.protocol === "file:";
const here = document.currentScript.src;
const deadline = baked?.deadline || "dawn";

document.querySelector("h1").textContent = "Mission Builder: " + roomName;
document.title = "Mission Builder: " + roomName;
$("classicNote").classList.toggle("hidden", !!baked);
$("shareLinkSection").hidden = local;
$("localWarning").classList.toggle("hidden", !local);

let questions = [];
let editingIndex = -1;
const RECOMMENDED = 12;
let archiveLocks = 6;

if (baked) {
  $("roomPicture").src = baked.picture;
  $("roomPicture").hidden = false;
  for (const [page, r] of Object.entries(bakedRooms)) {
    $("roomSelect").add(new Option(r.name, page, false, page === targetRoomFile));
    if (page !== targetRoomFile) $("copyRoomSelect").add(new Option(r.name, page));
  }
  $("roomPick").hidden = false;
  $("roomSelect").onchange = (e) => {
    if (!settleForm()) return (e.target.value = targetRoomFile);
    location.href = builderFor(e.target.value) + (missionId && questions.length ? "&from=" + encodeURIComponent(missionId) : "");
  };
  $("guideLink").href = "guide.html?room=" + targetRoomFile;
  for (const id of ["guideLink", "resultsLink", "formSetup"]) $(id).hidden = false;
  $("archiveSettings").classList.remove("hidden");
  $("modeLabel").textContent = "How questions are used";
  $("minutesLabel").textContent = baked.clock || "Time until " + deadline;
  const select = $("modeSelect");
  select.textContent = "";
  select.add(new Option("Puzzles and questions", "layered"));
  select.add(new Option("Questions only, no lock puzzles", "quick"));
  select.add(new Option("Story only, no questions", "story"));
  const minutes = $("minutesSelect");
  minutes.value = "60";
  let minutesTouched = false;
  minutes.addEventListener("change", () => (minutesTouched = true));
  select.addEventListener("change", () => {
    if (!minutesTouched) minutes.value = select.value === "quick" ? "45" : "60";
    updatePoolNote();
  });
  $("modeHelp").textContent = `Questions appear on ${baked.cards} at ${baked.places || "six locks"} and on other objects. A wrong answer ${baked.sooner ? "makes " + baked.sooner : "brings " + deadline + " closer"}. Missed questions come back later. They must be answered ${baked.end}.`;
  $("archiveDownloadNote").textContent = "The file is " + baked.file + ".";
  $("archiveDownloadNote").classList.remove("hidden");
}
// A room's own settings, from its module: config() is what to add to the
// lesson's config, and open() puts a saved one back.
let extras = null;
const roomReady = baked?.extras
  ? import(new URL(baked.extras, here).href)
      .then((module) => {
        extras = module.settings({
          place: $("archiveSettings"),
          minutes: $("minutesSelect"),
          questions: () => questions,
          add: (more) => {
            questions.push(...more);
            renderList();
          },
          locks: (n) => {
            archiveLocks = n;
            updatePoolNote();
          },
        });
        $("archiveSettings").addEventListener("change", keepMission);
        return module.spare || [];
      })
      .catch(() => [])
  : Promise.resolve([]);

// ---- Notes on the page -----------------------------------------------------------
function say(id, text, kind = "") {
  const note = $(id);
  note.hidden = !text;
  note.className = "note " + kind;
  note.textContent = text;
}
async function copyText(text, box) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {}
  if (box) getSelection().selectAllChildren(box);
  return false;
}
function flash(button, text) {
  const was = (button.dataset.label ??= button.textContent);
  button.textContent = text;
  clearTimeout(button.timer);
  button.timer = setTimeout(() => (button.textContent = was), 2400);
}

// ---- Adding questions --------------------------------------------------------------
const TABS = ["paste", "write", "draft"];
function showTab(name) {
  // The form is on loan to the list while a question there is edited.
  if (name === "write" && editingIndex >= 0) {
    if (!settleForm()) return;
    renderList();
  }
  for (const t of TABS) {
    $("tab-" + t).setAttribute("aria-selected", t === name);
    $("tab-" + t).tabIndex = t === name ? 0 : -1;
    $("pane-" + t).hidden = t !== name;
  }
}
for (const [i, t] of TABS.entries()) {
  $("tab-" + t).onclick = () => showTab(t);
  $("tab-" + t).onkeydown = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const next = TABS[(i + step + TABS.length) % TABS.length];
    showTab(next);
    $("tab-" + next).focus();
  };
}

function importText() {
  const text = $("csvInput").value;
  if (!text.trim()) return say("importStatus", "Paste some questions first.", "warn");
  const { questions: found, skipped, borrowed, cut, keyed, of, head } = readPasted(text);
  const mark = (q) => JSON.stringify([q.q, q.o]);
  const have = new Set(questions.map(mark));
  const added = found.filter((q) => !have.has(mark(q)) && have.add(mark(q)));
  const twice = found.length - added.length;
  const unpicked = added.filter((q) => q.c < 0).length;
  questions.push(...added);
  renderList();
  // What still needs fixing stays in the box.
  $("csvInput").value = [...(skipped.length && head ? [head] : []), ...skipped.map((s) => s.raw)].join("\n");
  if (!found.length && !skipped.length) {
    $("csvInput").value = text;
    return say("importStatus", "No questions found. Put each option on its own line, starting with A, B, C or D.", "bad");
  }
  const total = found.length + skipped.length;
  const lines = [total === added.length ? plural(added.length, "question") + " added." : `${plural(total, "question")} found. ${added.length} added.`];
  if (twice) lines.push(plural(twice, "question") + (twice === 1 ? " was" : " were") + " already in your list.");
  if (borrowed) lines.push("The wrong options come from your other answers. Check that they make sense.");
  if (keyed) lines.push("Right answers came from your answer key. Check a few in the list below.");
  if (cut) lines.push(cut === 1 ? "One question had more than four options. Its extra wrong options were removed." : `${cut} questions had more than four options. Their extra wrong options were removed.`);
  if (unpicked) lines.push("Select the right answer for " + plural(unpicked, "question") + " in the list below.");
  if (skipped.length) lines.push(`${skipped.length} not added: ` + skipped.slice(0, 6).map((s) => `${of || "Row"} ${s.row} ${s.why}`).join(", ") + (skipped.length > 6 ? ", and more" : "") + ". " + (skipped.length === 1 ? "Fix it in the box, then add it again." : "Fix them in the box, then add them again."));
  say("importStatus", lines.join(" "), skipped.length ? "bad" : unpicked || borrowed ? "warn" : "good");
}
function readFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    // A Word file or a PDF is not text, whatever it is called.
    if (/\u0000|^PK\u0003|^%PDF/.test(reader.result)) return say("importStatus", "This file type can’t be read. Open the file, copy the questions and paste them here.", "bad");
    $("csvInput").value = reader.result;
    importText();
  };
  reader.readAsText(file);
}
$("importButton").onclick = importText;
$("fileButton").onclick = () => $("csvFileInput").click();
$("csvFileInput").onchange = (e) => {
  readFile(e.target.files[0]);
  e.target.value = "";
};
for (const kind of ["dragover", "dragleave", "drop"])
  $("csvInput").addEventListener(kind, (e) => {
    const files = [...(e.dataTransfer?.types || [])].includes("Files");
    $("csvInput").classList.toggle("over", files && kind === "dragover");
    if (!files) return;
    e.preventDefault();
    if (kind === "drop") readFile(e.dataTransfer.files[0]);
  });
function save(blob, name) {
  const a = make("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
$("templateButton").onclick = () =>
  save(
    new Blob(["\ufeffTopic,Question,Option 1,Option 2,Option 3,Option 4,Correct Answer (1-4),Explanation\r\nMath,What is 2 + 2?,3,4,5,6,2,Two pairs make four.\r\nBiology,Is a whale a fish?,Yes,No,,,2,Whales are mammals. They breathe air."], { type: "text/csv;charset=utf-8" }),
    "escape_room_template.csv",
  );

function aiPrompt() {
  const count = Math.max(4, Math.min(40, Number($("aiCount").value) || 14));
  const grade = $("aiGrade").value.trim();
  return `Write ${count} multiple choice questions for a classroom escape room.
Topic: ${$("aiTopic").value.trim() || "[your topic]"}${grade ? "\nStudents: " + grade : ""}

Rules:
- Give each question exactly four options. Only one is right.
- Base the wrong options on mistakes students really make.
- Keep all four options about the same length. Spread the right answers evenly over A, B, C and D.
- Each question must make sense on its own, with no picture or reading passage.
- Keep questions under 300 characters, options under 120 and explanations under 300.
- The explanation says why the right answer is right, in words these students understand.
- Check every fact and every answer.

Use exactly this layout for every question, with no other text:

1. Question
A) Option
B) Option
C) Option
D) Option
Answer: B
Explanation: One or two sentences.`;
}
$("aiCopy").onclick = async () => {
  if (!$("aiTopic").value.trim()) {
    say("aiStatus", "Say what the questions should cover.", "warn");
    return $("aiTopic").focus();
  }
  const text = aiPrompt();
  if (await copyText(text)) {
    flash($("aiCopy"), "Copied");
    return say("aiStatus", "Check every question before class. AI tools make mistakes.");
  }
  say("aiStatus", "Select this prompt and copy it.");
  const box = make("textarea", text, "big");
  box.readOnly = true;
  $("aiStatus").append(box);
  box.select();
};

// ---- The question form ----------------------------------------------------------------
const optionBoxes = [...document.querySelectorAll(".qOpt")];
const rightOne = () => document.querySelector('input[name="right"]:checked');
const typed = () => JSON.stringify([$("qText").value, $("qTitle").value, $("qWhy").value, optionBoxes.map((b) => b.value), rightOne()?.value]);
const blank = typed();
// What the form held when it opened, and a new question set aside meanwhile.
let before = blank, draft = null;
function fillForm([q, t, w, o, c]) {
  $("qText").value = q;
  $("qTitle").value = t;
  $("qWhy").value = w || "";
  optionBoxes.forEach((box, i) => (box.value = o[i] ?? ""));
  const right = document.querySelector(`input[name="right"][value="${c}"]`);
  if (right) right.checked = true;
}
function clearForm() {
  const back = editingIndex >= 0 && draft;
  editingIndex = -1;
  $("pane-write").append($("editor"));
  $("editor").reset();
  $("editor").classList.remove("editor");
  $("formTitle").hidden = $("cancelButton").hidden = true;
  $("addButton").textContent = "Add question";
  say("formStatus", "");
  before = blank;
  draft = null;
  if (back) fillForm(JSON.parse(back));
}
// Before the form moves on: changes to a question in the list are saved. False
// when they can't be yet. The form then says why.
function settleForm() {
  if (editingIndex < 0) return true;
  if (typed() === before) {
    clearForm();
    return true;
  }
  if (saveForm()) return true;
  $("editor").scrollIntoView({ block: "center" });
  $("qText").focus({ preventScroll: true });
  return false;
}
addEventListener("beforeunload", (e) => {
  if (typed() !== before) e.preventDefault();
});
function editQuestion(idx) {
  if (!settleForm()) return;
  const aside = typed() === blank ? null : typed();
  clearForm();
  draft = aside;
  const q = questions[idx];
  editingIndex = idx;
  if (draft) $("editor").reset();
  fillForm([q.q, q.t, q.w, q.o, q.c]);
  before = typed();
  $("formTitle").textContent = "Edit question " + (idx + 1);
  $("formTitle").hidden = $("cancelButton").hidden = false;
  $("addButton").textContent = "Save question";
  renderList();
  $("qText").focus();
}
// Puts the form's question in the list. False when something is missing.
function saveForm() {
  const filled = optionBoxes.map((b) => b.value.trim());
  const q = $("qText").value.trim();
  const at = rightOne() ? Number(rightOne().value) : -1;
  const problem = !q ? "Write the question." : filled.filter(Boolean).length < 2 ? "Write at least two options." : at < 0 || !filled[at] ? "Select the right answer." : "";
  if (problem) {
    say("formStatus", problem, "bad");
    return false;
  }
  const w = $("qWhy").value.trim();
  const fresh = { t: $("qTitle").value.trim(), q, o: filled.filter(Boolean), c: filled.slice(0, at).filter(Boolean).length, ...(w ? { w } : {}) };
  if (editingIndex >= 0) questions[editingIndex] = fresh;
  else questions.push(fresh);
  clearForm();
  return true;
}
$("editor").onsubmit = (e) => {
  e.preventDefault();
  const place = editingIndex;
  if (!saveForm()) return;
  renderList();
  if (place >= 0) document.querySelector(`[data-edit="${place}"]`)?.focus();
  else $("qText").focus();
};
$("cancelButton").onclick = () => {
  const place = editingIndex;
  clearForm();
  renderList();
  document.querySelector(`[data-edit="${place}"]`)?.focus();
};

// ---- The list --------------------------------------------------------------------------
// What a question still needs before students can have it.
const needs = (q) =>
  q.c < 0 ? "Select the right answer."
  : q.q.length > LIMIT.q ? `Shorten the question to ${LIMIT.q} characters.`
  : q.o.some((o) => o.length > LIMIT.o) ? `Shorten the options to ${LIMIT.o} characters each.`
  : (q.w || "").length > LIMIT.w ? `Shorten the explanation to ${LIMIT.w} characters.`
  : "";
function renderList() {
  const list = $("qList");
  // Keep what is typed in the form while the list is drawn again around it.
  const editor = $("editor");
  if (list.contains(editor)) $("pane-write").append(editor);
  editor.classList.toggle("editor", editingIndex >= 0);
  $("qCount").textContent = questions.length;
  list.textContent = "";
  if (!questions.length) list.append(make("p", "No questions yet. Paste a quiz above to start.", "empty"));
  if (!questions.length && from) {
    const offer = make("p", `Your ${plural(from.questions.length, "question")} for ${bakedRooms[from.room].name} ${from.questions.length === 1 ? "is" : "are"} still saved there.`, "empty");
    const bring = make("button", "Copy to this room", "btn");
    bring.type = "button";
    bring.onclick = () => {
      if (!$("lessonTitle").value.trim()) $("lessonTitle").value = from.title || "";
      questions.push(...structuredClone(from.questions));
      renderList();
      document.querySelector("[data-edit]")?.focus();
    };
    offer.append(document.createElement("br"), bring);
    list.append(offer);
  }
  questions.forEach((q, idx) => {
    if (idx === editingIndex) return list.append(editor);
    const row = make("div", undefined, "question");
    row.id = "question-" + idx;
    const words = make("div", undefined, "words");
    if (q.t) words.append(make("div", q.t, "topic"));
    words.append(make("strong", q.q));
    const set = make("fieldset");
    set.setAttribute("aria-label", "Right answer to question " + (idx + 1));
    q.o.forEach((o, i) => {
      const label = make("label");
      const radio = make("input");
      radio.type = "radio";
      radio.name = "answer-" + idx;
      radio.checked = i === q.c;
      radio.onchange = () => {
        q.c = i;
        row.querySelector(".fix")?.remove();
        const fix = needs(q);
        if (fix) words.append(make("p", fix, "fix"));
        listChanged();
      };
      label.append(radio, make("span", o));
      set.append(label);
    });
    words.append(set);
    if (q.w) words.append(make("p", q.w, "why"));
    if (needs(q)) words.append(make("p", needs(q), "fix"));
    const buttons = make("div", undefined, "do");
    const edit = make("button", "Edit", "btn btn-plain"), drop = make("button", "Delete", "btn btn-quiet");
    edit.type = drop.type = "button";
    edit.dataset.edit = idx;
    edit.setAttribute("aria-label", "Edit question " + (idx + 1));
    drop.setAttribute("aria-label", "Delete question " + (idx + 1));
    edit.onclick = () => editQuestion(idx);
    drop.onclick = () => deleteQuestion(idx);
    buttons.append(edit, drop);
    row.append(make("span", idx + 1 + ".", "n"), words, buttons);
    list.append(row);
  });
  listChanged();
}
function listChanged() {
  const broken = questions.filter(needs).length;
  $("nextFix").hidden = !broken;
  $("nextFix").textContent = "Go to next problem (" + broken + ")";
  say("shareStatus", "");
  updatePoolNote();
  keepMission();
}
$("nextFix").onclick = () => {
  const row = $("question-" + questions.findIndex(needs));
  row?.scrollIntoView({ block: "center" });
  row?.querySelector("input")?.focus({ preventScroll: true });
};
// The mission that was open when the teacher changed rooms.
const left = urlParams.get("from") && missionStore.get(urlParams.get("from"));
const from = left && bakedRooms[left.room] && left.questions.length ? left : null;
let gone = null;
function deleteQuestion(idx) {
  const [q] = questions.splice(idx, 1);
  gone = { q, idx };
  // The question in the form keeps its place, or leaves with this one.
  if (idx === editingIndex) clearForm();
  else if (idx < editingIndex) $("formTitle").textContent = "Edit question " + editingIndex--;
  renderList();
  const note = $("goneNote");
  note.textContent = "Question deleted.";
  const undo = make("button", "Undo", "btn btn-plain");
  undo.type = "button";
  undo.onclick = () => {
    questions.splice(gone.idx, 0, gone.q);
    if (editingIndex >= gone.idx) $("formTitle").textContent = "Edit question " + (++editingIndex + 1);
    note.hidden = true;
    renderList();
    document.querySelector(`[data-edit="${gone.idx}"]`)?.focus();
  };
  note.append(undo);
  note.hidden = false;
  undo.focus({ preventScroll: true });
}

const archiveMode = () => $("modeSelect").value;
function updatePoolNote() {
  if (!baked) return;
  const n = questions.length;
  const [kind, text] =
    archiveMode() === "story" ? ["", "Story only. Students won’t see your questions."]
    : n < 4 ? [n ? "bad" : "", `${n} of at least 4 questions. 12 or more is recommended.`]
    : n < RECOMMENDED ? ["warn", `${n} questions. Some will repeat after wrong answers. Add ${RECOMMENDED - n} more to avoid repeats.`]
    : ["", `${n} questions. Enough for all ${archiveLocks} ${baked.places ? "instruments" : "locks"}. Each student gets them in a different order.`];
  $("poolNote").className = "note " + kind;
  $("poolNote").textContent = text;
}

// ---- Missions kept in this browser -----------------------------------------------------
// The open mission's id is in the address, so a refresh brings it back.
let missionId = urlParams.get("mission");
// Nothing is saved until the open mission has been read.
let opening = true;
const builderFor = (page, id) => "builder.html?room=" + encodeURIComponent(page) + (id ? "&mission=" + encodeURIComponent(id) : "");

// The settings the open mission was saved with.
let opened = {};
function buildPayload() {
  const mode = $("modeSelect").value || "classic";
  if (!baked) return { config: { mode }, questions };
  const config = { mode, minutes: Number($("minutesSelect").value) };
  const title = $("lessonTitle").value.trim();
  if (title) config.title = title;
  // When a script didn't load, its settings stay as they were saved.
  const form = cleanForm ? formOf($("formInput").value) : $("formInput").value.trim() && opened.form;
  if (form) config.form = form;
  if (extras) Object.assign(config, extras.config());
  else if (baked.extras) for (const key in opened) if (!["mode", "minutes", "title", "form"].includes(key)) config[key] = opened[key];
  return { config, questions: mode === "story" ? [] : questions };
}
// The link on the page is only good for the questions it was made from.
let linkFor = "";
function keepMission() {
  if (opening) return;
  if (linkFor && linkFor !== JSON.stringify(buildPayload())) {
    linkFor = "";
    $("linkContainer").classList.add("hidden");
  }
  const title = $("lessonTitle").value.trim();
  if (!missionId && !questions.length && !title) return;
  if (!missionId) {
    missionId = missionStore.newId();
    history.replaceState(null, "", builderFor(targetRoomFile, missionId));
  }
  // Leaving a field repeats its last change. Drawing the list again then
  // would take a button away from under a click.
  const { config } = buildPayload();
  const old = missionStore.get(missionId);
  if (old && JSON.stringify([title, config, questions]) === JSON.stringify([old.title || "", old.config, old.questions])) return;
  const kept = missionStore.save({ id: missionId, room: targetRoomFile, title, config, questions });
  $("saveState").classList.toggle("bad", !kept);
  $("saveState").textContent = kept ? "Saved in this browser." : "This browser can’t save your mission. Keep a copy of the student link.";
  listMissions();
}
function listMissions() {
  const box = $("missionList");
  box.textContent = "";
  const list = missionStore.inRoom(targetRoomFile);
  for (const m of list) {
    const row = make("div", undefined, "saved-mission");
    const words = make("div");
    const saved = new Date(m.saved).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    words.append(make("strong", m.title || "Untitled mission"), make("br"), make("small", plural(m.questions.length, "question") + " · Saved " + saved));
    const buttons = make("div");
    const button = (text, kind, run) => {
      const b = make("button", text, "btn " + kind);
      b.type = "button";
      b.onclick = run;
      buttons.append(b);
    };
    if (m.id === missionId) buttons.append(make("span", "Current", "tag"));
    else button("Open", "btn-plain", () => (location.href = builderFor(m.room, m.id)));
    button("Delete", "btn-quiet", () => {
      if (!confirm(`Delete "${m.title || "Untitled mission"}" from this browser? Links you already shared keep working.`)) return;
      missionStore.remove(m.id);
      if (m.id === missionId) location.href = builderFor(m.room);
      else listMissions();
    });
    row.append(words, buttons);
    box.append(row);
  }
  const current = missionId && list.some((m) => m.id === missionId);
  if (current) {
    const fresh = make("a", "New mission", "btn");
    fresh.href = builderFor(targetRoomFile);
    fresh.style.marginTop = "12px";
    box.append(fresh);
  }
  $("copyRoom").hidden = !baked || !current || !questions.length;
}
$("copyRoomButton").onclick = () => {
  const id = missionStore.newId();
  const { mode, minutes, form } = buildPayload().config;
  const config = { mode, minutes, ...(form ? { form } : {}) };
  if (missionStore.save({ id, room: $("copyRoomSelect").value, title: $("lessonTitle").value.trim(), config, questions })) location.href = builderFor($("copyRoomSelect").value, id);
  else $("saveState").textContent = "This browser can’t save a copy.";
};
function openLink() {
  const found = missionStore.readLink($("missionLink").value);
  if (!found) return say("linkStatus", "This link has no mission in it. Copy the whole link and try again.", "bad");
  const title = String(found.config.title || "");
  const same = missionStore.find(found.room, title, found.questions);
  const id = same?.id || missionStore.newId();
  if (!same && !missionStore.save({ id, room: found.room, title, config: found.config, questions: found.questions, shared: [found.questions] })) return say("linkStatus", "This mission couldn’t be opened. Try a different browser.", "bad");
  location.href = builderFor(found.room, id);
}
$("openLinkButton").onclick = openLink;
$("missionLink").onkeydown = (e) => e.key === "Enter" && openLink();

// Puts a saved mission on the page.
function fill(m) {
  opening = true;
  const pick = (id, value) => {
    if ([...$(id).options].some((o) => o.value === String(value))) $(id).value = String(value);
  };
  opened = m.config || {};
  $("lessonTitle").value = m.title || "";
  pick("modeSelect", m.config?.mode);
  extras?.open?.(m.config || {});
  pick("minutesSelect", m.config?.minutes);
  $("formInput").value = m.config?.form || "";
  checkForm();
  questions.splice(0, questions.length, ...structuredClone(m.questions));
  if (editingIndex >= 0) clearForm();
  $("goneNote").hidden = true;
  renderList();
  opening = false;
}
// Another tab changed this mission: show what it saved, or this tab would put
// the old questions back.
addEventListener("storage", (e) => {
  if (opening || !missionId || (e.key !== null && e.key !== missionStore.KEY)) return;
  const m = missionStore.get(missionId);
  if (!m) location.href = builderFor(targetRoomFile);
  else if (JSON.stringify([m.title || "", m.config, m.questions]) !== JSON.stringify([$("lessonTitle").value.trim(), buildPayload().config, questions])) fill(m);
  listMissions();
});

// ---- Sharing ------------------------------------------------------------------------------
// Whether students can have it. Says what is missing if not.
function enoughQuestions() {
  if (baked && archiveMode() === "story") return true;
  const place = editingIndex;
  if (!settleForm()) {
    say("shareStatus", `Finish editing question ${place + 1} first.`, "bad");
    return false;
  }
  if (place >= 0) renderList();
  const broken = questions.filter(needs).length;
  const text = questions.length < 4 ? `Add ${4 - questions.length} more ${questions.length === 3 ? "question" : "questions"} first.` : broken ? `${plural(broken, "question")} in your list ${broken === 1 ? "needs" : "need"} fixing first.` : "";
  say("shareStatus", text || (typed() === blank ? "" : "The question you wrote isn’t in your list yet. Select Add question to include it."), text ? "bad" : "warn");
  return !text;
}
// UTF-8 safe, so accents, symbols and other alphabets survive.
function encodePayload(payload) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return encodeURIComponent(btoa(binary));
}
function generateLink() {
  if (!enoughQuestions()) return "";
  const encoded = encodePayload(buildPayload());
  const path = location.pathname.replace(/[^/]*$/, "") + targetRoomFile;
  // The host refuses an address over about 8,190 characters. What follows #
  // stays in the browser, so a long lesson goes there.
  const long = !!baked && (path + "?data=" + encoded).length > 7000;
  const url = location.origin + path + (long ? "#data=" : "?data=") + encoded;
  $("longLink").classList.toggle("hidden", !long);
  $("linkContainer").classList.remove("hidden");
  $("outputLink").textContent = url;
  linkFor = JSON.stringify(buildPayload());
  missionStore.share(missionId, buildPayload().questions);
  return url;
}
$("copyLink").onclick = async () => {
  const url = generateLink();
  if (url) flash($("copyLink"), (await copyText(url, $("outputLink"))) ? "Copied" : "Press Ctrl+C to copy");
};
$("tryLink").onclick = (e) => {
  const url = generateLink();
  if (url) $("tryLink").href = url;
  else e.preventDefault();
};

// The teacher's own Google Form: the same test the rooms use (archiveQuiz.js).
let cleanForm = null;
const formOf = (value) => (cleanForm && value.trim() ? cleanForm(value) : "");
function checkForm() {
  const value = $("formInput").value.trim();
  const good = formOf(value);
  $("formState").textContent = good ? ": on" : "";
  say(
    "formNote",
    !value || !cleanForm ? ""
    : good ? "Students will see a Submit score button."
    : /^https:\/\/(docs\.google\.com\/(a\/[^/]+\/)?forms|forms\.gle)\//.test(value) ? "This link isn’t pre-filled. Follow the steps above and type CODE as the answer to Score code."
    : "Paste a pre-filled link from Google Forms.",
    good ? "good" : "bad",
  );
}
$("formInput").addEventListener("input", () => {
  checkForm();
  keepMission();
});

async function downloadArchive() {
  const status = $("packStatus"), bar = status.querySelector("progress"), label = status.querySelector("span"), button = $("downloadButton");
  status.classList.remove("hidden");
  button.disabled = true;
  try {
    const packer = await import(new URL("../archivePack.js", here).href);
    const payload = buildPayload();
    const blob = await packer[baked.pack]({
      base: "./",
      lesson: payload.config.mode === "story" && !baked.extras ? null : payload,
      progress: (fraction, text) => {
        bar.value = fraction;
        label.textContent = text;
      },
    });
    missionStore.share(missionId, payload.questions);
    const slug = (payload.config.title || baked.name).replace(/[^\w -]+/g, "").trim().replace(/\s+/g, "-") || baked.name.replace(/\s+/g, "-");
    save(blob, slug + ".html");
    label.textContent = `Saved ${slug}.html (${(blob.size / 1048576).toFixed(0)} MB). It works offline from a shared drive or a USB stick.`;
  } catch (e) {
    label.textContent = "The file couldn’t be built. Check your internet connection and try again.";
    console.error(e);
  } finally {
    button.disabled = false;
  }
}
// The classic rooms: the page with the questions written into it.
async function downloadClassic() {
  try {
    const response = await fetch(targetRoomFile);
    if (!response.ok) throw new Error("Could not find " + targetRoomFile);
    const html = await response.text();
    const json = JSON.stringify(buildPayload()).replace(/<\/script/gi, "<\\/script");
    const at = html.indexOf('<script type="module" src="assets/js/');
    if (at < 0) throw new Error("Could not find insertion point in " + targetRoomFile);
    const base = location.href.replace(/[^/]*$/, "");
    const page = (html.slice(0, at) + "<script>window.CUSTOM_GAME_DATA = " + json + ";</" + "script>\n    " + html.slice(at)).replace(/(src|href)="assets\//g, `$1="${base}assets/`);
    save(new Blob([page], { type: "text/html" }), `My${roomName}Mission.html`);
  } catch (e) {
    say("shareStatus", "The file couldn’t be built. Try again.", "bad");
    console.error(e);
  }
}
$("downloadButton").onclick = () => {
  if (enoughQuestions()) baked ? downloadArchive() : downloadClassic();
};

// ---- Start ----------------------------------------------------------------------------------
async function openMission() {
  const [spare, quiz] = await Promise.all([roomReady, import(new URL("../archiveQuiz.js", here).href).catch(() => ({}))]);
  cleanForm = quiz.cleanForm || null;
  const m = missionId && missionStore.get(missionId);
  if (m && m.room === targetRoomFile) fill(m);
  else {
    missionId = null;
    // Most teachers use one form for everything: bring the last one along.
    const last = Object.keys(bakedRooms).flatMap((page) => missionStore.inRoom(page)).sort((a, b) => b.saved - a.saved)[0];
    if (baked && last?.config?.form) $("formInput").value = last.config.form;
    opening = false;
    renderList();
  }
  checkForm();
  listMissions();
  for (const id of ["modeSelect", "minutesSelect", "lessonTitle"]) $(id).addEventListener("change", keepMission);
  $("lessonTitle").addEventListener("input", keepMission);
  if (!baked) return;
  // A page opened from a folder can't load the results.
  const { results } = await import(new URL("results.js", here).href).catch(() => ({}));
  if (!results) {
    const card = make("div", undefined, "card");
    card.id = "classResults";
    card.append(make("h2", "Class results"), make("p", "Class results only work from the website."));
    return $("resultsPlace").append(card);
  }
  results({
    place: $("resultsPlace"),
    room: targetRoomFile,
    questions: () => questions,
    shared: () => missionStore.get(missionId)?.shared || [],
    others: () => Object.keys(bakedRooms).flatMap((page) => missionStore.inRoom(page)).filter((x) => x.id !== missionId),
    open: (id) => (location.href = builderFor(missionStore.get(id).room, id)),
    spare,
  });
}
showTab("paste");
openMission();
