// The thaw is still months away. A low sun over the east field, two belts
// of spruce, a crust of wind-packed snow and tracks from the hill road.
import * as T from "../../vendor/three.module.min.js";
import { add, mesh, printed, seeded, canvasMap, tau, getAnisotropy } from "../kit/craft.js";
import { asset } from "../archiveModel.js";

const { smoothstep, lerp } = T.MathUtils;
export async function winter(scene, low) {
  const loader = new T.TextureLoader();
  const [dawn, pine] = await Promise.all(
    ["morning", "spruce"].map((name) => loader.loadAsync(asset("assets/lesson/" + name + ".webp"))),
  );
  // Wrap the landscape once around the horizon. Extend the cold part of
  // the sky round the north side, so there's only one sunrise.
  const sky = canvasMap(
    2048,
    1024,
    (ctx, w, h) => {
      const field = dawn.image,
        fw = field.width,
        fh = field.height;
      const y = 278,
        tall = 354;
      const gradient = ctx.createLinearGradient(0, 0, 0, h);
      for (const [stop, tint] of [
        [0, "#5677a6"],
        [0.2715, "#91acd2"],
        [0.5, "#f0c7be"],
        [0.6, "#b9c6df"],
        [1, "#afbfdb"],
      ])
        gradient.addColorStop(stop, tint);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
      const draw = (source, span, at, length, flip = false) => {
        ctx.save();
        ctx.translate(at, y);
        ctx.scale(flip ? -1 : 1, 1);
        ctx.drawImage(field, source * fw, 0, span * fw, fh, 0, 0, length, tall);
        ctx.restore();
      };
      draw(0, 1, 71, 1020);
      draw(0.55, 0.45, 1582, 492, true);
      draw(0.55, 0.45, 1581, 366);
      // Round the back the field runs out to the left of the sunrise again.
      // Lay it over the other picture with a wide soft edge.
      draw(0, 0.05, 72, 73, true);
      const over = document.createElement("canvas");
      over.width = 470;
      over.height = tall;
      const veil = over.getContext("2d");
      veil.translate(470, 0);
      veil.scale(-1, 1);
      veil.drawImage(field, 0, 0, 0.324 * fw, fh, 0, 0, 470, tall);
      veil.setTransform(1, 0, 0, 1, 0, 0);
      veil.globalCompositeOperation = "destination-in";
      const edge = veil.createLinearGradient(0, 0, 330, 0);
      edge.addColorStop(0, "#0000");
      edge.addColorStop(1, "#000");
      veil.fillStyle = edge;
      veil.fillRect(0, 0, 470, tall);
      ctx.drawImage(over, w + 72 - 470, y);
      // The back seam is behind the school, high above the tree line.
      const blend = ctx.createLinearGradient(0, y, 0, y + 72);
      blend.addColorStop(0, "#91acd2");
      blend.addColorStop(1, "#91acd200");
      ctx.fillStyle = blend;
      ctx.fillRect(0, y, w, 72);
      ctx.fillStyle = "#b9c6df";
      ctx.fillRect(0, y + tall, w, h - y - tall);
    },
    1,
  );
  sky.mapping = T.EquirectangularReflectionMapping;
  scene.background = scene.environment = sky;
  scene.environmentIntensity = 0.58;
  scene.fog = new T.FogExp2(0xd6c7cf, 0.029);
  dawn.dispose();
  const hemi = new T.HemisphereLight(0xacc7fa, 0xa3a9c1, 1.17);
  scene.add(hemi);
  const sunlight = new T.DirectionalLight(0xffc18a, 3.2);
  sunlight.position.set(-7.1, 5.1, -14);
  sunlight.castShadow = true;
  const shadow = sunlight.shadow;
  shadow.mapSize.setScalar(low ? 1024 : 2048);
  Object.assign(shadow.camera, { left: -8.6, right: 8.6, top: 5.7, bottom: -4.7, near: 1, far: 31 });
  shadow.camera.updateProjectionMatrix();
  shadow.bias = -0.00018;
  shadow.normalBias = 0.014;
  scene.add(sunlight);

  const rand = seeded(19570215);
  pine.colorSpace = T.SRGBColorSpace;
  pine.anisotropy = getAnisotropy();
  const trunk = new T.MeshBasicMaterial({ map: pine, color: 0xcae2ff, alphaTest: 0.45, side: T.DoubleSide });
  const types = [0, 1].map((n) => {
    const geo = new T.PlaneGeometry(0.75, 1, 3, 5);
    const { uv, position } = geo.attributes;
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, (uv.getX(i) + n) * 0.5);
      position.setZ(i, Math.cos(position.getX(i) * 6) * 0.036);
    }
    return geo;
  });
  // Arrange in broken clusters, leaving a gap to see the open fields.
  const trees = [];
  for (let row = 0; row < 3; row++)
    for (let j = 0; j < 24 + 12 * row; j++) {
      const a = ((j + rand() * 0.82) * tau) / (24 + 12 * row) - Math.PI;
      if (a > -0.96 && a < 0.22) continue;
      const r = 9.6 + 9 * row + rand() * 7;
      const h = lerp(4, 11, rand()) * (row === 2 ? 1.2 : 1);
      // None growing through the school.
      if (r * Math.sin(a) > -15 && r * Math.sin(a) < 15 && -r * Math.cos(a) > 4.4 && -r * Math.cos(a) < 12) continue;
      const t = add(scene, mesh(types[Number(rand() < 0.46)], trunk), r * Math.sin(a), 0.46 * h, -r * Math.cos(a));
      t.scale.set(h * (0.82 + rand() * 0.4), h, h);
      t.rotation.y = -a;
      t.castShadow = row === 0;
      trees.push(t);
    }
  for (const [x, z, h, n] of [
    [-7, -4.3, 7.8, 0],
    [-9.3, 1.6, 9.5, 1],
    [5.8, -6.9, 8.4, 0],
    [7.9, -4.8, 7.3, 1],
    [9.7, 2.4, 10, 0],
  ]) {
    const t = add(scene, mesh(types[n], trunk), x, 0.47 * h, z);
    t.rotation.y = Math.atan2(-x, -z);
    t.scale.setScalar(h);
    t.castShadow = true;
    trees.push(t);
  }

  // Wind ridges, footprints and the twin grooves of the runners are
  // sculpted into a single surface. The low sun catches their edges.
  const snow = canvasMap(
    512,
    512,
    (ctx, w, h) => {
      const img = ctx.createImageData(w, h),
        data = img.data;
      const grain = seeded(43);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = (x + y * w) * 4;
          const c =
            244 +
            10 * (grain() - 0.5) +
            1.6 * Math.cos(((x + 14 * Math.sin((y * tau) / 512) + 5 * Math.sin((y * tau) / 128)) * tau) / 128) * Math.sin(((y + 9 * Math.sin((x * tau) / 256)) * tau) / 256);
          data[i] = data[i + 1] = data[i + 2] = c;
          data[i + 3] = 255;
        }
      ctx.putImageData(img, 0, 0);
    },
    1,
  );
  snow.wrapS = snow.wrapT = T.RepeatWrapping;
  snow.repeat.set(5, 5);
  const ground = new T.PlaneGeometry(17, 17, low ? 196 : 300, low ? 196 : 300);
  ground.rotateX(-Math.PI / 2);
  const { position } = ground.attributes;
  const colours = [];
  const ridge = (a, span) => Math.exp((-a * a) / span);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i);
    const r = Math.max(Math.abs(x), Math.abs(z));
    const edge = smoothstep(r, 2.7, 5.4);
    const wind =
      0.45 * Math.sin(0.89 * x - 0.47 * z) + 0.2 * Math.cos(x + 1.9 * z) + 0.16 * Math.cos(3 * x - 2 * z) + 0.1 * rand();
    let y = 0.018 * wind + 0.025 * edge;
    const bank = ridge(r - 5.4, 0.84);
    y += bank * (0.36 + 0.19 * wind) + edge * (0.057 + 0.078 * wind);
    // Swept clear under the porch, and heaped against its skirting.
    if (z > 3.1) y = lerp(Math.min(y, 0.2), y, smoothstep(Math.abs(x), 3.12, 3.6));
    if (z < 2.65 && z > -1.5) {
      const stride = Math.round(z / 0.42);
      const u = x - (-0.67 + Math.min(1, z / 2.1) * 0.51 + (stride % 2 ? 0.1 : -0.1) - 0.58 * ridge(z + 0.13, 0.6));
      const print = ridge(u, 0.006) * ridge(z - 0.42 * stride, 0.016);
      y -= 0.054 * print;
    }
    const path = z - 0.023 + (x * 0.103) / (1 + 0.028 * x * x);
    const trail = (ridge(path - 0.31, 0.006) + ridge(path + 0.31, 0.006)) * smoothstep(-x, -0.56, 0.1);
    y -= 0.028 * trail;
    const shade = 0.96 + 0.095 * wind - 0.105 * trail + Math.min(0, y) * 2.9 - 0.18 * ridge(z - 3, 0.08) * ridge(x, 3);
    colours.push(shade, shade, 0.96 * shade);
    position.setY(i, y);
  }
  ground.setAttribute("color", new T.Float32BufferAttribute(colours, 3));
  ground.computeVertexNormals();
  const field = mesh(ground, printed(snow, 0.92, { vertexColors: true, bumpMap: snow, bumpScale: 0.021, color: 0xe5eaf7 }));
  field.receiveShadow = true;
  scene.add(field);
  const pasture = add(
    scene,
    mesh(new T.PlaneGeometry(160, 160), new T.MeshBasicMaterial({ color: 0xb2bfd8 })),
    0,
    -0.081,
    0,
  );
  pasture.rotation.x = -Math.PI / 2;
  // A few last flakes, nearly still. Their speed is tied to real time.
  const coords = new Float32Array(3 * (low ? 240 : 640));
  for (let k = 0; k < coords.length; k++) coords[k] = rand() * 16 - 8;
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(coords.slice(), 3));
  // Soft round flakes that melt away as they pass the eye.
  const flake = new T.PointsMaterial({ color: 0xfff1df, size: 0.022, opacity: 0.85, transparent: true, depthWrite: false });
  flake.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying float vNear;\nvoid main() {")
      .replace("#include <fog_vertex>", "#include <fog_vertex>\n  vNear = smoothstep(.35, 1.1, -mvPosition.z);");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "varying float vNear;\nvoid main() {")
      .replace(
        "vec4 diffuseColor = vec4( diffuse, opacity );",
        "vec4 diffuseColor = vec4( diffuse, opacity * vNear * (1. - smoothstep(.12, .5, length(gl_PointCoord - .5))) );",
      );
  };
  scene.add(new T.Points(geo, flake));
  return (time, camera) => {
    for (const tree of trees)
      tree.rotation.y = Math.atan2(camera.position.x - tree.position.x, camera.position.z - tree.position.z);
    const arr = geo.attributes.position;
    for (let i = 0; i < arr.count; i++) {
      const j = 3 * i;
      arr.setXYZ(
        i,
        coords[j] + 0.32 * Math.sin(time * 0.58 + i),
        7 - ((8 + coords[j + 1] + time * (0.24 + (0.12 * (i % 5)) / 5)) % 7),
        coords[j + 2] + 0.15 * Math.cos(time + i),
      );
    }
    arr.needsUpdate = true;
  };
}
