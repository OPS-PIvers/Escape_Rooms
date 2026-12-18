// The Second Copy: game state, puzzles and the page around the museum.
// Forked from the media center's main.js: the same dialogs, notebook,
// hints, question cards, pause and endings, around a different story.
import { lookSetting } from "../kit/look.js";
import { createView } from "./view.js";
import { makeCase, newGame, readGame, saveGame, useGameKey, BAYS, TAGS, TRAY, PLATES, CHANNELS, SEAS, SEA_OF, BOX_CODE, BOX_START } from "./case.js";
import { findLesson, readLesson, lessonKey, newQuiz, view, reveal, readDelay, answer, strike, clearOthers, outstanding, report } from "../archiveQuiz.js";
import { documents, looks, trail, itemNames, esc, endings, plateText, tagHtml, HERE } from "./story.js";
import { BANK } from "./bank.js";
import { sound, toggleSound, startSound } from "./sound.js";
import { asset } from "../archiveModel.js";

const $ = (s) => document.querySelector(s);
const dialog = $("dialog"),
  article = $("article");
const enter = $("#enter");
let room,
  s,
  c,
  docs,
  timer,
  basicsTimer,
  finish = false;
// A teacher's lesson replaces the built-in bank. Without one, the room
// uses the bank's questions for the galleries built so far (I, II and III).
const teacher = findLesson(window);
const lesson =
  teacher ||
  readLesson({
    questions: BANK.filter((q) => q.g <= 3),
    config: { mode: "layered", minutes: 45, title: "Minnesota history review" },
  });
if (teacher) useGameKey(lessonKey(teacher, "second-copy-lesson-"));
const saved = readGame();

function save() {
  if (s) saveGame(s);
}
function toast(text) {
  clearTimeout(timer);
  $("#toast").textContent = text;
  if (text) timer = setTimeout(() => ($("#toast").textContent = ""), 3800);
}
function action(text, fn) {
  const b = document.createElement("button");
  b.textContent = text;
  b.onclick = fn;
  article.append(b);
  return b;
}
function show(title, html = "", style = "", eyebrow = HERE) {
  room?.settle();
  dialog.className = style;
  dialog.onkeydown = null;
  html = html.replace(/src="(assets\/[^"]+)"/g, (_, path) => 'src="' + asset(path) + '"');
  article.innerHTML = "<small>" + eyebrow + '</small><h2 id="title">' + title + "</h2>" + html;
  $("#close").hidden = finish;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function dismiss() {
  if (!finish) dialog.close();
}
$("#close").onclick = dismiss;
dialog.addEventListener("cancel", (e) => {
  if (finish) e.preventDefault();
});
dialog.addEventListener("close", () => {
  save();
  room?.refresh();
});
function learn(id) {
  if (!s.seen.includes(id)) s.seen.push(id);
  save();
}
function changed() {
  save();
  room?.refresh();
}

// ---- Question cards -----------------------------------------------------------
// Each card carries one question with a number beside every answer. Tapping
// the right answer's number frees the lock. In Layered mode the lock's own
// puzzle comes first; in Quick mode the card alone opens it.
const LOCKS = ["relief", "ledger", "map"];
const FINAL = "store";
const lockNames = {
  relief: "The relief table’s drawer",
  ledger: "The trader’s strongbox",
  map: "The map table’s drawer",
  store: "The storage door",
};
let cardTimer;
function minutesText(n) {
  n = Math.round(n);
  return n + (n === 1 ? " minute" : " minutes");
}
function questionCard(lock, onSet) {
  const box = document.createElement("section");
  box.className = "slip lesson-card";
  box.dataset.lock = lock;
  box.setAttribute("aria-label", "Question card");
  article.append(box);
  const alive = () => box.isConnected && dialog.open;
  function sealed(note) {
    box.classList.add("set");
    box.innerHTML = '<small>Question card</small><p class="slip-set">' + (note || "Answered. The card has a green check on it.") + "</p>";
  }
  function render(note = "") {
    clearInterval(cardTimer);
    clearTimeout(cardTimer);
    if (lock !== FINAL && s.quiz.solved[lock]) return sealed();
    const v = view(s.quiz, lesson, lock);
    const wait = s.quiz.until - Date.now();
    const hidden = wait > 0 || !s.quiz.cards[lock].shown;
    const left = hintBudget - s.hintLog.length;
    box.innerHTML =
      "<small>Question card" +
      (v.topic ? " &nbsp;·&nbsp; " + esc(v.topic) : "") +
      '</small><p class="slip-q">' +
      esc(v.question) +
      '</p><ol class="slip-a"' +
      (hidden ? " hidden" : "") +
      ">" +
      v.answers.map((a) => "<li" + (a.struck ? ' class="struck"' : "") + "><b>" + a.figure + "</b><span>" + esc(a.text) + "</span></li>").join("") +
      "</ol>" +
      (hidden ? '<p class="slip-wait">Read the question. The answers appear in a moment.</p>' : "") +
      '<p class="ward-label" id="slate-' +
      lock +
      '">Tap the number beside the right answer.</p><div class="ward slate" role="group" aria-labelledby="slate-' +
      lock +
      '">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map((f) => '<button data-figure="' + f + '">' + f + "</button>").join("") +
      '</div><output class="slip-out" aria-live="polite">' +
      note +
      "</output>";
    const figures = box.querySelectorAll(".slate button");
    figures.forEach((b) => (b.onclick = () => choose(Number(b.dataset.figure))));
    const struck = v.answers.filter((a) => a.struck).length;
    if (!hidden && left > 0 && struck < 2) {
      const help = document.createElement("button");
      help.className = "slip-hint";
      help.textContent = "Cross out a wrong answer (hint · " + left + " left)";
      help.onclick = () => {
        if (strike(s.quiz, lesson, lock) < 0) return;
        s.hintLog.push("card:" + lock);
        s.hints = s.hintLog.length;
        sound("paper");
        save();
        render();
      };
      box.append(help);
    }
    if (!hidden && lock !== FINAL) box.append(pin("card:" + lock));
    const out = box.querySelector(".slip-out");
    figures.forEach((b) => (b.disabled = hidden));
    if (wait > 0) {
      const count = () => {
        if (!alive()) return clearInterval(cardTimer);
        const seconds = Math.ceil((s.quiz.until - Date.now()) / 1000);
        if (seconds <= 0) return render(note);
        out.textContent = (note ? note + " " : "") + "Slow down. Wait " + seconds + " s and read it again.";
      };
      count();
      cardTimer = setInterval(count, 250);
    } else if (hidden)
      cardTimer = setTimeout(() => {
        if (!alive()) return;
        reveal(s.quiz, lock, Date.now());
        save();
        render(note);
      }, readDelay);
  }
  function choose(figure) {
    if (Date.now() < s.quiz.until) return;
    const result = answer(s.quiz, lesson, lock, figure, Date.now());
    if (result.correct) {
      sound("chalk");
      save();
      sealed("You tap " + figure + ". Right!");
      onSet?.();
      return;
    }
    // The bus leaves sooner, but never without a little time to act.
    if (s.limit) s.limit = Math.max(s.elapsed + 30, s.limit - result.penalty);
    sound("locked");
    save();
    tick();
    render(
      "Not that one. The card flips over to a different question." +
        (s.limit ? " You lose " + minutesText((result.penalty / s.limit) * PERIOD) + "." : "") +
        (result.flagged ? " Slow down and read it properly." : ""),
    );
  }
  render();
}
function warded(lock, title, eyebrow, open) {
  if (s.quiz.solved[lock]) return open();
  show(title, "", "paper look warded", eyebrow);
  questionCard(lock, () => setTimeout(() => dialog.open && open(), 900));
  action("Step back", dismiss);
}
const quick = () => lesson.mode === "quick";
// Cards aren't only on the locks: about half of the ordinary labels carry
// one too, so a card says nothing about whether the thing matters.
const unscreened = new Set(["frame", "bench", "partition", "fire-doors", "stanchions", "crates", "shelving", "worktop", "keypad", "timeline-title"]);
function screened(key) {
  if (unscreened.has(key.replace(/^look:/, ""))) return false;
  let h = (s.seed ^ 0x2545f491) >>> 0;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  return ((h ^ (h >>> 12)) >>> 0) % 100 < 50;
}
function cardName(key) {
  if (lockNames[key]) return lockNames[key];
  const v = entry(key);
  return (v?.[0] || "This").replace(/<[^>]*>/g, "");
}
function screen(key, then) {
  if (!screened(key) || s.quiz.solved[key]) return then();
  sound("paper");
  warded(key, cardName(key), "A card tucked in the label", then);
}
function lastCards(then) {
  if (!outstanding(s.quiz)) return then();
  clearOthers(s.quiz, FINAL);
  const n = outstanding(s.quiz);
  show(
    "One more thing",
    "<p>Taped under the keypad is a card in Halvorsen’s writing: “Staff refresher. Fix what you got wrong before you go in.” " +
      (n === 1 ? "One of your cards is still wrong." : n + " of your cards are still wrong.") +
      "</p>",
    "paper look warded",
    "The storage door",
  );
  questionCard(FINAL, () =>
    setTimeout(() => {
      if (!dialog.open) return;
      if (outstanding(s.quiz)) lastCards(then);
      else then();
    }, 900),
  );
  action("Not yet", dismiss);
}
function lessonReport() {
  const r = report(s.quiz, lesson);
  return (
    '<section class="lesson-report"><h3>Question report</h3><p>' +
    r.firstTry +
    " of " +
    r.asked +
    " questions right first time &nbsp;·&nbsp; " +
    r.flags +
    (r.flags === 1 ? " rushed or repeated guess" : " rushed or repeated guesses") +
    " &nbsp;·&nbsp; " +
    r.struck +
    (r.struck === 1 ? " answer" : " answers") +
    " crossed out with hints</p>" +
    (r.missed.length
      ? "<ol>" +
        r.missed
          .map(
            (m) =>
              "<li>" +
              esc(m.question) +
              "<span>Answer: " +
              esc(m.answer) +
              " &nbsp;·&nbsp; " +
              m.tries +
              (m.tries === 1 ? " try" : " tries") +
              (m.right ? "" : " &nbsp;·&nbsp; not yet answered") +
              "</span></li>",
          )
          .join("") +
        "</ol>"
      : "<p>No questions missed.</p>") +
    "</section>"
  );
}

