// Small props added around the office and quay. Most are red herrings.
// Each is a named group so the raycaster can examine it, and each sits on a
// contact shadow so it reads as resting on the surface. Printed surfaces are
// painted at several canvas pixels per millimetre so they stay sharp when a
// player zooms right up to them.
//
// Each curio is an exported builder, `calendar(parent)` etc., that makes a
// named Group at the origin, adds it to `parent` and returns `{ group }`.
// Curios with something to adjust later also return `set`: watch.set(minutes)
// and tideTable.set(highWaterMinutes). curios() places them from PLACES.
// Generic helpers live in kit/craft.js; use those for new props.
import * as T from "../vendor/three.module.min.js";
import { hourText } from "./archiveCase.js";
import {
  add, canvasMap, contact, frameGeometry, lathe, lines, mesh, nameAll, paperTooth,
  printed, roundedShape, seeded, getAnisotropy, setAnisotropy, softBox, speckle, standard, tau,
} from "./kit/craft.js";

const brass = standard(0xc99250, 0.9, 0.28);
const silver = standard(0xd8d3c8, 1, 0.16);
const blackEnamel = standard(0x101012, 0.3, 0.25);
function group(parent, name) {
  const g = new T.Group();
  g.name = name;
  parent.add(g);
  return g;
}

export function calendar(parent) {
  const g = group(parent, "calendar");
  const page = canvasMap(
    208,
    244,
    (ctx, w, h) => {
      ctx.fillStyle = "#f4ebd5";
      ctx.fillRect(0, 0, w, h);
      paperTooth(ctx, w, h, 3);
      ctx.fillStyle = "#7c1d16";
      ctx.fillRect(0, 0, w, 46);
      ctx.fillStyle = "#f8ecd2";
      ctx.textAlign = "center";
      ctx.font = "600 20px Georgia, serif";
      ctx.fillText("NOVEMBER", w / 2, 24);
      ctx.font = "11px Georgia, serif";
      ctx.fillText("1936", w / 2, 39);
      ctx.fillStyle = "#1e1611";
      ctx.font = "700 92px Georgia, serif";
      ctx.fillText("19", w / 2, 136);
      ctx.strokeStyle = "rgba(194,42,28,.92)";
      ctx.lineWidth = 3.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.ellipse(w / 2 + 3, 104, 66, 46, -0.07, 0.25, tau + 0.05);
      ctx.stroke();
      ctx.fillStyle = "#1e1611";
      ctx.font = "italic 17px Georgia, serif";
      ctx.fillText("Thursday", w / 2, 180);
      ctx.fillStyle = "#968a74";
      ctx.fillRect(22, 192, w - 44, 0.8);
      ctx.fillStyle = "#33406a";
      ctx.font = "italic 13px Georgia, serif";
      ctx.fillText("Lindqvist re crates", w / 2, 214);
      ctx.font = "8px Georgia, serif";
      ctx.fillStyle = "#7a6d58";
      ctx.fillText("Sun rises 7.21 · Sets 4.04", w / 2, 234);
    },
    5,
  );
  const edges = canvasMap(
    64,
    64,
    (ctx, w, h) => {
      ctx.fillStyle = "#e9dfc6";
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 1.3) {
        ctx.fillStyle = y % 2.6 < 1.3 ? "#cfc2a3" : "#f3ead3";
        ctx.fillRect(0, y, w, 0.6);
      }
    },
    4,
  );
  // The tear-off block leans back in a brass easel set into a walnut base.
  const easel = new T.Group();
  easel.position.set(0, 0.016, 0.004);
  easel.rotation.x = -0.3;
  g.add(easel);
  add(
    easel,
    mesh(softBox(0.104, 0.122, 0.014, 0.0012), [
      printed(edges),
      printed(edges),
    ]),
    0,
    0.061,
    0,
  );
  // The page faces the room. A plain board closes the back of the block.
  add(
    easel,
    mesh(new T.PlaneGeometry(0.102, 0.12), printed(page, 0.78)),
    0,
    0.061,
    0.0073,
  );
  add(
    easel,
    mesh(softBox(0.108, 0.126, 0.002, 0.0006), standard(0x2a1a11, 0, 0.8)),
    0,
    0.061,
    -0.0082,
  );
  add(
    easel,
    mesh(frameGeometry(0.116, 0.134, 0.007, 0.004), brass),
    0,
    0.061,
    0.006,
  );
  const rings = new T.TorusGeometry(0.004, 0.0009, 10, 24);
  for (const x of [-0.03, 0.03]) {
    const ring = add(easel, mesh(rings, brass), x, 0.127, 0.001);
    ring.rotation.y = Math.PI / 2;
  }
  add(
    g,
    mesh(softBox(0.14, 0.016, 0.076, 0.004), standard(0x3b2214, 0.05, 0.38)),
    0,
    0.008,
    -0.012,
  );
  contact(g, 0.2, 0.12, 0, -0.012);
  nameAll(g);
  return { group: g };
}

