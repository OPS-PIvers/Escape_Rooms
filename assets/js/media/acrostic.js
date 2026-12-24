// A desk reading strip doubles as a way to sample one column of the
// typescript. It never judges the word. The catalog does the lookup.
import { poems } from "./case.js";
import { esc } from "./story.js";

const centre = -7.19, east = 9.71, yaw = Math.PI/2-.2;
const first = -.0915, step = .003;
export const stripX = col => col >= 0 ? first + col*step : .098;
export const letters = (c,i) => poems[c.word].map(s => s[i]?.trim() || "·").join("");
export function marginNote(s,c) {
  return s.column >= 0 ? '<p class="sample">Page 1 &nbsp;·&nbsp; Your reading strip &nbsp; <b>' +
    esc(letters(c,s.column)) + '</b></p>' : "";
}

export function readPoem(s,c,{article,room,inspect,workArea,sound,save}) {
  // The page itself lies beside the card on a big screen.
  for (const o of article.querySelectorAll(".printout, .pencil")) o.classList.add("twin");
  const lines = poems[c.word], last = Math.max(...lines.map(l => l.length))-1;
  inspect("poem");
  article.querySelector(".printout").insertAdjacentHTML("afterend",
    '<div class="reader-strip"><label for="column">Reading strip</label><output for="column" aria-live="polite"></output>' +
    '<input id="column" type="range" min="0" max="'+last+'">' +
    '<span>Slide the blue strip over the verse to copy letters. The last position stays in your notebook.</span></div>');
  const slider = article.querySelector("#column");
  const output = article.querySelector(".reader-strip output");
  slider.value = s.column >= 0 ? s.column : last;
  const paint = () => {
    const slot = s.column;
    article.querySelectorAll(".poem p").forEach((node,k) => {
      const text = lines[k];
      if (slot < 0 || slot >= text.length) {
        node.textContent = text;
        return;
      }
      const mark = document.createElement("mark");
      mark.textContent = text[slot] === " " ? " " : text[slot];
      node.replaceChildren(text.slice(0,slot),mark,text.slice(slot+1));
    });
    output.textContent = slot >= 0 ? letters(c,slot) : "·····";
    slider.setAttribute("aria-valuetext",slot >= 0 ?
      "Column "+(slot+1)+", "+output.textContent.split("").join(" ") : "Beside the poem");
    room.mark();
  };
  const choose = index => {
    const n = Math.max(0,Math.min(last,index));
    if (n === s.column) return;
    s.column = n;
    slider.value = n;
    paint();
    save();
  };
  paint();
  slider.oninput = () => choose(Number(slider.value));
  slider.onchange = () => sound("card");
  const surface = workArea();
  let pointer = null;
  const slide = e => {
    const p = room.workPoint(e,"poem");
    if (!p) return;
    const x = Math.cos(yaw)*(p.x-centre)-Math.sin(yaw)*(p.z-east);
    const z = Math.sin(yaw)*(p.x-centre)+Math.cos(yaw)*(p.z-east);
    if (pointer === null && (Math.abs(x) > .11 || z<-.14 || z>0)) return;
    choose(Math.round((x-first)/step));
    return true;
  };
  surface.onpointerdown = e => {
    if (e.isPrimary && e.button === 0 && pointer === null && slide(e)) {
      pointer = e.pointerId;
      surface.setPointerCapture(pointer);
    }
  };
  surface.onpointermove = e => {if (pointer === e.pointerId) slide(e);};
  surface.onpointerup = surface.onlostpointercapture = surface.onpointercancel = e => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    sound("card");
  };
}
