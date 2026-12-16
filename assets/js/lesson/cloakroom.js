// Avery's coat is a soft, empty shell. The lapels, pocket and scarf
// sit on the same side of the rail as the new satchel.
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

// Rings of cloth built over a sequence of elliptical cross sections.
// The width and depth of the fold increase where the skirt hangs free.
function fabric(parent, rows, material, folds) {
  const pos = [],
    uv = [],
    index = [];
  const count = 44;
  for (const [j, [y, x, z, rx, rz]] of rows.entries()) {
    for (let i = 0; i <= count; ++i) {
      const a = Math.PI * 2 * (i / count - 0.5);
      const sag =
        folds * Math.max(0.18, Math.min(1, -y)) * (0.013 * Math.sin(8 * a + 1.4 * y) + 0.007 * Math.sin(15 * a - 0.7 * y));
      pos.push(x + Math.sin(a) * (rx + sag), y + 0.33 * sag, z + Math.cos(a) * (rz + sag));
      uv.push((i / count) * 4.0, y * 4.0);
      if (i === count || j === rows.length - 1) continue;
      const p = j * (count + 1) + i;
      index.push(p, p + count + 1, p + 1, p + 1, p + count + 1, p + count + 2);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return add(parent, mesh(g, material));
}

function bead(g, points, r, mat) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  return add(g, mesh(new T.TubeGeometry(curve, 24, r, 8), mat));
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
      speckle(ctx, w, h, 21000, ["#fffffb38", "#39140024"], 1.4, 71);
    },
    1,
  );
  const sign = add(scene, mesh(new T.PlaneGeometry(0.7, 0.5), new T.MeshBasicMaterial({ map: glass })), 2.8, 1.8, 3.508);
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
  const g = add(scene, new T.Group(), 1.636, 1.719, 3.562);
  g.name = "coat";
  g.rotation.y = Math.PI;
  const wall = contact(g, 0.97, 1.74, 0.014, -0.002);
  wall.position.y = -0.57;
  wall.rotation.x = 0;
  const wool = tweed(),
    edge = standard(0x453126, 0, 0.9, { side: T.DoubleSide });
  const horn = standard(0x322219, 0.08, 0.32);
  fabric(
    g,
    [
      [-0.041, 0, 0.062, 0.067, 0.039],
      [-0.085, 0, 0.077, 0.138, 0.065],
      [-0.153, 0, 0.105, 0.201, 0.086],
      [-0.241, 0, 0.111, 0.211, 0.1],
      [-0.397, 0, 0.115, 0.197, 0.104],
      [-0.48, 0, 0.119, 0.182, 0.106],
      [-0.59, 0, 0.129, 0.193, 0.108],
      [-0.726, 0.006, 0.133, 0.207, 0.106],
      [-0.89, 0.009, 0.134, 0.222, 0.112],
      [-1.03, 0, 0.138, 0.238, 0.109],
      [-1.13, -0.006, 0.143, 0.248, 0.108],
    ],
    wool,
    1,
  );
  // A creased fastening and the row of horn buttons down the front.
  bead(
    g,
    [
      [0.03, -0.243, 0.214],
      [0.028, -0.46, 0.228],
      [0.034, -0.66, 0.243],
      [0.031, -0.94, 0.253],
      [0.037, -1.13, 0.259],
    ],
    0.0037,
    edge,
  );
  for (const [i, y] of [-0.29, -0.404, -0.536, -0.668, -0.816].entries()) {
    const z = 0.224 + i * 0.0055;
    add(g, mesh(new T.CylinderGeometry(0.014, 0.014, 0.006, 18), horn), 0.003, y, z).rotation.x = Math.PI / 2;
    add(g, mesh(new T.TorusGeometry(0.011, 0.0018, 6, 20), edge), 0.003, y, z + 0.003);
  }
  for (const s of [-1, 1]) {
    fabric(
      g,
      [
        [-0.102, 0.129 * s, 0.076, 0.033, 0.035],
        [-0.17, 0.178 * s, 0.1, 0.066, 0.072],
        [-0.22, 0.191 * s, 0.12, 0.066, 0.071],
        [-0.344, 0.203 * s, 0.145, 0.058, 0.071],
        [-0.435, 0.209 * s, 0.153, 0.061, 0.065],
        [-0.45, 0.207 * s, 0.158, 0.057, 0.061],
        [-0.586, 0.194 * s, 0.173, 0.052, 0.063],
        [-0.737, 0.181 * s, 0.189, 0.051, 0.058],
      ],
      wool,
      0.32,
    );
    fabric(
      g,
      [
        [-0.683, 0.187 * s, 0.188, 0.056, 0.064],
        [-0.703, 0.184 * s, 0.192, 0.058, 0.065],
        [-0.756, 0.181 * s, 0.194, 0.053, 0.061],
      ],
      edge,
      0.17,
    );
    add(g, mesh(new T.CircleGeometry(0.055, 20), horn), 0.181 * s, -0.752, 0.194).rotation.x = Math.PI / 2;
    const lapel = new T.BufferGeometry();
    lapel.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [
          0.045 * s,
          -0.046,
          0.103,
          0.15 * s,
          -0.113,
          0.17,
          0.081 * s,
          -0.148,
          0.201,
          0.138 * s,
          -0.164,
          0.203,
          0.005 * s,
          -0.284,
          0.235,
          0.071 * s,
          -0.169,
          0.212,
        ],
        3,
      ),
    );
    lapel.setIndex([0, 1, 2, 0, 2, 5, 5, 2, 3, 5, 3, 4]);
    lapel.computeVertexNormals();
    add(g, mesh(lapel, edge));
    bead(
      g,
      [
        [0.046 * s, -0.041, 0.088],
        [0.091 * s, -0.092, 0.144],
        [0.08 * s, -0.153, 0.195],
        [0, -0.28, 0.229],
      ],
      0.01,
      wool,
    );
  }
  const crimson = standard(0x8b2423, 0.02, 0.97);
  bead(
    g,
    [
      [0.252, -0.531, 0.073],
      [0.27, -0.16, 0.052],
      [0.241, 0.026, 0.051],
      [0.202, -0.038, 0.043],
      [0.203, -0.407, 0.058],
    ],
    0.028,
    crimson,
  );
  for (let i = 0; i < 10; ++i) {
    add(
      g,
      mesh(new T.CylinderGeometry(0.002, 0.002, 0.034 + (i % 4) * 0.007, 5), crimson),
      0.228 + 0.005 * i,
      -0.539,
      0.071,
    );
  }
  // Just the ribbed head and thumb switch show above the welt.
  const torch = add(g, new T.Group(), 0.097, -0.6, 0.223);
  torch.rotation.z = -0.17;
  const steel = standard(0xb3a185, 0.6, 0.28),
    rubber = standard(0x201e19, 0.2, 0.54);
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
  for (const y of [0.063, 0.076, 0.083]) add(torch, mesh(new T.CylinderGeometry(0.0255, 0.0255, 0.003, 20), steel), 0, y, 0);
  add(torch, mesh(softBox(0.013, 0.017, 0.006, 0.002), steel), 0, 0.035, 0.016);
  const pocket = add(g, mesh(softBox(0.094, 0.05, 0.026, 0.009), wool), 0.101, -0.602, 0.238);
  pocket.rotation.z = 0.122;
  pocket.rotation.y = 0.4;
  nameAll(g);
  return torch;
}