export function ashtray(parent) {
  const g = group(parent, "ashtray");
  // Spun brass, worn bright on the rim and dull in the bowl, with three
  // rests pressed into the lip.
  const dish = lathe(
    [
      [0, 0],
      [0.041, 0],
      [0.044, 0.002],
      [0.047, 0.011],
      [0.052, 0.0185],
      [0.0585, 0.0215],
      [0.0605, 0.0232],
      [0.0595, 0.0248],
      [0.056, 0.0246],
      [0.05, 0.0215],
      [0.045, 0.0165],
      [0.041, 0.011],
      [0, 0.011],
    ],
    96,
  );
  const lip = dish.attributes.position;
  for (let i = 0; i < lip.count; i++) {
    const r = Math.hypot(lip.getX(i), lip.getZ(i));
    if (r < 0.0485 || lip.getY(i) < 0.018) continue;
    const off = Math.abs(
      ((Math.atan2(lip.getZ(i), lip.getX(i)) + tau + 0.6) % (tau / 3)) - tau / 6,
    );
    const dip = Math.max(0, 1 - (off * r) / 0.0062);
    lip.setY(i, lip.getY(i) - 0.0044 * dip * dip * (3 - 2 * dip));
  }
  dish.computeVertexNormals();
  add(g, mesh(dish, standard(0xb98546, 0.92, 0.34)));
  // Ash, slightly heaped.
  const ashMap = canvasMap(
    80,
    80,
    (ctx, w, h) => {
      ctx.fillStyle = "#8a857d";
      ctx.fillRect(0, 0, w, h);
      speckle(
        ctx,
        w,
        h,
        1400,
        ["#b9b4aa", "#5f5a53", "#d6d1c6", "#3c3833"],
        0.6,
        7,
      );
    },
    6,
  );
  const heap = new T.CircleGeometry(0.036, 40);
  const hp = heap.attributes.position;
  for (let i = 0; i < hp.count; i++) {
    const r = Math.hypot(hp.getX(i), hp.getY(i));
    hp.setZ(i, 0.003 * Math.max(0, 1 - r / 0.036) ** 1.5);
  }
  heap.computeVertexNormals();
  const ash = add(g, mesh(heap, printed(ashMap, 1)), 0, 0.0112, 0);
  ash.rotation.x = -Math.PI / 2;
  // Two burnt matches: a pale stick each, charred and curled at the head.
  const stick = standard(0xc9a878, 0, 0.85),
    char = standard(0x17120f, 0, 0.95);
  for (const [x, z, yaw] of [
    [0.012, -0.012, 0.35],
    [0.018, 0.004, -0.5],
  ]) {
    const match = new T.Group();
    match.position.set(x, 0.0152, z);
    match.rotation.set(0, yaw, 0.09);
    g.add(match);
    add(match, mesh(softBox(0.026, 0.0021, 0.0021, 0.0003), stick), 0.007, 0, 0);
    add(match, mesh(softBox(0.013, 0.0018, 0.0018, 0.0005), char), -0.012, 0.0004, 0.0003);
    add(match, mesh(new T.SphereGeometry(0.0017, 12, 8), char), -0.019, 0.001, 0.0007);
  }
  // The message slip that didn’t quite catch.
  const slip = canvasMap(
    120,
    56,
    (ctx, w, h) => {
      ctx.fillStyle = "#efe3c9";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.78, 0);
      for (let y = 0; y <= h; y += 4)
        ctx.lineTo(
          w * (0.74 + 0.1 * Math.sin(y * 0.9) + 0.05 * Math.sin(y * 2.3)),
          y,
        );
      ctx.lineTo(0, h);
      ctx.fill();
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = "#9a2b22";
      ctx.font = "600 9px Georgia";
      ctx.fillText("TELEPHONE", 6, 12);
      ctx.fillStyle = "#2a3b56";
      ctx.font = "italic 12px Georgia";
      ctx.fillText("…ring back on ext.", 6, 32);
      const burn = ctx.createLinearGradient(w * 0.5, 0, w, 0);
      burn.addColorStop(0, "rgba(60,30,5,0)");
      burn.addColorStop(0.45, "rgba(70,35,8,.55)");
      burn.addColorStop(0.62, "rgba(25,12,2,1)");
      ctx.fillStyle = burn;
      ctx.fillRect(0, 0, w, h);
    },
    6,
  );
  const s = add(
    g,
    mesh(
      new T.PlaneGeometry(0.052, 0.024),
      printed(slip, 0.85, { transparent: true, alphaTest: 0.4 }),
    ),
    -0.012,
    0.0142,
    0.01,
  );
  s.rotation.set(-Math.PI / 2 + 0.05, 0, 0.5);
  contact(g, 0.15, 0.15);
  nameAll(g);
  return { group: g };
}

