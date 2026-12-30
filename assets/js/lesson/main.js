import { clockAfterword } from "./supper.js";
import { lower } from "./lowering.js";
import { album, albumPage } from "./album.js";
import { pictures, pictureDialog, afterword } from "./farewell.js";
import { claim, loan } from "./ledger.js";
// The Last Lesson: game state, puzzles and the page around the room.
import { investigation } from "./darkroom.js";
import { correctionText, plateEnding } from "./plates.js";
import { lookSetting } from "../kit/look.js";
import { carry } from "../kit/things.js";
import * as Things from "./things.js";
import { readAloud, textOf } from "../kit/readAloud.js";
import { explain } from "../kit/explain.js";
import { loadMessage } from "../kit/steady.js";
import { scoreCode, scorePanel } from "../kit/scoreCode.js";
import { createView } from "./view.js";
import { turnRings, makeCase, newGame, readGame, saveGame, useGameKey, deskLabel, roman, wrongLetter, brickFace, START, NIGHT } from "./case.js";
import { findLesson, canStrike, lessonKey, newQuiz, card, view, reveal, readDelay, answer, strike, clearOthers, outstanding, report } from "../archiveQuiz.js";
import { documents, catalogue, keepsake, looks, trail, photoTrail, numerals, secretsList, itemNames, esc, endings, endingOf } from "./story.js";
import { sound, toggleSound, startSound } from "./sound.js";
import { playPiano, whistle } from "./piano.js";
import { asset } from "../archiveModel.js";
import { bookColours } from "./props.js";

const $ = (s) => document.querySelector(s);
const dialog = $("dialog"),
  article = $("article");
const enter = $("#enter");
const HERE = "Pine Hollow, Minnesota &nbsp;•&nbsp; 1957";
let room,
  hands,
  s,
  c,
  docs,
  timer,
  basicsTimer,
  photos,
  finish = false;
// A teacher's lesson adds question cards to the game. Without one the
// game is the story alone.
const lesson = findLesson(window);
if (lesson) useGameKey(lessonKey(lesson, "last-lesson-lesson-"));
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
const voice = readAloud("escape-rooms");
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
  dialog.className = style;
  // Reading stops the clock. Working on a puzzle doesn't.
  dialog.classList.toggle("ticking", /\bpuzzle\b|^lightbox$/.test(style));
  dialog.onkeydown = null;
  // Pictures in documents come from the offline pack when there is one.
  html = html.replace(/src="(assets\/[^"]+)"/g, (_, path) => 'src="' + asset(path) + '"');
  article.innerHTML = "<small>" + eyebrow + '</small><h2 id="title">' + title + "</h2>" + html;
  $("#close").hidden = finish;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  tick();
  more();
}
// A page that runs past the bottom of the screen says so, or the choices at
// its foot go unseen.
function more() {
  const left = dialog.scrollHeight - dialog.clientHeight - dialog.scrollTop;
  $("#more").hidden = !dialog.open || left < 36;
}
dialog.addEventListener("scroll", more, { passive: true });
window.addEventListener("resize", more);
new ResizeObserver(more).observe(article);
$("#more").onclick = () => {
  dialog.scrollBy({ top: dialog.clientHeight * 0.78, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
};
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
function drop(id) {
  s.items = s.items.filter((k) => k !== id);
  save();
}
function take(id, quiet = false) {
  if (s.items.includes(id)) return;
  s.items.push(id);
  sound("take");
  save();
  if (!quiet) toast(itemNames[id] + " added to your bag.");
}
function secret(id) {
  if (s.seen.includes("secret:" + id)) return;
  learn("secret:" + id);
  sound("chime");
  const found = secretsList.filter(([key]) => s.seen.includes("secret:" + key)).length;
  toast("Secret found · " + found + " of " + secretsList.length);
}

// A wrong guess spends part of the night, so working things out beats trying
// everything. It never takes the last half minute before dawn. With no clock
// it still moves the hands and goes on the count at the end.
const spent = { 10: "Ten minutes", 15: "Fifteen minutes", 20: "Twenty minutes" };
function lose(minutes) {
  s.misses++;
  const gone = s.elapsed + (minutes * (s.limit || 2400)) / NIGHT;
  s.elapsed = Math.round(s.limit ? Math.max(s.elapsed, Math.min(gone, s.limit - 30)) : gone);
  save();
  tick();
  return spent[minutes] + " gone.";
}

// ---- Assignment question cards ------------------------------------------
// Each card carries one of the teacher's questions with a number chalked
// beside every answer. Chalking the right answer's number on the slate frees
// the lock. In Layered lessons the lock's own puzzle comes first; in Quick
// lessons the card alone opens it.
const LOCKS = ["globe", "bookcase", "trunk", "padlock", "records", "bricks"];
const FINAL = "capsule";
const lockNames = {
  globe: "The old globe",
  bookcase: "The bookcase",
  trunk: "Ruth’s trunk",
  padlock: "Mr Olsen’s padlock",
  records: "The box for 1947",
  bricks: "The loose brick",
  capsule: "The time capsule",
};
let cardTimer;
function minutesText(seconds) {
  const n = Math.round(seconds / 60);
  return n + (n === 1 ? " minute" : " minutes");
}
function questionCard(lock, onSet) {
  const box = document.createElement("section");
  box.className = "slip lesson-card";
  box.setAttribute("aria-label", "Assignment question card");
  article.append(box);
  const alive = () => box.isConnected && dialog.open;
  function sealed(note) {
    box.classList.add("set");
    box.innerHTML = '<small>Assignment &nbsp; · &nbsp; Question card</small><p class="slip-set">' + (note || "Answered. This question is complete.") + "</p>";
  }
  function render(note = "") {
    voice.stop();
    clearInterval(cardTimer);
    clearTimeout(cardTimer);
    if (lock !== FINAL && s.quiz.solved[lock]) return sealed();
    const v = view(s.quiz, lesson, lock);
    const wait = s.quiz.until - Date.now();
    // A new card shows only its question at first, so it gets read.
    const hidden = wait > 0 || !s.quiz.cards[lock].shown;
    const left = hintBudget - s.hintLog.length;
    box.innerHTML =
      "<small>Assignment &nbsp; · &nbsp; Question card" +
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
      '">Chalk the number beside the right answer.</p><div class="ward slate" role="group" aria-labelledby="slate-' +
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
        out.textContent = (note ? note + " " : "") + "Take another look. Wait " + seconds + " s and read it again.";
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
      sealed("You chalk " + figure + " on the slate. Right!");
      onSet?.();
      return;
    }
    // Dawn comes sooner, but never without a little time to act.
    if (s.limit) s.limit = Math.max(s.elapsed + 30, s.limit - result.penalty);
    sound("locked");
    save();
    tick();
    const cost = s.limit ? " Dawn comes " + minutesText(result.penalty) + " sooner." : "";
    const note = "Try a different question." +
      cost +
      (result.flagged ? " Slow down and read it properly." : "");
    if (!result.missed.w) return render(note);
    voice.stop();
    explain(box, result.missed, cost, () => render());
  }
  render();
}
// Ask the card first, then do what the lock does.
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
// Cards aren't only on the locks. Each night also pins one to about half of
// the ordinary things you examine, so a card says nothing about whether the
// thing behind it matters.
const unscreened = new Set(["clockLow", "attic", "cellar", "shelves", "platform", "radiator", "window"]);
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
  warded(key, cardName(key), "Class assignment", then);
}
// Questions the player's route never brought up.
const unseen = () => lesson.questions.filter((_, i) => !s.quiz.results[i]);
// Missed cards come back before the night can end. Then the ones that never
// came up are offered, so an assignment can be finished whatever the route.
function lastCards(then) {
  if (!lesson) return then();
  if (!outstanding(s.quiz)) return unseenCards(then);
  clearOthers(s.quiz, FINAL);
  const n = outstanding(s.quiz);
  show(
    "One more thing",
    "<p>" + (n === 1 ? "One question from your assignment needs another try." : n + " questions from your assignment need another try.") +
      " Finish your review before you wait for morning.</p>",
    "paper look warded",
    "Room 4",
  );
  questionCard(FINAL, () =>
    soon(() => {
      lastCards(then);
    }),
  );
  action("Not yet", dismiss);
}
function unseenCards(then) {
  const all = lesson.questions.length;
  const n = unseen().length;
  if (!n) return then();
  clearOthers(s.quiz, FINAL);
  show(
    "Finish your assignment?",
    "<p>You have answered <b>" + (all - n) + " of " + all + "</b> questions. The other " +
      (n === 1 ? "one is" : n + " are") + " still to do.</p>" +
      "<p>You can answer " + (n === 1 ? "it" : "them") + " now. If you don’t, your report will list " + (n === 1 ? "it" : "them") + " as not tried.</p>",
    "paper look",
    "Room 4",
  );
  action(n === 1 ? "Answer the last question" : "Answer the last " + n, () => finishCards(then));
  action("Wait without " + (n === 1 ? "it" : "them"), then);
  action("Not yet", dismiss);
}
function finishCards(then) {
  if (outstanding(s.quiz) || !unseen().length) return lastCards(then);
  const all = lesson.questions.length;
  show("Question " + (all - unseen().length + 1) + " of " + all, "", "paper look warded", "Room 4");
  questionCard(FINAL, () => soon(() => finishCards(then)));
  action("Stop here", () => lastCards(then));
}
// The code a student hands in. No ending yet: the score so far.
function scoreCard(ending) {
  if (!lesson) return "";
  return scorePanel(scoreCode({ room: "lesson.html", lesson, quiz: s.quiz, ending, hints: s.hints, seconds: s.elapsed }), !!ending, lesson.form);
}
function scorePage() {
  show("Score code", scoreCard(), "journal paused", "The Last Lesson");
  action("Back", pause);
}
function lessonReport() {
  if (!lesson) return "";
  const r = report(s.quiz, lesson);
  const skipped = unseen();
  const all = lesson.questions.length;
  return (
    '<section class="lesson-report"><h3>Lesson report</h3><p><b>' +
    r.asked +
    " of " +
    all +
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
    (skipped.length
      ? "<h4>Not tried tonight</h4><ul>" + skipped.map((q) => "<li>" + esc(q.q) + "</li>").join("") + "</ul>"
      : "") +
    "</section>"
  );
}

