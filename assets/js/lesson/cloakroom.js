// Avery's coat is a soft, empty shell with a velvet collar. The pocket
// sits on the same side of the rail as the new satchel.
import * as T from "../../vendor/three.module.min.js";
import { add, mesh, softBox, lathe, printed, standard, canvasMap, speckle, nameAll, contact } from "../kit/craft.js";

function tweed() {
  const map = canvasMap(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = "#997659";
      ctx.fillRect(0, 0, w, h);
      for (let col = 0; col < w; col += 8) {
        for (let i = -4; i < h + 4; i += 4) {
          ctx.strokeStyle = "#513d2a96";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(col, i);
          ctx.lineTo(col + 4, i + 3);
          ctx.lineTo(col + 8, i);
          ctx.stroke();
        }
      }
      speckle(ctx, w, h, 11032, ["#251b1756", "#ffdfaf5c", "#f7b78940"], 1.1, 1947);
    },
    1,
  );
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return printed(map, 0.96, { side: T.DoubleSide, bumpMap: map, bumpScale: 0.00085 });
}

// How far a fold stands out from the ring at angle a. Folds deepen where
// the skirt hangs free.
const fold = (a, y, folds) =>
  folds * Math.max(0.18, Math.min(1, -y)) * (0.013 * Math.sin(8 * a + 1.4 * y) + 0.007 * Math.sin(15 * a - 0.7 * y));

// Cross sections closer together, on a smooth curve through the given ones.
function smooth(rows, step) {
  const curves = [1, 2, 3, 4].map((k) => (i, t) => {
    const p = rows[Math.max(0, i - 1)][k], a = rows[i][k], b = rows[i + 1][k], q = rows[Math.min(rows.length - 1, i + 2)][k];
    return T.MathUtils.lerp(a, b, t) + 0.5 * t * (1 - t) * ((1 - t) * (2 * a - p - b) + t * (2 * b - a - q)) * 0.5;
  });
  const out = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const n = Math.max(1, Math.round(Math.abs(rows[i + 1][0] - rows[i][0]) / step));
    for (let j = 0; j < n; j++) out.push([T.MathUtils.lerp(rows[i][0], rows[i + 1][0], j / n), ...curves.map((c) => c(i, j / n))]);
  }
  out.push(rows.at(-1));
  return out;
}

// Triangles over a grid of points, with the light that reaches each one.
function weave(parent, wide, high, at, material) {
  const pos = [],
    uv = [],
    light = [],
    index = [];
  for (let j = 0; j <= high; j++)
    for (let i = 0; i <= wide; i++) {
      const { p, t, l } = at(i, j);
      pos.push(...p);
      uv.push(...t);
      light.push(l, l, l);
      if (i === wide || j === high) continue;
      const k = j * (wide + 1) + i;
      index.push(k, k + wide + 1, k + 1, k + 1, k + wide + 1, k + wide + 2);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(light, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return add(parent, mesh(g, material));
}

// Rings of cloth built over a sequence of elliptical cross sections.
function fabric(parent, rows, material, folds, light = () => 1) {
  const count = 160;
  return weave(parent, count, rows.length - 1, (i, j) => {
    const [y, x, z, rx, rz] = rows[j];
    const a = Math.PI * 2 * (i / count - 0.5);
    const sag = fold(a, y, folds);
    const p = [x + Math.sin(a) * (rx + sag), y + 0.12 * sag, z + Math.cos(a) * (rz + sag)];
    // The bottoms of the folds see less of the room than their crests.
    return { p, t: [(i / count) * 4, y * 4], l: light(p[0], p[1]) * T.MathUtils.clamp(0.95 + 17 * sag, 0.68, 1.12) };
  }, material);
}

// The depth of the coat's front at x, y, so that whatever is sewn on it
// follows the cloth.
function front(rows, x, y) {
  let j = 0;
  while (j < rows.length - 2 && y < rows[j + 1][0]) j++;
  const [p, q] = [rows[j], rows[j + 1]];
  const t = T.MathUtils.clamp((y - p[0]) / (q[0] - p[0]), 0, 1);
  const [cx, cz, rx, rz] = [1, 2, 3, 4].map((k) => p[k] + (q[k] - p[k]) * t);
  let a = 0;
  for (let i = 0; i < 4; i++) a = Math.asin(T.MathUtils.clamp((x - cx) / (rx + fold(a, y, 1)), -0.98, 0.98));
  return cz + Math.cos(a) * (rz + fold(a, y, 1));
}

// A sheet of cloth from a function of two parameters, both 0 to 1.
const sheet = (parent, nu, nv, at, material, light = () => 1, cloth = 4) =>
  weave(parent, nu, nv, (i, j) => {
    const p = at(i / nu, j / nv);
    return { p, t: [p[0] * cloth, p[1] * cloth], l: light(i / nu, j / nv) };
  }, material);

const along = (points) => {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)), false, "centripetal");
  return (t) => curve.getPoint(t);
};

