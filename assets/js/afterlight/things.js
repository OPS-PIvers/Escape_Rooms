// What can be carried in Afterlight (kit/things.js), and the puzzle that links
// five of them. Three lamps glow almost the same amber. A hand grating spreads
// their light into lines and shows which one burns a single pure yellow, and
// only by that lamp can the colour board be read.
import * as T from "../../vendor/three.module.min.js";

export const FILE = "assets/afterlight/things.bin";
// The test stand and its board, in the window corner. They face the room.
const STAND = [-3.04, 1.04, -3.03, 0];
const BOARD = [-3.04, 1.04, -3.215, 0];
const SEAT = [STAND[0], STAND[1] + 0.03, STAND[2] - 0.012];
// Wavelengths in nanometres and how strong each line is. A filament has them all.
export const spectra = {
  lampA: { kind: "helium", tint: [1, 0.72, 0.42], lines: [[447, 0.45], [471, 0.2], [492, 0.35], [502, 0.65], [588, 1.5], [668, 0.8]] },
  lampB: { kind: "sodium", tint: [1, 0.6, 0.1], lines: [[589, 2.2]] },
  lampC: { kind: "filament", tint: [1, 0.66, 0.3], lines: Array.from({ length: 38 }, (_, i) => [410 + i * 7.6, 0.24]) },
};
const WORD = "MOTH";
const lamp = (id) => ({
  id, name: "lamp " + id.slice(-1), corner: 0.032, hold: { turn: [0.15, 0.3, 0] },
  text: "A test lamp on a black foot, marked " + id.slice(-1) + ". The maker’s label has worn off. It lights when it stands on the test stand in the window corner.",
});
export const list = [
  {
    id: "grating", name: "the hand grating", home: [3.425, 0.9, 2.35, 0.25], corner: 0.006, foot: [[0, -0.055, 0.034, 0.027, 0.003], [0, 0.009, 0.008, 0.038, 0.007]], show: [Math.PI / 2, 0, 0],
    // Held up to the eye when a lamp is burning in front of you.
    hold: (aimed) => (gazing(aimed) ? { turn: [Math.PI / 2, 0, 0], ...towards(), far: 0.115, centre: [0, 0.0052, -0.055] } : { turn: [0.95, -0.25, 0.15], y: 0.4 }),
    text: "A diffraction grating, three hundred lines to the millimetre, in a brass frame.\nLook at a burning lamp through it, and the lamp’s light spreads out into its separate colours.",
  },
  { ...lamp("lampA"), home: [-3.425, 0.9, -1.55, 1.4] },
  { ...lamp("lampB"), home: [3.4, 0.9, -0.565, -1.7] },
  { ...lamp("lampC"), home: [0.3, 0.919, -0.13, 0.2] },
  { id: "mug", name: "the enamel mug", home: [-3.425, 0.9, 1.4, 0.8], corner: 0.04, hold: { turn: [0.1, 0.5, 0] }, text: "An enamel mug. The tea is cold, but only just." },
  { id: "driver", name: "the screwdriver", home: [3.4, 0.9, 1.65, 0.8], corner: 0.008, shadow: 0.4, show: [1.2, 0, 0], hold: { turn: [1.0, 0.3, 0.2] }, text: "A flat screwdriver. The blade has been ground down to fit one particular screw." },
  { id: "wrench", name: "the adjustable wrench", home: [-0.28, 0.919, -0.48, 1.3], corner: 0.008, shadow: 0.4, show: [1.2, 0, 0], hold: { turn: [1.0, 0.3, 0.2] }, text: "An adjustable wrench. The jaw is set to the size of the relay housing’s nuts." },
  { id: "oiler", name: "the oil can", home: [3.05, 1.04, -3.075, 0.6], corner: 0.046, hold: { turn: [0.1, 0.7, 0] }, text: "Whale oil once, sewing machine oil now. It keeps the shutter gear quiet." },
];
export const sockets = [
  { id: "stand", name: "on the test stand", takes: (id) => id in spectra, at: [...SEAT, 0], reach: 0.09, verb: "Stand it on the test stand", noShadow: true },
];
export const fixtures = [
  { id: "drawer", name: "A reference drawer, open", moved: (s) => s.drawer >= 0 },
  { id: "locker", name: "Kit’s locker, open", moved: (s) => !!s.locker },
  { id: "tray", name: "The film drawer, open", moved: (s) => !!s.tray },
  { id: "lamp", name: "The angle lamp, switched off", moved: (s) => !s.lamp },
];
export const noRest = /door|drawer|tray|mov-|locker|wheel|lid|clipboard|index|scope|bath|rack/;
export const burning = (s) => Object.keys(s?.things ?? {}).find((id) => s.things[id].in === "stand") ?? null;

let state = null,
  eye = null;
