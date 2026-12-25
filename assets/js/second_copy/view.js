// The museum in 3D: drawing, looking and walking.
// Adapted from the media center's view.js (itself from The Last Lesson's
// and Night Shift's): the same software-GPU detection, Smooth/Sharp
// step-down, drag and pointer-lock looking, and touch pad. Collision comes
// from the model's own floor map (walk.js).
import * as T from "../../vendor/three.module.min.js";
import { bindLook } from "../kit/look.js";
import { asset, loadSet } from "../archiveModel.js";
import { setAnisotropy } from "../kit/craft.js";
import * as W from "./walk.js";
import { mixScene } from "./sound.js";
import { props } from "./props.js";
import { slim } from "../kit/slim.js";
import { sight } from "./sight.js";
import { STATIONS } from "./story.js";
import { BARK_MEAN, FUR_MEAN, STONE_MEAN } from "./bark.js";

const { clamp } = T.MathUtils;
const $ = (selector) => document.querySelector(selector);
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const ease = W.ease;
const advance = (value, goal, step) => value + clamp((Number(goal) || 0) - value, -step, step);

// Reflections for a stone hall lit from above: the room's own probe, a
// glint from the oculus in the dome and from the hall's clerestory windows.
const mean = (rgb) => rgb.map((v) => Math.max(v, 0.02).toFixed(5)).join(",");
// Where the storage's floor starts (shared.STORE_Y0).
const STORAGE_Y = (31.2 + 6.4 * Math.cos(Math.PI / 12) + 0.3).toFixed(4);
const power = `
float lampHere(){return lamp;}
uniform sampler2D fur,stone,sheet2,cities;
float cell(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
// The long joints of the galleries' floorboards (shell.board_floor: 59 boards
// across each side) and the saw cuts in the storage's concrete (every 2 m
// from its south-west corner), and between the hall's and the vestibule's
// limestone slabs (shell.stone_floor), ruled by how much of the pixel each
// covers, so they thin out with distance instead of breaking into dots.
float ruled(float d,float px,float wide){
  return clamp((wide*.5+px*.5-abs(d))/px,0.,min(1.,wide/px));
}
float joints(vec3 at){
  vec2 q=vec2(abs(at.x),-at.z);
  vec2 px=max(vec2(length(vec2(dFdx(at.x),dFdy(at.x))),length(vec2(dFdx(at.z),dFdy(at.z)))),1e-5);
  if(q.x>4.4&&q.y<24.){
    float w=8.2/59.,k=(q.x-4.4)/w;
    return ruled((k-floor(k+.5))*w,px.x,.0026);
  }
  if(q.x<3.&&q.y>${STORAGE_Y}){
    vec2 k=vec2(at.x+3.,q.y-${STORAGE_Y})/2.;
    vec2 d=(k-floor(k+.5))*2.;
    return .8*max(ruled(d.x,px.x,.006),ruled(d.y,px.y,.006));
  }
  // The hall: 12 x 38 slabs inside a 0.3 m border.
  if(q.x<3.702&&q.y>.298&&q.y<23.702){
    vec2 w=vec2(7.4/12.,23.4/38.),k=vec2(at.x+3.7,q.y-.3)/w;
    vec2 d=(k-floor(k+.5))*w;
    return .8*max(ruled(d.x,px.x,.0036),ruled(d.y,px.y,.0036));
  }
  // The vestibule: one row of five.
  if(q.x<1.252&&q.y>24.25&&q.y<24.818){
    float k=(at.x+1.25)*2.;
    return .8*ruled((k-floor(k+.5))*.5,px.x,.0036);
  }
  // The rotunda: 24 radial joints across its broad limestone band, between
  // the two black rings (shell.rose_floor).
  vec2 d=vec2(at.x,q.y-31.2);
  float r=length(d);
  if(r>2.3&&r<${(6.4 * Math.cos(Math.PI / 12) - 0.55).toFixed(4)}){
    float a=atan(d.y,d.x)*24./6.2831853,near=floor(a+.5)*6.2831853/24.;
    vec2 n=vec2(-sin(near),cos(near));
    float wide=max(length(vec2(dot(n,vec2(dFdx(at.x),-dFdx(at.z))),dot(n,vec2(dFdy(at.x),-dFdy(at.z))))),1e-5);
    return .8*ruled(dot(n,d),wide,.0036);
  }
  return 0.;
}
// The dark grooves between upright boards, ruled the same way: the den's
// walnut panelling on Gallery VI's south and east walls (exhibits.py
// VEE_GROOVES, 7 mm) and the front of Gallery II's trade counter
// (museum.trade_counter, 17 boards, 4.5 mm).
float scored(float k,float px){
  k=mod(k,.4064);
  return ruled(min(min(k,.4064-k),min(abs(k-.1),abs(k-.24))),px,.007);
}
float grooves(vec3 at){
  vec2 px=max(vec2(length(vec2(dFdx(at.x),dFdy(at.x))),length(vec2(dFdx(at.z),dFdy(at.z)))),1e-5);
  if(at.y<2.62){
    if(abs(at.z+.214)<.003&&at.x>9.53&&at.x<12.58)return scored(12.585-at.x,px.x);
    if(abs(at.x-12.586)<.003&&at.z>-2.815&&at.z<-.21)return scored(2.82+at.z,px.y);
  }
  if(at.y<.916&&abs(at.z+14.039)<.004&&at.x>-11.86&&at.x<-8.54){
    float w=3.34/17.,k=(at.x+11.87)/w;
    return ruled((k-floor(k+.5))*w,px.x,.0045);
  }
  return 0.;
}
`;
const lighting = `
vec3 roomLights(vec3 v,vec3 n,vec3 r,float rough,float shine,vec3 light){
  #ifdef LOW_POWER
  vec3 room=textureCube(roomReflection,vec3(-r.x,r.y,r.z)).rgb;
  #else
  // Bare metal mirrors the room more sharply than polish does.
  vec3 room=textureCube(roomReflection,vec3(-r.x,r.y,r.z),(1.2+6.*rough)*(1.-.45*bare)).rgb;
  #endif
  // And with more contrast: lamps and windows stand out, the rest falls dark.
  room=mix(room,room*(.5+2.8*dot(room,vec3(.3,.5,.2))),bare);
  vec3 s=room*(.55+.45*min(light,vec3(1.4)));
  // Lamps and windows spark on metal and lay a soft sheen on leather
  // (grainOf 2); other polish shows a trace of them.
  float hide=abs(surfaceKind-2.)<.5?1.:0.;
  // The oculus (art/second_copy/shared.py ROT, DOME_TOP).
  s+=vec3(.95,.97,1.)*(2.4+60.*bare+340.*hide)*spec(v,n,vec3(0.,10.2,-31.2),shine);
  // The nearest clerestory window in the hall, each side.
  float wy=clamp(floor(-at.z/8.)*8.+4.,4.,20.);
  float pane=1.2+120.*hide;
  s+=vec3(.9,.94,1.)*pane*spec(v,n,vec3(-4.2,5.8,-wy),shine*.5);
  s+=vec3(.9,.94,1.)*pane*spec(v,n,vec3(4.2,5.8,-wy),shine*.5);
  // In a gallery, its four drum lights (shell.gallery).
  if(abs(at.x)>4.4&&at.z>-24.&&at.z<0.){
    float gx=at.x<0.?-12.6:4.4,gy=floor(-at.z/8.)*8.+.2;
    float power=5.+31.*bare+43.*hide;
    for(int i=0;i<4;i++){
      vec3 drum=vec3(gx+(i<2?2.05:6.15),4.33,-(gy+(i==0||i==2?1.9:5.7)));
      s+=vec3(1.,.9,.76)*power*spec(v,n,drum,shine);
    }
  }
  return s;
}`;

