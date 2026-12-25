// What the outside of the school is made of. The model carries its own
// indirect light (sky, light thrown back by the snow, lamplight), gathered
// beforehand; the sun is live. Its surfaces are photographs of real wood,
// stone and brick, laid on at their true size.
import * as T from "../../vendor/three.module.min.js";
import { getAnisotropy } from "../kit/craft.js";
import { asset } from "../archiveModel.js";

// The sun is half a degree wide, so a shadow is crisp where it leaves its
// post and soft by the time it has crossed the yard. First find how far off
// the thing in the way is, then blur by as much as it would.
const SOFT = `
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  float sunAt(sampler2D depths, vec2 at, float z) {
    vec2 size = vec2(textureSize(depths, 0)), p = at * size - .5, f = fract(p);
    vec2 o = (floor(p) + .5) / size, e = 1. / size;
    vec4 near = vec4(unpackRGBAToDepth(texture2D(depths, o)), unpackRGBAToDepth(texture2D(depths, o + vec2(e.x, 0.))), unpackRGBAToDepth(texture2D(depths, o + vec2(0., e.y))), unpackRGBAToDepth(texture2D(depths, o + e)));
    vec4 lit = step(z, near);
    return mix(mix(lit.x, lit.y, f.x), mix(lit.z, lit.w, f.x), f.y);
  }
  float softSun(sampler2D depths, vec2 size, float bias, float radius, vec4 coord) {
    vec3 at = coord.xyz / coord.w;
    at.z += bias;
    // How the surface itself falls away, so that it never shades itself.
    vec3 faces = (vec4(normalize(vNormal), 0.) * viewMatrix).xyz;
    vec2 falls = vec2(dot(faces, SUN_X), dot(faces, SUN_Y)) / max(.12, dot(faces, SUN_Z)) / SUN_SPAN.z;
    // Where a slope turns away from the sun its flat triangles would shade
    // their neighbours in a row of teeth. Asked a little above it, they don't.
    at += .03 * (1. - smoothstep(.02, .2, dot(faces, SUN_Z))) * vec3(dot(faces, SUN_X), dot(faces, SUN_Y), -dot(faces, SUN_Z)) / SUN_SPAN;
    if (at.x < 0. || at.x > 1. || at.y < 0. || at.y > 1. || at.z > 1.) return 1.;
    // Metres across the map, and along its depth.
    float sum = 0., count = 0.;
    // Closest together in the middle, so that nothing thin slips between.
    for (int i = 0; i < 17; i++) {
      float r = (float(i) + .5) / 17. * .13, a = float(i) * 2.39996;
      vec2 o = r * vec2(cos(a), sin(a));
      float d = unpackRGBAToDepth(texture2D(depths, at.xy + o / SUN_SPAN.xy));
      float before = step(d, at.z + dot(falls, o) - .0002 - r * .001);
      sum += d * before; count += before;
    }
    if (count < .5) return 1.;
    // Where the light only skims a slope, the map's own steps are drawn out
    // long, so they need more smoothing.
    float graze = dot(faces, SUN_Z), least = mix(mix(.036, .014, smoothstep(.02, .2, graze)), .0075, smoothstep(.25, .6, graze));
    float blur = clamp((at.z - sum / count) * SUN_SPAN.z * .0056, least, .13);
    float lit = 0.;
    for (int i = 0; i < 28; i++) {
      // The middle and the rim first: where they agree there is no edge here.
      float n = i < 3 ? float(i) : 30. - float(i), r = sqrt((n + .5) / 28.) * blur, a = n * 2.39996 + .7;
      vec2 o = r * vec2(cos(a), sin(a)), to = at.xy + o / SUN_SPAN.xy;
      float z = at.z + dot(falls, o) - r * .001;
      lit += blur < .04 ? sunAt(depths, to, z) : step(z, unpackRGBAToDepth(texture2D(depths, to)));
      if (i == 8 && (lit < .01 || lit > 8.99)) return lit / 9.;
    }
    return lit / 28.;
  }
  #endif`;
