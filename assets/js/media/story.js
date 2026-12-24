// The Ghost Print Job: everything the player reads.
//
// Each document is [title, html, style, eyebrow]. They take the seeded case
// so the Chromebooks, the poem, the book and the password change from game
// to game.
import { dairySlip, replyEnding } from "./postcard.js";
import { canSendGame } from "./draw.js";
import { THEO, poems, locals, beads, riddles } from "./case.js";
import { proofCase, instructions, dispositionEnding } from "./proof.js";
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
  games: "the dented WORDSMITH box on top of the game shelf, against the office fronts",
  fiction: "The Lighthouse at Gull Point (FIC HOL) in the fiction bookcases on the east wall",
  yearbooks: "behind the 2002 yearbook on the low shelf by the Half Caf",
  label: "behind the label card on the end of the 000 – 199 range of the rolling shelving",
  lid: "under the liner of the jigsaw box lid on the puzzle table",
  reel: "the left-hand reel on the tape recorder in the sound booth",
};
// The clock when the lights went, for the server's log.
export const clockText = (m) => {
  const total = 11 * 60 + 12 + Math.floor(m || 0);
  return (Math.floor(total / 60) % 12 || 12) + ":" + String(total % 60).padStart(2, "0");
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

// The friendship bracelet as a loop of beads. It lies the way you leave it:
// turned round by eighths, and either side up. The letters are printed on
// both sides of a bead, so turning it over only changes which way it runs.
export function bracelet(c, lie = {}) {
  const list = beads(c);
  const n = list.length;
  const r = 104;
  const spin = ((lie.turn || 0) / 8) * Math.PI * 2;
  const way = lie.over ? -1 : 1;
  const parts = list
    .map((ch, i) => {
      const a = way * (i / n) * Math.PI * 2 - Math.PI / 2 + spin;
      const x = 150 + r * Math.cos(a),
        y = 138 + r * Math.sin(a);
      const heart = ch === "♥";
      const plain = ch === "•";
      return (
        '<g transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ')"><circle r="' + (plain ? 7 : 15) +
        '" class="' + (heart ? "heart" : plain ? "spacer" : "letter") + '"/>' +
        (plain ? "" : '<text dy="5.5">' + ch + "</text>") +
        "</g>"
      );
    })
    .join("");
  // Read out clockwise from the bead at the top, as it lies.
  const round = [...Array(n).keys()].map((k) => list[(((way * (k - (lie.turn || 0) * 2)) % n) + n) % n]);
  return (
    '<svg class="bracelet" viewBox="0 0 300 276" role="img" aria-label="A loop of beads. Clockwise from the top: ' +
    round.map((ch) => (ch === "•" ? "plain" : ch === "♥" ? "heart" : ch)).join(", ") +
    '.">' +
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
        // Melted snow got to this one. The digits aren't in the page at all.
        (row.smudged ? row.tag.slice(0, 6) + '<span class="smudge" role="img" aria-label="smeared, can’t be read"></span>' : row.tag) +
        "</td><td>" +
        (row.back ? "✓" : row.note ? '<span class="pencil">' + esc(row.note) + "</span>" : "") +
        "</td></tr>",
    )
    .join("");
  return (
    '<div class="twin"><table class="loans signout"><caption>CHROMEBOOK CART B &nbsp;·&nbsp; SIGN OUT / SIGN IN &nbsp;·&nbsp; today</caption>' +
    "<tr><th>Name</th><th>Pd</th><th>Slot</th><th>Asset tag</th><th>Back</th></tr>" +
    rows +
    '</table><p class="sheet-foot">Every Chromebook has its own numbered slot. Put it back there and plug it in.</p></div>'
  );
}

