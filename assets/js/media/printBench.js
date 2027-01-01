// Live artwork for the print lab. The punched card, letterpress strip,
// cutting stops and travelling guides all use the case's real marks.
import * as T from "../../vendor/three.module.min.js";
import { canvasMap, softBox, standard, contact, seeded, paperTooth } from "../kit/craft.js";
import { cardKey, signs, windowWords } from "./postcard.js";
import { shadesOn } from "./daylight.js";

export function drawWindow(ctx, seed, variant, position) {
  const { holes } = cardKey(seed);
  const shifted = [0,1,2,3].map(i => windowWords(seed,variant,i));
  ctx.save();
  ctx.fillStyle = "#fff4ca";
  ctx.fillRect(0,0,360,360);
  ctx.fillStyle = "#543d39";
  ctx.textAlign = "center";
  ctx.font = "bold 10px monospace";
  ctx.fillText("06     /     FOUR  MESSAGES     /     SPRING",180,22);
  ctx.fillText("●   ●   ●   ●",180,344);
  if (position != null) {
    ctx.fillStyle = "#984431";
    ctx.fillRect(9,32,342,291);
    ctx.fillStyle = "#b06a47";
    ctx.fillRect(13,35,335,2);
  }
  ctx.font = "bold 13px monospace";
  for (let i=0; i<7; i++) for (let j=0; j<4; j++) {
    const x = 57 + j*82, y = 57 + i*40;
    if (position != null) {
      if (j !== holes[i]) continue;
      ctx.fillStyle = "#74352b";
      ctx.fillRect(x-41,y-17,81,31);
      ctx.fillStyle = "#fff8e4";
      ctx.fillRect(x-40,y-15,80,29);
    }
    ctx.fillStyle = "#443542";
    ctx.fillText(shifted[(j+(position ?? 0)-holes[i]+4)%4][i],x,y+4);
  }
  ctx.restore();
}

function drawStock(ctx, seed, edge) {
  const { holes } = cardKey(seed);
  ctx.fillStyle = "#c06b44";
  ctx.fillRect(0,0,408,278);
  ctx.fillStyle = "#fbe8bf";
  ctx.fillRect(151,0,257,278);
  ctx.font = "bold 12px monospace";
  ctx.textAlign = "center";
  ctx.fillText("K    /    WINDOW CARD",75,27);
  ctx.strokeStyle = "#ffe296";
  ctx.setLineDash([3,2]);
  holes.forEach((col,i) => ctx.strokeRect(9+col*34,45+i*30,30,21));
  ctx.setLineDash([]);
  for (let i=0;i<5;i++) {
    const x = 207 + i*42;
    ctx.fillStyle = ctx.strokeStyle = "#51364b";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x,39);
    ctx.lineTo(x,242);
    ctx.stroke();
    ctx.font = "22px sans-serif";
    ctx.fillText(signs[i],x,30);
    ctx.fillText(signs[i],x,266);
  }
  ctx.translate(178,139);
  ctx.rotate(-Math.PI/2);
  ctx.font = "bold 15px monospace";
  ctx.fillText(edge === 1 ? "02    /    BELL" : "01    /    HAT",0,0);
}

