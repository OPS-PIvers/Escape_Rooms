import * as T from "../vendor/three.module.min.js";
const $ = (s) => document.querySelector(s),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(55, 1, 0.04, 40),
  renderer = new T.WebGLRenderer({ antialias: true });
document.body.append(renderer.domElement);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
scene.background = new T.Color(0x142533);
const gold = 0xf2bd68,
  wood = 0x844527,
  dark = 0x321b17,
  ink = 0x172829,
  cream = 0xffdfa4;
let parent = scene;
function mesh(geometry, x, y, z, color, lit = false) {
  const m = new T.Mesh(
    geometry,
    color.isMaterial
      ? color
      : lit
        ? new T.MeshBasicMaterial({ color })
        : finish(color),
  );
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const cube = new T.BoxGeometry(),
  cyl = new T.CylinderGeometry(1, 1, 1, 32),
  ball = new T.SphereGeometry(1, 32, 20);
function box(x, y, z, w, h, d, c, l) {
  let m = mesh(cube, x, y, z, c, l);
  m.scale.set(w, h, d);
  return m;
}
function rod(x, y, z, r, h, c, l) {
  let m = mesh(cyl, x, y, z, c, l);
  m.scale.set(r, h, r);
  return m;
}
function oval(x, y, z, w, h, d, c, l) {
  let m = mesh(ball, x, y, z, c, l);
  m.scale.set(w, h, d);
  return m;
}
function light(x, y, z, color, power) {
  let m = new T.PointLight(color, power, 7);
  m.position.set(x, y, z);
  parent.add(m);
}
let seed = 19;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function paint(w, h, draw) {
  let canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d"));
  let map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map });
}
function plaque(x, y, z, w, h, title) {
  box(x, y, z, w + 0.06, h + 0.06, 0.05, gold);
  box(
    x,
    y,
    z + 0.03,
    w,
    h,
    0.02,
    paint(512, 128, (c) => {
      c.fillStyle = "#172426";
      c.fillRect(0, 0, 512, 128);
      c.fillStyle = "#edc68a";
      c.textAlign = "center";
      c.font = "48px Georgia";
      c.fillText(title, 256, 80, 480);
    }),
  );
}

// Shared surfaces keep the bookcases instanced.
function grain(timber) {
  const mat = paint(512, 512, (c) => {
    const data = c.createImageData(512, 512);
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 512; x++) {
        const v =
          y +
          7 * Math.sin(x * 0.014 + y * 0.033) +
          2 * Math.sin(x * 0.05 + y * 0.015);
        const l = timber
          ? 194 + 16 * Math.sin(v * 1.7) + 16 * Math.cos(v * 0.21) + rand() * 29
          : 174 + rand() * 78;
        data.data.set([l, l, l, 255], (y * 512 + x) * 4);
      }
    c.putImageData(data, 0, 0);
  });
  mat.map.anisotropy = 4;
  return mat.map;
}
const oak = grain(true),
  hide = grain(false),
  finishes = new Map();
function finish(color) {
  if (!finishes.has(color)) {
    const metal = color === gold,
      timber = color === wood || color === dark;
    const map = timber ? oak : hide;
    finishes.set(
      color,
      new T.MeshStandardMaterial({
        color,
        map,
        bumpMap: map,
        bumpScale: timber ? 0.009 : 0.001,
        metalness: metal ? 0.52 : 0.02,
        roughness: metal ? 0.29 : 0.59,
      }),
    );
  }
  return finishes.get(color);
}
const falloff = paint(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "white");
  g.addColorStop(0.43, "#ffffff55");
  g.addColorStop(1, "#ffffff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
}).map;
function glow(x, y, z, w, h, color, opacity) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: falloff,
      color,
      opacity,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  sprite.position.set(x, y, z);
  sprite.scale.set(w, h, 1);
  parent.add(sprite);
}
function shade(x, y, z, w, d, opacity = 0.86) {
  const m = mesh(
    new T.PlaneGeometry(w, d),
    x,
    y,
    z,
    new T.MeshBasicMaterial({
      map: falloff,
      color: 0x100504,
      transparent: true,
      opacity,
      depthWrite: false,
    }),
  );
  m.rotation.x = -Math.PI / 2;
}
scene.add(new T.HemisphereLight(0xe6ecff, 0x987a76, 0.92));
for (let i = 0; i < 32; i++)
  box(i / 4 - 3.875, 0, 0, 0.245, 0.05, 8, [wood, 0x512b1c, 0x5d3122][i % 3]);
