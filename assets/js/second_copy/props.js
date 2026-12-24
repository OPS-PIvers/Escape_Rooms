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
import { asset } from "../archiveModel.js";
import { BAYS, TAGS, PLATES, CHANNELS, TRAY as TRAY_TAGS } from "./case.js";

const at = (x, y, z) => new T.Vector3(x, z, -y);

// The constitution's opening (the 1857 text), set in a copperplate script
// (Pinyon Script, SIL OFL) in iron-gall ink on a sheet of its paper, as an open spread. Type, not a
// facsimile: a scan of the handwritten copy needs the historical society's
// permission (art/second_copy/IMAGES.md).
const HAND = "ConstitutionHand";
const HAND_S = "ConstitutionCapitalS";
const NOTE_HAND = "NoteHand";
// The sticky note on the case glass, as story.js gives it, in blue pen.
const NOTE = ["Rotation day!", "Republican copy (white) back", "to storage. Democratic copy (blue)", "goes in for the anniversary.", "Cart is by the hall doors.", "Load through the drawer at the back.", "\u2014 R.H."];
function caseNote(ctx, w, h) {
  const random = seeded(7);
  // A canary sticky note (flat colour; the room's light does the rest).
  ctx.fillStyle = "#f3e48a";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = ctx.strokeStyle = "rgba(28, 58, 165, 0.95)";
  ctx.lineWidth = 0.5;
  ctx.textBaseline = "alphabetic";
  NOTE.forEach((line, i) => {
    ctx.save();
    ctx.translate(i === NOTE.length - 1 ? w - 96 : 16 + random() * 4, 34 + i * 28.5 + (random() - 0.5) * 2.5);
    ctx.rotate(-0.014 + (random() - 0.5) * 0.012);
    ctx.font = `${i ? 19 : 23}px "${NOTE_HAND}", cursive`;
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
  ["body", "Sec. 5. Excessive bail shall not be required, nor shall excessive fines be imposed, nor shall cruel or unusual punishments be inflicted."],
  ["body", "Sec. 6. In all criminal prosecutions the accused shall enjoy the right to a speedy and public trial by an impartial jury of the county or district wherein the crime shall have been committed, which county or district shall have been previously ascertained by law, and to be informed of the nature and cause of the accusation, to be confronted with the witnesses against him, to have compulsory process for obtaining witnesses in his favor, and to have the assistance of counsel in his defence."],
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
  // Both leaves share their margins.
  // The near edge looms larger from the rope line, so its margin is smaller.
  // Units are millimetres of paper: a clerk's hand, x-height about 3 mm.
  const top = 50, bottom = h - 30, width = w / 2 - 54, body = 13, lead = 17.5;
  let c = 0, y = top;
  const left = () => c * (w / 2) + 28;
  const mid = () => left() + width / 2;
  // Turn to the right leaf when this one is full (or would leave a heading
  // alone at its foot).
  const room = (need) => {
    if (y + need <= bottom) return c < 2;
    c += 1;
    y = top + 6;
    return c < 2;
  };
  // The pen: dipped, it writes dark and a little wide, and the ink spreads
  // a hair into the paper; over the next words it runs drier and browner.
  // The pen: dipped, it writes darkest; over the next dozen or so words it
  // runs drier and browner. The ink is shaded along each word, so it fades
  // through the words rather than stepping between them.
  let load = 1, words = 14;
  const colourAt = (l) => {
    const mix = (wet, dry) => Math.round(dry + (wet - dry) * l);
    // Iron-gall brown, dark and warm enough that a thin stroke seen from
    // the rope line still reads brown over the blue paper, not grey.
    return `rgba(${mix(66, 112)}, ${mix(22, 48)}, ${mix(0, 2)}, ${(0.95 + 0.05 * l).toFixed(3)})`;
  };
  const advance = () => {
    if (--words <= 0) {
      // A fresh dip comes back gently: the first stroke takes the excess.
      load = Math.min(1, load + 0.55 + 0.15 * random());
      words = 12 + Math.floor(random() * 10);
    } else load *= 0.95 + 0.02 * random();
  };
  // The hand's own drift: a slow wander of the baseline along each line.
  let drift = 0;
  const wander = () => (drift = 0.8 * drift + (random() - 0.5) * 0.9);
  // One written line, word by word: each word a hair different in slant
  // and width, the line a hair off level.
  const write = (text, x, size, align) => {
    ctx.font = font(size);
    const parts = text.split(" ");
    const space = ctx.measureText(" ").width;
    const widths = parts.map((p) => ctx.measureText(p).width);
    const total = widths.reduce((a, b) => a + b, 0) + space * (parts.length - 1);
    let at = align === "center" ? x - total / 2 : x;
    ctx.save();
    ctx.translate(0, y + (random() - 0.5) * 0.8);
    ctx.rotate((random() - 0.5) * 0.009);
    ctx.textAlign = "left";
    drift = 0;
    parts.forEach((word, k) => {
      const from = load;
      advance();
      const fill = ctx.createLinearGradient(at, 0, at + widths[k], 0);
      fill.addColorStop(0, colourAt(from));
      fill.addColorStop(1, colourAt(load));
      const squeeze = 0.97 + 0.06 * random();
      ctx.save();
      ctx.translate(at, wander());
      ctx.transform(squeeze, 0, (random() - 0.5) * 0.07, 1, 0, 0);
      ctx.fillStyle = ctx.strokeStyle = fill;
      // A fresh dip writes heavier; the weight thins as the pen runs dry.
      // Even the driest strokes keep enough weight to survive the distance.
      ctx.lineWidth = size * (0.024 + 0.016 * from);
      ctx.lineJoin = "round";
      // Wet ink spreads a hair into the paper.
      ctx.shadowColor = colourAt(from).replace(/[\d.]+\)$/, `${(0.18 * from).toFixed(3)})`);
      ctx.shadowBlur = 1.2;
      // Pinyon's capital S reads as an F at this size: take that one
      // letter from the plainer formal hand.
      if (word[0] === "S") {
        ctx.font = `${size * 0.95}px "${HAND_S}", cursive`;
        ctx.strokeText("S", 0, 0);
        ctx.fillText("S", 0, 0);
        const sw = ctx.measureText("S").width;
        ctx.font = font(size);
        ctx.strokeText(word.slice(1), sw * 0.92, 0);
        ctx.fillText(word.slice(1), sw * 0.92, 0);
      } else {
        ctx.strokeText(word, 0, 0);
        ctx.fillText(word, 0, 0);
      }
      ctx.restore();
      at += widths[k] * squeeze + space * (0.85 + 0.35 * random());
    });
    ctx.restore();
  };
  for (const [kind, text] of CONSTITUTION) {
    if (kind === "title") {
      if (!room(0)) break;
      write(text, mid(), 34, "center");
      y += 26;
    } else if (kind === "sub") {
      if (!room(0)) break;
      write(text, mid(), 17, "center");
      y += 25;
    } else if (kind === "label") {
      if (!room(40)) break;
      write(text, mid(), 18, "center");
      y += 20;
    } else {
      ctx.font = font(body);
      const lines = [];
      let line = "";
      for (const word of text.split(" ")) {
        const next = line ? `${line} ${word}` : word;
        if (ctx.measureText(next).width > width - (lines.length ? 0 : 16) && line) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      lines.push(line);
      lines.forEach((l, k) => {
        if (!room(0)) return;
        write(l, left() + (k ? 0 : 16), body, "left");
        y += lead;
      });
      y += 3;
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
// Gallery I (shared.py RELIEF, G1_DIORAMA; furnish.py RELIEF_TABLE).
const RELIEF = [-8.6, 20.0];
const RELIEF_TABLE = { w: 1.86, d: 1.96, h: 0.86, drawerX: -0.3 };
const DIORAMA = { x0: -10.9, x1: -7.3, sill: 1.02, head: 2.47, wall: 23.8 };
// Gallery II (shared.py COUNTER, FORT_CASE; furnish.py STRONGBOX).
const COUNTER = [-10.2, 14.25, 0.96];
const FORT = [-8.0, 12.1];
const STRONGBOX = [-8.15, 14.25];

// The diorama's lake: a thin tinted sheet over the scene built again upside
// down beneath it (diorama.py), clearer the lower you look across it, with
// a breath of ripple in the tint.
function waterMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 at;
      void main() {
        vec4 p = modelMatrix * vec4(position, 1.0);
        at = p.xyz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `varying vec3 at;
      void main() {
        vec3 view = normalize(cameraPosition - at);
        float facing = clamp(view.y, 0.0, 1.0);
        vec2 q = at.xz;
        float ripple = sin(q.y * 190.0 + 5.0 * sin(q.x * 9.0) + 2.0 * sin(q.x * 31.0 + q.y * 17.0));
        ripple *= 0.5 + 0.5 * sin(q.x * 5.3 + q.y * 23.0 + 1.7 * sin(q.x * 2.1));
        float a = mix(0.3, 0.62, smoothstep(0.1, 0.75, facing)) + 0.055 * ripple;
        gl_FragColor = vec4(vec3(0.17, 0.33, 0.36) + 0.02 * ripple, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// The curator's card on the trading post's counter.
const LEDGER_CARD = ["The Trader\u2019s Ledger \u2014", "test before we reopen!", "Settle each open entry at the", "board\u2019s prices: beaver brought in,", "less the goods taken home.", "Balances, in order, open the box. \u2014 R.H."];
function ledgerCard(ctx, w, h) {
  const random = seeded(5);
  ctx.fillStyle = "#efe9da";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(170, 80, 80, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 30);
  ctx.lineTo(w, 30);
  ctx.stroke();
  ctx.strokeStyle = "rgba(120, 150, 190, 0.3)";
  for (let y = 54; y < h; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.fillStyle = ctx.strokeStyle = "rgba(28, 58, 165, 0.95)";
  ctx.lineWidth = 0.5;
  LEDGER_CARD.forEach((line, i) => {
    ctx.save();
    ctx.translate(12 + random() * 4, 24 + i * 24 + (random() - 0.5) * 2);
    ctx.rotate(-0.01 + (random() - 0.5) * 0.012);
    ctx.font = `${i ? 16 : 19}px "${NOTE_HAND}", cursive`;
    ctx.strokeText(line, 0, 0);
    ctx.fillText(line, 0, 0);
    ctx.restore();
  });
}

// The curator's card on the relief table's rim, in her blue pen.
const RELIEF_CARD = ["Three Waters \u2014", "test before we reopen!", "One drop to each sea,", "from the Hill of Three Waters.", "Set each dial to the sea", "that river reaches. \u2014 R.H."];
function reliefCard(ctx, w, h) {
  const random = seeded(3);
  ctx.fillStyle = "#efe9da";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(170, 80, 80, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 30);
  ctx.lineTo(w, 30);
  ctx.stroke();
  ctx.strokeStyle = "rgba(120, 150, 190, 0.3)";
  for (let y = 54; y < h; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.fillStyle = ctx.strokeStyle = "rgba(28, 58, 165, 0.95)";
  ctx.lineWidth = 0.5;
  RELIEF_CARD.forEach((line, i) => {
    ctx.save();
    ctx.translate(12 + random() * 4, 24 + i * 24 + (random() - 0.5) * 2);
    ctx.rotate(-0.01 + (random() - 0.5) * 0.012);
    ctx.font = `${i ? 17 : 19}px "${NOTE_HAND}", cursive`;
    ctx.strokeText(line, 0, 0);
    ctx.fillText(line, 0, 0);
    ctx.restore();
  });
}

// The light a drop makes running down a channel: a thin ribbon a hair over
// the model's painted river, revealed from the hill outward.
function ribbon(points, width) {
  const pos = [],
    index = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(points.length - 1, i + 1)];
    let dx = b.x - a.x,
      dz = b.z - a.z;
    const L = Math.hypot(dx, dz) || 1;
    dx /= L;
    dz /= L;
    pos.push(p.x - dz * width, p.y, p.z + dx * width, p.x + dz * width, p.y, p.z - dx * width);
    if (i) {
      const k = 2 * i;
      index.push(k - 2, k - 1, k, k - 1, k + 1, k);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  return g;
}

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
  const hand = new FontFace(HAND, `url(${new URL("../../second_copy/fonts/PinyonScript-Regular.ttf", import.meta.url)})`);
  const capitalS = new FontFace(HAND_S, `url(${new URL("../../second_copy/fonts/PetitFormalScript-Regular.ttf", import.meta.url)})`);
  Promise.all([hand.load(), capitalS.load(), picture(sheets.blue), picture(sheets.white)])
    .then(([face, sFace, ...found]) => {
      document.fonts.add(face);
      document.fonts.add(sFace);
      const paperOf = { blue: found[0], white: found[1] };
      for (const [name, paper] of Object.entries(tints)) {
        papers[name].map = canvasMap(420, 560, (ctx, w, h) => constitutionPage(ctx, w, h, paper, paperOf[name]), 4);
        // The case light is low and warm: cool the blue copy's paper a
        // touch in the material, so it still reads blue beside the white.
        papers[name].color.set(paperOf[name] && name === "blue" ? 0xdfe7f4 : 0xffffff);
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
  // The staff's sticky note on the case glass, in blue pen. Its gummed top
  // edge holds to the glass; the free edge lifts a few millimetres. It comes
  // away once a copy is in the case (update below).
  // It sits over the empty mount, where the copy is to go, in the pool of
  // the case light.
  const STICKY = [0.127, 0.076];
  const NOTE_AT = [0.06, 0.04];
  const noteGeo = new T.PlaneGeometry(STICKY[0], STICKY[1], 12, 8);
  const pos = noteGeo.attributes.position;
  const shade = [];
  for (let i = 0; i < pos.count; i++) {
    const below = Math.max(0, 0.012 - pos.getY(i));
    pos.setZ(i, 3.4 * below * below);
    // The live lights are flat, so the note carries the baked case light's
    // falloff from the mount's centre, and the lifted edge, turned from the
    // lamp, takes a little less.
    const d = Math.hypot(NOTE_AT[0] + pos.getX(i), NOTE_AT[1] - pos.getY(i));
    const s = (1 - 1.6 * d) * (1 - 9 * below);
    shade.push(s, s, s);
  }
  noteGeo.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
  noteGeo.computeVertexNormals();
  const noteInk = new T.MeshStandardMaterial({ color: 0xaba062, roughness: 0.85, side: T.DoubleSide, vertexColors: true });
  const note = named(new T.Mesh(noteGeo, noteInk), "case-note");
  note.rotation.x = -Math.PI / 2;
  note.rotation.z = 0.09;
  note.position.set(NOTE_AT[0], 0.0447, NOTE_AT[1]);
  deck.add(note);
  const pen = new FontFace(NOTE_HAND, `url(${new URL("../../archive/fonts/la-belle-aurore.woff2", import.meta.url)})`);
  pen
    .load()
    .then((face) => {
      document.fonts.add(face);
      noteInk.map = canvasMap(381, 228, caseNote, 4);
      cardInk.map = canvasMap(300, 165, reliefCard, 4);
      cardInk.needsUpdate = true;
      ledgerInk.map = canvasMap(300, 165, ledgerCard, 4);
      ledgerInk.needsUpdate = true;
      // The live lights over the case are tuned for the page under the
      // glass; the note sits on top of it and would otherwise glow.
      noteInk.color.set(0xc4c4c0);
      noteInk.needsUpdate = true;
    })
    .catch(() => {});
  vitrineGlass(root, MODEL[0], MODEL[1], 0, 1.6, 0.8, 0.9, 0.38, galleryGlass, "convention-model");
  // Gallery II: the fort model's case and the curator's card on the counter.
  vitrineGlass(root, FORT[0], FORT[1], 0, 1.6, 0.8, 0.9, 0.38, glassMaterial(uniforms, 0.35, [0.62, 0.74, 0.9]), "fort-model");
  const ledgerInk = new T.MeshStandardMaterial({ color: 0xd8d4ca, roughness: 0.9 });
  const ledgerFrame = frame(root, COUNTER[0] - 0.32, COUNTER[1] - 0.29, COUNTER[2] + 0.0008, 0.12);
  const ledgerCardMesh = named(new T.Mesh(new T.PlaneGeometry(0.14, 0.077), ledgerInk), "ledger-card");
  ledgerCardMesh.rotation.x = -Math.PI / 2;
  ledgerFrame.add(ledgerCardMesh);
  // The g2 tag lies on the felt floor of the strongbox.
  const boxFrame = frame(root, STRONGBOX[0], STRONGBOX[1], 0.034, 0.1);
  // Gallery I: the diorama's glass, the curator's card and the light trace.
  const pineGlass = glassMaterial(uniforms, 0.3, [0.7, 0.85, 0.7]);
  const dioramaPane = pane(root, DIORAMA.x1 - DIORAMA.x0, DIORAMA.head - DIORAMA.sill, pineGlass, "diorama");
  dioramaPane.position.copy(at((DIORAMA.x0 + DIORAMA.x1) / 2, DIORAMA.wall + 0.06, (DIORAMA.sill + DIORAMA.head) / 2));
  const lake = named(new T.Mesh(new T.PlaneGeometry(DIORAMA.x1 - DIORAMA.x0, 1.1), waterMaterial()), "diorama");
  lake.rotation.x = -Math.PI / 2;
  lake.position.copy(at((DIORAMA.x0 + DIORAMA.x1) / 2, DIORAMA.wall + 0.34 + 0.55, DIORAMA.sill));
  root.add(lake);
  // The tools case's glass front (museum.wall_case: 1.4 × 2.2, 0.42 deep).
  // Brighter than the diorama's glass, so the case reads as glazed.
  const caseGlass = glassMaterial(uniforms, 0.85, [0.92, 1, 0.96]);
  const toolsPane = pane(root, 1.24, 1.8, caseGlass, "tools-case");
  toolsPane.position.copy(at(-5.85, DIORAMA.wall - 0.42 + 0.016, 1.12));
  root.add(dioramaPane, toolsPane);
  const cardInk = new T.MeshStandardMaterial({ color: 0xd8d4ca, roughness: 0.9 });
  const cardFrame = frame(root, RELIEF[0] + RELIEF_TABLE.w / 2 - 0.062, RELIEF[1] - 0.72, RELIEF_TABLE.h + 0.0008, Math.PI / 2 + 0.06);
  const card = named(new T.Mesh(new T.PlaneGeometry(0.1, 0.075), cardInk), "relief-card");
  card.rotation.x = -Math.PI / 2;
  cardFrame.add(card);
  const trace = { lines: {}, heads: {}, shown: undefined, t: 2, right: {} };
  // A strong blue core in a soft halo: it has to read over the pale
  // plaster and the painted rivers from a step back.
  const glow = new T.MeshBasicMaterial({ color: 0x1a8cff, transparent: true, opacity: 0.95, depthWrite: false, side: T.DoubleSide });
  const haloGlow = new T.MeshBasicMaterial({ color: 0x7fd2ff, transparent: true, opacity: 0.45, depthWrite: false, side: T.DoubleSide });
  fetch(asset("assets/second_copy/relief.json"))
    .then((r) => r.json())
    .then((data) => {
      for (const k of CHANNELS) {
        const pts = data.channels[k].map(([x, y, z]) => at(x, y, z));
        const m = new T.Mesh(ribbon(pts, 0.0042), glow.clone());
        m.name = "relief-table";
        m.renderOrder = 3;
        m.visible = false;
        root.add(m);
        const halo = new T.Mesh(ribbon(pts.map((p) => p.clone().setY(p.y - 0.0004)), 0.012), haloGlow.clone());
        halo.name = "relief-table";
        halo.renderOrder = 2;
        halo.visible = false;
        root.add(halo);
        trace.lines[k] = { mesh: m, halo, n: pts.length };
        const head = new T.Mesh(new T.SphereGeometry(0.008, 12, 8), haloGlow.clone());
        head.visible = false;
        root.add(head);
        trace.heads[k] = { mesh: head, pts };
      }
    })
    .catch(() => {});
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
  drawer?.add(drawerFrame);
  // The g1 tag lies in the relief table's drawer, which slides out south.
  const reliefDrawer = parts["relief-drawer"];
  const reliefFrame = new T.Group();
  reliefFrame.position.copy(at(RELIEF[0] + RELIEF_TABLE.drawerX, RELIEF[1] - RELIEF_TABLE.d / 2 + 0.26, RELIEF_TABLE.h - 0.19 + 0.0125));
  reliefDrawer?.add(reliefFrame);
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
      } else if (id === "g1") {
        if (s.reliefOpen) {
          reliefFrame.add(m);
          m.position.set(0.04, 0, 0);
          // Upright to someone at the drawer, south of the table.
          m.rotation.set(-Math.PI / 2, 0, -0.15);
          m.scale.setScalar(1);
          m.visible = true;
        }
      } else if (id === "g3") {
        if (s.mapOpen) {
          drawerFrame.add(m);
          m.position.set(0.05, 0, 0);
          // Upright to someone at the drawer, on the table's north side.
          m.rotation.set(-Math.PI / 2, 0, Math.PI + 0.2);
          m.scale.setScalar(1);
          m.visible = true;
        }
      } else if (id === "g2") {
        if (s.boxOpen) {
          boxFrame.add(m);
          m.position.set(0, 0, 0);
          // Upright to someone in front of the box (south).
          m.rotation.set(-Math.PI / 2, 0, 0);
          m.scale.setScalar(1);
          m.visible = true;
        }
      } else if (!s.seen.includes("tray")) {
        const k = TRAY_TAGS.indexOf(id);
        trayFrame.add(m);
        m.position.set(-0.17 + k * 0.11, 0.002 + k * 0.0004, (k % 2) * 0.05 - 0.02);
        m.rotation.set(-Math.PI / 2, 0, (k - 1.5) * 0.12);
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
    note.visible = !s.loaded;
    if (s.loaded) page.material = papers[s.loaded];
    traceFrame(s, 0);
  }
  // The drop's light: grows from the hill down all three channels over
  // 2.6 s, holds, then fades where a dial is wrong. A pour already made when
  // the game loads shows at once.
  function traceFrame(s, dt) {
    if (!trace.lines.north) return false;
    const n = s.pour?.n;
    if (n !== trace.shown) {
      trace.t = trace.shown === undefined ? 2 : 0;
      trace.shown = n;
    }
    const right = s.reliefOpen ? { north: true, south: true, east: true } : s.pour?.right || {};
    const was = trace.t;
    if (trace.t < 2) trace.t = Math.min(2, trace.t + dt / 2.6);
    const grow = Math.min(1, trace.t);
    const fade = Math.max(0, Math.min(1, (trace.t - 1.4) / 0.6));
    for (const k of CHANNELS) {
      const { mesh, halo, n: count } = trace.lines[k];
      const on = !!(s.pour || s.reliefOpen);
      const level = right[k] ? 1 : 1 - fade;
      for (const [part, alpha] of [[mesh, 0.95], [halo, 0.45]]) {
        part.visible = on && level > 0.01;
        part.geometry.setDrawRange(0, 6 * Math.max(1, Math.floor(grow * (count - 1))));
        part.material.opacity = alpha * level;
      }
      const head = trace.heads[k];
      const i = Math.min(head.pts.length - 1, Math.floor(grow * (head.pts.length - 1)));
      head.mesh.position.copy(head.pts[i]);
      head.mesh.visible = on && trace.t < 1.4;
    }
    return trace.t !== was;
  }
  return { update, hookOf, animate: traceFrame };
}
