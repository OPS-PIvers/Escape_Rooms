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
let room,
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
  return {
    letter: [
      "London Mercantile Line",
      '<div class="station">WEST INDIA DOCKS &nbsp; • &nbsp; LONDON E.14</div><div class="date">19 November 1936</div><p>He’s erased the whole night crew. Twelve of us. I wired from Hamburg before the relief. The master clock stopped the moment the watch changed.<br><br>My number’s under the only Argosy that never went to sea.</p><div class="sign">Ada Ward</div><div class="wax" aria-hidden="true">A</div>',
      "letter",
      anchor,
    ],
    telegram: [
      "Reichspost",
      '<p class="file-note">HAMBURG CENTRAL<br>19 NOV &nbsp; ' +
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
  action("Put away", dismiss);
}
function controls(back) {
  show(
    "How to play",
    '<p>Search the office and find a way out with the crew register. Things inside drawers stay hidden until you open them. Clues have no markers.</p><p class="mouse"><b>WASD</b> to walk. Drag to look or use <b>M</b> for mouse look. Click something within reach or aim and press <b>E</b>.</p><p class="mouse">Arrow keys move and turn. Page Up and Page Down tilt your view. <b>C</b> crouches, <b>F</b> switches the torch, <b>Z</b> zooms. Hold Shift to move faster.</p><p class="touch">Use the left pad to walk. Swipe elsewhere to look. Tap something nearby or aim and tap the hand. The crouching figure lowers your view.</p><p>Open the journal for your finds or optional hints. Progress saves on this device.</p>',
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
  const topics = [
    [
      "Finding my feet",
      "Search high and low. Pieces of furniture can hold other objects.",
      "The desk has six working drawers. Use C or the crouch button to look inside a low one.",
      "Look on the desk for a sealed letter. The top left drawer holds a telegram. The bottom right holds a winder.",
    ],
    [
      "The clock",
      "Ada remembers the exact event that stopped it.",
      "The Hamburg telegram precedes the relief. Correct its local time for London, then add the delay. Check the little table next to the clock.",
      "Set the hands to " +
        hourText(c.solution || 720) +
        ". Wind with the tool in the bottom right desk drawer. Crouch and take the latchkey from below the pendulum.",
    ],
    [
      "The plate",
      "Which Argosy has never been in the water?",
      "There’s a ship model on the right bookcase by the window. The voyage logs across the window describe her final heading.",
      "Take the grille from the ship. Lay it on the cargo form beneath the letter and turn the bow " +
        compass[c.heading] +
        ". Read the windows I, II, III.",
    ],
    [
      "Crew records",
      "The filing drawers are organized in ranges. You’ll need a single crew number.",
      "Use the grille result to choose a drawer. Look into it, then find the matching card. Try shading the page.",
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
    const b = action(
      { ledger: "Inward cargo", chart: "Lower estuary" }[id] ||
        docs[id]?.[0] ||
        id,
      () => note(id),
    );
    b.className = "entry";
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
    action("Start over", () => begin(newGame()));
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
  const ending = s.sent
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
      "</p>",
    "journal ending",
    "London &nbsp; • &nbsp; 20 November 1936",
  );
  action("New case", () => begin(newGame()));
  if (!document.getElementById("room-assets"))
    article.insertAdjacentHTML(
      "beforeend",
      '<a href="index.html">Room menu</a>',
    );
}
function interact(name, p) {
  const has = (id) => s.items.includes(id);
  if (name.startsWith("desk-") || name.startsWith("file-")) {
    const closing = s.drawers.includes(name);
    if (closing && name.startsWith("file-")) {
      const first = Number(name.slice(5));
      const centre = 1.303 - Math.floor(first / 250) * 0.231;
      // At eye level the lip hides most of the cards. The brass label
      // also lets you browse a pulled tray. Its handle closes it.
      if (p.y > centre + 0.012) return puzzles.cards(first);
    }
    if (closing && name === "desk-1-0" && p.z > -1.64 && !has("winder")) {
      take("winder");
      return;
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
      case "trunk":
      case "trunk-lid":
        if (!s.trunkOpen) puzzles.trunk();
        else
          toast(
            has("register")
              ? "Only the empty lining remains."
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
        toast("Used typewriter ribbons. The ink has dried out.");
        break;
      case "cabinet":
        toast("Brass plates give a range of file numbers.");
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
  c = makeCase(s.seed);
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
    const resume = saved && !saved.escaped;
    enter.disabled = false;
    enter.textContent = resume ? "Continue case" : "Enter office";
    enter.onclick = () => begin(resume ? saved : newGame());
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
