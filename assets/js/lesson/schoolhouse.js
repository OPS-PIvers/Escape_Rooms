// The outside of the school: the model, its surfaces and the notice on the
// door. It is built and lit in art/last_lesson/yard/.
import * as T from "../../vendor/three.module.min.js";
import { add, mesh, canvasMap, paperTooth, printed, standard, getAnisotropy } from "../kit/craft.js";
import { asset } from "../archiveModel.js";
import { CRUST, loadSchool, outdoors, picture } from "./outdoors.js";
import { GRAINS } from "./grains.js";
import { glazing } from "./windows.js";

// Shared with the sleigh.
export async function timber() {
  const grain = await new T.TextureLoader().loadAsync(asset("assets/archive/wood_detail.webp"));
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.anisotropy = getAnisotropy();
  return { grain, iron: standard(0x373638, 0.42, 0.54) };
}

// White lead on the boards, dark green on the sashes: one photograph of old
// flaking paint serves for both. Where the paint has gone the wood is bare.
const PAINT = `
  uniform vec3 coat;
  uniform float fresh;
  ${GRAINS}
  float lum(vec3 c) { return dot(c, vec3(.3, .6, .1)); }
  // One pace and a half of old paint, laid along the boards from a new place
  // every couple of feet and every other time end for end, so that no flake
  // comes round again. \`leans\` is for a relief, which must be turned with it.
  vec4 laid(sampler2D from, vec2 at, vec2 dx, vec2 dy, float i, float leans) {
    vec2 way = vec2(mod(i, 2.) < .5 ? 1. : -1., 1.);
    vec4 c = textureGrad(from, at * way + vec2(.618 * i + .37 * fract(i * .7548), 0.), dx * way, dy * way);
    if (leans * way.x < 0.) c.x = 1. - c.x;
    return c;
  }
  vec4 strewn(sampler2D from, vec2 at, float k, float leans) {
    vec2 dx = dFdx(at), dy = dFdy(at);
    return mix(laid(from, at, dx, dy, floor(k), leans), laid(from, at, dx, dy, floor(k) + 1., leans), smoothstep(.4, .6, fract(k)));
  }`;
// Sun that only skims a rail or a sill would make boulders of every flake.
const STREWN = `float spot = 5. * grains(vStands * vec3(1.5, .8, 1.5) + 3.);
  vec3 graven = strewn(relief, vScan, spot, 1.).xyz;
  graven.xy = mix(graven.xy, vec2(.5), .6 * smoothstep(.25, .8, vFaces.y));`;
const flakes = (rained) => `
  vec3 scan = strewn(map, vScan, spot, 0.).rgb;
  float bright = lum(scan);
  // Whole stretches of it have held.
  float held = smoothstep(.3, .68, .65 * grains(vStands * vec3(2.3, 3.1, 2.3) + 7.) + .35 * grains(vStands * 7.7));
  float worn = clamp((vWeather.a + fresh) * (.35 + 1.05 * held), 0., 1.);
  float edge = .41 - .16 * worn, soft = max(.05, .75 * fwidth(bright));
  float gone = smoothstep(edge - soft, edge + soft, bright) * smoothstep(.02, .3, worn);
  float film = clamp(pow(bright / .135, .55), .55, 1.25);
  vec3 bare = vec3(.25, .215, .18) * (.4 + 1.1 * bright);
  // Rain has washed it down in streaks, the siding more than the trim under
  // the eaves, and splashed it grey near the ground.
  float upright = 1. - smoothstep(.3, .8, abs(vFaces.y));
  float runs = grains(vStands * vec3(33., .9, 33.)) * .55 + grains(vStands * vec3(87., 1.7, 87.)) * .45;
  float splashed = (1. - smoothstep(.35, 1.15, vStands.y + .5 * runs)) * upright;
  vec3 washed = mix(vec3(1.), vec3(.87, .855, .82), ${rained} * upright * smoothstep(.45, .8, runs)) * mix(vec3(1.), vec3(.84, .82, .78), splashed);
  diffuseColor.rgb = mix(coat * mix(1., film, .32) * washed, bare, gone) * vWeather.rgb;`;

// The boards on the walls also carry the line of shade under each lap: an
// eighth of an inch that the sun can't reach and the underside of the board
// above. From the yard that is thinner than a pixel and would break up into
// dashes, so each pixel takes as much of it as it holds.
const LAPPED = `${flakes("1.")}
  if (vChart.x > 0.) {
    // Plain paint along the edge, where chips would only be specks.
    if (vGlow.g > 0.) diffuseColor.rgb = coat * washed * vWeather.rgb;
    const vec3 SHADE = vec3(.52, .54, .6);
    // Up the board, on past the next one's edge and out along its underside.
    vec3 look = vStands - cameraPosition;
    float deep = clamp(.17 * look.y / max(.05, abs(dot(look, normalize(vFaces)))), .001, .6);
    bool under = vGlow.g > .5 && fwidth(vGlow.g) < .001;
    float t = under ? 1. + deep * vGlow.b : vGlow.r * 255. / 230.;
    float wide = under ? deep * fwidth(vGlow.b) : fwidth(vGlow.r) * 255. / 230.;
    vec2 ends = (t + vec2(.5, -.5) * max(wide, 1e-4)) / (1. + deep);
    vec2 sum = floor(ends) * (.042 + deep) + max(vec2(0.), fract(ends) * (1. + deep) - .958);
    // Mixed the way the screen mixes the edges of the boards themselves.
    diffuseColor.rgb *= pow(mix(vec3(1.), SHADE, clamp((sum.x - sum.y) / max(wide, 1e-4), 0., 1.)), vec3(2.2));
  }`;