// ---- The notebook --------------------------------------------------------
function entry(key) {
  if (key.startsWith("card:")) {
    const lock = key.slice(5);
    if (!s.quiz.cards[lock]) return null;
    const v = view(s.quiz, lesson, lock);
    return [
      "Question card: " + cardName(lock).replace(/^The /, "the "),
      '<p class="slip-q">' +
        esc(v.question) +
        "</p><ul>" +
        v.answers.map((a) => "<li" + (a.struck ? ' class="struck"' : "") + ">" + esc(a.text) + "</li>").join("") +
        "</ul><p>Answer it where the card is.</p>",
      "paper",
      "Copied from a question card" + (v.topic ? " &nbsp;·&nbsp; " + esc(v.topic) : ""),
    ];
  }
  if (key.startsWith("plate:")) {
    const [title, a, b] = plateText[key.slice(6)];
    return [title, "<p>" + a + "</p><p>" + b + "</p>", "paper look", "Gallery III · treaty plate"];
  }
  if (docs[key]) return docs[key];
  if (key.startsWith("look:")) {
    const v = looks(c, s)[key.slice(5)];
    return v && [v[0], v[1], "paper look", HERE];
  }
  return null;
}
function pin(key) {
  const noted = () => s.notebook.includes(key);
  const label = () => (noted() ? "In notebook ✓" : "Add to notebook");
  const b = action(label(), () => {
    if (noted()) s.notebook = s.notebook.filter((k) => k !== key);
    else {
      s.notebook.push(key);
      sound("paper");
    }
    save();
    b.textContent = label();
    b.setAttribute("aria-pressed", String(noted()));
  });
  b.className = "pin";
  b.setAttribute("aria-pressed", String(noted()));
  return b;
}
function refresh() {
  docs = documents(c, s);
}
function read(id, after) {
  refresh();
  learn(id);
  sound("paper");
  show(...docs[id]);
  pin(id);
  action(after ? after[0] : "Put away", after ? after[1] : dismiss);
}
function look(id, extra) {
  const v = looks(c, s)[id];
  if (!v) return;
  screen("look:" + id, () => {
    show(v[0], v[1], "paper look");
    pin("look:" + id);
    extra?.();
    action("Done", dismiss);
  });
}

// ---- Puzzles -------------------------------------------------------------
function keypad({ title, intro, eyebrow, length = 4, label = "Enter", check, style = "", wrong = "ERROR" }) {
  let typed = "";
  show(
    title,
    intro +
      '<div class="keypad ' +
      style +
      '"><output class="keypad-read" aria-live="polite"></output><div class="keypad-keys" role="group" aria-label="Keys">' +
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "✓"]
        .map((k) => '<button data-k="' + k + '" aria-label="' + (k === "⌫" ? "Delete" : k === "✓" ? label : k) + '">' + k + "</button>")
        .join("") +
      "</div></div>",
    "puzzle keypad-dialog",
    eyebrow,
  );
  const read = article.querySelector(".keypad-read");
  const paint = (note) => (read.textContent = note || typed.padEnd(length, "·").split("").join(" "));
  const press = (k) => {
    if (k === "⌫") typed = typed.slice(0, -1);
    else if (k === "✓") {
      if (typed.length < length) return paint();
      const ok = check(typed);
      if (!ok) {
        sound("locked");
        typed = "";
        paint(wrong);
        setTimeout(() => dialog.open && paint(), 700);
      }
      return;
    } else if (typed.length < length) typed += k;
    sound("key");
    paint();
  };
  for (const b of article.querySelectorAll("[data-k]")) b.onclick = () => press(b.dataset.k);
  dialog.onkeydown = (e) => {
    if (/^[0-9]$/.test(e.key)) press(e.key);
    else if (e.key === "Backspace") press("⌫");
    else if (e.key === "Enter" && e.target.tagName !== "BUTTON") press("✓");
    else return;
    e.preventDefault();
  };
  paint();
}