function mount(scene, parts) {
  function pivot(name, x, y, z) {
    const obj = new T.Group();
    obj.position.set(x, y, z);
    scene.add(obj);
    obj.updateMatrixWorld();
    // A part-built preview set (art/second_copy/stage.py ONLY) lacks some.
    if (parts[name]) obj.attach(parts[name]);
    return obj;
  }
  // Hinges in Three's frame (Blender x, z, -y), from art/second_copy/shell.py:
  // the storage door hangs at the west jamb of its opening in the rotunda's
  // north face, 0.27 m into the wall; the stair door at the north jamb of
  // its opening in the storage's east wall, 0.25 m into the wall.
  const GAP = 0.003;
  const NORTH = 31.2 + 6.4 * Math.cos(Math.PI / 12);
  const pivots = {
    store: pivot("store-door", -0.5 + GAP, 0, -(NORTH + 0.27)),
    stair: pivot("exit-door", 3.25, 0, -(43.68 + GAP)),
  };
  // Gallery II's strongbox lid hinges at the back of its top edge
  // (art/second_copy/furnish.py STRONGBOX, museum.strongbox: 0.4 deep,
  // the lid's underside at 0.285 m).
  if (parts["strongbox-lid"]) pivots.box = pivot("strongbox-lid", -8.15, 0.285, -(14.25 + 0.2 + 0.002));
  // Gallery VI's television: the channel knob turns about its own middle
  // (gallery6.py TV; exhibits.console_television).
  if (parts["tv-knob"]) pivots.knob = pivot("tv-knob", 10.95 - 0.3502, 0.676, -0.52);
  // The clock over the fire doors (shell.hall_ends): its hands turn about
  // the dial's middle and jump a minute at a time.
  for (const hand of ["hour", "minute"]) if (parts["hall-clock-" + hand]) pivots[hand] = pivot("hall-clock-" + hand, 0, CLOCK_Z, 0);
  // Gallery I's three gate dials: each needle turns about its plate's
  // normal (art/second_copy/furnish.py _apron, _gate_pivots; Blender
  // positions here, turned into Three's frame).
  const RELIEF = [-8.6, 20.0],
    TABLE = { w: 1.86, d: 1.96, h: 0.86 };
  // museum.SELECT_H 0.15, SELECT_PIVOT 0.02.
  const needleZ = TABLE.h - 0.12 - 0.15 / 2 + 0.02;
  const plates = {
    north: { x: RELIEF[0] - 0.212, y: RELIEF[1] + TABLE.d / 2, ax: 0, ay: -1 },
    south: { x: RELIEF[0] + 0.432, y: RELIEF[1] - TABLE.d / 2, ax: 0, ay: 1 },
    east: { x: RELIEF[0] + TABLE.w / 2, y: RELIEF[1] + 0.266, ax: -1, ay: 0 },
  };
  const needles = {};
  for (const [k, p] of Object.entries(plates)) {
    const x = p.x - p.ax * 0.0105,
      y = p.y - p.ay * 0.0105;
    if (parts["gate-needle-" + k]) needles[k] = { group: pivot("gate-needle-" + k, x, needleZ, -y), axis: new T.Vector3(p.ax, 0, -p.ay), angle: 0 };
  }
  const SELECT = 0.62;
  const slide = (name, axis, v) => {
    if (parts[name]) parts[name].position[axis] = v;
  };
  const pose = { store: 0, stair: 0, caseDrawer: 0, mapDrawer: 0, reliefDrawer: 0, benchDrawer: 0, mailDrawer: 0, logDrawer: 0, box: 0 };
  const timing = { store: 1.1, stair: 0.9, caseDrawer: 0.4, mapDrawer: 0.4, reliefDrawer: 0.4, benchDrawer: 0.5, mailDrawer: 0.5, logDrawer: 0.5, box: 0.9 };
  // The endings that go out by the stairs.
  const left = ["second", "halfstory", "mystery", "wrong", "cart"];
  function animate(s, dt) {
    const step = reduce.matches ? 1 : dt;
    let moving = false;
    const goals = { store: s.storeOpen, stair: s.done && left.includes(s.over), caseDrawer: s.caseOpen, mapDrawer: s.mapOpen, reliefDrawer: s.reliefOpen, benchDrawer: s.benchOpen, mailDrawer: s.mailOpen, logDrawer: s.logOpen, box: s.boxOpen };
    for (const key in timing) {
      const v = advance(pose[key], goals[key], step / timing[key]);
      moving ||= v !== pose[key];
      pose[key] = v;
    }
    for (const [k, n] of Object.entries(needles)) {
      const goal = ((s.gates?.[k] ?? 1) - 1) * SELECT;
      const v = dt >= 99 || reduce.matches ? goal : n.angle + Math.sign(goal - n.angle) * Math.min(Math.abs(goal - n.angle), dt * 4);
      moving ||= v !== n.angle;
      n.angle = v;
      n.group.quaternion.setFromAxisAngle(n.axis, v);
    }
    if (pivots.knob) {
      // Numbered 2 to 13 round the dial, 2 at the top.
      const goal = ((STATIONS.tv[s.channel] - 2) * Math.PI) / 6;
      const v = dt >= 99 || reduce.matches ? goal : pivots.knob.rotation.z + Math.sign(goal - pivots.knob.rotation.z) * Math.min(Math.abs(goal - pivots.knob.rotation.z), dt * 9);
      moving ||= v !== pivots.knob.rotation.z;
      pivots.knob.rotation.z = v;
    }
    if (pivots.minute) {
      const minute = 120 + Math.floor((s.limit ? Math.min(45, (s.elapsed * 45) / s.limit) : 0) + 1e-6);
      const turn = ((minute % 60) * Math.PI) / 30;
      moving ||= turn !== pivots.minute.rotation.z;
      pivots.minute.rotation.z = turn;
      pivots.hour.rotation.z = ((minute % 720) * Math.PI) / 360;
    }
    pivots.store.rotation.y = 1.45 * ease(pose.store);
    pivots.stair.rotation.y = -1.4 * ease(pose.stair);
    // The case's loading drawer slides out of its back (west, Three -x);
    // the map table's out of its north side (Three -z).
    slide("case-drawer", "x", -0.3 * ease(pose.caseDrawer));
    slide("map-drawer", "z", -0.3 * ease(pose.mapDrawer));
    // The relief table's out of its south side (Three +z).
    slide("relief-drawer", "z", 0.3 * ease(pose.reliefDrawer));
    // Gallery IV's bench opens north (Three -z); Gallery V's mail drawer
    // and Gallery VI's desk open west (Three -x).
    slide("bench-drawer", "z", -0.3 * ease(pose.benchDrawer));
    slide("mail-drawer", "x", -0.18 * ease(pose.mailDrawer));
    slide("log-drawer", "x", -0.3 * ease(pose.logDrawer));
    // The strongbox lid lifts its front up and back, past upright.
    if (pivots.box) pivots.box.rotation.x = -1.85 * ease(pose.box);
    return moving;
  }
  return { pose, pivots, animate };
}

