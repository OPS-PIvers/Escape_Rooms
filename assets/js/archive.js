import { lookSetting } from "./kit/look.js";
import { readAloud, textOf } from "./kit/readAloud.js";
import { explain } from "./kit/explain.js";
import { loadMessage } from "./kit/steady.js";
import { scoreCode, scorePanel } from "./kit/scoreCode.js";
import { createView } from "./archiveView.js";
import { carry } from "./kit/things.js";
import { FILE, balance, dress, fixtures, list, trueWeight } from "./archiveThings.js";
import {
  newGame,
  readGame,
  saveGame,
  makeCase,
  lights,
  hourText,
  compass,
  tenders,
  lensNames,
  onStation,
  cities,
  aheadText,
  spots,
  staff,
  traits,
  crewSize,
  talliesPerCase,
  readRoll,
  saveRoll,
  useGameKey,
} from "./archiveCase.js";
import { mechanisms } from "./archivePuzzles.js";
import { sound, toggleSound, startSound, speak, hush } from "./archiveSound.js";
import { said } from "./archiveVoice.js";
import { decoys, sights } from "./archiveLooks.js";
import {
  findLesson,
  canStrike,
  lessonKey,
  locks,
  lockNames,
  newQuiz,
  view,
  reveal,
  answer,
  strike,
  outstanding,
  report,
  readDelay,
  clearOthers,
} from "./archiveQuiz.js";

const $ = (s) => document.querySelector(s);
const dialog = $("dialog"),
  article = $("article");
const enter = $("#enter");
const anchor =
  '<svg viewBox="0 0 40 42" aria-hidden="true"><circle cx="20" cy="7" r="4"/><path d="M20 11v27m-9-24h18M4 25q2 9 16 13 14-4 16-13M2 30l2-6 6 4m20 0 6-4 2 6"/></svg>';
const itemNames = {
  winder: "Clock winder",
  grille: "Brass grille",
  "office-key": "Small latchkey",
  "gate-key": "Sterling key",
  register: "Crew register",
};
// The night crew of the Argosy. Each case hides some of their dock tallies.
const crew = [
  [
    "Tom Keating",
    "Stevedore",
    "Forty years on the West India quays. The company wrote to his wife that he went down off Ushant. He read the letter himself, at his own kitchen table.",
  ],
  [
    "Walter Hobbs",
    "Winchman",
    "Ran the forward winch the night she ‘sailed’. Swears the Argosy never cleared the basin. “I’d have felt it in the cable.”",
  ],
  [
    "Elsie Nash",
    "Tally clerk",
    "Counted the cargo aboard. Her tally came to ballast and sealed crates. The company declared a hold full of machine parts.",
  ],
  [
    "Samuel Okafor",
    "Fireman",
    "Stoked the boilers for a voyage of three hundred yards. He kept the coal docket. The insurers were billed for nine hundred miles.",
  ],
  [
    "Billy Shaw",
    "Deck boy",
    "Sixteen, the youngest. Mr Hale had him sign the boarding slips three times, in three different hands.",
  ],
  [
    "Frank Doran",
    "Lighterman",
    "Rowed the director out to the Calais boat twice this autumn. Each time Hale kept a heavy case on his knees.",
  ],
  [
    "Patrick Kemp",
    "Ganger",
    "Led the crew’s claim for back wages. The pay office told him the crew no longer existed.",
  ],
  [
    "Maggie Rourke",
    "Canteen cook",
    "Feeds the twelve on the quiet from company stores. She keeps the account in pencil for the day it is paid.",
  ],
  [
    "Harry Brooks",
    "Crane driver",
    "Lifted crates marked MACHINE PARTS into the Argosy. They rang hollow when they touched the deck.",
  ],
  [
    "Lev Abramsky",
    "Cooper",
    "Noticed the insurance surveyor was the director’s brother-in-law and said so in the Grapes. He was sacked the next morning.",
  ],
  [
    "Joe Simmonds",
    "Night watchman",
    "Logs every lamp lit in the building. On Tuesday the director’s lamp burned until three. By four the brazier on Stage 4 was full of burnt ledger paper.",
  ],
  [
    "Ada Ward",
    "Signal clerk",
    "Took down every message the Argosy never sent. She copied out the register by hand, and someone told Hale.",
  ],
];
const epilogue =
  "The twelve were written off as drowned so the Mercantile Line could claim the Argosy lost with all hands. Lloyd’s were to pay £84,000 at noon on the twentieth, for a ship lying half a mile away with HALCYON wet on her bow. The wages the crew were owed went into the case Hale carries to Calais.";
let room,
  hands,
  roll = readRoll(),
  s,
  c,
  puzzles,
  docs,
  views,
  timer,
  basicsTimer,
  finish = false;
// A teacher's lesson file adds cipher slips to the locks. Without one the
// game is the story alone, exactly as before.
const lesson = findLesson(window);
if (lesson) useGameKey(lessonKey(lesson));
const saved = readGame();
const escapeHTML = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
  );
