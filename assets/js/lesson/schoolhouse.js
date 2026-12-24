// Four classrooms: the gable is Room 4 and the front hall; a lower wing
// runs out on either side.
import * as T from "../../vendor/three.module.min.js";
import { add, mesh, lathe, softBox, canvasMap, paperTooth, seeded, printed, standard, getAnisotropy } from "../kit/craft.js";
import { asset } from "../archiveModel.js";
import { GRAINS } from "./grains.js";
const PI = Math.PI;
const sides = [-1, 1];
const red = 0x823324;

// Snow that has settled and frozen: every loaf along the rails sags and
// swells in its own place, and up close the crust is granular.
function crusted(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vSnowAt;\nvoid main() {")
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        #ifdef USE_INSTANCING
          vec3 lies = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;
          vec2 q = vec2(lies.x + lies.z * .83 + lies.y * 2.1, lies.z - lies.x * .71);
          float swell = .5 * sin(q.x * 5.3) + .34 * sin(q.x * 12.7 + 1.7 * sin(q.y * 3.)) + .22 * sin(q.x * 31. + q.y * 4.);
          float top = smoothstep(-.4, .5, position.y);
          objectNormal.x -= top * (.5 * 5.3 * cos(q.x * 5.3) + .34 * 12.7 * cos(q.x * 12.7 + 1.7 * sin(q.y * 3.))) * .028;
        #endif`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          transformed.y += top * swell * .34;
          transformed.z *= 1. + .13 * swell * (1. - .5 * top);
        #endif`,
      )
      .replace(
        "#include <fog_vertex>",
        `#include <fog_vertex>
        vec4 snowAt = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          snowAt = instanceMatrix * snowAt;
        #endif
        vSnowAt = (modelMatrix * snowAt).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        `varying vec3 vSnowAt;${GRAINS}
        void main() {`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          float far = length(vViewPosition);
          // Turned out of line with the rails, or the cells show as squares.
          vec3 turned = mat3(.36, .48, -.8, -.8, .6, 0., .48, .64, .6) * vSnowAt;
          vec3 a = turned * 31., b = turned * 210.;
          vec3 rough1 = vec3(grains(a), grains(a + 31.), grains(a + 67.)) - .5;
          vec3 rough2 = vec3(grains(b), grains(b + 31.), grains(b + 67.)) - .5;
          normal = normalize(normal + rough1 * .2 * (1. - smoothstep(3., 9., far)) + rough2 * .2 * (1. - smoothstep(.8, 3., far)));
        }`,
      );
  };
  return material;
}

