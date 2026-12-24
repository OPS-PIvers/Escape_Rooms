import assert from "node:assert/strict";
import * as T from "./assets/vendor/three.module.min.js";
import {readFileSync} from "node:fs";
import {soundings} from "./assets/js/afterlight/soundings.js";
import {makeCase,newWatch} from "./assets/js/afterlight/case.js";
import {move} from "./assets/js/afterlight/walk.js";
import {loadSet} from "./assets/js/archiveModel.js";
import {apparatus} from "./assets/js/afterlight/apparatus.js";
import {negatives,strip} from "./assets/js/afterlight/negatives.js";

// Parse the exported streams with the actual renderer. Ignore only painting
// operations: canvas drawing and the shaders are checked in the browser.
const context=new Proxy({},{get:(_,k)=>/^create(Linear|Radial)Gradient$/.test(k)?()=>({addColorStop(){}}):k==="createImageData"?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):()=>{}});
globalThis.document={createElement:()=>({getContext:()=>context}),getElementById:()=>null};
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture();
T.TextureLoader.prototype.load=()=>new T.Texture();
globalThis.Image=class{};
T.CubeTextureLoader.prototype.loadAsync=async()=>new T.CubeTexture();
globalThis.fetch=async p=>new Response(readFileSync(p));
const scene=new T.Scene();
const model=await loadSet(scene,false,1,{set:"assets/afterlight/station.bin"});
const s=newWatch(1),c=makeCase(1);
// What the control camera photographs is built only for the exposure.
let exposed=0;
const camera={shadowMap:{},getRenderTarget:()=>null,setRenderTarget(){},render(stage){
  exposed++;
  stage.traverse(o=>{if(!o.geometry)return;o.geometry.computeBoundingSphere();assert.ok(Number.isFinite(o.geometry.boundingSphere.radius)&&o.geometry.boundingSphere.radius>0,"Unprintable subject")});
}};
const film=negatives(camera,c);
const gear=apparatus(scene,model.parts,c,new T.Color(),undefined,film);
film.show({light:0xffffff});film.show({light:0xffffff});
assert.equal(exposed,c.order.length,"Each frame is exposed once");
for(let i=0;i<c.order.length;i++){
  const pad=gear.rayTargets.find(o=>o.name==="frame"+i),at=film.mesh.position;
  assert.ok(Math.abs(pad.position.z-at.z)+strip.frame[0]/2<strip.wide/2&&pad.position.y===at.y,"Frame "+i+" is off the strip");
}
// Printed records must sit on their actual paper or panel. A mirrored Z
// coordinate on the eastern bench can otherwise cover a different document.
scene.updateMatrixWorld();
for(const id of ["brief","schedule","service","index","chart","tide","register"]){
  const page=model.parts[id].children.find(obj=>obj.userData.print);
  assert.ok(page,"Missing physical record "+id);
  const box=new T.Box3();
  for(const obj of model.meshes.filter(m=>m.name===id))box.expandByObject(obj,true);
  assert.ok(box.distanceToPoint(page.position)<.019,id+" print displaced");
}
const sea=soundings(scene,model.harbour,c);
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
assert.ok(total>600);
console.log(total,"geometry checks across closed, beam and tow states. Both storm bolts stop and release the player.");