// The same two sheets travel with each steel drawer. Draw just the ones
// that can be seen, at print resolution, as they clear the cabinet lip.
function project(ctx,n,proof) {
  const ink = ["#29374a","#bd4e42","#225f64","#c36e28"];
  const r = seeded(n*327+(proof?12:39));
  const dark = ink[0], w = 430, h = 468;
  ctx.fillStyle = proof ? "#e9e0c7" : "#f3eee0";
  ctx.fillRect(0,0,w,h);
  ctx.fillStyle = ctx.strokeStyle = dark;
  ctx.font = "bold 14px monospace";
  ctx.fillText("MEDIA    /    0"+n+"           "+(proof?"PRESS  PROOF":"ARTWORK"),24,37);
  ctx.translate(15,50);
  ctx.lineWidth = 1.5;
  if (n === 1) {
    // Two layers of charcoal, and the water tower on stilts.
    for (let i=0;i<40;i++){
      const x=i*10, y=253-114*r();
      ctx.fillStyle = i%2 ? "#434854" : "#858278";
      ctx.fillRect(x,y,12,301-y);
      if (i%3 === 0) ctx.fillRect(x+5,y-18,4,19);
    }
    ctx.fillStyle=dark;
    for (const x of [287,323]) ctx.fillRect(x,122,5,138);
    ctx.fillRect(280,92,55,54);
    ctx.fill(new Path2D("M272 92L307 62L342 92Z"));
    ctx.font = "italic 27px Georgia";
    ctx.fillText("The long way home",45,352);
  } else if (n === 2) {
    for (let i=0;i<4;i++) {
      const y=16+i*93;
      ctx.fillStyle = proof ? "#d1ded9" : "#ebc184";
      ctx.fillRect(7,y,386,85);
      ctx.strokeRect(12,y+5,376,75);
      ctx.font = "bold 25px Georgia";
      ctx.fillStyle = dark;
      ctx.fillText("Spring concert",24,y+39);
      ctx.font="bold 15px monospace";
      ctx.fillText("ADMIT TWO   /   7 pm",24,y+64);
      ctx.setLineDash([4,4]);
      ctx.strokeRect(282,y+5,1,75);
      ctx.fillText("Nº 0"+(372+i),304,y+49);
    }
  } else if (n === 3) {
    for (let i=0;i<4;i++) {
      const x=102+i%2*196, y=72+Math.floor(i/2)*191;
      ctx.strokeRect(x-90,y-58,180,173);
      ctx.strokeRect(x-86,y-54,172,165);
      ctx.fillStyle=ink[2];
      ctx.beginPath();
      ctx.ellipse(x,y,43,41,0,0,7);
      ctx.fill();
      for(const s of [-1,1]){
        ctx.fillStyle="#f6e2ae";
        ctx.beginPath();
        ctx.arc(x+s*17,y-6,16,0,7);
        ctx.fill();
        ctx.fillStyle=dark;
        ctx.beginPath();
        ctx.arc(x+s*17,y-5,6,0,Math.PI*(i===3?1:2));
        i===3 ? ctx.stroke() : ctx.fill();
      }
      ctx.fillStyle=dark;
      ctx.font="italic 17px Georgia";
      ctx.fillText("This book belongs to",x-73,y+70);
      ctx.fillRect(x-73,y+91,146,1);
    }
  } else if (n === 4) {
    ctx.fillStyle="#accbcc";
    ctx.fill(new Path2D("M0 302Q120 195 189 233T400 87V173Q311 327 184 274T0 376Z"));
    for (let i=0;i<4;i++) {
      ctx.lineWidth=6;
      ctx.strokeStyle=ink[i];
      ctx.beginPath();
      for (let j=0;j<5;j++) {
        const x=14+92*j,y=52+84*i+(r()-.5)*110;
        ctx.lineTo(x,y);
        ctx.fillStyle=ink[i];
        ctx.fillRect(x-9,y-9,18,18);
      }
      ctx.stroke();
    }
    ctx.fillStyle=dark;
    ctx.font="bold 31px sans-serif";
    ctx.fillText("☠",228,308);
  } else if (n === 5) {
    ctx.lineWidth=6;
    ctx.strokeStyle="#285885";
    ctx.stroke(new Path2D("M35 199L371 43L232 361L172 271L111 329L126 239Z M126 239L371 43L172 271"));
    ctx.fillStyle="#315b99";
    ctx.fill(new Path2D("M35 199L125 157L92 226Z M232 361L206 322L263 292Z"));
  } else if (n === 6) {
    for (let i=0;i<13;i++){
      const x=i*30;
      const sky = ctx.createLinearGradient(0,34,0,367);
      sky.addColorStop(0,"hsl("+(202+r()*76)+" 32% 32%)");
      sky.addColorStop(.73,"hsl("+(8+r()*23)+" 79% 67%)");
      sky.addColorStop(.93,"#f3ce8e");
      sky.addColorStop(.94,"#34465a");
      ctx.fillStyle=sky;
      ctx.fillRect(x+7,34,27,333);
    }
  } else {
    ctx.fillStyle="#252f4c";
    ctx.fillRect(10,12,380,374);
    for(let i=0;i<7;i++){
      ctx.strokeStyle=i%2 ? "#ea9456" : "#a7d9da";
      ctx.beginPath();
      ctx.lineWidth=10;
      ctx.arc(200,160,16+i*18,0,7);
      ctx.stroke();
    }
    ctx.fillStyle="#fff6d5";
    ctx.font="bold 36px Georgia";
    ctx.fillText(proof ? "A reel good time" : "Sound advice",43,348,316);
  }
}

