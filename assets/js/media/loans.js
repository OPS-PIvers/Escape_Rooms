// Matching physical copies of the cart's sign-out sheet, numbered slots,
// loan devices, lock and the crank Ms. Varga keeps in it. World
// coordinates, meters.
import * as T from "../../vendor/three.module.min.js";
import { add, canvasMap, mesh, printed, softBox, standard } from "../kit/craft.js";
import { barrels } from "../kit/combination.js";
import { winder } from "../kit/crank.js";
import { makeCase } from "./case.js";
import { shadesOn } from "./daylight.js";

const sheetWidth = 630, sheetHeight = 840, firstLine = 166, lineHeight = 51;
const two = n => String(n).padStart(2,"0");

export function loanAt(uv) {
  if (!uv || uv.x < .034 || uv.x > .966) return -1;
  const row = Math.floor(((1-uv.y)*sheetHeight-firstLine)/lineHeight);
  return row >= 0 && row < 11 ? row : -1;
}

// Four digits that met a wet glove: the ink has run and lifted. There is
// nothing underneath to make out.
function smear(ctx, x, y) {
  ctx.save();
  for (let i=0; i<9; i++) {
    const at = x + i*6.4 + 4*Math.sin(i*2.3), tall = 7 + 3*Math.sin(i*1.7+1);
    const run = ctx.createRadialGradient(at,y,1,at,y,15);
    run.addColorStop(0,"#25375757");
    run.addColorStop(1,"#25375700");
    ctx.fillStyle = run;
    ctx.beginPath();
    ctx.ellipse(at,y+Math.sin(i*1.3)*2,13,tall,.2*Math.sin(i),0,Math.PI*2);
    ctx.fill();
  }
  const ring = ctx.createRadialGradient(x+27,y,20,x+27,y,39);
  ring.addColorStop(0,"#8a9bb000");
  ring.addColorStop(.82,"#7287a22e");
  ring.addColorStop(1,"#8a9bb000");
  ctx.fillStyle = ring;
  ctx.beginPath();
  ctx.ellipse(x+27,y,41,19,.05,0,Math.PI*2);
  ctx.fill();
  ctx.restore();
}

function signOut(c, marks) {
  return canvasMap(sheetWidth,sheetHeight,(ctx,w,h) => {
    ctx.fillStyle = "#fffdf7";
    ctx.fillRect(0,0,w,h);
    const shade = ctx.createLinearGradient(0,0,0,63);
    shade.addColorStop(0,"#3020126b");
    shade.addColorStop(1,"#30201200");
    ctx.fillStyle = shade;
    ctx.fillRect(0,0,w,63);
    ctx.fillStyle = "#173555";
    ctx.font = "bold 37px system-ui";
    ctx.fillText("CHROMEBOOK CART  B",24,84,373);
    ctx.font = "bold 16px system-ui";
    ctx.fillText("SIGN OUT  /  SIGN IN",425,83,180);
    ctx.fillStyle = "#a63b32";
    ctx.fillRect(24,101,582,5);
    ctx.fillStyle = "#183559";
    ctx.fillRect(24,124,582,42);
    const xs = [34,220,270,334,498];
    ctx.fillStyle = "#fff";
    ctx.font = "bold 18px system-ui";
    ["NAME","PD","SLOT","ASSET TAG","BACK"].forEach((s,i) => ctx.fillText(s,xs[i],151));
    for (const row of c.rows) {
      const y = firstLine + row.k*lineHeight;
      ctx.fillStyle = row.k%2 ? "#f0f3f2" : "#fffdf7";
      ctx.fillRect(24,y,582,lineHeight);
      ctx.fillStyle = "#b1bbc4";
      ctx.fillRect(24,y+lineHeight-1,582,1);
      for (const x of xs.slice(1)) ctx.fillRect(x-9,y,1,lineHeight);
      ctx.fillStyle = "#253757";
      ctx.font = "italic 21px Georgia, serif";
      [row.name,row.period,two(row.slot)].forEach((s,i) => ctx.fillText(s,xs[i],y+32,i===0 ? 170 : 40));
      ctx.font = "bold 21px monospace";
      ctx.fillText(row.smudged ? row.tag.slice(0,6) : row.tag,xs[3],y+32,145);
      if (row.smudged) smear(ctx,xs[3]+79,y+25);
      if (row.note) {
        ctx.font = "italic 16px Georgia, serif";
        ctx.fillText("returned",xs[4],y+20);
        ctx.fillText(row.note.slice(9),xs[4],y+39);
      } else if (row.back) {
        ctx.font = "25px system-ui";
        ctx.fillText("✓",xs[4]+22,y+32);
      }
      if (marks.includes(row.k)) {
        ctx.strokeStyle = "#b6332c";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.ellipse(w/2,y+26,301,26,.006,0,6.23);
        ctx.stroke();
      }
    }
    ctx.fillStyle = "#2d4660";
    ctx.font = "bold 17px system-ui";
    ctx.fillText("Every Chromebook has its own numbered slot. Put it back there and plug it in.",27,768,582);
    ctx.font = "16px system-ui";
    ctx.fillText("MEDIA CENTER   /   LOANS",27,809);
    ctx.fillText("01  –  30",518,809);
  },2);
}