// Page 6 again at the very end, as Ms. Varga reads it out at the counter
// (art/media_center/page_six.py has the same words).
export const pageSix = (c) => ({
  label: "Ms. Varga reads page 6",
  transcript: "“Kay. I turned it down. The program. Not for you. Okay, a little for you. Mostly because three weeks of not being your friend were the worst three weeks I’ve had. I’m sorry I didn’t tell you myself.<br><br>If you still want to, I’ll be at " +
    places[c.word] + " on Saturday at two, with two root beers. If you don’t come, I’ll understand. I’ll drink both, and be sad about it.<br><br>Your friend, whatever happens. Jess.”",
  clips: ["page6-a", "page6-" + c.word.toLowerCase(), "page6-b"],
});
export function documents(c, s) {
  const [call, title, author] = c.book;
  const place = places[c.word];
  const docs = {
    magnet: [
      "The red bookmark",
      '<p>There’s a tiny magnet inside the stitched X. The back of the ribbon is covered in neat little capitals.</p>' +
        '<div class="index-card"><p class="pencil">K — Bring this to our table between the blue couches. I’m still circles. You’re crosses. Block my line without finishing yours. We’re going for 436 ties in a row. — J</p></div>',
      "paper",
      "From the display behind the blue couch",
    ],
    challenge: [
      "Game 436",
      '<div class="index-card"><p class="card-head">LUNCH LEAGUE &nbsp;·&nbsp; MAY 2006</p><p class="pencil">K — I saved our game just how it was when you got up. If you ever feel like playing again, send me the next move. You don’t have to write anything else.</p><p class="sign">J</p></div>' +
        '<p>The last square you played is there in red. The signature has the same long hook as the one on the letter.</p>' +
        '<p class="aside">You can leave the challenge with your report if you keep page 6 and leave the recording in place.</p>',
      "paper",
      "In the low table",
    ],
    varga: [
      "A sticky note on the counter",
      '<div class="sticky"><p>Somebody is printing to the copier, and I can’t stay to find out who. They need me at the buses.</p><p>Theo was standing there when it started. Now he’s at the nurse and his study room is locked. Mr. Dale from IT was in this morning. And the seniors have their scavenger hunt this week.</p><p>Find out <b>who sent it</b> and <b>who it’s for</b>. Write it here before the bell. I’ll owe you one.</p><p class="sign">— Ms. V</p><p>P.S. The class is in the cafeteria till the plows come. You have the place to yourself.</p></div>',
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
      '<div class="index-card twin"><p class="card-head">STUDY ROOM A &nbsp;·&nbsp; RESERVED</p><p>4th period, 10:58 – 11:50<br><b>' +
        THEO +
        "</b></p><p>Your door code is the <b>last four digits of the asset tag</b> on the Chromebook you signed out today.</p><p class=\"stamp\">MEDIA CENTER</p></div>" +
        "<p>Through the glass you can see a backpack on a chair, an open Chromebook and a few papers on the table. The keypad’s light is red.</p>",
      "paper",
      "Study Room A",
    ],
    sheet: [
      "The sign-out sheet",
      "<p>Every return gets a check mark. Somebody signed with snow on their gloves. Click a row to circle it, and it goes in your notebook. You can keep two. Click it again to erase the circle.</p>" + sheet(c),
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
      '<p class="beside">He’s still logged in. His print jobs are up on the screen: a bio lab report, two pages, sent at 11:01. Nothing with six.</p><div class="screen twin"><p class="screen-head">Print jobs &nbsp;·&nbsp; ' +
        c.theoTag +
        '</p><table class="loans"><tr><th>Document</th><th>Printer</th><th>Pages</th><th>Sent</th></tr><tr><td>Bio lab report — Enzymes</td><td>MC-Copier</td><td>2</td><td>11:01 AM</td></tr><tr><td>APUSH notes wk 14</td><td>MC-Copier</td><td>1</td><td>Mon 9:12 AM</td></tr></table></div>',
      "paper",
      "Study Room A",
    ],
    workorder: [
      "A work order",
      '<div class="index-card workorder"><p class="card-head">DISTRICT TECHNOLOGY &nbsp;·&nbsp; WORK ORDER #26-4471</p><p><b>Location:</b> Media Center &nbsp; <b>Date:</b> Tuesday 12/15<br><b>Issue:</b> Storm coming. Test the generator circuit (red outlets).</p><p class="pencil">7:40 Red outlets OK: copier, front desk computer, Chromebook cart, print lab.<br>7:55 One more behind the 900s, back corner. Nothing handy to test it with, so I plugged this old beige box back in. Light came on. Outlet OK. LIBSRV01? Not on my inventory. Left it plugged in. Will come back for it.<br>8:05 Print lab keypad is still on its 2006 code. Nobody ever changed it.<br>8:10 New copier still has the old library printer’s address. Harmless.</p><p><b>Status:</b> Closed &nbsp;·&nbsp; G. Dale</p></div>',
      "paper",
      "Taped to the old server",
    ],
    envelope: [
      "An envelope inside the book",
      '<div class="letter"><p>K —</p><p>You found it. Of course you did.</p><p>Here’s my half of the bracelet. You’ve still got yours. I know you do.</p><p>The rest of the pages are waiting at the library printer. I sent them private so nobody but you would get them, and I didn’t write the PIN anywhere you’d think to look. Remember Mr. H.’s lighthouse puzzle, the one we swore we’d finish before graduation? I took four pieces out of the sky and wrote the PIN across the backs while they were still joined. Put them back where they go and turn that bit over.</p><p>Here’s the first one.</p><p>' +
        esc(riddles[c.spots[0]]) +
        "</p><p>" +
        esc(riddles[c.spots[1]]) +
        '</p><p>I put where the last one is on the library server, in case I forget. Log in as me. My password is what you called me in seventh grade. You strung it for me yourself, so no excuses.</p><p class="sign">— J</p></div>',
      "paper",
      "Inside " + esc(title),
    ],
    bracelet: [
      "Half a friendship bracelet",
      "<p>Embroidery thread, faded to pastel, with letter beads strung between little plain ones.</p>" + bracelet(c, s.bracelet),
      "paper",
      "From the envelope",
    ],
    queue: [
      "LIBSRV01 · Print queue",
      '<div class="screen old"><p class="screen-head">LIB-COPIER on LIBSRV01 &nbsp;·&nbsp; Printer queue</p><table class="loans"><tr><th>Document</th><th>Owner</th><th>Pages</th><th>Submitted</th><th>Status</th></tr><tr><td>' +
        JOB +
        "</td><td>jmoreno</td><td>6</td><td>" +
        sentText(c) +
        "</td><td>" + queueStatus(s) + '</td></tr></table><ul class="screen-log" aria-label="Event log">' +
        [
          [sentText(c), "Job received from Jess Moreno, library aide."],
          [jamText(c), "Paper jam. Job held."],
          ["6/9/2006 3:30 PM", "Unplugged. 1 job waiting."],
          ["12/15 7:55 AM", "Plugged in. Standing by."],
          ["12/15 11:02 AM", "Started after power loss. Job resumed. Page 1 printed."],
          ["12/15 11:03 AM", "Printer not responding. Job held."],
          ["12/15 " + clockText(s.darkAt) + " AM", "Started after power loss. Page 2 printed. Pages 3 to 6 are private and need a PIN."],
          ...(s.released ? [["12/15", "PIN accepted. Pages 3 to 6 printed."]] : []),
        ].map(([when, what]) => "<li><time>" + when + "</time> " + what + "</li>").join("") +
        '</ul><div class="notepad"><p class="screen-head">for_K.txt - Notepad</p><p>last piece, in case i forget:</p><p>it’s on our tape. SIDE B, in the booth behind the books in the print lab. play it through to the red bit, then look at the reel.</p><p>print lab door = the minute i hit print on this. 24 hour, like the clock in there.</p></div></div>',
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
      "<p>You slide the finished strip off the edge of the table onto your palm and turn it over. Across the gray backs, in purple gel pen, faded but readable:</p>" +
        stripBack(c) +
        "<p>A four-digit number, written across all four pieces so it only reads when they’re together.</p>",
      "paper",
      "The puzzle table",
    ],
  };
  // The pieces, each as it turned up, face up and face down.
  const found = {
    envelope: "It was in the envelope, with the bracelet.",
    games: "It was in the bottom of the WORDSMITH box, under the tile bag.",
    fiction: "It was tucked in the back of The Lighthouse at Gull Point, as a bookmark.",
    yearbooks: "It was taped to the back of the shelf behind the 2002 yearbook.",
    label: "It was behind the label card on the end of the 000 – 199 range.",
    lid: "It was under the paper liner in the jigsaw box lid, all this time.",
    reel: "It was taped to the hub of the girls’ tape, under the last few turns.",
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
    ["551.48 LIN", "Lakes and Rivers of the Upper Midwest", "Lindgren, Karin"],
    ["572 PRI", "Enzymes: A Practical Introduction", "Price, Nicholas"],
    ["641.5 MIT", "Baking on the Prairie", "Mitchell, Ruth"],
    ["796.91 OST", "Iceboats and Iceboating", "Ostrom, Carl"],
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
      s.power === false ? "<p>A wall-sized touch screen, black. You can see your own flashlight in it.</p>" : "<p>A wall-sized touch screen on a rolling stand. Ms. Varga’s slide is still up: <b>Is it a good source?</b> Who made it? When? Why? Can you check it somewhere else?</p><p>Good questions for a print job too.</p>",
    ],
    "poster-0": ["A poster", "<p><i>The Lighthouse at Gull Point</i>, M. E. Holloway. A READ poster from the publisher. The same picture as the jigsaw on the puzzle table.</p>"],
    "poster-1": ["A poster", "<p><i>Winter Count</i>, Joseph Red Cloud. Bare birches and a lot of white. It’s about what the parking lot looks like right now.</p>"],
    "poster-2": ["A poster", "<p><i>Paper Moons</i>, Ada Lindqvist. There are four copies on hold.</p>"],
    "poster-3": ["A poster", "<p><i>The Long Field</i>, Teresa Oyelaran. The book club’s pick for January.</p>"],
    "poster-4": ["A poster", "<p><i>Signal Fire</i>, Daniel Okafor. A small orange fire on a very dark hill. Every copy has been checked out since the week it went up.</p>"],
    "puzzle-table": [
      "The puzzle table",
      "<p>A jigsaw of a lighthouse at night, done except for four holes in a row in the sky. The tape on its box says <b>LIBRARY AIDES 05–06</b>, and a card says “Add a piece, take a breath.”</p><p>Ms. Varga gets it out every December. It has never once been finished.</p>",
    ],
    games: ["The game shelf", "<p>Ten games, three jigsaws and a tray of card decks. <b>WORDSMITH</b> is on top with one corner of its lid stove in. The clipboard beside it says three games are signed out, one of them since October.</p>"],
    returns: ["The returns cart", "<p>Three shelves of returns, waiting to go back where they belong. In December nobody ever catches up.</p>"],
    "book-bin": ["The book drop", "<p>A gray truck with a floor on springs, so the books never fall far. There are four in it. People return things on Fridays.</p>"],
    "shelf-0": ["New books", "<p>The new arrivals, three of them standing face-out on top: <i>Paper Pilot</i>, <i>A Field Guide to Wishes</i> and one with a castle keep on it. Everybody who works here has already read the castle one.</p>"],
    "shelf-1": ["Graphic novels", "<p>The most-borrowed shelf in the building. Half of these will be gone again by Friday.</p>"],
    "shelf-2": [
      "The yearbooks",
      s.seen.includes("secret:yearbook")
        ? "<p>One for every year from 1999 to 2026, back in their row.</p>"
        : "<p>One for every year from 1999 to 2026, the year printed at the foot of each spine. The one for <b>2006</b> sticks out a little, as if someone pulled it recently.</p>",
    ],
    "shelf-fiction": ["Fiction", "<p>Two tall bookcases of fiction on the east wall, A to Z by author. The H’s are on the lower shelves.</p>"],
    flag: ["The flag", "<p>A classroom flag on a slanted pole by the windows, hanging still. A gold cord and tassel hang from the top of the pole.</p>"],
    clock: ["The clock", "<p>A plain school clock on the half wall over the Chromebook cart. Its minute hand jumps forward every sixty seconds with a little clunk.</p>"],
    window: ["The windows", "<p>It’s coming down sideways. The far side of the parking lot is gone, and the trees by it are just a darker kind of white.</p>"],
    doors: ["The hallway doors", "<p>Glass doors to the main hallway. Leaving now would mean Ms. Varga comes back to an empty library and no answer.</p>"],
    "staff-door": ["The workroom door", "<p>STAFF ONLY, and locked. Ms. Varga keeps the laminator in there, and Mr. H.’s old chair.</p>"],
    "exit-sign": ["An exit sign", "<p>Green and humming. It runs on its own battery.</p>"],
    "exit-door": ["The emergency exit", "<p>A gray steel door out to the parking lot. EMERGENCY EXIT ONLY. ALARM WILL SOUND. Everybody knows somebody who tried it once.</p>"],
    phone: ["The desk phone", "<p>A dark gray desk phone. The front office button has been pushed so many times it’s shiny.</p>"],
    "chair-desk": ["Ms. Varga’s chair", "<p>A mesh office chair, pushed back in a hurry.</p>"],
    "book-tub": ["The holds shelf", "<p>Books waiting for students between two bookends, each with a paper slip sticking out of the top: names and the date they came in.</p>"],
    computerOff: ["The circulation computer", "<p>The library catalog is open on it.</p>"],
    lights: ["The ceiling lights", s.power === false ? "<p>Dead. The white boxes on the walls are doing what they can.</p>" : "<p>Flat LED panels set into the ceiling grid, bright and even.</p>"],
    column: ["A pillar", "<p>A square pillar, painted the same cream as the walls, holding up the ceiling and not much else. The corners are chipped at backpack height.</p>"],
    bin: ["Recycling", "<p>A big blue recycling bin tucked behind the paper shelf, mostly paper. One printed page on top is a calendar from 2019. The black can beside it is for everything else.</p>"],
    tables: ["A classroom table", "<p>A white table on casters, left the way its class left it: worksheets, water bottles, somebody’s calculator. They had two minutes to get to the cafeteria.</p>"],
    chairs: ["A chair", "<p>A chair on casters. They all roll. They’re not supposed to.</p>"],
    stools: ["A stool", "<p>A red high-top stool, the kind everybody fights over at lunch.</p>"],
    hightop: ["A high-top table", "<p>Another tall table, across from the offices. Whoever was here left in a hurry too.</p>"],
    "shelf-3": ["The face-out display", "<p>Books turned cover-out behind the blue couches.</p>" +
      (s.items.includes("magnet") ? "<p>There’s a dent in a book where the little red clasp sat.</p>" : "<p>On the shelf nearest the copier, a red ribbon sticks out of a book laid flat.</p>")],
    cafe: ["A café table", "<p>First lunch was over before the storm got bad. Some of it is still here.</p>"],
    booth: ["The booth tables", "<p>Two long tables in the middle of the floor with red and white benches on both sides, the best seats in the building. Somebody has left a pencil in the crack of the cushion.</p>"],
    sofa: ["The blue couches", "<p>Low blue couches, mostly for reading and partly for napping.</p>" +
      (s.gameOpen ? "<p>The table stands open between them. There’s a little tray of game pieces inside.</p>" :
        "<p>Someone scratched a game of tic-tac-toe into the table between them. Two tiny brass hinges catch the light.</p>")],
    "caf-booth": ["A Half Caf booth", "<p>Red and white benches on both sides of a little white table, one of a row along the wall. At lunch they fill up in about forty seconds.</p>"],
    "caf-stools": ["A counter stool", "<p>A black shell on a wire frame, one of eight. Two are pulled out, as if somebody only just got up.</p>"],
    "cafe-counter": ["The Half Caf counter", "<p>A long white counter with eight black stools, for eating sitting high. Two coffee cups, a napkin holder and nobody.</p>"],
    "conf-b": ["Conference Room B", "<p>Through the glass: a long table, a dozen chairs and a counter with cabinets. It’s where meetings go to be long.</p>"],
    reams: ["Copy paper", "<p>Reams of copy paper stacked by the copier, and a box of toner nobody wants to open.</p>"],
    lectern: ["The front table", "<p>Ms. Varga’s laptop is plugged into the big display, open to the same slide.</p>"],
    "study-b": [
      "Study Room B",
      "<p>The door stands open. Notices are pinned to a cork board on the back wall: tutoring, winter reading, the debate team, lost and found. Tucked under one of them is a sheet of bright yellow paper:</p><div class=\"index-card flyer\"><p class=\"card-head\">SENIOR SCAVENGER HUNT</p><p>Friday, December 18! Yellow paper only, so nobody throws a clue out by mistake. Clues go up <b>Thursday night</b>. First team to the finish gets front-row seats at graduation. Questions? Ask Sam Kowalczyk, Student Council</p></div>",
    ],
    "office-desk": ["The office desk", "<p>A white U-shaped desk under a gray hutch, the kind you could lose a stapler in for a semester. Nobody is here.</p>"],
    "holds-truck": ["An empty book truck", "<p>Inside the top tray someone has written <i>Returned books go here. Loose papers to the lab.</i></p>"],
    "office-monitors": ["The transfer desk", s.power === false ? "<p>Two dark monitors. The office isn’t on the generator.</p>" : "<p>The left screen has a request from the radio club: they want <i>Side B</i> for the reunion special, and the recording is missing. Under it, a line about a square crank locked in the Chromebook cart. The right screen shows two tracks of audio with a line down them, <i>Program</i> on one side and <i>Private</i> on the other. Whoever does the transfer is told to stop there.</p>"],
    "office-phone": ["The office phone", "<p>One new voicemail, transcribed on the little screen. “It’s Dale. I plugged that old beige box behind the 900s back in this morning and forgot to pull it. If the power blinks, it’ll start itself up. Just so nobody gets a fright.”</p>"],
    "office-papers": ["Equipment loans", "<p>AV crank · print lab · square drive. Someone crossed out <i>lost</i> and penciled in <i>locked in the Chromebook cart. Ask first. — V.</i></p>"],
    "office-chair": ["The desk chair", "<p>A mesh task chair, set to exactly the height of one particular person.</p>"],
    "office-guest-chair": ["The guest chair", "<p>For students who drop in with a question. Or a Chromebook that won’t turn on.</p>"],
    "office-banner": ["A signed banner", "<p>A fabric banner from a class: THANK YOU! in big blue letters, paper flags across the top and two dozen signatures in every color of marker. Someone wrote <i>Best. Class. Ever.</i> and underlined it twice.</p>"],
    "office-quixote": ["Two painted boards", "<p>Student paintings of <i>Don Quixote</i>: a windmill against a blue sky, and the knight with Sancho riding under a scribbled sun. Tilting at windmills, the classic.</p>"],
    "office-bin": ["The wastebasket", "<p>A crumpled sticky note and a granola bar wrapper. Nothing printed.</p>"],
    "study-a-open": ["Study Room A", "<p>The door stands open. Theo’s Chromebook and his papers are on the table, and his backpack is on a chair.</p>"],
    desk: ["The circulation desk", "<p>Book jackets and art prints, taped up two deep along the counter. A little radio trophy catches the light. Ms. Varga’s note is stuck to the top.</p>"],
    "study-a-table": ["Theo’s table", "<p>A biology textbook, a pencil case and a steel water bottle with stickers on it.</p>"],
    backpack: ["Theo’s backpack", "<p>A green backpack hanging on a chair. You don’t go through someone’s backpack.</p>"],
    whiteboard: [
      "The whiteboard",
      "<p>Two different people’s writing. On the right, last night’s notes about enzymes, with a graph. On the left, a list:</p><blockquote>THEO 4th pd<br>1. finish enzyme lab ✓<br>2. PRINT IT (2 pgs) ✓<br>3. nurse 11:10 !!<br>4. eat something</blockquote>",
    ],
    "cart-shut": ["The Chromebook cart", "<p>A steel charging cart with thirty slots. Its doors are held shut by a four-digit combination lock.</p>"],
    "cart-open": ["The Chromebook cart", "<p>Rows of Chromebooks, charging. A few slots are empty.</p>"],
    "range-label": ["The shelving", "<p>Rolling shelves on rails, packed tight to save room. Turn the wheel on a range’s end to open an aisle next to it. The cards on the ends say what each range holds.</p>"],
    "range-books": ["The shelves", "<p>Rows of nonfiction in call-number order.</p>"],
    "range-fixed": ["The last range", "<p>The range at the back doesn’t have a wheel. It’s bolted to the floor: the shelf that never moves. Its label reads <b>900 – 999 · History · Geography</b>.</p>"],
    drawerShut: ["Ms. Varga’s desk", "<p>A drawer pedestal under the counter. The top drawer isn’t locked.</p>"],
  };
}

