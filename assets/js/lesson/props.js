import { HINGE } from "./walk.js";
import { boardTexture } from "./chalk.js";
import { cloakroom } from "./cloakroom.js";
import { littleKey, travelTrunk } from "./trunk.js";
import { prize, tin, markTin } from "./relics.js";
import { loan } from "./ledger.js";
// Live props for the Last Lesson: everything that changes from game to game
// or moves on its own. The baked set comes from art/last_lesson; these sit
// on top of it in plain Three.js.
import * as T from "../../vendor/three.module.min.js";
import { canvasMap, contact, standard } from "../kit/craft.js";
import { keepsakes, roman, DROP, START } from "./case.js";
import { keepsake, exerciseBook } from "./keepsakes.js";
import { asset } from "../archiveModel.js";

const BOARD = { x: 0, y: 1.54, z: -3.455, w: 5.3, h: 1.25 };

// A book: a box with a printed spine facing +x (local), call-number label.
export const bookColours = ["#6d1f1b", "#1f3d2c", "#24324f", "#5b4630", "#6a5a2a", "#3e2647", "#7a3a14", "#2d4a4a", "#4b2a1d", "#3a3a3a"];
function spineMap(title, call, colour) {
  return canvasMap(
    40,
    170,
    (ctx, w, h) => {
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(0, 0, w * 0.35, h);
      ctx.fillStyle = "#c9a25a";
      ctx.fillRect(0, 10, w, 3);
      ctx.fillRect(0, 100, w, 2);
      ctx.save();
      ctx.translate(w / 2 + 5, 18);
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "#e9cf8f";
      // One line where the title fits between the gilt rules, else two.
      ctx.font = "bold 11px Georgia, serif";
      const room = 79;
      if (ctx.measureText(title).width <= room) ctx.fillText(title, 0, 0);
      else {
        const words = title.split(" ");
        let split = 1;
        const wide = (k) => Math.max(words.slice(0, k).join(" ").length, words.slice(k).join(" ").length);
        for (let k = 2; k < words.length; k++) if (wide(k) < wide(split)) split = k;
        const lines = [words.slice(0, split).join(" "), words.slice(split).join(" ")];
        ctx.font = "bold 10px Georgia, serif";
        const size = Math.min(10, (10 * room) / Math.max(...lines.map((line) => ctx.measureText(line).width)));
        ctx.font = `bold ${size}px Georgia, serif`;
        ctx.fillText(lines[0], 0, -4.5);
        ctx.fillText(lines[1], 0, 6);
      }
      ctx.restore();
      // Library label: white paper with the call number in two lines.
      ctx.fillStyle = "#efe6cf";
      ctx.fillRect(4, 128, w - 8, 34);
      ctx.fillStyle = "#1d1510";
      ctx.font = "bold 10px Georgia, serif";
      ctx.textAlign = "center";
      const [a, b] = call.split(" ");
      ctx.fillText(a, w / 2, 142);
      if (b) ctx.fillText(b, w / 2, 156);
    },
    3,
  );
}
// Page edges: fine grey lines on cream, shared by every book.
let pageEdges;
function pagesMaterial() {
  if (!pageEdges)
    pageEdges = new T.MeshStandardMaterial({
      roughness: 0.92,
      map: canvasMap(64, 64, (ctx, w, h) => {
        ctx.fillStyle = "#e6dabd";
        ctx.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 2) {
          ctx.fillStyle = "rgba(110,90,60," + (0.08 + ((y * 7) % 5) * 0.025) + ")";
          ctx.fillRect(0, y, w, 1);
        }
      }),
    });
  return pageEdges;
}