export function order() {
  return canvasMap(450,320,(ctx,w,h) => {
    ctx.fillStyle = "#fffdf3";
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle = "#1b4460";
    ctx.fillRect(0,0,w,62);
    ctx.fillStyle = "#fefef8";
    ctx.font = "bold 22px system-ui";
    ctx.fillText("DISTRICT TECHNOLOGY",88,43);
    ctx.fillStyle = "#133e59";
    ctx.font = "bold 30px system-ui";
    ctx.fillText("WORK ORDER   #26-4471",20,106);
    ctx.font = "19px system-ui";
    ctx.fillText("Media Center",20,141);
    ctx.fillRect(20,155,410,2);
    ctx.font = "italic 24px Georgia, serif";
    ctx.fillText("Test generator circuit. Plugged",20,186);
    ctx.fillText("old box back in to try the outlet.",20,219);
    ctx.fillStyle = "#a43d29";
    ctx.fillText("7:55    Left it on    G. Dale",20,266);
    const shade = ctx.createLinearGradient(0,125,0,200);
    shade.addColorStop(0,"#211c1400");
    shade.addColorStop(.49,"#211c1433");
    shade.addColorStop(.5,"#fff8");
    shade.addColorStop(1,"#fff0");
    ctx.fillStyle = shade;
    ctx.fillRect(0,125,w,75);
  },2);
}

function tag() {
  return canvasMap(560,288,(ctx,w,h) => {
    ctx.fillStyle = "#f4dc9b";
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle = "#7b6750";
    ctx.beginPath();
    ctx.arc(280,24,16,0,Math.PI*2);
    ctx.fill();
    ctx.fillStyle = "#34332d";
    ctx.beginPath();
    ctx.arc(280,24,8,0,Math.PI*2);
    ctx.fill();
    ctx.fillStyle = "#203865";
    ctx.font = "italic 38px Georgia, serif";
    ctx.textAlign = "center";
    ["Combo = slots still signed out","this period. Smallest first,","two digits each.","— Ms. V"].forEach((s,i) => ctx.fillText(s,280,94+i*53,w-32));
  },2);
}

function numberStrip(start) {
  return canvasMap(1350,42,(ctx,w,h) => {
    ctx.fillStyle = "#eae9df";
    ctx.fillRect(0,0,w,h);
    ctx.textAlign = "center";
    ctx.font = "bold 32px monospace";
    ctx.fillStyle = "#192e47";
    for (let i=0; i<15; i++) {
      if (i) ctx.fillRect(90*i,0,2,h);
      ctx.fillText(two(start+i),i*90+45,32);
    }
  },1);
}

function place(parent, obj, name,x,y,z) {
  obj.name = name;
  return add(parent,obj,x,y,z);
}
const label = (w,h,map) => mesh(new T.PlaneGeometry(w,h),printed(map));
function mount(parent,x,y,z) {
  const group = add(parent,new T.Group(),x,y,z);
  group.rotation.y = -Math.PI/2;
  return group;
}

// What hangs on the shut doors shades the steel behind it (circulation.py
// chromebook_cart). The handles' and hasps' share swings with each door; the
// lock's and its tag's goes when the lock does.
function hang(scene, parts, pivots) {
  const face = (off) => {
    const doors = mount(scene,4.64,0,-5.48), plane = add(doors,new T.Group(),0,0,off);
    plane.rotation.x = Math.PI/2;
    doors.updateMatrixWorld(true);
    return plane;
  };
  for (const [side, hinge] of [[-1,pivots.cartL],[1,pivots.cartR]]) {
    const was = hinge.rotation.y, plane = face(.3098);
    hinge.rotation.y = -1.9*side;
    hinge.updateMatrixWorld(true);
    shadesOn(plane,[
      [side*.099,.612,.010,.076,.010,.045],
      [side*.034,.704,.025,.027,.007,.022],
    ],[Math.min(0,side*.47),.2,Math.max(0,side*.47),1],.85);
    hinge.attach(plane);
    hinge.rotation.y = was;
  }
  const plane = face(.3124);
  shadesOn(plane,[
    [0,.608,.050,.044,.012,.12],
    [.002,.519,.054,.027,.004,.10],
  ],[-.4,.3,.4,.8],.8);
  parts["cart-lock"].attach(plane);
}

