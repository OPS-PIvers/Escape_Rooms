// What the player sees when they examine an ordinary object. Some of these
// matter, most do not. Several carry numbers, names and times that look like
// answers. Each case rolls its own decoys so a notebook from an earlier case
// can't be trusted.
import { tenders, staff, hourText, wrap } from "./archiveCase.js";

function stream(seed) {
  let n = (seed ^ 0x5bd1e995) >>> 0;
  return (max) => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return Math.floor((n / 4294967296) * max);
  };
}
const words = [
  "twelve",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
];
// "twenty to four" style, as someone would read a pocket watch aloud.
function spoken(minutes) {
  const h = Math.floor(wrap(minutes, 720) / 60);
  const m = wrap(minutes, 60);
  if (m === 0) return words[h] + " o’clock";
  if (m <= 30)
    return (
      (m === 15 ? "quarter" : m === 30 ? "half" : m + " minutes") +
      " past " +
      words[h]
    );
  const to = 60 - m;
  return (
    (to === 15 ? "quarter" : to + " minutes") + " to " + words[(h + 1) % 12]
  );
}

export function decoys(c, seed) {
  const next = stream(seed);
  const pick = (count, avoid) => {
    for (;;) {
      const v = next(count);
      if (!avoid(v)) return v;
    }
  };
  const lines = [100, 261, 313, 647];
  return {
    // The pocket watch stopped at a time that is not the clock answer.
    watch: pick(144, (v) => Math.abs(v * 5 - wrap(c.solution, 720)) < 20) * 5,
    // A half-burned extension that is not Ada’s and not on the exchange card.
    extension: pick(900, (v) => {
      const n = v + 100;
      return n === c.extension || lines.includes(n);
    }) + 100,
    // A tender that is not the one Ada asked for.
    boat: tenders.map(([name]) => name).filter((b) => b !== c.boat)[next(3)],
    // Someone from the office, not necessarily a suspect.
    clerk: staff[next(staff.length)][0],
    meeting: 17 * 60 + 5 * next(30),
    tideHigh: 5 * 60 + 5 * next(11),
    file: pick(1250, (v) => Math.floor(v / 10) === Math.floor(c.file / 10)),
    combo: [next(12) + 1, next(12) + 1, next(12) + 1],
  };
}