// ---- The notebook --------------------------------------------------------
function entry(key) {
  if (key.startsWith("card:")) {
    // A kept card lasts until it is answered.
    const lock = key.slice(5);
    if (!lesson || !s.quiz.cards[lock]) return null;
    const v = view(s.quiz, lesson, lock);
    return [
      "Question card · " + cardName(lock).replace(/^The /, "the "),
      '<p class="slip-q">' +
        esc(v.question) +
        "</p><ul>" +
        v.answers.map((a) => "<li" + (a.struck ? ' class="struck"' : "") + ">" + esc(a.text) + "</li>").join("") +
        "</ul><p>Return to this object to answer the question.</p>",
      "paper",
      "Class assignment" + (v.topic ? " &nbsp;·&nbsp; " + esc(v.topic) : ""),
    ];
  }
  if (docs[key]) return docs[key];
  if (key.startsWith("drawer-")) return catalogue(c, Number(key.slice(7)));
  if (key.startsWith("desk-")) {
    const k = Number(key.slice(5));
    return keepsake(c.contents[k], k, false);
  }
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
  docs.pail = Things.doc;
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
// The globe's two brass rings set latitude and longitude in tens of degrees.
const latText = (v) => (v === 0 ? "0° (Equator)" : Math.abs(v) + "° " + (v > 0 ? "N" : "S"));
const lonText = (v) => (v === 0 || v === 180 ? v + "°" : Math.abs(v) + "° " + (v > 0 ? "E" : "W"));
function globe() {
  if (s.globeOpen) {
    if (!s.items.includes("card")) {
      take("card", true);
      return read("card");
    }
    show("The globe", "<p>The top half of the globe stands open on its hinge. It’s empty now.</p>", "paper look");
    return action("Done", dismiss);
  }
  if (quick()) return warded("globe", "The old globe", "Room 4", openGlobe);
  if (!s.globe) s.globe = [0, 0];
  const place = s.items.includes("postcard") ? "Ruth’s postmark &nbsp; · &nbsp; " + esc(c.place[0]) : "The brass plate reads “Postcard Geography · M. Olsen.”";
  show(
    "The old globe",
    '<div class="geography"><div class="globe-turn"></div><div class="coordinates"><p class="destination">' + place +
    '</p><p>Turn the map beneath the sight. Set both rings to the nearest ten degrees.</p>' +
    '<div class="dials"><div class="ring"><span>Latitude ring</span><div class="turn"><button data-d="lat:-10" aria-label="Turn south">S</button><b id="lat" aria-live="polite"></b><button data-d="lat:10" aria-label="Turn north">N</button></div></div><div class="ring"><span>Longitude ring</span><div class="turn"><button data-d="lon:-10" aria-label="Turn west">W</button><b id="lon" aria-live="polite"></b><button data-d="lon:10" aria-label="Turn east">E</button></div></div></div>' +
    '</div></div><output aria-live="polite"></output>',
    "puzzle globe-dialog",
    "Room 4 &nbsp; · &nbsp; Geography",
  );
  const output = article.querySelector("output");
  let update;
  function paint() {
    $("#lat").textContent = latText(s.globe[0]);
    $("#lon").textContent = lonText(s.globe[1]);
    update?.();
  }
  function change(latitude, longitude) {
    const [a, b] = turnRings(latitude, longitude);
    if (a === s.globe[0] && b === s.globe[1]) return;
    s.globe[0] = a;
    s.globe[1] = b;
    output.textContent = "";
    sound("globe");
    paint();
    save();
  }
  const host = article.querySelector(".globe-turn");
  try {
    update = room.globeView(host, s.globe, change);
  } catch {
    // Keep the engraved dial controls available on one-context devices.
    host.remove();
    article.querySelector(".geography").classList.add("only-rings");
    article.querySelector(".coordinates p:nth-child(2)").textContent = "Set both rings to the nearest ten degrees.";
  }
  for (const b of article.querySelectorAll("[data-d]")) b.onclick = () => {
    const [which, by] = b.dataset.d.split(":");
    const [lat, lon] = s.globe;
    change(lat + (which === "lat" ? Number(by) : 0), lon + (which === "lon" ? Number(by) : 0));
  };
  paint();
  action("Press the catch", () => {
    const [, , lat, lon] = c.place;
    if (s.globe[0] === lat && s.globe[1] === lon) warded("globe", "The old globe", "Room 4", openGlobe);
    else {
      sound("locked");
      output.textContent = "The catch holds. " + (s.items.includes("postcard")
        ? "Check the grid around " + c.place[0] + " on the wall map."
        : "The desk exhibit includes mail. One of the postmarks might help.");
    }
  });
  if (s.seen.includes("map")) action("Check the map", () => read("map", ["Back to the globe", globe]));
  action("Leave it", dismiss);
}

function openGlobe() {
  s.globeOpen = true;
  sound("open");
  save();
  show("Click.", "<p>The catch gives. The top half of the globe swings back on a hidden hinge, like a lid. Inside, in the hollow of the world, lies a stiff paper card.</p>", "paper look", "Room 4");
  action("Take the card", () => {
    take("card", true);
    read("card");
  });
}

// Shelving: the RETURNS cart and the gap shelf on the bookcase.
function shelving(from) {
  if (s.bookcaseOpen) return look("shelves");
  if (quick())
    return warded("bookcase", "The bookcase", from === "cart" ? "The RETURNS cart" : "The bookcase", () => {
      // The card does the shelving: Walter's books go back where they belong.
      s.shelved = c.walter.slice();
      room.books(c);
      openBookcase();
    });
  let picked = null;
  // The same cloth as the book on the shelf in the room.
  const cloth = (i) => ' style="--cloth:' + bookColours[i % bookColours.length] + '"';
  const paint = () => {
    const shelf = c.shelf
      .map((e) => {
        if (e.book !== undefined) {
          const [call, title] = c.library[e.book];
          return '<li class="spine"' + cloth(e.book) + ' title="' + esc(title) + '"><span class="call">' + esc(call) + "</span><i>" + esc(title) + "</i></li>";
        }
        const has = s.shelved[e.gap];
        return (
          '<li class="gap' +
          (has !== null && has !== undefined ? " filled" : "") +
          '"><button data-gap="' +
          e.gap +
          '"' +
          (has !== null && has !== undefined ? cloth(has) : "") +
          ' aria-label="Gap ' +
          (e.gap + 1) +
          (has !== null && has !== undefined ? ", holding " + esc(c.library[has][1]) : ", empty") +
          '">' +
          (has !== null && has !== undefined ? '<span class="call">' + esc(c.library[has][0]) + "</span><i>" + esc(c.library[has][1]) + "</i>" : "<span>gap</span>") +
          "</button></li>"
        );
      })
      .join("");
    const cart = c.cart
      .filter((i) => !s.shelved.includes(i))
      .map(
        (i) =>
          '<li><button data-book="' +
          i +
          '"' +
          cloth(i) +
          ' aria-pressed="' +
          (picked === i) +
          '"><span class="call">' +
          esc(c.library[i][0]) +
          "</span><i>" +
          esc(c.library[i][1]) +
          "</i></button></li>",
      )
      .join("");
    $("#shelf").innerHTML = shelf;
    $("#cart").innerHTML = cart || "<li class=\"empty\">The cart is empty.</li>";
    for (const b of article.querySelectorAll("[data-book]"))
      b.onclick = () => {
        picked = picked === Number(b.dataset.book) ? null : Number(b.dataset.book);
        sound("card");
        paint();
      };
    for (const b of article.querySelectorAll("[data-gap]"))
      b.onclick = () => {
        const g = Number(b.dataset.gap);
        if (s.shelved[g] !== null && s.shelved[g] !== undefined) {
          s.shelved[g] = null;
          sound("card");
        } else if (picked !== null) {
          s.shelved[g] = picked;
          picked = null;
          sound("slam");
        } else {
          toast("Pick a book from the cart first.");
          return;
        }
        room.books(c);
        save();
        paint();
        check();
      };
  };
  const check = () => {
    if (s.shelved.filter((v) => v !== null && v !== undefined).length < 4) return;
    if (c.walter.every((i, g) => s.shelved[g] === i)) warded("bookcase", "The bookcase", "The bookcase", openBookcase);
    else {
      sound("locked");
      $("#shelf-note").textContent = "The books sit unevenly. Check the call numbers and the four titles on W. Pruitt’s card.";
    }
  };
  while (s.shelved.length < 4) s.shelved.push(null);
  show(
    "Shelving",
    "<p>The middle shelf of the bookcase has four gaps, each just one book wide. Eight books came out for the supper exhibit. " + (s.items.includes("card") ? "Four match Walter’s card. The rest go to the new school." : "A tag on the cart reads “W. Pruitt · see borrower’s card.”") + " Pick a book, then pick a gap. Pick a filled gap to take its book back.</p>" +
      '<p class="label">The shelf, left to right</p><ol id="shelf" class="shelf"></ol><p class="label">On the cart</p><ul id="cart" class="cart-books"></ul><p id="shelf-note" class="aside" aria-live="polite"></p>',
    "puzzle shelving",
    from === "cart" ? "The RETURNS cart" : "The bookcase",
  );
  paint();
  action("Step back", dismiss);
}
function openBookcase() {
  s.bookcaseOpen = true;
  save();
  sound("bookcase");
  finishShelving();
}
function finishShelving() {
  show(
    "The bookcase moves",
    "<p>As the last book slides home, its spine lines up with three faded stripes. You push. The shelf tips under the weight and a latch lifts. The whole case swings out on hidden hinges.</p><p>Beyond it a reading lamp is burning in a little library. It must be on the same switch as Room 4.</p>",
    "paper look",
    "Room 4",
  );
  action("Go through", dismiss);
}

// The card catalogue: twelve drawers.
const drawerLabels = ["A–B", "C–D", "E–F", "G–H", "I–J", "K", "L", "M", "N–O", "P–Q", "R–S", "T–Z"];
function catalogueDialog() {
  show(
    "The card catalogue",
    "<p>An oak cabinet of little drawers, each with a brass label holder. Every book in the library has a card in here, filed by author and by subject. Some cards are about people.</p>",
    "puzzle catalogue",
    "The library",
  );
  const box = document.createElement("div");
  box.className = "drawers";
  drawerLabels.forEach((label, i) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = () => drawer(i);
    box.append(b);
  });
  article.append(box);
  action("Step back", dismiss);
}
function drawer(i) {
  screen("drawer-" + i, () => openDrawer(i));
}
function property(back = dismiss) {
  return claim(s, c, { show, action, article, learn, sound, inspect: room.inspectCup, lose, back });
}
function openDrawer(i) {
  if (!s.drawers.includes(i)) s.drawers.push(i);
  sound("drawer");
  learn("drawer-" + i);
  show(...catalogue(c, i));
  pin("drawer-" + i);
  if (i === 9 && s.boxOpen) {
    if (s.seen.includes("stamp")) action("Check the property slips", () => property().ledger());
    else article.insertAdjacentHTML("beforeend", "<p>On the back: “Property returns. Copy the mark beneath the trophy before filing.”</p>");
  }
  action("Other drawers", catalogueDialog);
  action("Done", () => {
    s.drawers = s.drawers.filter((d) => d !== i);
    save();
    dismiss();
  });
}