// What you know about K. Any one of these is enough to work it out.
export const kClues = ["secret:yearbook", "secret:flyer", "secret:initials", "secret:half"];
export const knowsK = (s) => kClues.some((id) => s.seen.includes(id));

// What you've found out about each person, in the notebook: only facts, in
// the words of the thing you found them on. [who, [[seen, fact], ...]]
const seenAny = (s, ...ids) => ids.some((id) => s.seen.includes(id) || s.items.includes(id));
export function evidence(c, s) {
  const rows = [
    ["Theo Bergstrom", [
      [["varga"], "Standing at the copier when it started."],
      [["theo"], "His Chromebook sent two pages at 11:01, both about enzymes."],
      [["look:whiteboard"], "On his list: “PRINT IT (2 pgs)”, checked off, then the nurse."],
      [["page1"], "Left a note: picked up page 1 by accident. “Not mine.”"],
    ]],
    ["Mr. Dale, IT", [
      [["varga"], "In the media center this morning."],
      [["workorder"], "7:55, plugged an old server back in behind the 900s and left it on."],
      [["look:office-phone"], "Says the server starts itself when the power blinks."],
    ]],
    ["The seniors", [
      [["varga"], "Running a scavenger hunt this week. The file is called " + JOB + "."],
      [["look:study-b"], "Their clues are on yellow paper and don’t go up until Thursday night."],
      [["look:study-b"], "Their contact is Sam Kowalczyk. That’s a K."],
    ]],
    ["Jess Moreno", [
      [["queue"], "Submitted the job at " + sentText(c) + "."],
      [["envelope"], "Wrote to K about finishing the lighthouse “before graduation”."],
      [["secret:flyer"], "Signed up as a library aide for 2005–06, with Kay Varga."],
      [["secret:yearbook"], "In the 2006 yearbook with Kay Varga, “partners in crime (and Dewey)”."],
      [["secret:initials"], "K.V. + J.M., scratched under the front counter."],
      [["secret:half"], "Ms. Varga keeps the other half of the bracelet in her drawer."],
      [["tape"], "On the tape: “I’m Jess.” “And I’m Kay.”"],
    ]],
  ];
  return rows
    .map(([who, facts]) => [who, facts.filter(([ids]) => seenAny(s, ...ids)).map(([, fact]) => fact)])
    .filter(([who, facts]) => facts.length && (who !== "Jess Moreno" || seenAny(s, "queue", "secret:flyer", "secret:yearbook")));
}