// The view out of the hall's high windows (assets/second_copy/window.webp),
// hung well outside them on both sides, over the galleries' roofs, so the
// treetops shift against the sash as you walk. Its far ends, seen only at a
// slant down the hall, are the picture mirrored.
const OUTSIDE = { off: 16, wide: 30, foot: 7.6, near: 45, far: 70 };
// Through the half-round window over the fire doors, 16 m out and hung lower
// for the long look down the hall.
const SOUTH = { foot: 6.2, shift: 0.3 };
// The middle of the clock under it (shell.hall_ends).
const CLOCK_Z = 3.906;
function viewOut(scene, parts, map) {
  if (!map) return;
  // The baked pane stood in for the sky; the blinds between the windows only
  // kept the bake's suns apart.
  for (const name of ["sky-glass", "sun-blinds"]) parts[name]?.removeFromParent();
  const { off, wide, foot, near, far } = OUTSIDE;
  const tall = (wide * map.image.height) / map.image.width;
  const material = new T.MeshBasicMaterial({ map, toneMapped: false, fog: false });
  // Seen from the hall, the picture's left is on the viewer's left. The
  // sky's top row runs on over the picture's edge.
  const hang = (long, middle, shift, base, x, z, turn) => {
    const geometry = new T.PlaneGeometry(long, tall + 12);
    const at = geometry.attributes.position,
      uv = geometry.attributes.uv;
    for (let i = 0; i < at.count; i++) {
      uv.setX(i, (at.getX(i) + middle) / wide + shift);
      uv.setY(i, (at.getY(i) + (tall + 12) / 2) / tall);
    }
    const mesh = new T.Mesh(geometry, material);
    mesh.name = "view-out";
    mesh.position.set(x, base + (tall + 12) / 2, z);
    mesh.rotation.y = turn;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    scene.add(mesh);
  };
  // Three's z runs from the south wall (0) to the rotunda (-24).
  for (const side of [-1, 1]) hang(near + far, (near - far) / 2, side < 0 ? 0.35 : 0.05, foot, side * off, (near - far) / 2, (-side * Math.PI) / 2);
  hang(2 * off, 0, SOUTH.shift, SOUTH.foot, 0, off, Math.PI);
}

