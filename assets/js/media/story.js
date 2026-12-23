// The Ghost Print Job: everything the player reads.
//
// Each document is [title, html, style, eyebrow]. They take the seeded case
// so the Chromebooks, the poem, the book and the password change from game
// to game.
import { dairySlip, replyEnding } from "./postcard.js";
import { dispositionEnding } from "./proof.js";
import { canSendGame } from "./draw.js";
import { THEO, poems, locals, beads, riddles } from "./case.js";
import { pieceFront, pieceBack, stripBack } from "./jigsaw.js";

export const esc = (text) =>
  String(text).replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
  );
export const HERE = "Media Center &nbsp;•&nbsp; 4th period";
export const JOB = "scavenger_for_K.doc";
export const queueStatus = s => s.released ? "Complete. 6 of 6 printed" : "2 of 6 printed. 4 held (private print)";

export const itemNames = {
  page1: "Page 1 (the poem)",
  page2: "Page 2 (the letter)",
  workorder: "Mr. Dale’s work order",
  envelope: "The envelope marked K",
  bracelet: "Half a friendship bracelet",
  magnet: "Red magnetic bookmark",
  challenge: "Game 436 · Challenge card",
  pages: "Pages 3 to 5",
  page6: "Page 6",
  "piece-0": "The jigsaw piece from the envelope",
  "piece-1": "A jigsaw piece",
  "piece-2": "Another jigsaw piece",
  "piece-3": "The last jigsaw piece",
};
// Where each hiding place is, in plain words, for the hints.
export const spotPlaces = {
  games: "the dented Scrabble box on the game shelf, against the office fronts",
  fiction: "The Lighthouse at Gull Point (FIC HOL) in the fiction bookcases on the east wall",
  yearbooks: "behind the 2002 yearbook on the low shelf by the Half Caf",
  label: "behind the label card on the end of the 000 – 199 range of the rolling shelving",
  lid: "under the liner of the jigsaw box lid on the puzzle table",
};
const two = (n) => String(n).padStart(2, "0");
export const sentText = (c) => c.sent.month + "/" + c.sent.day + "/" + c.sent.year + " " + c.sent.time;
export function jamText(c) {
  const [hm, ap] = c.sent.time.split(" ");
  const [h, m] = hm.split(":").map(Number);
  const jam = h * 60 + m + 2;
  return c.sent.month + "/" + c.sent.day + "/" + c.sent.year + " " + Math.floor(jam / 60) + ":" + two(jam % 60) + " " + ap;
}

// Where Jess meant to meet, by the word in the poem.
const places = {
  FERRY: "the old ferry landing",
  MILLS: "the mill bridge",
  DEPOT: "our bench at the depot",
  DAIRY: "the dairy bar",
};

// A printed page as the copier gives it: a header strip, then the words.
function printed(n, body, cls = "") {
  return (
    '<div class="printout ' +
    cls +
    '"><p class="print-head"><span>' +
    JOB +
    "</span><span>LIBSRV01 &nbsp;·&nbsp; page " +
    n +
    " of 6</span></p>" +
    body +
    "</div>"
  );
}

// The friendship bracelet as a loop of beads.
export function bracelet(c) {
  const list = beads(c);
  const n = list.length;
  const r = 104;
  const parts = list
    .map((ch, i) => {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      const x = 150 + r * Math.cos(a),
        y = 138 + r * Math.sin(a);
      const heart = ch === "♥";
      const plain = ch === "•";
      return (
        '<g transform="translate(' +
        x.toFixed(1) +
        " " +
        y.toFixed(1) +
        ')"><circle r="' +
        (plain ? 7 : 15) +
        '" class="' +
        (heart ? "heart" : plain ? "spacer" : "letter") +
        '"/>' +
        (plain ? "" : '<text dy="5.5">' + ch + "</text>") +
        "</g>"
      );
    })
    .join("");
  return (
    '<svg class="bracelet" viewBox="0 0 300 276" role="img" aria-label="A loop of beads: ' +
    list.filter((ch) => ch !== "•").length +
    ' lettered beads and a heart, with small plain beads between some of them. Read around the loop as the note says.">' +
    '<circle cx="150" cy="138" r="104" class="thread"/>' +
    parts +
    "</svg>"
  );
}

// The sign-out sheet on the Chromebook cart.
function sheet(c) {
  const rows = c.rows
    .map(
      (row) =>
        "<tr><td>" +
        esc(row.name) +
        "</td><td>" +
        row.period +
        "</td><td>" +
        String(row.slot).padStart(2, "0") +
        "</td><td class=\"tag\">" +
        row.tag +
        "</td><td>" +
        (row.back ? "✓" : row.note ? '<span class="pencil">' + esc(row.note) + "</span>" : "") +
        "</td></tr>",
    )
    .join("");
  return (
    '<table class="loans signout"><caption>CHROMEBOOK CART B &nbsp;·&nbsp; SIGN OUT / SIGN IN &nbsp;·&nbsp; today</caption>' +
    "<tr><th>Name</th><th>Pd</th><th>Slot</th><th>Asset tag</th><th>Back</th></tr>" +
    rows +
    "</table>"
  );
}