box(0, 4.35, 0, 8, 0.1, 8, 0x41322a);
for (let i = 0; i < 6; i++)
  box(
    0,
    0.03 + i * 0.003,
    0,
    5 - i * 0.14,
    0.005,
    5 - i * 0.14,
    [dark, gold, 0x692229, gold, ink, 0x782930][i],
  );
const walls = [];
for (let i = 0; i < 4; i++) {
  parent = new T.Group();
  scene.add(parent);
  walls.push(parent);
  parent.rotation.y = (-i * Math.PI) / 2;
  box(0, 2, -4, 8.1, 5, 0.1, 0x215055);
  for (let j = -8; j <= 8; j++) {
    box(j * 0.5, 2.6, -3.94, 0.012, 3, 0.01, 0x376160);
    box(j * 0.5, 0.62, -3.85, 0.06, 1.23, 0.09, wood);
  }
  box(0, 0.61, -3.92, 8, 1.22, 0.1, dark);
  for (let y of [0.1, 1.2, 4, 4.2]) {
    box(0, y, -3.84, 8, 0.15, 0.22, wood);
    box(0, y - 0.07, -3.72, 8, 0.022, 0.02, gold);
  }
  for (let x of [-3.76, 3.76]) box(x, 2, -3.76, 0.24, 4, 0.24, dark);
  for (let x of [-1.82, 1.82]) {
    box(x, 2.46, -3.78, 0.18, 0.75, 0.16, gold);
    rod(x, 2.55, -3.62, 0.094, 0.46, cream, true);
    for (let y of [2.31, 2.79]) rod(x, y, -3.62, 0.12, 0.06, gold);
    glow(x, 2.55, -3.48, 1.2, 1.6, 0xffac43, 0.49);
    light(x, 2.55, -3.35, 0xffab50, 4.6);
  }
}
parent = walls[0];
// Moon and city behind the mullions
box(
  0,
  2.37,
  -3.82,
  3,
  3,
  0.1,
  paint(768, 768, (c) => {
    let g = c.createLinearGradient(0, 0, 0, 768);
    g.addColorStop(0, "#112242");
    g.addColorStop(0.7, "#587ca0");
    g.addColorStop(1, "#ffd194");
    c.fillStyle = g;
    c.fillRect(0, 0, 768, 768);
    c.fillStyle = "#fff7cf";
    for (let i = 0; i < 160; i++) c.fillRect(rand() * 768, rand() * 500, 2, 2);
    c.shadowBlur = 55;
    c.shadowColor = "#ffffda";
    c.beginPath();
    c.arc(605, 151, 45, 0, 7);
    c.fill();
    c.shadowBlur = 0;
    for (let k = 0; k < 3; k++)
      for (let x = 0; x < 768; x += 38) {
        let y = 295 + k * 110 + rand() * 180;
        c.fillStyle = ["#446583", "#233d56", "#112131"][k];
        c.fillRect(x, y, 40, 500);
        c.fillRect(x + 13, y - 22, 30, 25);
        c.fillRect(x + 26, y - 60, 3, 60);
        c.fillStyle = "#f2c284";
        for (let a = x + 6; a < x + 37; a += 7)
          for (let b = y + 7; b < 768; b += 10)
            if (rand() < 0.24) c.fillRect(a, b, 3, 5);
      }
    // Rain on the outside pane catches the city lights.
    for (let i = 0; i < 1850; i++) {
      let x = rand() * 768,
        y = rand() * 768;
      c.fillStyle = "rgba(8,19,32,.35)";
      c.fillRect(x, y, 2, 4);
      c.fillStyle = "rgba(215,239,255,.41)";
      c.fillRect(x, y + 3, 1.6, 1.5);
      if (i % 7 === 0) c.fillRect(x, y, 0.65, -rand() * 48);
    }
  }),
);
for (let x of [-1.5, -0.5, 0.5, 1.5])
  box(x, 2.37, -3.69, 0.067, 3.1, 0.12, dark);
