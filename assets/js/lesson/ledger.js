import { rng, roman } from "./case.js";

// The year, club and last digits are all needed. Each wrong card differs
// along one dimension. The desk number never doubles as the serial.
export function loan(c) {
  const r = rng(c.seed ^ 0x4c4f414e);
  const club = ["ELM", "ASH", "OAK", "FIR"][Math.floor(r() * 4)];
  const number = 12 + Math.floor(r() * 76);
  const other = club === "OAK" ? "ELM" : "OAK";
  const code = club + " " + number;
  const cards = [
    [club, number, 1947],
    [other, number, 1947],
    [club, number + 1, 1947],
    [club, number, 1946],
  ];
  for (let i = 3; i > 0; i--) {
    const k = Math.floor(r() * (i + 1));
    [cards[k], cards[i]] = [cards[i], cards[k]];
  }
  return {
    code,
    cards: cards.map(([name, n, year]) => ({
      label: name + " · " + roman(n) + " · " + year,
      match: name === club && n === number && year === 1947,
      reason:
        year !== 1947
          ? "That receipt was cancelled a year before the bee."
          : name !== club
            ? "Right number, wrong workshop. Check the word on the felt."
            : "A neighbouring number. Check the numerals on the file tab.",
    })),
  };
}

export function claim(s, c, { show, action, article, learn, sound, inspect, back }) {
  const file = loan(c);
  function cup() {
    show(
      "The county cup",
      '<div class="specimen"></div><output aria-live="polite"></output>',
      "inspection",
      "Pine Hollow  ·  Spelling bee",
    );
    const status = article.querySelector("output");
    const read = (visible) => {
      if (visible && !s.seen.includes("stamp")) {
        learn("stamp");
        sound("paper");
      }
      const text = visible
        ? "Under the felt · " + file.code + ". Match this to Walter’s file in the library catalogue."
        : "Drag or use arrow keys to turn the cup. Look underneath the base.";
      if (status.textContent !== text) status.textContent = text;
    };
    try {
      const turn = inspect(article.querySelector(".specimen"), read);
      action("See underside", () => turn(true));
      action("Stand upright", () => turn(false));
    } catch {
      // A device may permit only one WebGL context. Keep the clue playable.
      article.querySelector(".specimen").remove();
      action("Read the plate underneath", () => read(true));
    }
    action("Put down", back);
  }
  function ledger() {
    if (s.seen.includes("voucher")) return receipt();
    show(
      "What does Walter owe?",
      '<p>On his file, crossed out twice in red pencil: <i>Four books. One cup. Return all five to restore privileges.</i></p><p>Find the property slip for the real trophy. The tabs list workshop, serial in Roman numerals and year, in that order.</p><div class="index-card">Felt mark &nbsp; · &nbsp; <b>' +
        file.code +
        '</b><br>Hollow County &nbsp; · &nbsp; Spelling &nbsp; · &nbsp; 1947</div><p class="aside">X is ten, L fifty, V five, I one. A smaller numeral before a larger one is subtracted.</p><output aria-live="polite"></output>',
      "paper ledger",
      "Borrower   ·   Pruitt, Walter",
    );
    for (const card of file.cards)
      action(card.label, () => {
        if (!card.match) {
          sound("paper");
          article.querySelector("output").textContent = card.reason;
          return;
        }
        learn("voucher");
        sound("chime");
        receipt();
      });
    action("Leave the file", back);
  }
  function receipt() {
    show(
      "An unused ticket",
      '<div class="index-card"><b>June 9, 1947 &nbsp; / &nbsp; ' +
        file.code +
        "</b><p>“The books can come back without the boy. When the last article is found, put this ticket in his hand. There is no fine.”</p><i>E. Avery</i></div><p>Behind it lies a new library card. Miss Avery has kept it current with ten tiny stamps, one every September.</p><p>Leave the cup on Walter’s desk, then choose the library ticket at the time capsule.</p>",
      "paper look",
      "Borrower   ·   Pruitt, Walter",
    );
    action("Keep the ticket", back);
  }
  return { cup, ledger };
}
