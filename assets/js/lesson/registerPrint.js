// The press mask moves in eleven-percent steps. The two halves share a
// single crop function so the join disappears exactly at registration.
export function cropOrigin([x, y]) {
  return 50 + x * 24 + "% " + (50 + y * 24) + "%";
}

export function alignPrint(f, s, image, { article, show, action, sound, save }, complete, back) {
  const crop = f.crop;
  show(
    "Match the printer’s crop",
    "<p>Clipping on the left, your slide on the right. Move the slide until the shelves and the counter meet at the seam.</p>" +
      '<div class="register-view" tabindex="0" role="group" aria-label="Move the slide with arrow keys, drag, or use the buttons below.">' +
      '<div class="news-half">' +
      image(f.print) +
      '</div><div class="film-half">' +
      image(f.print) +
      "</div></div>" +
      '<div class="print-moves"></div><output aria-live="polite"></output>',
    "lightbox registration",
    "Gazette   /   Camera club",
  );
  const glass = article.querySelector(".register-view");
  const plate = glass.querySelector(".film-half .exposure");
  const out = article.querySelector("output");
  glass.querySelector(".news-half .exposure").style.transformOrigin = cropOrigin(crop);
  const arrows = { Left: [-1, 0, "←"], Up: [0, -1, "↑"], Down: [0, 1, "↓"], Right: [1, 0, "→"] };
  let [x, y] = s.registration || [0, 0];
  const clamp = (n) => Math.max(-2, Math.min(2, n));
  const prompt = () => {
    const dx = x - crop[0],
      dy = y - crop[1];
    if (!dx && !dy) return "The shelf and the wood grain run straight across.";
    return (
      [
        dx ? "Slide sits too " + (dx > 0 ? "far left" : "far right") : "",
        dy ? "Counter sits too " + (dy > 0 ? "high" : "low") : "",
      ]
        .filter(Boolean)
        .join(". ") + "."
    );
  };
  const buttons = [];
  function position(a, b) {
    x = clamp(a);
    y = clamp(b);
    s.registration = [x, y];
    plate.style.transformOrigin = cropOrigin([x, y]);
    out.textContent = "Slide   ·   " + (3 - x) + " across / " + (3 - y) + " down";
    for (const [button, dx, dy] of buttons) button.disabled = clamp(x - dx) === x && clamp(y - dy) === y;
    save();
  }
  function nudge(dx, dy) {
    sound("click");
    position(x - dx, y - dy);
  }
  for (const [key, [dx, dy, symbol]] of Object.entries(arrows)) {
    const button = document.createElement("button");
    button.textContent = symbol;
    button.setAttribute("aria-label", "Move slide " + key.toLowerCase());
    button.onclick = () => nudge(dx, dy);
    buttons.push([button, dx, dy]);
    article.querySelector(".print-moves").append(button);
  }
  position(x, y);
  glass.onkeydown = (e) => {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    nudge(...arrows[e.key.slice(5)]);
  };
  let drag;
  glass.onpointerdown = (e) => {
    drag = { id: e.pointerId, x, y, startX: e.clientX, startY: e.clientY };
    glass.setPointerCapture(e.pointerId);
  };
  glass.onpointermove = (e) => {
    if (e.pointerId !== drag?.id) return;
    const a = clamp(drag.x - Math.round((e.clientX - drag.startX) / (glass.clientWidth * 0.14)));
    const b = clamp(drag.y - Math.round((e.clientY - drag.startY) / (glass.clientHeight * 0.14)));
    if (a !== x || b !== y) position(a, b);
  };
  glass.onlostpointercapture = () => {
    drag = null;
  };
  action("Check the seam", () => {
    if (x === crop[0] && y === crop[1]) return complete();
    sound("paper");
    out.textContent = prompt();
  });
  action("Change slide", back);
}