for (let y of [0.9, 1.95, 2.83, 3.88]) box(0, y, -3.69, 3.1, 0.068, 0.12, dark);
light(0, 3, -3.1, 0x79bcff, 5);
function shelf(x) {
  box(x, 1.9, -3.65, 1.48, 3.8, 0.44, dark);
  for (let a of [-0.74, 0.74]) box(x + a, 1.9, -3.39, 0.1, 3.8, 0.25, wood);
  for (let i = 0; i <= 6; i++) {
    let y = 0.55 + i * 0.51;
    box(x, y, -3.33, 1.5, 0.07, 0.34, wood);
    box(x, y, -3.15, 1.5, 0.012, 0.01, gold);
    if (i === 6) break;
    shade(x, y + 0.038, -3.29, 2.1, 0.56);

    for (let j = 0; j < 12; j++) {
      let a = x - 0.62 + j * 0.112,
        h = 0.29 + rand() * 0.15;
      box(
        a,
        y + 0.04 + h / 2,
        -3.32,
        0.105,
        h,
        0.25,
        [0x77302a, 0x34534b, 0x915333, 0x243352, 0x864023][
          Math.floor(rand() * 5)
        ],
      );
      box(a, y + h * 0.66, -3.19, 0.071, 0.052, 0.009, 0x49211b);
      for (let offset of [0, 0.013])
        box(a, y + h * 0.66 + offset, -3.183, 0.052, 0.006, 0.005, gold);
      for (let b of [0.09, h, h - 0.025])
        box(a, y + b, -3.19, 0.094, 0.012, 0.01, gold);
    }
  }
}
shelf(-2.82);
shelf(2.82);
// Partner desk and banker's lamp
for (let x of [-1.18, 1.18]) {
  box(x, 0.55, -1.52, 0.74, 1.06, 1.04, wood);
  for (let y of [0.26, 0.58, 0.9]) {
    box(x, y, -0.98, 0.63, 0.28, 0.08, dark);
    box(x, y, -0.92, 0.21, 0.033, 0.04, gold);
  }
}
box(0, 0.72, -1.7, 2, 0.65, 0.1, dark);
box(0, 1.12, -1.52, 3.4, 0.14, 1.23, wood);
box(0, 1.1, -0.9, 3.36, 0.02, 0.015, gold);
box(0, 1.2, -1.45, 1.46, 0.02, 0.85, ink);

shade(0, 0.06, -1.5, 5.8, 2.9);
shade(-1.1, 1.192, -1.5, 0.74, 0.63);
shade(1.1, 1.192, -1.4, 1.1, 0.78);
shade(0.03, 1.212, -1.33, 0.87, 0.64);
for (let y of [1.028, 1.16, 1.18])
  box(0, y, -1.52, 3.43, 0.018, 1.26, y === 1.16 ? gold : dark);
for (let z of [-1.85, -1.05]) box(0, 1.211, z, 1.39, 0.002, 0.006, gold);
for (let x of [-0.69, 0.69]) box(x, 1.211, -1.45, 0.006, 0.002, 0.8, gold);
const envelope = mesh(
  new T.PlaneGeometry(0.54, 0.39),
  0,
  1.224,
  -1.35,
  paint(512, 384, (c) => {
    c.fillStyle = "#e6c38d";
    c.fillRect(0, 0, 512, 384);
    c.strokeStyle = "#986741";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 384);
    c.lineTo(256, 143);
    c.lineTo(512, 384);
    c.stroke();
    c.fillStyle = "#ffe1ae";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(256, 232);
    c.lineTo(512, 0);
    c.fill();
    c.stroke();
  }),
);
envelope.rotation.set(-Math.PI / 2, 0, 0.15);
const pen = rod(0.48, 1.23, -1.39, 0.018, 0.5, 0x130e0c);
pen.rotation.set(1.57, 0, 0.27);
for (let t of [0.13, 0.15, -0.21]) {
  let band = rod(0.48 - t * 0.267, 1.23, -1.39 + t * 0.964, 0.019, 0.015, gold);
  band.rotation.copy(pen.rotation);
}

rod(0, 1.235, -1.32, 0.055, 0.02, 0xab2016);
for (let i = 0; i < 3; i++) {
  const book = new T.Group();
  parent.add(book);
  book.position.set(1.12, 1.24 + i * 0.096, -1.41);
  book.rotation.y = i * 0.12;
  parent = book;
  const leather = [ink, wood, 0x782222][i];
  box(0, 0, 0, 0.53, 0.068, 0.38, 0xdec295);
  for (let y of [-0.04, 0.04]) box(0, y, 0, 0.57, 0.012, 0.41, leather);
  box(-0.27, 0, 0, 0.036, 0.086, 0.41, leather);
  parent = walls[0];
}
for (const [y, r, h] of [
  [1.214, 0.21, 0.04],
  [1.25, 0.17, 0.04],
  [1.29, 0.09, 0.05],
  [1.5, 0.024, 0.4],
  [1.62, 0.045, 0.09],
])
  rod(-1.1, y, -1.5, r, h, gold);