// Brass that has hung on a school door for sixty years: rubbed bright where
// hands go, brown in between, brushed level and never quite flat.
function tarnished(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vBrassAt;\nvoid main() {")
      .replace("#include <fog_vertex>", "#include <fog_vertex>\n  vBrassAt = (modelMatrix * vec4(transformed, 1.)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `varying vec3 vBrassAt;${GRAINS}\nvoid main() {`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float near = 1. - smoothstep(1.2, 5., length(vViewPosition));
        float brushed = mix(.5, grains(vBrassAt * vec3(24., 620., 24.)), near);
        float dull = smoothstep(.34, .72, .6 * grains(vBrassAt * 8.) + .28 * grains(vBrassAt * 31.) + .12 * grains(vBrassAt * 120.));
        diffuseColor.rgb *= mix(vec3(1.05, 1., .92), vec3(.4, .36, .32), dull * .8) * (.86 + .28 * brushed);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor - .14 + .34 * dull + .1 * brushed, .1, 1.);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        normal = normalize(normal + .2 * (vec3(grains(vBrassAt * 6.), grains(vBrassAt * 6. + 31.), grains(vBrassAt * 6. + 67.)) - .5) + vec3(0., .12 * (brushed - .5), 0.));`,
      );
  };
  material.customProgramCacheKey = () => "tarnished brass";
  return material;
}

// Split-rail pine left out in the weather: hard bands standing up from the
// soft wood, silvered on top, brown underneath, split at the ends and nailed
// to its posts. Drawn from the room's own scan of grain, at its true size.
function weathered(grain, tint) {
  const material = standard(tint, 0, 0.93);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: grain };
    shader.vertexShader = shader.vertexShader
      .replace(
        "void main() {",
        "varying vec3 vRailAt;\nvarying vec3 vRailFace;\nvarying vec3 vRailSize;\nvarying vec3 vRailUp;\nvarying vec3 vRailOut;\nvarying float vRailSeed;\nvoid main() {",
      )
      .replace(
        "#include <fog_vertex>",
        `#include <fog_vertex>
        mat3 lie = mat3(instanceMatrix);
        vRailSize = vec3(length(lie[0]), length(lie[1]), length(lie[2]));
        vRailAt = position * vRailSize;
        vRailFace = normal;
        vRailUp = normalize(normalMatrix * lie[1]);
        vRailOut = normalize(normalMatrix * lie[2]);
        vRailSeed = fract(dot(instanceMatrix[3].xyz, vec3(3.71, 9.13, 5.37)));`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        `uniform sampler2D grain;
        varying vec3 vRailAt; varying vec3 vRailFace; varying vec3 vRailSize; varying vec3 vRailUp; varying vec3 vRailOut; varying float vRailSeed;
        ${GRAINS}
        void main() {`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec3 side = abs(vRailFace);
        float across = side.y > .5 ? vRailAt.z : vRailAt.y;
        bool sawnEnd = side.x > .5;
        float apart = vRailSeed * 7.3 + side.y * .37 + (vRailFace.z + vRailFace.y) * .21;
        vec2 ring = sawnEnd ? vec2(.31, length(vRailAt.yz + vec2(.05, -.09)) * 5.) : vec2(vRailAt.x * .5 + apart, across * 1.7 + apart * 1.9);
        float bands = texture2D(grain, ring).r * 2.;
        float fibre = sawnEnd ? 1. : texture2D(grain, ring * vec2(3.6, 3.1) + .43).r * 2.;
        float hard = smoothstep(.62, 1.3, bands);
        float patchy = .6 * grains(vec3(vRailAt.x * 3.1, across * 11., vRailSeed * 40.)) + .4 * grains(vec3(vRailAt.x * 14., across * 40., vRailSeed * 70.));
        diffuseColor.rgb *= mix(.5, 1.22, hard) * (.76 + .24 * fibre) * (.78 + .44 * patchy);
        // Silver where the weather gets at it, brown in the lee of the snow.
        float silver = clamp(.25 + .6 * patchy + .3 * (vRailSeed - .5), 0., 1.);
        float dim = dot(diffuseColor.rgb, vec3(.3, .59, .11));
        diffuseColor.rgb = mix(diffuseColor.rgb * vec3(1.08, .92, .74), dim * vec3(1.12, 1.1, 1.08), silver * .62);
        // Worn arrises, and the damp that creeps in from a sawn end.
        vec3 rim = .5 * vRailSize - abs(vRailAt);
        float brink = min(rim.y + side.y, rim.z + side.z);
        diffuseColor.rgb *= 1. + .2 * (1. - smoothstep(.002, .009, brink));
        diffuseColor.rgb *= 1. - .38 * (1. - smoothstep(0., .16, rim.x)) * step(vRailSize.z, .1) * (.5 + .5 * patchy);
        // Two nails at each end of a rail, and the rust below them.
        if (side.z > .5 && vRailSize.z < .1) {
          vec2 nail = vec2(rim.x - .036, abs(vRailAt.y) - .029);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045, .035, .03), 1. - smoothstep(.0042, .0062, length(nail)));
          float run = (1. - smoothstep(.002, .009, abs(nail.x))) * (1. - smoothstep(0., .05, -(vRailAt.y - sign(vRailAt.y) * .029))) * step(vRailAt.y, sign(vRailAt.y) * .029);
          diffuseColor.rgb *= mix(vec3(1.), vec3(.6, .46, .38), .55 * run);
        }`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          // The bands stand up a millimetre, and the corners are rounded off.
          float lift = .0011 * hard + .0005 * fibre;
          vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
          vec3 r1 = cross(py, normal), r2 = cross(normal, px);
          float det = dot(px, r1) * faceDirection;
          vec3 slope = sign(det) * (dFdx(lift) * r1 + dFdy(lift) * r2);
          normal = normalize(abs(det) * normal - slope * (1. - smoothstep(4., 11., length(vViewPosition))));
          vec2 turn = 1. - smoothstep(vec2(0.), vec2(.011), rim.yz);
          normal = normalize(normal + .75 * (side.y > .5 ? vec3(0.) : vRailUp * sign(vRailAt.y) * turn.x) + .75 * (side.z > .5 ? vec3(0.) : vRailOut * sign(vRailAt.z) * turn.y));
        }`,
      );
  };
  material.customProgramCacheKey = () => "weathered rail";
  return material;
}

// House paint on boards that have had sixty winters and no brush since the
// war: flaked to grey wood along the lower edges and near the ground, a rust
// run under some of the nails, and grime where the snow has lain.
function flaking(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vBoardAt;\nvarying vec3 vBoardFace;\nvarying vec3 vBoardSize;\nvarying vec3 vBoardIn;\nvarying float vBoardSeed;\nvoid main() {")
      .replace(
        "#include <fog_vertex>",
        `#include <fog_vertex>
        vBoardSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vBoardAt = position * vBoardSize;
        vBoardFace = normal;
        vBoardIn = (instanceMatrix * vec4(position, 1.)).xyz;
        vBoardSeed = fract(dot(instanceMatrix[3].xyz, vec3(3.71, 9.13, 5.37)));`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `varying vec3 vBoardAt; varying vec3 vBoardFace; varying vec3 vBoardSize; varying vec3 vBoardIn; varying float vBoardSeed;${GRAINS}\nvoid main() {`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec3 boardSide = abs(vBoardFace);
        float boardY = boardSide.y > .5 ? vBoardAt.z : vBoardAt.y;
        float nearBy = 1. - smoothstep(3., 10., length(vViewPosition));
        float weather = .6 * grains(vBoardIn * vec3(.9, 1.3, .9)) + .4 * grains(vBoardIn * 3.7);
        float low = 1. - smoothstep(.3, 1.7, vBoardIn.y);
        float lower = 1. - smoothstep(0., .03, boardY + .5 * vBoardSize.y);
        float curl = .5 * grains(vec3(vBoardAt.x * 13., boardY * 52., vBoardSeed * 61.)) + .32 * grains(vec3(vBoardAt.x * 41., boardY * 130., vBoardSeed * 23.)) + .18 * grains(vec3(vBoardAt.x * 130., boardY * 330., 3.));
        float flakeAt = (vBoardSize.z > .1 ? .8 : .765) - .1 * low - .075 * lower * step(vBoardSize.z, .1) - .1 * (weather - .5);
        float flaked = smoothstep(flakeAt, flakeAt + .012, curl);
        float lip = smoothstep(flakeAt - .03, flakeAt, curl) * (1. - flaked);
        float strands = grains(vec3(vBoardAt.x * 11., boardY * 620., vBoardSeed * 9.));
        diffuseColor.rgb *= mix(vec3(1.), vec3(.86, .84, .8), smoothstep(.35, .8, weather) * .75 + .3 * low) * (.965 + .07 * vBoardSeed);
        diffuseColor.rgb *= 1. + .07 * lip * nearBy;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .33, .3) * (.62 + .6 * strands), flaked * .9);
        // Lengths butted together, and nails into every other stud.
        if (vBoardSize.x > 1. && vBoardSize.z < .1 && boardSide.z > .5) {
          float butt = abs(fract(vBoardIn.x / 3.66 + vBoardSeed * 5.) - .5) * 3.66;
          diffuseColor.rgb *= 1. - .6 * (1. - smoothstep(.0008, .0022 + .7 * fwidth(vBoardIn.x), butt)) * nearBy;
          float stud = vBoardIn.x / .81;
          vec2 nail = vec2((fract(stud) - .5) * .81, vBoardAt.y + .5 * vBoardSize.y - .026);
          float rusty = step(.45, fract(sin(floor(stud) * 12.9 + vBoardSeed * 78.) * 437.5));
          float run = (1. - smoothstep(.001, .0065, abs(nail.x))) * smoothstep(-.03, 0., nail.y) * step(nail.y, .004);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .19, .1), (.42 * run + .8 * (1. - smoothstep(.0026, .0044, length(nail)))) * rusty * nearBy);
        }`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n        roughnessFactor = mix(roughnessFactor, .95, max(flaked, .5 * low));");
  };
  material.customProgramCacheKey = () => "flaking paint";
  return material;
}

// Boards with the same finish share a single draw call. The first axis is
// the grain, so turn the whole board for stiles, posts and balusters.
async function timber(scene) {
  const r = seeded(9204);
  // Brushed paint over a planed grain.
  const boards = () => canvasMap(
    1024,
    160,
    (ctx, w, h) => {
      ctx.fillStyle = "#eae5dc";
      ctx.fillRect(0, 0, w, h);
      for (let j = 0; j < 1500; j++) {
        ctx.strokeStyle = "rgba(60,41,33," + r() * r() * 0.055 + ")";
        ctx.lineWidth = 0.4 + r() * 1.5;
        const x = r() * w * 1.2 - 0.2 * w,
          y = r() * h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + 90, y + r() * 2, x + 170, y + 3 - r() * 4, x + 280 * r(), y + 5 * r() - 2.5);
        ctx.stroke();
      }
      paperTooth(ctx, w, h, 34, 0.22);
    },
    1,
  );
  const surface = boards();
  const grain = await new T.TextureLoader().loadAsync(asset("assets/archive/wood_detail.webp"));
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.anisotropy = getAnisotropy();
  const paint = (tint) => printed(surface, 0.73, { color: tint, bumpMap: surface, bumpScale: 0.004 });
  const m = {
    white: paint(0xf8f5e9),
    clapboard: flaking(paint(0xf8f5e9)),
    cream: paint(0xffedca),
    rail: weathered(grain, 0x8a6a52),
    fence: weathered(grain, 0x8f7961),
    porch: weathered(grain, 0xb39373),
    green: paint(0x3e574d),
    door: printed(surface, 0.5, { color: 0x3c5247, bumpMap: surface, bumpScale: 0.014 }),
    red: paint(red),
    trim: paint(0x7f9286),
    lap: paint(0xb9b8b0),
    brick: standard(0x86503d, 0, 0.92),
    mortar: standard(0x8f877a, 0, 0.96),
    wood: paint(0xd9975c),
    grain,
    iron: standard(0x373638, 0.42, 0.54),
    snow: crusted(standard(0xe9eef8, 0, 0.94)),
    cap: crusted(standard(0xe9eef8, 0, 0.94)),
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
    // Snow lies rounded: a loaf along a rail or a ledge, a dome on a post.
    const lump = (ends) => {
      const g = new T.CylinderGeometry(1, 1, 1, 40, 14);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), r = Math.hypot(p.getX(i), p.getZ(i));
        // A rounded rectangle in plan, pulled in over the top.
        const plan = r / (Math.abs(Math.cos(a)) ** ends + Math.abs(Math.sin(a)) ** ends) ** (1 / ends);
        const lean = Math.sqrt(Math.max(0, 1 - y ** 3));
        p.setXYZ(i, 0.5 * plan * Math.cos(a) * (ends > 9 ? 1 - 0.05 * (1 - lean) : 0.35 + 0.65 * lean), y - 0.5, 0.5 * plan * Math.sin(a) * (0.35 + 0.65 * lean));
      }
      g.computeVertexNormals();
      return g;
    };
    const shapes = { snow: lump(14), cap: lump(4) };
    for (const [key, matrices] of lists) {
      const set = new T.InstancedMesh(shapes[key] ?? cube, m[key], matrices.length);
      matrices.forEach((matrix, i) => {
        set.setMatrixAt(i, matrix);
        const f = 1 - r() * (key === "brick" ? 0.42 : key === "rail" ? 0.25 : key === "fence" ? 0.34 : 0.098);
        set.setColorAt(i, key === "brick" ? new T.Color(f, f * (0.9 + 0.1 * r()), f * (0.88 + 0.12 * r())) : new T.Color(f, f, f));
      });
      set.castShadow = set.receiveShadow = true;
      scene.add(set);
    }
  };
  return { plank, m, finish };
}