const spot = new T.Vector3();
// Where on the screen the burning lamp is, for the film to stand in front of it.
function towards() {
  spot.set(SEAT[0], SEAT[1] + 0.09, SEAT[2]).project(eye);
  const keep = (v, n) => Math.min(n, Math.max(-n, v));
  return { x: keep((spot.x * eye.aspect) / Math.min(1, eye.aspect * 0.8), 0.7), y: -keep(spot.y, 0.6) };
}
// Pointing at the lamp, its stand or the board, or near enough to the lamp.
const ahead = new T.Vector3(), toLamp = new T.Vector3();
function atLamp(hit, s) {
  if (hit.name === "teststand" || hit.name === "colourboard" || hit.thing === burning(s)) return true;
  if (!eye) return false;
  toLamp.set(SEAT[0], SEAT[1] + 0.09, SEAT[2]).sub(eye.position);
  return toLamp.length() < 1.9 && eye.getWorldDirection(ahead).angleTo(toLamp) < 0.13;
}
function gazing(aimed) {
  if (!burning(state) || !aimed || aimed.distance > 2.6) return false;
  return atLamp(aimed, state);
}

// --- Light by its wavelength ----------------------------------------------------------
function colour(nm) {
  let r = 0, g = 0, b = 0;
  if (nm < 440) (r = (440 - nm) / 60), (b = 1);
  else if (nm < 490) (g = (nm - 440) / 50), (b = 1);
  else if (nm < 510) (g = 1), (b = (510 - nm) / 20);
  else if (nm < 580) (r = (nm - 510) / 70), (g = 1);
  else if (nm < 645) (r = 1), (g = (645 - nm) / 65);
  else r = 1;
  const edge = nm < 420 ? 0.35 + (0.65 * (nm - 380)) / 40 : nm > 680 ? 0.35 + (0.65 * (740 - nm)) / 60 : 1;
  return new T.Color(r * edge, g * edge, b * edge);
}

// --- What the grating shows -----------------------------------------------------------
// The film marks its pixels in the stencil. Behind it the burning tube is drawn
// again and again, turned to each side by the angle its wavelength bends.
const LINES = 300e3; // per metre
function spectrum() {
  const group = new T.Group();
  const bar = new T.CylinderGeometry(0.0024, 0.0024, 0.09, 12);
  const bars = [];
  for (let k = 0; k < 80; k++) {
    const m = new T.Mesh(
      bar,
      new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthTest: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: T.EqualStencilFunc }),
    );
    m.renderOrder = 8;
    m.raycast = () => {};
    group.add(m);
    bars.push(m);
  }
  group.visible = false;
  return { group, bars, of: null };
}
function film() {
  const m = new T.Mesh(
    new T.PlaneGeometry(0.05, 0.036),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      stencilWrite: true,
      stencilRef: 1,
      stencilFunc: T.AlwaysStencilFunc,
      stencilZPass: T.ReplaceStencilOp,
      vertexShader: "varying vec3 v;varying vec3 n;varying vec2 q;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;n=normalMatrix*normal;q=uv;gl_Position=projectionMatrix*p;}",
      // A film of colours at a slant, clear and a little dark straight on.
      fragmentShader:
        "varying vec3 v;varying vec3 n;varying vec2 q;void main(){float f=abs(dot(normalize(v),normalize(n)));float w=(1.-f)*9.+q.x*2.2;vec3 c=.5+.5*cos(6.283*(w+vec3(0.,.33,.67)));gl_FragColor=vec4(mix(c*.75,vec3(.02,.025,.03),smoothstep(.55,.97,f)),mix(.55,.5,f));\n#include <colorspace_fragment>\n}",
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, 0.0052, -0.055);
  m.renderOrder = 7;
  return m;
}
export const dress = { grating: (group) => group.add(film()) };
for (const id of Object.keys(spectra))
  dress[id] = (group) => {
    const tube = new T.Mesh(
      new T.CylinderGeometry(0.0085, 0.0085, 0.098, 28),
      new T.ShaderMaterial({
        transparent: true,
        uniforms: { on: { value: 0 }, tint: { value: new T.Vector3(...spectra[id].tint) } },
        vertexShader: "varying vec3 v;varying vec3 n;varying float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);h=position.y;v=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}",
        fragmentShader:
          "uniform float on;uniform vec3 tint;varying float h;varying vec3 v;varying vec3 n;void main(){float f=abs(dot(normalize(v),normalize(n)));float g=smoothstep(.03,.0,abs(normalize(n).x+.55))+.5*smoothstep(.02,.0,abs(normalize(n).x-.72));vec3 hot=mix(tint,vec3(1.,.95,.8),.3*smoothstep(.5,1.,f))*mix(.5,1.08,smoothstep(.049,.026,abs(h)));gl_FragColor=vec4(mix(vec3(.5,.55,.56)+.45*g,hot,on),mix(min(1.,.07+.75*pow(1.-f,2.)+.7*g),mix(1.,.82,f),on));\n#include <colorspace_fragment>\n}",
      }),
    );
    tube.position.y = 0.082;
    tube.name = "";
    tube.userData.tube = true;
    group.add(tube);
  };