// The main thread in order: [step, done, three hints]. A step you got past
// some other way counts as done. `hard` are steps that never do: a teacher's
// locks, each with its card.
export function trail(c, s, hard = []) {
  const has = (id) => s.items.includes(id);
  const seen = (id) => s.seen.includes(id);
  const [call] = c.book;
  const key = proofCase(c);
  const p = s.proof || {};
  const missing = c.pieces.map((_, k) => k).filter((k) => k && !has("piece-" + k));
  const rooms = missing.filter((k) => c.pieces[k].where !== "reel");
  const rows = [
    ["varga", seen("varga"), "Ms. Varga left you a note before she ran out.", "Look on the circulation desk counter.", "Examine the yellow sticky note on the circulation desk."],
    ["page2", has("page2"), "The copier woke up when the lights went out. See what it printed.", "The copier stands against the pillar just south of the circulation desk. Its screen is still lit.", "Examine the copier’s output tray and take the page."],
    ["slip", seen("slip") || s.studyOpen, "Theo has page 1, and his study room is locked. Something is taped to its door.", "Study Room A is the last room along the west wall, at the south end by the Half Caf. There’s an emergency light on inside.", "Examine the door of Study Room A to read the slip."],
    ["sheet", seen("sheet") || s.studyOpen, "The door code depends on the Chromebook Theo signed out.", "Chromebooks are signed out on a clipboard on their cart, by the half wall beside the classroom.", "Examine the clipboard on the Chromebook cart."],
    ["study", s.studyOpen, "Theo’s row on the sheet is smeared, but the rest of the sheet can still tell you which Chromebook he has.", "Every Chromebook lives in its own numbered slot. Somebody else signed out the one in Theo’s slot earlier today, and their row is dry.", c.before.name + " had the same Chromebook earlier: " + c.theoTag + ". Enter " + c.doorCode + " on Study Room A’s keypad."],
    ["page1", has("page1"), "Theo’s things are on the table in Study Room A.", "Look at the papers by his Chromebook.", "Examine the papers on the table in Study Room A."],
    ["catalog", s.found, "Page 1 hides a word to look up.", "Read the first letter of each line of the poem. Search the catalog on the circulation computer for it.", "Search the catalog for " + c.word + ". The book is " + call + "."],
    ["aisle", s.aisle === 5 || has("envelope"), "The book is in the 900s, on the rolling shelving along the north wall.", "Turn the wheel on a range to open the aisle on its west side. The 900s are on the range that doesn’t move.", "Turn the wheel on the range labeled 800 – 899 to open the aisle in front of the 900s."],
    ["book", has("envelope"), "Find the book from the catalog on the shelf that never moves.", "Walk into the open aisle and examine the 900s, on the range at the back.", "Take out " + call + " from the 900s."],
    ["server", s.serverIn, "The letter in the envelope says to log in to the library server. The bracelet has the password on it.", "The server is the beige box low down on the 900s shelf, at the far end of the aisle. On the bracelet, a nickname starts right after the heart. It might read better from the other side.", "Log in as jmoreno with the password " + c.nickname + "."],
    ["lab", !!p.open, "The last piece is on a tape in the print lab, and Jess set the lab’s door to a time.", "She set it to the minute she hit Print, the way a 24-hour clock says it. The server’s queue shows when the job was submitted. The jam came later.", "Jess hit Print at " + c.sent.time + ". Enter " + key.code + " on the print lab’s keypad, between Study A and Study B."],
    ["films", !!p.registered, "The bookcase in the print lab is on tracks. The light box says how to move it.", "Turn the three films on the light box until all their dots land in the black square.", "Examine the light box. Keep turning cyan, magenta and yellow until each one stops at “aligned”."],
    ["crank", !!p.handle, "The bookcase needs a crank. A tag beside the socket says where Ms. Varga keeps it.", "It’s locked in the Chromebook cart. The lock wants the slots still signed out this period, smallest first.", "The 4th period slots without a check mark are " + c.out.map(two).join(" and ") + ". Set the cart’s lock to " + c.cartCode + " and take the crank off its hook."],
    ["drive", !!p.booth, "Fit the crank beside the books. The films say which way to turn it.", "The films show the shaft from the back. You’re standing at the front, so every turn goes the other way.", "From the front, turn the crank " + instructions(key).replaceAll("  /  ", ", then ") + "."],
    ["splice", !!p.restored, "The tape in the booth is in three pieces. Kay’s cue card gives the order.", "Play each cut and match it to the cue card: the hall has the double doors, the desk has the stamp, the road has the horn.", "Splice them in this order: " + key.timeline.map((id) => ["the hall", "the desk", "the road"][id]).join(", ") + "."],
    ["pieces", missing.length === 0, "Four pieces of sky are hidden around the library. The envelope and the server say where.", "Still missing: " + missing.length + ". " + (rooms.length ? "Reread the letter in the envelope." : "Reread the note on the server."), "Look " + missing.map((k) => (c.pieces[k].where === "yearbooks" ? "" : "in ").replace("in ", { label: "", lid: "", reel: "on " }[c.pieces[k].where] ?? "in ") + spotPlaces[c.pieces[k].where]).join("; and ") + "."],
    ["jigsaw", s.flipped, "Put the four pieces back in the lighthouse jigsaw on the puzzle table.", "Each piece fits one hole, and only the right way up. Turn a piece until its tabs match the hole.", "Once all four are in, turn the strip over and read the backs."],
    ["copier", s.released, "The PIN for the held pages is on the backs of the jigsaw pieces.", "It only reads with the four pieces joined in the puzzle and turned over.", "Enter " + c.pin + " on the copier."],
    ["kay", knowsK(s) || s.forK === "varga", "Jess wrote six pages to somebody she called K. Work out who K is.", "Jess Moreno was a library aide here in 2005–06, and so was K. The school keeps a yearbook for every year.", "Pull out the 2006 yearbook, on the low shelf by the Half Caf."],
    ["report", s.done, "You know who sent it and who it’s for. Tell Ms. Varga before the bell.", "Leave your answer on her sticky note at the circulation desk.", "Examine Ms. Varga’s note on the counter and fill in your answer."],
  ];
  // Walk back from the end: once something further on is done, whatever led
  // up to it is behind you. Turning a wheel at random proves nothing.
  let past = false;
  for (let i = rows.length - 1; i >= 0; i--) {
    const [step, done] = rows[i];
    if (done && !["aisle", "kay", "crank", "slip", "sheet"].includes(step)) past = true;
    else if (past && !done && !hard.includes(step)) rows[i][1] = true;
  }
  return rows;
}

