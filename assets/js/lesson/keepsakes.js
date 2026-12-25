// What the pupils of 1947 left in their desks: one small model for each
// keepsake in case.js, built to sit on the floor of a desk's book box
// (y = 0 is the floor), the near edge toward +z where the pupil sits.
import * as T from "../../vendor/three.module.min.js";
import { asset } from "../archiveModel.js";
import { canvasMap, standard, seeded, paperTooth, contact } from "../kit/craft.js";

const tau = Math.PI * 2;
const flat = (map, rough = 0.85) => new T.MeshStandardMaterial({ map, roughness: rough, metalness: 0 });

// The soft line of shade round something flat, w by d, lying on the boards.
function shade(parent, w, d, dark = 0.5, reach = 0.013) {
  const at = [], tint = [], faces = [];
  const corner = 5, round = 4 * (corner + 1);
  for (const [out, alpha] of [[-0.004, dark], [0, dark], [0.3, dark * 0.45], [1, 0]]) {
    for (let k = 0; k < round; k++) {
      const quarter = Math.floor(k / (corner + 1));
      const a = ((quarter + (k % (corner + 1)) / corner) * Math.PI) / 2;
      const sx = quarter === 0 || quarter === 3 ? 1 : -1, sz = quarter < 2 ? 1 : -1;
      const grow = out < 0 ? 0 : out * reach;
      at.push(sx * (w / 2 + Math.min(0, out)) + grow * Math.cos(a), 0, sz * (d / 2 + Math.min(0, out)) + grow * Math.sin(a));
      tint.push(0.03, 0.015, 0.01, alpha);
    }
  }
  for (let ring = 0; ring < 3; ring++)
    for (let k = 0; k < round; k++) {
      const p = ring * round + k, q = ring * round + ((k + 1) % round);
      faces.push(p, q, p + round, q, q + round, p + round);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 4));
  g.setIndex(faces);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }));
  m.renderOrder = 1;
  parent.add(m);
  return m;
}

// A sheet of paper lying flat, a hair off the floor, with a printed face.
function sheet(w, d, paint, seed, tint = "#efe7d2") {
  const map = canvasMap(w * 1000, d * 1000, (ctx, cw, ch) => {
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, cw, ch);
    paperTooth(ctx, cw, ch, seed, 0.08);
    paint(ctx, cw, ch);
  }, 2);
  const g = new T.BoxGeometry(w, 0.0015, d);
  const edge = standard(tint, 0, 0.9);
  const m = new T.Mesh(g, [edge, edge, flat(map), edge, edge, edge]);
  m.position.y = 0.00075;
  shade(m, w, d, 0.42, 0.009).position.y = -0.00045;
  return m;
}
const pencilText = (ctx, text, x, y, size, colour = "rgba(60,60,70,0.85)") => {
  ctx.fillStyle = colour;
  ctx.font = "italic " + size + "px 'Comic Sans MS', 'Segoe Print', cursive";
  ctx.fillText(text, x, y);
};
function ruled(ctx, w, h, top = 30, gap = 14, margin = 22) {
  ctx.strokeStyle = "rgba(90,120,170,0.45)";
  ctx.lineWidth = 0.8;
  for (let y = top; y < h - 6; y += gap) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(190,70,70,0.5)";
  ctx.beginPath();
  ctx.moveTo(margin, 0);
  ctx.lineTo(margin, h);
  ctx.stroke();
}

