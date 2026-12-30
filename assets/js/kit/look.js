// The one look standard for every room: the view follows your hand.
//
// Drag right (mouse or finger) and you turn right; drag down and you look
// down. Locked mouse look (M) works the same way. This is the first-person
// game convention (not the "grab the room" drag of a 360° photo viewer).
// Players who prefer flight-stick tilt can turn on "Invert" in the pause
// menu; it flips up and down only, and is saved on this device for every room.
//
// Use bindLook for a room's canvas instead of writing pointer handlers:
//
//   const view = bindLook(canvas, {
//     active: () => playing,              // ignore input while paused
//     look: (turn, tilt) => { yaw += turn; pitch -= tilt; },  // radians
//     tap: (x, y) => examine(x, y),       // x, y undefined in mouse look
//     button: (e, down) => zoom(down),    // optional: right button etc.
//     cancel: () => zoom(false),          // optional
//     end: () => save(),                  // optional: any press lifts
//     refused: () => toast("Drag to look."),  // optional: M lock refused
//   });
//   view.locked(); view.dragging(); view.turning(); view.reset();
//   view.capture();   // the M key: lock or unlock mouse look
//   view.resume();    // after a card closes: lock again if M had locked it
//
// Mouse lock is the player's choice. Off by default; M turns it on or off.
// A card has to free the cursor (reset), but closing the card brings the
// lock back (resume). Pressing Esc, the browser's own release, turns it off.
//
// turn > 0 means turn right and tilt > 0 means look down, already scaled to
// radians and with the invert setting applied. Multiply by a zoom factor in
// look if the room zooms. Arrow keys stay outside this: up is always up.
//
// Import with a relative path so the offline packer picks it up.

// Radians per pixel in locked mouse look.
export const LOCK_GAIN = 0.0024;
// A drag across the short side of the screen turns this many radians.
export const DRAG_GAIN = { mouse: 2.18, touch: 2.46 };
// Pixels a press may wander and still count as a tap, not a drag.
export const TAP_SLOP = 6;

// Radians per pixel for a drag on this screen.
export function dragGain(touch, w = innerWidth, h = innerHeight) {
  return (touch ? DRAG_GAIN.touch : DRAG_GAIN.mouse) / Math.max(355, Math.min(w, h));
}

const KEY = "escape-rooms-invert-look";
let inverted = null;
export function invertLook() {
  if (inverted === null) {
    try {
      inverted = localStorage.getItem(KEY) === "1";
    } catch {
      inverted = false;
    }
  }
  return inverted;
}
export function setInvertLook(on) {
  inverted = !!on;
  try {
    localStorage.setItem(KEY, inverted ? "1" : "0");
  } catch {}
}

export const LOOK_NOTES = {
  normal: "Normal: drag or move the mouse up to look up.",
  invert: "Invert: drag or move the mouse up to look down, like a flight stick.",
};

