import {glazing} from "./glazing.js";
import {liquids,liquidNames} from "./liquids.js";
import {marks,underBottles,underStools} from "./marks.js";
import * as T from "../../vendor/three.module.min.js";
import {soundings} from "./soundings.js";
import {eyepiece} from "./eyepiece.js";
import { apparatus } from "./apparatus.js";
import {finish,grain,helpers,wear} from "./finish.js";
import {weather} from "./weather.js";
import {pilotLens} from "./lens.js";
import {drift} from "./case.js";
import {negatives} from "./negatives.js";
import {loupe} from "./evidence.js";
import {roomDetail,sharpness} from "../kit/detail.js";
import { loadSet, loadProbe, TWO_SIDED } from "../archiveModel.js";

// Everything drawn as clear glass.
const panes=["borosilicate","mov-doorglass","mov-exitglass"];
// The sea from the laboratory window, and from the gallery on the other side.
const panorama = "assets/afterlight/sound.webp", seaward = "assets/afterlight/sound_2.webp";

export async function world(canvas,c,onProgress) {
  const probe = document.createElement("canvas").getContext("webgl2");
  if(!probe) throw Error("WebGL 2 is unavailable. Enable hardware acceleration or try another browser.");
  const ext=probe.getExtension("WEBGL_debug_renderer_info");
  const software=/swiftshader|llvmpipe|software/i.test(ext?probe.getParameter(ext.UNMASKED_RENDERER_WEBGL):"");
  probe.getExtension("WEBGL_lose_context")?.loseContext();
  const renderer = new T.WebGLRenderer({canvas, antialias:!software, powerPreference:"high-performance"});
  const scene = new T.Scene();
  scene.background = new T.Color(0x14202a);
  const camera = new T.PerspectiveCamera(59, 1, .023, 48);
  camera.rotation.order="YXZ";
  const probes="assets/afterlight/env";
  const [set,relay] = await Promise.all([loadSet(scene, software, Math.min(8,renderer.capabilities.getMaxAnisotropy()), {
    set:"assets/afterlight/station.bin", probe:probes, textures:{thames:panorama,dawn:seaward}, customMaterials:[...panes,"fresnel","etch",...liquidNames], lighting:helpers+finish, surface:wear, grain, twoSided:[...TWO_SIDED,"oilskins"], onProgress,
    uniforms:{relayReflection:{value:null},beamGlow:{value:0}},
  }),loadProbe(probes,"relay-")]);
  set.uniforms.relayReflection.value=relay;
  const sky=weather(scene,set.harbour,set.uniforms.dawn.value),lens=pilotLens(set,relay);
  const rain=sky.uniforms;
  const pour=liquids(set),pane=glazing(set,panes),movingGlass=fast=>{pour.fast(fast);pane(fast)};
  scene.add(marks(set),underBottles(set),underStools());
  // Fired graduations go on after the glass has copied the room behind it.
  // Drawn before, each line would show twice: itself, and bent through the wall.
  const fired=set.quick.clone();
  fired.uniforms=set.quick.uniforms;fired.transparent=true;
  for(const mesh of set.parts.etch.children){mesh.material=fired;mesh.renderOrder=0}
  const gallery=soundings(scene),finder=eyepiece(set.harbour,c);
  const marine=(s,t,outside,aim,power)=>{gallery(s,t,outside);finder(s,t,aim,power)};
  await document.fonts?.load("61px Note").catch(()=>{});
  const film=negatives(renderer,c,relay);loupe.enlarge=film.enlarge;
  const device=apparatus(scene,set.parts,c,pour.dye,set.uniforms.roomReflection,film);
  const ray=new T.Raycaster();
  const targets=[...set.meshes,...device.rayTargets];
  ray.far=4.5;
  function hit(x=0,y=0){
    camera.updateMatrixWorld();
    ray.setFromCamera({x,y},camera);
    // All room geometry participates in occlusion, including the door leaf.
    const all=ray.intersectObjects(targets,false).filter(h=>h.object.parent.visible&&h.object.visible);
    const h=all[0];
    if(!h)return null;
    let id=h.object.name;
    // Clear glass is one mesh for the whole station. Say whose it is.
    if(id==="borosilicate"||id==="liquid"||id==="bathwater"||id==="etch"){
      // The dye feeds stand inside glass tubes. Reaching for one finds it.
      const feed=all.find(q=>/^feed/.test(q.object.name)&&q.distance<h.distance+.06);
      if(feed)return {id:feed.object.name,distance:h.distance,point:h.point};
      const {x,z}=h.point;
      id=z>7.6?"basket":Math.abs(x)>1.55||z>.2||z<-1.4?"stock":x<-.76&&z<-.57?"bath":Math.abs(x)<.4?"rack":"glassware";
    }
    if(id==="fresnel")id="signal";
    return {id,distance:h.distance,point:h.point};
  }
  // Smooth: a GPU that can't keep up while walking loses resolution a step
  // at a time for the rest of the visit, down to a soft but detailed floor.
  // Sharp keeps full resolution on any device. The choice is kept per device.
  const tuner=roomDetail("afterlight",{fixed:software});
  let small=null,dirty=true;
  function scale(next){
    if(next===small)return;
    small=next;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const pixels=next?(software?104000:640000):(software?1000000:tuner.pixels());
    renderer.setDrawingBufferSize(w,h,sharpness(pixels,w,h,software?1:1.4));
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    set.preview(next);
    movingGlass(next);
  }
  scale(false);
  addEventListener("resize",()=>{small=null;dirty=true});
  // Outside light and the pilot lens follow the watch. Moth's lamp keeps the
  // same rhythm here as in the telescope.
  let lastT=0;
  // answering: null, or whether the signal lamp is lit in the reply it shows.
  function mood(s,t,outside,answering=null){
    const phase=Math.floor(t/.86)%8,on=phase<6&&t%.86<(c.pulse[phase]==="1"?.58:.17);
    sky.update(t,s,outside,s.reduced||on?1:.08,drift(s));
    lens(t,s.reduced?1:Math.min(.1,Math.max(0,t-lastT)),answering===null?s.signal:"beam",answering===null?s.reduced?.85:.8+.2*Math.sin(t*2.1):answering?.75:.02);
    lastT=t;
  }
  // A frame goes out only once the last one is finished, or a slow graphics
  // card collects a queue and every turn of the head arrives late.
  const gl=renderer.getContext();
  let fence=null;
  function busy(){
    if(!fence)return false;
    if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)return true;
    gl.deleteSync(fence);fence=null;
    return false;
  }
  function draw(t,fast=false,walking=false,now=0) {
    scale(fast);
    set.uniforms.seconds.value=t;
    renderer.render(scene,camera);
    fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    dirty=false;
    // Fewer pixels while walking if the frames come slowly, more if they fly.
    // The size changes when the next frame is drawn.
    if(tuner.drew(now,walking,gl.drawingBufferWidth*gl.drawingBufferHeight))small=null;
  }
  function quality(next){
    const before=tuner.mode(),mode=tuner.mode(next);
    if(mode!==before){small=null;dirty=true}
    return mode;
  }
  return { ...set, ...device, marine, mood, camera, scene, draw, renderer, rain, hit, software, busy, quality,
    needsDraw:()=>dirty, invalidate:()=>{dirty=true} };
}