export function documents(c, s) {
  const [call, title, author] = c.book;
  const place = places[c.word];
  const docs = {
    magnet: [
      "The red bookmark",
      '<p>There’s a tiny magnet inside the stitched X. The back of the ribbon is covered in neat little capitals.</p>' +
        '<div class="index-card"><p class="pencil">K — Bring this to our table between the blue couches. I’m still circles. You’re crosses. Block my line without finishing yours. We’re going for 436 draws in a row. — J</p></div>',
      "paper",
      "From the display behind the blue couch",
    ],
    challenge: [
      "Game 436",
      '<div class="index-card"><p class="card-head">LUNCH LEAGUE &nbsp;·&nbsp; MAY 2006</p><p class="pencil">K — I saved our game just how it was when you got up. If you ever feel like playing again, send me the next move. You don’t have to write anything else.</p><p class="sign">J</p></div>' +
        '<p>The last square you played is there in red. The signature has the same long hook as the one on the letter.</p>' +
        '<p class="aside">Check the sender in the old server’s queue. You can leave the challenge with your report if you keep page 6 and leave the recording in place.</p>',
      "paper",
      "In the oak table",
    ],
    varga: [
      "A sticky note on the counter",
      '<div class="sticky"><p>Somebody is printing to the copier, and I can’t stay to find out who. They need me at the buses.</p><p>Theo was standing there when it started, and now he’s at the nurse with his study room locked. IT was in this morning. And the seniors have that scavenger hunt going.</p><p>Find out <b>who sent it</b> and <b>who it’s for</b>. Write it here before the bell. I’ll owe you one.</p><p class="sign">— Ms. V</p></div>',
      "paper",
      "Circulation desk &nbsp;•&nbsp; 11:09",
    ],
    page2: [
      "Page 2",
      printed(
        2,
        "<p>K —</p><p>I know you’re not talking to me. That’s fine. You don’t have to talk to play.</p><p>You always beat me at these anyway. Six pages, one trail, and at the end there’s something I should have said three weeks ago.</p><p>Page 1 has your first clue. If somebody’s walked off with it, go and get it back. (Looking at you, every sophomore in this library.)</p><p>Find it all before it stops being May.</p><p class=\"sign\">— J</p>",
      ),
      "paper",
      "From the copier tray",
    ],
    page1: [
      "Page 1",
      printed(
        1,
        '<div class="poem">' +
          poems[c.word].map((line) => "<p>" + esc(line) + "</p>").join("") +
          "</div><p>Look the word up. I’ve left the next part in the book about it, on the shelf that never moves.</p><p class=\"sign\">— J</p>",
      ) +
        '<p class="pencil">A sticky note is stuck to it, in a hurried hand: “Ms. V, I think I grabbed this off the copier with my lab report by accident?? Not mine. Had to go to the nurse. — Theo”</p>',
      "paper",
      "On the table in Study Room A",
    ],
    slip: [
      "A slip taped to the door",
      '<div class="index-card"><p class="card-head">STUDY ROOM A &nbsp;·&nbsp; RESERVED</p><p>4th period, 10:58 – 11:50<br><b>' +
        THEO +
        "</b></p><p>Your door code is the <b>last four digits of the asset tag</b> on the Chromebook you signed out today.</p><p class=\"stamp\">MEDIA CENTER</p></div>" +
        "<p>Through the glass you can see a backpack on a chair, an open Chromebook and a few papers on the table. The keypad’s light is red.</p>",
      "paper",
      "Study Room A",
    ],
    sheet: [
      "The sign-out sheet",
      "<p>Each return gets a tick. Circle up to two rows to keep them in your notebook. Tap again to erase.</p>" + sheet(c),
      "paper wide",
      "Chromebook cart",
    ],
    tag: [
      "A tag on the cart’s lock",
      '<div class="index-card"><p>A four-digit combination lock holds the doors shut. A paper tag is tied to it in Ms. Varga’s handwriting:</p><p class="pencil">“Combo = the slots still signed out this period, smallest first, two digits each. (So you have to check the sheet every time. You’re welcome. — Ms. V)”</p></div>',
      "paper",
      "Chromebook cart",
    ],
    theo: [
      "Theo’s Chromebook",
      '<div class="screen"><p class="screen-head">Print jobs &nbsp;·&nbsp; ' +
        c.theoTag +
        '</p><table class="loans"><tr><th>Document</th><th>Printer</th><th>Pages</th><th>Sent</th></tr><tr><td>Bio lab report — Enzymes</td><td>MC-Copier</td><td>2</td><td>11:01 AM</td></tr><tr><td>APUSH notes wk 14</td><td>MC-Copier</td><td>1</td><td>Mon 9:12 AM</td></tr></table><p>That’s all. Theo sent two pages at 11:01, his lab report.</p></div>',
      "paper",
      "Study Room A",
    ],
    workorder: [
      "A work order",
      '<div class="index-card workorder"><p class="card-head">DISTRICT TECHNOLOGY &nbsp;·&nbsp; WORK ORDER #26-4471</p><p><b>Location:</b> Media Center &nbsp; <b>Requested by:</b> Media Center<br><b>Issue:</b> Storm coming. Test the generator circuit (red outlets).</p><p class="pencil">7:40 Red outlets OK: copier, front desk computer, Chromebook cart.<br>7:55 Found one more behind the 900s, back corner. Old beige box still plugged into it, switched off. LIBSRV01. Not on my inventory. It’s set to start itself after a power cut. Left it alone.<br>8:10 New copier still has the old library printer’s address. Nobody ever changed it. Harmless.</p><p><b>Status:</b> Closed &nbsp;·&nbsp; G. Dale</p></div>' +
        "<p>Mr. Dale folded it over the rail inside the cart. The cart’s own plug is in a red outlet too.</p>",
      "paper",
      "Inside the Chromebook cart",
    ],
    envelope: [
      "An envelope inside the book",
      '<div class="letter"><p>K —</p><p>You found it. Of course you did.</p><p>Here’s my half of the bracelet. You’ve still got yours. I know you do.</p><p>The rest of the pages are waiting at the library printer. I sent them private so nobody but you would get them, and I didn’t write the PIN anywhere you’d think to look. Remember Mr. H.’s lighthouse puzzle, the one we swore we’d finish before graduation? I took four pieces out of the sky and wrote the PIN across the backs while they were still joined. Put them back where they go and turn that bit over.</p><p>Here’s the first one.</p><p>' +
        esc(riddles[c.spots[0]]) +
        "</p><p>" +
        esc(riddles[c.spots[1]]) +
        '</p><p>I wrote down where the last one is on the library server, so I don’t forget. Log in as me. We’re aides, you know my login. My password is what you called me in seventh grade: start after the heart and go the way a clock doesn’t.</p><p class="sign">— J</p></div>',
      "paper",
      "Inside " + esc(title),
    ],
    bracelet: [
      "Half a friendship bracelet",
      "<p>Embroidery thread, faded to pastel, with letter beads strung between little plain ones.</p>" + bracelet(c),
      "paper",
      "From the envelope",
    ],
    queue: [
      "LIBSRV01 · Print queue",
      '<div class="screen old"><p class="screen-head">LIB-COPIER on LIBSRV01 &nbsp;·&nbsp; Printer queue</p><table class="loans"><tr><th>Document</th><th>Owner</th><th>Pages</th><th>Submitted</th><th>Status</th></tr><tr><td>' +
        JOB +
        "</td><td>jmoreno</td><td>6</td><td>" +
        sentText(c) +
        "</td><td>" + queueStatus(s) + "</td></tr></table><p class=\"screen-note\">Paper jam before page 1 · " +
        jamText(c) +
        ". Never cleared. Shut down 6/9/2006.<br>12/15 11:02 AM · Started after power loss. Printing resumed. Page 1 delivered.<br>12/15 11:12 AM · Started after power loss. Page 2 delivered. " +
        (s.released ? "PIN accepted. Pages 3–6 delivered." : "Four pages await PIN.") + "</p>" +
        '<div class="notepad"><p class="screen-head">for_K.txt - Notepad</p><p>last piece, in case i forget:</p><p>' +
        esc(riddles[c.spots[2]]) +
        "</p></div></div>" +
        "<p>Nobody sent this today. J. Moreno pressed Print in May 2006. The printer jammed, school let out, and somebody switched this box off with her job still waiting. When the lights blinked this morning it woke up and carried on.</p>" +
        (s.power === false ? "" : "<div class='index-card'><b>REUNION REQUEST · SIDE B</b><p>The radio club wants a 2006 master. Try the PRINT LAB between Study A and Study B. The reader is awake. Use the submitted time above in 24-hour format. Please mark what can be shared. — Ms. V</p></div>"),
      "paper wide",
      "On the server’s little monitor",
    ],
    pages: [
      "Pages 3 to 5",
      printed(
        3,
        "<p><b>Things you were right about (a list)</b></p><ol><li>The Dewey Decimal System is “basically a personality test.”</li><li>Mr. H. does have a nap chair in the workroom.</li><li>We should never have tried to laminate a grilled cheese.</li><li>I should have told you about the summer program myself, the day I found out. Not let you hear it from Mr. H.</li></ol>",
      ) +
        printed(
          4,
          "<p><b>What actually happened</b></p><p>I got the letter on a Tuesday. I was going to tell you at lunch, then you were so happy about your sister’s wedding, then it was Friday, then you knew, and you knew I hadn’t told you, and that was worse than the program part.</p>",
        ) +
        printed(5, dairySlip(c.seed), "drawing"),
      "paper wide",
      "Released from the copier",
    ],
    page6: [
      "Page 6",
      printed(
        6,
        "<p>K —</p><p>I turned it down. The program. Not for you. OK, a little for you. Mostly because three weeks of not being your friend were the worst three weeks I’ve had.</p><p>I’m sorry I didn’t tell you myself.</p><p>If you still want to, I’ll be at " +
          place +
          " on Saturday at 2, with two root beers. If you don’t come, I’ll understand. I’ll drink both and be sad about it.</p><p class=\"sign\">Your friend whatever happens,<br>Jess</p>",
      ),
      "paper",
      "Released from the copier",
    ],
    jigsaw: [
      "The backs of the four pieces",
      "<p>You slide the finished strip off the edge of the table onto your palm and turn it over. Across the grey backs, in purple gel pen, faded but readable:</p>" +
        stripBack(c) +
        "<p>A four-digit number, written across all four pieces so it only reads when they’re together.</p>",
      "paper",
      "The puzzle table",
    ],
  };
  // The pieces, each as it turned up, face up and face down.
  const found = {
    envelope: "It was in the envelope, with the bracelet.",
    games: "It was in the bottom of the old Scrabble box, under the tile bag.",
    fiction: "It was tucked in the back of The Lighthouse at Gull Point, as a bookmark.",
    yearbooks: "It was taped to the back of the shelf behind the 2002 yearbook.",
    label: "It was behind the label card on the end of the 000 – 199 range.",
    lid: "It was under the paper liner in the jigsaw box lid, all this time.",
  };
  c.pieces.forEach((p, k) => {
    docs["piece-" + k] = [
      itemNames["piece-" + k],
      "<p>A single jigsaw piece, a little soft at the corners: dark blue sky, nothing else. " +
        found[p.where] +
        '</p><div class="piece-faces"><figure>' +
        pieceFront(c, k, p.turn, "pf" + k) +
        "<figcaption>Face up</figcaption></figure><figure>" +
        pieceBack(c, k, p.turn, "pb" + k) +
        "<figcaption>Face down</figcaption></figure></div>",
      "paper",
      "In your folder",
    ];
  });
  return docs;
}

