// Live props for the museum: the case glass, the object tags (on the tray,
// in the map drawer, in your hand or hung on the timeline), the treaty
// plates laid on the map, and the constitution in its case. The baked set
// comes from art/second_copy; these sit on top of it in plain Three.js.
//
// Positions are worked out in Blender's frame (x east, y north, z up) and
// turned into Three's (x, z, -y) by `at`, so they can be checked against
// art/second_copy/furnish.py and art/kit/props/museum.py.
import * as T from "../../vendor/three.module.min.js";
import { canvasMap, seeded } from "../kit/craft.js";
import { BAYS, TAGS, PLATES } from "./case.js";

const at = (x, y, z) => new T.Vector3(x, z, -y);

// The constitution's opening (the 1857 text), set in a copperplate script
// in iron-gall ink on a sheet of its paper, as an open spread. Type, not a
// facsimile: a scan of the handwritten copy needs the historical society's
// permission (art/second_copy/IMAGES.md).
const HAND = "ConstitutionHand";
const NOTE_HAND = "NoteHand";
// The note taped to the case glass, as story.js gives it, in blue pen.
const NOTE = ["Rotation day!", "Republican copy (white) back", "to storage. Democratic copy (blue)", "goes in for the anniversary.", "Cart is by the hall doors.", "Load through the drawer at the back.", "\u2014 R.H."];
function caseNote(ctx, w, h) {
  const random = seeded(7);
  ctx.fillStyle = ctx.strokeStyle = "rgba(28, 38, 92, 0.92)";
  ctx.lineWidth = 0.6;
  ctx.textBaseline = "alphabetic";
  NOTE.forEach((line, i) => {
    ctx.save();
    ctx.translate(i === NOTE.length - 1 ? w - 150 : 26 + random() * 4, 52 + i * 39 + (random() - 0.5) * 3);
    ctx.rotate(-0.012 + (random() - 0.5) * 0.012);
    ctx.font = `${i ? 25 : 30}px "${NOTE_HAND}", cursive`;
    ctx.strokeText(line, 0, 0);
    ctx.fillText(line, 0, 0);
    ctx.restore();
  });
}
// Written straight through, running from the left leaf onto the right.
const CONSTITUTION = [
  ["title", "Constitution"],
  ["sub", "of the State of Minnesota."],
  ["label", "Preamble."],
  ["body", "We, the people of the State of Minnesota, grateful to God for our civil and religious liberty, and desiring to perpetuate its blessings and secure the same to ourselves and our posterity, do ordain and establish this Constitution."],
  ["label", "Article 1."],
  ["sub", "Bill of Rights."],
  ["body", "Sec. 1. Government is instituted for the security, benefit and protection of the people, in whom all political power is inherent, together with the right to alter, modify or reform such government, whenever the public good may require it."],
  ["body", "Sec. 2. No member of this State shall be disfranchised, or deprived of any of the rights or privileges secured to any citizen thereof, unless by the law of the land, or the judgment of his peers. There shall be neither slavery nor involuntary servitude in the State otherwise than in the punishment of crime whereof the party shall have been duly convicted."],
  ["body", "Sec. 3. The liberty of the press shall forever remain inviolate, and all persons may freely speak, write and publish their sentiments on all subjects, being responsible for the abuse of such right."],
  ["body", "Sec. 4. The right of trial by jury shall remain inviolate, and shall extend to all cases at law without regard to the amount in controversy."],
];
function constitutionPage(ctx, cw, ch, paper, sheet) {
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, cw, ch);
  // The sheet lies across the case, so lay the hand out along its long side
  // (canvas down is the visitor's right).
  ctx.transform(0, 1, -1, 0, cw, 0);
  const w = ch, h = cw;
  const random = seeded(1857);
  // The blank paper (art/second_copy/IMAGES.md, prompts 5 and 6), fold and all.
  if (sheet) ctx.drawImage(sheet, 0, 0, w, h);
  else {
    // Without it, the fold between the two leaves as a hairline.
    ctx.strokeStyle = "rgba(60, 50, 40, 0.28)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(w / 2, 6);
    ctx.lineTo(w / 2, h - 6);
    ctx.stroke();
  }
  const font = (px) => `${px}px "${HAND}", cursive`;
  // Both leaves share their margins; the staff note is taped to the glass
  // past the sheet's edge (art/second_copy/furnish.py, "case-note").
  // The near edge looms larger from the rope line, so its margin is smaller.
  const top = 60, bottom = h - 24, width = w / 2 - 62;
  let c = 0, y = top;
  const left = () => c * (w / 2) + 34;
  const mid = () => left() + width / 2;
  // Iron-gall ink, dark brown, a little heavier or lighter line to line.
  const ink = () => `rgba(${24 + 10 * random()}, ${15 + 6 * random()}, ${9 + 4 * random()}, ${0.94 + 0.06 * random()})`;
  // Turn to the right leaf when this one is full (or would leave a heading
  // alone at its foot).
  const room = (need) => {
    if (y + need <= bottom) return c < 2;
    c += 1;
    y = top - 10;
    return c < 2;
  };
  // One written line: a hair off level, as a pen leaves it.
  const write = (text, x, size, align) => {
    ctx.save();
    ctx.translate(x, y + (random() - 0.5) * 1.2);
    ctx.rotate((random() - 0.5) * 0.008);
    ctx.font = font(size);
    ctx.textAlign = align;
    ctx.fillStyle = ctx.strokeStyle = ink();
    // A broad nib: thicken the font's hairlines so they survive at a distance.
    ctx.lineWidth = size * 0.1;
    ctx.lineJoin = "round";
    ctx.strokeText(text, 0, 0);
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };
  for (const [kind, text] of CONSTITUTION) {
    if (kind === "title") {
      if (!room(0)) break;
      write(text, mid(), 36, "center");
      y += 32;
    } else if (kind === "sub") {
      if (!room(0)) break;
      write(text, mid(), 17, "center");
      y += 28;
    } else if (kind === "label") {
      if (!room(50)) break;
      write(text, mid(), 19, "center");
      y += 24;
    } else {
      ctx.font = font(16.5);
      const lines = [];
      let line = "";
      for (const word of text.split(" ")) {
        const next = line ? `${line} ${word}` : word;
        if (ctx.measureText(next).width > width - (lines.length ? 0 : 18) && line) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      lines.push(line);
      lines.forEach((l, k) => {
        if (!room(0)) return;
        write(l, left() + (k ? 0 : 18), 16.5, "left");
        y += 25;
      });
      y += 6;
    }
  }
}
// A Blender-style frame: at (x, y, z), turned rz about the vertical, then
// tilted rx about its own x axis. Children use Three axes in that frame
// (Three +Z is Blender -y, the front).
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
const named = (mesh, name) => ((mesh.name = name), mesh);