// The gate Mr Olsen shut behind the sleigh: five bars nailed to two stiles,
// with a brace up from the foot of the hinge side.
function gate(plank, x, z) {
  for (const y of [0.36, 0.52, 0.69, 0.88, 1.09]) plank("fence", x, y, z, 1.55, 0.088, 0.03, 0, PI / 2);
  for (const end of sides) plank("fence", x + 0.032, 0.725, z + end * 0.72, 0.9, 0.1, 0.036, 0, PI / 2, PI / 2);
  plank("fence", x + 0.031, 0.725, z, 1.52, 0.085, 0.032, 0, PI / 2, 0.475);
  plank("snow", x, 1.15, z, 1.5, 0.036, 0.05, 0, PI / 2);
  for (const y of [0.52, 0.88]) {
    plank("iron", x + 0.054, y, z + 0.6, 0.36, 0.034, 0.008, 0, PI / 2);
    plank("iron", x + 0.05, y, z + 0.782, 0.03, 0.075, 0.03);
  }
  plank("iron", x + 0.054, 0.88, z - 0.75, 0.2, 0.026, 0.012, 0, PI / 2);
  plank("iron", x + 0.062, 0.9, z - 0.69, 0.018, 0.06, 0.018);
}

function fence(plank) {
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.74;
    plank("fence", x, 0.52, -5.35, 1.35, 0.14, 0.14, 0, 0, PI / 2);
    plank("cap", x, 1.229, -5.35, 0.19, 0.092, 0.19);
    if (i === 3) continue;
    for (const y of [0.57, 0.97]) {
      plank("fence", x + 0.87, y, -5.252, 1.734, 0.12, 0.05);
      plank("snow", x + 0.87, y + 0.082, -5.252, 1.62, 0.048, 0.078);
    }
    for (const side of sides) {
      const z = x + 1.74;
      plank("fence", side * 5.22, 0.52, z, 1.35, 0.14, 0.14, 0, 0, PI / 2);
      plank("cap", side * 5.22, 1.229, z, 0.19, 0.092, 0.19);
      if (side < 0 && i === -1) {
        gate(plank, -5.2, z - 0.87);
        continue;
      }
      for (const y of [0.59, 0.98]) {
        plank("fence", side * 5.124, y, z - 0.87, 1.734, 0.13, 0.05, 0, PI / 2);
        plank("snow", side * 5.124, y + 0.088, z - 0.87, 1.62, 0.048, 0.08, 0, PI / 2);
      }
    }
  }
}