// Gallery III: the empty case. From the front you read the card and the
// note; from the back you use the loading drawer.
const CASE_X = -10.0;
function caseFront() {
  if (s.loaded) {
    show(
      "The constitution case",
      s.loaded === "blue"
        ? "<p>Under the glass, on the felt: the Democratic copy, its blue-tinted paper soft in the low light. It looks as if it has always been there.</p>"
        : "<p>Under the glass, on the felt: a page of the Republican copy, on white paper.</p>",
      "paper look",
      "Gallery III",
    );
    action("Read the case card", () => read("card", ["Back", caseFront]));
    return action("Step back", dismiss);
  }
  refresh();
  learn("note");
  sound("paper");
  show(
    "The constitution case",
    "<p>The case is empty. Under the glass there is only grey felt and a small card. Someone has stuck a yellow note to the glass.</p>" + docs.note[1],
    "paper",
    "Gallery III",
  );
  pin("note");
  action("Read the case card", () => read("card", ["Back", caseFront]));
  action("Step back", dismiss);
}
function caseBack() {
  const name = (f) => (f === "blue" ? "blue folder" : "white folder");
  show(
    "The loading drawer",
    "<p>At the back of the case, a shallow oak drawer with brass pulls: the way documents go in without lifting the glass.</p>" +
      (s.loaded ? "<p>The " + name(s.loaded) + "’s document is in the case.</p>" : "") +
      (s.carrying ? "<p>You’re holding the " + name(s.carrying) + ".</p>" : ""),
    "paper look",
    "Gallery III · the constitution case",
  );
  if (s.carrying && !s.loaded)
    action("Load the " + name(s.carrying), () => {
      s.loaded = s.carrying;
      s.carrying = null;
      s.caseOpen = true;
      sound("drawer");
      changed();
      setTimeout(() => {
        s.caseOpen = false;
        sound("drawer");
        changed();
      }, 1400);
      show(
        "Loaded",
        "<p>You slide the drawer out, lay the folder in its tray, open the folder’s flap the way the arrows on it show, and slide the drawer home. Through the glass, the page settles on the felt.</p>",
        "paper look",
        "Gallery III",
      );
      action("Done", dismiss);
    });
  if (s.loaded && !s.carrying)
    action("Take it back out", () => {
      s.carrying = s.loaded;
      s.loaded = null;
      sound("drawer");
      changed();
      dismiss();
      toast("You take the " + name(s.carrying) + " back out of the case.");
    });
  action("Step back", dismiss);
}

// The map table and the treaty plates.
function rackLeft() {
  return c.rack.filter((y) => !s.plates.includes(y));
}
function mapTable() {
  if (s.mapOpen) return mapDrawer();
  if (quick()) return warded("map", lockNames.map, "Gallery III", openMap);
  learn("map");
  const left = rackLeft();
  show(
    "Treaties and the land",
    "<p>An old map of Minnesota lies under the table’s glass. A label says the plates go on it in the order the treaties were signed. Each plate shades land the United States took by treaty.</p>" +
      (s.plates.length ? "<p>On the map so far: " + s.plates.map((y) => "the treaty of " + y).join(", ") + ".</p>" : "<p>The map is bare.</p>") +
      "<p>Still in the rack:</p>",
    "puzzle plates",
    "Gallery III · the map table",
  );
  for (const y of left) action("Treaty of " + y, () => plate(y));
  if (s.plates.length) action("Take the plates off", () => {
    s.plates = [];
    sound("glass");
    changed();
    mapTable();
  });
  action("Step back", dismiss);
}
function plate(y) {
  const [title, a, b] = plateText[y];
  learn("plate:" + y);
  show(title, "<p>" + a + "</p><p>" + b + "</p>", "paper look", "Gallery III · treaty plate");
  pin("plate:" + y);
  action("Lay it on the map", () => lay(y));
  action("Back", mapTable);
}
function lay(y) {
  const next = PLATES[s.plates.length];
  if (y !== next) {
    sound("glass");
    show(
      "It slides back",
      "<p>The plate won’t sit flat. Its corner catches on the lip, and it slides back into your hands. This treaty was signed in " +
        y +
        ", and " +
        (y > next ? "one still in the rack is older." : "it’s older than the plates already down.") +
        "</p>",
      "paper look",
      "Gallery III · the map table",
    );
    return action("Back to the table", mapTable);
  }
  s.plates.push(y);
  sound("glass");
  changed();
  if (s.plates.length < PLATES.length) return mapTable();
  warded("map", lockNames.map, "Gallery III", openMap);
}
function openMap() {
  s.mapOpen = true;
  sound("drawer");
  changed();
  show(
    "The drawer opens",
    "<p>With the last plate down, a catch clicks under the table and the shallow drawer in its side slides open. Inside, on green felt, lies one of the curator’s buff object tags.</p>",
    "paper look",
    "Gallery III · the map table",
  );
  action("Take the tag", takeG3);
  action("Leave it for now", dismiss);
}
function mapDrawer() {
  if (s.held.includes("g3") || Object.values(s.hung).includes("g3")) {
    show("The map table", "<p>Five plates lie on the map, oldest first. The drawer is open and empty.</p>", "paper look", "Gallery III");
    return action("Done", dismiss);
  }
  show("The map table’s drawer", "<p>An object tag lies on the felt in the open drawer.</p>" + tagHtml(c, "g3"), "paper look", "Gallery III");
  action("Take the tag", takeG3);
  action("Step back", dismiss);
}
function takeG3() {
  s.held.push("g3");
  sound("take");
  changed();
  dismiss();
  toast("You take the tag from Gallery III.");
}

