// The white boards in Kit's picture used to be red. Bits of the old paint
// show through under the sills and at the ends of the clapboards.
// Four classrooms: the gable is Room 4 and the front hall; a lower wing
// runs out on either side.
import * as T from "../../vendor/three.module.min.js";
import { add, mesh, lathe, softBox, canvasMap, paperTooth, seeded, printed, standard } from "../kit/craft.js";
const PI = Math.PI;
const sides = [-1, 1];
const red = 0x823324;

// Boards with the same finish share a single draw call. The first axis is
// the grain, so turn the whole board for stiles, posts and balusters.
function timber(scene) {
  const r = seeded(9204);
  const surface = canvasMap(
    1024,
    160,
    (ctx, w, h) => {
      ctx.fillStyle = "#eae5dc";
      ctx.fillRect(0, 0, w, h);
      for (let j = 0; j < 2600; j++) {
        ctx.strokeStyle = "rgba(60,41,33," + r() * 0.21 + ")";
        ctx.lineWidth = 0.32 + r() * 1.3;
        const x = r() * w * 1.2 - 0.2 * w,
          y = r() * h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + 90, y + r() * 2, x + 170, y + 3 - r() * 4, x + 280 * r(), y + 5 * r() - 2.5);
        ctx.stroke();
      }
      for (let i = 0; i < 42; i++) {
        const x = r() * w,
          y = r() < 0.6 ? r() * 8 : h - r() * 10;
        ctx.fillStyle = "rgba(112,60,44," + r() * 0.7 + ")";
        ctx.fillRect(x, y, 2 + r() * 32, r() * 3);
      }
      paperTooth(ctx, w, h, 34, 0.22);
    },
    1,
  );
  const paint = (tint) => printed(surface, 0.73, { color: tint, bumpMap: surface, bumpScale: 0.009 });
  const m = {
    white: paint(0xf8f5e9),
    cream: paint(0xffedca),
    rail: paint(0x82634d),
    porch: paint(0xa78766),
    green: paint(0x3e574d),
    red: paint(red),
    trim: paint(0x7f9286),
    lap: paint(0xb9b8b0),
    brick: standard(0x7b4a38, 0, 0.92),
    wood: paint(0xd9975c),
    iron: standard(0x373638, 0.42, 0.54),
    snow: standard(0xe9eef8, 0, 0.94),
    ink: standard(0x171916, 0, 0.92),
  };
  const lists = new Map();
  const plank = (finish, x, y, z, w, h, d, tilt = 0, turn = 0, roll = 0) => {
    const object = new T.Object3D();
    object.scale.set(w, h, d);
    object.position.set(x, y, z);
    object.rotation.set(tilt, turn, roll, "YXZ");
    object.updateMatrix();
    if (!lists.has(finish)) lists.set(finish, []);
    lists.get(finish).push(object.matrix);
  };
  const finish = () => {
    const cube = new T.BoxGeometry(1, 1, 1);
    for (const [key, matrices] of lists) {
      const set = new T.InstancedMesh(cube, m[key], matrices.length);
      matrices.forEach((matrix, i) => {
        set.setMatrixAt(i, matrix);
        const f = 1 - r() * (key === "rail" ? 0.25 : 0.098);
        set.setColorAt(i, new T.Color(f, f, f));
      });
      set.castShadow = set.receiveShadow = true;
      scene.add(set);
    }
  };
  return { plank, m, finish };
}

function fence(plank) {
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.74;
    plank("rail", x, 0.52, -5.35, 1.35, 0.14, 0.14, 0, 0, PI / 2);
    plank("snow", x, 1.221, -5.35, 0.156, 0.055, 0.156);
    if (i === 3) continue;
    for (const y of [0.57, 0.97]) {
      plank("rail", x + 0.87, y, -5.28, 1.75, 0.12, 0.06);
      plank("snow", x + 0.87, y + 0.077, -5.28, 1.75, 0.038, 0.085);
    }
    for (const side of sides) {
      const z = x + 1.74;
      plank("rail", side * 5.22, 0.52, z, 1.35, 0.14, 0.14, 0, 0, PI / 2);
      plank("snow", side * 5.22, 1.22, z, 0.158, 0.05, 0.16);
      for (const y of [0.59, 0.98]) {
        plank("rail", side * 5.16, y, z - 0.87, 1.76, 0.13, 0.06, 0, PI / 2);
        plank("snow", side * 5.16, y + 0.084, z - 0.87, 1.76, 0.039, 0.088, 0, PI / 2);
      }
    }
  }
}

