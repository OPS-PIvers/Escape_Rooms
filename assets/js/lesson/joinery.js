// Mr Olsen's joinery. Every piece carries its own measure (along the grain,
// across it, through it), so the room's scan of grain is laid at its true
// size, turned to run with the piece, and starts somewhere new on each one.
import * as T from "../../vendor/three.module.min.js";
import { standard } from "../kit/craft.js";
import { GRAINS } from "./grains.js";

let made = 0;
// `lay` gives a point's place along, across and through the piece in metres,
// `size` the piece's length, width and thickness. Without a width there are
// no edges to wear: rails, runners and turnings.
function cut(geometry, lay, size) {
  const { position, normal } = geometry.attributes;
  const at = new Float32Array(position.count * 3), face = new Float32Array(position.count * 3);
  const seed = ((++made * 0.618) % 1) * 9 + 1;
  const measure = new Float32Array(position.count * 4);
  for (let i = 0; i < position.count; i++) {
    at.set(lay(i, position), 3 * i);
    face.set(size.length ? lay(i, normal, true) : [0, 0, 1], 3 * i);
    measure.set([size[0] ?? 0, size[1] ?? 0, size[2] ?? 0, seed], 4 * i);
  }
  geometry.setAttribute("laid", new T.Float32BufferAttribute(at, 3));
  geometry.setAttribute("faced", new T.Float32BufferAttribute(face, 3));
  geometry.setAttribute("measure", new T.Float32BufferAttribute(measure, 4));
  return geometry;
}
// A squared board, with its grain down the longest side.
export function sawn(geometry, w, h, d) {
  const size = [w, h, d], order = [0, 1, 2].sort((a, b) => size[b] - size[a]);
  return cut(geometry, (i, from) => order.map((axis) => from.getComponent(i, axis)), order.map((axis) => size[axis]));
}
// A bent rail of a given length: the grain follows the bend.
export function steamed(geometry, length, r) {
  const { uv } = geometry.attributes;
  return cut(geometry, (i) => [uv.getX(i) * length, uv.getY(i) * Math.PI * 2 * r, 0], []);
}
// Turned on a lathe, the grain up the spindle.
export function spindle(geometry) {
  return cut(geometry, (i, p) => [p.getY(i), p.getX(i), p.getZ(i)], []);
}

// `paint` lays colour over the wood; where hands, boots and rope have been,
// the wood is back.
export function joinery(grain, tint, paint) {
  const material = standard(tint, 0, paint ? 0.46 : 0.4);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: grain };
    if (paint) shader.uniforms.coat = { value: new T.Color(paint) };
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "attribute vec3 laid;\nattribute vec3 faced;\nattribute vec4 measure;\nvarying vec3 vLaid;\nvarying vec3 vFaced;\nvarying vec4 vMeasure;\nvoid main() {\n  vLaid = laid; vFaced = faced; vMeasure = measure;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        `uniform sampler2D grain;${paint ? "\nuniform vec3 coat;" : ""}
        varying vec3 vLaid; varying vec3 vFaced; varying vec4 vMeasure;${GRAINS}
        void main() {`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec3 side = abs(normalize(vFaced));
        bool endOn = vMeasure.x > 0. && side.x > .6;
        float across = side.y > .6 ? vLaid.z : vLaid.y;
        float seed = vMeasure.w, near = 1. - smoothstep(1.6, 6., length(vViewPosition));
        float wander = .012 * (grains(vec3(vLaid.x * 2.3, across * 6., seed * 5.)) - .5);
        vec2 ring = endOn ? vec2(.31, length(vLaid.yz + vec2(.04, -.07)) * 6.) + seed : vec2(vLaid.x * .5, (across + wander) * 2.3) + seed * vec2(1.7, 3.1);
        float bands = texture2D(grain, ring).r * 2.;
        float fibre = endOn ? 1. : texture2D(grain, ring * vec2(3.2, 3.4) + .43).r * 2.;
        float hard = smoothstep(.6, 1.35, bands);
        // Open pores: short dark strokes with the grain.
        float pore = endOn ? smoothstep(.7, .85, grains(vLaid * 900.)) : smoothstep(.66, .84, grains(vec3(vLaid.x * 75., across * 1500., seed * 31.)));
        float patchy = .6 * grains(vec3(vLaid.x * 3., across * 9., seed * 7.)) + .4 * grains(vec3(vLaid.x * 13., across * 34., seed * 11.));
        vec3 timber = diffuseColor.rgb * mix(vec3(.6, .49, .39), vec3(1.1, 1.07, 1.), hard) * (.78 + .22 * fibre) * (1. - .42 * pore * near);
        timber *= .84 + .26 * fract(seed * 7.31) + .2 * (patchy - .5);
        if (endOn) timber *= .62;
        vec3 rim = vec3(1.);
        if (vMeasure.x > 0.) rim = .5 * vMeasure.xyz - abs(vLaid);
        float brink = min(min(rim.y + side.y, rim.z + side.z), rim.x + side.x);
        float knocked = grains(vLaid * vec3(38., 90., 90.) + seed * 13.);
        ${
          paint
            ? `// Brushed coach paint, thin on the arrises and chipped where it's knocked.
        float brush = grains(vec3(vLaid.x * 9., across * 420., seed * 3.));
        float chip = max((1. - smoothstep(.0012, .0052, brink)) * smoothstep(.44, .56, knocked), smoothstep(.81, .85, .55 * knocked + .45 * grains(vLaid * vec3(150., 210., 210.) + seed)));
        vec3 painted = coat * (.86 + .16 * brush + .24 * (patchy - .5)) * (.93 + .09 * fibre);
        painted = mix(painted, painted * vec3(1.22, 1.36, 1.36), .3 * (1. - smoothstep(.001, .007, brink)));
        float bare = chip;
        diffuseColor.rgb = mix(painted, timber * .5, chip);`
            : `// Varnish, amber in the joints and trodden through to grey-white wood.
        float worn = smoothstep(.62, .92, patchy + .16 * fibre * near) * step(.5, side.y + side.z);
        float bare = .75 * worn;
        timber *= mix(vec3(1.), vec3(.55, .42, .32), .7 * (1. - smoothstep(.0, .005, brink)) * (1. - .6 * smoothstep(.45, .6, knocked)));
        timber = mix(timber, dot(timber, vec3(.3, .59, .11)) * vec3(1.24, 1.12, .92), .36 * worn);
        diffuseColor.rgb = timber * mix(1., .72, (1. - smoothstep(0., .05, rim.x)) * step(.001, vMeasure.x));`
        }`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + .34 * bare + .14 * (patchy - .5) + .1 * pore * near, .16, 1.);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          float lift = (${paint ? ".00016 * hard + .0002 * brush - .0005 * chip" : ".00034 * hard + .00012 * fibre - .0002 * pore"});
          vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
          vec3 r1 = cross(py, normal), r2 = cross(normal, px);
          float det = dot(px, r1) * faceDirection;
          vec3 slope = sign(det) * (dFdx(lift) * r1 + dFdy(lift) * r2);
          normal = normalize(abs(det) * normal - slope * near);
        }`,
      );
  };
  material.customProgramCacheKey = () => (paint ? "painted joinery" : "varnished joinery");
  return material;
}