// Notched lapels and a velvet collar in one roll round the neck. The cloth
// stands off the coat at the roll and settles onto it at its edges.
function collar(g, body, wool, velvet, lining) {
  const on = (x, y, lift) => [x, y, front(body, x, y) + lift];
  // The lining shows in the opening, falling away into the neck.
  sheet(
    g, 10, 14,
    (u, v) => {
      const y = -0.041 - 0.247 * v;
      const half = 0.006 + 0.052 * Math.pow(1 - v, 0.8);
      return on((2 * u - 1) * half, y, 0.0035);
    },
    lining,
    (u, v) => (0.3 + 0.5 * v) * (0.55 + 0.45 * Math.sin(Math.PI * u)),
  );
  const rims = [];
  for (const s of [-1, 1]) {
    // From the collar down to the top button.
    const roll = along([on(0.049 * s, -0.1, 0.021), on(0.037 * s, -0.16, 0.019), on(0.019 * s, -0.235, 0.015), on(0.002 * s, -0.292, 0.008)]);
    const rim = along([on(0.121 * s, -0.138, 0.006), on(0.108 * s, -0.176, 0.006), on(0.072 * s, -0.228, 0.006), on(0.035 * s, -0.268, 0.0055), on(0.002 * s, -0.294, 0.006)]);
    const at = (u, v) => {
      const p = roll(v), q = rim(v);
      const x = p.x + (q.x - p.x) * u, y = p.y + (q.y - p.y) * u;
      // Rolled at the crease, then lying on the chest with a little spring.
      const lift = 0.006 + (p.z - front(body, p.x, p.y) - 0.006) * Math.pow(1 - u, 1.8) + 0.004 * Math.sin(Math.PI * u) * (1 - v);
      return on(x, y, lift);
    };
    sheet(g, 14, 24, at, wool, (u, v) => (0.9 + 0.24 * Math.pow(1 - u, 2)) * (1 - 0.42 * Math.exp(-v / 0.045)), 4.4);
    // The turned edge, along the top and down to the button.
    const edge = [];
    for (let i = 6; i <= 14; i++) edge.push(at(i / 14, 0));
    for (let i = 1; i <= 16; i++) edge.push(at(1, i / 16));
    bead(g, edge, 0.0029, wool, 60, 1.16);
    rims.push(...edge);
    // Behind the crease the facing turns back into the coat.
    sheet(g, 5, 24, (u, v) => {
      const p = roll(v);
      return on(p.x - 0.012 * s * u * (1 - v), p.y, 0.003 + (p.z - front(body, p.x, p.y) - 0.003) * Math.sqrt(1 - u * u));
    }, wool, () => 0.6, 4.4);
  }
  // The collar from one notch round the back of the neck to the other: a
  // stand, a soft crease, and a leaf that falls onto the shoulders.
  const both = (half) => [...half, ...half.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])];
  const inside = along(both([on(0.037, -0.103, 0.006), [0.047, -0.07, 0.112], [0.056, -0.052, 0.078], [0.045, -0.046, 0.04], [0, -0.044, 0.026]]));
  const crease = along(both([on(0.047, -0.104, 0.023), [0.059, -0.05, 0.128], [0.069, -0.018, 0.078], [0.052, -0.002, 0.033], [0, 0.004, 0.017]]));
  const leaf = along(both([on(0.112, -0.113, 0.008), [0.128, -0.079, 0.128], [0.121, -0.064, 0.076], [0.085, -0.062, 0.02], [0, -0.062, 0.006]]));
  const at = (u, v) => {
    if (u < 0.3) {
      const t = u / 0.3, p = inside(v), q = crease(v);
      // Rounded over the top of the crease.
      const w = Math.sin((t * Math.PI) / 2);
      return [p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * w, p.z + (q.z - p.z) * t];
    }
    const t = (u - 0.3) / 0.7, p = crease(v), q = leaf(v);
    const w = 1 - Math.cos((t * Math.PI) / 2);
    const bulge = 0.1 * Math.sin(Math.PI * t);
    const y = p.y + (q.y - p.y) * (0.45 * w + 0.55 * t);
    return [p.x + (q.x - p.x) * (t + bulge), y, p.z + (q.z - p.z) * (t + bulge * 0.5) + 0.004 * Math.sin(Math.PI * t)];
  };
  sheet(g, 22, 64, at, velvet, (u) => (u < 0.3 ? 0.35 + 1.9 * u : 1.15 - 0.3 * Math.pow((u - 0.3) / 0.7, 2)));
  const edge = [];
  for (let i = 8; i <= 22; i++) edge.push(at(i / 22, 0));
  for (let i = 1; i < 40; i++) edge.push(at(1, i / 40));
  for (let i = 22; i >= 8; i--) edge.push(at(i / 22, 1));
  bead(g, edge, 0.0028, velvet, 160, 1.1);
  return [...rims, ...edge];
}

