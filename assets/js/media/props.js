// Live props for the media center: screens, notes and papers that change
// from game to game or as you play. The baked set comes from
// art/media_center; these sit on top of it in plain Three.js.
//
// Positions are worked out in Blender's frame (x east, y north, z up) and
// turned into Three's (x, z, -y) by `at`, so they can be checked against
// the .py files that place the furniture.
import * as T from "../../vendor/three.module.min.js";
import { accessPad } from "../kit/accessPad.js";
import { keycaps } from "../kit/keycaps.js";
import { loanCart, order } from "./loans.js";
import { readingStrip } from "../kit/readingStrip.js";
import { terminal } from "./catalog.js";
import { stripX } from "./acrostic.js";
import { winder } from "../kit/crank.js";
import { winterWindows, contacts, cordShade, shadesOn, rangeShade, panelLight, standbyGlow } from "./daylight.js";
import { schoolClock } from "../kit/dial.js";
import { proofCase, drawProof, records, bundles } from "./proof.js";
import { drawWindow, printBench } from "./printBench.js";
import { printJob } from "./printJob.js";
import { lunchTable, bindShelf } from "./reading.js";
import { touchDisplay } from "./copier.js";
import { canvasMap, contact, standard, softBox } from "../kit/craft.js";
import { asset } from "../archiveModel.js";
import { THEO, makeCase, poems } from "./case.js";
import { queueStatus, sentText } from "./story.js";
import { puzzleTable } from "./puzzleTable.js";
import * as W from "./walk.js";

const at = (x, y, z) => new T.Vector3(x, z, -y);
const hand = (ctx, size, weight = "") => (ctx.font = weight + " " + size + "px 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive");
const sans = (ctx, size, weight = "") => (ctx.font = weight + " " + size + "px system-ui, 'Segoe UI', Roboto, sans-serif");
function wrap(ctx, text, width) {
  const out = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? line + " " + word : word;
    if (ctx.measureText(next).width > width && line) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}
// A Blender-style group: placed at (x, y, z), turned rz about the vertical,
// then tilted rx about its own x axis.
function frame(parent, x, y, z, rz = 0, rx = 0) {
  const outer = new T.Group();
  outer.position.copy(at(x, y, z));
  outer.rotation.y = rz;
  const inner = new T.Group();
  inner.rotation.x = rx;
  outer.add(inner);
  parent.add(outer);
  return inner;
}
// A flat picture in a frame's own Blender plane, facing local -y
// (toward whoever stands in front of it) or +z (lying flat, facing up).
function sheet(w, h, map, facing = "front", emissive = false) {
  const material = emissive
    ? new T.MeshBasicMaterial({ map, toneMapped: false })
    : new T.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0 });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), material);
  // PlaneGeometry faces +Z in Three, which is Blender -y: the front.
  if (facing === "up") m.rotation.x = -Math.PI / 2;
  return m;
}
const named = (mesh, name) => ((mesh.name = name), mesh);

// ---- Pictures ---------------------------------------------------------
function stickyMap() {
  return canvasMap(160, 160, (ctx, w, h) => {
    ctx.fillStyle = "#f7e46a";
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, 30);
    g.addColorStop(0, "rgba(120,90,0,0.18)");
    g.addColorStop(1, "rgba(120,90,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, 30);
    ctx.fillStyle = "#24306a";
    hand(ctx, 15);
    const lines = wrap(ctx, "Somebody is printing to the copier! Who sent it? Who’s it for? Write it here before the bell.", 140);
    lines.forEach((line, i) => ctx.fillText(line, 10, 28 + i * 19));
    hand(ctx, 16, "bold");
    ctx.fillText("— Ms. V", 86, 148);
  });
}
function slipMap() {
  return canvasMap(170, 120, (ctx, w, h) => {
    ctx.fillStyle = "#fbfbf7";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#1c2a4a";
    ctx.fillRect(0, 0, w, 22);
    ctx.fillStyle = "#fff";
    sans(ctx, 12, "bold");
    ctx.fillText("STUDY ROOM A · RESERVED", 10, 15, 150);
    ctx.fillStyle = "#222";
    sans(ctx, 11);
    ctx.fillText("4th period, 10:58 – 11:50", 10, 40);
    sans(ctx, 13, "bold");
    ctx.fillText(THEO, 10, 58);
    sans(ctx, 9.5);
    wrap(ctx, "Door code: the last four digits of the asset tag on the Chromebook you signed out today.", 150).forEach((line, i) => ctx.fillText(line, 10, 78 + i * 13));
    ctx.fillStyle = "rgba(40,80,160,0.25)";
    ctx.fillRect(0, 0, 4, h);
  });
}
// The screen in the last bay keeps the job's original submission time,
// even after the copier reports all six pages delivered. Only the length
// of the player's entry is used to draw the login box.
function oldTerminal(group) {
  const map = canvasMap(600,360,()=>{},1.5);
  const lcd = named(sheet(.348,.208,map,"front",true),"server");
  lcd.position.copy(at(8.702,.2386,.319));
  group.add(lcd);
  const ctx = map.image.getContext("2d");
  let last;
  return (s, pose) => {
    const stamp = [s.seed,s.serverIn,s.released,pose.passwordSize].join("/");
    if (last === stamp) return;
    last = stamp;
    function box(x,y,w,h,color) {
      ctx.fillStyle = color;
      ctx.fillRect(x,y,w,h);
    }
    function ink(label,x,y,size,colour="#1b2132") {
      ctx.font = "bold "+size+"px Arial, sans-serif";
      ctx.fillStyle = colour;
      ctx.fillText(label,x,y);
    }
    box(0,0,600,360,"#386c97");
    box(23,35,554,287,"#15293f");
    box(20,33,554,285,"#dfded3");
    box(24,37,546,35,"#123f92");
    ink(s.serverIn ? "LIBSRV01     /     Private print" : "LIBSRV01     /     Log On",37,62,22,"#fff");
    if (s.serverIn) {
      box(34,88,526,128,"#fafcfb");
      ink("scavenger_for_K.doc",47,121,24);
      ink(sentText(makeCase(s.seed)),47,158,20);
      ink(queueStatus(s),47,193,19,s.released ? "#255339" : "#763f27");
      ink("for_K.txt",45,259,20);
      ink("last piece, in case i forget…",45,288,18);
    } else {
      for (const y of [105,170]) box(200,y,331,40,"#fff");
      ink("User name",64,133,20);
      ink("Password",64,198,20);
      ink("jmoreno",212,133,22);
      ink("•".repeat(pose.passwordSize || 0),213,199,25);
      box(411,246,120,41,"#54575a");
      box(413,248,116,37,"#eeeae1");
      ink("OK",454,274,20);
    }
    for (let i=0;i<360;i+=3) box(0,i,600,1,"#001b3216");
    map.needsUpdate = true;
  };
}

