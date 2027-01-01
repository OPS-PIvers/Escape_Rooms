// The lighthouse jigsaw on the puzzle table, and the four pieces of its sky.
//
// The baked set has the board and a low-resolution print of the picture
// (art/media_center/furniture.py). The face you see is drawn here at full
// resolution, with its cut lines and this game's four holes, cut the same as
// the card's close-up (jigsaw.js). The loose pieces are real ones: they lie
// where Jess hid them, and on the table beside the holes once you have them.
import * as T from "../../vendor/three.module.min.js";
import { standard } from "../kit/craft.js";
import { asset } from "../archiveModel.js";
import * as J from "./jigsaw.js";
import * as W from "./walk.js";

const THICK = 0.0021;
// Where the loose pieces lie, right of the puzzle, in its own frame.
const SLOTS = [[.327, -.262], [.377, -.257], [.330, -.208], [.380, -.204]];
const advance = (value, goal, step) => value + Math.max(-step, Math.min(step, goal - value));

export function puzzleTable(scene, parts, pivots, loader) {
  // The table stands at HIGHTOPS[0] turned a quarter; the jigsaw 0.42 m
  // along it, turned 0.03.
  const table = new T.Group();
  table.position.set(-2.14, 0, 0.1);
  table.rotation.y = Math.PI / 2;
  scene.add(table);
  const board = new T.Group();
  board.position.set(0.42, 0.98, -0.02);
  board.rotation.y = 0.03;
  table.add(board);
  board.updateWorldMatrix(true, false);

  const picture = loader.load(asset(J.FACE));
  picture.colorSpace = T.SRGBColorSpace;
  picture.anisotropy = 8;
  // Lifted to the baked light on the table top round it.
  const faceMat = new T.MeshBasicMaterial({ map: picture, color: new T.Color().setScalar(2.2) });
  const cardMat = new T.MeshBasicMaterial({ color: 0x9a958a });
  const face = new T.Mesh(new T.PlaneGeometry(J.BIG.w, J.BIG.h), faceMat);
  face.name = "puzzle-table";
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.0024;
  board.add(face);

  // Piece units (y down from the top left) to the jigsaw's own meters.
  const sx = J.BIG.w / J.BIG.cols,
    sy = J.BIG.h / J.BIG.rows;
  const metres = ([x, y]) => [-J.BIG.w / 2 + x * sx, J.BIG.h / 2 - y * sy];
  const middle = (g) => metres([J.CORNER_COL + J.GAP_COLS[g] + .5, J.GAP_ROW + .5]);
  const outline = (points, [cx, cy] = [0, 0]) =>
    new T.Shape(points.map((p) => {
      const [x, y] = metres(p);
      return new T.Vector2(x - cx, y - cy);
    }));
  function pictured(geometry, [cx, cy] = [0, 0]) {
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++)
      geometry.attributes.uv.setXY(i, (pos.getX(i) + cx + J.BIG.w / 2) / J.BIG.w, (pos.getY(i) + cy + J.BIG.h / 2) / J.BIG.h);
    return geometry;
  }
  function flat(points, mat, y, uv) {
    const geometry = new T.ShapeGeometry(outline(points));
    if (uv) pictured(geometry);
    const mesh = new T.Mesh(geometry, mat);
    mesh.name = "puzzle-table";
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    return mesh;
  }
  // Cut lines as flat ribbons lying on the board. GL lines stay a pixel
  // wide at any distance, so from across the room they sparkled. A ribbon
  // thinner than a pixel breaks into dashes, so cutLines() keeps it at least
  // that wide and lets it pale by as much as it was widened.
  function ribbons(ends, mat, half) {
    const out = [], away = [];
    for (let i = 0; i < ends.length; i += 6) {
      const [ax, , az, bx, , bz] = ends.slice(i, i + 6);
      const k = 1 / (Math.hypot(bx - ax, bz - az) || 1);
      const nx = (bz - az) * k, nz = (ax - bx) * k;
      for (const [x, z, s] of [[ax, az, 1], [bx, bz, 1], [bx, bz, -1], [ax, az, 1], [bx, bz, -1], [ax, az, -1]]) {
        out.push(x, 0, z);
        away.push(nx * s, 0, nz * s, half);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(out, 3));
    geometry.setAttribute("away", new T.Float32BufferAttribute(away, 4));
    const lines = new T.Mesh(geometry, mat);
    lines.raycast = () => {};
    lines.onBeforeRender = (renderer) => {
      drawn.value = (renderer.getRenderTarget() ?? renderer.getDrawingBufferSize(size)).height;
    };
    return lines;
  }
  const size = new T.Vector2(), drawn = { value: 768 };
  function cutLines(color, opacity) {
    const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, color, transparent: true, opacity });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.drawn = drawn;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec4 away;\nuniform float drawn;\nvarying float kept;")
        .replace("#include <begin_vertex>", `
          vec4 middle=modelViewMatrix*vec4(position,1.);
          // Half a pixel at this distance, more where the line's width is
          // seen at a slant.
          vec3 over=normalize((modelViewMatrix*vec4(away.xyz,0.)).xyz);
          vec3 sight=normalize(middle.xyz);
          float slant=max(.2,length(over-sight*dot(over,sight)));
          float pixel=-middle.z*1.3/(projectionMatrix[1][1]*drawn*slant);
          float wide=max(away.w,pixel);
          kept=away.w/wide;
          vec3 transformed=position+away.xyz*wide;`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float kept;")
        .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.a*=kept;");
    };
    return mat;
  }
  function ring(points, mat, y) {
    const ends = [];
    points.forEach((p, i) => {
      const [ax, ay] = metres(p),
        [bx, by] = metres(points[(i + 1) % points.length]);
      ends.push(ax, 0, -ay, bx, 0, -by);
    });
    const lines = ribbons(ends, mat, .0005);
    lines.position.y = y;
    return lines;
  }
  const seamMat = cutLines(0x15181f, 0.3);
  const rimMat = cutLines(0x24262b, 0.85);
  const holeMat = new T.MeshBasicMaterial({ color: new T.Color("rgb(188, 185, 178)") });

  // A soft patch under a piece, so it sits on the table.
  const blot = (() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 10, 32, 32, 32);
    g.addColorStop(0, "rgba(10,12,18,.7)");
    g.addColorStop(.6, "rgba(10,12,18,.24)");
    g.addColorStop(1, "rgba(10,12,18,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false });
  })();

  // One piece about its own middle: the picture on 2 mm of gray board, lying
  // face up with the top of the picture toward -z.
  function piece(points, g, name) {
    const at = middle(g), group = new T.Group(), shape = outline(points, at);
    const card = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: THICK - .0002, bevelEnabled: false }), cardMat);
    const top = new T.Mesh(pictured(new T.ShapeGeometry(shape), at), faceMat);
    top.position.z = THICK;
    const lying = new T.Group();
    lying.rotation.x = -Math.PI / 2;
    lying.add(card, top);
    group.add(lying);
    group.traverse((o) => o.isMesh && (o.name = name));
    return group;
  }

  // The backs of the finished strip, with the number Jess wrote on them.
  const BACK = { x: J.GAP_COLS[0] - .4, y: J.GAP_ROW - .4, w: J.GAP_COLS.length + .8, h: 1.8 };
  const ink = document.createElement("canvas");
  ink.width = BACK.w * 260;
  ink.height = BACK.h * 260;
  const inkMap = new T.CanvasTexture(ink);
  inkMap.colorSpace = T.SRGBColorSpace;
  inkMap.anisotropy = 8;
  const backMat = new T.MeshBasicMaterial({ map: inkMap, side: T.DoubleSide });
  function write(pin) {
    const ctx = ink.getContext("2d"), unit = 260;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#b9b3a6";
    ctx.fillRect(0, 0, ink.width, ink.height);
    // The same writing as backWriting() in jigsaw.js.
    ctx.scale(unit, unit);
    ctx.translate(-BACK.x, -BACK.y);
    const mid = J.stripMid / J.U;
    ctx.translate(mid, J.GAP_ROW + .5);
    ctx.rotate(-2 * Math.PI / 180);
    ctx.translate(-mid, -(J.GAP_ROW + .5));
    ctx.fillStyle = "#6b3fa0";
    ctx.textAlign = "center";
    ctx.font = "0.5px Ink, cursive";
    pin.split("").forEach((d, i) => ctx.fillText(d, J.GAP_COLS[0] + .72 + i * .86, J.GAP_ROW + .67));
    inkMap.needsUpdate = true;
  }

  const strip = new T.Group();
  const [stripX] = metres([J.CORNER_COL + J.stripMid / J.U, 0]);
  const stripZ = -middle(0)[1];
  strip.position.set(stripX, 0, stripZ);
  board.add(strip);

  let cutFor = null, holes = [], fills = [], backs = [], loose = [], hiding = [];
  let flip = 0, turning = false, version = 0;
  function clear(group, keep) {
    for (const o of [...group.children]) if (!keep.includes(o)) {
      group.remove(o);
      o.traverse((child) => child.geometry?.dispose());
    }
  }
  function cut(c) {
    cutFor = c.seed;
    clear(board, [face, strip]);
    clear(strip, []);
    for (const o of hiding) {
      o.mesh.removeFromParent();
      o.mesh.traverse((child) => child.geometry?.dispose());
    }
    hiding = [];
    const cuts = J.bigCut(c);
    const all = [];
    for (let row = 0; row < J.BIG.rows; row++)
      for (let col = 0; col < J.BIG.cols; col++) {
        // Every piece's outline: shared edges are drawn twice, evenly.
        const pts = J.piecePoints(cuts, col, row, 3);
        pts.forEach((p, i) => {
          const [ax, ay] = metres(p),
            [bx, by] = metres(pts[(i + 1) % pts.length]);
          all.push(ax, 0, -ay, bx, 0, -by);
        });
      }
    const seams = ribbons(all, seamMat, .0004);
    seams.position.y = 0.0026;
    board.add(seams);
    write(c.pin);
    // The hand is a web font: write it again when it has arrived.
    const mine = ++version;
    document.fonts?.load("46px Ink").then(() => mine === version && write(c.pin)).catch(() => {});
    holes = [];
    fills = [];
    backs = [];
    const shapes = J.GAP_COLS.map((col) => J.piecePoints(cuts, J.CORNER_COL + col, J.GAP_ROW, 5));
    shapes.forEach((pts, g) => {
      const hole = new T.Group();
      hole.add(flat(pts, holeMat, 0.0027), ring(pts, rimMat, 0.0028));
      board.add(hole);
      holes.push(hole);
      // Placed pieces ride on the strip, which lifts and turns over.
      const fill = new T.Group();
      fill.position.set(-stripX, 0, -stripZ);
      fill.add(flat(pts, faceMat, 0.0029, true), ring(pts, seamMat, 0.003));
      fill.visible = false;
      strip.add(fill);
      fills.push(fill);
      const back = flat(pts, backMat, 0.0012);
      const pos = back.geometry.attributes.position, uv = back.geometry.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        const x = (pos.getX(i) + J.BIG.w / 2) / sx - J.CORNER_COL, y = (J.BIG.h / 2 - pos.getY(i)) / sy;
        // Seen from behind, left and right change places.
        uv.setXY(i, (2 * J.stripMid / J.U - x - BACK.x) / BACK.w, 1 - (y - BACK.y) / BACK.h);
      }
      const under = new T.Group();
      under.position.copy(fill.position);
      under.add(back, ring(pts, seamMat, 0.0008));
      strip.add(under);
      backs.push(under);
    });
    // The pieces on the table beside the puzzle.
    loose = c.pieces.map((p, k) => {
      const mesh = piece(shapes[p.gap], p.gap, "sky-" + k);
      const shadow = new T.Mesh(new T.PlaneGeometry(.033, .033), blot);
      shadow.rotation.x = -Math.PI / 2;
      shadow.raycast = () => {};
      mesh.visible = shadow.visible = false;
      board.add(mesh, shadow);
      const [x, z] = SLOTS[k];
      return { mesh, shadow, x, z, to: [x, z], angle: -p.turn * Math.PI / 2, lift: 0, held: false };
    });
    // And the ones still hidden.
    c.pieces.forEach((p, k) => {
      const hide = spots[p.where];
      if (!hide) return;
      const mesh = piece(shapes[p.gap], p.gap, p.where === "label" ? "range-0" : "sky-piece");
      hide(mesh);
      hiding.push({ k, where: p.where, mesh });
    });
  }

  // Where Jess put them. Each function sets a piece down in its place.
  const box = new T.Box3(), v = new T.Vector3();
  const tab = (w, h) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), standard(0xe9dcae, 0, .35, { transparent: true, opacity: .62, depthWrite: false }));
    m.name = "sky-piece";
    return m;
  };
  function into(parent, mesh, x, y, z, turn) {
    parent.updateWorldMatrix(true, false);
    scene.add(mesh);
    mesh.position.set(x, y, z);
    turn?.(mesh);
    mesh.updateMatrixWorld(true);
    parent.attach(mesh);
  }
  const spots = {
    // On the folded board in the bottom of the WORDSMITH box.
    games(mesh) {
      box.setFromObject(parts.wordsmith).getCenter(v);
      into(scene, mesh, v.x - .052, box.min.y + .0172, v.z + .028, (m) => (m.rotation.y = -.85));
    },
    // A bookmark, most of it sticking out of the top of the novel.
    fiction(mesh) {
      box.setFromObject(parts["novel-lighthouse"]).getCenter(v);
      into(pivots.search.fiction, mesh, v.x - .035, box.max.y + .0015, v.z, (m) => {
        m.rotation.set(0, 0, 0);
        m.children[0].rotation.set(0, 0, 0);
        m.rotation.z = .16;
      });
    },
    // Taped to the back of the shelf, where the 2002 yearbook stands.
    yearbooks(mesh) {
      const home = pivots.years[2002].userData.home;
      into(scene, mesh, home.x - .118 * Math.sin(.65), home.y + .135, home.z + .118 * Math.cos(.65), (m) => {
        m.children[0].rotation.set(0, 0, 0);
        m.rotation.y = Math.PI - .65;
        const tape = tab(.040, .013);
        tape.position.set(0, .011, THICK + .0005);
        tape.rotation.z = .12;
        m.add(tape);
      });
    },
    // Between the box lid and its paper liner, face down like the lid.
    lid(mesh) {
      into(pivots.search.lid, mesh, -2.185, 1.0268, .285, (m) => (m.rotation.set(Math.PI, .6, 0)));
    },
    // Behind the card on the end of the first range of shelving.
    label(mesh) {
      mesh.children[0].rotation.set(0, 0, 0);
      mesh.position.set(W.wheelX(0) + .052, 1.599, -6.0925);
      mesh.rotation.z = -.37;
      parts["range-0"].add(mesh);
    },
    // Taped to the hub of the left-hand reel, under the last turns of tape.
    reel(mesh) {
      mesh.children[0].rotation.set(0, 0, 0);
      mesh.position.set(.028, .024, .0062);
      mesh.rotation.z = .5;
      const tape = tab(.016, .044);
      tape.position.set(-.003, 0, THICK + .0005);
      tape.rotation.z = 1.1;
      mesh.add(tape);
      pivots.reels[0].add(mesh);
    },
  };

  // ---- By hand -------------------------------------------------------------
  const plane = new T.Plane(new T.Vector3(0, 1, 0), -.9825);
  const hit = new T.Vector3();
  function under(ray) {
    return ray.ray.intersectPlane(plane, hit) && board.worldToLocal(hit);
  }
  function pieceAt(ray) {
    const p = under(ray);
    if (!p) return -1;
    let best = -1, near = .021;
    loose.forEach((o, k) => {
      const d = Math.hypot(p.x - o.x, p.z - o.z);
      if (o.mesh.visible && d < near) [best, near] = [k, d];
    });
    return best;
  }
  function drag(k, ray) {
    const p = under(ray), o = loose[k];
    if (!p || !o) return;
    o.held = true;
    o.x = Math.max(-.29, Math.min(.44, p.x));
    o.z = Math.max(-.33, Math.min(.31, p.z));
    o.to = [o.x, o.z];
  }
  // Let go: the hole it's over, or -1 to leave it lying there.
  function drop(k, ray) {
    drag(k, ray);
    const o = loose[k];
    o.held = false;
    return J.GAP_COLS.findIndex((_, g) => {
      const [x, y] = middle(g);
      return holes[g].visible && Math.hypot(o.x - x, o.z + y) < .0135;
    });
  }
  function back(k) {
    const o = loose[k];
    if (!o) return;
    o.held = false;
    o.to = [...SLOTS[k]];
  }
  function reset() {
    loose.forEach((o, k) => {
      o.held = false;
      [o.x, o.z] = o.to = [...SLOTS[k]];
    });
  }

  const ease = W.ease;
  // The things that move by themselves. True while anything still is.
  function step(dt) {
    let moving = false;
    const goal = turning ? 1 : 0;
    if (flip !== goal) {
      flip = advance(flip, goal, dt / 1.05);
      moving = true;
    }
    for (const o of loose) {
      const lift = advance(o.lift, o.held ? 1 : 0, dt * 9);
      const x = advance(o.x, o.to[0], dt * .55), z = advance(o.z, o.to[1], dt * .55);
      const by = Math.atan2(Math.sin(o.turn - o.angle), Math.cos(o.turn - o.angle));
      const angle = Math.abs(by) < .001 ? o.angle : o.angle + advance(0, by, dt * 11);
      if (lift !== o.lift || x !== o.x || z !== o.z || angle !== o.angle) moving = true;
      Object.assign(o, { lift, x, z, angle });
    }
    return moving;
  }

  function update(s, c, pose, light) {
    if (c.seed !== cutFor) cut(c);
    faceMat.color.setScalar(light);
    cardMat.color.setRGB(.60, .585, .54).multiplyScalar(Math.min(1.35, light));
    backMat.color.setScalar(Math.min(1.25, .35 + light * .5));
    holeMat.color.set("rgb(206, 203, 196)").multiplyScalar(Math.min(1, .36 + light * .4));
    const t = ease(flip);
    strip.rotation.z = Math.PI * t;
    strip.position.y = .062 * Math.sin(Math.PI * Math.min(1, flip * 1.02)) + .0062 * t;
    fills.forEach((fill, g) => {
      const placed = !!s.placed?.includes(g);
      fill.visible = placed;
      backs[g].visible = placed && flip > .001;
      holes[g].visible = !placed || flip > .001;
    });
    loose.forEach((o, k) => {
      const on = !!pose.atPuzzle && s.items.includes("piece-" + k) && s.placed[k] < 0;
      o.turn = -((c.pieces[k].turn + (s.turned?.[k] || 0)) % 4) * Math.PI / 2;
      if (on && !o.mesh.visible) o.angle = o.turn;
      o.mesh.visible = o.shadow.visible = on;
      o.mesh.position.set(o.x, .0007 + .0105 * o.lift + (Math.hypot(o.x - SLOTS[k][0], o.z - SLOTS[k][1]) > .001 && o.x < .30 ? .0026 : 0), o.z);
      o.mesh.rotation.y = o.angle;
      o.shadow.position.set(o.x - .002 - .006 * o.lift, o.x < .30 ? .0034 : .0005, o.z + .002 + .004 * o.lift);
      o.shadow.scale.setScalar(1 + .3 * o.lift);
    });
    for (const { k, where, mesh } of hiding)
      mesh.visible = !s.items.includes("piece-" + k) &&
        (where === "label" ? !!pose.labelPiece : where === "lid" ? pose.search.liner > .02 : where === "reel" ? !!s.proof?.restored : true);
  }
  return {
    update, step, pieceAt, drag, drop, back, reset,
    turn(on) { turning = on; },
  };
}