function bead(g, points, r, mat, steps = 40, light = 1) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  const tube = new T.TubeGeometry(curve, steps, r, 8);
  tube.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(tube.attributes.position.count * 3).fill(light), 3));
  return add(g, mesh(tube, mat));
}

function door(scene) {
  // Reverse-painted frosted glass in the classroom door.
  const glass = canvasMap(
    700,
    500,
    (ctx, w, h) => {
      const field = ctx.createRadialGradient(240, 147, 35, 350, 270, 387);
      field.addColorStop(0, "#ffebc9");
      field.addColorStop(0.73, "#c3ab8b");
      field.addColorStop(1, "#856f52");
      ctx.fillStyle = field;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#36200e13";
      for (let i = 0; i < w; i += 5) ctx.fillRect(i, 0, 2, h);
      ctx.textAlign = "center";
      ctx.fillStyle = "#4b3726";
      ctx.font = "bold 62px Georgia";
      ctx.fillText("R O O M", 350, 183);
      ctx.font = "bold 200px Georgia";
      ctx.fillText("4", 350, 365);
      ctx.strokeStyle = "#4b3726";
      ctx.lineWidth = 3;
      ctx.strokeRect(49, 45, 602, 410);
      ctx.lineWidth = 1;
      ctx.strokeRect(58, 55, 584, 390);
      speckle(ctx, w, h, 14000, ["#fffffb1c", "#39140012"], 1.1, 71);
    },
    1,
  );
  const sign = add(scene, mesh(new T.PlaneGeometry(0.7, 0.5), new T.MeshBasicMaterial({ map: glass, color: 0xe2d8ca })), 2.8, 1.8, 3.508);
  sign.rotation.y = Math.PI;
  sign.name = "door";
  const trim = standard(0x573522, 0.15, 0.47);
  for (const s of [-1, 1]) {
    add(scene, mesh(softBox(0.755, 0.028, 0.032, 0.006), trim), 2.8, 1.8 + 0.257 * s, 3.505).name = "door";
    add(scene, mesh(softBox(0.028, 0.499, 0.032, 0.006), trim), 2.8 + 0.36 * s, 1.8, 3.505).name = "door";
  }
}

