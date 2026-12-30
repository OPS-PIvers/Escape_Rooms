// The Second Copy: the page around the museum. Dialogs, the notebook, the
// clock, hints, question cards, pause, endings and the menu. The puzzles
// themselves are in puzzles.js, the words in story.js and words.js, and the
// room in view.js and props.js.
import { lookSetting } from "../kit/look.js";
import { carry } from "../kit/things.js";
import * as Things from "./things.js";
import { explain } from "../kit/explain.js";
import { loadMessage } from "../kit/steady.js";
import { scoreCode, scorePanel } from "../kit/scoreCode.js";
import { readAloud, textOf } from "../kit/readAloud.js";
import { createView } from "./view.js";
import { makeCase, newGame, readGame, saveGame, clearGame, useGameKey, GALLERIES, LOCK_OF, VISITS, EVIDENCE } from "./case.js";
import { findLesson, canStrike, redeal, linkedData, readLesson, lessonKey, newQuiz, card, view, reveal, readDelay, answer, strike, clearOthers, outstanding, report } from "../archiveQuiz.js";
import { documents, looks, trail, itemNames, esc, endings, endingText, plateText, plateTitle, noteRight, theoryLabel, listening, HERE } from "./story.js";
import { puzzles, lockNames } from "./puzzles.js";
import { BANK } from "./bank.js";
import { sound, toggleSound, startSound } from "./sound.js";
import { asset } from "../archiveModel.js";

const $ = (s) => document.querySelector(s);
const dialog = $("dialog"),
  article = $("article");
const enter = $("#enter");
const voice = readAloud("second-copy");
let room, hands,
  s,
  c,
  docs,
  timer,
  basicsTimer,
  finish = false;

// ---- The lesson -----------------------------------------------------------------
// A teacher's lesson replaces the built-in bank and says which galleries are
// open; "story only" plays with no questions. Without a lesson, the player
// picks the visit on the menu and each lock asks its own gallery's questions.
function lessonData(win) {
  try {
    if (win.CUSTOM_GAME_DATA) return win.CUSTOM_GAME_DATA;
    const encoded = linkedData(win);
    return encoded && JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded), (ch) => ch.charCodeAt(0))));
  } catch {
    return null;
  }
}
const sent = lessonData(window);
const teacher = findLesson(window);
const storyOnly = !teacher && sent?.config?.mode === "story";
const MINUTES = [30, 45, 60, 75, 90];
const minutesOf = (config, other) => (MINUTES.includes(Number(config?.minutes)) ? Number(config.minutes) : other);
const lesson = teacher || readLesson({ questions: BANK, config: { mode: "layered", minutes: 45, title: "Minnesota history" } });
const sentVisit = Array.isArray(sent?.config?.galleries) ? GALLERIES.filter((g) => sent.config.galleries.includes(g)) : null;
const fixedVisit = teacher || storyOnly ? sentVisit || "whole" : null;
if (teacher) useGameKey(lessonKey(teacher, "second-copy-lesson-") + (sentVisit ? "-" + sentVisit.join("") : ""));
else if (storyOnly) useGameKey("second-copy-story");
const VISIT_KEY = "second-copy-visit";
let visit = "period";
try {
  if (localStorage.getItem(VISIT_KEY) in VISITS) visit = localStorage.getItem(VISIT_KEY);
} catch {}
const visitNow = () => fixedVisit || visit;
const visitMinutes = (v) => (teacher ? lesson.minutes : minutesOf(sent?.config, VISITS[v]?.minutes || 60));
const saved = readGame();

