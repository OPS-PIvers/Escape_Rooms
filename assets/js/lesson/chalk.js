import { canvasMap, seeded } from "../kit/craft.js";
import { slate } from "./supper.js";

// The little hand at the bottom is printed, unlike Miss Avery’s cursive.
// The felt eraser missed the question mark on the last stroke.
function question(ctx, lit) {
  const strokes = {
    A: "M0 13L4 0L8 13M2 8L6 8",
    C: "M8 2Q0 -4 0 7T8 11",
    E: "M8 0H0V13H8M0 6H6",
    K: "M0 0V13M8 0L0 7L8 13",
    L: "M0 0L.4 13H8",
    M: "M0 13V0L4 7L8 0V13",
    N: "M0 13V0L8 13V0",
    O: "M4 0C-2 0 -1 14 4 13C10 13 10 0 4 0",
    R: "M0 13V0Q9 -1 7 4Q6 7 0 6L8 13",
    T: "M0 0H8M4 0V13",
    U: "M0 0V9C0 15 9 14 8 9V0",
    "?": "M0 3Q0 0 4 0C9 0 10 5 4 7V9M4 12.5V13",
  };
  const r = seeded(14);
  ctx.strokeStyle = "#eff1dd";
  ctx.lineCap = ctx.lineJoin = "round";
  let x = 782;
  for (const letter of slate.erased.toUpperCase()) {
    if (letter === " ") {
      x += 6;
      continue;
    }
    ctx.save();
    ctx.translate(x, 158 + r() * 3 - (x - 782) * 0.019);
    ctx.rotate((r() - 0.56) * 0.23);
    ctx.lineWidth = 1.25 + r() * 0.54;
    ctx.globalAlpha = (letter === "?" ? 0.5 : lit ? 0.92 : 0.016) * (0.82 + 0.18 * r());
    ctx.stroke(new Path2D(strokes[letter]));
    ctx.restore();
    x += 11.8;
  }
}

// Keep both lists clear of the pull-down map. The board is 5.3 m × 1.25 m.
export function boardTexture(ghost) {
  return canvasMap(
    1060,
    250,
    (ctx, w, h) => {
      const random = seeded(2141957);
      const white = "#eef0df",
        yellow = "#fae5a7",
        pink = "#f4a499";
      function write(text, x, y, size, width, colour = white, opacity = 0.9) {
        ctx.font = size + "px Ink, 'Segoe Script', cursive";
        ctx.fillStyle = colour;
        ctx.globalAlpha = opacity * 0.17;
        ctx.fillText(text, x - 0.68, y + 0.4, width);
        ctx.fillText(text, x + 0.8, y - 0.36, width);
        ctx.globalAlpha = opacity;
        ctx.fillText(text, x, y, width);
        ctx.globalAlpha = 1;
      }
      ctx.textBaseline = "middle";
      if (ghost) return question(ctx, true);
      // Traces of an old wipe with the felt eraser. Keep its edge below the bus time.
      ctx.strokeStyle = white;
      ctx.lineCap = "round";
      function wipe(x, y, width, depth, strength) {
        for (let i = 0; i < 52; ++i) {
          const py = y + random() * depth,
            dx = random() * 25;
          ctx.lineWidth = 1 + random() * 6;
          ctx.globalAlpha = strength * (0.18 + random());
          ctx.beginPath();
          ctx.moveTo(x + dx, py);
          ctx.quadraticCurveTo(x + width * 0.5, py + 9, x + width - random() * 24, py - 6);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      for (let i = 0; i < 9; ++i) wipe(10 + random() * 780, random() * 205, 110 + random() * 150, 45, 0.006);
      wipe(768, 145, 263, 36, 0.033);
      question(ctx, false);
      function heading([name, first, second], x) {
        write(name, x, 32, 28, 235, yellow);
        ctx.strokeStyle = "#f9e6aeac";
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(x - 3, 51);
        ctx.quadraticCurveTo(x + 46, 49, x + ctx.measureText(name).width + 8, 51);
        ctx.stroke();
        write(first, x + 7, 81, 23, 273);
        write(second, x + 7, 114, 23, 263);
      }
      heading(slate.supper, 24);
      heading(slate.bus, 778);
      ctx.textAlign = "center";
      write(slate.date, w / 2, 30, 20, 329);
      write(slate.greeting, w / 2, 90, 38, 385);
      // The children's valentines, in short hand-drawn strokes of pink chalk.
      function heart(x, y, r, turn) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(turn);
        ctx.strokeStyle = pink;
        ctx.lineWidth = 1.8;
        for (const offset of [0, 1.35]) {
          ctx.globalAlpha = offset ? 0.28 : 0.81;
          ctx.beginPath();
          ctx.moveTo(offset, r);
          ctx.bezierCurveTo(-r * 0.62, r * 0.54, -r * 1.55, -r * 0.7, -r * 0.7, -r * 0.88);
          ctx.quadraticCurveTo(-r * 0.24, -r, offset, -r * 0.35);
          ctx.bezierCurveTo(r * 0.85, -r * 1.82, r * 1.57, -0.17 * r, 0, r);
          ctx.stroke();
        }
        ctx.restore();
      }
      heart(529, 153, 22, -0.1);
      heart(482, 148, 11, -0.33);
      heart(575, 142, 13, 0.33);
      // Break up the lettering a little where the slate catches the chalk.
      ctx.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 31000; ++i) {
        ctx.globalAlpha = 0.1 + 0.54 * random();
        ctx.fillRect(random() * w, random() * h, 0.8, 0.66);
      }
    },
    2,
  );
}
