import { endings } from "./story.js";
import { pictures } from "./farewell.js";

// No question contents or names from teacher lessons enter the album.
// Keep compatibility with the list of endings stored by the original game.
const endingsKey = "last-lesson-endings";
const picturesKey = "last-lesson-pictures";
function record(key, possible, earned) {
  const found = new Set();
  try {
    const list = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(list)) for (const id of list) if (possible.includes(id)) found.add(id);
  } catch {}
  if (possible.includes(earned)) {
    found.add(earned);
    try {
      localStorage.setItem(key, JSON.stringify([...found]));
    } catch {}
  }
  return found;
}
export function album(kind, picture) {
  return {
    outcomes: record(
      endingsKey,
      endings.map(([key]) => key),
      kind,
    ),
    drawings: record(
      picturesKey,
      pictures.map((_, i) => i),
      picture,
    ),
  };
}

const leads = {
  truth: "What could Walter learn from the judge’s handwriting?",
  friends: "Look above the board. What did two friends promise each other?",
  sealed: "A letter can wait for the right month.",
  ashes: "There’s still one fire in the school.",
  dark: "Which papers would you leave behind in the cellar?",
  dawn: "What happens if the sleigh arrives before you finish?",
  private: "Should the boy in the clipping get to read it first?",
  press: "A front page can hurt someone. Can it put things right?",
  signed: "What might Ruth and Walter each say in their own words?",
  library: "The last thing Walter owes is recorded under his surname.",
  carbon: "Whose unsent letter is still by the school door?",
};
export function albumPage({ outcomes, drawings }) {
  const rows = endings.map(([id, title], i) => {
    const open = outcomes.has(id);
    return (
      "<li><span>" +
      String(i + 1).padStart(2, "0") +
      "</span>" +
      (open ? "<b>" + title + "</b>" : "<details><summary>Unseen ending</summary><p>" + leads[id] + "</p></details>") +
      "</li>"
    );
  });
  return (
    "<p>You’ve seen " +
    outcomes.size +
    " of " +
    endings.length +
    ' endings. Open a blank entry for a lead.</p><ol class="outcomes">' +
    rows.join("") +
    '</ol><h3>Saved from the east wall</h3><p>Keep a drawing in your notebook until morning.</p><div class="souvenirs">' +
    pictures
      .map((p, i) =>
        drawings.has(i)
          ? '<figure><span class="exposure frame-' +
            i +
            '"><img src="assets/lesson/farewell.webp" alt="' +
            p.alt +
            '"></span><figcaption>' +
            p.title +
            "</figcaption></figure>"
          : '<span aria-label="Uncollected drawing">?</span>',
      )
      .join("") +
    "</div>"
  );
}