// Every desk has a pupil's exercise book in it, whatever else.
export function exerciseBook(k) {
  const g = new T.Group();
  const colours = ["#2f4a6a", "#6a2f2f", "#4b5658", "#5a4a2a"];
  const cover = canvasMap(170, 210, (ctx, w, h) => {
    ctx.fillStyle = colours[k % 4];
    ctx.fillRect(0, 0, w, h);
    // Cloth tape down the spine, and edges rubbed pale by the desk.
    ctx.fillStyle = "rgba(12,10,14,.42)";
    ctx.fillRect(0, 0, 17, h);
    ctx.strokeStyle = "rgba(226,214,190,.3)";
    ctx.lineWidth = 2.2;
    ctx.strokeRect(0.6, 0.6, w - 1.2, h - 1.2);
    paperTooth(ctx, w, h, k + 3, 0.3);
    ctx.fillStyle = "#efe7d2";
    ctx.fillRect(30, 40, 110, 46);
    ctx.fillStyle = "#333";
    ctx.font = "bold 11px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("EXERCISE BOOK", 85, 56);
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(42, 74);
    ctx.lineTo(128, 74);
    ctx.stroke();
  });
  const side = standard("#e8e0cc", 0, 0.9);
  const coverMat = flat(cover);
  // Two card covers over the leaves, the top one lifting a little with use.
  const book = new T.Group();
  const card = standard(colours[k % 4], 0, 0.88);
  const part = (geometry, material, x, y) => {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, 0);
    book.add(m);
    return m;
  };
  part(new T.BoxGeometry(0.17, 0.0008, 0.21), card, 0, 0.0004);
  part(new T.BoxGeometry(0.165, 0.0066, 0.206), side, -0.001, 0.0041);
  part(new T.BoxGeometry(0.0012, 0.0076, 0.21), card, -0.0846, 0.0042);
  const lifted = part(new T.BoxGeometry(0.17, 0.0008, 0.21), [card, card, coverMat, card, card, card], 0, 0.0086);
  lifted.rotation.z = 0.012;
  shade(book, 0.17, 0.21, 0.6, 0.017).position.y = 0.0003;
  book.position.set(-0.17, 0, -0.02);
  book.rotation.y = 0.08 - (k % 3) * 0.06;
  g.add(book);
  return g;
}

function pencilMesh(len, colour = "#d8a92c") {
  const g = new T.Group();
  const body = new T.Mesh(new T.CylinderGeometry(0.0038, 0.0038, len, 6), standard(colour, 0, 0.55));
  body.rotation.z = Math.PI / 2;
  g.add(body);
  const tip = new T.Mesh(new T.ConeGeometry(0.0038, 0.016, 6), standard("#e2c49a", 0, 0.8));
  tip.rotation.z = -Math.PI / 2;
  tip.position.x = len / 2 + 0.008;
  g.add(tip);
  const lead = new T.Mesh(new T.ConeGeometry(0.0012, 0.005, 6), standard("#333", 0.2, 0.5));
  lead.rotation.z = -Math.PI / 2;
  lead.position.x = len / 2 + 0.0145;
  g.add(lead);
  g.position.y = 0.0038;
  return g;
}