// One line under the clock: the question in front of you. Where to look for
// the answer is what the hints are for.
const goals = {
  varga: "What does Ms. Varga need?",
  page2: "What did the copier just print?",
  slip: "Who has page 1?",
  sheet: "Which Chromebook does Theo have?",
  study: "What’s the code to Theo’s study room?",
  page1: "Where did Theo leave page 1?",
  chromebooks: "What opens the Chromebook cart?",
  catalog: "What is the poem telling you to look up?",
  aisle: "How do you get to the 900s?",
  book: "Which book has the next clue in it?",
  server: "What did K call J in seventh grade?",
  lab: "When did Jess hit Print?",
  films: "What’s behind the books in the print lab?",
  crank: "Where’s the crank for the bookcase?",
  drive: "Which way does the crank go?",
  splice: "What order does the tape go in?",
  pieces: "Where’s the rest of the sky?",
  jigsaw: "What’s on the back of the sky?",
  copier: "What’s on the last four pages?",
  kay: "Who is K?",
  report: "Who sent it, and who is it for?",
};
export function goal(steps, s) {
  const row = steps.find(([, done]) => !done);
  if (!row) return "";
  const [step] = row;
  const found = s.items.filter((id) => /^piece-/.test(id)).length;
  return goals[step] + (step === "pieces" ? " (" + found + " of 4 pieces)" : "");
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
  ["sender", "Return to Sender"],
];
// Your note for Ms. Varga: a sentence with blanks. A blank's choices are the
// names, times and places you've come across, so the list grows as you look.
export function blanks(c, s) {
  const at = (...ids) => seenAny(s, ...ids);
  const people = [
    ["theo", "Theo Bergstrom", true],
    ["dale", "Mr. Dale", true],
    ["seniors", "the seniors", true],
    ["varga", "Ms. Varga", true],
    ["sam", "Sam Kowalczyk", at("look:study-b")],
    ["jess", "Jess Moreno", at("queue", "page6", "secret:flyer", "secret:yearbook")],
    ["halvorsen", "Mr. Halvorsen", at("secret:flyer")],
    ["author", c.book[2].split(", ").reverse().join(" "), at("record", "envelope")],
  ].filter(([, , known]) => known);
  const times = [
    ["755", "this morning at 7:55", at("workorder")],
    ["1101", "this morning at 11:01", at("theo")],
    ["1102", "this morning at 11:02", true],
    ["may", "on May " + c.sent.day + ", 2006", at("queue")],
    ["june", "on June 9, 2006", at("queue")],
  ].filter(([, , known]) => known);
  const places = [
    ["copier", "the copier", true],
    ["desk", "the front desk computer", true],
    ["chromebook", "Theo’s Chromebook", at("sheet", "slip", "theo")],
    ["server", "the old server", at("queue", "server", "workorder")],
  ].filter(([, , known]) => known);
  const causes = [
    ["lab", "Theo printed his lab report", true],
    ["blink", "the power blinked", true],
    ["bell", "4th period started", true],
  ];
  return {
    who: ["Who pressed Print", people, "jess"],
    when: ["When they pressed it", times, "may"],
    where: ["Where the job waited", places, "server"],
    plug: ["Who plugged it back in", people, "dale"],
    cause: ["What set it going", causes, "blink"],
    lift: ["Who picked up page 1", people, "theo"],
    k: ["Who K is", [...people, ["unsure", "somebody I couldn’t work out", true]], "varga"],
  };
}
export const statement = [
  "", "who", " pressed Print ", "when", ". The job never came out. It’s been waiting on ", "where", " ever since. This morning ", "plug",
  " plugged that back in, and when ", "cause", ", it picked up where it left off. ", "lift", " walked off with page 1 by accident. All six pages are for K, and K is ", "k", ".",
];
export const wrongBlanks = (c, s, answer) => Object.entries(blanks(c, s)).filter(([key, [, , right]]) => answer[key] !== right).map(([key]) => key);
// What the note says about the two things she asked for.
export const accused = { jess: "2006", theo: "theo", dale: "dale", sam: "seniors", seniors: "seniors" };
export function endingOf(s) {
  if (s.blamed !== "2006") return "wrong";
  if (s.forK !== "varga" && s.forK !== "unsure") return "sender";
  if (s.leftGame && !s.gave && canSendGame(s)) return "draw";
  return replyEnding(s, dispositionEnding(s) || (s.gave ? "twenty" : "closed"));
}
