// Small props added around the office and quay. Most are red herrings.
// Each is a named mesh group so the raycaster can examine it, and each sits
// on a contact shadow so it reads as resting on the surface.
import * as T from "../vendor/three.module.min.js";

const tau = Math.PI * 2;
function canvasMap(w, h, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  paint(ctx, w, h);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
const standard = (color, metalness = 0.05, roughness = 0.6, props = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...props });
const printed = (map, roughness = 0.82) =>
  new T.MeshStandardMaterial({ map, roughness, metalness: 0 });
const brass = standard(0xc99250, 0.82, 0.32);
const silver = standard(0xcfc9bd, 0.9, 0.24);
const leather = standard(0x2a1a12, 0.05, 0.55);
const paper = standard(0xeee0c0, 0, 0.88);
const block = new T.BoxGeometry();
function add(parent, mesh, x, y, z) {
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function box(parent, x, y, z, w, h, d, material) {
  const m = add(parent, new T.Mesh(block, material), x, y, z);
  m.scale.set(w, h, d);
  return m;
}
const shadowMap = canvasMap(64, 64, (ctx, w) => {
  const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, "rgba(0,0,0,.55)");
  g.addColorStop(0.55, "rgba(0,0,0,.28)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, w);
});
shadowMap.colorSpace = T.NoColorSpace;
const shadowMaterial = new T.MeshBasicMaterial({
  map: shadowMap,
  transparent: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
});
function contact(parent, w, d) {
  const m = new T.Mesh(new T.PlaneGeometry(w, d), shadowMaterial);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.0008;
  m.renderOrder = 1;
  parent.add(m);
  return m;
}
function prop(scene, name, x, y, z, yaw = 0) {
  const g = new T.Group();
  g.name = name;
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  scene.add(g);
  return g;
}
function nameAll(group) {
  group.traverse((o) => {
    if (o.isMesh && o.material !== shadowMaterial) o.name = group.name;
  });
}
// Fine print reads as grey lines from a distance and as text up close.
function lines(ctx, x, y, w, rows, gap, size = 13, seed = 1) {
  let n = seed;
  const rand = () => ((n = (n * 16807) % 2147483647) / 2147483647);
  ctx.font = size + "px Georgia, serif";
  const filler =
    "the of shipping to and wharf company by tide its lighter master cargo " +
    "notice insurers voyage said board yesterday port authority";
  const vocab = filler.split(" ");
  for (let r = 0; r < rows; r++) {
    let line = "",
      limit = w * (r % 7 === 6 ? 0.55 : 0.97);
    while (ctx.measureText(line).width < limit)
      line += vocab[Math.floor(rand() * vocab.length)] + " ";
    ctx.fillText(line.trim(), x, y + r * gap, limit);
  }
}

function calendar(scene) {
  const g = prop(scene, "calendar", 0.93, 0.81, -0.56, -0.32);
  const map = canvasMap(320, 400, (ctx, w, h) => {
    ctx.fillStyle = "#f3ead4";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#7c1d16";
    ctx.fillRect(0, 0, w, 74);
    ctx.fillStyle = "#f8ecd2";
    ctx.textAlign = "center";
    ctx.font = "600 30px Georgia, serif";
    ctx.fillText("NOVEMBER", w / 2, 36);
    ctx.font = "16px Georgia, serif";
    ctx.fillText("1936", w / 2, 61);
    ctx.fillStyle = "#1e1611";
    ctx.font = "700 170px Georgia, serif";
    ctx.fillText("19", w / 2, 250);
    ctx.font = "italic 26px Georgia, serif";
    ctx.fillText("Thursday", w / 2, 296);
    ctx.strokeStyle = "#c22a1c";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(w / 2 + 4, 192, 118, 96, -0.08, 0, tau);
    ctx.stroke();
    ctx.fillStyle = "#3b3a52";
    ctx.font = "italic 21px Georgia, serif";
    ctx.fillText("Lindqvist re crates", w / 2, 345);
    ctx.fillStyle = "#968a74";
    ctx.fillRect(28, 374, w - 56, 2);
  });
  // A brass easel holds a block of tear-off pages, leaning back.
  const easel = new T.Group();
  easel.rotation.x = -0.32;
  g.add(easel);
  box(easel, 0, 0.062, -0.006, 0.112, 0.128, 0.012, standard(0xe9dfc6, 0, 0.9));
  add(
    easel,
    new T.Mesh(new T.PlaneGeometry(0.104, 0.122), printed(map)),
    0,
    0.062,
    0.0005,
  );
  box(easel, 0, 0.126, -0.006, 0.116, 0.006, 0.016, brass);
  box(g, 0, 0.004, -0.02, 0.13, 0.008, 0.07, brass);
  box(g, 0, 0.004, -0.02, 0.122, 0.009, 0.062, standard(0x3a2416, 0.1, 0.5));
  contact(g, 0.2, 0.13).position.z = -0.02;
  nameAll(g);
}

function ashtray(scene) {
  const g = prop(scene, "ashtray", 0.6, 0.81, -0.47);
  const glass = new T.MeshPhysicalMaterial({
    color: 0xd8e2e2,
    metalness: 0,
    roughness: 0.06,
    transmission: 0.55,
    thickness: 0.01,
    transparent: true,
    opacity: 0.55,
    ior: 1.5,
  });
  // A lathe profile: heavy base, sloped wall, shallow bowl.
  const profile = [
    [0, 0],
    [0.05, 0],
    [0.056, 0.004],
    [0.058, 0.02],
    [0.054, 0.024],
    [0.046, 0.022],
    [0.04, 0.01],
    [0, 0.01],
  ].map(([r, y]) => new T.Vector2(r, y));
  add(g, new T.Mesh(new T.LatheGeometry(profile, 48), glass), 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const notch = box(g, 0, 0.022, 0, 0.012, 0.006, 0.016, glass);
    notch.position.set(
      Math.cos((i * tau) / 4) * 0.053,
      0.022,
      Math.sin((i * tau) / 4) * 0.053,
    );
    notch.rotation.y = -(i * tau) / 4;
  }
  const ash = add(
    g,
    new T.Mesh(
      new T.CircleGeometry(0.036, 24),
      standard(0x8f8b85, 0, 1),
    ),
    0,
    0.0112,
    0,
  );
  ash.rotation.x = -Math.PI / 2;
  // A cigar stub resting in a notch and the scorched slip.
  const cigar = add(
    g,
    new T.Mesh(
      new T.CylinderGeometry(0.0075, 0.0075, 0.05, 14),
      standard(0x4b2c18, 0, 0.8),
    ),
    0.03,
    0.02,
    0,
  );
  cigar.rotation.z = Math.PI / 2 + 0.25;
  const slip = canvasMap(128, 64, (ctx, w, h) => {
    ctx.fillStyle = "#efe3c9";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2a3b56";
    ctx.font = "15px Georgia";
    ctx.fillText("ring back on ext.", 6, 26);
    const burn = ctx.createLinearGradient(w * 0.55, 0, w, 0);
    burn.addColorStop(0, "rgba(40,20,5,0)");
    burn.addColorStop(0.5, "rgba(40,20,5,.85)");
    burn.addColorStop(1, "rgba(20,10,0,1)");
    ctx.fillStyle = burn;
    ctx.fillRect(0, 0, w, h);
  });
  const s = add(
    g,
    new T.Mesh(new T.PlaneGeometry(0.05, 0.025), printed(slip)),
    -0.012,
    0.0122,
    0.008,
  );
  s.rotation.set(-Math.PI / 2, 0, 0.5);
  contact(g, 0.15, 0.15);
  nameAll(g);
}

function matchbook(scene) {
  const g = prop(scene, "matchbook", 0.72, 0.81, -0.405, 0.6);
  const cover = canvasMap(160, 256, (ctx, w, h) => {
    ctx.fillStyle = "#8e1f18";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#e7c37a";
    ctx.lineWidth = 3;
    ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.fillStyle = "#f1d391";
    ctx.textAlign = "center";
    ctx.font = "600 13px Georgia";
    ctx.fillText("THE", w / 2, 62);
    ctx.font = "700 34px Georgia";
    ctx.fillText("GRAPES", w / 2, 100);
    ctx.font = "italic 13px Georgia";
    ctx.fillText("Narrow Street", w / 2, 132);
    ctx.fillText("Limehouse", w / 2, 150);
    ctx.fillStyle = "#3b2a1f";
    ctx.fillRect(0, h - 40, w, 40);
  });
  box(g, 0, 0.0025, 0, 0.038, 0.005, 0.058, standard(0x7d1b15, 0, 0.7));
  const top = add(
    g,
    new T.Mesh(new T.PlaneGeometry(0.038, 0.058), printed(cover)),
    0,
    0.0052,
    0,
  );
  top.rotation.x = -Math.PI / 2;
  contact(g, 0.07, 0.09);
  nameAll(g);
}

function photo(scene) {
  const g = prop(scene, "photo", -1.07, 0.81, -1.2, 0.42);
  const picture = canvasMap(256, 320, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#d9c9a6");
    sky.addColorStop(0.6, "#b49f78");
    sky.addColorStop(1, "#6d5b40");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    // Mast, boom and rigging.
    ctx.strokeStyle = "#4a3b28";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(60, 20);
    ctx.lineTo(60, 230);
    ctx.moveTo(60, 200);
    ctx.lineTo(230, 215);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(60, 20);
    ctx.lineTo(250, 150);
    ctx.stroke();
    // Two men in blazers.
    for (const [x, s, cap] of [
      [118, 1, false],
      [182, 1.18, true],
    ]) {
      ctx.fillStyle = "#2f261c";
      ctx.beginPath();
      ctx.ellipse(x, 222, 24 * s, 52 * s, 0, 0, tau);
      ctx.fill();
      ctx.fillStyle = "#c9b48e";
      ctx.beginPath();
      ctx.arc(x, 156 - 8 * s, 15 * s, 0, tau);
      ctx.fill();
      ctx.fillStyle = cap ? "#efe6d2" : "#3e3122";
      ctx.fillRect(x - 15 * s, 132 - 8 * s, 30 * s, cap ? 9 : 6);
      ctx.fillStyle = "#e9dfc9";
      ctx.fillRect(x - 5, 174, 10, 14);
    }
    ctx.fillStyle = "#4c3d2a";
    ctx.fillRect(0, 262, w, h - 262);
    ctx.fillStyle = "rgba(40,28,15,.25)";
    for (let i = 0; i < 300; i++)
      ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1);
  });
  const stand = new T.Group();
  stand.rotation.x = -0.18;
  g.add(stand);
  // Silver frame, sepia print behind glass, velvet back and strut.
  const fw = 0.1,
    fh = 0.128;
  for (const [x, y, w, h] of [
    [0, fh / 2 - 0.006, fw, 0.012],
    [0, -fh / 2 + 0.006, fw, 0.012],
    [fw / 2 - 0.006, 0, 0.012, fh],
    [-fw / 2 + 0.006, 0, 0.012, fh],
  ])
    box(stand, x, y + fh / 2, 0, w, h, 0.01, silver);
  add(
    stand,
    new T.Mesh(new T.PlaneGeometry(fw - 0.022, fh - 0.022), printed(picture, 0.35)),
    0,
    fh / 2,
    0.001,
  );
  box(stand, 0, fh / 2, -0.004, fw - 0.004, fh - 0.004, 0.003, standard(0x1d2a22, 0, 0.9));
  const strut = box(g, 0, 0.05, -0.04, 0.02, 0.1, 0.003, standard(0x1d2a22, 0, 0.9));
  strut.rotation.x = 0.45;
  contact(g, 0.15, 0.1).position.z = -0.02;
  nameAll(g);
}

