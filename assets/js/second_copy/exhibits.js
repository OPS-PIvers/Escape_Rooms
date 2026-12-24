// The live pieces of the puzzles: the treaty plates in their rack and on
// the map, the trader's open accounts, Gallery IV's cards, the railroad
// map's pins and lamps, the program log, the radio and the television, the
// folders' slips, and the damp wheel tracks in the hall. Placed against
// the baked set in Blender's frame (rig.js).
import * as T from "../../vendor/three.module.min.js";
import { canvasMap, seeded } from "../kit/craft.js";
import { asset } from "../archiveModel.js";
import { PLATES, CAUSES, TOWNS, LETTERS, LINES, SETTLED } from "./case.js";
import { plateText, plateTint, causeText, programText, slipText, STATIONS } from "./story.js";
import { at, card, frame, glassMaterial, named, vitrineGlass, wrapped } from "./rig.js";
import { feet } from "./walk.js";

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "system-ui, 'Segoe UI', Arial, sans-serif";
const LEDGER_HAND = "LedgerHand";
const HALF = Math.PI / 2;

// Measurements mirrored from art/second_copy/furnish.py, gallery4.py,
// gallery5.py, gallery6.py and art/kit/props/exhibits.py.
const RACK = { x: -9.85, y: 1.05, d: 0.5, slots: 5, foot: 0.13, lean: 0.07 };
const TABLE = { x: -7.6, y: 1.75, z: 0.86 - 0.026 };
const SHEET = { x: -0.4555, w: 0.939, h: 1.11 };
const ORDER = { x: 0.475, h: 1.05 };
const LEDGER = { x: -10.2 + 0.15, y: 14.25 - 0.12, z: 0.96, rz: 0.04, w: 0.64, d: 0.44, rules: 18 };
const CAUSE = { x: 12.6, y: 23.8 - 2.35, z: 1.72, w: 3.9, h: 1.12, slots: 8 };
const RAIL = { x: 12.6, y: 12.0, z: 2.05, w: 1.24, h: 1.864 };
const LOG = { x: 12.6, y: 4.0, z: 1.94, w: 2.3, h: 1.2, rows: 6 };
const RADIO = { x: 10.35, y: 7.475, front: 0.18, dial: 0.79 };
const TV = { x: 10.95, y: 0.52 };
const CART = { x: 0.4, y: 41.4 };

// ---- Glass plates ---------------------------------------------------------------
// One sheet of glass with a treaty's land laid into it in colour. Built
// standing (x right, y up, facing +z) about its centre.
function makePlate(year, rings) {
  const { w, h } = SHEET,
    t = 0.005;
  const g = new T.Group();
  const add = (geometry, material, z = 0, order = 0) => {
    const m = named(new T.Mesh(geometry, material), "plate-" + year);
    m.position.z = z;
    m.renderOrder = order;
    g.add(m);
    return m;
  };
  add(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ color: 0xdcece4, roughness: 0.25, transparent: true, opacity: 0.1, depthWrite: false, side: T.DoubleSide }), t / 2);
  // The cut edges: old glass is green end on.
  const edge = new T.MeshStandardMaterial({ color: 0x6f9a86, roughness: 0.3, transparent: true, opacity: 0.8 });
  for (const s of [-1, 1]) {
    add(new T.BoxGeometry(w, 0.004, t), edge).position.y = (s * h) / 2;
    add(new T.BoxGeometry(0.004, h, t), edge).position.x = (s * w) / 2;
  }
  const tint = new T.Color(plateTint[year]);
  const fill = new T.MeshStandardMaterial({ color: tint, roughness: 0.5, transparent: true, opacity: 0.62, depthWrite: false, side: T.DoubleSide });
  const line = new T.MeshStandardMaterial({ color: tint.clone().multiplyScalar(0.42), roughness: 0.6, side: T.DoubleSide });
  for (const ring of rings) {
    const pts = ring.map(([x, y]) => new T.Vector2((x - 0.5) * w, (0.5 - y) * h));
    add(new T.ShapeGeometry(new T.Shape(pts)), fill, t / 2 + 0.0004, 1);
    add(outline(pts, 0.0026), line, t / 2 + 0.0007, 2);
  }
  // Its name, on a card held above the glass by a brass clip. The rack
  // staggers these like file tabs, so all five can be read at once.
  const label = new T.Group();
  const face = card(0.172, 0.092, 1500, (ctx, cw, ch) => {
    ctx.fillStyle = "#f0e6cc";
    ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = plateTint[year];
    ctx.fillRect(0, 0, cw, 14);
    ctx.fillStyle = "#2a2018";
    ctx.textAlign = "center";
    ctx.font = `700 33px ${SERIF}`;
    const lines = wrapped(ctx, plateText[year].name, cw - 12);
    lines.forEach((l, i) => ctx.fillText(l, cw / 2, ch / 2 + 18 + (i - (lines.length - 1) / 2) * 38));
  }, { glow: 0.35 });
  face.position.set(0, 0.052, 0.0032);
  const metal = new T.MeshStandardMaterial({ color: 0xb08d4a, roughness: 0.42, metalness: 0.75 });
  const back = new T.Mesh(new T.BoxGeometry(0.176, 0.096, 0.0022), new T.MeshStandardMaterial({ color: 0xcfc4a8, roughness: 0.9 }));
  back.position.set(0, 0.052, 0.0018);
  const clip = new T.Mesh(new T.BoxGeometry(0.052, 0.02, 0.013), metal);
  clip.position.set(0, -0.001, 0);
  label.add(back, face, clip);
  label.position.set(0, h / 2, 0);
  g.add(label);
  const meshes = [];
  g.traverse((m) => m.isMesh && meshes.push(named(m, "plate-" + year)));
  return { group: g, label, meshes };
}
// A flat line of even width along a closed ring.
function outline(pts, width) {
  const n = pts.length,
    pos = [],
    index = [];
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n],
      b = pts[(i + 1) % n],
      p = pts[i];
    const d = new T.Vector2(b.x - a.x, b.y - a.y).normalize();
    pos.push(p.x - d.y * width, p.y + d.x * width, 0, p.x + d.y * width, p.y - d.x * width, 0);
    const j = 2 * i,
      k = 2 * ((i + 1) % n);
    index.push(j, j + 1, k, j + 1, k + 1, k);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  g.setIndex(index);
  return g;
}

