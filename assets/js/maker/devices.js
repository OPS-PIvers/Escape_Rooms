// The machines students work by hand to open a lock: number wheels, patch
// cables, switches, a balance scale, a clock, a gauge and a control stick.
// The same model stands in the room (props.js) and comes up close on the
// card (bench.js).
//
//   device(thing) returns {
//     group            the model. It faces +Z and is about 4 units wide
//     parts            meshes to take hold of. userData.part holds
//                      { press(hit), drag(hit, move), drop(), turn }
//     value()          what is set now, as mission.js::isRight takes it
//     words()          the same thing in words, for screen readers
//     full()           "" or what is still missing
//     key(e)           handles a key press. Returns true if it did something
//     clear()          back to the start
//     tick(dt)         moves things along. Returns true while something moves
//     outcome(ok)      lamp and lever. Resolves when the movement is over
//   }
import * as T from "../../vendor/three.module.min.js";
import { add, canvasMap, lathe, mesh, printed, roundedShape, softBox, standard, tau } from "../kit/craft.js";
import { ARROWS, arrowsOf, isRight } from "./mission.js";
import { shuffled } from "./shuffle.js";

const { clamp, lerp } = T.MathUtils;
const paint = {
  shell: () => standard(0x3a4c54, 0.3, 0.46),
  plate: () => standard(0x35454c, 0.3, 0.55),
  dark: () => standard(0x11171a, 0.4, 0.6),
  brass: () => standard(0xc79a4b, 0.92, 0.28),
  steel: () => standard(0xb9c1c4, 0.9, 0.3),
  black: () => standard(0x16191b, 0.05, 0.36),
  red: () => standard(0xb8322a, 0.05, 0.3),
  ivory: () => standard(0xf0e8d6, 0, 0.5),
};
const FACE = "Georgia, serif";
// Near enough to its goal, with a little spring in it.
const glide = (now, goal, dt, rate = 14) => (Math.abs(goal - now) < 1e-3 ? goal : now + (goal - now) * Math.min(1, dt * rate));

// ---- Words on plates -------------------------------------------------------
function fitted(ctx, text, w, h, big, small, bold = "600") {
  for (let size = big; ; size -= 2) {
    ctx.font = `${bold} ${size}px ${FACE}`;
    const rows = [];
    let row = "",
      wide = false;
    for (const word of String(text).split(/\s+/)) {
      const next = row ? row + " " + word : word;
      if (row && ctx.measureText(next).width > w) {
        rows.push(row);
        row = word;
      } else row = next;
      wide ||= ctx.measureText(row).width > w;
    }
    rows.push(row);
    if ((rows.length * size * 1.18 <= h && !wide) || size <= small) return { rows, size };
  }
}
export function plate(text, w, h, { ground = "#f1ead9", ink = "#1b2226", big = 56, small = 17, align = "left", bold, depth = 0.05 } = {}) {
  const k = 190;
  const map = canvasMap(w * k, h * k, (ctx, W, H) => {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, W, H);
    const m = Math.min(24, H * 0.16);
    const { rows, size } = fitted(ctx, text, W - 2 * m, H - m, big, small, bold);
    ctx.fillStyle = ink;
    ctx.textBaseline = "middle";
    ctx.textAlign = align;
    rows.forEach((row, i) => ctx.fillText(row, align === "center" ? W / 2 : m, H / 2 + (i - (rows.length - 1) / 2) * size * 1.18));
  }, 1);
  const face = printed(map, 0.55);
  const edge = standard(ground, 0, 0.6);
  return mesh(softBox(w, h, depth, 0.02), [face, edge]);
}

