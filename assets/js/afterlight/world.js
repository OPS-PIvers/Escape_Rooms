import {glazing} from "./glazing.js";
import * as T from "../../vendor/three.module.min.js";
import {soundings} from "./soundings.js";
import { apparatus } from "./apparatus.js";
import { finish } from "./finish.js";
import { loadSet, loadProbe } from "../archiveModel.js";

const sky = "assets/afterlight/sound.webp";

// The glass stays in the frame while the horizon stays at infinity.
// Separate moving rivulets, wavelets and the light on the tower.
function storm(scene, photo) {
  const uniforms = {
    photo: { value: photo },
    time: { value: 0 },
    signal: { value: 0 },
  };
  const window = new T.Mesh(new T.PlaneGeometry(5.25, 1.88), new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 world;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      uniform sampler2D photo;
      uniform float time, signal;
      varying vec3 world;
      float hash(vec2 u){return fract(sin(dot(u,vec2(71.19,199.6)))*4391.879);}
      vec2 drop(vec2 u, float t){
        float seed=hash(vec2(floor(u.x),3.));
        u.y+=t*(.22+seed*.85);
        float h=hash(floor(u));
        vec2 d=fract(u)-.18-.64*vec2(h,fract(h*11.));
        d.y*=.66;
        return d*(1.-smoothstep(.005,.091,length(d)))*step(.36,h);
      }
      void main(){
        vec3 v=normalize(world-cameraPosition);
        vec2 p=vec2(.359,.604)+vec2(atan(v.x,-v.z)*.46,asin(v.y)*.76);
        vec2 q=world.xy;
        q.x-=q.y*.13;
        vec2 drip=drop(q*vec2(23.,15.),time)+drop(q*vec2(49.,36.),0.);
        p+=drip*.14;
        float sea=1.-smoothstep(.1,.48,p.y);
        p.y+=sea*.002*sin(p.x*62.+time*1.4+sin(p.y*320.));
        vec2 uv=abs(fract((p+1.)*.5)*2.-1.);
        uv.x=max(.003,p.x<0.?uv.x*.16:uv.x);
        vec3 c=texture2D(photo,uv).rgb*1.54+vec3(.008,.016,.025);
        c*=1.+sea*.19*sin(p.y*604.+sin(p.x*102.)+time*2.);
        c+=max(0.,drip.y)*1.68;
        vec2 lamp=(p-vec2(.1815,.708))*vec2(1.5,1.);
        c+=vec3(1.,.74,.38)*signal*.00016/(dot(lamp,lamp)+.00001);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  window.position.set(0, 1.82, -3.412);
  scene.add(window);
  // The sea wraps around the open gallery. Keep the image in world space
  // so the railing and the droplets have much stronger parallax.
  const outside = new T.Mesh(new T.SphereGeometry(29,48,32),new T.ShaderMaterial({
    uniforms, side:T.BackSide, vertexShader:window.material.vertexShader,
    fragmentShader:`
      uniform sampler2D photo;
      uniform float time, signal;
      varying vec3 world;
      void main(){
        vec3 d=normalize(world-cameraPosition);
        vec2 p=vec2(.5+atan(d.x,d.z)/3.14159,.48+asin(d.y)*.57);
        p.x=1.-abs(mod(p.x,2.)-1.);
        p.y+=.0021*sin(p.x*53.+sin(p.y*164.)+time*1.63)*(1.-smoothstep(.0,.47,p.y));
        vec3 col=texture2D(photo,p).rgb;
        col+=vec3(.012,.021,.033);
        float sweep=sin(time*.63)*.84;
        col+=vec3(.74,.91,1.)*.26*signal*exp(-abs(d.x-sweep)*16.-abs(d.y-.02)*30.);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  scene.add(outside);
  const rain=new Float32Array(1800);
  for(let i=0;i<rain.length;i+=6){
    rain[i]=Math.random()*8-4;rain[i+1]=Math.random()*6-2;rain[i+2]=8+Math.random()*5;
    rain[i+3]=rain[i]+.027;rain[i+4]=rain[i+1]-.13;rain[i+5]=rain[i+2];
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.BufferAttribute(rain,3));
  const spray=new T.LineSegments(g,new T.LineBasicMaterial({color:0xb8ddeb,transparent:true,opacity:.23}));
  scene.add(spray);
  return {uniforms, spray};
}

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
    set:"assets/afterlight/station.bin", probe:probes, textures:{thames:sky,dawn:sky}, customMaterials:["borosilicate"], lighting:finish, onProgress,
    uniforms:{relayReflection:{value:null}},
  }),loadProbe(probes,"relay-")]);
  set.uniforms.relayReflection.value=relay;
  const {uniforms:rain,spray} = storm(scene, set.harbour);
  const movingGlass=glazing(set);
  const marine=soundings(scene,set.harbour,c);
  await document.fonts?.load("61px Note").catch(()=>{});
  const device=apparatus(scene,set.parts,c);
  const ray=new T.Raycaster();
  const targets=[...set.meshes,...device.rayTargets];
  ray.far=4.5;
  function hit(x=0,y=0){
    camera.updateMatrixWorld();
    ray.setFromCamera({x,y},camera);
    // All room geometry participates in occlusion, including the door leaf.
    const h=ray.intersectObjects(targets,false).find(h=>h.object.parent.visible&&h.object.visible);
    if(!h)return null;
    let id=h.object.name;
    if(id==="borosilicate")id=h.point.x<-.76&&h.point.z<-.57?"bath":Math.abs(h.point.x)<.4?"rack":"glassware";
    return {id,distance:h.distance,point:h.point};
  }
  // Smooth: a GPU that can't keep up while walking loses resolution a step
  // at a time for the rest of the visit, down to a soft but detailed floor.
  // Sharp keeps full resolution on any device. The choice is kept per device.
  const fullBudget=3150000,floorBudget=450000;
  let budget=fullBudget,mode="smooth";
  try{if(localStorage.getItem("afterlight-quality")==="sharp")mode="sharp"}catch{}
  let small=null,dirty=true;
  function scale(next){
    if(next===small)return;
    small=next;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const pixels=next?(software?104000:640000):(software?1000000:budget);
    renderer.setDrawingBufferSize(w,h,Math.min(Math.max(devicePixelRatio,software||budget<fullBudget?1:1.4),2,Math.sqrt(pixels/(w*h))));
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    set.preview(next);
    movingGlass(next);
  }
  scale(false);
  addEventListener("resize",()=>{small=null;dirty=true});
  function draw(t,fast=false,signal=false) {
    scale(fast);
    set.uniforms.seconds.value=rain.time.value=t;
    rain.signal.value=signal?(.69+.3*Math.sin(t*2)):0;
    spray.position.y=-((t*6)%1.67);
    renderer.render(scene,camera);
    dirty=false;
  }
  // Called after a run of slow frames while walking.
  function degrade(){
    if(software||mode!=="smooth"||budget<=floorBudget)return false;
    budget=Math.max(floorBudget,budget*.66);small=null;dirty=true;
    return true;
  }
  function quality(next){
    if(next&&next!==mode){
      mode=next;budget=fullBudget;small=null;dirty=true;
      try{localStorage.setItem("afterlight-quality",mode)}catch{}
    }
    return mode;
  }
  return { ...set, ...device, marine, camera, scene, draw, renderer, rain, hit, software, degrade, quality,
    needsDraw:()=>dirty, invalidate:()=>{dirty=true} };
}
