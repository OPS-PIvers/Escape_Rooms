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
import { THEO, PIN } from "./case.js";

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

export function props(scene, parts, pivots) {
  const group = new T.Group();
  scene.add(group);

  // --- The view west through the long window --------------------------
  const loader = new T.TextureLoader();
  const view = loader.load(asset("assets/media/west.webp"));
  view.colorSpace = T.SRGBColorSpace;
  const pane = named(new T.Mesh(new T.PlaneGeometry(9, 2.85), new T.MeshBasicMaterial({ map: view, toneMapped: false })), "window");
  pane.position.set(-9.6, 1.6, 1.2);
  pane.rotation.y = Math.PI / 2;
  group.add(pane);
  // The same winter fields from the classroom wing's windows (east wall).
  const east = named(new T.Mesh(new T.PlaneGeometry(9, 2.85), new T.MeshBasicMaterial({ map: view, toneMapped: false })), "window");
  east.position.set(17.0, 1.6, -0.5);
  east.rotation.y = -Math.PI / 2;
  group.add(east);

  // --- Ms. Varga's sticky note on the counter --------------------------
  const note = named(sheet(0.1, 0.1, stickyMap(), "up"), "note");
  note.position.copy(at(2.6, -0.85, 1.102));
  note.rotation.z = 0.12;
  group.add(note);

  // --- Study Room A: the slip on the door, the keypad, Theo's things ---
  const slip = named(new T.Mesh(new T.PlaneGeometry(0.17, 0.12), new T.MeshStandardMaterial({ map: slipMap(), roughness: 0.8 })), "door-a");
  slip.position.copy(at(-0.42, 6.0035, 1.48));
  group.add(slip);
  pivots.doorA.attach(slip);
  const keypadBody = named(new T.Mesh(new T.BoxGeometry(0.075, 0.12, 0.022), standard("#26282b", 0.3, 0.4)), "keypad");
  keypadBody.position.copy(at(0.29, 5.989, 1.22));
  group.add(keypadBody);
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
  keypadFace.position.copy(at(0.29, 5.977, 1.22));
  group.add(keypadFace);
  const ledMat = new T.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false });
  const led = new T.Mesh(new T.CircleGeometry(0.0055, 12), ledMat);
  led.position.copy(at(0.29, 5.976, 1.263));
  led.raycast = () => {};
  group.add(led);

  // Theo's Chromebook screen and his papers.
  const laptop = frame(group, -1.775, 7.45, 0.74, 0.2);
  const lid = new T.Group();
  lid.position.copy(at(0, 0.11, 0.016));
  lid.rotation.x = -0.3;
  laptop.add(lid);
  const screen = named(sheet(0.29, 0.18, laptopMap(), "front", true), "laptop");
  screen.position.copy(at(0, -0.0052, 0.11));
  lid.add(screen);
  const papers = named(sheet(0.17, 0.22, papersMap(), "up"), "theo-papers");
  papers.position.copy(at(-1.25, 7.42, 0.7425));
  papers.rotation.z = -0.25;
  group.add(papers);

  // --- The copier's screen ---------------------------------------------
  const copier = frame(group, 2.3, -3.0, 0, -Math.PI / 2);
  const panel = new T.Group();
  panel.position.copy(at(0.2, -0.34, 0.86));
  panel.rotation.x = 0.7;
  copier.add(panel);
  const copierMat = new T.MeshBasicMaterial({ map: copierMap(false), toneMapped: false });
  const copierScreen = named(new T.Mesh(new T.PlaneGeometry(0.22, 0.13), copierMat), "copier");
  copierScreen.rotation.x = -Math.PI / 2;
  copierScreen.position.y = 0.0112;
  panel.add(copierScreen);

  // --- The circulation computer's screen --------------------------------
  const monitor = named(new T.Mesh(new T.PlaneGeometry(0.52, 0.3), new T.MeshBasicMaterial({ map: catalogMap(), toneMapped: false })), "computer");
  monitor.position.copy(at(3.198, 1.0, 1.161));
  monitor.rotation.y = Math.PI / 2;
  group.add(monitor);

  // --- The tag on the cart's lock --------------------------------------
  const tag = named(new T.Mesh(new T.PlaneGeometry(0.07, 0.046), new T.MeshStandardMaterial({ map: tagMap(), roughness: 0.8, side: T.DoubleSide })), "cart-lock");
  tag.position.copy(at(8.26, -1.32, 0.52));
  tag.rotation.set(0, -Math.PI / 2, 0.08);
  group.add(tag);

  let released = null;
  function update(s, pose) {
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