// The hall's walls are drawn as their room faces only (shell.py skin), and
// where a long face meets a shorter one a pixel of whatever lies behind can
// show through. This stands plaster colour there, inside each wall.
function backing(scene) {
  const material = new T.MeshBasicMaterial({ color: 0xaa8c60, side: T.DoubleSide, toneMapped: false, fog: false });
  // 15 cm longer at each end, so two planes cross behind a room's corner.
  const wall = (length, holes, x, z, turn) => {
    const shape = new T.Shape([new T.Vector2(-0.15, 0), new T.Vector2(length + 0.15, 0), new T.Vector2(length + 0.15, 7.3), new T.Vector2(-0.15, 7.3)]);
    for (const [a, b, low, high] of holes) shape.holes.push(new T.Path([new T.Vector2(a, low), new T.Vector2(a, high), new T.Vector2(b, high), new T.Vector2(b, low)]));
    const mesh = new T.Mesh(new T.ShapeGeometry(shape), material);
    mesh.name = "wall-backing";
    mesh.position.set(x, 0, z);
    mesh.rotation.y = turn;
    scene.add(mesh);
  };
  // art/second_copy/shared.py: doorways 2.2 m wide and windows 2.6 m, at 4,
  // 12 and 20 m, each hole 2 cm clear of its reveals.
  const side = [4, 12, 20].flatMap((y) => [
    [y - 1.12, y + 1.12, 0.001, 3.32],
    [y - 1.32, y + 1.32, 4.93, 6.62],
  ]);
  for (const x of [-4.06, 4.06]) wall(24, side, x, 0, Math.PI / 2);
  // The south wall: the fire doors, and the arched window's stone panel.
  wall(8, [[2.96, 5.04, 0.001, 2.44], [2.21, 5.79, 4.91, 6.67]], -4, 0.06, 0);
}

