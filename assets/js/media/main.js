// The Ghost Print Job: game state, puzzles and the page around the room.
// Forked from The Last Lesson's main.js: the same dialogs, notebook, hints,
// teacher question cards, pause and endings, around a different mystery.
import { lab } from "./lab.js";
import { lunch } from "./lunch.js";
import { dialLock, loanNotes, markRows } from "./loanDesk.js";
import { marginNote, readPoem } from "./acrostic.js";
import { callSlip, tapCatalog } from "./catalog.js";
import { copierKey } from "./copier.js";
import { canSendGame } from "./draw.js";
import { guide } from "./guide.js";
import { cardKey, signs, emblems, messageRows } from "./postcard.js";
import { calls, nextCall } from "./radio.js";
import { records, bundles, edition, newProof, proofCase, resolution, replies, dispositionNames, instructions, cue } from "./proof.js";
import { lookSetting } from "../kit/look.js";
import { carry } from "../kit/things.js";
import * as Things from "./things.js";
import { readAloud, textOf } from "../kit/readAloud.js";
import { explain } from "../kit/explain.js";
import { loadMessage } from "../kit/steady.js";
import { scoreCode, scorePanel } from "../kit/scoreCode.js";
import { createView } from "./view.js";
import { turned, EAST, wheelX } from "./walk.js";
import { makeCase, newGame, readGame, saveGame, useGameKey, THEO } from "./case.js";
import { COLS, ROWS, GAP_COLS, GAP_ROW, U, VIEW, outline, picture, pieceFront } from "./jigsaw.js";
import { findLesson, canStrike, lessonKey, newQuiz, view, reveal, readDelay, answer, strike, clearOthers, outstanding, report } from "../archiveQuiz.js";
import { documents, pageSix, looks, trail, secretsList, itemNames, esc, endings, endingOf, evidence, blanks, statement, wrongBlanks, accused, bracelet, goal, search, HERE } from "./story.js";
import { audition, audible, stopTape, sound, speak, hush, toggleSound, startSound } from "./sound.js";
import { asset } from "../archiveModel.js";

const $ = (s) => document.querySelector(s);
const dialog = $("dialog"),
  article = $("article");
const enter = $("#enter");
let sideB, league, room, hands,
  s,
  c,
  docs,
  timer,
  basicsTimer,
  finish = false;
// A teacher's lesson file pins question cards to the locks. Without one the
// game is the story alone.
const lesson = findLesson(window);
if (lesson) useGameKey(lessonKey(lesson, "media-center-lesson-"));
const saved = readGame();

function save() {
  if (s) saveGame(s);
}
function toast(text) {
  clearTimeout(timer);
  $("#toast").textContent = text;
  if (text) timer = setTimeout(() => ($("#toast").textContent = ""), Math.max(3800, text.length * 55));
}
// Any page can be read aloud, at the speed set in the pause menu.
const voice = readAloud("escape-rooms", { before: hush });
function action(text, fn) {
  const b = document.createElement("button");
  b.textContent = text;
  b.onclick = fn;
  article.append(b);
  return b;
}
function show(title, html = "", style = "", eyebrow = HERE) {
  room?.settle();
  voice.stop();
  delete dialog.dataset.insert;
  dialog.className = style;
  dialog.onkeydown = null;
  html = html.replace(/(src|href)="(assets\/[^"]+)"/g, (_, attr, path) => attr + '="' + asset(path) + '"');
  article.innerHTML = "<small>" + eyebrow + '</small><h2 id="title">' + title + "</h2>" + html;
  $("#close").hidden = finish;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function dismiss() {
  if (!finish) dialog.close();
}
function inspect(id) {
  dialog.dataset.insert = id;
  room.mark();
  // Runs once the dialog has the rest of its controls.
  queueMicrotask(twins);
}
// Where the real thing beside the card can be worked by hand, its buttons
// and copies (.twin) wait out of sight on a big screen. Tab reaches them,
// and this brings them back for good.
let buttons = false;
try {
  buttons = localStorage.getItem("media-center-buttons") === "on";
} catch {}
function twins() {
  dialog.toggleAttribute("data-buttons", buttons);
  const copies = article.querySelectorAll(".twin");
  if (!dialog.dataset.insert || !copies.length || article.querySelector(".use-buttons")) return;
  const b = document.createElement("button");
  b.className = "use-buttons";
  const names = [...copies].some((o) => o.matches("button, input") || o.querySelector("button, input, [role=button]")) ? ["Use buttons instead", "Hide the buttons"]
    : [...copies].some((o) => o.matches("canvas, svg")) ? ["Show a flat copy", "Hide the flat copy"]
    : ["Show it as text", "Hide the text"];
  const label = () => {
    b.textContent = names[Number(buttons)];
    b.setAttribute("aria-pressed", String(buttons));
  };
  b.onclick = () => {
    buttons = !buttons;
    try {
      localStorage.setItem("media-center-buttons", buttons ? "on" : "off");
    } catch {}
    dialog.toggleAttribute("data-buttons", buttons);
    label();
  };
  label();
  copies[copies.length - 1].after(b);
}
// A modal's backdrop normally consumes every click. On larger screens,
// expose a part of the physical object to the right dialog's own events.
// The labelled controls stay available for keys and smaller screens.
function workArea() {
  const panel = document.createElement("div");
  panel.className = "rig-hit-area";
  panel.setAttribute("aria-hidden","true");
  article.append(panel);
  return panel;
}
$("#close").onclick = dismiss;
dialog.addEventListener("cancel", (e) => {
  if (finish) e.preventDefault();
});
dialog.addEventListener("close", () => {
  voice.stop();
  // A close event is delivered asynchronously. Don't clear a new insert
  // when another examination has already opened in the same frame.
  if (dialog.open) return;
  stopTape();
  room?.previewTurn(0);
  room?.turnRange(0);
  room?.liftLabel(false);
  room?.browse(-1);
  room?.dragMagnet(null);
  // Whatever you were searching goes back the way it was.
  room?.search();
  if (s?.proof) s.proof.file = 0;
  room?.playTape(0);
  save();
  room?.mark();
});
const reader = voice.button(() => textOf(article));
reader.id = "read-aloud";
// After it in the page, so a card still opens with Close under the keyboard.
$("#close").after(reader);
function learn(id) {
  if (!s.seen.includes(id)) s.seen.push(id);
  save();
}
function take(id, quiet = false) {
  if (s.items.includes(id)) return;
  s.items.push(id);
  sound("take");
  save();
  if (!quiet) toast(itemNames[id] + " added to your folder.");
}
function secret(id) {
  if (s.seen.includes("secret:" + id)) return;
  learn("secret:" + id);
  sound("chime");
  const found = secretsList.filter(([key]) => s.seen.includes("secret:" + key)).length;
  toast("Secret found · " + found + " of " + secretsList.length);
}

// ---- Research cards ---------------------------------------------------------
// Each card carries one of the teacher's questions with a number beside every
// answer. Tapping the right answer's number frees the lock. In Layered
// lessons the lock's own puzzle comes first; in Quick lessons the card alone
// opens it.
const LOCKS = ["study", "chromebooks", "catalog", "stacks", "server", "copier"];
const FINAL = "report";
const lockNames = {
  study: "Study Room A’s keypad",
  chromebooks: "The Chromebook cart",
  catalog: "The library catalog",
  stacks: "The 900s shelf",
  server: "The old server",
  copier: "The copier’s held job",
  report: "Your note for Ms. Varga",
};
// Three hints at a time, and a used one comes back after a few minutes.
const HINTS = 3;
const HINT_EVERY = 240;
function useHint(id) {
  if (s.hintsLeft <= 0) return false;
  if (s.hintsLeft === HINTS) s.hintAt = s.elapsed + HINT_EVERY;
  s.hintsLeft--;
  s.hintLog.push(id);
  s.hints = s.hintLog.length;
  save();
  return true;
}
function refillHints() {
  if (s.hintsLeft >= HINTS || s.elapsed < s.hintAt) return;
  s.hintsLeft++;
  s.hintAt = s.elapsed + HINT_EVERY;
  save();
}
let cardTimer;
function minutesText(n) {
  n = Math.round(n);
  return n + (n === 1 ? " minute" : " minutes");
}
function questionCard(lock, onSet) {
  const box = document.createElement("section");
  box.className = "slip lesson-card";
  box.setAttribute("aria-label", "Research card");
  article.append(box);
  const alive = () => box.isConnected && dialog.open;
  function sealed(note) {
    box.classList.add("set");
    box.innerHTML = '<small>Research card</small><p class="slip-set">' + (note || "Answered. The card has a green check on it.") + "</p>";
  }
  function render(note = "") {
    voice.stop();
    clearInterval(cardTimer);
    clearTimeout(cardTimer);
    if (lock !== FINAL && s.quiz.solved[lock]) return sealed();
    const v = view(s.quiz, lesson, lock);
    const wait = s.quiz.until - Date.now();
    const hidden = wait > 0 || !s.quiz.cards[lock].shown;
    const left = s.hintsLeft;
    box.innerHTML =
      "<small>Research card" +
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
        if (s.hintsLeft <= 0 || strike(s.quiz, lesson, lock) < 0) return;
        useHint("card:" + lock);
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
    // The bell comes sooner, but never without a little time to act.
    if (s.limit) s.limit = Math.max(s.elapsed + 30, s.limit - result.penalty);
    sound("locked");
    save();
    tick();
    const cost = s.limit ? " The bell comes " + minutesText((result.penalty / s.limit) * PERIOD) + " sooner." : "";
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
  if (!lesson || s.quiz.solved[lock]) return open();
  show(title, "", "paper look warded", eyebrow);
  questionCard(lock, () => soon(open));
  action("Step back", dismiss);
}
const quick = () => lesson?.mode === "quick";
// Cards aren't only on the locks. Each game also pins one to about half of
// the ordinary things you examine, so a card says nothing about whether the
// thing behind it matters.
const unscreened = new Set(["window", "lights", "chairs", "tables", "range-label", "range-books", "doors"]);
function screened(key) {
  if (!lesson || unscreened.has(key.replace(/^look:/, ""))) return false;
  let h = (s.seed ^ 0x2545f491) >>> 0;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  return ((h ^ (h >>> 12)) >>> 0) % 100 < 55;
}
function cardName(key) {
  if (lockNames[key]) return lockNames[key];
  const v = entry(key);
  return (v?.[0] || "This").replace(/<[^>]*>/g, "");
}
function screen(key, then) {
  if (!screened(key) || s.quiz.solved[key]) return then();
  sound("paper");
  warded(key, cardName(key), "A card stuck here", then);
}
function lastCards(then) {
  if (!lesson || !outstanding(s.quiz)) return then();
  clearOthers(s.quiz, FINAL);
  const n = outstanding(s.quiz);
  show(
    "One more thing",
    "<p>Stuck to the counter beside Ms. Varga’s note is one last card: “Before you sign it, fix what you got wrong.” " +
      (n === 1 ? "One of the cards is still wrong." : n + " of the cards are still wrong.") +
      "</p>",
    "paper look warded",
  );
  questionCard(FINAL, () =>
    soon(() => {
      if (outstanding(s.quiz)) lastCards(then);
      else then();
    }),
  );
  action("Not yet", dismiss);
}
// The code a student hands in. No ending yet: the score so far.
function scoreCard(ending) {
  if (!lesson) return "";
  return scorePanel(scoreCode({ room: "media.html", lesson, quiz: s.quiz, ending, hints: s.hints, seconds: s.elapsed }), !!ending, lesson.form);
}
function scorePage() {
  show("Score code", scoreCard(), "journal paused", "The Ghost Print Job");
  action("Back", pause);
}
function lessonReport() {
  if (!lesson) return "";
  const r = report(s.quiz, lesson);
  return (
    '<section class="lesson-report"><h3>Lesson report</h3><p><b>' +
    r.asked +
    " of " +
    r.assigned +
    " assigned questions tried</b> &nbsp;·&nbsp; " +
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
              (m.why ? "<p>" + esc(m.why) + "</p>" : "") +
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
    if (!lesson || !s.quiz.cards[lock]) return null;
    const v = view(s.quiz, lesson, lock);
    return [
      "Research card: " + cardName(lock).replace(/^The /, "the "),
      '<p class="slip-q">' +
        esc(v.question) +
        "</p><ul>" +
        v.answers.map((a) => "<li" + (a.struck ? ' class="struck"' : "") + ">" + esc(a.text) + "</li>").join("") +
        "</ul><p>Answer it where the card is stuck.</p>",
      "paper",
      "Copied from a research card" + (v.topic ? " &nbsp;·&nbsp; " + esc(v.topic) : ""),
    ];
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
  if (id === "sheet") markRows(s,c,{article,room,inspect,workArea,sound,save});
  if (id === "theo") {
    inspect("theo");
    workArea().onclick = e => {
      const uv = room.pagePoint(e,"laptop");
      if (!uv || uv.x < .04 || uv.x > .32 || (1-uv.y)*124 < 96 || (1-uv.y)*124 > 112) return;
      sound("key");
      dismiss();
    };
  }
  if (id === "page1") readPoem(s,c,{article,room,inspect,workArea,sound,save});
  if (id === "bracelet") holdBracelet();
  pin(id);
  action(after ? after[0] : "Put away", after ? after[1] : dismiss);
}
// The bracelet in your hand: drag it round, or turn it over.
function holdBracelet() {
  const lie = s.bracelet;
  const holder = document.createElement("div");
  holder.className = "bracelet-hand";
  article.querySelector("svg.bracelet").replaceWith(holder);
  const draw = (turn = lie.turn) => (holder.innerHTML = bracelet(c, { turn, over: lie.over }));
  draw();
  let from, start = 0, turn = 0;
  const angle = (e) => {
    const box = holder.getBoundingClientRect();
    return Math.atan2(e.clientY - box.top - box.height / 2, e.clientX - box.left - box.width / 2);
  };
  const set = (n) => {
    lie.turn = ((Math.round(n) % 8) + 8) % 8;
    sound("card");
    save();
    draw();
  };
  holder.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    from = angle(e);
    start = turn = lie.turn;
    holder.setPointerCapture(e.pointerId);
  };
  holder.onpointermove = (e) => {
    if (from == null || !holder.hasPointerCapture(e.pointerId)) return;
    const now = angle(e), by = now - from;
    turn += (Math.atan2(Math.sin(by), Math.cos(by)) / Math.PI) * 4;
    from = now;
    draw(turn);
  };
  holder.onpointerup = holder.onpointercancel = () => {
    if (from == null) return;
    from = null;
    if (Math.abs(turn - start) > 0.05) set(turn);
  };
  const tools = document.createElement("div");
  tools.className = "hand-tools";
  for (const [label, name, fn] of [
    ["↺", "Turn it left", () => set(lie.turn - 1)],
    ["Turn it over", "Turn it over", () => {
      lie.over = !lie.over;
      sound("paper");
      save();
      draw();
    }],
    ["↻", "Turn it right", () => set(lie.turn + 1)],
  ]) {
    const b = document.createElement("button");
    b.textContent = label;
    b.setAttribute("aria-label", name);
    b.onclick = fn;
    tools.append(b);
  }
  holder.after(tools);
}
function look(id, extra) {
  const v = looks(c, s)[id];
  if (!v) return;
  screen("look:" + id, () => {
    learn("look:" + id);
    show(v[0], v[1], "paper look");
    pin("look:" + id);
    extra?.();
    action("Done", dismiss);
  });
}

// ---- Puzzles -------------------------------------------------------------
// A keypad: digits into a little display, Enter to try them.
function keypad({ title, intro, eyebrow, length = 4, label = "Enter", check, style = "" }) {
  let typed = "";
  show(
    title,
    intro +
      '<div class="keypad' +
      (style ? " twin " : "") +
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
  const paint = (note,key) => {
    if (!read.isConnected) return;
    read.textContent = note || typed.padEnd(length, "·").split("").join(" ");
    if (style === "copier-keys") room.displayPIN(note || typed,key);
    if (style === "study-keys") room.studyCode(note || typed,key);
  };
  const press = (k) => {
    if (k === "⌫") typed = typed.slice(0, -1);
    else if (k === "✓") {
      if (typed.length < length) return paint("",k);
      const ok = check(typed);
      if (!ok) {
        sound("locked");
        typed = "";
        paint("ERROR",k);
        setTimeout(() => dialog.open && paint(), 700);
      }
      return;
    } else if (typed.length < length) typed += k;
    sound("key");
    paint("",k);
  };
  for (const b of article.querySelectorAll("[data-k]")) b.onclick = () => press(b.dataset.k);
  if (style === "copier-keys") {
    workArea().onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      const hit = room.inspectPoint(e);
      const key = hit?.name === "copier-screen" ? copierKey(hit.uv) :
        hit?.name.startsWith("copier:") ? hit.name.slice(7) : null;
      if (key) press(key);
    };
  }
  if (style === "study-keys") {
    inspect("studyKeys");
    workArea().onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      const name = room.inspectHit(e);
      if (name?.startsWith("keypad:")) press(name.slice(7));
    };
  }
  dialog.onkeydown = (e) => {
    if (/^[0-9]$/.test(e.key)) {
      // Take the focus off the close button, so Enter submits the code.
      const head = $("#title");
      head.tabIndex = -1;
      head.focus({preventScroll:true});
      press(e.key);
    }
    else if (e.key === "Backspace") press("⌫");
    else if (e.key === "Enter" && e.target.tagName !== "BUTTON") press("✓");
    else return;
    e.preventDefault();
  };
  paint();
}

