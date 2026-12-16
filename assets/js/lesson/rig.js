// A schoolroom demonstrator. Each fall is one vertical length between
// blocks. For odd purchases the standing end is on the moving block,
// for even purchases it is on the beam. The free end is not a fall.
import * as T from "../../vendor/three.module.min.js";
import { mesh, add, standard, printed, canvasMap, softBox } from "../kit/craft.js";
import { detailStage } from "./inspect.js";
import { tin, markTin } from "./relics.js";
import { DROP } from "./case.js";

const top = 0.602,
  start = 0.249,
  travel = 0.751,
  pitch = 0.138;
const radius = pitch / 2;
const tau = Math.PI * 2;

function workshop(probe) {
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-0.847, 0.847, 0.88, -0.88, 0.01, 6);
  camera.position.set(0.53, 0.09, 4);
  camera.lookAt(0, 0, 0);
  scene.environment = probe;
  scene.environmentIntensity = 1.68;
  scene.add(new T.HemisphereLight(0xffefd6, 0x67657c, 1.13));
  for (const [x, y, z, col, n] of [
    [-0.74, 0.64, 0.69, 0xffe3b5, 2.16],
    [0.2, 0.86, -0.9, 0xb6dcff, 1.57],
    [1, 0.2, 0.64, 0xe1bc86, 0.77],
  ])
    add(scene, new T.DirectionalLight(col, n), x, y, z);
  const hemp = standard(0xe9c383, 0.012, 0.86);
  const oak = standard(0x664129, 0.035, 0.52);
  const brass = standard(0xb88847, 0.68, 0.35);
  const steel = standard(0x565a56, 0.51, 0.38);
  const iron = standard(0x2b302e, 0.44, 0.56);
  const bone = standard(0xe8ca92, 0.21, 0.55);
  const group = (parent, x = 0, y = 0, z = 0) => add(parent, new T.Group(), x, y, z);
  const box = (parent, material, w, h, d, x, y, z) => add(parent, mesh(softBox(w, h, d, 0.005), material), x, y, z);
  const disc = (p, mat, r, depth, z) => {
    const o = add(p, mesh(new T.CylinderGeometry(r, r, depth, 36), mat), 0, 0, z);
    o.rotation.x = Math.PI / 2;
    return o;
  };
  const cable = new T.CylinderGeometry(0.008, 0.008, 1, 9);
  const pulley = new T.TorusGeometry(radius, 0.008, 8, 35, Math.PI);
  const fixed = group(scene, -0.062, top);
  const carriage = group(scene, -0.062, start);
  // The worn timber overhead, hook and the marked iron box underneath.
  box(fixed, oak, 1.14, 0.096, 0.124, 0, 0.176, -0.055);
  for (const side of [-1, 1]) {
    box(fixed, iron, 0.06, 0.112, 0.141, 0.461 * side, 0.176, -0.055);
    add(fixed, mesh(new T.SphereGeometry(0.013, 14, 8), brass), 0.461 * side, 0.17, 0.014);
  }
  box(fixed, steel, 0.12, 0.153, 0.05, 0, 0.066, -0.048);
  const load = group(carriage, 0, -0.226, 0.024);
  const { capsule, capsuleFront } = tin();
  capsule.scale.setScalar(1.105);
  capsule.rotation.y = -0.28;
  load.add(capsule);
  add(carriage, mesh(new T.TorusGeometry(0.029, 0.008, 8, 28), brass), 0, -0.056, 0.02);
  box(carriage, iron, 0.034, 0.087, 0.032, 0, -0.097, 0.019);
  const stage = group(scene, -0.062, -0.874, -0.084);
  for (let i = 0; i < 5; i++) box(stage, oak, 1.29, 0.036, 0.12, 0, 0, -0.123 + i * 0.126);

  // A stationary rule. Move the index at the same rate as the load.
  const ruler = canvasMap(
    84,
    650,
    (ctx, w, h) => {
      ctx.fillStyle = "#ac8151";
      ctx.fillRect(0, 0, w, h);
      ctx.font = "bold 29px Georgia";
      ctx.textAlign = "center";
      ctx.fillStyle = "#261c15";
      for (let i = 0; i <= 24; i++) {
        const y = 25 + i * 25;
        ctx.fillRect(i % 2 ? 66 : 52, y - 1, 36, 3);
        if (i % 2 === 0) ctx.fillText(String(DROP - i / 2), 28, y + 10);
      }
    },
    1.5,
  );
  add(
    scene,
    mesh(new T.PlaneGeometry(0.113, (travel * 650) / 600), printed(ruler)),
    -0.62,
    start - travel / 2 - 0.173,
    0.11,
  );
  const marker = mesh(new T.ConeGeometry(0.026, 0.059, 3), bone);
  marker.rotation.z = Math.PI / 2;
  add(carriage, marker, -0.445, -0.173, 0.115);
  box(carriage, brass, 0.258, 0.007, 0.005, -0.296, -0.173, 0.115);

  // Keep the four possible paths available. Updating a line only changes
  // its transform. Neither geometry nor GPU resources grow with attempts.
  const paths = [1, 2, 3, 4].map((n) => {
    const up = group(fixed),
      down = group(carriage),
      tails = group(scene, -0.062);
    const ropes = [],
      wheels = [];
    const x = (i) => (i - (n - 1) / 2) * pitch;
    for (let i = 0; i < n; i++) {
      const rising = (n - i) % 2 === 1;
      const part = rising ? up : down;
      const axis = group(part, x(i) + radius);
      const sheave = group(axis);
      const line = add(axis, mesh(pulley, hemp));
      line.rotation.z = rising ? 0 : Math.PI;
      disc(sheave, brass, radius - 0.006, 0.036, 0);
      disc(sheave, oak, radius - 0.017, 0.043, 0);
      disc(sheave, steel, radius - 0.029, 0.047, 0);
      disc(sheave, brass, 0.018, 0.072, 0);
      for (let k = 0; k < 6; k++) {
        const a = (k * tau) / 6;
        add(sheave, mesh(new T.SphereGeometry(0.006, 8, 6), iron), 0.035 * Math.cos(a), 0.035 * Math.sin(a), 0.025);
      }
      wheels.push({ sheave, rising, i });
      ropes.push(add(tails, mesh(cable, hemp), x(i), 0, 0));
    }
    const anchor = group(n % 2 ? down : up, x(0));
    box(anchor, brass, 0.034, 0.046, 0.04, 0, 0, 0);
    box(anchor, steel, 0.02, 0.068, 0.02, 0, 0, 0);
    for (const [parent, begin, end] of [
      [up, x(0) + (n % 2 ? radius : 0), x(n) - radius],
      [down, x(0) + (n % 2 ? 0 : radius), x(n - 1) - (n % 2 ? 0 : radius)],
    ]) {
      for (const z of [-0.043, 0.043])
        box(parent, iron, Math.abs(end - begin) + 0.054, 0.025, 0.014, (begin + end) * 0.5, 0, z);
      for (let i = 0; i <= (end - begin) / pitch; i++)
        add(parent, mesh(new T.SphereGeometry(0.008, 10, 6), brass), begin + i * pitch, 0, 0.055);
    }
    const control = group(up, x(n));
    const lead = add(control, mesh(cable, hemp), 0, -0.343, 0);
    lead.scale.y = 0.69;
    const grip = group(control, 0, -0.685);
    box(grip, brass, 0.034, 0.056, 0.033, 0, 0, 0);
    box(grip, oak, 0.103, 0.033, 0.04, 0, -0.036, 0);
    // Short bands on the free end show the line feeding up over the wheel.
    const bands = [];
    for (let i = 0; i < 6; i++) bands.push(add(control, mesh(new T.CylinderGeometry(0.009, 0.009, 0.025, 9), iron)));
    return (count, paid) => {
      up.visible = down.visible = tails.visible = n === count;
      if (n !== count) return;
      const length = top - carriage.position.y;
      for (const line of ropes) {
        line.position.y = top - 0.5 * length;
        line.scale.y = length;
      }
      for (const { sheave, rising, i } of wheels) sheave.rotation.z = ((rising ? 1 : -1) * (i + 1) * paid) / radius;
      bands.forEach((band, i) => {
        band.position.y = -0.65 + ((i * 0.102 + paid * n) % 0.612);
      });
    };
  });

  return {
    mark: (c) => markTin(capsuleFront, c),
    render(renderer, n, distance) {
      const paid = (travel * distance) / DROP;
      carriage.position.y = start - paid;
      for (const set of paths) set(n, paid);
      renderer.render(scene, camera);
    },
  };
}

export function rigView(probe) {
  let model;
  return (host, c) => {
    const renderer = detailStage(host, 720, 748);
    model ??= workshop(probe);
    model.mark(c);
    renderer.domElement.setAttribute("role", "img");
    return (strands, drop) => {
      renderer.domElement.setAttribute(
        "aria-label",
        strands + " supporting strands. The tin is " + (DROP - drop) + " feet above the boards.",
      );
      model.render(renderer, strands, drop);
    };
  };
}