const LETTERS = (map) => ({
  // Its picture and its relief both lie as they come.
  graven: undefined,
  head: `${PAINT}\nuniform sampler2D letters;`,
  surface: `
    vec2 board = vec2(vScan.x * 1.9, vScan.y * .333 + .5);
    vec3 scan = texture2D(map, board).rgb;
    float bright = lum(scan), gone = smoothstep(.27, .42, bright);
    float ink = texture2D(letters, vScan).r;
    vec3 face = mix(coat, vec3(.72, .64, .46), ink) * mix(1., clamp(pow(bright / .135, .55), .55, 1.25), .5);
    diffuseColor.rgb = mix(face, vec3(.27, .235, .2) * (.45 + .9 * bright), gone * .55) * vWeather.rgb;`,
  uniforms: { letters: { value: map } },
});

export async function schoolhouse(scene, sky, low, snowRelief) {
  const [{ sets, full }, chart, paint, paintRelief, wood, woodRelief, stone, stoneRelief, brick, brickRelief, bead, beadRelief, glass] = await Promise.all([
    loadSchool(),
    picture("light.webp", false),
    picture("paint.webp"), picture("paint-relief.jpg", false),
    picture("wood.webp"), picture("wood-relief.jpg", false),
    picture("stone.webp"), picture("stone-relief.jpg", false),
    picture("brick.webp"), picture("brick-relief.jpg", false),
    picture("bead.webp"), picture("bead-relief.jpg", false),
    glazing(sky),
  ]);
  chart.wrapS = chart.wrapT = T.ClampToEdgeWrapping;
  chart.generateMipmaps = false;
  chart.minFilter = T.LinearFilter;
  chart.anisotropy = 1;
  chart.flipY = false;
  const base = { chart, full, low };
  const scanned = (map, relief, size, more = {}, tint = "vec3(1.)") =>
    outdoors(standard(0xffffff, 0, 1, { map }), {
      ...base, relief, size, key: more.key,
      surface: `diffuseColor.rgb = texture2D(map, vScan).rgb * ${tint} * vWeather.rgb;`,
      ...more,
    });
  const painted = (coat, fresh, rough, more = {}) =>
    outdoors(standard(0xffffff, 0, rough, { map: paint }), {
      ...base, relief: paintRelief, size: 1.5, key: "paint", head: PAINT, graven: STREWN, surface: flakes(".4"),
      uniforms: { coat: { value: new T.Vector3(...coat) }, fresh: { value: fresh } }, ...more,
    });
  const plain = (colour, metal, rough, more = {}, key = "plain", surface = "diffuseColor.rgb *= vWeather.rgb;") =>
    outdoors(standard(colour, metal, rough, more), { ...base, key, head: GRAINS, surface });
  const letters = LETTERS(lettering());
  const finishes = {
    paint: painted([0.73, 0.715, 0.67], 0, 0.95),
    lap: painted([0.73, 0.715, 0.67], 0, 0.95, { key: "lap", surface: LAPPED }),
    green: painted([0.044, 0.097, 0.067], 0.1, 0.8),
    coach: painted([0.15, 0.018, 0.014], -0.05, 0.75),
    slat: scanned(wood, woodRelief, 1.5, { key: "slat", gloss: "roughnessFactor *= .8;" }, "vec3(3.1, 2.35, 1.6)"),
    sign: painted([0.022, 0.05, 0.036], 0, 1, { key: "sign", size: 1, ...letters, uniforms: { ...letters.uniforms, coat: { value: new T.Vector3(0.022, 0.05, 0.036) }, fresh: { value: 0 } } }),
    deck: scanned(wood, woodRelief, 1.5, { key: "deck" }, "vec3(2.9, 2.75, 2.55)"),
    rail: scanned(wood, woodRelief, 1.5, { key: "rail", depth: 1.3 }, "vec3(2.3, 2.05, 1.8)"),
    shingle: scanned(wood, woodRelief, 1.5, { key: "shingle" }, "vec3(2.1, 1.95, 1.8)"),
    stone: scanned(stone, stoneRelief, 1.7, { key: "stone", depth: 1.4 }),
    brick: scanned(brick, brickRelief, 1.4, { key: "brick", depth: 1.3, surface: `
      vec3 fired = texture2D(map, vScan).rgb;
      diffuseColor.rgb = mix(vec3(dot(fired, vec3(.35, .5, .15))), fired, .74) * vec3(.7, .64, .62) * vWeather.rgb;` }),
    bead: scanned(bead, beadRelief, 1.8, { key: "bead" }, "vec3(1.3, 1.62, 1.8)"),
    snow: outdoors(standard(0xffffff, 0, 1), { ...base, relief: snowRelief, size: 0.45, depth: 1.05, key: "snow", graven: `vec3 graven = ${CRUST("vScan")};`, surface: "diffuseColor.rgb = vec3(.86, .87, .89);" }),
    // Galvanised, and dulled in patches; rust has started along the laps.
    tin: plain(0x8d9196, 0.45, 0.55, {}, "tin", `
      float cloud = grains(vStands * vec3(2.1, 6., 6.) + 5.) * .6 + grains(vStands * vec3(9., 14., 14.)) * .4;
      float flecks = grains(vStands * 95.) - .5, near = 1. - smoothstep(.004, .02, length(fwidth(vStands)));
      float rust = smoothstep(.66, .86, grains(vStands * vec3(6., 11., 11.) + 11.)) * smoothstep(.3, .7, grains(vStands * 31.));
      diffuseColor.rgb *= vWeather.rgb * (.62 + .5 * cloud + .22 * flecks * near);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .1, .055), .55 * rust);`),
    iron: plain(0x3b3a39, 0.35, 0.55),
    bell: plain(0x3a3733, 0.75, 0.5),
    knob: plain(0x5b2b1c, 0, 0.22),
    dark: plain(0x0b0a0a, 0, 1),
    enamel: plain(0x14402e, 0, 0.25),
    china: plain(0xe9e4d8, 0, 0.3, { emissive: 0xffb465, emissiveIntensity: 0.35 }),
    bulb: opal(5.2, 3.1, 1.4),
    globe: opal(2.7, 1.72, 0.86),
    mortar: plain(0x8a8379, 0, 1),
    clay: plain(0x7a4c37, 0, 0.9),
    // Clear where you look straight through it, bright along its sides.
    ice: outdoors(standard(0xdfeaf2, 0, 0.06, { transparent: true }), { ...base, key: "ice", surface: `
      float side = 1. - abs(dot(normalize(vFaces), normalize(cameraPosition - vStands)));
      diffuseColor = vec4(mix(vec3(.5, .64, .76), vec3(.93, .97, 1.), side) * vWeather.rgb, mix(.34, .95, side * side));` }),
    glass,
  };
  const sun = scene.children.find((o) => o.isDirectionalLight);
  for (const [name, geometry] of Object.entries(sets)) {
    const part = add(scene, mesh(geometry, finishes[name]));
    part.name = name;
    part.castShadow = !["glass", "ice", "globe", "bulb", "lap"].includes(name);
    // Lapped boards shade each other above, and the wall behind them casts
    // for them all. Boards and snow have no backs, so their faces must do the shading.
    part.material.shadowSide = T.DoubleSide;
    // The side of a board seen edge on is all depth and no width, and shows
    // as a hairline through whatever covers it unless it is held back. Snow
    // does the covering, and must stay in front of the shingles under it.
    if (!["glass", "snow"].includes(name)) Object.assign(part.material, { polygonOffset: true, polygonOffsetFactor: 1 });
    part.receiveShadow = true;
    part.userData.baked = true;
    if (name === "glass") part.onBeforeRender = () => glass.sunlight(sun.shadow);
    if (["coach", "slat"].includes(name)) part.userData.action = "sleigh";
  }
  notice(scene);
  return glass;
}

