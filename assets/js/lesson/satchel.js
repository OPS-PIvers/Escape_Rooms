// Miss Avery's post. The lid folds at both creases, leaving the blue
// carbon and the flap of the outgoing envelope visible in the gusset.
import * as T from "../../vendor/three.module.min.js";
import {
  add,
  mesh,
  softBox,
  frameGeometry,
  printed,
  standard,
  canvasMap,
  seeded,
  speckle,
  contact,
  nameAll,
} from "../kit/craft.js";

function hide(stamp = false) {
  const map = canvasMap(
    440,
    240,
    (ctx, w, h) => {
      const dye = ctx.createRadialGradient(160, 86, 18, 218, 123, 231);
      dye.addColorStop(0, "#a25832");
      dye.addColorStop(0.64, "#804024");
      dye.addColorStop(0.96, "#542918");
      dye.addColorStop(1, "#ab653c");
      ctx.fillStyle = dye;
      ctx.fillRect(0, 0, w, h);
      speckle(ctx, w, h, 13260, ["#3a080629", "#55281845", "#eecf8c35", "#ffdbac29"], 0.88, 118);
      const r = seeded(865);
      for (let i = 0; i < 115; i++) {
        const x = r() * w,
          y = (0.5 + Math.sign(r() - 0.5) * (0.5 - 0.45 * Math.pow(r(), 2))) * h;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + r() * 19 - 4, y + r() * 15 - 3);
        ctx.strokeStyle = "rgba(255,196,133," + r() * 0.36 + ")";
        ctx.lineWidth = r() * 1.8;
        ctx.stroke();
      }
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = "#331709";
      ctx.strokeRect(9, 9, w - 18, h - 18);
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.35;
      ctx.strokeStyle = "#efbf81";
      ctx.strokeRect(9, 9, w - 18, h - 18);
      if (stamp) {
        ctx.font = "bold 24px Georgia";
        ctx.textAlign = "center";
        ctx.fillStyle = "#441e14";
        ctx.fillText("E.  A.", w / 2, 106);
        ctx.fillStyle = "#dbac64";
        ctx.fillText("E.  A.", w / 2, 104);
      }
    },
    1.5,
  );
  return printed(map, 0.46, { bumpMap: map, bumpScale: 0.0007 });
}