// ---- The ledger -------------------------------------------------------------------
// One page of the trader's accounts, written on its ruled lines in
// iron-gall ink (the paper and the rules are baked). `rows` are
// { date, text, balance }.
function ledgerPage(rows, seed) {
  const page = { w: LEDGER.w / 2 - 0.004, h: LEDGER.d };
  const step = (page.h - 0.06) / LEDGER.rules;
  const scale = 2000;
  return canvasMap(
    page.w * scale,
    page.h * scale,
    (ctx, w) => {
      const random = seeded(seed);
      const px = step * scale;
      const left = 0.034 * scale,
        money = w - 0.0425 * scale;
      const size = px * 0.72;
      ctx.font = `${size}px "${LEDGER_HAND}", cursive`;
      ctx.lineWidth = size * 0.022;
      let line = 0;
      // Sits on the rule below, as a hand does.
      const y = () => (0.045 + (line + 1) * step) * scale - px * 0.1;
      const write = (text, x, align) => {
        const ink = 0.86 + random() * 0.14;
        ctx.fillStyle = ctx.strokeStyle = `rgba(66, 30, 8, ${ink.toFixed(2)})`;
        ctx.textAlign = align;
        ctx.save();
        ctx.translate(x + (random() - 0.5) * 3, y() + (random() - 0.5) * 2);
        ctx.rotate((random() - 0.5) * 0.008);
        ctx.strokeText(text, 0, 0);
        ctx.fillText(text, 0, 0);
        ctx.restore();
      };
      rows.forEach((r, k) => {
        if (k) line += 1;
        write(r.date, left, "left");
        line += 1;
        for (const words of wrapped(ctx, r.text, w - left - 0.061 * scale)) {
          write(words, left, "left");
          line += 1;
        }
        write("Balance", w - 0.066 * scale, "right");
        if (r.balance !== undefined) write(String(r.balance), money, "center");
        line += 1;
      });
    },
    1,
  );
}

