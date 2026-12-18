// Live props for the media center: screens, notes and papers that change
// from game to game or as you play. The baked set comes from
// art/media_center; these sit on top of it in plain Three.js.
//
// Positions are worked out in Blender's frame (x east, y north, z up) and
// turned into Three's (x, z, -y) by `at`, so they can be checked against
// the .py files that place the furniture.
import * as T from "../../vendor/three.module.min.js";
import { canvasMap, standard } from "../kit/craft.js";
import { asset } from "../archiveModel.js";
import { THEO, makeCase } from "./case.js";
import * as J from "./jigsaw.js";
import * as W from "./walk.js";

const at = (x, y, z) => new T.Vector3(x, z, -y);
const hand = (ctx, size, weight = "") => (ctx.font = weight + " " + size + "px 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive");
const sans = (ctx, size, weight = "") => (ctx.font = weight + " " + size + "px system-ui, 'Segoe UI', Roboto, sans-serif");
function wrap(ctx, text, width) {
  const out = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? line + " " + word : word;
    if (ctx.measureText(next).width > width && line) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}
// A Blender-style group: placed at (x, y, z), turned rz about the vertical,
// then tilted rx about its own x axis.
function frame(parent, x, y, z, rz = 0, rx = 0) {
  const outer = new T.Group();
  outer.position.copy(at(x, y, z));
  outer.rotation.y = rz;
  const inner = new T.Group();
  inner.rotation.x = rx;
  outer.add(inner);
  parent.add(outer);
  return inner;
}
// A flat picture in a frame's own Blender plane, facing local -y
// (toward whoever stands in front of it) or +z (lying flat, facing up).
function sheet(w, h, map, facing = "front", emissive = false) {
  const material = emissive
    ? new T.MeshBasicMaterial({ map, toneMapped: false })
    : new T.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0 });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), material);
  // PlaneGeometry faces +Z in Three, which is Blender -y: the front.
  if (facing === "up") m.rotation.x = -Math.PI / 2;
  return m;
}
const named = (mesh, name) => ((mesh.name = name), mesh);

