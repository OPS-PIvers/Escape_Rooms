// What came through the snow before you did. Mr Olsen drove in at the gate
// from the hill road, the pony between the runners' tracks. He unhitched her
// by the porch and led her round and out again, walking at her head.
import * as T from "../../vendor/three.module.min.js";
import { seeded } from "../kit/craft.js";

const { smoothstep } = T.MathUtils;

// The middle of the sleigh's way in: z for each x, here and in the shader.
export const lane = (x) => 0.023 - (0.103 * x) / (1 + 0.028 * x * x) - 1.9 * smoothstep(-x, 1.5, 8);
export const LANE = `
float lane(float x) { return .023 - .103 * x / (1. + .028 * x * x) - 1.9 * smoothstep(1.5, 8., -x); }`;

// Your own way from the porch steps to the sleigh: how far out each step comes
// down, and where. `boot` in winter.js draws the same ones.
export const step = (n) => 0.42 * n + (n > 0 ? 0.28 : n ? -0.02 : 0.14);
const yours = [-2, -1, 0, 1, 2, 3, 4, 5].map((n) => {
  const z = step(n);
  return [-0.67 + 0.51 * Math.min(1, z / 2.1) - 0.58 * Math.exp(-((z + 0.13) ** 2) / 0.6) + (n % 2 ? 0.14 : -0.14), z];
});

// Every print of hers and of his boots: where it is, which way it points (the
// angle from east round to south) and what made it, 1 a hoof and 2 a boot,
// less than nothing for a left one.
let walk = [];
const rand = seeded(1957);
const jog = (by) => (rand() - 0.5) * 2 * by;
function pony(way, long) {
  // Left and right in turn, each hind foot comes down in the fore foot's own
  // print or a little short of it.
  const stride = 1.18;
  for (let i = 0; i * stride < 2 * long; i++) {
    const side = i % 2 ? 1 : -1, fore = (i * stride) / 2 + jog(0.04);
    for (const [back, out] of [[0, 0.088], [0.11 + jog(0.13), 0.08 + jog(0.02)]]) {
      const at = fore - back;
      if (at < 0 || at > long) continue;
      const [x, z, turn] = way(at);
      const off = side * out + jog(0.012);
      walk.push([x - Math.sin(turn) * off, z + Math.cos(turn) * off, turn + side * 0.07 + jog(0.08), 1]);
    }
  }
}
function along(points) {
  const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)), false, "centripetal");
  curve.arcLengthDivisions = 400;
  const long = curve.getLength();
  return [(s) => {
    const p = curve.getPointAt(s / long), t = curve.getTangentAt(s / long);
    return [p.x, p.z, Math.atan2(t.z, t.x)];
  }, long];
}
const IN = [-14.6, -12, -10, -8, -6.5, -5, -4, -3, -2, -1, 0, 1, 2.35].map((x) => [x, lane(x)]);
pony(...along(IN));
// She stood a while in the shafts, shifting her feet.
for (const [x, z] of [[2.3, 0.1], [2.37, -0.13], [1.48, 0.12], [1.36, -0.1]])
  walk.push([x + jog(0.03), z - 0.16 + jog(0.02), jog(0.35), 1]);
const [out, far] = along([[2.45, -0.25], [3.2, -0.62], [3.5, -1.4], [3.05, -2.2], [1.9, -2.62], [0.4, -2.5], [-1.4, -2.1], [-3.2, -1.72], [-5.2, -1.42], [-6.6, -2], [-8.4, -2.36], [-11, -2.5], [-14.6, -2.6]]);
pony(out, far);
for (let i = 0; i * 0.39 < far - 0.5; i++) {
  const [x, z, turn] = out(0.5 + i * 0.39 + jog(0.03));
  const side = i % 2 ? 1 : -1, off = -0.52 + 0.1 * Math.sin(i * 0.31) + side * 0.11 + jog(0.015);
  walk.push([x - Math.sin(turn) * off, z + Math.cos(turn) * off, turn + side * 0.12 + jog(0.06), 2 * side]);
}

// A hoof that came down on another's print has wiped it out, and so have your
// own boots.
const apart = ([x, z], [px, pz]) => Math.hypot(x - px, z - pz);
walk = walk.filter((print, i) => !walk.slice(i + 1).some((later) => apart(print, later) < 0.075) && !yours.some((foot) => apart(print, foot) < 0.21));