// Study Room A: the slip on the door, then the keypad.
function studyDoor(onKeypad) {
  if (s.studyOpen) return look("study-a-open");
  refresh();
  learn("slip");
  if (!onKeypad) {
    sound("paper");
    show(...docs.slip);
    inspect("slip");
    pin("slip");
    action("Use the keypad", () => studyKeypad());
    return action("Step back", dismiss);
  }
  studyKeypad();
}
function studyKeypad() {
  if (s.studyOpen) return look("study-a-open");
  if (quick()) return warded("study", lockNames.study, "Study Room A", openStudy);
  keypad({
    title: "Study Room A",
    intro: "<p>Theo’s slip: <i>the last four digits of the asset tag on the Chromebook you signed out today.</i></p>" + loanNotes(c,s),
    style: "study-keys",
    eyebrow: "Study Room A",
    check: (code) => {
      if (code !== c.doorCode) return false;
      warded("study", lockNames.study, "Study Room A", openStudy);
      return true;
    },
  });
  action("Read the slip", () => studyDoor(false));
  action("Step back", dismiss);
}
function openStudy() {
  s.studyOpen = true;
  sound("open");
  sound("latch");
  save();
  show(
    "Click.",
    "<p>The light turns green and the latch clicks. You pull the door open. Theo’s things are just as he left them: his backpack on a chair, his Chromebook open, a few papers by it.</p>",
    "paper look",
    "Study Room A",
  );
  action("Done", dismiss);
}

// The Chromebook cart's combination lock: four wheels, 0 to 9.
function cart() {
  if (s.cartOpen) {
    if (!s.proof.handle) return sideB.takeHandle();
    return look("cart-open",() => inspect("cart"));
  }
  refresh();
  learn("tag");
  if (quick()) return warded("chromebooks", lockNames.chromebooks, "Chromebook cart", openCart);
  if (!Array.isArray(s.lock) || s.lock.length !== 4) s.lock = [0, 0, 0, 0];
  show(
    "The Chromebook cart",
    '<p class="pencil">“Combo = slots still signed out this period. Smallest first, two digits each. — Ms. V”</p>' +
      loanNotes(c,s) + '<p class="hands-on">Drag a wheel up or down. Pull the black grip down to test it, or type four digits and press Enter.</p><div class="dials lock twin">' +
      [0, 1, 2, 3]
        .map(
          (i) =>
            '<div class="ring"><span>Wheel ' +
            (i + 1) +
            '</span><div class="turn"><button data-w="' +
            i +
            ':1" aria-label="Wheel ' +
            (i + 1) +
            ' up">▲</button><b id="w' +
            i +
            '" aria-live="polite"></b><button data-w="' +
            i +
            ':-1" aria-label="Wheel ' +
            (i + 1) +
            ' down">▼</button></div></div>',
        )
        .join("") +
      '</div><p class="lock-message" role="status"></p>',
    "puzzle padlock",
    "Chromebook cart",
  );
  const pull = () => {
    if (s.lock.join("") === c.cartCode) warded("chromebooks", lockNames.chromebooks, "Chromebook cart", openCart);
    else {
      sound("locked");
      room.pullLock(1);
      room.pullLock(0);
      article.querySelector(".lock-message").textContent = "The shackle holds. Check the slot numbers against the sheet.";
    }
  };
  dialLock(s,{article,dialog,room,inspect,workArea,sound,save,pull});
  pin("tag");
  action("Pull the lock", pull);
  action("Read the sign-out sheet", () => screen("look:sheet", () => read("sheet", ["Back to the lock", cart])));
  action("Leave it", dismiss);
}
function openCart() {
  s.cartOpen = true;
  sound("open");
  sound("door");
  save();
  sideB.takeHandle("<p>The doors swing wide. Two slots are empty, " + c.out.map((n) => String(n).padStart(2, "0")).join(" and ") + ".</p>");
}

// The library catalog on the circulation computer.
function catalogDialog(query = "") {
  show(
    "Library Catalog",
    '<p>Search by title, author or subject. Copy a call number for the trip into the stacks.</p>' + marginNote(s,c) +
    '<form class="opac" autocomplete="off"><input id="q" type="search" aria-label="Search the catalog" placeholder="Search…" maxlength="40" /><button>Search</button></form><div id="hits" class="hits twin" aria-live="polite"></div><div class="copy-slip" role="status">'+callSlip(s,c)+'</div>',
    "puzzle opac-dialog",
    "Circulation computer",
  );
  const input = $("#q");
  const form = article.querySelector("form");
  const hits = $("#hits");
  inspect("catalog");
  const type = () => {
    hits.textContent = "";
    room.catalog(input.value,null);
  };
  type();
  input.oninput = type;
  workArea().onclick = e => {
    const target = tapCatalog(room.workPoint(e,"catalog"));
    if (target === "go") form.requestSubmit();
    else if (target === "edit") input.focus();
    else if (Number.isInteger(target)) hits.querySelectorAll("button")[target]?.click();
  };
  const run = () => {
    const q = input.value.trim();
    if (!q) return;
    sound("key");
    const word = q.toUpperCase();
    if (!s.searched.includes(word)) s.searched.push(word);
    save();
    const found = search(c, q);
    if (word === c.word && !s.found) {
      // The right book. Its record needs the lock's card first.
      return warded("catalog", lockNames.catalog, "Circulation computer", () => {
        s.found = true;
        save();
        catalogDialog(q);
      });
    }
    room.catalog(q,found);
    hits.innerHTML = found.length
      ? '<p class="label">' +
        found.length +
        (found.length === 1 ? " result" : " results") +
        " for “" +
        esc(q) +
        "”</p><ul>" +
        found
          .map(
            (b) =>
              '<li><b>' +
              esc(b.title) +
              "</b><span>" +
              esc(b.author) +
              (b.subjects.length ? " &nbsp;·&nbsp; Subjects: " + b.subjects.map(esc).join(", ") : "") +
              '</span><span class="call">' +
              esc(b.call) +
              '</span><span class="where">' +
              b.where +
              " &nbsp;·&nbsp; Available</span><button>Copy call number</button></li>",
          )
          .join("") +
        "</ul>"
      : "<p>No results for “" + esc(q) + "”.</p>";
    hits.querySelectorAll("button").forEach((b,i) => {
      b.setAttribute("aria-label","Copy "+found[i].call);
      b.onclick = () => {
        s.call = found[i].call;
        sound("paper");
        article.querySelector(".copy-slip").innerHTML = callSlip(s,c);
        room.mark();
        save();
      };
    });
    if (word === c.word) learn("record");
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    run();
  };
  if (quick() && !s.found)
    action("Look up the book from page 1", () =>
      warded("catalog", lockNames.catalog, "Circulation computer", () => {
        s.found = true;
        save();
        catalogDialog(c.word);
      }),
    );
  if (query) {
    input.value = query;
    run();
  } else input.focus();
  if (s.items.includes("page1")) action("Check page 1", () =>
    read("page1",["Back to the catalog",() => catalogDialog(input.value)]));
  action("Step back", dismiss);
}