// The sun has just cleared the woods: 27 degrees left of straight out from the
// porch, as it is in the picture of the sky, and 12 and a half up.
const AZIMUTH = 0.469, HEIGHT = 0.218;
export const SUN = new T.Vector3(-Math.sin(AZIMUTH) * Math.cos(HEIGHT), Math.sin(HEIGHT), -Math.cos(AZIMUTH) * Math.cos(HEIGHT));
// How its shadow map is framed: left, right, top, bottom, near, far.
export const FRAME = [-13.6, 14.4, 9.2, -2.6, 1, 62];
const EAST = new T.Vector3(0, 1, 0).cross(SUN).normalize(), RISE = SUN.clone().cross(EAST);
// The map leans, so that every level line on the school's front runs along a
// row of it. Lines that crossed the rows at a slant cast a saw's edge.
const LEAN = -RISE.x / EAST.x;
export function frameSun(camera) {
  const [left, right, top, bottom, near, far] = FRAME;
  Object.assign(camera, { left, right, top, bottom, near, far });
  // Three.js works this out afresh when it makes the map.
  const upright = camera.updateProjectionMatrix;
  camera.updateProjectionMatrix = function () {
    upright.call(this);
    this.projectionMatrix.elements[1] = (2 * LEAN) / (top - bottom);
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  };
  camera.updateProjectionMatrix();
}
// The lantern stands on the sleigh, and its boards keep the light off
// everything beneath them. Its own shadow map would cost six more views.
export const LANTERN = `
float lantern(vec3 p) {
  vec3 d = p - vec3(.22, -.036, 0.);
  d = vec3(${Math.cos(0.105).toFixed(5)} * d.x - ${Math.sin(0.105).toFixed(5)} * d.z, d.y, ${Math.sin(0.105).toFixed(5)} * d.x + ${Math.cos(0.105).toFixed(5)} * d.z);
  const vec3 wick = vec3(-.664, .591, -.022);
  if (d.y > .38) return 1.;
  vec2 through = mix(wick.xz, d.xz, (wick.y - .385) / (wick.y - d.y));
  vec2 over = abs(through - vec2(0., 0.)) - vec2(.93, .34);
  return smoothstep(-.02, .05, max(over.x, over.y));
}`;
export const lights = (stands) =>
  T.ShaderChunk.lights_fragment_begin.replace("getPointLightInfo( pointLight, geometryPosition, directLight );", `$&\n\t\tdirectLight.color *= lantern(${stands});`);
const triple = (v) => `vec3(${v.map((x) => x.toFixed(5)).join(", ")})`;
export function softened(shader, low) {
  if (low) return;
  const [l, r, t, b, n, f] = FRAME;
  // SUN_X is a step along a row of the leaning map, SUN_Y one up a column.
  const row = EAST.clone().addScaledVector(RISE, -LEAN);
  const frame = { SUN_SPAN: [r - l, t - b, f - n], SUN_X: row.toArray(), SUN_Y: RISE.toArray(), SUN_Z: SUN.toArray() };
  const known = Object.entries(frame).map(([name, v]) => `#define ${name} ${triple(v)}\n`).join("");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <shadowmap_pars_fragment>", "#include <shadowmap_pars_fragment>\n" + known + SOFT)
    .replace("#include <lights_fragment_begin>", T.ShaderChunk.lights_fragment_begin)
    .replace("getShadow( directionalShadowMap[ i ]", "softSun( directionalShadowMap[ i ]");
}

const loader = new T.TextureLoader();
export async function picture(name, colour = true) {
  const map = await loader.loadAsync(asset("assets/lesson/school/" + name));
  map.colorSpace = colour ? T.SRGBColorSpace : T.NoColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = getAnisotropy();
  return map;
}

// Read the school's model: see art/last_lesson/yard/bake.py for how it is
// written. Every column is stored as the step from one value to the next.
export async function loadSchool() {
  const res = await fetch(asset("assets/lesson/school/school.bin"));
  if (!res.ok) throw new Error("Missing school model");
  const buffer = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const long = new DataView(buffer).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, long)));
  let at = 4 + long;
  const read = (Type, count, width) => {
    const out = new Type(count * width), bytes = Type.BYTES_PER_ELEMENT;
    for (let c = 0; c < width; c++) {
      const columns = Array.from({ length: bytes }, (_, b) => new Uint8Array(buffer, at + b * count, count));
      at += bytes * count;
      let value = 0;
      for (let i = 0; i < count; i++) {
        let step = 0;
        for (let b = 0; b < bytes; b++) step |= columns[b][i] << (8 * b);
        value += step;
        out[i * width + c] = value;
      }
    }
    return out;
  };
  const sets = {};
  for (const [finish, count, corners, from, span, uvFrom, uvSpan] of head.finishes) {
    const spread = (raw, width, origin, size) => Float32Array.from(raw, (v, i) => origin[i % width] + (v / 65535) * size[i % width]);
    const g = new T.BufferGeometry();
    const set = (name, array, width, normalised = false) => g.setAttribute(name, new T.BufferAttribute(array, width, normalised));
    set("position", spread(read(Uint16Array, count, 3), 3, from, span), 3);
    set("normal", read(Int8Array, count, 3), 3, true);
    set("uv", spread(read(Uint16Array, count, 2), 2, uvFrom, uvSpan), 2);
    const chart = read(Uint16Array, count, 2);
    set("chart", Float32Array.from(chart, (v, i) => v / 16 / head.chart[i % 2]), 2);
    set("glow", read(Uint8Array, count, 3), 3, true);
    set("weather", read(Uint8Array, count, 4), 4, true);
    g.setIndex(new T.BufferAttribute(read(Uint32Array, corners, 1), 1));
    sets[finish] = g;
  }
  return { sets, full: head.full };
}