// The library catalog: everything the circulation computer knows about.
export function catalog(c) {
  const general = [
    ["027.8 CUL", "The School Library Media Center", "Culver, Anne"],
    ["153.4 KAH", "Thinking, Fast and Slow", "Kahneman, Daniel"],
    ["306.85 COO", "The Way We Never Were", "Coontz, Stephanie"],
    ["510 STE", "The Joy of x", "Strogatz, Steven"],
    ["551.48 LAK", "Lakes and Rivers of the Upper Midwest", "Lindgren, Paul"],
    ["572 ENZ", "Enzymes: A Practical Introduction", "Price, Nicholas"],
    ["641.5 BAK", "Midwest Made", "Mitchell, Shauna"],
    ["796.91 ICE", "Iceboats and Iceboating", "Ostrom, Carl"],
    ["813.54 SAL", "The Catcher in the Rye", "Salinger, J. D."],
    ["FIC HOL", "The Lighthouse at Gull Point", "Holloway, M. E."],
    ["FIC LIN", "Paper Moons", "Lindqvist, Ada"],
    ["FIC OKA", "Signal Fire", "Okafor, Daniel"],
  ];
  const nine = c.books.map(([call, title]) => {
    const local = Object.values(locals).find(([k]) => k === call);
    return [call, title, local ? local[2] : ""];
  });
  return [...general, ...nine].map(([call, title, author]) => {
    const local = Object.entries(locals).find(([, [k]]) => k === call);
    const n = parseFloat(call);
    const where = n >= 900 && n < 1000 ? "Compact shelving &nbsp;·&nbsp; 900 – 999" : /^FIC/.test(call) ? "Fiction, in the classroom" : "Compact shelving";
    return {
      call,
      title,
      author,
      subjects: local ? [local[0], "Local history"] : [],
      where,
    };
  });
}
export function search(c, query) {
  const q = query.trim().toUpperCase();
  if (q.length < 3) return [];
  return catalog(c).filter((b) => b.title.toUpperCase().includes(q) || b.subjects.some((x) => x.toUpperCase().includes(q)) || b.author.toUpperCase().includes(q));
}