export function matchbook(parent) {
  const g = group(parent, "matchbook");
  const cover = canvasMap(
    38,
    58,
    (ctx, w, h) => {
      ctx.fillStyle = "#8e1f18";
      ctx.fillRect(0, 0, w, h);
      speckle(
        ctx,
        w,
        h,
        400,
        ["rgba(0,0,0,.08)", "rgba(255,220,200,.06)"],
        0.25,
        9,
      );
      ctx.strokeStyle = "#e2bd72";
      ctx.lineWidth = 0.6;
      ctx.strokeRect(2.2, 2.2, w - 4.4, h - 13);
      ctx.fillStyle = "#f1d391";
      ctx.textAlign = "center";
      ctx.font = "600 3.4px Georgia";
      ctx.fillText("THE", w / 2, 13);
      ctx.font = "700 8.2px Georgia";
      ctx.fillText("GRAPES", w / 2, 22.5);
      ctx.font = "italic 3.3px Georgia";
      ctx.fillText("Narrow Street", w / 2, 29);
      ctx.fillText("Limehouse, E.14", w / 2, 33.4);
      ctx.font = "3px Georgia";
      ctx.fillText("ALES · STOUT · LUNCHEONS", w / 2, 40);
      // The tuck flap and the striker.
      ctx.fillStyle = "#6d1711";
      ctx.fillRect(0, h - 9, w, 9);
      ctx.fillStyle = "#3a2a21";
      ctx.fillRect(0, h - 5.5, w, 3.5);
      ctx.save();
      ctx.translate(0, h - 5.5);
      speckle(ctx, w, 3.5, 200, ["#5b4636", "#221812"], 0.3, 4);
      ctx.restore();
    },
    24,
  );
  const book = add(
    g,
    mesh(softBox(0.038, 0.058, 0.006, 0.0012), [
      printed(cover, 0.7),
      standard(0x7d1b15, 0, 0.7),
    ]),
    0,
    0.003,
    0,
  );
  book.rotation.x = -Math.PI / 2;
  contact(g, 0.065, 0.085);
  nameAll(g);
  return { group: g };
}

export function photo(parent) {
  const g = group(parent, "photo");
  // A sepia print: deck, rail, two men, the Solent behind. Painted soft,
  // then grained and vignetted like a 1930s snapshot.
  const picture = canvasMap(
    78,
    104,
    (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#e3d4b2");
      sky.addColorStop(0.52, "#c9b48c");
      sky.addColorStop(0.53, "#8f7a57");
      sky.addColorStop(0.62, "#a48d66");
      sky.addColorStop(1, "#5d4a31");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.filter = "blur(0.35px)";
      // Distant shore and a far sail.
      ctx.fillStyle = "rgba(110,92,64,.55)";
      ctx.beginPath();
      ctx.moveTo(0, 53);
      ctx.quadraticCurveTo(20, 50, 40, 52.5);
      ctx.lineTo(40, 55);
      ctx.lineTo(0, 55);
      ctx.fill();
      ctx.fillStyle = "rgba(240,230,210,.8)";
      ctx.beginPath();
      ctx.moveTo(62, 51);
      ctx.lineTo(65, 41);
      ctx.lineTo(66, 51);
      ctx.fill();
      // Mast, boom and stays.
      ctx.strokeStyle = "#4a3b28";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(15, 76);
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(15, 66);
      ctx.lineTo(78, 71);
      ctx.stroke();
      ctx.lineWidth = 0.3;
      ctx.beginPath();
      ctx.moveTo(14, 2);
      ctx.lineTo(78, 46);
      ctx.moveTo(14, 2);
      ctx.lineTo(0, 60);
      ctx.stroke();
      // Two men in blazers.
      function man(x, s, cap, lean) {
        ctx.save();
        ctx.translate(x, 0);
        ctx.rotate(lean);
        const coat = ctx.createLinearGradient(-12 * s, 0, 12 * s, 0);
        coat.addColorStop(0, "#241c14");
        coat.addColorStop(0.6, "#3a2e21");
        coat.addColorStop(1, "#1d160f");
        ctx.fillStyle = coat;
        ctx.beginPath();
        ctx.moveTo(-9 * s, 98);
        ctx.quadraticCurveTo(-11 * s, 62, -7 * s, 55);
        ctx.quadraticCurveTo(0, 51, 7 * s, 55);
        ctx.quadraticCurveTo(11 * s, 62, 9 * s, 98);
        ctx.fill();
        ctx.fillStyle = "#d8cbb1";
        ctx.beginPath();
        ctx.moveTo(-2 * s, 55);
        ctx.lineTo(0, 64);
        ctx.lineTo(2 * s, 55);
        ctx.fill();
        const face = ctx.createRadialGradient(-1, 47, 0.5, 0, 48, 5 * s);
        face.addColorStop(0, "#e2cfa8");
        face.addColorStop(1, "#a88d62");
        ctx.fillStyle = face;
        ctx.beginPath();
        ctx.ellipse(0, 48, 3.6 * s, 4.5 * s, 0, 0, tau);
        ctx.fill();
        ctx.fillStyle = cap ? "#efe6d2" : "#3e3122";
        ctx.beginPath();
        ctx.ellipse(
          0,
          44.2 - (cap ? 0.6 : 0),
          4.2 * s,
          cap ? 1.8 : 1.3,
          0,
          Math.PI,
          tau,
        );
        ctx.fill();
        if (cap) ctx.fillRect(-1 * s, 43.6, 6 * s, 0.9);
        ctx.restore();
      }
      man(33, 1, false, 0.02);
      man(53, 1.2, true, -0.03);
      // Deck rail in the foreground.
      ctx.fillStyle = "#3c2f1f";
      ctx.fillRect(0, 84, w, 2);
      for (let x = 3; x < w; x += 9) ctx.fillRect(x, 84, 1.2, 20);
      ctx.filter = "none";
      paperTooth(ctx, w, h, 11, 0.09);
      const vignette = ctx.createRadialGradient(
        w / 2,
        h / 2,
        w * 0.3,
        w / 2,
        h / 2,
        w * 0.85,
      );
      vignette.addColorStop(0, "rgba(60,40,20,0)");
      vignette.addColorStop(1, "rgba(60,40,20,.45)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, w, h);
    },
    12,
  );
  const stand = new T.Group();
  stand.rotation.x = -0.17;
  g.add(stand);
  const fw = 0.1,
    fh = 0.128,
    mid = fh / 2 + 0.001;
  add(stand, mesh(frameGeometry(fw, fh, 0.011, 0.007), silver), 0, mid, 0);
  // Cream mount, the print and a faint sheen of glass over both.
  add(
    stand,
    mesh(
      new T.PlaneGeometry(fw - 0.016, fh - 0.016),
      standard(0xe9e0cb, 0, 0.9),
    ),
    0,
    mid,
    0.0005,
  );
  add(
    stand,
    mesh(new T.PlaneGeometry(0.06, 0.08), printed(picture, 0.45)),
    0,
    mid + 0.002,
    0.0009,
  );
  add(
    stand,
    mesh(
      new T.PlaneGeometry(fw - 0.016, fh - 0.016),
      new T.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.02,
        metalness: 0,
        transparent: true,
        opacity: 0.08,
        envMapIntensity: 1.5,
      }),
    ),
    0,
    mid,
    0.0016,
  );
  const velvet = standard(0x1d2a22, 0, 0.95);
  add(
    stand,
    mesh(softBox(fw - 0.006, fh - 0.006, 0.003, 0.0008), velvet),
    0,
    mid,
    -0.003,
  );
  const strut = add(
    g,
    mesh(softBox(0.022, 0.1, 0.003, 0.001), velvet),
    0,
    0.046,
    -0.043,
  );
  strut.rotation.x = 0.42;
  contact(g, 0.15, 0.1, 0, -0.02);
  nameAll(g);
  return { group: g };
}

