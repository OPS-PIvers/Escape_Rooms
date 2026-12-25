// Olsen's cutter. The tin on the blanket is the same one the player
// lowered. In a lost night its place on the sleigh stays empty.
import * as T from "../../vendor/three.module.min.js";
import { add, mesh, lathe, softBox, standard, printed, canvasMap, paperTooth } from "../kit/craft.js";
import { tin, markTin } from "./relics.js";
import { joinery, sawn, spindle, steamed } from "./joinery.js";
import { pictures } from "./farewell.js";
import { asset } from "../archiveModel.js";
import { GRAINS } from "./grains.js";

const sides = [-1, 1];
const PI = Math.PI;
function curve(parent, mat, r, points, steps = 64) {
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  return add(parent, mesh(steamed(new T.TubeGeometry(path, steps, r, 14), path.getLength(), r), mat));
}
function block(group, mat, x, y, z, w, h, d, angle = 0, bevel = 0.005) {
  const obj = add(group, mesh(sawn(bevel ? softBox(w, h, d, bevel) : new T.BoxGeometry(w, h, d), w, h, d), mat), x, y, z);
  obj.rotation.z = angle;
  return obj;
}
function spun(group, mat, x, y, z, points) {
  return add(group, mesh(lathe(points, 36), mat), x, y, z);
}
function enamel(group, x, y, z, txt) {
  const plate = canvasMap(
    260,
    40,
    (ctx, w, h) => {
      ctx.fillStyle = "#5e201e";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = ctx.strokeStyle = "#f6d18b";
      ctx.lineWidth = 2;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.textAlign = "center";
      ctx.font = "bold 21px Georgia";
      ctx.fillText(txt, w / 2, 27);
      paperTooth(ctx, w, h, 100, 0.28);
    },
    2,
  );
  return add(group, mesh(new T.PlaneGeometry(0.435, 0.067), printed(plate, 0.46)), x, y, z);
}

// The body of the cutter is modelled and lit with the school, in
// art/last_lesson/yard/sleigh.py. Its name plate and traces are added here.
function fittings(g) {
  for (const s of sides) enamel(g, 0, 0.545, s * 0.3348, "O L S E N    •    1 9 3 1").rotation.y = s === 1 ? 0 : PI;
  // Leather traces are tied off on the towbar while the horse is out.
  const hide = standard(0x3a2114, 0, 0.72);
  for (const s of sides)
    curve(g, hide, 0.011, [
      [1.047, 0.569, s * 0.29],
      [1.13, 0.52, s * 0.33],
      [1.16, 0.3, s * 0.2],
      [1.135, 0.2, s * 0.11],
      [1.092, 0.25, 0],
      [1.047, 0.569, s * 0.15],
    ]);
}

function blanket(g) {
  const check = canvasMap(
    384,
    384,
    (ctx, w, h) => {
      ctx.fillStyle = "#9e2922";
      ctx.fillRect(0, 0, w, h);
      for (let axis = 0; axis < 2; axis++) {
        for (let i = 0; i < 4; i++) {
          const x = 96 * i;
          ctx.fillStyle = "#1e2639a9";
          ctx.fillRect(x + 24, 0, 48, h);
          ctx.fillStyle = "#281f24aa";
          ctx.fillRect(x + 17, 0, 4, h);
          ctx.fillRect(x + 75, 0, 4, h);
          ctx.fillStyle = "#efba6999";
          ctx.fillRect(x + 46, 0, 4, h);
          ctx.fillRect(x, 0, 2, h);
        }
        ctx.rotate(PI / 2);
        ctx.translate(0, -h);
      }
      for (let i = -400; i < 400; i += 4) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + w, h);
        ctx.lineWidth = 1.15;
        ctx.strokeStyle = "#ffdec433";
        ctx.stroke();
      }
      paperTooth(ctx, w, h, 1219, 0.21);
    },
    1.4,
  );
  const wool = printed(check, 0.99, { bumpMap: check, bumpScale: 0.009 });
  for (let j = 0; j < 3; j++) {
    const pad = block(g, wool, -0.066 + j * 0.011, 0.427 + j * 0.044, 0.014, 0.912, 0.053, 0.47, 0, 0.02);
    pad.rotation.y = 0.017 * Math.sin(j * 2);
  }
  return wool;
}