// Things that are only worth a look. Many are red herrings; some point the way.
export function looks(c, s) {
  const word = c.word;
  return {
    copierShut: [
      "The copier",
      "<p>The big office copier. Its screen glows:</p><div class=\"screen\"><p class=\"screen-head\">Held job</p><p><b>" +
        JOB +
        "</b><br>from \\\\LIBSRV01 &nbsp;·&nbsp; owner not in directory<br>2 pages printed &nbsp;·&nbsp; 4 pages held (private print)</p><p>Enter the 4-digit PIN to release.</p></div>",
    ],
    copierDone: ["The copier", s.trayFull ? "<p>The last four pages are in the output tray. Through the slot you can just see a signature.</p>" :
      "<p>The screen is back to its usual “Ready”. The held job is gone from the list.</p>"],
    trayEmpty: ["The output tray", "<p>Empty now. The copier has nothing else to say.</p>"],
    display: [
      "The big display",
      s.power === false ? "<p>A wall-sized touch screen, black. You can see your own flashlight in it.</p>" : "<p>A wall-sized touch screen on a rolling stand. Ms. Varga’s slide is still up: <b>Research Day · Is it a good source?</b> Who made it? When? Why? Can you check it somewhere else?</p><p>Good questions for a print job too.</p>",
    ],
    "poster-0": ["A poster", "<p><i>The Lighthouse at Gull Point</i>, M. E. Holloway. A READ poster from the publisher, sun-faded on the left. The same picture as the jigsaw on the puzzle table.</p>"],
    "poster-1": ["A poster", "<p><i>Winter Count</i>, Joseph Red Cloud. Somebody has stuck a “Staff pick!” star on the frame.</p>"],
    "poster-2": ["A poster", "<p><i>Paper Moons</i>, Ada Lindqvist. There are four copies on hold.</p>"],
    "poster-3": ["A poster", "<p><i>The Long Field</i>, Teresa Oyelaran. The book club’s pick for January.</p>"],
    "poster-4": ["A poster", "<p>A black-and-white print of the old school building, back when it had a bell tower. A brass plate reads 1924.</p>"],
    "puzzle-table": [
      "The puzzle table",
      "<p>A five-hundred-piece jigsaw of a lighthouse at night, done except for four holes in a row in the sky. The box lid beside it has <b>LIBRARY AIDES 05–06</b> on it in marker, and a sign says “Add a piece, take a breath.”</p><p>Ms. Varga gets it out every December. It has never once been finished.</p>",
    ],
    games: ["The game shelf", "<p>Chess sets, a dented Scrabble box, three decks of Uno held together with rubber bands and a Rubik’s cube that has been solved and scrambled ten thousand times.</p>"],
    returns: ["The returns cart", "<p>Today’s returns waiting to be shelved: graphic novels, a driver’s ed manual and a cookbook with flour on the cover.</p>"],
    "book-bin": ["The book drop", "<p>A grey bin on springs by the office doors, where the returns go. It’s nearly empty. People return things on Fridays.</p>"],
    "shelf-0": ["New books", "<p>The new-arrivals shelf, face-out: a robot novel, a memoir by a goalie and a book about octopuses.</p>"],
    "shelf-1": ["Graphic novels", "<p>The most-borrowed shelf in the building. The spines are held on with tape.</p>"],
    "shelf-2": [
      "The low shelf by the Half Caf",
      s.seen.includes("secret:yearbook")
        ? "<p>The old yearbooks, back in their row.</p>"
        : "<p>Old yearbooks, one for every year, the spines in school colours. The one for <b>2006</b> sticks out a little, as if someone pulled it recently.</p>",
    ],
    "shelf-fiction": ["Fiction", "<p>Two tall bookcases of fiction on the east wall, A to Z by author. The H’s are on the lower shelves.</p>"],
    flag: ["The flag", "<p>A classroom flag on a slanted pole by the windows, hanging still. A gold cord and tassel hang from the top of the pole.</p>"],
    clock: ["The clock", "<p>A plain school clock on the half wall over the Chromebook cart. Its minute hand jumps forward every sixty seconds with a little clunk.</p>"],
    window: ["The windows", "<p>It’s coming down sideways. The road is gone, and the trees by it are just a darker kind of white.</p>"],
    doors: ["The hallway doors", "<p>Glass doors to the main hallway. Leaving now would mean Ms. Varga comes back to an empty library and no answer.</p>"],
    "staff-door": ["The workroom door", "<p>STAFF ONLY. Locked. Through the narrow window: a laminator, a paper cutter and a mountain of boxes.</p>"],
    "exit-sign": ["An exit sign", "<p>Green and humming. It runs on its own battery.</p>"],
    "exit-door": ["The emergency exit", "<p>A grey steel door out to the parking lot. EMERGENCY EXIT ONLY. ALARM WILL SOUND. Everybody knows somebody who tried it once.</p>"],
    phone: ["The desk phone", "<p>A grey desk phone with a list of extensions taped beside it. The front office line has been dialled so many times its button is shiny.</p>"],
    "chair-desk": ["Ms. Varga’s chair", "<p>A mesh office chair, pushed back in a hurry.</p>"],
    "book-tub": ["The holds shelf", "<p>Books waiting for students between two bookends, each with a paper slip sticking out of the top: names and the date they came in.</p>"],
    computerOff: ["The circulation computer", "<p>The library catalog is open on it.</p>"],
    lights: ["The ceiling lights", s.power === false ? "<p>Dead. The white boxes on the walls are doing what they can.</p>" : "<p>Flat LED panels set into the ceiling grid, bright and even.</p>"],
    column: ["A column", "<p>A square column wrapped in tile. A paper snowflake is taped to it at kid height.</p>"],
    bin: ["Recycling", "<p>A big blue recycling bin tucked behind the paper shelf, mostly paper. One printed page on top is a calendar from 2019. The black can beside it is for everything else.</p>"],
    tables: ["A training table", "<p>A white table on locking casters. Somebody has drawn a tiny dragon on the edge in pencil.</p>"],
    chairs: ["A chair", "<p>A chair on casters. They all roll. They’re not supposed to.</p>"],
    stools: ["A stool", "<p>A red high-top stool, the kind everybody fights over at lunch.</p>"],
    hightop: ["A high-top table", "<p>Another tall table, across from the offices. Somebody’s chemistry notes are under a sticky ring of orange juice.</p>"],
    "shelf-3": ["The face-out display", "<p>Books turned cover-out behind the blue couches.</p>" +
      (s.items.includes("magnet") ? "<p>There’s a dent in a book where the little red clasp sat.</p>" : "<p>On the shelf nearest the copier, a red ribbon sticks out of a book laid flat.</p>")],
    cafe: ["A café table", "<p>A square white table on a four-legged star base. A water bottle ring is drying on the top.</p>"],
    booth: ["The booth tables", "<p>Two long tables in the middle of the floor with red and white bench sofas either side, the best seats in the building. Somebody has left a pencil in the crack of the cushion.</p>"],
    sofa: ["The blue couches", "<p>Low blue seats, mostly for reading and partly for napping.</p>" +
      (s.gameOpen ? "<p>The table stands open between them. There’s a little tray of counters inside.</p>" :
        "<p>Someone scratched a game of tic-tac-toe into the table between them. Two tiny brass hinges catch the light.</p>")],
    "caf-booth": ["A Half Caf booth", "<p>Red and white benches either side of a little white table, a row of them along the wall. At lunch they fill up in about forty seconds. Right now there’s a lone crouton under one of them.</p>"],
    "cafe-counter": ["The Half Caf counter", "<p>A long counter along the wall with bar stools, for eating standing up or sitting high. A sign: “Wipe it like your grandma is watching.”</p>"],
    "conf-b": ["Conference Room B", "<p>Through the glass: a long table, a dozen chairs and a counter with cabinets. A department meeting left a ring of coffee cups and a whiteboard that just says “TBD”.</p>"],
    reams: ["Copy paper", "<p>Reams of copy paper stacked by the copier, and a box of toner nobody wants to open.</p>"],
    lectern: ["The front table", "<p>Ms. Varga’s laptop is plugged into the big display, open to the same slide.</p>"],
    "study-b": [
      "Study Room B",
      "<p>The door stands open. A cork board on the back wall is covered in flyers: the book club, open mic night, and a bright yellow one:</p><div class=\"index-card\"><p class=\"card-head\">SENIOR SCAVENGER HUNT</p><p>Friday! Clues hidden all over school. First team to the finish gets front-row seats at graduation. Questions? Ask Sam Kowalczyk, Student Council</p></div>",
    ],
    "office-desk": ["The office desk", "<p>A white U-shaped desk under a grey hutch, the kind you could lose a stapler in for a semester. Nobody is here. The chair is still turning a little.</p>"],
    "holds-truck": ["An empty book truck", "<p>Inside the top tray someone has written <i>Returned books go here. Loose papers to the lab.</i> A strip of card is still caught in the join.</p><p>It has a row of little windows cut into it. You can see one word through each slot.</p>"],
    "office-monitors": ["The transfer desk", s.power === false ? "<p>Two dark monitors. The office isn’t on the generator.</p>" : "<p>The left screen shows a reunion request for <i>Side B</i>. The right one shows two tracks of audio. A red line marks where the broadcast ends. A note in the margin reads <i>The leader is a boundary. Their conversation stays theirs.</i></p><p>AV crank on loan to the library. Check the middle drawer of the back counter.</p>"],
    "office-phone": ["The office phone", "<p>One new voicemail, transcribed on the little screen. “It’s Dale. That beige box behind the 900s. If the power goes, it’ll switch itself on. Just so nobody gets a fright.”</p>"],
    "office-papers": ["Equipment loans", "<p>AV crank • print lab • square drive. Someone crossed out <i>lost</i> and pencilled in <i>with the chargers in the middle drawer, under the back counter</i>.</p>"],
    "office-chair": ["The desk chair", "<p>A mesh task chair, set to exactly the height of one particular person.</p>"],
    "office-guest-chair": ["The guest chair", "<p>For students who drop in with a question. Or a Chromebook that won’t turn on.</p>"],
    "office-banner": ["A signed banner", "<p>A fabric banner from a class: THANK YOU! in big blue letters, paper flags across the top and two dozen signatures in every colour of marker. Someone wrote <i>Best. Class. Ever.</i> and underlined it twice.</p>"],
    "office-quixote": ["Two painted boards", "<p>Student paintings of <i>Don Quixote</i>: a windmill against a blue sky, and the knight with Sancho riding under a scribbled sun. Tilting at windmills, the classic.</p>"],
    "office-bin": ["The wastebasket", "<p>A crumpled sticky note and a granola bar wrapper. Nothing printed.</p>"],
    "study-a-open": ["Study Room A", "<p>The door stands open. Theo’s backpack, his Chromebook and his bio textbook are on the table.</p>"],
    desk: ["The circulation desk", "<p>Book jackets and art prints, taped up two deep along the counter. A little radio trophy catches the light. Ms. Varga’s note is stuck to the top.</p>"],
    "study-a-table": ["Theo’s table", "<p>A bio textbook, a pencil case and a water bottle covered in stickers.</p>"],
    backpack: ["Theo’s backpack", "<p>A green backpack hanging on a chair. You don’t go through someone’s backpack.</p>"],
    whiteboard: [
      "The whiteboard",
      "<p>Book club notes from yesterday and, in a corner in blue marker, a list in Theo’s writing: <i>lab report → print → nurse 11:10</i>.</p>",
    ],
    "cart-shut": ["The Chromebook cart", "<p>A steel charging cart with thirty slots. Its doors are held shut by a four-digit combination lock.</p>"],
    "cart-open": ["The Chromebook cart", "<p>Rows of Chromebooks, charging. A few slots are empty.</p>"],
    "range-label": ["The shelving", "<p>Rolling shelves on rails, packed tight to save room. Turn the wheel on a range’s end to open an aisle next to it. Labels on the ends say what each range holds.</p>"],
    "range-books": ["The shelves", "<p>Rows of nonfiction in call-number order.</p>"],
    "range-fixed": ["The last range", "<p>The range at the back doesn’t have a wheel. It’s bolted to the floor: the shelf that never moves. Its label reads <b>900 – 999 · History · Geography</b>.</p>"],
    drawerShut: ["Ms. Varga’s desk", "<p>A drawer pedestal under the counter. The top drawer isn’t locked.</p>"],
  };
}

