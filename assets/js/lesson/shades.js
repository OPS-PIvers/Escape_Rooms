// Three roller shades. The last one doubles as the camera club screen.
// Contact prints, the projector and the notebook use the same emulsion.
import * as T from "../../vendor/three.module.min.js";
import { add, mesh, softBox, printed, standard, canvasMap, nameAll, seeded } from "../kit/craft.js";
import { asset } from "../archiveModel.js";

const { clamp, smoothstep, lerp } = T.MathUtils;
const side = [-1, 1];
const closed = 2.075;
const short = [0.27, 0.155, 0.353];

function ticking() {
  return canvasMap(
    512,
    768,
    (ctx, w, h) => {
      const r = seeded(221);
      const shade = ctx.createLinearGradient(0, 0, 0, h);
      shade.addColorStop(0, "#635747");
      shade.addColorStop(0.09, "#ccbd94");
      shade.addColorStop(0.38, "#d6c8a8");
      shade.addColorStop(0.96, "#a4987a");
      shade.addColorStop(1, "#7b725d");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, w, h);
      for (const i of [0, 1]) {
        ctx.save();
        ctx.translate(w * i, 0);
        ctx.scale(i ? -1 : 1, 1);
        ctx.fillStyle = "#364936";
        ctx.fillRect(4, 0, 18, h);
        ctx.fillRect(27, 0, 4, h);
        ctx.fillStyle = "#795138";
        ctx.fillRect(33, 0, 2, h);
        ctx.restore();
      }
      // Edges are turned and topstitched. The weave is fine enough to
      // disappear in the mip levels when viewed from across the school.
      for (let i = 0; i < h; i += 2) {
        ctx.fillStyle = "rgba(55,43,30," + r() * 0.17 + ")";
        ctx.fillRect(0, i, w, 0.91);
      }
      for (let i = 0; i < w; i += 2) {
        ctx.fillStyle = "rgba(254,230,196," + r() * 0.27 + ")";
        ctx.fillRect(i, 0, 0.91, h);
      }
      ctx.strokeStyle = "#fbebbe99";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 3]);
      ctx.strokeRect(8, 4, w - 16, h - 15);
    },
    1,
  );
}

function roller(scene, cloth, i) {
  const origin = add(scene, new T.Group(), 3.878, 3.059, (i - 1) * 2.3);
  origin.rotation.y = -Math.PI / 2;
  origin.name = "shade-" + i;
  const pole = standard(0x694124, 0.07, 0.43);
  const brass = standard(0xad8040, 0.53, 0.38);
  const pull = standard(0xd4b786, 0, 0.89);
  const rod = (parent, r, l, mat, x, y, z) => {
    const o = add(parent, mesh(new T.CylinderGeometry(r, r, l, 24), mat), x, y, z);
    o.rotation.z = Math.PI / 2;
    return o;
  };
  const sheet = new T.PlaneGeometry(1.26, 1, 36, 26);
  sheet.translate(0, -0.5, 0);
  const { position, uv } = sheet.attributes;
  for (let k = 0; k < uv.count; k++) {
    const u = uv.getX(k),
      v = uv.getY(k);
    const ripple = Math.sin(23 * u + v + 0.3 * i) * 0.004 + Math.cos(37 * u + v * 3) * 0.0024;
    position.setZ(k, 0.006 + Math.sin(v * Math.PI) * ripple);
  }
  sheet.computeVertexNormals();
  const mat = printed(cloth, 0.99, { side: T.DoubleSide, bumpMap: cloth, bumpScale: 0.004 });
  const screen = add(origin, mesh(sheet, mat));
  const barrel = rod(origin, 0.039, 1.318, pole, 0, 0.016, -0.027);
  for (const s of side) {
    rod(origin, 0.044, 0.037, brass, s * 0.645, 0.016, -0.027);
    add(origin, mesh(softBox(0.037, 0.13, 0.09, 0.006), brass), 0.669 * s, 0.002, -0.045);
  }
  const rail = add(origin, new T.Group());
  rod(rail, 0.018, 1.284, pole, 0, 0, 0.012);
  for (const s of side) rod(rail, 0.02, 0.045, brass, 0.63 * s, 0, 0.012);
  add(rail, mesh(new T.CylinderGeometry(0.003, 0.003, 0.19, 8), pull), 0, -0.095, 0.016);
  add(rail, mesh(new T.TorusGeometry(0.028, 0.005, 8, 28), brass), 0, -0.209, 0.016);
  const bead = add(rail, mesh(new T.SphereGeometry(0.016, 12, 9), pole), 0, -0.17, 0.016);
  bead.scale.y = 1.4;
  nameAll(origin);
  // The narrow cord is selectable in the space inside the pull ring.
  const target = add(
    rail,
    mesh(new T.BoxGeometry(0.125, 0.27, 0.055), new T.MeshBasicMaterial({ visible: false })),
    0,
    -0.108,
    0.016,
  );
  target.name = origin.name;
  let drop = 0;
  return (s, dt, lights) => {
    const dest = s.shades[i] ? 1 : 0;
    const moved = drop !== dest;
    drop += clamp(dest - drop, -dt * 1.18, dt * 1.18);
    const amount = smoothstep(drop, 0, 1);
    const len = lerp(short[i], closed, amount);
    rail.position.y = -len;
    screen.scale.y = len;
    barrel.rotation.x = drop * 39;
    // Give the fabric a little reflected light on the cold side.
    mat.emissive.setRGB(0.008, 0.012, 0.019).multiplyScalar(1 + lights.morning.value * 3);
    lights.blinds.value.setComponent(i, len);
    return moved;
  };
}