function handBell(g, brass, wood, iron) {
  // Suspended from the hook with a short red loop. Pivot near the
  // leather, so the rim describes a larger arc than the handle.
  // The hanger is one round bar, forged over at the top into a hook.
  curve(g, iron, 0.0135, [
    [0.647, 0.408, 0.294],
    [0.647, 0.85, 0.294],
    [0.647, 1.08, 0.294],
    [0.643, 1.19, 0.296],
    [0.612, 1.262, 0.312],
    [0.555, 1.287, 0.336],
    [0.503, 1.262, 0.351],
    [0.474, 1.213, 0.355],
    [0.443, 1.1935, 0.355],
    [0.415, 1.207, 0.355],
    [0.404, 1.235, 0.355],
  ], 160);
  add(g, mesh(new T.SphereGeometry(0.0165, 20, 14), iron), 0.404, 1.239, 0.355);
  const handle = add(g, new T.Group(), 0.443, 1.2, 0.355);
  const leather = standard(0x873026, 0.1, 0.52);
  curve(handle, leather, 0.009, [
    [0, -0.084, 0],
    [0, -0.03, 0.021],
    [0, 0.004, 0.019],
    [0, 0.017, 0],
    [0, 0.004, -0.019],
    [0, -0.03, -0.021],
    [0, -0.084, 0],
  ]);
  const grip = spun(handle, wood, 0, -0.245, 0, [
    [0, 0],
    [0.026, 0],
    [0.03, 0.028],
    [0.022, 0.102],
    [0.028, 0.126],
    [0.031, 0.147],
    [0.019, 0.161],
    [0, 0.166],
  ]);
  spindle(grip.geometry);
  const bell = spun(handle, brass, 0, -0.393, 0, [
    [0.113, 0.006],
    [0.117, 0.017],
    [0.089, 0.051],
    [0.071, 0.122],
    [0.045, 0.145],
    [0.026, 0.147],
    [0.026, 0.17],
    [0, 0.17],
  ]);
  bell.material.side = T.DoubleSide;
  for (const [y, r] of [
    [-0.38, 0.116],
    [-0.355, 0.101],
    [-0.296, 0.074],
  ])
    add(handle, mesh(new T.TorusGeometry(r, 0.004, 8, 42), brass), 0, y, 0).rotation.x = PI / 2;
  const clapper = add(handle, mesh(new T.SphereGeometry(0.025, 22, 15), iron), 0, -0.392, 0);
  block(handle, iron, 0, -0.31, 0, 0.013, 0.15, 0.013, 0, 0);
  return { handle, clapper };
}