// What you know about K. Any one of these is enough to work it out.
export const kClues = ["secret:yearbook", "secret:flyer", "secret:initials", "secret:half"];
export const knowsK = (s) => kClues.some((id) => s.seen.includes(id));

// The main thread in order: [step, done, three hints]. A teacher's lesson
// also counts the Chromebook cart, which has one of its cards.
export function trail(c, s, cart = false) {
  const has = (id) => s.items.includes(id);
  const seen = (id) => s.seen.includes(id);
  const theo = c.rows.find((r) => r.name === THEO);
  const [call] = c.book;
  const missing = c.pieces.map((_, k) => k).filter((k) => k && !has("piece-" + k));
  return [
    ["varga", seen("varga"), "Ms. Varga left you a note before she ran out.", "Look on the circulation desk counter, under the emergency light on the pillar.", "Examine the yellow sticky note on the circulation desk."],
    ["page2", has("page2"), "The copier woke up when the lights went out. See what it printed.", "The copier stands against the pillar just south of the circulation desk. Its screen is still lit.", "Examine the copier’s output tray and take the page."],
    ["slip", seen("slip") || s.studyOpen, "Theo has page 1, and his study room is locked. Something is taped to its door.", "Study Room A is the last room along the west wall, at the south end by the Half Caf. There’s an emergency light on inside.", "Examine the door of Study Room A to read the slip."],
    ["sheet", seen("sheet") || s.studyOpen, "The door code depends on the Chromebook Theo signed out.", "Chromebooks are signed out on a clipboard on their cart, by the half wall beside the classroom.", "Examine the clipboard on the Chromebook cart."],
    ["study", s.studyOpen, "Use the sign-out sheet to work out Theo’s door code.", "Find Theo Bergstrom (not Teo Marsh) in 4th period. The code is the last four digits of his asset tag.", "Theo’s tag is " + theo.tag + ". Enter " + c.doorCode + " on Study Room A’s keypad."],
    ["page1", has("page1"), "Theo’s things are on the table in Study Room A.", "Look at the papers by his Chromebook.", "Examine the papers on the table in Study Room A."],
    ...(cart ? [["cart", s.cartOpen, "The Chromebook cart’s lock has a tag on it.", "The tag says to use the slots still signed out this period, smallest first. Check the sheet.", "The 4th period slots without a tick are " + c.out.map((n) => String(n).padStart(2, "0")).join(" and ") + ". Set the cart’s lock to " + c.cartCode + "."]] : []),
    ["catalog", s.found, "Page 1 hides a word to look up.", "Read the first letter of each line of the poem. Search the catalog on the circulation computer for it.", "Search the catalog for " + c.word + ". The book is " + call + "."],
    ["aisle", s.aisle === 5 || has("envelope"), "The book is in the 900s, on the rolling shelving along the north wall.", "Turn the wheel on a range to open the aisle on its west side. The 900s are on the range that doesn’t move.", "Turn the wheel on the range labelled 800 – 899 to open the aisle in front of the 900s."],
    ["book", has("envelope"), "Find the book from the catalog on the shelf that never moves.", "Walk into the open aisle and examine the 900s, on the range at the back.", "Take out " + call + " from the 900s."],
    ["server", s.serverIn, "The letter in the envelope says to log in to the library server.", "The server is the beige box low down on the 900s shelf, at the far end of the aisle. Read the bracelet from the bead after the heart, anticlockwise.", "Log in as jmoreno with the password " + c.nickname + "."],
    ["pieces", missing.length === 0, "The jigsaw’s missing pieces are hidden around the library. The envelope and the server say where.", "Still missing: " + missing.length + ". Reread the letter in the envelope" + (s.serverIn ? " and the note on the server." : ", then read the note on the server."), "Look " + missing.map((k) => spotPlaces[c.pieces[k].where]).join("; and ") + "."],
    ["jigsaw", s.flipped, "Put the four pieces back in the lighthouse jigsaw on the puzzle table.", "Each piece fits one hole, and only the right way up. Turn a piece until its tabs match the hole.", "Once all four are in, turn the strip over and read the backs."],
    ["copier", s.released, "The PIN for the held pages is on the backs of the jigsaw pieces.", "It only reads with the four pieces joined in the puzzle and turned over.", "Enter " + c.pin + " on the copier."],
    ["kay", knowsK(s) || s.forK === "varga", "Jess wrote six pages to somebody she called K. Work out who K is.", "Jess Moreno was a library aide here in 2005–06, and so was K. The school keeps a yearbook for every year.", "Pull out the 2006 yearbook, on the low shelf by the Half Caf."],
    ["report", s.done, "You know who sent it and who it’s for. Tell Ms. Varga before the bell.", "Leave your answer on her sticky note at the circulation desk.", "Examine Ms. Varga’s note on the counter and write your answer."],
  ];
}

