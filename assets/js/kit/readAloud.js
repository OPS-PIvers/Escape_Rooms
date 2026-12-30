// Read-aloud for any room, with the browser's own voices. Nothing is
// recorded or sent anywhere. Everything spoken is also on the screen, so a
// computer with no voices loses nothing.
//
//   const voice = readAloud("second-copy");       // remembers its settings
//   voice.speak("Words to read");                  // stops what was playing
//   voice.stop();
//   article.append(voice.button(() => text));      // a Read aloud button
//   pauseMenu.append(voice.setting(onChange));     // speed: slow, normal, fast
const synth = globalThis.speechSynthesis;
const RATES = { slow: 0.8, normal: 1, fast: 1.2 };
const ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9q2.5 3 0 6m2.7-8.7q5 5.7 0 11.4"/></svg>';

// Chrome drops a long utterance after about fifteen seconds, so speak a
// sentence at a time.
export function sentences(text) {
  return (
    String(text)
      .replace(/\s+/g, " ")
      .match(/[^.!?;:]+[.!?;:]*["”’)]*\s*/g)
      ?.map((t) => t.trim())
      .filter((t) => /[\p{L}\p{N}]/u.test(t)) ?? []
  );
}
// What a page says, without its buttons and pictures.
export function textOf(element) {
  const copy = element.cloneNode(true);
  copy.querySelectorAll("button, a, svg, textarea, select, input, output, [hidden], [data-silent]").forEach((el) => el.remove());
  copy.querySelectorAll("p, li, h2, h3, small, tr, br, td").forEach((el) => el.append(" . "));
  return copy.textContent
    .replace(/\s+/g, " ")
    .replace(/([.!?;:,”"])(\s*\.)+/g, "$1")
    .replace(/(\s*\.\s*){2,}/g, ". ")
    .trim();
}

// Stops whatever is being read. A room's own recordings call this as they
// start, so two voices never talk at once.
const readers = new Set();
export const quiet = () => readers.forEach((stop) => stop());

// before: hush the room's own recorded voices, so two never talk at once.
export function readAloud(name, { before = () => {} } = {}) {
  const KEY = name + "-voice";
  let rate = "normal",
    run = 0,
    playing = false;
  try {
    const kept = localStorage.getItem(KEY);
    if (kept in RATES) rate = kept;
  } catch {}
  const listeners = new Set();
  const tell = (on) => {
    playing = on;
    for (const fn of listeners) fn(on);
  };
  // An English voice, a local one when there is a choice.
  function pick() {
    const voices = synth?.getVoices?.() ?? [];
    const english = voices.filter((v) => /^en/i.test(v.lang));
    return english.find((v) => v.localService && /en.US/i.test(v.lang)) || english.find((v) => /en.US/i.test(v.lang)) || english[0] || null;
  }
  function stop() {
    run++;
    if (playing) tell(false);
    try {
      synth?.cancel();
    } catch {}
  }
  readers.add(stop);
  function speak(text, { pitch = 1, done } = {}) {
    stop();
    if (!synth || !globalThis.SpeechSynthesisUtterance) return false;
    const mine = ++run;
    const list = sentences(text);
    if (!list.length) return false;
    before();
    tell(true);
    const next = (i) => {
      if (mine !== run) return;
      if (i >= list.length) {
        tell(false);
        return done?.();
      }
      const u = new SpeechSynthesisUtterance(list[i]);
      const v = pick();
      if (v) u.voice = v;
      u.lang = v?.lang || "en-US";
      u.rate = RATES[rate];
      u.pitch = pitch;
      u.onend = () => next(i + 1);
      u.onerror = () => mine === run && tell(false);
      synth.speak(u);
    };
    next(0);
    return true;
  }
  function button(text, label = "Read aloud") {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "read-aloud";
    const paint = (on) => {
      if (!b.isConnected && on === false) listeners.delete(paint);
      b.setAttribute("aria-pressed", String(on));
      b.innerHTML = ICON + "<span>" + (on ? "Stop" : label) + "</span>";
    };
    b.onclick = () => (playing ? stop() : speak(typeof text === "function" ? text() : text));
    paint(false);
    listeners.add(paint);
    b.hidden = !synth;
    return b;
  }
  function setting(changed) {
    const box = document.createElement("div");
    box.className = "picture";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Reading speed");
    box.innerHTML = '<span>Reading speed</span><div class="picture-choice"></div>' + (synth ? "" : '<p class="picture-note">This browser can’t read aloud.</p>');
    const choice = box.querySelector(".picture-choice");
    for (const key of Object.keys(RATES)) {
      const b = document.createElement("button");
      b.textContent = key[0].toUpperCase() + key.slice(1);
      b.dataset.rate = key;
      b.disabled = !synth;
      b.onclick = () => {
        rate = key;
        try {
          localStorage.setItem(KEY, key);
        } catch {}
        for (const other of choice.children) other.setAttribute("aria-pressed", String(other.dataset.rate === rate));
        changed?.();
        speak("This is how fast I read.");
      };
      b.setAttribute("aria-pressed", String(key === rate));
      choice.append(b);
    }
    return box;
  }
  globalThis.addEventListener?.("pagehide", stop);
  return { speak, stop, button, setting, available: () => !!synth, get playing() { return playing; } };
}