for (let x of [-1.45, -0.75]) {
  rod(x, 1.75, -1.5, 0.018, 0.18, gold);
  oval(x, 1.83, -1.5, 0.033, 0.034, 0.034, gold);
}
rod(-1.1, 1.67, -1.5, 0.016, 0.72, gold).rotation.z = Math.PI / 2;
const glass = new T.MeshPhysicalMaterial({
  color: 0x087548,
  emissive: 0x004221,
  roughness: 0.19,
  clearcoat: 1,
});
mesh(
  new T.CylinderGeometry(0.162, 0.162, 0.66, 48, 1, false, 0, Math.PI),
  -1.1,
  1.765,
  -1.5,
  glass,
).rotation.z = Math.PI / 2;
box(-1.1, 1.763, -1.5, 0.66, 0.012, 0.325, gold);
box(-1.1, 1.754, -1.5, 0.62, 0.01, 0.31, cream, true);
for (let i = 0; i < 17; i++)
  oval(-0.84, 1.75 - i * 0.014, -1.4, 0.006, 0.007, 0.006, gold);
oval(-0.84, 1.5, -1.4, 0.014, 0.03, 0.014, gold);
glow(-1.1, 1.735, -1.31, 0.93, 0.33, 0xffb543, 0.42);
light(-1, 1.59, -1.3, 0xffcd83, 1.35);
light(0.5, 2, 0, 0xffc280, 3);
parent = walls[1];
for (let x of [-2.77, 2.77]) shelf(x);
box(0, 1.35, -3.45, 2.45, 2.7, 0.98, ink);
box(0, 1.4, -2.95, 2.16, 2.36, 0.01, 0x090e0e);
box(0, 1.4, -2.93, 0.85, 1.05, 0.02, cream);
plaque(0, 1.65, -2.9, 0.72, 0.15, "REGISTER");
rod(-0.16, 1.2, -2.86, 0.11, 0.045, gold).rotation.x = Math.PI / 2;
box(0.08, 1.2, -2.86, 0.45, 0.05, 0.05, gold);
box(0.25, 1.15, -2.86, 0.06, 0.14, 0.05, gold);
const hinge = new T.Group();
hinge.position.set(-1.1, 0, -2.94);
parent.add(hinge);
parent = new T.Group();
hinge.add(parent);
parent.position.set(1.1, 0, 2.94);

box(0, 1.4, -2.94, 2.17, 2.36, 0.1, gold);
box(0, 1.4, -2.87, 2.1, 2.29, 0.09, 0x263938);
plaque(0, 2.2, -2.78, 1.1, 0.24, "STERLING");
for (let r of [0.48, 0.41, 0.31, 0.13])
  rod(
    0,
    1.36,
    -2.8 + (0.5 - r) * 0.45,
    r,
    0.11,
    r === 0.48 || r === 0.13 ? gold : dark,
  ).rotation.x = Math.PI / 2;
for (let i = 0; i < 24; i++) {
  let a = (i * Math.PI) / 12;
  box(
    Math.sin(a) * 0.37,
    1.36 + Math.cos(a) * 0.37,
    -2.68,
    0.018,
    0.07,
    0.01,
    gold,
  ).rotation.z = -a;
}
parent = walls[2];
box(0, 1.53, -3.76, 2.3, 3.06, 0.32, dark);
box(0, 1.48, -3.58, 2, 2.96, 0.1, wood);
for (let x of [-0.44, 0.44])
  for (let y of [0.7, 2.17]) {
    box(x, y, -3.51, 0.77, 1.24, 0.05, dark);
    box(x, y, -3.46, 0.67, 1.14, 0.05, wood);
  }
