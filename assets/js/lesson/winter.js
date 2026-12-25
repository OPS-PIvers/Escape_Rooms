// The thaw is still months away. A low sun over the east field, two belts
// of spruce, a crust of wind-packed snow and tracks from the hill road.
import * as T from "../../vendor/three.module.min.js";
import { add, mesh, printed, seeded, canvasMap, tau, getAnisotropy } from "../kit/craft.js";
import { asset } from "../archiveModel.js";
import { CRUST, frameSun, LANTERN, lights, SUN, softened } from "./outdoors.js";
import { HOOFS, LANE, lane, step, trodden, walked } from "./tracks.js";

const { smoothstep, lerp } = T.MathUtils;

export const SUNLIGHT = new T.Color(1, 0.675, 0.4).multiplyScalar(4.3);
// Where shadows fall on level snow, and how long they are for each metre of
// height.
const AWAY = Math.hypot(SUN.x, SUN.z);
const FALL = { x: -SUN.x / AWAY, z: -SUN.z / AWAY, length: AWAY / SUN.y };

// How much sun reaches a point of snow past the shadow map: every tree lays
// its own outline across the ground, softer towards the tip.
function sunlit(trees, x, z) {
  let light = 1;
  for (const { x: tx, z: tz, h, wide, kind } of trees) {
    const dx = x - tx, dz = z - tz;
    const along = (dx * FALL.x + dz * FALL.z) / (FALL.length * h);
    if (along < -0.01 || along > 1) continue;
    const across = Math.abs(dx * FALL.z - dz * FALL.x) / h;
    if (across > 0.36) continue;
    // Bare trunk, then the tiers of branches narrowing to the leader.
    const tier = Math.sin(along * (kind ? 41 : 67) + tx) * (kind ? 0.05 : 0.022);
    const half = along < 0.13 ? 0.018 : wide * ((kind ? 0.27 : 0.31) * (1 - along) ** 0.9 + tier * (1 - along));
    const soft = 0.012 + 0.05 * along;
    light *= 1 - smoothstep(half - across, -soft, soft) * (1 - 0.55 * along);
  }
  return light;
}

// The same for the nearest few, worked out where it is seen: their edges
// would show the ground's own triangles.
const NEAREST = 5;
const OUTLINES = `
  uniform vec4 nearest[${NEAREST}];
  uniform float needled[${NEAREST}];
  float outlined(vec2 p) {
    const vec2 fall = vec2(${FALL.x.toFixed(5)}, ${FALL.z.toFixed(5)});
    float light = 1.;
    for (int i = 0; i < ${NEAREST}; i++) {
      vec4 tree = nearest[i];
      vec2 d = p - tree.xy;
      float along = dot(d, fall) / (${FALL.length.toFixed(5)} * tree.z), across = abs(d.x * fall.y - d.y * fall.x) / tree.z;
      if (along < -.01 || along > 1. || across > .42) continue;
      float pine = needled[i];
      float tier = sin(along * mix(67., 41., pine) + tree.x) * mix(.022, .05, pine);
      float whole = tree.w * (mix(.31, .27, pine) * pow(max(0., 1. - along), .9) + tier * (1. - along));
      float half_ = mix(.018, whole, smoothstep(.115, .145, along)), soft = .012 + .05 * along;
      light *= 1. - smoothstep(-soft, soft, half_ - across) * (1. - .55 * along);
    }
    return light;
  }`;

// Ridges a hand apart, square to the wind, steep on their lee side. They come
// and go in patches, and nobody's boots have left any near the sleigh.
const RIPPLES = `
  float ripple(vec2 p) {
    vec2 w = vec2(dot(p, vec2(.8, .6)), dot(p, vec2(-.6, .8)));
    float patchy = .5 + .3 * sin(p.x * .71 + 1.7 * sin(p.y * .37 + 1.)) + .3 * sin(p.y * .93 - 1.3 * sin(p.x * .53));
    float away = smoothstep(2.4, 4.6, max(abs(p.x), abs(p.y)));
    float bend = 3.1 * sin(w.y * .83 + .9 * sin(w.y * .31 + w.x * .4)) + 1.9 * sin(w.y * 2.3 + w.x * .9) + .9 * sin(w.y * 5.7 - w.x * 1.6) + 2.4 * sin(w.x * 1.7 + .6 * w.y);
    float a = w.x * 41. + bend;
    // The crests run a pace or so and die out between their neighbours.
    float fade = smoothstep(-.9, 1.1, sin(w.y * 2.7 + 2.3 * sin(w.x * 2.1) + 1.3 * sin(w.y * 1.1)) + .7 * sin(w.y * 5.3 - w.x * 6.7 + 1.9 * sin(w.x * 1.3)));
    // Each climbs slowly to a sharp edge and drops off steeply behind it.
    return .0052 * smoothstep(.36, 1., patchy) * away * fade * pow(.5 + .5 * sin(a + .55 * cos(a)), 2.6);
  }`;

