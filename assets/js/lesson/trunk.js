// Ruth's luggage and the small objects that connect the crawlspace to
// the loft. The red thread on the tag comes from her scarf.
import * as T from "../../vendor/three.module.min.js";
import {
  add,
  mesh,
  canvasMap,
  printed,
  softBox,
  standard,
  lathe,
  seeded,
  paperTooth,
  speckle,
  nameAll,
  contact,
} from "../kit/craft.js";

const panel = (g, w, h, d, material, x, y, z, r = 0.002) => add(g, mesh(softBox(w, h, d, r), material), x, y, z);
const curve = (path, radius, material) =>
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p))), 32, radius, 7), material);
const face = (g, w, d, mat, x, y, z) => {
  const print = add(g, mesh(new T.PlaneGeometry(w, d), mat), x, y, z);
  print.rotation.x = -Math.PI / 2;
  return print;
};

function wornTin() {
  const map = canvasMap(
    640,
    320,
    (ctx, w, h) => {
      const rand = seeded(1948);
      const olive = ctx.createLinearGradient(0, 0, 0, h);
      olive.addColorStop(0, "#233731");
      olive.addColorStop(0.17, "#50614e");
      olive.addColorStop(0.6, "#405349");
      olive.addColorStop(1, "#162626");
      ctx.fillStyle = olive;
      ctx.fillRect(0, 0, w, h);
      speckle(ctx, w, h, 17090, ["#2b0a0a20", "#d5b87318", "#fff3c41c"], 1.1, 6327);
      for (let i = 0; i < 390; i++) {
        const x = rand() * w,
          y = rand() ** 4 * h * 0.52;
        ctx.fillStyle = rand() < 0.24 ? "#edcd9a8c" : "#13160566";
        ctx.fillRect(x, rand() < 0.5 ? y : h - y, rand() * 17, 0.5 + rand() * 0.65);
      }
    },
    1,
  );
  // The lid's ends are far longer than they are high: let the wear run on
  // round the corner instead of dragging its last column out in streaks.
  map.wrapS = map.wrapT = T.MirroredRepeatWrapping;
  return printed(map, 0.5, { metalness: 0.26, bumpMap: map, bumpScale: 0.0007 });
}
function initials() {
  return canvasMap(
    300,
    108,
    (ctx, w, h) => {
      ctx.fillStyle = "#eee2c8";
      ctx.font = "bold 82px Georgia";
      ctx.textAlign = "center";
      ctx.fillText("R. L.", w * 0.5, 83);
      ctx.globalCompositeOperation = "destination-out";
      speckle(ctx, w, h, 1078, ["#0008", "#000b"], 2.2, 4021);
      ctx.fillRect(75, 0, 4, 102);
      ctx.fillRect(201, 0, 4, 102);
    },
    1.3,
  );
}
export function littleKey() {
  const key = new T.Group();
  const brass = standard(0xe3ab5e, 0.72, 0.32);
  const red = standard(0xcc3021, 0.06, 0.86);
  add(key, mesh(new T.TorusGeometry(0.012, 0.0027, 10, 24), brass), 0, 0, 0.021).rotation.x = Math.PI / 2;
  add(
    key,
    mesh(
      lathe(
        [
          [0, 0],
          [0.003, 0],
          [0.003, 0.035],
          [0.005, 0.035],
          [0.005, 0.04],
          [0.003, 0.042],
          [0.003, 0.048],
          [0, 0.048],
        ],
        16,
      ),
      brass,
    ),
    0,
    0,
    -0.036,
  ).rotation.x = Math.PI / 2;
  for (const z of [-0.032, -0.024]) panel(key, 0.01, 0.003, 0.004, brass, 0.007, 0, z, 0.0008);
  panel(key, 0.008, 0.003, 0.009, brass, 0.005, 0, -0.029, 0.001);
  add(
    key,
    curve(
      [
        [0, 0.001, 0.025],
        [-0.009, 0.006, 0.036],
        [-0.021, 0.001, 0.051],
        [-0.017, 0.001, 0.068],
        [-0.003, 0.004, 0.061],
        [0.007, -0.001, 0.041],
        [0, -0.001, 0.025],
      ],
      0.0012,
      red,
    ),
  );
  const tag = add(key, new T.Group(), -0.003, -0.001, 0.093);
  tag.rotation.y = 0.28;
  const cloth = printed(
    canvasMap(
      120,
      180,
      (ctx, w, h) => {
        ctx.fillStyle = "#ead8a3";
        ctx.fillRect(0, 0, w, h);
        paperTooth(ctx, w, h, 152, 0.13);
        ctx.strokeStyle = "#6e542a";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(60, 19, 11, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.fillStyle = "#392215";
        ctx.font = "italic bold 45px Georgia";
        ctx.fillText("R. L.", 7, 110, 108);
      },
      1.5,
    ),
  );
  // The player is crouched with the bulb only 40 cm from the paper.
  cloth.color.setScalar(0.135);
  face(tag, 0.047, 0.067, cloth, 0, 0, 0);
  key.name = "key";
  nameAll(key);
  key.position.set(-6.752, 0.014, -3.255);
  key.rotation.y = 0.04;
  return key;
}

function diaryBook() {
  const g = new T.Group();
  const gilt = standard(0xcc9952, 0.39, 0.55);
  const hide = standard(0x64242a, 0.04, 0.58);
  panel(g, 0.175, 0.026, 0.22, standard(0xd5ba89, 0.01, 0.85), 0, 0, 0, 0.003);
  for (const y of [-0.014, 0.014]) panel(g, 0.183, 0.004, 0.229, hide, 0, y, 0, 0.0015);
  panel(g, 0.014, 0.034, 0.228, hide, -0.088, 0, 0, 0.005);
  for (const z of [-0.09, -0.081, 0.081, 0.09]) panel(g, 0.015, 0.036, 0.003, gilt, -0.088, 0, z, 0.001);
  const stamp = canvasMap(
    360,
    450,
    (ctx, w, h) => {
      ctx.fillStyle = "#7e2a30";
      ctx.fillRect(0, 0, w, h);
      speckle(ctx, w, h, 20380, ["#2b001733", "#fed8ab36", "#3900193a"], 1.3, 902);
      ctx.strokeStyle = "#d5b578";
      ctx.lineWidth = 4;
      ctx.strokeRect(28, 23, w - 50, h - 46);
      ctx.lineWidth = 1;
      ctx.strokeRect(35, 29, w - 63, h - 58);
      ctx.fillStyle = "#ffdf99";
      ctx.textAlign = "center";
      ctx.font = "bold 54px Georgia";
      ctx.fillText("DIARY", 186, 173);
      ctx.font = "32px Georgia";
      ctx.fillText("1947", 186, 226);
      ctx.font = "italic 31px Georgia";
      ctx.fillText("Ruth Lindqvist", 184, 366);
      const r = seeded(565);
      for (let i = 0; i < 12; i++) {
        let x = r() * 38 + 10;
        ctx.beginPath();
        ctx.moveTo(x, 1);
        for (let j = 0; j < 64; j++) {
          x += 5 * (r() - 0.5);
          ctx.lineTo(x, 7 * j);
        }
        ctx.strokeStyle = i % 2 ? "#31112188" : "#f5ae7933";
        ctx.stroke();
      }
    },
    1,
  );
  face(g, 0.176, 0.227, printed(stamp, 0.44, { bumpMap: stamp, bumpScale: 0.0008 }), 0.002, 0.0162, 0);
  panel(g, 0.017, 0.001, 0.07, standard(0x972a2a), 0.05, 0.003, 0.105).rotation.y = -0.07;
  g.name = "diary";
  nameAll(g);
  return g;
}

function trunkLining() {
  return printed(
    canvasMap(
      664,
      360,
      (ctx, w, h) => {
        const g = ctx.createRadialGradient(w * 0.46, h * 0.56, 38, w * 0.5, h * 0.5, 377);
        g.addColorStop(0, "#c3a97c");
        g.addColorStop(0.7, "#a88761");
        g.addColorStop(1, "#5e432b");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 25) {
          ctx.fillStyle = "#40241624";
          ctx.fillRect(x, 0, 3, h);
          ctx.fillStyle = "#f8e1af3a";
          ctx.fillRect(x + 3, 0, 1.2, h);
          for (let y = 0; y < h; y += 42) {
            ctx.fillStyle = "#53281867";
            ctx.beginPath();
            ctx.ellipse(x + 14, y + (x % 2) * 21, 2.5, 6, 0.33, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        const vignette = ctx.createLinearGradient(0, 0, 0, h);
        vignette.addColorStop(0, "#32170761");
        vignette.addColorStop(0.15, "#331a1200");
        vignette.addColorStop(0.91, "#331a1200");
        vignette.addColorStop(1, "#32170798");
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, w, h);
        paperTooth(ctx, w, h, 1947, 0.35);
      },
      1,
    ),
    0.95,
  );
}

function blanket() {
  const g = new T.Group();
  const map = canvasMap(
    512,
    320,
    (ctx, w, h) => {
      ctx.fillStyle = "#8d3630";
      ctx.fillRect(0, 0, w, h);
      for (let j = 0; j < 2; j++) {
        ctx.globalAlpha = 0.64;
        for (let x = 5; x < w; x += 92) {
          ctx.fillStyle = "#292c2c";
          ctx.fillRect(x, 0, 35, w);
          ctx.fillStyle = "#685f34";
          ctx.fillRect(x + 66, 0, 6, w);
          ctx.fillStyle = "#ebce8c";
          ctx.fillRect(x + 12, 0, 3, w);
          ctx.fillRect(x + 22, 0, 2, w);
        }
        ctx.transform(0, 1, 1, 0, 0, 0);
      }
      ctx.globalAlpha = 1;
      for (let x = -h; x < w; ++x) {
        ctx.strokeStyle = x % 3 ? "#250d0c20" : "#ffefc333";
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + h, h);
        ctx.stroke();
      }
    },
    1.5,
  );
  const fabric = printed(map, 0.99, { bumpMap: map, bumpScale: 0.0009 });
  for (const i of [0, 1, 2]) {
    const bolt = panel(g, 0.509 + 0.011 * i, 0.305, 0.042, fabric, 0, 0.035 * i, 0, 0.019);
    bolt.rotation.x = -Math.PI / 2;
    bolt.rotation.z = i === 1 ? 0.018 : -0.036;
  }
  const yarn = standard(0xc28c61, 0.03, 0.86);
  const fringe = new T.CylinderGeometry(0.0026, 0.0029, 0.032, 6);
  for (const sign of [-1, 1]) {
    const ends = new T.InstancedMesh(fringe, yarn, 30);
    ends.name = "trunk";
    const node = new T.Object3D();
    for (let i = 0; i < 30; i++) {
      node.position.set(sign * 0.277, 0.061 + Math.sin(i) * 0.003, 0.0097 * i - 0.145);
      node.rotation.set(0, 0.14 * Math.cos(i * 1.27), sign * 1.02);
      node.updateMatrix();
      ends.setMatrixAt(i, node.matrix);
    }
    g.add(ends);
  }
  return g;
}

export function travelTrunk(scene, parts, pivots) {
  // The old solid luggage blocked sight and selection of the diary.
  parts.trunk.visible = false;
  parts["trunk-lid"].visible = false;
  const body = add(scene, new T.Group(), -6.55, 1.72, -3.18);
  body.rotation.y = 0.04;
  body.name = "trunk";
  const metal = wornTin(),
    wood = standard(0x774225, 0.05, 0.58),
    brass = standard(0xd2a159, 0.55, 0.39),
    hide = standard(0x5b321c, 0.02, 0.52),
    lining = trunkLining();
  panel(body, 0.808, 0.042, 0.47, wood, 0, 0.021, 0, 0.008);
  panel(body, 0.756, 0.03, 0.445, lining, 0, 0.057, 0, 0.009);
  for (const sign of [-1, 1]) {
    panel(body, 0.79, 0.338, 0.019, metal, 0, 0.209, sign * 0.22, 0.006);
    panel(body, 0.435, 0.335, 0.018, metal, 0.39 * sign, 0.206, 0, 0.005).rotation.y = (sign * Math.PI) / 2;
    panel(body, 0.79, 0.313, 0.005, lining, 0, 0.218, sign * 0.208);
    panel(body, 0.807, 0.013, 0.025, brass, 0, 0.372, sign * 0.219);
    panel(body, 0.025, 0.013, 0.43, brass, sign * 0.39, 0.372, 0);
    for (const j of [-1, 1]) {
      panel(body, 0.036, 0.37, 0.017, wood, sign * 0.28, 0.19, j * 0.233);
      panel(body, 0.049, 0.056, 0.042, brass, sign * 0.383, 0.062, j * 0.217, 0.006);
    }
    // A stitched leather grip in two brass loops, hanging against the end.
    const grip = [[-0.082, 0.246, 0.402], [-0.074, 0.236, 0.409], [-0.055, 0.218, 0.418], [0, 0.208, 0.422], [0.055, 0.218, 0.418], [0.074, 0.236, 0.409], [0.082, 0.246, 0.402]];
    const hold = add(body, curve(grip.map(([z, y, x]) => [sign * x, y, z]), 0.0092, hide));
    hold.castShadow = true;
    for (const j of [-1, 1]) {
      panel(body, 0.004, 0.046, 0.05, brass, sign * 0.401, 0.246, j * 0.084, 0.0015);
      add(body, mesh(new T.TorusGeometry(0.0125, 0.0034, 8, 20), brass), sign * 0.409, 0.24, j * 0.073).rotation.x = j * 0.7;
      for (const y of [-0.015, 0.015]) add(body, mesh(new T.SphereGeometry(0.0042, 10, 8), brass), sign * 0.4035, 0.246 + y, j * 0.097);
    }
  }
  const letters = printed(initials(), 0.8, { transparent: true, depthWrite: false });
  add(body, mesh(new T.PlaneGeometry(0.294, 0.106), letters), 0, 0.217, 0.23);
  panel(body, 0.055, 0.084, 0.013, brass, 0, 0.332, 0.24, 0.005);
  const slot = standard(0x281a0f);
  add(body, mesh(new T.CircleGeometry(0.007, 16), slot), 0, 0.334, 0.247);
  panel(body, 0.007, 0.017, 0.004, slot, 0, 0.323, 0.247);
  add(body, blanket(), 0.023, 0.221, 0.001);
  nameAll(body);
  const lid = add(body, new T.Group(), 0, 0.38, -0.23);
  pivots.trunk = lid;
  lid.name = "trunk-lid";
  panel(lid, 0.805, 0.075, 0.466, metal, 0, 0.038, 0.23, 0.012);
  panel(lid, 0.743, 0.011, 0.412, lining, 0, -0.002, 0.23);
  const label = canvasMap(
    395,
    205,
    (ctx, w, h) => {
      ctx.fillStyle = "#eeddbf";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#2c3347";
      ctx.strokeStyle = "#2c3347";
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.textAlign = "center";
      ctx.font = "bold 34px Georgia";
      ctx.fillText("PINE HOLLOW", w / 2, 57);
      ctx.font = "italic 46px Georgia";
      ctx.fillText("Ruth Lindqvist", w / 2, 125);
      ctx.font = "bold 21px Georgia";
      ctx.fillText("GRADE  7     •     1947", w / 2, 168);
      paperTooth(ctx, w, h, 2212, 0.22);
    },
    1.3,
  );
  const card = add(lid, mesh(new T.PlaneGeometry(0.237, 0.123), printed(label)), 0, -0.0082, 0.246);
  card.rotation.x = Math.PI / 2;
  card.rotation.z = -0.041;
  face(lid, 0.323, 0.115, letters, 0, 0.076, 0.23);
  for (const x of [-0.28, 0.28]) {
    panel(lid, 0.036, 0.08, 0.481, wood, x, 0.041, 0.23, 0.005);
    for (const z of [0.05, 0.41]) add(lid, mesh(new T.SphereGeometry(0.007, 10, 8), brass), x, 0.082, z);
  }
  panel(lid, 0.061, 0.061, 0.011, brass, 0, 0.029, 0.47, 0.005);
  nameAll(lid);
  const diary = add(body, diaryBook(), 0.015, 0.331, 0.002);
  diary.rotation.y = -0.19;
  const shadow = contact(diary, 0.316, 0.342, 0, 0.01);
  shadow.position.y = -0.018;
  return { diary, body };
}