// The compact shelving: each range's wheel opens the aisle on its north side.
const rangeLabels = ["000 – 199", "200 – 399", "400 – 599", "600 – 799", "800 – 899", "900 – 999"];
function crank(i, at) {
  const a = i + 1;
  const open = s.aisle === a;
  show(
    "Range " + rangeLabels[i],
    (open ? "<p>This aisle is open. Turn the handle to roll the shelves back together.</p>"
      : "<p>The three handles are worn smooth. Turning one rolls the shelves along the rails. The gap opens between this label and <b>" + rangeLabels[a] + "</b>.</p>") +
    '<p class="hands-on">Drag a handle around the hub or use the button below.</p>',
    "paper look",
    "Compact shelving",
  );
  room.focusRange(i);
  inspect("wheel");
  const turn = (arc=0) => {
    if (at.aisle != null) {
      room.turnRange(0);
      return toast("Step out of the aisle first. Nobody gets squashed on your watch.");
    }
    room.turnRange(arc,true);
    s.aisle = open ? 0 : a;
    sound("crank");
    save();
    dismiss();
  };
  function lift() {
    const k = hidden("label");
    const there = k >= 0 && !s.items.includes("piece-" + k);
    show(
      "The label card",
      "<p>The card slides up out of its metal holder. Behind it is dust, and an older card that says 000 – 099 in typewriter letters.</p>" +
        (there ? "<p>Between the two, pressed flat, is a single jigsaw piece.</p>" : ""),
      "paper look",
      "Compact shelving",
    );
    room.liftLabel(true, there);
    sound(there ? "chime" : "paper");
    inspect("label");
    if (there) action("Take the piece", () => pocket(k, "Compact shelving"));
    action("Slide the card back", dismiss);
  }
  action(open ? "Close this aisle" : "Turn the wheel", () => turn());
  if (i === 0) action("Slide out the label card", lift);
  const panel = workArea();
  let previous, arc = 0;
  const angle = event => {
    const point = room.workPoint(event,"wheel");
    if (!point) return null;
    const x = point.x-wheelX(i,room.pose), y = 1.08-point.y;
    if (event.type === "pointerdown" && i === 0 && Math.abs(x)<.13 && Math.abs(y+.57)<.09) {
      lift();
      return null;
    }
    if (event.type === "pointerdown" && !room.wheelGrip(x,y)) return null;
    return Math.hypot(x,y) < .047 ? null : Math.atan2(y,x);
  };
  panel.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    previous = angle(event);
    if (previous == null) return;
    arc = 0;
    panel.setPointerCapture(event.pointerId);
  };
  panel.onpointermove = event => {
    if (!panel.hasPointerCapture(event.pointerId) || !dialog.open) return;
    const next = angle(event);
    if (next == null) return;
    const delta = next-previous;
    arc += Math.atan2(Math.sin(delta),Math.cos(delta));
    previous = next;
    if (Math.abs(arc) < Math.PI/3) return room.turnRange(arc);
    panel.releasePointerCapture(event.pointerId);
    turn(arc);
  };
  panel.onlostpointercapture = () => room.turnRange(0);
  action("Leave it", dismiss);
}
function shelf900() {
  if (s.items.includes("envelope")) {
    show("The 900s", "<p>History and geography, in call-number order. The gap where " + esc(c.book[1]) + " was is still there.</p>", "paper look", "Compact shelving");
    inspect("spines");
    return action("Done", dismiss);
  }
  if (quick()) return warded("stacks", lockNames.stacks, "Compact shelving", openBook);
  show(
    "The 900s",
    '<p>History and geography. Choose a book by call number.</p>' + callSlip(s,c) +
      '<p class="hands-on">Point at a spine to read it. Click to take it out.</p><ol class="spines twin">' +
      c.books.map(([call, title], i) => '<li><button data-b="' + i + '"><span class="call">' + esc(call) + "</span><i>" + esc(title) + "</i></button></li>").join("") +
      "</ol>",
    "paper shelving",
    "Compact shelving",
  );
  inspect("spines");
  const row = [...article.querySelectorAll("[data-b]")];
  const preview = i => {
    article.querySelector("[data-raised]")?.removeAttribute("data-raised");
    if (row[i]) row[i].dataset.raised = "";
    room.browse(i);
  };
  for (const b of row) {
    b.onpointerenter = b.onfocus = () => preview(Number(b.dataset.b));
    b.onpointerleave = b.onblur = () => preview(-1);
    b.onclick = () => {
      room.browse(-1);
      const [call, title] = c.books[Number(b.dataset.b)];
      sound("card");
      if (call === c.book[0]) return warded("stacks", lockNames.stacks, "Compact shelving", openBook);
      // Paging through the wrong book takes time.
      if (s.limit) s.limit = Math.max(s.elapsed + 30, s.limit - 60);
      tick();
      show(
        esc(title),
        "<p>You flip through every page and shake it by the spine. Nothing but a due-date slip from 2014. That took a while.</p>",
        "paper look",
        "Compact shelving",
      );
      action("Back to the shelf", shelf900);
      action("Done", dismiss);
    };
  }
  const panel = workArea();
  let pick = -1;
  panel.onpointermove = e => {
    const i = room.inspectVolume(e);
    if (i === pick) return;
    pick = i;
    preview(i);
    row[i]?.scrollIntoView({block:"nearest"});
  };
  panel.onpointerleave = () => { pick = -1; preview(-1); };
  panel.onpointerdown = e => {
    if (e.button === 0) row[room.inspectVolume(e)]?.click();
  };
  action("Step back", dismiss);
}
function openBook() {
  s.bookOut = true;
  s.found = true;
  take("envelope", true);
  take("bracelet", true);
  take("piece-0", true);
  sound("paper");
  save();
  show(
    esc(c.book[1]),
    "<p>The book is fat and stiff, and it falls open by itself. Tucked inside the back cover is a small envelope, never opened, with <b>K</b> written on it in purple gel pen. Something soft and lumpy is inside, and something small and flat.</p>",
    "paper look",
    c.book[0],
  );
  action("Open the envelope", () =>
    read("envelope", [
      "Look at the bracelet",
      () => read("bracelet", ["Look at the jigsaw piece", () => read("piece-0")]),
    ]),
  );
}

// The print server: a login, then its queue.
function server() {
  if (s.aisle !== 5) return toast("You can’t get at it from here.");
  if (s.serverIn) {
    read("queue");
    return workOrder();
  }
  const intro =
    "<p>You follow the hum down to the bottom shelf. A green light blinks under a strip of tape marked <b>LIBSRV01</b>. A name is already in the login box.</p>" +
    (s.items.includes("workorder") ? "" : "<p>A work order is taped over the top of it. The tape is new.</p>");
  if (quick()) {
    show("LIBSRV01", intro, "paper look", "Compact shelving");
    inspect("server");
    workOrder();
    return action("Wake the screen", () => warded("server", lockNames.server, "Compact shelving", logIn));
  }
  sound("server");
  show(
    "LIBSRV01",
    intro +
      '<form class="login" autocomplete="off"><p class="login-head">Log On to Windows</p><label>User name <input value="jmoreno" readonly /></label><label>Password <input id="pw" type="password" maxlength="16" /></label><button>OK</button><output id="pw-out" aria-live="polite"></output></form>',
    "puzzle server-dialog",
    "Compact shelving",
  );
  inspect("server");
  workArea().onpointerdown = (e) => {
    if (e.isPrimary && e.button === 0 && room.inspectHit(e) === "work-order") readOrder();
  };
  const form = article.querySelector("form");
  const pw = $("#pw");
  pw.oninput = () => room.passwordLength(pw.value.length);
  pw.focus();
  form.onsubmit = (e) => {
    e.preventDefault();
    const word = pw.value.trim().toUpperCase().replace(/\s+/g, "");
    if (word === c.nickname) return warded("server", lockNames.server, "Compact shelving", logIn);
    sound("locked");
    pw.value = "";
    room.passwordLength(0);
    $("#pw-out").textContent = "The system could not log you on. Make sure your user name and password are correct.";
  };
  if (s.items.includes("bracelet")) action("Look at the bracelet", () => read("bracelet", ["Back to the server", server]));
  workOrder();
  action("Step back", dismiss);
}
// Mr. Dale's work order, taped to the thing he plugged in.
function workOrder() {
  if (!s.items.includes("workorder")) action("Read the work order", readOrder);
}
function readOrder() {
  take("workorder", true);
  read("workorder", ["Back to the server", server]);
}
function logIn() {
  s.serverIn = true;
  sound("boot");
  save();
  read("queue");
}

// The copier: its screen, the held job's PIN, the output tray.
function copierPanel() {
  if (s.released) return look("copierDone", () => {
    inspect("output");
    if (s.trayFull) {
      pickUpCopies();
      action("Take the pages", tray);
    }
  });
  const firstPage = () => {
    inspect("copier");
    if (!s.items.includes("page2") && s.trayFull) action("Read the page in the tray", tray);
  };
  if (quick())
    return screen("look:copierShut", () => {
      show(...lookOf("copierShut"));
      firstPage();
      action("Release the job", () => warded("copier", lockNames.copier, "The copier", release));
      action("Step back", dismiss);
    });
  learn("panel");
  keypad({
    title: "The copier",
    intro: '<div class="twin">' + looks(c, s).copierShut[1] + '</div><p class="hands-on">Four pages held. Tap the PIN on the copier’s own screen, or type it and press Enter.</p>',
    eyebrow: "The copier",
    label: "Release",
    check: (pin) => {
      if (pin !== c.pin) {
        // A guess at the PIN costs the time it takes the copier to complain.
        if (s.limit && pin.length === 4) {
          s.limit = Math.max(s.elapsed + 30, s.limit - 20);
          tick();
        }
        return false;
      }
      warded("copier", lockNames.copier, "The copier", release);
      return true;
    },
    style: "copier-keys",
  });
  firstPage();
  action("Step back", dismiss);
}
const lookOf = (id) => {
  const v = looks(c, s)[id];
  return [v[0], v[1], "paper look"];
};
function release() {
  s.released = true;
  s.trayFull = true;
  room.printPages();
  sound("print", 4);
  save();
  restore(3200);
  show(
    "Four pages",
    "<p>Three. Four. A drawing of two cows. Then one last page, with a signature where the initials used to be.</p><p>Somewhere above you, something clunks.</p>",
    "paper look",
    "The copier",
  );
  inspect("output");
  pickUpCopies();
  action("Take them", takePages);
  action("Leave in the tray", dismiss);
}
function pickUpCopies() {
  workArea().onpointerdown = e => {
    if (e.isPrimary && e.button === 0 && room.inspectHit(e) === "tray") takePages();
  };
}
function takePages() {
  s.trayFull = false;
  // Quick lessons and repeat players can release the other four before
  // picking up the first. It stays under them, still available to read.
  if (!s.items.includes("page2")) take("page2",true);
  take("pages", true);
  take("page6", true);
  save();
  read("pages", ["Read page 6", () => read("page6")]);
}
function tray() {
  if (s.released && s.trayFull) return takePages();
  if (!s.items.includes("page2") && s.trayFull) {
    s.trayFull = false;
    take("page2", true);
    return read("page2");
  }
  look("trayEmpty");
}

// Ms. Varga's drawer.
function drawer() {
  if (!s.drawerOpen) {
    s.drawerOpen = true;
    sound("drawer");
    save();
    return toast("The drawer slides open. A green tin sits behind the oat bar.");
  }
  s.tinOpen = true;
  sound("latch");
  save();
  const has = s.items.includes("bracelet");
  show(
    "Ms. Varga’s drawer",
    "<p>The mint tin opens with a hollow pop. Two old lanyards, a photo-booth strip worn blank, and half a friendship bracelet on faded embroidery thread.</p>" +
      (has
        ? "<p>The thread is the same colors as the half in the envelope. The beads spell <b>KAYAK</b>, the same both ways. Somebody has kept it in this desk for a long time.</p>"
        : "<p>The beads spell <b>KAYAK</b>. It reads the same both ways.</p>"),
    "paper look",
    "Circulation desk",
  );
  inspect("tin");
  if (has) secret("half");
  action("Close the drawer", () => {
    s.tinOpen = false;
    s.drawerOpen = false;
    sound("drawer");
    save();
    dismiss();
  });
  action("Leave it open", dismiss);
}