// ---- The case --------------------------------------------------------------
// A steel case with a brass rim. The lever and the lamp are on the right.
function chassis(w, h, { hole = null, lever = true } = {}) {
  const group = new T.Group();
  const side = lever ? 1.05 : 0;
  const W = w + side,
    cx = side / 2;
  const outer = roundedShape(W + 0.36, h + 0.36, 0.16);
  if (hole) {
    const cut = new T.Path();
    const { x, y } = hole,
      a = hole.w / 2,
      b = hole.h / 2;
    cut.moveTo(x - cx - a, y - b);
    cut.lineTo(x - cx - a, y + b);
    cut.lineTo(x - cx + a, y + b);
    cut.lineTo(x - cx + a, y - b);
    cut.closePath();
    outer.holes.push(cut);
    add(group, mesh(new T.BoxGeometry(hole.w + 0.1, hole.h + 0.1, 0.05), paint.dark()), x, y, -0.86);
  }
  const depth = hole ? 0.72 : 0.42;
  const shell = new T.ExtrudeGeometry(outer, { depth, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 8 });
  shell.translate(cx, 0, -depth - 0.05);
  add(group, mesh(shell, paint.shell()));
  // A brass bead runs round the edge.
  const rim = roundedShape(W + 0.24, h + 0.24, 0.13);
  const points = rim.getSpacedPoints(160).map((p) => new T.Vector3(p.x + cx, p.y, 0.004));
  const bead = new T.TubeGeometry(new T.CatmullRomCurve3(points, true, "catmullrom", 0.1), 320, 0.018, 8, true);
  add(group, mesh(bead, paint.brass()));
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      const screw = add(group, new T.Group(), cx + x * (W / 2 + 0.01), y * (h / 2 + 0.01), 0.005);
      const head = add(screw, mesh(lathe([[0, 0.028], [0.045, 0.024], [0.062, 0], [0.062, -0.01]], 28), paint.brass()));
      head.rotation.x = Math.PI / 2;
      add(screw, mesh(new T.BoxGeometry(0.1, 0.014, 0.006), paint.dark()), 0, 0, 0.028).rotation.z = x * y * 0.7;
    }
  if (!lever) return { group, tick: () => false, outcome: async () => {}, parts: [] };

  const X = w / 2 + 0.5;
  // The lamp: dark, green for right, red for wrong.
  const lamp = add(group, new T.Group(), X, h / 2 - 0.3, 0);
  add(lamp, mesh(new T.TorusGeometry(0.17, 0.035, 16, 48), paint.brass()), 0, 0, 0.02);
  const glass = standard(0x33413c, 0, 0.18, { emissive: 0x000000 });
  const dome = add(lamp, mesh(new T.SphereGeometry(0.16, 36, 18, 0, tau, 0, Math.PI / 2), glass));
  dome.rotation.x = Math.PI / 2;
  dome.scale.y = 0.62;
  // The lever, up until it is pulled.
  const seat = add(group, new T.Group(), X, -0.28, 0);
  add(seat, mesh(softBox(0.36, 1.25, 0.05, 0.03), paint.dark()));
  add(seat, mesh(softBox(0.09, 1.08, 0.06, 0.02), standard(0x050708, 0, 0.9)), 0, 0, 0.004);
  const arm = add(seat, new T.Group(), 0, 0, -0.12);
  const rod = add(arm, mesh(new T.CylinderGeometry(0.036, 0.048, 0.66, 20), paint.steel()), 0, 0, 0.33);
  rod.rotation.x = Math.PI / 2;
  add(arm, mesh(new T.SphereGeometry(0.135, 32, 24), paint.red()), 0, 0, 0.72);
  const UP = -0.72,
    DOWN = 0.72;
  arm.rotation.x = UP;
  let goal = UP,
    pulled = () => {};
  const part = { press: () => (goal = DOWN - 0.25), drop: () => ((goal = UP), pulled()), tip: "Pull the lever" };
  arm.traverse((o) => (o.userData.part = part));
  // A larger, unseen handle for fingers.
  const grip = add(arm, mesh(new T.SphereGeometry(0.3, 12, 8), new T.MeshBasicMaterial({ visible: false })), 0, 0, 0.62);
  grip.userData.part = part;
  let done = null;
  return {
    group,
    parts: [arm],
    onPull: (f) => (pulled = f),
    light(colour) {
      glass.color.set(colour === "green" ? 0x58d68a : colour === "red" ? 0xe0190f : 0x33413c);
      glass.emissive.set(colour === "green" ? 0x1fae5c : colour === "red" ? 0xd00f08 : 0);
      glass.emissiveIntensity = 1.5;
    },
    tick(dt) {
      const was = arm.rotation.x;
      arm.rotation.x = glide(was, goal, dt, 16);
      if (done && Math.abs(arm.rotation.x - goal) < 0.04) {
        const next = done;
        done = null;
        next();
      }
      return arm.rotation.x !== was || !!done;
    },
    outcome(ok) {
      return new Promise((finish) => {
        goal = DOWN;
        done = () => {
          this.light(ok ? "green" : "red");
          if (ok) return finish();
          goal = UP;
          done = finish;
        };
      });
    },
  };
}
// One size for a whole column, larger when every line is short.
const sizeFor = (list) => (list.every((t) => t.length < 16) ? 58 : 42);
const hold = (object, part) => object.traverse((o) => o.isMesh && (o.userData.part = part));