function piano() {
  playPiano(s, c, { show, dialog, article, action, learn, dismiss, bench, viewer: photos.viewer, keysView: room.keysView });
}

// ---- Part Two ------------------------------------------------------------
// Mr Olsen's padlock: four letter wheels, A to G.
const LETTERS = "ABCDEFG";
function bench() {
  screen("olsen", () => {
    read("olsen");
    photos.slip("bench");
    action("Hear the whistle", () => whistle(c, article.querySelector(".sheet")));
    action("Play it on the piano", piano);
  });
}
function padlock() {
  if (s.trapOpen) return look("trapdoor");
  if (quick()) return warded("padlock", "Mr Olsen’s padlock", "The trapdoor", openTrap);
  if (!Array.isArray(s.lock) || s.lock.length !== 4) s.lock = [0, 0, 0, 0];
  refresh();
  learn("tag");
  show(
    "Mr Olsen’s padlock",
    docs.tag[1] + '<div class="dials lock">' +
      [0, 1, 2, 3]
        .map(
          (i) =>
            '<div class="ring"><span>Wheel ' +
            (i + 1) +
            '</span><div class="turn"><button data-w="' +
            i +
            ':1" aria-label="Wheel ' +
            (i + 1) +
            ' on">▲</button><b id="w' +
            i +
            '" aria-live="polite"></b><button data-w="' +
            i +
            ':-1" aria-label="Wheel ' +
            (i + 1) +
            ' back">▼</button></div></div>',
        )
        .join("") +
      "</div>",
    "puzzle padlock",
    "The trapdoor",
  );
  const paint = () => s.lock.forEach((v, i) => ($("#w" + i).textContent = LETTERS[v]));
  for (const b of article.querySelectorAll("[data-w]"))
    b.onclick = () => {
      const [i, by] = b.dataset.w.split(":").map(Number);
      s.lock[i] = (s.lock[i] + by + 7) % 7;
      sound("globe");
      paint();
      save();
    };
  paint();
  pin("tag");
  if (s.seen.includes("rehearsed")) {
    action("Set the tune I played", () => {
      s.lock = c.tune.split("").map(ch => LETTERS.indexOf(ch));
      sound("globe");
      paint();
      save();
    });
  }
  action("Pull the shackle", () => {
    if (s.lock.map((v) => LETTERS[v]).join("") === c.tune) warded("padlock", "Mr Olsen’s padlock", "The trapdoor", openTrap);
    else {
      sound("locked");
      toast("The shackle won’t give.");
    }
  });
  action("Leave it", dismiss);
}

function openTrap() {
  s.trapOpen = true;
  sound("open");
  sound("trapdoor");
  save();
  show(
    "Clack.",
    "<p>The shackle springs open. You lift the padlock off the hasp and heave the trapdoor up against the wall. Warm air rises out of the dark, smelling of coal smoke, and iron rungs go down into it.</p>",
    "paper look",
    "The trapdoor",
  );
  action("Done", dismiss);
}

// The records shelving: twelve boxes, a year each, in Roman numerals.
function records() {
  if (quick() && !s.boxOpen) return warded("records", "School records", "The boiler room", () => openBox(c.boxes.indexOf(1947)));
  show(
    "School records",
    "<p>Steel shelves of cardboard boxes, one for every school year, each with a paper label. Mr Olsen wrote the years in Roman numerals, the way Miss Avery taught them. There’s a chart of them upstairs, under the times tables.</p>" +
      '<div class="boxes" role="group" aria-label="Record boxes, as they sit on the shelves"></div>' +
      '<p class="aside">The boxes are packed to the lid. Going through the wrong one takes a quarter of an hour.</p>',
    "puzzle records",
    "The boiler room",
  );
  const grid = article.querySelector(".boxes");
  c.boxes.forEach((year, i) => {
    const b = document.createElement("button");
    b.textContent = roman(year);
    if (s.searched.includes(i)) {
      b.className = "searched";
      b.setAttribute("aria-label", roman(year) + ", searched");
    }
    b.onclick = () => openBox(i);
    grid.append(b);
  });
  action("Step back", dismiss);
}
const scorecardHere = () => !s.items.includes("scorecard") && !s.sealed && !s.burned;
function openBox(i) {
  sound("drawer");
  if (c.boxes[i] !== 1947) {
    const again = s.searched.includes(i);
    if (!again) s.searched.push(i);
    const cost = again ? "" : " " + lose(15);
    show(
      "Box " + roman(c.boxes[i]),
      "<p>Attendance books and report cards for <b>" + c.boxes[i] + "</b>, all the way to the bottom. Nothing that doesn’t belong here." + cost + "</p>" +
        "<p>One page is a Grade 5 worksheet, corrected in red.</p>" + numerals,
      "paper look",
      "The boiler room",
    );
    action("Other boxes", records);
    return action("Done", dismiss);
  }
  if (!s.boxOpen && lesson && !s.quiz.solved.records) return warded("records", "Box " + roman(1947), "The boiler room", () => openBox(i));
  const first = !s.boxOpen;
  s.boxOpen = true;
  if (first) {
    take("trophy", true);
    take("clue", true);
    take("hook", true);
  }
  save();
  show(
    "Box " + roman(1947),
    (first
      ? "<p>Under the register books for 1947 is something wrapped in a flour sack: a small silver cup engraved <b>HOLLOW COUNTY SPELLING CHAMPION 1947</b>. Tucked inside it are an envelope, a folded card with the county seal, and a short iron hook stamped <b>M. O.</b></p><p>You put the cup, the envelope and the hook in your bag.</p>"
      : "<p>The box for 1947, with the flour sack folded inside.</p>") +
      (scorecardHere() ? "<p>The judge’s scorecard is still in the box.</p>" : ""),
    "paper look",
    "The boiler room",
  );
  if (s.items.includes("trophy")) action("Turn the cup over", () => property(() => openBox(i)).cup());
  action("Read Ruth’s envelope", () => read("clue", ["Back to the box", () => openBox(i)]));
  if (scorecardHere())
    action("Read the scorecard", () => {
      read("scorecard", ["Back to the box", () => openBox(i)]);
      action("Keep the scorecard", () => {
        take("scorecard");
        openBox(i);
      });
    });
  action("Done", dismiss);
}

function boiler() {
  look("boiler", () => {
    if (s.items.includes("scorecard") && s.delivery !== "signed") action("Burn the scorecard", burn);
  });
}
function burn() {
  show("Burn it?", "<p>This destroys the original scorecard for good. Ruth’s diary survives, but you will lose the chance to send a joint account.</p>", "paper look", "The boiler room");
  action("Burn it", () => {
    drop("scorecard");
    s.burned = true;
    save();
    sound("fire");
    show("The firebox", "<p>You open the firebox door and drop the card on the coals. It curls, flares yellow and is gone.</p>", "paper look", "The boiler room");
    action("Done", dismiss);
  });
  action("Keep it", dismiss);
}

