// The school flag and Miss Avery's window pole. The flag hangs limp from a staff
// in an iron stand on the platform: the staff is the window pole, its hook
// hidden under a brass eagle. Once the flag is untied the pole can be
// carried, in both hands where you can see it, and set down anywhere.
//
// s.pole: "flag" (the staff in the stand), "held", or { x, z, y, yaw }
// where it was set down. s.flagDown: the flag is untied and folded.
import * as T from "../../vendor/three.module.min.js";
import { canvasMap, standard } from "../kit/craft.js";

// The stand, on the platform at its east end (Three coordinates).
export const STAND = { x: 3.25, z: -2.25, y: 0.2 };
export const POLE_LENGTH = 2.2;

const oak = () => standard("#8a5a30", 0, 0.5);
const brass = () => standard("#c8a24e", 0.85, 0.32);

// The pole along +y from its foot: oak shaft, brass ferrule, hook at the top.
function makePole() {
  const g = new T.Group();
  const shaft = new T.Mesh(new T.CylinderGeometry(0.014, 0.016, POLE_LENGTH, 12), oak());
  shaft.position.y = POLE_LENGTH / 2;
  g.add(shaft);
  const ferrule = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.05, 12), brass());
  ferrule.position.y = 0.025;
  g.add(ferrule);
  const collar = new T.Mesh(new T.CylinderGeometry(0.017, 0.015, 0.06, 12), brass());
  collar.position.y = POLE_LENGTH - 0.03;
  g.add(collar);
  // The hook: up, over and back down, like a shepherd's crook in brass.
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(0, POLE_LENGTH, 0),
    new T.Vector3(0, POLE_LENGTH + 0.08, 0),
    new T.Vector3(0.035, POLE_LENGTH + 0.12, 0),
    new T.Vector3(0.07, POLE_LENGTH + 0.09, 0),
    new T.Vector3(0.07, POLE_LENGTH + 0.04, 0),
  ]);
  const hook = new T.Mesh(new T.TubeGeometry(curve, 24, 0.0055, 8), brass());
  g.add(hook);
  g.userData.hook = hook;
  return g;
}

// A brass eagle finial: a ball, a body and spread wings.
function makeEagle() {
  const g = new T.Group();
  const b = brass();
  const ball = new T.Mesh(new T.SphereGeometry(0.03, 16, 12), b);
  ball.position.y = 0.03;
  g.add(ball);
  const body = new T.Mesh(new T.SphereGeometry(0.022, 14, 10), b);
  body.scale.set(0.8, 1.6, 1);
  body.position.y = 0.085;
  g.add(body);
  const head = new T.Mesh(new T.SphereGeometry(0.012, 12, 8), b);
  head.position.set(0, 0.125, 0.008);
  g.add(head);
  const wing = new T.Shape();
  wing.moveTo(0, 0);
  wing.quadraticCurveTo(0.05, 0.03, 0.085, 0.075);
  wing.lineTo(0.07, 0.05);
  wing.lineTo(0.075, 0.035);
  wing.lineTo(0.055, 0.025);
  wing.lineTo(0.05, 0.005);
  wing.quadraticCurveTo(0.025, -0.01, 0, -0.01);
  const geo = new T.ExtrudeGeometry(wing, { depth: 0.004, bevelEnabled: false });
  for (const side of [1, -1]) {
    const w = new T.Mesh(geo, b);
    w.scale.x = side;
    w.position.set(0, 0.08, -0.002);
    w.rotation.y = side * 0.25;
    g.add(w);
  }
  // A sleeve that fits over the hook.
  const sleeve = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.13, 12), b);
  sleeve.position.y = -0.065;
  g.add(sleeve);
  return g;
}

// The school flag: green wool with a gold pine, a little slack in the cloth.
// It hangs to the west of the staff (-x), its face toward +z.
function makeFlag() {
  const w = 0.9,
    h = 0.6;
  const map = canvasMap(450, 300, (ctx, cw, ch) => {
    ctx.fillStyle = "#1f4a32";
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = "#d9b45a";
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, cw - 24, ch - 24);
    // A pine tree.
    ctx.fillStyle = "#d9b45a";
    for (let i = 0; i < 4; i++) {
      const y = 50 + i * 38;
      const half = 30 + i * 18;
      ctx.beginPath();
      ctx.moveTo(cw / 2, y - 26);
      ctx.lineTo(cw / 2 + half, y + 30);
      ctx.lineTo(cw / 2 - half, y + 30);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillRect(cw / 2 - 9, 200, 18, 24);
    ctx.font = "bold 30px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("PINE HOLLOW", cw / 2, 262);
  });
  const geo = new T.PlaneGeometry(w, h, 24, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = w / 2 - pos.getX(i); // 0 at the staff, which is on its east edge
    const y = pos.getY(i);
    // Indoors there is no wind: the cloth hangs limp from its ties,
    // gathered into deep vertical pleats, and the free end sags down
    // the staff (the top corner most of all).
    const t = x / w;
    const top = (y + h / 2) / h; // 0 at the bottom edge, 1 at the top
    const fall = Math.min(1, x / 0.12); // the cloth leaves the ties, then falls
    // Out from the staff only a hand's width, then straight down beside it.
    pos.setX(i, w / 2 - (0.05 + 0.07 * Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5)) * fall - x * 0.03);
    // Deep folds that wrap a little round the staff.
    pos.setZ(i, (Math.sin(x * 21 + top * 0.8) * 0.05 + Math.sin(x * 9) * 0.02) * fall);
    // The free width hangs below the ties: the top edge falls furthest.
    pos.setY(i, y - x * (0.55 + 0.35 * top) * fall);
  }
  geo.computeVertexNormals();
  const cloth = new T.Mesh(geo, new T.MeshStandardMaterial({ map, roughness: 0.95, side: T.DoubleSide }));
  // The hoist (the pine side) is at the staff.
  cloth.position.x = -(w / 2 + 0.016);
  // The pleats are made by squeezing X, so the plane's right edge stays at the staff.
  const g = new T.Group();
  g.add(cloth);
  // Cords at the staff.
  for (const y of [h / 2 - 0.03, -h / 2 + 0.03]) {
    const tie = new T.Mesh(new T.TorusGeometry(0.02, 0.004, 6, 14), standard("#e8dfc4", 0, 0.9));
    tie.rotation.x = Math.PI / 2;
    tie.position.y = y;
    g.add(tie);
  }
  return g;
}