const makers = {
  // Pull a wheel up or down, or press a number above or below the middle.
  code({ lock }) {
    const n = Math.max(2, lock.answer.length || 4),
      pitch = n > 6 ? 0.5 : 0.66,
      R = 0.72,
      w = Math.max(2.6, n * pitch + 0.7),
      h = 1.9,
      step = tau / 10;
    const box = chassis(w, h, { hole: { x: 0, y: 0, w: n * pitch + 0.12, h: 1.28 } });
    const map = canvasMap(1200, 100, (ctx) => {
      ctx.fillStyle = "#efe7d3";
      ctx.fillRect(0, 0, 1200, 100);
      for (let d = 0; d < 10; d++) {
        ctx.fillStyle = "#a89c84";
        ctx.fillRect(d * 120 - 1.5, 0, 3, 100);
        ctx.save();
        ctx.translate(d * 120 + 60, 50);
        ctx.rotate(-Math.PI / 2);
        ctx.fillStyle = "#15191c";
        ctx.font = `700 88px ${FACE}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(d, 0, 5);
        ctx.restore();
      }
    }, 1);
    const skin = printed(map, 0.42);
    const drum = new T.CylinderGeometry(R, R, pitch - 0.07, 80, 1, true);
    drum.rotateZ(-Math.PI / 2);
    const cheek = new T.CylinderGeometry(R + 0.012, R + 0.012, 0.03, 80);
    cheek.rotateZ(Math.PI / 2);
    const wheels = Array.from({ length: n }, (_, i) => {
      const wheel = add(box.group, new T.Group(), (i - (n - 1) / 2) * pitch, 0, -0.42);
      const face = add(wheel, mesh(drum, skin));
      for (const s of [-1, 1]) add(wheel, mesh(cheek, paint.brass()), s * (pitch / 2 - 0.03), 0, 0);
      const it = { wheel, at: 0, goal: 0, held: false };
      hold(wheel, {
        turn: "ns-resize",
        tip: `Wheel ${i + 1}`,
        press: (hit) => ((it.held = true), (now = i), (it.y = hit.point.y)),
        drag: (hit, move) => (it.goal = it.at = it.at + (move.y / R) * 0.95 / step),
        drop: (moved) => {
          it.held = false;
          it.goal = Math.round(it.goal);
          if (!moved && Math.abs(it.y) > 0.16) it.goal -= Math.sign(it.y);
        },
      });
      face.name = "wheel";
      return it;
    });
    // The brass line the numbers are read on.
    for (const s of [-1, 1]) {
      const tip = new T.Shape([new T.Vector2(0, 0.075), new T.Vector2(0, -0.075), new T.Vector2(0.12, 0)]);
      const mark = add(box.group, mesh(new T.ExtrudeGeometry(tip, { depth: 0.03, bevelEnabled: false }), paint.brass()), s * ((n * pitch) / 2 + 0.22), 0, 0);
      if (s > 0) mark.rotation.z = Math.PI;
    }
    // Shows which wheel the number keys turn, once they are used.
    const lit = add(box.group, mesh(softBox(pitch - 0.16, 0.05, 0.02, 0.01), new T.MeshBasicMaterial({ color: 0xffb347, toneMapped: false })), 0, 0.7, 0.03);
    lit.visible = false;
    let now = 0;
    const digit = (it) => ((Math.round(it.goal) % 10) + 10) % 10;
    return {
      ...box,
      size: [w, h],
      parts: [...box.parts, ...wheels.map((it) => it.wheel)],
      value: () => wheels.map(digit).join(""),
      words: () => wheels.map(digit).join(" "),
      full: () => "",
      set: (text, turn) => ((now = 0), wheels.forEach((it, i) => ((it.goal = Number(text[i]) || 0), turn || (it.at = it.goal)))),
      key(e) {
        if (/^\d$/.test(e.key)) {
          const it = wheels[now];
          it.goal += ((Number(e.key) - digit(it) + 15) % 10) - 5;
          now = Math.min(n - 1, now + 1);
        } else if (e.key === "ArrowUp" || e.key === "ArrowDown") wheels[now].goal += e.key === "ArrowUp" ? 1 : -1;
        else if (e.key === "ArrowLeft" || e.key === "ArrowRight") now = clamp(now + (e.key === "ArrowLeft" ? -1 : 1), 0, n - 1);
        else return false;
        return (lit.visible = true);
      },
      clear: () => {},
      tick(dt) {
        let moving = box.tick(dt);
        lit.position.x = (now - (n - 1) / 2) * pitch;
        for (const it of wheels) {
          if (!it.held) {
            const was = it.at;
            it.at = glide(it.at, it.goal, dt, 13);
            if (was !== it.at) moving = true;
          }
          it.wheel.rotation.x = -it.at * step + START;
        }
        return moving;
      },
    };
  },

  // Drag a cable from a socket on the left to one on the right.
  match(thing) {
    const { lock } = thing,
      n = lock.pairs.length;
    const lefts = lock.pairs.map((p) => p[0]),
      rights = shuffled(lock.pairs.map((p) => p[1]), thing.id + "m");
    const row = 0.74,
      w = 7.6,
      h = n * row + 0.2;
    const box = chassis(w, h);
    const colours = [0xd9483b, 0xe8b23a, 0x3f8fd2, 0x4bab6a, 0x9a62c4, 0xe07a35, 0x35b0ab, 0xd86b9c];
    const y = (i) => ((n - 1) / 2 - i) * row;
    const given = lefts.map(() => null);
    const socket = (x, i, group = box.group) => {
      const g = add(group, new T.Group(), x, y(i), 0);
      const ring = add(g, mesh(lathe([[0.075, 0], [0.075, 0.045], [0.1, 0.06], [0.15, 0.045], [0.165, 0]], 36), paint.brass()));
      ring.rotation.x = Math.PI / 2;
      add(g, mesh(new T.CircleGeometry(0.08, 28), standard(0x050708, 0, 0.9)), 0, 0, 0.006);
      add(g, mesh(new T.CircleGeometry(0.34, 20), new T.MeshBasicMaterial({ visible: false })), 0, 0, 0.08);
      return g;
    };
    const wide = 2.55;
    const a = lefts.map((t, i) => (add(box.group, plate(t, wide, row - 0.14, { big: sizeFor(lefts) }), -w / 2 + wide / 2 + 0.05, y(i), 0.02), socket(-w / 2 + wide + 0.34, i)));
    const b = rights.map((t, i) => (add(box.group, plate(t, wide + 0.25, row - 0.14, { big: sizeFor(rights) }), w / 2 - wide / 2 - 0.18, y(i), 0.02), socket(w / 2 - wide - 0.62, i)));
    const cables = lefts.map((_, i) => {
      const g = add(box.group, new T.Group());
      const skin = standard(colours[i % 8], 0.02, 0.42);
      const line = add(g, mesh(new T.BufferGeometry(), skin));
      const plug = () => {
        const p = add(g, new T.Group());
        const body = add(p, mesh(lathe([[0, 0], [0.07, 0], [0.07, 0.1], [0.095, 0.12], [0.095, 0.3], [0.06, 0.36], [0, 0.36]], 28), skin));
        body.rotation.x = Math.PI / 2;
        return p;
      };
      const it = { g, line, ends: [plug(), plug()], to: new T.Vector3(), at: new T.Vector3(), shown: "" };
      it.home = a[i].position.clone().add(new T.Vector3(0.36, -0.05, 0));
      it.at.copy(it.home);
      it.to.copy(it.home);
      return it;
    });
    const draw = (it, i) => {
      const from = a[i].position,
        to = it.at;
      const key = to.x.toFixed(3) + to.y.toFixed(3) + to.z.toFixed(2);
      if (key === it.shown) return;
      it.shown = key;
      const far = Math.hypot(to.x - from.x, to.y - from.y);
      const sag = 0.16 + far * 0.13;
      const p0 = new T.Vector3(from.x, from.y, 0.34),
        p3 = new T.Vector3(to.x, to.y, to.z + 0.34);
      const out = 0.24 + far * 0.1;
      const curve = new T.CubicBezierCurve3(p0, new T.Vector3(lerp(from.x, to.x, 0.22), from.y - sag, 0.34 + out), new T.Vector3(lerp(from.x, to.x, 0.78), to.y - sag, to.z + 0.34 + out), p3);
      it.line.geometry.dispose();
      it.line.geometry = new T.TubeGeometry(curve, 48, 0.045, 12);
      it.ends[0].position.set(from.x, from.y, 0);
      it.ends[1].position.set(to.x, to.y, to.z);
    };
    const near = (p) => {
      let best = -1,
        d = 0.5;
      b.forEach((s, k) => {
        const far = Math.hypot(s.position.x - p.x, s.position.y - p.y);
        if (far < d) (d = far), (best = k);
      });
      return best;
    };
    const plugIn = (i, k) => {
      if (k >= 0) given.forEach((g, j) => g === k && plugIn(j, -1));
      given[i] = k < 0 ? null : k;
      cables[i].to.copy(k < 0 ? cables[i].home : b[k].position);
    };
    lefts.forEach((_, i) => {
      const it = cables[i];
      const part = {
        turn: "grab",
        tip: `Cable ${i + 1}`,
        plane: true,
        press: () => (it.held = true),
        drag: (hit) => it.at.set(hit.plane.x, hit.plane.y, 0.25),
        drop: (moved) => {
          it.held = false;
          if (moved) plugIn(i, near(it.at));
        },
      };
      hold(a[i], part);
      hold(it.ends[1], part);
      hold(it.line, part);
    });
    return {
      ...box,
      size: [w, h],
      parts: [...box.parts, ...a, ...cables.map((it) => it.g)],
      value: () => given.map((k) => (k === null ? null : rights[k])),
      words: () => lefts.map((l, i) => l + ": " + (given[i] === null ? "no cable" : rights[given[i]])).join(". "),
      full: () => (given.includes(null) ? "Connect every cable." : ""),
      set: (v) => v.forEach((t, i) => plugIn(i, rights.indexOf(t))),
      key: () => false,
      clear: () => given.forEach((_, i) => plugIn(i, -1)),
      // For the checks: where each socket is.
      sockets: () => Object.fromEntries(rights.map((t, k) => [t, [b[k].position.x, b[k].position.y]])),
      score: () => [given.filter((k, i) => k !== null && rights[k] === lock.pairs[i][1]).length, n],
      tick(dt) {
        let moving = box.tick(dt);
        cables.forEach((it, i) => {
          if (!it.held && it.at.distanceTo(it.to) > 0.002) {
            it.at.lerp(it.to, Math.min(1, dt * 15));
            moving = true;
          }
          draw(it, i);
        });
        return moving;
      },
    };
  },

  switches({ lock }) {
    const n = lock.rows.length,
      row = 0.66,
      w = 6.6,
      h = n * row + 0.16;
    const box = chassis(w, h);
    const toggles = lock.rows.map(([text], i) => {
      const y = ((n - 1) / 2 - i) * row;
      add(box.group, plate(text, w - 1.25, row - 0.12, { big: 44 }), 0.52, y, 0.02);
      const g = add(box.group, new T.Group(), -w / 2 + 0.5, y, 0);
      add(g, mesh(softBox(0.78, 0.5, 0.07, 0.04), paint.dark()));
      const nut = add(g, mesh(new T.CylinderGeometry(0.13, 0.15, 0.09, 6), paint.steel()), 0, 0, 0.06);
      nut.rotation.x = Math.PI / 2;
      const bat = add(g, new T.Group(), 0, 0, 0.06);
      const arm = add(bat, mesh(lathe([[0, 0], [0.045, 0], [0.05, 0.12], [0.085, 0.36], [0.07, 0.42], [0, 0.44]], 28), paint.steel()));
      arm.rotation.x = Math.PI / 2;
      const spark = standard(0x2a3330, 0, 0.3);
      add(g, mesh(new T.SphereGeometry(0.05, 20, 14), spark), 0.29, 0, 0.05);
      add(g, mesh(new T.PlaneGeometry(0.9, 0.6), new T.MeshBasicMaterial({ visible: false })), 0, 0, 0.4);
      const it = { on: false, at: -1, bat, g, spark };
      hold(g, { turn: "pointer", tip: text, press: () => (it.on = !it.on) });
      return it;
    });
    return {
      ...box,
      size: [w, h],
      parts: [...box.parts, ...toggles.map((it) => it.g)],
      value: () => toggles.map((it) => it.on),
      words: () => lock.rows.map((r, i) => r[0] + ": " + (toggles[i].on ? "on" : "off")).join(". "),
      full: () => (toggles.some((it) => it.on) ? "" : "Turn on every true statement."),
      set: (v) => v.forEach((on, i) => (toggles[i].on = !!on)),
      key: (e) => !!toggles[Number(e.key) - 1] && ((toggles[Number(e.key) - 1].on = !toggles[Number(e.key) - 1].on), true),
      clear: () => toggles.forEach((it) => (it.on = false)),
      tick(dt) {
        let moving = box.tick(dt);
        for (const it of toggles) {
          const was = it.at;
          it.at = glide(it.at, it.on ? 1 : -1, dt, 26);
          if (it.at !== was) moving = true;
          it.bat.rotation.y = -0.15;
          it.bat.rotation.x = -it.at * 0.62;
          it.spark.emissive.set(it.on ? 0xffb347 : 0);
          it.spark.color.set(it.on ? 0xffd08a : 0x2a3330);
        }
        return moving;
      },
    };
  },

  // The load is on the left. Put weights on the right, then let the beam go.
  scale({ lock }) {
    const w = 6,
      h = 4.1;
    const box = chassis(w, h);
    const weights = lock.weights;
    const g = box.group;
    const back = add(g, mesh(softBox(w - 0.1, h - 0.1, 0.04, 0.02), standard(0x1d3a37, 0, 0.95)), 0, 0, 0.004);
    back.receiveShadow = true;
    const shelf = add(g, mesh(softBox(w - 0.1, 0.14, 0.95, 0.03), standard(0x5b3721, 0.02, 0.5)), 0, -h / 2 + 0.24, 0.48);
    shelf.receiveShadow = true;
    const X = 0,
      Y = 1.42,
      Z = 0.52,
      arm = 1.85;
    const post = add(g, mesh(lathe([[0.42, 0], [0.42, 0.06], [0.16, 0.14], [0.075, 0.3], [0.06, 2.9], [0.1, 2.96], [0.06, 3.02], [0, 3.02]], 40), paint.brass()), X, -h / 2 + 0.31, Z - 0.12);
    post.castShadow = true;
    const beam = add(g, new T.Group(), X, Y - 0.12, Z);
    const spar = roundedShape(arm * 2 + 0.2, 0.12, 0.05);
    add(beam, mesh(new T.ExtrudeGeometry(spar, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015 }), paint.brass()), 0, 0, -0.025);
    const needle = add(beam, mesh(new T.ConeGeometry(0.035, 0.75, 16), paint.steel()), 0, -0.42, 0.05);
    needle.rotation.z = Math.PI;
    add(beam, mesh(new T.SphereGeometry(0.1, 24, 18), paint.brass()), 0, 0, 0.04);
    const pan = (side) => {
      const p = add(g, new T.Group());
      const drop = 1.55;
      const dish = add(p, mesh(lathe([[0, 0], [0.55, 0.02], [0.72, 0.1], [0.74, 0.12], [0.71, 0.11], [0.54, 0.045], [0, 0.03]], 56), paint.brass()), 0, -drop, 0);
      dish.castShadow = true;
      for (let k = 0; k < 3; k++) {
        const t = (k / 3) * tau + 0.5;
        const to = new T.Vector3(Math.cos(t) * 0.68, -drop + 0.11, Math.sin(t) * 0.42);
        const line = add(p, mesh(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(0, 0, 0), to), 1, 0.012, 6), paint.brass()));
        line.castShadow = true;
      }
      dish.scale.z = 0.62;
      return { p, side, drop };
    };
    const pans = [pan(-1), pan(1)];
    const load = add(pans[0].p, new T.Group(), 0, -pans[0].drop + 0.05, 0);
    add(load, mesh(softBox(0.98, 0.72, 0.5, 0.05), standard(0x8d6b45, 0, 0.85)), 0, 0.36, 0).castShadow = true;
    add(load, plate(lock.load || String(lock.goal), 0.9, 0.5, { big: 64, small: 20, align: "center", depth: 0.02 }), 0, 0.38, 0.26);
    const most = Math.max(...weights, 1);
    const spread = Math.min(0.7, (w - 0.7) / Math.max(1, weights.length));
    const lumps = weights.map((v, i) => {
      const s = 0.62 + 0.38 * Math.cbrt(v / most);
      const it = { v, on: false, s, g: add(g, new T.Group()) };
      const hgt = 0.46 * s,
        r = 0.27 * s;
      const body = add(it.g, mesh(lathe([[0, 0], [r, 0], [r * 1.04, 0.03], [r, hgt * 0.72], [r * 0.45, hgt * 0.84], [r * 0.3, hgt], [r * 0.5, hgt * 1.12], [r * 0.3, hgt * 1.26], [0, hgt * 1.28]], 40), paint.steel()));
      body.castShadow = true;
      const tag = add(it.g, plate(String(v), Math.max(0.3, r * 1.3), 0.23, { big: 40, small: 14, align: "center", depth: 0.015 }), 0, hgt * 0.36, r * 1.0);
      tag.castShadow = false;
      it.home = new T.Vector3((i - (weights.length - 1) / 2) * spread, -h / 2 + 0.31, 0.78);
      it.at = it.home.clone();
      hold(it.g, { turn: "pointer", tip: String(v), press: () => ((it.on = !it.on), (free = false)) });
      return it;
    });
    let free = false,
      tilt = 0;
    const total = () => lumps.filter((it) => it.on).reduce((a, it) => a + it.v, 0);
    const spotOn = (k, n) => new T.Vector3(((k % 4) - (Math.min(4, n) - 1) / 2) * 0.33, -pans[1].drop + 0.05, k > 3 ? 0.24 : 0.02);
    const to = new T.Vector3();
    return {
      ...box,
      size: [w, h],
      parts: [...box.parts, ...lumps.map((it) => it.g)],
      value: () => lumps.filter((it) => it.on).map((it) => it.v),
      words: () => {
        const on = lumps.filter((it) => it.on).map((it) => it.v);
        return on.length ? "On the pan: " + on.join(", ") : "The pan is empty.";
      },
      full: () => (lumps.some((it) => it.on) ? "" : "Put weights on the empty pan."),
      set: (v) => {
        const left = [...v];
        for (const it of lumps) {
          const k = left.indexOf(it.v);
          it.on = k >= 0;
          if (it.on) left.splice(k, 1);
        }
      },
      key: (e) => !!lumps[Number(e.key) - 1] && ((lumps[Number(e.key) - 1].on = !lumps[Number(e.key) - 1].on), (free = false), true),
      clear: () => (lumps.forEach((it) => (it.on = false)), (free = false)),
      lean: () => Math.sign(total() - lock.goal),
      outcome(ok) {
        free = true;
        return box.outcome(ok);
      },
      tick(dt) {
        let moving = box.tick(dt);
        const goal = free ? clamp((lock.goal - total()) / Math.max(lock.goal, 1), -1, 1) * 0.2 + Math.sign(lock.goal - total()) * 0.05 : 0;
        const was = tilt;
        tilt = glide(tilt, goal, dt, 5);
        if (tilt !== was) moving = true;
        beam.rotation.z = tilt;
        for (const { p, side } of pans) p.position.set(X + Math.cos(tilt) * arm * side, Y - 0.12 + Math.sin(tilt) * arm * side, Z);
        const on = lumps.filter((it) => it.on);
        for (const it of lumps) {
          const k = on.indexOf(it);
          if (k >= 0) to.copy(spotOn(k, on.length)).add(pans[1].p.position);
          else to.copy(it.home);
          const far = it.at.distanceTo(to);
          if (far > 0.004) {
            it.at.lerp(to, Math.min(1, dt * 11));
            moving = true;
          } else it.at.copy(to);
          it.g.position.copy(it.at);
          it.g.position.z += Math.min(0.5, far * 0.3);
        }
        return moving;
      },
    };
  },

  clock() {
    const w = 3.5,
      h = 3.5,
      R = 1.62;
    const box = chassis(w, h);
    const map = canvasMap(900, 900, (ctx, W) => {
      ctx.fillStyle = "#f4eedf";
      ctx.fillRect(0, 0, W, W);
      ctx.translate(W / 2, W / 2);
      ctx.fillStyle = ctx.strokeStyle = "#171c1f";
      for (let i = 0; i < 60; i++) {
        ctx.save();
        ctx.rotate((i / 60) * tau);
        ctx.fillRect(i % 5 ? -2 : -5, -428, i % 5 ? 4 : 10, i % 5 ? 20 : 40);
        ctx.restore();
      }
      ctx.font = `600 92px ${FACE}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 1; i <= 12; i++) ctx.fillText(i, Math.sin((i / 12) * tau) * 328, -Math.cos((i / 12) * tau) * 328 + 5);
    }, 1);
    const face = add(box.group, mesh(new T.CircleGeometry(R, 96), printed(map, 0.6)), 0, 0, 0.03);
    face.receiveShadow = true;
    add(box.group, mesh(new T.TorusGeometry(R, 0.09, 24, 120), paint.brass()), 0, 0, 0.05);
    const pointer = (long, wide, z, tail) => {
      const g = add(box.group, new T.Group(), 0, 0, z);
      const s = new T.Shape([new T.Vector2(-wide * 0.5, -tail), new T.Vector2(wide * 0.5, -tail), new T.Vector2(wide, long * 0.62), new T.Vector2(0, long), new T.Vector2(-wide, long * 0.62)]);
      const m = add(g, mesh(new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), paint.black()));
      m.castShadow = true;
      add(g, mesh(new T.PlaneGeometry(0.5, long + 0.25), new T.MeshBasicMaterial({ visible: false })), 0, long / 2 + 0.1, 0.12);
      return g;
    };
    const hour = pointer(0.86, 0.075, 0.1, 0.2),
      minute = pointer(1.32, 0.05, 0.17, 0.26);
    add(box.group, mesh(new T.SphereGeometry(0.1, 24, 16), paint.brass()), 0, 0, 0.2);
    let time = 0,
      goal = 0,
      held = null; // minutes since twelve
    const turn = (hit) => ((Math.atan2(hit.plane.x, hit.plane.y) / tau) + 1) % 1;
    const part = (who) => ({
      turn: "grab",
      tip: who === "minute" ? "Minute hand" : "Hour hand",
      plane: true,
      press: () => (held = who),
      drag(hit) {
        const t = turn(hit);
        if (who === "minute") {
          // Past twelve, the hour goes with it.
          let d = t * 60 - (((time % 60) + 60) % 60);
          if (d > 30) d -= 60;
          if (d < -30) d += 60;
          time += d;
        } else {
          const past = ((time % 60) + 60) % 60;
          time = Math.round(t * 12 - past / 60) * 60 + past;
        }
        goal = time;
      },
      drop: () => ((held = null), (goal = Math.round(goal / 5) * 5)),
    });
    hold(minute, part("minute"));
    hold(hour, part("hour"));
    const now = () => ((Math.round(goal / 5) * 5) % 720 + 720) % 720;
    const said = () => (Math.floor(now() / 60) || 12) + ":" + String(now() % 60).padStart(2, "0");
    return {
      ...box,
      size: [w, h],
      parts: [minute, hour, ...box.parts],
      middle: [minute.position.x, minute.position.y],
      value: said,
      words: said,
      full: () => "",
      set: (v, turn) => {
        const [a, b] = String(v).split(":").map(Number);
        goal = (a % 12) * 60 + (b || 0);
        if (turn) time = ((time % 720) + 720) % 720;
        else time = goal;
      },
      key(e) {
        const by = { ArrowRight: 5, ArrowUp: 60, ArrowLeft: -5, ArrowDown: -60 }[e.key];
        if (by) goal += by;
        return !!by;
      },
      clear: () => {},
      tick(dt) {
        let moving = box.tick(dt);
        if (!held) {
          const was = time;
          time = glide(time, goal, dt, 9);
          moving ||= was !== time;
        }
        minute.rotation.z = (-time / 60) * tau;
        hour.rotation.z = (-time / 720) * tau;
        return moving;
      },
    };
  },

  // Turn the needle, or the knob under it.
  gauge({ lock }) {
    const w = 5,
      h = 3.5,
      R = 2.05,
      Y = -0.72;
    const box = chassis(w, h);
    const lo = lock.min,
      hi = lock.max > lock.min ? lock.max : lock.min + 1,
      steps = Math.max(1, Math.round((hi - lo) / lock.step));
    const A = 1.15; // half the sweep, from straight up
    const big = Math.max(1, [1, 2, 4, 5, 10, 20, 25, 50, 100].find((k) => steps / k <= 10) || 100);
    const map = canvasMap(1100, 700, (ctx, W, H) => {
      ctx.fillStyle = "#f4eedf";
      ctx.fillRect(0, 0, W, H);
      ctx.translate(W / 2, H * 0.835);
      ctx.fillStyle = "#171c1f";
      const r = 505;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI / 2 - A, -Math.PI / 2 + A);
      ctx.stroke();
      const show = steps > 110 ? big : 1;
      for (let i = 0; i <= steps; i += show) {
        const main = i % big === 0;
        ctx.save();
        ctx.rotate(-A + (i / steps) * 2 * A);
        ctx.fillRect(main ? -4 : -1.75, -r, main ? 8 : 3.5, main ? 46 : 24);
        if (main) {
          ctx.font = `600 ${steps / big > 8 ? 42 : 48}px ${FACE}`;
          ctx.textAlign = "center";
          ctx.fillText(Number((lo + i * lock.step).toFixed(2)), 0, -r + 98);
        }
        ctx.restore();
      }
      if (lock.unit) {
        ctx.font = `600 52px ${FACE}`;
        ctx.textAlign = "center";
        ctx.fillText(lock.unit, 0, -170);
      }
    }, 1);
    const face = add(box.group, mesh(softBox(4.72, 3, 0.05, 0.03), [printed(map, 0.6), paint.ivory()]), 0, 0.2, 0.02);
    face.receiveShadow = true;
    const needle = add(box.group, new T.Group(), 0, 0.2 - 1.5 + 3 * 0.165, 0.12);
    const s = new T.Shape([new T.Vector2(-0.035, -0.3), new T.Vector2(0.035, -0.3), new T.Vector2(0.012, R), new T.Vector2(-0.012, R)]);
    add(needle, mesh(new T.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), paint.red())).castShadow = true;
    add(needle, mesh(new T.PlaneGeometry(0.6, R + 0.2), new T.MeshBasicMaterial({ visible: false })), 0, R / 2, 0.05);
    const knob = add(box.group, new T.Group(), 0, needle.position.y, 0.1);
    const grip = add(knob, mesh(lathe([[0, 0.3], [0.26, 0.3], [0.31, 0.26], [0.34, 0.04], [0.4, 0], [0, 0]], 60), paint.black()));
    grip.rotation.x = Math.PI / 2;
    grip.castShadow = true;
    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * tau;
      add(knob, mesh(new T.BoxGeometry(0.03, 0.05, 0.22), paint.black()), Math.sin(t) * 0.335, Math.cos(t) * 0.335, 0.14).rotation.z = -t;
    }
    add(knob, mesh(softBox(0.04, 0.2, 0.02, 0.005), paint.ivory()), 0, 0.17, 0.305);
    let at = 0,
      goal = 0,
      held = false;
    const value = () => Number((lo + goal * lock.step).toFixed(2));
    const part = {
      turn: "grab",
      tip: "Needle",
      plane: true,
      press: () => (held = true),
      drag(hit, move) {
        const dx = hit.plane.x - needle.position.x,
          dy = hit.plane.y - needle.position.y;
        // Close to the middle, only the turning counts.
        const t = Math.hypot(dx, dy) < 0.5 ? at + (move.x / 3) * steps : ((clamp(Math.atan2(dx, dy), -A, A) + A) / (2 * A)) * steps;
        at = clamp(t, 0, steps);
        goal = Math.round(at);
      },
      drop: () => (held = false),
    };
    hold(needle, part);
    hold(knob, part);
    return {
      ...box,
      size: [w, h],
      parts: [knob, needle, ...box.parts],
      value,
      words: () => value() + (lock.unit ? " " + lock.unit : ""),
      full: () => "",
      set: (v, turn) => ((goal = clamp(Math.round((Number(v) - lo) / lock.step) || 0, 0, steps)), turn || (at = goal)),
      key(e) {
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: big, PageDown: -big }[e.key];
        if (by) goal = clamp(goal + by, 0, steps);
        return !!by;
      },
      clear: () => {},
      tick(dt) {
        let moving = box.tick(dt);
        if (!held) {
          const was = at;
          at = glide(at, goal, dt, 11);
          moving ||= was !== at;
        }
        needle.rotation.z = knob.rotation.z = A - (at / steps) * 2 * A;
        return moving;
      },
    };
  },

  // Push the stick. Each push lights the next arrow.
  arrows({ lock }) {
    const n = Math.max(3, lock.answer.length),
      w = Math.max(3.4, n * 0.6 + 0.4),
      h = 3.3;
    const box = chassis(w, h);
    const arrow = new T.Shape([new T.Vector2(0, 0.17), new T.Vector2(0.17, -0.01), new T.Vector2(0.065, -0.01), new T.Vector2(0.065, -0.17), new T.Vector2(-0.065, -0.17), new T.Vector2(-0.065, -0.01), new T.Vector2(-0.17, -0.01)]);
    const art = new T.ShapeGeometry(arrow);
    const ANGLE = { U: 0, L: Math.PI / 2, D: Math.PI, R: -Math.PI / 2 };
    const cells = Array.from({ length: n }, (_, i) => {
      const g = add(box.group, new T.Group(), (i - (n - 1) / 2) * 0.6, h / 2 - 0.42, 0);
      add(g, mesh(softBox(0.52, 0.52, 0.06, 0.05), paint.dark()));
      const glow = add(g, mesh(art, new T.MeshBasicMaterial({ color: 0xffc866, toneMapped: false })), 0, 0, 0.036);
      glow.visible = false;
      return glow;
    });
    const Y = -0.38;
    const base = add(box.group, mesh(lathe([[0, 0.05], [0.34, 0.05], [0.4, 0.09], [1.02, 0.03], [1.06, 0]], 72), paint.dark()), 0, Y, 0);
    base.rotation.x = Math.PI / 2;
    add(box.group, mesh(new T.TorusGeometry(1.04, 0.03, 12, 90), paint.brass()), 0, Y, 0.02);
    let pressed = "",
      lean = [0, 0],
      goal = [0, 0],
      since = 0;
    const push = (way) => {
      if (pressed.length < n) pressed += way;
      goal = { U: [0, 1], D: [0, -1], L: [-1, 0], R: [1, 0] }[way];
      since = 0.16;
    };
    const pads = Object.keys(ANGLE).map((way) => {
      const [x, y] = { U: [0, 0.74], D: [0, -0.74], L: [-0.74, 0], R: [0.74, 0] }[way];
      const g = add(box.group, new T.Group(), x, Y + y, 0);
      add(g, mesh(art, paint.ivory()), 0, 0, 0.066).rotation.z = ANGLE[way];
      add(g, mesh(new T.CircleGeometry(0.36, 24), new T.MeshBasicMaterial({ visible: false })), 0, 0, 0.12);
      hold(g, { turn: "pointer", tip: ARROWS[way], press: () => push(way) });
      return g;
    });
    const stick = add(box.group, new T.Group(), 0, Y, 0);
    const boot = add(stick, mesh(lathe([[0.3, 0], [0.24, 0.1], [0.26, 0.13], [0.17, 0.22], [0.18, 0.25], [0.07, 0.36], [0, 0.36]], 40), paint.black()));
    boot.rotation.x = Math.PI / 2;
    const rod = add(stick, mesh(new T.CylinderGeometry(0.045, 0.06, 0.6, 20), paint.steel()), 0, 0, 0.55);
    rod.rotation.x = Math.PI / 2;
    add(stick, mesh(new T.SphereGeometry(0.19, 36, 24), paint.red()), 0, 0, 0.92).castShadow = true;
    let far = [0, 0],
      sent = false;
    hold(stick, {
      turn: "grab",
      tip: "Control stick",
      press: () => ((far = [0, 0]), (sent = false)),
      drag: (hit, move) => {
        far = [far[0] + move.x, far[1] + move.y];
        const across = Math.abs(far[0]) > Math.abs(far[1]);
        if (!sent && Math.hypot(...far) > 0.3) {
          sent = true;
          push(across ? (far[0] > 0 ? "R" : "L") : far[1] > 0 ? "U" : "D");
        }
      },
      drop: () => {},
    });
    return {
      ...box,
      size: [w, h],
      parts: [...box.parts, ...pads, stick],
      value: () => pressed,
      words: () => ([...pressed].map((a) => ARROWS[a]).join(", ") || "Nothing yet"),
      full: () => (pressed.length < n ? "Fill in every arrow." : ""),
      set: (v) => (pressed = arrowsOf(v).slice(0, n)),
      key(e) {
        const way = { ArrowUp: "U", ArrowDown: "D", ArrowLeft: "L", ArrowRight: "R" }[e.key];
        if (way) push(way);
        else if (e.key === "Backspace") pressed = pressed.slice(0, -1);
        else return false;
        return true;
      },
      clear: () => (pressed = ""),
      tick(dt) {
        let moving = box.tick(dt);
        since -= dt;
        if (since <= 0) goal = [0, 0];
        const was = lean.join();
        lean = lean.map((v, i) => glide(v, goal[i], dt, 22));
        if (lean.join() !== was || since > 0) moving = true;
        stick.rotation.set(-lean[1] * 0.42, lean[0] * 0.42, 0);
        cells.forEach((c, i) => {
          c.visible = !!pressed[i];
          if (pressed[i]) c.rotation.z = ANGLE[pressed[i]];
        });
        return moving;
      },
    };
  },
};
// Turns the drum so that 0 faces the player at rest.
const START = -tau / 20;