function laptopMap(tag = "") {
  return canvasMap(200, 124, (ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#e8eef8";
    ctx.fillRect(0, 0, w, 16);
    ctx.fillStyle = "#333";
    sans(ctx, 9, "bold");
    ctx.fillText("Print jobs     " + tag, 8, 11);
    sans(ctx, 8.5);
    const rows = [
      ["Bio lab report — Enzymes", "2 pp", "11:01 AM"],
      ["APUSH notes wk 14", "1 p", "Mon 9:12"],
    ];
    rows.forEach(([a, b, c], i) => {
      const y = 34 + i * 18;
      ctx.fillStyle = "#222";
      ctx.fillText(a, 8, y);
      ctx.fillStyle = "#666";
      ctx.fillText(b, 128, y);
      ctx.fillText(c, 152, y);
      ctx.fillStyle = "#e2e2e2";
      ctx.fillRect(8, y + 6, w - 16, 1);
    });
    ctx.fillStyle = "#1a73e8";
    ctx.fillRect(8, 96, 56, 16);
    ctx.fillStyle = "#fff";
    ctx.fillText("Close", 22, 107);
  });
}
function papersMap(word) {
  return canvasMap(864,1116,(ctx,w,h) => {
    ctx.fillStyle = "#fffdf5";
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle = "#27282d";
    ctx.font = "bold 24px monospace";
    ctx.fillText("scavenger_for_K.doc",56,72);
    ctx.fillText("LIBSRV01  ·  page 1 of 6",508,72);
    ctx.fillRect(56,96,w-112,2.5);
    ctx.font = "20px 'Courier New',monospace";
    poems[word].forEach((line,i) => ctx.fillText(line,60,198+64*i));
    ctx.font = "32px Georgia,serif";
    ctx.fillText("Look the word up. I’ve left the next part in the",60,557);
    ctx.fillText("book about it, on the shelf that never moves.",60,599);
    ctx.fillText("— J",60,653);
    ctx.fillStyle = "#777";
    ctx.fillRect(56,990,w-112,1.6);
    ctx.font = "24px monospace";
    ctx.fillText("MAY 2006   /   LIBRARY AIDES",56,1040);
    ctx.fillText("page 1 of 6",640,1040);
  },1.5);
}

function studyNote() {
  return canvasMap(268,268,(ctx,w,h) => {
    const bg = ctx.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,"#93cddc");
    bg.addColorStop(.84,"#acf0ff");
    bg.addColorStop(1,"#baeefa");
    ctx.fillStyle = bg;
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle = "#1e345a";
    hand(ctx,20);
    ["Ms. V, I think I grabbed","this off the copier with","my lab report by","accident?? Not mine.","Had to go to the nurse.","— Theo"].forEach(
      (line,i)=>ctx.fillText(line,i===5?147:15,43+i*36,w-28));
  });
}

