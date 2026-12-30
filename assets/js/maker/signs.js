// Words painted in a room that a student has to find with their eyes.
//
//   ink    writing that glows only inside the beam of a UV light
//   sight  a word painted across everything in front of one place. From
//          there the pieces join. From anywhere else they are only strokes
//
// The sign is measured, not modelled: the room is drawn once from the place
// where the word can be read, and the paint is laid on the distances found.
import * as T from "../../vendor/three.module.min.js";
import { canvasMap } from "../kit/craft.js";

const none = () => {};
const GLOW = /^(borosilicate|glass|pane)|shadow|rain|snow|beam|glow|sky/i;

// ---- UV light --------------------------------------------------------------
const lit = { value: 0 };
export function beam(live) {
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { on: { value: 0 }, wide: { value: 1 } },
      vertexShader: "varying vec2 at; void main(){ at = position.xy; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `uniform float on, wide; varying vec2 at;
        void main(){
          float r = length(at * vec2(wide, 1.));
          float pool = smoothstep(.72, .12, r);
          vec3 tint = mix(vec3(.32, .28, .52), vec3(.42, .2, 1.05), pool);
          tint += vec3(.1, .05, .3) * smoothstep(.05, .0, abs(r - .6)) * .35;
          gl_FragColor = vec4(mix(vec3(1.), tint, on), 1.);
        }`,
      blending: T.CustomBlending,
      blendSrc: T.DstColorFactor,
      blendDst: T.ZeroFactor,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
    }),
  );
  quad.frustumCulled = false;
  quad.renderOrder = 9990;
  quad.raycast = none;
  quad.visible = false;
  quad.name = "";
  // A room that also draws a mirror or a probe must not get the beam there.
  quad.onBeforeRender = (_r, _s, camera) => {
    quad.material.uniforms.on.value = camera === live.view.camera ? 1 : 0;
    quad.material.uniforms.wide.value = innerWidth / innerHeight;
  };
  live.view.scene.add(quad);
  return {
    get on() {
      return quad.visible;
    },
    set(on) {
      quad.visible = !!on;
      lit.value = on ? 1 : 0;
      live.view.scene.userData.uv = !!on;
      live.view.mark();
    },
    remove: () => (live.view.scene.remove(quad), (lit.value = 0)),
  };
}
const HAND = "Ink, Georgia, cursive";
// wide: the room there is for it, where a wall is narrow (stages' walls).
const inkRows = ({ text, at }) => rowsOf(text, at?.wide ? Math.max(6, Math.floor((at.wide - 0.12) / 0.052)) : 20);
export function inkSize(thing) {
  const rows = inkRows(thing);
  return [Math.min(0.92, 0.12 + 0.052 * Math.max(5, ...rows.map((r) => r.length))), 0.05 + 0.13 * rows.length];
}
function rowsOf(text, most) {
  const rows = [""];
  for (const word of String(text || " ").split(" ")) {
    const last = rows.length - 1;
    if (rows[last] && (rows[last] + " " + word).length > most) rows.push(word);
    else rows[last] += (rows[last] ? " " : "") + word;
  }
  return rows;
}
// always: the teacher sees it without the light.
export function ink(thing, always) {
  const rows = inkRows(thing),
    [w, hgt] = inkSize(thing);
  const map = canvasMap(w * 900, hgt * 900, (ctx, W, H) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let size = 118;
    do ctx.font = `${(size -= 3)}px ${HAND}`;
    while (size > 30 && rows.some((r) => ctx.measureText(r).width > W * 0.94));
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = "#fff";
    ctx.lineJoin = "round";
    rows.forEach((r, i) => {
      const y = H / 2 + (i - (rows.length - 1) / 2) * 112;
      ctx.strokeText(r, W / 2, y);
      ctx.fillText(r, W / 2, y);
    });
  }, 1);
  const m = new T.Mesh(
    new T.PlaneGeometry(w, hgt),
    new T.ShaderMaterial({
      uniforms: { map: { value: map }, on: always ? { value: 1 } : lit, always: { value: always ? 1 : 0 } },
      vertexShader: "varying vec2 at; varying vec3 eye; void main(){ at = uv; vec4 p = modelViewMatrix * vec4(position, 1.); eye = p.xyz; gl_Position = projectionMatrix * p; }",
      fragmentShader: `uniform sampler2D map; uniform float on, always; varying vec2 at; varying vec3 eye;
        void main(){
          float a = texture2D(map, at).a;
          float halo = textureLod(map, at, 4.5).a;
          float aim = max(always * .8, smoothstep(.9, .975, normalize(eye).z * -1.));
          vec3 glow = vec3(.5, 1., .82) * a + vec3(.1, .45, .6) * halo * .55;
          gl_FragColor = vec4(glow * aim * on, 1.);
        }`,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  m.renderOrder = 9991;
  m.raycast = none;
  return m;
}

// ---- Painted word -----------------------------------------------------------
const FINE = 420,
  CELL = 6;
const up = new T.Vector3(0, 1, 0);
export const sightWidth = (text) => Math.min(0.78, 0.16 + 0.085 * Math.max(2, String(text).length));
// shade: the paint of a room with pale walls, where red would be lost.
export function sight(live, thing, shade) {
  const { renderer, scene, camera } = live.view;
  const words = String(thing.text || "?"),
    wide = sightWidth(words);
  const eye = new T.Vector3(...thing.at.eye),
    to = new T.Vector3(...thing.at.p);
  // The word, once, big enough to be read across a room.
  const paint = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  let size = 300;
  const font = () => (paint.font = `900 ${size}px "Arial Black", Impact, system-ui, sans-serif`);
  font();
  const across = paint.measureText(words).width;
  size = Math.min(420, (size * 1340) / across);
  const W = (paint.canvas.width = 1408),
    H = (paint.canvas.height = Math.round(Math.min(size * 1.12, 470)));
  font();
  paint.fillStyle = "#fff";
  paint.textAlign = "center";
  paint.textBaseline = "middle";
  paint.fillText(words, W / 2, H / 2 + size * 0.04);
  const inkAt = paint.getImageData(0, 0, W, H).data;

  const cam = new T.PerspectiveCamera(1, W / H, 0.12, 40);
  const tall = Math.tan(wide / 2) * (H / W);
  cam.fov = (2 * Math.atan(tall) * 180) / Math.PI;
  cam.position.copy(eye);
  cam.up.copy(up);
  cam.lookAt(to);
  cam.layers.mask = camera.layers.mask;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  const nx = FINE,
    ny = Math.max(8, Math.round((FINE * H) / W));
  // Draws the room from the eye, first for distance, then for light.
  const far = new Uint8Array(nx * ny * 4),
    seen = new Uint8Array(nx * ny * 4);
  const target = new T.WebGLRenderTarget(nx, ny, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const keep = { target: renderer.getRenderTarget(), back: scene.background, over: scene.overrideMaterial, shadow: renderer.shadowMap.autoUpdate, clear: renderer.getClearColor(new T.Color()), alpha: renderer.getClearAlpha(), auto: renderer.autoClear };
  const hidden = [];
  scene.traverse((o) => {
    if (o.visible && ((o.isMesh && (o.userData.paint || GLOW.test(o.name) || (o.material?.transparent && !o.name))) || o.isPoints || o.isSprite || o.isLine)) {
      o.visible = false;
      hidden.push(o);
    }
  });
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide, blending: T.NoBlending });
  try {
    // The museum leaves out what the player can't see from where they stand.
    live.view.seeAll?.();
    scene.updateMatrixWorld();
    renderer.autoClear = true;
    renderer.setRenderTarget(target);
    renderer.shadowMap.autoUpdate = false;
    renderer.render(scene, cam);
    renderer.readRenderTargetPixels(target, 0, 0, nx, ny, seen);
    scene.background = null;
    scene.overrideMaterial = depth;
    renderer.setClearColor(0xffffff, 1);
    renderer.render(scene, cam);
    renderer.readRenderTargetPixels(target, 0, 0, nx, ny, far);
  } finally {
    scene.overrideMaterial = keep.over;
    scene.background = keep.back;
    renderer.shadowMap.autoUpdate = keep.shadow;
    renderer.autoClear = keep.auto;
    renderer.setClearColor(keep.clear, keep.alpha);
    renderer.setRenderTarget(keep.target);
    hidden.forEach((o) => (o.visible = true));
    target.dispose();
    depth.dispose();
  }
  // One over the distance runs straight along any flat surface, so one test
  // tells a wall from an edge.
  const inv = new Float32Array(nx * ny);
  const { near: a, far: b } = cam;
  const K = 255 / 256;
  for (let i = 0; i < nx * ny; i++) {
    const k = i * 4;
    const d = K * (far[k] / 256 ** 3 + far[k + 1] / 256 ** 2 + far[k + 2] / 256 + far[k + 3]) / 255;
    inv[i] = d >= 0.9999 ? 0 : 1 / ((a * b) / (b - d * (b - a)));
  }
  let light = 0;
  for (let i = 0; i < nx * ny; i++) light += (seen[i * 4] * 0.3 + seen[i * 4 + 1] * 0.59 + seen[i * 4 + 2] * 0.11) / 255;
  light /= nx * ny;
  // Pale paint on a dark background, dark paint on a pale one.
  const pale = light < (shade ? 0.2 : 0.42);
  const colour = new T.Color(pale ? 0xffdf8c : (shade ?? 0x8e1f1c));
  const spots = [],
    uvs = [],
    tints = [];
  const right = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0),
    top = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1),
    ahead = cam.getWorldDirection(new T.Vector3());
  const half = Math.tan(wide / 2);
  const v = new T.Vector3();
  const shine = (i, j) => {
    // The light round about, not the grain under it.
    let sum = 0,
      n = 0;
    for (let y = -18; y <= 18; y += 9)
      for (let x = -18; x <= 18; x += 9) {
        const k = (T.MathUtils.clamp(j + y, 0, ny - 1) * nx + T.MathUtils.clamp(i + x, 0, nx - 1)) * 4;
        sum += (seen[k] * 0.3 + seen[k + 1] * 0.59 + seen[k + 2] * 0.11) / 255;
        n++;
      }
    return T.MathUtils.clamp(pale ? 0.42 + (1.15 * sum) / n : 0.45 + (0.7 * sum) / n, 0.42, 1);
  };
  const put = (i, j) => {
    const u = i / (nx - 1),
      w = j / (ny - 1),
      z = (1 / inv[j * nx + i]) * 0.9975;
    v.copy(eye).addScaledVector(ahead, z).addScaledVector(right, (u * 2 - 1) * half * z).addScaledVector(top, (w * 2 - 1) * tall * z);
    spots.push(v.x, v.y, v.z);
    uvs.push(u, w);
    const s = shine(i, j);
    tints.push(s, s, s);
  };
  const quad = (i, j, s) => {
    for (const [x, y] of [[0, 0], [s, 0], [s, s], [0, 0], [s, s], [0, s]]) put(i + x, j + y);
  };
  const painted = (i, j, s) => {
    const x0 = Math.floor((i / (nx - 1)) * (W - 1)),
      x1 = Math.ceil(((i + s) / (nx - 1)) * (W - 1));
    const y0 = Math.floor((1 - (j + s) / (ny - 1)) * (H - 1)),
      y1 = Math.ceil((1 - j / (ny - 1)) * (H - 1));
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y += 2) for (let x = x0; x <= x1; x += 2) if (inkAt[(y * W + Math.min(x, W - 1)) * 4 + 3] > 8) return true;
    return false;
  };
  const whole = (i, j, s) => {
    const at = (x, y) => inv[(j + y) * nx + i + x];
    const p = at(0, 0),
      q = at(s, 0),
      r = at(0, s),
      t = at(s, s);
    if (!p || !q || !r || !t) return false;
    for (let y = 0; y <= s; y++)
      for (let x = 0; x <= s; x++) {
        const fx = x / s,
          fy = y / s;
        const flat = (p * (1 - fx) + q * fx) * (1 - fy) + (r * (1 - fx) + t * fx) * fy;
        if (Math.abs(at(x, y) - flat) > flat * 0.006) return false;
      }
    return true;
  };
  const levels = [];
  let missing = 0;
  for (let j = 0; j < ny - 1; j += CELL)
    for (let i = 0; i < nx - 1; i += CELL) {
      if (i + CELL < nx && j + CELL < ny && whole(i, j, CELL)) {
        if (!painted(i, j, CELL)) continue;
        quad(i, j, CELL);
        levels.push(1 / inv[j * nx + i]);
        continue;
      }
      for (let y = j; y < Math.min(j + CELL, ny - 1); y++)
        for (let x = i; x < Math.min(i + CELL, nx - 1); x++) {
          const k = y * nx + x,
            four = [inv[k], inv[k + 1], inv[k + nx], inv[k + nx + 1]];
          const lo = Math.min(...four),
            hi = Math.max(...four);
          if (!painted(x, y, 1)) continue;
          if (lo > 0 && hi / lo < 1.06) quad(x, y, 1);
          else missing++;
        }
    }
  // How far the pieces slide apart, in words, after one step to the side.
  // On one flat wall that is near nothing and the word can always be read.
  const mean = levels.reduce((p, z) => p + 1 / z, 0) / (levels.length || 1);
  const slide = (0.8 * 2 * Math.sqrt(levels.reduce((p, z) => p + (1 / z - mean) ** 2, 0) / (levels.length || 1))) / wide;
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(spots, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uvs, 2));
  g.setAttribute("color", new T.Float32BufferAttribute(tints, 3));
  const map = new T.CanvasTexture(paint.canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: colour, map, vertexColors: true, transparent: true, opacity: 0.93, side: T.DoubleSide, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  m.renderOrder = 60;
  m.raycast = none;
  m.userData.paint = true;
  m.userData.slide = slide;
  m.userData.missing = missing / (levels.length * CELL * CELL + missing || 1);
  return m;
}
// Is the player where the word joins up, and looking at it?
const dir = new T.Vector3(),
  want = new T.Vector3();
export function joined(thing, camera) {
  const [x, y, z] = thing.at.eye,
    p = camera.position;
  if (Math.hypot(p.x - x, p.z - z) > 0.3 || Math.abs(p.y - y) > 0.4) return false;
  want.set(...thing.at.p).sub(p).normalize();
  return camera.getWorldDirection(dir).dot(want) > 0.955;
}
// A ring on the floor where the sign can be read. The hint draws it.
export function footmark(thing, floor) {
  const m = new T.Mesh(new T.RingGeometry(0.17, 0.215, 56), new T.MeshBasicMaterial({ color: 0xffdf8c, transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(thing.at.eye[0], floor + 0.012, thing.at.eye[2]);
  m.renderOrder = 61;
  m.raycast = none;
  m.userData.paint = true;
  return m;
}
