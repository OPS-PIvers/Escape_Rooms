// How many pixels a room draws, for every room.
//
// Almost all of a frame's cost is colouring pixels, so a computer that can't
// keep up draws fewer of them while the player moves. The measure is the time
// between two frames that were really drawn. The page's own tick is no use:
// the rooms skip a tick while the graphics card is still busy, so the ticks
// stay at 60 a second even when the picture only changes 8 times.
//
//   const tuner = roomDetail("night-shift");   // names its saved settings
//   tuner.pixels()                 // draw at most this many
//   tuner.drew(now, moving, w * h) // after each frame; true if pixels() changed.
//                                   // Resize just before the next frame: a new size
//                                   // empties the canvas, and this one is still to be shown
//   tuner.mode(), tuner.mode("sharp")   // the pause menu's Smooth / Sharp
//
// Smooth finds the most pixels that still give about 30 frames a second, and
// remembers it on this device. Sharp always draws every pixel.
export const FULL = 3200000;
export const FLOOR = 300000;
// 30 frames a second is 33 ms. A 60 Hz screen shows a late frame at 50.
const SLOW = 36,
  QUICK = 18.5,
  AIM = 30;
const median = (list) => list.slice().sort((a, b) => a - b)[list.length >> 1];

export function roomDetail(name, { full = FULL, floor = FLOOR, fixed = false, store = safeStore() } = {}) {
  const MODE = name + "-quality",
    KEPT = name + "-pixels";
  let mode = store.get(MODE) === "sharp" ? "sharp" : "smooth";
  const kept = Number(store.get(KEPT));
  let budget = kept >= floor && kept < full ? kept : full;
  // The most that has run slow. Winning detail back stops short of it, or
  // the picture would step down and up for ever.
  let ceiling = Infinity;
  let gaps = [],
    last = 0,
    quick = 0,
    // Every size tried on the way down, with the pace it gave.
    tried = [],
    // After settling for slow, when to look again, in ms.
    rest = 60000,
    until = 0;
  function clear() {
    gaps = [];
    last = 0;
    quick = 0;
  }
  function keep(next) {
    budget = Math.round(Math.max(floor, Math.min(full, next)));
    store.set(KEPT, String(budget));
    clear();
    return true;
  }
  function drew(now, moving, pixels) {
    if (fixed || mode === "sharp") return false;
    if (!moving) {
      clear();
      return false;
    }
    const gap = last ? now - last : 0;
    last = now;
    if (!gap || gap > 3000) return false;
    gaps.push(gap);
    if (gaps.length > 6) gaps.shift();
    quick = gap < QUICK ? quick + 1 : 0;
    if (gaps.length < 6) return false;
    // The middle of six, so one hitch (a shader, a tab waking) counts for nothing.
    const pace = median(gaps);
    if (pace > SLOW) {
      if (now < until) return false;
      tried.push({ pixels, pace });
      ceiling = pixels;
      // A screen shows a frame only on its own tick, so one smaller size may
      // look no faster than the last. Go on to the smallest before judging.
      if (pixels > floor * 1.02) return keep(pixels * Math.max(0.4, Math.min(0.85, AIM / pace)));
      // Still slow at the smallest: something other than pixels is holding it
      // up. Keep the most detail that runs as well, and leave it be for longer
      // each time.
      const best = Math.min(...tried.map((t) => t.pace));
      const most = Math.max(...tried.filter((t) => t.pace <= best * 1.08).map((t) => t.pixels));
      tried = [];
      ceiling = Infinity;
      until = now + rest;
      rest *= 4;
      return keep(most);
    }
    // Quick enough at this size.
    tried = [];
    if (quick > 150 && budget < Math.min(full, ceiling * 0.85)) return keep(Math.min(ceiling * 0.85, budget * 1.25));
    return false;
  }
  return {
    pixels: () => (mode === "sharp" || fixed ? full : budget),
    drew,
    mode(next) {
      if (next && next !== mode) {
        mode = next;
        budget = full;
        ceiling = Infinity;
        tried = [];
        rest = 60000;
        until = 0;
        clear();
        store.set(MODE, mode);
        store.set(KEPT, "");
      }
      return mode;
    },
  };
}
// Storage can be switched off on a school computer.
export function safeStore() {
  return {
    get(key) {
      try {
        return globalThis.localStorage?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        globalThis.localStorage?.setItem(key, value);
      } catch {}
    },
  };
}
// Drawing-buffer scale for a canvas of w x h: `least` times the screen's own
// pixels where the budget allows it (a little over one smooths edges), never
// past twice.
export const sharpness = (pixels, w, h, least = 1.42) =>
  Math.min(Math.max(globalThis.devicePixelRatio || 1, least), 2, Math.sqrt(pixels / (w * h)));