// Brass that lives in a barn: brown in the hollows, bright where it's held.
function tarnished() {
  const brass = standard(0xa98350, 0.85, 0.34);
  brass.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("void main() {", "varying vec3 vSpot;\nvoid main() {\n  vSpot = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `varying vec3 vSpot;${GRAINS}\nvoid main() {`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        // Rubbed bright on the shoulder and the lip, brown beside the beads.
        float up = vSpot.y, bead = exp(-pow((up - .038) / .009, 2.)) + exp(-pow((up - .097) / .008, 2.)) + .8 * exp(-pow((up - .014) / .005, 2.));
        float stain = cloudy(vSpot * 21. + 1.6 * cloudy(vSpot * 13. + 7.));
        float dull = clamp(smoothstep(.4, .74, stain + .16 * bead) + .3 * bead, 0., 1.);
        diffuseColor.rgb *= mix(vec3(1.), vec3(.56, .47, .39), dull);`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor += .26 * dull;");
  };
  brass.customProgramCacheKey = () => "tarnished brass";
  return brass;
}
// Lamp glass: clear where you look straight through it, bright at its rim
// and warm round the flame.
function hotGlass() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 faces, eye; varying float up;
      void main() {
        vec4 at = modelViewMatrix * vec4(position, 1.);
        faces = normalMatrix * normal; eye = -at.xyz; up = position.y;
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: `
      varying vec3 faces, eye; varying float up;
      void main() {
        float rim = 1. - abs(dot(normalize(faces), normalize(eye)));
        float near = exp(-pow((up - .07) / .055, 2.));
        vec3 color = mix(vec3(.62, .66, .74), vec3(2.4, 1.15, .36), .25 + .75 * near);
        gl_FragColor = vec4(color, .07 + .2 * near * (1. - rim) + .5 * pow(rim, 3.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
function oilLamp(g, iron, brass) {
  const lamp = add(g, new T.Group(), -0.664, 0.404, -0.118);
  spun(lamp, iron, 0, 0, 0, [
    [0, 0],
    [0.112, 0],
    [0.113, 0.025],
    [0.095, 0.036],
    [0.091, 0.071],
    [0.075, 0.084],
    [0.052, 0.085],
    [0.05, 0.108],
    [0, 0.108],
  ]);
  // A flat wick in a brass burner, and the flame standing in clear glass.
  spun(lamp, brass, 0, 0.1, 0, [
    [0.04, 0],
    [0.041, 0.012],
    [0.026, 0.026],
    [0.013, 0.031],
    [0.011, 0.024],
    [0, 0.024],
  ]);
  const fire = new T.MeshBasicMaterial({ color: new T.Color(9, 4.6, 1.35) });
  const flame = spun(lamp, fire, 0, 0.126, 0, [
    [0, 0],
    [0.011, 0.005],
    [0.0155, 0.017],
    [0.0125, 0.034],
    [0.006, 0.052],
    [0, 0.066],
  ]);
  flame.scale.z = 0.45;
  const globe = spun(lamp, hotGlass(), 0, 0.091, 0, [
    [0.04, 0],
    [0.062, 0.018],
    [0.073, 0.05],
    [0.07, 0.09],
    [0.056, 0.14],
    [0.045, 0.18],
    [0.046, 0.204],
  ]);
  globe.renderOrder = 2;
  spun(lamp, brass, 0, 0.289, 0, [
    [0, 0],
    [0.085, 0],
    [0.089, 0.015],
    [0.048, 0.032],
    [0.056, 0.05],
    [0.038, 0.085],
    [0, 0.085],
  ]);
  for (const s of sides)
    curve(lamp, iron, 0.012, [
      [0.067 * s, 0.041, 0],
      [0.104 * s, 0.117, 0],
      [0.101 * s, 0.274, 0],
      [0.077 * s, 0.313, 0],
      [0.032 * s, 0.321, 0],
    ]);
  curve(lamp, iron, 0.005, [
    [-0.092, 0.237, 0],
    [-0.119, 0.354, 0],
    [0, 0.464, 0],
    [0.119, 0.354, 0],
    [0.092, 0.237, 0],
  ]);
  const light = add(lamp, new T.PointLight(0xffa74e, 0.87, 1.6, 1.74), 0, 0.187, 0.096);
  const glow = canvasMap(
    128,
    128,
    (ctx) => {
      const grad = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
      grad.addColorStop(0, "#fff39aaa");
      grad.addColorStop(0.31, "#ff9a392d");
      grad.addColorStop(1, "#ff9d3600");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    },
    1,
  );
  const halo = add(
    lamp,
    new T.Sprite(new T.SpriteMaterial({ map: glow, transparent: true, blending: T.AdditiveBlending, depthWrite: false })),
    0,
    0.184,
    0.089,
  );
  halo.scale.setScalar(0.9);
  return { lamp, flame, light };
}

// One distinct note travels with each possible outcome.
const luggage = {
  carbon: [
    "E. AVERY",
    "COPY FOR FILE",
    "A blue fingerprint beside Miss Avery’s name. Every letter she sends from now on will have a copy for Walter.",
  ],
  library: [
    "PINE HOLLOW LIBRARY",
    "NEW READERS",
    "Walter’s pencilled bookmark. His kid sister has drawn another one beside it.",
  ],
  press: [
    "THE GAZETTE",
    "BY HAND",
    "The editor’s address, copied from the clipping. Miss Avery has underlined the front page.",
  ],
  private: ["WALTER PRUITT", "PRIVATE", "Walter’s copy. On the flap, in small letters, he has written his own return date."],
  signed: ["RUTH LINDQVIST", "AIR MAIL", "Two sheets and a piece of carbon paper. One copy for each of them."],
  friends: [
    "RUTH LINDQVIST",
    "FROM WALTER",
    "Walter has borrowed a pencil. You watch him cross out “Dear Miss Lindqvist” and write “Ruth”.",
  ],
  truth: [
    "COUNTY SPELLING BEE",
    "FOR THE JUDGE",
    "Walter’s note is one line long. “Could we go over the last round again?”",
  ],
  sealed: ["OPEN TOGETHER", "JUNE 1957", "Walter has written “I’ll bring the lemonade” beneath the invitation."],
  ashes: ["CLASS OF 1947", "REUNION", "Seventeen places at the table. Miss Avery will sit between two old friends."],
  dark: ["CLASS OF 1947", "REUNION", "An invitation for every pupil. For Walter, a blank name tag to fill in himself."],
  dawn: ["ROOM 4", "LOST PROPERTY", "A single red mitten and a harmonica. Mr Olsen found them on his last round."],
};

export async function sleigh(scene, materials) {
  // Its own weight has settled the runners an inch and a half into the snow.
  const g = add(scene, new T.Group(), 0.22, -0.036, 0);
  g.rotation.y = 0.105;
  const { grain, iron } = materials;
  const wood = joinery(grain, 0x7d5230);
  const brass = tarnished();
  fittings(g);
  blanket(g);
  const { capsule, capsuleFront } = tin();
  add(g, capsule, -0.218, 0.664, 0.012);
  capsule.rotation.y = -0.08;
  const { handle, clapper } = handBell(g, brass, wood, iron);
  const { lamp, flame, light } = oilLamp(g, iron, brass);
  const mail = add(g, new T.Group(), 0.134, 0.55, 0.022);
  const kraft = standard(0xc0975f, 0.02, 0.95);
  block(mail, kraft, 0, 0.009, 0, 0.206, 0.021, 0.298);
  const tag = standard(0xf4edd9, 0.01, 0.83);
  const name = add(mail, mesh(new T.PlaneGeometry(0.187, 0.117), tag), 0, 0.023, 0.053);
  name.rotation.x = -PI / 2;
  const art = await new T.TextureLoader().loadAsync(asset("assets/lesson/farewell.webp"));
  art.colorSpace = T.SRGBColorSpace;
  art.repeat.set(0.494, 0.494);
  const sketch = add(mail, mesh(new T.PlaneGeometry(0.185, 0.124), printed(art)), 0, 0.024, -0.074);
  sketch.rotation.x = -PI / 2;
  mail.rotation.y = -0.103;
  const redTwine = standard(0x982413, 0.01, 0.82);
  block(mail, redTwine, 0, 0.012, -0.008, 0.212, 0.03, 0.006, 0, 0);
  block(mail, redTwine, -0.091, 0.012, 0, 0.005, 0.032, 0.302, 0, 0);

  g.traverse((obj) => {
    if (!obj.isMesh || obj.material.transparent) return;
    obj.castShadow = obj.receiveShadow = true;
    obj.userData.action = "sleigh";
  });
  for (const [part, key] of [
    [mail, "letter"],
    [capsule, "tin"],
    [handle, "bell"],
    [lamp, "lamp"],
  ]) {
    part.traverse((obj) => {
      if (obj.isMesh && !obj.material.transparent) obj.userData.action = key;
    });
  }
  // The gaps in the handle and thin paper edges would otherwise make
  // these very small targets frustrating on touch screens.
  const hit = new T.MeshBasicMaterial({ visible: false });
  const aim = block(handle, hit, 0, -0.213, 0, 0.257, 0.456, 0.247, 0, 0);
  aim.userData.action = "bell";
  const parcel = block(mail, hit, 0, 0.016, 0, 0.222, 0.057, 0.308, 0, 0);
  parcel.userData.action = "letter";

  function load(s, c) {
    const [to, sub, body] = luggage[s.over];
    capsule.visible = s.capsuleDown || s.bricksOut;
    markTin(capsuleFront, c);
    tag.map?.dispose();
    tag.map = canvasMap(
      334,
      204,
      (ctx, w, h) => {
        ctx.fillStyle = "#ebd9b9";
        ctx.fillRect(0, 0, w, h);
        ctx.textAlign = "center";
        ctx.fillStyle = "#3c3127";
        ctx.font = "bold 23px Georgia";
        ctx.fillText(to, w / 2, 100, 280);
        ctx.font = "bold 18px Georgia";
        ctx.fillText(sub, w / 2, 140);
        ctx.fillStyle = "#983e2d";
        ctx.fillRect(263, 8, 46, 46);
        ctx.fillStyle = "#e4b371";
        ctx.fillText("3¢", 286, 37);
        paperTooth(ctx, w, h, 846, 0.17);
      },
      1.8,
    );
    tag.needsUpdate = true;
    sketch.visible = !!pictures[s.picture];
    if (sketch.visible) art.offset.set(0.003 + (s.picture % 2) * 0.5, s.picture < 2 ? 0.503 : 0.003);
    return { capsule: capsule.visible, body };
  }

  function update(t, sinceBell) {
    const sway = Math.sin(sinceBell * 14) * Math.exp(-2 * sinceBell);
    handle.rotation.z = sway * 1.32;
    clapper.position.x = 0.041 * Math.sin(sinceBell * 18) * Math.exp(-sinceBell);
    light.intensity = 0.81 + 0.023 * Math.cos(t * 14) + 0.039 * Math.sin(t * 7.3);
    flame.scale.y = 0.4 + light.intensity * 0.74;
  }
  return { g, load, update };
}
