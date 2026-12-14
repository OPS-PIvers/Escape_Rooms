import assert from "node:assert/strict";
import * as T from "./assets/vendor/three.module.min.js";
import {readFileSync} from "node:fs";
import {targeting} from "./assets/js/afterlight/world.js";
import {soundings} from "./assets/js/afterlight/soundings.js";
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
const hit=targeting(camera,model,gear);
const target=(from,to)=>{
  scene.updateMatrixWorld();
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
assert.equal(ship.length,4);
assert.ok(count(ship)>25000);
assert.ok(count(model.meshes)>500000);
scene.updateMatrixWorld();
const hull=scene.getObjectByName("boat-hull");
const keel=new T.Box3().setFromObject(hull);
assert.ok(keel.min.y < -1.68 && keel.max.y > -1.68);
assert.ok(keel.min.x > -8 && keel.max.x < -1);
assert.ok(scene.getObjectByName("boat-rescue").visible);
assert.ok(!scene.getObjectByName("boat-packet").visible);
sea(s,1.7,true);check();
s.signal="beam";sea(s,2.7,true);check();
assert.ok(scene.getObjectByName("boat-packet").visible);
console.log(total,"geometry checks across closed, beam and tow states. Both storm bolts stop and release the player.");