export function cloakroom(scene, parts) {
  door(scene);
  parts.coat.visible = false;
  const g = add(scene, new T.Group(), 1.636, 1.685, 3.562);
  g.name = "coat";
  g.rotation.y = Math.PI;
  const wall = contact(g, 0.8, 1.36, 0.02, -0.002);
  // Below the peg: the lamps hang higher than the hook.
  wall.position.y = -0.665;
  wall.rotation.x = 0;
  const wool = tweed(),
    edge = standard(0x3b2a21, 0, 0.94, { side: T.DoubleSide }),
    lining = standard(0x4a2424, 0, 0.8, { side: T.DoubleSide }),
    thread = standard(0x3b2a21, 0, 0.94);
  for (const cloth of [wool, edge, lining]) cloth.vertexColors = true;
  const horn = standard(0x322219, 0.08, 0.32);
  // Neck, shoulders, waist and skirt, with the hem turned up inside.
  const body = smooth([
    [-0.041, 0, 0.062, 0.067, 0.039],
    [-0.062, 0, 0.069, 0.104, 0.053],
    [-0.085, 0, 0.077, 0.138, 0.065],
    [-0.115, 0, 0.092, 0.174, 0.076],
    [-0.153, 0, 0.105, 0.201, 0.086],
    [-0.195, 0, 0.109, 0.209, 0.094],
    [-0.241, 0, 0.111, 0.211, 0.1],
    [-0.397, 0, 0.115, 0.197, 0.104],
    [-0.48, 0, 0.119, 0.182, 0.106],
    [-0.59, 0, 0.129, 0.193, 0.108],
    [-0.726, 0.006, 0.133, 0.207, 0.106],
    [-0.89, 0.009, 0.134, 0.222, 0.112],
    [-1.03, 0, 0.138, 0.238, 0.109],
    [-1.124, -0.006, 0.143, 0.248, 0.108],
    [-1.13, -0.006, 0.143, 0.2465, 0.1065],
    [-1.127, -0.006, 0.143, 0.243, 0.103],
    [-1.06, -0.003, 0.141, 0.235, 0.1],
  ], 0.013);
  // It hangs on a wooden hanger, whose hook goes over the brass one. The
  // crown stands clear of the collar, with the shoulders over its arms.
  const beech = standard(0xa8743f, 0, 0.55, { vertexColors: true }), wire = standard(0xa8a294, 0.8, 0.35, { vertexColors: true });
  bead(g, [[-0.07, -0.058, 0.05], [-0.036, -0.029, 0.052], [-0.013, -0.0125, 0.0525], [0.013, -0.0125, 0.0525], [0.036, -0.029, 0.052], [0.07, -0.058, 0.05]], 0.0095, beech, 32, 0.9);
  bead(g, [[0, -0.006, 0.0525], [0.001, 0.006, 0.046], [0.013, 0.018, 0.027], [0.0285, 0.03, 0.014], [0.0268, 0.0405, 0.011], [0.016, 0.0462, 0.0105], [0.0062, 0.0405, 0.011], [0.005, 0.032, 0.012]], 0.0021, wire, 60);
  add(g, mesh(new T.CylinderGeometry(0.0036, 0.0044, 0.006, 16), wire), 0, -0.002, 0.0515);
  const rims = collar(g, body, wool, edge, lining);
  // Shade gathers under the edge of the lapels and collar, and where the
  // sleeves hang against the sides.
  fabric(g, body, wool, 1, (x, y) => {
    let near = 1;
    if (y > -0.36)
      for (const [a, b] of rims) {
        // Light comes from above, so the shade falls below the edge.
        const dy = (b - y) * (b > y ? 0.6 : 1.5);
        near = Math.min(near, Math.hypot(a - x, dy));
      }
    const sleeve = T.MathUtils.smoothstep(Math.abs(x), 0.12, 0.17) * T.MathUtils.smoothstep(-y, 0.17, 0.3) * (1 - T.MathUtils.smoothstep(-y, 0.74, 0.86));
    return (1 - 0.72 * Math.exp(-near / 0.012)) * (1 - 0.45 * sleeve);
  });
  // A creased fastening and the row of horn buttons down the front.
  bead(g, [-0.29, -0.4, -0.52, -0.64, -0.76, -0.88, -1.0, -1.12].map((y) => [0.032, y, front(body, 0.032, y) + 0.0004]), 0.0022, edge);
  // The overlap's own edge stands a cloth's thickness proud.
  bead(g, [-0.292, -0.4, -0.52, -0.64, -0.76, -0.88, -1.0, -1.122].map((y) => [0.0285, y, front(body, 0.0285, y) + 0.001]), 0.003, wool);
  for (const y of [-0.31, -0.42, -0.545, -0.672, -0.816]) {
    const z = front(body, 0.003, y) + 0.004;
    add(g, mesh(new T.CylinderGeometry(0.014, 0.0135, 0.005, 24), horn), 0.003, y, z).rotation.x = Math.PI / 2;
    add(g, mesh(new T.TorusGeometry(0.0118, 0.0021, 8, 24), horn), 0.003, y, z + 0.0025);
    for (const dx of [-0.0032, 0.0032])
      for (const dy of [-0.0032, 0.0032]) add(g, mesh(new T.CircleGeometry(0.0013, 8), thread), 0.003 + dx, y + dy, z + 0.0027);
  }
  for (const s of [-1, 1]) {
    fabric(
      g,
      smooth([
        [-0.102, 0.129 * s, 0.076, 0.033, 0.035],
        [-0.17, 0.178 * s, 0.1, 0.066, 0.072],
        [-0.22, 0.191 * s, 0.12, 0.066, 0.071],
        [-0.344, 0.203 * s, 0.145, 0.058, 0.071],
        [-0.435, 0.209 * s, 0.153, 0.061, 0.065],
        [-0.586, 0.194 * s, 0.173, 0.052, 0.063],
        [-0.737, 0.181 * s, 0.189, 0.051, 0.058],
      ], 0.02),
      wool,
      0.32,
      (x, y) => 0.8 + 0.2 * T.MathUtils.smoothstep(Math.abs(x), 0.13, 0.17),
    );
    fabric(
      g,
      [
        [-0.684, 0.187 * s, 0.188, 0.05, 0.057],
        [-0.681, 0.187 * s, 0.188, 0.0545, 0.0625],
        [-0.686, 0.187 * s, 0.188, 0.0565, 0.0645],
        [-0.703, 0.184 * s, 0.192, 0.057, 0.065],
        [-0.752, 0.181 * s, 0.194, 0.0535, 0.0615],
        [-0.757, 0.181 * s, 0.194, 0.052, 0.06],
        [-0.752, 0.181 * s, 0.194, 0.0495, 0.0575],
      ],
      edge,
      0.17,
    );
    add(g, mesh(new T.CircleGeometry(0.055, 20), horn), 0.181 * s, -0.752, 0.194).rotation.x = Math.PI / 2;
  }
  // Just the ribbed head and thumb switch show above the welt.
  // It rests against the coat inside the welt and leans out toward the top.
  const rest = front(body, 0.097, -0.6), slope = (front(body, 0.107, -0.54) - rest) / 0.06;
  const torch = add(g, new T.Group(), 0.097, -0.6, rest);
  torch.rotation.set(Math.atan(slope + 0.13), 0, -0.17);
  const steel = standard(0xb3a185, 0.6, 0.28),
    rubber = standard(0x2f2d2a, 0.35, 0.42),
    seam = standard(0x1d1b17, 0.1, 0.7);
  add(
    torch,
    mesh(
      lathe(
        [
          [0, 0],
          [0.017, 0],
          [0.017, 0.051],
          [0.025, 0.068],
          [0.025, 0.084],
          [0, 0.084],
        ],
        24,
      ),
      rubber,
    ),
  );
  for (const y of [0.012, 0.022, 0.032, 0.042]) add(torch, mesh(new T.CylinderGeometry(0.0173, 0.0173, 0.0016, 24), seam), 0, y, 0);
  // The glass, sunk in its bezel.
  add(torch, mesh(new T.CylinderGeometry(0.02, 0.02, 0.0012, 24), standard(0xdfe6e4, 0.1, 0.12)), 0, 0.0848, 0);
  for (const y of [0.063, 0.076, 0.083]) add(torch, mesh(new T.CylinderGeometry(0.0255, 0.0255, 0.003, 20), steel), 0, y, 0);
  add(torch, mesh(softBox(0.013, 0.017, 0.006, 0.002), steel), 0, 0.035, 0.016);
  // The welt of the pocket: a strip of the same tweed lying on the coat's
  // curve, eased out over the torch, with a row of stitches along its top.
  const across = (x, y) => [0.101 + 0.9926 * x - 0.1217 * y, -0.602 + 0.1217 * x + 0.9926 * y];
  const proud = (x) => 0.0035 + 0.032 * Math.exp(-(((x + 0.004) / 0.03) ** 2));
  const welt = new T.BoxGeometry(0.094, 0.04, 0.007, 22, 8, 1);
  const { position, uv } = welt.attributes;
  for (let i = 0; i < position.count; i++) {
    const lx = position.getX(i), ly = position.getY(i);
    const [x, y] = across(lx, ly);
    // Its edges are turned under.
    const edge = Math.min(0.047 - Math.abs(lx), 0.02 - Math.abs(ly));
    position.setXYZ(i, x, y, front(body, x, y) + proud(lx) + position.getZ(i) * (edge < 0.001 ? 0.35 : 1));
    // The weave runs at the coat's own scale.
    uv.setXY(i, lx * 4.4, ly * 4.4);
  }
  welt.computeVertexNormals();
  welt.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(position.count * 3).fill(0.93), 3));
  add(g, mesh(welt, wool));
  const stitches = [...Array(13)].map((_, i) => {
    const lx = (i / 12 - 0.5) * 0.084, [x, y] = across(lx, 0.0135);
    return [x, y, front(body, x, y) + proud(lx) + 0.0032];
  });
  bead(g, stitches, 0.0008, edge, 48);
  nameAll(g);
  return torch;
}
