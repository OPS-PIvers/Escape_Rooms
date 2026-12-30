// Notes, envelopes, posters and lockboxes a teacher puts anywhere in a room.
// The paper carries the mission's own words, set in type.
import * as T from "../../vendor/three.module.min.js";
import { add, canvasMap, contact, mesh, printed, softBox, standard } from "../kit/craft.js";
import { envelope, face } from "../kit/binding.js";
import { barrels } from "../kit/combination.js";

export const SIZES = { note: [0.15, 0.2], envelope: [0.2, 0.13], poster: [0.46, 0.6], box: [0.17, 0.11] };

function wrap(ctx, text, width, most) {
  const rows = [];
  for (const para of String(text).split("\n")) {
    let row = "";
    for (const word of para.split(/\s+/)) {
      const next = row ? row + " " + word : word;
      if (row && ctx.measureText(next).width > width) {
        rows.push(row);
        row = word;
      } else row = next;
    }
    rows.push(row);
    if (rows.length >= most) break;
  }
  if (rows.length > most) rows.length = most;
  return rows;
}
function sheet(w, hgt, title, text, { ground, ink, big }) {
  return canvasMap(
    w,
    hgt,
    (ctx) => {
      ctx.fillStyle = ground;
      ctx.fillRect(0, 0, w, hgt);
      ctx.fillStyle = ink;
      ctx.textBaseline = "top";
      const m = w * 0.1;
      let y = m * 1.05;
      const size = big ? w * 0.115 : w * 0.082;
      ctx.font = `700 ${size}px Georgia, serif`;
      for (const row of wrap(ctx, title, w - 2 * m, big ? 4 : 2)) {
        ctx.fillText(row, m, y);
        y += size * 1.18;
      }
      y += size * 0.5;
      const body = big ? w * 0.062 : w * 0.058;
      ctx.font = `${body}px Georgia, serif`;
      for (const row of wrap(ctx, text, w - 2 * m, Math.floor((hgt - y - m) / (body * 1.42)))) {
        ctx.fillText(row, m, y);
        y += body * 1.42;
      }
    },
    2,
  );
}
// Paper glows a little, so it reads in the dark corners of a baked room.
const paperOf = (map, roughness) => printed(map, roughness, { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.16 });
const pin = () => {
  const g = new T.Group();
  const head = mesh(new T.SphereGeometry(0.0055, 18, 12), standard(0xb3352c, 0.1, 0.35));
  head.scale.z = 0.72;
  add(g, head, 0, 0, 0.0055);
  return g;
};

const build = {
  note(thing) {
    const [w, hgt] = SIZES.note;
    const g = new T.Group();
    // A sheet that has been handled is never quite flat.
    const paper = new T.PlaneGeometry(w, hgt, 14, 18);
    const p = paper.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / w,
        y = p.getY(i) / hgt;
      p.setZ(i, 0.0016 + 0.007 * Math.max(0, -y + x * 0.6 - 0.42) ** 1.5 * 6 + 0.0009 * Math.sin(y * 5 + x * 2));
    }
    paper.computeVertexNormals();
    const front = paperOf(sheet(300, 400, thing.title || "Note", thing.lock ? thing.lock.ask : thing.text, { ground: "#f6f2e6", ink: "#23262b" }), 0.88);
    front.side = T.DoubleSide;
    add(g, mesh(paper, front));
    return g;
  },
  poster(thing) {
    const [w, hgt] = SIZES.poster;
    const g = new T.Group();
    const map = sheet(460, 600, thing.title || "Poster", thing.lock ? thing.lock.ask : thing.text, { ground: "#e9edf0", ink: "#1f3346", big: true });
    face(g, w, hgt, paperOf(map, 0.8), 0, 0, 0.0024);
    for (const x of [-1, 1]) for (const y of [-1, 1]) add(g, pin(), x * (w / 2 - 0.018), y * (hgt / 2 - 0.018), 0.003);
    return g;
  },
  envelope(thing) {
    const [w, hgt] = SIZES.envelope;
    const g = new T.Group();
    const ink = canvasMap(
      320,
      110,
      (ctx, W, H) => {
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = "#26303d";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "italic 30px Georgia, serif";
        wrap(ctx, thing.title || "Open me", W - 20, 2).forEach((row, i, all) => ctx.fillText(row, W / 2, H / 2 + (i - (all.length - 1) / 2) * 34));
      },
      2,
    );
    const made = envelope(g, { width: w, height: hgt, ink });
    // On a wall the kit's soft shadow would show through the paper.
    made.group.children.filter((o) => o.renderOrder === 1).forEach((o) => o.removeFromParent());
    g.userData.open = made.open;
    return g;
  },
  box(thing) {
    const [w, hgt] = SIZES.box;
    const d = 0.12;
    const g = new T.Group();
    const steel = standard(0x39444c, 0.45, 0.42),
      dark = standard(0x20262b, 0.5, 0.5);
    add(g, mesh(softBox(w, hgt * 0.68, d, 0.007), steel), 0, hgt * 0.34 + 0.002, 0);
    const lid = add(g, new T.Group(), 0, hgt * 0.7, -d / 2 + 0.004);
    add(lid, mesh(softBox(w + 0.004, hgt * 0.3, d + 0.004, 0.007), steel), 0, hgt * 0.15, d / 2 - 0.004);
    const handle = add(lid, mesh(new T.TorusGeometry(0.024, 0.0036, 12, 36, Math.PI), dark), 0, hgt * 0.3, d / 2);
    handle.scale.y = 0.62;
    add(g, mesh(softBox(0.09, 0.034, 0.016, 0.004), dark), 0, hgt * 0.42, d / 2 + 0.004);
    const lock = add(g, new T.Group(), 0, hgt * 0.42 - 0.002, d / 2 - 0.012);
    lock.scale.setScalar(0.82);
    barrels(lock, "maker-prop")([4, 1, 7, 2]);
    contact(g, w * 1.35, d * 1.5);
    g.userData.open = (t) => (lid.rotation.x = -1.75 * t);
    g.userData.floor = true;
    return g;
  },
};

// Puts one in the scene: p is where it touches, n the way the surface faces.
export function place(scene, thing) {
  const { p, n, look, turn = 0 } = thing.at;
  const made = build[look](thing);
  const g = new T.Group();
  g.add(made);
  const normal = new T.Vector3(...n).normalize();
  g.position.set(...p).addScaledVector(normal, 0.0015);
  if (made.userData.floor) {
    // A box stands up whatever it is put on.
    g.rotation.y = Math.abs(normal.y) > 0.7 ? turn : Math.atan2(normal.x, normal.z);
    if (Math.abs(normal.y) <= 0.7) g.position.addScaledVector(new T.Vector3(normal.x, 0, normal.z).normalize(), 0.066);
  } else if (Math.abs(normal.y) > 0.7) {
    g.rotation.set(-Math.PI / 2, 0, turn, "YXZ");
    g.rotation.set(0, 0, 0);
    g.rotateY(turn);
    g.rotateX(-Math.PI / 2);
  } else g.lookAt(g.position.clone().add(normal));
  g.traverse((o) => {
    if (o.isMesh) o.name = "maker:" + thing.id;
  });
  g.userData = { thing: thing.id, open: made.userData.open };
  scene.add(g);
  return g;
}
export function remove(scene, group) {
  scene.remove(group);
  group.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of [o.material].flat()) if (m.map?.isCanvasTexture) m.map.dispose();
  });
}