plaque(0, 2.25, -3.38, 1, 0.26, "E X I T");
oval(0.79, 1.35, -3.3, 0.1, 0.1, 0.14, gold);
parent = walls[3];
for (let x of [-2.76, 2.76]) shelf(x);
const drawer = new T.Group();
parent.add(drawer);
for (let x of [-0.82, 0, 0.82])
  for (let i = 0; i < 4; i++) {
    let y = 0.36 + i * 0.64;
    box(x, y, -3.45, 0.8, 0.62, 0.9, wood);
    if (x === 0 && i === 2) {
      parent = drawer;
      for (let side of [-0.34, 0.34])
        box(side, y - 0.05, -3.32, 0.035, 0.39, 0.62, wood);
      for (let j = 0; j < 12; j++)
        box(
          0,
          y + 0.04 + rand() * 0.045,
          -3.06 - j * 0.043,
          0.61,
          0.46,
          0.024,
          j % 3 ? cream : wood,
        );
    }
    box(x, y, -2.98, 0.73, 0.54, 0.08, dark);
    box(x, y - 0.065, -2.91, 0.27, 0.05, 0.08, gold);
    box(x, y + 0.09, -2.928, 0.3, 0.095, 0.02, gold);
    box(x, y + 0.09, -2.915, 0.26, 0.072, 0.012, cream);
    parent = walls[3];
  }
plaque(0, 2.77, -3.2, 1.4, 0.27, "RECORDS");

// Batch repeated static geometry by finish and wall.
for (const wall of walls) {
  const batches = new Map();
  for (const item of wall.children) {
    if (
      item.geometry !== cube ||
      item.material.isShaderMaterial ||
      item.material.isMeshBasicMaterial
    )
      continue;
    const key = item.material.color.getHex();
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(item);
  }
  for (const items of batches.values()) {
    if (items.length < 3) continue;
    const batch = new T.InstancedMesh(cube, items[0].material, items.length);
    items.forEach((item, i) => {
      item.updateMatrix();
      batch.setMatrixAt(i, item.matrix);
      wall.remove(item);
    });
    wall.add(batch);
  }
}
// Navigation and projected interaction markers
const dialog = $("dialog"),
  article = $("article"),
  storage = "archive-night-v1";
const clues = [
  "“By dawn they’ll burn the crew register. It’s the only proof I was aboard. Pull my three voyage logs on the left shelf, earliest sailing first.” — Ada",
  "Inside the last log, Ada sketched a filing drawer. “My file number is the final digit of each voyage year, in sailing order.”",
  "Sterling lock · Start at noon. Five hours clockwise, three back, then seven clockwise. Set each stop.",
  "The safe held a brass key and the original register. Ada’s name is still on it. Take both to the exit.",
];
const logs = ["Dover · 1922", "Lisbon · 1914", "Malta · 1917"];
const goals = [
  "Read the letter on the desk",
  "Order the voyage logs",
  "Find Ada’s file",
  "Unlock the safe",
  "Leave with the register",
];
const views = ["Director’s desk", "Sterling safe", "Exit", "Records"];
let stage = 0,
  turn = 0,
  angle = 0,
  sound;