// ---- Cards --------------------------------------------------------------------------
function causeCard(id) {
  const { title, quote, who } = causeText[id];
  return card(
    0.376,
    0.6,
    1000,
    (ctx, w, h) => {
      ctx.fillStyle = "#efe5cd";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#8d7a58";
      ctx.lineWidth = 3;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.fillStyle = "#2a2018";
      ctx.textAlign = "center";
      ctx.font = `700 47px ${SERIF}`;
      let y = 78;
      for (const line of wrapped(ctx, title, w - 50)) {
        ctx.fillText(line, w / 2, y);
        y += 50;
      }
      ctx.fillStyle = "#8a3b24";
      ctx.fillRect(w / 2 - 42, y - 22, 84, 4);
      y += 30;
      ctx.fillStyle = "#2a2018";
      let size = 48,
        lines;
      do {
        ctx.font = `italic ${size}px ${SERIF}`;
        lines = wrapped(ctx, quote, w - 54);
      } while (lines.length * size * 1.24 > h - y - 82 && size-- > 24);
      // A short quotation sits in the middle of what's left, not at the top.
      y += Math.max(0, (h - y - 82 - lines.length * size * 1.24) * 0.42);
      for (const line of lines) {
        ctx.fillText(line, w / 2, y);
        y += size * 1.24;
      }
      ctx.font = `600 27px ${SERIF}`;
      ctx.fillStyle = "#5c4a35";
      ctx.fillText(who, w / 2, h - 36, w - 44);
    },
    { glow: 0.42 },
  );
}
const strip = (w, h, text, { bg = "#f0e6cc", bar, size = 0.52, ...material } = {}) =>
  card(
    w,
    h,
    1000,
    (ctx, cw, ch) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cw, ch);
      if (bar) {
        ctx.fillStyle = bar;
        ctx.fillRect(0, 0, 18, ch);
      }
      ctx.fillStyle = "#2a2018";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `600 ${ch * size}px ${SERIF}`;
      ctx.fillText(text, cw / 2 + (bar ? 9 : 0), ch * 0.53, cw - 44);
    },
    material,
  );

