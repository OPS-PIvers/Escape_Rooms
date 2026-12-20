// The game and scorebook fit on the shared kit's oak chest. The sixteen
// printed spines wrap the curved backs of the kit's bound reference set.
import * as T from "../../vendor/three.module.min.js";
import { canvasMap, printed, speckle, add } from "../kit/craft.js";
import { makeCase } from "./case.js";
import { game436, socket } from "./draw.js";
import { READING, RANGE } from "./walk.js";

const jackets = [
  "7e2228", "1f3a66", "2c5536", "c39a3a", "ddd6c4", "1c1c20",
  "5a3552", "b5532c", "37718f", "8a7a5c", "4d3626", "5d6670",
];
function spine(index, call, title) {
  const colour = (7*index+1)%12;
  const light = [3,4].includes(colour);
  const ink = light ? "#261c17" : "#fff5dc";
  const foil = light ? "#643123" : "#e7c47d";
  const [number,code] = call.split(" ");
  return canvasMap(110,560,(ctx,w,h) => {
    ctx.fillStyle = "#" + jackets[colour];
    ctx.fillRect(0,0,w,h);
    // Cloth grain and the shadows in the grooves beside the boards.
    speckle(ctx,w,h,28000,["#0001","#fff1"],.9,127+index);
    const glint = ctx.createLinearGradient(0,0,w,0);
    glint.addColorStop(0,"#0008");
    glint.addColorStop(.16,"#0001");
    glint.addColorStop(.58,"#ffffff0c");
    glint.addColorStop(.93,"#0002");
    glint.addColorStop(1,"#0006");
    ctx.fillStyle = glint;
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle = foil;
    for (const y of [10,16,65,411,538,544]) ctx.fillRect(9,y,w-18,2);
    ctx.textAlign = "center";
    ctx.font = "bold 22px Georgia,serif";
    ctx.fillText(code,w/2,48);
    ctx.save();
    ctx.translate(w/2,238);
    ctx.rotate(Math.PI/2);
    const [head,sub] = title.split(": ");
    ctx.fillStyle = ink;
    ctx.font = index%3 ? "bold 26px Georgia,serif" : "bold 25px sans-serif";
    ctx.fillText(head,0,sub ? -4 : 9,320);
    if (sub) {
      ctx.font = "italic 18px Georgia,serif";
      ctx.fillText(sub,0,22,317);
    }
    ctx.restore();
    ctx.fillStyle = "#18171573";
    ctx.fillRect(3,438,w-6,78);
    ctx.fillStyle = "#fffdf0";
    ctx.fillRect(4,435,w-8,77);
    ctx.fillStyle = "#16171b";
    ctx.font = "bold 22px monospace";
    ctx.fillText(number,w/2,466,90);
    ctx.fillText(code,w/2,495);
  },1.5);
}

export function bindShelf(parts) {
  // Call numbers and the order of the reference shelf are constant.
  // Only the volume containing the letter changes with the case.
  makeCase(0).books.forEach(([call,title],i) => {
    const name = "history-"+i, volume = parts[name];
    const bounds = new T.Box3().setFromObject(volume);
    const size = bounds.getSize(new T.Vector3()), pos = bounds.getCenter(new T.Vector3());
    const geo = new T.PlaneGeometry(size.z*.967,size.y-.0035,18,1);
    const v = geo.attributes.position;
    for (let p = 0; p < v.count; p++) {
      const t = v.getX(p)*2/size.z;
      // Match the slightly flattened barrel of the binding and bring the
      // paper round onto the boards just before the gutter.
      v.setZ(p,Math.max(-.0018,.006*(Math.sqrt(1-t*t)-1)));
    }
    geo.computeVertexNormals();
    const strip = new T.Mesh(geo,printed(spine(i,call,title),.51));
    strip.name = name;
    strip.rotation.y = Math.PI/2;
    add(volume,strip,bounds.max.x+.0005,pos.y,pos.z);
    // A narrow contact strip underneath each book grounds the labels
    // on the white enamel shelf, even after another book is removed.
    const shade = new T.Mesh(new T.PlaneGeometry(size.z,.176),
      new T.MeshBasicMaterial({ color:0x271b12,transparent:true,opacity:.19,depthWrite:false }));
    shade.rotation.x = -Math.PI/2;
    add(volume,shade,-RANGE.fixed-.188,bounds.min.y+.00045,pos.z);
  });
}

