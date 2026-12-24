// Moving items share the eye, axes and metre scale of art/night_shift.
// The vault is built in local wall coordinates and mounted facing west.
import * as T from "../vendor/three.module.min.js";

// Local helpers differ on purpose from the shared ones; use kit/craft.js for new work.
const tau = Math.PI * 2;
function canvasMap(size, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  paint(ctx, size);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function group(parent, x, y, z) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function part(parent, x, y, z, shape, material) {
  const m = new T.Mesh(shape, material);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const standard = (color, metalness = 0.1, roughness = 0.48, props = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...props });
const brass = standard(0xd59e59, 0.79, 0.31);
// Turned and lacquered brass, for the pieces a hand goes to: nearly all of
// what you see in it is the room.
const polished = standard(0xc9924a, 1, 0.27, { envMapIntensity: 1.5 });
const worked = standard(0x9a6a33, 0.96, 0.36, { envMapIntensity: 1.35 });
const patina = standard(0x886335, 0.87, 0.45);
const ebony = standard(0x1c1512, 0.25, 0.38);
const steel = standard(0x77736d, 0.74, 0.28);
const enamel = standard(0x172123, 0.56, 0.33);
const block = new T.BoxGeometry();
const knurl = new T.CylinderGeometry(0.0026, 0.0026, 0.036, 6);
function box(p, x, y, z, w, h, d, m) {
  const o = part(p, x, y, z, block, m);
  o.scale.set(w, h, d);
  return o;
}
function slab(p, x, y, z, w, h, d, m, r) {
  const a = w / 2,
    b = h / 2;
  const outline = new T.Shape();
  outline.moveTo(-a + r, -b);
  outline.lineTo(a - r, -b);
  outline.quadraticCurveTo(a, -b, a, -b + r);
  outline.lineTo(a, b - r);
  outline.quadraticCurveTo(a, b, a - r, b);
  outline.lineTo(-a + r, b);
  outline.quadraticCurveTo(-a, b, -a, b - r);
  outline.lineTo(-a, -b + r);
  outline.quadraticCurveTo(-a, -b, -a + r, -b);
  return part(
    p,
    x,
    y,
    z,
    new T.ExtrudeGeometry(outline, {
      depth: d,
      bevelSize: r * 0.35,
      bevelThickness: r * 0.28,
      bevelSegments: 3,
      curveSegments: 6,
    }),
    m,
  );
}
function disc(p, x, y, z, r, d, m, n = 48) {
  const o = part(p, x, y, z, new T.CylinderGeometry(r, r, d, n), m);
  o.rotation.x = Math.PI / 2;
  return o;
}
// A piece off the lathe, its axis toward the viewer. profile lists radius and
// depth from the back edge to the middle of the face.
function turning(p, x, y, z, profile, m, n = 96) {
  const points = profile.map(([r, d]) => new T.Vector2(Math.max(r, 1e-5), d));
  // A corner is a corner: every flat gets normals of its own.
  const shape = new T.LatheGeometry(points, n).toNonIndexed();
  const at = shape.attributes.position,
    normals = new Float32Array(at.count * 3),
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  for (let i = 0; i < at.count; i += 3) {
    a.fromBufferAttribute(at, i);
    b.fromBufferAttribute(at, i + 1).sub(a);
    c.fromBufferAttribute(at, i + 2).sub(a);
    b.cross(c).normalize();
    // Around the axis the surface stays round.
    const out = Math.hypot(b.x, b.z) * Math.sign(b.x * a.x + b.z * a.z || 1);
    for (let k = 0; k < 3; k++) {
      const vx = at.getX(i + k),
        vz = at.getZ(i + k),
        r = Math.hypot(vx, vz);
      const flat = r < 1e-4;
      normals.set(
        flat ? [0, 1, 0] : [(vx / r) * out, b.y, (vz / r) * out],
        (i + k) * 3,
      );
    }
  }
  shape.setAttribute("normal", new T.BufferAttribute(normals, 3));
  const o = part(p, x, y, z, shape, m);
  o.rotation.x = Math.PI / 2;
  return o;
}
function rim(p, x, y, z, r, d, m) {
  return part(p, x, y, z, new T.TorusGeometry(r, d, 10, 64), m);
}
// Etched borders and a deliberately irregular coat of black japanning.
function safeFinish() {
  return canvasMap(1024, (ctx, w) => {
    let seed = 917;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    const g = ctx.createLinearGradient(0, 0, w, w);
    g.addColorStop(0, "#30403e");
    g.addColorStop(0.54, "#182427");
    g.addColorStop(1, "#132021");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
    for (let i = 0; i < 1600; i++) {
      const x = rand() * w,
        y = rand() * w;
      ctx.fillStyle = "rgba(142,132,106,.053)";
      ctx.fillRect(x, y, rand() ** 5 * 55, 1 + rand() * 1.7);
    }
    ctx.strokeStyle = ctx.fillStyle = "#c79a54";
    for (let n of [26, 36, 64]) {
      ctx.lineWidth = n === 36 ? 5 : 2;
      ctx.strokeRect(n, n, w - n * 2, w - n * 2);
    }
    for (let j = 0; j < 4; j++) {
      ctx.save();
      ctx.translate(w / 2, w / 2);
      ctx.rotate((j * Math.PI) / 2);
      ctx.translate(-w / 2, -w / 2);
      for (let k of [63, 75, 111]) {
        ctx.beginPath();
        ctx.arc(64, 64, k, 0, Math.PI / 2);
        ctx.stroke();
      }
      ctx.translate(94, 94);
      ctx.rotate(Math.PI / 4);
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.ellipse(16, 0, 16, 4, 0, 0, tau);
        ctx.fill();
        ctx.rotate(Math.PI / 4);
      }
      ctx.restore();
    }
    ctx.textAlign = "center";
    ctx.font = "bold 94px Georgia,serif";
    ctx.fillText("S T E R L I N G", 512, 228);
    ctx.font = "29px Georgia,serif";
    ctx.fillText("S A F E    &    L O C K    C O.", 512, 282);
    ctx.font = "27px Georgia,serif";
    ctx.fillText("L O N D O N", 512, 879);
    ctx.fillRect(293, 870, 101, 2);
    ctx.fillRect(630, 870, 101, 2);
    ctx.shadowOffsetY = 19;
    ctx.shadowBlur = 23;
    ctx.shadowColor = "#070604";
    ctx.fillStyle = "#0e0b07";
    for (let [x, y, r] of [
      [553, 539, 202],
      [862, 540, 55],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, tau);
      ctx.fill();
    }
    ctx.shadowOffsetY = 0;
    ctx.shadowBlur = 0;
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 4 ? "#6b604d66" : "#90826a40";
      let a = rand() * w,
        b = rand() ** 3 * 32;
      switch (i % 4) {
        case 0:
          ctx.fillRect(a, b, rand() * 8, rand() * 3);
          break;
        case 1:
          ctx.fillRect(b, a, rand() * 3, rand() * 9);
          break;
        case 2:
          ctx.fillRect(a, w - b, rand() * 7, rand() * 2);
          break;
        case 3:
          ctx.fillRect(w - b, a, rand() * 3, rand() * 8);
      }
    }
    const px = ctx.getImageData(0, 0, w, w);
    for (let i = 0; i < px.data.length; i += 4) {
      const v = (rand() - 0.5) * 21;
      for (let c = 0; c < 3; c++) px.data[i + c] += v;
    }
    ctx.putImageData(px, 0, 0);
  });
}
function dialMap() {
  return canvasMap(512, (ctx, w) => {
    ctx.fillStyle = "#1b1916";
    ctx.fillRect(0, 0, w, w);
    ctx.translate(256, 256);
    ctx.font = "bold 36px Georgia";
    ctx.textAlign = "center";
    ctx.fillStyle = "#f6dca8";
    for (let i = 0; i < 60; i++) {
      ctx.fillRect(-2, -244, i % 5 ? 2 : 4, i % 5 ? 12 : 29);
      if (i % 5 === 0) ctx.fillText(i / 5 || 12, 0, -176);
      ctx.rotate(tau / 60);
    }
  });
}
// The interior rides the same hinge as the outer panel. The sliding carriage
// moves before the hinge, so its ends clear the jamb during the swing.
function boltwork(panel) {
  const rear = group(panel, 0, 0, -0.127);
  rear.rotation.y = Math.PI;
  const coating = canvasMap(768, (c, w) => {
    const g = c.createRadialGradient(368, 321, 62, 378, 344, 536);
    g.addColorStop(0, "#292620");
    g.addColorStop(0.69, "#34403d");
    g.addColorStop(1, "#0f1414");
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
    c.strokeStyle = "#8b754d";
    for (const d of [10, 15, 56]) c.strokeRect(d, d, w - d * 2, w - d * 2);
    c.shadowBlur = 16;
    c.shadowColor = "#080704";
    c.shadowOffsetY = 12;
    c.fillStyle = "#141815";
    for (const x of [80, 634]) c.fillRect(x, 96, 54, 582);
    c.beginPath();
    c.arc(384, 384, 139, 0, tau);
    c.fill();
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    c.textAlign = "center";
    c.font = "bold 37px Georgia,serif";
    c.fillStyle = "#c89b55";
    c.fillText("S T E R L I N G", 384, 136);
    c.font = "18px Georgia,serif";
    c.fillText("B R I T I S H   M A D E", 384, 173);
    c.strokeStyle = "#b18c54";
    c.lineWidth = 2;
    c.strokeRect(248, 585, 272, 60);
    c.fillStyle = "#e1c486";
    c.font = "25px monospace";
    c.fillText("Nº  10365   ·   1931", 384, 624, 249);
    let seed = 67;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 28000; i++) {
      c.fillStyle = i % 3 ? "#08040138" : "#ffeba022";
      c.fillRect(
        random() * w,
        random() * w,
        random() ** 11 * 26 + 1,
        random() * 1.58,
      );
    }
  });
  part(
    rear,
    0,
    0,
    0.001,
    new T.PlaneGeometry(1.18, 1.207),
    standard(0xffffff, 0.39, 0.43, {
      map: coating,
      bumpMap: coating,
      bumpScale: 0.0014,
    }),
  );
  const polished = standard(0xb9ad92, 0.79, 0.275);
  const carriers = [];
  for (const s of [-1, 1]) {
    const carriage = group(rear, s * 0.518, 0, 0.033);
    carriers.push(carriage);
    slab(carriage, 0, 0, -0.012, 0.062, 0.97, 0.032, steel, 0.008);
    for (const y of [-0.409, 0, 0.409]) {
      const bolt = disc(carriage, s * 0.047, y, 0, 0.027, 0.149, polished, 32);
      bolt.rotation.set(0, 0, Math.PI / 2);
      slab(rear, s * 0.458, y, 0.029, 0.105, 0.122, 0.047, patina, 0.011);
      for (const dy of [-0.036, 0.036])
        disc(rear, s * 0.458, y + dy, 0.079, 0.011, 0.009, polished, 6);
    }
    for (const y of [-0.556, 0.556]) {
      for (const x of [0, 0.551]) {
        if (x === 0 && s < 0) continue;
        disc(rear, x * s, y, 0.009, 0.016, 0.012, brass, 24);
        box(rear, x * s, y, 0.017, 0.021, 0.003, 0.003, ebony).rotation.z =
          s * y * 3;
      }
    }
    for (const y of [-0.229, 0.229]) {
      slab(
        carriage,
        -0.209 * s,
        y,
        0.014,
        0.427,
        0.042,
        0.031,
        polished,
        0.006,
      );
      disc(carriage, -0.014 * s, y, 0.054, 0.023, 0.018, brass, 6);
    }
  }
  disc(rear, 0, 0, 0.037, 0.239, 0.06, ebony, 64);
  rim(rear, 0, 0, 0.068, 0.228, 0.014, brass);
  disc(rear, 0, 0, 0.071, 0.207, 0.017, steel, 64);
  rim(rear, 0, 0, 0.081, 0.179, 0.006, patina);
  const cam = group(rear, 0, 0, 0.094);
  for (let j = 0; j < 8; j++) {
    const a = (j * tau) / 8;
    disc(
      cam,
      0.156 * Math.cos(a),
      0.156 * Math.sin(a),
      0,
      0.014,
      0.019,
      brass,
      6,
    );
    disc(
      cam,
      0.115 * Math.cos(a),
      0.115 * Math.sin(a),
      -0.011,
      0.02,
      0.004,
      ebony,
    );
  }
  disc(cam, 0, 0, 0.01, 0.081, 0.035, patina, 48);
  rim(cam, 0, 0, 0.031, 0.071, 0.005, brass);
  disc(cam, 0, 0, 0.035, 0.04, 0.04, polished, 6);
  return (f) => {
    cam.rotation.z = f * 0.95;
    carriers[0].position.x = -(0.518 - 0.049 * f);
    carriers[1].position.x = 0.518 - 0.049 * f;
  };
}

