// What can be carried in the museum (kit/things.js): a hands-on table in the
// hall with four rocks and the three things a geologist tests them with. The
// tests tell the rocks apart, and each has a place in the tray.
import * as T from "../../vendor/three.module.min.js";
import { lensGlass } from "../kit/mirror.js";
import { added } from "./walk.js";

export const FILE = "assets/second_copy/things.bin";
const TOP = 0.8;
// The table in the hall, its long side to the way in.
export const TABLE = [1.9, 0, -17.2, 0];
const on = (dx, dz, yaw = 0) => [TABLE[0] + dx, TOP, TABLE[2] + dz, yaw];
const TRAY = on(0, -0.14);
const rocks = ["hematite", "taconite", "agate", "limestone"];
export const list = [
  { id: "taconite", name: "the gray rock", home: on(-0.42, 0.1, 0.4), corner: 0.025, text: "A heavy gray rock with thin dark bands. It is hard enough to scratch steel." },
  { id: "limestone", name: "the pale rock", home: on(-0.26, 0.17, 1.2), corner: 0.025, text: "A pale rock, light for its size, with a dusty feel." },
  { id: "hematite", name: "the dark red rock", home: on(-0.1, 0.09, 2.2), corner: 0.025, text: "A dark rock, heavier than it looks. It leaves a little red on your fingers." },
  { id: "agate", name: "the smooth rock", home: on(0.05, 0.18, 0.2), corner: 0.025, text: "A smooth rock the size of an egg, sawn flat on one side and polished." },
  { id: "magnet", name: "the bar magnet", home: on(0.18, 0.08, 0.5), corner: 0.004, shadow: 0.62, show: [0.9, 0, 0], hold: { turn: [0.8, -0.4, 0] }, text: "A bar magnet, for finding iron.\nHold it to a rock." },
  { id: "tile", name: "the streak tile", home: on(0.33, 0.17, -0.2), corner: 0.004, shadow: 0.6, show: [1.2, 0, 0], hold: { turn: [0.95, -0.3, 0.05] }, text: "A tile of unglazed white china. Drag a rock across it and look at the color of the line.\nThe streak tells you more than the outside of the rock does." },
  { id: "lens", name: "the magnifying glass", home: on(0.46, 0.12, 0.25), corner: 0.03, shadow: 0.5, foot: [[0, -0.075, 0.05, 0.05, 0.05], [0, 0.035, 0.007, 0.061, 0.006]], show: [Math.PI / 2, 0, 0], hold: { turn: [1.15, 0.1, 0.35], y: 0.42 }, text: "A magnifying glass for looking at the grain of a rock." },
];
export const sockets = rocks.map((id, k) => ({
  id: "tray-" + id,
  name: "in the wrong place in the tray",
  takes: (rock) => rocks.includes(rock),
  at: [TRAY[0] + ((k - 1.5) * 0.62) / 4, TOP + 0.008, TRAY[2] - 0.012, 0.3],
  reach: 0.07,
  verb: "Set it in the tray",
  right: (rock) => rock === id,
}));
export const sorted = (s) => rocks.every((id) => s.things?.[id]?.in === "tray-" + id);
export const fixtures = [];
export const noRest = /door|drawer|lid|wheel|dial|lever|cart/;

