// The Ghost Print Job: the aides' lighthouse jigsaw on the puzzle table.
//
// The dialog shows one corner of the sky up close: six pieces across and
// four down, cut from the same picture as the puzzle on the table. Four
// pieces of the second row are missing. Jess took them out in May 2006 and
// wrote the copier's PIN across their backs while they were still joined,
// so the digits only read once the pieces are back in the right holes and
// the strip is turned over.
//
// Pure functions: makeCase() calls cut() for the seeded shapes, and story.js
// and main.js call the drawing helpers. Nothing here touches the page.

export const COLS = 6;
export const ROWS = 4;
export const GAP_ROW = 1;
export const GAP_COLS = [1, 2, 3, 4];
export const U = 100; // one piece, in SVG units
export const PICTURE = "assets/media/jigsaw.webp";

// A seeded cut. Every inside edge has a tab that bulges one way or the
// other, a little off centre, big or small. Retries until the four missing
// pieces can't be mistaken for each other at any turn, and none of them
// looks the same turned as it does upright.
export function cut(r) {
  for (let tries = 0; tries < 400; tries++) {
    const edge = () => ({ s: r() < 0.5 ? 1 : -1, o: (r() - 0.5) * 0.2, z: r() < 0.5 ? 1 : 0.78 });
    // v[row][col]: the edge on the left of (col, row), col 1..5.
    // h[row][col]: the edge above (col, row), row 1..3.
    const v = [...Array(ROWS)].map(() => [...Array(COLS)].map((_, col) => (col ? edge() : null)));
    const h = [...Array(ROWS)].map((_, row) => [...Array(COLS)].map(() => (row ? edge() : null)));
    const cuts = { v, h };
    const sigs = GAP_COLS.map((col) => signature(cuts, col, GAP_ROW));
    const turns = (sig) => [0, 1, 2, 3].map((t) => key(rotate(sig, t)));
    const ok =
      sigs.every((sig) => new Set(turns(sig)).size === 4) &&
      sigs.every((a, i) => sigs.every((b, j) => i === j || !turns(b).includes(key(a))));
    if (ok) return cuts;
  }
  throw new Error("no cut");
}

// A piece's four sides, clockwise from the top: +z means a tab out,
// -z a hole in, 0 a straight edge.
export function sides(cuts, col, row) {
  const top = row ? -cuts.h[row][col].s * cuts.h[row][col].z : 0;
  const bottom = row < ROWS - 1 ? cuts.h[row + 1][col].s * cuts.h[row + 1][col].z : 0;
  const left = col ? -cuts.v[row][col].s * cuts.v[row][col].z : 0;
  const right = col < COLS - 1 ? cuts.v[row][col + 1].s * cuts.v[row][col + 1].z : 0;
  return [top, right, bottom, left];
}
export const signature = (cuts, col, row) => sides(cuts, col, row);
// Turning a piece a quarter clockwise moves its top to its right.
export const rotate = (sig, t) => sig.map((_, i) => sig[(i - t + 4 * 4) % 4]);
const key = (sig) => sig.map((x) => x.toFixed(2)).join(",");
// Does a piece, turned t quarters, fit the hole at gap g?
export function fits(cuts, piece, t, g) {
  const want = key(sides(cuts, GAP_COLS[g], GAP_ROW));
  return key(rotate(sides(cuts, GAP_COLS[piece], GAP_ROW), t)) === want;
}

// One side of a piece from p0 to p1. bulge > 0 pushes the tab out of the
// piece (to the left of travel, since the outline runs clockwise in SVG's
// y-down space), < 0 pulls a hole in.
function side(p0, p1, bulge, off) {
  const dx = (p1[0] - p0[0]) / U,
    dy = (p1[1] - p0[1]) / U;
  const nx = dy,
    ny = -dx;
  const at = (t, n) => {
    const x = p0[0] + (dx * t + nx * n * bulge) * U;
    const y = p0[1] + (dy * t + ny * n * bulge) * U;
    return x.toFixed(2) + " " + y.toFixed(2);
  };
  if (!bulge) return "L" + at(1, 0);
  const o = off;
  return (
    "L" + at(0.36 + o, 0) +
    "C" + at(0.41 + o, 0) + "," + at(0.43 + o, 0.05) + "," + at(0.39 + o, 0.11) +
    "C" + at(0.33 + o, 0.2) + "," + at(0.39 + o, 0.3) + "," + at(0.5 + o, 0.3) +
    "C" + at(0.61 + o, 0.3) + "," + at(0.67 + o, 0.2) + "," + at(0.61 + o, 0.11) +
    "C" + at(0.57 + o, 0.05) + "," + at(0.59 + o, 0) + "," + at(0.64 + o, 0) +
    "L" + at(1, 0)
  );
}
// The outline of the piece at (col, row), in picture units.
export function outline(cuts, col, row) {
  const x = col * U,
    y = row * U;
  const [top, right, bottom, left] = sides(cuts, col, row);
  const o = (e) => (e ? e.o : 0);
  const hT = row ? cuts.h[row][col] : null;
  const hB = row < ROWS - 1 ? cuts.h[row + 1][col] : null;
  const vL = col ? cuts.v[row][col] : null;
  const vR = col < COLS - 1 ? cuts.v[row][col + 1] : null;
  return (
    "M" + x + " " + y +
    side([x, y], [x + U, y], top, o(hT)) +
    side([x + U, y], [x + U, y + U], right, o(vR)) +
    // The bottom and left run backwards, so their offsets flip to stay
    // where the neighbour's matching side has them.
    side([x + U, y + U], [x, y + U], bottom, -o(hB)) +
    side([x, y + U], [x, y], left, -o(vL)) +
    "Z"
  );
}

