import { dictionary } from "./case.js";
import { remarks } from "./supper.js";
import { asset } from "../archiveModel.js";
// Close-range marks stay on the moving lids and clock door. Only the
// transparent marks are drawn over the baked oak, preserving its lighting.
import * as T from "../../vendor/three.module.min.js";
import {
  canvasMap,
  paperTooth,
  seeded,
  speckle,
  printed,
  standard,
  add,
  mesh,
  contact,
  softBox,
  lathe,
} from "../kit/craft.js";
import { deskLabel } from "./case.js";

function writingDesk(scene) {
  // A well-used leather writing pad under the register and Miss Avery's
  // note. Its cast shadows line up with those two objects and the lamp.
  const map = canvasMap(
    830,
    456,
    (ctx, w, h) => {
      const r = seeded(1206);
      const pad = ctx.createRadialGradient(224, 131, 74, 329, 220, 490);
      pad.addColorStop(0, "#59604c");
      pad.addColorStop(0.77, "#304339");
      pad.addColorStop(1, "#192d2a");
      ctx.fillStyle = pad;
      ctx.fillRect(0, 0, w, h);
      speckle(ctx, w, h, 33500, ["#08051039", "#f7e0aa17", "#f1d3b021"], 1.08, 81);
      // Gilt tooling and four leather corner pockets.
      ctx.strokeStyle = "#b99956";
      ctx.lineWidth = 2.4;
      ctx.strokeRect(16, 16, w - 32, h - 32);
      ctx.lineWidth = 1.1;
      ctx.strokeRect(23, 23, w - 46, h - 46);
      for (const x of [0, w])
        for (const y of [0, h]) {
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(x ? -1 : 1, y ? -1 : 1);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(79, 0);
          ctx.lineTo(0, 79);
          ctx.closePath();
          ctx.fillStyle = "#442419";
          ctx.fill();
          ctx.setLineDash([4, 3]);
          ctx.stroke();
          ctx.restore();
        }
      ctx.fillStyle = "#2a202081";
      for (let i = 0; i < 13; i++) {
        ctx.beginPath();
        ctx.arc(637 + r() * 37, 360 + r() * 35, r() ** 4 * 5 + 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const [x, y, w, h, turn] of [
        [275, 235, 320, 242, -0.1],
        [611, 263, 215, 280, 0.06],
      ]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(turn);
        ctx.shadowBlur = 15;
        ctx.shadowColor = "#030704de";
        ctx.shadowOffsetX = 9;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = "#1b211c";
        ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
        ctx.restore();
      }
    },
    1.45,
  );
  const pad = add(
    scene,
    mesh(softBox(0.83, 0.456, 0.003, 0.001), printed(map, 0.69, { bumpMap: map, bumpScale: 0.0005 })),
    1.247,
    0.961,
    -2.595,
  );
  pad.rotation.x = -Math.PI / 2;
  pad.name = "teacher-desk";

  // Capped fountain pen, just within reach of the chair.
  const gold = standard(0xd3ac61, 0.6, 0.31);
  const nib = add(scene, new T.Group(), 1.35, 0.969, -2.782);
  nib.rotation.y = 0.048;
  const barrel = add(
    nib,
    mesh(
      lathe(
        [
          [0, -0.074],
          [0.004, -0.073],
          [0.006, -0.066],
          [0.006, 0.018],
          [0.007, 0.019],
          [0.007, 0.066],
          [0.005, 0.072],
          [0, 0.073],
        ],
        16,
      ),
      standard(0x151611, 0.18, 0.25),
    ),
  );
  barrel.rotation.z = -Math.PI / 2;
  for (const x of [0.021, 0.026, 0.065]) {
    add(nib, mesh(new T.CylinderGeometry(0.0073, 0.0073, 0.002, 16), gold), x, 0, 0).rotation.z = Math.PI / 2;
  }
  add(nib, mesh(softBox(0.035, 0.002, 0.003, 0.0008), gold), 0.051, 0.007, 0);
  nib.traverse((o) => {
    if (o.isMesh) o.name = "papers";
  });
  contact(nib, 0.185, 0.039).position.y = -0.006;
  for (const [x, z, w, d] of [
    [1.72, -2.35, 0.145, 0.138],
    [1.78, -2.7, 0.183, 0.119],
    [0.68, -2.67, 0.29, 0.24],
    [0.6, -2.37, 0.208, 0.166],
  ]) {
    contact(scene, w, d, x, z).position.y = 0.9607;
  }
}

// The book is open toward the aisle, its spine in the gap between the
// two page blocks on the oak reading table (nook.py). Repaint in place
// on a replay, so changing cases never leaves an old clue in the room.
function dictionarySpread(scene) {
  const pages = [-5.13, -5.4].map((x) => {
    // Bend each sheet over its block of pages (props/reading.py page_height).
    const sheet = new T.PlaneGeometry(0.257, 0.357, 40, 1);
    const at = sheet.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const t = Math.abs(x - at.getX(i) + 5.265) / 0.264;
      at.setZ(i, 0.05 * (1 - Math.exp(-11 * t)) * (1 - 0.34 * t ** 1.7));
    }
    sheet.computeVertexNormals();
    const page = add(scene, mesh(sheet, printed(null)), x, 0.7656, -0.42);
    page.rotation.set(-Math.PI / 2, 0, Math.PI);
    page.name = "table";
    return page;
  });
  let shown;
  return (word) => {
    if (word === shown) return;
    shown = word;
    const [part, definition, first, last] = dictionary[word];
    pages.forEach((page, side) => {
      const mat = page.material;
      mat.map?.dispose();
      mat.map = canvasMap(260, 360, (ctx, w, h) => {
        const rnd = seeded(7481 + side);
        const paper = ctx.createLinearGradient(side ? w : 0, 0, side ? 0 : w, 0);
        paper.addColorStop(0, "#dbc69b");
        paper.addColorStop(0.08, "#f1e6c4");
        paper.addColorStop(0.84, "#eee0bd");
        paper.addColorStop(1, "#a18a68");
        ctx.fillStyle = paper;
        ctx.fillRect(0, 0, w, h);
        paperTooth(ctx, w, h, 741 + side, 0.38);
        ctx.fillStyle = "#493727";
        ctx.textAlign = "center";
        ctx.font = "bold 11px Georgia";
        ctx.fillText((side ? last : first).toUpperCase(), 130, 23);
        ctx.fillRect(22, 29, 216, 0.8);
        ctx.fillRect(130, 40, 0.6, 294);
        // The fine letterpress in the columns falls below a screen pixel.
        for (const x of [22, 139]) {
          for (let line = 0; line < 42; line++) {
            if (side && x === 22 && line >= 13 && line <= 20) continue;
            const y = 40 + line * 7;
            let pen = line % 7 ? x : x + 5;
            while (pen < x + 94) {
              const length = Math.min(4 + rnd() * 16, x + 97 - pen);
              ctx.fillStyle = line % 7 || pen > x + 9 ? "#645344ad" : "#3e3024";
              ctx.fillRect(pen, y, length, 2.3 + rnd());
              pen += length + 1 + rnd() * 3;
            }
          }
        }
        if (!side) return;
        ctx.textAlign = "left";
        ctx.font = "bold 13px Georgia";
        ctx.fillStyle = "#34221b";
        ctx.fillText(word.toLowerCase(), 22, 148);
        const end = 22 + ctx.measureText(word.toLowerCase()).width;
        ctx.font = "italic 11px Georgia";
        ctx.fillText(part, end + 6, 148);
        ctx.font = "10px Georgia";
        let line = "", y = 163;
        for (const token of definition.split(" ")) {
          if (ctx.measureText(line + token).width > 98) {
            ctx.fillText(line, 22, y);
            y += 10;
            line = "";
          }
          line += token + " ";
        }
        ctx.fillText(line, 22, y);
        ctx.strokeStyle = "#544e49";
        ctx.beginPath();
        ctx.moveTo(18, 152);
        ctx.quadraticCurveTo(39, 150.5, end + 4, 151);
        ctx.stroke();
        ctx.fillStyle = "#b29c7a";
        ctx.beginPath();
        ctx.moveTo(232, 0);
        ctx.lineTo(260, 0);
        ctx.lineTo(260, 29);
        ctx.fill();
        ctx.fillStyle = "#d9c599";
        ctx.lineTo(233, 26);
        ctx.lineTo(232, 0);
        ctx.fill();
      }, 2);
      mat.needsUpdate = true;
    });
  };
}

