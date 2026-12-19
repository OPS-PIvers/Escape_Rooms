// Live artwork for the print lab. The punched card, letterpress strip,
// cutting stops and travelling guides all use the case's real marks.
import * as T from "../../vendor/three.module.min.js";
import { canvasMap, softBox, standard, contact } from "../kit/craft.js";
import { cardKey, signs, windowWords } from "./postcard.js";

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

// The two cheeks of the guide slide along the engraved rule. The paper
// moves with them so the selected mark is physically under the blade.
export function printBench(scene) {
  const map = canvasMap(408,278,()=>{},2);
  const stock = new T.Mesh(new T.PlaneGeometry(.408,.278), new T.MeshStandardMaterial({map,roughness:.83}));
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
  scene.add(stock,guide);
  let last;
  return (s, pose) => {
    const p = s.proof;
    stock.visible = shade.visible = !!p?.stock && p.cuts < 2;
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
  };
}
