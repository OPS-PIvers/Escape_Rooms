import { createView } from "./archiveView.js";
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
  diagram,
  spots,
  staff,
  traits,
  crewSize,
  talliesPerCase,
  readRoll,
  saveRoll,
} from "./archiveCase.js";
import { mechanisms } from "./archivePuzzles.js";
import { sound, toggleSound, startSound } from "./archiveSound.js";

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
  "gate-key": "Quay key",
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
    "Logs every lamp lit in the building. Last night the director’s lamp burned until three, and the grate was still warm at six.",
  ],
  [
    "Ada Ward",
    "Signal clerk",
    "Took down every message the Argosy never sent. When the others were struck off, she was the one who wired for help.",
  ],
];
const epilogue =
  "The twelve were written off as drowned so the Mercantile Line could claim the Argosy lost with all hands. Lloyd’s paid £84,000 on a ship that never left the basin. The wages the crew were owed went into the same case Hale carries to Calais.";
const particular = {
  ink: (v) => traits.ink[v] + " ink",
  hand: (v) => traits.hand[v] + "-handed",
  habit: (v) => traits.habit[v],
  shift: (v) => (v ? "until 7 p.m." : "until 5 p.m."),
};
let room,
  roll = readRoll(),
  s,
  c,
  puzzles,
  docs,
  timer,
  basicsTimer,
  finish = false;