// The staff workstation can be read from the room. Both screens reflect
// the same transfer policy as the printed slips in the classroom.
function stationMap(index) {
  return canvasMap(640,360,(ctx,w,h) => {
    ctx.fillStyle = index ? "#182633" : "#ebeef2";
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle = "#183a55";
    ctx.fillRect(0,0,w,38);
    ctx.fillStyle = "#fff";
    sans(ctx,13,"bold");
    ctx.fillText(index ? "AUDIO   /   TRANSFER GUIDE" : "LIBRARY   /   EQUIPMENT DESK",20,24);
    ctx.fillText("4th period",540,24);
    if (!index) {
      ctx.fillStyle = "#d7e1ea";
      ctx.fillRect(0,38,145,h);
      ctx.fillStyle = "#213e56";
      ["Requests   3","Loans","Repairs","★   Pinned","Radio club","Staff"].forEach((t,i) => ctx.fillText(t,18,80+33*i));
      sans(ctx,24,"bold");
      ctx.fillText("Reunion special",174,88);
      sans(ctx,15);
      ["To   /   Ms. Varga     •     10:54 AM","Could you look for Side B?","The club has the releases, but the recording","is missing. Check the proof in the print lab.","","The square crank is locked in the Chromebook","cart, with the chargers."].forEach((t,i) => ctx.fillText(t,174,121+i*29));
      return;
    }
    ctx.fillStyle="#d1d9df";
    sans(ctx,17,"bold");
    ctx.fillText("Reel transfer    /    stopping at the leader",22,76);
    for(let j=0;j<2;j++) {
      ctx.fillStyle="#0f1e29";
      ctx.fillRect(20,98+97*j,600,90);
      for(let i=0;i<295;i++) {
        const a = Math.abs(Math.sin(i*.27)*Math.sin(i*13.4+j)*Math.cos(i*.05))*36+1;
        ctx.fillStyle = i<220 ? "#70d2bf" : "#ee885b";
        ctx.fillRect(25+2*i,142+j*97-a,1.5,a*2);
      }
    }
    ctx.fillStyle="#fead83";
    ctx.fillRect(465,90,2,204);
    ctx.fillText("PROGRAM",22,322);
    ctx.fillText("PRIVATE",478,322);
  },2);
}

function researchMap() {
  return canvasMap(960,540,(ctx,w,h) => {
    ctx.fillStyle="#102c40";
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#8fcec5";
    sans(ctx,21,"bold");
    ctx.fillText("04     /     RESEARCH DAY                                  MEDIA CENTER     •     DEC 15",54,57);
    ctx.fillRect(54,78,852,2);
    ctx.font="bold 74px Georgia,serif";
    ctx.fillStyle="#fbf4dd";
    ctx.fillText("Is it a good source?",52,181);
    sans(ctx,30);
    ["Who made it?","When?  Why?","Can you check it somewhere else?"].forEach((t,i) => {
      ctx.fillStyle="#f9d693";
      ctx.fillText("0"+(i+1),58,257+i*56);
      ctx.fillStyle="#d7edee";
      ctx.fillText(t,131,257+i*56);
    });
    ctx.fillStyle="#fae2af";
    ctx.fillRect(0,438,w,102);
    ctx.fillStyle="#193348";
    sans(ctx,25,"bold");
    ctx.fillText("RADIO CLUB     /     Match the reel to its signed release   →",56,499);
  },1.5);
}

function researchProps(scene) {
  const slide = researchMap();
  const display = named(sheet(1.907,1.085,slide,"front",true),"display");
  display.position.set(8.18,1.30,-8.536);
  scene.add(display);
  const lectern = frame(scene,10.9,8.5,.74,-.05);
  keycaps(lectern,.1);
  const lid = frame(lectern,.1,.104,.016,0,-.3);
  const screen = named(sheet(.29,.17,slide,"front",true),"lectern");
  screen.position.copy(at(0,-.0043,.119));
  lid.add(screen);
  const folders=[];
  // File boards have a coloured back, a tab, a stack of copies and a clip.
  [6.6,9.5,12.4].forEach((x,i) => {
    const g = frame(scene,x-.32,5.9,.741,[.12,-.08,.16][i]);
    const board = standard([0xeaa43e,0x327bc4,0xd8596f][i]);
    const metal = standard(0xb3b8ba,.74,.32);
    const part = (w,h,d,m,a,b,z) => {
      const model = named(new T.Mesh(softBox(w,h,d,.0015),m),"release-"+i);
      model.position.set(a,b,z);
      g.add(model);
    };
    part(.292,.005,.369,board,0,.0025,0);
    part(.08,.004,.027,board,-.098,.002,-.19);
    part(.21,.009,.27,standard(0xfbf6eb),0,.0095,0);
    part(.081,.01,.035,metal,0,.019,-.134);
    const map = canvasMap(210,270,()=>{},4);
    folders.push(map);
    const form = named(sheet(.21,.27,map,"up"),"release-"+i);
    form.position.y=.0146;
    g.add(form);
  });
  let last;
  return s => {
    // The battery in the teacher's laptop outlasts the wall display.
    display.visible = s.power !== false;
    if (last === s.seed) return;
    last = s.seed;
    records(makeCase(last)).forEach((record,i) => {
      const map = folders[i], ctx=map.image.getContext("2d");
      ctx.fillStyle="#faf6e8";
      ctx.fillRect(0,0,210,270);
      ctx.fillStyle="#203d55";
      ctx.fillRect(15,19,180,23);
      ctx.fillStyle="#fff";
      sans(ctx,10,"bold");
      ctx.fillText("AV    /    REUNION RADIO",26,34);
      ctx.fillStyle="#1d3545";
      sans(ctx,17,"bold");
      ctx.fillText("Release form",15,68);
      sans(ctx,8);
      ctx.fillText("STUDENT RADIO    /    MAY 2006",16,82);
      ctx.fillStyle=["#9d6312","#215e8c","#973e5f"][i];
      ctx.fillRect(16,92,178,1.6);
      ctx.font="bold 14px monospace";
      ctx.fillText(record.access+"   •   TAKE "+record.take,16,115);
      ctx.font="italic 14px Georgia";
      ctx.fillText(record.title,16,135);
      ctx.fillStyle="#1d3545";
      sans(ctx,10);
      ctx.fillText("Reunion use permitted through",16,163);
      ctx.fillText("the red leader only.",16,177);
      ctx.font="15px Ink, cursive";
      ctx.fillText("K.V.",24,211);
      ctx.fillText("J.M.",119,214);
      ctx.fillRect(16,218,178,1);
      sans(ctx,8);
      ctx.fillText("PRODUCERS",17,230);
      ctx.fillText(bundles[i].toUpperCase()+"    /    FILE COPY",112,250);
      map.needsUpdate=true;
    });
  };
}

