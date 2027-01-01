// The media center in 3D: drawing, looking and walking.
// Adapted from The Last Lesson's view.js (itself from Night Shift's
// archiveView.js): the same software-GPU detection, Smooth/Sharp step-down,
// drag and pointer-lock looking, and touch pad. No ladders or torch here;
// the compact shelving rolls instead.
import * as T from "../../vendor/three.module.min.js";
import { bindLook } from "../kit/look.js";
import { FULL, roomDetail, sharpness } from "../kit/detail.js";
import { loadSet } from "../archiveModel.js";
import { setAnisotropy } from "../kit/craft.js";
import { feedDuration } from "../kit/paperFeed.js";
import { unpackSet } from "./unpack.js";
import * as W from "./walk.js";
import { mixScene, tapeLevel } from "./sound.js";
import { albedo, detail, finish, grain, power, surfaces } from "./daylight.js";
import { props } from "./props.js";

const { clamp } = T.MathUtils;
const $ = (selector) => document.querySelector(selector);
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const ease = W.ease;
const advance = (value, goal, step) => value + clamp((Number(goal) || 0) - value, -step, step);

// Reflections for a bright, evenly lit room: the room's own probe, a glint
// from the nearest ceiling panel and the daylight from the west windows,
// instead of Night Shift's lamps and arches.
const lighting = `
vec3 roomLights(vec3 v,vec3 n,vec3 r,float rough,float shine,vec3 light){
  #ifdef LOW_POWER
  vec3 room=textureCube(roomReflection,vec3(-r.x,r.y,r.z)).rgb;
  #else
  // Painted steel and laminate blur the room to soft tone, not a smudged
  // mirror. Chrome and screens stay the clearest, but the probe is small
  // (192 px) and a sharp sample shows its texels as blocks, so even they
  // see it a few mips down: the soft sheen of an anti-glare panel.
  // A book's cover faces the next book or the shelf's own side, a hand
  // away: only the room's soft average, or lamps smear across it. On the
  // broad back of a moulded chair the doors and shelves would read as stains.
  vec3 room=textureCube(roomReflection,vec3(-r.x,r.y,r.z),JACKET?7.:MOULDED?6.4:2.8+4.4*rough).rgb;
  #endif
  // The probe is one picture taken from the middle of the floor. Bare metal
  // is all reflection, and red chairs far away would tint it pink.
  room=mix(room,vec3(dot(room,vec3(.3,.55,.15))),.75*smoothstep(.15,.5,bare));
  // The probe sees the main floor. Inside the staff office (art/media_center
  // office.py; walk.js OFFICE in Three) its shelves and booths would show
  // in the screens, so there the room is the office's own: pale grey walls
  // under a white ceiling over the navy carpet, a smooth gradient.
  vec2 inside=step(vec2(-9.,-5.7),at.xz)*step(at.xz,vec2(-5.3,-1.3));
  vec3 office=mix(vec3(.155,.158,.17),vec3(.63,.62,.58),smoothstep(-.45,.05,r.y));
  office=mix(office,vec3(.9,.9,.89),smoothstep(.35,.9,r.y));
  room=mix(room,office,inside.x*inside.y);
  // In the sound booth the chrome sees walnut and blue felt, with a
  // strip of amber from the hood above the deck, not the open library.
  float booth=step(at.x,-5.86)*step(5.45,at.z)*step(at.z,8.65);
  vec3 lining=mix(vec3(.115,.13,.17),vec3(.42,.225,.105),smoothstep(-.6,.4,r.y));
  lining+=vec3(1.,.74,.45)*.64*exp(-95.*pow(abs(r.y-.48),2.));
  room=mix(room,lining,booth);
  // With the ceiling out there is little for a surface to mirror.
  float lampNow=lampHere();
  room*=mix(vec3(.10,.125,.17),vec3(1.),lampNow);
  // Deep in a full shelf or under a counter there is no room to see: what a
  // painted surface mirrors fades with the light that reaches it. Glossy
  // screens and metal, which is little else but reflection, keep theirs.
  float open=smoothstep(.2,.95,dot(light,vec3(.3,.55,.15)));
  room*=mix(1.,.04+.96*open,lampNow*smoothstep(.24,.4,rough)*(1.-smoothstep(.08,.3,bare)));
  vec3 s=room*(.55+.45*min(light,vec3(1.4)));
  s+=booth*vec3(1.,.68,.36)*2.5*spec(v,n,vec3(-8.19,2.18,7.06),shine);
  // The panels hang on a 1.83 m grid (art/media_center/shell.py). Follow the
  // mirrored ray up to the ceiling and see which it meets: sharp squares in
  // picture glass and on a waxed top, a soft patch in moulded plastic.
  float hall=step(-5.62,at.x)*step(at.z,11.1);
  if(hall>.5&&r.y>.03){
    float t=(2.89-at.y)/r.y;
    vec2 p=at.xz+r.xz*t;
    vec2 q=abs(fract((p-vec2(.305,-.305))/1.83+.5)-.5)*1.83;
    // A thin bent tube turns through dozens of panels inside one pixel. Blur
    // them by how far the surface turns there, or chrome comes out speckled.
    float bend=min(.4,1.5*length(fwidth(n)));
    float w=.012+t*(rough*rough*1.15+bend)+.14*smoothstep(.18,.34,rough);
    vec2 hit=mix(smoothstep(vec2(.29+w),vec2(.29-w),q),vec2(.317),smoothstep(.3,1.,w));
    // The ceiling's far edge blurs as its panels do. Sharp, it drew a hard
    // line across every satin seat.
    float edge=.5+4.*max(0.,w-.12);
    float inroom=smoothstep(-5.7,-5.7+edge,p.x)*smoothstep(14.3,14.3-edge,p.x)*smoothstep(-9.,-9.+edge*1.2,p.y)*smoothstep(11.1,11.1-edge,p.y);
    vec3 tile=vec3(.20,.19,.17)*(.3+.7*min(1.,dot(light,vec3(.33))));
    // Past the ceiling's edge the ray meets the cream walls, lit by the same
    // panels. With nothing there, the ceiling in a vase was a bright patch
    // with a hard oval rim.
    tile=mix(vec3(.42,.40,.355)*(.3+.7*min(1.,dot(light,vec3(.33)))),tile,inroom);
    s=mix(s,tile*mix(.12,1.,lampNow),smoothstep(.03,.2+.5*smoothstep(.36,.5,rough),r.y));
    s+=lampNow*vec3(1.,.95,.84)*10.*hit.x*hit.y*inroom*smoothstep(.03,.05+rough*.7,r.y)*(.25+.75*open);
  }
  // The flashlight glints back off anything smooth that faces you.
  if(torch>.0){
    vec3 forward=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
    vec3 off=cameraPosition-at;
    // In glass it is a small image of the lamp, not a glow across the pane.
    float sharp=shine*mix(4.,.7,smoothstep(.14,.30,rough));
    float glint=pow(max(dot(n,v),0.),sharp)*(shine*.7+2.)*.11;
    s+=vec3(1.,.93,.78)*torch*TORCH_BEAM(dot(v,forward),1.,dot(off,off))*glint;
  }
  // The battery lamps leave their own small lights in what they shine on.
  if(lampNow<.99){
    vec3 warm=(1.-lampNow)*vec3(1.,.87,.66)*3.;
    s+=warm*(spec(v,n,vec3(-5.5,2.65,2.2),shine)+spec(v,n,vec3(1.07,2.65,-1.12),shine)+
      spec(v,n,vec3(4.85,2.65,-3.75),shine)+spec(v,n,vec3(1.92,2.65,11.),shine)+
      spec(v,n,vec3(-5.5,2.65,8.72),shine));
  }
  s+=vec3(.8,.88,1.)*1.4*spec(v,n,vec3(clamp(at.x,9.6,13.2),1.6,-9.),shine*.5);
  // The set stops drawing a shine at .62 rough. Fade to that, or the grain
  // of a satin door crosses it in patches like camouflage.
  return s*max(1.-smoothstep(.47,.62,rough),smoothstep(.04,.06,bare));
}`;