export function spike(parent) {
  const g = group(parent, "spike");
  add(
    g,
    mesh(
      lathe([
        [0, 0],
        [0.034, 0],
        [0.036, 0.002],
        [0.036, 0.006],
        [0.031, 0.009],
        [0.02, 0.011],
        [0.012, 0.014],
        [0.009, 0.019],
        [0.006, 0.021],
        [0.0026, 0.024],
        [0, 0.024],
      ]),
      brass,
    ),
  );
  add(
    g,
    mesh(new T.CylinderGeometry(0.0019, 0.0021, 0.11, 14), brass),
    0,
    0.079,
    0,
  );
  add(g, mesh(new T.ConeGeometry(0.0019, 0.012, 14), brass), 0, 0.14, 0);
  const notes = [
    ["Mrs Hale", "Please ring home."],
    ["Port authority", "Halcyon, Berth 14. Sat."],
    ["Lloyd’s", "Noon tomorrow is agreed."],
    ["Lloyd’s", "Will ring again."],
    ["Mr Hale", "Car at 7.15. Calais boat."],
  ];
  // Slips are impaled just above centre and sag under their own weight.
  notes.forEach(([who, text], i) => {
    const map = canvasMap(
      76,
      52,
      (ctx, w, h) => {
        ctx.fillStyle = i % 2 ? "#f3ebd8" : "#e9efe3";
        ctx.fillRect(0, 0, w, h);
        paperTooth(ctx, w, h, i + 20);
        ctx.fillStyle = "#9a2b22";
        ctx.font = "600 4.6px Georgia";
        ctx.fillText("TELEPHONE MESSAGE", 4, 7);
        ctx.fillStyle = "#b9ab8f";
        for (let y = 16; y < h - 2; y += 8) ctx.fillRect(4, y, w - 8, 0.3);
        ctx.fillStyle = "#28374f";
        ctx.font = "italic 6px Georgia";
        ctx.fillText(who, 5, 15);
        ctx.font = "italic 5.6px Georgia";
        ctx.fillText(text, 5, 23);
        ctx.fillText("— N.F.", w - 22, 39);
        // The hole where the spike went through.
        ctx.fillStyle = "rgba(60,40,20,.5)";
        ctx.beginPath();
        ctx.arc(w / 2, 30, 1.1, 0, tau);
        ctx.fill();
      },
      8,
    );
    const sheet = new T.PlaneGeometry(0.076, 0.052, 12, 8);
    const p = sheet.attributes.position;
    // The hole is 4 mm below the canvas centre; move it to the origin.
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k),
        y = p.getY(k) + 0.004;
      p.setY(k, y);
      p.setZ(k, -2.2 * (x * x + 0.6 * y * y));
    }
    sheet.computeVertexNormals();
    const slip = add(
      g,
      mesh(sheet, printed(map, 0.86, { side: T.DoubleSide })),
      0,
      0.03 + i * 0.0032,
      0,
    );
    slip.rotation.set(
      -Math.PI / 2,
      0,
      (i % 2 ? 1 : -1) * (0.08 + i * 0.05) + 0.2,
    );
  });
  contact(g, 0.11, 0.11);
  nameAll(g);
  return { group: g };
}

