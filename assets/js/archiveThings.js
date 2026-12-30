// What can be carried in Night Shift (kit/things.js), and the puzzle that links
// four of them: ink on a desk blotter reads right only in the shaving mirror.
// It says what must never be weighed, and the balance on the filing cabinet says why.
import * as T from "../vendor/three.module.min.js";
import { lensGlass, looking } from "./kit/mirror.js";

export const FILE = "assets/archive/things.bin";
// The bar is stamped 7 LB. What it really weighs depends on the case.
export const trueWeight = (s) => [3, 5, 6][s.seed % 3];
const pounds = { pound1: 1, pound2: 2, pound4: 4 };
const weighs = (id, s) => (id === "bar" ? trueWeight(s) : pounds[id] ?? { lens: 0.3, mug: 0.7, tin: 0.4, oiler: 0.9, blotter: 1.3 }[id] ?? 0);

// On the filing cabinet, facing the room.
export const SCALE = [-2.5, 1.52, 0.055, Math.PI / 2];
export const list = [
  {
    id: "lens", name: "the reading glass", home: [0.24, 0.8, -0.485, Math.PI / 2], corner: 0.03, shadow: 0.5, foot: [[0, -0.075, 0.05, 0.05, 0.05], [0, 0.035, 0.007, 0.061, 0.006]], show: [Math.PI / 2, 0, 0],
    hold: { turn: [1.15, 0.1, 0.35], y: 0.42 },
    text: "A brass reading glass with an ebony handle. The rim is worn bright where a thumb rests.",
  },
  {
    id: "blotter", name: "the desk blotter", home: [0.64, 0.8, -1.3, 0.12], corner: 0.01, show: [-1.2, Math.PI / 2, 0],
    hold: (aimed) => (aimed?.thing === "mirror" && aimed.distance < 1.6 ? { turn: [1.15, Math.PI / 2, 0], x: 0.3, y: 0.62, far: 0.3 } : { turn: [0.2, -0.5, 0.05] }),
    text: "A desk blotter, the rocking kind. The last letter it dried has left four lines of ink on the paper, back to front.\nHold it up to a mirror to read them.",
  },
  {
    id: "mirror", name: "the shaving mirror", home: [2.4, 0.907, 2.8, Math.PI + 0.55], corner: 0.058,
    hold: { turn: [0.05, -0.28, 0] },
    text: "A shaving mirror on a nickel stand. Mr Hale likes to look his best for the insurers.",
  },
  {
    id: "bar", name: "the metal sample", home: [1.65, 0.907, 2.462, Math.PI], corner: 0.006, show: [1.1, 0, 0],
    hold: { turn: [0.5, -0.5, 0.05] },
    text: "A cast bar, stamped GUNMETAL, 7 LB. A tag of string on one end says: Argosy, machine parts, for the insurers to see.",
  },
  { id: "pound1", name: "the one-pound weight", home: [-2.53, 1.6666, 0.8, 0], corner: 0.0235, text: "A brass weight for the scales, marked 1 LB." },
  { id: "pound2", name: "the two-pound weight", home: [-0.76, 0.8, -0.56, 0.2], corner: 0.0296, text: "A brass weight for the scales, marked 2 LB." },
  { id: "pound4", name: "the four-pound weight", home: [0.8, 0, 2.55, 2.8], corner: 0.0373, text: "A brass weight for the scales, marked 4 LB. Somebody has been using it to prop the door." },
  { id: "mug", name: "the enamel mug", home: [-0.96, 0.8, -0.8, 0.9], corner: 0.04, hold: { turn: [0.1, 0.5, 0] }, text: "Cold tea in an enamel mug. The last night clerk left in a hurry." },
  { id: "oiler", name: "the oil can", home: [-2.6, 1.52, -1.04, 0.4], corner: 0.046, hold: { turn: [0.1, 0.7, 0] }, text: "An oil can for the clock and the hinges." },
  { id: "tin", name: "the tea tin", home: [-0.85, 0.8, -1.175, 0], corner: 0.05, text: "A tea tin. The last few leaves rattle in the bottom." },
];

export const dress = {
  lens(group) {
    const glass = lensGlass(0.043);
    glass.rotation.x = -Math.PI / 2;
    glass.position.set(0, 0.0062, -0.075);
    group.add(glass);
  },
  mirror(group) {
    const glass = looking(0.0715);
    glass.position.set(0, 0.176, 0.0062);
    group.add(glass);
  },
};

// --- The balance ------------------------------------------------------------------
const ARM = 0.19,
  DROP = 0.27;