function spike(scene) {
  const g = prop(scene, "spike", -1.03, 0.81, -0.5, 0.2);
  const base = [
    [0, 0],
    [0.036, 0],
    [0.038, 0.004],
    [0.032, 0.012],
    [0.012, 0.016],
    [0.004, 0.02],
    [0, 0.02],
  ].map(([r, y]) => new T.Vector2(r, y));
  add(g, new T.Mesh(new T.LatheGeometry(base, 40), brass), 0, 0, 0);
  add(
    g,
    new T.Mesh(new T.ConeGeometry(0.0022, 0.12, 10), brass),
    0,
    0.078,
    0,
  );
  // Slips speared at slightly different angles.
  const slip = (seed) =>
    canvasMap(128, 96, (ctx, w, h) => {
      ctx.fillStyle = seed % 2 ? "#f2ead8" : "#e8f0e6";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#9a2b22";
      ctx.font = "600 11px Georgia";
      ctx.fillText("TELEPHONE MESSAGE", 8, 16);
      ctx.fillStyle = "#28374f";
      lines(ctx, 8, 38, w - 16, 3, 18, 12, seed * 97);
    });
  for (let i = 0; i < 5; i++) {
    const m = add(
      g,
      new T.Mesh(new T.PlaneGeometry(0.075, 0.056), printed(slip(i + 1))),
      0,
      0.024 + i * 0.0035,
      0,
    );
    m.rotation.set(-Math.PI / 2 + (i % 2 ? 0.05 : -0.04), 0, i * 0.47 - 0.8);
    m.material.side = T.DoubleSide;
  }
  contact(g, 0.1, 0.1);
  nameAll(g);
}

