// Hero objects are shared by the walkable set and the inspection table.
import * as T from "../../vendor/three.module.min.js";
import {
  add,
  mesh,
  softBox,
  frameGeometry,
  lathe,
  standard,
  printed,
  canvasMap,
  nameAll,
  paperTooth,
  contact,
  seeded,
} from "../kit/craft.js";
import { GRAINS } from "./grains.js";

function label(text, sub, color, ink) {
  return canvasMap(
    320,
    110,
    (ctx, w, h) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.textAlign = "center";
      ctx.font = "bold 31px Georgia";
      ctx.fillText(text, 160, 49);
      ctx.font = "bold 21px Georgia";
      ctx.fillText(sub, 160, 84);
      paperTooth(ctx, w, h, 205, 0.35);
    },
    2,
  );
}
const curve = (path, r, mat) =>
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p))), 30, r, 10), mat);

export function prize() {
  const g = new T.Group();
  g.name = "trophy";
  const silver = standard(0xe7e1d5, 0.9, 0.214);
  const patina = standard(0x7a6b55, 0.8, 0.37);
  const base = standard(0x241812, 0.15, 0.24);
  const stripe = (r, y, h, mat) => add(g, mesh(new T.CylinderGeometry(r, r, h, 64), mat), 0, y, 0);
  add(
    g,
    mesh(
      lathe([
        [0, 0.0],
        [0.059, 0],
        [0.06, 0.004],
        [0.06, 0.01],
        [0.058, 0.013],
        [0.054, 0.016],
        [0.054, 0.021],
        [0.051, 0.023],
        [0.051, 0.064],
        [0.055, 0.067],
        [0.055, 0.071],
        [0.052, 0.074],
        [0, 0.074],
      ]),
      base,
    ),
  );
  stripe(0.054, 0.019, 0.002, silver);
  stripe(0.054, 0.067, 0.002, patina);
  add(
    g,
    mesh(
      lathe(
        [
          [0, 0.074],
          [0.042, 0.074],
          [0.041, 0.079],
          [0.032, 0.081],
          [0.029, 0.085],
          [0.024, 0.088],
          [0.017, 0.099],
          [0.014, 0.117],
          [0.014, 0.125],
          [0.019, 0.129],
          [0.019, 0.133],
          [0.013, 0.136],
          [0.017, 0.151],
          [0.024, 0.158],
          [0.042, 0.166],
          [0.053, 0.176],
          [0.059, 0.19],
          [0.063, 0.206],
          [0.065, 0.229],
          [0.066, 0.255],
          [0.068, 0.265],
          [0.071, 0.267],
          [0.071, 0.271],
          [0.069, 0.273],
          [0.066, 0.27],
          [0.063, 0.256],
          [0.062, 0.23],
          [0.059, 0.206],
          [0.053, 0.186],
          [0.044, 0.174],
          [0.028, 0.167],
          [0, 0.163],
        ],
        80,
      ),
      silver,
    ),
  );
  for (const [r, y] of [
    [0.041, 0.078],
    [0.018, 0.13],
    [0.063, 0.206],
    [0.066, 0.255],
    [0.07, 0.27],
  ]) {
    add(g, mesh(new T.TorusGeometry(r, 0.0015, 8, 64), patina), 0, y, 0).rotation.x = Math.PI / 2;
  }
  for (const s of [-1, 1]) {
    const points = [
      [0.066, 0.252],
      [0.086, 0.272],
      [0.108, 0.27],
      [0.112, 0.252],
      [0.102, 0.235],
      [0.08, 0.211],
      [0.071, 0.19],
      [0.055, 0.181],
    ];
    add(
      g,
      curve(
        points.map(([x, y]) => [s * x, y, 0]),
        0.0047,
        silver,
      ),
    );
    add(
      g,
      curve(
        [
          [s * 0.11, 0.26, 0],
          [s * 0.101, 0.255, 0],
          [s * 0.097, 0.26, 0],
          [s * 0.102, 0.264, 0],
        ],
        0.0024,
        patina,
      ),
    );
    for (const [x, y] of [points[0], points.at(-1)]) {
      add(g, mesh(new T.SphereGeometry(0.009, 16, 10), silver), s * x, y, 0);
    }
  }
  // The plate wraps around the plinth instead of floating in front.
  const face = label("HOLLOW COUNTY", "SPELLING   •   1947", "#c9b38d", "#3a281d");
  const plate = new T.CylinderGeometry(0.0517, 0.0517, 0.032, 32, 1, true, -0.95, 1.9);
  add(g, mesh(plate, printed(face, 0.32, { metalness: 0.42 })), 0, 0.044, 0);
  const felt = standard(0x162c24, 0.02, 0.91);
  stripe(0.051, -0.0005, 0.001, felt);
  const mark = printed(null, 0.46, { metalness: 0.27 });
  const tag = add(g, mesh(new T.PlaneGeometry(0.081, 0.029), mark), 0, -0.0013, 0);
  tag.rotation.x = Math.PI / 2;
  g.userData.stamp = (code) => {
    mark.map?.dispose();
    mark.map = label(code, "PROPERTY   /   P.H.S.", "#b7a582", "#281a11");
    mark.needsUpdate = true;
  };
  nameAll(g);
  return g;
}