// [title, html, eyebrow]
export function sights(c, d) {
  const look = "A closer look";
  return {
    calendar: [
      "Desk calendar",
      "<p>November 1936, a page to a day. Thursday the 19th has a ring of red pencil round it and a note in Hale’s hand.</p><p class=\"marginal\">Lindqvist re crates · " +
        hourText(d.meeting).replace(":", ".") +
        " · not the office</p><p>Friday’s page is already torn off.</p>",
      "Mercantile Line &nbsp; • &nbsp; Desk",
    ],
    ashtray: [
      "Cut-glass ashtray",
      "<p>Cigar ash, two burnt matches and the corner of a message slip that didn’t quite catch.</p><p class=\"file-note\">…ring back on ext. " +
        d.extension +
        " before the…</p>",
      look,
    ],
    matchbook: [
      "Matchbook",
      "<p>“The Grapes, Narrow Street, Limehouse.” Four matches left. Inside the flap, in pencil:</p><p class=\"marginal\">" +
        d.clerk +
        " · back bar · Thurs</p>",
      look,
    ],
    photo: [
      "Framed photograph",
      "<p>Hale on a yacht at Cowes, beside a heavy man in a yachting cap. Both are laughing.</p><p>On the back of the frame:</p><p class=\"marginal\">To H. With thanks for a very satisfactory survey. — R.</p>",
      "Silver frame &nbsp; • &nbsp; 1933",
    ],
    spike: [
      "Message spike",
      "<p>Telephone slips speared on a brass spike, newest on top.</p><p class=\"file-note\">Lloyd’s rang. Will ring again.<br>Lloyd’s rang again.<br>Port authority. Berth 14 cleared for Saturday.<br>Car for Mr Hale at 5.15. Calais boat 06.00.<br>Mrs Hale. Please ring home.</p>",
      look,
    ],
    newspaper: [
      "Evening Standard",
      "<p><b>ARGOSY FEARED LOST OFF USHANT</b></p><p>“The Mercantile Line steamer Argosy is believed to have foundered with all hands in heavy weather on Tuesday night. The company has expressed its deepest sympathy to the families.”</p><p>Someone has done the crossword in ink. 14 across is circled: <b>" +
        d.combo.join(" – ") +
        "</b> in the margin.</p>",
      "18 November 1936 &nbsp; • &nbsp; Late final",
    ],
    watch: [
      "Pocket watch",
      "<p>A heavy silver hunter, lying open. It has stopped at <b>" +
        spoken(d.watch) +
        "</b>.</p><p>The case is engraved “E.P. Twenty-five years’ faithful service. 1911–1936.”</p>",
      look,
    ],
    binoculars: [
      "Field glasses",
      "<p>Navy binoculars on the sill, still focused on the moorings across the basin. Through them you can make out a tender riding at anchor. Her name is painted on the bow: <b>" +
        d.boat +
        "</b>.</p>",
      "The window",
    ],
    tide: [
      "Tide table",
      "<p class=\"file-note\">THAMES · LIMEHOUSE REACH<br>19 November<br><br>High water " +
        hourText(d.tideHigh).replace(":", ".") +
        "<br>Low water " +
        hourText(d.tideHigh + 372).replace(":", ".") +
        "<br><br>Stage 2 closed for repair.<br>Tenders call by lamp and bell only.</p>",
      "Port of London Authority",
    ],
    // Things that were already in the room.
    desk: [
      "Pedestal desk",
      "<p>Walnut, heavy and expensive. The carpet is worn through on the window side where Hale stands to read. Three drawers in each pedestal, facing the chair.</p>",
      look,
    ],
    chair: [
      "Director’s chair",
      "<p>Buttoned oxblood leather. The seat is still warm. A long grey hair is caught in the button above the headrest.</p>",
      look,
    ],
    palm: [
      "Potted palm",
      "<p>A kentia palm in a glazed pot, watered recently. The saucer is full and a cigarette end floats in it.</p>",
      look,
    ],
    ladder: [
      "Library ladder",
      "<p>It runs on a brass rail along the bookcases. The top step is scuffed by boots, not slippers.</p>",
      look,
    ],
    "west-case": [
      "Box files",
      "<p>Rows of box files labelled by year and berth. 1931 to 1935 are dusty. 1936 is missing from the shelf.</p>",
      "Bookcase &nbsp; • &nbsp; West wall",
    ],
    books: [
      "Trade circulars",
      "<p>Bound copies of trade circulars. Salt-stained, mostly unread. One spine is cracked open at an article on marine insurance.</p>",
      look,
    ],
    window: [
      "The window",
      "<p>The sash is painted shut. There’s black water below and the lights of the far bank. No way out here.</p>",
      look,
    ],
    coat: [
      "Overcoat",
      "<p>Hale’s Chesterfield on the stand. In the pocket, a folded ticket. One seat on the first boat to Calais.</p>",
      look,
    ],
    cupboard: [
      "Sideboard cupboard",
      "<p>Brandy, two pewter cups and a locked petty cash box. The tin is empty when you shake it.</p>",
      look,
    ],
    freight: [
      "Customs crates",
      "<p>Stencilled M.L. LONDON. A fresh customs stamp. These crates leave on the morning tide.</p><p class=\"file-note\">MANIFEST " +
        String(d.file).padStart(4, "0") +
        " · MACHINE PARTS · 40 CWT</p><p>One of them sounds hollow when you knock.</p>",
      "The quay",
    ],
    parcels: [
      "Customs declarations",
      "<p>Tied in bundles by year. The November bundle is thinner than the rest.</p>",
      look,
    ],
    daybooks: [
      "Daybooks",
      "<p>Three daybooks. The November pages have been cut away with a razor, close to the spine.</p>",
      look,
    ],
    stamp: [
      "Rubber stamp",
      "<p>PAID IN FULL. The pad beside it is still wet.</p>",
      look,
    ],
    inkwell: [
      "Inkwell",
      "<p>A ring of blue ink has dried around the stopper. The well itself holds black.</p>",
      look,
    ],
    pen: [
      "Fountain pen",
      "<p>A cracked fountain pen. There’s still ink on the clip.</p>",
      look,
    ],
    spectacles: [
      "Reading glasses",
      "<p>Gold-rimmed. One lens is much thicker than the other.</p>",
      look,
    ],
    saucer: [
      "Coffee cup",
      "<p>The coffee is still warm. Whoever drank it left in a hurry.</p>",
      look,
    ],
    gallery: [
      "A clipper in a gale",
      "<p>Oil on canvas, signed J.H. and dated 1911. The brass plate reads “Presented to the Mercantile Line by its masters and men”.</p>",
      "The gallery",
    ],
    "ship-empty": [
      "Ship model",
      "<p>The foot of the model lifts away. The recess beneath is empty, scratched where a plate was prised out.</p>",
      look,
    ],
    "spools-dry": [
      "Typewriter ribbons",
      "<p>Used typewriter ribbons. The ink has dried out. Nothing can be read in them.</p>",
      look,
    ],
  };
}