export function newspaper(parent) {
  const g = group(parent, "newspaper");
  const map = canvasMap(
    210,
    290,
    (ctx, w, h) => {
      ctx.fillStyle = "#e7dcc3";
      ctx.fillRect(0, 0, w, h);
      paperTooth(ctx, w, h, 5, 0.07);
      ctx.fillStyle = "#151210";
      ctx.textAlign = "center";
      ctx.font = "700 22px 'Times New Roman', Georgia, serif";
      ctx.fillText("Evening Courier", w / 2, 26);
      ctx.fillRect(9, 32, w - 18, 1.2);
      ctx.font = "4.6px Georgia";
      ctx.fillText(
        "LONDON, WEDNESDAY, NOVEMBER 18, 1936  ·  LATE FINAL  ·  ONE PENNY",
        w / 2,
        40,
      );
      ctx.fillRect(9, 43, w - 18, 0.4);
      ctx.font = "900 20.5px 'Times New Roman', Georgia, serif";
      ctx.fillText("ARGOSY FEARED", w / 2, 66);
      ctx.fillText("LOST OFF USHANT", w / 2, 88);
      ctx.font = "italic 7.6px Georgia";
      ctx.fillText("Mercantile Line steamer and all hands missing", w / 2, 101);
      ctx.textAlign = "left";
      ctx.fillStyle = "#2d2721";
      const col = (w - 26) / 3;
      for (let c = 0; c < 3; c++) {
        ctx.font = "700 5.4px Georgia";
        ctx.fillText(
          ["FROM OUR SHIPPING", "THE OWNERS’", "LLOYD’S POSTS"][c],
          9 + c * (col + 4),
          113,
        );
        ctx.fillText(
          ["CORRESPONDENT", "STATEMENT", "THE LOSS"][c],
          9 + c * (col + 4),
          119.5,
        );
        lines(ctx, 9 + c * (col + 4), 128, col, 24, 6.3, "4.7px Georgia", c + 3);
      }
      for (let c = 1; c < 3; c++)
        ctx.fillRect(9 + c * (col + 4) - 2.2, 108, 0.3, 172);
      const edge = ctx.createRadialGradient(
        w / 2,
        h / 2,
        w * 0.3,
        w / 2,
        h / 2,
        w * 0.85,
      );
      edge.addColorStop(0, "rgba(120,90,40,0)");
      edge.addColorStop(1, "rgba(120,90,40,.26)");
      ctx.fillStyle = edge;
      ctx.fillRect(0, 0, w, h);
    },
    7,
  );
  // Folded in half and lying with a slight lift at the fold.
  const top = new T.PlaneGeometry(0.21, 0.29, 16, 16);
  const p = top.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i);
    p.setZ(
      i,
      0.0015 +
        0.0015 * Math.cos((x / 0.21) * Math.PI) +
        0.0006 * Math.sin(y * 31 + x * 9),
    );
  }
  top.computeVertexNormals();
  const sheet = add(g, mesh(top, printed(map, 0.92)), 0, 0.004, 0);
  sheet.rotation.x = -Math.PI / 2;
  const under = add(
    g,
    mesh(softBox(0.208, 0.288, 0.004, 0.0015), standard(0xdccfb3, 0, 0.92)),
    0,
    0.002,
    0,
  );
  under.rotation.x = -Math.PI / 2;
  contact(g, 0.27, 0.34);
  nameAll(g);
  return { group: g };
}