// Stove enamel on tinplate that has been under a floor since 1947: dull in
// patches, scuffed to bright metal, with a freckle of rust in the scratches.
function enamelled(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 vTinAt;\nvoid main() {")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  vTinAt = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `varying vec3 vTinAt;${GRAINS}\nvoid main() {`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float close = 1. - smoothstep(1.4, 5., length(vViewPosition));
        float handled = .6 * grains(vTinAt * 14.) + .4 * grains(vTinAt * 47.);
        float peel = .5 * grains(vTinAt * vec3(61., 74., 58.) + 9.) + .32 * grains(vTinAt * vec3(190., 170., 210.)) + .18 * grains(vTinAt * 620.);
        float chip = smoothstep(.8, .815, peel + .06 * handled);
        float scratch = smoothstep(.8, .9, grains(vec3(vTinAt.x * 30. + vTinAt.z * 900. + vTinAt.y * 700., vTinAt.y * 14., vTinAt.x * 340.))) * smoothstep(.5, .62, grains(vTinAt * 23. + 5.)) * close;
        float speck = grains(vTinAt * 1400.);
        diffuseColor.rgb *= .8 + .42 * handled + .1 * (speck - .5) * close;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .32, .29), .4 * scratch);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.15, .07, .035), vec3(.24, .23, .2), smoothstep(.45, .7, grains(vTinAt * 260.))), chip);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + .34 * (handled - .42) + .2 * chip + .07 * (speck - .5), .2, 1.);`,
      );
  };
  material.customProgramCacheKey = () => "enamelled tin";
  return material;
}

export function tin() {
  const g = new T.Group();
  g.name = "capsule";
  const green = enamelled(standard("#354f41", 0.3, 0.44));
  const edge = standard("#766b51", 0.65, 0.38);
  const brass = standard("#c49352", 0.66, 0.31);
  const panel = new T.MeshStandardMaterial({ roughness: 0.64, metalness: 0.16 });
  const block = (p, m, w, h, d, x, y, z) =>
    add(p, mesh(softBox(w, h, d, Math.min(0.004, d * 0.25, h * 0.25, w * 0.25)), m), x, y, z);
  block(g, green, 0.3, 0.012, 0.4, 0, -0.114, 0);
  for (const sign of [-1, 1]) {
    block(g, green, 0.01, 0.206, 0.398, sign * 0.145, -0.009, 0);
    block(g, green, 0.284, 0.206, 0.01, 0, -0.009, sign * 0.195);
    block(g, edge, 0.014, 0.008, 0.4, sign * 0.145, 0.094, 0);
    block(g, edge, 0.284, 0.008, 0.014, 0, 0.094, sign * 0.195);
    for (const x of [-0.135, 0.135]) {
      block(g, edge, 0.022, 0.21, 0.005, x, -0.01, sign * 0.201);
      for (const y of [-0.096, 0.077]) add(g, mesh(new T.SphereGeometry(0.004, 10, 6), brass), x, y, sign * 0.204);
    }
  }
  add(g, mesh(new T.PlaneGeometry(0.15, 0.12), panel), 0, -0.022, 0.201);
  const lid = add(g, new T.Group(), 0, 0.103, -0.2);
  block(lid, green, 0.308, 0.026, 0.407, 0, 0.001, 0.2);
  block(lid, edge, 0.311, 0.004, 0.409, 0, -0.01, 0.2);
  block(lid, brass, 0.038, 0.04, 0.007, 0, -0.014, 0.206 + 0.2);
  add(
    lid,
    curve(
      [
        [-0.055, 0.016, 0.2],
        [-0.045, 0.044, 0.2],
        [0.045, 0.044, 0.2],
        [0.055, 0.016, 0.2],
      ],
      0.005,
      edge,
    ),
  );
  for (const x of [-0.055, 0.055]) block(lid, brass, 0.028, 0.007, 0.032, x, 0.017, 0.2);
  // Stiffening beads pressed into the lid and the sides, and a rolled rim.
  const bead = (p, w, h, x, y, z, rx, ry) => {
    const frame = add(p, mesh(frameGeometry(w, h, 0.0065, 0.0008), green), x, y, z);
    frame.rotation.set(rx, ry, 0);
  };
  bead(lid, 0.258, 0.357, 0, 0.0138, 0.2, -Math.PI / 2, 0);
  for (const s of [-1, 1]) bead(g, 0.33, 0.15, s * 0.1498, -0.01, 0, 0, (s * Math.PI) / 2);
  bead(g, 0.23, 0.15, 0, -0.01, -0.1998, 0, Math.PI);
  for (const s of [-1, 1]) {
    const along = add(lid, mesh(new T.CylinderGeometry(0.0034, 0.0034, 0.407, 12), green), s * 0.1545, -0.0125, 0.2);
    along.rotation.x = Math.PI / 2;
    const across = add(lid, mesh(new T.CylinderGeometry(0.0034, 0.0034, 0.309, 12), green), 0, -0.0125, 0.2 + s * 0.2035);
    across.rotation.z = Math.PI / 2;
  }
  // Two knuckled hinges along the back.
  for (const x of [-0.085, 0.085]) {
    block(g, edge, 0.044, 0.03, 0.003, x, 0.079, -0.2015);
    for (const k of [-1, 0, 1]) {
      const knuckle = add(g, mesh(new T.CylinderGeometry(0.0046, 0.0046, 0.0135, 14), k ? edge : brass), x + k * 0.0145, 0.098, -0.2055);
      knuckle.rotation.z = Math.PI / 2;
    }
  }
  // A lifting tray of letters with a card in Avery's hand.
  const rand = seeded(7);
  const papers = ["#d4b690", "#ddd1b4", "#b9af93", "#c9bfa8"].map((c) => standard(c, 0, 0.9));
  for (let i = 0; i < 16; i++) {
    const l = add(
      g,
      mesh(new T.BoxGeometry(0.223, 0.008, 0.132), papers[i % 4]),
      (rand() - 0.5) * 0.013,
      0.02 + 0.008 * Math.floor(i / 2),
      (i % 2 ? 1 : -1) * 0.082,
    );
    l.rotation.y = (rand() - 0.5) * 0.22;
  }
  const card = add(
    g,
    mesh(new T.PlaneGeometry(0.191, 0.068), printed(label("OPEN TOGETHER", "JUNE   •   1957", "#e7dbbd", "#4b3923"))),
    0,
    0.082,
    0.08,
  );
  card.rotation.set(-Math.PI / 2, 0, 0.12);
  const envelope = add(
    g,
    mesh(new T.PlaneGeometry(0.18, 0.066), printed(label("SCORECARD", "COUNTY   •   1947", "#d9c798", "#702812"))),
    0,
    0.084,
    -0.071,
  );
  envelope.rotation.set(-Math.PI / 2, 0, -0.11);
  nameAll(g);
  const shadow = contact(g, 0.55, 0.65);
  shadow.position.y = -0.119;
  return { capsule: g, capsuleFront: panel, lid, envelope };
}

export function markTin(capsuleFront, c) {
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
}
