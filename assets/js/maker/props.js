// Notes, envelopes, posters and lockboxes a teacher puts anywhere in a room.
// The paper carries the mission's own words, set in type.
import * as T from "../../vendor/three.module.min.js";
import { add, canvasMap, contact, mesh, printed, softBox, standard } from "../kit/craft.js";
import { envelope, face } from "../kit/binding.js";
import { barrels } from "../kit/combination.js";
import { device, hasDevice, plate } from "./devices.js";
import { ink, inkSize } from "./signs.js";

export const SIZES = { note: [0.15, 0.2], envelope: [0.2, 0.13], poster: [0.46, 0.6], box: [0.17, 0.11], device: [0.42, 0.24], ink: [0.6, 0.18], sight: [0.6, 0.3] };
export const sizeOf = (thing) => (thing.at.look === "ink" ? inkSize(thing) : SIZES[thing.at.look]);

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

// The same machine as on the card, at the size of a wall panel.
const SCALE = 0.072;
build.device = (thing) => {
  const g = new T.Group();
  let made = null;
  if (hasDevice(thing.lock?.kind)) made = device(thing);
  else {
    made = { group: new T.Group(), size: [3.6, 1.6] };
    add(made.group, mesh(softBox(3.9, 1.9, 0.5, 0.12), standard(0x3a4c54, 0.3, 0.46)), 0, 0, -0.26);
    add(made.group, plate(thing.title || "Panel", 3.2, 1.1, { align: "center", big: 74 }), 0, 0, 0.01);
  }
  made.group.scale.setScalar(SCALE);
  const [w, hgt] = made.size;
  const side = hasDevice(thing.lock?.kind) ? 1.05 : 0;
  g.add(made.group);
  made.group.position.set((-side / 2) * SCALE, 0, 0.058);
  if (Math.abs(new T.Vector3(...thing.at.n).normalize().y) > 0.7) {
    // On a table it leans on a stand, like a picture frame.
    made.group.rotation.x = -0.3;
    made.group.position.y = (hgt / 2 + 0.22) * SCALE;
    add(g, mesh(softBox((w + side) * SCALE * 0.7, 0.012, 0.11, 0.004), standard(0x20262b, 0.5, 0.5)), 0, 0.007, 0.01);
    contact(g, (w + side) * SCALE * 1.3, 0.2);
    g.userData.floor = true;
  }
  g.userData.open = (t) => made.light?.(t > 0.4 ? "green" : "");
  return g;
};
build.ink = (thing) => add(new T.Group(), ink(thing, thing.at.show)).parent;

// A paper tag a student hangs on an object. n is its number, if it has one.
export function tag(scene, spot, n) {
  const g = new T.Group();
  const w = 0.075,
    hgt = 0.115;
  const outline = new T.Shape();
  outline.moveTo(-w / 2, -hgt / 2);
  outline.lineTo(w / 2, -hgt / 2);
  outline.lineTo(w / 2, hgt / 2 - 0.022);
  outline.lineTo(w / 2 - 0.02, hgt / 2);
  outline.lineTo(-w / 2 + 0.02, hgt / 2);
  outline.lineTo(-w / 2, hgt / 2 - 0.022);
  outline.closePath();
  const hole = new T.Path();
  hole.absarc(0, hgt / 2 - 0.018, 0.0055, 0, Math.PI * 2, true);
  outline.holes.push(hole);
  const geo = new T.ShapeGeometry(outline, 12);
  const uv = geo.attributes.uv,
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / hgt + 0.5);
  const map = canvasMap(w * 4000, hgt * 4000, (ctx, W, H) => {
    ctx.fillStyle = "#f3c546";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#1b1b1b";
    ctx.lineWidth = 5;
    ctx.strokeRect(20, 130, W - 40, H - 150);
    ctx.fillStyle = "#1b1b1b";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 210px Georgia, serif";
    if (n) ctx.fillText(n, W / 2, H / 2 + 62);
    else {
      ctx.lineWidth = 26;
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(W * 0.27, H * 0.62);
      ctx.lineTo(W * 0.44, H * 0.74);
      ctx.lineTo(W * 0.74, H * 0.45);
      ctx.stroke();
    }
  }, 1);
  const paper = paperOf(map, 0.8);
  paper.side = T.DoubleSide;
  paper.emissiveIntensity = 0.42;
  const card = add(g, mesh(geo, paper));
  const ring = add(g, mesh(new T.TorusGeometry(0.0075, 0.0018, 10, 28), standard(0xc79a4b, 0.9, 0.3)), 0, hgt / 2 - 0.018, 0.001);
  const string = new T.CatmullRomCurve3([new T.Vector3(0, hgt / 2 - 0.018, 0.002), new T.Vector3(0.011, hgt / 2 + 0.02, 0.004), new T.Vector3(0, hgt / 2 + 0.045, -0.002), new T.Vector3(-0.011, hgt / 2 + 0.02, 0.003), new T.Vector3(0, hgt / 2 - 0.018, 0.002)]);
  add(g, mesh(new T.TubeGeometry(string, 40, 0.0013, 8), standard(0xe8e0cc, 0, 0.9)));
  g.position.set(...spot.look);
  // It faces the place where a student stands for this object.
  const out = new T.Vector3(spot.stand[0] - spot.look[0], 0, spot.stand[1] - spot.look[2]).normalize();
  g.position.addScaledVector(out, 0.055);
  g.rotation.y = Math.atan2(out.x, out.z);
  card.rotation.z = ring.rotation.z = 0.05;
  g.traverse((o) => o.isMesh && ((o.name = "tag:" + spot.id), (o.renderOrder = 3)));
  scene.add(g);
  return g;
}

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
    o.geometry.dispose();
    for (const m of [o.material].flat()) {
      m.dispose();
      const map = m.map || m.uniforms?.map?.value;
      if (map?.isCanvasTexture) map.dispose();
    }
  });
}