// Milk glass with a bulb in it: brightest where it faces you.
function opal(...light) {
  const glass = new T.MeshLambertMaterial({ color: 0x9a958c });
  glass.onBeforeCompile = (shader) => {
    shader.uniforms.lit = { value: new T.Vector3(...light) };
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform vec3 lit;\nvoid main() {")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += lit * mix(.34, 1., pow(max(0., dot(normal, normalize(vViewPosition))), 1.3));");
  };
  return glass;
}

// The name board, set in the plain slab letters of a country sign writer.
function lettering() {
  return canvasMap(
    2048,
    358,
    (ctx, w, h) => {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = "bold 176px Georgia";
      ctx.letterSpacing = "14px";
      ctx.fillText("DISTRICT No. 4", w / 2, 192);
      ctx.font = "bold 70px Georgia";
      ctx.letterSpacing = "26px";
      ctx.fillText("PINE HOLLOW  ·  1894", w / 2, 302);
    },
    1,
  );
}

// Pinned to the door for the last day.
function notice(scene) {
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
  const paper = add(scene, mesh(new T.PlaneGeometry(0.29, 0.344), printed(pass)), 0.335, 2.09, 6.0455);
  paper.rotation.set(0, Math.PI, -0.04);
  paper.receiveShadow = true;
  add(scene, mesh(new T.SphereGeometry(0.007, 12, 8), standard(0xa07639, 0.8, 0.35)), 0.335, 2.25, 6.0445);
}