// A six-over-six window in its casing, with the old red under the sills.
// `z` is the face of the wall.
function sash(plank, x, z) {
  const at = z - 6;
  plank("trim", x, 2.06, at + 5.93, 1.45, 2.37, 0.12);
  plank("ink", x, 2.06, at + 5.85, 1.29, 2.23, 0.088);
  for (const dx of [-0.627, 0, 0.627])
    plank("cream", x + dx, 2.06, at + 5.77, 2.2, dx === 0 ? 0.035 : 0.085, 0.079, 0, 0, PI / 2);
  for (let i = 0; i < 5; i++) plank("cream", x, 1.032 + 0.515 * i, at + 5.77, 1.24, i % 2 === 1 ? 0.04 : 0.08, 0.085);
  for (const y of [0.91, 3.24]) {
    plank("red", x, y - 0.05, at + 5.81, 1.46, 0.038, 0.26);
    plank("trim", x, y, at + 5.8, 1.53, 0.099, 0.31);
    plank("snow", x, y + 0.081, at + 5.732, 1.51, 0.07, 0.164);
  }
}

// Clapboards, each with the soft line of shade under its lap.
function clapboards(plank, x, z, count, width) {
  for (let i = 0; i < count; i++) {
    const y = 0.5 + i * 0.162;
    const w = width(y);
    plank("white", x, y, z, w, 0.178, 0.049, 0.105);
    plank("lap", x, y - 0.079, z - 0.03, w, 0.021, 0.019);
  }
}

// The wings hold the other classrooms and the principal's office.
export const WINGS = { z: 7.2, from: 5.1, to: 13.7, windows: [6.75, 9.05, 11.35] };
function wings(plank) {
  const { z, from, to, windows } = WINGS;
  const w = to - from;
  for (const side of sides) {
    const x = (side * (from + to)) / 2;
    plank("rail", x, 0.2, z + 0.15, w + 0.1, 0.55, 0.42);
    clapboards(plank, x, z, 18, () => w);
    plank("white", side * to, 1.85, z - 0.064, 3.1, 0.18, 0.12, 0, 0, PI / 2);
    plank("cream", x, 3.36, z - 0.05, w, 0.26, 0.1);
    for (const at of windows) sash(plank, side * at, z);
    // Front slope of the roof, its gutter board and a night of snow.
    const run = 3.9, pitch = 0.5;
    const up = 3.5 + (Math.sin(pitch) * run) / 2, back = z - 0.48 + (Math.cos(pitch) * run) / 2;
    plank("trim", x + side * 0.12, up, back, w + 0.5, 0.16, run, -pitch);
    plank("snow", x + side * 0.12, up + 0.15, back + 0.02, w + 0.54, 0.17, run + 0.05, -pitch);
    plank("cream", x + side * 0.12, 3.47, z - 0.45, w + 0.5, 0.17, 0.07);
    // Snow blown up against the foundation.
    plank("snow", x, -0.07, z - 0.42, w + 0.5, 0.36, 1.2, -0.34);
  }
  // The boiler's chimney.
  const cx = -8.1;
  plank("brick", cx, 5.6, 9.1, 0.86, 2.3, 0.66);
  plank("brick", cx, 6.72, 9.1, 1.0, 0.16, 0.8);
  plank("snow", cx, 6.85, 9.1, 0.96, 0.11, 0.76);
}