// ---- The jigsaw ----------------------------------------------------------
// Jess's four pieces of sky, hidden where nothing has moved in twenty years.
// Each place is searched by hand: open it, look, take what's there.
function hidden(where) {
  return c.pieces.findIndex((p) => p.where === where);
}
const places = {
  games: {
    title: "The dented box",
    tag: "The game shelf",
    intro: "<p><b>WORDSMITH</b>. One corner of the lid is stove in, and there’s masking tape along the other three.</p>",
    steps: [["Lift the lid", "games", "latch"]],
    nothing: "<p>A bag of letter tiles, four racks and a score pad. The top sheet says <b>K 412, J 389</b> and, underneath, <i>QUIXOTIC!!! 98</i>.</p>",
    piece: "Lying on the score pad is one piece of a jigsaw that isn’t in this box.",
  },
  fiction: {
    title: "The Lighthouse at Gull Point",
    tag: "FIC HOL",
    intro: "<p>An old hardback on the H shelf, by M. E. Holloway.</p>",
    steps: [["Take it off the shelf", "fiction", "card"]],
    nothing: "<p>The same lighthouse as the jigsaw on the puzzle table. The due-date slip in the back is stamped all through 2005 and 2006.</p>",
    piece: "Somebody has used a jigsaw piece as a bookmark. It’s sticking out of the top.",
  },
  yearbooks: {
    title: "The 2002 yearbook",
    tag: "The low shelf",
    intro: "<p>A fat blue spine with <b>2002</b> at the foot of it.</p>",
    steps: [["Pull it out", "yearbooks", "card"]],
    nothing: "<p>Class photos, a spirit week, a football team with very big hair. A senior named Marta Varga was voted Most Likely to Tell On You.</p>",
    piece: "On the back of the shelf, where the book was, one jigsaw piece is held up by tape gone yellow and brittle.",
  },
  lid: {
    title: "The box lid",
    tag: "The puzzle table",
    intro: "<p>Soft at the corners and taped twice. <b>LIBRARY AIDES 05–06</b>, in marker.</p>",
    steps: [["Turn it over", "lid", "card"], ["Peel up the liner", "liner", "paper"]],
    between: "<p>Nothing inside but crumbs of cardboard. The paper liner has come loose along one edge.</p>",
    nothing: "<p>Under the paper, in pencil, small: <i>K + J, finish by graduation!!</i></p>",
    piece: "And there, flat against the cardboard, is a single piece of sky.",
  },
};
function rummage(where, back) {
  const place = places[where];
  const k = hidden(where);
  const there = () => k >= 0 && !s.items.includes("piece-" + k);
  let step = 0;
  // As it was before anybody touched it.
  room.search();
  show(place.title, '<div class="found" aria-live="polite">' + place.intro + "</div>", "paper look", place.tag);
  inspect(where);
  const found = article.querySelector(".found");
  const go = action("", () => {
    if (step === place.steps.length) return pocket(k, place.tag, back);
    const [, key, noise] = place.steps[step++];
    room.search(key, true);
    sound(noise);
    if (step < place.steps.length) found.innerHTML = place.between;
    else {
      found.innerHTML = place.nothing + (there() ? "<p>" + place.piece + "</p>" : "");
      if (there()) sound("chime");
    }
    paint();
  });
  function paint() {
    const more = step < place.steps.length;
    go.textContent = more ? place.steps[step][0] : "Take the piece";
    go.hidden = !more && !there();
  }
  paint();
  // The box, the book and the piece itself all take a click.
  workArea().onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || go.hidden) return;
    const name = room.inspectHit(e);
    if (step < place.steps.length ? room.handles(where, name) : name === "sky-piece") go.click();
  };
  action(back ? "Back to the puzzle" : "Leave it", back || dismiss);
}
// Take a piece of the sky from wherever it was.
function pocket(k, tag, back) {
  take("piece-" + k, true);
  sound("take");
  refresh();
  read("piece-" + k, back ? ["Back to the puzzle", back] : ["Put it in your folder", dismiss]);
  article.querySelector("small").innerHTML = tag;
}
const held = () => c.pieces.map((_, k) => k).filter((k) => s.items.includes("piece-" + k) && s.placed[k] < 0);
let chosen = -1;
function puzzle() {
  const done = s.placed.every((g) => g >= 0);
  const loose = held();
  if (!loose.includes(chosen)) chosen = loose[0] ?? -1;
  // The corner of the sky: every piece that's in, then the holes.
  const present = [];
  const holes = [];
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) {
      const g = row === GAP_ROW ? GAP_COLS.indexOf(col) : -1;
      if (g < 0 || s.placed.includes(g)) present.push(outline(c.cuts, col, row));
      else holes.push([g, outline(c.cuts, col, row)]);
    }
  const board =
    '<svg class="jigsaw-board twin" viewBox="' + VIEW.x + " " + VIEW.y + " " + VIEW.w + " " + VIEW.h + '" role="group" aria-label="The top right corner of the lighthouse jigsaw: dark blue night sky with a few stars.' +
    (holes.length ? " " + holes.length + (holes.length === 1 ? " hole" : " holes") + " in the second row." : " It’s finished.") + '">' +
    // Seams only inside the corner: its west and south sides run on into
    // the rest of the puzzle.
    '<defs><clipPath id="jz-inside"><rect x="1" y="-50" width="' + (COLS * U + 60) + '" height="' + (ROWS * U + 49) + '"/></clipPath>' +
    '<filter id="jz-lift" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="2.5" flood-opacity="0.45"/></filter></defs>' +
    '<rect class="table" x="' + VIEW.x + '" y="' + VIEW.y + '" width="' + VIEW.w + '" height="' + VIEW.h + '"/>' +
    '<g filter="url(#jz-lift)">' + picture() + "</g>" +
    holes.map(([g, d]) => '<path class="hole" data-g="' + g + '" d="' + d + '" tabindex="0" role="button" aria-label="Hole ' + (g + 1) + ' in the sky"/>').join("") +
    '<g class="seams" clip-path="url(#jz-inside)">' + present.map((d) => '<path d="' + d + '"/>').join("") + "</g>" +
    "</svg>";
  const tray = loose.length
    ? '<div class="jigsaw-tray twin" role="radiogroup" aria-label="Your pieces">' +
      loose
        .map(
          (k) =>
            '<button role="radio" data-p="' + k + '" aria-checked="' + (k === chosen) + '" aria-label="Piece ' + (k+1) + ', turned ' + ((c.pieces[k].turn + s.turned[k]) % 4) * 90 + ' degrees">' +
            pieceFront(c, k, (c.pieces[k].turn + s.turned[k]) % 4, "jt" + k) +
            "</button>",
        )
        .join("") +
      "</div>"
    : "";
  const missing = 4 - s.placed.filter((g) => g >= 0).length;
  show(
    "The lighthouse jigsaw",
    "<p>" +
      (done
        ? s.flipped
          ? "The sky is finished. Four pieces, twenty years late."
          : "The last piece clicks in. For the first time since anyone can remember, the sky is finished."
        : "Up close, the unfinished corner of the sky: " +
          missing +
          (missing === 1 ? " hole" : " holes") +
          " in a row where the night is just table." +
          (loose.length ? " Drag a piece to a hole. Click it to turn it." : s.items.some((id) => /^piece-/.test(id)) ? " You need the rest of the pieces." : " The pieces aren’t anywhere on the table.")) +
      "</p>" +
      board +
      tray +
      '<output id="jz-out" aria-live="polite"></output>',
    "puzzle jigsaw",
    "The puzzle table",
  );
  inspect("jigsaw");
  room.turnSky(false);
  const pieces = [...article.querySelectorAll("[data-p]")];
  const select = b => {
    chosen = Number(b.dataset.p);
    for (const other of pieces) other.setAttribute("aria-checked",String(b === other));
    $("#jz-out").textContent = "";
    sound("card");
  };
  for (const b of pieces) {
    const face = b.querySelector("svg");
    let down, destination, moved;
    const reset = () => {
      down = destination = null;
      face.classList.remove("in-hand");
      face.removeAttribute("style");
      article.querySelector(".under-piece")?.classList.remove("under-piece");
    };
    b.onclick = e => {
      if (!moved || !e.detail) select(b);
      moved = false;
    };
    b.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      moved = false;
      down = [e.clientX,e.clientY];
      b.setPointerCapture(e.pointerId);
    };
    b.onpointermove = e => {
      if (!down || !b.hasPointerCapture(e.pointerId)) return;
      if (!moved) {
        if (Math.hypot(e.clientX-down[0],e.clientY-down[1]) < 6) return;
        moved = true;
        select(b);
        // Use the same piece and scale as the hole, preserving its clipped
        // illustration and rotation. The SVG moves but its button stays put.
        const width = article.querySelector(".jigsaw-board").getBoundingClientRect().width;
        const size = width * face.viewBox.baseVal.width / VIEW.w;
        face.style.width = face.style.height = size+"px";
        face.classList.add("in-hand");
      }
      face.style.left = e.clientX+"px";
      face.style.top = e.clientY+"px";
      destination?.classList.remove("under-piece");
      destination = document.elementFromPoint(e.clientX,e.clientY)?.closest("[data-g]");
      destination?.classList.add("under-piece");
    };
    b.onpointerup = e => {
      if (!down || !b.hasPointerCapture(e.pointerId)) return;
      const target = destination;
      reset();
      target?.onclick();
    };
    b.onlostpointercapture = b.onpointercancel = reset;
  }
  for (const h of article.querySelectorAll("[data-g]")) {
    const tryIt = () => {
      if (chosen < 0) return ($("#jz-out").textContent = loose.length ? "Pick a piece first." : "You don’t have a piece for it.");
      if (!fit(chosen, Number(h.dataset.g))) {
        h.classList.remove("nope");
        void h.getBBox();
        h.classList.add("nope");
      }
    };
    h.onclick = tryIt;
    h.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), tryIt());
  }
  if (chosen >= 0)
    action("Turn it", () => {
      spin(chosen);
      article.querySelector(".spin-piece").focus({preventScroll:true});
    }).classList.add("spin-piece", "twin");
  if (loose.length) handleSky();
  if (done)
    action(s.flipped ? "Look at the backs again" : "Turn the strip over", () => {
      if (!s.flipped) {
        s.flipped = true;
        if (!s.notebook.includes("jigsaw")) s.notebook.push("jigsaw");
        save();
      }
      read("jigsaw", ["Back to the puzzle", puzzle]);
      article.querySelector("svg.strip")?.classList.add("twin");
      inspect("jigsaw");
      room.turnSky(true);
    });
  if (!done) action("Look in the box lid", lid);
  action("Step back", dismiss);
}
// A quarter turn clockwise.
function spin(k) {
  s.turned[k] = (s.turned[k] + 1) % 4;
  sound("card");
  save();
  chosen = k;
  puzzle();
}
// Try piece k in hole g. Nothing goes in the wrong way round.
function fit(k, g) {
  const piece = c.pieces[k];
  if (piece.gap !== g || (piece.turn + s.turned[k]) % 4) {
    sound("locked");
    $("#jz-out").textContent = piece.gap === g ? "Nearly. It wants to go in, but not that way round." : "It doesn’t fit there.";
    return false;
  }
  s.placed[k] = g;
  sound("take");
  save();
  chosen = -1;
  puzzle();
  if (s.placed.every((x) => x >= 0)) toast("The sky is finished.");
  return true;
}
// On a big screen the pieces lie on the table itself: drag one to a hole,
// or click it to turn it.
function handleSky() {
  const area = workArea();
  let k = -1, from, moved;
  area.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    k = room.skyPiece(e);
    if (k < 0) return;
    e.preventDefault();
    from = [e.clientX, e.clientY];
    moved = false;
    area.setPointerCapture(e.pointerId);
  };
  area.onpointermove = (e) => {
    if (k < 0) return area.classList.toggle("over-piece", room.skyPiece(e) >= 0);
    if (!moved && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 5) return;
    if (!moved) sound("card");
    moved = true;
    room.dragSky(k, e);
  };
  area.onpointerup = (e) => {
    if (k < 0) return;
    const piece = k, g = moved ? room.dropSky(piece, e) : -1;
    k = -1;
    if (!moved) return spin(piece);
    if (g >= 0 && !fit(piece, g)) room.returnSky(piece);
  };
  area.onpointercancel = area.onlostpointercapture = () => {
    if (k >= 0) room.returnSky(k);
    k = -1;
  };
}
const lid = () => rummage("lid", puzzle);
function puzzleTable() {
  screen("look:puzzle-table", puzzle);
}

// The staff office: drawers that slide, hutch doors that lift, and the
// borrowed crank among the equipment under the back counter.
const officeDrawers = [
  "Pens, sticky pads in three colors, a pink eraser and a stapler.",
  "Index cards, a box of staples, a tangle of chargers and a clean mug.",
  "Hanging folders: <i>Chromebook repairs</i>, <i>Sub plans</i>, <i>PD sign-ins</i>, <i>Passwords (NOT HERE)</i>.",
  "More pens, more sticky pads. Someone here really likes sticky pads.",
  "Dongles. Every kind of dongle, and a phone charger nobody has claimed since 2023.",
  "Hanging folders: <i>Grant ideas</i>, <i>Tech Tips</i>, <i>Escape rooms</i>.",
];
function officeDrawer(i) {
  const open = (s.office.drawers[i] = !s.office.drawers[i]);
  sound("drawer");
  save();
  if (open) toast(officeDrawers[i].replace(/<[^>]*>/g, ""));
}
function officeHutch(i) {
  const open = (s.office.hutch[i] = !s.office.hutch[i]);
  sound(open ? "open" : "latch");
  save();
  if (open) toast(i ? "Binders, and a box of tissues for the hard days." : "Binders, and a ream of copy paper someone is hoarding.");
}
function officeComputer() {
  if (s.office.screen || s.power === false) return look("office-monitors");
  s.office.screen = true;
  sound("boot");
  save();
  toast("The monitors wake up. Someone left a session open.");
}