export function watch(parent) {
  const g = group(parent, "watch");
  const r = 0.0255;
  // Silver worn soft by a waistcoat pocket. A high polish would only mirror
  // the dark sideboard.
  const worn = standard(0xe2ddd0, 0.62, 0.36);
  const face = canvasMap(
    48,
    48,
    (ctx, w) => {
      const c = w / 2;
      const enamel = ctx.createRadialGradient(c - 6, c - 8, 2, c, c, c);
      enamel.addColorStop(0, "#e9e2d0");
      enamel.addColorStop(1, "#d8ceb6");
      ctx.fillStyle = enamel;
      ctx.beginPath();
      ctx.arc(c, c, c, 0, tau);
      ctx.fill();
      ctx.strokeStyle = "#1d1a16";
      ctx.lineWidth = 0.25;
      for (const rr of [c - 2.2, c - 4.4]) {
        ctx.beginPath();
        ctx.arc(c, c, rr, 0, tau);
        ctx.stroke();
      }
      ctx.fillStyle = "#1d1a16";
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * tau;
        ctx.save();
        ctx.translate(c + Math.sin(a) * (c - 3.3), c - Math.cos(a) * (c - 3.3));
        ctx.rotate(a);
        ctx.fillRect(-0.12, -1.1, 0.24, i % 5 ? 0.9 : 2.2);
        ctx.restore();
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "600 4.4px Georgia";
      const roman = "XII I II III IIII V VI VII VIII IX X XI".split(" ");
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * tau;
        ctx.save();
        ctx.translate(c + Math.sin(a) * (c - 8.4), c - Math.cos(a) * (c - 8.4));
        ctx.rotate(a);
        ctx.fillText(roman[i], 0, 0);
        ctx.restore();
      }
      // Small seconds at six, and the maker.
      ctx.lineWidth = 0.2;
      ctx.beginPath();
      ctx.arc(c, c + 8.5, 4.2, 0, tau);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * tau;
        ctx.fillRect(
          c + Math.sin(a) * 3.6 - 0.1,
          c + 8.5 - Math.cos(a) * 3.6 - 0.1,
          0.2,
          0.6,
        );
      }
      ctx.font = "italic 2.2px Georgia";
      ctx.fillText("J. W. Benson", c, c - 7);
      ctx.font = "1.6px Georgia";
      ctx.fillText("LUDGATE HILL · LONDON", c, c - 4.8);
    },
    24,
  );
  add(
    g,
    mesh(
      lathe(
        [
          [0, 0],
          [r * 0.86, 0],
          [r * 0.97, 0.0016],
          [r, 0.0042],
          [r * 0.99, 0.0068],
          [r * 0.95, 0.0086],
          [r * 0.9, 0.0097],
          [r * 0.85, 0.0099],
          [r * 0.815, 0.0095],
          [r * 0.805, 0.0089],
          [0, 0.0089],
        ],
        96,
      ),
      worn,
    ),
  );
  const dial = add(
    g,
    mesh(new T.CircleGeometry(r * 0.81, 96), printed(face, 0.25)),
    0,
    0.0091,
    0,
  );
  dial.rotation.x = -Math.PI / 2;
  // Domed crystal.
  const dome = 0.62,
    dr = (r * 0.82) / Math.sin(dome);
  const crystal = add(
    g,
    mesh(
      new T.SphereGeometry(dr, 64, 12, 0, tau, 0, dome),
      new T.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0,
        metalness: 0,
        transparent: true,
        opacity: 0.12,
        envMapIntensity: 2,
        depthWrite: false,
      }),
    ),
    0,
    0.0089 - dr * Math.cos(dome),
    0,
  );
  crystal.renderOrder = 2;
  // The hunter lid lies open at six o’clock. Its inside is engraved.
  const inside = canvasMap(
    48,
    48,
    (ctx, w) => {
      const c = w / 2;
      ctx.fillStyle = "#cfc8bb";
      ctx.beginPath();
      ctx.arc(c, c, c, 0, tau);
      ctx.fill();
      ctx.strokeStyle = "rgba(120,110,96,.5)";
      ctx.lineWidth = 0.15;
      for (let rr = 13; rr < c; rr += 0.8) {
        ctx.beginPath();
        ctx.arc(c, c, rr, 0, tau);
        ctx.stroke();
      }
      ctx.fillStyle = "#3d372e";
      ctx.textAlign = "center";
      ctx.font = "italic 3.6px Georgia";
      ctx.fillText("E. P.", c, c - 5.5);
      ctx.font = "italic 2.4px Georgia";
      ctx.fillText("Twenty-five years’", c, c - 1);
      ctx.fillText("faithful service", c, c + 2.6);
      ctx.fillText("1911 – 1936", c, c + 7);
    },
    24,
  );
  const hinge = new T.Group();
  hinge.position.set(0, 0.0046, r);
  hinge.rotation.x = Math.asin(0.0034 / (2 * r));
  g.add(hinge);
  add(
    hinge,
    mesh(new T.CylinderGeometry(r, r * 0.97, 0.0022, 96), worn),
    0,
    0,
    r,
  );
  const engraving = add(
    hinge,
    mesh(
      new T.CircleGeometry(r * 0.9, 96),
      standard(0xffffff, 0.9, 0.28, { map: inside }),
    ),
    0,
    0.0012,
    r,
  );
  engraving.rotation.x = -Math.PI / 2;
  // Pendant, crown and bow at twelve o’clock.
  add(
    g,
    mesh(new T.CylinderGeometry(0.0032, 0.0032, 0.004, 20), worn),
    0,
    0.0045,
    -(r + 0.0018),
  ).rotation.x = Math.PI / 2;
  add(
    g,
    mesh(new T.CylinderGeometry(0.0042, 0.0042, 0.0036, 32), worn),
    0,
    0.0045,
    -(r + 0.0055),
  ).rotation.x = Math.PI / 2;
  // The bow lies flat with its open ends meeting the pendant.
  const bowShape = new T.TorusGeometry(0.0085, 0.0011, 12, 48, Math.PI * 1.3);
  bowShape.rotateZ(-Math.PI * 0.15);
  bowShape.rotateX(-Math.PI / 2);
  add(g, mesh(bowShape, worn), 0, 0.0035, -(r + 0.0125));
  // Blued steel spade hands.
  const steel = standard(0x1b2a4a, 0.85, 0.22);
  function hand(length, width) {
    const s = new T.Shape();
    s.moveTo(-width * 0.25, -length * 0.15);
    s.lineTo(width * 0.25, -length * 0.15);
    s.lineTo(width * 0.2, length * 0.6);
    s.lineTo(width, length * 0.72);
    s.lineTo(0, length);
    s.lineTo(-width, length * 0.72);
    s.lineTo(-width * 0.2, length * 0.6);
    s.closePath();
    const geo = new T.ShapeGeometry(s);
    // Lie flat with the tip pointing at XII (-z).
    geo.rotateX(-Math.PI / 2);
    return geo;
  }
  const hands = [
    [r * 0.46, 0.0013],
    [r * 0.67, 0.0009],
  ].map(([length, width], i) => {
    const pivot = new T.Group();
    pivot.position.y = 0.0093 + i * 0.0002;
    g.add(pivot);
    add(pivot, mesh(hand(length, width), steel));
    return pivot;
  });
  add(
    g,
    mesh(new T.CylinderGeometry(0.0007, 0.0007, 0.0008, 12), steel),
    0,
    0.0096,
    0,
  );
  contact(g, 0.07, 0.13, 0, 0.012);
  // A curb chain runs off the bow and lies in a loose curl beside the watch.
  const path = new T.CatmullRomCurve3(
    [
      [0, -0.0465],
      [0.014, -0.054],
      [0.034, -0.049],
      [0.047, -0.03],
      [0.044, -0.006],
      [0.055, 0.016],
      [0.076, 0.02],
      [0.087, 0.003],
      [0.079, -0.016],
    ].map(([x, z]) => new T.Vector3(x, 0.0016, z)),
  );
  const count = 62;
  const links = new T.InstancedMesh(new T.TorusGeometry(0.0021, 0.00062, 8, 18), worn, count);
  const pose = new T.Object3D();
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    path.getPointAt(t, pose.position);
    const along = path.getTangentAt(t);
    // Every other link stands half on edge in the one before it.
    pose.rotation.set(0, Math.atan2(-along.z, along.x), 0);
    pose.rotateX(i % 2 ? 0.55 : -1.15);
    pose.scale.set(1.3, 0.86, 1);
    pose.updateMatrix();
    links.setMatrixAt(i, pose.matrix);
  }
  add(g, links);
  // The bar that goes through a waistcoat buttonhole.
  const toggle = add(g, mesh(new T.CapsuleGeometry(0.0013, 0.017, 6, 14), worn), 0.0755, 0.0016, -0.0215);
  toggle.rotation.z = Math.PI / 2;
  toggle.rotation.y = 0.5;
  nameAll(g);
  return {
    group: g,
    set: (minutes) => {
      hands[0].rotation.y = -((minutes % 720) / 720) * tau;
      hands[1].rotation.y = -((minutes % 60) / 60) * tau;
    },
  };
}