function newspaper(scene) {
  const g = prop(scene, "newspaper", -0.03, 0.81, -0.48, 0.18);
  const map = canvasMap(512, 704, (ctx, w, h) => {
    ctx.fillStyle = "#e7dcc3";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#151210";
    ctx.textAlign = "center";
    ctx.font = "700 54px 'Times New Roman', serif";
    ctx.fillText("Evening Standard", w / 2, 64);
    ctx.fillRect(22, 80, w - 44, 3);
    ctx.font = "12px Georgia";
    ctx.fillText("LONDON, WEDNESDAY, NOVEMBER 18, 1936 · LATE FINAL · ONE PENNY", w / 2, 100);
    ctx.fillRect(22, 108, w - 44, 1);
    ctx.font = "900 50px 'Times New Roman', serif";
    ctx.fillText("ARGOSY FEARED", w / 2, 164);
    ctx.fillText("LOST OFF USHANT", w / 2, 218);
    ctx.font = "italic 19px Georgia";
    ctx.fillText("Mercantile Line steamer and all hands missing", w / 2, 250);
    ctx.textAlign = "left";
    ctx.fillStyle = "#2d2721";
    const col = (w - 60) / 3;
    for (let c = 0; c < 3; c++)
      lines(ctx, 22 + c * (col + 8), 284, col, 22, 17, 12, c + 3);
    ctx.strokeStyle = "#2d2721";
    for (let c = 1; c < 3; c++) {
      ctx.beginPath();
      ctx.moveTo(22 + c * (col + 8) - 4, 270);
      ctx.lineTo(22 + c * (col + 8) - 4, 660);
      ctx.stroke();
    }
    // Paper ages towards the edges.
    const edge = ctx.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.85);
    edge.addColorStop(0, "rgba(120,90,40,0)");
    edge.addColorStop(1, "rgba(120,90,40,.28)");
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, w, h);
  });
  // Folded in half and lying with a slight lift at the fold.
  const top = new T.Mesh(new T.PlaneGeometry(0.21, 0.29, 8, 8), printed(map, 0.9));
  const p = top.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i);
    p.setZ(i, 0.004 * Math.cos((x / 0.21) * Math.PI) + 0.0015 * Math.sin(y * 30));
  }
  top.geometry.computeVertexNormals();
  top.rotation.x = -Math.PI / 2;
  add(g, top, 0, 0.0045, 0);
  box(g, 0, 0.002, 0, 0.212, 0.004, 0.292, paper);
  contact(g, 0.27, 0.34);
  nameAll(g);
}