// ---- Pictures ---------------------------------------------------------
function stickyMap() {
  return canvasMap(160, 160, (ctx, w, h) => {
    ctx.fillStyle = "#f7e46a";
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, 30);
    g.addColorStop(0, "rgba(120,90,0,0.18)");
    g.addColorStop(1, "rgba(120,90,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, 30);
    ctx.fillStyle = "#24306a";
    hand(ctx, 15);
    const lines = wrap(ctx, "Somebody is printing junk to the copier. Can you find out who before the bell? Leave me a note here!", 140);
    lines.forEach((line, i) => ctx.fillText(line, 10, 28 + i * 19));
    hand(ctx, 16, "bold");
    ctx.fillText("— Ms. V", 86, 148);
  });
}
function slipMap() {
  return canvasMap(170, 120, (ctx, w, h) => {
    ctx.fillStyle = "#fbfbf7";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#1c2a4a";
    ctx.fillRect(0, 0, w, 22);
    ctx.fillStyle = "#fff";
    sans(ctx, 12, "bold");
    ctx.fillText("STUDY ROOM A · RESERVED", 10, 15);
    ctx.fillStyle = "#222";
    sans(ctx, 11);
    ctx.fillText("4th period, 10:58 – 11:50", 10, 40);
    sans(ctx, 13, "bold");
    ctx.fillText(THEO, 10, 58);
    sans(ctx, 9.5);
    wrap(ctx, "Door code: the last four digits of the asset tag on the Chromebook you signed out today.", 150).forEach((line, i) => ctx.fillText(line, 10, 78 + i * 13));
    ctx.fillStyle = "rgba(40,80,160,0.25)";
    ctx.fillRect(0, 0, 4, h);
  });
}
function tagMap() {
  return canvasMap(70, 46, (ctx, w, h) => {
    ctx.fillStyle = "#efe7cf";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2a3550";
    hand(ctx, 8);
    wrap(ctx, "Combo = slots still signed out, smallest first. — KV", 60).forEach((line, i) => ctx.fillText(line, 5, 12 + i * 10));
  });
}
function copierMap(released) {
  return canvasMap(220, 130, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#1d4f8a");
    g.addColorStop(1, "#0f2f58");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#fff";
    if (released) {
      sans(ctx, 20, "bold");
      ctx.fillText("Ready", 14, 40);
      sans(ctx, 11);
      ctx.fillStyle = "#cfe0f5";
      ctx.fillText("No held jobs", 14, 62);
      return;
    }
    ctx.fillStyle = "#f2b233";
    ctx.fillRect(0, 0, w, 22);
    ctx.fillStyle = "#1a1a1a";
    sans(ctx, 11, "bold");
    ctx.fillText("HELD JOB · PRIVATE PRINT", 10, 15);
    ctx.fillStyle = "#fff";
    sans(ctx, 11, "bold");
    ctx.fillText("scavenger_for_KV.doc", 10, 42);
    sans(ctx, 10);
    ctx.fillStyle = "#cfe0f5";
    ctx.fillText("from \\\\LIBSRV01 · jmoreno", 10, 58);
    ctx.fillText("2 printed · 4 held", 10, 73);
    ctx.fillStyle = "#fff";
    ctx.fillRect(10, 86, 120, 30);
    ctx.fillStyle = "#555";
    sans(ctx, 12);
    ctx.fillText("PIN: _ _ _ _", 18, 106);
  });
}
function catalogMap() {
  return canvasMap(260, 150, (ctx, w, h) => {
    ctx.fillStyle = "#f4f6f9";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#1f4e79";
    ctx.fillRect(0, 0, w, 24);
    ctx.fillStyle = "#fff";
    sans(ctx, 12, "bold");
    ctx.fillText("Library Catalog", 10, 16);
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#9aa7b8";
    ctx.fillRect(14, 38, 170, 22);
    ctx.strokeRect(14, 38, 170, 22);
    ctx.fillStyle = "#8a93a0";
    sans(ctx, 10);
    ctx.fillText("Search title, author, subject…", 20, 53);
    ctx.fillStyle = "#1f4e79";
    ctx.fillRect(190, 38, 56, 22);
    ctx.fillStyle = "#fff";
    ctx.fillText("Search", 200, 53);
    ctx.fillStyle = "#4a5568";
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(14, 76 + i * 17, 140 + ((i * 37) % 80), 5);
      ctx.fillRect(14, 84 + i * 17, 70 + ((i * 23) % 50), 3);
    }
  });
}
function laptopMap() {
  return canvasMap(200, 124, (ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#e8eef8";
    ctx.fillRect(0, 0, w, 16);
    ctx.fillStyle = "#333";
    sans(ctx, 9, "bold");
    ctx.fillText("Print jobs", 8, 11);
    sans(ctx, 8.5);
    const rows = [
      ["Bio lab report — Enzymes", "2 pp", "11:01 AM"],
      ["APUSH notes wk 14", "1 p", "Mon 9:12"],
    ];
    rows.forEach(([a, b, c], i) => {
      const y = 34 + i * 18;
      ctx.fillStyle = "#222";
      ctx.fillText(a, 8, y);
      ctx.fillStyle = "#666";
      ctx.fillText(b, 128, y);
      ctx.fillText(c, 152, y);
      ctx.fillStyle = "#e2e2e2";
      ctx.fillRect(8, y + 6, w - 16, 1);
    });
    ctx.fillStyle = "#1a73e8";
    ctx.fillRect(8, 96, 56, 16);
    ctx.fillStyle = "#fff";
    ctx.fillText("Close", 22, 107);
  });
}
function papersMap() {
  return canvasMap(85, 110, (ctx, w, h) => {
    ctx.fillStyle = "#f7f7f3";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#555";
    for (let i = 0; i < 12; i++) ctx.fillRect(10, 14 + i * 7, 50 + ((i * 29) % 20), 2);
    // Theo's sticky note on top.
    ctx.fillStyle = "#9fe0f2";
    ctx.fillRect(38, 58, 40, 40);
    ctx.fillStyle = "#123";
    hand(ctx, 6);
    ["Ms V —", "not mine?", "— Theo"].forEach((t, i) => ctx.fillText(t, 42, 70 + i * 9));
  });
}