// Gallery I: the Three Waters table. A dial on the apron where each
// channel leaves the map is set to a sea; a drop poured on the Hill of
// Three Waters runs down all three, and stays lit only where the dial is
// right (assets/js/second_copy/props.js draws the light).
const CHANNEL_NAMES = { north: "north", south: "south", east: "east" };
function gates() {
  if (!s.gates) s.gates = { ...c.gates };
  return s.gates;
}
function seaName(i) {
  return SEAS[i].replace(/^the /, "");
}
function reliefTable() {
  if (s.reliefOpen) return reliefDrawer();
  if (quick()) return warded("relief", lockNames.relief, "Gallery I", openRelief);
  refresh();
  learn("relief");
  const g = gates();
  show(
    "Three Waters",
    "<p>A plaster relief of Minnesota fills the table, its lakes glazed blue and its rivers painted in. A brass pin marks the Hill of Three Waters, near Hibbing. Three channels run from it to the edges of the map, and where each one leaves, a brass dial on the table’s side points to a sea.</p>" +
      docs.reliefCard[1] +
      "<p>The dials read: north edge, <b>" +
      seaName(g.north) +
      "</b>; south edge, <b>" +
      seaName(g.south) +
      "</b>; east edge, <b>" +
      seaName(g.east) +
      "</b>.</p>",
    "puzzle relief",
    "Gallery I · the relief table",
  );
  for (const k of CHANNELS) action("Turn the " + CHANNEL_NAMES[k] + " dial", () => {
    turnGate(k, false);
    reliefTable();
  });
  action("Pour a drop on the Hill of Three Waters", pour);
  action("Step back", dismiss);
}
function turnGate(k, say = true) {
  const g = gates();
  g[k] = (g[k] + 1) % 3;
  sound("click");
  changed();
  if (say) toast("The " + CHANNEL_NAMES[k] + " dial now points to " + seaName(g[k]) + ".");
}
let pourTimer;
function pour() {
  const g = gates();
  const right = Object.fromEntries(CHANNELS.map((k) => [k, g[k] === SEA_OF[k]]));
  s.pour = { n: (s.pour?.n || 0) + 1, right };
  learn("poured");
  sound("glass");
  changed();
  dismiss();
  toast("You tip the vial over the brass pin. A bead of light runs down three ways at once.");
  clearTimeout(pourTimer);
  pourTimer = setTimeout(() => pourResult(right), 3400);
}
const ROUTES = {
  north: "north down the Little Fork to the Rainy River and Lake of the Woods, and off the top of the map",
  south: "south down the Swan River into the Mississippi, past the Twin Cities and off the bottom of the map",
  east: "east down the St. Louis River into Lake Superior at Duluth, and off the map’s east edge",
};
function pourResult(right) {
  if (s.done) return;
  const all = CHANNELS.every((k) => right[k]);
  const lines = CHANNELS.map(
    (k) =>
      "<p>The drop runs " +
      ROUTES[k] +
      ". The dial there says <b>" +
      seaName(gates()[k]) +
      "</b>: " +
      (right[k] ? "the channel stays lit, all the way to the edge." : "the light fades back. That isn’t where this water ends up.") +
      "</p>",
  );
  if (all) {
    show("Three seas", lines.join("") + "<p>All three channels stay lit. Somewhere under the table, a catch clicks.</p>", "paper look", "Gallery I · the relief table");
    return action("Open it", () => warded("relief", lockNames.relief, "Gallery I", openRelief));
  }
  show("Not yet", lines.join(""), "paper look", "Gallery I · the relief table");
  action("Back to the table", reliefTable);
  action("Step back", dismiss);
}
function openRelief() {
  s.reliefOpen = true;
  sound("drawer");
  changed();
  show(
    "The drawer opens",
    "<p>The shallow drawer in the table’s south side slides open. Inside, on green felt, lies one of the curator’s buff object tags.</p>",
    "paper look",
    "Gallery I · the relief table",
  );
  action("Take the tag", takeG1);
  action("Leave it for now", dismiss);
}
function reliefDrawer() {
  if (s.held.includes("g1") || Object.values(s.hung).includes("g1")) {
    show("The relief table", "<p>All three channels glow from the Hill of Three Waters to the edges of the map. The drawer is open and empty.</p>", "paper look", "Gallery I");
    return action("Done", dismiss);
  }
  show("The relief table’s drawer", "<p>An object tag lies on the felt in the open drawer.</p>" + tagHtml(c, "g1"), "paper look", "Gallery I");
  action("Take the tag", takeG1);
  action("Step back", dismiss);
}
function takeG1() {
  s.held.push("g1");
  sound("take");
  changed();
  dismiss();
  toast("You take the tag from Gallery I.");
}

// Gallery II: the trading post. Each open entry in the trader's ledger
// settles to one digit at the price board's prices (beaver brought in, less
// the goods taken home); the three, in order, set the strongbox's wheels.
function ledger() {
  refresh();
  learn("ledger");
  sound("paper");
  show(...docs.ledger);
  pin("ledger");
  action("Read the price board", () => read("prices", ["Back to the ledger", ledger]));
  action("Read the curator’s card", () => read("ledgerCard", ["Back to the ledger", ledger]));
  action("Try the strongbox", strongbox);
  action("Step back", dismiss);
}
function strongbox() {
  if (s.boxOpen) return boxInside();
  if (quick()) return warded("ledger", lockNames.ledger, "Gallery II", openBox);
  learn("strongbox");
  const w = s.wheels || BOX_START;
  keypad({
    title: "The strongbox",
    intro:
      "<p>An iron-bound oak box on the floor at the end of the counter. Its hasp drops over a brass lock with three number wheels, which read <b>" +
      w.join(" ") +
      "</b>.</p><p>Set the wheels, then lift the lid.</p>",
    eyebrow: "Gallery II · the trading post",
    length: 3,
    label: "Lift the lid",
    wrong: "SHUT",
    check: (code) => {
      s.wheels = code.split("").map(Number);
      changed();
      if (code !== BOX_CODE) return false;
      sound("latch");
      warded("ledger", lockNames.ledger, "Gallery II", openBox);
      return true;
    },
  });
  action("Read the ledger", ledger);
  action("Step back", dismiss);
}
function openBox() {
  s.boxOpen = true;
  sound("open");
  changed();
  show(
    "The lid lifts",
    "<p>The hasp swings free and the heavy lid lifts on its strap hinges. On the green felt inside lies one of the curator’s buff object tags.</p>",
    "paper look",
    "Gallery II · the strongbox",
  );
  action("Take the tag", takeG2);
  action("Leave it for now", dismiss);
}
function boxInside() {
  if (s.held.includes("g2") || Object.values(s.hung).includes("g2")) {
    show("The strongbox", "<p>The lid stands open on its hinges. The felt inside is empty.</p>", "paper look", "Gallery II");
    return action("Done", dismiss);
  }
  show("The strongbox", "<p>An object tag lies on the felt inside the open box.</p>" + tagHtml(c, "g2"), "paper look", "Gallery II");
  action("Take the tag", takeG2);
  action("Step back", dismiss);
}
function takeG2() {
  s.held.push("g2");
  sound("take");
  changed();
  dismiss();
  toast("You take the tag from Gallery II.");
}