// --- The colour board ------------------------------------------------------------------
// Spots of paint in every colour. By white light the colours are shuffled and
// say nothing. What differs is how much of the sodium yellow each paint sends
// back, and that only shows when there is no other light to see by.
// Each letter's strokes on a grid 4 wide and 5 high.
const strokes = {
  M: [[0, 0, 0, 5], [0, 5, 2, 2.4], [2, 2.4, 4, 5], [4, 5, 4, 0]],
  O: [[0.9, 0, 3.1, 0], [3.1, 0, 4, 1.2], [4, 1.2, 4, 3.8], [4, 3.8, 3.1, 5], [3.1, 5, 0.9, 5], [0.9, 5, 0, 3.8], [0, 3.8, 0, 1.2], [0, 1.2, 0.9, 0]],
  T: [[0, 5, 4, 5], [2, 5, 2, 0]],
  H: [[0, 0, 0, 5], [4, 0, 4, 5], [0, 2.5, 4, 2.5]],
};
export function inWord(x, y) {
  // x and y in metres from the middle of the board's face.
  const cell = 0.0165, gap = 0.092;
  for (let k = 0; k < WORD.length; k++) {
    const px = (x - (k - 1.5) * gap) / cell + 2, py = y / (cell * 1.35) + 2.5;
    for (const [ax, ay, bx, by] of strokes[WORD[k]]) {
      const ux = bx - ax, uy = (by - ay) * 1.35, qx = px - ax, qy = (py - ay) * 1.35;
      const t = Math.min(1, Math.max(0, (qx * ux + qy * uy) / (ux * ux + uy * uy)));
      if (Math.hypot(qx - ux * t, qy - uy * t) < 0.5) return true;
    }
  }
  return false;
}
function spots(here) {
  let n = 77;
  const rand = () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0), n / 4294967296);
  const put = [];
  for (let tries = 0; tries < 26000; tries++) {
    const r = tries < 3000 ? 0.0056 : tries < 11000 ? 0.0041 : 0.0028;
    const x = (rand() - 0.5) * (0.392 - 2 * r), y = (rand() - 0.5) * (0.184 - 2 * r);
    if (put.some((p) => (p.x - x) ** 2 + (p.y - y) ** 2 < (p.r + r + 0.0006) ** 2)) continue;
    // Each spot belongs wholly to the word or wholly to the ground.
    const inside = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].filter(([a, b]) => inWord(x + a, y + b)).length;
    if (inside > 0 && inside < 4 && r > 0.003) continue;
    put.push({ x, y, r, inside: inside > 2 });
  }
  const paints = [[0.62, 0.13, 0.1], [0.74, 0.36, 0.09], [0.16, 0.36, 0.2], [0.12, 0.27, 0.47], [0.42, 0.2, 0.42], [0.55, 0.47, 0.16], [0.2, 0.42, 0.44]];
  const mesh = new T.InstancedMesh(
    new T.CircleGeometry(1, 18),
    new T.ShaderMaterial({
      uniforms: { here: { value: here }, tint: { value: new T.Vector3() }, pure: { value: 0 }, lampAt: { value: new T.Vector3(...SEAT).add(new T.Vector3(0, 0.08, 0)) } },
      vertexShader: "attribute vec4 paint;varying vec4 c;varying vec3 at;void main(){c=paint;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);at=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
      fragmentShader:
        "uniform vec4 here;uniform vec3 tint;uniform float pure;uniform vec3 lampAt;varying vec4 c;varying vec3 at;void main(){vec3 d=lampAt-at;float near=.42*.62/(.045+dot(d,d));vec3 room=c.rgb*here.rgb*mix(1.,.14,pure);vec3 lit=mix(c.rgb*tint,vec3(1.,.6,.1)*c.a,pure)*near;vec3 o=1.-exp(-1.15*(room+lit));gl_FragColor=vec4(o,1.);\n#include <colorspace_fragment>\n}",
    }),
    put.length,
  );
  const paint = new Float32Array(put.length * 4), m = new T.Matrix4();
  put.forEach(({ x, y, r, inside }, i) => {
    m.makeScale(r, r, 1).setPosition(x, y, 0);
    mesh.setMatrixAt(i, m);
    const c = paints[Math.floor(rand() * paints.length)], k = 0.7 + rand() * 0.6;
    paint.set([c[0] * k, c[1] * k, c[2] * k, inside ? 0.05 + rand() * 0.05 : 0.5 + rand() * 0.22], i * 4);
  });
  mesh.geometry.setAttribute("paint", new T.InstancedBufferAttribute(paint, 4));
  mesh.raycast = () => {};
  return mesh;
}