// The PIN across the backs, in the strip's own space as seen face down.
// The strip spans x from GAP_COLS[0]*U to (last+1)*U; face down, each
// piece sits mirrored about the strip's middle.
export const stripMid = ((GAP_COLS[0] + GAP_COLS.at(-1) + 1) * U) / 2;
export function backWriting(pin) {
  // Small enough to sit between the notches top and bottom, which belong
  // to pieces outside the strip, and spread across all four pieces.
  const y = GAP_ROW * U + U * 0.67;
  const x0 = GAP_COLS[0] * U;
  return (
    '<g class="jess-ink" transform="rotate(-2 ' + stripMid + " " + (GAP_ROW * U + U / 2) + ')">' +
    pin
      .split("")
      .map((d, i) => '<text x="' + (x0 + U * (0.72 + i * 0.86)) + '" y="' + y + '">' + d + "</text>")
      .join("") +
    "</g>"
  );
}
// Face down, a piece's outline mirrored about the strip's middle.
export const mirror = 'transform="translate(' + 2 * stripMid + ' 0) scale(-1 1)"';

// ---- Drawing -------------------------------------------------------------
// The picture behind the 6 x 4 corner, with a margin to the west and south
// where the rest of the puzzle carries on. The view adds a little bare
// table above and to the east, past the puzzle's straight edges.
export const PIC = { x: -40, y: 0, w: COLS * U + 40, h: ROWS * U + 40 };
export const VIEW = { x: -40, y: -36, w: COLS * U + 76, h: ROWS * U + 76 };
export function picture(clip) {
  return (
    '<image href="' + PICTURE + '" x="' + PIC.x + '" y="' + PIC.y + '" width="' + PIC.w + '" height="' + PIC.h +
    '" preserveAspectRatio="none"' + (clip ? ' clip-path="url(#' + clip + ')"' : "") + " />"
  );
}
const home = (k, c) => [GAP_COLS[c.pieces[k].gap], GAP_ROW];
const centre = (col, row) => [(col + 0.5) * U, (row + 0.5) * U];

// One loose piece, face up, turned `t` quarter turns: a small square SVG.
export function pieceFront(c, k, t, id) {
  const [col, row] = home(k, c);
  const [cx, cy] = centre(col, row);
  const pad = U * 0.36;
  return (
    '<svg class="piece" viewBox="' + (col * U - pad) + " " + (row * U - pad) + " " + (U + 2 * pad) + " " + (U + 2 * pad) + '" aria-hidden="true">' +
    '<defs><clipPath id="' + id + '"><path d="' + outline(c.cuts, col, row) + '"/></clipPath></defs>' +
    '<g transform="rotate(' + t * 90 + " " + cx + " " + cy + ')">' +
    picture(id) +
    '<path class="edge" d="' + outline(c.cuts, col, row) + '"/></g></svg>'
  );
}
// The same piece face down: grey board, and whatever bit of Jess's writing
// landed on it, turned the way it turned up.
export function pieceBack(c, k, t, id) {
  const [col, row] = home(k, c);
  const x = 2 * stripMid - (col + 1) * U;
  const [cx, cy] = centre(x / U, row);
  const pad = U * 0.36;
  return (
    '<svg class="piece back" viewBox="' + (x - pad) + " " + (row * U - pad) + " " + (U + 2 * pad) + " " + (U + 2 * pad) + '" aria-hidden="true">' +
    '<defs><clipPath id="' + id + '"><path d="' + outline(c.cuts, col, row) + '" ' + mirror + "/></clipPath></defs>" +
    '<g transform="rotate(' + -t * 90 + " " + cx + " " + cy + ')"><g clip-path="url(#' + id + ')"><rect class="board" x="' + (x - pad) + '" y="' + (row * U - pad) + '" width="' + (U + 2 * pad) + '" height="' + (U + 2 * pad) + '"/>' +
    backWriting(c.pin) +
    '</g><path class="edge" d="' + outline(c.cuts, col, row) + '" ' + mirror + "/></g></svg>"
  );
}
// The finished strip, face down: the four backs and the whole PIN.
export function stripBack(c) {
  const x0 = GAP_COLS[0] * U,
    y0 = GAP_ROW * U,
    pad = U * 0.4;
  const paths = GAP_COLS.map((col) => '<path d="' + outline(c.cuts, col, GAP_ROW) + '" ' + mirror + "/>").join("");
  return (
    '<svg class="strip" viewBox="' + (x0 - pad) + " " + (y0 - pad) + " " + (GAP_COLS.length * U + 2 * pad) + " " + (U + 2 * pad) +
    '" role="img" aria-label="The four pieces face down, joined, with digits written across them in purple gel pen: ' + c.pin.split("").join(" ") + '">' +
    '<defs><clipPath id="jz-strip">' + paths + "</clipPath></defs>" +
    '<g clip-path="url(#jz-strip)"><rect class="board" x="' + (x0 - pad) + '" y="' + (y0 - pad) + '" width="' + (GAP_COLS.length * U + 2 * pad) + '" height="' + (U + 2 * pad) + '"/>' +
    backWriting(c.pin) + '</g><g class="edges">' + paths + "</g></svg>"
  );
}

