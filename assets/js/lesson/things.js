// What can be carried in The Last Lesson (kit/things.js), and the puzzle that
// links five of them: a magnet tied to twine brings a key up from the cellar
// drain, and the key opens the dinner pail Walter left behind in 1947.
import * as T from "../../vendor/three.module.min.js";

export const FILE = "assets/lesson/things.bin";
// The cellar drain (art/last_lesson/cellar.py).
const DRAIN = new T.Vector3(-2.02, -2.6, -1.62);
const overDrain = (hit) => hit?.point && hit.point.distanceTo(DRAIN) < 0.2;

export const list = [
  {
    id: "magnet", name: "the horseshoe magnet", home: [1.8, 0.96, -2.55, 0.25], corner: 0.03,
    parts: { line: [0, 0, 0], keeper: [0, 0, 0] }, show: [0.9, 0, 0], hold: { turn: [0.75, -0.4, 0] },
    text: (s) => (s.tied ? "The magnet, tied to the end of the twine. It would go down a narrow hole." : "A horseshoe magnet from the science shelf. An iron bar sits across the ends to keep it strong. Slide the bar off and it pulls hard."),
  },
  {
    id: "twine", name: "the ball of twine", home: [-4.92, 0.76, -0.45, 0.4], corner: 0.03, hidden: (s) => !!s.tied,
    text: "Miss Avery’s twine for the book parcels. There are yards of it left.",
  },
  {
    id: "key", name: "the small key", home: [-1.79, -2.6, -1.5, 0.7], corner: 0.01, shadow: 0.3, show: [1.1, 0, 0], hold: { turn: [1.0, -0.3, 0.1], y: 0.45 },
    hidden: (s) => !s.keyOut || !!s.pailOpen,
    text: "A steel key, small enough for a padlock. The card tag has run in the wet, but you can still read two letters: W. P.",
  },
  {
    id: "pail", name: "the dinner pail", home: [-0.6, -1.721, -3.465, 0.02], corner: 0.03,
    parts: { "pail-lid": [0, 0.1095, -0.0655], "pail-lock": [0, 0.094, 0.0693], cards: [0, 0.0075, 0] }, show: (s) => [s.pailOpen ? 1.05 : 0.7, 0, 0], hold: { turn: [0.35, -0.45, 0] },
    text: (s) =>
      s.pailOpen
        ? "Walter’s dinner pail. A pack of spelling cards lies in the bottom, tied with string: “for Ruth to win”."
        : "A blue dinner pail with W. PRUITT on the lid, and a padlock through the hasp.\nMr Olsen has painted on the front: “key went down floor drain, June ’47”. The boy never came back for his pail.",
  },
  { id: "eraser", name: "the chalk eraser", home: [3.91, 0.95, -2.2, Math.PI / 2], corner: 0.006, hold: { turn: [0.5, -0.6, 0.1] }, text: "A blackboard eraser. Somebody has clapped it clean." },
  { id: "marbles", name: "the bag of marbles", home: [0.93, 0.442, 2.65, 0.3], corner: 0.036, text: "A bag of marbles, heavier than it looks. Whoever left it has been grown up for years." },
  { id: "apple", name: "the apple", home: [1, 0.4425, 0.79, 0], corner: 0.034, text: "An apple for Miss Avery. Somebody lost their nerve and left it on the seat." },
  { id: "slate", name: "the slate", home: [-5.72, 1.28, 0.33, 0.12], corner: 0.006, show: [1.25, 0, 0], hold: { turn: [1.05, -0.2, 0.05] }, text: "A school slate in a wooden frame. It was old when the school was new." },
  { id: "hammer", name: "the claw hammer", home: [-0.05, -2.6, -2.05, 1.1], corner: 0.01, shadow: 0.35, show: [1.2, 0, 0], hold: { turn: [1.0, 0.35, 0.2] }, text: "Mr Olsen’s other claw hammer. The handle has been replaced twice." },
  { id: "mug", name: "the enamel mug", home: [-1.0, -1.721, -3.225, 2], corner: 0.04, hold: { turn: [0.1, 0.5, 0] }, text: "Mr Olsen’s coffee mug. It has not been washed since the war." },
];
export const sockets = [];
export const fixtures = [
  { id: "lids", name: "A desk lid left up", moved: (s) => s.lids.length > 0 },
  { id: "map", name: "The wall map, pulled down", moved: (s) => s.map },
  { id: "drawers", name: "A catalogue drawer left open", moved: (s) => s.drawers.length > 0 },
  { id: "drawer", name: "The teacher’s drawer, open", moved: (s) => s.drawerOpen },
  { id: "cart", name: "The RETURNS cart, rolled away", moved: (s) => s.cartMoved },
  { id: "trapdoor", name: "The trapdoor, open", moved: (s) => s.trapOpen },
  { id: "hatch", name: "The attic hatch, open", moved: (s) => s.hatchOpen },
  { id: "pole", name: "The window pole, off its stand", moved: (s) => s.pole !== "flag" && s.pole !== "stand" },
];
export const dress = {};
// Lids, drawers and the cart move, so nothing can be stood on them.
export const noRest = /lid|door|drawer|hatch|cart|map|globe|trunk|floorboard|bricks|capsule|tin|chair|gramophone|bookcase|sleigh/;