// A low-iron pane still reflects almost everything at grazing incidence.
// Sample the room's existing cube map, with a second offset reflection
// for the far glass surface. Ray hits on interior panes must stop here.
function glazing(scene) {
  const glass = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide,
    uniforms: { room: {value: scene.environment}, level: {value: 1} },
    vertexShader: `
      varying vec3 p, face;
      void main(){
        vec4 world = modelMatrix * vec4(position,1.);
        p = world.xyz;
        face = mat3(modelMatrix)*normal;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform samplerCube room;
      uniform float level;
      varying vec3 p, face;
      void main(){
        vec3 v = normalize(p-cameraPosition);
        vec3 r = reflect(v,normalize(face));
        float f = pow(1.-abs(dot(v,normalize(face))),5.);
        r.x = -r.x;
        vec3 sky = .8*textureCube(room,r,1.15).rgb +
                   .2*textureCube(room,r+vec3(.007,.003,.005),1.3).rgb;
        gl_FragColor = vec4(sky*.88*level+vec3(.016,.037,.044),.074+.52*f);
        #include <colorspace_fragment>
      }`,
  });
  // The long glass front of the offices is what you see most of the room in:
  // bright ceiling panels in their rows, the snow light of the far windows,
  // your own flashlight looking back at you. Trace those three where they
  // really hang; the rest comes from the blurred room.
  const front = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: { grid: {value: 1}, torch: {value: 0} },
    vertexShader: glass.vertexShader,
    fragmentShader: `
      uniform float grid, torch;
      varying vec3 p, face;
      float within(vec2 q, vec2 lo, vec2 hi, float soft){
        vec2 a = smoothstep(lo-soft,lo+soft,q)*(1.-smoothstep(hi-soft,hi+soft,q));
        return a.x*a.y;
      }
      // A bank of windows as the glass sees it: snow light, a dark shade
      // drawn down over the top of each pane, and the posts between
      // (shell.py::window_bay). drops: how far down each shade is, from q.x's
      // low end up. fine: how much of the wall one pixel covers.
      vec3 bay(vec2 q, vec2 lo, vec2 hi, vec3 drops, float fine){
        vec2 post = lo.x+.3*(hi.x-lo.x)+vec2(-.02,.54);
        float drop = q.x<post.x ? drops.x : q.x<post.y ? drops.y : drops.z;
        float shade = smoothstep(-fine,fine,q.y-(hi.y-.03-drop));
        float bar = min(min(abs(q.x-post.x),abs(q.x-post.y))-.03,abs(q.y-hi.y+.52)-.025+shade);
        vec3 snow = mix(vec3(.62,.70,.80),vec3(.95,1.02,1.13),1.-smoothstep(1.0,1.7,q.y))*.62;
        vec3 pane = mix(snow,vec3(.075,.08,.09),shade);
        return mix(vec3(.05,.052,.058),pane,smoothstep(-fine,fine,bar));
      }
      void main(){
        vec3 n = normalize(face), v = normalize(p-cameraPosition), r = reflect(v,n);
        float facing = abs(dot(v,n));
        float mirror = .085+.70*pow(1.-facing,4.);
        float lit = .04+.96*grid;
        // Dark carpet below and pale wall above, with no furniture: a blurred
        // table next to a crisp lamp reads as fog on the glass.
        vec3 sky = mix(vec3(.035,.04,.052),vec3(.40,.40,.39),smoothstep(-.16,.06,r.y))*lit;
        // From inside, the glass shows the small plain room behind you, not
        // the library the probe was taken in.
        vec3 indoors = mix(vec3(.05,.052,.065),vec3(.26,.26,.265),smoothstep(-.5,.05,r.y));
        // Their faces look into the main room, which is where r then goes.
        float ahead = dot(r,n);
        sky = mix(indoors*lit,sky,step(0.,ahead));
        if(ahead>0.){
          float up = (2.9-p.y)/max(r.y,1e-4);
          vec2 over = p.xz+r.xz*up;
          float inside = r.y>.001 ? within(over,vec2(-5.6,-9.),vec2(14.2,over.x>1.8?11.1:9.),.02) : 0.;
          vec2 cell = floor((over-vec2(.305,-.305))/1.83+.5)*1.83+vec2(.305,-.305);
          float soft = .012+.0035*up;
          float bank = clamp((cell.x+9.4)/24.4,0.,1.);
          float on = smoothstep(bank,bank+.13,grid*1.14);
          vec3 tiles = mix(vec3(.05,.055,.065),vec3(.56,.57,.58),lit)
            + vec3(1.,.985,.94)*4.6*on*within(over-cell,vec2(-.285),vec2(.285),soft);
          sky = mix(sky,tiles,inside*(1.-smoothstep(11.,19.,up)*.7));
          float reach = (14.3-p.x)/max(r.x,1e-4), away = length(p-cameraPosition);
          vec3 east = p+r*reach;
          float fine = .004+.0011*(reach+away);
          for(int i=0;i<3;i++){
            vec2 lo = vec2(4.2-2.55*float(i),.8), hi = vec2(6.25-2.55*float(i),2.6);
            vec3 drops = i==0 ? vec3(.26,.26,.56) : i==1 ? vec3(.74,1.2,.40) : vec3(.42,.26,.26);
            sky = mix(sky,bay(east.zy,lo,hi,drops,fine),within(east.zy,lo,hi,fine)*step(.001,r.x));
          }
          reach = (-9.-p.z)/min(r.z,-1e-4);
          vec3 north = p+r*reach;
          fine = .004+.0011*(reach+away);
          sky = mix(sky,bay(north.xy,vec2(9.65,.8),vec2(13.15,2.6),vec3(.24,.24,.36),fine),
            step(r.z,-.001)*within(north.xy,vec2(9.65,.8),vec2(13.15,2.6),fine));
        }
        // Held at your shoulder, the flashlight finds you when you face it.
        float back = 1.-max(dot(r,-v),0.);
        sky += torch*vec3(1.,.95,.84)*(3.2*exp(-back*9000.)+1.1*exp(-back*2200.)+.2*exp(-back*320.));
        gl_FragColor = vec4(sky*mirror+vec3(.004,.007,.008)*lit,.20+.7*mirror);
        #include <colorspace_fragment>
      }`,
  });
  const pane = (x,y,z,w,h,angle,name) => {
    const g = named(new T.Mesh(new T.PlaneGeometry(w,h),name === "window" ? glass : front),name);
    g.position.set(x,y,z);
    g.rotation.y = angle;
    scene.add(g);
  };
  for (const [a,b] of [[-10.9,-9.9],[-8.45,-6.55],[-4.23,-2.14],[-1.62,.15],[2.42,5.42],[6.84,8.8]]) {
    pane(-5.714,1.485,-(a+b)/2,b-a-.04,1.21,Math.PI/2,"interior-glass");
  }
  // The south rooms' windows and the corner office's (shell.py south()).
  for (const [a,b,z] of [[3.2,7.4,11.15],[9.5,11.6,11.15],[12.05,12.33,9.71],[13.5,14.14,9.71]]) {
    pane((a+b)/2,1.46,z+.054,b-a-.04,1.16,Math.PI,"interior-glass");
  }
  pane(12.004,1.46,10.47,1.02,1.16,-Math.PI/2,"interior-glass");
  pane(11.4,1.70,-9.08,3.56,1.80,0,"window");
  for (const z of [5.225,2.675,.125]) pane(14.35,1.70,z,2.1,1.80,-Math.PI/2,"window");
  return (power, torch) => {
    glass.uniforms.level.value = .05 + .95*power;
    front.uniforms.grid.value = Math.floor(power*7 + 1e-4)/7;
    front.uniforms.torch.value = torch ? 1 : 0;
  };
}

