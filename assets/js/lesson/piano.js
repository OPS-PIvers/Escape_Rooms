// The practice sheet is optional. Correctly reading it here is equivalent
// to transcribing its four letters by hand at the lock.
import { NOTES, sound } from "./sound.js";
import { staff, staffPosition } from "./story.js";

const positions = { E: "E4", F: "F4", G: "G4", A: "A4", B: "B4", C: "C5", D: "D5" };
const shortcuts = "AWSEDFTGYHUJKOLP;";
const keyboard = Object.keys(NOTES);

export function whistle(c, sheet) {
  const dots = sheet?.querySelectorAll("ellipse");
  if (sheet?.dataset.playing) return;
  if (sheet) sheet.dataset.playing = "yes";
  c.tune.split("").forEach((ch, i) =>
    setTimeout(() => {
      if (!sheet?.isConnected || !sheet.closest("dialog[open]")) {
        if (sheet) delete sheet.dataset.playing;
        return;
      }
      sound("whistle", NOTES[positions[ch]]);
      dots[i]?.classList.add("heard");
      setTimeout(() => {
        dots[i]?.classList.remove("heard");
        if (i === 3) delete sheet.dataset.playing;
      }, 360);
    }, i * 480),
  );
}

export function playPiano(s, c, { show, dialog, article, action, learn, dismiss, bench, viewer, keysView }) {
  const found = s.seen.includes("olsen");
  const learned = () => s.seen.includes("rehearsed");
  const tune = c.tune.split("").map((ch) => positions[ch]);
  const score = found
    ? '<div class="sheet rehearsal">' +
      staff(c.tune) +
      "<div><b>Read from the bottom</b><br>Lines &nbsp; E G B D F<br>Spaces &nbsp; F A C E</div></div>"
    : "";
  show(
    found ? "Mr Olsen’s whistle" : "The upright",
    score +
      '<div class="response"><output aria-live="polite"></output><div class="bars" aria-hidden="true"></div></div>' +
      '<div class="keyframe"><div class="keys" role="group" aria-label="Piano keys"></div></div>' +
      '<p class="key-help">Tap the keys or use the shortcuts in brackets.</p>',
    "puzzle piano",
    found ? "A tune for four wheels" : "Room 4   ·   Pine Hollow, Fair and Free",
  );
  const box = article.querySelector(".keys");
  const out = article.querySelector("output");
  const sheet = article.querySelector(".sheet");
  const slots = article.querySelector(".bars");
  const bar = [];
  let strike;
  try {
    strike = keysView(box);
    box.classList.add("model");
  } catch {
    // The same HTML controls work when a second WebGL context is unavailable.
    box.querySelector("canvas")?.remove();
  }
  const prompt = () => {
    out.textContent = learned()
      ? "You know the tune. You can set it on the padlock."
      : found
        ? "Play all four notes. The marked keys run from E up to D."
        : "The bench has a hinged lid. There’s a corner of paper sticking out.";
  };
  const paint = () => {
    slots.replaceChildren();
    for (let i = 0; i < 4; i++) {
      const b = document.createElement("b");
      b.textContent = bar[i]?.slice(0, -1).replace("#", "♯") || "·";
      slots.append(b);
    }
    sheet?.querySelectorAll("ellipse").forEach((dot, i) => dot.classList.toggle("current", i === bar.length));
  };
  const reset = () => {
    bar.length = 0;
    prompt();
    paint();
  };
  reset();
  const record = (note) => {
    if (bar.length === 4) {
      if (found) reset();
      else bar.shift();
    }
    bar.push(note);
    paint();
    if (!found || bar.length !== 4) {
      out.textContent = (found ? "Note " + bar.length + " of 4  ·  " : "") + note.replace("#", "♯");
      return;
    }
    const i = bar.findIndex((v, index) => v !== tune[index]);
    if (i === -1) {
      if (!learned()) {
        learn("rehearsed");
        sound("chime");
      }
      out.textContent = "Four letters for the padlock. Set them there when you’re ready.";
      return;
    }
    const where = "Note " + (i + 1) + " is on the " + staffPosition(c.tune[i]) + ".";
    out.textContent =
      where +
      " " +
      (bar[i].includes("#")
        ? "Try the white keys."
        : bar[i][0] === tune[i][0]
          ? "Same letter, different octave."
          : "Try all four again.");
    slots.children[i].classList.add("retry");
  };
  const hotkeys = new Map();
  let white = 0;
  for (const [i, note] of keyboard.entries()) {
    const k = shortcuts[i];
    const sharp = note.includes("#");
    const index = sharp ? white : white++ + 0.5;
    const b = document.createElement("button");
    b.className = sharp ? "black" : "white";
    b.dataset.note = note;
    b.style.left = index * 10 + "%";
    b.innerHTML = (sharp ? "" : "<b>" + note[0] + "</b>") + "<span>[" + k + "]</span>";
    if (found && tuneKeys(note)) b.classList.add("range");
    b.setAttribute("aria-label", note.replace("#", " sharp "));
    b.setAttribute("aria-keyshortcuts", k);
    let timer;
    const play = () => {
      sound("piano", NOTES[note]);
      strike?.(index);
      record(note);
      b.classList.add("down");
      clearTimeout(timer);
      timer = setTimeout(() => b.classList.remove("down"), 165);
    };
    // Play on contact. A click with no pointer also works with Enter,
    // Space and assistive technology without playing twice.
    b.onpointerdown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId);
      play();
    };
    b.onpointerenter = (e) => {
      if (e.buttons === 1 && e.pointerType === "mouse") play();
    };
    b.onclick = (e) => {
      if (!e.detail) play();
    };
    hotkeys.set(k, play);
    box.append(b);
  }
  dialog.onkeydown = (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const play = hotkeys.get(e.key.toUpperCase());
    if (!play) return;
    e.preventDefault();
    if (!e.repeat) play();
  };
  learn("piano");
  if (found) {
    action("Hear the whistle", () => whistle(c, sheet));
    action("Clear notes", reset);
  } else action("Open the bench", bench);
  action("Look through the slide viewer", viewer);
  action("Close the lid", dismiss);
}

function tuneKeys(note) {
  return positions[note[0]] === note;
}