function watch(scene) {
  const g = prop(scene, "watch", 2.2, 0.906, 2.52, Math.PI + 0.15);
  const face = canvasMap(256, 256, (ctx, w) => {
    ctx.fillStyle = "#f6f1e4";
    ctx.beginPath();
    ctx.arc(w / 2, w / 2, w / 2, 0, tau);
    ctx.fill();
    ctx.strokeStyle = "#1d1a16";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, w / 2, w / 2 - 14, 0, tau);
    ctx.stroke();
    ctx.fillStyle = "#1d1a16";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 24px Georgia";
    const roman = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * tau - Math.PI / 2;
      ctx.fillText(roman[i], w / 2 + Math.cos(a) * 94, w / 2 + Math.sin(a) * 94);
    }
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * tau;
      ctx.fillRect(
        w / 2 + Math.cos(a) * 113 - 1,
        w / 2 + Math.sin(a) * 113 - 1,
        2,
        i % 5 ? 2 : 5,
      );
    }
  });
  const r = 0.024;
  const caseProfile = [
    [0, 0],
    [r * 0.9, 0],
    [r, 0.003],
    [r, 0.006],
    [r * 0.94, 0.0085],
    [0, 0.0085],
  ].map(([a, b]) => new T.Vector2(a, b));
  add(g, new T.Mesh(new T.LatheGeometry(caseProfile, 48), silver), 0, 0, 0);
  const dial = add(
    g,
    new T.Mesh(new T.CircleGeometry(r * 0.9, 48), printed(face, 0.3)),
    0,
    0.0088,
    0,
  );
  dial.rotation.x = -Math.PI / 2;
  // The hinged hunter lid stands open behind the dial.
  const lid = add(
    g,
    new T.Mesh(new T.CylinderGeometry(r, r, 0.003, 48), silver),
    0,
    0.004,
    -r,
  );
  lid.geometry.translate(0, 0, -r);
  lid.rotation.x = -1.35;
  const crown = add(
    g,
    new T.Mesh(new T.CylinderGeometry(0.0035, 0.0035, 0.006, 16), silver),
    0,
    0.004,
    r + 0.003,
  );
  crown.rotation.x = Math.PI / 2;
  const bow = add(
    g,
    new T.Mesh(new T.TorusGeometry(0.008, 0.0012, 8, 24), silver),
    0,
    0.004,
    r + 0.011,
  );
  bow.rotation.x = Math.PI / 2;
  const ink = standard(0x111014, 0.4, 0.4);
  const hands = [0.6, 0.85].map((length, i) => {
    const pivot = new T.Group();
    pivot.position.y = 0.0092 + i * 0.0003;
    g.add(pivot);
    box(pivot, 0, 0, -r * length * 0.42, 0.0012 - i * 0.0003, 0.0004, r * length * 0.84, ink);
    return pivot;
  });
  contact(g, 0.07, 0.09);
  nameAll(g);
  return (minutes) => {
    hands[0].rotation.y = -((minutes % 720) / 720) * tau;
    hands[1].rotation.y = -((minutes % 60) / 60) * tau;
  };
}