// The curator's tray on the rotunda bench.
function tray() {
  refresh();
  if (s.seen.includes("tray")) {
    show("The curator’s tray", "<p>Just the note now, on the empty felt.</p>" + docs.tray[1], "paper look", "The rotunda");
    pin("tray");
    return action("Done", dismiss);
  }
  sound("paper");
  show(
    "The curator’s tray",
    "<p>A felt tray on the bench holds three object tags from the closed galleries, and a note.</p>" + docs.tray[1] + TRAY.map((id) => tagHtml(c, id)).join(""),
    "paper",
    "The rotunda",
  );
  pin("tray");
  action("Take the three tags", () => {
    learn("tray");
    for (const id of TRAY) if (!s.held.includes(id)) s.held.push(id);
    sound("take");
    changed();
    dismiss();
    toast("Three tags, from Galleries IV, V and VI.");
  });
  action("Leave them", dismiss);
}

// The timeline: eight bays, six of them waiting for a tag.
function timelineCheck() {
  const open = BAYS.map((b, i) => [b, i]).filter(([b]) => !b.fixed);
  if (open.some(([, i]) => !s.hung[i])) return;
  const right = open.filter(([b, i]) => s.hung[i] === b.tag).length;
  if (right === open.length) {
    sound("chime");
    toast("Every tag hangs under its date. Read the numbers left to right.");
  } else toast(right + " of 6 tags hang under the right date.");
}
function bay(i) {
  const b = BAYS[i];
  if (b.fixed) {
    show(b.date, "<p>A framed photograph and a printed label: <i>" + esc(b.fixed) + "</i> This one stays where it is.</p>", "paper look", "The rotunda · timeline");
    return action("Done", dismiss);
  }
  const hung = s.hung[i];
  show(
    b.date,
    hung ? "<p>A tag hangs on the brass hook:</p>" + tagHtml(c, hung) : "<p>An empty brass hook under the date, waiting for a tag.</p>" + (s.held.length ? "<p>Which tag goes here?</p>" : "<p>You have no tags in hand.</p>"),
    "paper look timeline",
    "The rotunda · timeline",
  );
  if (hung)
    action("Take it down", () => {
      delete s.hung[i];
      s.held.push(hung);
      sound("hang");
      changed();
      bay(i);
    });
  else
    for (const id of s.held)
      action("Hang: " + TAGS[id].event, () => {
        s.held = s.held.filter((h) => h !== id);
        s.hung[i] = id;
        sound("hang");
        changed();
        dismiss();
        timelineCheck();
      }).className = "choice";
  action("Step back", dismiss);
}

// The storage door: the keypad, then any cards you got wrong.
function storeDoor() {
  if (s.storeOpen) {
    show("Collections storage", "<p>The heavy oak door stands open.</p>", "paper look", "The rotunda");
    return action("Done", dismiss);
  }
  learn("keypad");
  keypad({
    title: "Collections · staff only",
    intro: "<p>A steel keypad beside the oak door, its light red. Six digits.</p>",
    eyebrow: "The rotunda",
    length: 6,
    check: (code) => {
      if (code !== c.code) return false;
      lastCards(openStore);
      return true;
    },
  });
  action("Step back", dismiss);
}
function openStore() {
  s.storeOpen = true;
  sound("open");
  setTimeout(() => sound("door"), 300);
  changed();
  show("The light turns green", "<p>The lock clunks back and the door swings in on the cold, still air of collections storage.</p>", "paper look", "The rotunda");
  action("Go in", dismiss);
}

// Collections storage: the cart, the phone, the notepad, the stair door.
function cart() {
  refresh();
  learn("cart");
  const name = (f) => (f === "blue" ? "blue folder" : "white folder");
  const onCart = ["blue", "white"].filter((f) => s.carrying !== f && s.loaded !== f);
  show(
    "Halvorsen’s cart",
    "<p>A grey archive cart, pushed in here out of the way. " +
      (onCart.length === 2
        ? "On the top shelf lie two sealed archival folders: one white board, one blue, each with a typed label."
        : onCart.length
          ? "On the top shelf lies the " + name(onCart[0]) + "."
          : "Its top shelf is empty now.") +
      "</p>" +
      (onCart.includes("white") ? '<p class="type">REPUBLICAN COPY · 1857</p>' : "") +
      (onCart.includes("blue") ? '<p class="type">DEMOCRATIC COPY · 1857</p>' : "") +
      "<p>A rotation card is clipped to the handle.</p>",
    "paper look",
    "Collections storage",
  );
  action("Read the rotation card", () => read("rotation", ["Back to the cart", cart]));
  for (const f of onCart)
    action("Take the " + name(f), () => {
      const was = s.carrying;
      s.carrying = f;
      sound("take");
      changed();
      dismiss();
      toast(was ? "You put the " + name(was) + " back and take the " + name(f) + "." : "You carry the " + name(f) + " carefully, flat, in both hands.");
    });
  if (s.carrying)
    action("Put the " + name(s.carrying) + " back", () => {
      s.carrying = null;
      sound("paper");
      changed();
      cart();
    });
  action("Step back", dismiss);
}
function phone() {
  show(
    "Staff phone",
    "<p>A grey desk phone on a shelf. The card above it says GUARD DESK · DIAL 0.</p><p>If you call, a guard will come for you, and you’ll be walked out to the bus.</p>",
    "paper look",
    "Collections storage",
  );
  action("Dial 0", () => {
    sound("ring");
    setTimeout(() => ending("escorted"), 1500);
    show("Ringing…", "<p>Two rings, and a calm voice: “Guard desk.”</p>", "paper look", "Collections storage");
  });
  action("Not now", dismiss);
}
function notepad() {
  show(
    "A notepad",
    "<p>A notepad and a pencil on the worktop. You could leave Ms. Halvorsen a note.</p>" + (s.note ? "<p>Your note:</p><p class=\"script\">" + esc(s.note) + "</p>" : ""),
    "paper",
    "Collections storage",
  );
  article.insertAdjacentHTML("beforeend", '<label class="note-label" for="note-text">Your note</label><textarea id="note-text" rows="4" maxlength="300"></textarea>');
  const box = $("#note-text");
  box.value =
    s.note ||
    (s.loaded === "blue"
      ? "Ms. Halvorsen, the cart was in storage. I put the blue copy in the case. The white copy is still on the cart."
      : "Ms. Halvorsen, your cart was moved into collections storage.");
  action(s.note ? "Change the note" : "Leave the note on the cart", () => {
    const text = box.value.replace(/\s+/g, " ").trim().slice(0, 300);
    if (!text) return toast("The note is blank.");
    s.note = text;
    sound("chalk");
    changed();
    dismiss();
    toast("You tuck the note under the cart’s rotation card.");
  });
  action("Not now", dismiss);
}
function stairDoor() {
  if (s.carrying) {
    show("The stair door", "<p>You’re still holding the " + (s.carrying === "blue" ? "blue" : "white") + " folder. It can’t leave the building.</p>", "paper look", "Collections storage");
    return action("Step back", dismiss);
  }
  show(
    "Stair B",
    "<p>A steel door with a push bar: the staff exit, down to the street where the buses wait.</p>" +
      (s.loaded ? "" : "<p>The case in Gallery III is still empty.</p>") +
      (s.note ? "" : "<p>Nobody will know what happened here.</p>"),
    "paper look",
    "Collections storage",
  );
  action("Push the bar and go", () => {
    sound("latch");
    if (s.loaded === "white") ending("wrong");
    else if (s.loaded === "blue") ending("second");
    else ending("cart");
  });
  action("Not yet", dismiss);
}