export function loanCart(scene, parts, pivots) {
  const lock = mount(parts["cart-lock"],4.282,.62,-5.48);
  const turn = barrels(lock,"cart-lock");
  const string = new T.CatmullRomCurve3([
    [.03,-.038,0],[.03,-.056,.01],[0,-.066,.018],[-.004,-.061,.022],[.008,-.053,.019],[.03,-.038,.016],
  ].map(v => new T.Vector3(...v)));
  place(lock,mesh(new T.TubeGeometry(string,16,.0008,6),standard("#8b7650")),"cart-lock",0,0,0);
  const paper = place(lock,label(.116,.0595,tag()),"cart-lock",.002,-.09,.019);
  paper.rotation.z = .06;
  hang(scene,parts,pivots);
  const tray = mount(parts.chromebooks,4.64,0,-5.48);
  const strips = [1,16].map((n,i) => place(tray,label(.9,.028,numberStrip(n)),"chromebooks",0,.64-i*.42,.2753));
  const devices = Array.from({length:30},(_,i) => {
    const device = parts["cart-device-"+(i+1)];
    device.traverse(obj => { if (obj.isMesh) obj.name = "chromebooks"; });
    return device;
  });
  // Ms. Varga keeps the print lab's crank on a hook over the top rail.
  const rail = place(tray,mesh(softBox(.32,.017,.015,.003),standard("#787e86",.66,.4)),"chromebooks",.04,1.048,.229);
  const steel = standard("#c9ccd1",.25,.9);
  const hung = add(tray,new T.Group(),.075,1.0565,.229);
  hung.rotation.z = .05;
  const hook = new T.CatmullRomCurve3([
    [0,-.024,-.0125],[0,-.004,-.0125],[0,.0035,0],[0,-.004,.0125],[0,-.03,.0125],[0,-.047,.021],[0,-.041,.034],
  ].map(v => new T.Vector3(...v)));
  place(hung,mesh(new T.TubeGeometry(hook,30,.0016,8),steel),"lab-crank",0,0,0);
  const crank = add(hung,winder("lab-crank"),0,-.0685,.0085);
  crank.rotation.z = -.07;
  // Its tag, on a loop of string.
  const loop = new T.CatmullRomCurve3([
    [-.012,-.069,.03],[-.03,-.085,.034],[-.044,-.099,.035],[-.03,-.094,.036],[-.012,-.071,.037],
  ].map(v => new T.Vector3(...v)));
  place(hung,mesh(new T.TubeGeometry(loop,18,.0007,6),standard("#8b7650")),"lab-crank",0,0,0);
  const note = place(hung,label(.074,.045,canvasMap(296,180,(ctx,w,h) => {
    ctx.fillStyle = "#f4dc9b";
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle = "#203865";
    ctx.textAlign = "center";
    ctx.font = "bold 30px system-ui";
    ctx.fillText("AV  ·  PRINT LAB",w/2,52,w-24);
    ctx.font = "italic 34px Georgia, serif";
    ctx.fillText("Ask first!  — V.",w/2,122,w-24);
  },2)),"lab-crank",-.053,-.121,.036);
  note.rotation.z = .11;
  const paperBoard = mount(scene,4.6801,1.0906,-5.6585);
  paperBoard.rotation.y += .15;
  const page = place(paperBoard,label(.21,.28,null),"clipboard",0,0,0);
  page.rotation.x = -Math.PI/2;
  let key, layout;
  return (s,pose) => {
    if (!layout || s.seed !== layout.seed) layout = makeCase(s.seed);
    const selected = s.loans || [];
    const next = s.seed + "/" + selected;
    if (next !== key) {
      page.material.map?.dispose();
      page.material.map = signOut(layout,selected);
      page.material.needsUpdate = true;
      key = next;
    }
    turn(pose.dials);
    const opening = pose.cart > .001;
    devices.forEach((model,i) => model.visible = opening && !layout.out.includes(i+1));
    strips.forEach(strip => strip.visible = opening);
    rail.visible = opening;
    hung.visible = opening && !s.proof?.handle;
  };
}