export function bindLook(canvas, { active = () => true, look, tap = () => {}, button, cancel, end, refused = () => {} } = {}) {
  let drag = null;
  let locked = false;
  // The player turned mouse lock on with M and hasn't turned it off.
  let wanted = false;
  // The room released the lock itself (to show a card), so keep the choice.
  let parked = false;
  // The player pressed M: a refusal is worth a word. A quiet resume isn't.
  let asked = false;
  function request(loud) {
    asked = loud;
    let ask;
    try {
      ask = canvas.requestPointerLock();
    } catch {
      ask = Promise.reject();
    }
    // Older browsers return nothing and report only through pointerlockerror.
    Promise.resolve(ask).catch(() => {
      if (!loud) return retry();
      if (!asked) return;
      asked = false;
      wanted = false;
      refused();
    });
  }
  // A browser can refuse to lock again just after a release, most often when
  // frames are slow. Ask a few more times, then at the player's next press.
  let tries = 0;
  let later = 0;
  const missing = () => wanted && !locked && !parked && active() && !document.pointerLockElement;
  function retry() {
    clearTimeout(later);
    if (++tries < 6) later = setTimeout(() => missing() && request(false), 350);
  }
  function relock() {
    clearTimeout(later);
    tries = 0;
    request(false);
  }
  const send = (x, y, gain) => look(x * gain, y * gain * (invertLook() ? -1 : 1));

  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("pointerdown", (e) => {
    if (!active()) return;
    if (e.button !== 0) return button?.(e, true);
    if (drag) return;
    if (!locked) canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, touch: e.pointerType === "touch" };
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!active()) return;
    if (locked) return send(e.movementX, e.movementY, LOCK_GAIN);
    if (e.pointerId !== drag?.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    // Hold still until the press clearly becomes a drag, so taps don't nudge
    // the view; then the whole distance counts.
    if (!drag.moved && Math.hypot(dx, dy) < TAP_SLOP) return;
    drag.moved = true;
    drag.x = e.clientX;
    drag.y = e.clientY;
    send(dx, dy, dragGain(drag.touch));
  });
  canvas.addEventListener("pointerup", (e) => {
    if (e.button > 0) return button?.(e, false);
    if (e.pointerId !== drag?.id) return;
    const wasTap = !drag.moved;
    drag = null;
    end?.();
    if (wasTap) locked ? tap() : tap(e.clientX, e.clientY);
    if (missing() && e.pointerType === "mouse") relock();
  });
  canvas.addEventListener("pointercancel", () => {
    drag = null;
    cancel?.();
  });
  // A resume that came while the room's own release was still under way.
  let again = false;
  document.addEventListener("pointerlockchange", () => {
    locked = document.pointerLockElement === canvas;
    if (locked) {
      asked = false;
      parked = false;
      again = false;
      // The lock came through after a card had already opened: free it.
      if (!active()) {
        parked = true;
        locked = false;
        document.exitPointerLock();
      }
    } else if (parked) {
      parked = false;
      if (again) {
        again = false;
        if (wanted && active()) relock();
      }
    }
    // Esc, a lost window or another element took it: the player let go.
    else wanted = false;
  });
  document.addEventListener("pointerlockerror", () => {
    if (!asked) return;
    asked = false;
    wanted = false;
    refused();
  });

  return {
    locked: () => locked,
    // A finger or button is down on the view.
    dragging: () => !!drag,
    // ...and it has moved far enough to turn the view.
    turning: () => !!drag?.moved,
    // Free the cursor, for a card or a pause. resume() can bring it back.
    reset() {
      drag = null;
      if (document.pointerLockElement === canvas) {
        parked = true;
        document.exitPointerLock();
      }
      locked = false;
    },
    // The M key.
    capture() {
      if (locked || document.pointerLockElement === canvas) {
        wanted = false;
        document.exitPointerLock();
        return;
      }
      wanted = true;
      request(true);
    },
    // Back in the room after a card: lock again if the player had it locked.
    // Closing the card with a click or key counts as the gesture browsers need.
    resume() {
      if (!wanted || !active()) return;
      // Still letting go of it for the card: ask once that has finished.
      if (parked) again = true;
      else if (!locked && !document.pointerLockElement) relock();
    },
    // Mouse lock is on, or will come back when the card closes.
    wanted: () => wanted,
  };
}

// The pause-menu row for the baked rooms that share archive.css: a "Look"
// label, Normal / Invert buttons and a note. onChange runs after a change.
export function lookSetting(onChange = () => {}) {
  const row = document.createElement("div");
  row.className = "picture look-setting";
  row.setAttribute("role", "group");
  row.setAttribute("aria-labelledby", "look-label");
  row.innerHTML = '<span id="look-label">Look</span><div class="picture-choice"></div><p class="picture-note"></p>';
  const choice = row.querySelector(".picture-choice");
  const paint = () => {
    const now = invertLook() ? "invert" : "normal";
    for (const b of choice.children) b.setAttribute("aria-pressed", String(b.dataset.mode === now));
    row.querySelector(".picture-note").textContent = LOOK_NOTES[now];
  };
  for (const [mode, label] of [
    ["normal", "Normal"],
    ["invert", "Invert"],
  ]) {
    const b = document.createElement("button");
    b.dataset.mode = mode;
    b.textContent = label;
    b.onclick = () => {
      setInvertLook(mode === "invert");
      paint();
      onChange();
    };
    choice.append(b);
  }
  paint();
  return row;
}