function gramophone() {
  sound("gramophone");
  const first = !s.seen.includes("record");
  learn("record");
  if (first) secret("record");
  show(
    "A gramophone",
    "<p>A wind-up gramophone on a crate, with a 78 already on the turntable. The label is handwritten: <b>Grade 7, June 1947</b>. You wind the crank and set the needle down.</p><p>Through the hiss, sixteen children sing “Auld Lang Syne”, mostly in tune. At the end a girl says, close to the microphone: <i>“This is Ruth. Walter is the best speller in the county, whatever the judge says.”</i> Then the needle runs off the end.</p>",
    "paper look",
    "The boiler room",
  );
  pin("look:gramophone");
  photos.slip("record");
  action("Done", dismiss);
}

function hatch(at) {
  if (s.hatchOpen) return look("hatch");
  if (s.pole !== "held") return look("hatch");
  s.hatchOpen = true;
  sound("hatch");
  room.setDown(true);
  save();
  toast("You hook the ring with the pole and pull. The hatch swings up and a ladder slides down. You lay the pole aside.");
}

// The school flag hangs from Miss Avery's window pole, its hook hidden
// under a brass eagle.
function flag() {
  const where = s.pole || "flag";
  if (!s.flagDown) {
    show(
      "The school flag",
      "<p>The Pine Hollow flag, green and gold, hangs from a tall oak staff in an iron stand, with a brass eagle on top. The staff is thin for a flagstaff, and there are two worn rings in the varnish, as if it usually hangs on hooks.</p>",
      "paper look",
    );
    action("Untie the flag", () => {
      s.flagDown = true;
      save();
      sound("take");
      show(
        "Under the eagle",
        "<p>You untie the cords and fold the flag into a triangle. The eagle lifts off the top of the staff, and underneath it is a brass hook. This is no flagstaff. It’s Miss Avery’s window pole.</p>",
        "paper look",
      );
      action("Take the pole", takePole);
      action("Leave it", dismiss);
    });
    return action("Leave it", dismiss);
  }
  if (where === "flag") {
    show("The flag stand", "<p>The school flag lies folded beside the stand, the brass eagle next to it. Miss Avery’s window pole stands in the socket, hook up.</p>", "paper look");
    action("Take the pole", takePole);
    return action("Leave it", dismiss);
  }
  look("flagstand");
}
function takePole() {
  s.pole = "held";
  save();
  sound("take");
  dismiss();
  toast("You carry the window pole in both hands. Press G or tap Set down to put it down.");
}

function bricks(at) {
  if (s.bricksOut) return capsule();
  if (!at.torch) {
    toast("It’s pitch dark down here by the chimney. You need a light.");
    return;
  }
  // The hook is in the box with Ruth's letter, so the chimney can't be
  // opened before the player has the clue to which brick it is.
  const hook = s.items.includes("hook");
  if (quick() && hook) return warded("bricks", "The chimney", "The attic", pullBrick);
  learn("bricks");
  const lead = "<p>Lying flat by the chimney, your light picks out letters scratched into seven of the bricks, as if a whole class took turns with a nail.</p>";
  show(
    "Scratched bricks",
    lead +
      (hook
        ? "<p>Soot is packed into every joint, so they all look solid. Mr Olsen’s flue hook will go into a crack, but scraping one out is slow work. Which brick do you try?</p>"
        : "<p>Soot is packed into every joint. You try a few with your fingertips and can’t get hold of one. You’d need something thin with a hook on the end, and a reason to pick one brick over another.</p>") +
      '<div class="brick-wall" role="group" aria-label="Bricks with letters, as they sit in the chimney"></div><output aria-live="polite"></output>',
    hook ? "puzzle bricks" : "puzzle bricks tight",
    "The attic",
  );
  const wall = article.querySelector(".brick-wall");
  const out = article.querySelector("output");
  for (const [row, from, to, x] of brickFace()) {
    const b = c.bricks.find(({ slot }) => slot[0] === row && Math.abs(slot[1] - x) < 0.01);
    const el = document.createElement(b && hook ? "button" : "span");
    el.className = "brick";
    el.style.cssText = "left:" + from * 100 + "%;width:" + (to - from) * 100 + "%;bottom:" + (row / 6) * 100 + "%";
    if (b) {
      el.textContent = b.letter;
      el.setAttribute("aria-label", "Brick marked " + b.letter);
      if (!hook) el.setAttribute("role", "img");
      else {
        const solid = () => {
          el.classList.add("solid");
          el.setAttribute("aria-label", "Brick marked " + b.letter + ", solid");
        };
        if (s.scraped.includes(b.letter)) solid();
        el.onclick = () => {
          if (b.loose) return warded("bricks", "The brick marked " + b.letter, "The attic", pullBrick);
          sound("locked");
          if (s.scraped.includes(b.letter)) return void (out.textContent = "You’ve tried the brick marked " + b.letter + ". It’s solid.");
          s.scraped.push(b.letter);
          out.textContent = "You scrape right round the brick marked " + b.letter + ". It’s mortared solid. " + lose(20);
          solid();
        };
      }
    }
    wall.append(el);
  }
  pin("look:bricks");
  action("Leave them", dismiss);
}
function pullBrick() {
  learn("bricks");
  s.bricksOut = true;
  sound("bricks");
  save();
  show(
    "Behind the bricks",
    "<p>The soot falls away in a line. You set the hook, pull, and the brick slides out into your hand. The two that rested on it follow. Behind them is a hollow in the chimney, and in the hollow a square tin box, painted green, stencilled <b>CLASS OF 1947 · OPEN JUNE 1957</b>.</p>",
    "paper look",
    "The attic",
  );
  action("Look at the box", capsule);
  action("Done", dismiss);
}
function mail() {
  s.bagOpen = true;
  sound("paper");
  learn("carbon");
  const posted = s.delivery === "carbon";
  const copy = '<div class="carbon-sheets"><p>June 14, 1947</p><p>Dear Editor,</p>' +
    '<p>Walter came to my door with your paper this morning. He asked me to look at the photograph. I told him I knew better than to believe it.</p>' +
    '<p>He said, “Then will you tell them?”</p><p>I have been his teacher for three years and I</p></div>' +
    '<p class="pencil">In the margin, ten years later. “I put this away to finish when I had the original pictures. I ought to have looked harder. E.A.”</p>';
  const lead = posted
    ? "The four slides and the dated slip are tucked inside. Miss Avery can finish her letter when she arrives."
    : !s.proved
      ? "An empty envelope. The camera club kept its slides by the piano. You’ll need a dated source before anyone will print a correction."
      : "You can put the four slides and the dated slip here. Miss Avery will have to put her own name to the correction.";
  show("An unfinished letter", copy + "<p>" + lead + "</p>", "paper post", "The satchel   ·   Blue carbon copy");
  if (s.proved) {
    if (s.delivery && !posted) article.insertAdjacentHTML("beforeend", "<p>This will replace your delivery from the capsule.</p>");
    action(posted ? "Take the evidence back" : "Ask Miss Avery to sign", () => {
      s.delivery = posted ? null : "carbon";
      save();
      mail();
    });
    if (posted) {
      if (lesson) article.insertAdjacentHTML("beforeend", "<p>Finish your assignment at the capsule before you wait.</p>");
      else action("Wait by the door", waitForSleigh);
    }
  }
  action("Keep looking", dismiss);
  action("Buckle the satchel", () => {
    s.bagOpen = false;
    sound("lid");
    dismiss();
  });
}

function waitForSleigh() {
  const delivery = s.delivery === "library" ? "Library ticket" : {
    carbon: "Miss Avery’s letter", signed: "Joint account", press: "Gazette", private: "Walter only",
  }[plateEnding(s)];
  const rescue = s.capsuleDown
    ? "The green tin is ready for the sleigh."
    : s.bricksOut
      ? "The capsule is still in the attic. You can show the crew where it is."
      : "You haven’t found the capsule. The class will lose their letters when the school comes down.";
  show(
    "Wait for first light?",
    "<p>You’ll wait here for Miss Avery and Mr Olsen. " + rescue + "</p>" +
      (delivery ? "<p>Delivery · " + delivery + "</p>" : "") +
      (s.items.includes("trophy") ? "<p>You still have the trophy.</p>" : "") +
      (s.items.includes("scorecard") ? "<p>You still have the scorecard.</p>" : "") +
      (s.sealed ? "<p>The scorecard is sealed in the tin until June.</p>" : "") +
      (s.burned ? "<p>The scorecard has been burned.</p>" : ""),
    "paper look",
    "Room 4",
  );
  action("Wait for first light", () => lastCards(() => sunrise(() => finale(endingOf(s)))));
  action("Not yet", dismiss);
}

function capsule() {
  if (!s.capsuleDown && s.rig) return pulley();
  if (!s.capsuleDown) {
    const [weight] = c.load;
    show(
      "The time capsule",
      "<p>A green tin box stencilled <b>CLASS OF 1947 · OPEN JUNE 1957</b> and, smaller, <b>WT. " +
        weight +
        " LB</b>. You drag it out of the hollow and along the planks to the hatch. You could never carry that down a ladder.</p><p>But there’s a block and tackle hanging over the hatch, and a coil of rope beside it.</p>",
      "paper look",
      "The attic",
    );
    action("Rig the block and tackle", pulley);
    return action("Leave it", dismiss);
  }
  if (!s.capsuleOpen) {
    s.capsuleOpen = true;
    sound("open");
    save();
  }
  read("capsule");
  article.insertAdjacentHTML("beforeend", "<p>Camera club · " + photos.next() + "</p>");
  if (s.seen.includes("voucher")) {
    if (s.trophyLeft) action(s.delivery === "library" ? "Withdraw the ticket" : "Send Walter his library ticket", () => {
      s.delivery = s.delivery === "library" ? null : "library";
      sound("paper");
      save();
      capsule();
    });
    else article.insertAdjacentHTML("beforeend", "<p>The ticket needs its last return. Leave the trophy on Walter’s desk.</p>");
  }
  if (s.delivery === "library") article.insertAdjacentHTML("beforeend", "<p>Walter’s ticket is ready. The photographs will stay private.</p>");
  if (s.proved) action(s.delivery ? "Change the address" : "Address the correction", () => photos.address(capsule));
  if (s.items.includes("scorecard") && !s.sealed && s.delivery !== "signed")
    action("Seal the scorecard inside", () => {
      drop("scorecard");
      s.sealed = true;
      save();
      sound("lid");
      toast("You fold the scorecard and lay it on top of the letters.");
      capsule();
    });
  action("Wait for first light", waitForSleigh);
}