// Measurements mirrored from art/second_copy/shared.py and furnish.py.
const ROT = [0, 31.2];
const APOTHEM = 6.4 * Math.cos(Math.PI / 12);
const BAY = { z: 1.2, h: 1.5, off: 0.68 };
const TIMELINE = [
  [8, -1],
  [8, 1],
  [7, -1],
  [7, 1],
  [5, -1],
  [5, 1],
  [4, -1],
  [4, 1],
];
const CASE = [-10.0, 4.0];
const CASE_SIZE = { w: 1.32, d: 0.86, h: 0.82, tilt: 0.26 };
const MAP = [-7.6, 1.75];
const MODEL = [-7.6, 6.5];
const TRAY = [-0.3, ROT[1] + 0.7, 0.466 + 0.014];

// Where a tag hangs on bay i (Blender), and the bay's facing.
export function hookOf(i) {
  const [k, side] = TIMELINE[i];
  const a = -Math.PI / 2 + (k * Math.PI) / 6;
  const yaw = a - Math.PI / 2;
  const cx = ROT[0] + APOTHEM * Math.cos(a) * (1 - 0.004 / 6),
    cy = ROT[1] + APOTHEM * Math.sin(a) * (1 - 0.004 / 6);
  const u = side * BAY.off,
    v = -0.072;
  return { x: cx + u * Math.cos(yaw) - v * Math.sin(yaw), y: cy + u * Math.sin(yaw) + v * Math.cos(yaw), z: BAY.z + BAY.h * 0.62 + 0.02, yaw };
}

