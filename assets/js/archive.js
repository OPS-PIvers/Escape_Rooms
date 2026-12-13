import * as T from "../vendor/three.module.min.js";
const $ = (s) => document.querySelector(s),
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(55, 1, 0.04, 40),
  renderer = new T.WebGLRenderer({ antialias: true });
document.body.append(renderer.domElement);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
scene.background = new T.Color(0x142533);
const gold = 0xc08a42,
  wood = 0x693822,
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
        : new T.MeshStandardMaterial({ color, roughness: 0.66 }),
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
scene.add(new T.HemisphereLight(0xffefd9, 0x967573, 1.14));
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
    g.addColorStop(0.7, "#74afd0");
    g.addColorStop(1, "#ffd194");
    c.fillStyle = g;
    c.fillRect(0, 0, 768, 768);
    c.fillStyle = "#fff7cf";
    for (let i = 0; i < 160; i++) c.fillRect(rand() * 768, rand() * 500, 2, 2);
    c.shadowBlur = 55;
    c.shadowColor = "#ffffda";
    c.beginPath();
    c.arc(605, 151, 60, 0, 7);
    c.fill();
    c.shadowBlur = 0;
    for (let k = 0; k < 3; k++)
      for (let x = 0; x < 768; x += 54) {
        let y = 295 + k * 110 + rand() * 180;
        c.fillStyle = ["#446583", "#233d56", "#112131"][k];
        c.fillRect(x, y, 58, 500);
        c.fillRect(x + 13, y - 22, 30, 25);
        c.fillRect(x + 26, y - 60, 3, 60);
        c.fillStyle = "#f2c284";
        for (let a = x + 6; a < x + 50; a += 12)
          for (let b = y + 7; b < 768; b += 16)
            if (rand() < 0.24) c.fillRect(a, b, 5, 8);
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
      for (let b of [0.09, h]) box(a, y + b, -3.19, 0.094, 0.012, 0.01, gold);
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
box(0, 1.23, -1.35, 0.54, 0.02, 0.39, cream).rotation.y = 0.15;
rod(0.05, 1.25, -1.32, 0.055, 0.02, 0xab2016);
for (let i = 0; i < 3; i++)
  box(
    1.12,
    1.25 + i * 0.1,
    -1.41,
    0.56,
    0.09,
    0.41,
    [ink, wood, 0x782222][i],
  ).rotation.y = i * 0.12;
rod(-1.1, 1.23, -1.5, 0.2, 0.07, gold);
rod(-1.1, 1.5, -1.5, 0.03, 0.55, gold);
oval(-1.1, 1.83, -1.5, 0.38, 0.16, 0.2, 0x16845b, true);
oval(-1.1, 1.77, -1.5, 0.35, 0.065, 0.19, cream, true);
light(-1, 1.59, -1.3, 0xffbb63, 1.7);
light(0.5, 2, 0, 0xffc280, 4);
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
for (let x of [-0.82, 0, 0.82])
  for (let i = 0; i < 4; i++) {
    let y = 0.36 + i * 0.64;
    box(x, y, -3.45, 0.8, 0.62, 0.9, wood);
    box(x, y, -2.98, 0.73, 0.54, 0.08, dark);
    box(x, y, -2.91, 0.27, 0.05, 0.08, gold);
  }
plaque(0, 2.77, -3.2, 1.4, 0.27, "RECORDS");

// Batch repeated static geometry by finish and wall.
for (const wall of walls) {
  const batches = new Map();
  for (const item of wall.children) {
    if (
      item.geometry !== cube ||
      item.material.map ||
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
  "“They took me off the register. Pull the three voyage logs on the left shelf in the order I sailed, earliest first.” — Ada",
  "Inside the last log, Ada sketched a filing drawer. “My file number is the final digit of each voyage year, in sailing order.”",
  "File 472 · Safe instructions. Start at noon. Turn clockwise 5 hours, back 3 hours, then clockwise 7 hours. Record each landing on the clock.",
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
  article.innerHTML =
    "<small>NIGHT SHIFT &nbsp; / &nbsp; THE ARCHIVE</small><h2>" +
    title +
    "</h2>" +
    html;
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
    "<p>Morning breaks over the city as you slip out with the register. By breakfast, every paper in town will know what happened to Ada’s records.</p>",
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
        if (input === ["", "120", "472", "529"][i]) solve();
        else {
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
  if (angle === turn && !dirty && hinge.rotation.y === target) return;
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