function pulley() {
  lower(s, c, { article, show, save, sound, inspect: room.rigView, dismiss, action, lose });
}

// Before a good ending the page gets out of the way and the morning comes up
// in the windows. Any key, or Skip, goes straight to the last page.
function sunrise(then) {
  dialog.close();
  toast("");
  $("#hud").hidden = true;
  const over = $("#vigil");
  over.hidden = false;
  const skip = () => room.skipDawn();
  const key = (e) => {
    if (e.repeat || !["Escape", "Enter", "Space", "KeyE"].includes(e.code)) return;
    e.preventDefault();
    e.stopPropagation();
    skip();
  };
  window.addEventListener("keydown", key, true);
  $("#skip").onclick = skip;
  $("#skip").focus({ preventScroll: true });
  room.watchDawn(
    (minute) => ($("#vigil b").textContent = timeText(minute)),
    () => {
      window.removeEventListener("keydown", key, true);
      over.hidden = true;
      then();
    },
  );
}

// ---- Interactions --------------------------------------------------------
function region(p) {
  // The baked building has a few things painted onto its walls.
  if (p.x > 3.82 && Math.abs(p.z + 3.28) < 0.14 && p.y > 0.3 && p.y < 2.4) return "hooks";
  if (p.x > 3.9 && p.y > 0.95 && p.y < 3.0 && [-2.3, 0, 2.3].some((z) => Math.abs(p.z - z) < 0.6)) return "window";
  if (p.x > 3.9 && Math.abs(p.z - 1.15) < 0.3 && Math.abs(p.y - 1.75) < 0.35) return "rules";
  if (p.x > 3.9 && Math.abs(p.z + 1.15) < 0.27 && Math.abs(p.y - 1.75) < 0.27) return "times";
  if (p.z < -3.4 && p.y > 2.45 && p.y < 2.75 && Math.abs(p.x) < 2.7) return "alphabet";
  if (p.z > 3.4 && p.x > 2.2 && p.x < 3.4 && p.y < 2.3) return "door";
  return null;
}
function desk(k) {
  const id = c.contents[k];
  if (s.trophyLeft && k === c.deskOf(1)) return property().cup();
  if (!s.lids.includes(k)) {
    s.lids.push(k);
    sound("lid");
    save();
    toast("Desk " + deskLabel(k) + " · the lid creaks up.");
    return;
  }
  const closeLid = () => {
    s.lids = s.lids.filter((d) => d !== k);
    sound("slam");
    save();
    dismiss();
  };
  if (id === "postcard") {
    if (!s.items.includes("postcard")) {
      take("postcard", true);
      toast("You take the postcard.");
    }
    return read("postcard", ["Close the lid", closeLid]);
  }
  if (id === "lemon") {
    if (!s.items.includes("lemon")) {
      take("lemon", true);
      toast("You take the blank sheet.");
    }
    refresh();
    learn("lemon");
    show(...docs.lemon);
    pin("lemon");
    return action("Close the lid", closeLid);
  }
  screen("desk-" + k, () => keepsakeDesk(k, id, closeLid));
}
function keepsakeDesk(k, id, closeLid) {
  const hollow = k === c.falseBottom && !s.items.includes("list");
  learn("desk-" + k);
  show(...keepsake(id, k, hollow));
  pin("desk-" + k);
  photos.desk(k);
  if (k === c.deskOf(1)) {
    if (s.trophyLeft) article.insertAdjacentHTML("beforeend", "<p>The county trophy stands on the lid, where Walter will see it.</p>");
    else if (s.items.includes("trophy"))
      action("Leave the trophy on Walter’s desk", () => {
        drop("trophy");
        s.trophyLeft = true;
        s.lids = s.lids.filter(d => d !== k);
        save();
        sound("take");
        toast("You set the trophy on Walter’s desk.");
        dismiss();
      });
  }
  if (hollow)
    action("Pry up the floor of the desk", () => {
      take("list", true);
      sound("board");
      secret("list");
      read("list");
    });
  action("Close the lid", closeLid);
  action("Leave it open", dismiss);
}
function inspectSlate(lit) {
  if (lit && !s.seen.includes("ghost")) {
    learn("ghost");
    secret("ghost");
  }
  learn("board");
  refresh();
  sound("chalk");
  show(...docs.board);
  pin("board");
  if (!s.seen.includes("ghost") && s.items.includes("torch")) {
    action("Angle the flashlight across the slate", () => {
      room.setTorch(true);
      inspectSlate(true);
    });
  }
  action("Step back", dismiss);
}
function interact(name, p, at) {
  if (name.startsWith("shade-")) {
    const i = Number(name.slice(6));
    s.shades[i] = !s.shades[i];
    if (i === 2) {
      s.projection = s.shades[2] && s.seen.includes("developed") ? (s.items.includes("photo") ? 4 : 0) : null;
      if (s.shades[2]) toast(s.projection === null ? "The back shade doubles as a screen. The viewer is on the piano." : "Select the image to change slides. Pull the ring to raise the shade.");
    }
    sound("shade");
    save();
    return;
  }
  if (name === "projection" && s.projection !== null) {
    const total = s.items.includes("photo") ? 5 : 4;
    s.projection = (s.projection + 1) % total;
    sound("project");
    save();
    const captions = ["A silver cup.", "The open satchel.", "Two handles.", "A ring in the dust.", "Friends whatever happens.  ·  R. L. and W. P."];
    toast((s.projection + 1) + " of " + total + "   ·   " + captions[s.projection]);
    return;
  }
  if (name.startsWith("painting-")) return pictureDialog(Number(name.slice(9)), s, { show, action, sound, save, dismiss });
  if (name.startsWith("lid-") || name.startsWith("desk-")) return desk(Number(name.split("-")[1]));
  if (name.startsWith("radiator-")) {
    if (s.items.includes("lemon") && !s.inked) {
      s.inked = true;
      sound("warm");
      save();
      show(
        "Warming the paper",
        "<p>You hold the blank sheet against the hot iron. A smell of toasted lemon rises, and faint brown letters begin to appear, as if somebody were writing them while you watch.</p>",
        "paper look",
        "Room 4",
      );
      return action("Read it", () => read("lemon"));
    }
    return look("radiator");
  }
  if (name.startsWith("drawer-")) return drawer(Number(name.slice(7)));
  switch (name) {
    case "papers":
      return read("letter");
    case "roll-book":
      return screen("register", () => read("register"));
    case "chalkboard":
      return inspectSlate(at?.torch && at.z < 1.2);
    case "map-case":
      if (!s.map) {
        s.map = true;
        sound("drawer");
        save();
        toast("You pull the ring. The map rolls down over the board.");
        return;
      }
      return screen("map", () => read("map"));
    case "map":
      return screen("map", () => read("map"));
    case "globe":
    case "globe-top":
    case "globe-card":
      return globe();
    case "cart":
      if (!s.bookcaseOpen) return shelving("cart");
      if (s.cartMoved) return look("cart");
      show("The RETURNS cart", "<p>With four books off the cart you can push it with one hand. Beneath the casters you notice a square seam in the platform.</p>", "paper look");
      return action("Roll it aside", () => {
        s.cartMoved = true;
        save();
        sound("bookcase");
        show("Under the cart", "<p>The cart rumbles along the platform on its casters. Where it stood, a square trapdoor is cut into the boards, held shut with a heavy padlock.</p>", "paper look");
        action("Done", dismiss);
      });
    case "bookcase":
      if (s.bookcaseOpen) {
        show("The bookcase door", "<p>The bookcase stands open on its hinges, a doorway into a little library. There’s a brass plate on the edge of the case.</p><p>“M. Olsen built this, 1938. It opens for anybody who puts the books back.”</p>", "paper look");
        return action("Done", dismiss);
      }
      return shelving("bookcase");
    case "satchel":
      if (!s.bagOpen) {
        s.bagOpen = true;
        sound("lid");
        save();
        toast("An old carbon copy. Look inside the satchel to read it.");
        return;
      }
      return mail();
    case "door":
    case "coathooks":
      return look(name, () => action("Inspect the satchel", mail));
    case "coat":
      if (!s.items.includes("torch")) {
        show(
          "Miss Avery’s coat",
          "<p>A heavy wool coat that smells of chalk and peppermints. In the breast pocket is her flashlight, a stubby black one with a good bright bulb.</p><p class=\"aside\">Turn it on and off with <kbd>F</kbd> or the light button.</p>",
          "paper look",
          "By the door",
        );
        action("Take the flashlight", () => {
          take("torch", true);
          room.hasTorch(true);
          dismiss();
          room.setTorch(true);
          toast("Flashlight on. Press F or tap the light to switch it off.");
        });
        return action("Leave it in the pocket", dismiss);
      }
      show("Miss Avery’s coat", "<p>The pockets are empty now, apart from a peppermint wrapped in waxed paper.</p>", "paper look", "By the door");
      return action("Done", dismiss);
    case "teacher-desk":
    case "teacher-drawer":
      if (!s.drawerOpen) {
        s.drawerOpen = true;
        sound("drawer");
        save();
      }
      learn("teacher-drawer");
      show(...looks(c, s).drawer, "paper look", "The teacher’s desk");
      pin("look:drawer");
      photos.slip("teacher-drawer");
      return action("Close the drawer", () => {
        s.drawerOpen = false;
        sound("slam");
        save();
        dismiss();
      });
    case "bulb":
      s.bulb = s.bulb ? 0 : 1;
      sound("click");
      save();
      return;
    case "lamp":
      s.lamp = s.lamp ? 0 : 1;
      sound("click");
      save();
      return;
    case "bell":
      room.ringBell();
      sound("bell", 3);
      if (!s.seen.includes("bell")) {
        learn("bell");
        toast("The hand bell rings through the empty school.");
      }
      return;
    case "flag":
      return flag();
    case "pole":
      // The pole where it was set down: pick it back up.
      if (s.pole && typeof s.pole === "object") {
        s.pole = "held";
        save();
        sound("take");
        toast("You pick up the window pole.");
        return;
      }
      return look("pole");
    case "trophy":
      return property().cup();
    case "viewer":
      return photos.viewer();
    case "piano":
      return piano();
    case "clock":
    case "photo-secret":
      if (at.eye < 2.2) return look("clockLow");
      if (!s.clockOpen) {
        s.clockOpen = true;
        sound("lid");
        save();
      }
      show(...[looks(c, s).clock[0], looks(c, s).clock[1], "paper look", "Over the board"]);
      if (!s.items.includes("photo"))
        action("Take the photograph", () => {
          take("photo", true);
          secret("photo");
          read("photo");
        });
      return action("Done", dismiss);
    case "platform":
      if (s.cartMoved && p.x > -2.6 && p.x < -1.79 && p.z > -3.48 && p.z < -2.67) return interact("trapdoor", p, at);
      return look("platform");
    case "trapdoor":
    case "padlock":
      if (!s.cartMoved) return interact("cart", p, at);
      if (s.trapOpen) return look("trapdoor");
      return padlock();
    case "bench":
      return bench();
    case "records":
      return records();
    case "boiler":
      return boiler();
    case "gramophone":
      return gramophone();
    case "hatch":
      return hatch(at);
    case "attic-rafters":
      return look("attic");
    case "chimney-attic":
    case "bricks-loose":
      if (at.posture !== "crawl" && !s.bricksOut) return look("chimney-attic");
      return bricks(at);
    case "capsule":
      return capsule();
    case "tackle":
      if (s.bricksOut && !s.capsuleDown) return pulley();
      show("A block and tackle", "<p>Two pulley blocks on a beam over the hatch, and a coil of rope. Mr Olsen used it to haul the Christmas tree up here every January.</p>", "paper look", "The attic");
      return action("Done", dismiss);
    case "initials":
      if (!at.torch) return look("attic");
      if (!s.seen.includes("initials")) {
        learn("initials");
        secret("initials");
      }
      show("Carved in the collar tie", "<p>Your light catches letters cut deep into the beam with a pocketknife: <b>R.L. + W.P. 1947</b>. Under them, smaller: <i>best spellers in the county</i>.</p>", "paper look", "The attic");
      pin("look:initials");
      return action("Done", dismiss);
    case "catalogue":
      return catalogueDialog();
    case "floorboard":
    case "key":
      if (!at.torch) {
        toast("It’s pitch dark under here. You need a light.");
        return;
      }
      if (!s.boardUp) {
        s.boardUp = true;
        sound("board");
        save();
      }
      if (s.items.includes("key")) {
        show("The loose board", "<p>Just dust under the board now.</p>", "paper look", "The crawlspace");
        return action("Done", dismiss);
      }
      refresh();
      show(...docs.key);
      return action("Take the key", () => {
        take("key");
        dismiss();
      });
    case "trunk":
    case "trunk-lid":
    case "diary":
      if (!s.trunkOpen) {
        if (!s.items.includes("key")) {
          sound("locked");
          show("A trunk marked R. L.", "<p>A small tin trunk with the initials <b>R. L.</b> stencilled on the lid. It’s locked, with a keyhole no bigger than your little fingernail.</p>", "paper look", "The loft");
          return action("Done", dismiss);
        }
        return warded("trunk", "A trunk marked R. L.", "The loft", () => {
          s.trunkOpen = true;
          sound("open");
          save();
          show("A trunk marked R. L.", "<p>The little brass key turns stiffly. Inside, on top of a folded scarf, is a diary with a cracked red cover.</p>", "paper look", "The loft");
          action("Read the diary", diary);
          action("Look inside the trunk", dismiss);
        });
      }
      if (s.items.includes("diary") && name !== "diary") {
        show("The folded scarf", "<p>One row of fringe has come apart. A single strand of red wool is missing, just the length of the loop on your key.</p><p>Ruth left a way back to her story.</p>", "paper look", "The loft");
        action("Read the diary again", diary);
        return action("Leave the scarf", dismiss);
      }
      return diary();
    default: {
      const r = name === "building" || name === "nook" ? region(p) : null;
      if (r) return look(r);
      if (looks(c, s)[name]) return look(name);
      if (name.startsWith("radiator")) return look("radiator");
      if (name === "window") return look("window");
    }
  }
}
function diary() {
  const first = !s.seen.includes("diary");
  take("diary", true);
  read("diary", [
    "Close the diary",
    () => {
      dismiss();
      if (first) toast("Ruth left a letter with the cup, under Miss Avery’s platform.");
    },
  ]);
}