function filePrints(parts) {
  const art = [0,1].map(i => {
    const map = canvasMap(430,468,()=>{},1.5);
    const plane = new T.Mesh(new T.PlaneGeometry(.43,.468), new T.MeshStandardMaterial({map,roughness:.84}));
    plane.material.color.setScalar(.70);
    plane.rotation.x=-Math.PI/2;
    plane.position.set(-6.56+(i?1:-1)*.2325,0,2.57);
    return plane;
  });
  let last;
  return (s,pose) => {
    const n = s.proof.file || pose.files.findIndex(v=>v>0)+1;
    if (!n) {
      for(const page of art) page.visible=false;
      last=null;
      return;
    }
    const copy = s.proof.registered && n===cardKey(s.seed).drawer;
    const key = [s.seed,n,copy,s.proof.stock].join("/");
    if (key===last) return;
    last=key;
    art.forEach((page,i) => {
      const name="lab-file-"+n;
      parts[name].add(page);
      page.name = copy && !i && !s.proof.stock ? "practice-copy" : name;
      page.position.y=.14+.74*(7-n)/7+.0326;
      page.visible=true;
      const map=page.material.map, ctx=map.image.getContext("2d");
      ctx.save();
      project(ctx,n,i);
      ctx.restore();
      if(copy && !i) {
        ctx.save();
        ctx.translate(11,185);
        ctx.shadowColor="#44260c77";
        ctx.shadowBlur=7;
        ctx.fillRect(0,0,408,278);
        ctx.shadowBlur=0;
        drawStock(ctx,s.seed,0);
        ctx.restore();
      }
      paperTooth(ctx,430,468,n,.038);
      // The drawer above shades the back of the sheet, and the drawer's own
      // front the near edge.
      for (const [from,to,dark] of [[0,190,.46],[468,436,.20]]) {
        const shade=ctx.createLinearGradient(0,from,0,to);
        shade.addColorStop(0,`rgba(22,20,16,${dark})`);
        shade.addColorStop(.4,`rgba(22,20,16,${dark*.42})`);
        shade.addColorStop(1,"rgba(22,20,16,0)");
        ctx.fillStyle=shade;
        ctx.fillRect(0,0,430,468);
      }
      map.needsUpdate=true;
    });
  };
}

// The two cheeks of the guide slide along the engraved rule. The paper
// moves with them so the selected mark is physically under the blade.
export function printBench(scene,parts) {
  const updateFile=filePrints(parts);
  const map = canvasMap(408,278,()=>{},2);
  const stock = new T.Mesh(new T.PlaneGeometry(.408,.278), new T.MeshStandardMaterial({map,roughness:.83}));
  // The live lamps are set for things that stand up. Card lying flat under
  // them came out whiter than white.
  stock.material.color.setScalar(.72);
  stock.name = "lab-trimmer";
  stock.rotation.x = -Math.PI/2;
  const guide = new T.Group();
  const stop = standard(0x242931,.15,.48);
  const brass = standard(0xb79a51,.62,.27);
  for (const [w,h,d,y,z,m] of [[.01,.017,.31,.949,2.41,stop],[.035,.018,.02,.954,2.56,brass],[.035,.014,.02,.954,2.26,brass]]) {
    const part = new T.Mesh(softBox(w,h,d,.002),m);
    part.name = "lab-trimmer";
    part.position.set(0,y,z);
    guide.add(part);
  }
  const shade = contact(scene,.425,.294);
  // Where the card runs on past the blade, over the cabinet's top.
  const over = new T.Group();
  shadesOn(over,[[0,0,.0825,.139,.002,.036]],[-.2,-.3,.2,.3]);
  // And under the raised blade.
  const under = contact(scene,.13,.40);
  under.position.set(-6.222,.9424,2.41);
  scene.add(stock,guide,over);
  let last;
  return (s, pose) => {
    const p = s.proof;
    updateFile(s,pose);
    stock.visible = shade.visible = over.visible = under.visible = !!p?.stock && p.cuts < 2;
    const key = s.seed + "/" + p.cuts;
    if (stock.visible && key !== last) {
      const ctx = map.image.getContext("2d");
      ctx.save();
      drawStock(ctx,s.seed,p.cuts);
      ctx.restore();
      map.needsUpdate = true;
      last = key;
    }
    guide.position.x = -6.257 - .207 - pose.guide*.042 - .005;
    stock.position.set(guide.position.x+.209,.941,2.41);
    shade.position.set(stock.position.x,.939,stock.position.z);
    over.position.set(guide.position.x+.3305,.9052,2.412);
  };
}