// ---- Examine -------------------------------------------------------------------
function interact(name, p, at) {
  if (s.done) return;
  if (/^bay-\d$/.test(name)) return bay(Number(name.slice(4)));
  if (/^panel-/.test(name)) return look(name);
  if (/^partition-/.test(name)) return look("partition");
  if (/^(hall-frame|rotunda-frame|frame-g3)/.test(name)) return look("frame");
  if (/^(hall-bench|rotunda-bench)/.test(name)) return look("bench");
  if (/^shelving-/.test(name)) return look("shelving");
  if (/^(stanchion|rope)/.test(name)) return look("stanchions");
  if (/^plate-/.test(name)) return mapTable();
  const gate = /^gate-(?:needle-)?(north|south|east)$/.exec(name);
  if (gate) return s.reliefOpen ? reliefDrawer() : turnGate(gate[1]);
  if (/^(panel-g1|frame-g1|panel-g2|frame-g2)/.test(name)) return look(name);
  if (/^pelt-hung-/.test(name)) return look("pelts");
  if (name === "snowshoes") return look("snowshoes");
  if (/^tag-/.test(name)) {
    const id = name.slice(4);
    const bayIndex = Object.keys(s.hung).find((k) => s.hung[k] === id);
    if (bayIndex !== undefined) return bay(Number(bayIndex));
    return id === "g3" ? mapDrawer() : id === "g1" ? reliefDrawer() : id === "g2" ? boxInside() : tray();
  }
  switch (name) {
    case "case":
    case "case-note":
    case "case-drawer":
      return at.x < CASE_X - 0.2 || name === "case-drawer" ? caseBack() : caseFront();
    case "case-card":
      return read("card");
    case "map-table":
    case "map-drawer":
    case "plate-rack":
    case "label-map":
      return mapTable();
    case "relief-table":
    case "relief-drawer":
    case "vial":
    case "label-relief":
      return reliefTable();
    case "relief-card":
      return read("reliefCard");
    case "ledger":
      return ledger();
    case "ledger-card":
      return read("ledgerCard");
    case "price-board":
      return read("prices");
    case "strongbox":
    case "strongbox-lid":
      return strongbox();
    case "tray":
      return tray();
    case "keypad":
    case "store-door":
      return storeDoor();
    case "cart":
    case "rotation-card":
    case "folder-white":
    case "folder-blue":
      return cart();
    case "phone":
    case "phone-shelf":
      return phone();
    case "notepad":
      return notepad();
    case "exit-door":
      return stairDoor();
    default:
      return look(name);
  }
}

// ---- Journal, hints, pause ----------------------------------------------
const hintBudget = 3;
function steps() {
  return trail(c, s);
}
function hints() {
  const rows = steps();
  const [step, , ...tiers] = rows.find(([, done]) => !done) || rows.at(-1);
  const left = hintBudget - s.hintLog.length;
  const used = s.hintLog.filter((id) => id === step).length;
  show(
    "Hints",
    '<p class="mission">' +
      (left ? left + " of " + hintBudget + " hints left" : "No hints left") +
      "</p><p>Each hint is a line from Ms. Halvorsen’s notes, pointing at your next step. Use more than one on the same step and each is more specific. You can’t get them back.</p>" +
      (s.hintLog.length
        ? "<h3>Hints you’ve used</h3>" +
          s.hintLog
            .map((id, i) => {
              const row = rows.find(([key]) => key === id);
              if (!row) return "";
              const tier = s.hintLog.slice(0, i).filter((k) => k === id).length;
              return '<p class="used">' + row[2 + Math.min(tier, 2)] + "</p>";
            })
            .join("")
        : ""),
    "journal",
    "Optional help",
  );
  const use = action(left ? "Use a hint (" + left + " left)" : "No hints left", () => {
    s.hintLog.push(step);
    s.hints = s.hintLog.length;
    save();
    show("Hint " + s.hintLog.length + " of " + hintBudget, "<p>" + tiers[Math.min(used, 2)] + "</p>", "journal", "Optional help");
    action("Back to notebook", journal);
    action("Close", dismiss);
  });
  use.disabled = !left;
  action("Back", journal);
}
function reread(key) {
  show(...entry(key));
  pin(key);
  action("Back to notebook", journal);
}
function journal() {
  refresh();
  const things = [...s.held.map((id) => itemNames[id]), ...(s.carrying ? [itemNames[s.carrying]] : [])];
  show(
    "Notebook",
    '<p class="mission">Find the missing copy of the constitution and get it into its case. Make the bus at 2:45.</p><h3>In your hands</h3><p class="items">' +
      (things.join(" · ") || "Nothing yet") +
      "</p><h3>Notes</h3>",
    "journal notes",
    "Field trip &nbsp;•&nbsp; the historic wing",
  );
  const kept = s.notebook.filter((key) => entry(key));
  if (!kept.length) article.insertAdjacentHTML("beforeend", "<p>Nothing noted yet. Choose “Add to notebook” on anything you read or examine.</p>");
  for (const key of kept) action(entry(key)[0], () => reread(key)).className = "entry";
  article.insertAdjacentHTML("beforeend", '<h3><label for="jot">Your own notes</label></h3><textarea id="jot" rows="5" placeholder="Dates, numbers, hunches…"></textarea>');
  const jot = $("#jot");
  jot.value = s.jotted;
  jot.oninput = () => {
    s.jotted = jot.value.slice(0, 4000);
    save();
  };
  const set = LOCKS.filter((lock) => s.quiz.solved[lock]).length;
  const wrong = outstanding(s.quiz);
  article.insertAdjacentHTML(
    "beforeend",
    "<h3>Question cards</h3><p>" +
      set +
      " of " +
      LOCKS.length +
      " locks answered." +
      (wrong ? " " + wrong + (wrong === 1 ? " card you got wrong will come back." : " cards you got wrong will come back.") : "") +
      "</p>",
  );
  article.append(document.createElement("hr"));
  action("Hints · " + (hintBudget - s.hintLog.length) + " left", hints);
  action("Controls", () => controls(journal));
  action("Close notebook", dismiss);
}
function howto() {
  const guide = $("#howto").content.firstElementChild.cloneNode(true);
  const box = guide.querySelector(".howto-lesson");
  box.hidden = false;
  box.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3"/><circle cx="16" cy="17" r="2.2"/></svg><p><b>' +
    (teacher ? "Your teacher’s questions." : "Minnesota history questions.") +
    "</b> " +
    (quick()
      ? "Question cards guard the locks. Tap the number beside the right answer to get past."
      : "Solve each lock, then answer the question card on it by tapping the number beside the right answer. You need both.") +
    " Cards are tucked into other labels too, and not all of them matter. A wrong answer brings the bus sooner.</p>";
  return guide;
}
function controls(back) {
  show("How to play", "", "howto", "The Second Copy");
  article.append(howto());
  if (back === pause) dialog.classList.add("paused");
  action(back ? "Back" : "Got it", back || dismiss);
}
function pause() {
  show(
    "Paused",
    "<p>The clock stops while you’re here. It is " + timeText(minutes()) + ", and the bus leaves at 2:45. Progress is saved on this device.</p>",
    "journal paused",
    "The Second Copy",
  );
  const picture = document.createElement("div");
  picture.className = "picture";
  picture.setAttribute("role", "group");
  picture.setAttribute("aria-labelledby", "picture-label");
  picture.innerHTML = '<span id="picture-label">Picture</span><div class="picture-choice"></div><p class="picture-note"></p>';
  const notes = {
    smooth: "Smooth: on a slower computer the picture gets a little softer so walking stays fluid.",
    sharp: "Sharp: full resolution on any computer. Walking may be choppy on a slow one.",
  };
  const choice = picture.querySelector(".picture-choice");
  const paint = () => {
    const now = room.quality();
    for (const b of choice.children) b.setAttribute("aria-pressed", String(b.dataset.mode === now));
    picture.querySelector(".picture-note").textContent = notes[now];
  };
  for (const [m, label] of [
    ["smooth", "Smooth"],
    ["sharp", "Sharp"],
  ]) {
    const b = document.createElement("button");
    b.dataset.mode = m;
    b.textContent = label;
    b.onclick = () => {
      room.quality(m);
      sound("click");
      paint();
    };
    choice.append(b);
  }
  article.append(picture, lookSetting(() => sound("click")));
  paint();
  action("Resume", dismiss);
  action("Controls", () => controls(pause));
  action("Restart", () => {
    show("Start over?", "<p>This starts again with new object numbers and a new storage code.</p>", "journal paused");
    action("Start over", () => begin(newGame()));
    action("Cancel", pause);
  });
  article.insertAdjacentHTML("beforeend", '<a href="index.html">Room menu</a>');
}

