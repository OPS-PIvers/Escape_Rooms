// A section of the upright at the height of the stool. Orthographic so a
// key stays aligned with its matching button at every aspect and zoom.
import * as T from "../../vendor/three.module.min.js";
import { add, mesh, standard, softBox, canvasMap, seeded } from "../kit/craft.js";
import { detailStage } from "./inspect.js";

function keybed(probe) {
  // Dimensions in millimetres. The lever pivots behind the red felt.
  const scene = new T.Scene();
  scene.environment = probe;
  scene.environmentIntensity = 1.25;
  const camera = new T.OrthographicCamera(-120, 120, 67.5, -67.5, 1, 760);
  camera.position.set(0, 316, 245);
  camera.lookAt(0, 0, 0);
  scene.add(new T.HemisphereLight(0xfaf2db, 0x5b4b48, 1.62));
  const lamp = new T.DirectionalLight(0xffdda8, 1.91);
  lamp.position.set(-165, 208, -108);
  scene.add(lamp);
  const windowLight = new T.DirectionalLight(0xb2c6ed, 1.23);
  windowLight.position.set(146, 90, -48);
  scene.add(windowLight);
  const felt = standard(0x711725);
  const varnish = standard(0x311711, 0.1, 0.4);
  add(scene, mesh(softBox(262, 65, 192, 2), varnish), 0, -48, 0);
  add(scene, mesh(softBox(260, 19, 22, 1), varnish), 0, 0, -86);
  add(scene, mesh(softBox(261, 14, 6, 1), felt), 0, 0, -74);

  // Individual key tops have yellowed by different amounts. Paint the
  // two neighbour shadows only where a sharp actually overlaps the ivory.
  const ebony = standard(0x170e0a, 0.07, 0.31);
  const glint = standard(0x261e1b, 0.09, 0.21);
  const rand = seeded(1829);
  const keys = new Map();
  const shadows = new Map();
  const widths = [0, 1, 3, 4, 5, 7, 8];
  const ivory = softBox(23.28, 17, 144, 0.95);
  const black = softBox(13.85, 20, 91, 1.7);
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * 24;
    const pivot = add(scene, new T.Group(), x, 0, -84);
    keys.set(i + 0.5, pivot);
    const color = new T.Color(0xf8e7bd).multiplyScalar(0.89 + 0.11 * rand());
    const front = standard(color, 0.05, 0.49);
    add(pivot, mesh(ivory, front), 0, -8.5, 84);
    const flags = Number(widths.includes(i - 1)) + Number(widths.includes(i)) * 2;
    if (!shadows.has(flags)) {
      shadows.set(
        flags,
        canvasMap(
          62,
          358,
          (ctx, w, h) => {
            const ivory = ctx.createLinearGradient(0, 0, 0, h);
            for (const [y, col] of [
              [0, "#776151"],
              [0.12, "#b4ada5"],
              [0.56, "#f3efe5"],
              [0.7, "#fffffd"],
              [1, "#ede3cf"],
            ])
              ivory.addColorStop(y, col);
            ctx.fillStyle = ivory;
            ctx.fillRect(0, 0, w, h);
            for (const side of [1, 2]) {
              if (!(side & flags)) continue;
              const centre = side === 1 ? 0 : w;
              const shade = ctx.createLinearGradient(centre, 0, centre + (side === 1 ? 1 : -1) * w * 0.52, 0);
              shade.addColorStop(0, "#241e17c9");
              shade.addColorStop(0.43, "#3e332984");
              shade.addColorStop(1, "#3e332900");
              ctx.save();
              ctx.filter = "blur(3px)";
              ctx.fillStyle = shade;
              ctx.fillRect(0, 0, w, h * 0.65);
              ctx.restore();
            }
            for (let i = 0; i < 85; i++) {
              ctx.fillStyle = "rgba(86,59,39," + rand() * 0.055 + ")";
              ctx.fillRect(w * rand(), h * rand() * 0.7, rand() + 0.2, h * 0.31 * rand());
            }
          },
          1,
        ),
      );
    }
    const cap = standard(color, 0.01, 0.38, { map: shadows.get(flags) });
    const cover = add(pivot, mesh(new T.PlaneGeometry(22.32, 142.72), cap), 0, 0.05, 84);
    cover.rotation.x = -Math.PI / 2;
    if (widths.includes(i)) {
      const raised = add(scene, new T.Group(), x + 12, 0, -84);
      keys.set(i + 1, raised);
      add(raised, mesh(black, ebony), 0, 3.1, 58);
      add(raised, mesh(softBox(12.5, 3.7, 89, 1.5), glint), 0, 12.6, 57);
    }
  }
  return { scene, camera, keys };
}

export function keyboardView(probe) {
  let bed;
  return (host) => {
    const renderer = detailStage(host, 960, 540);
    const canvas = renderer.domElement;
    canvas.setAttribute("aria-hidden", "true");
    bed ??= keybed(probe);
    const { scene, camera, keys } = bed;
    for (const lever of keys.values()) lever.rotation.x = 0;
    renderer.render(scene, camera);
    const release = new Map();
    return (index) => {
      const key = keys.get(index);
      if (!key || canvas.parentElement !== host || !host.isConnected) return;
      key.rotation.x = 0.061;
      renderer.render(scene, camera);
      clearTimeout(release.get(index));
      release.set(
        index,
        setTimeout(() => {
          if (canvas.parentElement !== host || !host.isConnected) return;
          key.rotation.x = 0;
          renderer.render(scene, camera);
        }, 158),
      );
    };
  };
}
