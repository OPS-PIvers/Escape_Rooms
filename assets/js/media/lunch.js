// The two halves of the lunch game can be found in either order.
// Never infer a win from a tap on a piece hidden under the lid.
import { game436, nearest, play, squares } from "./draw.js";
import { READING } from "./walk.js";

export function lunch(s, { room, article, show, action, take, sound, read, dismiss, secret, inspect, workArea }) {
  const grid = game436(s.seed);
  const has = name => s.items.includes(name);
  const close = () => action("Step back", dismiss);

  function bookmark() {
    if (has("magnet")) return read("magnet");
    show("A scrap of red", "<p>A ribbon sticks out of a book on the low display. Somebody stitched a white X over the clasp. There’s fine writing on the back.</p>",
      "paper look", "Blue couches  /  Display shelf");
    inspect("bookmark");
    const borrow = () => {
      if (has("magnet")) return;
      take("magnet");
      room.mark();
      read("magnet");
    };
    action("Borrow the bookmark", borrow);
    workArea().onpointerdown = e => {
      if (e.button === 0 && room.inspectHit(e) === "game-key") borrow();
    };
    close();
  }

  function inside() {
    if (!s.gameOpen) return table();
    const taken = has("challenge");
    show("The lunch league", "<p>The catch lifts. Two pencils, a tray of counters and a score pad. The names at the top are Jess and Kay.</p>" +
      '<blockquote class="league">435 games &nbsp;·&nbsp; 435 draws<br><i>New rule. If the bell goes, leave it set up for tomorrow.</i></blockquote>' +
      (taken ? "<p>There’s a pale rectangle on the pad where the challenge card lay.</p>"
        : "<p>A card is tucked under the binding. Someone pencilled the game on it. You copy your X into the empty square.</p>"),
      "paper look", "Blue couches  /  In the table");
    inspect("scorebook");
    const collect = () => {
      if (!has("challenge")) take("challenge");
      room.mark();
      read("challenge");
    };
    action(taken ? "Read the challenge again" : "Take the challenge card", collect);
    workArea().onpointerdown = e => {
      if (e.button === 0 && room.inspectHit(e) === "game-pad") collect();
    };
    close();
  }

  function table() {
    if (s.gameOpen) return inside();
    const ready = has("magnet");
    const cells = [...grid].map((v,i) => {
      const empty = v === ".";
      const label = empty ? (ready ? "place X" : "empty") : v;
      return '<button type="button" data-square="' + i + '" aria-label="' + squares[i] + ', ' + label + '"' +
        (empty && ready ? "" : " disabled") + ' class="cell-' + (empty ? "open" : v) + '">' + (empty ? (ready ? "+" : "") : v) + "</button>";
    }).join("");
    show("Game 436", (ready ?
      "<p>Jess plays O. You’re X. Stop her getting three in a row without winning yourself.</p>" +
        '<p class="hands-on">Drag the red clasp onto the table or choose a square below.</p>'
      : "<p>Six pencilled marks. Three bare steel discs. A magnetic catch under the edge of the lid.</p>") +
      '<div class="lunch-board" role="group" aria-label="Lunch game, three rows of three">' + cells + "</div>" +
      (ready ? '<p role="status" class="lunch-result">Keep their streak of draws alive.</p>'
        : '<p class="pencil">“Kay, check the shelf behind us. The one by the copier. I marked our place in red.”</p>'),
      "paper look lunch", "Blue couches  /  Oak table");
    inspect("lunch");
    if (ready) {
      const response = article.querySelector(".lunch-result");
      const choose = i => {
        const result = play(s,i);
        room.dragMagnet(null);
        if (result === "draw") {
          sound("latch");
          secret("game");
          return inside();
        }
        sound("locked");
        response.textContent = result === "win" ? "Three crosses. You win, but the streak ends. Try again."
          : result === "loss" ? "That leaves Jess a line. Look for two circles with a gap."
          : "That spot is taken. Find a bare disc.";
      };
      for (const b of article.querySelectorAll("[data-square]:enabled")) b.onclick = () => choose(Number(b.dataset.square));
      const panel = workArea();
      function local(e) {
        const p = room.workPoint(e, "lunch");
        return p && { x: p.x - READING.x, z: p.z - READING.z };
      }
      let offset = null;
      const point = p => ({ x:p.x - offset.x, z:p.z - offset.z });
      panel.onpointerdown = e => {
        if (e.button !== 0 || !e.isPrimary) return;
        const p = local(e);
        if (!p) return;
        const i = nearest(p.x,p.z);
        if (i >= 0) return choose(i);
        if (room.inspectHit(e) !== "game-key" && Math.hypot(p.x+.222,p.z-.108) > .039) return;
        // Pick up the clasp by either its metal tip or its ribbon.
        offset = { x:p.x + .222, z:p.z - .108 };
        panel.setPointerCapture(e.pointerId);
        sound("click");
      };
      panel.onpointermove = e => {
        if (!panel.hasPointerCapture(e.pointerId)) return;
        const p = local(e);
        if (p) room.dragMagnet(point(p));
      };
      panel.onpointerup = e => {
        if (!panel.hasPointerCapture(e.pointerId)) return;
        panel.releasePointerCapture(e.pointerId);
        const p = local(e);
        if (!p) return;
        const {x,z} = point(p);
        const i = nearest(x,z);
        if (i >= 0) choose(i);
        else response.textContent = "Line up the X on the clasp with a bare disc.";
      };
      panel.onlostpointercapture = () => room.dragMagnet(null);
    }
    close();
  }
  return { bookmark, table };
}
