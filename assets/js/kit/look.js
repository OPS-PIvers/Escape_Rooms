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
//   });
//   view.locked(); view.dragging(); view.turning(); view.reset();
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

export function bindLook(canvas, { active = () => true, look, tap = () => {}, button, cancel, end } = {}) {
  let drag = null;
  let locked = false;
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
  });
  canvas.addEventListener("pointercancel", () => {
    drag = null;
    cancel?.();
  });
  document.addEventListener("pointerlockchange", () => {
    locked = document.pointerLockElement === canvas;
  });

  return {
    locked: () => locked,
    // A finger or button is down on the view.
    dragging: () => !!drag,
    // ...and it has moved far enough to turn the view.
    turning: () => !!drag?.moved,
    reset() {
      drag = null;
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      locked = false;
    },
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