export function satchel(scene) {
  const bag = add(scene, new T.Group(), 1.133, 0.876, 3.477);
  bag.rotation.y = Math.PI;
  bag.name = "satchel";
  const leather = hide(),
    seam = standard(0x572a1a),
    brass = standard(0xf3b25b, 0.42, 0.36);
  const panel = (parent, w, h, d, mat, x, y, z, r = 0.003) => add(parent, mesh(softBox(w, h, d, r), mat), x, y, z);
  const back = contact(bag, 0.75, 0.48, 0.005, -0.105);
  back.rotation.x = 0;
  back.position.y = 0.12;
  for (const sign of [-1, 1]) {
    panel(bag, 0.396, 0.26, 0.013, leather, 0, 0.135, sign * 0.063, 0.005);
    panel(bag, 0.02, 0.227, 0.12, seam, 0.18 * sign, 0.136, 0, 0.007);
    panel(bag, 0.015, 0.224, 0.117, leather, 0.189 * sign, 0.137, 0.001, 0.006);
    // A broad strap, curled over the peg rather than embedded in the wall.
    const curve = new T.CatmullRomCurve3(
      [
        [0.194 * sign, 0.189, 0],
        [0.195 * sign, 0.289, 0.001],
        [0.098 * sign - 0.02, 0.604, -0.021],
        [0.02 * sign - 0.046, 0.835, -0.04],
        [-0.046, 0.856, -0.04],
      ].map((p) => new T.Vector3(...p)),
    );
    const strip = new T.TubeGeometry(curve, 32, 0.01, 8);
    const pos = strip.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const line = curve.getPointAt(Math.floor(i / 9) / 32);
      pos.setZ(i, line.z + (pos.getZ(i) - line.z) * 1.52);
      pos.setX(i, line.x + (pos.getX(i) - line.x) * 0.46);
    }
    strip.computeVertexNormals();
    add(bag, mesh(strip, seam));
    // It ends in a brass loop, held by a riveted tab on the gusset.
    const loop = add(bag, mesh(new T.TorusGeometry(0.0185, 0.0024, 10, 32), brass), 0.2 * sign, 0.212, 0);
    loop.rotation.y = Math.PI / 2;
    loop.scale.y = 0.72;
    panel(bag, 0.009, 0.058, 0.03, seam, 0.2005 * sign, 0.177, 0, 0.0035);
    panel(bag, 0.0125, 0.034, 0.034, seam, 0.1965 * sign, 0.233, 0, 0.0045);
    const rivet = add(bag, mesh(new T.SphereGeometry(0.0052, 16, 10), brass), 0.205 * sign, 0.166, 0);
    rivet.scale.x = 0.4;
  }
  panel(bag, 0.386, 0.027, 0.13, seam, 0, 0.014, 0, 0.012);
  // Envelope on the near side. The carbon rises with it as the bag opens.
  const papers = add(bag, new T.Group(), 0, 0.126, 0);
  panel(papers, 0.309, 0.173, 0.049, standard(0x503426), 0, -0.003, -0.026);
  panel(papers, 0.295, 0.182, 0.004, standard(0x354a7c), -0.011, 0.045, 0.008).rotation.z = -0.06;
  const envelope = canvasMap(
    360,
    200,
    (ctx, w, h) => {
      ctx.fillStyle = "#f4e2b9";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#253858";
      ctx.textAlign = "center";
      ctx.font = 'bold 23px "Courier New", monospace';
      ctx.fillText("TO THE EDITOR", w * 0.5, 45);
      ctx.fillStyle = "#944e31";
      ctx.strokeStyle = "#944e31";
      ctx.strokeRect(298, 9, 46, 45);
      ctx.fillRect(303, 14, 36, 35);
      ctx.font = "bold 18px Georgia";
      ctx.fillStyle = "#f6d3a1";
      ctx.fillText("3¢", 321, 37);
    },
    1.3,
  );
  panel(papers, 0.294, 0.174, 0.004, printed(envelope), 0.004, 0.051, 0.033, 0.001).rotation.z = 0.026;
  const hinge = add(bag, new T.Group(), 0, 0.27, -0.064);
  panel(hinge, 0.4, 0.012, 0.146, leather, 0, 0, 0.064, 0.005);
  const flap = add(hinge, new T.Group(), 0, 0, 0.14);
  panel(flap, 0.401, 0.18, 0.014, leather, 0, -0.084, 0, 0.006);
  add(flap, mesh(new T.PlaneGeometry(0.391, 0.17), hide(true)), 0, -0.084, 0.0073);
  for (const x of [-0.122, 0.122]) {
    panel(bag, 0.047, 0.119, 0.011, seam, x, 0.066, 0.072);
    panel(flap, 0.028, 0.235, 0.009, seam, x, -0.112, 0.01);
    panel(flap, 0.023, 0.225, 0.008, leather, x, -0.113, 0.014);
    for (const y of [-0.018, -0.105]) add(flap, mesh(new T.SphereGeometry(0.0047, 12, 8), brass), x, y, 0.018);
    for (const y of [-0.138, -0.16, -0.201]) add(flap, mesh(new T.CircleGeometry(0.0026, 10), seam), x, y, 0.0182);
    add(bag, mesh(frameGeometry(0.046, 0.032, 0.0045, 0.0045), brass), x, 0.077, 0.098);
    panel(bag, 0.005, 0.024, 0.005, brass, x, 0.079, 0.102, 0.002).rotation.x = 0.41;
    panel(bag, 0.043, 0.008, 0.009, brass, x, 0.087, 0.095);
  }
  nameAll(bag);
  let open = 0;
  return (s, dt) => {
    const end = s.bagOpen ? 1 : 0;
    if (end === open) return false;
    open = T.MathUtils.clamp(open + (end ? 1 : -1) * dt * 1.65, 0, 1);
    hinge.rotation.x = -1.65 * T.MathUtils.smoothstep(open, 0.17, 0.94);
    flap.rotation.x = -1.42 * T.MathUtils.smoothstep(open, 0, 0.82);
    papers.position.y = 0.126 + 0.106 * T.MathUtils.smoothstep(open, 0.55, 1);
    return true;
  };
}