// ---- Glass ------------------------------------------------------------------
// One reflection probe serves the whole building, taken in the bright
// rotunda. `gain` scales what a pane shows of it, `tint` colours it toward
// the pane's own room: low and warm red in Gallery III, so cream walls and
// dark doorways from elsewhere don't print on its glass.
function glassMaterial(uniforms, gain = 1, tint = [1, 1, 1]) {
  return new T.ShaderMaterial({
    uniforms: { reflection: uniforms.roomReflection, gain: { value: gain }, tint: { value: new T.Vector3(...tint) } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 world;
      varying vec3 axis;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        axis=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      uniform samplerCube reflection;
      uniform float gain;
      uniform vec3 tint;
      varying vec3 world;
      varying vec3 axis;
      void main(){
        vec3 v=normalize(cameraPosition-world);
        vec3 n=normalize(axis);
        if(dot(n,v)<0.)n=-n;
        vec3 r=reflect(-v,n);
        float grazing=1.-clamp(dot(n,v),0.,1.);
        float fresnel=.04+.9*pow(grazing,4.);
        // Five taps: a soft reflection, as worn old glass gives.
        vec3 q=vec3(-r.x,r.y,r.z),a=normalize(cross(q,vec3(0.,1.,.01))),b=cross(q,a);
        vec3 c=(textureCube(reflection,q).rgb*2.
          +textureCube(reflection,normalize(q+a*.12)).rgb+textureCube(reflection,normalize(q-a*.12)).rgb
          +textureCube(reflection,normalize(q+b*.12)).rgb+textureCube(reflection,normalize(q-b*.12)).rgb)/6.*1.4*gain*tint;
        // The oculus and the clerestory: a soft white sheen from above.
        float sky=pow(max(0.,r.y),6.)*.35*gain;
        gl_FragColor=vec4(c+sky,clamp(.05+fresnel*.8+sky*.4,0.,.9));
      }`,
  });
}
function pane(parent, w, h, material, name) {
  return named(new T.Mesh(new T.PlaneGeometry(w, h), material), name);
}
// The bronze-framed hood of museum.vitrine(w, d, h, hood).
function vitrineGlass(parent, x, y, rz, w, d, h, hood, material, name) {
  const top = frame(parent, x, y, h + hood - 0.004, rz);
  const lid = pane(top, w - 0.04, d - 0.04, material, name);
  lid.rotation.x = -Math.PI / 2;
  top.add(lid);
  for (const sy of [-1, 1]) {
    const f = frame(parent, x, y, 0, rz);
    const p = pane(f, w - 0.04, hood - 0.03, material, name);
    p.position.set(0, h + hood / 2, -sy * (d / 2 - 0.016));
    f.add(p);
  }
  for (const sx of [-1, 1]) {
    const f = frame(parent, x, y, 0, rz);
    const p = pane(f, d - 0.04, hood - 0.03, material, name);
    p.rotation.y = Math.PI / 2;
    p.position.set(sx * (w / 2 - 0.016), h + hood / 2, 0);
    f.add(p);
  }
}

// ---- Type on card ------------------------------------------------------------
// The tags are plain buff card with their words set in type.
function tagMap(c, id) {
  const t = TAGS[id];
  return canvasMap(160, 160, (ctx, w, h) => {
    ctx.fillStyle = "#d9c49a";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "#a88d5f";
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.beginPath();
    ctx.arc(w / 2, 16, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#2b2118";
    ctx.textAlign = "center";
    ctx.font = "600 11px Georgia, 'Times New Roman', serif";
    ctx.fillText("GALLERY " + t.gallery, w / 2, 40);
    ctx.font = "13px Georgia, 'Times New Roman', serif";
    const words = t.event.split(" ");
    let line = "",
      y = 62;
    for (const word of words) {
      const next = line ? line + " " + word : word;
      if (ctx.measureText(next).width > w - 24) {
        ctx.fillText(line, w / 2, y);
        y += 16;
        line = word;
      } else line = next;
    }
    ctx.fillText(line, w / 2, y);
    ctx.fillStyle = "#8c2418";
    ctx.font = "700 18px system-ui, 'Segoe UI', sans-serif";
    ctx.fillText("No. " + c.number[id], w / 2, h - 18);
  });
}

export function props(scene, parts, uniforms) {
  const root = new T.Group();
  scene.add(root);
  const glass = glassMaterial(uniforms);
  const galleryGlass = glassMaterial(uniforms, 0.35, [1, 0.62, 0.55]);
  // The document case's tilted deck.
  const { w, d, h, tilt } = CASE_SIZE;
  const rise = d * 0.9 * Math.sin(tilt);
  const deck = frame(root, CASE[0], CASE[1], h + 0.02 + rise / 2, Math.PI / 2, tilt);
  const lid = pane(deck, w - 0.1, d * 0.9 - 0.06, galleryGlass, "case");
  lid.rotation.x = -Math.PI / 2;
  lid.position.y = 0.044;
  deck.add(lid);
  // The constitution, once loaded: a sheet of its paper colour with the
  // opening set in type (the 1857 heading, preamble and Article I, Sec. 1),
  // until a facsimile of the handwritten copy is approved for display.
  // Stronger than the cart's folders: the case light is low and warm.
  const tints = { blue: "#a9c2de", white: "#f1e8d2" };
  const papers = {};
  for (const [name, paper] of Object.entries(tints))
    papers[name] = new T.MeshStandardMaterial({ color: paper, roughness: 0.9 });
  // The blank paper each copy is written on, where it has arrived.
  const sheets = { blue: "../../second_copy/paper_blue.jpg", white: "../../second_copy/paper_white.jpg" };
  const picture = (file) =>
    new Promise((done) => {
      if (!file) return done(null);
      const img = new Image();
      img.onload = () => done(img);
      img.onerror = () => done(null);
      img.src = new URL(file, import.meta.url).href;
    });
  // Write the pages once the hand has loaded (until then, plain paper).
  const hand = new FontFace(HAND, `url(${new URL("../../second_copy/fonts/PetitFormalScript-Regular.ttf", import.meta.url)})`);
  Promise.all([hand.load(), picture(sheets.blue), picture(sheets.white)])
    .then(([face, ...found]) => {
      document.fonts.add(face);
      const paperOf = { blue: found[0], white: found[1] };
      for (const [name, paper] of Object.entries(tints)) {
        papers[name].map = canvasMap(420, 560, (ctx, w, h) => constitutionPage(ctx, w, h, paper, paperOf[name]), 3);
        // The case light is low and warm: cool the blue copy's paper a
        // touch in the material, so it still reads blue beside the white.
        papers[name].color.set(paperOf[name] && name === "blue" ? 0xd4e0f2 : 0xffffff);
        papers[name].needsUpdate = true;
      }
    })
    .catch(() => {});
  const page = named(new T.Mesh(new T.PlaneGeometry(0.42, 0.56), papers.blue), "case");
  page.rotation.x = -Math.PI / 2;
  page.rotation.z = Math.PI / 2;
  page.position.y = -0.013;
  page.visible = false;
  deck.add(page);
  // The staff note taped to the glass: its words in pen over the baked
  // paper (art/second_copy/furnish.py, "case-note").
  const noteInk = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const note = named(new T.Mesh(new T.PlaneGeometry(0.146, 0.106), noteInk), "case");
  note.rotation.x = -Math.PI / 2;
  note.position.set(0.38, 0.0445 + 0.0027, 0.12);
  deck.add(note);
  const pen = new FontFace(NOTE_HAND, `url(${new URL("../../archive/fonts/la-belle-aurore.woff2", import.meta.url)})`);
  pen
    .load()
    .then((face) => {
      document.fonts.add(face);
      noteInk.map = canvasMap(438, 318, caseNote, 3);
      noteInk.opacity = 1;
      noteInk.needsUpdate = true;
    })
    .catch(() => {});
  vitrineGlass(root, MODEL[0], MODEL[1], 0, 1.6, 0.8, 0.9, 0.38, galleryGlass, "convention-model");
  vitrineGlass(root, 0, 12.0, Math.PI / 2, 1.8, 0.85, 0.9, 0.38, glass, "hall-case");

  // The tags: one mesh each, moved between the tray, the drawer, the
  // player's hands and the timeline.
  const tagGeo = new T.PlaneGeometry(0.16, 0.16);
  const tags = {};
  let built = null;
  function makeTags(c) {
    if (built === c.seed) return;
    built = c.seed;
    for (const id of Object.keys(tags)) {
      tags[id].removeFromParent();
      tags[id].material.map.dispose();
      tags[id].material.dispose();
    }
    for (const id of Object.keys(TAGS)) {
      const m = new T.Mesh(tagGeo, new T.MeshStandardMaterial({ map: tagMap(c, id), roughness: 0.92, side: T.DoubleSide }));
      m.name = "tag-" + id;
      tags[id] = m;
    }
  }
  const trayFrame = frame(root, TRAY[0], TRAY[1], TRAY[2]);
  // The g3 tag lies in the map drawer and slides out with it.
  const drawer = parts["map-drawer"];
  const drawerFrame = new T.Group();
  drawerFrame.position.copy(at(MAP[0], MAP[1] + 0.29, 0.706));
  drawer.add(drawerFrame);
  const hooks = TIMELINE.map((_, i) => {
    const p = hookOf(i);
    const g = frame(root, p.x, p.y, p.z, p.yaw);
    return g;
  });

  // Treaty plates laid on the map, in the order they went down. The baked
  // plate leaves the rack; a live one, frosted and labelled in type, lies
  // on the map bed (art/kit/props/museum.py map_table, plate).
  const mapBed = frame(root, MAP[0], MAP[1], 0.86 - 0.026, Math.PI);
  const frost = new T.MeshStandardMaterial({ color: 0xe9f1ef, roughness: 0.35, transparent: true, opacity: 0.45, depthWrite: false });
  const laid = {};
  for (const y of PLATES) {
    const label = canvasMap(256, 32, (ctx, w, h) => {
      ctx.fillStyle = "#7b6a4c";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#1b140e";
      ctx.textAlign = "center";
      ctx.font = "700 18px Georgia, 'Times New Roman', serif";
      ctx.fillText("TREATY OF " + y, w / 2, 22);
    });
    const g = new T.Group();
    const glassPlate = named(new T.Mesh(new T.BoxGeometry(0.5, 0.008, 0.34), frost), "map-table");
    const band = named(new T.Mesh(new T.PlaneGeometry(0.5, 0.0625), new T.MeshStandardMaterial({ map: label, roughness: 0.6 })), "map-table");
    band.rotation.x = -Math.PI / 2;
    band.position.set(0, 0.0045, 0.17 - 0.032);
    g.add(glassPlate, band);
    g.visible = false;
    mapBed.add(g);
    laid[y] = g;
  }

  function update(s, c) {
    makeTags(c);
    const hung = new Set(Object.values(s.hung));
    for (const [id, m] of Object.entries(tags)) {
      m.visible = false;
      const bay = Object.keys(s.hung).find((k) => s.hung[k] === id);
      if (bay !== undefined) {
        hooks[bay].add(m);
        // Hung on the timeline the tag reads from the middle of the room.
        m.position.set(0, -0.12, 0);
        m.rotation.set(0, 0, 0.03 * (Number(bay) % 2 ? 1 : -1));
        m.scale.setScalar(1.5);
        m.visible = true;
      } else if (s.held.includes(id) || hung.has(id)) {
        // In your hands: not drawn.
      } else if (id === "g3") {
        if (s.mapOpen) {
          drawerFrame.add(m);
          m.position.set(0.05, 0, 0);
          // Upright to someone at the drawer, on the table's north side.
          m.rotation.set(-Math.PI / 2, 0, Math.PI + 0.2);
          m.scale.setScalar(1);
          m.visible = true;
        }
      } else if (!s.seen.includes("tray")) {
        const k = ["g1", "g2", "g4", "g5", "g6"].indexOf(id);
        trayFrame.add(m);
        m.position.set(-0.22 + k * 0.11, 0.002 + k * 0.0004, (k % 2) * 0.05 - 0.02);
        m.rotation.set(-Math.PI / 2, 0, (k - 2) * 0.12);
        m.scale.setScalar(1);
        m.visible = true;
      }
    }
    // Plates: laid ones leave the rack and lie on the map, a little
    // fanned so every label shows.
    PLATES.forEach((y) => {
      const k = s.plates.indexOf(y);
      if (parts["plate-" + y]) parts["plate-" + y].visible = k < 0;
      laid[y].visible = k >= 0;
      if (k >= 0) {
        // Three then two, side by side, so no plate hides another's label.
        const [px, pz] = [[-0.6, -0.2], [0, -0.2], [0.6, -0.2], [-0.3, 0.22], [0.3, 0.22]][k];
        laid[y].position.set(px, 0.006, pz);
        laid[y].rotation.y = 0;
      }
    });
    // The folders: on the cart, in your hands or in the case.
    for (const f of ["blue", "white"]) {
      const part = parts["folder-" + f];
      if (part) part.visible = s.carrying !== f && s.loaded !== f;
    }
    page.visible = !!s.loaded;
    if (s.loaded) page.material = papers[s.loaded];
  }
  return { update, hookOf };
}