// Use the actual recorded signal for the VU movement. The desk scales
// remain readable in the web player even when sound is disabled.
function meters(column) {
  const dial = canvasMap(270,134,(ctx,w,h) => {
    const lit = ctx.createRadialGradient(125,58,10,135,68,154);
    lit.addColorStop(0,"#fff8d9");
    lit.addColorStop(1,"#d9b17c");
    ctx.fillStyle = lit;
    ctx.fillRect(0,0,w,h);
    ctx.translate(135,129);
    ctx.textAlign = "center";
    for (let k=-12;k<=12;k++) {
      ctx.save();
      ctx.rotate(k*.066);
      ctx.fillStyle = k >= 6 ? "#a92414" : "#292321";
      ctx.fillRect(-.9,-106,1.8,k%3 ? 7 : 13);
      if (!(k%3)) {
        sans(ctx,13,"bold");
        ctx.fillText(["−20","10","7","5","3","1","0","+1","+3"][4+k/3],0,-110);
      }
      ctx.restore();
    }
    ctx.strokeStyle="#b5301b";
    ctx.lineWidth=5;
    ctx.beginPath();
    ctx.arc(0,0,87,-1.174,-.78);
    ctx.stroke();
    ctx.fillStyle="#30291f";
    sans(ctx,18,"bold");
    ctx.fillText("VU",0,-50);
    sans(ctx,10,"bold");
    ctx.fillText("0 VU   =   +4 dBu",0,-29);
  },2);
  const deck = frame(column,-7.06,8.735,.9);
  const needles = [-.068,.068].map(x => {
    const scale = named(sheet(.108,.054,dial,"front",true),"booth-deck");
    scale.position.copy(at(x,-.131,.108));
    deck.add(scale);
    const pivot = frame(deck,x,-.132,.082);
    const needle = new T.Mesh(new T.PlaneGeometry(.0011,.043),new T.MeshBasicMaterial({color:0x39261a}));
    needle.name="booth-deck";
    needle.position.y=.0215;
    pivot.add(needle);
    return pivot;
  });
  const badges = canvasMap(500,48,(ctx,w,h) => {
    ctx.fillStyle="#1a1b1e";
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#f5ead6";
    ctx.textAlign="center";
    sans(ctx,20,"bold");
    ["REC","◀◀","STOP","PLAY","▶▶"].forEach((text,i)=>ctx.fillText(text,i*100+50,30));
  });
  const legend = named(sheet(.224,.018,badges,"front",true),"booth-deck");
  legend.position.copy(at(0,-.128,.071));
  deck.add(legend);
  return level => {
    needles.forEach((n,i) => n.rotation.z = .73 - 1.46 * Math.min(1,level*(i ? .96 : 1)));
  };
}

