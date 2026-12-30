// A page torn in pieces. Each piece is the real page behind a ragged window,
// so the words stay text and nothing has to be drawn.
import { h } from "./dom.js";

export function board(content, seed, { click, done, placed = [] }) {
  let n = [...seed].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 11) >>> 0;
  const rnd = () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0), n / 2 ** 32);
  const outline = h("div", { class: "torn-page outline" });
  const box = h("div", { class: "torn" }, outline);
  let left = 0,
    top = 1;
  box.lay = () => {
    const page = h("div", { class: "torn-page" }, content());
    box.append(page);
    const wide = box.clientWidth - 28;
    page.style.width = outline.style.width = wide + "px";
    // A short page still has room for six pieces.
    const tall = Math.max(150, page.offsetHeight);
    page.remove();
    outline.style.height = tall + "px";
    const room = Math.min(120, innerHeight * 0.16);
    box.style.height = tall + room + "px";
    const cols = wide < 380 ? 2 : 3,
      rows = tall > 280 ? 3 : 2;
    // Ragged lines, shared by the pieces on both sides.
    const rag = (x0, y0, x1, y1) =>
      Array.from({ length: 8 }, (_, i) => {
        const t = i / 7,
          off = i && i < 7 ? (rnd() - 0.5) * 17 : 0;
        const across = Math.abs(x1 - x0) > Math.abs(y1 - y0);
        return [x0 + (x1 - x0) * t + (across ? 0 : off), y0 + (y1 - y0) * t + (across ? off : 0)];
      });
    const knot = Array.from({ length: rows + 1 }, (_, r) => Array.from({ length: cols + 1 }, (_, c) => [(c / cols) * wide + (c % cols ? (rnd() - 0.5) * 34 : 0), (r / rows) * tall + (r % rows ? (rnd() - 0.5) * 24 : 0)]));
    const flat = (a, b) => [a, b];
    const hor = knot.map((row, r) => row.slice(1).map((b, c) => (r % rows ? rag(...row[c], ...b) : flat(row[c], b))));
    const ver = knot.slice(1).map((row, r) => row.map((b, c) => (c % cols ? rag(...knot[r][c], ...b) : flat(knot[r][c], b))));
    const cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([...hor[r][c], ...ver[r][c + 1], ...[...hor[r + 1][c]].reverse(), ...[...ver[r][c]].reverse()]);
    left = cells.length;
    const slots = cells.map((_, i) => i).sort(() => rnd() - 0.5);
    cells.forEach((shape, i) => {
      const path = shape.map((p) => p.map((v) => v.toFixed(1) + "px").join(" ")).join(",");
      const paper = h("div", { class: "torn-page", style: `width:${wide}px;height:${tall}px;clip-path:polygon(${path})` }, content());
      const piece = h("div", { class: "piece", tabindex: "0", role: "button", "aria-label": `Piece ${i + 1} of ${cells.length}. Press Enter to put it in place.` }, paper);
      const xs = shape.map((p) => p[0]),
        ys = shape.map((p) => p[1]);
      const x0 = Math.min(...xs),
        x1 = Math.max(...xs),
        y0 = Math.min(...ys),
        y1 = Math.max(...ys);
      // Somewhere else on the table, never already close.
      const slot = slots[i] === i ? slots[(i + 1) % slots.length] : slots[i];
      let x = ((slot % cols) / cols) * wide - x0 + (rnd() - 0.5) * 30,
        y = (Math.floor(slot / cols) / rows) * (tall + room) - y0 + rnd() * 24;
      if (Math.hypot(x, y) < 60) y += room;
      let turn = (rnd() - 0.5) * 13;
      const hold = () => {
        x = Math.min(wide + 20 - x1, Math.max(-14 - x0, x));
        y = Math.min(tall + room - 6 - y1, Math.max(-6 - y0, y));
        piece.style.transform = `translate(${x}px,${y}px) rotate(${turn}deg)`;
        piece.style.transformOrigin = `${(x0 + x1) / 2}px ${(y0 + y1) / 2}px`;
      };
      hold();
      const settle = () => {
        x = y = turn = 0;
        piece.classList.add("placed");
        piece.style.transform = "";
        piece.style.zIndex = "0";
        piece.tabIndex = -1;
        piece.onpointerdown = piece.onkeydown = null;
        if (!placed.includes(i)) placed.push(i), click(placed);
        if (!--left) {
          box.classList.add("whole");
          done();
        }
      };
      let from = null;
      paper.onpointerdown = (e) => {
        if (e.button > 0 || piece.classList.contains("placed")) return;
        e.preventDefault();
        paper.setPointerCapture(e.pointerId);
        from = [e.clientX - x, e.clientY - y];
        turn = 0;
        piece.style.zIndex = String(++top);
        piece.classList.add("held");
        hold();
      };
      paper.onpointermove = (e) => {
        if (!from) return;
        x = e.clientX - from[0];
        y = e.clientY - from[1];
        hold();
      };
      paper.onpointerup = paper.onpointercancel = () => {
        if (!from) return;
        from = null;
        piece.classList.remove("held");
        if (Math.hypot(x, y) < 26) settle();
      };
      piece.onkeydown = (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        settle();
        box.querySelector(".piece:not(.placed)")?.focus();
      };
      box.append(piece);
      if (placed.includes(i)) settle();
    });
  };
  return box;
}