// ---- The whole puzzle on the table ----------------------------------------
// 23 x 25 pieces, 0.56 x 0.6 m. The dialog's corner is its top right: the
// corner's column j is the puzzle's column CORNER_COL + j, rows the same,
// so the four holes on the table are the game's own holes, cut the same.
export const BIG = { cols: 23, rows: 25, w: 0.56, h: 0.6 };
export const CORNER_COL = BIG.cols - COLS;
export const FACE = "assets/media/jigsaw-face.webp";
// Every edge of the big puzzle: a fixed cut, with this game's corner laid in.
export function bigCut(c) {
  let a = 0x51ed27 >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const edge = () => ({ s: r() < 0.5 ? 1 : -1, o: (r() - 0.5) * 0.2, z: r() < 0.5 ? 1 : 0.78 });
  const v = [...Array(BIG.rows)].map(() => [...Array(BIG.cols)].map((_, col) => (col ? edge() : null)));
  const h = [...Array(BIG.rows)].map((_, row) => [...Array(BIG.cols)].map(() => (row ? edge() : null)));
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) {
      if (col && c.cuts.v[row][col]) v[row][CORNER_COL + col] = c.cuts.v[row][col];
      if (row && c.cuts.h[row][col]) h[row][CORNER_COL + col] = c.cuts.h[row][col];
    }
  return { v, h };
}
function bez(p, t) {
  const u = 1 - t;
  return [0, 1].map((k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]);
}
// The same curve as side() above, as points: [t along, n out].
function sidePoints(bulge, o, steps) {
  if (!bulge) return [[0, 0]];
  const segs = [
    [[0.36 + o, 0], [0.41 + o, 0], [0.43 + o, 0.05], [0.39 + o, 0.11]],
    [[0.39 + o, 0.11], [0.33 + o, 0.2], [0.39 + o, 0.3], [0.5 + o, 0.3]],
    [[0.5 + o, 0.3], [0.61 + o, 0.3], [0.67 + o, 0.2], [0.61 + o, 0.11]],
    [[0.61 + o, 0.11], [0.57 + o, 0.05], [0.59 + o, 0], [0.64 + o, 0]],
  ];
  const pts = [[0, 0]];
  segs.forEach((seg, j) => {
    for (let i = j ? 1 : 0; i <= steps; i++) pts.push(bez(seg, i / steps));
  });
  return pts;
}
// A piece of the big puzzle as a closed ring of [x, y] in piece units, y
// down, clockwise, like outline().
export function piecePoints(cuts, col, row, steps = 4) {
  const { cols, rows } = BIG;
  const e = (x) => x || { s: 0, o: 0, z: 0 };
  const hT = row ? e(cuts.h[row][col]) : e(),
    hB = row < rows - 1 ? e(cuts.h[row + 1][col]) : e(),
    vL = col ? e(cuts.v[row][col]) : e(),
    vR = col < cols - 1 ? e(cuts.v[row][col + 1]) : e();
  const runs = [
    [[col, row], [col + 1, row], -hT.s * hT.z, hT.o],
    [[col + 1, row], [col + 1, row + 1], vR.s * vR.z, vR.o],
    [[col + 1, row + 1], [col, row + 1], hB.s * hB.z, -hB.o],
    [[col, row + 1], [col, row], -vL.s * vL.z, -vL.o],
  ];
  const out = [];
  for (const [p0, p1, bulge, o] of runs) {
    const dx = p1[0] - p0[0],
      dy = p1[1] - p0[1];
    for (const [t, n] of sidePoints(bulge, o, steps)) out.push([p0[0] + dx * t + dy * n * bulge, p0[1] + dy * t - dx * n * bulge]);
  }
  return out;
}