export function props(scene, parts, pivots, uniforms, grounds) {
  bindShelf(parts);
  const updateTable = lunchTable(parts,pivots);
  const updateLoans = loanCart(scene,parts,pivots);
  panelLight(parts, uniforms);
  contacts(grounds, scene);
  rangeShade(parts);
  standbyGlow(parts, uniforms);
  const updateGlass = glazing(scene);
  const clock = schoolClock();
  clock.mount(scene, "clock", 4.908, 2.32, -5.48, -Math.PI/2);
  clock.mount(scene, "lab-clock", -6.56, 2.05, 2.057);
  const updateBench = printBench(scene,parts);
  // Everything here but the window view sits on the offices, the desk or
  // the copier, which were modelled a quarter turn from the floor plan
  // (art/media_center/shared.py): place them in that frame and turn it.
  const updateForms = researchProps(scene);
  const group = new T.Group();
  group.rotation.y = Math.PI / 2;
  scene.add(group);
  group.updateMatrixWorld();
  const updateTerminal = oldTerminal(group);
  // Mr. Dale's work order, folded over the top of the old server's case and
  // taped to its face (art/kit/props/electronics.py print_server).
  const orderSlip = new T.Group();
  orderSlip.position.copy(at(8.178,.0836,.2435));
  orderSlip.rotation.z = -.035;
  group.add(orderSlip);
  const leaf = named(sheet(.134,.0953,order()),"work-order");
  const fold = named(new T.Mesh(new T.PlaneGeometry(.134,.03),standard(0xd2cebf)),"work-order");
  fold.position.set(0,.0476,-.015);
  fold.rotation.x = -Math.PI/2;
  orderSlip.add(leaf,fold);
  for (const x of [-.048,.046]) {
    const tab = named(new T.Mesh(new T.PlaneGeometry(.022,.019),standard(0xffefbe,0,.32,{transparent:true,opacity:.6,depthWrite:false})),"work-order");
    tab.position.set(x,-.0505,.0006);
    tab.rotation.z = x*2;
    orderSlip.add(tab);
  }
  // The card and its backing ride with range zero. The raised ID card
  // exposes a typewritten classification left in the steel holder.
  const archiveLabel = named(sheet(.207,.127,canvasMap(207,127,(ctx,w,h) => {
    ctx.fillStyle = "#e6dab7";
    ctx.fillRect(0,0,w,h);
    ctx.textAlign = "center";
    ctx.fillStyle = "#5c4540";
    ctx.font = "bold 23px monospace";
    ctx.fillText("000 – 099",w/2,53);
    ctx.font = "13px monospace";
    ctx.fillText("GENERAL WORKS",w/2,79);
  })),"range-0");
  archiveLabel.position.set(W.wheelX(0),1.63,-6.093);
  parts["range-0"].add(archiveLabel);

  // --- The winter fields through the classroom's north windows --------
  const loader = new T.TextureLoader();
  winterWindows(scene,loader.load(asset("assets/media/west.webp")), uniforms);

  // --- Ms. Varga's sticky note on the counter --------------------------
  const note = named(sheet(0.1, 0.1, stickyMap(), "up"), "note");
  note.position.copy(at(3.45, -0.85, 1.102));
  note.rotation.z = 0.12;
  group.add(note);

  // The study rooms and offices stand W.EAST east in the plan (+z in this
  // turned group), the walk-in office a further W.MOVE along x
  // (art/media_center/shared.py).
  const column = new T.Group();
  column.position.set(0, 0, W.EAST);
  group.add(column);
  const mine = new T.Group();
  mine.position.set(W.MOVE, 0, W.EAST);
  group.add(mine);
  group.updateMatrixWorld(true);

  // --- Study Room A: the slip on the door, the keypad, Theo's things ---
  const slip = named(new T.Mesh(new T.PlaneGeometry(0.17, 0.12), new T.MeshStandardMaterial({ map: slipMap(), roughness: 0.8 })), "door-a");
  slip.position.copy(at(-9.52, 6.0035, 1.48));
  const tape = standard(0xffefbe,0,.32,{transparent:true,opacity:.55,depthWrite:false});
  for (const [x,y,angle] of [[-.063,.059,.08],[.062,-.058,-.12]]) {
    const strip = new T.Mesh(new T.PlaneGeometry(.04,.013),tape);
    strip.position.set(x,y,.0004);
    strip.rotation.z = angle;
    slip.add(strip);
  }
  column.add(slip);
  slip.updateMatrixWorld();
  pivots.doorA.attach(slip);
  // The lock's keypad is on the door itself, over the lever.
  const reader = frame(column,-9.777,6.0074,1.215);
  const updateReader = accessPad(reader,"keypad");
  reader.updateMatrixWorld(true);
  pivots.doorA.attach(reader);

  // Theo's Chromebook screen and his papers.
  const laptop = frame(column, -10.145, 7.53, 0.74, 0.2);
  keycaps(laptop);
  const lid = new T.Group();
  lid.position.copy(at(0, 0.104, 0.016));
  lid.rotation.x = -0.3;
  laptop.add(lid);
  let laptopSeed, current;
  const screen = named(sheet(.29,.17,null,"front",true),"laptop");
  screen.position.copy(at(0, -0.0043, 0.119));
  lid.add(screen);
  // Page one travelled with Theo's lab report. Both the poem and the
  // smaller blue slip are readable at the table before they are taken.
  const papers = frame(column,-9.71,7.53,.74,-.2);
  const poem = named(sheet(.216,.279,null,"up"),"theo-papers");
  poem.position.y = .0012;
  papers.add(poem);
  const guide = readingStrip(papers,"theo-papers",-.06025);
  const sticky = frame(papers,.042,-.066,.0012,.14);
  const note2 = named(sheet(.076,.076,studyNote(),"up"),"theo-papers");
  note2.position.y = .001;
  sticky.add(note2);
  // Study A keeps its emergency light, which is baked. Paper drawn live
  // over that table takes its share of it from here.
  shadesOn(papers, [[0, 0, .108, .1395, 0, .003]], [-.13, -.16, .13, .16], .6);
  const inLight = [poem, note2].map((o) => o.material);
  for (const m of inLight) m.emissive.set(0xfff6e4);

  // --- The copier's screen ---------------------------------------------
  const copier = frame(group, 0.78, -1.62, 0, 0);
  const updateJob = printJob(copier);
  const updateDisplay = touchDisplay(copier);

  // --- The circulation computer's screen --------------------------------
  const updateCatalog = terminal(scene);

  // --- The staff office's monitors, lit once someone wakes them --------
  // The arm stands at the back of the run (art/media_center/office.py
  // desk_things, ARM_Y), each screen 0.31 m to its side and turned in
  // 0.2 rad, with the transfer request and audio editor.
  const arm = frame(mine, 7.54, 7.85, 0.74, -Math.PI / 2);
  const screens = [stationMap(0), stationMap(1)].map((map, i) => {
    const side = i ? 1 : -1;
    const holder = new T.Group();
    holder.position.copy(at(side * 0.31, -0.3, 0.37));
    holder.rotation.y = -side * 0.2;
    arm.add(holder);
    const lit = named(sheet(0.584, 0.32, map, "front", true), "office-monitors");
    lit.position.copy(at(0, -0.0062, 0.006));
    lit.visible = false;
    holder.add(lit);
    return lit;
  });

  // What lies in the two middle drawers (office.py drawer_things), and the
  // shade an open one throws on the carpet.
  for (const [i, x, y, turn] of [[1, 5.7, 7.2, Math.PI], [4, 5.4, 8.95, 0]]) {
    const floor = frame(mine, x, y, .382, turn), edge = [-.161, -.27, .161, .20];
    shadesOn(floor, [[-.08, -.13, .065, .04, .001, .061], [.07, -.17, .04, .025, .001, .02], [.08, -.063, .036, .036, .036, .09]], edge);
    cordShade(floor, Array.from({ length: 28 }, (_, k) => {
      const a = k / 14 * Math.PI, u = .064 * Math.cos(a), v = .031 * Math.sin(a);
      return [-.018 + u * Math.cos(.26) - v * Math.sin(.26), .037 + u * Math.sin(.26) + v * Math.cos(.26)];
    }), .004);
    contact(floor, .60, .74, 0, .04).position.y = -.3795;
    floor.updateMatrixWorld(true);
    parts["office-drawer-" + i].attach(floor.parent);
  }
  // And the circulation desk's drawer. It hangs half a metre up, so its shade
  // is soft, and darkest against the cabinet. It lies over the metal strip.
  const under = contact(parts.drawer, .80, 1.05, 1.35, -3.96);
  under.position.y = .0066;
  under.material = under.material.clone();
  under.material.opacity *= .7;

  // --- The jigsaw, and the four pieces of its sky ----------------------
  const sky = puzzleTable(scene, parts, pivots, loader);
  const packs = tapePacks(column);
  scorePad(scene, parts);

  // The crank, once it's fitted. Until then it hangs in the cart (loans.js).
  const setMeters = meters(column);
  const handle = winder("lab-crank");
  const drive = frame(column,-4.918,8.9,1.21,Math.PI/2);
  drive.add(handle);
  const page = canvasMap(360,360,() => {},2);
  const films = named(sheet(.37,.37,page,"up",true),"lab-proof");
  films.position.copy(at(-3.16,8.86,.979));
  column.add(films);
  const lamps = new T.Mesh(new T.CircleGeometry(.006,16), new T.MeshBasicMaterial());
  lamps.position.copy(at(-5.27,5.962,1.295));
  lamps.name = "lab-lock";
  column.add(lamps);
  const airMap = canvasMap(440,86,(ctx,w,h) => {
    ctx.fillStyle = "#bd2d1f";
    ctx.fillRect(0,0,w,h);
    ctx.strokeStyle = "#ff8871";
    ctx.strokeRect(3,3,w-6,h-6);
    ctx.textAlign = "center";
    ctx.font = "bold 69px sans-serif";
    ctx.shadowColor = "#ffd1b3";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#fff4db";
    ctx.fillText("ON   AIR",w/2,68);
  },2);
  const air = named(sheet(1.087,.206,airMap,"front",true),"booth-deck");
  air.position.copy(at(-7.06,9.114,1.93));
  column.add(air);
  let registration = "", proofKey;
  function updateLab(s,pose) {
    const p = s.proof;
    if (!p) return;
    const strip = p.cuts === 2 && pose.showStrip;
    const stamp = [s.seed, p.plate.join(), strip, p.strip].join("/");
    if (stamp !== registration) {
      proofKey = proofCase(makeCase(s.seed));
      const ctx = page.image.getContext("2d");
      if (strip) drawWindow(ctx, s.seed, proofKey.variant, p.strip);
      else drawProof(ctx, p, proofKey);
      page.needsUpdate = true;
      registration = stamp;
    }
    air.visible = !!pose.playing;
    handle.visible = p.fitted;
    handle.rotation.z = -pose.turn * proofKey.winds[0] * Math.PI/2 - (pose.dragTurn || 0);
    lamps.material.color.set(p.open ? 0x58ff99 : s.serverIn ? 0xffb139 : 0xef4420);
  }
  function update(s, pose, minutes) {
    updateTable(s,pose);
    // Things on the ordinary circuit are dead until the power is back.
    const live = s.power !== false;
    updateGlass(pose.grid ?? 1, s.torch);
    clock.update(minutes);
    updateTerminal(s,pose);
    updateCatalog(s,pose);
    updateForms(s);
    updateBench(s,pose);
    updateJob(s,pose);
    setMeters(pose.signal || 0);
    updateLab(s,pose);
    orderSlip.visible = !s.items.includes("workorder");
    packs(s, pose);
    for (const lit of screens) lit.visible = live && !!s.office?.screen;
    updateLoans(s,pose);
    updateReader(s.studyOpen,pose.studyCode,pose.studyKey,pose.studyDepth);
    if (s.seed !== laptopSeed) {
      laptopSeed = s.seed;
      screen.material.map?.dispose();
      current = makeCase(s.seed);
      poem.material.map?.dispose();
      poem.material.map = papersMap(current.word);
      poem.material.needsUpdate = true;
      screen.material.map = laptopMap(current.theoTag);
      screen.material.needsUpdate = true;
    }
    if (current) sky.update(s, current, pose, .72 + 1.48 * (pose.grid ?? 1));
    for (const m of inLight) {
      m.emissiveMap = m.map;
      m.emissiveIntensity = .55 * (1 - (pose.grid ?? 1));
      // Its ceiling lamp is dimmer than the main floor's, and a sheet lying
      // flat came out whiter than white.
      m.color.setScalar(1 - .28 * (pose.grid ?? 1));
    }
    papers.visible = !s.items.includes("page1") || pose.readPoem;
    guide.position.x = stripX(s.column);
    updateDisplay(s,pose);
  }
  return { update, sky };
}

