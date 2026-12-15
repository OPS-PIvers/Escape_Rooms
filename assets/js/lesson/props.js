// Live props for the Last Lesson: everything that changes from game to game
// or moves on its own. The baked set comes from art/last_lesson; these sit
// on top of it in plain Three.js.
import * as T from "../../vendor/three.module.min.js";
import { canvasMap, standard } from "../kit/craft.js";
import { keepsakes, roman } from "./case.js";
import { asset } from "../archiveModel.js";

const ink = (ctx, size, family = "Ink") => (ctx.font = size + "px " + family + ", 'Segoe Script', cursive");

// Chalk on slate: a soft white with a little dust around each stroke.
function chalkText(ctx, text, x, y, size, alpha = 0.92) {
  ink(ctx, size);
  ctx.fillStyle = "rgba(240,240,232," + alpha * 0.18 + ")";
  for (const [dx, dy] of [
    [1.2, 0.4],
    [-0.8, 0.9],
    [0.4, -1.1],
  ])
    ctx.fillText(text, x + dx, y + dy);
  ctx.fillStyle = "rgba(238,240,230," + alpha + ")";
  ctx.fillText(text, x, y);
}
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
// The slate is 5.3 m by 1.25 m. Lessons sit left and right so the map,
// once pulled down over the middle, doesn't hide them.
const BOARD = { x: 0, y: 1.54, z: -3.455, w: 5.3, h: 1.25 };
function boardTexture(ghost) {
  return canvasMap(
    1060,
    250,
    (ctx, w, h) => {
      ctx.textBaseline = "top";
      if (ghost) {
        chalkText(ctx, "Stand tall. Time keeps", 808, 22, 21, 0.75);
        chalkText(ctx, "a secret over my head.", 808, 48, 21, 0.75);
        return;
      }
      // Old erasures: broad grey sweeps.
      for (let i = 0; i < 9; i++) {
        const x = 40 + Math.random() * 980,
          y = 20 + Math.random() * 200;
        const g = ctx.createRadialGradient(x, y, 2, x, y, 60 + Math.random() * 60);
        g.addColorStop(0, "rgba(220,226,220,0.05)");
        g.addColorStop(1, "rgba(220,226,220,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - 130, y - 130, 260, 260);
      }
      chalkText(ctx, "The Last Lesson", 405, 16, 38);
      chalkText(ctx, "Thursday, Feb. 14, 1957", 430, 62, 20);
      const lesson = (x, y, head, body) => {
        chalkText(ctx, head, x, y, 23);
        ink(ctx, 18);
        wrap(ctx, body, 245).forEach((line, i) => chalkText(ctx, line, x + 12, y + 30 + i * 23, 18));
      };
      lesson(20, 14, "1. Roll call", "Who sat where in 1947? Who missed the last day of school? (My register.)");
      lesson(20, 128, "2. Geography", "An old friend wrote from far away. Find her on the map. The globe will want to know where.");
      chalkText(ctx, "3.", 780, 14, 23);
      // The rubbed-out lesson: a smear where the words were.
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = "rgba(225,230,224," + (0.03 + Math.random() * 0.05) + ")";
        ctx.fillRect(805 + Math.random() * 200, 22 + Math.random() * 50, 40 + Math.random() * 60, 3 + Math.random() * 5);
      }
      lesson(780, 128, "Homework", "Return what is overdue.");
      chalkText(ctx, "E. A.", 980, 214, 18, 0.8);
    },
    2,
  );
}