// Snow heaped round each trunk with a tail down the wind, and the dimmer
// light under its branches.
function drifts(trees, x, z) {
  let y = 0, shade = 1;
  for (const { x: tx, z: tz, h, bank } of trees) {
    const dx = x - tx, dz = z - tz, d = dx * dx + dz * dz;
    if (d > 0.3 * h * h) continue;
    const tail = 1 + 0.55 * Math.max(0, (dx * 0.8 + dz * 0.6) / Math.sqrt(d + 0.01));
    const lump = 1 + 0.16 * Math.sin(5 * Math.atan2(dz, dx) + tx * 3);
    y += (0.07 + 0.026 * h) * Math.exp(-d / (0.0145 * h * h * tail * lump));
    shade *= 1 - 0.62 * Math.exp(-d / (0.05 * h * h));
    if (bank) {
      // The wind has banked snow over the tips of the lowest boughs, on the
      // side toward the yard.
      const far = Math.hypot(tx, tz);
      const out = -(dx * tx + dz * tz) / far, along = (dx * tz - dz * tx) / far;
      const roll = 1 + 0.24 * Math.sin(1.6 * along + tx) + 0.15 * Math.sin(3.7 * along + tz);
      const lie = out - 0.075 * h - 0.12 * Math.sin(1.1 * along + 2 * tx);
      const slope = lie < 0 ? 0.05 : 0.09;
      y += bank * roll * Math.exp(-((lie / (slope * h)) ** 2)) * (1 - smoothstep(Math.abs(along), 0.2 * h, 0.42 * h));
    }
  }
  return [y, shade];
}
// Ripples the wind left, and the slow roll of the fields further out.
const breeze = (x, z) => 0.45 * Math.sin(0.89 * x - 0.47 * z) + 0.2 * Math.cos(x + 1.9 * z) + 0.16 * Math.cos(3 * x - 2 * z);
// They rise to a low crest, so the snow meets the painted woods in a rolling
// line, and fall away behind it.
const rolling = (x, z) => {
  const r = Math.hypot(x, z), a = Math.atan2(x, z);
  const crest = 2.15 + 0.34 * Math.sin(3 * a + 1.1) + 0.2 * Math.sin(7 * a) + 0.09 * Math.sin(17 * a + 2);
  return (
    smoothstep(r, 9, 25) * (0.3 * Math.sin(0.21 * x + 0.4) * Math.cos(0.17 * z) + 0.13 * Math.sin(0.34 * x - 0.27 * z)) +
    crest * smoothstep(r, 23, 40) - 3.4 * smoothstep(r, 41, 53)
  );
};
// The lie of the snow anywhere past the fence.
const lie = (x, z) => {
  const wind = breeze(x, z);
  const bank = Math.exp(-((Math.max(Math.abs(x), Math.abs(z)) - 5.4) ** 2) / 0.84);
  return 0.082 + 0.096 * wind + bank * (0.36 + 0.19 * wind) + rolling(x, z);
};