// The score pad in the WORDSMITH box: 2006's last game on the top sheet.
function scorePad(scene, parts) {
  const paint = (ctx,w,h) => {
    ctx.fillStyle = "#f6f1e2";
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle = "#8fa9c4";
    for (let y=42;y<h;y+=22) ctx.fillRect(0,y,w,1);
    ctx.fillStyle = "#b8544a";
    ctx.fillRect(w/2,0,1.5,h);
    ctx.fillStyle = "#22355f";
    const write = (size,x,rows) => {
      ctx.font = size+"px Ink, cursive";
      rows.forEach(([text,y]) => ctx.fillText(text,x,y,190));
    };
    write(30,96,[["K",34]]);
    write(30,312,[["J",34]]);
    write(23,88,[["52",61],["74",83],["61",105],["127",127]]);
    write(23,12,[["QUIXOTIC!!!   98",149]]);
    write(23,304,[["88",61],["71",83],["95",105],["63",127],["72",149]]);
    ctx.fillRect(70,156,78,1.6);
    ctx.fillRect(286,156,78,1.6);
    write(29,82,[["412",184]]);
    write(29,298,[["389",184]]);
  };
  const map = canvasMap(430,196,paint,2);
  const pad = named(sheet(.215,.098,map,"up"),"wordsmith");
  const box = new T.Box3().setFromObject(parts.wordsmith), mid = box.getCenter(new T.Vector3());
  const holder = new T.Group();
  holder.position.set(mid.x-.0585,box.min.y+.0156,mid.z+.0592);
  holder.rotation.y = Math.PI/2 + .045;
  holder.add(pad);
  scene.add(holder);
  // The writing is a web font. Draw it again once that has arrived.
  document.fonts?.load("30px Ink").then(() => {
    paint(map.image.getContext("2d"),430,196);
    map.needsUpdate = true;
  }).catch(() => {});
}