// ---- The afternoon ----------------------------------------------------------
// From 2:00, when the wing closes behind your class, to the bus at 2:45.
const START = 14 * 60;
const PERIOD = 45;
function minutes() {
  if (!s) return 0;
  const span = s.limit / PERIOD;
  return Math.min(PERIOD, s.elapsed / span);
}
function timeText(m) {
  const total = START + Math.floor(m);
  const h = Math.floor(total / 60),
    mm = total % 60;
  return (h % 12 || 12) + ":" + String(mm).padStart(2, "0");
}
const warnings = [
  [15, "2:15. Somewhere a vacuum starts up, far off in the new wing."],
  [30, "2:30. Fifteen minutes to the bus."],
  [40, "2:40. Five minutes. Your teacher will be counting heads."],
  [44, "2:44. One minute. The bus engine is running."],
];
let lastMinute = -1;
function tick() {
  if (!s || finish || s.done) return;
  const m = minutes();
  $("#dawn b").textContent = timeText(m);
  $("#dawn").classList.toggle("late", m >= 35);
  $("#dawn").classList.toggle("last", m >= 42);
  const minute = Math.floor(m);
  if (lastMinute >= 0 && minute > lastMinute && minute % 15 === 0 && !dialog.open) sound("hour");
  lastMinute = minute;
  for (const [at, text] of warnings)
    if (m >= at && m < at + 2 && !s.warned.includes(at)) {
      s.warned.push(at);
      toast(text);
      save();
    }
  if (m >= PERIOD && !dialog.open) ending("closing");
}
setInterval(tick, 250);
function summary() {
  return (
    '<p class="summary">' +
    timeText(minutes()) +
    " &nbsp;·&nbsp; " +
    s.hints +
    (s.hints === 1 ? " hint" : " hints") +
    " &nbsp;·&nbsp; " +
    s.notebook.length +
    (s.notebook.length === 1 ? " note kept" : " notes kept") +
    "</p>"
  );
}
const ENDINGS_KEY = "second-copy-endings";
function endingsFound(kind) {
  let found = [];
  try {
    found = JSON.parse(localStorage.getItem(ENDINGS_KEY)) || [];
  } catch {}
  if (kind && !found.includes(kind)) found.push(kind);
  try {
    localStorage.setItem(ENDINGS_KEY, JSON.stringify(found));
  } catch {}
  return found;
}
function endingText(kind) {
  const noted = s.note ? "<p>Under the rotation card on the cart, she finds your note: <i>“" + esc(s.note) + "”</i></p>" : "";
  switch (kind) {
    case "second":
      return (
        "<p>You take the stairs two at a time and come out into the bright street just as your teacher reaches your name on the list. The bus pulls away at 2:45.</p><p>The next morning Ms. Halvorsen unlocks the historic wing for the anniversary and stops in front of the case in Gallery III. The blue copy lies on the felt, square and safe.</p>" +
        (s.note ? noted + "<p>She reads it twice, smiles, and pins it to the board in her office, where it stays for years.</p>" : "<p>She never finds out who loaded it. For years she tells the story of the copy that put itself on display.</p>")
      );
    case "escorted":
      return (
        "<p>Three minutes later a guard in a navy blazer unlocks the fire doors, listens to the whole story, and walks you down to the bus, which hasn’t left. Your teacher gives you a look, then a nod.</p>" +
        (s.loaded === "blue"
          ? "<p>That evening Ms. Halvorsen calls the school to thank you. The blue copy goes on display exactly where you put it.</p>"
          : "<p>The guard radios the curator about the cart. The next morning Ms. Halvorsen finds it, and the anniversary opens with the blue copy in its case.</p>")
      );
    case "wrong":
      return (
        "<p>You make the bus with a minute to spare.</p><p>The next morning Ms. Halvorsen stops in front of the case and tilts her head. White paper. The Republican copy, still on display, when it should be resting in the dark.</p>" +
        noted +
        "<p>She swaps them before the doors open. The two copies match in almost every word. They differ in more than 300 small places, in spelling and punctuation, because two parties who wouldn’t share a room each copied out the same text by hand.</p>"
      );
    case "cart":
      return (
        "<p>You make the bus.</p><p>The next morning Ms. Halvorsen searches the whole wing before she finds her cart in collections storage, both folders safe on its top shelf.</p>" +
        (s.note ? noted + "<p>“Well, at least someone knew where it was,” she says.</p>" : "") +
        "<p>The anniversary opens with an empty case and a hand-lettered card: <i>On its way.</i></p>"
      );
    case "closing":
      return "<p>The bus engine idles outside. At 2:46 a guard and your teacher come through the fire doors together, calling your name.</p><p>Nobody is angry, exactly. The guard walks the wing with a flashlight, finds the cart, and radios the curator. The case can wait for morning. You can’t.</p>";
  }
  return "";
}
function ending(kind) {
  s.done = true;
  s.over = kind;
  save();
  finish = true;
  $("#hud").hidden = true;
  sound(kind === "closing" ? "horn" : "end");
  const index = endings.findIndex(([k]) => k === kind);
  const found = endingsFound(kind);
  room.refresh();
  show(
    endings[index][1],
    endingText(kind) +
      '<p class="next">Ending ' +
      (index + 1) +
      " of " +
      endings.length +
      " &nbsp;·&nbsp; " +
      found.length +
      " found so far. What you put in the case, and who you tell, decides which one you get.</p>" +
      summary() +
      lessonReport(),
    "journal ending",
    timeText(minutes()) + " &nbsp;•&nbsp; The bus",
  );
  const seed = s.seed;
  action("Play this game again", () => begin(newGame(seed)));
  action("New game", () => begin(newGame()));
  article.insertAdjacentHTML("beforeend", '<a href="index.html">Room menu</a>');
}
function begin(state) {
  finish = false;
  if (dialog.open) dialog.close();
  toast("");
  s = state;
  c = makeCase(s.seed);
  // The relief table's dials start as the last visitor left them.
  if (!s.gates) s.gates = { ...c.gates };
  if (!s.quiz) s.quiz = newQuiz(s.seed, lesson, FINAL);
  refresh();
  if (!s.limit) s.limit = lesson.minutes * 60;
  lastMinute = -1;
  $("#welcome").hidden = true;
  $("#hud").hidden = false;
  tick();
  document.body.classList.remove("menu");
  $("#audio").setAttribute("aria-pressed", String(startSound()));
  room.apply(s, c);
  $("#room").focus({ preventScroll: true });
  $("#basics").classList.remove("fade");
  clearTimeout(basicsTimer);
  basicsTimer = setTimeout(() => $("#basics").classList.add("fade"), 6500);
  save();
  if (!s.seen.includes("intro")) {
    learn("intro");
    show(
      "The second copy",
      "<p>Field trip day. Your class spent the morning in the museum’s historic wing, and at 2:00 a guard swung the hall’s fire doors shut behind them: the wing closes early today while the staff change the displays for the museum’s anniversary.</p><p>You were still in Gallery III, looking at an empty glass case, when it happened. Your phone is on the bus. The bus leaves at 2:45.</p><p>The case is meant to hold one of Minnesota’s two original constitutions. Right now it holds nothing at all.</p>",
      "paper look",
      "2:00 &nbsp;•&nbsp; The historic wing",
    );
    action("Begin", dismiss);
  }
}
$("#notes").onclick = () => journal();
$("#pause").onclick = () => pause();
$("#audio").onclick = (e) => e.currentTarget.setAttribute("aria-pressed", String(toggleSound()));
window.addEventListener("pagehide", save);
document.addEventListener("visibilitychange", save);

