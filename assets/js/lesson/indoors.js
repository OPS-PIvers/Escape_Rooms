// Room 4 through the school's front windows: the real room, just as it was
// left. It is drawn first, over the part of the screen where the glass will
// be, and kept as a picture for the panes to show (windows.js).
//
// The front is 9 m of windows with the door in the middle and the room behind
// is 7.2 m long, so the windows on each side of the door look into it from
// their own place, 1.05 m further out.
import * as T from "../../vendor/three.module.min.js";

const FLOOR = 0.47; // Room 4's boards, above the yard
const GLASS = 6.1; // just behind the sashes
const CLEAR = 3.72; // where that falls in the room: short of all that is fixed to its window wall
const APART = 1.05;
const SHOWN = 1; // the layer of what the yard can see
// The glass on each side, x from and to. The one over the door goes with the
// first.
const DOOR = -1;
const SIDES = [
  { shift: APART, from: DOOR, to: 4.62 },
  { shift: -APART, from: -4.62, to: DOOR },
];

export function indoors(renderer, room, uniforms) {
  const view = new T.PerspectiveCamera(), size = new T.Vector2(), at = new T.Vector3();
  view.matrixAutoUpdate = view.matrixWorldAutoUpdate = false;
  const wall = new T.Plane(), slant = new T.Vector4(), reach = new T.Vector4();
  // Facing into the school is south in the yard and west in the room.
  const turn = SIDES.map(({ shift }) => new T.Matrix4().set(0, 0, -1, CLEAR + GLASS, 0, 1, 0, -FLOOR, 1, 0, 0, -shift, 0, 0, 0, 1));
  const last = new T.Matrix4(), now = new T.Matrix4();
  let seen = null, things = [], fresh = false;

  // Leave out what can't be seen from the yard: the other floors, and all that
  // hangs on, stands against or lies beyond the wall between.
  function enter() {
    const box = new T.Box3();
    things = [];
    fresh = false;
    room.updateMatrixWorld();
    room.traverse((o) => (o.isLight ? o.layers.enable(SHOWN) : o.layers.disable(SHOWN)));
    room.traverseVisible((o) => {
      if (!o.isMesh) return;
      box.setFromObject(o);
      if (box.max.y < -0.02 || box.min.y > 3.62 || box.min.x > 3.5) return;
      const ball = box.getBoundingSphere(new T.Sphere());
      things.push({ o, centre: ball.center, radius: ball.radius });
    });
  }
  // The part of the screen that a side's windows fill, or null.
  function patch(side, camera) {
    if (camera.position.z > GLASS - 0.2) return null;
    let l = 1, r = -1, b = 1, t = -1;
    for (const x of [side.from, side.to])
      for (const y of [0.95, 3.25]) {
        at.set(x, y, 6).applyMatrix4(camera.matrixWorldInverse);
        // A corner beside or behind the eye: take the whole of that edge.
        const depth = Math.max(0.05, -at.z), e = camera.projectionMatrix.elements;
        const u = (at.x * e[0]) / depth, v = (at.y * e[5]) / depth;
        (l = Math.min(l, u)), (r = Math.max(r, u)), (b = Math.min(b, v)), (t = Math.max(t, v));
      }
    const px = (v, n) => Math.min(n, Math.max(0, Math.round((v * 0.5 + 0.5) * n)));
    const x0 = px(l - 0.02, size.x), x1 = px(r + 0.02, size.x), y0 = px(b - 0.03, size.y), y1 = px(t + 0.03, size.y);
    return x1 - x0 < 4 || y1 - y0 < 4 ? null : [x0, y0, x1 - x0, y1 - y0];
  }
  function draw(camera) {
    camera.updateMatrixWorld();
    renderer.getDrawingBufferSize(size);
    // Nothing stirs in there, so while the eye rests the picture stands.
    now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (fresh && now.equals(last) && seen.image.width === size.x && seen.image.height === size.y) return seen;
    const patches = SIDES.map((side) => patch(side, camera));
    if (!patches.some(Boolean)) return seen;
    last.copy(now);
    fresh = true;
    if (!seen || seen.image.width !== size.x || seen.image.height !== size.y) {
      seen?.dispose();
      seen = new T.FramebufferTexture(size.x, size.y);
      seen.minFilter = seen.magFilter = T.LinearFilter;
    }
    const before = ["lamp", "torch", "morning", "headlights"].map((k) => [k, uniforms[k].value]);
    Object.assign(uniforms.lamp, { value: 1 });
    Object.assign(uniforms.torch, { value: 0 });
    Object.assign(uniforms.morning, { value: 1 });
    Object.assign(uniforms.headlights, { value: 0 });
    const ratio = renderer.getPixelRatio();
    renderer.setScissorTest(true);
    patches.forEach((p, i) => {
      if (!p) return;
      const [x, y, w, h] = p;
      view.copy(camera, false);
      view.layers.set(SHOWN);
      view.matrixAutoUpdate = view.matrixWorldAutoUpdate = false;
      view.setViewOffset(size.x, size.y, x, size.y - y - h, w, h);
      view.matrixWorld.multiplyMatrices(turn[i], camera.matrixWorld);
      view.matrixWorldInverse.copy(view.matrixWorld).invert();
      // Skip what would be a speck.
      at.setFromMatrixPosition(view.matrixWorld);
      const speck = 5 / (camera.projectionMatrix.elements[5] * size.y);
      for (const { o, centre, radius } of things) radius > speck * at.distanceTo(centre) ? o.layers.enable(SHOWN) : o.layers.disable(SHOWN);
      // Nothing nearer than the inside of the wall: tilt the near plane on
      // to it (Lengyel, Oblique View Frustum Depth Projection).
      wall.set(at.set(-1, 0, 0), CLEAR).applyMatrix4(view.matrixWorldInverse);
      slant.set(wall.normal.x, wall.normal.y, wall.normal.z, wall.constant);
      const e = view.projectionMatrix.elements;
      reach.set((Math.sign(slant.x) + e[8]) / e[0], (Math.sign(slant.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
      slant.multiplyScalar(2 / slant.dot(reach));
      (e[2] = slant.x), (e[6] = slant.y), (e[10] = slant.z + 1), (e[14] = slant.w);
      view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
      const css = [x, y, w, h].map((v) => (v + 0.01) / ratio);
      renderer.setViewport(...css);
      renderer.setScissor(...css);
      renderer.render(room, view);
    });
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, (size.x + 0.01) / ratio, (size.y + 0.01) / ratio);
    renderer.copyFramebufferToTexture(new T.Vector2(), seen);
    for (const [k, v] of before) uniforms[k].value = v;
    return seen;
  }
  return { enter, draw };
}