// A cloth-bound book: two boards that overhang a recessed block of pages,
// and a rounded spine carrying the title and the library label. Local axes:
// +x spine, -x fore-edge, y up, z across the thickness. Setting .name names
// every part, so the whole book can be picked.
export function makeBook(entry, index, author) {
  const [call, title, by] = entry;
  const colour = bookColours[index % bookColours.length];
  const thick = 0.034 + ((index * 7) % 5) * 0.005;
  const tall = 0.2 + ((index * 3) % 4) * 0.015;
  const depth = 0.15;
  const board = 0.0028;
  const cloth = standard(colour, 0, 0.82);
  const book = new T.Group();
  const part = (geometry, material, x, y, z) => {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    book.add(m);
    return m;
  };
  for (const s of [-1, 1]) part(new T.BoxGeometry(depth - 0.006, tall, board), cloth, -0.003, 0, s * (thick / 2 - board / 2));
  part(new T.BoxGeometry(depth - 0.012, tall - 0.008, thick - 2 * board), pagesMaterial(), -0.008, 0, 0);
  // Rounded spine: half a cylinder, squashed, wrapped with the printed spine.
  const spineGeo = new T.CylinderGeometry(thick / 2, thick / 2, tall, 16, 1, true, 0, Math.PI);
  spineGeo.scale(0.32, 1, 1);
  part(spineGeo, new T.MeshStandardMaterial({ map: spineMap(title, call + (author ? "" : " " + by), colour), roughness: 0.78, side: T.DoubleSide }), depth / 2 - 0.006, 0, 0);
  // A thin strip closes the gap between the spine and the boards' back edges.
  part(new T.BoxGeometry(0.006, tall, thick), cloth, depth / 2 - 0.009, 0, 0);
  let label = "";
  Object.defineProperty(book, "name", {
    get: () => label,
    set(v) {
      label = v;
      for (const m of book.children) m.name = v;
    },
  });
  book.userData = { thick, tall };
  return book;
}

// Replaying a night rebuilds the labelled books, papers and keepsakes.
// Release their geometry and private textures, retaining shared page edges.
function discard(root) {
  root.removeFromParent();
  const materials = new Set();
  root.traverse(o => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    for (const m of [o.material].flat()) if (m !== pageEdges) materials.add(m);
  });
  for (const m of materials) {
    m.map?.dispose();
    m.dispose();
  }
}