function save() {
  if (s) saveGame(s);
}
function toast(text) {
  clearTimeout(timer);
  $("#toast").textContent = text;
  if (text) timer = setTimeout(() => ($("#toast").textContent = ""), Math.max(3500, text.length * 55));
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
function show(
  title,
  html = "",
  style = "",
  eyebrow = "London &nbsp; • &nbsp; 1936",
) {
  room?.settle();
  voice.stop();
  hush();
  dialog.className = style;
  dialog.onkeydown = null;
  article.innerHTML =
    "<small>" + eyebrow + '</small><h2 id="title">' + title + "</h2>" + html;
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
  voice.stop();
  hush();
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
function take(id) {
  if (s.items.includes(id)) return;
  s.items.push(id);
  sound("take");
  save();
  toast(itemNames[id] + " added to your bag.");
}
// Ada's cipher slips. Each warded lock carries one of the teacher's
// questions with a figure beside every answer. Setting the ward to the right
// answer's figure frees the lock. In Layered lessons the lock's own puzzle
// must be solved as well. In Quick lessons the ward alone opens it.
let slipTimer;
function minutes(seconds) {
  const n = Math.round(seconds / 60);
  return n + (n === 1 ? " minute" : " minutes");
}
function slip(lock, onSet, below = false) {
  const box = document.createElement("section");
  box.className = "slip";
  box.setAttribute("aria-label", "Ada’s cipher slip");
  (article.querySelector("h2") || article.firstChild).after(box);
  // Under a lock's own puzzle the slip is pinned below its controls.
  if (below) {
    article.append(box);
    queueMicrotask(() => box.isConnected && article.append(box));
  }
  const alive = () => box.isConnected && dialog.open;
  function sealed(note) {
    box.classList.add("set");
    box.innerHTML =
      "<small>Ada’s ward</small><p class=\"slip-set\">" +
      (note || "Set. The ward is clear.") +
      "</p>";
  }
  function render(note = "") {
    voice.stop();
    clearInterval(slipTimer);
    if (lock !== "launch" && s.quiz.solved[lock]) return sealed();
    const v = view(s.quiz, lesson, lock);
    const wait = s.quiz.until - Date.now();
    // A new slip shows only its question at first, so it gets read.
    const hidden = wait > 0 || !s.quiz.cards[lock].shown;
    const left = strikeBudget - s.struck.length;
    box.innerHTML =
      "<small>Ada’s cipher" +
      (v.topic ? " &nbsp;·&nbsp; " + escapeHTML(v.topic) : "") +
      '</small><p class="slip-q">' +
      escapeHTML(v.question) +
      '</p><ol class="slip-a"' +
      (hidden ? " hidden" : "") +
      ">" +
      v.answers
        .map(
          (a) =>
            "<li" +
            (a.struck ? ' class="struck"' : "") +
            "><b>" +
            a.figure +
            "</b><span>" +
            escapeHTML(a.text) +
            "</span></li>",
        )
        .join("") +
      "</ol>" +
      (hidden
        ? '<p class="slip-wait">Read the question. The answers appear in a moment.</p>'
        : "") +
      '<p class="ward-label" id="ward-' +
      lock +
      '">Set the ward to the figure beside the right answer.</p><div class="ward" role="group" aria-labelledby="ward-' +
      lock +
      '">' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9]
        .map((f) => '<button data-figure="' + f + '">' + f + "</button>")
        .join("") +
      '</div><output class="slip-out" aria-live="polite">' +
      note +
      "</output>";
    const figures = box.querySelectorAll(".ward button");
    figures.forEach(
      (b) => (b.onclick = () => choose(Number(b.dataset.figure))),
    );
    if (!hidden && left > 0 && canStrike(v.answers)) {
      const help = document.createElement("button");
      help.className = "slip-hint";
      help.textContent = "Cross out a wrong answer (" + left + " left)";
      help.onclick = () => {
        if (strike(s.quiz, lesson, lock) < 0) return;
        s.struck.push(lock);
        sound("paper");
        save();
        render();
      };
      box.append(help);
    }
    if (!hidden && lock !== "launch") box.append(pin("slip:" + lock));
    const out = box.querySelector(".slip-out");
    figures.forEach((b) => (b.disabled = hidden));
    if (wait > 0) {
      const count = () => {
        if (!alive()) return clearInterval(slipTimer);
        const seconds = Math.ceil((s.quiz.until - Date.now()) / 1000);
        if (seconds <= 0) return render(note);
        out.textContent =
          (note ? note + " " : "") +
          "The ink is still wet. Wait " +
          seconds +
          " s.";
      };
      count();
      slipTimer = setInterval(count, 250);
    } else if (hidden)
      slipTimer = setTimeout(() => {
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
      sound("unlock");
      save();
      sealed("The ward turns to " + figure + ".");
      onSet?.();
      return;
    }
    // Dawn comes sooner, but never without a little time to act.
    if (!s.untimed)
      s.limit = Math.max(s.elapsed + 30, s.limit - result.penalty);
    sound("busy");
    save();
    tick();
    const cost = s.untimed ? "" : " Dawn comes " + minutes(result.penalty) + " sooner.";
    const note = "Wrong figure. The ward holds and Ada’s slip is re-ciphered." +
      cost +
      (result.flagged ? " Slow down and read it properly." : "");
    if (!result.missed.w) return render(note);
    voice.stop();
    explain(box, result.missed, cost, () => render());
  }
  render();
}
// The lock dialogs ask this before they open anything.
const ward = {
  on: !!lesson,
  quick: lesson?.mode === "quick",
  ready: (lock) => !lesson || !!s.quiz.solved[lock],
  slip: (lock, onSet) => {
    if (lesson) slip(lock, onSet, true);
  },
  // A dialog with only the slip. The lock opens a moment after the ward turns.
  only(lock, title, style, eyebrow, open) {
    show(title, "", style + " warded", eyebrow);
    slip(lock, () => soon(open));
    action("Step back", dismiss);
  },
};
// A key lock or the bell: the slip comes first, then the usual result.
// Carry on after a right answer, unless the player has opened another page.
function soon(fn) {
  const page = article.firstElementChild;
  setTimeout(() => dialog.open && page?.isConnected && fn(), 900);
}
function warded(lock, title, eyebrow, then) {
  if (ward.ready(lock)) return then();
  ward.only(lock, title, "journal", eyebrow, then);
}
// Ada won't cast off while any question is still wrong.
function lastSlips(then) {
  if (!lesson || !outstanding(s.quiz)) return then();
  clearOthers(s.quiz, "launch");
  show(
    "Before you board",
    "<p>Ada keeps the painter in her hand. “" +
      (outstanding(s.quiz) === 1
        ? "One of my slips is still wrong"
        : outstanding(s.quiz) + " of my slips are still wrong") +
      ". Square the log and we go.”</p>",
    "journal warded",
    "Stage 4 &nbsp; • &nbsp; First light",
  );
  const box = article.querySelector("p");
  slip("launch", () =>
    soon(() => {
      if (outstanding(s.quiz)) lastSlips(then);
      else then();
    }),
  );
  box.after(article.querySelector(".slip"));
  action("Stay on the quay", dismiss);
}
// The code a student hands in. No ending yet: the score so far.
function scoreCard(ending) {
  if (!lesson) return "";
  return scorePanel(scoreCode({ room: "archive.html", lesson, quiz: s.quiz, ending, hints: s.hintLog.length, seconds: s.elapsed }), !!ending, lesson.form);
}
function scorePage() {
  show("Score code", scoreCard(), "journal paused", "Night Shift");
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
              escapeHTML(m.question) +
              "<span>Answer: " +
              escapeHTML(m.answer) +
              " &nbsp;·&nbsp; " +
              m.tries +
              (m.tries === 1 ? " try" : " tries") +
              (m.right ? "" : " &nbsp;·&nbsp; not yet answered") +
              "</span>" +
              (m.why ? "<p>" + escapeHTML(m.why) + "</p>" : "") +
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
function documents(data) {
  const route = data.route.map((i) => lights[i][0]).join(" · ");
  const wire = hourText(data.hamburg);
  const where = data.source === "ribbon"
    ? "Hale’s typist struck my number from the index, but her ribbon remembers it."
    : "My number is under the smallest Argosy in the building.";
  const suspects = data.suspects.map((i) => staff[i]);
  const clueText = {
    ink: (v) =>
      "<p>A corner of an envelope addressed to “Mr H. Hale, Private”. The few words left are written in <b>" +
      traits.ink[v] +
      "</b> ink.</p><p class=\"marginal\">…has copied out the register. She means to wire it tonight. — A friend</p>",
    hand: (v) =>
      v
        ? "<p>A blotting sheet from the general office. The tip-off has been blotted backwards. The strokes lean forward and are clean. A <b>right-handed</b> writer.</p>"
        : "<p>A blotting sheet from the general office. The tip-off has been blotted backwards. Every line is smeared where the writer’s hand followed the pen. A <b>left-handed</b> writer.</p>",
    habit: (v) =>
      "<p>The informer’s note to Hale, crumpled into a ball. The writing is disguised. " +
      [
        "It was wrapped round a <b>peppermint</b>, still sticky.",
        "It smells strongly of <b>lavender water</b>.",
        "It smells of <b>liniment</b>, the sort for a bad back.",
        "It smells of <b>coal-tar soap</b>.",
      ][v] +
      "</p>",
    shift: (v) =>
      "<p>A page torn from the porter’s lodge book. “Sealed letter for Mr Hale, handed in at " +
      (v ? "<b>6.40 p.m.</b>" : "<b>4.15 p.m.</b>") +
      "” " +
      (v
        ? "Only staff working late were still in the building."
        : "Late staff were not due until five.") +
      "</p>",
  };
  const extra = {
    roster: [
      "Staff particulars",
      "<p>A personnel ledger, wedged above the file drawers. Ada has marked four names in pencil.</p><table class=\"roster\"><tr><th></th><th>Ink</th><th>Hand</th><th>Habit</th><th>Leaves</th></tr>" +
        suspects
          .map(
            ([name, role, motive], i) =>
              "<tr><td><b>" +
              name +
              "</b><br><small>" +
              role +
              ". " +
              motive +
              "</small></td>" +
              Object.keys(traits)
                .map(
                  (k) =>
                    "<td>" +
                    (k === "shift"
                      ? data.particulars[i][k]
                        ? "7 p.m."
                        : "5 p.m."
                      : traits[k][data.particulars[i][k]]) +
                    "</td>",
                )
                .join("") +
              "</tr>",
          )
          .join("") +
        "</table><p class=\"marginal\">All four had a reason. One of them told Hale about my copy. — A.</p>",
      "paper",
      "Mercantile Line &nbsp; • &nbsp; Personnel",
    ],
    ribbon: [
      "A spent ribbon",
      '<p>The last thing Hale’s typist wrote is pressed into the ribbon, back to front. Slide it along to read.</p><div class="ribbon"><div class="tape">' +
        "MEMO TO MR HALE &nbsp; · &nbsp; NIGHT CREW STRUCK FROM INDEX AS INSTRUCTED &nbsp; · &nbsp; " +
        (data.edition >= 3
          ? data.ribbon.map(([name]) => name).join(" &nbsp; · &nbsp; ") +
            " &nbsp; · &nbsp; FILE NUMBERS, LAST NAME FIRST &nbsp; · &nbsp; " +
            data.ribbon
              .map(([, n]) => n)
              .reverse()
              .join(" &nbsp; · &nbsp; ")
          : data.ribbon
              .map(([name, n]) => name + " &nbsp;FILE " + n)
              .join(" &nbsp; · &nbsp; ")) +
        " &nbsp; · &nbsp; CARDS WITHDRAWN &nbsp; · &nbsp; M.B." +
        "</div></div>",
      "paper",
      "Typewriter ribbon &nbsp; • &nbsp; Black",
    ],
  };
  for (const [kind, value] of data.clues)
    extra["clue-" + kind] = [
      {
        ink: "Envelope corner",
        hand: "Blotting sheet",
        habit: "Crumpled note",
        shift: "Porter’s book",
      }[kind],
      clueText[kind](value),
      "paper",
      "Evidence &nbsp; • &nbsp; The informer",
    ];
  crew.forEach(([name, role, story], i) => {
    const lead = data.leads[i];
    extra["tally-" + i] = [
      name,
      "<p class=\"file-note\">Dock tally No. " +
        (i + 1) +
        " &nbsp; · &nbsp; " +
        role +
        "</p><p>" +
        story +
        "</p>" +
        (lead
          ? '<p class="marginal">Scratched on the back: “' +
            crew[lead.to][0].split(" ")[0] +
            " put one " +
            spots.find(([spot]) => spot === lead.spot)[4] +
            ".”</p>"
          : ""),
      "journal",
      "The Twelve &nbsp; • &nbsp; " + (i + 1) + " of " + crewSize,
    ];
  });
  extra.claim = [
    "Lloyd’s of London",
    '<p class="file-note">TOTAL LOSS AGREED<br><br>SS Argosy, Mercantile Line<br>Lost with all hands off Ushant, 17 November 1936<br><br>Hull, cargo and crew: £84,000<br>Payable to H. Hale, Director, at noon on 20 November</p><p>Pinned behind it is a painter’s bill. “One steamer. Name cut out and made good. HALCYON, two coats white.”</p><p>Under both are banded bundles of notes, and a pencilled slip. “Wages, night crew. Not to be issued.”</p>',
    "folder",
    "Underwriting Room &nbsp; • &nbsp; Settlement",
  ];
  return {
    ...extra,
    letter: [
      "London Mercantile Line",
      '<div class="station">WEST INDIA DOCKS &nbsp; • &nbsp; LONDON E.14</div><div class="date">19 November 1936</div><p>To the new night clerk.<br><br>Mr Hale hires one whenever the last one asks a question. I was the last one.<br><br>On Tuesday he reported the Argosy lost with all twelve of us aboard. She never left the basin. She has a new name on her bow, and at noon Lloyd’s will pay him for her. He has burned my copy of the crew register. The original is the only proof we ever signed on. Find it, and bring it to me at Stage 4 before it’s light.<br><br>They’ve locked you in. My latchkey is inside the master clock. The clock stopped when the watch changed, and Hale has moved the hands since. Our agent in ' +
        data.city.city +
        " wired me just before the relief.<br><br>Then telephone me. My extension is on my crew card, filed by number. " +
        where +
        '<br><br>Someone here told him about the copy. Find out who.</p><div class="sign">Ada Ward</div><div class="wax" aria-hidden="true">A</div>',
      "letter",
      anchor,
    ],
    telegram: [
      data.city.office,
      '<p class="file-note">' +
        data.city.desk +
        "<br>19 NOV &nbsp; " +
        wire +
        " &nbsp; LOCAL<br><br>WARD &nbsp; MERCANTILE LONDON<br><br>ARGOSY NEVER SEEN HERE STOP<br>YOUR RELIEF DUE IN " +
        data.interval +
        " MINUTES STOP<br>KEEP BOTH COPIES STOP<br><br>" +
        data.city.agent +
        '</p><p class="stamped">Received</p>',
      "folder",
      "Overseas telegram",
    ],
    times: [
      "Winter time",
      "<table><tr><td>Lisbon</td><td>GMT</td></tr><tr><td>London</td><td>GMT</td></tr><tr><td>Rotterdam</td><td>GMT + 20 minutes</td></tr><tr><td>Hamburg</td><td>GMT + 1 hour</td></tr><tr><td>Port Said</td><td>GMT + 2 hours</td></tr></table><p>All cables bear the sender’s local time.</p><p>The Dutch keep their own time and won’t be told.</p>",
      "paper",
      "Cable office &nbsp; • &nbsp; 1936",
    ],
    repair: [
      "Service docket",
      '<p class="file-note">Longcase, director’s office<br><br>The extra catch remembers when the movement stopped. Return both hands to that instant before winding. The little door beneath the weights will then release.</p><p class="marginal">Director asks why it was stopped at all. Told him clocks stop. — W.</p>',
      "folder",
      "West &amp; Sons &nbsp; • &nbsp; Horologists",
    ],
    receipt: [
      "Deductions",
      "<p>Berth charges. Uniform. Rent of boots. A red line runs through every wage on the page.</p><p>At the bottom, in another hand, “Carry forward. No hands shipped.”</p>",
      "journal",
      "Mercantile accounts",
    ],
    passes: [
      "Boarding slips",
      "<p>Three damp tickets for SS Argosy. All three are signed <em>B. Shaw</em>, each in a different hand.</p>",
      "paper",
      "West India Docks",
    ],
    logs: [
      "Deck log, SS Argosy",
      "<p>Tuesday 17 November. Cast off with her bow to the <b>" +
        compass[data.start] +
        "</b>.</p><p>At the bell, one quarter turn to <b>" +
        (data.turn === 1 ? "starboard" : "port") +
        '</b>. Reversed our heading in the basin before tying up again. No further orders.</p><p class="marginal">Stow the plate as she lies at berth. North at the head of the cargo sheet.</p>',
      "journal",
      "Last entry &nbsp; • &nbsp; Dock basin",
    ],
    grille: [
      "A brass grille",
      '<div class="grille-art" aria-hidden="true"><i>I</i><i>II</i><i>III</i></div><p>The foot of the model lifts away. Inside is a square plate stamped “A. WARD &nbsp; · &nbsp; CREW INDEX”. A tiny bow points along one edge.</p>',
      "paper",
      "SS Argosy &nbsp; • &nbsp; Model",
    ],
    directory: [
      "Private exchange",
      "<table><tr><td>Night desk</td><td>100</td></tr><tr><td>Time signal</td><td>261</td></tr><tr><td>Cable room</td><td>313</td></tr><tr><td>Port authority</td><td>647</td></tr></table><p>Private extensions are held on the reverse of individual crew cards.</p>",
      "paper",
      "Internal lines",
    ],
    carbon: [
      "Ada Ward",
      '<p class="file-note">Signal clerk &nbsp; / &nbsp; SS Argosy<br><br>Under the graphite, a private exchange extension appears.<br><br>EXT. ' +
        data.extension +
        "</p>",
      "folder",
      "Crew file &nbsp; • &nbsp; " + data.file,
    ],
    call: [
      "The private line",
      "<p>" +
        said("ada-hello") +
        "</p><p>" +
        said("ada-safe") +
        '</p><p class="route">' +
        route +
        "</p><p>" +
        said("ada-chart") +
        "</p>",
      "journal",
      "Transcript &nbsp; • &nbsp; Night watch",
    ],
    orders: [
      "Night order",
      "<p>All courses are logged as the heading <em>from one light to the next</em>. Use true north as twelve. A full circle is twelve divisions.</p><p>Port is left. Starboard is right. Face the bow.</p>",
      "paper",
      "Navigation department",
    ],
    dispatch: [
      "Interruption",
      '<p>Both outgoing lines have been cut. No receipts from the press or the union until all sixteen relays carry current.</p><p>Union wires go to the members’ own branch. Any other branch will file them and forget them.</p><p class="marginal">A book can go missing. Two wires can’t. — A.</p>',
      "paper",
      "Cable office &nbsp; • &nbsp; Outgoing",
    ],
    painting: [
      "The Argosy",
      "<p>The company’s own steamer in oils, the third ship to carry the name. She was reported lost on Tuesday night, and nobody has hung a black ribbon on the frame. A second brass plate reads “Course changes at every light.”</p>",
      "journal",
      "Oil on canvas",
    ],
    map: [
      "Shipping lanes",
      '<p>An old North Atlantic chart, years out of date. A pencil note runs along the margin.</p><p class="marginal">Pilotage charts moved to the cable gallery.</p>',
      "paper",
      "Office chart",
    ],
    "old-register": [
      "Crew register, 1914–22",
      '<p>The book ends fourteen years too early. A luggage receipt is tucked into the spine. <em>H. Hale, Calais, 08.00.</em></p><p>On the back, in Hale’s own hand:</p><p class="marginal">Case wheels off the survey board again. The old pilot’s trick. One knee on the brass rose, both crosses true. New figures each crossing.</p>',
      "journal",
      "Sterling &nbsp; • &nbsp; Red morocco",
    ],
    sight: [
      "Survey sketch",
      '<p>With the two crosses centred, I can see a single figure in each brass ring.</p><div class="survey-rings">' +
        data.wheels.map((n) => "<b>" + n + "</b>").join("") +
        '</div><p class="marginal">Port to starboard, <span class="numerals">I</span> to <span class="numerals">III</span>.</p>',
      "journal",
      "Field journal &nbsp; • &nbsp; Cable gallery",
    ],
    register: [
      "Crew register, 1936",
      "<p>The original. Twelve night workers signed on aboard the Argosy, each beside a column of unpaid wages. Every one of them pays dues to the same union branch, <b>" +
        data.branch +
        '</b>. Ada Ward is the last, in green ink.</p><p class="marginal">I’ll wait by the river. Call the ' +
        data.boat +
        " from Stage 4. — A.</p>",
      "journal",
      "Original &nbsp; • &nbsp; November 1936",
    ],
    berths: [
      "Tender signals",
      '<table class="codes">' +
        tenders
          .map(
            ([boat, code]) =>
              "<tr><td>" +
              boat +
              "</td><td>" +
              code.split("").join(" · ") +
              "</td></tr>",
          )
          .join("") +
        "</table><p>Read from the river, port to starboard.</p><p>Red carries one band. Green carries two. White carries three. Turn each lamp, then sound the bell.</p>",
      "paper",
      "Landing stage &nbsp; • &nbsp; 4",
    ],
  };
}
// The notebook holds only what the player chooses to keep. Documents are
// stored by id and examined objects as "look:" ids.
function entry(key) {
  if (key.startsWith("slip:")) {
    // A pinned slip lasts until its ward is set.
    const lock = key.slice(5);
    if (!lesson || !s.quiz.cards[lock]) return null;
    const v = view(s.quiz, lesson, lock);
    return [
      "Ada’s slip: " + slipName(lock).replace(/^The /, "the "),
      '<p class="slip-q">' +
        escapeHTML(v.question) +
        "</p><ul>" +
        v.answers
          .map(
            (a) =>
              "<li" + (a.struck ? ' class="struck"' : "") + ">" + escapeHTML(a.text) + "</li>",
          )
          .join("") +
        "</ul><p>Set the ward at the lock itself.</p>",
      "paper",
      "Copied from Ada’s cipher" + (v.topic ? " &nbsp;·&nbsp; " + escapeHTML(v.topic) : ""),
    ];
  }
  if (key.startsWith("look:")) {
    const [title, html, eyebrow] = views[key.slice(5)];
    return [title, html, "paper look", eyebrow];
  }
  return docs[key];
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
// In a lesson, Ada's slips aren't only on the locks. Each game also pins one
// to about half of the ordinary objects and readable documents, so a
// question says nothing about whether the thing behind it matters.
const unscreened = new Set([
  "ledger",
  "chart",
  "sight",
  "register",
  "old-register",
  "call",
  "carbon",
]);
function screened(key) {
  if (!lesson || unscreened.has(key.replace(/^(look|doc):/, ""))) return false;
  let h = (s.seed ^ 0x2545f491) >>> 0;
  for (let i = 0; i < key.length; i++)
    h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  return ((h ^ (h >>> 12)) >>> 0) % 100 < 55;
}
function slipName(lock) {
  if (lockNames[lock]) return lockNames[lock];
  const id = lock.replace(/^(look|doc):/, "");
  const row = lock.startsWith("look:") ? views[id] : docs[id];
  return (row?.[0] || "this").replace(/<[^>]*>/g, "");
}
function screen(key, then) {
  if (!screened(key) || s.quiz.solved[key]) return then();
  sound("paper");
  ward.only(key, slipName(key), "journal screened", "Ada’s cipher slip", then);
}
function look(id) {
  screen("look:" + id, () => {
    sound("paper");
    show(...entry("look:" + id));
    pin("look:" + id);
    action("Put away", dismiss);
  });
}
// The survey board is only a grid of figures until it is read from the
// brass rose. Coach the player toward the station instead of leaving
// them with a wall of numbers and nothing to do with it.
function surveyHelp() {
  const { x, z, crouch } = s.player;
  const away = Math.hypot(x + 0.49, z - 6.91);
  if (away <= 0.194)
    return toast("Crouch here (C) and the brass crosses will meet the painted ones.");
  if (away <= 0.7)
    return toast(
      crouch
        ? "The crosses are off centre. Shuffle onto the middle of the brass rose."
        : "Stand in the middle of the brass rose, then crouch (C) to sight the board.",
    );
  show(
    "Survey board",
    "<p>Five rows of engraved figures on green enamel. Three brass sight rings hang in front of them, and a painted cross marks each side.</p>" +
      "<p>From here it’s just numbers. A surveyor reads a board like this from one fixed spot: the brass compass rose set into the carpet runner facing it.</p>" +
      '<p class="marginal">Kneel on the rose and line the brass crosses up with the painted ones. Each ring then frames a single figure. Read rings <span class="numerals">I</span> to <span class="numerals">III</span> from left to right.</p>',
    "paper",
    "Cable gallery",
  );
  action("Put away", dismiss);
}
function note(id) {
  screen("doc:" + id, () => read(id));
}
function read(id) {
  learn(id);
  sound("paper");
  if (id === "ledger") return puzzles.ledger();
  if (id === "chart") return puzzles.chart();
  present(id);
  if (id === "call") {
    speak(["ada-hello", "ada-safe", "ada-route-" + c.leg, "ada-chart"], 0.9);
    action("Hear it again", () =>
      speak(["ada-safe", "ada-route-" + c.leg, "ada-chart"]),
    );
  }
  pin(id);
  action("Put away", dismiss);
}
function present(id) {
  show(...docs[id]);
  // The impression reads from the right, like the typed line it mirrors.
  if (id === "ribbon") {
    const strip = $(".ribbon");
    strip.scrollLeft = 1e5;
    // Touch scrolls natively. A mouse drags the tape through the window.
    strip.onpointerdown = (e) => {
      if (e.pointerType !== "mouse") return;
      const from = e.clientX + strip.scrollLeft;
      strip.setPointerCapture(e.pointerId);
      strip.onpointermove = (m) => (strip.scrollLeft = from - m.clientX);
      strip.onpointerup = () => (strip.onpointermove = null);
    };
  }
}
// One picture guide to the controls, shared by the briefing and the
// Controls page in the journal and pause menu.
function howto() {
  const guide = $("#howto").content.firstElementChild.cloneNode(true);
  if (lesson) {
    const box = guide.querySelector(".howto-lesson");
    box.hidden = false;
    box.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18H6zM9 8h6M9 12h6M9 16h3"/><circle cx="16" cy="17" r="2.2"/></svg><p><b>Your teacher’s questions.</b> ' +
      (lesson.mode === "quick"
        ? "Ada’s cipher slips guard the locks. Set her ward to the figure beside the right answer to get past."
        : "Solve each lock, then set Ada’s ward to the figure beside the right answer. You need both.") +
      " Slips sit on other things too, and not all of them matter. A wrong figure brings dawn closer.</p>";
  }
  return guide;
}
function controls(back) {
  show("How to play", "", "howto", "Night Shift");
  article.append(howto());
  if (back === pause) dialog.classList.add("paused");
  action(back ? "Back" : "Got it", back || dismiss);
}
// Every step has three hints, each clearer than the last, for as long as the
// case runs. Two on the same step are a minute apart, so the answer can't be
// clicked straight through.
const hintTiers = 3,
  hintGap = 60;
// In a lesson, wrong answers can be crossed out this many times.
const strikeBudget = 3;
const count = (n, one, many = one + "s") => n + " " + (n === 1 ? one : many);
function drawerOf(item) {
  const [, side, level] = Object.keys(c.drawers)
    .find((d) => c.drawers[d] === item)
    .split("-");
  return ["bottom", "middle", "top"][level] + " " + ["left", "right"][side];
}
// The main trail in order. The first step that isn't done is where the
// player is stuck, and each hint spent on it is more specific than the last.
function trail() {
  const steps = story();
  if (!lesson) return steps;
  const wardNote = {
    clock: "clock",
    door: "door",
    safe: "safe",
    trunk: "trunk",
    gate: "gate",
    signal: "signal",
  };
  if (lesson.mode === "quick") {
    const quick = {
      clock:
        "Take the winder from the desk drawer and wind the longcase clock. Answer Ada’s slip on the clock face.",
      safe: "The Sterling safe is in the office, against the right-hand wall as you face the window. Answer Ada’s slip on its door and set the ward.",
      trunk:
        "Hale’s leather case is on the floor by the filing cabinet. Answer Ada’s slip on its lid.",
      signal: "Ring the brass bell on the landing stage and answer Ada’s slip.",
    };
    return steps
      .filter(([key]) => !["number", "files", "phone"].includes(key))
      .map((row) =>
        quick[row[0]] ? [row[0], row[1], row[2], row[3], quick[row[0]]] : row,
      );
  }
  return steps.map((row) =>
    wardNote[row[0]]
      ? [
          ...row.slice(0, 4),
          row[4] + " Then answer Ada’s slip and set the ward to the right figure.",
        ]
      : row,
  );
}
function story() {
  const has = (id) => s.items.includes(id);
  const seen = (id) => s.seen.includes(id);
  const ribbon = c.source === "ribbon";
  return [
    [
      "letter",
      seen("letter"),
      "Start with what’s already in front of you on the desk.",
      "Someone left you a sealed letter. It’s on the green blotter.",
      "Click the sealed letter in the middle of the desk and read it. Ada Ward tells you what she needs and where to begin.",
    ],
    [
      "drawers",
      seen("telegram") && has("winder"),
      "Ada mentions a wire and a clock. The desk keeps more than it shows.",
      "Walk round to the chair side and open the desk drawers. Crouch for the low ones. You want a telegram and a tool.",
      "The " +
        drawerOf("telegram") +
        " drawer holds the telegram. The " +
        drawerOf("winder") +
        " drawer holds the clock winder.",
    ],
    [
      "clock",
      s.clockOpen,
      "Ada says the master clock stopped when the watch changed. Work out when that was.",
      "The " +
        c.city.city +
        " telegram is stamped in local time. Convert it to London time with the table on the sideboard, then add the relief delay. Set the longcase clock to that and wind it.",
      "Set the clock hands to " +
        hourText(c.solution || 720) +
        " and press Wind. You need the winder from the " +
        drawerOf("winder") +
        " desk drawer.",
    ],
    [
      "key",
      has("office-key"),
      "Winding the clock opened something.",
      "Look low on the longcase clock, beneath the pendulum. Crouch to reach it.",
      "Crouch in front of the clock and take the small latchkey from the little door under the weights.",
    ],
    [
      "door",
      s.officeOpen,
      "You have a key. Which lock in this room is small enough for it?",
      "The office door has a brass latch.",
      "Walk to the office door and use the latch. The latchkey opens it.",
    ],
    ribbon
      ? [
          "number",
          seen("ribbon") || seen("carbon"),
          "Ada’s letter says where her crew number survives. Read it again.",
          c.edition >= 3
            ? "Look for used ribbons in the desk. The last one lists five names, then five file numbers in the opposite order."
            : "The typist’s ribbon remembers what she typed. Look for used ribbons in the desk.",
          "The " +
            drawerOf("spools") +
            " drawer holds the ribbon. Slide it along and match the last name to the first number. Ward’s file is " +
            c.file +
            ".",
        ]
      : [
          "number",
          (has("grille") && seen("logs") && s.sheet === c.heading) ||
            seen("carbon"),
          "Ada’s letter says her number is under “the smallest Argosy in the building”.",
          "There’s a ship model on the right-hand bookcase by the window. The deck log on the left-hand bookcase tells you which way she lay at berth.",
          "Take the grille from the ship model. Lay it on the cargo sheet under the letter and turn the bow " +
            compass[c.heading] +
            ". Read windows I, II and III.",
        ],
    [
      "files",
      seen("carbon"),
      "You have a crew number. The tall cabinet on the west wall is full of crew cards.",
      "Open the file drawer whose range holds the number, then look inside it for the card. The card’s top sheet is gone. Try shading what is left.",
      "Open drawer " +
        Math.floor(c.file / 50) * 50 +
        "–" +
        (Math.floor(c.file / 50) * 50 + 49) +
        ", find file " +
        c.file +
        " and shade it with the pencil. It shows extension " +
        c.extension +
        ".",
    ],
    [
      "phone",
      seen("call"),
      "Ada’s card gave you a way to reach her.",
      "The telephone on the desk dials private extensions.",
      "Lift the receiver on the desk and dial " + c.extension + ".",
    ],
    [
      "safe",
      s.safeOpen,
      "Ada gave you three lights in order. The Sterling safe wants three numbers.",
      "Use the plotter on the pilot chart in the gallery, light to light. Read each bearing like a clock face with north at twelve. Follow the engraved turns on the dial.",
      "Dial right to " +
        c.bearings[0] +
        ", left to " +
        c.bearings[1] +
        ", then right to " +
        c.bearings[2] +
        ". Set each stop.",
    ],
    [
      "gate-key",
      has("gate-key"),
      "The safe held more than an old book.",
      "Look at the inside of the open safe door.",
      "Take the brass key beside the red book in the Sterling.",
    ],
    [
      "trunk",
      s.trunkOpen,
      "The red book in the safe is the wrong year. Read the receipt tucked inside it.",
      "Go to the survey board in the gallery. Crouch on the brass compass rose in the carpet and look through the three rings. Examine the board from there.",
      "Hale’s leather case is on the floor by the filing cabinet. Set its wheels to " +
        c.wheels.join(" · ") +
        " and release the catches.",
    ],
    [
      "register",
      has("register"),
      "The case is open.",
      "Something lies beneath the straps of Hale’s case.",
      "Take the green book, the 1936 register, from the leather case.",
    ],
    [
      "gate",
      s.gateOpen,
      "You have the register and a brass key from the Sterling." +
        (s.sent
          ? ""
          : " One book can still go missing, though. The cable relay on the gallery wall could put the names on the wire first."),
      "The quay door at the far end of the gallery has a Sterling lock." +
        (s.sent
          ? ""
          : " To send the names before you go, turn the sixteen relays until every contact is live. The register names the union branch."),
      "Walk to the end of the gallery and open the quay door with the Sterling key." +
        (s.sent
          ? ""
          : " For the wire, the union branch is " + c.branch + "."),
    ],
    [
      "signal",
      s.called,
      "Ada left a line in the register. There’s a notice on the right-hand wall of the landing.",
      "Read the lamps as the pilot will see them. When you look out from the quay, the order is reversed.",
      "Face the water. From your left to your right, set the lamps to " +
        c.signal.map((value) => lensNames[value]).join(", ") +
        ". Then ring the brass bell.",
    ],
    [
      "board",
      false,
      "Ada is waiting.",
      "The launch comes in to the end of the landing stage.",
      "Walk to the end of Stage 4 and examine the launch to board it.",
    ],
  ];
}
function hints() {
  const steps = trail();
  const [step, , ...tiers] = steps.find(([, done]) => !done);
  const used = s.hintLog.filter((id) => id === step).length;
  show(
    "Hints",
    "<p>Three for every step, each clearer than the last. Your report at the end says how many you read.</p>" +
      (s.hintLog.length
        ? "<h3>Hints you’ve read</h3>" +
          s.hintLog
            .map((id, i) => {
              const row = steps.find(([key]) => key === id);
              if (!row) return "";
              const tier = s.hintLog.slice(0, i).filter((k) => k === id).length;
              return (
                "<p class=\"used\">" + row[2 + Math.min(tier, hintTiers - 1)] + "</p>"
              );
            })
            .join("")
        : ""),
    "journal",
    "Optional help",
  );
  const use = action("", () => {
    s.hintLog.push(step);
    s.hints = s.hintLog.length;
    s.hintAt = s.elapsed;
    save();
    show(
      "Hint " + (used + 1) + " of " + hintTiers,
      "<p>" + tiers[used] + "</p>",
      "journal",
      "Optional help",
    );
    action("Back to journal", journal);
    action("Close", dismiss);
  });
  let timer;
  function label() {
    if (!use.isConnected) return clearInterval(timer);
    const wait = used ? s.hintAt + hintGap - s.elapsed : 0;
    use.disabled = used >= hintTiers || wait > 0;
    use.textContent =
      used >= hintTiers
        ? "That’s all there is for this step"
        : wait > 0
          ? "Next hint in " + clockText(wait)
          : used
            ? "Show the next hint (" + (used + 1) + " of " + hintTiers + ")"
            : "Show a hint";
  }
  label();
  timer = setInterval(label, 250);
  action("Back", journal);
}
function reread(key) {
  if (key.startsWith("look:") || key.startsWith("slip:")) show(...entry(key));
  else present(key);
  pin(key);
  action("Back to journal", journal);
}
function journal() {
  show(
    "Field journal",
    '<p class="mission">Get the original crew register out of the building before dawn.</p><h3>In your bag</h3><p class="items">' +
      (s.items.map((id) => itemNames[id]).join(" · ") || "Empty") +
      "</p><h3>Notebook</h3>",
    "journal notes",
    "London &nbsp; • &nbsp; Night of 19 November 1936",
  );
  const kept = s.notebook.filter((key) => entry(key));
  if (!kept.length)
    article.insertAdjacentHTML(
      "beforeend",
      "<p>Nothing noted yet. Choose “Add to notebook” on anything you read or examine.</p>",
    );
  for (const key of kept) {
    const b = action(entry(key)[0], () => reread(key));
    b.className = "entry";
  }
  article.insertAdjacentHTML(
    "beforeend",
    '<h3><label for="jot">Your own notes</label></h3><textarea id="jot" rows="5" placeholder="Workings, numbers, hunches…"></textarea>',
  );
  const jot = $("#jot");
  jot.value = s.jotted;
  jot.oninput = () => {
    s.jotted = jot.value.slice(0, 4000);
    save();
  };
  if (lesson) {
    const set = locks.filter((lock) => s.quiz.solved[lock]).length;
    article.insertAdjacentHTML(
      "beforeend",
      "<h3>Ada’s wards</h3><p>" +
        set +
        " of " +
        locks.length +
        " wards set." +
        (outstanding(s.quiz)
          ? " " +
            outstanding(s.quiz) +
            (outstanding(s.quiz) === 1
              ? " slip you got wrong will come back."
              : " slips you got wrong will come back.")
          : "") +
        "</p>",
    );
  }
  const tonight = c.crew.filter((i) => s.seen.includes("tally-" + i)).length;
  article.insertAdjacentHTML(
    "beforeend",
    "<h3>The Twelve</h3><p>" +
      (roll.crew.length
        ? roll.crew.length + " of " + crewSize + " dock tallies recovered across your cases. "
        : "Ada wrote of twelve. They hid their brass dock tallies around the building before they were struck off. ") +
      tonight +
      " of the " +
      talliesPerCase +
      " hidden tonight found.</p>",
  );
  action("Crew roll", crewRoll).className = "entry";
  if (s.seen.includes("roster")) {
    article.insertAdjacentHTML(
      "beforeend",
      "<h3>The informant</h3><p>" +
        (s.accused === null
          ? "You haven’t named anyone yet."
          : "You named " + staff[c.suspects[s.accused]][0] + ".") +
        "</p>",
    );
    if (s.accused === null)
      action("Name the informant", accuse).className = "entry";
  }
  if (s.sent)
    article.insertAdjacentHTML(
      "beforeend",
      "<p>Copies received by the union and the press.</p>",
    );
  article.append(document.createElement("hr"));
  action("Hints", hints);
  action("Controls", () => controls(journal));
  action("Close journal", dismiss);
}
function crewRoll(back = journal) {
  show(
    "The Twelve",
    '<p>Night crew of the SS Argosy, struck from the company’s books on 18 November.</p><table class="roll">' +
      crew
        .map(
          ([name, role], i) =>
            "<tr><td>" +
            (i + 1) +
            "</td><td>" +
            (roll.crew.includes(i) ? "<b>" + name + "</b>" : "· · ·") +
            "</td><td>" +
            (roll.crew.includes(i) ? role : "") +
            "</td></tr>",
        )
        .join("") +
      "</table>" +
      (roll.crew.length === crewSize
        ? '<h3>What the Twelve knew</h3><p>' + epilogue + "</p>"
        : "<p>Each case hides " +
          talliesPerCase +
          " of them. Find all twelve to learn what they knew.</p>"),
    "journal notes",
    "Crew roll &nbsp; • &nbsp; " + roll.crew.length + " of " + crewSize,
  );
  for (const i of roll.crew.slice().sort((a, b) => a - b))
    action(crew[i][0], () => {
      show(...docs["tally-" + i]);
      action("Crew roll", () => crewRoll(back));
    }).className = "entry";
  action("Back", back);
}
// Naming someone means ringing them. What they say is no proof either way.
function accuse() {
  show(
    "Name the informant",
    "<p>Hale was warned about the copy. You can only name one person. Choose with care.</p>",
    "journal",
    "Mercantile Line &nbsp; • &nbsp; Personnel",
  );
  c.suspects.forEach((who, i) =>
    action(staff[who][0] + " · " + staff[who][1], () => {
      show(
        "Name " + staff[who][0] + "?",
        "<p>" +
          staff[who][2] +
          "</p><p>You’ll ring and put it to them, and Ada will take your word to the union. It can’t be taken back.</p>",
        "journal",
        "The informant",
      );
      action("Name them", () => {
        s.accused = i;
        sound("phone");
        save();
        show(
          staff[who][0] + " answers",
          "<p>" +
            said("staff-" + who) +
            "</p><p>The line goes dead. You write the name down for Ada.</p>",
          "journal",
          "On the company exchange",
        );
        speak(["staff-" + who], 1.1);
        action("Back to journal", journal);
      });
      action("Not yet", accuse);
    }),
  );
  action("Back", journal);
}
// The first search of a hiding place turns up what is there.
const alias = { lenses: "spectacles", cup: "saucer", cases: "books" };
function search(name, p) {
  const spot = alias[name] || name;
  const secret = c.secrets[spot];
  if (!secret || s.found.includes(spot)) return false;
  if ((name === "books" || name === "cases") && p.x < -1.68 && p.z < -2.57)
    return false;
  const [, , where, low] = spots.find((entry) => entry[0] === spot);
  if (low && !s.player.crouch) return false;
  s.found.push(spot);
  sound("take");
  const [kind, value] = secret;
  if (kind === "tally") {
    if (!roll.crew.includes(value)) roll.crew.push(value);
    saveRoll(roll);
    learn("tally-" + value);
  } else learn("clue-" + value);
  const key = (kind === "tally" ? "tally-" : "clue-") + value;
  const [title, html, style, eyebrow] = docs[key];
  show(title, '<p class="found">Found ' + where + ".</p>" + html, style, eyebrow);
  pin(key);
  action("Put away", dismiss);
  return true;
}
function pause() {
  show(
    "Paused",
    "<p>" +
      (s.untimed
        ? "You’re playing on after dawn, with no clock."
        : "The clock stops while you’re here. " +
          clockText(s.limit - s.elapsed) +
          " left until dawn.") +
      " Progress is saved on this device.</p>",
    "journal paused",
    "Night Shift",
  );
  const picture = document.createElement("div");
  picture.className = "picture";
  picture.setAttribute("role", "group");
  picture.setAttribute("aria-labelledby", "picture-label");
  picture.innerHTML =
    '<span id="picture-label">Picture</span><div class="picture-choice"></div><p class="picture-note"></p>';
  const notes = {
    smooth:
      "Smooth: the picture gets softer on a slow computer. Walking stays fluid.",
    sharp: "Sharp: full resolution on any computer. Walking may be choppy on a slow one.",
  };
  const choice = picture.querySelector(".picture-choice");
  const paint = () => {
    const now = room.quality();
    for (const b of choice.children)
      b.setAttribute("aria-pressed", String(b.dataset.mode === now));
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
      sound("switch");
      paint();
    };
    choice.append(b);
  }
  action("Resume", dismiss);
  action("Controls", () => controls(pause));
  if (lesson) action("Score code", scorePage);
  action("Restart", () => {
    show(
      "New investigation?",
      "<p>This replaces the current case with new evidence and different combinations.</p>",
      "journal paused",
    );
    action("Start over", () => begin(fresh()));
    action("Cancel", pause);
  });
  // Resume and the rest stay above the settings, in sight on a short screen.
  article.append(hands.report(), picture, lookSetting(() => sound("switch")), voice.setting(() => sound("switch")));
  paint();
  if (!document.getElementById("room-assets"))
    article.insertAdjacentHTML(
      "beforeend",
      '<a href="index.html">Room menu</a>',
    );
}
function complete() {
  s.escaped = true;
  save();
  finish = true;
  $("#hud").hidden = true;
  sound("end");
  const named = s.accused === null ? null : staff[c.suspects[s.accused]][0];
  const right = s.accused === c.culprit;
  const culprit = staff[c.suspects[c.culprit]][0];
  const tallies = c.crew.filter((i) => s.seen.includes("tally-" + i)).length;
  const proof = s.seen.includes("claim");
  const whole =
    s.sent &&
    s.items.includes("register") &&
    proof &&
    right &&
    tallies === talliesPerCase;
  const [, , , price] = staff[c.suspects[c.culprit]];
  const coda =
    named === null
      ? " Whoever warned Hale is still at their desk in the morning."
      : right
        ? " By nine, " + named + " is explaining a sealed letter to a union official and a constable. The price was " + price + "."
        : " You named " + named + ". It was " + culprit + " who warned Hale, and they watch the boat leave from an upstairs window.";
  const ending = whole
    ? [
        "All hands",
        "The " +
          c.boat +
          " takes you, Ada and the register past the basin, where a steamer called Halcyon lies with ARGOSY still showing under the paint. The wires are out, and the Lloyd’s settlement is in Ada’s coat. Nobody pays Hale at noon. The twelve are paid that afternoon, out of his own case. The informer was " +
          culprit +
          ", and the price was " +
          price +
          ". Ada reads the names aloud, one for each bridge.",
      ]
    : s.sent
    ? [
        "On the record",
        "As the " +
          c.boat +
          " pulls away, Ada holds up two receipts. The union has the names. The evening press has the figures. By the time Hale reaches Calais, twelve people who drowned on Tuesday are waiting at the pay office.",
      ]
    : s.items.includes("register")
      ? [
          "The last copy",
          "You hand Ada the register as the " +
            c.boat +
            " leaves the landing. She counts the signatures twice. “We can prove it now.” She tucks the only copy inside her coat and keeps both hands on it all the way to Tower Pier.",
        ]
      : [
          "Empty hands",
          "The launch slips into the current. Ada sees your empty hands and turns back to the water. Behind you, somebody puts a match to the brazier.",
        ];
  if (!whole) {
    ending[1] += coda;
    if (proof)
      ending[1] +=
        " The Lloyd’s settlement goes with you. Someone at the underwriters will want to see it before noon.";
  }
  if (s.weighed)
    ending[1] += " You also tell them what the sample bar really weighs. The machine parts were never worth a penny.";
  const id = whole ? "all" : s.sent ? "sent" : s.items.includes("register") ? "copy" : "empty";
  // An ending counts only if it beat the dawn.
  if (!s.untimed && !roll.endings.includes(id)) roll.endings.push(id);
  if (right) roll.exposed++;
  saveRoll(roll);
  finishWith(ending, tallies);
  speak(
    {
      all: ["ada-proof", "ada-names"],
      sent: ["ada-sent"],
      copy: ["ada-proof"],
      empty: ["ada-empty"],
    }[id],
    0.9,
  );
}
function finishWith(ending, tallies) {
  s.last = [ending, tallies];
  save();
  show(
    ending[0],
    "<p>" +
      ending[1] +
      '</p><p class="summary">' +
      (s.untimed
        ? "After dawn, without the clock"
        : clockText(s.limit - s.elapsed) + " before dawn") +
      " &nbsp; · &nbsp; " +
      count(s.hintLog.length, "hint") +
      " &nbsp; · &nbsp; " +
      (s.sent ? "Two cables sent" : "No cables sent") +
      " &nbsp; · &nbsp; " +
      tallies +
      " of " +
      talliesPerCase +
      " tallies &nbsp; · &nbsp; Endings " +
      roll.endings.length +
      " of " +
      endings.length +
      "</p>" +
      scoreCard(ending[0]) +
      lessonReport(),
    "journal ending",
    "London &nbsp; • &nbsp; 20 November 1936",
  );
  action("Crew roll", () => crewRoll(() => finishWith(ending, tallies)));
  action("New case", () => begin(fresh()));
  menuLink();
}
function menuLink() {
  if (!document.getElementById("room-assets"))
    article.insertAdjacentHTML(
      "beforeend",
      '<a href="index.html">Room menu</a>',
    );
}
// Dawn is the deadline: sunrise at 7.21. Hale’s car comes at a quarter past
// seven, and he burns the register on the quay before the eight o’clock boat.
// The countdown runs while papers are open but stops in the pause menu.
const endings = ["all", "sent", "copy", "empty", "wired", "caught"];
const paces = [45, 60, 90];
let pace = 60;
try {
  pace = Number(localStorage.getItem("night-shift-pace")) || 60;
} catch {}
function clockText(seconds) {
  const t = Math.max(0, Math.ceil(seconds));
  return Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
}
const warnings = [
  [1800, "Half an hour until dawn. The mist over the river is turning grey."],
  [900, "A quarter of an hour left. Somebody is putting out the lamps along the far bank."],
  [300, "Five minutes. A car has stopped at the street door."],
  [60, "One minute. A key is turning in the street door."],
];
function tick() {
  const dawn = $("#dawn");
  if (!s || finish || s.escaped) return;
  dawn.hidden = !!s.untimed;
  if (s.untimed) return;
  const left = s.limit - s.elapsed;
  dawn.querySelector("b").textContent = clockText(left);
  dawn.classList.toggle("late", left <= 600);
  dawn.classList.toggle("last", left <= 120);
  for (const [at, text] of warnings)
    if (left <= at && left > at - 30 && !s.warned.includes(at)) {
      s.warned.push(at);
      sound("clock");
      toast(text);
      save();
    }
  if (left <= 0 && !(dialog.open && dialog.classList.contains("paused")))
    dawnBreaks();
}
setInterval(tick, 250);
// Time running out with the register in the bag, or with the names already on
// the wire, isn’t the same as losing everything.
function dawnBreaks() {
  s.escaped = true;
  s.over = "dawn";
  save();
  finish = true;
  $("#hud").hidden = true;
  sound("busy");
  const seed = s.seed;
  const has = s.items.includes("register");
  const id = s.sent ? "wired" : has ? "caught" : null;
  const [title, text, line] = s.sent
    ? [
        "On the wire",
        "Hale is waiting at the quay door with his hat still on. " +
          said("hale-wired") +
          " He walks the register out to Stage 4 himself and drops it on the watchman’s brazier. He doesn’t ask about the relays. The names are already out, and by noon there’s a reporter on the step and a stop on the payment. The book is ash. The twelve are not.",
        "hale-wired",
      ]
    : has
      ? [
          "Caught with it",
          "The street door opens before you reach the river. " +
            said("hale-caught") +
            " He turns to the last page, finds the green signature, and tears it out first. The register burns on the watchman’s brazier while the Calais boat gets up steam.",
          "hale-caught",
        ]
      : [
          "Dawn",
          "Hale lets himself in with his own key, sees the open drawers and hangs up his hat. " +
            said("hale-empty") +
            " He takes the case and the money and goes out by the quay. When the hooter sounds for the morning shift, the crew register is curling in the watchman’s brazier. On paper, twelve people have drowned.",
          "hale-empty",
        ];
  if (id && !roll.endings.includes(id)) {
    roll.endings.push(id);
    saveRoll(roll);
  }
  show(
    title,
    "<p>" +
      text +
      '</p><p class="summary">Out of time &nbsp; · &nbsp; ' +
      count(s.hintLog.length, "hint") +
      " &nbsp; · &nbsp; " +
      count(s.notebook.length, "note") +
      " kept &nbsp; · &nbsp; Endings " +
      roll.endings.length +
      " of " +
      endings.length +
      "</p>" +
      scoreCard(title) +
      lessonReport(),
    "journal ending",
    "London &nbsp; • &nbsp; 20 November 1936",
  );
  speak([line], 0.7);
  action("Carry on without the clock", () => {
    s.escaped = false;
    s.over = null;
    s.untimed = true;
    begin(s);
  });
  action("Try this case again", () => begin(newGame(seed)));
  action("New case", () => begin(fresh()));
  menuLink();
}
// New cases favour crew members who are still missing from the roll.
function fresh() {
  let best;
  for (let i = 0; i < 40; i++) {
    const game = newGame();
    const unseen = makeCase(game.seed).crew.filter(
      (n) => !roll.crew.includes(n),
    ).length;
    if (!best || unseen > best[0]) best = [unseen, game];
    if (unseen >= Math.min(3, crewSize - roll.crew.length)) break;
  }
  return best[1];
}
function interact(name, p) {
  const has = (id) => s.items.includes(id);
  if (search(name, p)) return save();
  if (name.startsWith("desk-") || name.startsWith("file-")) {
    const closing = s.drawers.includes(name);
    if (closing && name.startsWith("file-")) {
      const first = Number(name.slice(5));
      const centre = 1.303 - Math.floor(first / 250) * 0.231;
      // At eye level the lip hides most of the cards. The brass label
      // also lets you browse a pulled tray. Its handle closes it.
      if (p.y > centre + 0.012) return puzzles.cards(first);
    }
    // Small props are easier to hit through the tray than on their own.
    const inside = c.drawers[name];
    if (closing && inside && p.z > -1.64) {
      if (inside === "winder") {
        if (!has("winder")) return take("winder");
      } else return interact(inside, p);
    }
    // A lower tray cannot be searched through the base of a higher open one.
    s.drawers = s.drawers.filter(
      (id) => id.split("-")[0] !== name.split("-")[0],
    );
    if (!closing) s.drawers.push(name);
    if (!closing && name.startsWith("file-")) {
      const start = Number(name.slice(5));
      toast(
        "Crew files " +
          String(start).padStart(3, "0") +
          " – " +
          String(start + 49).padStart(3, "0"),
      );
    }
    sound("drawer");
  } else if (name.startsWith("signal-")) {
    if (s.called) return toast("The pilot has seen the signal.");
    const i = Number(name.slice(7));
    const value = (s.signals[i] = (s.signals[i] + 1) % 4);
    sound("switch");
    toast(
      lensNames[value] +
        (value ? " · " + value + (value === 1 ? " band" : " bands") : ""),
    );
  } else if (name.startsWith("cards-")) {
    const first = Number(name.slice(6));
    if (s.drawers.includes("file-" + first)) puzzles.cards(first);
  } else
    switch (name) {
      case "desk":
      case "chair":
      case "palm":
      case "ladder":
      case "west-case":
      case "window":
      case "coat":
      case "cupboard":
      case "freight":
      case "parcels":
      case "daybooks":
      case "stamp":
      case "inkwell":
      case "pen":
      case "gallery":
      case "calendar":
      case "ashtray":
      case "matchbook":
      case "photo":
      case "spike":
      case "newspaper":
      case "watch":
      case "binoculars":
      case "tide":
        look(name);
        break;
      case "spectacles":
      case "lenses":
        look("spectacles");
        break;
      case "saucer":
      case "cup":
        look("saucer");
        break;
      case "lamp":
        s.lamp = !s.lamp;
        sound("switch");
        break;
      case "letter":
        note("letter");
        break;
      case "ledger":
        note("ledger");
        break;
      case "ship":
        if (c.source === "ribbon") {
          look("ship-empty");
          break;
        }
        if (!has("grille")) take("grille");
        note("grille");
        break;
      case "books":
      case "cases":
        if (p.x < -1.68 && p.z < -2.57) note("logs");
        else look("books");
        break;
      case "winder":
        take(name);
        break;
      case "receiver":
      case "phone":
        puzzles.phone();
        break;
      case "clock":
      case "hour":
      case "minute":
      case "pendulum":
      case "clock-hatch":
        if (s.clockOpen && p.y < 0.66 && !has("office-key")) take("office-key");
        else puzzles.clock();
        break;
      case "office-key":
      case "gate-key":
        take(name);
        break;
      case "old-register":
        note(name);
        break;
      case "register":
        take(name);
        note("register");
        break;
      case "sight":
        if (onStation(s.player)) note("sight");
        else surveyHelp();
        break;
      case "sideboard-door-0":
      case "sideboard-door-1":
        s.cupboardOpen = !s.cupboardOpen;
        sound("drawer");
        break;
      case "lining":
        if (!s.trunkOpen) break;
        if (!has("register")) {
          toast("The register lies across the green baize.");
          break;
        }
        s.liningOpen = !s.liningOpen;
        sound("drawer");
        if (s.liningOpen && !s.seen.includes("claim"))
          toast("The baize lifts away. The case has a false bottom.");
        break;
      case "claim":
        note("claim");
        break;
      case "trunk":
      case "trunk-lid":
        if (!s.trunkOpen) puzzles.trunk();
        else
          toast(
            has("register")
              ? s.liningOpen
                ? "A false bottom, packed with banknotes."
                : "Only the lining remains. One corner of the baize has a ribbon tab."
              : "Something lies beneath the straps.",
          );
        break;
      case "lock":
      case "safe":
        if (!s.safeOpen) puzzles.combination();
        else toast("The door is open.");
        break;
      case "office-door":
      case "exit-frame":
        if (s.officeOpen) break;
        if (has("office-key")) {
          warded("door", "The office door", "Brass latch", () => {
            s.officeOpen = true;
            sound("door");
            save();
            if (lesson) dismiss();
          });
        } else {
          sound("busy");
          toast("The brass latch won’t turn.");
        }
        break;
      case "gate":
        if (s.gateOpen) break;
        if (!has("gate-key")) {
          sound("busy");
          toast("Locked. The plate is stamped STERLING.");
        } else if (!ward.ready("gate"))
          warded("gate", "The quay door", "Sterling lock", () => {
            dismiss();
            interact("gate", p);
          });
        else if (!has("register")) {
          show(
            "Leave empty-handed?",
            "<p>You have the key, but the crew register is still in the building.</p>",
            "journal",
            "The quay",
          );
          action("Go back", dismiss);
          action("Open anyway", () => {
            s.gateOpen = true;
            save();
            sound("door");
            dismiss();
          });
        } else {
          s.gateOpen = true;
          sound("door");
        }
        break;
      case "switchboard":
        puzzles.switchboard();
        break;
      case "bell":
        sound("bell");
        if (s.called) toast("The " + c.boat + " is here.");
        else if (!ward.ready("signal"))
          warded("signal", "The signal bell", "Landing stage", () => {
            dismiss();
            interact("bell", p);
          });
        else if (
          ward.quick ||
          s.signals.every((setting, i) => setting === c.signal[i])
        ) {
          s.called = true;
          toast("A whistle answers from the river.");
        } else toast("The bell echoes. No answer.");
        break;
      case "launch":
        if (s.called)
          lastSlips(() => {
          show(
            "The " + c.boat,
            "<p>Ada holds out her hand. The tide is turning.</p><p>" +
              said(has("register") ? "ada-book" : "ada-none") +
              "</p>",
            "journal",
            "Stage 4 &nbsp; • &nbsp; First light",
          );
          speak([has("register") ? "ada-book" : "ada-none"], 0.2);
          action("Board and leave", complete);
          action("Stay on the quay", dismiss);
          });
        break;
      case "chart":
        note("chart");
        break;
      case "sideboard":
        note("times");
        break;
      case "spools":
        if (c.source === "ribbon") note("ribbon");
        else look("spools-dry");
        break;
      case "cabinet":
        note("roster");
        break;
      default:
        if (docs[name]) note(name);
        else toast("Nothing here moves.");
    }
  save();
}
function begin(state) {
  finish = false;
  dismiss();
  toast("");
  s = state;
  c = makeCase(s.seed, s.edition);
  docs = documents(c);
  docs.blotter = [
    "The blotter, in the mirror",
    '<p class="hand">The sample must never go on the scales. &nbsp; H.H.</p><p>It is Mr Hale’s writing. The only sample in the office is the bar of gunmetal he shows the insurers. There is a balance on top of the filing cabinet. Its brass weights have wandered off around the office.</p>',
    "paper",
  ];
  docs.sample = [
    "Seven pounds, it says",
    "<p>The bar is stamped <b>7 LB</b>. The scales say <b>" +
      trueWeight(s) +
      " LB</b>.</p><p>It isn’t gunmetal at all. It is something cheap and light with a yellow skin. The insurers paid for a hold full of this. Harry Brooks said the crates rang hollow.</p><p>That is one more thing Hale can’t explain.</p>",
    "paper",
  ];
  const decoy = decoys(c, s.seed);
  views = sights(c, decoy);
  // A brand-new case takes the chosen length of night.
  if (!s.elapsed && !s.seen.length) s.limit = (lesson?.minutes || pace) * 60;
  // Each attempt shuffles the teacher's questions afresh.
  if (lesson && !s.quiz)
    s.quiz = newQuiz(crypto.getRandomValues(new Uint32Array(1))[0], lesson);
  puzzles = mechanisms({
    state: s,
    puzzle: c,
    show,
    action,
    dismiss,
    learn,
    note,
    sound,
    toast,
    save,
    ward,
    speak,
  });
  $("#welcome").hidden = true;
  $("#hud").hidden = false;
  tick();
  document.body.classList.remove("menu");
  $("#audio").setAttribute("aria-pressed", String(startSound()));
  room.apply(s, c);
  hands.load(s);
  room.decoy(decoy);
  $("#room").focus({ preventScroll: true });
  $("#basics").classList.remove("fade");
  clearTimeout(basicsTimer);
  basicsTimer = setTimeout(() => $("#basics").classList.add("fade"), 6500);
  save();
}
$("#notes").onclick = journal;
$("#pause").onclick = pause;
$("#audio").onclick = (e) =>
  e.currentTarget.setAttribute("aria-pressed", String(toggleSound()));
window.addEventListener("pagehide", save);
document.addEventListener("visibilitychange", save);
// The office takes a while to download. The menu works straight away, and
// pressing Enter early opens a briefing with the controls and a progress bar
// until the office is ready.
const brief = $("#brief");
const go = $("#brief-go");
const meter = brief.querySelector(".meter");
const status = $("#brief-status");
let ready = false,
  failed = false,
  returnFocus = null;
const resume = saved && !saved.escaped;
let atEnding = !!saved?.escaped && (saved.over === "dawn" || Array.isArray(saved.last));
const newLabel = "Enter office";
const startLabel = resume ? "Continue case" : atEnding ? "Read the ending" : newLabel;
function startGame() {
  if (!ready) return openBrief();
  closeBrief(false);
  if (atEnding) {
    atEnding = false;
    begin(saved);
    if (saved.over === "dawn") return dawnBreaks();
    finish = true;
    $("#hud").hidden = true;
    return finishWith(...saved.last);
  }
  begin(resume ? saved : fresh());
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
    status.textContent =
      "Opening the archive… " + (loaded / 1048576).toFixed(1) + " MB";
    return;
  }
  // The download is most of the wait. The last tenth is building the room.
  const done = Math.round((loaded / total) * 90);
  meter.style.setProperty("--done", done + "%");
  meter.setAttribute("aria-valuenow", String(done));
  status.textContent =
    loaded < total
      ? "Opening the archive… " +
        (loaded / 1048576).toFixed(1) +
        " of " +
        (total / 1048576).toFixed(1) +
        " MB"
      : "Laying out the office…";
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
  if (roll.crew.length || roll.endings.length)
    $("#roll").textContent =
      "The Twelve: " +
      roll.crew.length +
      " of " +
      crewSize +
      " found · Endings: " +
      roll.endings.length +
      " of " +
      endings.length;
  const picker = $("#pace");
  for (const minutes of paces) {
    const b = document.createElement("button");
    b.textContent = minutes + " min";
    b.setAttribute("aria-pressed", String(minutes === pace));
    b.onclick = () => {
      pace = minutes;
      try {
        localStorage.setItem("night-shift-pace", String(pace));
      } catch {}
      for (const other of picker.querySelectorAll("button"))
        other.setAttribute("aria-pressed", String(other === b));
    };
    picker.append(b);
  }
  picker.parentElement.hidden = !!resume || !!lesson;
  if (lesson) {
    const n = lesson.questions.length;
    picker.parentElement.insertAdjacentHTML(
      "afterend",
      '<p class="lesson-note">' +
        (lesson.title ? "<b>" + escapeHTML(lesson.title) + "</b> &nbsp;·&nbsp; " : "") +
        n +
        " questions &nbsp;·&nbsp; " +
        (lesson.mode === "quick"
          ? "Quick: answer Ada’s slips to open the locks"
          : "Layered: solve each lock and answer Ada’s slip") +
        " &nbsp;·&nbsp; " +
        lesson.minutes +
        " minutes until dawn</p>",
    );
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
    });
    const scales = balance();
    hands = await carry({
      view: room,
      model: room.model,
      file: FILE,
      list,
      dress,
      sockets: scales.sockets,
      fixtures: fixtures(),
      save,
      sound,
      toast,
      voice,
      verb: (held, hit) => (held === "blotter" && hit.thing === "mirror" ? "Hold the blotter up to the mirror" : ""),
      use(held, hit) {
        if (held === "blotter" && hit.thing === "mirror") return note("blotter"), true;
        if (hit.name !== "scale") return false;
        if (!held) toast(scales.say(s));
        return !held;
      },
      moved(id, from, to) {
        if (to?.in && scales.weighed(s) && !s.weighed) {
          s.weighed = true;
          setTimeout(() => !dialog.open && note("sample"), 1300);
        }
      },
      step: (state, dt, now, api) => scales.step(state, dt, matchMedia("(prefers-reduced-motion: reduce)").matches, api),
    });
    scales.mount(hands);
    room.extend(hands);
    window.archive = { room, state: () => s, hands, scales };
    ready = true;
    meter.classList.remove("busy");
    meter.style.setProperty("--done", "100%");
    meter.setAttribute("aria-valuenow", "100");
    status.textContent = "The office is ready.";
    go.disabled = false;
    if (!brief.hidden) go.focus({ preventScroll: true });
  } catch (error) {
    console.error(error);
    failed = true;
    $("#fresh")?.remove();
    const message = loadMessage(error, "The office couldn’t load. Use a WebGL browser and make sure all game files are available.");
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