// The door hangs from its left hinge. `hinge` is that point in the parent's
// space; the default fits the Night Shift safe cabinet (vault.py::safe).
export function safe(parent, hinge = [-0.618, 0.88, -2.183]) {
  hinge = group(parent, ...hinge);
  const panel = group(hinge, 0.618, 0, 0);
  const map = safeFinish();
  slab(panel, 0, 0, -0.119, 1.203, 1.229, 0.119, enamel, 0.022);
  const retract = boltwork(panel);
  part(
    panel,
    0,
    0,
    0.007,
    new T.PlaneGeometry(1.186, 1.21),
    standard(0xffffff, 0.42, 0.46, { map, bumpMap: map, bumpScale: 0.0009 }),
  );
  for (const y of [-0.438, 0.438]) {
    // The leaf comes out from under the knuckle, clear of the corner fans.
    slab(panel, -0.547, y, 0.014, 0.064, 0.096, 0.013, patina, 0.005);
    for (const dy of [-0.027, 0.027])
      disc(panel, -0.54, y + dy, 0.024, 0.009, 0.01, brass, 6);
  }
  const dial = group(panel, 0.048, -0.031, 0.014);
  for (const [r, z, d, m] of [
    [0.243, 0.009, 0.012, ebony],
    [0.225, 0.019, 0.014, patina],
    [0.211, 0.033, 0.022, polished],
    [0.193, 0.046, 0.018, ebony],
  ])
    disc(dial, 0, 0, z, r, d, m, 64);
  // The knob: a dished skirt that carries the index, a knurled grip, and a
  // domed cap with a black button let into it.
  turning(dial, 0, 0, 0, [
    [0.121, 0.052],
    [0.121, 0.071],
    [0.1185, 0.0755],
    [0.114, 0.077],
    [0.109, 0.0755],
    [0.095, 0.0835],
    [0.0835, 0.094],
    [0.0805, 0.097],
  ], worked);
  turning(dial, 0, 0, 0, [
    [0.0745, 0.09],
    [0.0745, 0.131],
    [0.0725, 0.1345],
    [0.0675, 0.137],
    [0.064, 0.1355],
    [0.0555, 0.1375],
    [0.045, 0.1392],
    [0.042, 0.1392],
    [0.0405, 0.1375],
  ], polished);
  for (let i = 0; i < 60; i++) {
    const a = ((i + 0.5) * tau) / 60;
    const ridge = part(dial, Math.cos(a) * 0.0745, Math.sin(a) * 0.0745, 0.112, knurl, polished);
    ridge.rotation.set(Math.PI / 2, 0, 0);
  }
  turning(dial, 0, 0, 0, [
    [0.0405, 0.1372],
    [0.038, 0.1405],
    [0.031, 0.1432],
    [0.018, 0.1456],
    [0, 0.1464],
  ], ebony);
  part(
    dial,
    0,
    0,
    0.056,
    new T.CircleGeometry(0.194, 96),
    new T.MeshBasicMaterial({ map: dialMap() }),
  );
  rim(dial, 0, 0, 0.054, 0.198, 0.009, polished);
  // The index: a black line cut down the skirt from the grip to the scale.
  const index = box(dial, 0, 0.0975, 0.0835, 0.0062, 0.034, 0.004, ebony);
  index.rotation.x = 0.66;
  box(dial, 0, 0.1145, 0.0775, 0.0062, 0.014, 0.004, ebony);
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16;
    disc(
      dial,
      Math.cos(a) * 0.223,
      Math.sin(a) * 0.223,
      0.033,
      0.006,
      0.009,
      brass,
      10,
    );
  }
  // Weighted three-spoke bolt handle.
  const handle = group(panel, 0.41, -0.035, 0.012);
  turning(handle, 0, 0, 0, [
    [0.071, 0.002],
    [0.071, 0.019],
    [0.0685, 0.0235],
    [0.062, 0.0255],
    [0.0575, 0.0245],
    [0.051, 0.0275],
    [0.0425, 0.035],
    [0.036, 0.0455],
    [0.031, 0.058],
    [0.0275, 0.074],
    [0.0275, 0.095],
  ], worked);
  for (let j = 0; j < 3; j++) {
    const spoke = group(handle, 0, 0, 0.111);
    spoke.rotation.z = (j * tau) / 3 + 0.25;
    // Each spoke swells toward its ball and is collared where they meet.
    turning(spoke, 0, 0, 0, [
      [0.0125, 0.03],
      [0.0095, 0.05],
      [0.0095, 0.075],
      [0.0125, 0.118],
      [0.0125, 0.1285],
      [0.0165, 0.1305],
      [0.0165, 0.136],
      [0.0125, 0.138],
      [0.0115, 0.146],
    ], polished, 28).rotation.x = 0;
    part(spoke, 0, 0.16, 0, new T.SphereGeometry(0.022, 36, 24), polished);
  }
  turning(handle, 0, 0, 0, [
    [0.034, 0.089],
    [0.039, 0.0935],
    [0.039, 0.1285],
    [0.0365, 0.133],
    [0.0295, 0.1365],
    [0.026, 0.1365],
  ], polished);
  disc(handle, 0, 0, 0.1365, 0.0262, 0.003, ebony, 48);
  disc(handle, 0, 0, 0.14, 0.02, 0.01, steel, 6);
  hinge.traverse((o) => {
    if (o.isMesh) o.name = "lock";
  });
  return { hinge, handle, retract };
}
