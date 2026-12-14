// Reusable procedural-craft helpers for browser-side Three.js props: canvas
// textures, seeded noise, materials, rounded geometry and contact shadows.
// Extracted unchanged from archiveCurios.js. Import with a relative path so the
// offline packer picks it up.
import * as T from "../../vendor/three.module.min.js";

export const tau = Math.PI * 2;
let anisotropy = 8;
// Maximum anisotropy for textures made by canvasMap (call before building).
export function setAnisotropy(n) {
  anisotropy = n;
}
export const getAnisotropy = () => anisotropy;
// Paint in layout units and supersample by k so text stays crisp.
export function canvasMap(w, h, paint, k = 3, colour = true) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * k);
  canvas.height = Math.round(h * k);
  const ctx = canvas.getContext("2d");
  ctx.scale(k, k);
  paint(ctx, w, h);
  const tex = new T.CanvasTexture(canvas);
  if (colour) tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}
export function seeded(seed) {
  let n = seed;
  return () => ((n = (n * 16807) % 2147483647) / 2147483647);
}
// Fine speckle for paper tooth, leather grain and ash.
export function speckle(ctx, w, h, count, colours, size, seed) {
  const rand = seeded(seed);
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colours[Math.floor(rand() * colours.length)];
    const s = size * (0.4 + rand());
    ctx.beginPath();
    ctx.arc(rand() * w, rand() * h, s, 0, tau);
    ctx.fill();
  }
}
export const standard = (color, metalness = 0.05, roughness = 0.6, props = {}) =>
  new T.MeshStandardMaterial({ color, metalness, roughness, ...props });
export const printed = (map, roughness = 0.82, props = {}) =>
  new T.MeshStandardMaterial({ map, roughness, metalness: 0, ...props });
export function add(parent, mesh, x = 0, y = 0, z = 0) {
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
export function mesh(geometry, material) {
  return new T.Mesh(geometry, material);
}
export function lathe(points, segments = 64) {
  return new T.LatheGeometry(
    points.map(([r, y]) => new T.Vector2(r, y)),
    segments,
  );
}
export function roundedShape(w, h, r) {
  const a = w / 2,
    b = h / 2;
  const s = new T.Shape();
  s.moveTo(-a + r, -b);
  s.lineTo(a - r, -b);
  s.quadraticCurveTo(a, -b, a, -b + r);
  s.lineTo(a, b - r);
  s.quadraticCurveTo(a, b, a - r, b);
  s.lineTo(-a + r, b);
  s.quadraticCurveTo(-a, b, -a, b - r);
  s.lineTo(-a, -b + r);
  s.quadraticCurveTo(-a, -b, -a + r, -b);
  return s;
}
// A box with softly rounded edges, centred on the origin like BoxGeometry.
// Material group 0 is the front and back faces, group 1 the sides.
export function softBox(w, h, d, r) {
  const bevel = Math.min(r, d / 2 - 1e-4, w / 2 - 1e-4, h / 2 - 1e-4);
  const g = new T.ExtrudeGeometry(
    roundedShape(w - bevel * 2, h - bevel * 2, Math.max(1e-4, bevel * 0.6)),
    {
      depth: d - bevel * 2,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 4,
      curveSegments: 6,
    },
  );
  g.translate(0, 0, -(d - bevel * 2) / 2);
  // Extrude UVs are in shape units. Map the front and back 0..1 across
  // the box, and project the sides along whichever axis they face.
  g.computeVertexNormals();
  const uv = g.attributes.uv,
    pos = g.attributes.position,
    n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const x = pos.getX(i) / w + 0.5,
      y = pos.getY(i) / h + 0.5,
      z = pos.getZ(i) / d + 0.5;
    const ax = Math.abs(n.getX(i)),
      ay = Math.abs(n.getY(i)),
      az = Math.abs(n.getZ(i));
    if (az >= ax && az >= ay) uv.setXY(i, x, y);
    else if (ax >= ay) uv.setXY(i, z * (d / h), y);
    else uv.setXY(i, x, z * (d / w));
  }
  return g;
}
// A picture frame moulding: a rounded rectangle with a hole, bevelled.
export function frameGeometry(w, h, border, depth) {
  const outer = roundedShape(w, h, 0.002);
  outer.holes.push(roundedShape(w - border * 2, h - border * 2, 0.001));
  const g = new T.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelSize: border * 0.32,
    bevelThickness: depth * 0.6,
    bevelSegments: 5,
    curveSegments: 4,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}
const shadowMap = canvasMap(
  64,
  64,
  (ctx, w) => {
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, "rgba(0,0,0,.6)");
    g.addColorStop(0.5, "rgba(0,0,0,.3)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  },
  1,
  false,
);
const shadowMaterial = new T.MeshBasicMaterial({
  map: shadowMap,
  transparent: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
});
export function contact(parent, w, d, x = 0, z = 0) {
  const m = mesh(new T.PlaneGeometry(w, d), shadowMaterial);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.0006, z);
  m.renderOrder = 1;
  parent.add(m);
  return m;
}
export function nameAll(group) {
  group.traverse((o) => {
    if (o.isMesh && o.material !== shadowMaterial) o.name = group.name;
  });
}
// Body text for newsprint and forms. Real words, so it reads up close.
export function lines(ctx, x, y, w, rows, gap, font, seed = 1) {
  const rand = seeded(seed * 7919 + 13);
  ctx.font = font;
  const vocab = (
    "the of shipping to and wharf company by tide its lighter master cargo " +
    "notice insurers voyage said board yesterday port authority steamer " +
    "crew owners basin dock reported Thames weather Lloyd’s survey hull"
  ).split(" ");
  for (let r = 0; r < rows; r++) {
    let line = "";
    const limit = w * (r % 9 === 8 ? 0.5 : 1);
    for (;;) {
      const next = line + vocab[Math.floor(rand() * vocab.length)] + " ";
      if (ctx.measureText(next).width > limit) break;
      line = next;
    }
    ctx.fillText(line.trim(), x, y + r * gap);
  }
}
export function paperTooth(ctx, w, h, seed, strength = 0.05) {
  speckle(
    ctx,
    w,
    h,
    w * h * 0.06,
    ["rgba(90,70,40," + strength + ")", "rgba(255,250,235," + strength + ")"],
    0.35,
    seed,
  );
}