// The same six-over-six sashes as inside, in their casing.
// `z` is the face of the wall.
function sash(plank, x, z) {
  const at = z - 6;
  plank("trim", x, 2.06, at + 5.93, 1.45, 2.37, 0.12);
  plank("ink", x, 2.06, at + 5.85, 1.24, 2.2, 0.088);
  // Pulley stiles: the frame comes right up to the sash on both sides.
  for (const side of sides) plank("trim", x + side * 0.655, 2.06, at + 5.835, 2.23, 0.07, 0.1, 0, 0, PI / 2);
  for (const dx of [-0.627, -0.197, 0.197, 0.627])
    plank("cream", x + dx, 2.06, at + 5.77, 2.12, Math.abs(dx) < 0.3 ? 0.028 : 0.085, 0.079, 0, 0, PI / 2);
  for (let i = 0; i < 5; i++) plank("cream", x, 1.032 + 0.515 * i, at + 5.77, 1.24, i % 2 === 1 ? 0.03 : 0.08, 0.085);
  for (const y of [0.91, 3.24]) {
    plank("trim", x, y - 0.05, at + 5.81, 1.45, 0.038, 0.25);
    plank("trim", x, y, at + 5.8, 1.53, 0.099, 0.31);
    plank("snow", x, y + 0.081, at + 5.732, 1.51, 0.07, 0.164);
  }
}

// Clapboards, each with the soft line of shade under its lap.
function clapboards(plank, x, z, count, width) {
  for (let i = 0; i < count; i++) {
    const y = 0.5 + i * 0.162;
    const w = width(y);
    plank("clapboard", x, y, z, w, 0.178, 0.049, 0.105);
    plank("lap", x, y - 0.079, z - 0.03, w, 0.021, 0.019);
  }
}

