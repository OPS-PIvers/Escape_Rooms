import * as T from "../../vendor/three.module.min.js";
import { asset } from "../archiveModel.js";
import { add, mesh, lathe, standard, printed, canvasMap, paperTooth, tau } from "../kit/craft.js";
import { detailStage } from "./inspect.js";

const rad = Math.PI / 180;
// The very same equirectangular map is on the wall. Its Greenwich line
// faces forward at rest, with east on the right and north at the top.
function build(probe, ready) {
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-0.261, 0.261, 0.261, -0.261, 0.01, 2);
  camera.position.z = 0.81;
  scene.environment = probe;
  scene.environmentIntensity = 1.47;
  scene.add(new T.HemisphereLight(0xfff6d7, 0x967b60, 1.19));
  for (const [x, y, z, tint, power] of [
    [-0.63, 1, 1, 0xffebc9, 2.02],
    [1, 0.05, 0.25, 0xaccdf3, 1.22],
    [-1, 0.25, -0.4, 0xffca7a, 1.66],
  ]) {
    const lamp = add(scene, new T.DirectionalLight(tint, power), x, y, z);
    lamp.target.position.set(0, 0, 0);
  }
  const atlas = new T.TextureLoader().load(asset("assets/lesson/map.webp"), ready);
  atlas.colorSpace = T.SRGBColorSpace;
  atlas.anisotropy = 4;
  atlas.wrapS = T.RepeatWrapping;
  const globe = add(scene, mesh(new T.SphereGeometry(0.207, 128, 80, -Math.PI / 2), printed(atlas, 0.64)));
  const edge = standard(0xb3813f, 0.72, 0.32);
  const bright = standard(0xd9a55c, 0.53, 0.3);
  const rule = standard(0x473721, 0.53, 0.57);
  const meridian = add(scene, mesh(new T.TorusGeometry(0.232, 0.01, 12, 96), edge));
  const latitude = add(scene, mesh(new T.TorusGeometry(0.218, 0.004, 10, 96), bright));
  const longitude = add(scene, mesh(new T.TorusGeometry(0.215, 0.0035, 10, 96), edge));
  const scale = canvasMap(
    840,
    840,
    (ctx, w, h) => {
      const light = ctx.createLinearGradient(0, h, w, 0);
      for (const [f, c] of [
        [0, "#845127"],
        [0.38, "#cc9749"],
        [0.53, "#ffd78a"],
        [0.83, "#986632"],
        [1, "#d9a155"],
      ])
        light.addColorStop(f, c);
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, w, h);
      paperTooth(ctx, w, h, 104, 0.22);
      ctx.translate(w / 2, h / 2);
      ctx.fillStyle = "#352110";
      ctx.textAlign = "center";
      for (let i = 0; i < 180; i++) {
        const letter = i % 45 === 0;
        ctx.fillRect(letter ? -2 : -0.85, -410, letter ? 4 : 1.7, i % 5 === 0 ? 15 : 7);
        if (letter || i % 15 === 0) {
          ctx.font = letter ? "bold 27px Georgia" : "bold 16px Georgia";
          const v = 90 - Math.abs(i * 2 - 180);
          ctx.fillText(letter ? "NESW"[i / 45] : String(Math.abs(v)), 0, -369);
        }
        ctx.rotate(tau / 180);
      }
    },
    1,
  );
  const ring = new T.RingGeometry(0.212, 0.244, 160);
  const { uv, position } = ring.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + position.getX(i) / 0.492, 0.5 + position.getY(i) / 0.492);
  add(scene, mesh(ring, printed(scale, 0.48, { metalness: 0.24 })), 0, 0, 0.036);
  for (const r of [0.212, 0.222, 0.244])
    add(scene, mesh(new T.TorusGeometry(r, 0.00165, 10, 144), r === 0.222 ? rule : bright), 0, 0, 0.037);
  for (const sign of [-1, 1]) {
    const cap = add(
      scene,
      mesh(
        lathe(
          [
            [0, 0],
            [0.009, 0],
            [0.012, 0.008],
            [0.009, 0.012],
            [0.009, 0.017],
            [0.005, 0.019],
            [0, 0.021],
          ],
          32,
        ),
        edge,
      ),
      sign * 0.24,
      0,
      0.021,
    );
    cap.rotation.z = (-sign * Math.PI) / 2;
    for (const y of [-1, 1]) add(scene, mesh(new T.SphereGeometry(0.0044, 18, 9), edge), 0.161 * sign, 0.162 * y, 0.037);
  }
  // The catch is a sight with an open centre. Keep the name on the map
  // legible under the crossing of the two rings.
  for (const r of [0.0205, 0.0235])
    add(scene, mesh(new T.TorusGeometry(r, 0.0017, 9, 48), r > 0.022 ? bright : rule), 0, 0, 0.228);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const tick = add(
      scene,
      mesh(new T.BoxGeometry(0.012, 0.0018, 0.002), rule),
      0.016 * Math.cos(a),
      0.016 * Math.sin(a),
      0.231,
    );
    tick.rotation.z = a;
  }

  return (renderer, lat, lon) => {
    // Turn first about the earth's polar axis, then tip the chosen
    // parallel up to the eye. These rotations do not commute.
    globe.rotation.set(lat * rad, -lon * rad, 0, "XYZ");
    latitude.rotation.x = Math.PI / 2 + lat * rad;
    longitude.rotation.set(lat * rad, Math.PI / 2 - lon * rad, 0, "XYZ");
    meridian.rotation.z = lon * rad;
    renderer.render(scene, camera);
  };
}

export function globeView(probe) {
  let draw, refresh;
  return (host, position, change) => {
    const renderer = detailStage(host, 850, 850);
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-label", "Globe. Drag the map beneath the sight or use the arrow keys to turn the rings.");
    draw ??= build(probe, () => refresh?.());
    let drag,
      queued = false;
    refresh = () => {
      if (!host.isConnected || !host.contains(canvas) || queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (host.isConnected && host.contains(canvas)) draw(renderer, ...position);
      });
    };
    canvas.onpointerdown = (e) => {
      if (drag || e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        base: position.slice(),
        rate: 165 / Math.max(canvas.clientWidth, 120),
      };
    };
    canvas.onpointermove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const [lat, lon] = drag.base;
      change(lat + (e.clientY - drag.y) * drag.rate, lon - (e.clientX - drag.x) * drag.rate);
    };
    canvas.onlostpointercapture = () => (drag = null);
    canvas.onkeydown = (e) => {
      const d = { ArrowUp: [10, 0], ArrowDown: [-10, 0], ArrowLeft: [0, -10], ArrowRight: [0, 10] }[e.key];
      if (!d) return;
      e.preventDefault();
      change(position[0] + d[0], position[1] + d[1]);
    };
    return refresh;
  };
}