// The note for Ms. Varga: who did it, and what to leave with it.
function noteDialog() {
  refresh();
  learn("varga");
  sound("paper");
  show(...docs.varga);
  pin("varga");
  action("Write your answer", writeReport);
  action("Not yet", dismiss);
}
// A sentence with blanks in it, each filled from the names, times and places
// you've found. It's yours to get wrong: she only checks it at the end.
function writeReport() {
  const list = blanks(c, s);
  const answer = { ...s.answer };
  // Something you hadn't found yet when you last wrote can't be on here.
  for (const [key, [, options]] of Object.entries(list)) if (!options.some(([id]) => id === answer[key])) answer[key] = "";
  let give = s.gave;
  let pair = s.gaveReply;
  let send = s.leftGame;
  let warned = false;
  const hasPage = s.items.includes("page6");
  const pick = (key) => {
    const [label, options] = list[key];
    return (
      '<select data-blank="' + key + '" aria-label="' + label + '"><option value="">' + "…" + "</option>" +
      options.map(([id, text]) => '<option value="' + id + '"' + (answer[key] === id ? " selected" : "") + ">" + esc(text) + "</option>").join("") +
      "</select>"
    );
  };
  show(
    "Your note for Ms. Varga",
    '<div class="sticky answer"><p>' + statement.map((part, i) => (i % 2 ? pick(part) : part)).join("") + "</p></div>" +
      '<p class="answer-out" role="status"></p><div class="leave-with">' +
      (hasPage
        ? '<label class="give"><input type="checkbox" id="give" /> Leave page 6 with the note, face down. It’s hers.</label>'
        : "") +
      (s.proof.reply && hasPage
        ? '<label class="give"><input type="checkbox" id="pair" /> Tuck Kay’s window message inside page 6.</label>' : "") +
      (canSendGame(s)
        ? '<label class="give"><input type="checkbox" id="challenge" /> Leave just the challenge card with the note. Let Kay make the next move.</label>'
        : s.items.includes("challenge")
          ? '<p class="aside">' + (s.proof.disposition
            ? 'To send the challenge by itself, cancel the transfer at the tape deck first.'
            : 'Check the sender of the print job on the old server before leaving the challenge card.') + '</p>' : "") +
      (s.proof.disposition ? '<p class="transfer-summary">Transfer slip · ' + dispositionNames[s.proof.disposition] + "</p>" : "") +
      '</div><p class="aside">Once you leave it, she’ll come and read it. You can’t take it back.</p>',
    "puzzle report",
  );
  const out = article.querySelector(".answer-out");
  const extras = article.querySelector(".leave-with");
  const paint = () => {
    // Her letter only goes to her.
    const hers = answer.who === "jess" && answer.k === "varga";
    if (!hers) give = send = false;
    extras.hidden = !hers;
    if ($("#give")) $("#give").checked = !!give;
    if ($("#challenge")) $("#challenge").checked = !!send;
    const reply = $("#pair");
    if (reply) {
      reply.disabled = !give;
      reply.checked = give && !!pair;
    }
    for (const box of article.querySelectorAll("select")) box.classList.toggle("empty", !box.value);
    leave.disabled = Object.keys(list).some((key) => !answer[key]);
    leave.textContent = warned ? "Leave it anyway" : "Leave the note";
  };
  for (const box of article.querySelectorAll("select"))
    box.onchange = () => {
      answer[box.dataset.blank] = box.value;
      s.answer = { ...answer };
      warned = false;
      out.textContent = "";
      sound("card");
      save();
      paint();
    };
  if ($("#give")) $("#give").onchange = (e) => {
    give = e.target.checked;
    if (give) send = false;
    paint();
  };
  if ($("#pair")) $("#pair").onchange = (e) => { pair = e.target.checked; };
  if ($("#challenge")) $("#challenge").onchange = (e) => {
    send = e.target.checked;
    if (send) give = false;
    paint();
  };
  const leave = action("Leave the note", () => {
    const wrong = wrongBlanks(c, s, answer).filter((key) => key !== "k" || answer.k !== "unsure");
    if (wrong.length && !warned) {
      // Read it back first. The first time it only says how much is off.
      warned = true;
      s.tries++;
      if (s.limit) s.limit = Math.max(s.elapsed + 60, s.limit - 60);
      sound("paper");
      save();
      tick();
      const n = wrong.length;
      out.textContent =
        "You read it back against your notebook. " + (n === 1 ? "One part doesn’t" : ["", "", "Two", "Three", "Four", "Five", "Six", "Seven"][n] + " parts don’t") + " match what you found" +
        (s.tries > 1 ? ": " + wrong.map((key) => list[key][0].toLowerCase()).join(", ") : "") + ". That took a minute.";
      return paint();
    }
    s.answer = { ...answer };
    s.blamed = accused[answer.who] || answer.who;
    s.forK = s.blamed === "2006" ? answer.k : null;
    s.gave = hasPage && !!give;
    s.gaveReply = s.gave && s.proof.reply && !!pair;
    s.leftGame = !!send && !s.gave && canSendGame(s);
    save();
    lastCards(() => finale(endingOf(s)));
  });
  action("Not yet", dismiss);
  paint();
}

// ---- Interactions --------------------------------------------------------
// Where on the circulation desk, the study room or the building a hit landed.
function region(name, plan, at) {
  // The offices, desk and pillar were modelled in the turned frame.
  const p = turned(plan);
  if (name === "desk") {
    if (at.crouch && p.y < 0.7) return "initials";
    return "desk";
  }
  if (name === "study-a") {
    // The study rooms stand EAST metres east of where they were modelled.
    if (p.z < -9.1 + EAST && p.y > 0.95) return "whiteboard";
    if (Math.hypot(p.x + 10.785, p.z + 9.0 - EAST) < 0.35) return "backpack";
    return "study-a-table";
  }
  if (name === "building") {
    if (Math.hypot(p.x - 0.78, p.z - 1.07) < 0.4) return "column";
    if (plan.z < -8.8 && plan.x > 9.5 && plan.x < 13.3 && plan.y > 0.7) return "window";
    if (p.y > 2.8) return "lights";
  }
  return null;
}
function interact(name, p, at) {
  if (name.startsWith("keypad:")) return studyDoor(true);
  if (name === "copier-screen" || name.startsWith("copier:")) return copierPanel();
  // The glass and the live display sit over a baked laptop. The keyboard,
  // bezel and trackpad should respond to the same action as the display.
  if (name === "study-a" && p.y>.741 && p.y<.98 && Math.hypot(p.z-10.145,p.x+7.53-EAST)<.212) name = "laptop";
  if ((name === "laptop" || name === "theo-papers") && (!s.studyOpen || at?.x > -6+EAST)) {
    return s.studyOpen ? toast("Step inside Study Room A to reach the table.") : studyDoor(false);
  }
  if (/^history-\d+$/.test(name)) return at.aisle === 5 && s.aisle === 5 ? shelf900() : look("range-books");
  if (/^release-[012]$/.test(name)) return sideB.folder(Number(name.at(-1)));
  if (/^range-\d$/.test(name)) return range(Number(name.slice(6)), p, at);
  if (/^wordsmith/.test(name)) return screen("look:games", () => rummage("games"));
  if (name === "novel-lighthouse") return screen("look:shelf-fiction", () => rummage("fiction"));
  if (/^jigsaw-/.test(name)) return screen("look:puzzle-table", lid);
  if (name === "yearbook-2002") return screen("look:shelf-2", () => rummage("yearbooks"));
  if (name === "yearbook-2006") return screen("look:shelf-2", yearbook);
  if (/^office-drawer-\d$/.test(name)) return officeDrawer(Number(name.slice(-1)));
  if (/^office-hutch-\d$/.test(name)) return officeHutch(Number(name.slice(-1)));
  if (/^poster-\d$/.test(name)) return look(name);
  if (/^chair-/.test(name)) return look("chairs");
  if (/^stool-\d{3}$/.test(name)) return look("caf-stools");
  if (/^stool-/.test(name)) return look("stools");
  if (/^table-cafe-/.test(name)) return look("cafe");
  if (/^booth-[01]$/.test(name)) return look("booth");
  if (/^booth-\d+$/.test(name)) return look("caf-booth");
  if (/^lounge-/.test(name)) return look("sofa");
  if (name === "lectern") return look("lectern");
  if (name === "hightop") return look("hightop");
  if (/^table-/.test(name)) return look("tables");
  // A window is a sight line, never a shortcut to the workbench.
  if (/^(lab-|booth-(wall|desk|deck|mic|phones)|spool-)/.test(name) && !["lab-door", "lab-lock", "lab-crank"].includes(name)
      && at.x > -5.79) return toast("Behind glass. Try the PRINT LAB door between Study A and Study B.");
  if (/^lab-file-[1-7]$/.test(name)) return sideB.file(Number(name.slice(-1)));
  switch (name) {
    case "game-key":
      return s.gameOpen ? league.table() : screen("look:shelf-3", league.bookmark);
    case "game-chest":
    case "game-pieces":
    case "game-pad":
      return league.table();
    case "shelf-3":
      if (p.z < 2.65 && !s.items.includes("magnet")) return screen("look:shelf-3", league.bookmark);
      return look("shelf-3");
    // Still taped to the reel, or half out of a book you put back.
    case "sky-piece": return at.x < -5.6 ? sideB.deck() : undefined;
    case "lab-flat-file": return sideB.file();
    case "lab-arm":
    case "lab-trimmer": return sideB.trim();
    case "lab-reams": return toast("Practice copies for the window cards. Keep the originals in the flat file.");
    case "lab-bin": return toast("The offcuts all bear fragments of stars, hearts and moons.");
    case "lab-clock": return toast(timeText(minutes()) + " · The label on the back says “All lab times are in 24-hour format.”");
    case "booth-phones":
    case "booth-mic": return sideB.deck();
    case "holds-truck": return look(name);
    case "interior-glass":
      return toast(at.x < -5.8 ? "The library is on the other side of the glass." : "Glass partition. Try the door next to the window.");
    case "lab-door":
    case "lab-lock": return sideB.door();
    case "lab-bench":
    case "lab-proof": return sideB.proof();
    case "lab-crank":
      return s.proof.handle ? sideB.socket() : cart();
    case "lab-track":
    case "lab-shelf": return sideB.socket();
    case "booth-deck":
    case "booth-desk":
    case "spool-0":
    case "spool-1": return sideB.deck();
    case "booth-wall":
    case "office-door-3":
      return toast(s.proof.booth ? "Acoustic lining. The way back is beside the recorder." : "A retired recording booth. The original door is sealed.");
    case "note":
      return noteDialog();
    case "desk": {
      const r = region(name, p, at);
      if (r === "initials") {
        secret("initials");
        show(
          "Under the counter",
          "<p>Down here, on the underside of the old counter top, where nobody ever looks, somebody once dug letters into the laminate with a paper clip:</p><p class=\"carved\">K.V. + J.M. &nbsp;·&nbsp; LIBRARY AIDES &nbsp;·&nbsp; 05–06</p>",
          "paper look",
        );
        pin("look:desk");
        return action("Done", dismiss);
      }
      return noteDialog();
    }
    case "computer":
      return screen("catalog-screen", () => catalogDialog());
    case "drawer":
      return drawer();
    case "phone":
    case "chair-desk":
    case "book-tub":
      return look(name);
    case "copier":
      return copierPanel();
    case "tray":
      return tray();
    case "door-a":
      return studyDoor(false);
    case "door-office":
      // Not locked: it just opens and shuts.
      s.officeOpen = !s.officeOpen;
      sound(s.officeOpen ? "open" : "latch");
      save();
      return;
    case "office-monitors":
      return officeComputer();
    case "office-switch":
      // The office light: off and on again, no questions asked.
      if (s.power === false) {
        sound("click");
        return toast("Click. Nothing. The office isn’t on the generator.");
      }
      s.office.dark = !s.office.dark;
      sound("click");
      save();
      return;
    case "office-desk":
    case "office-phone":
    case "office-papers":
    case "office-chair":
    case "office-guest-chair":
    case "office-banner":
    case "office-quixote":
    case "office-bin":
      return look(name);
    case "keypad":
      return studyDoor(true);
    case "laptop":
      return screen("look:laptop", () => read("theo"));
    case "theo-papers":
      if (!s.items.includes("page1")) take("page1", true);
      return read("page1");
    case "study-a":
      return look(region(name, p, at));
    case "chromebooks":
    case "cart-door-l":
    case "cart-door-r":
    case "cart-lock":
      return cart();
    case "clipboard":
      return screen("look:sheet", () => read("sheet"));
    case "server":
    case "work-order":
      return server();
    case "study-b":
    case "door-b":
      return look("study-b", () => {
        if (s.seen.includes("secret:flyer")) return;
        action("Lift the yellow flyer", () => {
          secret("flyer");
          show(
            "Under the flyers",
            "<p>Under the scavenger hunt flyer is another one, and under that another, years of them, pinned through each other. At the very bottom, sun-faded to almost nothing:</p><div class=\"index-card\"><p class=\"card-head\">LIBRARY AIDES WANTED &nbsp;·&nbsp; 2005–06</p><p>Shelve, laugh, learn the Dewey Decimal System. See Mr. Halvorsen.</p><p class=\"pencil\">Signed up: Kay Varga ✿ &nbsp; Jess Moreno ★</p></div>",
            "paper look",
            "Study Room B",
          );
          pin("look:study-b");
          action("Done", dismiss);
        });
      });
    case "shelf-2":
      return look("shelf-2", () => {
        action("Pull out the 2002 yearbook", () => rummage("yearbooks"));
        if (!s.seen.includes("secret:yearbook")) action("Pull out the 2006 yearbook", yearbook);
      });
    case "puzzle-table":
      return puzzleTable();
    case "games":
      return look("games", () => action("Take down the WORDSMITH box", () => rummage("games")));
    case "shelf-fiction":
      return look("shelf-fiction", () => action("Find The Lighthouse at Gull Point", () => rummage("fiction")));
    case "door-l":
    case "door-r":
      return look("doors");
    case "display":
      return look("display", () => action("Check the radio releases", sideB.research));
    case "window":
    case "returns":
    case "book-bin":
    case "shelf-0":
    case "shelf-1":
    case "sofa":
    case "reams":
    case "cafe-counter":
    case "conf-b":
    case "flag":
    case "clock":
    case "staff-door":
    case "exit-sign":
    case "exit-door":
    case "lights":
    case "bin":
      return look(name);
    default: {
      const r = region(name, p, at);
      if (r) return look(r);
    }
  }
}
// The 2006 yearbook, and who K is.
function yearbook() {
  learn("look:shelf-2");
  secret("yearbook");
  show(
    "The 2006 yearbook",
    "<p>It falls open at a page that has been opened a lot. <b>Library Aides</b>: a small black-and-white photo of two girls behind the old circulation desk, one tall, one with a pencil behind each ear, both laughing at something outside the picture.</p><p>The caption reads: <i>Kay Varga and Jess Moreno, partners in crime (and Dewey).</i></p>",
    "paper look",
    "The low shelf",
  );
  inspect("year");
  room.search("year", true);
  action("Put it back", dismiss);
}
function range(i, plan, at) {
  // The end panels face the desk; the wheel and label are on them.
  const p = turned(plan);
  if (p.x < 6.17) return i === 5 ? look("range-fixed") : crank(i, at);
  if (at.aisle === 5 && i === 5) return shelf900();
  if (at.aisle === 5 && i === 4) {
    show("The 800s", "<p>Literature: poetry, plays, essays. Shakespeare takes up most of a shelf.</p>", "paper look", "Compact shelving");
    return action("Done", dismiss);
  }
  look("range-books");
}