// ---- Menu and loading -----------------------------------------------------
const brief = $("#brief");
const go = $("#brief-go");
const meter = brief.querySelector(".meter");
const status = $("#brief-status");
let ready = false,
  failed = false,
  returnFocus = null;
const resume = saved && !saved.done;
const startLabel = resume ? "Continue" : "Start";
function startGame() {
  if (!ready) return openBrief();
  closeBrief(false);
  begin(resume ? saved : newGame());
}
function openBrief() {
  if (!brief.hidden) return;
  returnFocus = document.activeElement;
  brief.hidden = false;
  (ready || failed ? go : $("#brief-close")).focus({ preventScroll: true });
}
function closeBrief(restore = true) {
  if (brief.hidden) return;
  brief.hidden = true;
  if (restore) returnFocus?.focus?.({ preventScroll: true });
}
function progress(loaded, total) {
  if (!total) {
    meter.classList.add("busy");
    status.textContent = "Opening the galleries… " + (loaded / 1048576).toFixed(1) + " MB";
    return;
  }
  const done = Math.round((loaded / total) * 90);
  meter.style.setProperty("--done", done + "%");
  meter.setAttribute("aria-valuenow", String(done));
  status.textContent =
    loaded < total ? "Opening the galleries… " + (loaded / 1048576).toFixed(1) + " of " + (total / 1048576).toFixed(1) + " MB" : "Dimming the case lights…";
}
brief.querySelector(".howto-slot").replaceWith(howto());
go.textContent = startLabel;
go.onclick = startGame;
$("#brief-close").onclick = () => closeBrief();
brief.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    e.preventDefault();
    closeBrief();
  }
});
$("#guide").onclick = openBrief;
enter.disabled = false;
enter.textContent = startLabel;
enter.onclick = startGame;
function menu() {
  const note = document.createElement("p");
  note.className = "lesson-note";
  note.innerHTML =
    "<b>" +
    esc(lesson.title || "Your teacher’s lesson") +
    "</b> · " +
    (teacher ? lesson.questions.length + " questions" : "built-in questions") +
    " · " +
    (quick() ? "Quick" : "Layered") +
    " · " +
    lesson.minutes +
    " minutes until the bus";
  $("#roll").before(note);
}
async function load() {
  try {
    room = await createView({ progress, interact, sound, toast, pause, journal, save });
    window.secondCopy = { room, state: () => s, case: () => c, lesson, interact, begin };
    ready = true;
    meter.classList.remove("busy");
    meter.style.setProperty("--done", "100%");
    meter.setAttribute("aria-valuenow", "100");
    status.textContent = "The historic wing is ready.";
    go.disabled = false;
    if (!brief.hidden) go.focus({ preventScroll: true });
  } catch (error) {
    console.error(error);
    failed = true;
    const message = "The museum couldn’t load. Use a browser with WebGL and make sure all the game files are available.";
    $("#load").textContent = message;
    status.textContent = message;
    meter.classList.remove("busy");
    for (const b of [enter, go]) {
      b.textContent = "Try again";
      b.disabled = false;
      b.onclick = () => location.reload();
    }
  }
}
menu();
load();