export function schoolwork(scene, pivots) {
  writingDesk(scene);
  const dial = canvasMap(
    300,
    300,
    (ctx, w, h) => {
      const ivory = ctx.createRadialGradient(157, 175, 75, 150, 150, 150);
      ivory.addColorStop(0, "#f4e9cd");
      ivory.addColorStop(0.89, "#d8c6a0");
      ivory.addColorStop(1, "#75614a");
      ctx.fillStyle = ivory;
      ctx.fillRect(0, 0, w, h);
      paperTooth(ctx, w, h, 331, 0.21);
      ctx.translate(150, 150);
      ctx.fillStyle = "#241d15";
      ctx.textAlign = "center";
      ctx.font = "bold 11px Georgia";
      ctx.fillText("PINE HOLLOW", 0, -48);
      ctx.font = "9px Georgia";
      ctx.fillText("REGULATOR", 0, 60);
      ctx.font = "bold 32px Georgia";
      for (let i = 0; i < 60; i++) {
        const a = (i * Math.PI) / 30;
        ctx.save();
        ctx.rotate(a);
        ctx.fillRect(-1, -139, i % 5 === 0 ? 4 : 1.4, i % 5 === 0 ? 12 : 6);
        ctx.restore();
        if (i % 5 === 0) ctx.fillText(String(i / 5 || 12), 104 * Math.sin(a), 10 - 104 * Math.cos(a));
      }
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, 2 * Math.PI);
      ctx.fill();
    },
    2,
  );
  const face = add(scene, mesh(new T.CircleGeometry(0.193, 64), printed(dial)), 0, 3.1, -3.469);
  face.name = "clock";
  pivots.clock.attach(face);
  const spindle = add(scene, mesh(new T.SphereGeometry(0.009, 16, 8), standard(0xd5a753, 0.6, 0.25)), 0, 3.1, -3.455);
  pivots.clock.attach(spindle);

  for (const [k, lid] of pivots.lids.entries()) {
    const marks = canvasMap(
      600,
      320,
      (ctx, w, h) => {
        const r = seeded((k + 123) * 2089);
        // Pen scratches, pencil tests and ink blots differ on every seat.
        for (let i = 0; i < 55; i++) {
          const x = r() * w,
            y = r() * h;
          ctx.lineWidth = 0.3 + r() * 1.6;
          ctx.strokeStyle = i % 2 ? "#260e0866" : "#f9d69a63";
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 8 + 36 * r(), y + 8 * r() - 4);
          ctx.stroke();
        }
        const x = 430 + r() * 120;
        for (let j = 0; j < 25; j++) {
          ctx.fillStyle = "rgba(23,25,47," + (0.18 + r() * 0.5) + ")";
          ctx.beginPath();
          ctx.arc(x + (r() - 0.5) * 88, r() * 70, r() ** 4 * 5 + 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
        if (k % 3 !== 1) {
          ctx.save();
          ctx.translate(63 + r() * 280, 80 + r() * 150);
          ctx.rotate(r() - 0.5);
          ctx.font = "italic 22px Georgia";
          const doodle = ["M + J", "7 × 8 = 56", "P.H.S.", "1946", "A B C", "June 6", "I O U"][k % 7];
          ctx.fillStyle = "#ffdfaa6b";
          ctx.fillText(doodle, 0, 1);
          ctx.fillStyle = "#2a160eac";
          ctx.fillText(doodle, 0, 0);
          ctx.restore();
        }
        // A small enamel seat number, readable when comparing the register.
        ctx.fillStyle = "#25190f";
        ctx.fillRect(27, 18, 72, 38);
        ctx.fillStyle = "#b38a51";
        ctx.fillRect(28, 19, 70, 35);
        ctx.fillStyle = "#392410";
        ctx.font = "bold 27px Georgia";
        ctx.fillText(deskLabel(k), 45, 46);
        for (const x of [35, 91]) {
          ctx.beginPath();
          ctx.arc(x, 36, 2.7, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      1,
    );
    const top = add(
      lid,
      mesh(new T.PlaneGeometry(0.592, 0.34), printed(marks, 0.76, { transparent: true, depthWrite: false })),
      0,
      0.0068,
      0.174,
    );
    top.rotation.x = -Math.PI / 2;
    top.name = "lid-" + k;
    if ([2, 5, 7, 8, 11, 14].includes(k)) {
      // In the trough of the ledge behind the hinge. Each pupil sharpened
      // the pencil to a different length. Picking it still opens the desk.
      const length = 0.085 + 0.015 * (k % 6);
      const pencil = add(scene, new T.Group(), lid.position.x - 0.056, 0.7282, lid.position.z - 0.042);
      pencil.rotation.y = ((k % 3) - 1) * 0.008;
      const paint = standard(k === 5 ? 0x853524 : k === 11 ? 0x264438 : 0xd5983c);
      add(pencil, mesh(new T.CylinderGeometry(0.0043, 0.0043, length, 6), paint)).rotation.z = Math.PI / 2;
      add(pencil, mesh(new T.ConeGeometry(0.0042, 0.016, 8), standard(0xe8cd96)), length / 2 + 0.008, 0, 0).rotation.z =
        -Math.PI / 2;
      add(pencil, mesh(new T.ConeGeometry(0.0014, 0.005, 8), standard(0x362f26)), length / 2 + 0.015, 0, 0).rotation.z =
        -Math.PI / 2;
      pencil.traverse((o) => {
        if (o.isMesh) o.name = "desk-" + k;
      });
    }
  }

  const sheet = (x, z, y, w, h, turn, name, map) => {
    const stack = add(scene, new T.Group(), x, y, z);
    stack.rotation.y = turn;
    const page = add(stack, mesh(new T.PlaneGeometry(w, h), printed(map)), 0, 0.0007, 0);
    page.rotation.x = -Math.PI / 2;
    page.name = name;
    return stack;
  };
  const roll = canvasMap(300, 220, (ctx, w, h) => {
    ctx.fillStyle = "#244039";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#c7a665";
    ctx.lineWidth = 2;
    ctx.strokeRect(7, 7, 286, 206);
    ctx.strokeRect(12, 12, 276, 196);
    ctx.fillStyle = "#d9b978";
    ctx.textAlign = "center";
    ctx.font = "bold 15px Georgia";
    ctx.fillText("D I S T R I C T   N o .   4", 150, 53);
    ctx.font = "bold 32px Georgia";
    ctx.fillText("REGISTER", 150, 104);
    ctx.fillRect(87, 118, 126, 1);
    ctx.font = "18px Georgia";
    ctx.fillText("Grade VII", 150, 149);
    ctx.font = "bold 16px Georgia";
    ctx.fillText("1946  –  1947", 150, 180);
    paperTooth(ctx, w, h, 49, 0.4);
  });
  sheet(1.1, -2.59, 0.989, 0.301, 0.221, 0.1, "roll-book", roll);
  const note = canvasMap(215, 280, (ctx, w, h) => {
    ctx.fillStyle = "#f7ecd4";
    ctx.fillRect(0, 0, w, h);
    paperTooth(ctx, w, h, 934, 0.26);
    ctx.fillStyle = "#702c22";
    ctx.textAlign = "center";
    ctx.font = "bold 12px Georgia";
    ctx.fillText("DISTRICT NO. 4", w / 2, 25);
    ctx.fillRect(18, 33, 180, 1);
    ctx.fillStyle = "#392b28";
    ctx.font = "italic 11px Georgia";
    ctx.fillText("Farewell supper    ·    Feb. 14, 1957", w / 2, 48);
    ctx.textAlign = "left";
    ctx.font = "10px Georgia, serif";
    let y = 69;
    for (const paragraph of remarks) {
      let line = "";
      for (const word of paragraph.split(" ")) {
        const next = line ? line + " " + word : word;
        if (ctx.measureText(next).width > 183) {
          ctx.fillText(line, 16, y);
          y += 12;
          line = word;
        } else line = next;
      }
      ctx.fillText(line, 16, y);
      y += 19;
    }
    ctx.font = "16px Ink, cursive";
    ctx.fillStyle = "#54495c";
    ctx.fillText("No one knew.", 99, 260);
  });
  sheet(1.44, -2.565, 0.976, 0.215, 0.28, -0.06, "papers", note);
  // Pairs of wire rims, arms folded on the table, separated from the
  // register so neither their shadow nor their hit area covers the letter.
  const glasses = add(scene, new T.Group(), 1.16, 0.96, -2.315);
  glasses.rotation.y = -0.19;
  contact(glasses, 0.193, 0.093);
  const gold = standard(0xb3884e, 0.58, 0.24);
  const glass = new T.MeshBasicMaterial({ color: 0xb4dbea, transparent: true, opacity: 0.14, depthWrite: false });
  const glint = new T.MeshBasicMaterial({ color: 0xffe2b4, transparent: true, opacity: 0.55, depthWrite: false });
  for (const side of [-1, 1]) {
    const rim = add(glasses, mesh(new T.TorusGeometry(0.025, 0.0021, 12, 64), gold), side * 0.033, 0.012, 0);
    rim.rotation.x = -1.27;
    add(rim, mesh(new T.CircleGeometry(0.024, 48), glass));
    // The desk lamp slides along the edge of each lens.
    add(rim, mesh(new T.RingGeometry(0.0195, 0.0212, 24, 1, 0.5, 0.75), glint), 0, 0, 0.0004);
    add(rim, mesh(new T.RingGeometry(0.0195, 0.0204, 12, 1, 1.42, 0.16), glint), 0, 0, 0.0004);
    const arm = add(glasses, mesh(softBox(0.115, 0.0038, 0.0034, 0.0014), gold), 0, 0.003, side * 0.008);
    arm.rotation.y = 0.2 * side;
  }
  add(glasses, mesh(new T.TorusGeometry(0.008, 0.002, 10, 28, Math.PI), gold), 0, 0.012, 0);
  glasses.traverse((o) => {
    if (o.isMesh) o.name = "roll-book";
  });
  return dictionarySpread(scene);
}

// Reuse the full room shader and baked lighting on the sixteen lids. They
// share one extra material, with the school atlas replaced by four scans.
// Map in the original geometry coordinates so the grain follows the hinge.
export async function mapleLids(parts, anisotropy) {
  const maple = await new T.TextureLoader().loadAsync(asset("assets/lesson/maple.webp"));
  maple.colorSpace = T.SRGBColorSpace;
  maple.anisotropy = anisotropy;
  const source = parts["lid-0"].children[0].material;
  const finish = new T.ShaderMaterial({
    uniforms: { ...source.uniforms, patterns: { value: maple } },
    vertexShader: source.vertexShader,
    fragmentShader: source.fragmentShader,
    defines: source.defines,
    side: source.side,
  });
  for (let k = 0; k < 16; k++) {
    const lid = parts["lid-" + k];
    const centre = new T.Box3().setFromObject(lid).getCenter(new T.Vector3());
    const strip = [3, 1, 2, 0, 2, 3, 0, 1, 0, 2, 1, 3, 1, 0, 3, 2][k];
    const reverse = k % 3 === 0 || k % 5 === 0;
    for (const m of lid.children) {
      m.material = finish;
      const { uv, position, pigment } = m.geometry.attributes;
      for (let j = 0; j < position.count; j++) {
        const u = (position.getX(j) - centre.x) / 0.6;
        const v = (position.getZ(j) - centre.z) / 0.348;
        uv.setXY(
          j,
          0.5 + u * (reverse ? -0.49 : 0.49) + ((k % 4) - 1.5) * 0.144,
          1 - (strip + 0.5 + v * (k % 2 ? 0.92 : -0.92)) * 0.25,
        );
        // The four boards were scanned from redder wood: each is brought to
        // the honey brown of the boxes, one a little darker than the next.
        const [r, g, b] = [[0.49, 1.13, 2.6], [0.3, 0.46, 1.3], [0.37, 0.6, 1.2], [0.46, 1.08, 2.5]][strip];
        pigment.setXYZ(j, r, g, b);
      }
    }
  }
  return maple;
}
