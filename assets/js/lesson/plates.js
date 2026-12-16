// A separate random stream keeps existing seats, answers and saves stable.
import { rng, pupils, deskLabel } from "./case.js";

export const witnesses = [
  {
    key: "teacher-drawer",
    place: "Miss Avery’s desk drawer",
    clue: "I left the carbon with the gold stars. She said a teacher ought to keep a copy.",
    note: "Loan receipt · County fair office to E. Avery. One display cup, for a picture lesson. Return with the bunting.",
    detail:
      "Miss Avery takes the carbon from you. “I signed this. I could have said something at assembly.” She finds a fountain pen and signs again.",
  },
  {
    key: "bench",
    place: "the piano bench",
    clue: "I tucked the bill behind Mr Olsen’s music, under the seat. He saves every scrap.",
    note: "Props for the school concert · One imitation silver cup, on hire from Hollow Players. Also used by the camera club.",
    detail: "Mr Olsen finds the price on the bill. “Two bits for a tin cup,” he says. “And what did it cost you, Walt?”",
  },
  {
    key: "record",
    place: "the gramophone in the boiler room",
    clue: "We slipped the second label inside the sleeve of our class record, down by the fire.",
    note: "Recording log · After the last song we set a swimming prize on the counter. Turned the engraving away from the camera. Took four pictures.",
    detail:
      "Mr Olsen rubs the paper label between finger and thumb. “I won that swimming cup,” he says. “I wondered where the dents came from.”",
  },
];

export function plateCase(c) {
  const random = rng(c.seed ^ 0x50484f54);
  const pick = (a) => a[Math.floor(random() * a.length)];
  const pupil = pick(pupils.map((_, i) => i).filter((i) => i > 1 && !c.absent.includes(i)));
  const desk = c.deskOf(pupil);
  const witness = pick(witnesses);
  const day = pick([10, 11, 12, 13]);
  const order = [0, 1, 2, 3];
  for (let n = 3; n > 0; --n) {
    const j = Math.floor(random() * (n + 1));
    [order[j], order[n]] = [order[n], order[j]];
  }
  if (order.every((v, i) => v === i)) order.reverse();
  return {
    desk,
    name: pupils[pupil],
    witness,
    day,
    order,
    marks: deskLabel(desk) + day,
    print: pick([1, 2, 3]),
    crop: [pick([-1, 1, 2]), pick([-1, 1])],
  };
}

// A correction about the picture can stand alone. A signed account about
// the real cup requires the intact card, the diary and Ruth’s own voice.
export function canSign(s) {
  return !s.burned && !s.sealed && s.items.includes("scorecard") && s.seen.includes("record") && s.seen.includes("diary");
}
export function plateEnding(s) {
  if (!s.capsuleOpen || !s.proved) return null;
  if (s.delivery === "signed" && canSign(s)) return "signed";
  if (["private", "press"].includes(s.delivery)) return s.delivery;
  return null;
}

export function correctionText(kind, s, c) {
  const { name, witness, day } = plateCase(c);
  const note =
    "<p>On the back of a picture, in a child’s careful hand: <i>A story in four frames. June " +
    day +
    ". Photographs by " +
    name +
    ".</i></p>";
  const ending = {
    private:
      "<p>You put the envelope in Walter’s hand. He reads the clipping with his thumb over his name. “I learned to do that on the bus,” he says.</p><p>He asks for the school stamp. Across the envelope he prints <i>On loan to Walter Pruitt</i>. “I’ll bring these back when I’m ready.”</p><p>In June the new librarian finds an envelope in the book drop. Inside are four slides and an application for a card.</p>",
    press:
      "<p>You ask Miss Avery to take the pictures to the Gazette. Walter looks down at the clipping. “Will they spell my name out this time?”</p><p>On Saturday they do. The correction runs on page one, in the exact space once given to the weather. It says the photograph was staged after the cup was lost and there was no evidence against Walter Pruitt.</p><p>The new school sends him a library card. For a week, every time he stops for coffee, somebody wants to talk about the worst day of seventh grade.</p>",
    signed:
      "<p>You set the scorecard beside the four pictures. Miss Avery plays the end of the record twice. The second time Walter sings the low part.</p><p>“Can we ask her first?” he says. You’ve already addressed the envelope to " +
      c.place[0] +
      ".</p><p>Two sheets come back in June. On one Ruth writes, <i>I hid the cup.</i> On the other, Walter writes, <i>I missed the library more than the prize.</i> They both sign both sheets.</p><p>The new librarian puts them side by side under glass and gives Walter the first key to the case.</p>",
  }[kind];
  if (!ending) return "";
  const card = s.burned
    ? "The judge’s card is ash. The photograph can be corrected, but the winning word stays on the roll."
    : s.sealed
      ? "The scorecard will keep its own appointment in June."
      : s.items.includes("scorecard")
        ? "You keep the judge’s card out of the envelope."
        : "The scorecard stays behind in the cellar.";
  return (
    note +
    "<p>" +
    witness.detail +
    "</p>" +
    (s.trophyLeft
      ? "<p>He finds the cup waiting on his desk. He turns the engraving toward the windows.</p>"
      : "<p>You unwrap the real cup. He knows it by the tiny nick in the base.</p>") +
    (kind === "signed" ? "" : "<p>" + card + "</p>") +
    ending
  );
}
