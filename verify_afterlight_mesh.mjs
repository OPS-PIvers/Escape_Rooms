import {inspectView,controlAt} from "./assets/js/afterlight/physical.js";
import assert from "node:assert/strict";
import * as T from "./assets/vendor/three.module.min.js";
import {readFileSync} from "node:fs";
import {targeting} from "./assets/js/afterlight/world.js";
import {soundings,approach} from "./assets/js/afterlight/soundings.js";
import {swell} from "./assets/js/afterlight/waves.js";
import {makeCase,newWatch} from "./assets/js/afterlight/case.js";
import {move} from "./assets/js/afterlight/walk.js";
import {loadSet} from "./assets/js/archiveModel.js";
import {apparatus} from "./assets/js/afterlight/apparatus.js";

// Parse the exported streams with the actual renderer. Ignore only painting
// operations: canvas drawing and the shaders are checked in the browser.
const context=new Proxy({},{get:(_,k)=>k==="createRadialGradient"?()=>({addColorStop(){}}):()=>{}});
globalThis.document={createElement:()=>({getContext:()=>context}),getElementById:()=>null};
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture();
T.CubeTextureLoader.prototype.loadAsync=async()=>new T.CubeTexture();
globalThis.fetch=async p=>new Response(readFileSync(p));
const scene=new T.Scene();
const model=await loadSet(scene,false,1,{set:"assets/afterlight/station.bin"});
const s=newWatch(1),c=makeCase(1);
const gear=apparatus(scene,model.parts,c);
// Printed records must sit on their actual paper or panel. A mirrored Z
// coordinate on the eastern bench can otherwise cover a different document.
scene.updateMatrixWorld();
for(const id of ["brief","schedule","service","index","chart","tide"]){
  const page=model.parts[id].children.find(obj=>obj.userData.print);
  assert.ok(page,"Missing physical record "+id);
  const box=new T.Box3();
  for(const obj of model.meshes.filter(m=>m.name===id))box.expandByObject(obj,true);
  assert.ok(box.distanceToPoint(page.position)<.019,id+" print displaced");
}
const sea=soundings(scene,model,c);
let total=0;
function check(){
  scene.updateMatrixWorld();
  scene.traverse(obj=>{
    if(!obj.geometry)return;
    obj.geometry.computeBoundingSphere();
    assert.ok(Number.isFinite(obj.geometry.boundingSphere.radius),"Invalid "+obj.name);
    assert.ok(obj.matrixWorld.elements.every(Number.isFinite));
    total++;
  });
}
gear.animate(s,10);sea(s,0,false);check();
// Check the geometry between the player's eye and the intended target,
// including the hand towel, foundry plate and any open drawers.
const camera=new T.PerspectiveCamera(59,1,.023,48);
const hit=targeting(camera,model,gear,sea);
const target=(from,to)=>{
  scene.updateMatrixWorld();
  camera.clearViewOffset();
  camera.position.set(...from);
  camera.lookAt(...to);
  const result=hit();
  assert.ok(result&&result.distance<=2.56,"Object out of reach at "+to);
  return result.id;
};
for(const y of [1.658,1.02]){
  assert.equal(target([.116,y,1.99],[0,.717,.024]),"mov-tray");
  assert.equal(target([.871,y,1.61],[1.15,.58,.06]),"cloth");
}
s.tray=true;gear.animate(s,8);
for(const distance of [.8,1.16,1.25,1.49]){
  assert.equal(target([0,1.658,distance],[0,.69,.18]),"mov-film");
}
assert.equal(target([0,1.658,1.2],[0,.687,.24]),"mov-film");
s.tray=false;gear.animate(s,8);
// Dosing and undo move both the graduated feed and the meniscus.
// The raycaster receives the same geometry as the renderer.
const solution=model.parts["mov-bath"].children[0].geometry;
const level=()=>new T.Box3().setFromObject(model.parts["mov-bath"],true).max.y;
const feed=()=>new T.Box3().setFromObject(model.parts.feed1,true).max.y;
const initial=level(), vial=feed();
const dry=solution.attributes.pigment.array.slice();
const flask=solution.attributes.position.array.slice();
s.mix[1]=1;
assert.ok(gear.animate(s,.025));
assert.ok(model.parts.bath.children.some(m=>m.geometry.type==="SphereGeometry"&&m.visible));
gear.animate(s,1);
assert.ok(level()>initial&&feed()<vial);
assert.notDeepEqual(solution.attributes.pigment.array,dry);
s.mix.fill(4);gear.animate(s,1);
assert.ok(level()>initial+.036&&level()<initial+.044);
s.mix.fill(0);gear.animate(s,1);
assert.deepEqual(solution.attributes.position.array,flask);
assert.deepEqual(solution.attributes.pigment.array,dry);
assert.equal(feed(),vial);
// Approach every open drawer where its handle actually protrudes. The
// opposite part of the bench must remain accessible.
for(let i=0;i<6;i++){
  s.drawer=i;gear.animate(s,3);scene.updateMatrixWorld();
  const box=new T.Box3().setFromObject(model.parts["mov-"+"ABCDEF"[i]],true);
  const z=box.getCenter(new T.Vector3()).z;
  const here={x:2.4,z}, opposite={x:2.4,z:-z};
  move(here,gear.motion,.7,0);
  move(opposite,gear.motion,.7,0);
  assert.ok(here.x+.2<box.min.x,"Walked through drawer "+i);
  assert.ok(opposite.x>2.7,"Phantom drawer "+i);
}
s.drawer=-1;gear.animate(s,3);
const player={x:0,z:2};
move(player,gear.motion,0,4);
assert.ok(player.z<3.4);
s.aligned=true;
gear.animate(s,10);
move(player,gear.motion,0,7);
assert.ok(player.z>6&&player.z<7.4);
s.signal="beam";s.tray=true;s.drawer=3;s.fitted=true;s.mirrors=c.board.solution;
gear.animate(s,10);
move(player,gear.motion,0,7);
assert.ok(player.z>9&&player.z<10);
sea(s,1,true);check();
s.signal="bell";sea(s,3,true);check();
// Count actual geometry rather than separate draw calls. The two cutters
// share one set of detailed hull/rig meshes in place of hundreds of primitives.
const count=meshes=>meshes.reduce((n,m)=>n+m.geometry.getAttribute("position").count,0);
const ship=model.meshes.filter(o=>o.name.startsWith("boat-"));
assert.equal(ship.length,7);
assert.ok(count(ship)>25000);
assert.ok(count(model.meshes)>500000);
scene.updateMatrixWorld();
const hull=scene.getObjectByName("boat-hull");
const keel=new T.Box3().setFromObject(hull);
assert.ok(keel.min.y < -1.68 && keel.max.y > -1.68);
assert.ok(keel.min.x > -8 && keel.max.x < -1);
assert.ok(scene.getObjectByName("boat-rescue").visible);
assert.ok(!scene.getObjectByName("boat-packet").visible);
const nell=scene.getObjectByName("boat-nell");
assert.ok(nell.visible&&scene.getObjectByName("boat-crew").visible);
const centreHead=()=>new T.Box3().setFromObject(nell,true).getCenter(new T.Vector3());
const pivot=centreHead();
const oldAngle=nell.rotation.y;
sea({...s,privateLine:"steps"},3,true);
scene.updateMatrixWorld();
assert.ok(Math.abs(nell.rotation.y-oldAngle)>.9);
assert.ok(pivot.distanceTo(centreHead())<.06,"Neck displaced when looking up at the private lamp");
assert.ok(scene.getObjectByName("boat-glass").children[0].material.transparent);
const winter=scene.getObjectByName("winter-mooring");
assert.equal(winter.visible,false);
s.secured=true;
for(const time of [0,.59,2.3,4.62]){
  sea(s,time,true);scene.updateMatrixWorld();
  assert.ok(winter.visible);
  const line=winter.getObjectByName("mooring-line").geometry.attributes.position;
  const buoy=winter.getObjectByName("winter-buoy");
  const anchor=buoy.getWorldPosition(new T.Vector3());
  const surfaceY=-1.68+.745*swell((-4.55-anchor.x)/.745,(21.64-anchor.z)/.745,time);
  assert.ok(Math.abs(surfaceY-anchor.y)<.0001,"The buoy does not follow the sea under it");
  const boat=winter.getObjectByName("boat-hull").parent;
  const cleat=new T.Vector3(2.579,1.018,.571).applyMatrix4(boat.matrix);
  const ring=buoy.children[1].position.clone().applyMatrix4(buoy.matrix);
  const end=i=>new T.Vector3().fromBufferAttribute(line,i);
  assert.ok(end(0).distanceTo(cleat)<.019&&end(line.count-1).distanceTo(ring)<.019);
  assert.ok(winter.getObjectByName("boat-packet").visible);
  assert.ok(!winter.getObjectByName("boat-rescue").visible);
  assert.ok(!winter.getObjectByName("boat-nell").visible&&!winter.getObjectByName("boat-crew").visible);
  assert.equal(winter.getObjectByName("boat-glass").children[0].material.uniforms.dark.value,1);
}
sea(s,1.7,false);assert.equal(winter.visible,false);
s.secured=false;
sea(s,1.7,true);check();
assert.equal(winter.visible,false);
s.signal="beam";sea(s,2.7,true);check();
assert.ok(scene.getObjectByName("boat-packet").visible);
// The bow follows the path tangent in the coordinate frame of the water.
for(let i=1;i<140;i++){
  const t=i*.1, a=approach(t-.001),b=approach(t+.001),p=approach(t);
  const dx=(b.x-a.x)/.002,dz=(b.z-a.z)/.002;
  assert.ok(Math.abs(dx-p.speed*Math.cos(p.heading))<.0001);
  assert.ok(Math.abs(dz+p.speed*Math.sin(p.heading))<.0001);
  assert.ok(p.speed<2.5&&p.speed>=0);
}
assert.equal(approach(14).speed,0);
assert.deepEqual(approach(14),approach(70));
const approachSet=scene.getObjectByName("harbour-approach");
const transit={...s,position:{...s.position,z:8.1},signal:"transit",reduced:false};
sea(transit,5,true,5,.3);
assert.ok(approachSet.position.z>27);
sea({...transit,reduced:true},0,true);
assert.ok(Math.abs(approachSet.position.z-21.64)<.001);
// Neither the lamp nor the watch ring should cut in front of the glasses.
// Cast through an actual point on each vessel at the three view shapes.
const tow={...transit,signal:"bell",secured:true};
for(const movement of [0,6,8]){
  sea(tow,1,true,1,movement);
  scene.updateMatrixWorld();
  for(const id of ["inbound","moored"]){
    const vessel=id==="moored"?winter:approachSet;
    const boat=vessel.getObjectByName("boat-hull").parent;
    const wheelhouse=new T.Vector3(.25,1.6,0).applyMatrix4(boat.matrixWorld);
    for(const [w,h,full] of [[960,614,false],[390,844,true],[844,390,true]]){
      inspectView(camera,id,sea.centre(id),tow,w,h,full);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      const centre=wheelhouse.clone().project(camera);
      assert.ok(Math.abs(centre.x)<1&&Math.abs(centre.y)<.7);
      assert.equal(hit(centre.x,centre.y)?.id,id);
    }
  }
}
sea(tow,0,false);
assert.ok(!hit()||!["inbound","moored"].includes(hit().id));
// Aiming at real surfaces through each inspection camera must reach the
// same control as its peer on the accessible side panel.
let controls=0;
function press(panel,point,expected){
  scene.updateMatrixWorld();
  camera.fov=59;
  for(const [w,h,full] of [[960,614,false],[390,844,true],[844,390,true]]){
    inspectView(camera,panel,null,s,w,h,full);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const ndc=new T.Vector3(...point).project(camera);
    const visible=full?ndc.y>2*68/h-1&&ndc.y<1-2*44/h&&Math.abs(ndc.x)<1:
      Math.abs(ndc.y)<1&&ndc.x<.02&&ndc.x>-1;
    assert.ok(visible,"Obscured by instrument sheet "+expected+" "+ndc.x+","+ndc.y+" at "+w+"×"+h);
    const pick=hit(ndc.x,ndc.y);
    const m=controlAt(pick,panel,s,c);
    assert.equal(m?.action??m?.input,expected,panel+" picked "+pick?.id+" instead of "+expected+" at "+pick?.point.toArray());
  }
  controls++;
}
s.fitted=false;s.glass=true;s.aligned=false;s.locker=false;
s.drawer=-1;s.matched=false;s.caller=null;s.plot=-1;
gear.animate(s,8);
for(let i=0;i<3;i++){
  press("bath",[-1.14+i*.065,1.56,-.803],"add:"+i);
  press("rack",[-.296+i*.065,.972,-.719],"scan:"+i);
  press("lockers",[-1.968-i*.088,1.058,2.706],"wheel:"+i);
}
press("lockers",[-2.155,1.262,2.73],"photo");
press("lockers",[-2.265,1.013,2.68],"unlock");
press("radio",[-3.13,1.268,-.124],"dial");
press("radio",[-3.122,1.051,-.323],"dial");
s.matched=true;
press("scope",[-.66,1.138,-.73],"focus");
for(const side of [-1,1])press("scope",[-.608+.039*side,1.615,-.394-.024*side],"record");
const glassAt=new T.Box3().setFromObject(model.parts["mov-slide"]);
for(const focus of [0,10]){
  s.focus=focus;gear.animate(s,1);
  const barrel=new T.Box3().setFromObject(model.parts["mov-objective"]);
  assert.ok(barrel.min.y>glassAt.max.y&&barrel.min.y-glassAt.max.y<.021);
  // Check the optical axis on the stage. The broken end makes the
  // bounding box of the shard several mm narrower on one side.
  const centre=barrel.getCenter(new T.Vector3());
  assert.ok(Math.abs(centre.x-(-.714+.05*Math.sin(.54)))<.0005);
  assert.ok(Math.abs(centre.z-(-.572+.05*Math.cos(.54)))<.0005);
  assert.ok(glassAt.containsPoint(new T.Vector3(centre.x,glassAt.max.y,centre.z)));
}
for(let i=0;i<9;i++){
  const y=1.71+.817/2-1.16*(185.5+193*Math.floor(i/3))/1000;
  const z=1.77-1.16*(300+260*(i%3)-500)/1000;
  press("chart",[-3.60,y,z],"plot:"+i);
}
press("optics",[3.16,1.385,-.201],"fit");
s.fitted=true;gear.animate(s,1);
for(let i=0;i<5;i++){
  const post=c.board.posts[i];
  press("optics",[3.189,1.724-Math.floor(post/5)*.16,.379+(post%5-2)*.16],"mirror:"+i);
  press("optics",[2.967,1.081,-.093+i*.236],"mirror:"+i);
}
s.loaded=true;gear.animate(s,1);
for(let i=0;i<3;i++)press("viewer",[-1.486,.954,5.647-i*.21],"filter:"+i);
s.developed=true;gear.animate(s,1);
for(let i=0;i<3;i++)press("viewer",[-1.589,1.343,5.672-i*.235],"frame:"+i);
s.glass=false;
for(let i=0;i<6;i++){
  s.drawer=i;gear.animate(s,1);
  const y=1.466-Math.floor(i/3)*.33,z=-1.509+(i%3-1)*.443;
  press("drawer",[2.987,y-.04,z],"take");
  press("drawer",[2.796,y-.059,z],"shut");
}
s.mounted=s.card=true;gear.animate(s,1);
press("home",[1.208,1.238,9.727],"turnPlate");
press("home",[1.014,1.234,9.732],"flipPlate");
assert.equal(target([0,1.658,8.53],[1.127,1.521,9.758]),"home");
assert.equal(target([0,1.658,8.53],[0,1.079,9.87]),"basket");
press("basket",[0,1.155,9.879],"finish");
s.signal=null;s.sighted=true;s.caller=1;s.sector=0;s.finding=null;
s.proof=1;s.seen.push("service");gear.animate(s,10);
press("signal",[1.432,1.023,4.971],"sector:8");
press("signal",[1.432,1.023,5.903],"sector:1");
["short","long","erase","arm"].forEach((action,i)=>press("signal",[1.411,.96,5.437+(i-1.5)*.148],action));
for(let i=0;i<3;i++){
  press("report",[1.697-i*.265,1.101,6.808],"finding:"+i);
  s.finding=i;
  press("report",[1.697-i*.265,1.101,6.808],"finding:3");
}
s.sighted=false;
for(let az=0;az<3;az++)for(let alt=0;alt<3;alt++){
  s.az=az;s.alt=alt;gear.animate(s,10);
  press("telescope",[1.772,1.331,-2.464],"az+");
  press("telescope",[2.092,1.331,-2.49],"alt+");
  const eye=new T.Vector3(1.959,1.496,-2.091);
  model.parts["mov-survey"].updateMatrixWorld();
  press("telescope",model.parts["mov-survey"].localToWorld(eye).toArray(),"sight");
}
for(let i=0;i<3;i++)press("slides",[-1.097,1.1,-.333-i*.12],"slide:"+i);
press("polar",[.46,1.018,-.246],"polar-");
press("polar",[.664,1.018,-.246],"polar+");
press("polar",[.562,1.023,-.227],"dark");
s.specimen=1;s.crossed=true;s.request="transit";
gear.animate(s,10);
press("polar",[.491,1.04,-.35],"polar-");
press("polar",[.633,1.04,-.35],"polar+");
press("polar",[.562,1.023,-.227],"balance");
for(const i of [0,2,1]){
  s.specimen=i;gear.animate(s,10);
  press("polar",[.685,1.028,-.35],"slide:"+(i+1)%3);
  for(let n=0;n<3;n++){
    const bounds=new T.Box3().setFromObject(model.parts["mov-sample"+n],true);
    if(n===i)assert.ok(bounds.min.x>.41&&bounds.max.x>.703&&bounds.max.y<1.034);
    else assert.ok(bounds.max.x<-.98);
  }
}
console.log(controls,"interactions with the 3D equipment passed at each of three screen sizes.");
console.log(total,"geometry checks across closed, beam and tow states. Both storm bolts stop and release the player.");