function projection(scene, portrait) {
  const sheet = new T.TextureLoader().load(asset("assets/lesson/proofs.webp"));
  sheet.colorSpace = T.SRGBColorSpace;
  sheet.repeat.set(0.491, 0.491);
  const lit = new T.MeshBasicMaterial({ map: sheet, color: 0xffecd4 });
  const picture = add(scene, mesh(new T.PlaneGeometry(1.067, 0.711), lit), 3.855, 1.973, 2.3);
  picture.rotation.y = -Math.PI / 2;
  picture.name = "projection";
  // Beside the viewer is a second, forward-facing lens barrel. Rotate the
  // real beam between the two endpoints so the image can be approached.
  const start = new T.Vector3(-3.539, 1.433, 2.665);
  const end = picture.position;
  const aim = end.clone().sub(start);
  const axis = aim.clone().normalize();
  const optic = add(scene, new T.Group());
  optic.position.copy(start);
  optic.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), axis);
  optic.name = "viewer";
  const enamel = standard(0x29433e, 0.21, 0.41),
    gold = standard(0xa6793f, 0.63, 0.33);
  add(optic, mesh(softBox(0.172, 0.228, 0.258, 0.015), enamel), 0, -0.005, -0.239);
  add(optic, mesh(softBox(0.182, 0.038, 0.27, 0.006), standard(0x2c2720)), 0, -0.124, -0.246);
  for (const [r, h, z, m] of [
    [0.061, 0.112, -0.066, enamel],
    [0.063, 0.009, -0.079, gold],
    [0.054, 0.022, -0.011, gold],
  ]) {
    add(optic, mesh(new T.CylinderGeometry(r, r, h, 38), m), 0, 0, z).rotation.x = Math.PI / 2;
  }
  const lens = standard(0x111a13, 0.23, 0.09);
  const glass = add(optic, mesh(new T.SphereGeometry(0.048, 32, 17), lens));
  glass.scale.z = 0.21;
  nameAll(optic);
  const beam = mesh(
    new T.CylinderGeometry(0.55, 0.043, aim.length(), 32, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying float travel;
      varying float edge;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        travel=uv.y;
        edge=abs(dot(normalize(p.xyz),normalize(normalMatrix*normal)));
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `
      varying float travel;
      varying float edge;
      void main(){
        float f = .13/(1.+11.*travel)*(.25+.75*edge);
        gl_FragColor=vec4(1.,.86,.62,f);
      }`,
    }),
  );
  beam.position.copy(start).addScaledVector(aim, 0.5);
  beam.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis);
  scene.add(beam);
  return (s, length) => {
    const active = length >= closed - 0.001 && Number.isInteger(s.projection);
    picture.visible = beam.visible = active;
    lens.emissive.set(active ? 0xffeac4 : 0);
    if (!active) return;
    const id = s.projection;
    lit.map = id === 4 ? portrait : sheet;
    sheet.offset.set(0.004 + 0.5 * (id % 2), 0.504 - 0.5 * Math.floor(id / 2));
  };
}
export function shades(scene, lights, portrait) {
  const cloth = ticking();
  const roll = [0, 1, 2].map((i) => roller(scene, cloth, i));
  const show = projection(scene, portrait);
  return (s, dt) => {
    let moving = false;
    for (const advance of roll) if (advance(s, dt, lights)) moving = true;
    show(s, lights.blinds.value.z);
    return moving;
  };
}
