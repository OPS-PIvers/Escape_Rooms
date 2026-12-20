// Live props for the media center: screens, notes and papers that change
// from game to game or as you play. The baked set comes from
// art/media_center; these sit on top of it in plain Three.js.
//
// Positions are worked out in Blender's frame (x east, y north, z up) and
// turned into Three's (x, z, -y) by `at`, so they can be checked against
// the .py files that place the furniture.
import * as T from "../../vendor/three.module.min.js";
import { winder } from "../kit/crank.js";
import { winterWindows, panelLight } from "./daylight.js";
import { schoolClock } from "../kit/dial.js";
import { proofCase, drawProof, records, bundles } from "./proof.js";
import { drawWindow, printBench } from "./printBench.js";
import { printJob } from "./printJob.js";
import { lunchTable, bindShelf } from "./reading.js";
import { launch } from "../kit/paperFeed.js";
import { canvasMap, standard, softBox, contact } from "../kit/craft.js";
import { asset } from "../archiveModel.js";
import { THEO, makeCase } from "./case.js";
import { queueStatus, sentText } from "./story.js";
import * as J from "./jigsaw.js";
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
    const lines = wrap(ctx, "Somebody is printing junk to the copier. Can you find out who before the bell? Leave me a note here!", 140);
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
    ctx.fillText("STUDY ROOM A · RESERVED", 10, 15);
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
function tagMap() {
  return canvasMap(70, 46, (ctx, w, h) => {
    ctx.fillStyle = "#efe7cf";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#2a3550";
    hand(ctx, 8);
    wrap(ctx, "Combo = slots still signed out, smallest first. — KV", 60).forEach((line, i) => ctx.fillText(line, 5, 12 + i * 10));
  });
}
function copierMap(released, pin = "", feeding = 0) {
  return canvasMap(220, 130, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#1d4f8a");
    g.addColorStop(1, "#0f2f58");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#fff";
    if (released) {
      sans(ctx, 20, "bold");
      ctx.fillText(feeding ? "Printing…" : "Ready", 14, 40);
      sans(ctx, 11);
      ctx.fillStyle = "#cfe0f5";
      ctx.fillText(feeding ? "Private print    /    "+feeding+" of 4" : "No held jobs",14,62);
      return;
    }
    ctx.fillStyle = "#f2b233";
    ctx.fillRect(0, 0, w, 22);
    ctx.fillStyle = "#1a1a1a";
    sans(ctx, 11, "bold");
    ctx.fillText("HELD JOB · PRIVATE PRINT", 10, 15);
    ctx.fillStyle = "#fff";
    sans(ctx, 11, "bold");
    ctx.fillText("scavenger_for_KV.doc", 10, 42);
    sans(ctx, 10);
    ctx.fillStyle = "#cfe0f5";
    ctx.fillText("from \\\\LIBSRV01 · jmoreno", 10, 58);
    ctx.fillText("2 printed · 4 held", 10, 73);
    ctx.fillStyle = "#fff";
    ctx.fillRect(10, 86, 120, 30);
    ctx.fillStyle = "#555";
    sans(ctx, 12);
    ctx.fillText(pin === "ERROR" ? "Try again" : "PIN: "+pin.padEnd(4,"_").split("").join(" "),18,106);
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
      ink("scavenger_for_KV.doc",47,121,24);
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

function catalogMap() {
  return canvasMap(260, 150, (ctx, w, h) => {
    ctx.fillStyle = "#f4f6f9";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#1f4e79";
    ctx.fillRect(0, 0, w, 24);
    ctx.fillStyle = "#fff";
    sans(ctx, 12, "bold");
    ctx.fillText("Library Catalog", 10, 16);
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#9aa7b8";
    ctx.fillRect(14, 38, 170, 22);
    ctx.strokeRect(14, 38, 170, 22);
    ctx.fillStyle = "#8a93a0";
    sans(ctx, 10);
    ctx.fillText("Search title, author, subject…", 20, 53);
    ctx.fillStyle = "#1f4e79";
    ctx.fillRect(190, 38, 56, 22);
    ctx.fillStyle = "#fff";
    ctx.fillText("Search", 200, 53);
    ctx.fillStyle = "#4a5568";
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(14, 76 + i * 17, 140 + ((i * 37) % 80), 5);
      ctx.fillRect(14, 84 + i * 17, 70 + ((i * 23) % 50), 3);
    }
  });
}
function laptopMap() {
  return canvasMap(200, 124, (ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#e8eef8";
    ctx.fillRect(0, 0, w, 16);
    ctx.fillStyle = "#333";
    sans(ctx, 9, "bold");
    ctx.fillText("Print jobs", 8, 11);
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
function papersMap() {
  return canvasMap(85, 110, (ctx, w, h) => {
    ctx.fillStyle = "#f7f7f3";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#555";
    for (let i = 0; i < 12; i++) ctx.fillRect(10, 14 + i * 7, 50 + ((i * 29) % 20), 2);
    // Theo's sticky note on top.
    ctx.fillStyle = "#9fe0f2";
    ctx.fillRect(38, 58, 40, 40);
    ctx.fillStyle = "#123";
    hand(ctx, 6);
    ["Ms V —", "not mine?", "— Theo"].forEach((t, i) => ctx.fillText(t, 42, 70 + i * 9));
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
      ["To   /   K. Varga     •     10:54 AM","Could you look for Side B?","The club has the releases, but the recording","is missing. Check the proof in the print lab.","","The square crank is in with the chargers.","Back counter, middle drawer."].forEach((t,i) => ctx.fillText(t,174,121+i*29));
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
  const lid = frame(lectern,.1,.11,.016,0,-.3);
  const screen = named(sheet(.29,.18,slide,"front",true),"lectern");
  screen.position.copy(at(0,-.0052,.11));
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
      ctx.fillText("K. Varga",17,211);
      ctx.fillText("J. Moreno",112,214);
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
    uniforms: { room: {value: scene.environment} },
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
      varying vec3 p, face;
      void main(){
        vec3 v = normalize(p-cameraPosition);
        vec3 r = reflect(v,normalize(face));
        float f = pow(1.-abs(dot(v,normalize(face))),5.);
        r.x = -r.x;
        vec3 sky = .8*textureCube(room,r,1.15).rgb +
                   .2*textureCube(room,r+vec3(.007,.003,.005),1.3).rgb;
        gl_FragColor = vec4(sky*.88+vec3(.016,.037,.044),.074+.52*f);
        #include <colorspace_fragment>
      }`,
  });
  const pane = (x,y,z,w,h,angle,name) => {
    const g = named(new T.Mesh(new T.PlaneGeometry(w,h),glass),name);
    g.position.set(x,y,z);
    g.rotation.y = angle;
    scene.add(g);
  };
  for (const [a,b] of [[-10.9,-9.97],[-8.45,-6.62],[-4.16,-2.14],[-1.62,.08],[2.49,5.42],[6.91,8.8]]) {
    pane(-5.714,1.46,-(a+b)/2,b-a-.04,1.16,Math.PI/2,"interior-glass");
  }
  pane(11.4,1.54,-9.08,3.56,1.49,0,"window");
  for (const z of [5.225,2.675,.125]) pane(14.35,1.54,z,2.1,1.48,-Math.PI/2,"window");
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

export function props(scene, parts, pivots) {
  bindShelf(parts);
  const updateTable = lunchTable(parts,pivots);
  const switchPanels = panelLight(parts);
  glazing(scene);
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
  winterWindows(scene,loader.load(asset("assets/media/west.webp")));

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
  column.add(slip);
  slip.updateMatrixWorld();
  pivots.doorA.attach(slip);
  const keypadBody = named(new T.Mesh(new T.BoxGeometry(0.075, 0.12, 0.022), standard("#26282b", 0.3, 0.4)), "keypad");
  keypadBody.position.copy(at(-8.81, 5.989, 1.22));
  column.add(keypadBody);
  const keys = canvasMap(75, 120, (ctx, w, h) => {
    ctx.fillStyle = "#2b2d31";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#d9dde2";
    sans(ctx, 11, "bold");
    "123456789*0#".split("").forEach((ch, i) => {
      const x = 10 + (i % 3) * 21,
        y = 30 + Math.floor(i / 3) * 21;
      ctx.fillStyle = "#4a4e55";
      ctx.fillRect(x, y, 16, 16);
      ctx.fillStyle = "#e8ebef";
      ctx.fillText(ch, x + 4.5, y + 12);
    });
  });
  const keypadFace = named(new T.Mesh(new T.PlaneGeometry(0.07, 0.112), new T.MeshStandardMaterial({ map: keys, roughness: 0.5 })), "keypad");
  keypadFace.position.copy(at(-8.81, 5.977, 1.22));
  column.add(keypadFace);
  const ledMat = new T.MeshBasicMaterial({ color: 0xff3a2a, toneMapped: false });
  const led = new T.Mesh(new T.CircleGeometry(0.0055, 12), ledMat);
  led.position.copy(at(-8.81, 5.976, 1.263));
  led.raycast = () => {};
  column.add(led);

  // Theo's Chromebook screen and his papers.
  const laptop = frame(column, -10.235, 7.45, 0.74, 0.2);
  const lid = new T.Group();
  lid.position.copy(at(0, 0.11, 0.016));
  lid.rotation.x = -0.3;
  laptop.add(lid);
  const screen = named(sheet(0.29, 0.18, laptopMap(), "front", true), "laptop");
  screen.position.copy(at(0, -0.0052, 0.11));
  lid.add(screen);
  const papers = named(sheet(0.17, 0.22, papersMap(), "up"), "theo-papers");
  papers.position.copy(at(-9.71, 7.42, 0.7425));
  papers.rotation.z = -0.25;
  column.add(papers);

  // --- The copier's screen ---------------------------------------------
  const copier = frame(group, 0.78, -1.62, 0, 0);
  const updateJob = printJob(copier);
  const panel = new T.Group();
  // On top of the copier's white paper tower (circulation.py copier()).
  panel.position.copy(at(0.404, -0.19, 1.0));
  panel.rotation.x = 0.55;
  copier.add(panel);
  const copierMat = new T.MeshBasicMaterial({ map: copierMap(false), toneMapped: false });
  const copierScreen = named(new T.Mesh(new T.PlaneGeometry(0.25, 0.15), copierMat), "copier");
  copierScreen.rotation.x = -Math.PI / 2;
  copierScreen.position.set(0, 0.0145, -0.005);
  panel.add(copierScreen);

  // --- The circulation computer's screen --------------------------------
  const monitor = named(new T.Mesh(new T.PlaneGeometry(0.52, 0.3), new T.MeshBasicMaterial({ map: catalogMap(), toneMapped: false })), "computer");
  monitor.position.copy(at(4.0262, 1.0, 1.161));
  monitor.rotation.y = Math.PI / 2;
  group.add(monitor);

  // --- The tag on the cart's lock --------------------------------------
  const tag = named(new T.Mesh(new T.PlaneGeometry(0.07, 0.046), new T.MeshStandardMaterial({ map: tagMap(), roughness: 0.8, side: T.DoubleSide })), "cart-lock");
  tag.position.copy(at(5.48, -4.29, 0.52));
  tag.rotation.set(0, Math.PI, 0.08);
  group.add(tag);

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

  // --- The jigsaw on the puzzle table ----------------------------------
  // The baked set has the board and a low-resolution print of the picture
  // (art/media_center/furniture.py); the face you see is drawn here at full
  // resolution, with its cut lines and this game's four holes, cut the same
  // as the game's close-up (jigsaw.js). The puzzle table stands at
  // HIGHTOPS[0] turned a quarter; the jigsaw 0.42 m along it, turned 0.03.
  const tableFrame = new T.Group();
  tableFrame.position.set(-2.14, 0, 0.1);
  tableFrame.rotation.y = Math.PI / 2;
  scene.add(tableFrame);
  const puzzleFrame = new T.Group();
  puzzleFrame.position.set(0.42, 0.98, -0.02);
  puzzleFrame.rotation.y = 0.03;
  tableFrame.add(puzzleFrame);
  const faceMap = loader.load(asset(J.FACE));
  faceMap.colorSpace = T.SRGBColorSpace;
  faceMap.anisotropy = 8;
  // Lifted to the baked light on the table top round it.
  const faceMat = new T.MeshBasicMaterial({ map: faceMap, color: new T.Color().setScalar(2.2) });
  const face = named(new T.Mesh(new T.PlaneGeometry(J.BIG.w, J.BIG.h), faceMat), "puzzle-table");
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.0024;
  puzzleFrame.add(face);
  // Piece units (y down from the top left) to the jigsaw's own metres.
  const sx = J.BIG.w / J.BIG.cols,
    sy = J.BIG.h / J.BIG.rows;
  const metres = ([x, y]) => [-J.BIG.w / 2 + x * sx, J.BIG.h / 2 - y * sy];
  function flat(points, mat, y, uv) {
    const shape = new T.Shape(points.map((p) => new T.Vector2(...metres(p))));
    const geometry = new T.ShapeGeometry(shape);
    if (uv) {
      const pos = geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) geometry.attributes.uv.setXY(i, (pos.getX(i) + J.BIG.w / 2) / J.BIG.w, (pos.getY(i) + J.BIG.h / 2) / J.BIG.h);
    }
    const mesh = named(new T.Mesh(geometry, mat), "puzzle-table");
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    return mesh;
  }
  function ring(points, mat, y) {
    const flatPts = [];
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length];
      const [ax, ay] = metres(p),
        [bx, by] = metres(q);
      flatPts.push(ax, 0, -ay, bx, 0, -by);
    });
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(flatPts, 3));
    const lines = new T.LineSegments(geometry, mat);
    lines.position.y = y;
    lines.raycast = () => {};
    return lines;
  }
  const seamMat = new T.LineBasicMaterial({ color: 0x15181f, transparent: true, opacity: 0.3 });
  const rimMat = new T.LineBasicMaterial({ color: 0x24262b, transparent: true, opacity: 0.85 });
  const holeMat = new T.MeshBasicMaterial({ color: new T.Color("rgb(188, 185, 178)") });
  let cutFor = null, behindLabel;
  let holes = [],
    fills = [];
  function cutPuzzle(c) {
    cutFor = c.seed;
    for (const o of [...puzzleFrame.children]) if (o !== face) {
      puzzleFrame.remove(o);
      o.traverse(child => child.geometry?.dispose());
    }
    if (behindLabel) {
      behindLabel.removeFromParent();
      behindLabel.geometry.dispose();
      behindLabel = null;
    }
    const cuts = J.bigCut(c);
    const pieces = [];
    for (let row = 0; row < J.BIG.rows; row++) for (let col = 0; col < J.BIG.cols; col++) pieces.push(J.piecePoints(cuts, col, row, 3));
    // Every piece's outline: shared edges are drawn twice, evenly.
    const all = [];
    pieces.forEach((pts) =>
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length];
        const [ax, ay] = metres(p),
          [bx, by] = metres(q);
        all.push(ax, 0, -ay, bx, 0, -by);
      }),
    );
    const lineGeometry = new T.BufferGeometry();
    lineGeometry.setAttribute("position", new T.Float32BufferAttribute(all, 3));
    const seams = new T.LineSegments(lineGeometry, seamMat);
    seams.raycast = () => {};
    seams.position.y = 0.0026;
    puzzleFrame.add(seams);
    holes = [];
    fills = [];
    J.GAP_COLS.forEach((gcol, g) => {
      const pts = J.piecePoints(cuts, J.CORNER_COL + gcol, J.GAP_ROW, 5);
      if (c.pieces.some(p => p.gap === g && p.where === "label")) {
        behindLabel = flat(pts,faceMat,0,true);
        behindLabel.geometry.center();
        behindLabel.position.set(W.wheelX(0)+.052,1.599,-6.092);
        behindLabel.rotation.set(0,0,-.37);
        behindLabel.name = "range-0";
        behindLabel.visible = false;
        parts["range-0"].add(behindLabel);
      }
      const hole = new T.Group();
      hole.add(flat(pts, holeMat, 0.0027), ring(pts, rimMat, 0.0028));
      const fill = new T.Group();
      fill.add(flat(pts, faceMat, 0.0029, true), ring(pts, seamMat, 0.003));
      fill.visible = false;
      puzzleFrame.add(hole, fill);
      holes.push(hole);
      fills.push(fill);
    });
  }

  // Two instances of one tool. Only one can ever be visible: on the
  // index cards in the open drawer, or engaged in the square drive.
  const setMeters = meters(column);
  const handle = winder("lab-crank");
  const drive = frame(column,-4.918,8.9,1.21,Math.PI/2);
  drive.add(handle);
  const loose = winder("lab-crank");
  const shadow = contact(scene,.2,.118);
  scene.add(loose);
  loose.rotation.z = Math.PI / 2;
  const page = canvasMap(360,360,() => {},2);
  const films = named(sheet(.37,.37,page,"up",true),"lab-proof");
  films.position.copy(at(-3.16,8.86,.979));
  column.add(films);
  const lamps = new T.Mesh(new T.CircleGeometry(.006,16), new T.MeshBasicMaterial());
  lamps.position.copy(at(-5.235,5.962,1.295));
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
    shadow.visible = loose.visible = !p.handle && pose.drawers[4] > .01;
    // Drawer 4's deck of file cards (office.py). Lie the crank on its
    // side, with its projecting knob across the cards.
    loose.position.set(-8.53+.28*W.ease(pose.drawers[4]),.461,-3.38);
    shadow.position.set(loose.position.x+.055,.444,-3.34);
    air.visible = !!pose.playing;
    handle.visible = p.fitted;
    handle.rotation.z = -pose.turn * proofKey.winds[0] * Math.PI/2 - (pose.dragTurn || 0);
    lamps.material.color.set(p.open ? 0x58ff99 : s.serverIn ? 0xffb139 : 0xef4420);
  }
  let screenState;
  function update(s, pose, minutes) {
    updateTable(s,pose);
    switchPanels(!s.office?.dark);
    clock.update(minutes);
    updateTerminal(s,pose);
    updateForms(s);
    updateBench(s,pose);
    updateJob(s,pose);
    setMeters(pose.signal || 0);
    updateLab(s,pose);
    if (s.seed !== undefined && s.seed !== cutFor) cutPuzzle(makeCase(s.seed));
    if (behindLabel) behindLabel.visible = !!pose.labelPiece;
    fills.forEach((fill, g) => {
      fill.visible = !!s.placed?.includes(g);
      holes[g].visible = !fill.visible;
    });
    for (const lit of screens) lit.visible = !!s.office?.screen;
    led.material.color.set(s.studyOpen ? 0x33ff66 : 0xff3a2a);
    papers.visible = !s.items.includes("page2");
    tag.visible = !s.cartOpen;
    const feeding = pose.feed == null ? 0 : 1+[1,2,3].filter(i=>pose.feed>=launch(i)).length;
    const status = [s.released,pose.pin,feeding].join("/");
    if (screenState !== status) {
      screenState = status;
      copierMat.map.dispose();
      copierMat.map = copierMap(s.released,pose.pin,feeding);
      copierMat.needsUpdate = true;
    }
  }
  return { update };
}