try {
  stage = Number(localStorage.getItem(storage)) || 0;
} catch {}
function tone(freq = 440) {
  if (!sound) return;
  let o = sound.createOscillator(),
    g = sound.createGain();
  o.frequency.value = freq;
  o.connect(g);
  g.connect(sound.destination);
  g.gain.value = 0.08;
  g.gain.exponentialRampToValueAtTime(0.0001, sound.currentTime + 0.45);
  o.start();
  o.stop(sound.currentTime + 0.5);
}
$("#audio").onclick = (e) => {
  if (sound) {
    sound.close();
    sound = null;
  } else {
    sound = new AudioContext();
    // Loop filtered noise for rain behind the window.
    const buf = sound.createBuffer(1, 4 * sound.sampleRate, sound.sampleRate);
    const samples = buf.getChannelData(0);
    for (let i = 0; i < samples.length; i++)
      samples[i] = (Math.random() - 0.5) * 0.082;
    const rain = sound.createBufferSource(),
      filter = sound.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1250;
    rain.buffer = buf;
    rain.loop = true;
    rain.connect(filter);
    filter.connect(sound.destination);
    rain.start();
    tone();
  }
  e.target.textContent = sound ? "Sound on" : "Sound off";
};
function update() {
  $("#count").textContent = Math.min(stage, 4) + "/4";
  $("#goal").textContent = goals[stage] || "Escaped";
  try {
    localStorage.setItem(storage, stage);
  } catch {}
}
function show(title, html) {
  article.className = "";
  article.innerHTML =
    "<small>NIGHT SHIFT &nbsp; / &nbsp; THE ARCHIVE</small><h2>" +
    title +
    "</h2>" +
    html;
  dialog.classList.toggle(
    "letter",
    title === "A sealed letter" ||
      title === "A pencil sketch" ||
      title === "Personnel file 472",
  );
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function action(label, fn) {
  let b = document.createElement("button");
  b.textContent = label;
  b.onclick = fn;
  article.append(b);
  return b;
}
function dismiss() {
  dialog.close();
}
$("#close").onclick = dismiss;
function reset() {
  stage = 0;
  update();
  turn = 0;
  dismiss();
}
function menu() {
  article.insertAdjacentHTML("beforeend", '<a href="index.html">Room menu</a>');
}
function win() {
  show(
    "You escaped",
    "<p>At first light you hand the register to Ada at the station. She turns to the last page. Beside her signature are eleven more names crossed out in the public copy. “Twelve of us,” she says. “Now they’ll have to pay us all.”</p>",
  );
  action("Play again", reset);
  menu();
}
function journal() {
  show(
    "Field journal",
    stage
      ? clues
          .slice(0, stage)
          .map((c, i) => "<p>" + (i + 1) + ". " + c + "</p>")
          .join("")
      : "<p>Someone locked the office. Look for a letter under the green lamp.</p>",
  );
  if (stage >= 2)
    article.insertAdjacentHTML("beforeend", "<p>" + logs.join(" / ") + "</p>");
  action("Hint", () =>
    show(
      "A closer look",
      "<p>" +
        [
          "Select the gold diamond over the letter.",
          "On the left bookcase, start with 1914.",
          "Turn left from the desk. Read the last digits of 1914, 1917 and 1922.",
          "On the right wall, enter the three clock positions. The first two are 5 and 2.",
          "Turn twice from the desk and use the brass key.",
          "The register is safe.",
        ][stage] +
        "</p>",
    ),
  );
  menu();
  action("Restart", () => {
    show("Erase progress?", "<p>Your saved clues will be cleared.</p>");
    action("Start over", reset);
    action("Cancel", journal);
  });
}
$("#notes").onclick = journal;

// The graphite is removed locally under a pointer. Keyboard users can
// shade a whole strip with one press.
function impression(solve) {
  show(
    "File 472",
    '<p>The top sheet was torn away. Drag the pencil across the indentations to recover the combination.</p><div class="sheet"><div>STERLING &nbsp; • &nbsp; XII<br>↻ 5 &nbsp; ↺ 3 &nbsp; ↻ 7</div><canvas width="360" height="132" aria-label="Pencil rubbing"></canvas></div><output aria-live="polite">0% uncovered</output>',
  );
  const paper = $(".sheet canvas"),
    c = paper.getContext("2d");
  c.fillStyle = "#e3c998";
  c.fillRect(0, 0, 360, 132);
  for (let i = 0; i < 9500; i++) {
    c.fillStyle = "rgba(70,44,20,.09)";
    c.fillRect(Math.random() * 360, Math.random() * 132, 2, 1);
  }
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "#000";
  let finished = false;
  function rub(x, y, r) {
    if (finished) return;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    const pixels = c.getImageData(0, 0, 360, 132).data;
    let n = 0;
    for (let k = 3; k < pixels.length; k += 32) if (pixels[k] < 50) n++;
    const amount = Math.round((n / 5940) * 100);
    $("output").textContent = amount + "% uncovered";
    if (amount >= 65) {
      finished = true;
      c.clearRect(0, 0, 360, 132);
      tone(560);
      $("output").textContent = "The instructions are legible.";
      pencil.hidden = true;
      action("Save instructions", solve).focus();
    }
  }
  function draw(e) {
    const bounds = paper.getBoundingClientRect();
    rub(
      ((e.clientX - bounds.left) * 360) / bounds.width,
      ((e.clientY - bounds.top) * 132) / bounds.height,
      36,
    );
  }
  paper.onpointerdown = (e) => {
    paper.setPointerCapture(e.pointerId);
    draw(e);
  };
  paper.onpointermove = (e) => {
    if (paper.hasPointerCapture(e.pointerId)) draw(e);
  };
  let strip = 0;
  const pencil = action("Shade a strip", () => {
    tone(128);
    for (let y = 0; y < 160; y += 15) rub(40 + strip * 80, y, 43);
    strip++;
  });
}
function combination(solve) {
  show(
    "Sterling safe",
    "<p>" +
      clues[2] +
      '</p><div class="dial"><div class="hand"></div><b>12</b></div><output aria-live="polite">_ &nbsp; _ &nbsp; _</output>',
  );
  const dial = $(".dial");
  for (let i = 1; i <= 12; i++) {
    const mark = document.createElement("span");
    mark.textContent = i;
    mark.style.transform =
      "rotate(" + i * 30 + "deg) translateY(-83px) rotate(" + -i * 30 + "deg)";
    dial.append(mark);
  }
  let ticks = 0,
    stops = [];
  function step(n) {
    ticks += n;
    $(".hand").style.transform = "rotate(" + ticks * 30 + "deg)";
    $(".dial b").textContent = ((ticks % 12) + 12) % 12 || 12;
    tone(n > 0 ? 211 : 165);
  }
  action("↶ Back", () => step(-1));
  action("Set", () => {
    stops.push(Number($(".dial b").textContent));
    $("output").textContent = stops.join("  •  ");
    tone(410);
    if (stops.length === 3) {
      if (stops.join(",") === "5,2,9") return solve();
      restart();
      $("output").textContent = "Still locked. Back at noon.";
    }
  });
  action("Forward ↷", () => step(1));
  function restart() {
    ticks = 0;
    stops = [];
    step(0);
    $("output").textContent = "_   _   _";
  }
  article.append(document.createElement("br"));
  action("Reset dial", restart);
}
function inspect(i) {
  tone(330);
  if (stage === 5) return win();
  if (stage < i) {
    show(
      ["", "Voyage logs", "Locked drawer", "Sterling safe", "Locked door"][i],
      "<p>" +
        [
          "",
          "Which books did Ada want pulled?",
          "Thousands of records. You need a file number.",
          "Three numbers open this dial. The instructions are filed away.",
          "The brass key is missing.",
        ][i] +
        "</p><p>" +
        goals[stage] +
        ".</p>",
    );
    return;
  }
  function solve() {
    if (stage === i) {
      stage++;
      update();
      tone(660);
      setTimeout(() => tone(990), 150);
    }
    if (i === 4) return win();
    show(
      [
        "A sealed letter",
        "A pencil sketch",
        "Personnel file 472",
        "Inside the safe",
      ][i],
      "<p>" +
        clues[i] +
        "</p>" +
        (i === 1 ? "<p>" + logs.join(" / ") + "</p>" : ""),
    );
    action("Continue", dismiss);
  }
  if (stage > i || !i) return solve();
  if (i === 4) {
    show("The way out", "<p>The brass key fits.</p>");
    action("Unlock and leave", solve);
    return;
  }
  if (i === 3) return combination(solve);
  let input = "";
  show(
    ["", "Voyage logs", "Records", "Sterling safe"][i],
    "<p>" +
      clues[i - 1] +
      "</p>" +
      (i === 2 ? "<p>" + logs.join(" / ") + "</p>" : "") +
      "<strong>_ _ _</strong>",
  );
  let msg = document.createElement("output");
  msg.setAttribute("aria-live", "polite");
  function clear() {
    input = "";
    $("strong").textContent = "_ _ _";
    msg.textContent = "";
  }
  if (i === 1) article.classList.add("logs");
  for (const [j, label] of (i === 1
    ? logs
    : [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
  ).entries()) {
    action(label, () => {
      tone(260 + j * 30);
      msg.textContent = "";
      input += i === 1 ? j : label;
      $("strong").textContent =
        i === 1 ? Array.from(input, (k) => logs[k][0]).join(" ") : input;
      if (input.length === 3) {
        if (input === ["", "120", "472"][i]) {
          if (i === 2) impression(solve);
          else solve();
        } else {
          clear();
          tone(110);
          msg.textContent = "That sequence didn’t work. Try again.";
        }
      }
    });
  }
  action("Clear", clear);
  article.append(msg);
}
const marks = [
  [0, "Letter", 0, 1.25, -1.35],
  [0, "Voyage logs", -2.8, 2, -3.1],
  [3, "Records", 0, 1.55, -2.86],
  [1, "Safe", 0, 1.36, -2.54],
  [2, "Door", 0.79, 1.35, -3.14],
].map(([wall, name, x, y, z], i) => {
  let b = document.createElement("button");
  b.setAttribute("aria-label", name);
  b.onclick = () => inspect(i);
  $("main").append(b);
  return { wall, b, pos: walls[wall].localToWorld(new T.Vector3(x, y, z)) };
});
// Hit volumes let players select the objects themselves as well as the markers.
const ray = new T.Raycaster();
const volumes = marks.map(({ wall, pos }, i) => {
  const size = [
    [0.75, 0.18, 0.65],
    [1.6, 3.5, 0.6],
    [2.5, 2.55, 0.85],
    [2.3, 2.6, 0.9],
    [2.1, 3, 0.45],
  ][i];
  const dimensions = new T.Vector3(...size);
  if (wall % 2) dimensions.set(size[2], size[1], size[0]);
  return new T.Box3().setFromCenterAndSize(pos, dimensions);
});
function hit(e) {
  ray.setFromCamera(
    new T.Vector2(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (e.clientY / innerHeight) * 2,
    ),
    cam,
  );
  return volumes.findIndex(
    (box, i) => !marks[i].b.hidden && ray.ray.intersectsBox(box),
  );
}
renderer.domElement.onpointermove = (e) =>
  (renderer.domElement.style.cursor = hit(e) >= 0 ? "pointer" : "grab");
renderer.domElement.onclick = (e) => {
  if (Math.abs(e.clientX - start) > 12 || dialog.open) return;
  const i = hit(e);
  if (i >= 0) inspect(i);
};
function rotate(d) {
  turn += d;
  tone(220);
}
$("#left").onclick = () => rotate(-1);
$("#right").onclick = () => rotate(1);
onkeydown = (e) => {
  if (dialog.open) return;
  if (e.key === "ArrowLeft") rotate(-1);
  if (e.key === "ArrowRight") rotate(1);
  if (e.key.toLowerCase() === "j") journal();
};
let start;
onpointerdown = (e) => (start = e.clientX);
onpointerup = (e) => {
  if (!dialog.open && Math.abs(e.clientX - start) > 60)
    rotate(Math.sign(start - e.clientX));
};
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.fov = Math.max(
    50,
    Math.min(109, (2 * Math.atan(0.79 / cam.aspect) * 180) / Math.PI),
  );
  cam.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
onresize = resize;
resize();
update();
if (stage === 5) win();
let last = 0,
  dirty = true;
new MutationObserver(() => (dirty = true)).observe($("#goal"), {
  childList: true,
});
addEventListener("resize", () => (dirty = true));
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const target = stage >= 4 ? -1.32 : 0;
  const extension = stage >= 3 ? 0.56 : 0;
  if (
    angle === turn &&
    !dirty &&
    hinge.rotation.y === target &&
    drawer.position.z === extension
  )
    return;
  drawer.position.z +=
    (extension - drawer.position.z) * (1 - Math.exp(-7 * dt));
  if (
    Math.abs(drawer.position.z - extension) < 0.002 ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    drawer.position.z = extension;
  hinge.rotation.y += (target - hinge.rotation.y) * (1 - Math.exp(-5 * dt));
  if (
    Math.abs(target - hinge.rotation.y) < 0.002 ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    hinge.rotation.y = target;
  dirty = false;
  angle += (turn - angle) * (1 - Math.exp(-9 * dt));
  if (
    Math.abs(turn - angle) < 0.001 ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    angle = turn;
  let a = (angle * Math.PI) / 2,
    dist = cam.aspect < 1 ? 2.65 : 1.42;
  cam.position.set(-Math.sin(a) * dist, 1.85, Math.cos(a) * dist);
  cam.rotation.set(-0.055, -a, 0, "YXZ");
  renderer.render(scene, cam);
  let id = ((turn % 4) + 4) % 4;
  $("#view").textContent = views[id].toUpperCase();
  marks.forEach(({ wall, b, pos }, i) => {
    b.hidden = wall !== id || Math.abs(turn - angle) > 0.12;
    let p = pos.clone().project(cam);
    p.x = T.MathUtils.clamp(p.x, -1 + 54 / innerWidth, 1 - 54 / innerWidth);
    b.style.left = (1 + p.x) * 50 + "%";
    b.style.top = (1 - p.y) * 50 + "%";
    b.classList.toggle("done", i < stage);
  });
}
requestAnimationFrame(frame);