// The same snow carried on from the edge of the yard, under the trees and
// out to where the painted fields take over.
function country(low, stand, mat) {
  const round = low ? 300 : 480, rows = low ? 40 : 64;
  const from = 8.4, to = 54;
  const spots = [], colours = [], sunny = [], uv = [], index = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= round; i++) {
      const a = (i / round) * tau, s = Math.sin(a), c = Math.cos(a);
      const start = from / Math.max(Math.abs(s), Math.abs(c));
      const r = start * (to / start) ** (j / rows);
      const x = r * s, z = r * c;
      const [heap, dim] = drifts(stand, x, z);
      const shade = (0.965 + 0.095 * breeze(x, z)) * dim;
      spots.push(x, lie(x, z) + heap - (j ? 0 : 0.02), z);
      colours.push(shade, shade, 0.96 * shade);
      sunny.push(sunlit(stand.slice(NEAREST), x, z), 1);
      uv.push(x / 17 + 0.5, 0.5 - z / 17);
      if (j < rows && i < round) {
        const k = j * (round + 1) + i, up = k + round + 1;
        index.push(k, up, k + 1, up, up + 1, k + 1);
      }
    }
  // Snow packed in uneven lumps against the bark of the nearer trees.
  const turns = 36, rings = 9;
  for (const { x: tx, z: tz, h, kind } of stand) {
    if (Math.hypot(tx, tz) > 27) continue;
    const base = spots.length / 3;
    for (let j = 0; j <= rings; j++)
      for (let i = 0; i <= turns; i++) {
        const a = (i / turns) * tau, out = (j / rings) ** 1.4;
        const lump = 0.5 * Math.sin(3 * a + tx) + 0.32 * Math.sin(5 * a + 2 * tz) + 0.2 * Math.sin(11 * a + 5 * tx);
        const reach = h * (0.012 + out * (0.082 + 0.014 * lump));
        const x = tx + reach * Math.sin(a), z = tz + reach * Math.cos(a);
        const [heap, dim] = drifts(stand, x, z);
        const pack = h * (kind ? 0.013 : 0.019) * (1 + 0.3 * lump) * Math.exp(-((out / 0.5) ** 2)) * smoothstep(out, -0.25, 0.18);
        const shade = (0.965 + 0.095 * breeze(x, z)) * dim * (0.72 + 0.28 * smoothstep(out, 0, 0.3));
        spots.push(x, lie(x, z) + heap + pack + 0.012 - 0.05 * smoothstep(out, 0.7, 1), z);
        colours.push(shade, shade, 0.97 * shade);
        sunny.push(sunlit(stand.slice(NEAREST), x, z), 1);
        uv.push(x / 17 + 0.5, 0.5 - z / 17);
        if (j < rings && i < turns) {
          const k = base + j * (turns + 1) + i, up = k + turns + 1;
          index.push(k, up, k + 1, up, up + 1, k + 1);
        }
      }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(spots, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  g.setAttribute("sunny", new T.Float32BufferAttribute(sunny, 2));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const land = mesh(g, mat);
  land.receiveShadow = true;
  return land;
}

// The two runners pressed narrow, flat grooves. `rut` gives how deep one is
// (1 on its floor) and how much of the low sun gets down into it: its own
// north edge shades the floor and lights only the top of the far side.
const RUTS = `${LANE}
float crumb(float t) {
  float i = floor(t), f = t - i;
  return mix(fract(sin(i * 12.9898) * 43758.5453), fract(sin((i + 1.) * 12.9898) * 43758.5453), f * f * (3. - 2. * f));
}
vec2 rut(vec2 p, float soft) {
  float on = smoothstep(.67, .7, -p.x) * (1. - smoothstep(14., 24., -p.x)) * (1. - .75 * smoothstep(.03, .06, soft));
  if (on <= 0.) return vec2(0., 1.);
  float bend = (lane(p.x + .05) - lane(p.x - .05)) / .1, square = inversesqrt(1. + bend * bend);
  float path = (p.y - lane(p.x)) * square, s = path - sign(path) * .318;
  if (abs(s) > .2) return vec2(0., 1.);
  // Broken edges, where the crust gave way in crumbs.
  float edge = (path > 0. ? 311. : 0.) + (s > 0. ? 173. : 0.);
  float ragged = .012 * (crumb(p.x * 11. + edge) - .5) + .008 * (crumb(p.x * 34. + edge) - .5) + .005 * (crumb(p.x * 90. + edge) - .5);
  float a = abs(s) + ragged;
  float cut = 1. - smoothstep(.034 - .4 * soft, .049 + .4 * soft, a);
  float run = ${FALL.length.toFixed(2)} * (${FALL.z.toFixed(3)} - ${FALL.x.toFixed(3)} * bend) * square;
  float shade = -.034 * cut - (.008 - (s + .049 + ragged) / run);
  float sun = mix(1., smoothstep(-.004 - .1 * soft, .003 + .1 * soft, shade), step(-.052, s) * (1. - smoothstep(.05, .056, s)));
  // Snow glows through at a crumbled edge, so it's never a hard white line.
  sun *= 1. - .45 * step(0., s) * exp(-pow((a - .054) / .016, 2.));
  return vec2(cut * on, mix(1., sun, on));
}`;

// Where the runners stand the snow holds them by the sides: how high it is
// heaped there, on the scale of `boot`, and how dark it is close in against
// the wood.
const NESTLED = `
vec2 nestled(vec2 p, float soft) {
  float on = smoothstep(-.72, -.66, p.x) * (1. - smoothstep(.78, 1., p.x));
  if (on <= 0.) return vec2(0.);
  float bend = (lane(p.x + .05) - lane(p.x - .05)) / .1, path = (p.y - lane(p.x)) * inversesqrt(1. + bend * bend);
  float s = abs(path) - .318, off = abs(s);
  if (off > .16) return vec2(0.);
  float edge = (path > 0. ? 311. : 0.) + (s > 0. ? 173. : 0.);
  // The crust broke up as they sank, and lies along them in crumbs.
  float ragged = .014 * (crumb(p.x * 9. + edge) - .5) + .009 * (crumb(p.x * 31. + edge) - .5) + .005 * (crumb(p.x * 83. + edge) - .5);
  float crest = (off - .037 - ragged) / (off < .037 + ragged ? .011 : .019);
  float heap = .5 * exp(-crest * crest) * (.75 + .5 * crumb(p.x * 17. + edge + 5.)) * (1. - .8 * smoothstep(.015, .05, soft));
  return on * vec2(heap, exp(-max(0., off - .0225) / .0095));
}`;

// How deep a boot has gone in at a point of the yard: 1 inside the sole, a
// little below 0 on the rim it pushed up. The line of prints runs from the
// porch steps to the sleigh, left and right in turn, toes to the sleigh. The
// last few step over its tracks and never into them.
const BOOTS = `
float sole(vec2 q, float soft) {
  // A boot's outline is nearly straight along the outer side, and drawn in
  // only a little under the arch.
  float along = clamp((q.y + .1) / .16, 0., 1.);
  float edge = length(vec2(q.x - mix(-.002, .003, along) + .005 * exp(-pow((q.y + .035) / .035, 2.)), q.y - mix(-.1, .06, along))) - mix(.041, .051, along * along) - .024 * smoothstep(.06, .13, q.y) + .005 * exp(-pow((q.y + .035) / .035, 2.));
  float into = 1. - smoothstep(-.006 - soft * .5, .005 + soft * .5, edge);
  // The heel stands out from the sole, and has gone in deeper.
  into *= 1. + .16 * (1. - smoothstep(-.062, -.05, q.y)) - .22 * exp(-pow((q.y + .046) / .009, 2.)) * (1. - smoothstep(.008, .03, soft));
  float lugs = .075 * sin(q.y * 210.) * into * (1. - smoothstep(.006, .016, soft));
  float rim = exp(-pow((edge - .017) / .012, 2.)) * (1. - into);
  return into + lugs - .3 * rim;
}
float boot(vec2 p, float soft) {
  if (p.y > 2.75 || p.y < -1.2) return 0.;
  float deep = 0.;
  for (int k = 0; k < 3; k++) {
    float stride = floor((p.y - .28) / .42) + float(k), z = stride * .42 + (stride > .5 ? .28 : stride < -.5 ? -.02 : .14);
    if (stride < -2. || stride > 5.) continue;
    float odd = mod(stride, 2.) < .5 ? -1. : 1.;
    float way = min(1., z / 2.1) * .51 - .58 * exp(-(z + .13) * (z + .13) / .6);
    float lean = (z < 2.1 ? .243 : 0.) + .58 * 2. * (z + .13) / .6 * exp(-(z + .13) * (z + .13) / .6);
    vec2 q = p - vec2(-.67 + way + .14 * odd, z);
    // Turned along the walk, toes a little out.
    float a = lean + .13 * odd;
    q = vec2(q.x * cos(a) - q.y * sin(a), -(q.x * sin(a) + q.y * cos(a)));
    q.x *= -odd;
    deep += sole(q, soft);
  }
  return deep;
}`;

export async function winter(scene, low, light) {
  const loader = new T.TextureLoader();
  const [dawn, pine] = await Promise.all(
    ["morning.jpg", "spruce.webp"].map((name) => loader.loadAsync(asset("assets/lesson/" + name))),
  );
  // Wrap the landscape once around the horizon. Extend the cold part of
  // the sky round the north side, so there's only one sunrise. Drawn as large
  // as the picture itself, or the woods along the horizon go soft.
  const sharp = low ? 1 : 2;
  const sky = canvasMap(
    2048 * sharp,
    1024 * sharp,
    (ctx) => {
      const w = 2048, h = 1024;
      ctx.scale(sharp, sharp);
      ctx.imageSmoothingQuality = "high";
      const field = dawn.image,
        fw = field.width,
        fh = field.height;
      const y = 278,
        tall = 354;
      const gradient = ctx.createLinearGradient(0, 0, 0, h);
      for (const [stop, tint] of [
        [0, "#5677a6"],
        [0.2715, "#91acd2"],
        [0.5, "#f0c7be"],
        [0.6, "#b9c6df"],
        [1, "#afbfdb"],
      ])
        gradient.addColorStop(stop, tint);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
      // Lay the part of the picture between `from` and `to` along the horizon,
      // back to front if they run backwards. Either end can melt into what
      // lies there already. It can be laid for its sky alone, as far down
      // as `sky`, or for what is darker in it than what lies there: its trees,
      // whole, with no edge.
      // `dim` shades it toward its far end, to match what it meets there.
      const lay = (from, to, at, length, { into = 0, out = 0, sky = 0, trees = false, dim = 0 } = {}) => {
        const sheet = () => {
          const canvas = document.createElement("canvas");
          Object.assign(canvas, { width: length * sharp, height: tall * sharp });
          return [canvas, canvas.getContext("2d")];
        };
        const [piece, p] = sheet();
        p.imageSmoothingQuality = "high";
        p.setTransform(from > to ? -sharp : sharp, 0, 0, sharp, from > to ? piece.width : 0, 0);
        p.drawImage(field, Math.min(from, to) * fw, 0, Math.abs(to - from) * fw, fh, 0, 0, length, tall);
        p.setTransform(sharp, 0, 0, sharp, 0, 0);
        if (dim) {
          const [shade, q] = sheet();
          const down = q.createLinearGradient(0, 0, 0, shade.height), along = q.createLinearGradient((length - out - dim) * sharp, 0, (length - out) * sharp, 0);
          for (const [stop, tint] of [[0.3, "#dcedff"], [0.44, "#d6ebff"], [0.5, "#c7def7"], [0.56, "#a8c9de"], [0.63, "#adc7d9"], [0.66, "#cce6f0"], [0.69, "#f0faff"]]) down.addColorStop(stop, tint);
          for (let i = 0; i <= 8; i++) along.addColorStop(i / 8, `rgba(0,0,0,${smoothstep(i / 8, 0, 1)})`);
          for (const [how, fill] of [["source-over", down], ["destination-in", along]]) {
            q.globalCompositeOperation = how;
            q.fillStyle = fill;
            q.fillRect(0, 0, shade.width, shade.height);
          }
          p.globalCompositeOperation = "multiply";
          p.drawImage(shade, 0, 0, length, tall);
        }
        if (into || out || sky || trees) {
          // How much of it shows at each pixel, shaken by a hair: a canvas
          // keeps whole numbers only, and evenly rounded they'd show as streaks.
          const [veil, v] = sheet(), wide = veil.width, high = veil.height;
          const mask = v.createImageData(wide, high);
          const across = Array.from({ length: wide }, (_, i) => {
            const x = (i + 0.5) / sharp;
            return (into ? smoothstep(x, 0, into) : 1) * (out ? smoothstep(length - x, 0, out) : 1);
          });
          let shake = 1;
          for (let j = 0, k = 3; j < high; j++) {
            const deep = (j + 0.5) / high, down = 255 * (sky ? 1 - smoothstep(deep, sky - 0.1, sky) : trees ? smoothstep(deep, 0.42, 0.465) : 1);
            for (let i = 0; i < wide; i++, k += 4) {
              shake = (shake * 16807) % 2147483647;
              mask.data[k] = across[i] * down + (5 * shake) / 2147483647 - 2.5;
            }
          }
          v.putImageData(mask, 0, 0);
          p.globalCompositeOperation = "destination-in";
          p.drawImage(veil, 0, 0, length, tall);
        }
        ctx.globalCompositeOperation = trees ? "darken" : "source-over";
        for (const x of [at, at - w]) if (x + length > 0) ctx.drawImage(piece, x, y, length, tall);
        ctx.globalCompositeOperation = "source-over";
      };
      const start = 71, scale = 1020;
      lay(0, 1, start, scale);
      // On past the farm, the same woods come back the other way. They turn
      // again behind the school, and once more short of the farm, so that
      // there is one farm and one sunrise.
      const meet = 0.415, over = 70, west = 1041, east = w + start - 476;
      const near = 0.885, far = meet + (w + start - east) / scale, back = (near + far - (east - west) / scale) / 2;
      const middle = Math.round(west + (near - back) * scale);
      lay(near, back, west, middle - west, { into: 50 });
      lay(back, far, middle, east - middle);
      // The sky over that turn has no cloud in it, so none is seen twice.
      lay(0.96, 0.96 - 260 / scale, middle - 130, 260, { into: 100, out: 100, sky: 0.36 });
      // They meet the picture's other edge tall tree to tall tree, and one
      // sky melts into the other behind them.
      lay(far, meet - over / scale, east, w + start - east + over, { out: over, dim: 260 });
      lay(0, over / scale, start, over, { trees: true });
      lay(26 / scale, 0, w + start - 26, 26, { into: 18, trees: true });
      // At both its edges the picture's clouds run on into theirs.
      lay(267 / scale, 0, w + start - 267, 267, { into: 225, sky: 0.4 });
      lay(0, over / scale, start, over, { sky: 0.4 });
      lay(1, 1 - 240 / scale, start + scale, 240, { out: 220, sky: 0.55 });
      lay(1 - 50 / scale, 1, west, 50, { sky: 0.55 });
      // The back seam is behind the school, high above the tree line.
      const blend = ctx.createLinearGradient(0, y, 0, y + 72);
      blend.addColorStop(0, "#91acd2");
      blend.addColorStop(1, "#91acd200");
      ctx.fillStyle = blend;
      ctx.fillRect(0, y, w, 72);
      ctx.fillStyle = "#b9c6df";
      ctx.fillRect(0, y + tall, w, h - y - tall);
    },
    1,
  );
  sky.mapping = T.EquirectangularReflectionMapping;
  scene.background = scene.environment = sky;
  scene.fog = new T.FogExp2(0xd6c7cf, 0.029);
  dawn.dispose();
  const sunlight = new T.DirectionalLight(SUNLIGHT, 1);
  sunlight.position.copy(SUN).multiplyScalar(40);
  sunlight.castShadow = true;
  const shadow = sunlight.shadow;
  // Fitted to the school front and the fenced yard, seen from the sun.
  shadow.mapSize.set(low ? 2048 : 4096, low ? 1024 : 2048);
  frameSun(shadow.camera);
  shadow.bias = low ? -0.00012 : -0.00004;
  shadow.normalBias = low ? 0.012 : 0.004;
  scene.add(sunlight);

  const rand = seeded(19570215);
  pine.colorSpace = T.SRGBColorSpace;
  pine.anisotropy = getAnisotropy();
  const trunk = new T.MeshBasicMaterial({ map: pine, transparent: true, depthWrite: false, side: T.DoubleSide });
  // The pictures were taken under an even sky, so the sun is put on here.
  trunk.onBeforeCompile = (shader) => {
    shader.uniforms.sunrise = { value: sunlight.position.clone().normalize() };
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vStands;\nvoid main() {")
      .replace("#include <project_vertex>", "#include <project_vertex>\n  vStands = (modelMatrix * vec4(transformed, 1.)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform vec3 sunrise;\nvarying vec3 vStands;\nfloat lum(vec3 c) { return dot(c, vec3(.3, .59, .11)); }\nvoid main() {")
      .replace(
        "#include <alphatest_fragment>",
        `// Needles and bare twigs thin out to nothing, as they do in the picture.
        diffuseColor.a = smoothstep(.26, .7, diffuseColor.a);
        if (diffuseColor.a < .01) discard;
        // Close by, bring back the edge that enlarging the picture softens.
        vec2 texel = 1.15 / vec2(textureSize(map, 0));
        vec3 soft = texture2D(map, vMapUv + vec2(texel.x, 0.)).rgb + texture2D(map, vMapUv - vec2(texel.x, 0.)).rgb + texture2D(map, vMapUv + vec2(0., texel.y)).rgb + texture2D(map, vMapUv - vec2(0., texel.y)).rgb;
        float enlarged = 1. - smoothstep(.4, 1.2, length(fwidth(vMapUv) / texel));
        diffuseColor.rgb = max(diffuseColor.rgb + (sampledDiffuseColor.rgb - .25 * soft) * enlarged * 1.1, 0.);
        // The bark's blue lights are too blue once they are this close.
        diffuseColor.gb = min(diffuseColor.gb, diffuseColor.r * vec2(1.3, 1.5) + .012);
        // Each stands as a cone in the low sun: gold where it faces it, blue
        // sky light everywhere else, and every bough shades the next.
        vec3 away = normalize(vStands - cameraPosition);
        vec3 across = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        float turned = dFdx(vMapUv.x) < 0. ? -1. : 1.;
        float round = clamp((fract(vMapUv.x * 2.) - .5) / (.46 * (1.04 - vMapUv.y)), -1., 1.) * turned;
        vec3 leans = normalize(vec3(round, .4, sqrt(1.001 - round * round)));
        float faces = max(0., dot(leans, vec3(dot(sunrise, across), sunrise.y, -dot(sunrise, away))));
        vec2 toSun = normalize(vec2(dot(sunrise - away, across) * turned, .34));
        vec4 near = texture2D(map, vMapUv + toSun * vec2(.007, .0105)), next = texture2D(map, vMapUv + toSun * vec2(.015, .0225));
        float rim = 1. - .5 * (near.a + next.a);
        float pale = lum(diffuseColor.rgb);
        float open = smoothstep(-.12, .3, pale - .5 * (lum(near.rgb) * near.a + lum(next.rgb) * next.a));
        float against = pow(max(0., dot(normalize(away.xz), normalize(sunrise.xz))), 5.);
        diffuseColor.rgb *= vec3(.27, .34, .49) + vec3(.92, .6, .3) * faces * mix(.3, 1.25, open);
        diffuseColor.rgb += against * rim * vec3(1., .5, .24) * (.1 + .75 * pale);`,
      )
      // Dark against the snow, they keep more of themselves in the haze.
      .replace("#include <fog_fragment>", T.ShaderChunk.fog_fragment.replace("fogColor, fogFactor", "fogColor, .6 * fogFactor"));
  };
  // Two pictures, each also the other way round. Every tree is grown from one
  // of them in its own way: its tiers spread and bunched, fuller here and
  // thinner there, so that no two on the skyline match.
  const grown = (n, way) => {
    const kind = n % 2, turned = n > 1;
    const geo = new T.PlaneGeometry(0.75, 1, 6, 30);
    const { uv, position } = geo.attributes;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i), v = uv.getY(i), x = position.getX(i);
      uv.setX(i, ((turned ? 1 - u : u) + kind) * 0.5);
      uv.setY(i, v + (0.026 * Math.sin(2 * Math.PI * v + way) + 0.011 * Math.sin(13 * v + 2.3 * way)) * Math.sin(Math.PI * v));
      const side = x < 0 ? 1.1 : -0.7;
      position.setX(i, x * (1 + (0.1 * Math.sin(5.2 * v + 1.7 * way) + 0.1 * Math.sin(17 * v + 2.9 * way + side)) * Math.sin(Math.PI * v)) + 0.02 * Math.sin(way) * v * v);
      position.setZ(i, Math.cos(x * 6) * 0.036);
    }
    // The first picture's trunk stands a little right of its middle.
    return geo.translate((kind ? -0.002 : -0.017) * (turned ? -1 : 1), 0, 0);
  };
  const unseen = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const outline = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: pine, alphaTest: 0.45, side: T.DoubleSide });
  const trees = [], stand = [];
  const plant = (n, x, y, z, h, wide, bank, near) => {
    const shape = grown(n, 2.4 * trees.length);
    const t = add(scene, mesh(shape, trunk), x, y, z);
    t.scale.set(h * wide, h, h);
    t.rotation.y = Math.atan2(-x, -z);
    trees.push(t);
    if (near) {
      // Its shadow is cast by another copy that always faces the sun.
      const cast = add(scene, mesh(shape, unseen), x, y, z);
      cast.scale.copy(t.scale);
      cast.rotation.y = Math.atan2(SUN.x, SUN.z);
      cast.customDepthMaterial = outline;
      cast.castShadow = true;
      cast.userData.tree = [x, z, h];
    }
    stand.push({ x, z, h, wide, kind: n % 2, bank, n });
  };
  // The nearest five stand to their lowest boughs in the snow, and far enough
  // off that their picture is never drawn larger than it is.
  for (const [x, z, h, n] of [
    [-10.2, -6.6, 7.6, 0],
    [-12.2, 1.8, 9, 1],
    [7.6, -10, 8, 2],
    [11.3, -6.2, 8.2, 3],
    [12.6, 2.8, 9.4, 0],
  ])
    plant(n, x, (n % 2 ? 0.427 : 0.4) * h, z, h, 1, n % 2 ? 0 : 0.034 * h, true);
  // From wherever you may stand, none of the rest is lined up behind
  // one of these: the two would look like a single odd tree. Nor does one of
  // the same kind stand just beside it, where they'd be seen to be twins.
  const front = stand.slice();
  const crowded = (x, z, h, n) => front.some((o) => [[0, 0], [-4, -4], [4, -4], [-4, 3], [4, 3]].some(([ex, ez]) => {
    const far = Math.hypot(x - ex, z - ez), near = Math.hypot(o.x - ex, o.z - ez);
    const turn = Math.abs(((Math.atan2(x - ex, z - ez) - Math.atan2(o.x - ex, o.z - ez) + 3 * Math.PI) % tau) - Math.PI);
    return far > near && turn < (o.kind === n % 2 ? 0.6 : 0.23) * (h / far + o.h / near);
  }));
  // Arrange the rest in broken clusters, leaving a gap to see the open fields.
  for (let row = 0; row < 3; row++)
    for (let j = 0; j < 24 + 12 * row; j++) {
      const a = ((j + rand() * 0.82) * tau) / (24 + 12 * row) - Math.PI;
      if (a > -0.96 && a < 0.22) continue;
      const r = 9.6 + 9 * row + rand() * 7;
      const x = r * Math.sin(a), z = -r * Math.cos(a);
      const walk = Math.hypot(Math.max(0, Math.abs(x) - 4.76), Math.max(0, Math.abs(z) - 5));
      const h = Math.min(lerp(4, 11, rand()) * (row === 2 ? 1.2 : 1), walk / 0.72);
      const wide = 0.82 + rand() * 0.4;
      const first = Math.floor(rand() * 4);
      // None growing through the school.
      if (r * Math.sin(a) > -15 && r * Math.sin(a) < 15 && -r * Math.cos(a) > 4.4 && -r * Math.cos(a) < 12) continue;
      // Two of a kind never stand one behind the other, like a double image.
      const n = [0, 1, 2, 3].map((k) => (first + k) % 4).find((n) => stand.every((o) => {
        const turn = Math.abs(((a - Math.atan2(o.x, -o.z) + 3 * Math.PI) % tau) - Math.PI);
        return o.kind !== n % 2 || turn > (o.n === n ? 0.85 : 0.3) * (h / r + o.h / Math.hypot(o.x, o.z));
      }));
      // The spruce stands to its boughs in the snow, the pine to its trunk.
      if (n !== undefined && !crowded(x, z, h, n)) plant(n, x, (n % 2 ? 0.43 : 0.412) * h + rolling(x, z), z, h, wide, 0, row === 0);
    }

  // Wind ridges, footprints and the twin grooves of the runners are
  // sculpted into a single surface. The low sun catches their edges.
  const snow = canvasMap(
    512,
    512,
    (ctx, w, h) => {
      const img = ctx.createImageData(w, h),
        data = img.data;
      const grain = seeded(43);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = (x + y * w) * 4;
          const c =
            244 +
            10 * (grain() - 0.5) +
            1.6 * Math.cos(((x + 14 * Math.sin((y * tau) / 512) + 5 * Math.sin((y * tau) / 128)) * tau) / 128) * Math.sin(((y + 9 * Math.sin((x * tau) / 256)) * tau) / 256);
          data[i] = data[i + 1] = data[i + 2] = c;
          data[i + 3] = 255;
        }
      ctx.putImageData(img, 0, 0);
    },
    1,
  );
  snow.wrapS = snow.wrapT = T.RepeatWrapping;
  snow.repeat.set(5, 5);
  const wide = low ? 196 : 300, deep = low ? 236 : 372;
  const ground = new T.PlaneGeometry(17, 17, wide, deep);
  ground.rotateX(-Math.PI / 2);
  // The rows crowd together along the sleigh's two tracks, which are only as
  // wide as its runners.
  const rows = [0], steps = 1700;
  for (let i = 1; i <= steps; i++) rows.push(rows[i - 1] + 1 + 3.6 * Math.exp(-(((Math.abs((i - 0.5) * (17 / steps) - 8.5) - 0.31) / 0.3) ** 2)));
  for (let j = 0, k = 0; j <= deep; j++) {
    const goal = (rows[steps] * j) / deep;
    while (k < steps - 1 && rows[k + 1] < goal) k++;
    const z = ((k + (goal - rows[k]) / (rows[k + 1] - rows[k])) * 17) / steps - 8.5;
    for (let i = 0; i <= wide; i++) {
      // Bent to run along the track.
      const k = j * (wide + 1) + i, x = ground.attributes.position.getX(k);
      const at = z + (lane(x) - 0.023) * (1 - smoothstep(Math.abs(z), 1, 5.2));
      ground.attributes.position.setZ(k, at);
      ground.attributes.uv.setY(k, 0.5 - at / 17);
    }
  }
  const ridge = (a, span) => Math.exp((-a * a) / span);
  const { position } = ground.attributes;
  const colours = [], sunny = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i);
    const r = Math.max(Math.abs(x), Math.abs(z));
    const edge = smoothstep(r, 2.7, 5.4);
    const wind = breeze(x, z);
    let y = 0.018 * wind + 0.025 * edge;
    // Trodden down where the gate opens.
    const gateway = smoothstep(-x, 3.7, 4.7) * (1 - smoothstep(Math.abs(z - lane(x)), 0.62, 1.35));
    const bank = ridge(r - 5.4, 0.84) * (1 - 0.8 * gateway);
    y += bank * (0.36 + 0.19 * wind) + edge * (0.057 + 0.078 * wind);
    // Swept clear under the porch, and heaped against its skirting: lapped
    // up the boards in uneven drifts that thin out toward the steps.
    const side = Math.abs(x);
    if (z > 3.34) y = lerp(Math.min(y, 0.2), y, smoothstep(side, 3.12, 3.6));
    if (r < 5.4) {
      const off = Math.hypot(Math.max(0, side - 3.09), Math.max(0, 3.25 - z));
      if (z < 3.34 || side > 3.09) {
        const run = side > 3.09 ? z * 1.3 + 9 * Math.sign(x) : x * 1.3;
        const lap = 0.16 + 0.055 * Math.sin(run * 1.9 + 0.6) + 0.014 * Math.sin(run * 4.3);
        const clear = z < 3.34 ? smoothstep(side, 1.15, 2.35) : 1;
        y += lap * clear * Math.exp(-off / (0.3 + 0.09 * Math.sin(run * 1.7))) * smoothstep(z, 1.6, 2.6);
        // The two drifts run together round the corner posts.
        const post = Math.hypot((side - 3.22) / 0.62, (z - 3.02) / 0.58);
        y += 0.17 * Math.exp(-post * post);
      }
    }
    if (z < 2.65 && z > -1.5) {
      const stride = [-3, -2, -1, 0, 1, 2, 3, 4, 5].reduce((a, b) => (Math.abs(z - step(b)) < Math.abs(z - step(a)) ? b : a));
      const past = z - step(stride);
      const u = x - (-0.67 + Math.min(1, z / 2.1) * 0.51 + (Math.abs(stride % 2) ? 0.14 : -0.14) - 0.58 * ridge(z + 0.13, 0.6));
      // The hollow; the sole's own outline is cut in the shader below.
      const print = ridge(u, 0.0034) * ridge(past, 0.013);
      // Pushed-up snow round each boot.
      const rim = ridge(u, 0.014) * ridge(past, 0.036);
      y += 0.018 * rim - 0.062 * print;
    }
    y += trodden(x, z);
    const bend = (lane(x + 0.05) - lane(x - 0.05)) / 0.1;
    const path = (z - lane(x)) / Math.hypot(1, bend);
    // Pressed flat as wide as a runner, with the snow it pushed aside lying
    // in a low broken lip along both edges and heaped up where it stopped.
    const beside = Math.abs(Math.abs(path) - 0.318);
    // Under the sleigh the snow still holds its runners by the sides.
    const under = smoothstep(x, -0.71, -0.67) * (1 - smoothstep(x, 0.8, 1.05));
    const trail = (1 - smoothstep(beside, 0.022, 0.05)) * (1 - smoothstep(x, -0.71, -0.67));
    const crumb = 0.62 + 0.3 * Math.sin(9.7 * x + 3 * Math.sign(path)) * Math.sin(4.3 * x) + 0.22 * Math.sin(23 * x + path);
    y -= (0.034 - 0.009 * smoothstep(x, -1.05, -0.72)) * trail;
    y += 0.011 * crumb * ridge(beside - 0.071, 0.0006) * (1 - smoothstep(x, -0.71, -0.67)) + 0.011 * ridge(beside - 0.036, 0.0016) * under + 0.024 * ridge(beside, 0.0045) * ridge(x - 1.09, 0.006);
    // Where the drift meets the boards it sees little of the sky.
    const near = Math.hypot(Math.max(0, side - 3.09), Math.max(0, 3.25 - z));
    const tucked = z > 1.6 ? 0.34 * Math.exp(-near / 0.11) + 0.12 * Math.exp(-near / 0.4) : 0;
    let shade = 0.96 - tucked + 0.095 * wind - 0.03 * trail + Math.min(0, y + 0.034 * trail) * 2.9 - 0.18 * ridge(z - 3, 0.08) * ridge(x, 3);
    if (r > 5.6) {
      const [heap, dim] = drifts(stand, x, z);
      y += heap;
      shade *= dim;
    }
    // Heaped round the foot of each fence post, with a tail down the wind.
    if (r > 4.9 && r < 5.9) {
      const px = 1.74 * Math.round(x / 1.74), pz = 1.74 * Math.round(z / 1.74);
      const [dx, dz] = z < -4.9 ? [x - px, z + 5.35] : [side - 5.22, z - pz];
      const d = Math.hypot(dx, dz), lee = Math.max(0, (dx * 0.8 + dz * 0.6) / (d + 0.02));
      y += (0.05 + 0.016 * Math.sin(5 * px + 3 * pz)) * Math.exp(-((Math.max(0, d - 0.05) / (0.1 + 0.13 * lee)) ** 2));
      shade *= 1 - 0.3 * Math.exp(-Math.max(0, d - 0.06) / 0.06);
    }
    const past = smoothstep(r, 6.9, 8.2);
    sunny.push(past ? sunlit(stand.slice(NEAREST), x, z) : 1, past);
    colours.push(shade, shade, 0.96 * shade);
    position.setY(i, y);
  }
  ground.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  ground.setAttribute("sunny", new T.Float32BufferAttribute(sunny, 2));
  ground.computeVertexNormals();
  const prints = walked();
  const crust = printed(snow, 0.92, { vertexColors: true, bumpMap: snow, bumpScale: 0.021, color: 0xe5eaf7 });
  // Hand over from the shadow map to the trees' own outlines past the fence.
  crust.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { walked: { value: prints }, relief: { value: light?.relief }, chartMap: { value: light?.ground }, chartFull: { value: (light?.full ?? 0) * Math.PI }, openSky: { value: new T.Vector3(...(light?.open ?? [0, 0, 0])) }, nearest: { value: stand.slice(0, NEAREST).map((o) => new T.Vector4(o.x, o.z, o.h, o.wide)) }, needled: { value: stand.slice(0, NEAREST).map((o) => o.kind) } });
    shader.vertexShader = shader.vertexShader.replace(
      "void main() {",
      "attribute vec2 sunny;\nvarying vec2 vSunny;\nvarying vec3 vTrod;\nvoid main() {\n  vSunny = sunny;\n  vTrod = position;",
    );
    const both = lights("vTrod")
      .replace(
        "getDirectionalLightInfo( directionalLight, directLight );",
        "$&\n\t\tdirectLight.color *= ( vSunny.y > 0. ? mix( 1., vSunny.x * outlined( vTrod.xz ), vSunny.y ) : 1. ) * pressed.y;\n\t\tvec3 open = directLight.color;",
      )
      .replace("vDirectionalShadowCoord[ i ] ) : 1.0;", "$&\n\t\tdirectLight.color = mix( directLight.color, open, vSunny.y );");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `varying vec2 vSunny;\nvarying vec3 vTrod;\nuniform sampler2D chartMap, relief;\nuniform float chartFull;\nuniform vec3 openSky;${LANTERN}${BOOTS}${RUTS}${NESTLED}${HOOFS}float pit(vec2 p, float soft) { return boot(p, soft) + trail(p, soft) - nestled(p, soft).x; }${RIPPLES}${OUTLINES}\nvoid main() {`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float fine = clamp(fwidth(vTrod.x) + fwidth(vTrod.z), .003, .06);
        float hoofs = trail(vTrod.xz, fine), trod = max(boot(vTrod.xz, fine), hoofs);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.7, .77, .9), clamp(trod, 0., 1.2));
        vec2 pressed = rut(vTrod.xz, fine);
        // The sun is too low to reach the bottom of a hoofprint.
        pressed.y *= 1. - .7 * smoothstep(.35, 1., hoofs);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.74, .81, .93), pressed.x);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .54, .62), nestled(vTrod.xz, fine).y);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          float e = max(.004, fine * .7);
          vec2 slope = vec2(pit(vTrod.xz + vec2(e, 0.), fine) - pit(vTrod.xz - vec2(e, 0.), fine), pit(vTrod.xz + vec2(0., e), fine) - pit(vTrod.xz - vec2(0., e), fine)) * .034 / (2. * e);
          normal = normalize(normal + mat3(viewMatrix) * vec3(clamp(slope.x, -1.1, 1.1), 0., clamp(slope.y, -1.1, 1.1)));
          // Close by the wind's ripples are felt, further off they melt together.
          float clear = 1. - smoothstep(.02, .065, fine);
          if (clear > 0.) {
            vec2 q = vTrod.xz;
            vec2 lean = vec2(ripple(q + vec2(.008, 0.)) - ripple(q - vec2(.008, 0.)), ripple(q + vec2(0., .008)) - ripple(q - vec2(0., .008))) / .016;
            normal = normalize(normal - mat3(viewMatrix) * vec3(lean.x, 0., lean.y) * clear);
          }
          // At your feet, the grain of the crust itself.
          vec2 grain = ${CRUST("(vTrod.xz / .45)")}.xy * 2. - 1.;
          normal = normalize(normal + mat3(viewMatrix) * vec3(grain.x, 0., grain.y) * .42 * (1. - smoothstep(.005, .022, fine)));
        }`,
      )
      .replace("#include <lights_fragment_begin>", both)
      .replace(
        "#include <lights_fragment_maps>",
        `{
          // Sky and bounced light, gathered beforehand near the school.
          vec2 spot = vec2(vTrod.x / 17. + .5, vTrod.z / 17. + .5);
          vec3 kept = texture2D(chartMap, clamp(spot, .001, .999)).rgb;
          vec2 rim = abs(vTrod.xz);
          kept = mix(kept * kept * chartFull, openSky, smoothstep(6.6, 8.3, max(rim.x, rim.y)));
          vec3 above = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
          // In the shade the snow is shaped by the sky, which is brighter low
          // down toward the sun.
          vec3 felt = normal - nonPerturbedNormal;
          irradiance = kept * max(.55, 1. + .5 * dot(felt, above) + .45 * dot(felt, directionalLights[0].direction));
          iblIrradiance = vec3(0.);
        }`,
      );
    softened(shader, low);
  };
  const field = mesh(ground, crust);
  field.receiveShadow = true;
  field.userData.ground = "yard";
  const land = country(low, stand, crust);
  land.userData.ground = "country";
  scene.add(field, land);
  // Frost in the air, low over the snow. Its speed is tied to real time.
  const coords = new Float32Array(3 * (low ? 240 : 640));
  for (let k = 0; k < coords.length; k++) coords[k] = rand() * 16 - 8;
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(coords.slice(), 3));
  // Soft round flakes that melt away as they pass the eye. The far ones are
  // too small to see, and would hang in the sky like stars.
  const flake = new T.PointsMaterial({ color: 0xfff1df, size: 0.016, opacity: 0.6, transparent: true, depthWrite: false });
  flake.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying float vNear;\nvoid main() {")
      .replace("#include <fog_vertex>", "#include <fog_vertex>\n  vNear = smoothstep(.35, 1.1, -mvPosition.z) * smoothstep(1.4, 5., gl_PointSize);");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "varying float vNear;\nvoid main() {")
      .replace(
        "vec4 diffuseColor = vec4( diffuse, opacity );",
        "vec4 diffuseColor = vec4( diffuse, opacity * vNear * (1. - smoothstep(.12, .5, length(gl_PointCoord - .5))) );",
      );
  };
  scene.add(new T.Points(geo, flake));
  return (time, camera) => {
    for (const tree of trees)
      tree.rotation.y = Math.atan2(camera.position.x - tree.position.x, camera.position.z - tree.position.z);
    const arr = geo.attributes.position;
    for (let i = 0; i < arr.count; i++) {
      const j = 3 * i;
      arr.setXYZ(
        i,
        coords[j] + 0.32 * Math.sin(time * 0.58 + i),
        1.7 - ((8 + coords[j + 1] + time * (0.05 + (0.03 * (i % 5)) / 5)) % 1.7),
        coords[j + 2] + 0.15 * Math.cos(time + i),
      );
    }
    arr.needsUpdate = true;
  };
}
