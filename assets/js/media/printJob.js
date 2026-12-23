// The printer emits the very same pages the player can unfold and reread.
// Only the page in the tray and the four held pages are here. Theo took #1.
import * as T from "../../vendor/three.module.min.js";
import { canvasMap, contact } from "../kit/craft.js";
import { paperFeed, launch } from "../kit/paperFeed.js";
import { makeCase } from "./case.js";
import { documents } from "./story.js";

function facsimiles(s) {
  const docs = documents(makeCase(s.seed),s);
  const fragment = document.createElement("template");
  fragment.innerHTML = docs.page2[1]+docs.pages[1]+docs.page6[1];
  return Array.from(fragment.content.querySelectorAll(".printout"), page => {
    const map = canvasMap(432,558,(ctx,w,h) => {
      ctx.fillStyle = "#fffdf5";
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle = "#27282d";
      ctx.font = "bold 12px monospace";
      const header = page.querySelector(".print-head");
      ctx.fillText(header.firstElementChild.textContent,28,36);
      ctx.fillText(header.lastElementChild.textContent,254,36);
      ctx.fillRect(28,48,w-56,1.25);
      let y = page.querySelector("svg") ? 300 : 90;
      for (const p of page.querySelectorAll("p:not(.print-head),li")) {
        const ordinal = p.tagName === "LI" ? (Array.from(p.parentNode.children).indexOf(p)+1) + ". " : "";
        ctx.font = (p.querySelector("b")?"bold ":"")+"16px Georgia,serif";
        let line = ordinal;
        for (const word of p.textContent.split(/\s+/)) {
          if (line && ctx.measureText(line+word).width>365) {
            ctx.fillText(line.trim(),32,y);
            line = "";
            y += 21;
          }
          line += word + " ";
        }
        ctx.fillText(line.trim(),32,y);
        y += 37;
      }
      ctx.fillStyle = "#777";
      ctx.fillRect(28,495,w-56,.8);
      ctx.font = "12px monospace";
      ctx.fillText("MAY 2006   /   LIBRARY AIDES",28,520);
      ctx.fillText(header.lastElementChild.textContent.slice(-11),320,520);
    },1.5);
    const cows = page.querySelector("svg");
    if (cows) {
      cows.setAttribute("xmlns","http://www.w3.org/2000/svg");
      cows.setAttribute("width","780");
      cows.setAttribute("height","410");
      for (const mark of cows.querySelectorAll("text")) mark.setAttribute("style","text-anchor:middle;font:22px sans-serif;stroke:none;fill:#372340");
      const drawing = new Image();
      drawing.onload = () => {
        map.image.getContext("2d").drawImage(drawing,45,71,342,180);
        map.needsUpdate = true;
      };
      drawing.src = "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(cows.outerHTML);
    }
    return map;
  });
}

export function printJob(copier) {
  const tray = new T.Group();
  tray.position.set(-.09,.8522,-.024);
  copier.add(tray);
  const feed = paperFeed(tray,"tray",5);
  const shadow = contact(tray,.26,.326,0,.165);
  shadow.position.y = -.0018;
  let seed;
  return (s,pose) => {
    if (s.seed !== seed) {
      feed.refresh(facsimiles(s));
      seed = s.seed;
    }
    const first = s.trayFull && !s.items.includes("page2");
    feed.draw(0,first ? 2 : 0,0);
    const held = s.trayFull && s.released && !s.items.includes("pages");
    const time = pose.feed ?? 10;
    feed.spin(time);
    shadow.visible = first || (held && time>launch(0));
    for (let i=0;i<4;i++) feed.draw(i+1,held ? time-launch(i) : 0, i+Number(first));
  };
}