// ---- The hall's wheel tracks -----------------------------------------------------------
// From the wet floor by the fire doors, up the hall and round to the
// storage door (Blender x, y).
const ROUTE = [[0.55, 1.75], [0.75, 2.7], [1.25, 4.2], [1.62, 6.2], [1.68, 9.0], [1.72, 12.5], [1.66, 16.0], [1.4, 19.5], [0.8, 22.4], [0.55, 24.3], [0.75, 26.6], [1.5, 28.8], [2.05, 31.0], [1.75, 33.4], [0.75, 35.4], [0.12, 36.6], [0.0, 37.3]];
function wheelTracks() {
  const curve = new T.CatmullRomCurve3(ROUTE.map(([x, y]) => at(x, y, 0.004)));
  const n = 520;
  const pos = [],
    info = [],
    index = [];
  const across = [-1, -0.45, 0.45, 1];
  const long = curve.getLength();
  for (const side of [-0.235, 0.235]) {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const p = curve.getPointAt(u),
        d = curve.getTangentAt(u);
      const nx = -d.z,
        nz = d.x;
      across.forEach((a, k) => {
        const o = side + a * 0.019;
        pos.push(p.x + nx * o, 0.004, p.z + nz * o);
        info.push(u * long + (side > 0 ? 3.7 : 0), (k === 0 || k === 3 ? 0 : 1) * Math.min(1, (u * long) / 0.7, ((1 - u) * long) / 0.7));
        if (i && k) {
          const c = base + i * 4 + k;
          index.push(c - 5, c - 4, c - 1, c - 4, c, c - 1);
        }
      });
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("info", new T.Float32BufferAttribute(info, 2));
  g.setIndex(index);
  const material = new T.ShaderMaterial({
    uniforms: { wet: { value: 1 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.MultiplyBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: `attribute vec2 info;
      varying vec2 v;
      void main(){
        v=info;
        gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);
      }`,
    fragmentShader: `uniform float wet;
      varying vec2 v;
      float hash(float n){return fract(sin(n*127.1)*43758.5);}
      float drift(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(hash(i),hash(i+1.),f);}
      void main(){
        // Wettest where the cart left the mopped floor; patchy further on,
        // where the wheels had less to leave behind.
        float d=mod(v.x,1000.);
        float run=1.-.45*smoothstep(4.,34.,d);
        float patchy=smoothstep(.2,.72,drift(d*1.3)*.5+drift(d*5.1)*.3+drift(d*17.)*.2+run*.3);
        // The rubber lifts off in places, so the track's edge frays.
        float a=smoothstep(.55*drift(d*31.+9.)*(1.-.5*run),1.,v.y)*run*patchy*wet;
        gl_FragColor=vec4(mix(vec3(1.),vec3(.76,.725,.69),a),1.);
      }`,
  });
  const m = named(new T.Mesh(g, material), "wheel-tracks");
  m.renderOrder = 1;
  return m;
}

// ---- Contact shadows --------------------------------------------------------------------
// The baked light is a few centimetres to a texel: enough for a table's
// shadow, too coarse for the dark line under a chair leg. Each foot the
// model stands on (walkmap.py) gets a soft one here, all in one mesh.
function contactShadows() {
  const pos = [],
    local = [],
    size = [],
    index = [];
  for (const [x, y, w, d, turn, round, level] of feet()) {
    const spread = Math.min(0.055, 0.022 + 0.3 * Math.min(w, d));
    const c = Math.cos(turn),
      s = Math.sin(turn);
    const base = pos.length / 3;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const u = i * (w + spread),
        v = j * (d + spread);
      const p = at(x + u * c - v * s, y + u * s + v * c, level + 0.0025);
      pos.push(p.x, p.y, p.z);
      local.push(u, v, spread);
      size.push(w, d, round ? Math.min(w, d) : Math.min(0.008, w, d));
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("local", new T.Float32BufferAttribute(local, 3));
  g.setAttribute("size", new T.Float32BufferAttribute(size, 3));
  g.setIndex(index);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.MultiplyBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: `attribute vec3 local,size;
      varying vec3 p,q;
      void main(){
        p=local;q=size;
        gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec3 p,q;
      void main(){
        // How far outside the foot's outline, its corners rounded by q.z.
        vec2 e=abs(p.xy)-q.xy+q.z;
        float out_=length(max(e,0.))+min(max(e.x,e.y),0.)-q.z;
        float a=1.-smoothstep(0.,1.,clamp(out_/p.z,0.,1.));
        gl_FragColor=vec4(mix(vec3(1.),vec3(.4,.34,.3),a*a),1.);
      }`,
  });
  const m = named(new T.Mesh(g, material), "contact-shadows");
  m.renderOrder = 1;
  m.raycast = () => {};
  return m;
}

export function exhibits(root, parts, uniforms) {
  // The cases' glass, lit by each gallery's own light.
  const dim = glassMaterial(uniforms, 0.3, [0.85, 0.92, 1]);
  const warm = glassMaterial(uniforms, 0.35, [1, 0.88, 0.7]);
  vitrineGlass(root, 9.1, 18.35, 0, 1.6, 0.8, 0.9, 0.38, dim, "kit-case");
  vitrineGlass(root, 12.02, 9.9, -HALF, 1.62, 0.78, 0.82, 0.76, warm, "mill-case");
  vitrineGlass(root, 5.22, 8.82, Math.PI, 0.78, 0.5, 0.92, 0.34, warm, "ore-case");
  vitrineGlass(root, 7.75, 4.0, -HALF, 1.7, 1.02, 0.78, 0.86, glassMaterial(uniforms, 0.35, [0.85, 1, 0.9]), "capitol-case");
  const flag = named(new T.Mesh(new T.PlaneGeometry(1.66, 1.44), dim), "flag-case");
  flag.position.z = 0.122;
  frame(root, 12.6 - 1.35, 16.2, 1.82, Math.PI).add(flag);

  // ---- Gallery III
  const rack = frame(root, RACK.x, RACK.y, 0, Math.PI);
  const bed = frame(root, TABLE.x, TABLE.y, TABLE.z, Math.PI);
  const plates = {};
  const slips = {};
  fetch(asset("assets/second_copy/cessions.json"))
    .then((r) => r.json())
    .then((d) => {
      for (const y of PLATES) plates[y] = makePlate(y, d.treaties[y].map((p) => p.ring));
      latest && placePlates(...latest);
    })
    .catch(() => {});
  for (const y of PLATES) {
    slips[y] = named(strip(0.55, 0.112, plateText[y].name, { bar: plateTint[y], size: 0.36, color: 0xd9d6d0 }), "map-table");
    slips[y].rotation.x = -HALF;
    slips[y].visible = false;
    bed.add(slips[y]);
  }
  function placePlates(s, c) {
    if (!plates[PLATES[0]]) return;
    let stacked = 0;
    for (const [i, y] of c.rack.entries()) {
      const { group, label, meshes } = plates[y];
      const row = PLATES.findIndex((r) => s.order[r] === y);
      const down = row >= 0;
      for (const m of meshes) m.name = down ? "map-table" : "plate-" + y;
      label.visible = !down;
      slips[y].visible = down;
      label.position.x = (i - 2) * 0.19;
      if (down) {
        bed.add(group);
        group.rotation.set(-HALF, 0, 0);
        group.position.set(SHEET.x, 0.006 + 0.0055 * stacked++, 0);
        slips[y].position.set(ORDER.x + 0.1, 0.0112, -(ORDER.h / 2 - 0.2 - row * 0.178));
      } else {
        rack.add(group);
        group.rotation.set(-RACK.lean, 0, 0);
        const step = (RACK.d - 0.13) / (RACK.slots - 1);
        group.position.set(0, RACK.foot + SHEET.h / 2, RACK.d / 2 - 0.075 - i * step - (SHEET.h / 2) * RACK.lean);
      }
    }
  }

  // ---- Gallery II: the accounts
  const tilt = 0.04,
    gutter = 0.016;
  const ink = {};
  for (const side of [-1, 1]) {
    const pw = LEDGER.w / 2 - 0.004;
    const book = frame(root, LEDGER.x, LEDGER.y, LEDGER.z, LEDGER.rz);
    const hinge = new T.Group();
    hinge.position.set(side * 0.004, gutter + 0.0019, 0);
    hinge.rotation.z = side * tilt;
    book.add(hinge);
    ink[side] = new T.MeshStandardMaterial({ transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, depthWrite: false });
    const page = named(new T.Mesh(new T.PlaneGeometry(pw, LEDGER.d), ink[side]), "ledger");
    page.rotation.x = -HALF;
    page.position.x = (side * pw) / 2;
    page.visible = false;
    hinge.add(page);
    ink[side].page = page;
  }
  let handReady = false,
    written = null,
    latest = null;
  new FontFace(LEDGER_HAND, `url(${asset("assets/second_copy/fonts/PetitFormalScript-Regular.ttf")})`)
    .load()
    .then((face) => {
      document.fonts.add(face);
      handReady = true;
      latest && writeLedger(...latest);
    })
    .catch(() => {});
  function writeLedger(s, c) {
    const key = c.seed + (s.boxOpen ? "+" : "");
    if (!handReady || written === key) return;
    written = key;
    const rows = [SETTLED, ...c.ledger.map((a) => ({ date: a.date, text: a.text, balance: s.boxOpen ? a.balance : undefined }))];
    for (const [side, part] of [[-1, rows.slice(0, 2)], [1, rows.slice(2)]]) {
      ink[side].map?.dispose();
      ink[side].map = ledgerPage(part, 11 + side);
      ink[side].needsUpdate = true;
      ink[side].page.visible = true;
    }
  }

  // ---- Gallery IV: the cards on the board
  const board = frame(root, CAUSE.x, CAUSE.y, CAUSE.z - 0.03, -HALF);
  const causes = {};
  for (const id of CAUSES) {
    causes[id] = named(causeCard(id), "cause-board");
    board.add(causes[id]);
  }

  // ---- Gallery V: pins, slips of paper and three lamps
  const map = frame(root, RAIL.x, RAIL.y, RAIL.z, -HALF);
  const place = (t) => [(t.x - 0.5) * RAIL.w, (0.5 - t.y) * RAIL.h];
  const brass = new T.MeshStandardMaterial({ color: 0xc79a4e, metalness: 0.75, roughness: 0.32 });
  const socketGeo = new T.TorusGeometry(0.0125, 0.0034, 12, 28);
  for (const t of Object.values(TOWNS)) {
    const [x, y] = place(t);
    const m = named(new T.Mesh(socketGeo, brass), "rail-map");
    m.position.set(x, y, 0.0275);
    map.add(m);
  }
  const pinHead = new T.SphereGeometry(0.0125, 20, 14);
  const pins = {};
  for (const n of Object.keys(LETTERS)) {
    const g = new T.Group();
    const line = LINES.findIndex((l) => l.letters.includes(Number(n)));
    const head = named(new T.Mesh(pinHead, new T.MeshStandardMaterial({ color: 0xa3281c, roughness: 0.3 })), "rail-map");
    head.position.z = 0.043;
    // A paper flag with the letter's number, big enough to read from the
    // mail drawer.
    const note = named(strip(0.088, 0.056, "No. " + n, { size: 0.62, glow: 0.45 }), "rail-map");
    note.position.set(0.054, -0.031, 0.0315);
    note.rotation.z = -0.05 + 0.03 * line;
    g.add(head, note);
    g.visible = false;
    map.add(g);
    pins[n] = g;
  }
  const ph = 0.2 + 0.19 * 3;
  const lamps = LINES.map((_, i) => {
    const glass = new T.MeshStandardMaterial({ color: 0x4a2c14, roughness: 0.2, emissive: 0xffa63a, emissiveIntensity: 0 });
    const m = named(new T.Mesh(new T.SphereGeometry(0.0205, 28, 14, 0, Math.PI * 2, 0, HALF), glass), "map-lamp");
    m.rotation.x = HALF;
    m.position.set(RAIL.w / 2 + 0.29, ph / 2 - 0.14 - i * 0.19 + 0.035, 0.026);
    map.add(m);
    const halo = named(new T.Mesh(new T.PlaneGeometry(0.2, 0.2), glowMaterial(0xffa63a)), "map-lamp");
    halo.position.copy(m.position).setZ(0.05);
    halo.visible = false;
    halo.raycast = () => {};
    map.add(halo);
    return { glass, halo };
  });

  // ---- Gallery VI: the log and the two sets
  const log = frame(root, LOG.x, LOG.y, LOG.z, -HALF);
  const step = (LOG.h - 0.25) / LOG.rows;
  const entries = {};
  for (const [k, p] of Object.entries(programText)) {
    entries[k] = named(strip(1.88, 0.104, p.title, { size: 0.6, bar: p.set === "tv" ? "#3c6470" : "#8a5a2c", glow: 0.42 }), "log-board");
    entries[k].visible = false;
    log.add(entries[k]);
  }
  const radio = frame(root, RADIO.x, RADIO.y, RADIO.dial, 0);
  const dial = named(new T.Mesh(new T.CircleGeometry(0.0775, 48), new T.MeshBasicMaterial({ color: 0xffb54d, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false })), "radio-dial");
  dial.position.z = RADIO.front + 0.0012;
  const needle = named(new T.Mesh(new T.BoxGeometry(0.066, 0.0022, 0.0012), new T.MeshStandardMaterial({ color: 0xa31b10, roughness: 0.4 })), "radio-dial");
  needle.geometry.translate(0.029, 0, 0);
  needle.position.z = RADIO.front + 0.0055;
  const boss = named(new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.004, 24), brass), "radio-dial");
  boss.rotation.x = HALF;
  boss.position.z = RADIO.front + 0.006;
  radio.add(dial, needle, boss);

  // The television's glass: x, bulge and size from console_television.
  const tw = 1.12 * 0.62,
    sw = tw - 0.09,
    sh = 0.62 - 0.15;
  const tube = new T.PlaneGeometry(2, 2, 24, 18);
  const tp = tube.attributes.position;
  for (let i = 0; i < tp.count; i++) {
    const u = tp.getX(i),
      v = tp.getY(i);
    tp.setXYZ(i, (u * sw * (1 - 0.06 * v * v)) / 2, (v * sh * (1 - 0.06 * u * u)) / 2, 0.0015 + 0.03 * (1 - u * u) * (1 - v * v));
  }
  const phosphor = new T.ShaderMaterial({
    uniforms: { words: { value: null } },
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D words;
      varying vec2 v;
      void main(){
        // Blue-white phosphor, brighter in the middle, with the raster's
        // lines and the captions set in white.
        vec2 q=v*2.-1.;
        float edge=smoothstep(1.05,.72,length(vec2(pow(abs(q.x),3.),pow(abs(q.y),3.)))+.12);
        // lines, left out where they are finer than the screen's pixels.
        float line=.93+.07*sin(v.y*1500.)*clamp(1.6-fwidth(v.y)*900.,0.,1.);
        float type=texture2D(words,v).r;
        vec3 c=mix(vec3(.05,.08,.12),vec3(.4,.51,.64),edge*(1.-.62*dot(q,q)))*line;
        c=mix(c,vec3(.93,.97,1.),type*.95);
        gl_FragColor=vec4(c,.97*smoothstep(0.,.25,edge));
        #include <colorspace_fragment>
      }`,
  });
  const screen = named(new T.Mesh(tube, phosphor), "tv-screen");
  screen.position.set(-0.56 + 0.03 + tw / 2, 0.51, 0.22 - 0.02 + 0.008);
  screen.visible = false;
  frame(root, TV.x, TV.y, 0, Math.PI).add(screen);
  const captions = {};
  const caption = (k, channel) =>
    (captions[k] ??= canvasMap(480, 360, (ctx, w, h) => {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = `700 38px ${SERIF}`;
      wrapped(ctx, programText[k].title, w - 80).forEach((l, i) => ctx.fillText(l, w / 2, h * 0.47 + i * 44));
      ctx.font = `700 21px ${SERIF}`;
      ctx.fillText(programText[k].label.toUpperCase(), w / 2, h * 0.31);
      ctx.fillText("CHANNEL " + channel, w / 2, h * 0.84);
    }, 2, false));

  // ---- Storage: the slips on the two folders' covers
  const covers = {};
  for (const [side, x] of [["left", -0.26], ["right", 0.26]]) {
    covers[side] = {};
    for (const f of ["blue", "white"]) {
      const m = named(
        card(
          0.34,
          0.189,
          2400,
          (ctx, w, h) => {
            ctx.fillStyle = "#f3efe4";
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = "#1f1b18";
            ctx.textAlign = "left";
            slipText[f].forEach((line, i) => {
              ctx.font = `${i ? 400 : 700} ${i ? 49 : 55}px "Courier New", Courier, monospace`;
              ctx.fillText(line, 42, 88 + i * 79, w - 84);
            });
          },
          { color: 0xd4d2cc },
        ),
        "folder-" + side,
      );
      m.rotation.set(-HALF, 0, side === "left" ? 0.02 : -0.015);
      m.position.copy(at(CART.x + x + 0.02, CART.y - 0.03, 0.91 + 0.0142));
      m.visible = false;
      parts["folder-" + side]?.add(m);
      covers[side][f] = m;
    }
  }

  // ---- The hall
  root.add(contactShadows());
  const tracks = wheelTracks();
  root.add(tracks);

  function update(s, c) {
    latest = [s, c];
    placePlates(s, c);
    writeLedger(s, c);
    const row = s.causes ?? c.causes;
    const pitch = (CAUSE.w - 0.2) / CAUSE.slots;
    row.forEach((id, i) => causes[id].position.set(-CAUSE.w / 2 + 0.1 + (i + 0.5) * pitch, 0.004, 0.0455));
    for (const [n, g] of Object.entries(pins)) {
      const town = s.pins[n];
      g.visible = !!town;
      if (town) {
        const [x, y] = place(TOWNS[town]);
        // Two letters pinned to one town don't hide each other.
        const twin = Object.keys(s.pins).filter((k) => s.pins[k] === town).indexOf(n);
        g.position.set(x, y - twin * 0.056, 0.0005 * twin);
      }
    }
    LINES.forEach((l, i) => {
      const lit = l.letters.every((n) => s.pins[n] === LETTERS[n]);
      lamps[i].glass.emissiveIntensity = lit ? 1.6 : 0;
      lamps[i].halo.visible = lit;
    });
    for (const [k, m] of Object.entries(entries)) {
      const at = s.log.indexOf(k);
      m.visible = at >= 0;
      if (at >= 0) m.position.set(0.1, LOG.h / 2 - 0.2 - (at + 0.5) * step, 0.0345);
    }
    dial.visible = s.on === "radio";
    const mark = ((STATIONS.radio[s.station] - 55) / 21) * 2;
    needle.rotation.z = Math.PI * 1.25 - (mark * Math.PI * 1.5) / 11;
    screen.visible = s.on === "tv";
    if (screen.visible) phosphor.uniforms.words.value = caption(c.tv[s.channel], STATIONS.tv[s.channel]);
    c.folders.forEach((f, i) => {
      const side = i ? "right" : "left";
      if (parts["folder-" + side]) parts["folder-" + side].visible = s.carrying !== f && s.loaded !== f;
      for (const k of ["blue", "white"]) covers[side][k].visible = k === f;
    });
    // The floor dries as the afternoon goes on, but never quite.
    tracks.material.uniforms.wet.value = 1 - 0.55 * Math.min(1, s.elapsed / (s.limit || 4500));
  }
  return { update };
}
// A soft round glow facing the room.
function glowMaterial(color) {
  return new T.ShaderMaterial({
    uniforms: { color: { value: new T.Color(color) } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform vec3 color;varying vec2 v;void main(){float a=max(0.,1.-length(v));gl_FragColor=vec4(color,a*a*a*.75);}`,
  });
}