// How far a point of the snow's surface has been pressed down, in metres. The
// prints' own outlines are cut in the shader.
export function trodden(x, z) {
  let hollow = 0, rim = 0;
  for (const [px, pz] of walk) {
    const d = (x - px) ** 2 + (z - pz) ** 2;
    if (d > 0.05) continue;
    hollow = Math.max(hollow, 0.046 * Math.exp(-d / 0.0032));
    rim = Math.max(rim, 0.008 * Math.exp(-d / 0.012));
  }
  return rim - hollow;
}

// The shader looks up the few prints near it in a map of the yard's cells.
const CELL = 0.125, WEST = -15, NORTH = -4, ACROSS = 152, DOWN = 44, DEEP = 3;
export function walked() {
  const data = new Float32Array(4 * ACROSS * DOWN * DEEP);
  for (let j = 0; j < DOWN; j++)
    for (let i = 0; i < ACROSS; i++) {
      const x = WEST + i * CELL, z = NORTH + j * CELL;
      const near = walk
        .map((print) => [Math.hypot(Math.max(x - print[0], 0, print[0] - x - CELL), Math.max(z - print[1], 0, print[1] - z - CELL)), print])
        .filter(([off, print]) => off < (Math.abs(print[3]) > 1 ? 0.18 : 0.16))
        .sort((a, b) => a[0] - b[0])
        .slice(0, DEEP)
        .map(([, print]) => print);
      // The oldest first.
      walk.filter((print) => near.includes(print)).forEach((print, k) => data.set(print, 4 * (i + ACROSS * (j + DOWN * k))));
    }
  const map = new T.DataTexture(data, ACROSS, DOWN * DEEP, T.RGBAFormat, T.FloatType);
  map.needsUpdate = true;
  return map;
}

// How deep a hoof or a boot has gone in, as `boot` in winter.js counts it. It
// needs `sole` from there.
export const HOOFS = `
uniform highp sampler2D walked;
float trail(vec2 p, float soft) {
  vec2 cell = floor((p - vec2(${WEST.toFixed(1)}, ${NORTH.toFixed(1)})) / ${CELL});
  if (cell.x < 0. || cell.y < 0. || cell.x >= ${ACROSS}. || cell.y >= ${DOWN}.) return 0.;
  float deep = 0., heaped = 0.;
  for (int k = 0; k < ${DEEP}; k++) {
    vec4 print = texelFetch(walked, ivec2(cell) + ivec2(0, ${DOWN} * k), 0);
    if (print.w == 0.) break;
    vec2 d = p - print.xy, to = vec2(cos(print.z), sin(print.z));
    vec2 q = vec2(d.y * to.x - d.x * to.y, dot(d, to));
    if (abs(print.w) > 1.5) {
      q.x *= -sign(print.w);
      float into = sole(q, soft);
      deep = max(deep, into);
      heaped = max(heaped, -into);
      continue;
    }
    // Round at the toe and flatter at the heel, its wall uneven all round.
    float turn = atan(q.x, q.y), own = print.x * 91.;
    float edge = (length(q / vec2(.053, .06)) - 1.) * .056;
    edge = max(edge, -q.y - .051) + .0035 * sin(3. * turn + own) + .002 * sin(7. * turn - 3. * own);
    float hole = 1. - smoothstep(-.014 - soft * .5, .007 + soft * .5, edge);
    // Snow that came loose lies in lumps on the floor of it.
    float lumps = sin(q.x * 130. + own) * sin(q.y * 104. - 2. * own) + .6 * sin(q.x * 71. - q.y * 190. + 5. * own);
    float bed = hole * (1. + .1 * lumps * (1. - smoothstep(.006, .02, soft)));
    // The toe drags a little on its way out.
    float drag = .42 * exp(-q.x * q.x / .0008) * smoothstep(.04, .062, q.y) * (1. - smoothstep(.075, .15, q.y));
    // The newer print breaks into the older.
    float over = 1. - smoothstep(.006, .024, edge);
    deep = max(deep * (1. - over), 1.2 * max(bed, drag));
    heaped = max(heaped * (1. - over), .24 * exp(-pow((edge - .02) / .015, 2.)) * (1. - hole) * (1. + .6 * sin(5. * turn + 7. * own)));
  }
  // Lost with the runners' tracks in the snow that has blown over the field.
  return (deep - heaped * (1. - min(1., deep))) * (1. - smoothstep(9., 14.2, -p.x));
}
float pit(vec2 p, float soft) { return boot(p, soft) + trail(p, soft); }`;