export function binoculars(parent) {
  const g = group(parent, "binoculars");
  // Pebbled leather for the prism housings, as colour and bump.
  const pebble = canvasMap(
    64,
    64,
    (ctx, w, h) => {
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, w, h);
      speckle(ctx, w, h, 2600, ["#a8a8a8", "#5c5c5c", "#909090"], 0.55, 31);
    },
    8,
    false,
  );
  const leather = new T.MeshStandardMaterial({
    color: 0x15100c,
    roughness: 0.78,
    metalness: 0,
    bumpMap: pebble,
    bumpScale: 0.18,
  });
  const knurl = canvasMap(
    64,
    8,
    (ctx, w, h) => {
      for (let x = 0; x < w; x += 1) {
        ctx.fillStyle = x % 2 ? "#202020" : "#dedede";
        ctx.fillRect(x, 0, 1, h);
      }
    },
    4,
    false,
  );
  knurl.wrapS = T.RepeatWrapping;
  knurl.repeat.set(3, 1);
  const knurled = new T.MeshStandardMaterial({
    color: 0x16161a,
    metalness: 0.6,
    roughness: 0.32,
    bumpMap: knurl,
    bumpScale: 0.5,
  });
  const coating = new T.MeshPhysicalMaterial({
    color: 0x1d2b3a,
    metalness: 0,
    roughness: 0.02,
    iridescence: 0.9,
    iridescenceIOR: 1.6,
    envMapIntensity: 2,
  });
  // Porro prism body: objectives wide apart, eyepieces drawn in.
  // The objectives face the window (-z); the eyepieces face the room.
  for (const side of [-1, 1]) {
    add(
      g,
      mesh(softBox(0.05, 0.044, 0.07, 0.009), leather),
      side * 0.046,
      0.024,
      0.004,
    );
    for (const z of [-0.0335, 0.0415])
      add(
        g,
        mesh(softBox(0.052, 0.046, 0.004, 0.0015), blackEnamel),
        side * 0.046,
        0.024,
        z,
      );
    // Objective barrel, with a bright rim and coated glass.
    const barrel = add(
      g,
      mesh(
        lathe(
          [
            [0.017, 0],
            [0.0205, 0.002],
            [0.0215, 0.03],
            [0.0228, 0.032],
            [0.0228, 0.038],
            [0.021, 0.04],
            [0.0175, 0.0405],
          ],
          64,
        ),
        blackEnamel,
      ),
      side * 0.052,
      0.0232,
      -0.034,
    );
    barrel.rotation.x = -Math.PI / 2;
    add(
      g,
      mesh(new T.TorusGeometry(0.0205, 0.0013, 12, 64), brass),
      side * 0.052,
      0.0232,
      -0.0742,
    );
    add(
      g,
      mesh(new T.CircleGeometry(0.019, 48), coating),
      side * 0.052,
      0.0232,
      -0.071,
    ).rotation.y = Math.PI;
    // Eyepiece with a flared bakelite cup.
    const eye = add(
      g,
      mesh(
        lathe(
          [
            [0.0125, 0],
            [0.0125, 0.018],
            [0.0155, 0.02],
            [0.0158, 0.03],
            [0.0118, 0.031],
          ],
          48,
        ),
        blackEnamel,
      ),
      side * 0.03,
      0.031,
      0.04,
    );
    eye.rotation.x = Math.PI / 2;
    add(
      g,
      mesh(new T.CircleGeometry(0.0105, 32), coating),
      side * 0.03,
      0.031,
      0.0705,
    );
    // Dioptre ring.
    add(
      g,
      mesh(new T.CylinderGeometry(0.0145, 0.0145, 0.006, 48), knurled),
      side * 0.03,
      0.031,
      0.05,
    ).rotation.x = Math.PI / 2;
  }
  // Hinge bridge and central focus wheel.
  add(
    g,
    mesh(new T.CylinderGeometry(0.008, 0.008, 0.07, 32), blackEnamel),
    0,
    0.034,
    0.004,
  ).rotation.x = Math.PI / 2;
  add(
    g,
    mesh(new T.CylinderGeometry(0.0115, 0.0115, 0.016, 64), knurled),
    0,
    0.036,
    0.033,
  ).rotation.z = Math.PI / 2;
  add(
    g,
    mesh(new T.CylinderGeometry(0.004, 0.004, 0.012, 24), brass),
    0,
    0.038,
    0.048,
  ).rotation.x = Math.PI / 2;
  contact(g, 0.2, 0.2);
  nameAll(g);
  return { group: g };
}