export const doc = [
  "Walter’s dinner pail",
  '<p>Under a waxed-paper wrapper is a pack of cards tied with string. Each one has a hard word on the front, in a boy’s careful capitals, and a trick for remembering it on the back.</p><p class="hand">Ruth, these are the ones that catch me out. If I go down first, you’ll need them. Friday 6 June. &nbsp; Walter</p><p>The bee was the next day.</p>',
  "paper",
];

export function puzzle({ sound, toast, read }) {
  let swing = 0;
  return {
    verb(held, hit, s) {
      if (overDrain(hit) && !s.keyOut) return held === "magnet" && s.tied ? "Lift the grate and lower the magnet" : held ? "" : "Look down the drain";
      if (held === "twine" && hit.thing === "magnet") return "Tie the twine to the magnet";
      if (held === "magnet" && hit.thing === "twine") return "Tie the magnet to the twine";
      if (held === "key" && hit.thing === "pail" && !s.pailOpen) return "Unlock the pail";
      return "";
    },
    use(held, hit, s, api) {
      if (overDrain(hit) && !s.keyOut) {
        if (held === "magnet" && s.tied) {
          s.keyOut = true;
          sound("rung");
          setTimeout(() => sound("take"), 700);
          toast("You lift the grate and let out the twine. Click. A small key comes up, and you set the grate back.", 5200);
          api.refresh();
          return true;
        }
        if (held) {
          if (held === "magnet") toast("The grate lifts out, but drop the magnet in and you would never get it back. It needs a line.");
          else return false;
          return true;
        }
        toast("Something small shines at the bottom, far past your fingers. It looks like steel.");
        return true;
      }
      if ((held === "twine" && hit.thing === "magnet") || (held === "magnet" && hit.thing === "twine")) {
        s.tied = true;
        sound("paper");
        if (held === "twine") api.spend();
        else api.refresh();
        toast("You slide off the iron bar. Three turns and a good knot, and the magnet is on a line.");
        return true;
      }
      if (held === "key" && hit.thing === "pail" && !s.pailOpen) {
        s.pailOpen = true;
        sound("open");
        api.spend();
        setTimeout(() => read("pail"), 1300);
        return true;
      }
      if (!held && hit.thing === "pail" && s.pailOpen && !s.seen.includes("pail")) return read("pail"), true;
      return false;
    },
    // The lid swings up once the padlock is off.
    step(s, dt, now, api) {
      const { line, keeper, cards, "pail-lid": lid, "pail-lock": lock } = api.parts;
      line.visible = !!s.tied;
      // The iron bar across the poles comes off when there is work to do.
      keeper.visible = !s.tied;
      cards.visible = !!s.pailOpen;
      lock.visible = !s.pailOpen;
      const goal = s.pailOpen ? 1.95 : 0;
      const before = swing;
      swing = Math.abs(goal - swing) < 0.004 || dt > 1 ? goal : swing + (goal - swing) * (1 - Math.exp(-5.5 * dt));
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) swing = goal;
      lid.rotation.x = -swing;
      return swing !== before;
    },
  };
}