export function props(scene, parts, pivots, c0, lighting) {
  const group = new T.Group();
  scene.add(group);
  const named = (mesh, name) => ((mesh.name = name), mesh);
  // --- Chalkboard -----------------------------------------------------
  const boardMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
  const board = named(new T.Mesh(new T.PlaneGeometry(BOARD.w, BOARD.h), boardMat), "chalkboard");
  board.position.set(BOARD.x, BOARD.y, BOARD.z);
  const ghostMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0, toneMapped: false });
  const ghost = new T.Mesh(new T.PlaneGeometry(BOARD.w, BOARD.h), ghostMat);
  ghost.position.set(BOARD.x, BOARD.y, BOARD.z + 0.001);
  ghost.raycast = () => {};
  group.add(board, ghost);
  const paintBoard = () => {
    boardMat.map?.dispose();
    ghostMat.map?.dispose();
    boardMat.map = boardTexture(false);
    ghostMat.map = boardTexture(true);
    boardMat.needsUpdate = ghostMat.needsUpdate = true;
  };
  paintBoard();
  document.fonts?.load("30px Ink").then(paintBoard, () => {});

  // --- Clock hands, on the clock's own pivot so they swing with it -----
  const handMat = standard("#121212", 0.2, 0.5);
  const hand = (len, wide) => {
    const g = new T.BoxGeometry(wide, len, 0.004);
    g.translate(0, len * 0.4, 0);
    return new T.Mesh(g, handMat);
  };
  const hourHand = hand(0.12, 0.016),
    minuteHand = hand(0.18, 0.011);
  hourHand.position.set(0, 3.1, -3.463);
  minuteHand.position.set(0, 3.1, -3.459);
  pivots.clock.attach(hourHand);
  pivots.clock.attach(minuteHand);
  // A photograph in the hollow behind the clock.
  const portrait = new T.TextureLoader().load(asset("assets/lesson/friends.webp"));
  portrait.colorSpace = T.SRGBColorSpace;
  portrait.anisotropy = 4;
  const photo = named(new T.Mesh(
    new T.PlaneGeometry(.16, .112), standard(0xeee6d2, 0, .73)
  ), "photo-secret");
  const print = named(new T.Mesh(new T.PlaneGeometry(.148, .0987),
    new T.MeshBasicMaterial({map:portrait,color:0xc9b396})), "photo-secret");
  print.position.set(0,.002,.0008);
  photo.add(print);
  photo.position.set(0, 3.08, -3.58);
  group.add(photo);
  const hole = new T.Mesh(new T.PlaneGeometry(0.3, 0.26), standard("#2a241c", 0, 1));
  hole.position.set(0, 3.1, -3.585);
  hole.raycast = () => {};
  group.add(hole);

  // --- Snow outside the windows ---------------------------------------
  const loader = new T.TextureLoader();
  const picture = (file) => {
    const t = loader.load(asset("assets/lesson/" + file));
    t.colorSpace = T.SRGBColorSpace;
    return t;
  };
  // The schoolyard is drawn far beyond the glass, looked up by the view
  // direction like Night Shift's harbour, so it shifts as you walk. Snow is
  // heaped on the sills against the glass.
  const yard = picture("yard.webp");
  yard.wrapS = T.MirroredRepeatWrapping;
  const sunrise = picture("morning.webp");
  [-2.3, 0, 2.3].forEach((z, i) => {
    const glass = new T.ShaderMaterial({
      uniforms: { morning: lighting.morning, probe: lighting.roomReflection, yard: { value: yard }, sunrise: { value: sunrise }, seed: { value: i * 1.7 + 0.4 } },
      vertexShader: `varying vec3 wpos; varying vec2 vUv;
        void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); wpos=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform sampler2D yard, sunrise; uniform float seed, morning; uniform samplerCube probe; varying vec3 wpos; varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
        // Needles of ice: creased noise, each layer turned from the last and
        // left out once it is finer than the screen can show.
        float ferns(vec2 p){
          vec2 bend=vec2(noise(p*9.),noise(p*9.+17.))-.5;
          p+=bend*.05;
          float fine=length(fwidth(p)), sum=0., share=.5, f=26.;
          for(int i=0;i<4;i++){
            float seen=1.-smoothstep(.25,.6,f*fine);
            sum+=share*mix(.42,1.-abs(2.*noise(p*f)-1.),seen);
            p=mat2(.8,-.6,.6,.8)*p+3.1; f*=2.3; share*=.55;
          }
          return sum;
        }
        void main(){
          vec3 d=normalize(wpos-cameraPosition);
          // Where the eye's ray crosses the sashes, which stand in front.
          vec2 at=(cameraPosition+d*((4.05-cameraPosition.x)/max(d.x,.05))).zy;
          // A plane 8 m past the windows: near enough to drift a little
          // against the sashes as you walk, far enough to read as a field.
          vec3 p=cameraPosition+d*((12.2-cameraPosition.x)/max(d.x,.05));
          float rise=.42+(p.y-1.6)/9.4;
          vec2 uv=vec2(.5+p.z/22.,clamp(rise,.002,.998));
          vec3 c=texture2D(yard,uv).rgb;
          // Close to the glass you look over the top of the picture: carry on
          // with the soft tone of its sky rather than a smear of its top row.
          c=mix(c,texture2D(yard,vec2(uv.x,.9),5.).rgb*(1.-.25*smoothstep(1.,2.2,rise)),smoothstep(.82,.985,rise));
          // A single sunrise across all three panes. Keep the near trees
          // and the rail fence in front of the far field as the sky turns.
          if(morning>0.){
            vec2 skyUV=clamp(vec2(.422+atan(d.z,d.x)*.272,.46+d.y*1.46),.002,.998);
            vec3 dawn=texture2D(sunrise,skyUV).rgb;
            float sky=smoothstep(.336,.69,uv.y)*smoothstep(.021,.094,c.b);
            c=mix(c,dawn,sky*morning);
          }
          // The drift: a wavy top edge, packed layers, blue in its depth.
          float x=vUv.x;
          float top=.15+.034*sin(x*4.6+seed*3.1)+.01*sin(x*13.+seed*7.)+.02*noise(vec2(x*9.,seed))+.004*noise(vec2(x*60.,seed));
          float under=1.-smoothstep(top-.012,top+.006,vUv.y);
          float n=noise(vUv*vec2(70.,110.))*.6+noise(vUv*vec2(17.,23.))*.4;
          float bands=sin((vUv.y+.02*sin(x*9.+seed))*140.)*.5+.5;
          // It takes its colour from the field behind it, a little deeper in
          // the shade of the wall.
          vec3 field=texture2D(yard,vec2(uv.x,.1),6.).rgb;
          vec3 snow=field*mix(.62,1.02,smoothstep(top-.16,top,vUv.y));
          snow*=.92+.12*n;
          snow*=.96+.04*bands;
          // Grain and the odd glint of an ice crystal, up close.
          snow*=.9+.1*noise(vUv*vec2(420.,546.));
          snow+=vec3(.1,.11,.13)*step(.994,hash(floor(vUv*vec2(700.,910.))));
          // Moonlight catches the crust along the top.
          snow+=field*.3*smoothstep(top-.03,top,vUv.y);
          c=mix(c,snow,under);
          // Frost grows from the putty of each pane (three across, two up in
          // each sash), thickest in its lower corners.
          float across=mod(at.x-floor(at.x/2.3+.5)*2.3+.54,.36);
          float up=at.y<1.975?mod(at.y-1.01,.4675):mod(at.y-2.005,.4675);
          vec4 gap=vec4(across,.36-across,up,.4675-up);
          float cold=exp(-26.*gap.x)+exp(-26.*gap.y)+1.25*exp(-17.*gap.z)+.6*exp(-26.*gap.w);
          float ice=ferns(at);
          float lace=smoothstep(.7,1.4,cold*(.8+.4*noise(at*5.+seed))+(ice-.42)*1.15);
          vec3 back=reflect(d,vec3(-1.,0.,0.));
          vec3 reflection=textureCube(probe,back*vec3(-1.,1.,1.)).rgb;
          // The probe is too coarse for the lamps: leave them out of it and
          // draw the four globes where the glass mirrors them.
          float bright=max(.001,dot(reflection,vec3(.3,.59,.11)));
          reflection*=.13*(1.-exp(-bright/.13))/bright;
          for(int i=0;i<4;i++){
            vec3 globe=vec3(i<2?6.1:10.1,2.52,i%2==0?1.6:-1.2)-cameraPosition;
            vec3 miss=d*dot(globe,d)-globe;
            float off=length(miss), soft=fwidth(off)+.01;
            // A lit opal globe, its brass cap and the rod it hangs from.
            float side=length(miss.xz);
            float hung=(1.-smoothstep(.007,.007+soft,side))*step(.12,miss.y)*(1.-smoothstep(.7,.95,miss.y));
            hung=max(hung,(1.-smoothstep(.05,.05+soft,side))*step(.11,miss.y)*(1.-smoothstep(.17,.17+soft,miss.y)));
            vec3 lampLight=vec3(1.,.78,.47)*((7.2-150.*off*off)*(1.-smoothstep(.125-soft,.125+soft,off))+.42*exp(-8.*max(0.,off-.125)));
            reflection+=mix(lampLight,vec3(1.1,.62,.27),hung)*(1.-.5*morning);
          }
          float fresnel=.115+.49*pow(1.-max(.0,d.x),3.);
          c=c*vec3(.85,.92,1.05)+reflection*fresnel;
          c=mix(c,vec3(.34,.43,.56)*(.7+.6*ice),lace*(.3+.45*smoothstep(.3,.62,ice)));
          c+=morning*(c*vec3(.54,.33,.21)+vec3(.27,.15,.086)*(.37+.63*smoothstep(.28,.8,vUv.y)));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    });
    const pane = named(new T.Mesh(new T.PlaneGeometry(2.0, 2.6), glass), "window");
    pane.position.set(4.2, 1.97, z);
    pane.rotation.y = -Math.PI / 2;
    group.add(pane);
  });
  // Views through the other openings, painted, drawn over the baked glow.
  const view = (file, geo, at, yaw, name) => {
    const m = named(new T.Mesh(geo, new T.MeshBasicMaterial({ map: picture(file), toneMapped: false })), name);
    m.position.set(...at);
    m.rotation.y = yaw;
    group.add(m);
  };
  // The nook's round window, behind its glazing bars.
  view("oculus.webp", new T.CircleGeometry(0.3, 48), [-7.165, 2.9, -0.9], Math.PI / 2, "oculus");
  // The attic's gable vents, behind their louvres.
  view("vent-east.webp", new T.CircleGeometry(0.25, 48), [3.994, 4.95, 0], -Math.PI / 2, "vent-east");
  view("vent-west.webp", new T.CircleGeometry(0.25, 48), [-3.994, 4.95, 0], Math.PI / 2, "vent-west");
  // The coal chute window in the boiler room, back in the depth of the wall.
  view("chute.webp", new T.PlaneGeometry(0.5, 0.26), [-4.156, -0.65, -1.0], Math.PI / 2, "chute");
  const flakes = 1000;
  const seeds = new Float32Array(flakes * 3);
  for (let i = 0; i < flakes; i++) {
    seeds[i * 3] = 4.12 + Math.random() * 0.06;
    seeds[i * 3 + 1] = Math.random();
    seeds[i * 3 + 2] = -3 + Math.random() * 6;
  }
  const snowGeo = new T.BufferGeometry();
  snowGeo.setAttribute("position", new T.BufferAttribute(seeds, 3));
  const snowMat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float time;
      void main(){
        vec3 p=position;
        float fall=fract(p.y-time*.09*(0.7+fract(p.z*7.3)*.6));
        p.y=1.15+fall*2.1;
        p.z+=sin(time*.8+p.y*3.+p.z*11.)*.05+time*.02;
        p.z=mod(p.z+3.,6.)-3.;
        p.x+=fract(position.z*13.1)*.012;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(9./-mv.z,1.,5.);
      }`,
    fragmentShader: `void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(.86,.9,1.,(.5-d)*1.4);}`,
  });
  const snow = new T.Points(snowGeo, snowMat);
  snow.frustumCulled = false;
  group.add(snow);

  // --- Desk contents ---------------------------------------------------
  const deskThings = [];
  for (let k = 0; k < 16; k++) {
    const box = new T.Box3().setFromObject(parts["lid-" + k]);
    const centre = box.getCenter(new T.Vector3());
    deskThings.push({ centre, mesh: null, k });
  }
  function fillDesks(c) {
    for (const d of deskThings) {
      if (d.mesh) discard(d.mesh);
      // On the floor of the book box (0.636 m), which is centred 26 mm
      // north of the lid: an exercise book, and the keepsake beside it.
      const id = c.contents[d.k];
      const inside = new T.Group();
      inside.position.set(d.centre.x, 0.636, d.centre.z - 0.026);
      inside.add(exerciseBook(d.k));
      const thing = keepsake(id, d.k);
      thing.position.x += 0.08;
      inside.add(thing);
      inside.userData.thing = thing;
      inside.traverse((o) => o.isMesh && (o.name = "lid-" + d.k));
      group.add(inside);
      d.mesh = inside;
    }
  }

  // --- Library books ---------------------------------------------------
  const cartBooks = new Map();
  const shelfBooks = new Map();
  const shelfGroup = new T.Group();
  // The gap shelf, in the bookcase's own space: the pivot is at the hinge.
  shelfGroup.position.set(-0.14, 0.991, 0);
  pivots.bookcase.add(shelfGroup);
  const gapSlots = [];
  // The dark line and the soft shade where a book stands on its board.
  function seat(book) {
    const { thick, tall } = book.userData;
    for (const [w, d] of [[0.25, thick + 0.12], [0.21, thick + 0.06], [0.19, thick + 0.035], [0.178, thick + 0.018], [0.178, thick + 0.018]]) contact(book, w, d).position.y = 0.004 - tall / 2;
  }
  function fillLibrary(c) {
    for (const m of [...cartBooks.values(), ...shelfBooks.values(), ...placed.values()]) discard(m);
    placed.clear();
    cartBooks.clear();
    shelfBooks.clear();
    gapSlots.length = 0;
    // On the cart: standing in a row along the front of the top shelf,
    // spines to the room (south). They belong to the cart so they roll with it.
    const run = c.cart.map((i) => makeBook(c.library[i], i));
    const span = run.reduce((a, b) => a + b.userData.thick + 0.006, 0);
    let x = -2.2 - span / 2;
    run.forEach((book, n) => {
      const i = c.cart[n];
      const w = book.userData.thick;
      book.name = "cart";
      book.rotation.y = -Math.PI / 2;
      book.position.set(x + w / 2, 0.892 + book.userData.tall / 2, -2.73);
      x += w + 0.006;
      seat(book);
      parts.cart.add(book);
      cartBooks.set(i, book);
    });
    // On the shelf: books and gaps, centred between the uprights.
    const widths = c.shelf.map((e) => (e.book !== undefined ? makeBook(c.library[e.book], e.book) : null));
    const gapW = c.walter.map((i) => 0.034 + ((i * 7) % 5) * 0.005);
    let total = 0;
    c.shelf.forEach((e, n) => (total += e.book !== undefined ? widths[n].userData.thick + 0.004 : gapW[e.gap] + 0.012));
    // The pivot is the hinge at the north end. A reader faces west, so the
    // shelf reads from the south end back towards the hinge.
    const from = (HINGE.width + total) / 2;
    let z = 0;
    c.shelf.forEach((e, n) => {
      if (e.book !== undefined) {
        const book = widths[n];
        const w = book.userData.thick;
        book.name = "bookcase";
        book.position.set(0, book.userData.tall / 2, from - z - w / 2);
        seat(book);
        shelfGroup.add(book);
        shelfBooks.set(e.book, book);
        z += w + 0.004;
      } else {
        const w = gapW[e.gap];
        gapSlots[e.gap] = from - z - w / 2 - 0.006;
        z += w + 0.012;
      }
    });
  }
  // Books from the cart that the player has shelved, in their gap.
  const placed = new Map();
  function placeBooks(c, shelved) {
    for (const [i, m] of placed) if (!shelved.includes(i)) (discard(m), placed.delete(i));
    shelved.forEach((i, gap) => {
      if (i === null || i === undefined || placed.has(i)) return;
      const book = makeBook(c.library[i], i);
      book.name = "bookcase";
      book.position.set(0, book.userData.tall / 2, gapSlots[gap]);
      seat(book);
      shelfGroup.add(book);
      placed.set(i, book);
    });
  }

  // --- Small things that turn up --------------------------------------
  const key = littleKey();
  const card = named(new T.Mesh(new T.BoxGeometry(0.1, 0.004, 0.07), standard("#efe4c4", 0, 0.9)), "globe-card");
  card.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), pivots.globeAxis);
  // On the felt floor inside, leaning a little off square.
  card.rotateY(0.35);
  card.position.copy(pivots.globeCentre).addScaledVector(pivots.globeAxis, -0.0965);
  const { diary, body: trunk } = travelTrunk(scene, parts, pivots);
  const torch = cloakroom(scene, parts);
  group.add(key, card);

  // --- Part Two: records labels, brick letters, capsule, trophy --------
  // Record boxes on the cellar shelving (cellar.py BOX_Z, BOX_Y): labels on
  // their west faces.
  const BOX_Z = [-0.98, -1.48, -1.98, -2.48],
    BOX_Y = [2.73, 2.15, 1.57];
  const labels = [];
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 3; col++) {
      const label = named(new T.Mesh(new T.PlaneGeometry(0.2, 0.075), new T.MeshStandardMaterial({ roughness: 0.85 })), "records");
      label.position.set(0.267, BOX_Z[row] + 0.185, -BOX_Y[col]);
      label.rotation.y = -Math.PI / 2;
      group.add(label);
      labels.push(label);
    }
  // Letters scratched into the chimney's south face in the attic
  // (attic.py: face centre x -3.71, front at y 2.664, courses from 3.86).
  const brickGroup = new T.Group();
  const looseMarks = [];
  group.add(brickGroup);
  // The capsule: a green tin box.
  const { capsule, capsuleFront, lid, envelope } = tin();
  const cord = standard("#a48a5c", 0, 0.9);
  const strands = Array.from({length:4}, () => {
    const line = new T.Mesh(new T.CylinderGeometry(.005, .005, 1, 8),cord);
    line.raycast = () => {};
    return line;
  });
  // The trophy: a small silver cup on a black base.
  const trophy = prize();
  group.add(capsule, ...strands, trophy);
  function fillPartTwo(c) {
    c.boxes.forEach((year, i) => {
      const m = labels[i].material;
      m.map?.dispose();
      m.map = canvasMap(200, 75, (ctx, w, h) => {
        ctx.fillStyle = "#e9dfc6";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#8b7a5a";
        ctx.strokeRect(3, 3, w - 6, h - 6);
        ctx.fillStyle = "#1e1a16";
        ctx.font = "bold 30px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(roman(year), w / 2, h / 2 + 2);
      });
      m.needsUpdate = true;
    });
    for (const m of [...brickGroup.children]) discard(m);
    for (const m of looseMarks.splice(0)) discard(m);
    for (const b of c.bricks) {
      const [j, x] = b.slot;
      const mark = named(
        new T.Mesh(
          new T.PlaneGeometry(0.2, 0.09),
          new T.MeshStandardMaterial({
            transparent: true,
            depthWrite: false,
            roughness: 0.9,
            map: canvasMap(200, 90, (ctx, w, h) => {
              ctx.strokeStyle = "rgba(226,200,170,0.85)";
              ctx.lineWidth = 4;
              ctx.lineCap = "round";
              ctx.font = "bold 62px Georgia, serif";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.strokeText(b.letter, w / 2, h / 2 + 3);
              ctx.strokeStyle = "rgba(40,20,14,0.6)";
              ctx.lineWidth = 1.5;
              ctx.strokeText(b.letter, w / 2 + 1.5, h / 2 + 4.5);
            }),
          }),
        ),
        "bricks-loose",
      );
      mark.position.set(-3.71 + x, 3.86 + j * 0.116 + 0.058, -2.662);
      if (b.loose) {
        parts[j === 1 ? "bricks-loose" : "bricks-loose-" + j].add(mark);
        looseMarks.push(mark);
      } else brickGroup.add(mark);
    }
    markTin(capsuleFront, c);
    const k = c.deskOf(1);
    const lid = deskThings.find((d) => d.k === k).centre;
    trophy.userData.stamp(loan(c).code);
    trophy.position.set(lid.x + .09, .74, lid.z + .04);
  }

  function update(s, pose, t, minutes) {
    snowMat.uniforms.time.value = t;
    // Hands: minutes since noon decide both.
    const m = (minutes + START) % 720;
    hourHand.rotation.z = -(m / 720) * Math.PI * 2;
    minuteHand.rotation.z = -((m % 60) / 60) * Math.PI * 2;
    for (const d of deskThings) {
      const id = c0().contents[d.k];
      const taken = (id === "postcard" || id === "lemon") && s.items.includes(id);
      d.mesh.visible = pose.lids[d.k] > 0.15;
      d.mesh.userData.thing.visible = !taken;
    }
    for (const [i, m2] of cartBooks) m2.visible = !s.shelved.includes(i);
    key.visible = pose.board > 0.3 && !s.items.includes("key");
    card.visible = pose.globe > 0.3 && !s.items.includes("card");
    trunk.visible = pose.bookcase > 0 || s.player?.x < -4;
    diary.visible = !s.items.includes("diary");
    torch.visible = !s.items.includes("torch");
    photo.visible = !s.items.includes("photo");
    trophy.visible = !!s.trophyLeft && pose.lids[c0().deskOf(1)] < .02;
    lid.rotation.x = -1.87 * pose.capsule;
    envelope.visible = s.sealed;
    const hoisted = !!(s.capsuleDown || s.rig);
    if (hoisted) {
      const fraction = s.capsuleDown ? 1 : s.rig.drop / DROP;
      capsule.position.set(3.22, .12 + (1-fraction)*3.66, .69);
      capsule.rotation.y = -2.9;
    } else {
      capsule.position.set(-3.685, 4.15, -2.93);
      capsule.rotation.y = 0;
    }
    const n = s.rig?.n || 1;
    strands.forEach((rope, i) => {
      rope.visible = hoisted && i<n && !s.capsuleOpen;
      if (!rope.visible) return;
      const dx=(i-(n-1)*.5);
      const top = new T.Vector3(3.025 + dx*.064, 4.97, .9);
      const bottom = capsule.position.clone().add(new T.Vector3(dx*.021, .148, 0));
      rope.position.copy(top).add(bottom).multiplyScalar(.5);
      rope.scale.y = top.distanceTo(bottom);
      rope.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),top.sub(bottom).normalize());
    });
    capsule.visible = !!(s.bricksOut || s.capsuleDown);
  }
  function ghostLight(on) {
    ghostMat.opacity = on;
  }
  return { trophy, portrait, update, fillDesks, fillLibrary, placeBooks, fillPartTwo, ghostLight, board };
}