function save() {
  if (s) saveGame(s);
}
function toast(text) {
  clearTimeout(timer);
  $("#toast").textContent = text;
  if (text) timer = setTimeout(() => ($("#toast").textContent = ""), Math.max(3800, text.length * 55));
}
function action(text, fn) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.onclick = fn;
  article.append(b);
  return b;
}
function show(title, html = "", style = "", eyebrow = HERE) {
  room?.settle();
  voice.stop();
  dialog.className = style;
  dialog.onkeydown = null;
  html = html.replace(/src="(assets\/[^"]+)"/g, (_, path) => 'src="' + asset(path) + '"');
  article.innerHTML = "<small>" + eyebrow + '</small><h2 id="title">' + title + "</h2>" + html;
  $("#close").hidden = finish;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  paintClock();
}
const live = () => dialog.open && !finish;
function dismiss() {
  if (!finish) dialog.close();
}
$("#close").onclick = dismiss;
dialog.addEventListener("cancel", (e) => {
  if (finish) e.preventDefault();
});
dialog.addEventListener("close", () => {
  voice.stop();
  save();
  room?.refresh();
});
// One Read aloud button for every page, beside the close button.
const reader = voice.button(() => textOf(article));
reader.id = "read-aloud";
// After it in the page, so a card still opens with Close under the keyboard.
$("#close").after(reader);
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
const FINAL = "store";
// Two cards on each lock, or one when the lesson is short of questions.
const locksHere = () => s.open.map((g) => LOCK_OF[g]);
const perLock = () => (storyOnly ? 0 : quick() || lesson.questions.length < s.open.length * 2 ? 1 : 2);
const cardsOn = (lock) => Array.from({ length: perLock() }, (_, i) => lock + ":" + (i + 1));
const cardsLeft = (lock) => cardsOn(lock).filter((k) => !s.quiz.solved[k]);
// The museum's own questions know which gallery they belong to, so a lock's
// cards come from the room it stands in. A question missed there comes back
// on the lock's other card, or at the storage door. A teacher's own
// questions fit anywhere.
const homes = lesson.questions.map((q) => BANK.find((b) => b.q === q.q)?.g ?? 0);
function deal(slot) {
  if (s.quiz.cards[slot]) return;
  const slip = card(s.quiz, slot, lesson);
  const lock = slot.split(":")[0];
  const g = Object.keys(LOCK_OF).findIndex((k) => LOCK_OF[k] === lock) + 1;
  const fits = (q) => !homes[q] || homes[q] === g;
  if (!g || fits(slip.q)) return;
  const busy = new Set(Object.entries(s.quiz.cards).filter(([k]) => k !== slot).map(([, v]) => v.q));
  const mine = s.quiz.order.filter((q) => fits(q) && !busy.has(q) && q !== s.quiz.lastMissed[slot]);
  const q = mine.find((n) => !s.quiz.results[n]) ?? mine.find((n) => !s.quiz.results[n].right) ?? mine[0];
  if (q !== undefined) redeal(s.quiz, slot, lesson, q);
}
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
    voice.stop();
    clearInterval(cardTimer);
    clearTimeout(cardTimer);
    if (lock !== FINAL && s.quiz.solved[lock]) return sealed();
    deal(lock);
    const v = view(s.quiz, lesson, lock);
    const wait = s.quiz.until - Date.now();
    const hidden = wait > 0 || !s.quiz.cards[lock].shown;
    const left = hintBudget() - s.hintLog.length;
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
    if (!hidden && left > 0 && canStrike(v.answers)) {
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
    const cost = s.limit ? " You lose " + minutesText((result.penalty / s.limit) * PERIOD) + "." : "";
    const note = "Not that one. The card flips over to a different question." +
      cost +
      (result.flagged ? " Slow down and read it properly." : "");
    if (!result.missed.w) return render(note);
    voice.stop();
    explain(box, result.missed, cost, () => render());
  }
  render();
}
// Carry on after a right answer, unless the player has opened another page.
function soon(fn) {
  const page = article.firstElementChild;
  setTimeout(() => dialog.open && page?.isConnected && fn(), 900);
}
function warded(lock, title, eyebrow, open) {
  const left = cardsLeft(lock);
  if (!left.length) return open();
  const total = perLock();
  show(title, total > 1 ? '<p class="count">Card ' + (total - left.length + 1) + " of " + total + "</p>" : "", "paper look warded", eyebrow);
  questionCard(left[0], () => soon(() => warded(lock, title, eyebrow, open)));
  action("Step back", dismiss);
}
const quick = () => !storyOnly && lesson.mode === "quick";
const cardName = (slot) => lockNames[slot.split(":")[0]] || "This lock";
function lastCards(then) {
  if (storyOnly || !outstanding(s.quiz)) return then();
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
    soon(() => {
      if (outstanding(s.quiz)) lastCards(then);
      else then();
    }),
  );
  action("Not yet", dismiss);
}
// Why the answer is the answer: the teacher's words, or the museum's own.
function explained(m) {
  const why = m.why || BANK.find((q) => q.q === m.question)?.why;
  return why ? "<p>" + esc(why) + "</p>" : "";
}
// The code a student hands in. No ending yet: the score so far.
function scoreCard(ending) {
  if (storyOnly) return "";
  return scorePanel(scoreCode({ room: "second_copy.html", lesson, quiz: s.quiz, ending, hints: s.hints, seconds: s.elapsed }), !!ending, lesson.form);
}
function scorePage() {
  show("Score code", scoreCard(), "journal paused", "The Second Copy");
  action("Back", pause);
}
function lessonReport() {
  if (storyOnly) return "";
  const r = report(s.quiz, lesson);
  return (
    '<section class="lesson-report"><h3>Question report</h3><p><b>' +
    r.asked +
    (teacher ? " of " + r.assigned + " assigned" : "") +
    " questions tried</b> &nbsp;·&nbsp; " +
    (r.asked ? r.firstTry + " of those " + r.asked + " right first time &nbsp;·&nbsp; " : "") +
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
              "</span>" +
              explained(m) +
              "</li>",
          )
          .join("") +
        "</ol>"
      : r.asked
        ? "<p>No mistakes on the questions tried.</p>"
        : "") +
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
    const y = Number(key.slice(6)),
      p = plateText[y];
    return [plateTitle(y, s.mapOpen), "<p>" + p.text + "</p>" + (s.mapOpen ? "<p>" + p.after + "</p>" : ""), "paper look", "Gallery III · treaty plate"];
  }
  if (docs[key]) return docs[key];
  if (key.startsWith("look:")) {
    const v = looks(key.slice(5), c, s);
    return v && [v[0], v[1], "paper look", v[2]];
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
// Reading one of the documents in story.js. `extra` adds buttons of its own.
function read(id, after, extra) {
  refresh();
  learn(id);
  sound("paper");
  show(...docs[id]);
  pin(id);
  extra?.();
  action(after ? after[0] : "Put away", after ? after[1] : dismiss);
}
function look(id, extra) {
  const v = looks(id, c, s);
  if (!v) return;
  learn("look:" + id);
  show(v[0], v[1], "paper look wall-text", v[2]);
  pin("look:" + id);
  extra?.();
  action("Done", dismiss);
}
// A step finished: jot it down so hints and the notebook know.
const note = (id) => learn("done:" + id);

const game = puzzles({
  get s() {
    return s;
  },
  get c() {
    return c;
  },
  get docs() {
    return docs;
  },
  show, action, read, pin, dismiss, toast, learn, changed, note, warded, quick, ending, lastCards, article, dialog, voice,
  noteRight: () => noteRight(s.note),
  // Minutes on the museum's clock that a mistake costs.
  spend(minutes) {
    s.elapsed = Math.min(Math.max(s.elapsed, s.limit - 30), s.elapsed + (minutes * s.limit) / PERIOD);
  },
});

// ---- Examine -------------------------------------------------------------------
// The case is read from the front and loaded from the back.
const CASE_X = -10.0;
function interact(name, p, at = s.player) {
  if (s.done) return;
  const [, kind, id] = /^(bay|trunk|listen|plate|cause|tag)-(\d+|g\d)$/.exec(name) || [];
  if (kind === "bay") return game.bay(Number(id));
  if (kind === "trunk") return game.trunk(id);
  if (kind === "plate") return game.mapTable(Number(id));
  if (kind === "cause") return game.causeBoard(Number(id));
  if (kind === "listen") {
    // A listening post reads its account aloud as it opens.
    const key = "panel-" + listening[id - 1];
    look(key);
    return void voice.speak(textOf(article));
  }
  if (kind === "tag") {
    const at = Object.keys(s.hung).find((k) => s.hung[k] === id);
    if (at !== undefined) return game.bay(Number(at));
    return s.open.includes(id) ? game.inside(id) : game.tray();
  }
  if (/^(hall-bench|rotunda-bench|g5-bench|g6-bench)/.test(name)) return look("bench");
  if (/^(shelving|range)-/.test(name)) return look("shelving");
  if (/^pelt-hung-/.test(name)) return look("pelts");
  const gate = /^gate-(?:needle-)?(north|south|east)$/.exec(name);
  if (gate) return game.shut("g1") ? game.inside("g1") : game.turnGate(gate[1]);
  switch (name) {
    case "case":
    case "case-note":
    case "case-drawer":
      return at.x < CASE_X - 0.2 || name === "case-drawer" ? game.caseBack() : game.caseFront();
    case "case-card":
      return read("card");
    case "map-table":
    case "map-drawer":
    case "plate-rack":
      return game.mapTable();
    case "relief-table":
    case "relief-drawer":
    case "vial":
      return game.reliefTable();
    case "relief-card":
      return read("reliefCard");
    case "ledger":
      return game.ledger();
    case "ledger-card":
      return read("ledgerCard");
    case "price-board":
      return read("prices");
    case "strongbox":
    case "strongbox-lid":
      return game.strongbox();
    case "cause-board":
      return game.causeBoard();
    case "bench-drawer":
    case "listen-bench":
      return game.benchDrawer();
    case "rail-map":
    case "map-lamp":
      return game.railMap();
    case "mail-drawer":
      return game.shut("g5") ? game.inside("g5") : game.railMap();
    case "radio":
    case "radio-dial":
      return game.tune("radio");
    case "tv":
    case "tv-screen":
    case "tv-knob":
      return game.tune("tv");
    case "log-board":
      return game.programLog();
    case "log-drawer":
      return game.shut("g6") ? game.inside("g6") : game.programLog();
    case "tray":
      return game.tray();
    case "keypad":
    case "store-door":
      return game.storeDoor();
    case "guard-clipboard":
      return read("clipboard");
    case "wet-floor":
      return read("floorSlip");
    case "wheel-tracks":
      return read("tracks");
    case "cart-board":
      return read("cartBoard");
    case "work-order":
      return read("workOrder");
    case "hall-clock":
    case "hall-clock-hour":
    case "hall-clock-minute":
      return look("hall-clock", () => article.insertAdjacentHTML("beforeend", "<p>It says " + timeText(minutes()) + ".</p>"));
    case "fire-doors":
      return game.fireDoors();
    case "cart":
      return game.cart();
    case "folder-left":
      return game.cart(c.folders[0]);
    case "folder-right":
      return game.cart(c.folders[1]);
    case "rotation-card":
      return read("rotation");
    case "phone":
    case "phone-shelf":
      return game.phone();
    case "notepad":
      return game.notepad();
    case "exit-door":
      return game.stairDoor();
    default:
      return look(name);
  }
}

// ---- Journal, hints, pause ----------------------------------------------
const hintBudget = () => (s.open.length > 4 ? 5 : 3);
// Which gallery the player is standing in, if any.
function galleryAt(p) {
  if (!p) return null;
  const y = -p.z;
  const row = y > 16.1 && y < 23.9 ? 0 : y > 8.1 && y < 15.9 ? 1 : y > 0.1 && y < 7.9 ? 2 : -1;
  if (row < 0 || Math.abs(p.x) < 4.3) return null;
  return GALLERIES[row + (p.x > 0 ? 3 : 0)];
}
function hints() {
  const rows = trail(c, s);
  const here = galleryAt(s.player);
  // Help with the room you're in, then with whatever comes next.
  const step = rows.find((r) => !r.done && r.at && r.at === here) || rows.find((r) => !r.done) || rows.at(-1);
  const left = hintBudget() - s.hintLog.length;
  const used = s.hintLog.filter((id) => id === step.key).length;
  show(
    "Hints",
    '<p class="mission">' +
      (left ? left + " of " + hintBudget() + " hints left" : "No hints left") +
      "</p><p>A hint is about the gallery you’re standing in, or your next step if you’re in the hall. Ask again about the same step and it gets more specific.</p>" +
      (s.hintLog.length
        ? "<h3>Hints you’ve used</h3>" +
          s.hintLog
            .map((id, i) => {
              const row = rows.find((r) => r.key === id);
              if (!row) return "";
              const tier = s.hintLog.slice(0, i).filter((k) => k === id).length;
              return '<p class="used">' + row.tiers[Math.min(tier, 2)] + "</p>";
            })
            .join("")
        : ""),
    "journal",
    "Optional help",
  );
  const use = action(left ? "Use a hint (" + left + " left)" : "No hints left", () => {
    s.hintLog.push(step.key);
    s.hints = s.hintLog.length;
    save();
    show("Hint " + s.hintLog.length + " of " + hintBudget(), "<p>" + step.tiers[Math.min(used, 2)] + "</p>", "journal", "Optional help");
    action("Back to notebook", journal);
    action("Close", dismiss);
  });
  use.disabled = !left;
  action("Back", journal);
}
// The notebook's page on the cart: what you've found, and what you make of it.
const evidenceNames = {
  clipboard: "The guard’s closing checklist",
  floorSlip: "The slip on the wet-floor sign",
  tracks: "The wheel tracks",
  cartBoard: "The cart sign-out board",
  workOrder: "The exhibits work order",
};
function cartPage() {
  refresh();
  const found = EVIDENCE.filter((k) => s.seen.includes(k));
  show(
    "What happened to Cart 3?",
    "<p>The curator’s note says it was by the hall doors. It isn’t there now.</p><h3>Evidence</h3>" + (found.length ? "" : "<p>Nothing yet. Look round the hall and the rotunda for anything the staff left behind today.</p>"),
    "journal notes",
    "Notebook",
  );
  for (const k of found)
    action(evidenceNames[k], () => {
      show(...docs[k]);
      action("Back", cartPage);
    }).className = "entry";
  article.insertAdjacentHTML("beforeend", "<h3>What you think</h3>");
  game.pickers(["who", "where", "why"], s.theory, (part, v) => {
    s.theory[part] = v;
    sound("chalk");
    save();
  });
  article.insertAdjacentHTML("beforeend", '<p class="aside">Nobody will tell you if you’re right. The curator will find out from your note.</p>');
  action("Back to notebook", journal);
}
function reread(key) {
  show(...entry(key));
  pin(key);
  action("Back to notebook", journal);
}
function journal() {
  refresh();
  const things = [...s.held.map((id) => itemNames[id]), ...(s.carrying ? ["A folder from the cart"] : [])];
  show(
    "Notebook",
    '<p class="mission">Find the second copy and get it into its case before the guard checks at 2:45. Then get to the bus.</p><h3>In your hands</h3><p class="items">' + (things.join(" · ") || "Nothing yet") + "</p>",
    "journal notes",
    "Field trip &nbsp;•&nbsp; the historic wing",
  );
  if (s.seen.includes("note")) {
    const says = [theoryLabel("who", s.theory.who), theoryLabel("where", s.theory.where)].filter(Boolean).join(" · ");
    article.insertAdjacentHTML("beforeend", "<h3>The missing cart</h3>");
    action("What happened to Cart 3?" + (says ? " " + says : ""), cartPage).className = "entry";
  }
  article.insertAdjacentHTML("beforeend", "<h3>Notes</h3>");
  const kept = s.notebook.filter((key) => entry(key));
  if (!kept.length) article.insertAdjacentHTML("beforeend", "<p>Nothing noted yet. Choose “Add to notebook” on anything you read or examine.</p>");
  for (const key of kept) action(entry(key)[0], () => reread(key)).className = "entry";
  article.insertAdjacentHTML("beforeend", '<h3><label for="jot">Your own notes</label></h3><textarea id="jot" rows="4" placeholder="Dates, numbers, hunches…"></textarea>');
  const jot = $("#jot");
  jot.value = s.jotted;
  jot.oninput = () => {
    s.jotted = jot.value.slice(0, 4000);
    save();
  };
  if (!storyOnly) {
    const locks = locksHere();
    const set = locks.filter((lock) => !cardsLeft(lock).length).length;
    const wrong = outstanding(s.quiz);
    article.insertAdjacentHTML(
      "beforeend",
      "<h3>Question cards</h3><p>" +
        set +
        " of " +
        locks.length +
        " locks answered." +
        (wrong ? " " + wrong + (wrong === 1 ? " question you missed will come back." : " questions you missed will come back.") : "") +
        "</p>",
    );
  }
  article.append(document.createElement("hr"));
  action("Hints · " + (hintBudget() - s.hintLog.length) + " left", hints);
  action("Controls", () => controls(journal));
  action("Close notebook", dismiss);
}
function howto() {
  const guide = $("#howto").content.firstElementChild.cloneNode(true);
  const box = guide.querySelector(".howto-lesson");
  box.hidden = storyOnly;
  box.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3"/><circle cx="16" cy="17" r="2.2"/></svg><p><b>' +
    (teacher ? "Your teacher’s questions." : "Minnesota history questions.") +
    "</b> " +
    (quick()
      ? "A question card guards each lock. Tap the number beside the right answer to get past."
      : "Solve each lock, then answer the question cards on it by tapping the number beside the right answer. You need both.") +
    " A wrong answer costs you time.</p>";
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
    "<p>The clock stops while you’re here. It is " + timeText(minutes()) + ", and the bus leaves at 2:45. Your game is saved on this device.</p>",
    "journal paused",
    "The Second Copy",
  );
  const picture = document.createElement("div");
  picture.className = "picture";
  picture.setAttribute("role", "group");
  picture.setAttribute("aria-labelledby", "picture-label");
  picture.innerHTML = '<span id="picture-label">Picture</span><div class="picture-choice"></div><p class="picture-note"></p>';
  const notes = {
    smooth: "Smooth: the picture gets softer on a slow computer. Walking stays fluid.",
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
  action("Resume", dismiss);
  action("Controls", () => controls(pause));
  if (!storyOnly) action("Score code", scorePage);
  action("Endings found", () => album(pause));
  action("Restart", () => {
    show("Start over?", "<p>This starts again with new object numbers, a new ledger and a new storage code.</p>", "journal paused");
    action("Start over", () => begin(newGame(undefined, s.visit)));
    action("Cancel", pause);
  });
  // Resume and the rest stay above the settings, in sight on a short screen.
  article.append(hands.report(), picture, lookSetting(() => sound("click")), clockSetting(), voice.setting(() => sound("click")));
  paint();
  menuLink();
}

// ---- The afternoon ----------------------------------------------------------
// From 2:00, when the wing closes behind your class, to the bus and the
// guard's last check at 2:45. The clock runs while you walk, read and solve.
// It stops for the notebook, hints, question cards and the pause menu, and
// for as long as you're in Gallery IV.
const START = 14 * 60;
const PERIOD = 45;
const CLOCK_KEY = "second-copy-clock";
let clockWaits = false;
try {
  clockWaits = localStorage.getItem(CLOCK_KEY) === "waits";
} catch {}
const inQuietRoom = () => galleryAt(room?.player || s?.player) === "g4";
function clockRuns() {
  if (!s || s.done || finish) return false;
  if (inQuietRoom()) return false;
  if (!dialog.open) return true;
  return !clockWaits && !dialog.matches(".paused, .journal, .howto, .warded");
}
function clockSetting() {
  const box = document.createElement("div");
  box.className = "picture";
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Clock while you read");
  box.innerHTML = '<span>While you read</span><div class="picture-choice"></div><p class="picture-note"></p>';
  const choice = box.querySelector(".picture-choice");
  const paint = () => {
    for (const b of choice.children) b.setAttribute("aria-pressed", String((b.dataset.clock === "waits") === clockWaits));
    box.querySelector(".picture-note").textContent = clockWaits ? "The clock only runs while you walk. Take as long as you like to read." : "The clock runs while you read and solve, as it would on a real field trip.";
  };
  for (const [k, label] of [
    ["runs", "Clock runs"],
    ["waits", "Clock waits"],
  ]) {
    const b = document.createElement("button");
    b.dataset.clock = k;
    b.textContent = label;
    b.onclick = () => {
      clockWaits = k === "waits";
      try {
        localStorage.setItem(CLOCK_KEY, k);
      } catch {}
      sound("click");
      paint();
    };
    choice.append(b);
  }
  paint();
  return box;
}
function minutes() {
  if (!s) return 0;
  return Math.min(PERIOD, (s.elapsed * PERIOD) / s.limit);
}
function timeText(m) {
  const total = START + Math.floor(m + 1e-6);
  const h = Math.floor(total / 60),
    mm = total % 60;
  return (h % 12 || 12) + ":" + String(mm).padStart(2, "0");
}
const warnings = [
  [15, "2:15. A loudspeaker in the new wing: “School groups, buses board in thirty minutes.”"],
  [30, "2:30. The loudspeaker again: “Fifteen minutes to boarding.”"],
  [40, "2:40. Five minutes. Your teacher will be counting heads."],
  [44, "2:44. One minute. Somewhere below, a ring of keys."],
];
let lastMinute = -1,
  saidUntil = 0;
function paintClock() {
  if (!s || finish) return;
  const m = minutes();
  const quiet = inQuietRoom();
  const face = $("#dawn"),
    when = $("#when");
  face.querySelector("b").textContent = timeText(m);
  face.classList.toggle("late", m >= 35);
  face.classList.toggle("last", m >= 42);
  face.classList.toggle("held", quiet);
  $("#held").textContent = quiet ? "stopped in this room" : "";
  if (performance.now() > saidUntil) when.textContent = timeText(m) + (clockRuns() ? "" : " · clock stopped");
  when.classList.toggle("late", m >= 35);
}
function tick() {
  if (!s || finish || s.done) return;
  const m = minutes();
  paintClock();
  const minute = Math.floor(m);
  if (lastMinute >= 0 && minute > lastMinute && minute % 15 === 0) sound("hour");
  lastMinute = minute;
  for (const [at, text] of warnings)
    if (m >= at && m < at + 2 && !s.warned.includes(at)) {
      s.warned.push(at);
      toast(text);
      $("#when").textContent = text;
      saidUntil = performance.now() + 7000;
      save();
    }
  if (m >= PERIOD && (clockRuns() || !dialog.open)) ending("closing");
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
    found = (JSON.parse(localStorage.getItem(ENDINGS_KEY)) || []).filter((k) => endings.some(([e]) => e === k));
  } catch {}
  if (kind && !found.includes(kind)) found.push(kind);
  try {
    localStorage.setItem(ENDINGS_KEY, JSON.stringify(found));
  } catch {}
  return found;
}
// Every ending there is: the ones found on this device by name, the rest
// as a nudge.
function albumList(found) {
  return (
    '<ol class="album">' +
    endings
      .map(([k, title, lead]) => {
        const have = found.includes(k);
        return '<li class="' + (have ? "found" : "") + '"><b>' + (have ? title : "Not found yet") + "</b><span>" + lead + "</span></li>";
      })
      .join("") +
    "</ol>"
  );
}
function album(back) {
  const found = endingsFound();
  show("Endings", "<p>" + found.length + " of " + endings.length + " found on this device.</p>" + albumList(found), "journal paused", "The Second Copy");
  action("Back", back || dismiss);
}
function ending(kind) {
  if (s.done) return;
  s.done = true;
  s.over = kind;
  save();
  showEnding(kind);
}
// Also how a finished game is read again after a reload.
function showEnding(kind) {
  finish = true;
  $("#hud").hidden = true;
  if (kind !== "alarm") sound(kind === "closing" ? "horn" : "end");
  const index = endings.findIndex(([k]) => k === kind);
  const found = endingsFound(kind);
  room.refresh();
  show(
    endings[index][1],
    endingText(kind, s) +
    (s.rocksSorted && kind !== "alarm" ? "<p>In the hall, a second-grade class stops at the rock table. Every rock is lying above its own name. They get to take them all out and start again.</p>" : "") +
      summary() +
      scoreCard(endings[index][1]) +
      lessonReport() +
      "<details><summary>Endings: " + found.length + " of " + endings.length + " found</summary>" + albumList(found) + "</details>",
    "journal ending",
    timeText(minutes()) + " &nbsp;•&nbsp; " + (kind === "alarm" ? "The front steps" : kind === "closing" ? "The hall" : "The bus"),
  );
  const seed = s.seed,
    v = s.visit;
  action("Play this game again", () => begin(newGame(seed, v)));
  action("New game", () => begin(newGame(undefined, v)));
  menuLink();
}
// A downloaded file has no menu to go back to.
function menuLink() {
  if (!document.querySelector("#room-assets")) article.insertAdjacentHTML("beforeend", '<a href="index.html">Room menu</a>');
}
function begin(state) {
  finish = false;
  if (dialog.open) dialog.close();
  toast("");
  s = state;
  c = makeCase(s.seed);
  // The relief table's dials start as the last visitor left them.
  if (!s.gates) s.gates = { ...c.gates };
  if (!s.causes) s.causes = c.causes.slice();
  if (!s.quiz) s.quiz = newQuiz(s.seed, lesson, FINAL);
  refresh();
  if (!s.limit) s.limit = visitMinutes(typeof s.visit === "string" ? s.visit : "") * 60;
  lastMinute = -1;
  saidUntil = 0;
  $("#welcome").hidden = true;
  $("#hud").hidden = false;
  document.body.classList.remove("menu");
  $("#audio").setAttribute("aria-pressed", String(startSound()));
  room.apply(s, c);
  hands.load(s);
  tick();
  $("#room").focus({ preventScroll: true });
  $("#basics").classList.remove("fade");
  clearTimeout(basicsTimer);
  basicsTimer = setTimeout(() => $("#basics").classList.add("fade"), 6500);
  save();
  if (!s.seen.includes("intro")) {
    learn("intro");
    show(
      "Everybody out",
      "<p>You stopped to look at one more thing. By the time you turned round, the galleries were quiet, and somewhere down the hall two heavy doors swung shut.</p><p>It’s 2:00. The historic wing has closed early, your class is on the other side of those doors, and your phone is on the bus.</p><p>The one more thing is a glass case. It’s supposed to hold one of Minnesota’s two original constitutions. It’s empty, and you’re the only person in the room with it.</p>",
      "paper look",
      "Gallery III",
    );
    action("Look closer", () => interact("case", null, { x: 0 }));
    action("Look around", dismiss);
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
let atEnding = !!saved?.done && endings.some(([k]) => k === saved.over);
const newLabel = "Start";
const startLabel = resume ? "Continue" : atEnding ? "Read the ending" : newLabel;
function startGame() {
  if (!ready) return openBrief();
  closeBrief(false);
  if (atEnding) {
    atEnding = false;
    begin(saved);
    return showEnding(saved.over);
  }
  begin(resume ? saved : newGame(undefined, visitNow()));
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
if (atEnding) {
  const freshButton = document.createElement("button");
  freshButton.id = "fresh";
  freshButton.textContent = "New game";
  freshButton.onclick = () => {
    atEnding = false;
    enter.textContent = go.textContent = newLabel;
    enter.focus({ preventScroll: true });
    freshButton.remove();
    startGame();
  };
  enter.after(freshButton);
}
function menu() {
  const pace = $("#pace");
  const roll = $("#roll");
  const about = document.createElement("p");
  about.className = "lesson-note";
  roll.before(about);
  const paint = () => {
    const v = visitNow();
    const n = Array.isArray(v) ? new Set([...v, "g3"]).size : VISITS[v].galleries;
    const galleries = n === GALLERIES.length ? "all six galleries" : n === 1 ? "Gallery III" : "Gallery III and " + ["", "one other", "two others", "three others", "four others"][n - 1];
    about.innerHTML =
      (teacher ? "<b>" + esc(lesson.title || "Your teacher’s lesson") + "</b> · " + lesson.questions.length + " questions · " : storyOnly ? "<b>Story only</b> · " : "") + galleries + " · " + visitMinutes(v) + " minutes until the bus" + (quick() ? " · Quick" : "");
    for (const b of pace.children) b.setAttribute("aria-pressed", String(b.dataset.visit === v));
  };
  if (!fixedVisit && !resume)
    for (const [k, v] of Object.entries(VISITS)) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.visit = k;
      b.textContent = v.label;
      b.onclick = () => {
        visit = k;
        try {
          localStorage.setItem(VISIT_KEY, k);
        } catch {}
        paint();
      };
      pace.append(b);
    }
  else pace.parentElement.hidden = true;
  paint();
  if (resume) {
    s = saved;
    about.textContent = "Your game is saved at " + timeText(minutes()) + ".";
    s = null;
    const again = document.createElement("button");
    again.type = "button";
    again.textContent = "Start a new game";
    again.className = "fresh";
    again.onclick = () => {
      clearGame();
      location.reload();
    };
    about.append(" ", again);
  }
  const found = endingsFound();
  if (found.length) {
    roll.innerHTML = '<button type="button" id="album">' + found.length + " of " + endings.length + " endings found</button>";
    $("#album").onclick = () => album();
  }
}
async function load() {
  try {
    room = await createView({ progress, interact, sound, toast, pause, journal, save, runs: clockRuns });
    const puzzle = Things.puzzle({ sound, toast });
    hands = await carry({ view: room, model: room.model, file: Things.FILE, ...Things, ...puzzle, save, sound, toast, voice });
    puzzle.mount(hands);
    room.extend(hands);
    window.secondCopy = { hands, room, state: () => s, case: () => c, lesson, interact, begin, newGame, clockRuns, voice };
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
    $("#fresh")?.remove();
    const message = loadMessage(error, "The museum couldn’t load. Use a browser with WebGL and make sure all the game files are available.");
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