// A book: a box with a printed spine facing +x (local), call-number label.
const bookColours = ["#6d1f1b", "#1f3d2c", "#24324f", "#5b4630", "#6a5a2a", "#3e2647", "#7a3a14", "#2d4a4a", "#4b2a1d", "#3a3a3a"];
function spineMap(title, call, colour) {
  return canvasMap(
    40,
    170,
    (ctx, w, h) => {
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(0, 0, w * 0.35, h);
      ctx.fillStyle = "#c9a25a";
      ctx.fillRect(0, 10, w, 3);
      ctx.fillRect(0, 100, w, 2);
      ctx.save();
      ctx.translate(w / 2 + 5, 18);
      ctx.rotate(Math.PI / 2);
      ctx.font = "bold 11px Georgia, serif";
      ctx.fillStyle = "#e9cf8f";
      ctx.fillText(title.length > 17 ? title.slice(0, 16) + "…" : title, 0, 0);
      ctx.restore();
      // Library label: white paper with the call number in two lines.
      ctx.fillStyle = "#efe6cf";
      ctx.fillRect(4, 128, w - 8, 34);
      ctx.fillStyle = "#1d1510";
      ctx.font = "bold 10px Georgia, serif";
      ctx.textAlign = "center";
      const [a, b] = call.split(" ");
      ctx.fillText(a, w / 2, 142);
      if (b) ctx.fillText(b, w / 2, 156);
    },
    3,
  );
}
export function makeBook(entry, index, author) {
  const [call, title, by] = entry;
  const colour = bookColours[index % bookColours.length];
  const thick = 0.034 + ((index * 7) % 5) * 0.005;
  const tall = 0.2 + ((index * 3) % 4) * 0.015;
  const cloth = standard(colour, 0, 0.8);
  const spine = new T.MeshStandardMaterial({ map: spineMap(title, call + (author ? "" : " " + by), colour), roughness: 0.8 });
  const pages = standard("#e8dcc0", 0, 0.9);
  // Box faces: +x spine, -x fore-edge, +y top, -y bottom, +z / -z covers.
  const book = new T.Mesh(new T.BoxGeometry(0.15, tall, thick), [spine, pages, pages, pages, cloth, cloth]);
  book.userData = { thick, tall };
  return book;
}

