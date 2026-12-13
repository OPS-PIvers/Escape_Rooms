// Check the shipped set with Three's actual triangles and picking code.
// Only network and image decoding are replaced. No WebGL context needed.
import { readFile } from "node:fs/promises";
import test, { before } from "node:test";
import assert from "node:assert/strict";
import * as T from "./assets/vendor/three.module.min.js";
import { startPose, swing, walk } from "./assets/js/archiveWalk.js";
import { loadSet } from "./assets/js/archiveModel.js";

const scene = new T.Scene();
let parts;
before(async (context) => {
  context.mock.method(
    globalThis,
    "fetch",
    async (path) =>
      new Response(await readFile(new URL(path, import.meta.url))),
  );
  context.mock.method(
    T.TextureLoader.prototype,
    "loadAsync",
    async () => new T.Texture(),
  );
  context.mock.method(
    T.CubeTextureLoader.prototype,
    "loadAsync",
    async () => new T.CubeTexture(),
  );
  parts = (await loadSet(scene)).parts;
  context.mock.restoreAll();
});
const closed = { office: 0, safe: 0, gate: 0 };
function hit(eye, target) {
  scene.updateMatrixWorld();
  const objects = [];
  scene.traverseVisible((o) => {
    if (o.isMesh && o.name) objects.push(o);
  });
  const origin = new T.Vector3(...eye);
  return new T.Raycaster(
    origin,
    new T.Vector3(...target).sub(origin).normalize(),
    0,
    2.02,
  ).intersectObjects(objects, false)[0];
}

test("desk objects can be picked from the floor, including the receiver and lenses", () => {
  for (const [name, x, z, a, b, d] of [
    ["receiver", -0.69, -2.046, -0.775, 1, -0.881],
    ["lenses", 0.683, -2.162, 0.354, 0.835, -1.062],
    ["cup", 0.772, -2.101, 0.849, 0.887, -1.167],
    ["inkwell", 0.291, 0.302, 0.392, 0.932, -0.667],
    ["stamp", -0.454, 0.243, -0.467, 1.035, -0.603],
    ["pen", -0.675, -2.078, -0.255, 0.817, -1.067],
  ]) {
    const p = { x, z };
    walk(p, 0, 0, closed, []);
    assert.deepEqual(p, { x, z }, name + " viewpoint is blocked");
    assert.equal(hit([x, 1.475, z], [a, b, d])?.object.name, name);
  }
});

test("every crew file tray opens into an accessible position", () => {
  const p = startPose();
  walk(p, -1.473, 0, closed, []);
  for (let i = 0; i < 25; i++) {
    const tray = parts["file-" + i * 50];
    const cards = parts["cards-" + i * 50];
    tray.attach(cards);
    cards.visible = false;
  }
  for (let i = 0; i < 25; i++) {
    const id = "file-" + i * 50;
    const tray = parts[id],
      cards = parts["cards-" + i * 50];
    const z = (2 - (i % 5)) * 0.431,
      y = 1.303 - Math.floor(i / 5) * 0.231;
    walk(p, 0, z - p.z, closed, []);
    assert.ok(Math.hypot(p.x + 1.473, p.z - z) < 0.001);
    assert.equal(hit([p.x, 1.475, p.z], [-2.274, y, z])?.object.name, id);
    tray.position.x = 0.398;
    cards.visible = true;
    walk(p, 0, 0, closed, [[id, 1]]);
    const h = hit([p.x, 1.475, p.z], [-2.116, y + 0.072, z]);
    assert.ok(
      h?.object.name === cards.name ||
        (h?.object.name === id && h.point.y > y + 0.012),
      id + " blocked by " + h?.object.name,
    );
    tray.position.x = 0;
    cards.visible = false;
  }
});

// Flood from the actual spawn, so pockets inside closed furniture are excluded.
// Rasterize at 4 cm with an extra cell around the eyes for the near plane.
const scale = 25,
  width = 210;
const index = (x, z) =>
  Math.round((x + 4.2) * scale) + Math.round((z + 3.2) * scale) * width;
function floor(pose) {
  const seen = new Uint8Array(width * 470),
    space = new Uint8Array(seen.length);
  const spawn = startPose(),
    cells = [index(spawn.x, spawn.z)];
  // Mid-swing a handle can still block the threshold. Check both sides.
  if (pose.office > 0 && pose.office < 1) cells.push(index(0, 6), index(0, 12));
  for (let i = 0; i < cells.length; i++) {
    const k = cells[i];
    if (seen[k]) continue;
    assert.ok(
      k > 0 && k < seen.length,
      "Walkable floor extends outside the scene",
    );
    seen[k] = 1;
    const x = (k % width) / scale - 4.2,
      z = Math.floor(k / width) / scale - 3.2;
    const p = { x, z };
    walk(p, 0, 0, pose, []);
    if (Math.hypot(p.x - x, p.z - z) > 1e-5) continue;
    cells.push(k + width, k - width, k + 1, k - 1);
    for (let u = -1; u <= 1; u++)
      for (let v = -1; v <= 1; v++) space[k + u + v * width] = 1;
  }
  return space;
}

for (const amount of [0, 0.54, 1]) {
  test(
    "camera clearance throughout the exported set at " +
      Math.round(amount * 100) +
      "% door travel",
    () => {
      const space = floor({ office: amount, safe: amount, gate: amount });
      assert.ok(space[index(-0.82, -2.37)] && space[index(0.82, -2.37)]);
      assert.equal(!!space[index(0, 13.55)], amount > 0);
      const offenders = new Set();
      for (const [name, group] of Object.entries(parts)) {
        const gate = name === "gate";
        const hinge = gate || name === "office-door";
        const pivotX = gate ? 0.593 : 0.618,
          pivotZ = gate ? 10.176 : 3.079;
        const c = Math.cos(swing(amount)),
          s = Math.sin(swing(amount));
        function check(x, y, z) {
          // Include the whole crouch transition, eye bob and camera near plane.
          if (y < 0.706 || y > 1.548 || x < -4 || x > 4 || z < -3 || z > 15.2)
            return;
          if (hinge) {
            const dx = x - pivotX,
              dz = z - pivotZ;
            x = pivotX + c * dx + s * dz;
            z = pivotZ - s * dx + c * dz;
          }
          if (space[index(x, z)]) offenders.add(name);
        }
        for (const mesh of group.children) {
          if (!mesh.isMesh) continue; // Nested cards are tested under their own name.
          const pos = mesh.geometry.attributes.position;
          for (let i = 0; i < pos.count; i++)
            check(pos.getX(i), pos.getY(i), pos.getZ(i));
          const list = mesh.geometry.index.array;
          for (let i = 0; i < list.length; i += 3) {
            for (let j = 0; j < 3; j++) {
              const a = list[i + j],
                b = list[i + ((j + 1) % 3)];
              const y = pos.getY(a),
                dy = pos.getY(b) - y;
              if (Math.min(y, y + dy) > 1.55 || Math.max(y, y + dy) < 0.706)
                continue;
              const x = pos.getX(a),
                z = pos.getZ(a),
                dx = pos.getX(b) - x,
                dz = pos.getZ(b) - z;
              const count = Math.ceil(
                Math.max(Math.abs(dx), Math.abs(dz), Math.abs(dy)) * 20,
              );
              for (let k = 1; k < count; k++)
                check(
                  x + (dx * k) / count,
                  y + (dy * k) / count,
                  z + (dz * k) / count,
                );
            }
          }
        }
      }
      assert.deepEqual([...offenders], []);
    },
  );
}