// ---- Journal, hints, pause ----------------------------------------------
const hintBudget = 6;
// The main trail, with the assignment shown at the corresponding locks.
function steps() {
  const rows = trail(c, s);
  if (!lesson) return rows;
  const where = {
    globe: "Examine the globe in the corner",
    bookcase: "Examine the bookcase, or the RETURNS cart on the platform",
    trunk: "Climb to the loft and examine the trunk while you carry the brass key",
    padlock: "Examine the padlock on the trapdoor in the platform",
    records: "With your light on, examine the records shelving in the boiler room",
    bricks: "With your light on, crawl to the chimney in the attic and examine the bricks",
  };
  return rows.map((row) => {
    const lock = row[0];
    if (!LOCKS.includes(lock)) return row;
    if (quick() && lock !== "trunk") return [lock, row[1], row[2], where[lock] + ".", where[lock] + ", then answer the question card."];
    return [...row.slice(0, 4), row[4] + " Then answer the question card."];
  });
}
function hints() {
  const trails = [
    ["Hint for the time capsule", steps()],
    ["Hint for the photographs", photoTrail(c, s)],
  ];
  const all = trails.flatMap(([, rows]) => rows);
  const left = hintBudget - s.hintLog.length;
  show(
    "Hints",
    '<p class="mission">' +
      (left ? left + " of " + hintBudget + " hints left" : "No hints left") +
      "</p><p>A hint points you at your next step on either trail. Use more than one on the same step and each is more specific. You can’t get them back.</p>" +
      (s.hintLog.length
        ? "<h3>Hints you’ve used</h3>" +
          s.hintLog
            .map((id, i) => {
              const row = all.find(([key]) => key === id);
              if (!row) return "";
              const tier = s.hintLog.slice(0, i).filter((k) => k === id).length;
              return '<p class="used">' + row[2 + Math.min(tier, 2)] + "</p>";
            })
            .join("")
        : ""),
    "journal",
    "Optional help",
  );
  for (const [label, rows] of trails) {
    const next = rows.find(([, done]) => !done);
    const use = action(next ? label : label.replace("Hint for the", "No more hints for the"), () => {
      const [step, , ...tiers] = next;
      const used = s.hintLog.filter((id) => id === step).length;
      s.hintLog.push(step);
      s.hints = s.hintLog.length;
      save();
      show("Hint " + s.hintLog.length + " of " + hintBudget, "<p>" + tiers[Math.min(used, 2)] + "</p>", "journal", "Optional help");
      action("Back to journal", journal);
      action("Close", dismiss);
    });
    use.disabled = !left || !next;
  }
  action("Back", journal);
}
function reread(key) {
  show(...entry(key));
  pin(key);
  action("Back to journal", journal);
}
function journal() {
  refresh();
  show(
    "Notebook",
    '<p class="mission">Find the Class of ’47’s time capsule before the wreckers come at dawn.</p><h3>In your bag</h3><p class="items">' +
      (s.items.map((id) => itemNames[id]).join(" · ") || "Empty") +
      "</p><h3>Notes</h3>",
    "journal notes",
    "Thursday &nbsp;•&nbsp; 14 February 1957",
  );
  article.insertAdjacentHTML("beforeend", '<p class="aside">Camera club · ' + photos.next() + '</p>');
  if (s.seen.includes("developed")) action("The missing frames", photos.file).className = "entry";
  if (s.items.includes("trophy")) action("Examine the county cup", () => property(journal).cup()).className = "entry";
  if (s.seen.includes("stamp")) {
    const lead = s.seen.includes("voucher") ? "Ticket found · Return the cup to Walter’s desk and address the ticket at the capsule." : "Check the library file under Walter’s surname.";
    article.insertAdjacentHTML("beforeend", "<p class='aside'>Cup · " + loan(c).code + " · " + lead + "</p>");
  }
  if (pictures[s.picture]) action(pictures[s.picture].title, () => pictureDialog(s.picture, s, { show, action, sound, save, dismiss }, false, true)).className = "entry";
  const kept = s.notebook.filter((key) => entry(key));
  if (!kept.length) article.insertAdjacentHTML("beforeend", "<p>Nothing noted yet. Choose “Add to notebook” on anything you read or examine.</p>");
  for (const key of kept) action(entry(key)[0], () => reread(key)).className = "entry";
  article.insertAdjacentHTML(
    "beforeend",
    '<h3><label for="jot">Your own notes</label></h3><textarea id="jot" rows="5" placeholder="Seats, numbers, hunches…"></textarea>',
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
      "<h3>Assignment cards</h3><p>" +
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
      (found.length ? ": " + found.map(([, label]) => label.toLowerCase()).join(", ") + "." : ". There’s more to discover around the school.") +
      "</p>",
  );
  article.append(document.createElement("hr"));
  action("Hints · " + (hintBudget - s.hintLog.length) + " left", hints);
  action("Class album", () => yearbook(journal));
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
        ? "At each lock, chalk the number beside the right answer to open it."
        : "Solve each lock, then chalk the number beside the right answer on your question card. You need both.") +
      " Questions can also appear when you inspect ordinary things. A wrong answer brings dawn closer.</p>";
  }
  return guide;
}
function controls(back) {
  show("How to play", "", "howto", "The Last Lesson");
  article.append(howto());
  if (back === pause) dialog.classList.add("paused");
  action(back ? "Back" : "Got it", back || dismiss);
}
function pause() {
  show(
    "Paused",
    "<p>The clock stops while you’re here and while you read. It runs while you work on a puzzle. It is " + timeText(minutes()) + (s.limit ? ", and dawn comes at 7:00." : ". There’s no deadline tonight.") + " Progress is saved on this device.</p>",
    "journal paused",
    "The Last Lesson",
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
    show("Start a new night?", "<p>This starts again with a different seating plan, a different postcard and different books.</p>", "journal paused");
    action("Start over", () => begin(newGame()));
    action("Cancel", pause);
  });
  // Resume and the rest stay above the settings, in sight on a short screen.
  article.append(hands.report(), picture, lookSetting(() => sound("click")), voice.setting(() => sound("click")));
  paint();
  if (!document.querySelector("#room-assets")) article.insertAdjacentHTML("beforeend", '<a href="index.html">Room menu</a>');
}