// Give a standard material the baked light. `surface` runs once the colour is
// known and may change `diffuseColor`; `gloss` may change `roughnessFactor`.
export function outdoors(material, { chart, full, relief, size = 1, depth = 1, surface = "", gloss = "", head = "", graven = "vec3 graven = texture2D(relief, vScan).xyz;", uniforms = {}, key, low = false }) {
  const LIT = "#include <lights_fragment_maps>";
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { chartMap: { value: chart }, chartFull: { value: full * Math.PI }, relief: { value: relief }, across: { value: 1 / size }, depth: { value: depth } }, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "void main() {",
        `attribute vec2 chart; attribute vec3 glow; attribute vec4 weather; uniform float across;
        varying vec2 vChart; varying vec3 vGlow; varying vec4 vWeather; varying vec2 vScan; varying vec3 vStands; varying vec3 vFaces;
        void main() {
          vChart = chart; vGlow = glow; vWeather = weather; vScan = uv * across; vFaces = normal;`,
      )
      .replace("#include <fog_vertex>", "#include <fog_vertex>\n  vStands = (modelMatrix * vec4(transformed, 1.)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        `uniform sampler2D chartMap, relief; uniform float chartFull, depth;
        varying vec2 vChart; varying vec3 vGlow; varying vec4 vWeather; varying vec2 vScan; varying vec3 vStands; varying vec3 vFaces;
        ${LANTERN}
        ${head}
        void main() {`,
      )
      .replace("#include <lights_fragment_begin>", lights("vStands"))
      .replace("#include <color_fragment>", `#include <color_fragment>\n${relief ? graven : ""}\n{\n${surface}\n}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${relief ? "roughnessFactor *= graven.z;" : ""}\n${gloss}`)
      .replace(
        "#include <normal_fragment_maps>",
        relief
          ? `#include <normal_fragment_maps>
          vec3 flat_ = normal;
          {
            vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
            vec2 s0 = dFdx(vScan), s1 = dFdy(vScan);
            vec3 p0 = cross(q1, normal), p1 = cross(normal, q0);
            vec3 along = p0 * s0.x + p1 * s1.x, up = p0 * s0.y + p1 * s1.y;
            float grow = max(dot(along, along), dot(up, up));
            vec2 lean = (graven.xy * 2. - 1.) * depth;
            if (grow > 0.) normal = normalize(mat3(along * inversesqrt(grow), up * inversesqrt(grow), normal) * vec3(lean, sqrt(max(.05, 1. - dot(lean, lean)))));
          }`
          : "#include <normal_fragment_maps>\nvec3 flat_ = normal;",
      )
      .replace(
        LIT,
        `{
          vec3 kept = vChart.x > 0. ? texture2D(chartMap, vChart).rgb : vGlow;
          kept = kept * kept * chartFull;
          // Relief that leans toward the sky sees more of it.
          float lift = dot(normal - flat_, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz));
          irradiance = kept * max(.2, 1. + .7 * lift);
          iblIrradiance = vec3(0.);
          #ifdef USE_ENVMAP
            // Only as much of the sky is mirrored as reaches the spot.
            float open = clamp(dot(kept, vec3(.3, .5, .2)) * .9, 0., 1.);
            radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * open;
          #endif
        }`,
      );
    softened(shader, low);
  };
  material.customProgramCacheKey = () => "outdoors " + key + low;
  return material;
}

// A small piece of photographed snow, laid with every other one the other way
// round, and twice over at a slant so that no mirrored corner shows.
export const CRUST = (at) => `mix(texture2D(relief, ${at}).xyz, texture2D(relief, mat2(.8, .6, -.6, .8) * ${at} * .73 + .37).xyz, .5)`;

// The same indirect light for the snow of the yard, looked down on from above,
// and the relief of that snow.
export async function groundLight() {
  const [ground, relief, about] = await Promise.all([picture("ground.jpg", false), picture("snow-relief.jpg", false), fetch(asset("assets/lesson/school/ground.json")).then((r) => r.json())]);
  relief.wrapS = relief.wrapT = T.MirroredRepeatWrapping;
  ground.wrapS = ground.wrapT = T.ClampToEdgeWrapping;
  ground.flipY = false;
  ground.anisotropy = getAnisotropy();
  return { ground, relief, ...about };
}