// One line under the clock: what to do next, never how.
const goals = {
  varga: "Read Ms. Varga’s note on the front desk",
  page2: "See what the copier printed",
  slip: "Find Theo’s study room",
  sheet: "Find out which Chromebook Theo has",
  study: "Get into Study Room A",
  page1: "Find page 1 in Study Room A",
  cart: "Open the Chromebook cart",
  catalog: "Work out the poem, then look it up",
  aisle: "Get to the 900s",
  book: "Find the book on the 900s shelf",
  server: "Get into the old server",
  pieces: "Find the missing jigsaw pieces",
  jigsaw: "Finish the lighthouse",
  copier: "Release the held pages",
  kay: "Work out who K is",
  report: "Leave Ms. Varga your answer",
};
export function goal(steps, s) {
  const row = steps.find(([, done]) => !done);
  if (!row) return "";
  const [step] = row;
  const found = s.items.filter((id) => /^piece-/.test(id)).length;
  return goals[step] + (step === "pieces" ? " (" + found + " of 4)" : "");
}

export const secretsList = [
  ["studio", "The sound booth behind the books"],
  ["reply", "Kay’s unsent invitation"],
  ["yearbook", "The 2006 yearbook"],
  ["flyer", "The flyer under the flyers"],
  ["initials", "Initials under the counter"],
  ["half", "The other half"],
  ["game", "The lunch league’s last game"],
];