export async function createView({ progress, interact, sound, toast, pause, journal, save, runs = () => true }) {
  const canvas = $("#room");
  const software = (() => {
    const probe = document.createElement("canvas").getContext("webgl2");
    const info = probe?.getExtension("WEBGL_debug_renderer_info");
    const name = info ? probe.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|llvmpipe|software/i.test(name);
  })();
  const renderer = new T.WebGLRenderer({ canvas, antialias: !software, powerPreference: "high-performance" });
  const scene = new T.Scene();
  scene.background = new T.Color(0xc9d2dc);
  const camera = new T.PerspectiveCamera(68, innerWidth / innerHeight, 0.02, 80);
  scene.add(camera);
  const gl = renderer.getContext();
  const low = software;
  const anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  setAnisotropy(software ? 1 : anisotropy);
  // The beaver pelts' fur (kind 6.45), a picture that tiles both ways.
  const fur = new T.TextureLoader().load(asset("assets/second_copy/fur.webp"), (t) => {
    t.needsUpdate = true;
  });
  fur.colorSpace = T.SRGBColorSpace;
  fur.wrapS = fur.wrapT = T.RepeatWrapping;
  fur.anisotropy = software ? 1 : anisotropy;
  // The two city photographs by the hall's old front doors (kind 6.2).
  const cities = new T.TextureLoader().load(asset("assets/second_copy/cities.webp"), (t) => {
    t.needsUpdate = true;
  });
  cities.colorSpace = T.SRGBColorSpace;
  cities.anisotropy = software ? 1 : anisotropy;
  // The mottled stone (kind 0.3), laid flat on whichever way a face looks.
  const stone = new T.TextureLoader().load(asset("assets/second_copy/stone.webp"), (t) => {
    t.needsUpdate = true;
  });
  stone.colorSpace = T.SRGBColorSpace;
  stone.wrapS = stone.wrapT = T.RepeatWrapping;
  stone.anisotropy = software ? 1 : anisotropy;
  const [model, , outside] = await Promise.all([
    loadSet(scene, software, anisotropy, {
      set: "assets/second_copy/room.bin",
      // The room's pictures and the walnut swatch (art/second_copy/atlas.py).
      // The canoe's bark rides in the harbour slot, which only Night Shift's
      // windows use (kind 3; this room has none).
      // The second picture sheet (Gallery II onward) rides in the dawn slot,
      // which only Night Shift's wet landing samples (outside: false here).
      textures: { materials: "assets/second_copy/materials.webp", thames: "assets/second_copy/bark.webp", dawn: "assets/second_copy/pictures2.webp" },
      probe: "assets/second_copy/env",
      lighting,
      // Both shaders carry this: the full one and the plain one drawn while a
      // slow computer walks. So it names nothing that only one of them has,
      // and takes the face's direction from the picture itself.
      power,
      // Kind 6 is the canoe hull (stage.py): its bark picture as a ratio to
      // the picture's own average, so each sewn sheet keeps its tone and
      // gains the bark's streaks and mottling.
      // Kind 6.3 is a picture on the second sheet, 6.2 one of the two city
      // photographs by the old front doors, on a small sheet of their own.
      // Kind 6.45 is beaver fur: the fur picture as a ratio to its average,
      // repeated every 0.3 m (museum.FUR_SPAN / FUR_TILE = 8 repeats).
      // Kinds over 6.5 are Night Shift's ribbed glass, so stay under.
      // Kind 0.3 is limestone. The hall's floor is laid in slabs, each cut
      // from another part of the bed (shell.stone_floor's grid); walls show
      // the bedding level.
      albedo: `if(paint.a>5.5&&paint.a<6.15){
        albedo*=texture2D(harbour,coords.xy).rgb/vec3(${mean(BARK_MEAN)});
      }else if(paint.a>6.15&&paint.a<6.25){
        albedo*=texture2D(cities,coords.xy).rgb;
      }else if(paint.a>6.25&&paint.a<6.4){
        albedo*=texture2D(sheet2,coords.xy).rgb;
      }else if(paint.a>6.4&&paint.a<6.5){
        albedo*=texture2D(fur,coords.xy*8.).rgb/vec3(${mean(FUR_MEAN)});
      }else if(paint.a>.25&&paint.a<.35){
        vec3 a=abs(cross(dFdx(at),dFdy(at)));
        // A shaft's skin brings its own (museum._fluted). A face at 45
        // degrees between two ways keeps to one of them.
        vec2 q=a.y>a.x&&a.y>a.z?at.xz:a.x>a.z*1.05?at.zy:at.xy;
        if(a.y>a.x&&a.y>a.z&&at.y<.03&&at.z>-24.&&abs(at.x)<4.1){
          vec2 slab=floor(vec2((at.x+3.7)/.61667,(-at.z-.3)/.61579));
          q=(cell(slab)>.5?q.yx:q)+vec2(cell(slab+7.),cell(slab+3.))*7.;
          albedo*=.94+.12*cell(slab+11.);
        }
        albedo*=mix(vec3(1.),texture2D(stone,coords.x>.001?coords.xy*8.:q*.62).rgb/vec3(${mean(STONE_MEAN)}),.62);
      }
      if(at.y<.0005&&at.y>-.005)albedo*=1.-.72*joints(at);
      else albedo*=1.-.86*grooves(at);`,
      uniforms: { fur: { value: fur }, stone: { value: stone }, sheet2: { value: null }, cities: { value: cities } },
      // The light atlas keeps the dark end of the real bounced light.
      fineLight: true,
      // The building runs far past z = 10.32, where Night Shift keeps its harbour.
      outside: false,
      onProgress: progress,
    }),
    W.loadFloor(),
    // Without it the windows keep their plain bright panes.
    new T.TextureLoader().loadAsync(asset("assets/second_copy/window.webp")).catch(() => null),
  ]);
  if (outside) {
    outside.colorSpace = T.SRGBColorSpace;
    outside.wrapS = T.MirroredRepeatWrapping;
    outside.anisotropy = software ? 1 : anisotropy;
  }
  const { parts, uniforms } = model;
  slim(model.meshes);
  uniforms.dawn.value.anisotropy = software ? 1 : anisotropy;
  uniforms.dawn.value.wrapS = T.ClampToEdgeWrapping;
  uniforms.dawn.value.needsUpdate = true;
  uniforms.sheet2.value = uniforms.dawn.value;
  const { pose, pivots, animate } = mount(scene, parts);
  // Live props get a soft top light; the baked set lights itself.
  scene.add(new T.HemisphereLight(0xfff6ea, 0x5d564e, 1.5));
  const sun = new T.DirectionalLight(0xffffff, 0.9);
  sun.position.set(0.3, 3, 0.5);
  scene.add(sun);
  viewOut(scene, parts, outside);
  backing(scene);
  const live = props(scene, parts, uniforms);
  // Draw only what the doorways let you see (sight.js). The doors turn on
  // pivots and the live props stand in frames of their own.
  const doors = new Set([parts["store-door"], parts["exit-door"]]);
  const seeFrom = sight(
    model.meshes.filter((m) => !doors.has(m.parent)),
    live.frames(),
  );

  const ray = new T.Raycaster();
  const keys = new Set();
  const stick = { x: 0, y: 0 };
  const dialog = $("dialog");
  const fullBudget = 3200000,
    floorBudget = 450000;
  let budget = fullBudget;
  let mode = "smooth";
  try {
    if (localStorage.getItem("second-copy-quality") === "sharp") mode = "sharp";
  } catch {}
  // Frame pacing: a smoothed frame time while walking decides the render
  // budget. `ceiling` is the budget that last ran slow, so winning detail
  // back never climbs to where it stuttered (no step down, step up loop).
  let pace = 1 / 60,
    paced = 0,
    ceiling = Infinity,
    size = "",
    settled = false,
    lastSubmit = 0,
    fence,
    small = false,
    previewUntil = 0,
    stillFrom = 0,
    motionTime = 0;
  let s,
    c,
    player,
    enabled = false,
    dirty = true,
    lookInput,
    zoom = false,
    forced = 0;
  let travel = 0,
    bob = 0,
    eye = W.EYE.stand,
    last = 0,
    since = 0,
    walked = 0;
  const active = () => enabled && !dialog.open && !document.hidden && !s.done;
  function settleInput() {
    keys.clear();
    padId = undefined;
    stick.x = stick.y = 0;
    motionTime = performance.now();
    $("#stick").style.setProperty("transform", "");
    zoom = false;
    lookInput?.reset();
    dirty = true;
  }
  function zoomTo(on) {
    zoom = on;
    dirty = true;
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    canvas.style.width = innerWidth + "px";
    canvas.style.height = innerHeight + "px";
    dirty = true;
    scale(small, true);
  }
  function scale(next, force = false) {
    if (next === small && !force) return;
    if (next !== small) model.preview(next);
    small = next;
    // A still view is always drawn at full detail; only walking steps down.
    const pixels = small ? 98400 : low ? 1100000 : settled ? fullBudget : budget;
    const ratio = Math.max(devicePixelRatio, low || pixels < fullBudget ? 1 : 1.42);
    const dpr = forced || Math.min(ratio, 2, Math.sqrt(pixels / (innerWidth * innerHeight)));
    // Resizing the drawing buffer reallocates it (a visible hitch), so only
    // do it when the size really changes.
    const next2 = Math.floor(innerWidth * dpr) + "x" + Math.floor(innerHeight * dpr);
    if (next2 === size) return;
    size = next2;
    renderer.setDrawingBufferSize(innerWidth, innerHeight, dpr);
  }
  const eyeTarget = () => W.EYE[W.posture(player)];
  function orient() {
    const y = eye + (reduce.matches ? 0 : Math.sin(travel * 8.6) * bob * 0.017);
    camera.position.set(player.x, y, player.z);
    camera.rotation.set(player.pitch, -player.yaw, 0, "YXZ");
    const fov = clamp(67 + 36 * (1.05 - camera.aspect), 65, 93);
    camera.fov = zoom ? fov * 0.57 : fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    seeFrom(player.x, player.z, pose.store > 0);
  }
  function apply(state, game) {
    settleInput();
    s = state;
    c = game;
    player = { ...W.startPose(), ...(state.player || {}) };
    s.player = player;
    enabled = !state.done;
    last = performance.now();
    travel = bob = walked = since = 0;
    animate(state, 99);
    W.clampToWorld(player, pose);
    W.settle(player);
    eye = eyeTarget();
    $("#crouch").setAttribute("aria-pressed", String(player.crouch));
    orient();
    dirty = true;
  }
  function toggleCrouch() {
    player.crouch = !player.crouch;
    toast("");
    save();
    $("#crouch").setAttribute("aria-pressed", String(player.crouch));
    dirty = true;
  }
  function look(dx, dy) {
    clearView();
    player.yaw += dx * (zoom ? 0.55 : 1);
    player.pitch = clamp(player.pitch - dy * (zoom ? 0.55 : 1), -1.495, 1.41);
    previewUntil = performance.now() + 138;
    dirty = true;
  }
  function examine(x = innerWidth * 0.5, y = innerHeight * 0.5) {
    if (!active()) return;
    clearView();
    orient();
    scene.updateMatrixWorld();
    ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), camera);
    ray.far = 6;
    if (small) model.preview(false);
    const objects = [];
    scene.traverseVisible((object) => {
      if (object.isMesh && object.name) objects.push(object);
    });
    const hit = ray.intersectObjects(objects, false)[0];
    if (small) model.preview(true);
    if (!hit) return;
    const name = hit.object.name;
    const far = /^(panel-|hall-frame|hall-photo|hall-clock|wing-map|guide-rack|rotunda-frame|frame-|timeline-title|building|fire-doors|cause-board|rail-map|map-lamp|log-board|flag-case|on-air|clock|suffrage-banner)/.test(name) ? 4.5 : /^(bay-|tag-|wheel-tracks|price-board|case-note|work-order|cart-board)/.test(name) ? 3.2 : 2.2;
    if (hit.distance > far) {
      toast("Out of reach.");
      return;
    }
    interact(name, hit.point, { eye: camera.position.y, crouch: player.crouch, x: player.x, z: player.z });
    dirty = true;
  }
  // Drag, touch and locked mouse look: the shared standard in kit/look.js.
  lookInput = bindLook(canvas, {
    active,
    look,
    tap: (x, y) => examine(x, y),
    end: save,
    button: (e, down) => e.button === 2 && zoomTo(down),
    cancel: () => zoomTo(false),
    refused: () => toast("Drag the view to look around."),
  });
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!active() || e.ctrlKey) return;
      e.preventDefault();
      zoomTo(e.deltaY < 0);
    },
    { passive: false },
  );
  // M: mouse lock on or off. Closing a card brings it back (kit/look.js).
  const capture = () => lookInput.capture();
  const pad = $("#pad");
  let padId;
  function steer(e) {
    if (padId !== e.pointerId) return;
    updateMovement();
    const r = pad.getBoundingClientRect();
    const dx = e.clientX - r.left - r.width * 0.5,
      dy = e.clientY - r.top - r.height * 0.5;
    const reach = 0.36 * r.width,
      dist = Math.max(Math.hypot(dx, dy), reach);
    stick.x = dx / dist;
    stick.y = dy / dist;
    $("#stick").style.transform = "translate(" + stick.x * reach + "px," + stick.y * reach + "px)";
  }
  pad.onpointerdown = (e) => {
    if (!active()) return;
    padId = e.pointerId;
    pad.setPointerCapture(padId);
    steer(e);
  };
  pad.onpointermove = steer;
  pad.onlostpointercapture = pad.onpointercancel = pad.onpointerup = (e) => {
    if (e.pointerId !== padId) return;
    updateMovement();
    padId = undefined;
    stick.x = stick.y = 0;
    $("#stick").style.transform = "";
    save();
  };
  $("#touch-use").onclick = () => examine();
  $("#crouch").onclick = toggleCrouch;
  const hud = $("#hud");
  let touchButton, lastTap;
  hud.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || !e.target.closest("button")) return;
    touchButton = { button: e.target.closest("button"), id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  hud.addEventListener("pointerup", (e) => {
    if (e.pointerId !== touchButton?.id) return;
    const { x, y, button } = touchButton;
    touchButton = null;
    lastTap = { button, time: performance.now() };
    if (Math.hypot(e.clientX - x, e.clientY - y) < 16) button.click();
  });
  hud.addEventListener(
    "click",
    (e) => {
      if (e.detail && lastTap?.button === e.target.closest("button") && performance.now() - lastTap.time < 600) {
        e.stopImmediatePropagation();
        e.preventDefault();
      }
    },
    true,
  );
  const actions = {
    KeyC: toggleCrouch,
    KeyE: () => examine(),
    Space: () => examine(),
    KeyJ: journal,
    Escape: pause,
    KeyM: capture,
    KeyZ: () => zoomTo(!zoom),
    Home: () => {
      player.pitch = 0;
      zoomTo(false);
    },
  };
  const moveKeys = ["KeyW", "KeyS", "KeyA", "KeyD", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "ShiftLeft", "ShiftRight"];
  window.addEventListener("keydown", (e) => {
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Space" && e.target.tagName === "BUTTON") return;
    if (e.code in actions) {
      e.preventDefault();
      if (!e.repeat) actions[e.code]();
    } else if (moveKeys.includes(e.code)) {
      e.preventDefault();
      if (keys.has(e.code)) return;
      updateMovement();
      keys.add(e.code);
    }
  });
  window.addEventListener("keyup", (e) => {
    if (!keys.has(e.code)) return;
    updateMovement();
    keys.delete(e.code);
    save();
  });
  window.addEventListener("blur", settleInput);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    settleInput();
    last = performance.now();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    fence = null;
    dirty = true;
  });
  dialog.addEventListener("close", () => {
    dirty = true;
    canvas.focus({ preventScroll: true });
    // If M had locked the mouse, lock it again once the card is gone, unless
    // another card opens straight away.
    setTimeout(() => lookInput.resume());
  });
  const key = (...codes) => Number(codes.some((code) => keys.has(code)));
  const basics = $("#basics");
  function clearView() {
    if (!basics.classList.contains("fade")) basics.classList.add("fade");
  }
  function updateMovement() {
    const now = performance.now();
    const dt = clamp((now - motionTime) / 1000, 0, 0.2);
    motionTime = now;
    if (!active()) return false;
    const moving = move(dt);
    if (moving) previewUntil = now + 138;
    return moving;
  }
  function move(dt) {
    const side = stick.x + key("KeyD") - key("KeyA");
    const fwd = -stick.y + key("KeyW") - key("KeyS");
    const turn = key("ArrowRight") - key("ArrowLeft");
    const tilt = key("ArrowDown", "PageDown") - key("ArrowUp", "PageUp");
    if (turn || tilt) look(turn * dt * 1.85, tilt * dt * 1.42);
    const speed = player.crouch ? 0.97 : key("ShiftLeft", "ShiftRight") ? 2.6 : 1.55;
    const stride = (speed * dt) / Math.max(1, Math.hypot(side, fwd));
    const sn = Math.sin(player.yaw),
      cs = Math.cos(player.yaw);
    const { x, z } = player;
    W.walk(player, (sn * fwd + cs * side) * stride, (-cs * fwd + sn * side) * stride, pose);
    const distance = Math.hypot(player.x - x, player.z - z);
    if (distance > 0.001) clearView();
    travel += distance;
    walked += distance;
    if (walked > 0.65) {
      sound("foot", W.floorAt(player));
      walked = 0;
    }
    const goal = eyeTarget();
    const drop = Math.abs(eye - goal) > 1e-4;
    eye = advance(eye, goal, reduce.matches ? 1 : dt * 2.65);
    bob = advance(bob, distance > 0.001, dt * 5);
    if (distance || drop || bob > 0) dirty = true;
    return distance > 0.0001 || drop || !!turn || !!tilt;
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (!enabled || document.hidden || !s || s.done) return;
    const elapsed = Math.max(0, (now - last) / 1000);
    const dt = Math.min(elapsed, 0.12);
    last = now;
    mixScene(player, dialog.open && dialog.classList.contains("paused"));
    // The clock runs while you read, as it would for anyone (main.js
    // clockRuns says when it holds).
    if (runs()) {
      since += elapsed;
      if (since > 1) {
        s.elapsed += Math.floor(since);
        since %= 1;
        save();
      }
    }
    // Doors and drawers keep moving even with a dialog open, and so does
    // the light of a drop on the relief table.
    const moved = animate(s, dt);
    const traced = live.animate(s, dt);
    const anim = moved || traced;
    if (anim) dirty = true;
    // Behind an open page the room is drawn once for each change.
    if (!active() && !anim && !dirty) return;
    const walking = active() && (updateMovement() || lookInput.dragging());
    const moving = walking || anim;
    if (walking && elapsed < 0.39) {
      pace += (Math.min(elapsed, 0.1) - pace) * 0.12;
      paced++;
    }
    if (!software && mode === "smooth" && budget > floorBudget && walking && pace > 0.029 && paced > 24) {
      // Under about 35 frames a second while walking: draw fewer pixels.
      ceiling = budget;
      budget = Math.max(floorBudget, budget * 0.72);
      paced = 0;
      pace = 1 / 60;
      scale(small, true);
    } else if (budget < Math.min(fullBudget, ceiling * 0.85) && walking && pace < 0.0185 && paced > 120) {
      // Frames are quick again: win back detail a step at a time.
      budget = Math.min(fullBudget, ceiling * 0.85, budget * 1.2);
      paced = 0;
      scale(small, true);
    }
    hud.classList.toggle("moving", !!(lookInput.dragging() || bob > 0));
    if (moving) {
      dirty = true;
      previewUntil = performance.now() + 138;
      stillFrom = performance.now() + 420;
    }
    if (fence) {
      const status = gl.clientWaitSync(fence, 0, 0);
      if (status === gl.TIMEOUT_EXPIRED) return;
      gl.deleteSync(fence);
      fence = null;
    }
    // A still view that was drawn smaller while walking gets one sharp redraw.
    if (!moving && !settled && now > stillFrom) dirty = true;
    // Nothing in the museum moves on its own, so a still view needs only
    // an occasional refresh; dialogs and moves mark the view dirty.
    const idle = now - lastSubmit > 1500;
    if (!dirty && !small && !idle) return;
    if (small && !dirty && now < previewUntil) return;
    // Wait a moment before sharpening a still view, so stop and go walking
    // doesn't resize the buffer at every pause.
    const rest = !moving && now > stillFrom;
    if (rest !== settled) {
      settled = rest;
      scale(small, true);
    }
    scale(!!(low && mode === "smooth" && now < previewUntil));
    orient();
    uniforms.lamp.value = 1;
    uniforms.seconds.value = reduce.matches ? 0 : now * 0.001;
    live.update(s, c);
    renderer.render(scene, camera);
    if (gl.fenceSync) fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    dirty = false;
    lastSubmit = now;
  }
  resize();
  renderer.compile(scene, camera);
  requestAnimationFrame(loop);
  function quality(next) {
    if (next && next !== mode) {
      mode = next;
      budget = fullBudget;
      ceiling = Infinity;
      paced = 0;
      try {
        localStorage.setItem("second-copy-quality", mode);
      } catch {}
      scale(false, true);
      dirty = true;
    }
    return mode;
  }
  function mark() {
    dirty = true;
  }
  // For tests and screenshots: stand somewhere and look.
  function teleport(x, z, yaw = 0, pitch = 0, crouch = false) {
    Object.assign(player, { x, z, yaw, pitch, crouch });
    W.settle(player);
    eye = eyeTarget();
    dirty = true;
  }
  // For pictures: draw this many pixels to each one of the page's, past the
  // budget, to be shrunk smooth afterwards. 0 goes back to the budget.
  function resolution(n) {
    forced = n;
    scale(false, true);
    dirty = true;
  }
  // Something changed in the game: redraw, and move the live props.
  function refresh() {
    animate(s, 0);
    dirty = true;
  }
  return {
    refresh,
    apply,
    settle: settleInput,
    mark,
    examine,
    capture,
    quality,
    resolution,
    teleport,
    get player() {
      return player;
    },
    pose,
    parts,
    camera,
    // For tests: draw once now, even with the loop idle, and with every
    // room if asked.
    draw({ all = false } = {}) {
      orient();
      if (all) seeFrom.all();
      live.update(s, c);
      renderer.render(scene, camera);
    },
  };
}