// ---- Journal, hints, pause ----------------------------------------------
// The trail's steps that a teacher's locks sit on.
const lockSteps = { study: "study", crank: "chromebooks", catalog: "catalog", book: "stacks", server: "server", copier: "copier" };
// In a Quick lesson the cards open the locks, so what only leads to a lock
// is there to find but nobody has to.
const skipped = ["lab", "films", "drive", "splice", "pieces", "jigsaw"];
function steps() {
  const rows = trail(c, s, lesson ? Object.keys(lockSteps) : []);
  if (!lesson) return rows;
  const where = {
    study: "Use the keypad by Study Room A’s door",
    crank: "Examine the lock on the Chromebook cart",
    catalog: "Search the catalog on the circulation computer",
    book: "Open the aisle in front of the 900s and examine the 900s shelf",
    server: "Examine the old server on the 900s shelf",
    copier: "Examine the copier’s screen",
  };
  if (!quick()) return rows.map((row) => (where[row[0]] ? [...row.slice(0, 4), row[4] + " Then answer the card."] : row));
  return rows
    .filter(([step]) => !skipped.includes(step))
    .map((row) => {
      const step = row[0];
      if (!where[step]) return row;
      const cart = step === "crank";
      return [cart ? "chromebooks" : step, cart ? s.cartOpen : row[1], cart ? "There’s a card on the Chromebook cart too." : row[2],
        where[step] + ".", where[step] + ", then answer the card on it."];
    });
}
function hints() {
  const rows = steps();
  const [step, , ...tiers] = rows.find(([, done]) => !done) || rows.at(-1);
  const left = s.hintsLeft;
  const used = s.hintLog.filter((id) => id === step).length;
  const wait = Math.max(1, Math.ceil((s.hintAt - s.elapsed) / 60));
  show(
    "Hints",
    '<p class="mission">' +
      (left ? left + " of " + HINTS + " hints left" : "No hints left right now") +
      "</p><p>A hint points you at your next step. Use more than one on the same step and each is more specific." +
      (left < HINTS ? " The next one comes back in about " + minutesText(wait) + "." : " A used hint comes back after a few minutes.") + "</p>" +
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
  const use = action(left ? "Use a hint (" + left + " left)" : "No hints left right now", () => {
    if (!useHint(step)) return;
    show("Hint", "<p>" + tiers[Math.min(used, 2)] + "</p>", "journal", "Optional help");
    if (used < 2 && s.hintsLeft) action("Say more", hints);
    action("Back to notebook", journal);
    action("Close", dismiss);
  });
  use.disabled = !left;
  action("Back", journal);
}
function reread(key) {
  show(...entry(key));
  if (key === "sheet") markRows(s,c,{article,room,inspect,workArea,sound,save});
  if (key === "page1") readPoem(s,c,{article,room,inspect,workArea,sound,save});
  if (key === "bracelet") holdBracelet();
  pin(key);
  action("Back to notebook", journal);
}
function floorPlan() {
  const map = guide(s);
  show("Floor plan", map.html, "journal directory", "Media center / Visitor guide");
  map.bind(article);
  action("Back to notebook", journal);
  action("Close map", dismiss);
}
function journal() {
  refresh();
  const inventory = s.items
    .filter(id => id !== "magnet" || !s.gameOpen)
    .filter((id) => !/^piece-/.test(id) || s.placed[Number(id.slice(6))] < 0)
    .map((id) => itemNames[id]);
  if (s.proof.handle && !s.proof.fitted) inventory.push("AV crank");
  if (s.proof.stock) inventory.push(s.proof.reply ? "Kay’s message" : s.proof.cuts === 2 ? "Paper grille" : "Practice copy");
  show(
    "Notebook",
    '<p class="mission">Find out who sent the ghost print job and who it’s for. Leave Ms. Varga a note before the bell.</p><h3>In your folder</h3><p class="items">' +
      (inventory.join(" · ") || "Nothing yet") +
      "</p><h3>Notes</h3>",
    "journal notes",
    "Tuesday, December 15",
  );
  article.querySelector(".mission").after(action("Floor plan", floorPlan));
  const known = evidence(c, s);
  if (known.length)
    article.insertAdjacentHTML(
      "beforeend",
      '<section class="evidence" aria-label="What you know so far">' +
        known.map(([who, facts]) => "<div><h4>" + who + "</h4><ul>" + facts.map((fact) => "<li>" + esc(fact) + "</li>").join("") + "</ul></div>").join("") +
        "</section>",
    );
  if (s.loans.length) article.insertAdjacentHTML("beforeend",loanNotes(c,s));
  if (s.column >= 0) article.insertAdjacentHTML("beforeend",marginNote(s,c));
  if (s.call) article.insertAdjacentHTML("beforeend",callSlip(s,c));
  if (s.proof.registered || s.proof.stock || s.items.includes("pages")) {
    const {drawer,marks} = cardKey(c.seed);
    const stamp = i => signs[i] + " " + emblems[i];
    const sizes = s.items.includes("pages") ? "Page five · Hat " + stamp(marks[0]) + ", then bell " + stamp(marks[1]) + "." : "";
    const clue = s.proof.reply ? messageRows(edition(c.seed)).join(" · ") + ". Return both invitations together at the counter."
      : s.proof.cuts === 2 ? "Set the grille over the letterpress sheet on the light box."
      : s.proof.stock ? (sizes || "Find page five before cutting.") + " Use the trimmer on top of the flat file."
      : s.proof.registered ? "Window cards · flat file drawer 0" + drawer + " in the print lab. " + sizes
      : "Find the films on the light box in the print lab. " + sizes;
    article.insertAdjacentHTML("beforeend", "<h3>Window trick · Optional</h3><p>" + clue + "</p>");
  }
  if (s.proof.checked.length || s.proof.restored) {
    const files = records(c);
    const ref = files.find(r => r.match);
    const details = s.proof.checked.map(i => bundles[i] + " · " + files[i].access + " / Take " + files[i].take);
    if (s.proof.restored) details.unshift("Tape box · " + ref.access + " / Take " + ref.take);
    article.insertAdjacentHTML("beforeend","<h3>Radio releases</h3><p>" + details.join("<br>") +
      (s.proof.verified ? "<br>Signed release attached." : "<br>Compare at the classroom display.") + "</p>");
  }
  if (s.serverIn || s.proof.handle || s.proof.open) {
    const p = s.proof, key = proofCase(c);
    const note = p.disposition ? "Transfer slip · " + dispositionNames[p.disposition] + ". Change it at the tape deck."
      : p.restored ? "The tape plays from end to end. The radio club wants a copy for the reunion special. That part is up to you."
      : p.booth ? "Booth cue · " + cue(key)
      : p.fitted ? "Crank fitted. Seen from the back: " + instructions(key, true) + ". You’re facing the front."
      : p.registered ? "Seen from the back: " + instructions(key,true) + ". From the front, every turn goes the other way. " + (p.handle ? "Fit the crank beside the rolling bookcase." : "The crank is locked in the Chromebook cart.")
      : p.open ? "Three films on the light box, none of them lined up."
      : s.serverIn ? "The print lab door is set to the minute Jess hit Print, on a 24-hour clock."
      : "A square crank. It fits something in the print lab.";
    article.insertAdjacentHTML("beforeend", "<h3>The tape</h3><p>" + note + "</p>");
  }
  if (s.heard?.length) article.insertAdjacentHTML("beforeend", '<details class="radio-log"><summary>Radio · ' + s.heard.length + (s.heard.length === 1 ? " call" : " calls") + "</summary>" +
    calls.filter(([id]) => s.heard.includes(id)).map(([, , text]) => "<p>“" + text + "”</p>").join("") + "</details>");
  const kept = s.notebook.filter((key) => entry(key));
  if (!kept.length && !s.loans.length && !s.call && !(s.column >= 0)) article.insertAdjacentHTML("beforeend", "<p>Nothing noted yet. Choose “Add to notebook” on anything you read or examine.</p>");
  for (const key of kept) action(entry(key)[0], () => reread(key)).className = "entry";
  for (const id of ["page1", "page2", "envelope", "bracelet", "piece-0", "piece-1", "piece-2", "piece-3", "jigsaw", "pages", "page6", "workorder", "magnet", "challenge"])
    if (s.items.includes(id) && !kept.includes(id)) action(entry(id)[0], () => reread(id)).className = "entry";
  article.insertAdjacentHTML(
    "beforeend",
    '<h3><label for="jot">Your own notes</label></h3><textarea id="jot" rows="5" placeholder="Codes, names, hunches…"></textarea>',
  );
  const jot = $("#jot");
  jot.value = s.jotted;
  jot.oninput = () => {
    s.jotted = jot.value.slice(0, 4000);
    save();
  };
  if (lesson) {
    const set = LOCKS.filter((lock) => s.quiz.solved[lock]).length;
    const wrong = outstanding(s.quiz);
    article.insertAdjacentHTML(
      "beforeend",
      "<h3>Research cards</h3><p>" +
        set +
        " of " +
        LOCKS.length +
        " locks answered." +
        (wrong ? " " + wrong + (wrong === 1 ? " card you got wrong will come back." : " cards you got wrong will come back.") : "") +
        "</p>",
    );
  }
  const found = secretsList.filter(([key]) => s.seen.includes("secret:" + key));
  article.insertAdjacentHTML(
    "beforeend",
    "<h3>Secrets</h3><p>" +
      found.length +
      " of " +
      secretsList.length +
      " found" +
      (found.length ? ": " + found.map(([, label]) => label.toLowerCase()).join(", ") + "." : ". The media center remembers more than the case needs.") +
      "</p>",
  );
  article.insertAdjacentHTML("beforeend", historyShelf(endingsFound()));
  article.append(document.createElement("hr"));
  action("Hints · " + s.hintsLeft + " left", hints);
  action("Controls", () => controls(journal));
  action("Close notebook", dismiss);
}
function howto() {
  const guide = $("#howto").content.firstElementChild.cloneNode(true);
  if (lesson) {
    const box = guide.querySelector(".howto-lesson");
    box.hidden = false;
    box.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3"/><circle cx="16" cy="17" r="2.2"/></svg><p><b>Your teacher’s questions.</b> ' +
      (quick()
        ? "Research cards guard the locks. Tap the number beside the right answer to get past."
        : "Solve each lock, then answer the research card on it by tapping the number beside the right answer. You need both.") +
      " Cards are stuck to other things too, and not all of them matter. A wrong answer brings the bell closer.</p>";
  }
  return guide;
}
function controls(back) {
  show("How to play", "", "howto", "The Ghost Print Job");
  article.append(howto());
  if (back === pause) dialog.classList.add("paused");
  action(back ? "Back" : "Got it", back || dismiss);
}
function pause() {
  show(
    "Paused",
    "<p>The clock stops while you’re here. It is " + timeText(minutes()) + (s.limit ? ", and the bell rings at 11:50." : ". No bell today.") + " Progress is saved on this device.</p>",
    "journal paused",
    "The Ghost Print Job",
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
  if (lesson) action("Score code", scorePage);
  action("Restart", () => {
    show("Start over?", "<p>Start a new investigation with fresh clues and another recording. Your ending collection stays on this device.</p>", "journal paused");
    action("Start over", newCase);
    action("Cancel", pause);
  });
  const labels = action("", () => { room.labels(!room.labels()); label(); });
  function label() {
    labels.setAttribute("aria-pressed",String(room.labels()));
    labels.textContent = "Object names " + (room.labels() ? "on" : "off");
  }
  label();
  // Resume and the rest stay above the settings, in sight on a short screen.
  article.append(hands.report(), picture, lookSetting(() => sound("click")), voice.setting(() => sound("click")));
  paint();
  menuLink();
}

// ---- The period ----------------------------------------------------------
// From 11:12, when Ms. Varga runs out, to the bell at 11:50.
const START = 11 * 60 + 12;
const PERIOD = 38;
const paces = [20, 30, 45, 0];
let pace = 45;
try {
  const v = localStorage.getItem("media-center-pace");
  if (v !== null && paces.includes(Number(v))) pace = Number(v);
} catch {}
function minutes() {
  if (!s) return 0;
  const span = (s.limit || 2400) / PERIOD;
  return Math.min(s.limit ? PERIOD : PERIOD - 1, s.elapsed / span);
}
function timeText(m) {
  const total = START + Math.floor(m);
  const h = Math.floor(total / 60),
    mm = total % 60;
  return (h % 12 || 12) + ":" + String(mm).padStart(2, "0");
}
const warnings = [
  [8, "11:20. Half an hour to the bell."],
  [23, "11:35. Fifteen minutes to the bell."],
  [33, "11:45. Five minutes. Ms. Varga will be back any second."],
  [37, "11:49. One minute to the bell."],
];
let lastMinute = -1;
function tick() {
  if (!s || finish || s.done) return;
  const m = minutes();
  $("#dawn b").textContent = timeText(m);
  $("#dawn span").textContent = s.limit ? "Bell 11:50 ·" : "No bell ·";
  $("#dawn").classList.toggle("late", !!s.limit && m >= 28);
  $("#dawn").classList.toggle("last", !!s.limit && m >= 35);
  const minute = Math.floor(m);
  if (minute !== lastMinute) room?.mark();
  listen();
  refillHints();
  const next = goal(steps(), s);
  if ($("#goal").textContent !== next) $("#goal").textContent = next;
  if (lastMinute >= 0 && minute > lastMinute && minute % 10 === 8 && !dialog.open) sound("hour");
  lastMinute = minute;
  if (!s.limit) return;
  for (const [at, text] of warnings)
    if (m >= at && m < at + 2 && !s.warned.includes(at)) {
      s.warned.push(at);
      toast(text);
      save();
    }
  if (m >= PERIOD && !dialog.open) bell();
}
setInterval(tick, 250);
function summary() {
  const found = secretsList.filter(([key]) => s.seen.includes("secret:" + key)).length;
  return (
    '<p class="summary">' +
    timeText(minutes()) +
    " &nbsp;·&nbsp; " +
    s.hints +
    (s.hints === 1 ? " hint" : " hints") +
    " &nbsp;·&nbsp; " +
    found +
    " of " +
    secretsList.length +
    " secrets &nbsp;·&nbsp; " +
    s.notebook.length +
    (s.notebook.length === 1 ? " note kept" : " notes kept") +
    "</p>"
  );
}
function closing(kind, title, html) {
  s.done = true;
  s.over = kind;
  s.last = [title, html];
  save();
  finish = true;
  hush();
  room.radio("");
  $("#hud").hidden = true;
  sound("end");
  const index = endings.findIndex(([k]) => k === kind);
  const found = endingsFound(kind);
  // What you hear at the end: Jess's answer, or Ms. Varga reading page 6.
  const reply = replies[kind] || (s.gave && s.forK === "varga" && pageSix(c));
  show(
    title,
    html + (reply ? '<section class="reply"><h3>' + reply.label +
      '</h3><p>' + reply.transcript + '</p></section>' : "") +
      '<p class="next">Ending ' +
      (index + 1) +
      " of " +
      endings.length +
      " &nbsp;·&nbsp; " +
      found.length +
      " found so far.</p>" +
      nextLead(kind) + historyShelf(found) +
      summary() +
      scoreCard(endings[index][1]) +
      lessonReport(),
    "journal ending",
    "11:50 &nbsp;•&nbsp; The bell",
  );
  if (reply) {
    const again = reply.clips ? "▷ Hear it again" : "▷ Play the recording";
    const button = action(audible() ? (reply.clips ? "▷ Hear her read it" : again) : reply.clips ? "Turn on sound and hear her read it" : "Turn on sound and play the recording", async () => {
      if (button.dataset.playing) {
        stopTape();
        return playing(0);
      }
      if (!audible() && !toggleSound()) {
        button.textContent = "Audio unavailable";
        return;
      }
      const ok = await audition(reply.clips || kind,playing);
      if (!ok && button.isConnected) button.textContent = "▷ Try the sound again";
    });
    function playing(seconds) {
      if (!button.isConnected) return stopTape();
      button.dataset.playing = seconds ? "on" : "";
      button.textContent = seconds ? "■ Stop" : again;
    }
    article.querySelector(".reply").append(button);
    // She starts reading by herself, once there's been time to look up.
    if (reply.clips && audible()) setTimeout(() => button.isConnected && !button.dataset.playing && !voice.playing && button.click(), 2600);
  }
  const seed = s.seed;
  action("Try this case again", () => begin(newGame(seed)));
  action("New case", newCase);
  menuLink();
}
function nextLead(kind) {
  const line = kind === "bell" ? "Try the same case with another strategy. Your codes will still work."
    : kind === "wrong" ? "The copier says the job came from LIBSRV01. Find that machine and see who was logged in."
    : kind === "closed" && s.forK !== "varga" ? "Work out who K is. The school keeps a yearbook for every year."
    : kind === "closed" ? "Page 6 has something she should have read in 2006. Try leaving it with your note."
    : s.gameOpen && !s.items.includes("challenge") ? "The score pad in the table has a loose card tucked under its binding."
    : kind !== "draw" && s.items.includes("challenge") ? "Try leaving just the lunch challenge with the note. Check the sender first."
    : !s.proof.open ? "The print lab has a second story. Follow the reunion request on the old library server."
    : !s.proof.reply ? "On another visit, look for Kay’s handwriting along the bottom edge of the color proof."
    : !s.proof.booth ? "What’s behind the books? Take the AV crank to the print lab."
    : !s.proof.verified ? "Try checking the tape box against the three releases on the classroom tables."
    : !s.gameOpen ? "At lunch, those blue couches were somebody’s favorite place to play. Look behind them."
    : "A new case brings a different recording. Trying this case again keeps the same one.";
  return '<p class="replay-lead">' + line + "</p>";
}
function historyShelf(found) {
  if (!found.length) return "";
  return '<details class="history"><summary>Endings on this device · ' + found.length + " of " + endings.length +
    "</summary><ol>" + endings.map(([id, title],i) => '<li class="' + (found.includes(id) ? "found" : "unseen") +
      '"><span>' + String(i+1).padStart(2,"0") + "</span> " + (found.includes(id) ? title : "Undiscovered") +
      "</li>").join("") + "</ol></details>";
}
// A downloaded file has no menu to go back to.
function menuLink() {
  if (!document.querySelector("#room-assets")) article.insertAdjacentHTML("beforeend", '<a href="index.html">Room menu</a>');
}
function newCase() {
  const next = newGame();
  if (edition(next.seed) === edition(c.seed)) next.seed = (next.seed ^ 1) >>> 0;
  begin(next);
}
function bell() {
  sound("bell", 2);
  const rows = steps();
  const done = rows.filter(([, ok]) => ok).length;
  closing(
    "bell",
    "The Bell",
    "<p>The bell goes. Chairs scrape, Chromebooks snap shut, and the media center empties around you in about forty seconds.</p><p>Ms. Varga comes in a minute later with snow on her shoulders. She looks at the blank sticky note on her counter, then at the copier. “Well,” she says. “Tomorrow, then.”</p><p>You got through " +
      done +
      " of " +
      rows.length +
      " steps. Somewhere behind the shelving, an old box keeps humming.</p>",
  );
}
const ENDINGS_KEY = "media-center-endings";
function endingsFound(kind) {
  let found = [];
  try {
    found = JSON.parse(localStorage.getItem(ENDINGS_KEY)) || [];
  } catch {}
  const known = new Set(Array.isArray(found) ? found : []);
  if (kind) known.add(kind);
  found = endings.map(([id]) => id).filter(id => known.has(id));
  if (kind) {
    try {
      localStorage.setItem(ENDINGS_KEY, JSON.stringify(found));
    } catch {}
  }
  return found;
}
function finale(kind) {
  const arrive = "<p>Ms. Varga comes back in, stamping snow off her boots, and finds your sticky note on the counter.</p>";
  const placeWord = { FERRY: "the ferry landing", MILLS: "the mill bridge", DEPOT: "the depot", DAIRY: "the dairy bar" }[c.word];
  const wrong = {
    theo: "<p>“Theo?” She frowns. “Theo printed two pages about enzymes. He showed me.” She pulls up the copier’s log on her computer, scrolls, and stops. “This job came from something called LIBSRV01. That isn’t Theo’s Chromebook.”</p><p>The bell rings before either of you can work out what is. Theo comes back from the nurse to collect his backpack and looks very confused about why everyone is staring at him.</p>",
    dale: "<p>“Mr. Dale?” She laughs. “Mr. Dale can barely print his own timesheet.” She calls him anyway. He says he tested the red outlets this morning, and then there’s a pause, and he says, “Wait. There was an old beige box behind the 900s.”</p><p>The bell rings before he gets there. By the time he unplugs LIBSRV01 that afternoon, nobody has thought to ask what it was trying to print.</p>",
    seniors: "<p>“The seniors?” She sighs. “It would be just like them.” She marches down to the cafeteria and gives a speech about wasting paper to six very confused seniors, whose clues are all still sitting in a folder, on yellow paper.</p><p>By the time she comes back the bell has gone. She pockets your note. All afternoon she keeps thinking of a scavenger hunt a friend once promised her, before any of those seniors were born.</p>",
    varga: "<p>“Me.” She looks at you over the top of the note. “I was at the front doors with ninety witnesses and a tow truck.” But she doesn’t laugh as much as you’d expect. She reads the file name again, and touches the K at the end of it with one finger.</p><p>“It’s for me, isn’t it,” she says. “It isn’t <i>from</i> me.” Then the bell rings, and the room fills up, and the moment for asking is gone.</p>",
    halvorsen: "<p>“Mr. Halvorsen?” She sits down. “He retired the year I started here. He gave me this job.” She turns the note over, as if there might be more on the back. “He’d have liked this. He wouldn’t have known how to print it.”</p><p>The bell rings. She keeps the note. At lunch she calls a number in Arizona and asks an old man if he remembers two library aides, and he says, “Of course. Which one of them is this?”</p>",
    author: "<p>“You think " + esc(c.book[2].split(", ").reverse().join(" ")) + " wrote <i>" + esc(c.book[1]) + "</i>, and then came back and used our copier?” She’s trying to be kind about it. “That’s the author of the book. Somebody hid something in it. That’s a different person.”</p><p>The bell rings before you can go back and look at whose name was on the job.</p>",
  };
  // Somebody else's name on the envelope.
  const reader = {
    theo: "Theo", dale: "Mr. Dale", seniors: "the seniors", sam: "Sam", jess: "Jess herself", halvorsen: "Mr. H.",
    author: "somebody who wrote a book",
  }[s.forK] || "somebody else";
  let text;
  const recovered = resolution(kind, proofCase(c), s);
  if (recovered) text = recovered;
  else if (kind === "wrong") text = wrong[s.blamed] || wrong.seniors;
  else if (kind === "sender")
    text =
      "<p>She gets as far as the name and stops. <i>Jess Moreno. May " + c.sent.day + ", 2006.</i> She says it once, out loud, not to you.</p>" +
      "<p>Then she reads the rest. You’ve written that the pages are for " + reader + ".</p>" +
      "<p>“Oh,” she says. She folds the note in half, and then in half again. “Well. We should make sure they get there, then.” She puts " + (s.released ? "all six pages" : "the two pages that printed") + " in an interoffice envelope and writes on the front what you told her to.</p>" +
      "<p>It comes back on Thursday, stamped RETURN TO SENDER. There’s no sender to return it to. She stands at the copier with it for a long time before she opens the flap. When she looks up, she looks about seventeen.</p>" +
      "<p>“You had half of it,” she tells you. “You had the hard half.”</p>";
  else if (kind === "draw") text =
    "<p>“I know that X.” She looks up from the challenge card. “I got up in the middle of this game. Jess kept trying to tell me something and I kept telling her it was her turn.”</p>" +
    "<p>She reads the name on your note. Then she walks over to the blue couches to see if you’ve got the move right.</p>" +
    "<p>At lunch she calls the reunion office. “Could you forward a move for me?” A pause. “No. Just the one.”</p>" +
    "<p>On Friday an envelope comes back. One blue circle. Ms. Varga fills the last square, counts the lines twice and writes <i>436 ties</i> on the pad.</p>" +
    "<p>On Monday there’s a woman on the other couch. Two root beers on the carpet, two pencils on the table. “Your move, Kay.”</p>";
  else {
    const told =
      s.forK === "varga"
        ? "<p>She reads it standing up. <i>Jess Moreno, May 2006. For you.</i> Then she sits down on the edge of the counter.</p><p>“Nobody here calls me Kay,” she says. “Jess did. We were library aides. We had your job, actually. We stopped talking the spring of senior year, and I never knew why she just… gave up on me.”</p>"
        : "<p>She reads it twice. <i>Jess Moreno, May 2006. I couldn’t work out who K is.</i> She sits down on the edge of the counter.</p><p>“I’m K,” she says. “I knew when you read me the name. I’ve been on the other end of that radio all period, and I didn’t say so.” She looks at the copier. “We were library aides. We stopped talking the spring of senior year, and I never knew why she just… gave up on me.”</p>";
    if (kind === "closed")
      text =
        told +
        (s.items.includes("page6")
          ? "<p>You keep page 6 in your folder. You can still see the signature through the fold. At 11:50 the bell rings, and you walk out with it.</p>"
          : s.released ? "<p>You leave the printout in the tray. That afternoon the closing aide files it in the recycling bin, between a lunch menu and a crossword.</p>" : "<p>The copier still holds four pages behind a PIN. Ms. Varga calls IT about the old server, and Mr. Dale unplugs it that afternoon. Whatever Jess wanted to say stays in the queue.</p>") +
        "<p>Case closed. Mostly.</p>";
    else
      text =
        told +
        "<p>Then she turns over the page you left with your note, and reads it to you, out loud, as if somebody had asked her to.</p><p>“She turned it down,” she says. “She waited at " +
        placeWord +
        " with two root beers, and I never came, because I never got this. And she thought I…” She laughs, and wipes her eyes with the back of her wrist. “Twenty years.”</p>" +
        (s.seen.includes("secret:half")
          ? "<p>She opens her drawer and takes out a mint tin, and from it the other half of the bracelet. She lays the two halves side by side on the counter. The thread is the same faded color.</p>"
          : "<p>She opens her drawer, takes something small out of a mint tin and closes her hand around it without showing you.</p>") +
        "<p>When the bell rings, she’s typing <i>Jess Moreno</i> into her phone, and for once nobody in the media center notices the bell at all.</p>";
  }
  const index = endings.findIndex(([k]) => k === kind);
  if (s.shadowRead && kind !== "wrong")
    text += "<p>You show her the tin sculpture in Study B, with the lantern where you left it. She looks at the three letters on the wall. “I helped her carry that in,” she says. “She told me it was called <i>Filing</i>.”</p>";
  closing(kind, endings[index][1], arrive + text);
}
function begin(state) {
  finish = false;
  stopTape();
  hush();
  speaking = 0;
  room.playTape(0);
  if (dialog.open) dialog.close();
  toast("");
  s = state;
  s.proof = { ...newProof(), ...s.proof, file: 0 };
  c = makeCase(s.seed);
  sideB = lab(s,c,{ show, action, dismiss, save, sound, toast, secret, keypad, room, article, inspect, workArea, read, learn, pocket });
  league = lunch(s,{ room, article, show, action, take, sound, read, dismiss, secret, inspect, workArea });
  if (lesson && !s.quiz) s.quiz = newQuiz(s.seed, lesson, FINAL);
  refresh();
  if (!s.elapsed && !s.seen.length) s.limit = (lesson ? lesson.minutes : pace) * 60;
  lastMinute = -1;
  $("#welcome").hidden = true;
  $("#hud").hidden = false;
  tick();
  document.body.classList.remove("menu");
  $("#audio").setAttribute("aria-pressed", String(startSound()));
  room.apply(s, c);
  hands.load(s);
  $("#room").focus({ preventScroll: true });
  $("#basics").classList.remove("fade");
  clearTimeout(basicsTimer);
  basicsTimer = setTimeout(() => $("#basics").classList.add("fade"), 6500);
  save();
  if (!s.seen.includes("intro")) {
    learn("intro");
    show(
      "The ghost print job",
      "<p>4th period, and it’s been snowing sideways since breakfast. You’re the library aide on duty.</p><p>At 11:02 the lights blinked. A minute later the copier by the front desk printed a page that nobody in the room had sent.</p><p>Then the field-trip buses got stuck in the snowbank out front with ninety kids on them. Every adult went to help, and this period’s class is waiting it out in the cafeteria. Ms. Varga left you her spare radio, a flashlight and a note on the counter.</p>",
      "paper look",
      "11:12 &nbsp;•&nbsp; Tuesday, December 15",
    );
    action("Begin", dismiss);
  }
  storm();
}

// ---- The storm --------------------------------------------------------------
// The lights go just after you've read Ms. Varga's note, then the copier
// wakes in the dark. They come back bank by bank once the held pages are out.
let stormTimers = [];
function storm() {
  stormTimers.forEach(clearTimeout);
  stormTimers = [];
  room.radio("");
  $("#torch").setAttribute("aria-pressed", String(!!s.torch));
  if (s.released && s.power === false) return restore(0);
  if (s.power === false || s.seen.includes("dark")) return;
  const game = s;
  const later = (ms, fn) => stormTimers.push(setTimeout(() => s === game && !s.done && fn(), ms));
  const wait = () => {
    if (!s.seen.includes("began")) {
      if (dialog.open) return later(200, wait);
      learn("began");
    }
    // Once the note is read and put away, or two minutes in for anyone who
    // walks straight past it.
    if (dialog.open || (!s.seen.includes("varga") && s.elapsed < 120)) return later(300, wait);
    later(1900, () => {
      if (s.seen.includes("dark")) return;
      s.power = false;
      s.darkAt = Math.floor(minutes());
      learn("dark");
      sound("outage");
      room.mark();
      // The held pages were already out: nothing else would bring the lights back.
      if (s.released) restore(9000);
    });
    later(3400, () => s.power === false && !s.torch && torch());
    later(5600, () => {
      if (s.power !== false || s.items.includes("page2")) return;
      s.trayFull = true;
      sound("print", 1);
      save();
      room.mark();
    });
  };
  wait();
}
function restore(ms) {
  const game = s;
  stormTimers.push(setTimeout(() => {
    if (s !== game || s.power !== false) return;
    s.power = true;
    sound("relay");
    save();
    room.mark();
    if (s.torch) stormTimers.push(setTimeout(() => s === game && s.torch && torch(), 5200));
  }, ms));
}
function torch() {
  if (!s) return;
  s.torch = !s.torch;
  $("#torch").setAttribute("aria-pressed", String(s.torch));
  sound("click");
  save();
  room.mark();
}
// Ms. Varga talks when nothing is in the way of hearing her.
let speaking = 0;
function listen() {
  if (!s || s.done || finish || dialog.open || document.hidden || performance.now() < speaking) return;
  const call = nextCall(s);
  if (!call) return;
  s.heard = [...(s.heard || []), call[0]];
  save();
  const seconds = Math.max(6, call[2].length / 15);
  speaking = performance.now() + seconds * 1000 + 1500;
  room.radio(call[2], seconds);
  speak(call[0]);
}
$("#torch").onclick = torch;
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
let atEnding = !!saved?.done && Array.isArray(saved.last) && endings.some(([k]) => k === saved.over);
const newLabel = "Start 4th period";
const startLabel = resume ? "Continue" : atEnding ? "Read the ending" : newLabel;
function startGame() {
  if (!ready) return openBrief();
  closeBrief(false);
  if (atEnding) {
    atEnding = false;
    begin(saved);
    return closing(saved.over, ...saved.last);
  }
  begin(resume ? saved : newGame());
}
function openBrief() {
  if (!brief.hidden) return;
  returnFocus = document.activeElement;
  $("#welcome").inert = $("#room").inert = true;
  brief.hidden = false;
  brief.scrollTop = 0;
  (ready || failed ? go : $("#brief-close")).focus({ preventScroll: true });
}
function closeBrief(restore = true) {
  if (brief.hidden) return;
  brief.hidden = true;
  $("#welcome").inert = $("#room").inert = false;
  if (restore) returnFocus?.focus?.({ preventScroll: true });
}
function progress(loaded, total) {
  if (!total) {
    meter.classList.add("busy");
    status.textContent = "Turning on the lights… " + (loaded / 1048576).toFixed(1) + " MB";
    return;
  }
  const done = Math.round((loaded / total) * 90);
  meter.style.setProperty("--done", done + "%");
  meter.setAttribute("aria-valuenow", String(done));
  status.textContent =
    loaded < total
      ? "Turning on the lights… " + (loaded / 1048576).toFixed(1) + " of " + (total / 1048576).toFixed(1) + " MB"
      : "Pushing in the chairs…";
}
brief.querySelector(".howto-slot").replaceWith(howto());
go.textContent = startLabel;
go.onclick = startGame;
$("#brief-close").onclick = () => closeBrief();
brief.addEventListener("keydown", (e) => {
  if (e.key === "Tab") {
    e.preventDefault();
    const close = $("#brief-close");
    (e.target === close && !go.disabled ? go : close).focus();
  }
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
  freshButton.textContent = "New case";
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
  const picker = $("#pace");
  for (const m of paces) {
    const b = document.createElement("button");
    b.textContent = m ? m + " min" : "No bell";
    b.setAttribute("aria-pressed", String(m === pace));
    b.onclick = () => {
      pace = m;
      try {
        localStorage.setItem("media-center-pace", String(pace));
      } catch {}
      for (const other of picker.querySelectorAll("button")) other.setAttribute("aria-pressed", String(other === b));
    };
    picker.append(b);
  }
  picker.parentElement.hidden = !!resume || !!lesson;
  const count = endingsFound().length;
  if (resume || count) {
    const progress = resume ? "Saved on this device" : "New case";
    $("#roll").textContent = progress + (count ? "   ·   " + count + " of " + endings.length + " endings found" : "");
  }
  if (lesson) {
    const note = document.createElement("p");
    note.className = "lesson-note";
    note.innerHTML =
      "<b>" +
      esc(lesson.title || "Your teacher’s lesson") +
      "</b> · " +
      lesson.questions.length +
      " questions · " +
      (quick() ? "Quick" : "Layered") +
      " · " +
      lesson.minutes +
      " minutes until the bell";
    picker.parentElement.after(note);
  }
}
async function load() {
  try {
    // Signs, papers and screens in the room are drawn once, in this face: a
    // canvas doesn't wait for a font the way a page does.
    await Promise.all(["", "italic ", "bold "].map((style) => document.fonts.load(style + "30px Georgia"))).catch(() => {});
    room = await createView({ progress, interact, sound, toast, pause, journal, floorPlan, save, torch, minutes: () => START + minutes() });
    const sculpture = () => {
      learn("sculpture");
      sound("paper");
      show(...Things.sculptureLook(s), "paper look");
      action("Done", dismiss);
    };
    const puzzle = Things.puzzle({ room, sound, toast, look: sculpture });
    hands = await carry({ view: room, model: room.model, file: Things.FILE, ...Things, ...puzzle, save, sound, toast, voice });
    puzzle.mount(hands);
    room.extend(hands);
    window.media = { room, state: () => s, case: () => c, interact, begin, hands };
    ready = true;
    meter.classList.remove("busy");
    meter.style.setProperty("--done", "100%");
    meter.setAttribute("aria-valuenow", "100");
    status.textContent = "The media center is ready.";
    go.disabled = false;
    if (!brief.hidden && go.getBoundingClientRect().bottom <= innerHeight) go.focus({ preventScroll: true });
  } catch (error) {
    console.error(error);
    failed = true;
    $("#fresh")?.remove();
    const message = loadMessage(error, "The media center couldn’t load. Use a browser with WebGL and make sure all the game files are available.");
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