export function puzzle({ world, play, toast }) {
  const uniforms = world.uniforms;
  let board, seen, tubes;
  const eyeAt = new T.Vector3(), to = new T.Vector3(), turned = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  return {
    verb(held, hit, s) {
      if (held === "grating" && burning(s) && atLamp(hit, s)) return "Read the lines";
      if (hit.name === "teststand" || hit.name === "colourboard") return held ? "" : hit.name === "teststand" ? "Look at the test stand" : "Look at the colour board";
      return "";
    },
    use(held, hit, s, api) {
      if (held === "grating" && burning(s) && atLamp(hit, s)) {
        toast({
          helium: "Six lines on each side: violet, two blues, green, yellow and red. A gas with several colours in it.",
          sodium: "One yellow line on each side, and nothing else. This lamp has only one colour in it.",
          filament: "A whole rainbow on each side, with no gaps. This is an ordinary hot wire.",
        }[spectra[burning(s)].kind], 5200);
        return true;
      }
      if (hit.name !== "teststand" && hit.name !== "colourboard") return false;
      if (held in spectra && !burning(s)) return api.put({ socket: "stand" });
      const on = burning(s);
      if (hit.name === "teststand") toast(on ? "The lamp burns a steady amber. So do the other two. You would need to spread the light out to tell them apart." : "A socket for a test lamp. A card on the ledge lists three kinds of light.", 5200);
      else if (on && spectra[on].kind === "sodium") {
        toast("By one pure yellow every paint is only light or dark, and the dark spots spell MOTH.", 5600);
      } else toast("Hundreds of spots of paint in every colour. If they say something, this isn’t the light to read it by.", 5200);
      return true;
    },
    moved(id, from, to, s) {
      if (to?.in !== "stand") return;
      play("wire");
      if (spectra[id].kind !== "sodium" || s.boardRead) return;
      s.boardRead = true;
      setTimeout(() => {
        play("success");
        toast("The colours die, and four letters stand up on the board. MOTH. That’s Nell’s painting, from before there was a boat.", 7000);
      }, 900);
    },
    mount(hands, s) {
      state = s;
      hands.still("holder", STAND, "teststand", { corner: 0.005 });
      const face = hands.still("board", BOARD, "colourboard", { corner: 0.004 });
      const card = hands.parts.card;
      card.name = "teststand";
      card.position.set(0, 0.0345, 0.0655);
      hands.parts.holder.parent.add(card);
      card.material.uniforms.here.value = hands.parts.holder.userData.here;
      board = spots(hands.parts.board.userData.here);
      board.position.set(0, 0.125, 0.0076);
      face.add(board);
      seen = spectrum();
      world.scene.add(seen.group);
      eye = world.camera;
      tubes = Object.fromEntries(Object.keys(spectra).map((id) => {
        let tube;
        hands.things.get(id).group.traverse((m) => m.userData.tube && (tube = m));
        return [id, tube];
      }));
    },
    step(s, dt, now, api) {
      state = s;
      const on = burning(s);
      for (const id of Object.keys(spectra)) tubes[id].material.uniforms.on.value = +(id === on);
      const pure = on && spectra[on].kind === "sodium" ? 1 : 0;
      board.material.uniforms.pure.value = pure;
      board.material.uniforms.tint.value.set(...(on ? spectra[on].tint : [0, 0, 0]));
      uniforms.carriedAt.value.set(SEAT[0], SEAT[1] + 0.09, SEAT[2], on ? 0.34 : 0);
      if (on) uniforms.carriedTint.value.set(...spectra[on].tint);
      const show = !!on && api.held === "grating";
      if (show) {
        const { bars } = seen;
        if (seen.of !== on) {
          seen.of = on;
          bars.forEach((b, i) => {
            const line = spectra[on].lines[i >> 1];
            b.visible = !!line;
            if (line) b.material.color.copy(colour(line[0])).multiplyScalar(line[1]);
          });
        }
        eye.getWorldPosition(eyeAt);
        to.set(SEAT[0], SEAT[1] + 0.082, SEAT[2]).sub(eyeAt);
        spectra[on].lines.forEach(([nm], i) => {
          const angle = Math.asin(nm * 1e-9 * LINES);
          for (const side of [0, 1]) bars[i * 2 + side].position.copy(turned.copy(to).applyAxisAngle(up, side ? angle : -angle)).add(eyeAt);
        });
      }
      const changed = seen.group.visible !== show;
      seen.group.visible = show;
      return changed;
    },
  };
}