// The staff office's two monitors, once woken: the Claude desktop app in
// the middle of a session on the left, a code editor on the right. Drawn
// in millimetres of the 580 x 322 screen.
const serif = (ctx, size, weight = "") => (ctx.font = weight + " " + size + "px Georgia, 'Times New Roman', serif");
function round(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) ((ctx.fillStyle = fill), ctx.fill());
  if (stroke) ((ctx.strokeStyle = stroke), (ctx.lineWidth = 0.8), ctx.stroke());
}
// Claude's mark: a small orange burst of rounded rays.
function burst(ctx, x, y, r, colour = "#d97757") {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = colour;
  ctx.lineCap = "round";
  ctx.lineWidth = r * 0.28;
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6 + 0.13;
    const len = r * (k % 2 ? 0.78 : 1);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.18, Math.sin(a) * r * 0.18);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
}
// The Claude desktop app in its dark theme, mid-session, as on the
// teacher's centre monitor.
function claudeMap() {
  return canvasMap(580, 322, (ctx, w, h) => {
    ctx.fillStyle = "#262624";
    ctx.fillRect(0, 0, w, h);
    // Window bar.
    ctx.fillStyle = "#1f1e1d";
    ctx.fillRect(0, 0, w, 14);
    ["#ec6a5e", "#f4bf4f", "#61c554"].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(9 + i * 9, 7, 2.6, 0, 7);
      ctx.fill();
    });
    // Sidebar: new chat, project, recents.
    ctx.fillStyle = "#1f1e1d";
    ctx.fillRect(0, 14, 118, h - 14);
    ctx.fillStyle = "#3a3935";
    ctx.fillRect(118, 14, 0.6, h - 14);
    burst(ctx, 14, 26, 5.5);
    ctx.fillStyle = "#ece9e1";
    serif(ctx, 11);
    ctx.fillText("Claude", 23, 30);
    round(ctx, 7, 39, 104, 15, 4, "#3a3935");
    ctx.fillStyle = "#d97757";
    sans(ctx, 9, "bold");
    ctx.fillText("+", 13, 50);
    ctx.fillStyle = "#d6d3ca";
    sans(ctx, 7.2, "500");
    ctx.fillText("New chat", 22, 49.5);
    sans(ctx, 6.2, "600");
    ctx.fillStyle = "#8f8c84";
    ctx.fillText("Projects", 9, 68);
    ctx.fillText("Recents", 9, 118);
    sans(ctx, 6.8);
    ["Escape rooms", "Tech Tips", "PD planning"].forEach((t, i) => {
      ctx.fillStyle = "#d6d3ca";
      ctx.fillText(t, 13, 80 + i * 11);
    });
    const recents = ["Media center office", "Ghost print job story", "Afterlight polish", "Chromebook cart labels", "Sub plans, Friday", "Grant: makerspace", "Tech Tip: tab groups"];
    recents.forEach((t, i) => {
      if (!i) round(ctx, 6, 123, 106, 12, 3, "#363531");
      ctx.fillStyle = i ? "#b9b6ad" : "#ece9e1";
      ctx.fillText(t, 11, 131 + i * 12);
    });
    round(ctx, 7, h - 22, 104, 16, 4, null, "#3e3d39");
    ctx.beginPath();
    ctx.arc(16, h - 14, 4.5, 0, 7);
    ctx.fillStyle = "#3b6ea8";
    ctx.fill();
    ctx.fillStyle = "#fff";
    sans(ctx, 5.2, "bold");
    ctx.fillText("PI", 13.6, h - 12.2);
    ctx.fillStyle = "#d6d3ca";
    sans(ctx, 6.6);
    ctx.fillText("Media center", 25, h - 11.7);

    // The conversation.
    const left = 150,
      right = w - 30,
      text = right - left;
    ctx.fillStyle = "#d6d3ca";
    sans(ctx, 7.2, "500");
    ctx.fillText("Media center office", left - 14, 27);
    ctx.fillStyle = "#8f8c84";
    sans(ctx, 6.4);
    ctx.fillText("Escape rooms", right - 40, 27);
    // The teacher's message, in a bubble on the right.
    sans(ctx, 7.6);
    const ask = wrap(ctx, "Make sure most things are interactive, like pull out drawers, the cabinets above the desk open upwards, and when the computer is clicked the screen should turn on.", 230);
    const bw = 250,
      bh = 8 + ask.length * 10.5;
    round(ctx, right - bw, 38, bw, bh, 7, "#141413");
    ctx.fillStyle = "#ece9e1";
    ask.forEach((t, i) => ctx.fillText(t, right - bw + 10, 50 + i * 10.5));
    let y = 48 + bh;
    // Claude's answer, in a serif, no bubble.
    serif(ctx, 8.4);
    ctx.fillStyle = "#ece9e1";
    const answer = "I’ll make the drawers slide out, have the hutch doors lift up and back like real flipper doors, and wake the monitors when they’re clicked. First the drawers: the pedestals need open carcasses so there’s room for them to move.";
    for (const t of wrap(ctx, answer, text)) {
      ctx.fillText(t, left, y);
      y += 11.5;
    }
    y += 4;
    // Two finished tool steps and one running.
    const steps = [
      ["done", "Edited", "art/media_center/office.py", "+86 −14"],
      ["done", "Edited", "assets/js/media/view.js", "+21 −2"],
      ["run", "Running", "node verify_media.cjs", ""],
    ];
    round(ctx, left, y, text, 12 * steps.length + 8, 5, "#30302e", "#3a3935");
    steps.forEach(([state, verb, file, diff], i) => {
      const yy = y + 12 + i * 12;
      ctx.fillStyle = state === "done" ? "#5a8f4e" : "#d97757";
      sans(ctx, 7, "bold");
      ctx.fillText(state === "done" ? "✓" : "●", left + 8, yy);
      ctx.fillStyle = "#d6d3ca";
      sans(ctx, 7, "600");
      ctx.fillText(verb, left + 18, yy);
      const vw = ctx.measureText(verb).width;
      ctx.fillStyle = "#a9a69d";
      ctx.font = "6.6px ui-monospace, Menlo, Consolas, monospace";
      ctx.fillText(file, left + 22 + vw, yy);
      if (diff) {
        ctx.fillStyle = "#5a8f4e";
        ctx.fillText(diff, right - 40, yy);
      }
    });
    y += 12 * steps.length + 20;
    serif(ctx, 8.4);
    ctx.fillStyle = "#ece9e1";
    for (const t of wrap(ctx, "The drawers are in. Now the screens: they start dark and", text)) {
      ctx.fillText(t, left, y);
      y += 11.5;
    }
    burst(ctx, left + 5, y + 2, 4.5);
    ctx.fillStyle = "#8f8c84";
    sans(ctx, 6.8, "italic");
    ctx.fillText("Thinking…", left + 14, y + 4.5);

    // The reply box.
    const by = h - 52;
    round(ctx, left - 8, by, text + 16, 40, 9, "#30302e", "#46453f");
    ctx.fillStyle = "#8a877f";
    sans(ctx, 7.6);
    ctx.fillText("Reply to Claude…", left + 2, by + 14);
    ctx.fillStyle = "#a3a097";
    sans(ctx, 9);
    ctx.fillText("+", left + 1, by + 32);
    sans(ctx, 6.6);
    ctx.fillText("Opus 5.5  ⌄", right - 62, by + 31);
    round(ctx, right - 13, by + 23, 14, 12, 4, "#d97757");
    ctx.fillStyle = "#fff";
    ctx.fillRect(right - 7, by + 26, 2, 7);
    ctx.fillText("^", right - 8.6, by + 31);
  }, 2);
}
// The game itself in a browser, as on the teacher's right-hand monitor:
// a tab strip, the address bar and a frame of the media center.
function browserMap() {
  let tex;
  const chrome = (ctx, w, h) => {
    ctx.fillStyle = "#202124";
    ctx.fillRect(0, 0, w, h);
    // Tabs.
    ctx.fillStyle = "#35363a";
    round(ctx, 8, 3, 112, 13, 4, "#35363a");
    ctx.fillStyle = "#e8eaed";
    sans(ctx, 6.4);
    ctx.fillText("The Ghost Print Job", 22, 12);
    ctx.fillStyle = "#d97757";
    ctx.fillRect(13, 6.5, 6, 6);
    ctx.fillStyle = "#9aa0a6";
    ctx.fillText("Escape rooms · builder", 132, 12);
    ctx.fillText("+", 232, 12);
    // Address bar.
    ctx.fillStyle = "#35363a";
    ctx.fillRect(0, 16, w, 16);
    round(ctx, 46, 19, w - 92, 11, 5.5, "#202124");
    ctx.fillStyle = "#bdc1c6";
    sans(ctx, 6.2);
    ctx.fillText("ops-pivers.github.io/escape_rooms/media.html", 58, 27);
    ctx.fillStyle = "#9aa0a6";
    sans(ctx, 8);
    ctx.fillText("‹  ›  ⟳", 8, 28);
    ctx.fillText("⋮", w - 14, 28);
  };
  tex = canvasMap(580, 322, (ctx, w, h) => {
    chrome(ctx, w, h);
    ctx.fillStyle = "#dfe6ee";
    ctx.fillRect(0, 32, w, h - 32);
    const img = new Image();
    img.onload = () => {
      const ctx2 = tex.image.getContext("2d");
      ctx2.save();
      ctx2.scale(2, 2);
      ctx2.drawImage(img, 0, 32, w, h - 32);
      ctx2.restore();
      tex.needsUpdate = true;
    };
    img.src = asset("assets/media/office-game.webp");
  }, 2);
  return tex;
}
export function props(scene, parts, pivots) {
  // Everything here but the window view sits on the offices, the desk or
  // the copier, which were modelled a quarter turn from the floor plan
  // (art/media_center/shared.py): place them in that frame and turn it.
  const group = new T.Group();
  group.rotation.y = Math.PI / 2;
  scene.add(group);
  group.updateMatrixWorld();

  // --- The winter fields through the classroom's north windows --------
  const loader = new T.TextureLoader();
  const view = loader.load(asset("assets/media/west.webp"));
  view.colorSpace = T.SRGBColorSpace;
  const pane = named(new T.Mesh(new T.PlaneGeometry(9, 2.85), new T.MeshBasicMaterial({ map: view, toneMapped: false })), "window");
  pane.position.set(11.4, 1.6, -9.6);
  scene.add(pane);
  // The same fields through the east windows behind the booths
  // (art/media_center/shell.py EAST_WIN), seen from the other side.
  const eastView = view.clone();
  eastView.repeat.set(-0.8, 1);
  eastView.offset.set(0.9, 0);
  eastView.wrapS = T.RepeatWrapping;
  const east = named(new T.Mesh(new T.PlaneGeometry(8.2, 2.85), new T.MeshBasicMaterial({ map: eastView, toneMapped: false })), "window");
  east.position.set(14.99, 1.6, 2.675);
  east.rotation.y = -Math.PI / 2;
  scene.add(east);

  // --- Ms. Varga's sticky note on the counter --------------------------
  const note = named(sheet(0.1, 0.1, stickyMap(), "up"), "note");
  note.position.copy(at(3.45, -0.85, 1.102));
  note.rotation.z = 0.12;
  group.add(note);

  // The study rooms and offices stand W.EAST east in the plan (+z in this
  // turned group), the walk-in office a further W.MOVE along x
  // (art/media_center/shared.py).
  const column = new T.Group();
  column.position.set(0, 0, W.EAST);
  group.add(column);
  const mine = new T.Group();
  mine.position.set(W.MOVE, 0, W.EAST);
  group.add(mine);
  group.updateMatrixWorld(true);

  // --- Study Room A: the slip on the door, the keypad, Theo's things ---
  const slip = named(new T.Mesh(new T.PlaneGeometry(0.17, 0.12), new T.MeshStandardMaterial({ map: slipMap(), roughness: 0.8 })), "door-a");
  slip.position.copy(at(-9.52, 6.0035, 1.48));
  column.add(slip);
  slip.updateMatrixWorld();
  pivots.doorA.attach(slip);
  const keypadBody = named(new T.Mesh(new T.BoxGeometry(0.075, 0.12, 0.022), standard("#26282b", 0.3, 0.4)), "keypad");
  keypadBody.position.copy(at(-8.81, 5.989, 1.22));
  column.add(keypadBody);
  const keys = canvasMap(75, 120, (ctx, w, h) => {
    ctx.fillStyle = "#2b2d31";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#d9dde2";
    sans(ctx, 11, "bold");
    "123456789*0#".split("").forEach((ch, i) => {
      const x = 10 + (i % 3) * 21,
        y = 30 + Math.floor(i / 3) * 21;
      ctx.fillStyle = "#4a4e55";
      ctx.fillRect(x, y, 16, 16);
      ctx.fillStyle = "#e8ebef";
      ctx.fillText(ch, x + 4.5, y + 12);
    });
  });
  const keypadFace = named(new T.Mesh(new T.PlaneGeometry(0.07, 0.112), new T.MeshStandardMaterial({ map: keys, roughness: 0.5 })), "keypad");
  keypadFace.position.copy(at(-8.81, 5.977, 1.22));
  column.add(keypadFace);
  const ledMat = new T.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false });
  const led = new T.Mesh(new T.CircleGeometry(0.0055, 12), ledMat);
  led.position.copy(at(-8.81, 5.976, 1.263));
  led.raycast = () => {};
  column.add(led);

  // Theo's Chromebook screen and his papers.
  const laptop = frame(column, -10.235, 7.45, 0.74, 0.2);
  const lid = new T.Group();
  lid.position.copy(at(0, 0.11, 0.016));
  lid.rotation.x = -0.3;
  laptop.add(lid);
  const screen = named(sheet(0.29, 0.18, laptopMap(), "front", true), "laptop");
  screen.position.copy(at(0, -0.0052, 0.11));
  lid.add(screen);
  const papers = named(sheet(0.17, 0.22, papersMap(), "up"), "theo-papers");
  papers.position.copy(at(-9.71, 7.42, 0.7425));
  papers.rotation.z = -0.25;
  column.add(papers);

  // --- The copier's screen ---------------------------------------------
  const copier = frame(group, 0.78, -1.62, 0, 0);
  const panel = new T.Group();
  // On top of the copier's white paper tower (circulation.py copier()).
  panel.position.copy(at(0.404, -0.19, 1.0));
  panel.rotation.x = 0.55;
  copier.add(panel);
  const copierMat = new T.MeshBasicMaterial({ map: copierMap(false), toneMapped: false });
  const copierScreen = named(new T.Mesh(new T.PlaneGeometry(0.25, 0.15), copierMat), "copier");
  copierScreen.rotation.x = -Math.PI / 2;
  copierScreen.position.set(0, 0.0145, -0.005);
  panel.add(copierScreen);

  // --- The circulation computer's screen --------------------------------
  const monitor = named(new T.Mesh(new T.PlaneGeometry(0.52, 0.3), new T.MeshBasicMaterial({ map: catalogMap(), toneMapped: false })), "computer");
  monitor.position.copy(at(4.0262, 1.0, 1.161));
  monitor.rotation.y = Math.PI / 2;
  group.add(monitor);

  // --- The tag on the cart's lock --------------------------------------
  const tag = named(new T.Mesh(new T.PlaneGeometry(0.07, 0.046), new T.MeshStandardMaterial({ map: tagMap(), roughness: 0.8, side: T.DoubleSide })), "cart-lock");
  tag.position.copy(at(5.48, -4.29, 0.52));
  tag.rotation.set(0, Math.PI, 0.08);
  group.add(tag);

  // --- The staff office's monitors, lit once someone wakes them --------
  // The arm stands at the back of the run (art/media_center/office.py
  // desk_things, ARM_Y), each screen 0.31 m to its side and turned in
  // 0.2 rad: Claude on the left, the game in a browser on the right.
  const arm = frame(mine, 7.54, 7.85, 0.74, -Math.PI / 2);
  const screens = [claudeMap(), browserMap()].map((map, i) => {
    const side = i ? 1 : -1;
    const holder = new T.Group();
    holder.position.copy(at(side * 0.31, -0.3, 0.37));
    holder.rotation.y = -side * 0.2;
    arm.add(holder);
    const lit = named(sheet(0.584, 0.32, map, "front", true), "office-monitors");
    lit.position.copy(at(0, -0.0062, 0.006));
    lit.visible = false;
    holder.add(lit);
    return lit;
  });

  // --- The jigsaw on the puzzle table ----------------------------------
  // The baked set has the board and a low-resolution print of the picture
  // (art/media_center/furniture.py); the face you see is drawn here at full
  // resolution, with its cut lines and this game's four holes, cut the same
  // as the game's close-up (jigsaw.js). The puzzle table stands at
  // HIGHTOPS[0] turned a quarter; the jigsaw 0.42 m along it, turned 0.03.
  const tableFrame = new T.Group();
  tableFrame.position.set(-2.14, 0, 0.1);
  tableFrame.rotation.y = Math.PI / 2;
  scene.add(tableFrame);
  const puzzleFrame = new T.Group();
  puzzleFrame.position.set(0.42, 0.98, -0.02);
  puzzleFrame.rotation.y = 0.03;
  tableFrame.add(puzzleFrame);
  const faceMap = loader.load(asset(J.FACE));
  faceMap.colorSpace = T.SRGBColorSpace;
  faceMap.anisotropy = 8;
  // Lifted to the baked light on the table top round it.
  const faceMat = new T.MeshBasicMaterial({ map: faceMap, color: new T.Color().setScalar(2.2) });
  const face = named(new T.Mesh(new T.PlaneGeometry(J.BIG.w, J.BIG.h), faceMat), "puzzle-table");
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.0024;
  puzzleFrame.add(face);
  // Piece units (y down from the top left) to the jigsaw's own metres.
  const sx = J.BIG.w / J.BIG.cols,
    sy = J.BIG.h / J.BIG.rows;
  const metres = ([x, y]) => [-J.BIG.w / 2 + x * sx, J.BIG.h / 2 - y * sy];
  function flat(points, mat, y, uv) {
    const shape = new T.Shape(points.map((p) => new T.Vector2(...metres(p))));
    const geometry = new T.ShapeGeometry(shape);
    if (uv) {
      const pos = geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) geometry.attributes.uv.setXY(i, (pos.getX(i) + J.BIG.w / 2) / J.BIG.w, (pos.getY(i) + J.BIG.h / 2) / J.BIG.h);
    }
    const mesh = named(new T.Mesh(geometry, mat), "puzzle-table");
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    return mesh;
  }
  function ring(points, mat, y) {
    const flatPts = [];
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length];
      const [ax, ay] = metres(p),
        [bx, by] = metres(q);
      flatPts.push(ax, 0, -ay, bx, 0, -by);
    });
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(flatPts, 3));
    const lines = new T.LineSegments(geometry, mat);
    lines.position.y = y;
    lines.raycast = () => {};
    return lines;
  }
  const seamMat = new T.LineBasicMaterial({ color: 0x15181f, transparent: true, opacity: 0.3 });
  const rimMat = new T.LineBasicMaterial({ color: 0x24262b, transparent: true, opacity: 0.85 });
  const holeMat = new T.MeshBasicMaterial({ color: new T.Color("rgb(188, 185, 178)") });
  let cutFor = null;
  let holes = [],
    fills = [];
  function cutPuzzle(c) {
    cutFor = c.seed;
    for (const o of [...puzzleFrame.children]) if (o !== face) puzzleFrame.remove(o);
    const cuts = J.bigCut(c);
    const pieces = [];
    for (let row = 0; row < J.BIG.rows; row++) for (let col = 0; col < J.BIG.cols; col++) pieces.push(J.piecePoints(cuts, col, row, 3));
    // Every piece's outline: shared edges are drawn twice, evenly.
    const all = [];
    pieces.forEach((pts) =>
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length];
        const [ax, ay] = metres(p),
          [bx, by] = metres(q);
        all.push(ax, 0, -ay, bx, 0, -by);
      }),
    );
    const lineGeometry = new T.BufferGeometry();
    lineGeometry.setAttribute("position", new T.Float32BufferAttribute(all, 3));
    const seams = new T.LineSegments(lineGeometry, seamMat);
    seams.raycast = () => {};
    seams.position.y = 0.0026;
    puzzleFrame.add(seams);
    holes = [];
    fills = [];
    J.GAP_COLS.forEach((gcol, g) => {
      const pts = J.piecePoints(cuts, J.CORNER_COL + gcol, J.GAP_ROW, 5);
      const hole = new T.Group();
      hole.add(flat(pts, holeMat, 0.0027), ring(pts, rimMat, 0.0028));
      const fill = new T.Group();
      fill.add(flat(pts, faceMat, 0.0029, true), ring(pts, seamMat, 0.003));
      fill.visible = false;
      puzzleFrame.add(hole, fill);
      holes.push(hole);
      fills.push(fill);
    });
  }

  let released = null;
  function update(s, pose) {
    if (s.seed !== undefined && s.seed !== cutFor) cutPuzzle(makeCase(s.seed));
    fills.forEach((fill, g) => {
      fill.visible = !!s.placed?.includes(g);
      holes[g].visible = !fill.visible;
    });
    for (const lit of screens) lit.visible = !!s.office?.screen;
    led.material.color.set(s.studyOpen ? 0x33ff66 : 0xff3a2a);
    papers.visible = !s.items.includes("page2");
    tag.visible = !s.cartOpen;
    if (released !== s.released) {
      released = s.released;
      copierMat.map.dispose();
      copierMat.map = copierMap(released);
      copierMat.needsUpdate = true;
    }
  }
  return { update };
}