function makeStand() {
  const g = new T.Group();
  const iron = standard("#2a2622", 0.6, 0.45);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const leg = new T.Mesh(new T.BoxGeometry(0.03, 0.02, 0.24), iron);
    leg.position.set(Math.sin(a) * 0.1, 0.03, Math.cos(a) * 0.1);
    leg.rotation.set(0.25, a, 0, "YXZ");
    g.add(leg);
    const foot = new T.Mesh(new T.SphereGeometry(0.018, 10, 8), iron);
    foot.position.set(Math.sin(a) * 0.21, 0.012, Math.cos(a) * 0.21);
    g.add(foot);
  }
  const socket = new T.Mesh(new T.CylinderGeometry(0.03, 0.035, 0.22, 16), iron);
  socket.position.y = 0.13;
  g.add(socket);
  return g;
}

// The flag folded into a triangle, with the eagle beside it.
function makeFolded(flag, eagle) {
  const g = new T.Group();
  const tri = new T.Shape();
  tri.moveTo(-0.16, 0);
  tri.lineTo(0.16, 0);
  tri.lineTo(0, 0.16);
  tri.closePath();
  const geo = new T.ExtrudeGeometry(tri, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
  const m = new T.Mesh(geo, standard("#1f4a32", 0, 0.95));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.006;
  g.add(m);
  eagle.position.set(0.24, 0.0, 0.05);
  eagle.rotation.z = Math.PI / 2;
  eagle.position.y = 0.03;
  g.add(eagle);
  return g;
}

export function flagProps(scene, camera) {
  const group = new T.Group();
  scene.add(group);
  const stand = makeStand();
  stand.position.set(STAND.x, STAND.y, STAND.z);
  group.add(stand);
  const pole = makePole();
  group.add(pole);
  const flag = makeFlag();
  const eagle = makeEagle();
  // On the staff: the flag near the top, the eagle over the hook.
  const hung = new T.Group();
  flag.position.y = POLE_LENGTH - 0.42;
  hung.add(flag);
  eagle.position.y = POLE_LENGTH + 0.015;
  hung.add(eagle);
  hung.position.set(STAND.x, STAND.y + 0.08, STAND.z);
  hung.rotation.y = -0.35;
  group.add(hung);
  const looseEagle = makeEagle();
  const folded = makeFolded(makeFlag(), looseEagle);
  folded.position.set(STAND.x - 0.35, STAND.y, STAND.z - 0.1);
  folded.rotation.y = 0.4;
  group.add(folded);
  // Everything on the stand answers to "flag"; the pole on the floor to "pole".
  const name = (o, n) => o.traverse((m) => m.isMesh && (m.name = n));
  name(stand, "flag");
  name(hung, "flag");
  name(folded, "flag");

  let where = null;
  const button = document.querySelector("#setdown");
  const up = new T.Vector3(0, 1, 0);
  function update(s) {
    const at = s.pole || "flag";
    const down = !!s.flagDown;
    hung.visible = !down;
    folded.visible = down;
    // Under the eagle the hook doesn't show.
    pole.userData.hook.visible = at !== "flag" || down;
    const key = typeof at === "string" ? at : JSON.stringify(at);
    if (key === where) return;
    where = key;
    if (button) button.hidden = at !== "held";
    pole.removeFromParent();
    pole.rotation.set(0, 0, 0);
    if (at === "flag") {
      // Standing in the socket.
      pole.position.set(STAND.x, STAND.y + 0.08, STAND.z);
      group.add(pole);
      name(pole, "flag");
    } else if (at === "held") {
      // Carried in both hands, angled up and away to the right: the hook
      // leads, the foot trails behind your shoulder.
      pole.position.set(0.26, -0.36, 0.25);
      pole.quaternion.setFromUnitVectors(up, new T.Vector3(-0.22, 0.3, -1).normalize());
      camera.add(pole);
      name(pole, "");
    } else {
      // Lying on the floor where it was set down, foot at (x, z), running
      // along (dx, dz).
      pole.position.set(at.x, at.y + 0.016, at.z);
      pole.quaternion.setFromUnitVectors(up, new T.Vector3(at.dx, 0, at.dz).normalize());
      group.add(pole);
      name(pole, "pole");
    }
  }
  return { update };
}