const build = {
  marbles(k) {
    const g = new T.Group();
    // A drawstring bag of ticking cloth, slumped on its side.
    const bag = new T.Mesh(new T.SphereGeometry(0.045, 20, 14), standard("#cdbf9c", 0, 1));
    bag.scale.set(1, 0.55, 0.85);
    bag.position.set(0.02, 0.025, 0);
    g.add(bag);
    const neck = new T.Mesh(new T.CylinderGeometry(0.012, 0.02, 0.03, 12), standard("#cdbf9c", 0, 1));
    neck.rotation.z = Math.PI / 2;
    neck.position.set(0.07, 0.02, 0);
    g.add(neck);
    const cord = new T.Mesh(new T.TorusGeometry(0.013, 0.002, 6, 16), standard("#a8302a", 0, 0.9));
    cord.rotation.y = Math.PI / 2;
    cord.position.set(0.075, 0.02, 0);
    g.add(cord);
    // A few rolled out: glass, and the big blue shooter.
    const glass = (c, r, x, z) => {
      const m = new T.Mesh(new T.SphereGeometry(r, 16, 12), standard(c, 0, 0.08, { transparent: true, opacity: 0.85 }));
      m.position.set(x, r, z);
      g.add(m);
    };
    glass("#3a6ad8", 0.011, -0.05, 0.05);
    glass("#d84a3a", 0.008, -0.02, 0.07);
    glass("#4ab870", 0.008, 0.06, 0.06);
    glass("#e8d27a", 0.008, -0.07, 0.0);
    return g;
  },
  harmonica() {
    const g = new T.Group();
    const plate = standard("#c8c8c8", 0.9, 0.25);
    for (const y of [0.0015, 0.0195]) {
      const p = new T.Mesh(new T.BoxGeometry(0.1, 0.003, 0.026), plate);
      p.position.y = y;
      g.add(p);
    }
    const holes = canvasMap(200, 30, (ctx, w, h) => {
      ctx.fillStyle = "#c9a26a";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#1a1410";
      for (let i = 0; i < 10; i++) ctx.fillRect(8 + i * 19, 7, 11, 16);
    });
    const wood = standard("#c9a26a", 0, 0.6);
    const comb = new T.Mesh(new T.BoxGeometry(0.098, 0.016, 0.024), [wood, wood, wood, wood, flat(holes, 0.6), wood]);
    comb.position.y = 0.0105;
    g.add(comb);
    g.rotation.y = 0.4;
    return g;
  },
  mitten() {
    // Knitted in the round: a flattened tube for the hand, one for the thumb,
    // and a ribbed cuff. Stitches are 4 mm, darned in darker wool at the thumb.
    const knit = canvasMap(120, 120, (ctx, w, h) => {
      ctx.fillStyle = "#c4bcb8";
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 12)
        for (let y = -12; y < h; y += 10) {
          ctx.lineCap = "round";
          for (const [colour, width, dy] of [["#6a5a58", 6.4, 1.6], ["#ffffff", 4.4, 0]]) {
            ctx.strokeStyle = colour;
            ctx.lineWidth = width;
            ctx.beginPath();
            ctx.moveTo(x + 1.6, y + dy);
            ctx.lineTo(x + 6, y + 9 + dy);
            ctx.lineTo(x + 10.4, y + dy);
            ctx.stroke();
          }
        }
    }, 2);
    knit.wrapS = knit.wrapT = T.RepeatWrapping;
    const wool = new T.MeshStandardMaterial({ map: knit, bumpMap: knit, bumpScale: 0.8, roughness: 1, vertexColors: true });
    // Rows [along, across, half width, half height], along +z to the cuff.
    const tube = (rows, n, colour, stitches, rib = 0) => {
      const position = [], uv = [], color = [], index = [];
      rows.forEach(([z, x, rx, ry], j) => {
        for (let i = 0; i <= n; i++) {
          const a = (i / n) * tau;
          const swell = 1 + rib * Math.cos((a * n) / 5);
          position.push(x + rx * swell * Math.cos(a), ry * (1 + swell * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.8), z);
          uv.push((i / n) * stitches * 0.1, z * 25);
          color.push(...colour(j / (rows.length - 1), Math.cos((a * n) / 5)));
          if (j && i) {
            const q = j * (n + 1) + i;
            index.push(q, q - 1, q - n - 1, q - 1, q - n - 2, q - n - 1);
          }
        }
      });
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(position, 3));
      geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      geo.setAttribute("color", new T.Float32BufferAttribute(color, 3));
      geo.setIndex(index);
      geo.computeVertexNormals();
      return new T.Mesh(geo, wool);
    };
    const red = new T.Color("#b02a22"), dark = new T.Color("#7a2320"), cream = new T.Color("#d9cfba");
    const g = new T.Group();
    g.add(
      tube([[-0.0805, 0.001, 0.004, 0.0015], [-0.079, 0.001, 0.015, 0.0045], [-0.073, 0.001, 0.0265, 0.0075], [-0.062, 0, 0.035, 0.0095], [-0.045, 0, 0.0392, 0.0105], [-0.02, 0, 0.0402, 0.011], [0.005, 0, 0.0398, 0.0112], [0.026, 0, 0.0372, 0.0105], [0.04, 0, 0.0342, 0.0095], [0.047, 0, 0.0325, 0.0088]], 40, () => red.toArray(), 5),
    );
    const thumb = tube([[-0.049, 0, 0.003, 0.001], [-0.0475, 0, 0.0085, 0.004], [-0.042, 0, 0.0125, 0.0068], [-0.03, 0, 0.0145, 0.008], [-0.01, 0, 0.0152, 0.0085], [0.012, 0, 0.0165, 0.009], [0.026, 0, 0.0155, 0.0085]], 24, (t) => (t < 0.42 ? dark : red).toArray(), 2.4);
    thumb.position.set(-0.042, 0.0008, 0.006);
    thumb.rotation.y = 0.62;
    g.add(thumb);
    // Knit two, purl two: ribs that pull the cuff in.
    g.add(
      tube([[0.044, 0, 0.0318, 0.0084], [0.047, 0, 0.0325, 0.0092], [0.056, 0, 0.0318, 0.009], [0.07, 0, 0.0322, 0.0092], [0.082, 0, 0.0335, 0.0096], [0.0845, 0, 0.0328, 0.0088], [0.0835, 0, 0.029, 0.0062], [0.07, 0, 0.0275, 0.005]], 120, (t, rib) => cream.clone().multiplyScalar((0.78 + 0.22 * rib) * (t > 0.8 ? 0.45 : 1)).toArray(), 5, 0.035),
    );
    g.rotation.y = -0.3;
    return g;
  },
  comic() {
    return sheet(0.17, 0.25, (ctx, w, h) => {
      ctx.fillStyle = "#e9c43a";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#c8282a";
      ctx.fillRect(0, 0, w, 56);
      ctx.fillStyle = "#fff8e0";
      ctx.font = "bold 22px Impact, 'Arial Black', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("CAPTAIN", w / 2, 26);
      ctx.fillText("MARVEL", w / 2, 50);
      ctx.font = "bold 9px Arial, sans-serif";
      ctx.fillStyle = "#222";
      ctx.fillText("ADVENTURES  ·  10¢", w / 2, 70);
      // A caped hero mid-leap, in flat colour.
      ctx.fillStyle = "#c8282a";
      ctx.beginPath();
      ctx.moveTo(40, 130);
      ctx.lineTo(80, 100);
      ctx.lineTo(120, 210);
      ctx.lineTo(60, 200);
      ctx.fill();
      ctx.fillStyle = "#b82a2a";
      ctx.fillRect(72, 110, 30, 60);
      ctx.fillStyle = "#f1c27a";
      ctx.beginPath();
      ctx.arc(88, 98, 13, 0, tau);
      ctx.fill();
      ctx.fillStyle = "#e9a020";
      ctx.beginPath();
      ctx.moveTo(84, 120);
      ctx.lineTo(94, 132);
      ctx.lineTo(84, 146);
      ctx.fill();
      ctx.fillStyle = "#3a5ea8";
      ctx.fillRect(74, 168, 10, 40);
      ctx.fillRect(90, 168, 10, 40);
    }, 11, "#e9c43a");
  },
  note() {
    // Folded in half and opened a little, like a tent.
    const g = new T.Group();
    const map = canvasMap(80, 60, (ctx, w, h) => {
      ctx.fillStyle = "#f0ead8";
      ctx.fillRect(0, 0, w, h);
      ruled(ctx, w, h, 10, 8, 6);
      pencilText(ctx, "skating?", 10, 22, 9);
      pencilText(ctx, "YES  NO", 10, 38, 8);
    });
    const half = (sign) => {
      const m = new T.Mesh(new T.PlaneGeometry(0.08, 0.03), new T.MeshStandardMaterial({ map, roughness: 0.9, side: T.DoubleSide }));
      m.rotation.x = -Math.PI / 2 + sign * 0.35;
      m.position.set(0, 0.005, sign * 0.0142);
      return m;
    };
    g.add(half(-1), half(1));
    g.rotation.y = 0.5;
    return g;
  },
  homework(k) {
    const g = new T.Group();
    g.add(
      sheet(0.2, 0.26, (ctx, w, h) => {
        ruled(ctx, w, h);
        pencilText(ctx, "Long Division", 30, 22, 11);
        const r = seeded(k + 5);
        for (let i = 0; i < 7; i++) {
          const a = 100 + Math.floor(r() * 800),
            b = 2 + Math.floor(r() * 8);
          pencilText(ctx, i + 1 + ".  " + a + " ÷ " + b + " = " + (i < 4 ? Math.floor(a / b) : ""), 30, 46 + i * 28, 10);
        }
        ctx.save();
        ctx.translate(110, 230);
        ctx.rotate(-0.12);
        pencilText(ctx, "Show your working. — E.A.", -60, 0, 9, "rgba(190,40,40,0.9)");
        ctx.restore();
      }, k),
    );
    const p = pencilMesh(0.13, "#b8302a");
    p.position.set(0.04, 0.004, 0.1);
    p.rotation.y = 0.3;
    g.add(p);
    return g;
  },
  // The teacher from behind, on a sheet that was folded once and has lost a
  // corner. The lost corners are cut along the picture's own edges.
  drawing() {
    const w = 0.2, d = 0.26, map = new T.TextureLoader().load(asset("assets/lesson/avery_sketch.webp"));
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    const g = new T.PlaneGeometry(w, d, 24, 32).rotateX(-Math.PI / 2);
    const at = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < at.count; i++) {
      let u = uv.getX(i), v = 1 - uv.getY(i);
      const torn = u - v * 1.226 - 0.944, worn = u + v * 1.24 - 2.216;
      if (torn > 0) (u -= torn / 2), (v += torn / 2.452);
      if (worn > 0) (u -= worn / 2), (v -= worn / 2.48);
      uv.setXY(i, u, 1 - v);
      const curl = Math.max(0, u - v * 1.3 - 0.72);
      at.setXYZ(i, (u - 0.5) * w, 0.0014 + 0.0034 * Math.exp(-Math.abs(v - 0.5) * 9) + 0.05 * curl * curl, (v - 0.5) * d);
    }
    g.computeVertexNormals();
    const paper = flat(map, 0.92);
    paper.side = T.DoubleSide;
    const m = new T.Mesh(g, paper);
    shade(m, w - 0.003, d - 0.003, 0.55, 0.014).position.y = 0.0003;
    return m;
  },
  jacks() {
    const g = new T.Group();
    const lid = canvasMap(100, 100, (ctx, w, h) => {
      ctx.fillStyle = "#2a5a3a";
      ctx.beginPath();
      ctx.arc(50, 50, 50, 0, tau);
      ctx.fill();
      ctx.strokeStyle = "#d8b85a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(50, 50, 42, 0, tau);
      ctx.stroke();
      ctx.fillStyle = "#d8b85a";
      ctx.font = "bold 13px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("PRINCE", 50, 48);
      ctx.font = "9px Georgia, serif";
      ctx.fillText("TOBACCO", 50, 62);
    });
    const tin = standard("#2a5a3a", 0.7, 0.35);
    const can = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.02, 32), [tin, flat(lid, 0.4), tin]);
    can.position.y = 0.01;
    g.add(can);
    // Two jacks and the red ball out of the tin.
    const jackMat = standard("#9aa0a8", 0.8, 0.35);
    const jack = (x, z, r) => {
      const j = new T.Group();
      for (const axis of [[0, 0, 0], [0, 0, Math.PI / 2], [Math.PI / 2, 0, 0]]) {
        const arm = new T.Mesh(new T.CylinderGeometry(0.0016, 0.0016, 0.022, 6), jackMat);
        arm.rotation.set(...axis);
        j.add(arm);
      }
      j.position.set(x, 0.009, z);
      j.rotation.set(0.6, r, 0.4);
      g.add(j);
    };
    jack(0.06, 0.03, 0.3);
    jack(0.055, -0.03, 1.2);
    const ball = new T.Mesh(new T.SphereGeometry(0.011, 16, 12), standard("#c8282a", 0, 0.35));
    ball.position.set(-0.055, 0.011, 0.04);
    g.add(ball);
    return g;
  },
  valentine() {
    const s = new T.Shape();
    s.moveTo(0, -0.04);
    s.bezierCurveTo(-0.06, 0.0, -0.05, 0.05, -0.022, 0.045);
    s.bezierCurveTo(-0.008, 0.042, 0, 0.03, 0, 0.022);
    s.bezierCurveTo(0, 0.03, 0.008, 0.042, 0.022, 0.045);
    s.bezierCurveTo(0.05, 0.05, 0.06, 0.0, 0, -0.04);
    const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.001, bevelEnabled: false, curveSegments: 20 }), standard("#b8282a", 0, 0.85));
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.001;
    const g = new T.Group();
    g.add(m);
    g.rotation.y = 0.25;
    return g;
  },
  recipe(k) {
    return sheet(0.127, 0.076, (ctx, w, h) => {
      ruled(ctx, w, h, 22, 9, 6);
      ctx.fillStyle = "rgba(170,60,60,0.7)";
      ctx.fillRect(0, 14, w, 1);
      pencilText(ctx, "Grandma Holm’s Molasses Cookies", 6, 11, 6.5, "rgba(40,40,90,0.9)");
      pencilText(ctx, "1 cup molasses, ½ cup butter,", 8, 30, 5.5, "rgba(40,40,90,0.8)");
      pencilText(ctx, "2 eggs, 3 cups flour, ginger…", 8, 39, 5.5, "rgba(40,40,90,0.8)");
      ctx.fillStyle = "rgba(180,140,70,0.25)";
      ctx.beginPath();
      ctx.arc(90, 55, 9, 0, tau);
      ctx.fill();
    }, k + 40, "#f3ead0");
  },
  ruler() {
    const map = canvasMap(300, 35, (ctx, w, h) => {
      ctx.fillStyle = "#c69a5c";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#3a2a1a";
      ctx.fillStyle = "#3a2a1a";
      ctx.font = "7px Arial";
      for (let i = 0; i <= 96; i++) {
        const x = 6 + i * 3;
        const len = i % 8 === 0 ? 12 : i % 4 === 0 ? 8 : 4;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, len);
        ctx.stroke();
        if (i % 8 === 0 && i) ctx.fillText(String(i / 8), x - 2, 21);
      }
    });
    const wood = standard("#b48a4e", 0, 0.7);
    const m = new T.Mesh(new T.BoxGeometry(0.305, 0.005, 0.032), [wood, wood, flat(map, 0.6), wood, wood, wood]);
    m.position.y = 0.0025;
    const g = new T.Group();
    g.add(m);
    g.rotation.y = -0.15;
    return g;
  },
  map(k) {
    return sheet(0.18, 0.14, (ctx, w, h) => {
      ctx.strokeStyle = "rgba(50,50,60,0.8)";
      ctx.lineWidth = 1;
      ctx.strokeRect(20, 20, 70, 45);
      pencilText(ctx, "SCHOOL", 30, 47, 9);
      ctx.beginPath();
      ctx.moveTo(0, 90);
      ctx.bezierCurveTo(60, 80, 120, 110, 180, 95);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(130, 30);
      ctx.lineTo(130, 60);
      ctx.stroke();
      pencilText(ctx, "flagpole", 112, 26, 7);
      ctx.strokeStyle = "rgba(190,40,40,0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(138, 52);
      ctx.lineTo(150, 64);
      ctx.moveTo(150, 52);
      ctx.lineTo(138, 64);
      ctx.stroke();
      pencilText(ctx, "NOT HERE", 120, 82, 9, "rgba(190,40,40,0.9)");
    }, k + 60, "#e8dfc2");
  },
  stamps() {
    const cover = canvasMap(160, 200, (ctx, w, h) => {
      ctx.fillStyle = "#2a3f5a";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#c8a84e";
      ctx.lineWidth = 2;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.fillStyle = "#c8a84e";
      ctx.font = "bold 15px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("STAMPS", w / 2, 90);
      ctx.font = "9px Georgia, serif";
      ctx.fillText("OF THE WORLD", w / 2, 108);
    });
    const side = standard("#e8e0cc", 0, 0.9);
    const cloth = standard("#2a3f5a", 0, 0.8);
    const m = new T.Mesh(new T.BoxGeometry(0.16, 0.02, 0.2), [cloth, side, flat(cover, 0.75), cloth, side, side]);
    m.position.y = 0.01;
    const g = new T.Group();
    g.add(m);
    g.rotation.y = 0.12;
    return g;
  },
  pencil() {
    const g = pencilMesh(0.05);
    g.rotation.y = 0.7;
    // Tooth marks: a ragged chewed end.
    const end = new T.Mesh(new T.CylinderGeometry(0.0036, 0.0042, 0.006, 6), standard("#b89040", 0, 1));
    end.rotation.z = Math.PI / 2;
    end.position.x = -0.027;
    g.add(end);
    return g;
  },
  postcard(k) {
    return sheet(0.15, 0.1, (ctx, w, h) => {
      ctx.strokeStyle = "rgba(60,60,70,0.6)";
      ctx.beginPath();
      ctx.moveTo(w / 2, 10);
      ctx.lineTo(w / 2, h - 10);
      ctx.stroke();
      ctx.strokeRect(w - 34, 8, 24, 28);
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(w / 2 + 8, 50 + i * 12);
        ctx.lineTo(w - 10, 50 + i * 12);
        ctx.stroke();
      }
      pencilText(ctx, "Dear Miss Avery,", 8, 22, 8, "rgba(30,40,100,0.85)");
      pencilText(ctx, "We’re back in…", 8, 36, 7, "rgba(30,40,100,0.8)");
    }, k + 80, "#e8dfc4");
  },
  lemon(k) {
    // Looks blank. That's the point.
    return sheet(0.2, 0.14, () => {}, k + 90, "#f5efdc");
  },
};

export function keepsake(id, k) {
  const thing = (build[id] || build.note)(k);
  // Whatever isn't a sheet of paper sits in a soft pool of its own shade.
  const box = new T.Box3().setFromObject(thing), size = box.getSize(new T.Vector3()), middle = box.getCenter(new T.Vector3());
  if (size.y > 0.006) contact(thing, size.x + 0.035, size.z + 0.035, middle.x - thing.position.x, middle.z - thing.position.z);
  return thing;
}