// ---- The night -----------------------------------------------------------
// Seven in the evening until seven at dawn (case.js START and NIGHT), told
// over the length the menu or the teacher chose.
const paces = [30, 45, 60, 0];
let pace = 45;
try {
  const v = localStorage.getItem("last-lesson-pace");
  if (v !== null && paces.includes(Number(v))) pace = Number(v);
} catch {}
function minutes() {
  if (!s) return 0;
  const span = (s.limit || 2400) / NIGHT;
  return Math.min(s.limit ? NIGHT : NIGHT - 1, s.elapsed / span);
}
function timeText(m) {
  const total = START + Math.floor(m);
  const h = Math.floor(total / 60) % 24,
    mm = total % 60;
  return (h % 12 || 12) + ":" + String(mm).padStart(2, "0") + (h >= 12 ? " pm" : " am");
}
const warnings = [
  [300, "Midnight. The radiators knock and settle."],
  [600, "Five o’clock. Two hours until first light."],
  [660, "Six o’clock. Far off, an engine labours up the hill road."],
  [705, "Headlights sweep across the ceiling. Someone is coming."],
];
let lastHour = -1;
function tick() {
  if (!s || finish || s.done) return;
  const m = minutes();
  const left = Math.max(0, NIGHT - m);
  const until = left >= 60 ? Math.floor(left / 60) + " h " + Math.floor(left % 60) + " min" : Math.ceil(left) + " min";
  $("#dawn b").textContent = timeText(m);
  $("#dawn span").textContent = s.limit ? until + " until dawn" : "no deadline";
  $("#running").textContent = timeText(m) + (s.limit ? " · " + until + " until dawn" : "");
  $("#dawn").classList.toggle("late", !!s.limit && m >= 600);
  $("#dawn").classList.toggle("last", !!s.limit && m >= 690);
  const hour = Math.floor((START + m) / 60);
  if (lastHour >= 0 && hour > lastHour && (!dialog.open || ticking())) sound("hour", Math.min(3, (hour % 12) || 12));
  lastHour = hour;
  if (!s.limit) return;
  for (const [at, text] of warnings)
    if (m >= at && m < at + 15 && !s.warned.includes(at)) {
      s.warned.push(at);
      toast(text);
      save();
    }
  if (m >= NIGHT && (!dialog.open || ticking())) dawn();
}
const ticking = () => dialog.open && dialog.classList.contains("ticking");
setInterval(tick, 250);
function summary() {
  const found = secretsList.filter(([key]) => s.seen.includes("secret:" + key)).length;
  return (
    clockAfterword(s) +
    '<p class="summary">' +
    timeText(minutes()) +
    " &nbsp;·&nbsp; " +
    s.hints +
    (s.hints === 1 ? " hint" : " hints") +
    " &nbsp;·&nbsp; " +
    s.misses +
    (s.misses === 1 ? " wrong guess" : " wrong guesses") +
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
function dawn() {
  if (s.capsuleDown || (!lesson && plateEnding(s) === "carbon")) return finale(endingOf(s));
  s.done = true;
  s.over = "dawn";
  save();
  finish = true;
  $("#hud").hidden = true;
  sound("end");
  album("dawn", s.picture);
  show(
    "First light",
    "<p>A shovel scrapes the sill. Miss Avery gets through the gap first. “Are you all right? We tried twice last night. We couldn’t get past the bend.”</p>" +
      "<p>Mr Olsen hands you a cup of coffee. Behind him, a young man in work boots has pulled his uncle’s wrecking truck across the gate. Miss Avery remembers him first. “Walter Pruitt?”</p>" +
      (s.bricksOut
        ? "<p>You tell him about the tin in the attic. He goes up for it himself, with one of the crew holding the ladder. While you finish your coffee, sixteen letters come down the ladder.</p>"
        : "<p>“Do you remember where your class hid that tin?” she asks. Walter shakes his head. In June, at the new school, he can still recite the first three lines of his letter.</p>") +
      (s.proved ? "<p>The contact strip, at least, is safe inside your notebook.</p>" : "") +
      afterword(s) +
      summary() +
      scoreCard("First Light") +
      lessonReport(),
    "journal ending",
    "Friday &nbsp;•&nbsp; 15 February 1957",
  );
  replay();
}
function yearbook(back) {
  show("The class album", albumPage(album()), "journal yearbook", "Pine Hollow  ·  Across your nights");
  action("Back", back);
}
function replay() {
  const seed = s.seed;
  const outside = action("Step into the snow", async () => {
    const controls = article.querySelectorAll("button");
    controls.forEach(el => el.disabled = true);
    outside.textContent = "Opening the school door…";
    try {
      hands.stow();
      await room.stepOutside(() => {
        hands.stow(false);
        dialog.showModal();
        outside.focus({preventScroll:true});
      });
    } catch (error) {
      console.error(error);
      outside.insertAdjacentHTML("afterend", "<p>The yard could not load. Your ending is safe. Try the door again.</p>");
    } finally {
      controls.forEach(el => el.disabled = false);
      outside.textContent = "Step into the snow";
    }
  });
  outside.className = "step-out";
  // Only free play can revisit a decision. No timer or teacher penalty
  // gets rolled back. Choosing a new night still randomises the case.
  if (!lesson && (s.capsuleOpen || s.over === "carbon") && (!s.limit || s.elapsed < s.limit)) {
    action(s.capsuleOpen ? "Revisit the open capsule" : "Return to the satchel", () => {
      s.done = false;
      delete s.over;
      begin(s);
      if (s.capsuleOpen) capsule();
      else mail();
    });
  }
  action("Try this night again", () => begin(newGame(seed)));
  action("New night", () => begin(newGame()));
  const details = document.createElement("details");
  details.className = "yearbook";
  const heading = document.createElement("summary");
  heading.textContent = "The class album";
  details.append(heading);
  // Render the collection on demand, including in offline builds.
  details.ontoggle = () => {
    if (details.open && details.children.length === 1) {
      details.insertAdjacentHTML("beforeend", albumPage(album()).replaceAll("assets/lesson/farewell.webp", asset("assets/lesson/farewell.webp")));
    }
  };
  article.append(details);
  if (!document.querySelector("#room-assets")) article.insertAdjacentHTML("beforeend", '<a href="index.html">Room menu</a>');
}
function finale(kind) {
  s.done = true;
  s.over = kind;
  save();
  finish = true;
  $("#hud").hidden = true;
  sound("end");
  const [city, country] = c.place;
  const arrive = kind === "carbon"
    ? "<p>At first light the shovel comes through the drift. Miss Avery calls your name through the gap. “Thank goodness,” she says when you answer. You hand her the satchel. Behind her, the driver of the wrecking truck takes off his cap.</p><p>“Morning, Miss Avery. It’s me, Walter.”</p>"
    : "<p>Sleigh bells in the yard. Miss Avery comes in stamping snow off her boots, Mr Olsen behind her with a shovel. “There you are! We tried twice to get back up the hill.” She takes your cold hands in hers. A truck pulls up behind them, O. PRUITT & NEPHEW painted on the door. The nephew climbs down from the cab, a tall young man with a tired, friendly face.</p><p>Miss Avery stops in the doorway. “Walter Pruitt?”</p><p>“Morning, Miss Avery.” He looks at the green tin box on the floor, then at you. “Is that what I think it is?”</p>";
  const text = correctionText(kind, s, c) || {
    library:
      "<p>“Almost,” you say. “There’s one thing left to return.”</p><p>Walter takes the ticket from the cup on his desk. He counts the September stamps with one calloused thumb.</p><p>“You kept renewing it?”</p><p>“I thought you might come in,” Miss Avery says.</p><p>He asks his uncle to start with the fence. Then he sits down on the library steps and finishes the last chapter of <i>" +
      esc(c.library[c.walter[0]][1]) +
      "</i>. He still remembers which page he was on.</p><p>On Monday, the first borrower at the new school is a man in work boots. The second is his kid sister, who wants to know what took him so long.</p>" +
      (s.burned ? "<p>The old result still stands. Nobody signs the correction.</p>" : s.sealed ? "<p>In June the class will find the scorecard together.</p>" : ""),
    friends:
      "<p>Before anyone can answer, he sees the silver cup standing on his old desk. He picks it up and turns it over in his hands for a long time.</p><p>" + (s.sealed ? "You tell him the scorecard is sealed inside for June" : "You give him the scorecard") + ", and hand him the photograph from behind the clock: <i>Friends whatever happens.</i></p><p>Walter laughs, and his eyes are wet. “She always mixed that word up. I knew it the minute she said it. I’d have told the judge, but she looked so happy.” He tucks the photo inside his coat. “" +
      esc(city) +
      ", you said? Then I’ve got a letter to write.”</p><p>The wreckers wait an extra hour that morning, while their driver carries a time capsule out to a sleigh as carefully as if it were made of glass.</p>",
    truth:
      "<p>You hand him the scorecard. He reads it twice, slowly.</p><p>“Ten years,” he says. “Ten years everybody thought I took that cup.” Then, more quietly: “She was twelve. She should have told someone. So should I.”</p><p>In June, at the new school, the Class of ’47 opens its capsule, and Walter Pruitt reads the scorecard out loud. Nobody laughs. Then everybody claps, and a letter goes to " +
      esc(country) +
      " the very next week.</p>",
    sealed:
      "<p>Walter carries the capsule out to the sleigh himself. He never asks what’s inside, and you don’t tell him.</p><p>In June, at the new school, the Class of ’47 opens it together. On top of the letters is a folded scorecard. Walter reads it, sits down on the grass, and doesn’t say anything for a while. Then he asks Miss Avery for Ruth’s address.</p>",
    ashes:
      "<p>Walter shakes your hand and carries the capsule out to the sleigh. In June the class opens it together, and it’s a happy afternoon, full of old jokes and older photographs.</p><p>But the honour roll still has a scraped-out space for 1947, and Walter never finds out why. Some secrets stay kept. They just don’t get any lighter.</p>",
    dark:
      "<p>Walter carries the capsule out to the sleigh and grins like a boy. The class will have their June after all.</p><p>At eight o’clock the wrecking ball swings. Somewhere under the bricks of the boiler room, in a box marked " +
      roman(1947) +
      ", is the one piece of paper that would have set things right. Walter never learns what really happened in 1947.</p>",
  }[kind];
  const index = endings.findIndex(([k]) => k === kind);
  const found = album(kind, s.picture).outcomes;
  show(
    endings[index][1],
    arrive +
      text +
      (s.pailOpen ? "<p>You give Walter the blue dinner pail last. He lifts the lid and looks at the top card for a long while. “I wrote these for Ruth,” he says. “I wanted one of us to win.”</p>" : "") +
      '<p class="next">Ending ' +
      (index + 1) +
      " of " +
      endings.length +
      " &nbsp;·&nbsp; " +
      found.size +
      " found so far. Choices you made tonight decide which one you get.</p>" +
      afterword(s) +
      summary() +
      scoreCard(endings[index][1]) +
      lessonReport(),
    "journal ending",
    "Friday &nbsp;•&nbsp; 15 February 1957",
  );
  replay();
}
function begin(state) {
  finish = false;
  if (dialog.open) dialog.close();
  toast("");
  s = state;
  c = makeCase(s.seed);
  // A night saved before the flue hook was in Ruth's box still has it.
  if (s.boxOpen && !s.bricksOut && !s.items.includes("hook")) s.items.push("hook");
  if (s.trophyLeft) s.lids = s.lids.filter(k => k !== c.deskOf(1));
  photos = investigation(s, c, { show, action, dismiss, save, sound, learn, article, toast, lose });
  if (lesson && !s.quiz) s.quiz = newQuiz(s.seed, lesson, FINAL);
  refresh();
  // A lesson sets its own length; otherwise the night is as long as the menu says.
  if (!s.elapsed && !s.seen.length) s.limit = (lesson ? lesson.minutes : pace) * 60;
  lastHour = -1;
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
      "The last lesson",
      "<p>You’re seventeen, and Miss Avery is paying you three dollars to help pack up Room 4. After the farewell supper she rode down the hill to fetch Mr Olsen and his sleigh for the boxes. Twenty minutes, she said.</p><p>Then the wind turned. The telephone in the hall rang once before the line went dead. “The road’s gone,” she said. “You’ve got heat till morning and half a ham. Stay in and stay warm. We’ll come for you at first light.” Now the door opens an inch against the drift.</p><p>At seven tomorrow the wreckers start. Somewhere in these rooms are sixteen letters that were meant to be opened in June.</p><p>Miss Avery’s supper notes are still on her desk. On the piano, a single slide glows in the viewer.</p>",
      "paper look",
      "7:00 pm &nbsp;•&nbsp; Thursday 14 February 1957",
    );
    action("Begin", dismiss);
  }
}
// The wall map: whole at first, then closer round the place you press.
article.addEventListener("click", (e) => {
  const button = article.querySelector(".closer button");
  const view = article.querySelector(".map-view");
  if (!view || !(e.target === button || view.contains(e.target))) return;
  const near = view.querySelector("img").getBoundingClientRect();
  const x = e.target === button ? 0.5 : (e.clientX - near.left) / near.width;
  const y = e.target === button ? 0.4 : (e.clientY - near.top) / near.height;
  const close = view.classList.toggle("near");
  button.setAttribute("aria-pressed", String(close));
  button.textContent = close ? "See the whole map" : "Look closer";
  view.scrollLeft = x * view.scrollWidth - view.clientWidth / 2;
  view.scrollTop = y * view.scrollHeight - view.clientHeight / 2;
});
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
const newLabel = lesson ? "Begin the lesson" : "Enter Room 4";
const startLabel = resume ? "Continue" : atEnding ? "Read the ending" : newLabel;
function startGame() {
  if (!ready) return openBrief();
  closeBrief(false);
  if (atEnding) {
    atEnding = false;
    begin(saved);
    return saved.over === "dawn" ? dawn() : finale(saved.over);
  }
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
    status.textContent = "Loading Room 4… " + (loaded / 1048576).toFixed(1) + " MB";
    return;
  }
  const done = Math.round((loaded / total) * 90);
  meter.style.setProperty("--done", done + "%");
  meter.setAttribute("aria-valuenow", String(done));
  status.textContent =
    loaded < total
      ? "Loading Room 4… " + (loaded / 1048576).toFixed(1) + " of " + (total / 1048576).toFixed(1) + " MB"
      : "Setting out the desks…";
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
  freshButton.textContent = "New night";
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
  const progress = album();
  if (progress.outcomes.size) $("#roll").textContent = progress.outcomes.size + " of " + endings.length + " endings  ·  " + progress.drawings.size + " of " + pictures.length + " drawings saved";
  const picker = $("#pace");
  for (const m of paces) {
    const b = document.createElement("button");
    b.textContent = m ? m + " min" : "No clock";
    b.setAttribute("aria-pressed", String(m === pace));
    b.onclick = () => {
      pace = m;
      try {
        localStorage.setItem("last-lesson-pace", String(pace));
      } catch {}
      for (const other of picker.querySelectorAll("button")) other.setAttribute("aria-pressed", String(other === b));
    };
    picker.append(b);
  }
  picker.parentElement.hidden = !!resume || !!lesson;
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
      " minutes until dawn";
    picker.parentElement.after(note);
  }
}
async function load() {
  try {
    room = await createView({
      progress,
      interact,
      sound,
      toast,
      pause,
      journal,
      save,
      minutes,
      onClimbChange: (words) => {
        $("#prompt").textContent = words ? words : "";
        $("#prompt").hidden = !words;
        $("#climb").hidden = !words;
        $("#climb").setAttribute("aria-label", words || "Climb");
      },
    });
    hands = await carry({
      view: room, model: room.model, file: Things.FILE, ...Things, ...Things.puzzle({ sound, toast, read }), save, sound, toast, voice,
      busy: () => (s.pole === "held" ? "Your hands are full. Set down the window pole first." : ""),
    });
    room.extend(hands);
    window.lesson = { room, state: () => s, case: () => c, interact, begin, hands };
    ready = true;
    meter.classList.remove("busy");
    meter.style.setProperty("--done", "100%");
    meter.setAttribute("aria-valuenow", "100");
    status.textContent = "The school is ready.";
    go.disabled = false;
    if (!brief.hidden) go.focus({ preventScroll: true });
  } catch (error) {
    console.error(error);
    failed = true;
    $("#fresh")?.remove();
    const message = loadMessage(error, "The school couldn’t load. Use a browser with WebGL and make sure all the game files are available.");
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
