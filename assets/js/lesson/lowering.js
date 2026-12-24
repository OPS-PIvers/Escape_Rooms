import { DROP, HOLD, strandsFor } from "./case.js";

const lbs = (n) => Number(n.toFixed(1)) + " lb";
const feet = (n) => Number(n.toFixed(2)) + " ft";

export function lower(s, c, { article, show, save, sound, inspect, dismiss, action, lose }) {
  const [weight, rope] = c.load;
  const choices = strandsFor(c.load);
  const rig = (s.rig ??= { n: 1, drop: 0, checked: false });
  save();
  show(
    "The block and tackle",
    '<div class="hoist"><div class="model"></div><div class="reeve">' +
      '<div class="loading-tag"><div><small>Tin</small>' +
      lbs(weight) +
      "</div><div><small>Rope</small>" +
      feet(rope) +
      "</div><div><small>Drop</small>" +
      feet(DROP) +
      "</div></div>" +
      '<p class="instruction">You can hold <b>' +
      lbs(HOLD) +
      "</b>. Share the weight between the strands. Each one must reach the floor.</p>" +
      '<div class="strands" role="group" aria-label="Strands of rope"></div>' +
      '<p id="pulley-note" aria-live="polite"></p><button class="test-rig">Test the rig</button>' +
      '<div class="feed" hidden><label for="line">Feed the rope</label><input type="range" id="line" min="0" max="' +
      DROP +
      '" step="0.25">' +
      '<div class="payout"></div><button class="lower">Lower steadily</button></div></div></div>',
    "puzzle pulley",
    "Attic   ·   Mr Olsen’s rig",
  );
  const q = (selector) => article.querySelector(selector);
  const host = q(".model");
  let render = () => {};
  try {
    render = inspect(host, c);
  } catch {
    // The fully operable rig still reports height and line on devices
    // which cannot spare an auxiliary WebGL context.
    host.remove();
    q(".hoist").classList.add("only-rings");
  }
  const row = q(".strands"),
    note = q("#pulley-note"),
    test = q(".test-rig"),
    feed = q(".feed"),
    line = q("#line"),
    auto = q(".lower");
  let playing = false,
    raf;
  const exit = action("Leave it", dismiss);
  const choicesText = () => lbs(weight / rig.n) + " to hold  ·  " + feet(DROP * rig.n) + " of rope needed";
  function paint() {
    Array.from(row.children).forEach((b, i) => {
      b.setAttribute("aria-pressed", String(i + 1 === rig.n));
      b.disabled = rig.checked;
    });
    test.hidden = rig.checked;
    q(".instruction").hidden = rig.checked;
    feed.hidden = !rig.checked;
    line.value = rig.drop;
    line.setAttribute("aria-valuetext", feet(DROP - rig.drop) + " above the floor");
    q(".payout").textContent = feet(DROP - rig.drop) + " to go  ·  " + feet(rig.drop * rig.n) + " of rope out";
    if (rig.checked) note.textContent = "The hook holds. " + choicesText() + ".";
    exit.textContent = rig.drop > 0 ? "Set the brake and leave" : "Leave it";
    render(rig.n, rig.drop);
  }
  for (let n = 1; n <= 4; n++) {
    const b = document.createElement("button");
    b.innerHTML = "<b>" + n + "</b><span>" + (n === 1 ? "strand" : "strands") + "</span>";
    b.onclick = () => {
      rig.n = n;
      note.textContent = "";
      sound("click");
      paint();
      save();
    };
    row.append(b);
  }
  test.onclick = () => {
    if (choices.includes(rig.n)) {
      rig.checked = true;
      sound("open");
      paint();
      save();
      line.focus({ preventScroll: true });
    } else {
      sound("locked");
      const cost = (rig.tried ??= []).includes(rig.n) ? "" : " " + lose(20);
      if (cost) rig.tried.push(rig.n);
      note.textContent =
        (weight / rig.n > HOLD
          ? "The rope slips through your hands. You’re trying to hold " + lbs(weight / rig.n) + "."
          : "The coil runs out. That rig needs " + feet(DROP * rig.n) + ", more than Mr Olsen has.") +
        " You haul the tin back up and start again." + cost;
    }
  };
  const stop = () => {
    playing = false;
    cancelAnimationFrame(raf);
    auto.textContent = "Lower steadily";
  };
  function pay(drop) {
    if (drop === rig.drop) return;
    if (Math.floor(drop) !== Math.floor(rig.drop)) sound("pulley", drop);
    rig.drop = drop;
    if (drop >= DROP) {
      stop();
      s.capsuleDown = true;
      save();
      sound("land");
      show(
        "Hand over hand",
        "<p>All " +
          feet(DROP * rig.n) +
          " of line slip through the pulleys. A soft knock below, then nothing. From the hatch you can just make out the gold lettering on the lid.</p><p>The tin is on the classroom floor by the foot of the ladder.</p>",
        "paper look",
        "The attic",
      );
      return action("Done", dismiss);
    }
    paint();
    save();
  }
  line.oninput = () => {
    stop();
    pay(Number(line.value));
  };
  auto.onclick = () => {
    if (playing) return stop();
    const start = performance.now(),
      initial = rig.drop;
    playing = true;
    auto.textContent = "Set the brake";
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return pay(DROP);
    const tick = (now) => {
      if (!playing || document.hidden || !article.closest("dialog").open || !line.isConnected) return stop();
      const next = initial + Math.floor((now - start) / 82) * 0.25;
      pay(Math.min(DROP, Math.max(initial, next)));
      if (playing) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
  paint();
}
