// What can be seen from where you stand. The wing is nine rooms joined by
// doorways, and most of it is behind a wall at any moment. From the eye,
// each doorway opens a wedge of the plan; a piece in another room is drawn
// only if it stands inside the wedge (or wedges) that lead to it. Worked
// in the plan (Blender x, y; Three's x, -z). Rooms: art/second_copy/shared.py.
const g = (x0, y0) => [x0, y0, x0 + 8.2, y0 + 7.6];
export const ROOMS = {
  hall: [-4, 0, 4, 24],
  g1: g(-12.6, 16.2),
  g2: g(-12.6, 8.2),
  g3: g(-12.6, 0.2),
  g4: g(4.4, 16.2),
  g5: g(4.4, 8.2),
  g6: g(4.4, 0.2),
  rotunda: [-6.6, 24.4, 6.6, 37.5],
  storage: [-3.2, 37.6, 3.4, 46],
};
// Each doorway by its two faces, as segments across the opening.
const side = (x, y) => [
  [x * 4, y - 1.1, x * 4, y + 1.1],
  [x * 4.4, y - 1.1, x * 4.4, y + 1.1],
];
const DOORS = [
  ["hall", "g1", side(-1, 20)],
  ["hall", "g2", side(-1, 12)],
  ["hall", "g3", side(-1, 4)],
  ["hall", "g4", side(1, 20)],
  ["hall", "g5", side(1, 12)],
  ["hall", "g6", side(1, 4)],
  ["hall", "rotunda", [[-1.5, 24, 1.5, 24], [-1.5, 24.9, 1.5, 24.9]]],
  ["rotunda", "storage", [[-0.5, 37.38, 0.5, 37.38], [-0.5, 37.68, 0.5, 37.68]]],
];
const MARGIN = 0.3; // walls belong to the rooms they stand between

function roomAt(x, y) {
  let best = "hall",
    near = Infinity;
  for (const [name, [x0, y0, x1, y1]] of Object.entries(ROOMS)) {
    const d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));
    if (d < near) [near, best] = [d, name];
  }
  return best;
}
// The two edges of the wedge from (x, y) through a segment, as inward
// half-planes [nx, ny]; none when the eye is all but in the opening.
function edges(x, y, [ax, ay, bx, by]) {
  const across = Math.hypot(bx - ax, by - ay);
  const off = Math.abs((bx - ax) * (ay - y) - (by - ay) * (ax - x)) / across;
  if (off < 0.3) return [];
  const mx = (ax + bx) / 2 - x,
    my = (ay + by) / 2 - y;
  return [[ax, ay], [bx, by]].map(([px, py]) => {
    let nx = -(py - y),
      ny = px - x;
    const l = Math.hypot(nx, ny) || 1;
    nx /= l;
    ny /= l;
    return nx * mx + ny * my < 0 ? [-nx, -ny] : [nx, ny];
  });
}
// The wedges into every room from (x, y): { room: [[half-planes], ...] },
// an empty list of half-planes meaning all of it.
export function wedges(x, y, storeOpen) {
  const start = roomAt(x, y);
  const out = { [start]: [[]] };
  const visit = (room, planes, passed) => {
    for (const [a, b, faces] of DOORS) {
      const next = a === room ? b : b === room ? a : null;
      if (!next || passed.includes(next)) continue;
      if ((a === "storage" || b === "storage") && !storeOpen) continue;
      // Standing in the opening, the face behind you no longer frames it.
      const [near, far] = next === b ? faces : [faces[1], faces[0]];
      const dx = far[0] + far[2] - near[0] - near[2],
        dy = far[1] + far[3] - near[1] - near[3];
      const ahead = faces.filter((f) => ((f[0] + f[2]) / 2 - x) * dx + ((f[1] + f[3]) / 2 - y) * dy > 0);
      // Can any of the opening be seen through the doorways so far?
      const open = ahead.every(([ax, ay, bx, by]) => planes.every(([nx, ny]) => Math.max(nx * (ax - x) + ny * (ay - y), nx * (bx - x) + ny * (by - y)) > 0));
      if (!open) continue;
      const through = planes.concat(...ahead.map((f) => edges(x, y, f)));
      (out[next] ??= []).push(through);
      visit(next, through, passed.concat(next));
    }
  };
  visit(start, [], [start]);
  return out;
}

export function sight(meshes, groups) {
  // Where each piece stands: its circle on the plan and the rooms it's in.
  const pieces = meshes.map((mesh) => {
    const b = mesh.geometry.boundingBox;
    const [x0, x1, y0, y1] = [b.min.x, b.max.x, -b.max.z, -b.min.z];
    const rooms = Object.keys(ROOMS).filter((k) => {
      const r = ROOMS[k];
      return x1 > r[0] - MARGIN && x0 < r[2] + MARGIN && y1 > r[1] - MARGIN && y0 < r[3] + MARGIN;
    });
    return { item: mesh, x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: Math.hypot(x1 - x0, y1 - y0) / 2, rooms };
  });
  for (const item of groups) {
    const { x, z } = item.position;
    pieces.push({ item, x, y: -z, r: 1.8, rooms: [roomAt(x, -z)] });
  }
  let was = "";
  function look(px, pz, storeOpen) {
    const key = px.toFixed(2) + pz.toFixed(2) + storeOpen;
    if (key === was) return;
    was = key;
    const y = -pz;
    const seen = wedges(px, y, storeOpen);
    for (const p of pieces)
      p.item.visible = !p.rooms.length || p.rooms.some((k) => seen[k]?.some((planes) => planes.every(([nx, ny]) => nx * (p.x - px) + ny * (p.y - y) > -p.r - 0.05)));
  }
  // Everything, for tests.
  look.all = () => {
    was = "";
    for (const p of pieces) p.item.visible = true;
  };
  return look;
}
