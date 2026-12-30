// The Second Copy's part of the mission builder (builder.html): which
// galleries are open, and the museum's own questions.
import { GALLERIES, TAGS } from "./case.js";
import { BANK } from "./bank.js";

const NAMES = {
  g1: "Land & First Peoples",
  g2: "Fur Trade & Fort Snelling",
  g3: "Treaties, Territory & Statehood",
  g4: "1862 & the Civil War",
  g5: "Railroads, Immigrants & Industry",
  g6: "20th Century to Today",
};
const NOTES = {
  g3: "Always open: the story starts here.",
  g4: "Covers the U.S.-Dakota War, the trials and the camp at Fort Snelling. Read its boards before you assign it.",
};
const START = ["g1", "g2", "g3"];
const minutesFor = (n) => (n <= 3 ? "45" : n <= 5 ? "60" : "75");
const make = (html) => {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};

export function settings({ place, minutes, questions, add, locks }) {
  // ---- Galleries -----------------------------------------------------------
  const box = make(
    '<fieldset id="galleryChoices" style="border:1px solid #ddd;border-radius:4px;padding:10px 14px;margin:6px 0 12px"><legend style="font-weight:bold;padding:0 6px">Galleries to open</legend>' +
      GALLERIES.map(
        (g) =>
          '<label style="font-weight:normal;display:flex;gap:9px;align-items:baseline;margin:7px 0"><input type="checkbox" value="' + g + '" style="width:auto;margin:0"' + (START.includes(g) ? " checked" : "") + (g === "g3" ? " disabled" : "") + "><span><strong>" + TAGS[g].gallery + ". " + NAMES[g].replace("&", "&amp;") + "</strong>" + (NOTES[g] ? '<br><small style="color:#666">' + NOTES[g] + "</small>" : "") + "</span></label>",
      ).join("") +
      '<small id="galleryNote" style="color:#666"></small></fieldset>',
  );
  place.append(box);
  const chosen = () => [...box.querySelectorAll("input:checked")].map((i) => i.value);
  let touched = false;
  minutes.addEventListener("change", () => (touched = true));
  const paint = () => {
    const n = chosen().length;
    box.querySelector("#galleryNote").textContent = n + (n === 1 ? " gallery is" : " galleries are") + " open, about " + minutesFor(n) + " minutes. The curator has already tested the rest, so their tags are waiting on her tray.";
    if (!touched) minutes.value = minutesFor(n);
    use.textContent = "Add the museum’s questions for these galleries (" + BANK.filter((q) => chosen().includes("g" + q.g)).length + ")";
    locks(n);
  };
  // ---- The museum's questions --------------------------------------------------
  const own = make(
    '<div style="margin:0 0 14px"><button type="button" class="btn btn-secondary" id="museumQuestions" style="margin:0"></button><br><small style="color:#666">Written for the 2021 Minnesota social studies standards. Edit or delete any of them below, or mix in your own. A museum question only appears in its own gallery.</small></div>',
  );
  const use = own.querySelector("button");
  use.onclick = () => {
    const have = new Set(questions().map((q) => q.q));
    add(BANK.filter((q) => chosen().includes("g" + q.g) && !have.has(q.q)).map(({ t, q, o, c }) => ({ t, q, o, c })));
  };
  box.after(own);
  box.addEventListener("change", paint);
  paint();

  document.getElementById("modeHelp").textContent =
    "Each open gallery has one lock, with two question cards on it. A wrong answer brings the bus closer and swaps in another question. Missed questions come back later and must be answered before the storage door opens.";

  return {
    config: () => ({ galleries: chosen() }),
    // A saved mission comes back with its own galleries.
    open(config) {
      if (!Array.isArray(config.galleries)) return;
      for (const i of box.querySelectorAll("input")) i.checked = i.value === "g3" || config.galleries.includes(i.value);
      touched = true;
      paint();
    },
  };
}
// The museum's questions, for reading codes from games no teacher set up.
export const spare = BANK;