// The tape wound on the two reels (art/kit/props/recording.py reel): fuller
// on whichever side it has run to. Loose cuts leave both half empty.
function tapePacks(column) {
  const wound = standard(0x3b2519, .1, .38), edge = standard(0x4b3021, .15, .3);
  const packs = [-7.202, -6.918].map((x, i) => {
    const spin = frame(column, x, 8.607, 1.296);
    const drum = new T.Mesh(new T.CylinderGeometry(1, 1, .0128, 72), [wound, edge, edge]);
    drum.rotation.x = Math.PI / 2;
    drum.name = "spool-" + i;
    spin.add(drum);
    return drum;
  });
  const leader = named(new T.Mesh(new T.CylinderGeometry(1, 1, .0126, 72, 1, true), standard(0xa3281f, .05, .5)), "spool-0");
  leader.rotation.x = Math.PI / 2;
  packs[0].parent.add(leader);
  return (s) => {
    const done = !!s.proof?.restored;
    const cuts = s.proof?.splice?.length || 0;
    const sizes = done ? [.0515, .1015] : [.071 - .003 * cuts, .066 + .006 * cuts];
    packs.forEach((drum, i) => drum.scale.set(sizes[i], 1, sizes[i]));
    leader.visible = done;
    leader.scale.set(.0532, 1, .0532);
  };
}