// The front door: rails and stiles round four fielded panels, painted the
// green of the porch, with a brass knob, a letter plate and a kick plate.
function entrance(scene, plank) {
  const paint = standard(0x35493f, 0.02, 0.5);
  const recess = standard(0x26352d, 0.02, 0.62);
  const brass = standard(0xa07639, 0.72, 0.33);
  const part = (mat, x, y, z, w, h, d, bevel = 0.006) => {
    const m = add(scene, mesh(softBox(w, h, d, bevel), mat), x, y, z);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  plank("ink", 0, 1.565, 5.89, 1.46, 2.37, 0.16);
  part(recess, 0, 1.575, 5.79, 1.28, 2.26, 0.06, 0.003);
  for (const [x, w] of [[-0.565, 0.15], [0, 0.13], [0.565, 0.15]]) part(paint, x, 1.575, 5.745, w, 2.26, 0.06);
  for (const [y, h] of [[0.575, 0.26], [1.565, 0.17], [2.635, 0.14]])
    for (const side of sides) part(paint, side * 0.2775, y, 5.745, 0.425, h, 0.06);
  for (const x of [-0.2775, 0.2775])
    for (const [y, h] of [[1.0925, 0.775], [2.1075, 0.915]]) {
      // Moulding, then the raised field with its wide sloping margin.
      part(paint, x, y, 5.758, 0.412, h - 0.012, 0.024, 0.008);
      part(paint, x, y, 5.742, 0.32, h - 0.105, 0.03, 0.013);
    }
  for (const side of sides) plank("trim", side * 0.725, 1.57, 5.735, 2.43, 0.14, 0.23, 0, 0, PI / 2);
  plank("trim", 0, 2.78, 5.735, 1.68, 0.14, 0.23);
  // Knob on its rose, turned on the lathe, over a keyhole plate.
  part(brass, -0.56, 1.36, 5.712, 0.062, 0.24, 0.008, 0.003);
  const knob = add(scene, mesh(lathe([[0, 0], [0.028, 0], [0.026, 0.006], [0.011, 0.012], [0.01, 0.03], [0.022, 0.036], [0.031, 0.048], [0.031, 0.058], [0.022, 0.068], [0, 0.072]], 32), brass), -0.56, 1.415, 5.708);
  knob.rotation.x = -PI / 2;
  knob.castShadow = true;
  part(standard(0x1b1712, 0, 0.9), -0.56, 1.3, 5.707, 0.008, 0.024, 0.004, 0.001);
  part(brass, 0, 1.565, 5.712, 0.27, 0.07, 0.008, 0.003);
  part(brass, 0, 1.565, 5.706, 0.21, 0.034, 0.008, 0.003);
  part(brass, 0, 0.56, 5.712, 1.17, 0.145, 0.008, 0.002);
}

function facade(scene, plank) {
  // Foundation, clapboards and two slopes of the gable.
  plank("rail", 0, 0.2, 6.15, 10.55, 0.55, 0.42);
  clapboards(plank, 0, 6, 42, (y) => 10.36 - Math.max(0, y - 4.45) * 3.65);
  for (const side of sides) {
    plank("trim", side * 2.69, 5.89, 6.7, 6.28, 0.2, 2.6, 0, 0, -side * 0.5);
    plank("snow", side * 2.69, 6.05, 6.7, 6.34, 0.16, 2.62, 0, 0, -side * 0.5);
    plank("cream", side * 2.7, 5.74, 5.32, 6.28, 0.19, 0.17, 0, 0, -side * 0.5);
    plank("white", side * 5.13, 2.4, 5.936, 4.05, 0.18, 0.12, 0, 0, PI / 2);
    for (const x of [side * 2.03, side * 3.93]) sash(plank, x, 6);
  }
  entrance(scene, plank);
  const keyplate = standard(0xa07639, 0.64, 0.35);
  const pass = canvasMap(
    310,
    368,
    (ctx, w, h) => {
      ctx.fillStyle = "#eddfbe";
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = "center";
      ctx.strokeStyle = "#7d3b2d";
      ctx.lineWidth = 3;
      ctx.strokeRect(11, 11, w - 22, h - 22);
      ctx.fillStyle = "#903a25";
      ctx.font = "bold 29px Georgia";
      ctx.fillText("LAST DAY", w / 2, 59);
      ctx.fillStyle = "#40372e";
      ctx.font = "bold 21px Georgia";
      ctx.fillText("PINE HOLLOW", w / 2, 98);
      ctx.font = "19px Georgia";
      ctx.fillText("February 14th, 1957", w / 2, 128);
      ctx.fillRect(49, 149, w - 98, 2);
      ctx.font = "bold 23px Georgia";
      ctx.fillText("Farewell supper", w / 2, 190);
      ctx.font = "19px Georgia";
      ctx.fillText("All classes welcome", w / 2, 222);
      ctx.font = "25px Ink, Georgia";
      ctx.fillText("Thank you for", w / 2, 281);
      ctx.fillText("sixty-three good years.", w / 2, 316);
      paperTooth(ctx, w, h, 1947, 0.24);
    },
    1.6,
  );
  const notice = add(scene, mesh(new T.PlaneGeometry(0.334, 0.396), printed(pass)), 0.2775, 2.13, 5.722);
  notice.rotation.y = PI;
  notice.rotation.z = -0.053;
  notice.receiveShadow = true;
  add(scene, mesh(new T.SphereGeometry(0.009, 10, 7), keyplate), 0.2775, 2.308, 5.717);
  // Enamel school sign. Carry the same year notation as the box labels.
  const sign = canvasMap(
    770,
    154,
    (ctx, w, h) => {
      ctx.fillStyle = "#183930";
      ctx.fillRect(0, 0, w, h);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#d6ae6e";
      ctx.strokeRect(9, 9, w - 18, h - 18);
      ctx.fillStyle = "#ffe6b4";
      ctx.textAlign = "center";
      ctx.font = "bold 58px Georgia";
      ctx.fillText("DISTRICT NO. 4", w / 2, 80);
      ctx.font = "bold 23px Georgia";
      ctx.fillText("P I N E    H O L L O W      •        M D C C C X C I V", w / 2, 123);
      paperTooth(ctx, w, h, 99, 0.25);
    },
    1.6,
  );
  // On two iron brackets, clear of the snow on the porch roof.
  for (const side of sides) plank("iron", side * 1.05, 3.66, 2.9, 0.035, 0.5, 0.1);
  plank("green", 0, 3.79, 2.81, 2.82, 0.58, 0.07);
  const plate = add(scene, mesh(new T.PlaneGeometry(2.78, 0.554), printed(sign, 0.35)), 0, 3.79, 2.772);
  plate.rotation.y = PI;
  plate.receiveShadow = true;
  // The open belfry and its weathered copper cap.
  plank("white", 0, 7.47, 6.36, 1.2, 0.66, 1.23);
  for (const side of sides)
    for (const fr of sides) plank("white", side * 0.52, 8.27, 6.36 + fr * 0.52, 1.24, 0.115, 0.115, 0, 0, PI / 2);
  for (const y of [7.825, 8.875]) plank("green", 0, y, 6.36, 1.46, 0.12, 1.46);
  const bell = add(
    scene,
    mesh(
      lathe([
        [0.34, 0],
        [0.35, 0.056],
        [0.26, 0.118],
        [0.19, 0.42],
        [0.16, 0.49],
        [0.09, 0.53],
        [0.04, 0.66],
      ]),
      keyplate,
    ),
    0,
    8.15,
    6.36,
  );
  bell.castShadow = true;
  for (const [y, c] of [
    [9.42, 0x354b40],
    [9.48, 0xf7faff],
  ]) {
    const cone = add(scene, mesh(new T.ConeGeometry(1.15, 1.1, 4), standard(c)), 0, y, 6.36);
    cone.rotation.y = PI / 4;
  }
}

function steps(plank) {
  plank("ink", 0, 0.17, 4.497, 4.72, 0.43, 2.605);
  for (let i = 0; i < 14; i++) plank("porch", 0, 0.412, 3.292 + 0.188 * i, 4.87, 0.056, 0.185);
  plank("green", 0, 0.176, 3.187, 4.81, 0.366, 0.083);
  for (let i = 0; i < 2; i++) {
    const y = (i + 1) * 0.146;
    plank("rail", 0, y / 2, 2.675 + i * 0.343, 2.33, y, 0.345);
    plank("porch", 0, y - 0.023, 2.675 + i * 0.343, 2.45, 0.051, 0.36);
    plank("wood", 0, y - 0.026, 2.488 + i * 0.343, 2.45, 0.041, 0.038);
  }
  for (const side of sides) {
    for (const z of [3.328, 5.59]) {
      plank("white", side * 2.212, 1.926, z, 3.02, 0.186, 0.186, 0, 0, PI / 2);
      for (const y of [0.54, 0.64, 3.08, 3.164]) plank("trim", side * 2.212, y, z, 0.255, 0.079, 0.255);
    }
    for (const y of [0.61, 1.3]) {
      plank("white", side * 2.215, y, 4.442, 2.23, 0.093, 0.113, 0, PI / 2);
      plank("white", side * 1.76, y, 3.33, 1.003, 0.093, 0.113);
    }
    for (let i = 0; i < 12; i++) plank("white", side * 2.215, 0.95, 3.447 + i * 0.179, 0.676, 0.056, 0.047, 0, 0, PI / 2);
    for (let i = 0; i < 6; i++) plank("white", side * (1.256 + i * 0.16), 0.95, 3.33, 0.666, 0.056, 0.047, 0, 0, PI / 2);
    plank("trim", side * 1.26, 0.898, 3.33, 0.967, 0.121, 0.121, 0, 0, PI / 2);
    for (const [x, z, w, a] of [
      [side * 1.728, 3.33, 1.13, 0],
      [side * 2.215, 4.455, 2.29, PI / 2],
    ]) {
      plank("green", x, 1.359, z, w, 0.064, 0.167, 0, a);
      plank("snow", x, 1.407, z, w, 0.048, 0.168, 0, a);
    }
    plank("cream", side * 1.88, 2.93, 3.368, 0.86, 0.089, 0.105, 0, 0, -side * 0.8);
  }
  plank("green", 0, 3.27, 3.37, 4.91, 0.217, 0.261);
  plank("rail", 0, 3.57, 4.48, 5.06, 0.186, 3.09, -0.183);
  plank("snow", 0, 3.722, 4.47, 5.144, 0.156, 3.12, -0.183);
}

export function schoolhouse(scene) {
  const { plank, m, finish } = timber(scene);
  fence(plank);
  facade(scene, plank);
  wings(plank);
  steps(plank);
  finish();
  return m;
}