let tapeUntil = 0;
function mount(scene, parts) {
  // The offices, desk and shelving were modelled a quarter turn from the
  // floor plan (art/media_center/shared.py): their hinges are given in
  // that turned frame, inside a group that turns them into place.
  const turned = new T.Group();
  turned.rotation.y = Math.PI / 2;
  scene.add(turned);
  turned.updateMatrixWorld();
  function pivot(name, x, y, z) {
    const obj = new T.Group();
    obj.position.set(x, y, z);
    turned.add(obj);
    obj.updateMatrixWorld();
    obj.attach(parts[name]);
    return obj;
  }
  // Hinges, in Three's frame (Blender x, z, -y), turned frame. The office
  // column stands W.EAST east in the plan (+z here), the walk-in office a
  // further W.MOVE along x (art/media_center/shared.py).
  const pivots = {
    lab: pivot("lab-door", -4.283, 0, -6.03 + W.EAST),
    reels: [-7.202, -6.918].map((x, i) => pivot("spool-" + i, x, 1.296, -8.589 + W.EAST)),
    doorA: pivot("door-a", -8.953, 0, -6.03 + W.EAST),
    office: pivot("door-office", 3.453 + W.MOVE, 0, -6.03 + W.EAST),
    cartL: pivot("cart-door-l", 5.955, 0.58, 4.334),
    cartR: pivot("cart-door-r", 5.005, 0.58, 4.334),
    // The office hutch's flipper doors hinge along their top front edge
    // (art/media_center/office.py HINGE).
    hutch: [7.495, 8.685].map((y, k) => pivot("office-hutch-" + k, 7.205 + W.MOVE, 1.945, -y + W.EAST)),
  };
  const hutchAt = pivots.hutch.map((p) => p.position.x);
  const blade = new T.Group();
  blade.position.set(-6.24, .967, 2.24);
  scene.add(blade);
  blade.updateMatrixWorld();
  blade.attach(parts["lab-arm"]);
  // These hinges ride on other moving parts. Keep meshes addressable by
  // the parent in the pick ray, even when the only thing in view is a knob.
  function ridingPivot(child, parent, x, y, z) {
    const mount = new T.Group();
    mount.position.set(x,y,z);
    parts[parent].add(mount);
    mount.attach(parts[child]);
    parts[child].traverse(o => { if (o.isMesh) o.name = parent; });
    return mount;
  }
  const lid = ridingPivot("tin-lid","drawer",1.35,.55,-4.028);
  const wheels = Array.from({ length:5 }, (_,i) =>
    ridingPivot("wheel-"+i,"range-"+i,W.wheelX(i),1.08,-6.098));
  pivots.angles = [-.32,.78,-.72,.09,.5];
  const label = ridingPivot("stack-card","range-0",0,0,0);
  pivots.game = ridingPivot("game-lid","game-chest",W.CHEST.x,.416,W.CHEST.z-.301);
  // What the hidden jigsaw pieces are in, under and behind
  // (art/media_center/lived_in.py), in Three's plan frame. `at` is the hinge
  // or the middle it turns about.
  const search = {};
  for (const [spot, part, ...at] of [
    ["games", "wordsmith-lid", -5.5255, .924, 3.445],
    ["fiction", "novel-lighthouse", 14.05, .806, -3.625],
    ["lid", "jigsaw-lid", -2.22, 1.012, .22],
  ]) {
    const hand = new T.Group();
    hand.position.set(...at);
    scene.add(hand);
    hand.updateMatrixWorld();
    hand.attach(parts[part]);
    search[spot] = hand;
  }
  // The liner hangs from one long edge inside the box lid.
  const liner = new T.Group();
  liner.position.set(-2.22, 1.026, .22 - .152);
  scene.add(liner);
  liner.updateMatrixWorld();
  liner.attach(parts["jigsaw-liner"]);
  search.lid.attach(liner);
  // The two yearbooks slide along the shelf's own depth.
  const facing = new T.Vector3(Math.sin(.65), 0, -Math.cos(.65)), along = new T.Vector3(Math.cos(.65), 0, Math.sin(.65));
  const years = {};
  for (const year of [2002, 2006]) {
    const book = parts["yearbook-" + year], box = new T.Box3().setFromObject(book), hand = new T.Group();
    box.getCenter(hand.position);
    hand.position.y = box.min.y;
    scene.add(hand);
    hand.updateMatrixWorld();
    hand.attach(book);
    hand.userData.home = hand.position.clone();
    years[year] = hand;
  }
  for (const hand of Object.values(search)) hand.userData.home = hand.position.clone();
  pivots.search = search;
  pivots.years = years;
  pivots.liner = liner;
  // Hide the books sandwiched between the steel ranges. As the handwheel
  // transfers a gap we may see two sets of books at once. The outside
  // faces stay stocked and the volumes ride with the steel carriage.
  const stacks = Array.from({ length:6 }, (_,i) => {
    const name = "range-"+i;
    const sides = ["south","north"].map(face => {
      const row = parts["books-"+i+"-"+face];
      parts[name].attach(row);
      row.traverse(o => { if (o.isMesh) o.name = name; });
      return row;
    });
    return { south:sides[0], north:sides[1] };
  });
  const volumes = Array.from({ length:16 }, (_,i) => parts["history-"+i]);
  const pose = {
    turn: 0, lab: 0, booth: 0, doorA: 0, office: 0, cart: 0, drawer: 0, aisle: 0,
    shift: [0, 0, 0, 0, 0], drawers: [0, 0, 0, 0, 0, 0], hutch: [0, 0],
    files: Array(7).fill(0), blade: 0, guide: 2, stop: 2,
    lid: 0, label: 0, range: 0, turnBy: 0, rim: 0, grip: 0,
    game: 0, volume: -1, pulls: Array(16).fill(0),
    // How far each thing you search by hand has been moved, and toward what.
    search: { games: 0, fiction: 0, yearbooks: 0, lid: 0, liner: 0, year: 0 }, searching: {},
    grid: 1, dials: [0,0,0,0], pulling: 0, rebound: 0, studyDepth: 0, copierDepth: 0,
  };
  const timing = { lab: .85, booth: 2.1, doorA: 0.9, office: 0.8, cart: 0.7, drawer: .41, lid: .34, label: .36, game: .86 };
  // Keep the static pages in the art catalog. The playable copy has real
  // printed sheets, one in the tray and four still waiting on the server.
  parts.tray.visible = false;
  function animate(s, dt) {
    const step = reduce.matches ? 99 : dt;
    let moving = false;
    const lastTurn = pose.turn;
    pose.turn = advance(lastTurn, [0,1,0,-1,0][s.proof?.winding ?? 0], step*4.5);
    moving = pose.turn !== lastTurn;
    const goals = {
      lab: s.proof?.open, booth: s.proof?.booth, doorA: s.studyOpen, office: s.officeOpen,
      cart: s.cartOpen, drawer: s.drawerOpen, lid: s.drawerOpen && s.tinOpen, label: pose.lift,
      game: s.gameOpen,
    };
    for (const key in timing) {
      const v = advance(pose[key], goals[key], step / timing[key]);
      moving ||= v !== pose[key];
      pose[key] = v;
    }
    // Roll to the nearest detent, including across the 9/0 seam. The
    // saved values are discrete, the pose keeps a continuous revolution.
    pose.dials.forEach((position,i) => {
      const digit = s.lock?.[i] || 0;
      const goal = digit + 10*Math.round((position-digit)/10);
      pose.dials[i] = advance(position,goal,step*17);
      moving ||= pose.dials[i] !== position;
    });
    for (const key of ["rebound","studyDepth","copierDepth"]) {
      if (pose[key]) {
        pose[key] = advance(pose[key],0,step*6);
        moving = true;
      }
    }
    // Turning a wheel rolls that range and every one south of it together,
    // at about a third of a metre a second.
    const next = advance(pose.rim, pose.turnBy, step*3.8);
    moving ||= next !== pose.rim;
    pose.rim = next;
    for (let i = 0; i < 5; i++) {
      const v = advance(pose.shift[i], i < s.aisle ? W.RANGE.aisle : 0, reduce.matches ? 9 : dt * 0.36);
      moving ||= v !== pose.shift[i];
      pose.shift[i] = v;
      // A turned-frame shift south is a shift east in the plan.
      parts["range-" + i].position.x = v;
      wheels[i].rotation.z = pivots.angles[i] - v*5.85 - (i === pose.range ? pose.rim + pose.grip : 0);
    }
    // The power goes at once and comes back a bank at a time.
    const grid = s.power === false ? 0 : 1;
    if (pose.grid !== grid) {
      moving = true;
      pose.grid = reduce.matches || dt > 9 ? grid : grid ? Math.min(1, pose.grid + dt / 3.4) : Math.max(0, pose.grid - dt / .5);
    }
    label.position.y = .153 * ease(pose.label);
    pivots.game.rotation.x = -1.69 * ease(pose.game);
    for (let i=0; i<5; i++) {
      const gap = pose.shift[i] - (pose.shift[i+1] || 0);
      stacks[i].north.visible = stacks[i+1].south.visible = gap > .001;
    }
    volumes.forEach((book,i) => {
      book.visible = stacks[5].south.visible && (!s.bookOut || i !== pose.missing);
      const v = advance(pose.pulls[i], i === pose.volume && book.visible, step/.21);
      moving ||= v !== pose.pulls[i];
      book.position.x = .049 * ease(v);
      pose.pulls[i] = v;
    });
    pose.aisle = s.aisle;
    for (const key in pose.search) {
      const v = advance(pose.search[key], pose.searching[key], step / (key === "lid" ? 1.05 : .62));
      moving ||= v !== pose.search[key];
      pose.search[key] = v;
    }
    {
      // The game box's lid tips back against the wall.
      const q = pose.search, t = key => ease(q[key]);
      search.games.rotation.z = 1.70 * t("games");
      search.games.position.x = search.games.userData.home.x - .035 * t("games");
      // A novel slides out and turns to show its cover.
      const out = clamp(q.fiction / .55, 0, 1), round = clamp((q.fiction - .4) / .6, 0, 1);
      search.fiction.position.x = search.fiction.userData.home.x - .30 * ease(out);
      search.fiction.rotation.y = -1.32 * ease(round);
      // The jigsaw box's lid comes up and turns over, inside up.
      search.lid.position.y = search.lid.userData.home.y + .23 * ease(clamp(q.lid / .5, 0, 1)) - .06 * ease(clamp((q.lid - .5) / .5, 0, 1));
      search.lid.rotation.x = Math.PI * ease(clamp((q.lid - .22) / .78, 0, 1));
      liner.rotation.x = 1.25 * t("liner");
      const slide = (hand, k, side) => {
        const pulled = ease(clamp(k / .6, 0, 1)), aside = ease(clamp((k - .45) / .55, 0, 1));
        hand.position.copy(hand.userData.home).addScaledVector(facing, .25 * pulled).addScaledVector(along, side * aside);
        // Turned so its front board faces you.
        hand.rotation.y = -1.38 * aside;
      };
      slide(years[2002], q.yearbooks, .21);
      slide(years[2006], q.year, .02);
    }
    // The office's six pedestal drawers and two hutch doors.
    const spans = { drawers: 0.35, hutch: 1.1 };
    for (const key in spans) {
      pose[key].forEach((was, i) => {
        const v = advance(was, s.office?.[key]?.[i], step / spans[key]);
        moving ||= v !== was;
        pose[key][i] = v;
      });
    }
    // A drawer slides 0.28 m (office.py PULL): the peninsula's three
    // toward the plan's -x, the leg's three toward +x.
    pose.drawers.forEach((v, i) => (parts["office-drawer-" + i].position.x = (i < 3 ? -0.28 : 0.28) * ease(v)));
    pose.files.forEach((was, i) => {
      const v = advance(was, s.proof?.file === i + 1, step / .42);
      moving ||= v !== was;
      pose.files[i] = v;
      parts["lab-file-" + (i+1)].position.z = W.FILE_PULL * ease(v);
    });
    if (pose.guide !== pose.stop) {
      pose.guide = advance(pose.guide,pose.stop,step*17);
      moving = true;
    }
    if (pose.blade) {
      pose.blade = advance(pose.blade, 0, step / .56);
      const down = Math.min((1-pose.blade)/.34, 1, pose.blade/.56);
      blade.rotation.x = .22 * ease(down);
      moving = true;
    }
    // A flipper door swings up to level, then slides back into its bin.
    pose.hutch.forEach((v, i) => {
      pivots.hutch[i].rotation.z = (-Math.PI / 2) * ease(clamp(v / 0.6, 0, 1));
      pivots.hutch[i].position.x = hutchAt[i] + 0.3 * ease(clamp((v - 0.6) / 0.4, 0, 1));
    });
    pivots.lab.rotation.y = 1.5 * ease(pose.lab);
    parts["lab-shelf"].position.x = -1.28 * (1 - ease(pose.booth));
    const playing = !reduce.matches && performance.now() < tapeUntil;
    if (pose.playing !== playing) moving = true;
    pose.playing = playing;
    const signal = playing ? tapeLevel() : 0;
    const old = pose.signal || 0;
    pose.signal = advance(old, signal, dt * (old > signal ? 3 : 9));
    if (pose.signal !== old) moving = true;
    if (playing) {
      pivots.reels.forEach((r, i) => r.rotation.z -= dt * (i ? 2.9 : 2.2));
      moving = true;
    }
    pivots.doorA.rotation.y = 1.3 * ease(pose.doorA);
    // The office door is hinged on its south jamb and swings in against
    // the south wall.
    pivots.office.rotation.y = 1.5 * ease(pose.office);
    // The cart's doors are baked open (circulation.py DOOR_SWING).
    pivots.cartL.rotation.y = 1.9 * (1 - ease(pose.cart));
    pivots.cartR.rotation.y = -1.9 * (1 - ease(pose.cart));
    parts["cart-lock"].visible = !s.cartOpen;
    parts["cart-lock"].position.y = -.005*Math.max(pose.pulling,pose.rebound);
    parts.drawer.position.z = -W.DESK_PULL * ease(pose.drawer);
    lid.rotation.x = ease(pose.lid) * 1.91;
    if (pose.feed != null) {
      const t = (performance.now() - pose.feedStart) / 1000;
      pose.feed = !s.trayFull || reduce.matches || t >= feedDuration(4) ? null : t;
      moving = true;
    }
    return moving;
  }
  return { pose, pivots, animate, volumes };
}