export function props(scene, parts, pivots, c0) {
  const group = new T.Group();
  scene.add(group);
  const named = (mesh, name) => ((mesh.name = name), mesh);
  // --- Chalkboard -----------------------------------------------------
  const boardMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
  const board = named(new T.Mesh(new T.PlaneGeometry(BOARD.w, BOARD.h), boardMat), "chalkboard");
  board.position.set(BOARD.x, BOARD.y, BOARD.z);
  const ghostMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0, toneMapped: false });
  const ghost = new T.Mesh(new T.PlaneGeometry(BOARD.w, BOARD.h), ghostMat);
  ghost.position.set(BOARD.x, BOARD.y, BOARD.z + 0.001);
  ghost.raycast = () => {};
  group.add(board, ghost);
  const paintBoard = () => {
    boardMat.map?.dispose();
    ghostMat.map?.dispose();
    boardMat.map = boardTexture(false);
    ghostMat.map = boardTexture(true);
    boardMat.needsUpdate = ghostMat.needsUpdate = true;
  };
  paintBoard();
  document.fonts?.load("30px Ink").then(paintBoard, () => {});

  // --- Clock hands, on the clock's own pivot so they swing with it -----
  const handMat = standard("#121212", 0.2, 0.5);
  const hand = (len, wide) => {
    const g = new T.BoxGeometry(wide, len, 0.004);
    g.translate(0, len * 0.4, 0);
    return new T.Mesh(g, handMat);
  };
  const hourHand = hand(0.12, 0.016),
    minuteHand = hand(0.18, 0.011);
  hourHand.position.set(0, 3.1, -3.463);
  minuteHand.position.set(0, 3.1, -3.459);
  pivots.clock.attach(hourHand);
  pivots.clock.attach(minuteHand);
  // A photograph in the hollow behind the clock.
  const photo = named(
    new T.Mesh(
      new T.PlaneGeometry(0.16, 0.11),
      new T.MeshStandardMaterial({
        map: canvasMap(160, 110, (ctx, w, h) => {
          ctx.fillStyle = "#f2ead6";
          ctx.fillRect(0, 0, w, h);
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, "#9a9384");
          g.addColorStop(1, "#4c463c");
          ctx.fillStyle = g;
          ctx.fillRect(8, 8, w - 16, h - 22);
          ctx.fillStyle = "#2b2620";
          for (const x of [58, 98]) {
            ctx.beginPath();
            ctx.arc(x, 40, 9, 0, 7);
            ctx.fill();
            ctx.fillRect(x - 11, 50, 22, 32);
          }
          ctx.fillStyle = "#3a5ea8";
          ctx.fillRect(52, 58, 6, 10);
          ctx.fillRect(98, 58, 6, 10);
        }),
        roughness: 0.6,
      }),
    ),
    "photo-secret",
  );
  photo.position.set(0, 3.08, -3.58);
  group.add(photo);
  const hole = new T.Mesh(new T.PlaneGeometry(0.3, 0.26), standard("#2a241c", 0, 1));
  hole.position.set(0, 3.1, -3.585);
  hole.raycast = () => {};
  group.add(hole);

  // --- Snow outside the windows ---------------------------------------
  const loader = new T.TextureLoader();
  const picture = (file) => {
    const t = loader.load(asset("assets/lesson/" + file));
    t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  const yard = picture("yard.webp");
  [-2.3, 0, 2.3].forEach((z, i) => {
    const t = yard.clone();
    t.repeat.set(1 / 3, 1);
    t.offset.set(i / 3, 0);
    t.needsUpdate = true;
    const pane = named(new T.Mesh(new T.PlaneGeometry(2.0, 2.6), new T.MeshBasicMaterial({ map: t, toneMapped: false })), "window");
    pane.position.set(4.2, 1.97, z);
    pane.rotation.y = -Math.PI / 2;
    group.add(pane);
  });
  // Views through the other openings, painted, drawn over the baked glow.
  const view = (file, geo, at, yaw, name) => {
    const m = named(new T.Mesh(geo, new T.MeshBasicMaterial({ map: picture(file), toneMapped: false })), name);
    m.position.set(...at);
    m.rotation.y = yaw;
    group.add(m);
  };
  // The nook's round window, behind its glazing bars.
  view("oculus.webp", new T.CircleGeometry(0.3, 48), [-7.165, 2.9, -0.9], Math.PI / 2, "oculus");
  // The attic's gable vents, behind their louvres.
  view("vent-east.webp", new T.CircleGeometry(0.25, 48), [3.994, 4.95, 0], -Math.PI / 2, "vent-east");
  view("vent-west.webp", new T.CircleGeometry(0.25, 48), [-3.994, 4.95, 0], Math.PI / 2, "vent-west");
  // The coal chute window in the boiler room.
  view("chute.webp", new T.PlaneGeometry(0.5, 0.26), [-3.958, -0.65, -1.0], Math.PI / 2, "chute");
  const flakes = 700;
  const seeds = new Float32Array(flakes * 3);
  for (let i = 0; i < flakes; i++) {
    seeds[i * 3] = 4.12 + Math.random() * 0.06;
    seeds[i * 3 + 1] = Math.random();
    seeds[i * 3 + 2] = -3 + Math.random() * 6;
  }
  const snowGeo = new T.BufferGeometry();
  snowGeo.setAttribute("position", new T.BufferAttribute(seeds, 3));
  const snowMat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float time;
      void main(){
        vec3 p=position;
        float fall=fract(p.y-time*.09*(0.7+fract(p.z*7.3)*.6));
        p.y=.9+fall*2.2;
        p.z+=sin(time*.8+p.y*3.+p.z*11.)*.05+time*.02;
        p.z=mod(p.z+3.,6.)-3.;
        p.x+=fract(p.z*13.1)*.25;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(9./-mv.z,1.,5.);
      }`,
    fragmentShader: `void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(.86,.9,1.,(.5-d)*1.4);}`,
  });
  const snow = new T.Points(snowGeo, snowMat);
  snow.frustumCulled = false;
  group.add(snow);

  // --- Desk contents ---------------------------------------------------
  const deskThings = [];
  const paper = (w, d, colour) => new T.Mesh(new T.BoxGeometry(w, 0.003, d), standard(colour, 0, 0.9));
  const looksLike = {
    postcard: () => paper(0.15, 0.1, "#e8dfc4"),
    lemon: () => paper(0.2, 0.14, "#f5efdc"),
    marbles: () => new T.Mesh(new T.SphereGeometry(0.035, 10, 8), standard("#7a5a3c", 0, 0.9)),
    harmonica: () => new T.Mesh(new T.BoxGeometry(0.1, 0.02, 0.026), standard("#b8b8b8", 0.8, 0.3)),
    mitten: () => new T.Mesh(new T.BoxGeometry(0.1, 0.03, 0.14), standard("#a52a22", 0, 1)),
    comic: () => paper(0.17, 0.25, "#d8b23c"),
    note: () => paper(0.08, 0.06, "#f0ead8"),
    homework: () => paper(0.2, 0.26, "#eee6d2"),
    drawing: () => paper(0.2, 0.26, "#e9e1cc"),
    jacks: () => new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.02, 16), standard("#8a7030", 0.6, 0.4)),
    valentine: () => paper(0.1, 0.09, "#b8282a"),
    recipe: () => paper(0.12, 0.08, "#efe2c2"),
    ruler: () => new T.Mesh(new T.BoxGeometry(0.3, 0.006, 0.035), standard("#b48a4e", 0, 0.7)),
    map: () => paper(0.18, 0.14, "#e5dcc0"),
    stamps: () => new T.Mesh(new T.BoxGeometry(0.16, 0.02, 0.2), standard("#2a3f5a", 0, 0.8)),
    pencil: () => new T.Mesh(new T.BoxGeometry(0.1, 0.008, 0.008), standard("#d8a92c", 0, 0.6)),
  };
  for (let k = 0; k < 16; k++) {
    const box = new T.Box3().setFromObject(parts["lid-" + k]);
    const centre = box.getCenter(new T.Vector3());
    deskThings.push({ centre, mesh: null, k });
  }
  function fillDesks(c) {
    for (const d of deskThings) {
      if (d.mesh) group.remove(d.mesh);
      const id = c.contents[d.k];
      const mesh = (looksLike[id] || looksLike.note)();
      mesh.name = "lid-" + d.k;
      mesh.position.set(d.centre.x + 0.04, 0.6, d.centre.z + 0.02);
      mesh.rotation.y = ((d.k * 37) % 11) * 0.05 - 0.25;
      group.add(mesh);
      d.mesh = mesh;
    }
  }

  // --- Library books ---------------------------------------------------
  const cartBooks = new Map();
  const shelfBooks = new Map();
  const shelfGroup = new T.Group();
  // The gap shelf, in the bookcase's own space: the pivot is at the hinge.
  shelfGroup.position.set(-3.8 + 3.66, 1.0, 0);
  pivots.bookcase.add(shelfGroup);
  const gapSlots = [];
  function fillLibrary(c) {
    for (const m of [...cartBooks.values(), ...shelfBooks.values()]) m.parent?.remove(m);
    cartBooks.clear();
    shelfBooks.clear();
    gapSlots.length = 0;
    // On the cart: standing in a row on the top shelf, spines to the room.
    c.cart.forEach((i, n) => {
      const book = makeBook(c.library[i], i);
      book.name = "cart";
      book.position.set(-3.33, 0.89 + book.userData.tall / 2, -0.2 + n * 0.085);
      book.rotation.z = n % 3 === 1 ? 0.05 : 0;
      group.add(book);
      cartBooks.set(i, book);
    });
    // On the shelf: books and gaps, centred along the 1.3 m shelf.
    const widths = c.shelf.map((e) => (e.book !== undefined ? makeBook(c.library[e.book], e.book) : null));
    const gapW = c.walter.map((i) => 0.034 + ((i * 7) % 5) * 0.005);
    let total = 0;
    c.shelf.forEach((e, n) => (total += e.book !== undefined ? widths[n].userData.thick + 0.004 : gapW[e.gap] + 0.012));
    // The pivot is the hinge at the north end; the shelf runs 1.3 m toward +z.
    let z = (1.3 - total) / 2;
    c.shelf.forEach((e, n) => {
      if (e.book !== undefined) {
        const book = widths[n];
        const w = book.userData.thick;
        book.name = "bookcase";
        book.position.set(0, book.userData.tall / 2, z + w / 2);
        shelfGroup.add(book);
        shelfBooks.set(e.book, book);
        z += w + 0.004;
      } else {
        const w = gapW[e.gap];
        gapSlots[e.gap] = z + w / 2 + 0.006;
        z += w + 0.012;
      }
    });
  }
  // Books from the cart that the player has shelved, in their gap.
  const placed = new Map();
  function placeBooks(c, shelved) {
    for (const [i, m] of placed) if (!shelved.includes(i)) (m.parent?.remove(m), placed.delete(i));
    shelved.forEach((i, gap) => {
      if (i === null || i === undefined || placed.has(i)) return;
      const book = makeBook(c.library[i], i);
      book.name = "bookcase";
      book.position.set(0, book.userData.tall / 2, gapSlots[gap]);
      shelfGroup.add(book);
      placed.set(i, book);
    });
  }

  // --- Small things that turn up --------------------------------------
  const brass = standard("#b8924a", 0.85, 0.32);
  const key = named(new T.Mesh(new T.BoxGeometry(0.06, 0.008, 0.018), brass), "key");
  key.position.set(-6.76, 0.012, -3.24);
  const card = named(new T.Mesh(new T.BoxGeometry(0.1, 0.004, 0.07), standard("#efe4c4", 0, 0.9)), "globe-card");
  card.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), pivots.globeAxis);
  card.position.copy(pivots.globeCentre).addScaledVector(pivots.globeAxis, 0.0);
  const diary = named(new T.Mesh(new T.BoxGeometry(0.15, 0.03, 0.2), standard("#5a2430", 0, 0.7)), "diary");
  diary.position.set(-6.55, 1.95, -3.2);
  const torch = named(new T.Mesh(new T.CylinderGeometry(0.018, 0.022, 0.16, 12), standard("#2c2c2c", 0.7, 0.35)), "coat");
  torch.position.set(1.62, 1.12, 3.13);
  torch.rotation.x = 0.3;
  group.add(key, card, diary, torch);

  // --- Part Two: records labels, brick letters, capsule, trophy --------
  // Record boxes on the cellar shelving (cellar.py BOX_Z, BOX_Y): labels on
  // their west faces.
  const BOX_Z = [-0.98, -1.48, -1.98, -2.48],
    BOX_Y = [2.73, 2.15, 1.57];
  const labels = [];
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 3; col++) {
      const label = named(new T.Mesh(new T.PlaneGeometry(0.2, 0.075), new T.MeshStandardMaterial({ roughness: 0.85 })), "records");
      label.position.set(0.267, BOX_Z[row] + 0.185, -BOX_Y[col]);
      label.rotation.y = -Math.PI / 2;
      group.add(label);
      labels.push(label);
    }
  // Letters scratched into the chimney's south face in the attic
  // (attic.py: face centre x -3.71, front at y 2.664, courses from 3.86).
  const brickGroup = new T.Group();
  group.add(brickGroup);
  // The capsule: a green tin box.
  const capsuleSides = standard("#2f4a36", 0.45, 0.5);
  const capsuleFront = new T.MeshStandardMaterial({ roughness: 0.55, metalness: 0.4 });
  const capsule = named(new T.Mesh(new T.BoxGeometry(0.3, 0.24, 0.4), [capsuleSides, capsuleSides, capsuleSides, capsuleSides, capsuleFront, capsuleSides]), "capsule");
  const rope = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 1, 6), standard("#a48a5c", 0, 0.9));
  rope.raycast = () => {};
  // The trophy: a small silver cup on a black base.
  const cup = new T.LatheGeometry(
    [
      [0, 0],
      [0.035, 0],
      [0.035, 0.018],
      [0.012, 0.03],
      [0.008, 0.07],
      [0.03, 0.09],
      [0.042, 0.15],
      [0.036, 0.152],
      [0.026, 0.095],
      [0, 0.09],
    ].map(([x, y]) => new T.Vector2(x, y)),
    24,
  );
  const trophy = named(new T.Mesh(cup, standard("#d8d8d2", 0.95, 0.22)), "trophy");
  group.add(capsule, rope, trophy);
  function fillPartTwo(c) {
    c.boxes.forEach((year, i) => {
      const m = labels[i].material;
      m.map?.dispose();
      m.map = canvasMap(200, 75, (ctx, w, h) => {
        ctx.fillStyle = "#e9dfc6";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#8b7a5a";
        ctx.strokeRect(3, 3, w - 6, h - 6);
        ctx.fillStyle = "#1e1a16";
        ctx.font = "bold 30px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(roman(year), w / 2, h / 2 + 2);
      });
      m.needsUpdate = true;
    });
    for (const m of [...brickGroup.children]) (m.parent.remove(m), m.material.map?.dispose());
    for (const m of [...(parts["bricks-loose"].userData.letters || [])]) m.parent?.remove(m);
    parts["bricks-loose"].userData.letters = [];
    for (const b of c.bricks) {
      const [j, x] = b.slot;
      const mark = named(
        new T.Mesh(
          new T.PlaneGeometry(0.2, 0.09),
          new T.MeshStandardMaterial({
            transparent: true,
            depthWrite: false,
            roughness: 0.9,
            map: canvasMap(200, 90, (ctx, w, h) => {
              ctx.strokeStyle = "rgba(226,200,170,0.85)";
              ctx.lineWidth = 4;
              ctx.lineCap = "round";
              ctx.font = "bold 62px Georgia, serif";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.strokeText(b.letter, w / 2, h / 2 + 3);
              ctx.strokeStyle = "rgba(40,20,14,0.6)";
              ctx.lineWidth = 1.5;
              ctx.strokeText(b.letter, w / 2 + 1.5, h / 2 + 4.5);
            }),
          }),
        ),
        "bricks-loose",
      );
      mark.position.set(-3.71 + x, 3.86 + j * 0.116 + 0.058, -2.662);
      if (b.loose) {
        parts["bricks-loose"].add(mark);
        parts["bricks-loose"].userData.letters.push(mark);
      } else brickGroup.add(mark);
    }
    capsuleFront.map?.dispose();
    capsuleFront.map = canvasMap(150, 120, (ctx, w, h) => {
      ctx.fillStyle = "#2f4a36";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(236,226,196,0.92)";
      ctx.textAlign = "center";
      ctx.font = "bold 17px 'Courier New', monospace";
      ctx.fillText("CLASS OF 1947", w / 2, 40);
      ctx.font = "bold 12px 'Courier New', monospace";
      ctx.fillText("OPEN JUNE 1957", w / 2, 62);
      ctx.fillText("WT. " + c.load[0] + " LB", w / 2, 92);
    });
    capsuleFront.needsUpdate = true;
    const k = c.deskOf(1);
    const lid = deskThings.find((d) => d.k === k).centre;
    trophy.position.set(lid.x + 0.15, 0.73, lid.z - 0.16);
  }

  function update(s, pose, t, minutes) {
    snowMat.uniforms.time.value = t;
    // Hands: minutes since noon decide both.
    const m = minutes % 720;
    hourHand.rotation.z = -(m / 720) * Math.PI * 2;
    minuteHand.rotation.z = -((m % 60) / 60) * Math.PI * 2;
    for (const d of deskThings) {
      const id = c0().contents[d.k];
      const taken = (id === "postcard" || id === "lemon") && s.items.includes(id);
      d.mesh.visible = pose.lids[d.k] > 0.15 && !taken;
    }
    for (const [i, m2] of cartBooks) m2.visible = !s.shelved.includes(i);
    key.visible = pose.board > 0.3 && !s.items.includes("key");
    card.visible = pose.globe > 0.3 && !s.items.includes("card");
    diary.visible = pose.trunk > 0.3 && !s.items.includes("diary");
    torch.visible = !s.items.includes("torch");
    photo.visible = !s.items.includes("photo");
    trophy.visible = !!s.trophyLeft;
    if (s.capsuleDown) {
      capsule.position.set(3.52, 0.12, 1.0);
      capsule.rotation.y = 0.35;
      const top = new T.Vector3(3.025, 4.97, 0.9),
        bottom = new T.Vector3(3.52, 0.24, 1.0);
      rope.position.copy(top).add(bottom).multiplyScalar(0.5);
      rope.scale.y = top.distanceTo(bottom);
      rope.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), top.sub(bottom).normalize());
    } else {
      capsule.position.set(-3.655, 4.15, -2.93);
      capsule.rotation.y = 0;
    }
    rope.visible = !!s.capsuleDown;
    capsule.visible = !!(s.bricksOut || s.capsuleDown);
  }
  function ghostLight(on) {
    ghostMat.opacity = on;
  }
  return { update, fillDesks, fillLibrary, placeBooks, fillPartTwo, ghostLight, board };
}