const saved = readGame();
function save() {
  if (s) saveGame(s);
}
function toast(text) {
  clearTimeout(timer);
  $("#toast").textContent = text;
  if (text) timer = setTimeout(() => ($("#toast").textContent = ""), 3500);
}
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
  save();
  room?.mark();
});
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
function documents(data) {
  const route = data.route.map((i) => lights[i][0]).join(" · ");
  const wire = hourText(data.hamburg);
  const where = data.source === "ribbon"
    ? "Hale’s typist struck my number from the crew index. Her ribbon remembers it."
    : "My number’s under the only Argosy that never went to sea.";
  const suspects = data.suspects.map((i) => staff[i]);
  const clueText = {
    ink: (v) =>
      "<p>A corner of an envelope addressed to “Mr H. Hale, Private”. The few words left are written in <b>" +
      traits.ink[v] +
      "</b> ink.</p><p class=\"marginal\">…has the register copied. She means to send it tonight. — A friend</p>",
    hand: (v) =>
      v
        ? "<p>A blotting sheet from the general office. The tip-off has been blotted backwards. The strokes lean forward and are clean. A <b>right-handed</b> writer.</p>"
        : "<p>A blotting sheet from the general office. The tip-off has been blotted backwards. Every line is smeared where the writer’s hand followed the pen. A <b>left-handed</b> writer.</p>",
    habit: (v) =>
      "<p>The informer’s note to Hale, crumpled into a ball. " +
      [
        "It reeks of <b>pipe</b> tobacco.",
        "A <b>cigarette</b> has burned through one corner.",
        "Brown <b>snuff</b> has collected in the fold.",
        "It was wrapped round a <b>peppermint</b>, still sticky.",
      ][v] +
      "</p>",
    shift: (v) =>
      "<p>The porter’s lodge book. “Sealed letter for Mr Hale, handed in at " +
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
      "<p>A personnel ledger, wedged above the file drawers. Four names are marked in pencil.</p><table class=\"roster\"><tr><th></th><th>Ink</th><th>Hand</th><th>Habit</th><th>Leaves</th></tr>" +
        suspects
          .map(
            ([name, role], i) =>
              "<tr><td><b>" +
              name +
              "</b><br><small>" +
              role +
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
        "</table><p class=\"marginal\">One of these told Hale about the copy. — A.</p>",
      "paper",
      "Mercantile Line &nbsp; • &nbsp; Personnel",
    ],
    ribbon: [
      "A spent ribbon",
      '<p>The last thing Hale’s typist wrote is pressed into the ribbon, back to front. Slide it along to read.</p><div class="ribbon"><div class="tape">' +
        "MEMO TO MR HALE &nbsp; · &nbsp; NIGHT CREW STRUCK FROM INDEX AS INSTRUCTED &nbsp; · &nbsp; " +
        data.ribbon
          .map(([name, n]) => name + " &nbsp;FILE " + n)
          .join(" &nbsp; · &nbsp; ") +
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
    extra["tally-" + i] = [
      name,
      "<p class=\"file-note\">Dock tally No. " +
        (i + 1) +
        " &nbsp; · &nbsp; " +
        role +
        "</p><p>" +
        story +
        "</p>",
      "journal",
      "The Twelve &nbsp; • &nbsp; " + (i + 1) + " of " + crewSize,
    ];
  });
  extra.claim = [
    "Lloyd’s of London",
    '<p class="file-note">TOTAL LOSS SETTLED<br><br>SS Argosy, Mercantile Line<br>Lost with all hands off Ushant, 17 November 1936<br><br>Hull, cargo and crew: £84,000<br>Payable to H. Hale, Director</p><p>Beneath the envelope, banded bundles of notes. A pencilled slip on top reads “Wages, night crew. Not to be issued.”</p><p class="marginal">She never left the basin. — A.</p>',
    "folder",
    "Underwriting Room &nbsp; • &nbsp; Settlement",
  ];
  return {
    ...extra,
    letter: [
      "London Mercantile Line",
      '<div class="station">WEST INDIA DOCKS &nbsp; • &nbsp; LONDON E.14</div><div class="date">19 November 1936</div><p>He’s erased the whole night crew. Twelve of us. I wired from ' +
        data.city.city +
        " before the relief. The master clock stopped the moment the watch changed.<br><br>" +
        where +
        '<br><br>Someone in this office told him about the copy. Find out who.</p><div class="sign">Ada Ward</div><div class="wax" aria-hidden="true">A</div>',
      "letter",
      anchor,
    ],
    telegram: [
      data.city.office,
      '<p class="file-note">' +
        data.city.desk +
        "<br>19 NOV &nbsp; " +
        wire +
        " &nbsp; LOCAL<br><br>RELIEF IN " +
        data.interval +
        ' MINUTES STOP<br>KEEP BOTH COPIES STOP<br><br>WARD</p><p class="stamped">Received</p>',
      "folder",
      "Overseas telegram",
    ],
    times: [
      "Winter time",
      "<table><tr><td>Lisbon</td><td>GMT</td></tr><tr><td>London</td><td>GMT</td></tr><tr><td>Hamburg</td><td>GMT + 1 hour</td></tr><tr><td>Port Said</td><td>GMT + 2 hours</td></tr></table><p>All cables bear the sender’s local time.</p>",
      "paper",
      "Cable office &nbsp; • &nbsp; 1936",
    ],
    repair: [
      "Service docket",
      '<p class="file-note">Longcase, director’s office<br><br>The extra catch remembers when the movement stopped. Return both hands to that instant before winding. The little door beneath the weights will then release.</p>',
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
      "<p>Three damp tickets for SS Argosy. Each carries the same name in a different hand.</p>",
      "paper",
      "West India Docks",
    ],
    logs: [
      "Argosy",
      "<p>18 November. Cast off with her bow to the <b>" +
        compass[data.start] +
        "</b>.</p><p>At the bell, one quarter turn to <b>" +
        (data.turn === 1 ? "starboard" : "port") +
        '</b>. Reversed our heading in the basin before tying up. No further orders.</p><p class="marginal">Stow the plate as she lies at berth. North at the head of the cargo sheet.</p>',
      "journal",
      "Last watch &nbsp; • &nbsp; Deck log",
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
      '<p>“Ward here. You got through.”</p><p>“Hale resets the Sterling for each crossing. Three legs, three courses. Last night we passed these lights, in this order.”</p><p class="route">' +
        route +
        "</p><p>“The pilots left their charts in the gallery. Check the date on the register. I signed this year’s in green ink.”</p>",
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
      '<p>Both outgoing lines have been cut. No receipts from the press or the union until all sixteen relays carry current.</p><p class="marginal">A book can go missing. Two independent copies can’t. — A.</p>',
      "paper",
      "Cable office &nbsp; • &nbsp; Outgoing",
    ],
    painting: [
      "The Argosy",
      "<p>The ship in the portrait matches the model over the director’s shelves. A second brass plate reads “Course changes at every light.”</p>",
      "journal",
      "Oil on canvas &nbsp; • &nbsp; 1914",
    ],
    map: [
      "Shipping lanes",
      '<p>An old North Atlantic chart, years out of date. A pencil note runs along the margin.</p><p class="marginal">Pilotage charts moved to the cable gallery.</p>',
      "paper",
      "Office chart",
    ],
    "old-register": [
      "Crew register, 1914–22",
      '<p>The book ends fourteen years too early. Someone tucked a luggage receipt into the spine. <em>H. Hale, Calais, 06.00.</em></p><p class="marginal">He’s taking November with him. I saw him set the three wheels from the survey board. The old pilot’s trick. One knee on the brass rose, both crosses true. — A.</p>',
      "journal",
      "Sterling &nbsp; • &nbsp; Red morocco",
    ],
    sight: [
      "Survey sketch",
      '<p>With the two crosses centred, I can see a single figure in each brass ring.</p><div class="survey-rings">' +
        data.wheels.map((n) => "<b>" + n + "</b>").join("") +
        '</div><p class="marginal">Port to starboard, I to III.</p>',
      "journal",
      "Field journal &nbsp; • &nbsp; Cable gallery",
    ],
    register: [
      "Crew register, 1936",
      '<p>The original lists twelve night workers aboard the Argosy. Each signed beside a column of unpaid wages. Ada Ward is the last.</p><p class="marginal">I’ll wait by the river. Call the ' +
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
function note(id) {
  learn(id);
  sound("paper");
  if (id === "ledger") return puzzles.ledger();
  if (id === "chart") return puzzles.chart();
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
  action("Put away", dismiss);
}
function controls(back) {
  show(
    "How to play",
    '<p>Search the office and find a way out with the crew register. Things inside drawers stay hidden until you open them. Clues have no markers.</p><p class="mouse"><b>WASD</b> to walk. Drag to look or use <b>M</b> for mouse look. Click something within reach or aim and press <b>E</b>.</p><p class="mouse">Arrow keys move and turn. Page Up and Page Down tilt your view. <b>C</b> crouches, <b>F</b> switches the torch, <b>Z</b> zooms. Hold Shift to move faster.</p><p class="touch">Use the left pad to walk. Swipe elsewhere to look. Tap something nearby or aim and tap the hand. The crouching figure lowers your view.</p><p>Each case changes where things are and how the clues connect. Off the main trail, the night crew’s dock tallies and evidence against an informant are tucked into, under and behind the furniture. Some only turn up when you crouch.</p><p>Open the journal for your finds or optional hints. Progress saves on this device.</p>',
    "journal",
    "Night Shift",
  );
  if (back === pause) dialog.classList.add("paused");
  action(back ? "Back" : "Got it", back || dismiss);
}
function hints() {
  show(
    "A nudge",
    "<p>Choose the part you’re stuck on. Each page starts with a small hint.</p>",
    "journal",
    "Optional help",
  );
  const drawerOf = (item) => {
    const [, side, level] = Object.keys(c.drawers)
      .find((d) => c.drawers[d] === item)
      .split("-");
    return ["bottom", "middle", "top"][level] + " " + ["left", "right"][side];
  };
  const hidden = Object.keys(c.secrets).filter((k) => !s.found.includes(k));
  const areas = ["office", "gallery", "quay"]
    .map((area) => [
      area,
      hidden.filter((k) => spots.find((spot) => spot[0] === k)[1] === area)
        .length,
    ])
    .filter(([, n]) => n);
  const plate =
    c.source === "ribbon"
      ? [
          "The crew number",
          "Ada says the typist’s ribbon remembers her number.",
          "Find the used typewriter ribbon in the desk. Its impression reads back to front.",
          "The " +
            drawerOf("spools") +
            " drawer holds the ribbon. Ward’s line reads FILE " +
            c.file +
            ".",
        ]
      : [
          "The plate",
          "Which Argosy has never been in the water?",
          "There’s a ship model on the right bookcase by the window. The voyage logs across the window describe her final heading.",
          "Take the grille from the ship. Lay it on the cargo form beneath the letter and turn the bow " +
            compass[c.heading] +
            ". Read the windows I, II, III.",
        ];
  const topics = [
    [
      "Finding my feet",
      "Search high and low. Pieces of furniture can hold other objects.",
      "The desk has six working drawers. Use C or the crouch button to look inside a low one.",
      "Look on the desk for a sealed letter. The " +
        drawerOf("telegram") +
        " drawer holds a telegram. The " +
        drawerOf("winder") +
        " holds a winder.",
    ],
    [
      "The clock",
      "Ada remembers the exact event that stopped it.",
      "The " +
        c.city.city +
        " telegram precedes the relief. Correct its local time for London, then add the delay. Check the little table next to the clock.",
      "Set the hands to " +
        hourText(c.solution || 720) +
        ". Wind with the tool in the " +
        drawerOf("winder") +
        " desk drawer. Crouch and take the latchkey from below the pendulum.",
    ],
    plate,
    [
      "Crew records",
      "The filing drawers are organized in ranges. You’ll need a single crew number.",
      "Use the crew number to choose a drawer. Look into it, then find the matching card. Try shading the page.",
      "Find file " +
        c.file +
        " in drawer " +
        Math.floor(c.file / 50) * 50 +
        "–" +
        (Math.floor(c.file / 50) * 50 + 49) +
        ". The private phone extension revealed by shading is " +
        c.extension +
        ".",
    ],
    [
      "The Sterling",
      "The company has its own internal telephone exchange. A crew member knows the crossing.",
      "Lay the plotter between successive lights from the call on the pilot chart past the office door. Read each bearing like a clock. Follow the engraved turns.",
      "Dial right to " +
        c.bearings[0] +
        ", left to " +
        c.bearings[1] +
        ", then right to " +
        c.bearings[2] +
        ". Set each stop. Examine the red book and take the brass key beside it.",
    ],
    [
      "The missing year",
      "Check the dates in the safe. Where would a man keep something he wants to take abroad?",
      "Look at the instrument opposite the pilot chart. Crouch on the brass compass in the carpet and look through the three rings. Examine the board from there to sketch what you see.",
      "The leather case sits on the floor beside the filing cabinet. Set its wheels to " +
        c.wheels.join(" · ") +
        ", release the catches, then take the green book.",
    ],
    [
      "The cable relay",
      "Transmission is optional. The crew want a second copy outside Hale’s control.",
      "The current enters on the left. Rotate the three-way contact so it forks to the two receivers. Test for unconnected ends.",
      'Match these contacts, test the line, then transmit with the register in your bag.<span class="circuit">' +
        diagram(c.wiring) +
        "</span>",
    ],
    [
      "The landing",
      "Ada left a line in the original register. There’s a notice on the right-hand wall of the landing.",
      "Read the lamps as the pilot will see them. When you look out from the quay the order is reversed.",
      "Face the water. From your left to your right, set the lamps to " +
        c.signal.map((value) => lensNames[value]).join(", ") +
        ". Ring the brass bell and board the " +
        c.boat +
        ".",
    ],
    [
      "The informant",
      "Ada’s letter says someone in the office warned Hale. The filing cabinet holds more than crew cards.",
      "Read the staff particulars wedged above the file drawers. Three pieces of the informer’s evidence are hidden around the building. Each one rules people out.",
      "Tonight’s evidence: " +
        c.clues
          .map(([kind, value]) => particular[kind](value))
          .join(", ") +
        ". The informant is " +
        staff[c.suspects[c.culprit]][0] +
        ". Name them in the journal.",
    ],
    [
      "Hidden things",
      "Optional. Things are tucked into, under and behind the furniture. Doors and linings open. Examine everything that looks ordinary.",
      (s.seen.includes("claim")
        ? ""
        : "Hale’s leather case has more than one floor. Lift the baize once the register is out. ") +
        (hidden.length
        ? "Still hidden: " +
          areas
            .map(([area, n]) => n + " in the " + area)
            .join(", ") +
          ". Some places are low. Crouch to search them."
        : "You have found everything hidden in this case."),
      hidden.length
        ? "Search " +
          hidden
            .map((k) => spots.find((spot) => spot[0] === k)[2])
            .join("; ") +
          "."
        : "Start a new case to search for the rest of the Twelve.",
    ],
  ];
  for (const [name, ...steps] of topics)
    action(name, () => {
      let index = 0;
      function next() {
        s.hints++;
        save();
        show(
          name,
          "<p>" + steps[index] + "</p>",
          "journal",
          "Hint &nbsp; " + (index + 1) + " / 3",
        );
        if (index < 2)
          action(index === 1 ? "Reveal solution" : "More help", () => {
            index++;
            next();
          });
        action("Topics", hints);
      }
      next();
    });
  action("Back", journal);
}
function journal() {
  show(
    "Field journal",
    '<p class="mission">Get the original crew register out of the building.</p><h3>In your bag</h3><p class="items">' +
      (s.items.map((id) => itemNames[id]).join(" · ") || "Empty") +
      "</p><h3>Evidence</h3>",
    "journal notes",
    "London &nbsp; • &nbsp; 19 November 1936",
  );
  if (!s.seen.length)
    article.insertAdjacentHTML("beforeend", "<p>No notes yet.</p>");
  for (const id of s.seen) {
    if (id.startsWith("tally-")) continue;
    const b = action(
      { ledger: "Inward cargo", chart: "Lower estuary" }[id] ||
        docs[id]?.[0] ||
        id,
      () => note(id),
    );
    b.className = "entry";
  }
  const tonight = c.crew.filter((i) => s.seen.includes("tally-" + i)).length;
  article.insertAdjacentHTML(
    "beforeend",
    "<h3>The Twelve</h3><p>" +
      (roll.crew.length
        ? roll.crew.length + " of " + crewSize + " dock tallies recovered across your cases. "
        : "Ada wrote of twelve. Their brass dock tallies are hidden around the building. ") +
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
    '<p>Night crew of the SS Argosy, struck off the register on 18 November.</p><table class="roll">' +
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
        "<p>Ada will take your word to the union. It can’t be taken back.</p>",
        "journal",
        "The informant",
      );
      action("Name them", () => {
        s.accused = i;
        sound("paper");
        save();
        journal();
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
    const [title, html, style, eyebrow] = docs["tally-" + value];
    show(
      title,
      '<p class="found">Found ' + where + ".</p>" + html,
      style,
      eyebrow,
    );
  } else {
    learn("clue-" + value);
    const [title, html, style, eyebrow] = docs["clue-" + value];
    show(
      title,
      '<p class="found">Found ' + where + ".</p>" + html,
      style,
      eyebrow,
    );
  }
  action("Put away", dismiss);
  return true;
}
function pause() {
  show(
    "Paused",
    "<p>Progress is saved on this device.</p>",
    "journal paused",
    "Night Shift",
  );
  action("Resume", dismiss);
  action("Controls", () => controls(pause));
  action("Restart", () => {
    show(
      "New investigation?",
      "<p>This replaces the current case with new evidence and different combinations.</p>",
      "journal paused",
    );
    action("Start over", () => begin(fresh()));
    action("Cancel", pause);
  });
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
  const coda =
    named === null
      ? " Whoever warned Hale is still at their desk in the morning."
      : right
        ? " By nine, " + named + " is explaining a sealed letter to a union official and a constable."
        : " You named " + named + ". It was " + culprit + " who warned Hale, and they watch the boat leave from an upstairs window.";
  const ending = whole
    ? [
        "All hands",
        "The " +
          c.boat +
          " carries you, Ada and the register past the basin where the Argosy still sits at her moorings. Every tally in your pocket is a name Hale tried to drown on paper. The cables are out, the Lloyd’s settlement is in Ada’s coat and " +
          culprit +
          " is exposed. By noon the underwriters want their £84,000 back and the crew will be paid from it. Ada reads the names aloud, one for each bridge.",
      ]
    : s.sent
    ? [
        "On the record",
        "As the " +
          c.boat +
          " pulls away, Ada holds up a cable receipt. The union has the names. The evening press has the figures. By the time the director reaches his desk, twelve families are waiting at the pay office.",
      ]
    : s.items.includes("register")
      ? [
          "The last copy",
          "You hand Ada the register as the " +
            c.boat +
            " leaves the landing. She counts the signatures twice. “We can prove it now.” She tucks the only copy inside her coat. The cable gallery stays silent.",
        ]
      : [
          "Empty hands",
          "The launch slips into the current. Ada sees your empty hands and turns back to the water. Somewhere behind you, twelve names go into the fire.",
        ];
  if (!whole) {
    ending[1] += coda;
    if (proof)
      ending[1] +=
        " The Lloyd’s settlement goes with you. Someone at the underwriters will want to see it.";
  }
  const id = whole ? "all" : s.sent ? "sent" : s.items.includes("register") ? "copy" : "empty";
  if (!roll.endings.includes(id)) roll.endings.push(id);
  if (right) roll.exposed++;
  saveRoll(roll);
  const elapsed = Math.floor(s.elapsed);
  show(
    ending[0],
    "<p>" +
      ending[1] +
      '</p><p class="summary">' +
      Math.floor(elapsed / 60) +
      " min " +
      String(elapsed % 60).padStart(2, "0") +
      " sec &nbsp; · &nbsp; " +
      s.hints +
      " hints &nbsp; · &nbsp; " +
      (s.sent ? "Two cables sent" : "No cables sent") +
      " &nbsp; · &nbsp; " +
      tallies +
      " of " +
      talliesPerCase +
      " tallies &nbsp; · &nbsp; Endings " +
      roll.endings.length +
      " of 4</p>",
    "journal ending",
    "London &nbsp; • &nbsp; 20 November 1936",
  );
  action("Crew roll", () => crewRoll(complete));
  action("New case", () => begin(fresh()));
  if (!document.getElementById("room-assets"))
    article.insertAdjacentHTML(
      "beforeend",
      '<a href="index.html">Room menu</a>',
    );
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
        toast(
          "A walnut pedestal desk. The carpet is worn through on the window side.",
        );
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
          toast(
            "The foot of the model lifts away. The recess beneath is empty, scratched where a plate was prised out.",
          );
          break;
        }
        if (!has("grille")) take("grille");
        note("grille");
        break;
      case "books":
      case "cases":
        if (p.x < -1.68 && p.z < -2.57) note("logs");
        else
          toast(
            "Bound copies of trade circulars. Salt-stained, mostly unread.",
          );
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
        else
          toast(
            s.player.crouch
              ? "The two crosses are off centre."
              : "The brass crosses sit below the painted pair.",
          );
        break;
      case "sideboard-door-0":
      case "sideboard-door-1":
        s.cupboardOpen = !s.cupboardOpen;
        sound("drawer");
        break;
      case "cupboard":
        toast(
          "Brandy, two pewter cups and a locked petty cash box. The tin is empty when you shake it.",
        );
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
          s.officeOpen = true;
          sound("door");
        } else {
          sound("busy");
          toast("The brass latch won’t turn.");
        }
        break;
      case "gate":
        if (s.gateOpen) break;
        if (!has("gate-key")) {
          sound("busy");
          toast("The lock is stamped STERLING.");
        } else if (!has("register")) {
          show(
            "Leave empty-handed?",
            "<p>You have the key, but the original register is still inside.</p>",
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
        else if (s.signals.every((setting, i) => setting === c.signal[i])) {
          s.called = true;
          toast("A whistle answers from the river.");
        } else toast("The bell echoes. No answer.");
        break;
      case "launch":
        if (s.called) {
          show(
            "The " + c.boat,
            "<p>Ada holds out her hand. The tide is turning.</p>",
            "journal",
            "Stage 4 &nbsp; • &nbsp; First light",
          );
          action("Board and leave", complete);
          action("Stay on the quay", dismiss);
        }
        break;
      case "freight":
        toast("A fresh customs stamp. These crates leave on the morning tide.");
        break;
      case "chart":
        note("chart");
        break;
      case "sideboard":
        note("times");
        break;
      case "spools":
        if (c.source === "ribbon") note("ribbon");
        else toast("Used typewriter ribbons. The ink has dried out.");
        break;
      case "cabinet":
        note("roster");
        break;
      case "saucer":
      case "cup":
        toast("The coffee is still warm.");
        break;
      case "stamp":
        toast("A rubber stamp. PAID IN FULL.");
        break;
      case "daybooks":
        toast("Three daybooks. The November pages have been cut away.");
        break;
      case "inkwell":
        toast("A ring of blue ink has dried around the stopper.");
        break;
      case "pen":
        toast("A cracked fountain pen. There’s still ink on the clip.");
        break;
      case "spectacles":
      case "lenses":
        toast(
          "Gold-rimmed reading glasses. One lens is much thicker than the other.",
        );
        break;
      case "parcels":
        toast("Customs declarations, tied in bundles by year.");
        break;
      case "coat":
        toast(
          "A folded ticket in the pocket. One seat on the first boat to Calais.",
        );
        break;
      case "window":
        toast("The sash is painted shut. There’s black water below.");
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
  });
  $("#welcome").hidden = true;
  $("#hud").hidden = false;
  document.body.classList.remove("menu");
  $("#audio").setAttribute("aria-pressed", String(startSound()));
  room.apply(s, c);
  $("#room").focus({ preventScroll: true });
  $("#basics").classList.remove("fade");
  clearTimeout(basicsTimer);
  basicsTimer = setTimeout(() => $("#basics").classList.add("fade"), 6500);
  save();
}
$("#notes").onclick = journal;
$("#pause").onclick = pause;
$("#guide").onclick = () => controls();
$("#audio").onclick = (e) =>
  e.currentTarget.setAttribute("aria-pressed", String(toggleSound()));
window.addEventListener("pagehide", save);
document.addEventListener("visibilitychange", save);
async function load() {
  try {
    room = await createView({ interact, sound, toast, pause, journal, save });
    if (roll.crew.length || roll.endings.length)
      $("#roll").textContent =
        "The Twelve: " +
        roll.crew.length +
        " of " +
        crewSize +
        " found · Endings: " +
        roll.endings.length +
        " of 4";
    const resume = saved && !saved.escaped;
    enter.disabled = false;
    enter.textContent = resume ? "Continue case" : "Enter office";
    enter.onclick = () => begin(resume ? saved : fresh());
  } catch (error) {
    console.error(error);
    $("#load").textContent =
      "The office couldn’t load. Use a WebGL browser and make sure all game files are available.";
    enter.textContent = "Try again";
    enter.disabled = false;
    enter.onclick = () => location.reload();
  }
}
load();