// The wings hold the other classrooms and the principal's office.
export const WINGS = { z: 7.2, from: 5.1, to: 13.7, windows: [6.75, 9.05, 11.35] };
function wings(scene, plank, white) {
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
    drift(scene, white, x + side * 0.12, up + 0.1, back + 0.02, w + 0.54, run + 0.1, -pitch, 0, side * 3 + 40);
    plank("cream", x + side * 0.12, 3.47, z - 0.45, w + 0.5, 0.17, 0.07);
    banked(scene, white, x, z + 0.02, w + 0.6, 1.3, side * 7 + 20);
    if (side < 0) {
      // The boiler's chimney, warm enough to have drawn the snow down round it.
      const at = 9.1, slope = Math.tan(pitch);
      chimney(plank, -8.1, at);
      collar(scene, white, -8.1, up + 0.1 + 0.145 / Math.cos(pitch) + (at - back - 0.02) * slope, at, 0.86, 0.645, slope);
    }
  }
}

// Snow blown up against a foundation whose face is at z, sloping down toward
// the yard: a wavering line on the boards, thinning to nothing at both ends.
function banked(scene, white, x, z, w, d, seed) {
  const r = seeded(seed);
  const phase = [r() * 6, r() * 6, r() * 6, r() * 6];
  const nx = Math.round(w * 11), nz = 16;
  const g = new T.PlaneGeometry(w, d, nx, nz);
  g.rotateX(-PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), out = d / 2 - p.getZ(i);
    const end = Math.min(1, (w / 2 - Math.abs(a)) / 0.7);
    const taper = end * end * (3 - 2 * end);
    const lap = 0.3 + 0.055 * Math.sin(a * 1.15 + phase[0]) + 0.034 * Math.sin(a * 2.7 + phase[1]) + 0.012 * Math.sin(a * 6.9 + phase[2]);
    const reach = 0.46 + 0.12 * Math.sin(a * 0.9 + phase[3]) + 0.05 * Math.sin(a * 3.1 + phase[0]);
    p.setY(i, -0.16 + (lap + 0.16) * taper * Math.exp(-Math.pow(out / reach, 1.5)) + 0.01 * Math.sin(a * 4.3 + out * 7 + phase[2]));
  }
  g.computeVertexNormals();
  const snow = add(scene, mesh(g, white), x, 0, z - d / 2);
  snow.castShadow = snow.receiveShadow = true;
}