function binoculars(scene) {
  const g = prop(scene, "binoculars", -0.95, 1.013, -2.95, 0.15);
  const body = standard(0x1b1a18, 0.2, 0.55);
  for (const x of [-0.034, 0.034]) {
    const tube = add(
      g,
      new T.Mesh(new T.CylinderGeometry(0.023, 0.026, 0.1, 28), leather),
      x,
      0.026,
      0,
    );
    tube.rotation.x = Math.PI / 2;
    const glass = add(
      g,
      new T.Mesh(new T.CylinderGeometry(0.0265, 0.0265, 0.012, 28), body),
      x,
      0.026,
      -0.055,
    );
    glass.rotation.x = Math.PI / 2;
    const eye = add(
      g,
      new T.Mesh(new T.CylinderGeometry(0.014, 0.017, 0.03, 24), body),
      x,
      0.026,
      0.064,
    );
    eye.rotation.x = Math.PI / 2;
    const lens = add(
      g,
      new T.Mesh(
        new T.CircleGeometry(0.022, 28),
        standard(0x22333a, 0.6, 0.08),
      ),
      x,
      0.026,
      -0.0615,
    );
    lens.rotation.y = Math.PI;
  }
  box(g, 0, 0.03, 0.02, 0.04, 0.012, 0.03, body);
  const wheel = add(
    g,
    new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 0.016, 20), brass),
    0,
    0.04,
    0.02,
  );
  wheel.rotation.z = Math.PI / 2;
  contact(g, 0.16, 0.16);
  nameAll(g);
}

function tideTable(scene) {
  const g = prop(scene, "tide", 3.885, 1.55, 13.42, -Math.PI / 2);
  const map = canvasMap(384, 512, (ctx, w, h) => {
    ctx.fillStyle = "#1f3a39";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#d3b16b";
    ctx.lineWidth = 4;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = "#e6c987";
    ctx.textAlign = "center";
    ctx.font = "700 30px Georgia";
    ctx.fillText("TIDE TABLE", w / 2, 66);
    ctx.font = "14px Georgia";
    ctx.fillText("LIMEHOUSE REACH · NOVEMBER", w / 2, 92);
    ctx.fillStyle = "#efe4cc";
    // A chalked grid of days. Only the outline matters from the quay.
    ctx.font = "15px 'Courier New', monospace";
    ctx.textAlign = "left";
    for (let r = 0; r < 12; r++) {
      const y = 132 + r * 27;
      ctx.fillText(String(13 + r).padStart(2, " "), 40, y);
      ctx.fillText(
        (4 + ((r * 7) % 9)) + "." + String((r * 23) % 60).padStart(2, "0"),
        110,
        y,
      );
      ctx.fillText(
        (10 + ((r * 5) % 3)) + "." + String((r * 31) % 60).padStart(2, "0"),
        230,
        y,
      );
      if (r === 6) {
        ctx.strokeStyle = "#f2e9d6";
        ctx.lineWidth = 2;
        ctx.strokeRect(30, y - 18, w - 60, 24);
      }
    }
    ctx.fillStyle = "#e6c987";
    ctx.font = "italic 15px Georgia";
    ctx.textAlign = "center";
    ctx.fillText("Stage 2 closed for repair", w / 2, 470);
  });
  box(g, 0, 0, -0.012, 0.5, 0.66, 0.025, standard(0x3a2414, 0.05, 0.6));
  add(
    g,
    new T.Mesh(new T.PlaneGeometry(0.46, 0.62), printed(map, 0.75)),
    0,
    0,
    0.0015,
  );
  nameAll(g);
}

export function curios(scene) {
  calendar(scene);
  ashtray(scene);
  matchbook(scene);
  photo(scene);
  spike(scene);
  newspaper(scene);
  binoculars(scene);
  tideTable(scene);
  const setWatch = watch(scene);
  return { setWatch };
}