// A machine is found the way somebody left it, never on the right answer.
function rest({ id = "", lock }) {
  let n = [...(id + lock.kind)].reduce((a, ch) => (Math.imul(a, 31) + ch.charCodeAt(0)) >>> 0, 7);
  const next = (of) => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0), Math.floor((n / 2 ** 32) * of));
  for (let i = 0; i < 20; i++) {
    const at =
      lock.kind === "code"
        ? Array.from({ length: Math.max(2, lock.answer.length || 4) }, () => next(10)).join("")
        : lock.kind === "clock"
          ? next(12) + 1 + ":" + String(next(12) * 5).padStart(2, "0")
          : lock.kind === "gauge"
            ? lock.min + next(Math.max(2, Math.min(200, Math.round((lock.max - lock.min) / lock.step) + 1))) * lock.step
            : null;
    if (at === null || !isRight(lock, at)) return at;
  }
  return null;
}
export function device(thing) {
  const made = makers[thing.lock.kind](thing);
  const left = rest(thing);
  if (left !== null) {
    made.set(left);
    made.clear = () => made.set(left, true);
  }
  made.group.traverse((o) => {
    if (o.isMesh && o.material.visible !== false) o.receiveShadow = true;
  });
  made.tick(0);
  return made;
}
export const hasDevice = (kind) => Object.hasOwn(makers, kind);