export async function createView({ progress, interact, sound, toast, pause, journal, floorPlan, save, minutes, torch }) {
  const canvas = $("#room");
  const software = (() => {
    const probe = document.createElement("canvas").getContext("webgl2");
    const info = probe?.getExtension("WEBGL_debug_renderer_info");
    const name = info ? probe.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|llvmpipe|software/i.test(name);
  })();
  const renderer = new T.WebGLRenderer({ canvas, antialias: !software, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  const scene = new T.Scene();
  const paper = new T.Color(0xc9c7c1);
  scene.background = paper.clone();
  // The sight line across this room is over 30 m. The closest insert
  // still leaves the lens over 15 cm from the lock. Keep depth precision
  // for the printed surfaces and thin frames on the far side.
  const camera = new T.PerspectiveCamera(68, innerWidth / innerHeight, .055, 40);
  scene.add(camera);
  const gl = renderer.getContext();
  const low = software;
  const anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  setAnisotropy(software ? 1 : anisotropy);
  const model = await loadSet(scene, software, anisotropy, {
    set: "assets/media/room.bin",
    decode: unpackSet,
    textures: {
      materials: "assets/media/materials.webp",
      thames: "assets/media/west.webp",
      dawn: "assets/media/env/ceiling.webp",
    },
    probe: "assets/media/env",
    lighting,
    power,
    uniforms: { grid: { value: 1 }, held: { value: 0 }, ...await surfaces(software ? 1 : anisotropy) },
    albedo,
    surface: finish,
    grain,
    detail,
    // The Half Caf runs past z = 10.32, where Night Shift keeps its harbour.
    outside: false,
    // Its light is stored with finer steps near black (irradiance_switched).
    fineLight: true,
    onProgress: progress,
  });
  const { parts, uniforms } = model;
  const { pose, pivots, animate, volumes } = mount(scene, parts);
  // Live props get simple daylight; the baked set lights itself.
  const dome = new T.HemisphereLight(0xf4f7ff, 0x6a6e78, 1.7);
  scene.add(dome);
  const sun = new T.DirectionalLight(0xffffff, 1.1);
  sun.position.set(-1, 3, 0.5);
  scene.add(sun);
  // The flashlight, for the live props; the set has its own in the shader.
  const beam = new T.SpotLight(0xffeec2, 0, 14, .62, 1, 1);
  camera.add(beam, beam.target);
  beam.target.position.z = -1;
  const live = props(scene, parts, pivots, uniforms, model.grounds);

  const ray = new T.Raycaster();
  const keys = new Set();
  const stick = { x: 0, y: 0 };
  const dialog = $("dialog");
  // How many pixels a walking frame may cost (kit/detail.js).
  const tuner = roomDetail("media-center", { fixed: software });
  let size = "",
    settled = false,
    fence,
    small = false,
    // The pixel count changed: resize before the next frame is drawn.
    retune = false,
    previewUntil = 0,
    stillFrom = 0,
    motionTime = 0;
  let s,
    player,
    enabled = false,
    dirty = true,
    lookInput,
    zoom = false;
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
  // Pictures (tools/room_shots.cjs) are drawn at an exact size, past what play
  // allows, and shrunk afterwards.
  let still = 0;
  function resolution(times) {
    still = times;
    scale(small, true);
    dirty = true;
  }
  function scale(next, force = false) {
    if (next === small && !force) return;
    if (next !== small) model.preview(next);
    small = next;
    // A still view is always drawn at full detail; only walking steps down.
    const pixels = small ? 98400 : low ? 1100000 : settled ? FULL : tuner.pixels();
    const dpr = still || sharpness(pixels, innerWidth, innerHeight, low ? 1 : 1.42);
    // Resizing the drawing buffer reallocates it (a visible hitch), so only
    // do it when the size really changes.
    const next2 = Math.floor(innerWidth * dpr) + "x" + Math.floor(innerHeight * dpr);
    if (next2 === size) return;
    size = next2;
    renderer.setDrawingBufferSize(innerWidth, innerHeight, dpr);
  }
  const eyeTarget = () => W.EYE[W.posture(player)];
  // Examination inserts use the physical models, including the live reels
  // and drive. Keep the walking camera and saved player pose untouched.
  const inserts = {
    copier: [2.095,1.42,-1.13, 1.814,1.052,-1.184, 32,.325],
    output: [2.29,.982,-.374, 1.793,.88,-.69, 33],
    dials: [4.053,.636,-5.48, 4.258,.603,-5.48, 56,.182],
    loans: [4.536,1.624,-5.6585, 4.6801,1.09,-5.6585, 35,.277],
    cart: [3.37,.765,-5.48, 4.42,.62,-5.48, 62,1.255],
    studyKeys: [-5.38,1.241,9.777, -5.973+W.EAST,1.215,9.777, 46,.164],
    slip: [-5.295,1.515,9.52, -6.003+W.EAST,1.48,9.52, 31,.241],
    theo: [-6.738,1.1,10.102, -7.586+W.EAST,.848,10.257, 38,.462],
    poem: [-7.127,1.155,9.725, -7.202,.741,9.71, 36,.235],
    catalog: [-1,1.28,-4.683, -1,1.156,-4.0262, 36,.626],
    drive: [-8.23,1.32,4.35, -8.56,1.17,4.918, 40],
    deck: [-7.53,1.44,7.18, -8.25,1.188,7.06, 54],
    drawer: [-7.86,.78,-3.34, -8.22,.456,-3.39, 43],
    tin: [1.35,.82,-4.603, 1.35,.544,-4.468, 36,.207],
    server: [.56,.40,-8.29, -.164,.262,-8.395, 61,1.12],
    spines: [.55,1.30,-7.55, -.11,1.274,-7.55, 47,.952],
    bookmark: [2.918,1.38,1.90, 2.915,1.028,2.166, 43,.29],
    lunch: [W.CHEST.x,1.217,W.CHEST.z+.164, W.CHEST.x,.434,W.CHEST.z, 49,.71],
    scorebook: [3.054,1.074,4.579, 3,.454,3.984, 56,.755],
    proof: [-7.91,1.59,3.16, -8.52,.974,3.16, 47],
    file: [-6.85,1.33,4.29, -6.56,.50,2.86, 49],
    trim: [-6.51,1.61,2.85, -6.39,.94,2.41, 51],
    // The places you search by hand, and the jigsaw's corner of sky.
    games: [-4.86,1.44,3.43, -5.40,.93,3.44, 40,.52],
    fiction: [13.42,1.10,-3.60, 13.86,.92,-3.62, 44,.42],
    lid: [-1.72,1.62,.22, -2.20,1.05,.22, 42,.62],
    reel: [-7.86,1.52,7.24, -8.24,1.312,7.20, 34,.26],
    jigsaw: [-2.215,1.475,-.578, -2.398,.98,-.578, 34,.33],
    sky: [-2.33,1.30,-.475, -2.409,.98,-.475, 26,.165],
  };
  {
    // In front of the two yearbooks you can take out, on their angled shelf.
    const front = new T.Vector3(Math.sin(.65),0,-Math.cos(.65));
    for (const [name, year, back] of [["yearbooks",2002,.62],["year",2006,.62]]) {
      const book = pivots.years[year].userData.home;
      const eye = book.clone().addScaledVector(front,back);
      inserts[name] = [eye.x,book.y+.36,eye.z, book.x+front.x*.08,book.y+.13,book.z+front.z*.08, 46,.44];
      // Closer, into the gap the 2002 book leaves.
      if (year === 2002) {
        const near = book.clone().addScaledVector(front,.44);
        inserts.gap = [near.x,book.y+.20,near.z, book.x-front.x*.04,book.y+.135,book.z-front.z*.04, 34,.26];
      }
    }
  }
  inserts.strip = inserts.proof;
  [6.28,9.18,12.08].forEach((x,i) => {
    inserts["release-"+i] = [x,1.205,-5.775,x,.755,-5.9,49,.36];
  });
  const wide = matchMedia("(min-width: 860px) and (min-height: 520px)");
  function orient() {
    camera.clearViewOffset();
    pose.enterPIN = dialog.open && dialog.dataset.insert === "copier" && dialog.classList.contains("keypad-dialog");
    if (!pose.enterPIN) pose.pin = "";
    if (!dialog.open || dialog.dataset.insert !== "studyKeys") pose.studyCode = "";
    if (!dialog.open || dialog.dataset.insert !== "catalog") pose.query = pose.results = "";
    pose.readPoem = dialog.open && dialog.dataset.insert === "poem";
    if (!dialog.open || dialog.dataset.insert !== "dials") pose.pulling = 0;
    if (!dialog.open || dialog.dataset.insert !== "server") pose.passwordSize = 0;
    if (!dialog.open || dialog.dataset.insert !== "spines") pose.volume = -1;
    pose.atTable = dialog.open && dialog.dataset.insert === "lunch";
    if (!pose.atTable) pose.magnet = null;
    pose.atPuzzle = dialog.open && dialog.dataset.insert === "jigsaw";
    pose.showStrip = dialog.open ? dialog.dataset.insert === "strip" : !!s?.proof?.reply;
    if (dialog.open && (dialog.dataset.insert === "wheel" || dialog.dataset.insert === "label")) {
      const x = W.wheelX(pose.range,pose);
      inserts.wheel = [x,1.38,-5.19, x,1.27,-6.045, 62,.67];
      inserts.label = [x,1.68,-5.63, x,1.701,-6.086, 47,.32];
    }
    let detail = dialog.open && wide.matches && inserts[dialog.dataset.insert === "jigsaw" && pose.skyTurned ? "sky" : dialog.dataset.insert];
    if (detail && dialog.dataset.insert === "yearbooks") {
      const lean = ease(clamp((pose.search.yearbooks - .45) / .55, 0, 1));
      detail = detail.map((v, i) => v + (inserts.gap[i] - v) * lean);
    }
    uniforms.held.value = detail ? .62 : 0;
    if (detail) {
      camera.position.set(...detail.slice(0,3));
      camera.lookAt(...detail.slice(3,6));
      camera.fov = detail[6];
      const offset = dialog.offsetWidth / 2 + innerWidth * .02;
      // Fit the hardware beside the card on portrait tablets as well as
      // widescreen laptops. The optional last value is the visible span in m.
      if (detail[7]) {
        const aspect = (innerWidth-2*offset)/innerHeight;
        const distance = Math.hypot(detail[0]-detail[3],detail[1]-detail[4],detail[2]-detail[5]);
        const needed = 2*Math.atan2(detail[7]/2,aspect*distance);
        camera.fov = Math.max(camera.fov,T.MathUtils.radToDeg(needed));
      }
      camera.setViewOffset(innerWidth,innerHeight,offset,0,innerWidth,innerHeight);
      camera.updateMatrixWorld();
      return;
    }
    const y = eye + (reduce.matches ? 0 : Math.sin(travel * 8.6) * bob * 0.017);
    camera.position.set(player.x, y, player.z);
    camera.rotation.set(player.pitch, -player.yaw, 0, "YXZ");
    const fov = clamp(67 + 36 * (1.05 - camera.aspect), 65, 93);
    camera.fov = zoom ? fov * 0.57 : fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function apply(state, c) {
    settleInput();
    s = state;
    player = { ...W.startPose(), ...(state.player || {}) };
    pose.feed = null;
    pose.pin = "";
    pose.pulling = pose.rebound = pose.studyDepth = pose.copierDepth = 0;
    pose.studyCode = "";
    pose.lift = false;
    pose.volume = -1;
    pose.magnet = null;
    pose.missing = c.books.findIndex(([call]) => call === c.book[0]);
    pose.grip = pose.rim = pose.turnBy = 0;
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
  // Move something you search by hand: the lid of the word game, the novel,
  // the yearbook, the jigsaw's box and the liner inside it.
  function search(key, on = true) {
    if (key) pose.searching[key] = on;
    else {
      pose.searching = {};
      turnSky(false);
      live.sky.reset();
    }
    dirty = true;
  }
  const searched = { games: /^wordsmith/, fiction: /^novel-/, yearbooks: /^yearbook-2002/, lid: /^jigsaw-/ };
  const handles = (where, name) => !!name && searched[where].test(name);
  // Turn the finished strip of sky over, to read its backs.
  function turnSky(on) {
    pose.skyTurned = on;
    live.sky.turn(on);
    dirty = true;
  }
  // The pointer over the jigsaw, for its loose pieces.
  function aim(e) {
    orient();
    ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera);
    dirty = true;
    return ray;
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
    if (extra?.look(dx, dy)) return;
    player.yaw += dx * (zoom ? 0.55 : 1);
    player.pitch = clamp(player.pitch - dy * (zoom ? 0.55 : 1), -1.495, 1.41);
    previewUntil = performance.now() + 138;
    dirty = true;
  }
  // Use the same occlusion and distance for labels and actions. Only test
  // the centre ray once the player has stopped, never once per animation.
  const prompt = $("#prompt");
  let captions = true;
  try { captions = localStorage.getItem("media-object-names") !== "off"; } catch {}
  function labels(on) {
    if (on !== undefined) {
      captions = !!on;
      try { localStorage.setItem("media-object-names", on ? "on" : "off"); } catch {}
      dirty = true;
    }
    return captions;
  }
  function target(x,y) {
    scene.updateMatrixWorld();
    ray.setFromCamera(new T.Vector2((2*x)/innerWidth-1, 1-(2*y)/innerHeight),camera);
    ray.far = 6;
    if (small) model.preview(false);
    const objects = [];
    scene.traverseVisible(object => { if (object.isMesh && object.name) objects.push(object); });
    const hit = ray.intersectObjects(objects,false)[0];
    if (small) model.preview(true);
    if (!hit) return null;
    const name = hit.object.name;
    const far = {window:5.5,lights:4,display:3.2,clock:4,"exit-sign":4,"study-b":3.2}[name] ||
      (/^poster-/.test(name) ? 3.4 : 2.1);
    return { name, point: hit.point, uv:hit.uv, near: hit.distance <= far };
  }
  // The knob and the paper guide move on different planes. Intersect the
  // pointer with the actual plane so zoom and perspective don't change a turn.
  const drivePlane = new T.Plane(new T.Vector3(0,0,1),-4.85);
  const boardPlane = new T.Plane(new T.Vector3(0,1,0),-.948);
  const wheelPlane = new T.Plane(new T.Vector3(0,0,1),5.99);
  const lunchPlane = new T.Plane(new T.Vector3(0,1,0),-.437);
  const lockPlane = new T.Plane(new T.Vector3(1,0,0),-4.245);
  const poemPlane = new T.Plane(new T.Vector3(0,1,0),-.743);
  const catalogPlane = new T.Plane(new T.Vector3(0,0,1),4.0262);
  function workPoint(e, surface = "board") {
    orient();
    ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera);
    const plane = { wheel: wheelPlane, drive: drivePlane, board: boardPlane, lunch: lunchPlane,
      lock: lockPlane, poem: poemPlane, catalog: catalogPlane }[surface];
    return ray.ray.intersectPlane(plane,new T.Vector3());
  }
  function inspectPoint(e) {
    orient();
    return target(e.clientX,e.clientY);
  }
  function inspectHit(e) {
    return inspectPoint(e)?.name;
  }
  function pagePoint(e, name = "clipboard") {
    const hit = inspectPoint(e);
    return hit?.name === name ? hit.uv : null;
  }
  function inspectVolume(e) {
    orient();
    ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),camera);
    const hit = ray.intersectObjects(volumes.filter(book => book.visible))[0];
    return hit ? Number(hit.object.name.slice(8)) : -1;
  }
  function describe() {
    const hit = target(innerWidth/2,innerHeight/2);
    if (!hit?.near) return "";
    const {name} = hit;
    if (name === "copier-screen" || name.startsWith("copier:")) return "Copier touchscreen";
    if (/^release-/.test(name)) return "Radio release";
    if (name.startsWith("keypad:")) return "Keypad";
    if (name === "work-order") return "Work order";
    if (/^wordsmith/.test(name)) return "Dented game box";
    if (/^jigsaw-/.test(name)) return "Puzzle box";
    if (/^yearbook-/.test(name)) return name.slice(9) + " yearbook";
    if (name === "novel-lighthouse") return "The Lighthouse at Gull Point";
    if (name === "sky-piece") return "Jigsaw piece";
    if (/^range-/.test(name)) return "Rolling stacks";
    if (/^history-/.test(name)) return "History and geography";
    if (/^game-/.test(name)) return s.gameOpen ? "Lunch league" : name === "game-key" ? "Red ribbon" : "Tic-tac-toe";
    if (/^office-drawer-/.test(name)) return "Desk drawer";
    if (/^office-hutch-/.test(name)) return "Overhead cabinet";
    if (/^lab-file-/.test(name)) return "Flat file · 0" + name.slice(-1);
    return ({
      "lab-clock": "Lab clock", "lab-reams": "Paper stock", "lab-bin": "Offcuts",
      "lab-arm": "Cutting arm", "lab-trimmer": "Paper trimmer", "lab-flat-file": "Flat file",
      "holds-truck": "Returns cart", "booth-mic": "Studio microphone", "booth-phones": "Headphones",
      "lab-door": "Print lab", "lab-lock": "Lab reader",
      "lab-track": "Brass socket", "lab-shelf": "Bookcase",
      "lab-bench": "Print counter", "lab-proof": "Registration films",
      "lab-crank": "Square-drive crank", "booth-desk": "Recording desk",
      "booth-deck": "Tape recorder", "spool-0": "Supply reel", "spool-1": "Take-up reel",
      "door-a": "Study A", "door-b": "Study B", "door-office": s.officeOpen ? "Close office" : "Open office",
      "office-monitors": "Staff workstation", "office-switch": "Light switch",
      "office-phone": "Desk phone", "office-papers": "Loan records",
      "cart-lock": "Combination lock", "cart-door-l": "Chromebook cart", "cart-door-r": "Chromebook cart",
      "theo-papers": "Loose pages", "shelf-fiction": "Fiction", "shelf-2": "Yearbooks",
      "shelf-3":"Display books", sofa:"Blue couches",
      "puzzle-table": "Lighthouse jigsaw", display:"Research display", computer:"Catalog",
      note:"Sticky note", desk:"Circulation desk", tray:"Output tray", copier:"Copier",
      keypad:"Keypad", clipboard:"Sign-out sheet", server:"Print server", laptop:"Chromebook",
      drawer:"Desk drawer", games:"Games", chromebooks:"Chromebook cart",
    })[name] || "";
  }
  function examine(x = innerWidth * 0.5, y = innerHeight * 0.5) {
    if (!active()) return;
    clearView();
    orient();
    if (extra?.examine(x, y)) return;
    const hit = target(x,y);
    if (!hit) return;
    if (!hit.near) return toast("Out of reach.");
    interact(hit.name,hit.point,{eye:camera.position.y,crouch:player.crouch,x:player.x,z:player.z,aisle:W.inAisle(player,pose)});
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
    KeyF: floorPlan,
    KeyL: torch,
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
    if (!e.repeat && extra?.key(e.code)) return e.preventDefault();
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
      sound("foot", W.hardFloor(player.x, -player.z));
      walked = 0;
    }
    const goal = eyeTarget();
    const drop = Math.abs(eye - goal) > 1e-4;
    eye = advance(eye, goal, reduce.matches ? 1 : dt * 2.65);
    bob = advance(bob, distance > 0.001, dt * 5);
    if (distance || drop || bob > 0) dirty = true;
    return distance > 0.0001 || drop || !!turn || !!tilt;
  }
  // How far the eyes have got used to the dark: a few slow seconds going
  // in, a blink coming back out.
  let eyes = -1;
  function adapt(dt) {
    const goal = 1 - Math.floor(pose.grid * 7 + 1e-4) / 7;
    if (eyes < 0 || eyes === goal) return;
    const next = eyes + (goal - eyes) * (1 - Math.exp(-dt * (goal > eyes ? .9 : 3.2)));
    eyes = Math.abs(goal - next) < .004 ? goal : next;
    dirty = true;
  }
  function light() {
    uniforms.lamp.value = s.office?.dark ? 0 : 1;
    uniforms.lampTint.value.set(1, 0.955, 0.845);
    // Seven banks, each with its own contactor.
    const lit = Math.floor(pose.grid * 7 + 1e-4) / 7;
    const dark = 1 - lit;
    uniforms.grid.value = lit;
    // A dark room is shown a little brighter than it is, once the eyes
    // have had time (adapt).
    if (reduce.matches || eyes < 0) eyes = dark;
    uniforms.exposure.value = .57 + .78 * eyes;
    uniforms.torch.value = s.torch ? .6 + .4 * dark : 0;
    beam.intensity = s.torch ? (1.2 + 1.2 * dark) * (uniforms.held.value ? 1.7 : 1) : 0;
    dome.intensity = 1.7 - 1.35 * dark;
    sun.intensity = 1.1 - .95 * dark;
    // Nothing should show this but a stray pixel along a join: keep it the
    // walls' own tone, so it can't twinkle in the dark.
    scene.background.set(0x14161a).lerp(paper, lit);
  }
  // The snow never stops, even when you do. A view at rest is one finished
  // frame, so only the windows are drawn again on top of it: their own depth
  // from that frame keeps every chair and mullion in front.
  const openings = [[[9.6,.78,-9.4],[13.2,2.62,-9]],...[[3.9,6.3],[1.6,3.8],[-1,1.2]].map(([a,b]) => [[14.2,.78,a],[14.7,2.62,b]])]
    .map(([a,b]) => new T.Box3(new T.Vector3(...a),new T.Vector3(...b)));
  const lens = new T.Frustum(), sight = new T.Matrix4();
  let flurry = 0;
  scene.traverse(o => { if (o.isMesh && o.name === "window") o.layers.enable(5); });
  function snowfall(now) {
    // Under the Room Maker's UV light the windows stay dark.
    if (scene.userData.uv || reduce.matches || now - flurry < (low ? 120 : 30) || camera.position.x < -5.6) return;
    sight.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    lens.setFromProjectionMatrix(sight);
    if (!openings.some(box => lens.intersectsBox(box))) return;
    flurry = now;
    uniforms.seconds.value = now * .001;
    const behind = scene.background, seen = camera.layers.mask;
    scene.background = null;
    scene.matrixWorldAutoUpdate = renderer.autoClear = false;
    camera.layers.set(5);
    renderer.render(scene,camera);
    camera.layers.mask = seen;
    scene.matrixWorldAutoUpdate = renderer.autoClear = true;
    scene.background = behind;
  }
  function loop(now) {
    requestAnimationFrame(loop);
    if (!enabled || document.hidden || !s || s.done) return;
    const elapsed = Math.max(0, (now - last) / 1000);
    last = now;
    const paused = dialog.open;
    mixScene(player, dialog.open && dialog.classList.contains("paused"), true, s.power === false);
    // The clock only runs while you're in the room, not while you read.
    if (!paused) {
      since += elapsed;
      if (since > 1) {
        s.elapsed += Math.floor(since);
        since %= 1;
        save();
      }
    }
    // The shelving keeps rolling even with a dialog open.
    // Keep mechanical travel tied to elapsed time even on software GPUs.
    // Integrate in short steps so moving shelves cannot cross the player.
    let anim = false;
    for (let rest = Math.min(3, elapsed); rest > 0; rest -= .08) {
      if (!animate(s, Math.min(rest,.08))) break;
      W.shove(player, pose);
      dirty = anim = true;
    }
    if (live.sky.step(reduce.matches ? 9 : Math.min(elapsed, .1))) dirty = anim = true;
    adapt(Math.min(elapsed, .1));
    // Let a paused examination reveal changes on the physical object.
    if (!active() && !anim && !dirty && settled) return;
    const walking = active() && (updateMovement() || lookInput.dragging());
    if (active()) orient();
    const moving = walking || anim || !!(active() && extra?.step(Math.min(elapsed, .12), now));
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
    // A finished frame is static. Avoid re-submitting a multi-million
    // triangle scene every 1.5 seconds on a resting Chromebook.
    if (!dirty && !small) return snowfall(now);
    if (small && !dirty && now < previewUntil) return;
    // Wait a moment before sharpening a still view, so stop and go walking
    // doesn't resize the buffer at every pause.
    const rest = !moving && now > stillFrom;
    if (rest !== settled) {
      settled = rest;
      scale(small, true);
    }
    const changed = retune;
    retune = false;
    scale(!!(low && tuner.mode() === "smooth" && now < previewUntil && !paused), changed);
    orient();
    // The walk-in office's ceiling light is the room's one switched light
    // (art/media_center/stage.py): baked white, on unless switched off.
    light();
    uniforms.seconds.value = reduce.matches ? 0 : now * 0.001;
    live.update(s, pose, minutes());
    const caption = rest && captions && active() && !extra?.label() ? describe() : "";
    if (prompt.textContent !== caption) prompt.textContent = caption;
    prompt.hidden = !caption;
    renderer.render(scene, camera);
    if (gl.fenceSync) fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    dirty = false;
    // Fewer pixels while walking if the frames come slowly, more if they fly.
    if (tuner.drew(now, walking, gl.drawingBufferWidth * gl.drawingBufferHeight)) retune = true;
  }
  resize();
  renderer.compile(scene, camera);
  requestAnimationFrame(loop);
  function quality(next) {
    const before = tuner.mode();
    const mode = tuner.mode(next);
    if (mode !== before) {
      scale(false, true);
      dirty = true;
    }
    return mode;
  }
  // Ms. Varga's words, on screen for as long as they take to say.
  let radioTimer;
  function radio(text, seconds = 7) {
    const box = $("#radio");
    clearTimeout(radioTimer);
    box.querySelector("p").textContent = text;
    box.hidden = !text;
    if (text) radioTimer = setTimeout(() => (box.hidden = true), seconds * 1000);
  }
  function mark() {
    dirty = true;
  }
  // Things carried by hand (kit/things.js) join in here. Room Maker, which
  // opens this same view, leaves it out.
  let extra = null;
  function extend(more) {
    extra = more;
    dirty = true;
  }
  // For tests and screenshots: stand somewhere and look.
  function teleport(x, z, yaw = 0, pitch = 0, crouch = false) {
    Object.assign(player, { x, z, yaw, pitch, crouch });
    W.settle(player);
    eye = eyeTarget();
    dirty = true;
  }
  return {
    apply,
    settle: settleInput,
    mark,
    extend,
    model,
    radio,
    examine,
    labels,
    workPoint,
    inspectHit,
    inspectPoint,
    pagePoint,
    search,
    handles,
    turnSky,
    skyPiece: (e) => live.sky.pieceAt(aim(e)),
    dragSky: (k, e) => live.sky.drag(k, aim(e)),
    dropSky: (k, e) => live.sky.drop(k, aim(e)),
    returnSky(k) { live.sky.back(k); dirty = true; },
    pullLock(t) {
      if (!t) pose.rebound = pose.pulling;
      pose.pulling = t;
      dirty = true;
    },
    studyCode(value,key) {
      pose.studyCode = value;
      if (key) {
        pose.studyKey = key;
        pose.studyDepth = 1;
      }
      dirty = true;
    },
    inspectVolume,
    browse(i) { if (pose.volume !== i) { pose.volume = i; dirty = true; } },
    dragMagnet(p) { pose.magnet = p; dirty = true; },
    wheelGrip(x,y) {
      // Drags start on a real arm or its handle. Allow for fingertips.
      const wheel = parts["wheel-"+pose.range].parent;
      for (let i=0;i<3;i++) {
        const a = Math.PI/2 + wheel.rotation.z + i*2*Math.PI/3;
        const dx = Math.cos(a), dy = -Math.sin(a);
        const t = clamp(dx*x+dy*y,.078,.243);
        if (Math.hypot(x-t*dx, y-t*dy) < .047) return true;
      }
      return false;
    },
    focusRange(i) {
      // Finish the previous handle's rotation without changing its angle.
      pivots.angles[pose.range] -= pose.rim;
      pose.rim = pose.turnBy = pose.grip = 0;
      pose.range = i;
      dirty = true;
    },
    turnRange(arc, release = false) {
      if (release) {
        pose.rim += arc;
        pose.grip = 0;
        pose.turnBy += (Math.sign(arc) || 1) * Math.PI/2;
      } else pose.grip = arc;
      dirty = true;
    },
    liftLabel(lift, piece = false) {
      pose.lift = lift;
      pose.labelPiece = piece;
      dirty = true;
    },
    previewTurn(radians) {
      pose.dragTurn = radians;
      dirty = true;
    },
    setGuide(n) { pose.stop = n; dirty = true; },
    cutPaper() {
      if (pose.blade && !reduce.matches) return false;
      pose.guide = pose.stop;
      pose.blade = 1;
      dirty = true;
      return true;
    },
    playTape(seconds) { tapeUntil = performance.now() + seconds * 1000; },
    printPages() {
      pose.feedStart = performance.now();
      pose.feed = reduce.matches ? null : 0;
      dirty = true;
    },
    displayPIN(value,key) {
      pose.pin = value;
      if (key) {
        pose.copierKey = key;
        pose.copierDepth = 1;
      }
      dirty = true;
    },
    catalog(query,results) { pose.query = query; pose.results = results; dirty = true; },
    passwordLength(n) { pose.passwordSize = n; dirty = true; },
    refresh() { animate(s,99); live.sky.step(99); dirty = true; },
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
    scene,
    renderer,
    // For tests: draw once now, even with the loop idle.
    draw() {
      orient();
      light();
      live.update(s, pose, minutes());
      renderer.render(scene, camera);
    },
  };
}
