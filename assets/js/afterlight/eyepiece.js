import {codes} from "./case.js";

// Coordinates on the flint are in mm, with the V at the near end. Use
// one layout for the marks on the stage and for the virtual objective.
export function pits(c){
  return [...codes[c.batch]].flatMap((count,i)=>Array.from({length:+count},(_,j)=>[
    (i-1)*23-3,(j-(count-1)/2)*10.3
  ]));
}
const edge=[[-52,-22],[23,-22],[29,-16],[33,-19],[36,-14],[46,-13],[45,2],[51,13],
  [42,21],[-52,21],[-52,6],[-44,0],[-52,-6]];
const surfaces=new WeakMap();
const S=800;
const tau=2*Math.PI;
function canvas(){
  const layer=document.createElement("canvas");
  layer.width=layer.height=S;
  return layer.getContext("2d");
}
function radial(g,x,y,r,colours){
  const a=g.createRadialGradient(x,y,0,x,y,r);
  for(const [stop,colour] of colours)a.addColorStop(stop,colour);
  return a;
}
function disc(g,x,y,r,colour){
  g.fillStyle=colour;
  g.beginPath();g.arc(x,y,r,0,tau);g.fill();
}
function field(c){
  // A stationary micrograph. The grain belongs to this specimen, so the
  // same scratch stays in the same place after a refocus or a reload.
  let state=c.seed^0x1742;
  const rnd=()=>((state=Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
  const g=canvas();
  g.fillStyle=radial(g,352,366,498,[[0,"#ffffde"],[.42,"#e5f6d7"],[.72,"#bad9bb"],[.91,"#77a8a2"],[1,"#57939a"]]);
  g.fillRect(0,0,S,S);
  for(let i=0;i<1570;i++){
    const x=rnd()*S,y=rnd()*S,r=.4+12*rnd()**5;
    disc(g,x,y,r,rnd()>.49?"#2975880c":"#ffecae22");
    if(i%53===0){
      const radius=4+rnd()*10;
      disc(g,x,y,radius,radial(g,x,y,radius,[[0,"#fbffd900"],[.64,"#fff8bf18"],[.86,"#4287932b"],[1,"#55746e00"]]));
      disc(g,x+radius*.47,y-radius*.47,radius*.21,"#fffedda4");
    }
  }
  g.save();g.translate(400,400);
  g.rotate((c.inverted?Math.PI:0)-.115);
  const path=new Path2D();
  for(const [x,y] of edge)path.lineTo(x*6.04,-y*6.04);
  path.closePath();
  g.fillStyle="#69aaa75c";
  g.fill(path);
  g.lineJoin="round";
  for(const [width,dx,dy,colour] of [[19,1,5,"#30727c16"],[9,1,3,"#2065805c"],[7,-1,-2,"#c4793d5c"],[4,0,0,"#225363"],[2,1,-4,"#faffd8"]]){
    g.lineWidth=width;g.strokeStyle=colour;
    g.save();g.translate(dx,dy);g.stroke(path);g.restore();
  }
  g.save();g.clip(path);
  // Parallel polishing striae, tiny chips along the fresh break and a
  // branching hairline on the broken end, away from the counted pits.
  for(let i=0;i<1120;i++){
    const x=rnd()*704-360,y=rnd()*300-150;
    g.strokeStyle=i%3?"#ecfbe72f":"#3c6f821d";
    g.lineWidth=.3+rnd()*.8;
    const len=rnd()**5*118+2;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+len,y+len*(.19+.046*rnd()));g.stroke();
  }
  g.strokeStyle="#488387";
  g.lineWidth=1.9;
  for(const fracture of [[[34,-17],[24,-7],[27,-3],[14,2]],[[27,-3],[23,6],[26,9]],[[45,0],[41,10],[36,8]]]){
    g.beginPath();
    for(const [x,y] of fracture)g.lineTo(x*6.04,-y*6.04);
    g.stroke();g.save();g.translate(-1,-2);g.strokeStyle="#ffffcd";g.stroke();g.restore();
  }
  g.restore();
  for(const [x,y] of pits(c)){
    g.save();g.translate(x*6.04,-y*6.04);
    g.rotate(rnd()*.15+.115);
    // Annular fringe, dark bevel, offset light from the condenser and
    // minute flakes where the punch lifted the coating.
    const radius=23.4+rnd()*1.8;
    disc(g,0,0,radius,radial(g,0,0,radius,[
      [0,"#8aabb2"],[.38,"#5b8e9a"],[.59,"#35606e"],[.73,"#133948"],
      [.82,"#103547"],[.89,"#407383"],[.94,"#f8e1a2"],[1,"#45818957"]]));
    disc(g,3.1,3.1,14,radial(g,3,3,14,[[0,"#edfff083"],[1,"#4b807100"]]));
    for(const [width,colour] of [[6,"#c5eff08c"],[2.5,"#ffffd8"]]){
      g.strokeStyle=colour;g.lineWidth=width;g.beginPath();
      g.arc(0,0,17.5,3.38,4.93);g.stroke();
    }
    for(let i=0;i<32;i++){
      const a=rnd()*tau,r=17+rnd()*10;
      disc(g,r*Math.cos(a),r*Math.sin(a),rnd()**3*2+.2,i%3?"#18485893":"#f7fadd92");
    }
    g.restore();
  }
  g.restore();
  return g.canvas;
}

function optics(){
  const g=canvas();
  const metal=g.createLinearGradient(115,38,647,746);
  ["#101619","#babab0","#4b544d","#141d22","#777666","#e8dcbb","#20201e"].forEach((shade,i)=>metal.addColorStop(i/6,shade));
  disc(g,400,400,397,"#070b0c");
  disc(g,400,400,392,metal);
  disc(g,400,400,387,radial(g,400,400,387,[[.93,"#141715"],[.94,"#393f3d"],[.975,"#1a2024"],[1,"#050a0e"]]));
  g.globalCompositeOperation="destination-out";
  disc(g,400,400,359,"#000");
  g.globalCompositeOperation="source-over";
  disc(g,400,400,360,radial(g,400,400,360,[[0,"#f9ffcf00"],[.5,"#e0fff000"],[.79,"#0d476424"],[.94,"#083a519c"],[.993,"#082337ef"],[1,"#010908"]]));
  // The reticle is etched in the upper eyepiece and stays sharp while
  // the objective travels. The graduations must never be counted as pits.
  g.translate(400,400);
  for(let i=0;i<96;i++){
    g.rotate(tau/96);
    g.fillStyle="#162831";
    g.fillRect(-1,-347,2,i%8?12:28);
    g.fillStyle="#f2e5c838";g.fillRect(-.7,-378,1.4,7);
  }
  g.strokeStyle="#3e615fb0";g.lineWidth=2;
  for(const side of [-1,1]){
    g.beginPath();g.moveTo(0,side*320);g.lineTo(0,side*281);g.stroke();
    g.beginPath();g.moveTo(-9,side*281);g.lineTo(9,side*281);g.stroke();
  }
  g.fillStyle="#324749";g.textAlign="center";g.font="bold 24px monospace";g.fillText("40 ×",0,262);
  return g.canvas;
}
let reticle;
function specimen(c){
  if(!surfaces.has(c))surfaces.set(c,{source:field(c),blur:canvas()});
  return surfaces.get(c);
}

export function underLens(c,s,glass){
  if(!glass)return;
  const error=s.matched?Math.abs(c.focus-s.focus):6;
  const sharp=error===0;
  const groups=[...codes[c.batch]];
  if(c.inverted)groups.reverse();
  glass.setAttribute("aria-label",sharp?
    "In focus. Clusters "+groups.join(", ")+" left to right. Notch on the "+(c.inverted?"right.":"left."):
    s.matched?"Blurred glass. Adjust fine focus.":"Light scattered by dry glass. Match the immersion bath first.");
  const g=glass.getContext("2d");
  const {source,blur}=specimen(c);
  g.save();
  g.scale(glass.width/S,glass.height/S);
  g.clearRect(0,0,S,S);
  g.beginPath();g.arc(400,400,393,0,tau);g.clip();
  if(sharp)g.drawImage(source,0,0);
  else {
    const radius=Math.min(38,error*7.3);
    if("filter" in g){
      g.filter="blur("+radius*glass.width/S+"px)";
      g.drawImage(source,0,0);
      g.filter="none";
    }else{
      // Canvas filters are missing on some WebKit versions.
      const fine=Math.round(550/radius);
      blur.imageSmoothingQuality="high";
      blur.drawImage(source,0,0,fine,fine);
      g.drawImage(blur.canvas,0,0,fine,fine,0,0,S,S);
    }
    if(!s.matched)disc(g,400,400,390,"#eefdeaa3");
  }
  g.drawImage(reticle??=optics(),0,0);
  g.restore();
}

// Keep fingertip, keyboard and physical fine-focus screw on the same
// range control. Rendering directly avoids rebuilding a captured input.
export function coupleLens(dialog,c,s){
  const inset=document.createElement("canvas");
  inset.id="ocular";
  inset.setAttribute("aria-hidden","true");
  inset.width=inset.height=362;
  document.body.append(inset);
  let drag;
  const refresh=()=>{
    const glass=dialog.querySelector("#micrograph");
    inset.hidden=!glass;
    underLens(c,s,glass);
    if(glass)underLens(c,s,inset);
  };
  dialog.addEventListener("pointerdown",e=>{
    if(e.target.id!=="micrograph"||!s.matched||e.button||drag)return;
    e.preventDefault();
    e.target.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,was:s.focus};
  });
  dialog.addEventListener("pointermove",e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const slider=dialog.querySelector("#focus");
    if(!slider)return;
    const angle=(e.clientX-drag.x+drag.y-e.clientY)/14;
    const value=Math.min(10,Math.max(0,Math.round(drag.was+angle)));
    if(value!==s.focus){
      slider.value=value;
      slider.dispatchEvent(new Event("input",{bubbles:true}));
    }
  });
  const release=e=>{
    if(drag?.id!==e.pointerId)return;
    const save=drag.was!==s.focus;
    drag=null;
    if(save)dialog.querySelector("#focus")?.dispatchEvent(new Event("change",{bubbles:true}));
  };
  for(const k of ["pointerup","pointercancel","lostpointercapture"])dialog.addEventListener(k,release);
  return refresh;
}