// Pencil strokes on varnished maple. Render once per seed. Units are mm.
function pencil(ctx,x,y,mark,i) {
  const tilt = .08 * Math.cos(i*73);
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(tilt);
  ctx.strokeStyle = mark === "O" ? "#254677" : "#922d29";
  ctx.lineCap = "round";
  ctx.lineWidth = 5;
  ctx.beginPath();
  if (mark === "O") ctx.ellipse(0,0,16,20,tilt,.2,6.83);
  else {
    ctx.moveTo(-14,-17);
    ctx.quadraticCurveTo(-2,-2,15,18);
    ctx.moveTo(14,-17);
    ctx.quadraticCurveTo(-2,-1,-14,17);
  }
  ctx.stroke();
  ctx.translate(1,-1.8);
  ctx.globalAlpha *= .5;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawTable(ctx,grid) {
  ctx.save();
  ctx.clearRect(0,0,600,600);
  ctx.translate(300,300);
  ctx.strokeStyle = "#483526c9";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  for (let i=0;i<4;i++) {
    const x = i%2 ? 54 : -54;
    ctx.beginPath();
    ctx.moveTo(x-1,-163+i*2);
    ctx.bezierCurveTo(x+1,-38,x-4,102,x+1,160+i*2);
    ctx.stroke();
    if (i===1 || i===3) ctx.rotate(Math.PI/2);
  }
  ctx.rotate(Math.PI);
  [...grid].forEach((m,i) => {
    const {x,z} = socket(i);
    if (m!==".") pencil(ctx,x*1000,z*1000,m,i);
  });
  ctx.fillStyle = "#39291f";
  ctx.textAlign = "center";
  ctx.font = "bold 14px monospace";
  ctx.fillText("L U N C H    L E A G U E",0,-244);
  ctx.font = "italic 23px Georgia,serif";
  ctx.fillText("Kay  ×     /     Jess  ○",0,-207);
  ctx.font = "bold 20px monospace";
  ctx.fillText("436",0,238);
  ctx.strokeStyle = "#493226a8";
  ctx.strokeRect(-37,210,74,40);
  ctx.font = "14px monospace";
  ctx.fillText("DRAWS",226,-101);
  ctx.lineWidth = 2;
  for (let n=0;n<5;n++) for (let t=0;t<5;t++) {
    const x = 210+11*t, y = -84+n*31;
    ctx.beginPath();
    ctx.moveTo(t===4 ? 206 : x,y+(t===4?18:0));
    ctx.lineTo(t===4 ? 248 : x+Math.sin(t*n)*3,y+(t===4?0:19));
    ctx.stroke();
  }
  ctx.restore();
}

function scorecard(ctx,grid,move) {
  ctx.fillStyle = "#fff7dc";
  ctx.fillRect(0,0,178,172);
  speckle(ctx,178,172,2100,["#6233000e","#cca64612"],.5,506);
  ctx.textAlign = "center";
  ctx.fillStyle = "#75291d";
  ctx.font = "bold 8px monospace";
  ctx.fillText("K  /  YOUR TURN   ·   436",89,17);
  ctx.save();
  ctx.translate(89,78);
  ctx.scale(.278,.278);
  ctx.strokeStyle = "#554c49";
  ctx.lineWidth = 2;
  for (let i=0;i<4;i++) {
    ctx.beginPath();
    ctx.moveTo(54,-164);
    ctx.lineTo(54,164);
    ctx.stroke();
    ctx.rotate(Math.PI/2);
  }
  [...grid].forEach((m,i) => {
    const {x,z} = socket(i);
    if (i===move || m!==".") pencil(ctx,x*1000,z*1000,i===move ? "X" : m,i);
  });
  ctx.restore();
  ctx.fillStyle = "#1c4876";
  ctx.font = "italic 10px Georgia,serif";
  ctx.fillText("Send me the next move.",89,141);
  ctx.fillText("Nothing else.   — J",89,155);
}

// The pencil tally is pinned to the back of the moving lid. Only games
// finished before the friends' last lunch have a tick in both columns.
function tally(ctx,w,h) {
  ctx.fillStyle = "#ecdfb6";
  ctx.fillRect(0,0,w,h);
  ctx.fillStyle = "#f9f4df";
  ctx.fillRect(4,4,w-8,h-8);
  speckle(ctx,w,h,3600,["#7b5b2021","#e0a95226"],.63,431);
  ctx.strokeStyle = "#885138";
  ctx.strokeRect(9,9,w-18,h-18);
  ctx.fillStyle = "#923430";
  ctx.textAlign = "center";
  ctx.font = "bold 16px Georgia,serif";
  ctx.fillText("L U N C H   L E A G U E",w/2,37);
  const cols = [58,156,244];
  ctx.fillStyle = "#514333";
  ctx.font = "bold 11px monospace";
  ["GAME","KAY  ×","JESS  O"].forEach((s,i) => ctx.fillText(s,cols[i],59));
  for (let n=0;n<6;n++) {
    const y = 78 + n*20;
    ctx.strokeStyle = "#92674473";
    ctx.beginPath();
    ctx.moveTo(22,y+5);
    ctx.lineTo(w-22,y+5);
    ctx.stroke();
    ctx.fillStyle = "#392b1d";
    ctx.fillText(String(431+n),cols[0],y);
    if (n===5) continue;
    for (const x of cols.slice(1)) {
      ctx.strokeStyle = x===cols[1] ? "#843128" : "#1c416a";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x-7,y-5);
      ctx.lineTo(x-2,y+1);
      ctx.lineTo(x+5+Math.cos(x*n)*2,y-10);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
  }
  ctx.font = "italic 13px Georgia,serif";
  ctx.fillText("If the bell goes, leave it set up for tomorrow.",w/2,206);
}

export function lunchTable(parts,pivots) {
  const game = pivots.game;
  const make = (w,h,map,part,alpha) => {
    const m = new T.Mesh(new T.PlaneGeometry(w,h),printed(map,.85,{ transparent:alpha, depthWrite:!alpha }));
    m.rotation.x = -Math.PI/2;
    m.name = part;
    return m;
  };
  const boardInk = canvasMap(600,600,()=>{},2);
  const ink = make(.6,.6,boardInk,"game-chest",true);
  add(game,ink,0,.02135,.301);
  const league = make(.303,.229,canvasMap(300,227,tally,3),"game-chest",false);
  league.rotation.x = Math.PI/2;
  add(game,league,0,-.0087,.326);
  // The magnet hangs from its clasp, first on a book on the display,
  // then on the table. Its local frame follows the lid as the catch lifts.
  const key = parts["game-key"], pin = new T.Group();
  const cx = 2.91278, cy = 1.030, cz = 2.20361;
  add(game,pin,cx-READING.x,cy-.416,cz-READING.z+.301);
  pin.attach(key);
  const pad = parts["game-pad"], group = new T.Group();
  group.rotation.y = -.053;
  add(pad,group,READING.x-.112,.3616,READING.z+.010);
  const record = canvasMap(180,209,ctx => {
    ctx.textAlign = "center";
    ctx.fillStyle = "#253f78";
    ctx.font = "italic 11px Georgia,serif";
    ctx.fillText("Jess  &  Kay / Lunch league",90,14);
    ctx.fillText("435 games. 435 draws.",90,28);
    ctx.translate(92,124);
    ctx.rotate(.066);
    ctx.fillStyle = "#b48d6128";
    ctx.fillRect(-83,-78,166,159);
  },4);
  add(group,make(.18,.209,record,"game-pad",true),-.012,0,.017);
  const paper = canvasMap(178,172,()=>{},4);
  const slip = make(.166,.160,paper,"game-pad",false);
  const shadow = new T.Mesh(new T.PlaneGeometry(.17,.164),
    new T.MeshBasicMaterial({color:0x180f00,opacity:.23,transparent:true,depthWrite:false}));
  shadow.rotation.x = -Math.PI/2;
  const card = new T.Group();
  card.rotation.y = .067;
  add(group,card,-.011,.00045,.036);
  add(card,shadow,.002,0,.002);
  add(card,slip,0,.00045,0);
  let stamp = "";
  return (s,pose) => {
    if (stamp !== s.seed+"/"+s.gameMove) {
      stamp = s.seed+"/"+s.gameMove;
      const grid = game436(s.seed);
      drawTable(boardInk.image.getContext("2d"),grid);
      scorecard(paper.image.getContext("2d"),grid,s.gameMove);
      boardInk.needsUpdate = paper.needsUpdate = true;
    }
    const have = s.items.includes("magnet");
    card.visible = !s.items.includes("challenge");
    key.visible = !have || pose.atTable || s.gameOpen;
    if (!have) {
      pin.position.set(cx-READING.x,cy-.416,cz-READING.z+.301);
      pin.rotation.y = 0;
    } else if (key.visible) {
      const p = s.gameOpen ? socket(s.gameMove) : pose.magnet || { x:-.222, z:.108 };
      pin.position.set(T.MathUtils.clamp(p.x,-.265,.265),pose.magnet ? .038 : .022,.301+T.MathUtils.clamp(p.z,-.26,.176));
      pin.rotation.y = Math.PI+.085;
    }
  };
}