// Where a stack w by d comes up through a snowy roof: a soft lip that laps
// the brick, heaped on the uphill side. y is the snow's height at its middle.
function collar(scene, white, x, y, z, w, d, slope) {
  const turns = 96, rings = 12;
  const spots = [], index = [];
  for (let j = 0; j <= rings; j++)
    for (let i = 0; i <= turns; i++) {
      const a = (i / turns) * 2 * PI, s = Math.sin(a), c = Math.cos(a);
      const out = 0.36 * (j / rings) * (1 + 0.16 * Math.sin(3 * a + 1) + 0.07 * Math.sin(7 * a));
      // From just inside the brick outward, its corners rounding off.
      const k = 1 / Math.pow(Math.pow(Math.abs(s) / (w / 2 - 0.02), 6) + Math.pow(Math.abs(c) / (d / 2 - 0.02), 6), 1 / 6);
      const px = s * (k + out), pz = c * (k + out);
      const heap = (0.115 + 0.035 * c + 0.034 * Math.sin(3 * a + 0.4) + 0.02 * Math.sin(7 * a + 2)) * Math.exp(-Math.pow(out / 0.15, 1.6));
      spots.push(px, pz * slope + heap - 0.045 * (j / rings) ** 2, pz);
      if (j < rings && i < turns) {
        const q = j * (turns + 1) + i, up = q + turns + 1;
        index.push(q, up, q + 1, up, up + 1, q + 1);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(spots, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(spots.filter((_, i) => i % 3 !== 1), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const snow = add(scene, mesh(g, white), x, y, z);
  snow.castShadow = snow.receiveShadow = true;
}

// Brick on brick in running bond, tooled joints between, three corbelled
// courses at the top, a cap with its flue tile and flashing at the roof.
function chimney(plank, x, z) {
  const course = 0.082, long = 0.215, joint = 0.011;
  const ring = (y, w, d, shift) => {
    plank("mortar", x, y, z, w - 0.022, course + 0.002, d - 0.022);
    for (const [run, deep, turn] of [[w, d, 0], [d, w, PI / 2]]) {
      const n = Math.round(run / long), step = run / n;
      for (const side of sides)
        for (let i = 0; i < n + (shift ? 1 : 0); i++) {
          const from = Math.max(0, (i - (shift ? 0.5 : 0)) * step), to = Math.min(run, (i + (shift ? 0.5 : 1)) * step);
          const at = (from + to) / 2 - run / 2, off = side * (deep / 2 - 0.045);
          // Corners go to the long faces in one course, the short in the next.
          plank("brick", x + (turn ? off : at), y, z + (turn ? at : off), to - from - joint, course - joint, 0.09, 0, turn);
        }
    }
  };
  let y = 4.5;
  for (let i = 0; i < 27; i++, y += course) ring(y, 0.86, 0.645, i % 2);
  for (const [w, d] of [[0.92, 0.7], [0.98, 0.76], [0.98, 0.76]]) {
    ring(y, w, d, 0);
    y += course;
  }
  plank("mortar", x, y - 0.018, z, 0.9, 0.05, 0.68);
  for (const side of sides) {
    plank("red", x + side * 0.15, y + 0.1, z, 0.03, 0.2, 0.3);
    plank("red", x, y + 0.1, z + side * 0.135, 0.3, 0.2, 0.03);
    plank("snow", x + side * 0.31, y + 0.03, z, 0.25, 0.06, 0.62);
  }
  plank("ink", x, y + 0.12, z, 0.26, 0.1, 0.24);
}

// A night of snow on a roof: rounded at its edges, a little uneven, and
// hanging over the eaves in a soft lip. x, y, z is its middle on the boards.
function drift(scene, white, x, y, z, w, d, tilt, roll, seed) {
  const r = seeded(seed);
  const phase = [r() * 6, r() * 6, r() * 6, r() * 6];
  const nx = Math.round(w * 9), nz = Math.max(10, Math.round(d * 9));
  const g = new T.PlaneGeometry(w, d, nx, nz);
  g.rotateX(-PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getZ(i);
    const edge = Math.min(w / 2 - Math.abs(a), d / 2 - Math.abs(b));
    const swell = 0.024 * Math.sin(a * 1.1 + phase[0] + 0.7 * b) + 0.016 * Math.sin(a * 2.7 - b * 1.9 + phase[1]) + 0.008 * Math.sin(a * 6.1 + b * 4.3 + phase[2]);
    const round = Math.sqrt(Math.max(0, 1 - Math.pow(1 - Math.min(1, edge / 0.17), 2)));
    p.setY(i, (0.145 + swell) * round);
    // The outer rows curl under, so no paper edge shows from below.
    if (edge < 0.001) p.setY(i, -0.03);
    p.setX(i, a + 0.012 * Math.sin(b * 5 + phase[3]) * (edge < 0.2 ? 1 : 0));
    p.setZ(i, b + 0.022 * Math.sin(a * 2.3 + phase[1]) * (edge < 0.2 ? 1 : 0));
  }
  g.computeVertexNormals();
  const snow = add(scene, mesh(g, white), x, y, z);
  snow.rotation.set(tilt, 0, roll, "YXZ");
  snow.castShadow = snow.receiveShadow = true;
  return snow;
}

// One panel seen from the front, set into its opening: an ovolo moulding
// round the edge, a sunk margin, then the raised field in the middle.
function fielded(w, h) {
  const steps = [[0, 0], [0.004, -0.001], [0.01, -0.005], [0.014, -0.011], [0.016, -0.017], [0.022, -0.019], [0.024, -0.026], [0.03, -0.026], [0.082, -0.013], [0.084, -0.008], [0.09, -0.007]];
  const spots = [], uv = [];
  const point = (x, y, z) => {
    spots.push(x, y, z);
    uv.push(0.5 + y / 1.1, 0.5 + x / 0.47);
  };
  const quad = (a, b, c, d) => [a, b, c, a, c, d].forEach((p) => point(...p));
  const ring = ([inset, z]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * (w / 2 - inset), y * (h / 2 - inset), z]);
  for (let i = 1; i < steps.length; i++) {
    const outer = ring(steps[i - 1]), inner = ring(steps[i]);
    for (let k = 0; k < 4; k++) quad(outer[k], outer[(k + 1) % 4], inner[(k + 1) % 4], inner[k]);
  }
  quad(...ring(steps.at(-1)));
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(spots, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// The front door: rails and stiles round four fielded panels, painted the
// green of the porch, with a brass knob, a letter plate and a kick plate.
function entrance(scene, plank, door) {
  const brass = tarnished(standard(0xb98a46, 0.95, 0.3));
  const part = (mat, x, y, z, w, h, d, bevel = 0.006) => {
    const m = add(scene, mesh(softBox(w, h, d, bevel), mat), x, y, z);
    m.castShadow = m.receiveShadow = true;
    return m;
  };
  plank("ink", 0, 1.565, 5.89, 1.46, 2.37, 0.16);
  // Stiles run the full height and the rails are tenoned between them, all
  // in one plane, with a hairline of old paint cracked open at each joint.
  const front = 5.715, thick = 0.05, crack = 0.0014;
  for (const [x, w] of [[-0.565, 0.15], [0.565, 0.15]]) plank("door", x, 1.575, front + thick / 2, 2.26, w, thick, 0, 0, PI / 2);
  for (const [y, h] of [[0.575, 0.26], [1.565, 0.17], [2.635, 0.14]]) plank("door", 0, y, front + thick / 2, 0.98 - crack, h, thick);
  for (const [y, h] of [[1.0925, 0.775], [2.1075, 0.915]]) {
    plank("door", 0, y, front + thick / 2, h - crack, 0.13, thick, 0, 0, PI / 2);
    for (const side of sides) {
      const leaf = add(scene, mesh(fielded(0.425, h), door), side * 0.2775, y, front);
      leaf.rotation.y = PI;
      leaf.castShadow = leaf.receiveShadow = true;
    }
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
  // The kick plate, scuffed dull along its foot and held by eight screws.
  const kicked = tarnished(standard(0x9d7440, 0.92, 0.44));
  part(kicked, 0, 0.56, 5.712, 1.17, 0.145, 0.008, 0.003);
  const slot = standard(0x2a2015, 0.3, 0.7);
  for (let i = 0; i < 8; i++) {
    const x = ((i % 4) - 1.5) * 0.372, y = i < 4 ? 0.503 : 0.617;
    const head = add(scene, mesh(new T.SphereGeometry(0.0075, 16, 8), brass), x, y, 5.7082);
    head.scale.z = 0.32;
    const cut = add(scene, mesh(new T.BoxGeometry(0.011, 0.0014, 0.0008), slot), x, y, 5.7056);
    cut.rotation.z = i * 1.3;
  }
}

function facade(scene, plank, white, door) {
  // Foundation, clapboards and two slopes of the gable.
  plank("rail", 0, 0.2, 6.15, 10.55, 0.55, 0.42);
  clapboards(plank, 0, 6, 42, (y) => 10.36 - Math.max(0, y - 4.45) * 3.65);
  for (const side of sides) {
    plank("trim", side * 2.69, 5.89, 6.7, 6.28, 0.2, 2.6, 0, 0, -side * 0.5);
    drift(scene, white, side * 2.69, 6.0, 6.7, 6.36, 2.7, 0, -side * 0.5, side + 12);
    plank("cream", side * 2.7, 5.74, 5.32, 6.28, 0.19, 0.17, 0, 0, -side * 0.5);
    // The frieze under the eave, which the clapboards' cut ends run up behind.
    plank("white", side * 2.61, 5.69, 5.935 + side * 0.001, 5.95, 0.25, 0.07, 0, 0, -side * 0.5);
    plank("white", side * 5.13, 2.4, 5.936, 4.05, 0.18, 0.12, 0, 0, PI / 2);
    for (const x of [side * 2.03, side * 3.93]) sash(plank, x, 6);
  }
  entrance(scene, plank, door);
  const keyplate = tarnished(standard(0xa07639, 0.8, 0.35));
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
  const notice = add(scene, mesh(new T.PlaneGeometry(0.334, 0.396), printed(pass)), 0.2775, 2.13, 5.707);
  notice.rotation.y = PI;
  notice.rotation.z = -0.053;
  notice.receiveShadow = true;
  add(scene, mesh(new T.SphereGeometry(0.009, 10, 7), keyplate), 0.2775, 2.308, 5.703);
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
  const plate = add(scene, mesh(new T.PlaneGeometry(2.78, 0.554), printed(sign, 0.72)), 0, 3.79, 2.772);
  plate.rotation.y = PI;
  plate.receiveShadow = true;
  // The open belfry and its weathered copper cap.
  plank("white", 0, 7.47, 6.36, 1.2, 0.66, 1.23);
  for (const side of sides)
    for (const fr of sides) plank("white", side * 0.52, 8.47, 6.36 + fr * 0.52, 1.64, 0.115, 0.115, 0, 0, PI / 2);
  for (const y of [7.825, 9.275]) plank("green", 0, y, 6.36, 1.46, 0.12, 1.46);
  // The bell hangs from a headstock between the posts, a rope wheel beside it.
  plank("wood", 0, 9.1, 6.36, 0.98, 0.1, 0.12);
  const gudgeon = standard(0x373638, 0.42, 0.54);
  for (const side of sides) {
    add(scene, mesh(new T.CylinderGeometry(0.022, 0.022, 0.16, 14), gudgeon), side * 0.5, 9.1, 6.36).rotation.z = PI / 2;
    add(scene, mesh(new T.TorusGeometry(0.075, 0.014, 10, 24, PI), gudgeon), side * 0.075, 9.02, 6.36).rotation.y = PI / 2;
  }
  const wheel = add(scene, new T.Group(), 0.4, 9.1, 6.36);
  wheel.rotation.y = PI / 2;
  add(wheel, mesh(new T.TorusGeometry(0.2, 0.013, 10, 40), gudgeon));
  for (let i = 0; i < 6; i++) {
    const spoke = add(wheel, mesh(new T.CylinderGeometry(0.008, 0.008, 0.2, 8), gudgeon), 0.1 * Math.sin((i * PI) / 3), 0.1 * Math.cos((i * PI) / 3), 0);
    spoke.rotation.z = (-i * PI) / 3;
  }
  add(scene, mesh(new T.CylinderGeometry(0.008, 0.008, 1.05, 8), standard(0x9b8a68, 0, 0.95)), 0.4, 8.42, 6.16);
  const bell = add(
    scene,
    mesh(
      lathe([
        [0.315, 0.004],
        [0.335, 0],
        [0.35, 0.012],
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
    8.52,
    6.36,
  );
  // Its mouth is open: the dark inside of the casting, and a clapper.
  add(
    bell,
    mesh(
      lathe([
        [0, 0.47],
        [0.1, 0.46],
        [0.15, 0.4],
        [0.215, 0.13],
        [0.28, 0.06],
        [0.315, 0.004],
      ]),
      standard(0x4a3820, 0.35, 0.72, { side: T.DoubleSide }),
    ),
  );
  add(bell, mesh(new T.CylinderGeometry(0.014, 0.018, 0.42, 12), gudgeon), 0, 0.24, 0);
  add(bell, mesh(new T.SphereGeometry(0.058, 24, 16), gudgeon), 0, 0.02, 0);
  bell.scale.setScalar(0.78);
  bell.castShadow = true;
  for (const [y, c] of [
    [9.82, 0x354b40],
    [9.88, 0xf7faff],
  ]) {
    const cone = add(scene, mesh(new T.ConeGeometry(1.15, 1.1, 4), standard(c)), 0, y, 6.36);
    cone.rotation.y = PI / 4;
  }
}

// The porch: four posts across the front carry its roof, clear of the
// windows behind; a railing closes the front and both ends.
const PORCH = 2.98;
function steps(scene, plank, white) {
  const wide = 2 * PORCH;
  plank("ink", 0, 0.12, 4.52, wide + 0.02, 0.5, 2.5);
  for (let i = 0; i < 14; i++) plank("porch", 0, 0.412, 3.292 + 0.188 * i, wide + 0.32, 0.056, 0.185);
  plank("green", 0, 0.176, 3.187, wide + 0.26, 0.366, 0.083);
  // Upright skirting boards down both ends, into the snow.
  for (const side of sides) {
    for (let i = 0; i < 18; i++) plank("green", side * (PORCH + 0.09), 0.1, 3.3 + 0.146 * i, 0.6, 0.138, 0.035, 0, PI / 2, PI / 2);
    plank("green", side * (PORCH + 0.105), 0.35, 4.54, 2.66, 0.07, 0.045, 0, PI / 2);
  }
  for (let i = 0; i < 2; i++) {
    const y = (i + 1) * 0.146;
    plank("rail", 0, y / 2, 2.675 + i * 0.343, 2.33, y, 0.345);
    plank("porch", 0, y - 0.023, 2.675 + i * 0.343, 2.45, 0.051, 0.36);
    plank("wood", 0, y - 0.026, 2.488 + i * 0.343, 2.45, 0.041, 0.038);
  }
  // A square post on a base block, with a two-step capital under the beam.
  const post = (x, z) => {
    plank("clapboard", x, 1.8, z, 2.72, 0.176, 0.176, 0, 0, PI / 2);
    for (const [y, w, h] of [[0.53, 0.236, 0.18], [0.633, 0.206, 0.03], [3.035, 0.21, 0.035], [3.12, 0.25, 0.09]]) plank("trim", x, y, z, w, h, w);
  };
  const balusters = (x0, x1, z0, z1) => {
    const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.125);
    for (let i = 1; i < n; i++) plank("white", x0 + ((x1 - x0) * i) / n, 0.95, z0 + ((z1 - z0) * i) / n, 0.68, 0.042, 0.042, 0, 0, PI / 2);
  };
  const rail = (x, z, w, turn) => {
    for (const y of [0.61, 1.3]) plank("white", x, y, z, w, 0.07, 0.085, 0, turn);
    plank("green", x, 1.359, z, w, 0.05, 0.14, 0, turn);
    plank("snow", x, 1.402, z, w - 0.02, 0.045, 0.125, 0, turn);
  };
  const front = 3.33, wall = 5.9;
  for (const side of sides) {
    for (const x of [1.31, PORCH]) post(side * x, front);
    // Half posts against the wall, in the pier between the windows.
    plank("white", side * PORCH, 1.8, wall - 0.04, 2.72, 0.176, 0.1, 0, 0, PI / 2);
    for (const [y, w, h] of [[0.53, 0.236, 0.18], [3.12, 0.25, 0.09]]) plank("trim", side * PORCH, y, wall - 0.05, w, h, 0.14);
    rail(side * (1.31 + PORCH) / 2, front, PORCH - 1.31 - 0.17, 0);
    balusters(side * 1.39, side * (PORCH - 0.08), front, front);
    rail(side * PORCH, (front + wall) / 2, wall - front - 0.2, PI / 2);
    balusters(side * PORCH, side * PORCH, front + 0.08, wall - 0.08);
    // Beam ends run back to the wall over the half posts.
    plank("green", side * PORCH, 3.27, (front + wall) / 2 + 0.05, wall - front, 0.21, 0.19, 0, PI / 2);
    // Knee braces, their feet let into the post and their heads into the beam.
    for (const [x, lean] of [[1.31, 1], [PORCH, -1]]) {
      const reach = 0.5, slope = PI / 4;
      const bx = side * (x + lean * (0.088 + reach / 2 - 0.03)), by = 3.165 - reach / 2 + 0.03;
      plank("white", bx, by, front, (reach + 0.09) / Math.cos(slope), 0.085, 0.085, 0, 0, side * lean * slope);
      // Each head bears on a pad nailed under the beam.
      plank("trim", side * (x + lean * (0.088 + reach - 0.03)), 3.153, front, 0.25, 0.026, 0.15);
    }
  }
  plank("green", 0, 3.27, front, wide + 0.2, 0.21, 0.2);
  // Beaded ceiling, roof boards, fascia, and the snow on top.
  for (let i = 0; i < 17; i++) plank("trim", 0, 3.392, 3.2 + 0.158 * i, wide + 0.3, 0.018, 0.152);
  plank("trim", 0, 3.57, 4.48, wide + 0.62, 0.15, 3.09, -0.183);
  plank("cream", 0, 3.31, 2.945, wide + 0.66, 0.17, 0.04);
  drift(scene, white, 0, 3.645, 4.43, wide + 0.76, 3.24, -0.183, 0, 77);
}

export async function schoolhouse(scene) {
  const { plank, m, finish } = await timber(scene);
  fence(plank);
  facade(scene, plank, m.snow, m.door);
  wings(scene, plank, m.snow);
  steps(scene, plank, m.snow);
  finish();
  return m;
}
