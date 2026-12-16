import * as T from "../../vendor/three.module.min.js";

// Only one detail view is open at a time. Reuse its context for the cup,
// the globe and the block and tackle, even across repeated playthroughs.
let renderer;
export function detailStage(host, width, height) {
  renderer ??= new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height, false);
  const canvas = renderer.domElement;
  canvas.onpointerdown = canvas.onpointermove = canvas.onpointerup = canvas.onlostpointercapture = canvas.onkeydown = null;
  canvas.removeAttribute("role");
  canvas.removeAttribute("aria-hidden");
  canvas.removeAttribute("tabindex");
  canvas.removeAttribute("aria-label");
  host.append(canvas);
  return renderer;
}

// The inspection uses the very same geometry, hall probe and serial as the
// object on the desk. Reuse one small canvas. No continuous render loop.
export function inspection(trophy, probe) {
  let table, camera, mount;
  return (host, onRead) => {
    const renderer = detailStage(host, 900, 630);
    if (!table) {
      table = new T.Scene();
      table.environment = probe;
      table.environmentIntensity = 1.9;
      camera = new T.PerspectiveCamera(34, 10 / 7, 0.01, 2);
      camera.position.z = 0.61;
      mount = new T.Group();
      const display = trophy.clone();
      display.visible = true;
      display.position.set(0, -0.137, 0);
      mount.add(display);
      table.add(mount);
      table.add(new T.HemisphereLight(0xffedd3, 0x9aa6b8, 1.45));
      for (const [x, y, z, color, power] of [
        [-1, 1, 1, 0xffecdb, 3],
        [1, 0.3, -0.4, 0xaaccff, 3],
        [0.2, -0.5, 1, 0xffddaf, 1.4],
      ]) {
        const light = new T.DirectionalLight(color, power);
        light.position.set(x, y, z);
        table.add(light);
      }
    }
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-label", "Turn the cup with arrow keys or drag. Tip it toward you to see underneath.");
    let yaw = -0.22,
      tilt = 0.13,
      drag;
    function turn(x, y) {
      yaw += x;
      tilt = T.MathUtils.clamp(tilt + y, -Math.PI / 2, Math.PI / 2);
      mount.rotation.set(tilt, yaw, 0, "XYZ");
      camera.position.z = 0.56 - 0.17 * T.MathUtils.smoothstep(-tilt, 1.05, Math.PI / 2);
      renderer.render(table, camera);
      onRead(tilt < -1.05);
    }
    canvas.onpointerdown = (e) => {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (e.pointerId !== drag?.id) return;
      turn((e.clientX - drag.x) * 0.016, (e.clientY - drag.y) * 0.016);
      drag.x = e.clientX;
      drag.y = e.clientY;
    };
    canvas.onlostpointercapture = () => {
      drag = null;
    };
    canvas.onkeydown = (e) => {
      const d = { ArrowUp: [0, -0.23], ArrowDown: [0, 0.23], ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0] }[e.key];
      if (!d) return;
      e.preventDefault();
      turn(...d);
    };
    turn(0, 0);
    return (bottom) => {
      yaw = 0;
      tilt = bottom ? -Math.PI / 2 : 0.13;
      turn(0, 0);
    };
  };
}