export function balance() {
  let group, beam, pans, tilt = 0, speed = 0;
  const v = new T.Vector3();
  const pan = (side) => [side * ARM * Math.cos(tilt), 0.33 - 0.006 - side * ARM * Math.sin(tilt), 0.016];
  function sit(side, dx, dz) {
    const [x, y, z] = pan(side);
    v.set(x + dx, y - DROP + 0.0042, z + dz).applyMatrix4(group.matrixWorld);
    return [v.x, v.y, v.z, SCALE[3]];
  }
  const sockets = [];
  for (const [side, word] of [[-1, "left"], [1, "right"]]) {
    const ids = [0, 1, 2].map((k) => "pan-" + word + "-" + k);
    const whole = "pan-" + word;
    const base = { name: "on the scales", noShadow: true, verb: "Set it on the pan", reach: 0.1 };
    ids.forEach((id, k) => {
      const a = (k / 3) * Math.PI * 2 + Math.PI / 2;
      sockets.push({ ...base, id, with: [whole], takes: (t) => t in pounds, at: () => sit(side, 0.042 * Math.cos(a), 0.042 * Math.sin(a)) });
    });
    sockets.push({ ...base, id: whole, with: ids, takes: (t) => ["bar", "mug", "tin", "oiler", "lens", "blotter"].includes(t), at: () => sit(side, 0, 0) });
  }
  const load = (s, word) => Object.entries(s.things).filter(([, at]) => at.in?.startsWith("pan-" + word)).map(([id]) => id);
  const total = (s, word) => load(s, word).reduce((n, id) => n + weighs(id, s), 0);
  function place() {
    beam.rotation.z = -tilt;
    pans.forEach((p, i) => p.position.set(...pan(i ? 1 : -1)));
  }
  return {
    sockets,
    load,
    mount(hands) {
      group = hands.still("scale", SCALE, "scale", { corner: 0.006 });
      const { parts } = hands;
      const here = parts.scale.userData.here;
      beam = new T.Group();
      beam.position.set(0, 0.33, 0.016);
      beam.add(parts["scale-beam"]);
      const second = parts["scale-pan"].clone();
      pans = [parts["scale-pan"], second];
      group.add(beam, ...pans);
      for (const m of [parts["scale-beam"], ...pans]) {
        m.name = "scale";
        m.material.uniforms.here.value = here;
      }
      place();
      group.updateMatrixWorld(true);
    },
    // Swings to its new rest and settles. True while it moves.
    step(s, dt, still, hands) {
      const goal = 0.17 * Math.tanh((total(s, "right") - total(s, "left")) * 0.55);
      if (still) (tilt = goal), (speed = 0);
      else {
        for (let k = 0; k < 3; k++) {
          speed += ((goal - tilt) * 46 - speed * 3.1) * (dt / 3);
          tilt += speed * (dt / 3);
        }
      }
      const moving = Math.abs(goal - tilt) + Math.abs(speed) > 0.0006;
      if (!moving) tilt = goal;
      if (moving || beam.rotation.z !== -tilt) {
        place();
        group.updateMatrixWorld(true);
        hands.followSockets(sockets.map((k) => k.id));
      }
      return moving;
    },
    // Has the bar been weighed? Alone in one pan, brass in the other, level.
    weighed(s) {
      for (const [a, b] of [["left", "right"], ["right", "left"]]) {
        const bar = load(s, a),
          brass = load(s, b);
        if (bar.length === 1 && bar[0] === "bar" && brass.length && brass.every((id) => pounds[id]) && total(s, a) === total(s, b)) return true;
      }
      return false;
    },
    say(s) {
      const l = load(s, "left"), r = load(s, "right");
      if (!l.length && !r.length) return "A counter balance. Set one thing in each pan and it shows which is heavier.";
      const d = total(s, "right") - total(s, "left");
      return Math.abs(d) < 0.01 ? "The pointer stands at the middle. Both pans weigh the same." : "The " + (d > 0 ? "right" : "left") + " pan is heavier.";
    },
  };
}
export const fixtures = (c) => [
  { id: "drawers", name: "A drawer left open", moved: (s) => s.drawers.length > 0 },
  { id: "cupboard", name: "The sideboard cupboard, open", moved: (s) => s.cupboardOpen },
  { id: "safe", name: "The safe, open", moved: (s) => s.safeOpen },
  { id: "trunk", name: "Hale’s case, open", moved: (s) => s.trunkOpen },
  { id: "clock", name: "The clock’s small door, open", moved: (s) => s.clockOpen },
  { id: "lamp", name: "The desk lamp, switched off", moved: (s) => !s.lamp },
];