const tests = {
  magnet: {
    verb: "Hold the magnet to it",
    taconite: "Snap. The magnet jumps to the rock and holds on. There is iron in this one that a magnet can feel.",
    hematite: "Nothing. There may be iron in it, but not the kind that pulls on a magnet.",
    agate: "Nothing. The magnet slides off.",
    limestone: "Nothing. The magnet slides off.",
  },
  tile: {
    verb: "Drag it across the tile",
    hematite: "A bright rust-red line, far brighter than the rock itself. That is how you know it is iron rust all the way through.",
    taconite: "A thin dark gray line.",
    agate: "No line at all. The rock scratches the tile. It is harder than china.",
    limestone: "A white line on a white tile. You can feel it better than you can see it.",
  },
  lens: {
    verb: "Look at it through the glass",
    agate: "Bands inside bands, red and white and orange, like the rings of a tree. They filled a bubble in old lava, one coat at a time.",
    limestone: "Tiny pieces of shell, packed together. This was the bottom of a warm, shallow sea.",
    taconite: "Grey grains with dark sparks in them, in layers as thin as paper.",
    hematite: "Dull and fine, with red dust in every crack.",
  },
};
// The marks the rocks have left on the tile.
const STREAK = { hematite: [0.42, 0.1, 0.06], taconite: [0.2, 0.2, 0.21], limestone: [0.97, 0.97, 0.95] };
const lines = {};
// The sheen of the sawn, polished face: it slides as the stone turns.
const SHEEN = {
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  vertexShader: "varying vec3 n;varying vec3 v;varying vec2 q;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;n=normalMatrix*vec3(position.xy*7.,1.);q=uv*2.-1.;gl_Position=projectionMatrix*p;}",
  fragmentShader:
    "varying vec3 n;varying vec3 v;varying vec2 q;void main(){vec3 N=normalize(n),V=normalize(v),r=reflect(-V,N);float a=dot(r,normalize(vec3(-.35,.5,.8)));float shine=.55*smoothstep(.9,.985,a)+.14*smoothstep(.2,.95,a)+.4*pow(1.-max(0.,dot(N,V)),3.);gl_FragColor=vec4(vec3(1.,.97,.92)*shine*(1.-smoothstep(.7,1.,length(q)))*.3,1.);\n#include <colorspace_fragment>\n}",
};
export const dress = {
  agate(group) {
    const face = new T.Mesh(new T.CircleGeometry(1, 64).scale(0.0357, 0.028, 1), new T.ShaderMaterial(SHEEN));
    face.position.set(0, 0.0292, 0);
    face.rotation.x = -0.5;
    face.translateZ(0.0012);
    group.add(face);
  },
  lens(group) {
    const glass = lensGlass(0.043);
    glass.rotation.x = -Math.PI / 2;
    glass.position.set(0, 0.0062, -0.075);
    group.add(glass);
  },
  tile(group, parts) {
    const here = { value: parts.tile.userData.here };
    Object.entries(STREAK).forEach(([id, c], k) => {
      const m = new T.Mesh(
        new T.PlaneGeometry(0.062, 0.0065),
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -4,
          uniforms: { here, ink: { value: new T.Vector3(...c) } },
          vertexShader: "varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
          // Dry and broken at the edges, fading out where the rock lifted off.
          fragmentShader:
            "uniform vec4 here;uniform vec3 ink;varying vec2 q;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float s(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){float e=abs(q.y-.5)*2.;float a=smoothstep(1.,.45,e+.5*s(q*vec2(26.,5.))-.2)*(.55+.45*s(q*vec2(120.,16.)))*smoothstep(0.,.05,q.x)*smoothstep(1.,.6,q.x);vec3 o=1.-exp(-1.15*ink*here.rgb);gl_FragColor=vec4(o,a);\n#include <colorspace_fragment>\n}",
        }),
      );
      m.rotation.set(-Math.PI / 2, 0, 0.1 - k * 0.12);
      m.position.set(-0.006 + k * 0.004, parts.tile.geometry.boundingBox.max.y + 0.0004, -0.017 + k * 0.016);
      m.visible = false;
      group.add((lines[id] = m));
    });
  },
};

export function puzzle({ sound, toast }) {
  // Either one may be in the hand and the other on the table.
  const pair = (held, hit) => {
    const a = held, b = hit.thing;
    if (tests[a] && rocks.includes(b)) return [a, b];
    if (tests[b] && rocks.includes(a)) return [b, a];
    return null;
  };
  return {
    verb(held, hit) {
      const p = held && pair(held, hit);
      if (p) return tests[p[0]].verb;
      return !held && /^(touchtable|tray)$/.test(hit.name) ? "Look at the rock table" : "";
    },
    use(held, hit, s) {
      const p = held && pair(held, hit);
      if (p) {
        const [tool, rock] = p;
        toast(tests[tool][rock]);
        sound(tool === "magnet" ? (rock === "taconite" ? "latch" : "put") : tool === "tile" ? "chalk" : "glass");
        if (tool === "tile" && lines[rock] && !s.streaks?.includes(rock)) (s.streaks ??= []).push(rock);
        return true;
      }
      if (!held && /^(touchtable|tray)$/.test(hit.name)) {
        toast(sorted(s) ? "Every rock is in its own place in the tray." : "Four rocks from Minnesota, and a tray with four names. The magnet, the tile and the glass will tell you which is which.");
        return true;
      }
      return false;
    },
    moved(id, from, to, s) {
      if (!to?.in || !sorted(s) || s.rocksSorted) return;
      s.rocksSorted = true;
      sound("chime");
      toast("Four rocks, four names, all in the right places. The next class will find them the way you left them.");
    },
    mount(hands) {
      hands.still("table", TABLE, "touchtable", { corner: 0.1, shadow: 0.42, soft: 0.22 });
      hands.still("tray", TRAY, "tray", { corner: 0.004, shadow: 0.4 });
      added.push({ x0: TABLE[0] - 0.55, x1: TABLE[0] + 0.55, z0: TABLE[2] - 0.28, z1: TABLE[2] + 0.28 });
    },
    step(s) {
      for (const id in lines) lines[id].visible = !!s.streaks?.includes(id);
      return false;
    },
  };
}