export function tideTable(parent) {
  const g = group(parent, "tide");
  const k = 4,
    w = 384,
    h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w * k;
  canvas.height = h * k;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = getAnisotropy();
  // Painted per case so the board agrees with the note about it.
  function paint(high) {
    const ctx = canvas.getContext("2d");
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.textAlign = "left";
    ctx.fillStyle = "#1f3a39";
    ctx.fillRect(0, 0, w, h);
    speckle(
      ctx,
      w,
      h,
      9000,
      ["rgba(255,255,255,.035)", "rgba(0,0,0,.08)"],
      0.7,
      41,
    );
    ctx.strokeStyle = "#d3b16b";
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 20, w - 40, h - 40);
    ctx.fillStyle = "#e6c987";
    ctx.textAlign = "center";
    ctx.font = "700 30px Georgia";
    ctx.fillText("TIDE TABLE", w / 2, 64);
    ctx.font = "13px Georgia";
    ctx.fillText("LIMEHOUSE REACH  ·  NOVEMBER 1936", w / 2, 88);
    ctx.font = "600 12px Georgia";
    ctx.fillText("DAY", 64, 118);
    ctx.fillText("HIGH WATER", 168, 118);
    ctx.fillText("LOW WATER", 290, 118);
    ctx.fillRect(34, 125, w - 68, 1);
    ctx.font = "600 17px 'Courier New', monospace";
    ctx.fillStyle = "#efe4cc";
    for (let r = 0; r < 12; r++) {
      const day = 13 + r;
      const y = 152 + r * 25;
      // Tides come about fifty minutes later each day.
      const hw = (((high + (day - 19) * 50) % 1440) + 1440) % 1440;
      ctx.fillText(String(day), 64, y);
      ctx.fillText(hourText(hw).replace(":", "."), 168, y);
      ctx.fillText(hourText(hw + 372).replace(":", "."), 290, y);
      if (day === 19) {
        ctx.strokeStyle = "#f2e9d6";
        ctx.lineWidth = 1.6;
        ctx.strokeRect(34, y - 17, w - 68, 23);
      }
    }
    ctx.fillStyle = "#e6c987";
    ctx.font = "italic 15px Georgia";
    ctx.fillText("Stage 2 closed for repair", w / 2, 462);
    ctx.font = "10px Georgia";
    ctx.fillText("PORT OF LONDON AUTHORITY", w / 2, 482);
    map.needsUpdate = true;
  }
  paint(5 * 60 + 25);
  add(
    g,
    mesh(softBox(0.5, 0.66, 0.025, 0.006), standard(0x3a2414, 0.05, 0.55)),
    0,
    0,
    -0.012,
  );
  add(g, mesh(new T.PlaneGeometry(0.46, 0.62), printed(map, 0.7)), 0, 0, 0.0015);
  const screw = new T.SphereGeometry(0.006, 16, 8, 0, tau, 0, Math.PI / 2);
  for (const [x, y] of [
    [-0.22, 0.3],
    [0.22, 0.3],
    [-0.22, -0.3],
    [0.22, -0.3],
  ])
    add(g, mesh(screw, brass), x, y, 0.0015).rotation.x = Math.PI / 2;
  nameAll(g);
  return { group: g, set: paint };
}

// World poses [x, y, z, yaw] of each curio.
const PLACES = {
  calendar: [0.93, 0.8, -0.56, -0.32],
  ashtray: [0.6, 0.8, -0.47, 0],
  matchbook: [0.72, 0.8, -0.405, 0.6],
  photo: [-1.07, 0.8, -1.2, 0.42],
  spike: [-1.03, 0.8, -0.5, 0.2],
  newspaper: [-0.03, 0.8, -0.525, 0.08],
  watch: [2.2, 0.9, 2.52, Math.PI + 0.15],
  binoculars: [-0.95, 1.012, -2.95, 0.15],
  tide: [3.885, 1.55, 13.42, -Math.PI / 2],
};
function place(built, key) {
  const [x, y, z, yaw] = PLACES[key];
  built.group.position.set(x, y, z);
  built.group.rotation.y = yaw;
  return built;
}

// Builds every prop. Returns a function that sets the per-case details:
// the stopped watch and the tide board.
export function curios(scene, maxAnisotropy = 8) {
  setAnisotropy(maxAnisotropy);
  const put = (build, key) => place(build(scene), key);
  put(calendar, "calendar");
  put(ashtray, "ashtray");
  put(matchbook, "matchbook");
  put(photo, "photo");
  put(spike, "spike");
  put(newspaper, "newspaper");
  put(binoculars, "binoculars");
  const tide = put(tideTable, "tide");
  const watchProp = put(watch, "watch");
  return (decoy) => {
    watchProp.set(decoy.watch);
    tide.set(decoy.tideHigh);
  };
}