// How the period ends.
export const endings = [
  ["twenty", "Twenty Years Late"],
  ["closed", "Case Closed"],
  ["wrong", "Wrong Number"],
  ["bell", "The Bell"],
  ["sealed", "For Kay Only"],
  ["both", "Both Sides Now"],
  ["air", "Dead Air"],
  ["overrun", "The Weather Instead"],
  ["edit", "Two Signatures"],
  ["credits", "Roll Credits"],
  ["waiting", "Two O’Clock"],
  ["live", "Both Mics Live"],
  ["draw", "Your Move"],
];
// Who could have sent it. J. Moreno only joins the list once you've met the name.
export const suspects = (s) => [
  ["theo", "Theo Bergstrom"],
  ["dale", "Mr. Dale from IT"],
  ["seniors", "The seniors, for their scavenger hunt"],
  ...(s.serverIn || s.items.includes("page6") ? [["2006", "Jess Moreno, in May 2006"]] : []),
];
// Who it was for. [key, label, why it can't be them]
export const readers = [
  ["sam", "Sam Kowalczyk, Student Council", "Sam is a senior. In May 2006, Sam wasn’t born."],
  ["dean", "Dean Karlsson, who wrote the railroad book", "He wrote about the town. Nobody says he ever went to school here."],
  ["varga", "Ms. Varga", ""],
  ["unsure", "I couldn’t work it out", ""],
];
export function endingOf(s) {
  if (s.blamed !== "2006") return "wrong";
  if (s.leftGame && !s.gave && canSendGame(s)) return "draw";
  return replyEnding(s, dispositionEnding(s) || (s.gave ? "twenty" : "closed"));
}
