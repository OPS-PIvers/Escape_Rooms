import * as T from "../../vendor/three.module.min.js";
import { winter } from "./winter.js";
import { groundLight } from "./outdoors.js";
import { schoolhouse, timber } from "./schoolhouse.js";
import { sleigh } from "./sleigh.js";

// The yard has its own pose. In particular it never changes the player
// in the room save, even if you go back to the last decision.
export const yardStart = () => ({ x: 0, z: 4.522, feet: 0.44, yaw: 0, pitch: -0.215, crouch: false });
export function walkYard(p, dx, dz) {
  const possible = (x, z) => {
    if (Math.abs(x) > 4.76 || z < -4.78 || z > 5.31) return false;
    const side = Math.abs(x);
    // Up the steps between the posts, then along the porch to its rails.
    if (z > 2.3 && z < 3.63 && side > 1.006 && side < 1.43) return false;
    if (z > 2.97 && z < 3.63 && side >= 1.35 && side < 3.42) return false;
    if (z >= 3.63 && side > 2.66 && side < 3.42) return false;
    // Skids, bow and backrest.
    if (x > -0.97 && x < 1.69 && Math.abs(z + 0.106 * (x - 0.22)) < 0.635) return false;
    return true;
  };
  // Substep on low frame rates to avoid stepping through the slim rails.
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.088));
  for (let i = 0; i < n; i++) {
    if (possible(p.x + dx / n, p.z)) p.x += dx / n;
    if (possible(p.x, p.z + dz / n)) p.z += dz / n;
  }
  p.feet = Math.abs(p.x) < (p.z > 3.6 ? 3 : 1.4) ? (p.z >= 3.185 ? 0.44 : p.z >= 2.846 ? 0.293 : p.z >= 2.494 ? 0.147 : 0) : 0;
}

const verbs = {
  door: "Back to the ending",
  tin: "Read the tin",
  letter: "Read the mail",
  bell: "Ring the last bell",
  lamp: "Check the lamp",
  sleigh: "Look in the sleigh",
};
export async function schoolyard(low, sound, toast, exit) {
  const scene = new T.Scene();
  const light = await groundLight();
  const [snow, sled] = await Promise.all([winter(scene, low, light), timber().then((materials) => sleigh(scene, materials))]);
  const glass = await schoolhouse(scene, scene.background, low, light.relief);
  const body = scene.children.filter((part) => part.userData.action === "sleigh");
  const door = new T.Mesh(new T.BoxGeometry(1.32, 2.26, 0.34), new T.MeshBasicMaterial({ visible: false }));
  door.position.set(0, 1.58, 5.95);
  door.userData.action = "door";
  scene.add(door);
  const ray = new T.Raycaster();
  const goal = document.getElementById("yard-goal");
  let pack, state, lastBell, deadline;
  function load(s, c) {
    pack = sled.load(s, c);
    state = s;
    lastBell = -1e6;
    deadline = 0;
    goal.textContent = "Ring the handbell on the sleigh";
  }
  function pick(camera, x = 0.5 * innerWidth, y = 0.5 * innerHeight) {
    scene.updateMatrixWorld();
    ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), camera);
    ray.far = 5;
    const objects = [door, ...body];
    sled.g.traverseVisible((obj) => {
      if (obj.userData.action) objects.push(obj);
    });
    const hit = ray.intersectObjects(objects, false)[0];
    if (!hit) return null;
    const key = hit.object.userData.action;
    const reachable = hit.distance < 2.45;
    return { key, reachable, label: reachable ? verbs[key] : "" };
  }
  function use(camera, x, y) {
    const hit = pick(camera, x, y);
    if (!hit) return;
    if (!hit.reachable) return toast("Walk closer across the snow.");
    switch (hit.key) {
      case "door":
        return exit();
      case "letter":
        sound("paper");
        return toast(pack.body);
      case "tin":
        return toast(
          state.sealed
            ? "The scorecard is sealed inside. It can wait until June."
            : "Sixteen letters. Open together, June 1957.",
        );
      case "lamp":
        return toast("Mr Olsen will keep the lamp lit until the last child gets home.");
      case "sleigh":
        return toast(
          pack.capsule
            ? "A green tin, the morning post and Miss Avery’s handbell."
            : "A woollen blanket. Just room enough for a green tin.",
        );
      case "bell": {
        const now = performance.now();
        if (now < deadline) return;
        const first = lastBell < 0;
        lastBell = now * 0.001;
        deadline = now + 900;
        sound("bell", first ? 3 : 1);
        goal.textContent = "Class dismissed  ·  15 February 1957";
        if (first) toast("The work on the hill falls quiet. One last time, the whole school is listening.");
      }
    }
  }
  // `inside` draws Room 4 for the windows to show.
  function draw(renderer, camera, time, still, inside) {
    glass.show(inside?.draw(camera) ?? null);
    snow(still ? 0 : time, camera);
    // A film curve holds the sunlit boards and the shade in one exposure.
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    sled.update(still ? 0 : time, still ? 1e6 : Math.max(0, time - lastBell));
    renderer.render(scene, camera);
    renderer.toneMapping = T.NoToneMapping;
  }
  return { load, pick, use, draw };
}
