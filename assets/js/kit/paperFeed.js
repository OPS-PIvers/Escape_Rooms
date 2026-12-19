// A face-up letter-paper output bay. Local +z is towards the reader.
// The sheet unfolds from the nip of the rollers, bows under its own weight,
// then drops its trailing edge and keeps a slight curl from the fuser.
import * as T from "../../vendor/three.module.min.js";
import { add, printed, softBox, standard } from "./craft.js";

const ramp = (v, a, b) => T.MathUtils.smoothstep(v,a,b);
export const firstPage = 1.1;
export const pagePitch = 1.4;
export const launch = i => firstPage + i*pagePitch;
export const feedDuration = count => launch(count-1) + 1.04;

function paper(parent, name) {
  const g = new T.PlaneGeometry(.216,.279,8,32);
  const {position,uv} = g.attributes;
  const tint = new T.BufferAttribute(new Float32Array(3*position.count),3);
  g.setAttribute("color",tint);
  const page = add(parent,new T.Mesh(g,printed(null,.87,{side:T.DoubleSide,vertexColors:true})));
  page.name = name;
  let last = "";
  function drive(seconds, layer, copy) {
    const t = Math.min(1.04, seconds);
    page.visible = t > 0;
    if (!page.visible || last === t+"/"+layer+"/"+copy) return;
    last = t+"/"+layer+"/"+copy;
    const feed = Math.min(t/.74,1);
    const tip = .304*feed + .002*Math.sin(2.8*copy);
    const drop = ramp(t,.71,.86);
    const landed = (1-ramp(t,.86,1.04)) * Math.sin((t-.86)*18)*drop;
    for (let j=0;j<position.count;j++) {
      const across = uv.getX(j)-.5;
      const back = uv.getY(j);
      // Collapse rows of vertices still inside the gate, so the print
      // appears on the emerging sheet at its final physical scale.
      const distance = Math.max(0,tip-.279*back);
      const free = ramp(distance,0,.26);
      const curl = .0034*(1-free)*Math.cos(across*3) + .0017*free*free;
      const bend = .054*(1-free)*(1-drop) + .004*landed*back;
      const drift = (copy-2)*.0019*free;
      const flare = .008*across*across*(1-drop)*free;
      const lift = (.0008*layer+curl) * ramp(distance,0,.019);
      position.setXYZ(j,.216*across+drift,bend+lift+flare,distance);
      const light = .23+.51*ramp(distance,.01,.32) + .08*free;
      tint.setXYZ(j,light,light,light*1.03);
    }
    tint.needsUpdate = position.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
  }
  function texture(map) {
    page.material.map?.dispose();
    page.material.map = map;
    page.material.needsUpdate = true;
  }
  return {page,drive,texture};
}

export function paperFeed(parent, name, capacity) {
  const housing = standard(0x25262a,.28,.64);
  const rubber = standard(0x16161a,0,.82);
  const nickel = standard(0x9da1a7,.64,.35);
  const slot = add(parent,new T.Mesh(softBox(.305,.052,.008,.003),housing),0,.055,-.003);
  slot.name = name;
  const rolls = [];
  for (const y of [.043,.065]) {
    const shaft = add(parent,new T.Mesh(new T.CylinderGeometry(.003,.003,.29,12),nickel),0,y,.005);
    shaft.rotation.z = Math.PI/2;
    shaft.name = name;
    for (const x of [-.104,-.042,.042,.104]) {
      const roll = add(parent,new T.Mesh(new T.CylinderGeometry(.010,.010,.036,18),rubber),x,y,.005);
      roll.rotation.z = Math.PI/2;
      roll.name = name;
      rolls.push(roll);
    }
  }
  for (let i=0; i<5; i++) {
    const rib = add(parent,new T.Mesh(softBox(.007,.004,.292,.001),housing),(i-2)*.068,-.002,.158);
    rib.name = name;
  }
  const sheets = Array.from({length:capacity},()=>paper(parent,name));
  const draw = (index, time, layer) => sheets[index].drive(time,layer,index);
  function refresh(maps) { maps.forEach((map,i)=>sheets[i].texture(map)); }
  function spin(time) {
    rolls.forEach((roll,i)=>roll.rotation.x = (i<4?-1:1)*time*40);
  }
  return {refresh,draw,spin};
}
