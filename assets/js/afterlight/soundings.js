import {rigMooring} from "./mooring.js";
import {pulseAt} from "./signals.js";
// Moth is a scale model with a flared hull. Its roll and pitch sample the
// same swell as the vertices under it. Reuse the model on the outer gallery.
import * as T from "../../vendor/three.module.min.js";

import {makeVessels} from "./boats.js";

import {waves,swell} from "./waves.js";

// Stop under the gallery, turning across the current. Work in the local
// frame of the water plane with positive Z toward the shore. The vessel
// follows the derivative of the track, even while slowing down.
export function approach(seconds){
  const remaining=Math.max(0,1-Math.max(0,seconds)/14);
  const p=1-remaining**1.52;
  const x=.38*p+3.19*p*p-3.57;
  const z=-10*(1-p)**2+1.79*p*(1-p);
  const dx=.38+6.38*p,dz=20*(1-p)+1.79*(1-2*p);
  const speed=Math.hypot(dx,dz)*1.52*remaining**.52/14;
  return {x,z,heading:Math.atan2(-dz,dx),speed};
}

function sea(makeBoat,sky,secured=false){
  const surface=new T.Group();
  const clock={value:0}, pose={value:new T.Vector4()}, light={value:0};
  const drift={value:new T.Vector2()},throttle={value:0};
  // Express the second boat's offset and rotation in the same local
  // water coordinates as the first. The telescope has its own plane.
  const angle=secured?-.49:0,m=Math.cos(angle),n=Math.sin(angle);
  const origin=new T.Vector2(secured?-9.69/.745:0,secured?-2.2/.745:0);
  const height=(x,z,t)=>swell(origin.x+x*m+z*n,origin.y-x*n+z*m,t);
  const material=new T.ShaderMaterial({
    uniforms:{clock,pose,light,drift,throttle,origin:{value:origin},rotationCS:{value:new T.Vector2(m,n)},sky:{value:sky},cabin:{value:secured?0:1}},transparent:true,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
    uniform float clock;
    uniform vec2 drift,origin,rotationCS;
    varying vec3 pos;
    varying vec2 slope;
    ${waves}
    void main(){
      pos=position.xzy;
      float c=rotationCS.x, s=rotationCS.y;
      vec2 u=origin+mat2(c,-s,s,c)*(pos.xz+drift);
      vec3 h=water(u,clock);
      pos.y=h.x;
      slope=mat2(c,s,-s,c)*h.yz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
    }`,
    fragmentShader:`
    uniform float clock,light,cabin,throttle;
    uniform vec2 drift;
    uniform sampler2D sky;
    uniform vec4 pose;
    varying vec3 pos;
    varying vec2 slope;

    // Approximate the section of the immersed planks in hull coordinates.
    float waterline(vec2 q) {
      float bow=max(0.,(q.x+.56)*.335);
      float stern=max(0.,-q.x-1.38);
      float halfWidth=.757-.75*pow(bow,2.15)-.17*stern*stern;
      return max(max(-q.x-2.54,q.x-2.42),abs(q.y)-halfWidth);
    }
    void main(){
      vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
      vec2 q=mat2(pose.z,pose.w,-pose.w,pose.z)*(pos.xz-pose.xy);
      float distanceFromHull=waterline(q);
      if(cabin<.5){
        vec2 centre=vec2(4.272+.048*sin(clock),.179+.1*sin(clock*.571));
        distanceFromHull=min(distanceFromHull,length(pos.xz-centre)-.33);
      }
      // Capillary ripples and spray come from the same overcast sky as
      // the distant water. Ground the keel with a travelling foam line.
      vec2 sampleUV=vec2(.46,.202)+(pos.xz+drift)*vec2(.043,.058)+vec2(clock*.005,clock*.027);
      sampleUV=vec2(.1,.024)+abs(fract(sampleUV*vec2(.58,1.6))*2.-1.)*vec2(.8,.328);
      vec3 salt=texture2D(sky,sampleUV+vec2(.012*n.x,.017*n.z)).rgb;
      float chop=texture2D(sky,sampleUV*vec2(1.,1.6)-n.zx*.041).b;
      float spray=.4*sin(139.*q.y+2.*sin(q.x*23.)+clock*13.)+.23*sin(71.*q.x+187.*q.y-clock*8.);
      float ripple=sin(pos.z*34.-5.*clock+sin(pos.x*7.))+.6*sin(pos.z*17.+pos.x*5.+clock*3.);
      float sheen=clamp(.51-n.z+.145*ripple+salt.b*1.2,0.,1.);
      vec3 c=mix(vec3(.005,.015,.029),vec3(.038,.08,.131),sheen*sheen);
      c+=salt*vec3(.84,.76,.64)*(.35+sheen*.65);
      c+=vec3(.19,.266,.311)*smoothstep(.158,.29,pos.y+.04*ripple);
      float falloff=smoothstep(-.14,.62,distanceFromHull);
      c*=mix(.31,1.,falloff);
      float foam=1.-smoothstep(.01,.16+salt.b*.75,abs(distanceFromHull+.055*ripple+pos.y*.6));
      c+=vec3(.32,.43,.48)*foam*clamp(5.7*salt.b+.18*ripple+.095,0.,1.)*smoothstep(-.17,.081,pos.y);
      // Broken reflections of the wheelhouse and its working mast lamp.
      float aft=smoothstep(.19,1.53,q.y)*exp(-.45*max(0.,q.y-.96));
      float x=pos.x-pose.x-.21+.62*n.x+.208*ripple+.177*spray;
      float broken=smoothstep(-.13,.67,n.z+.18*ripple+.6*chop+spray*.58);
      c+=cabin*vec3(.35,.156,.043)*exp(-abs(x)*2.79)*aft*broken;
      c+=light*vec3(.76,.72,.52)*exp(-abs(x)*7.)*aft*broken;
      float opacity=1.-smoothstep(.0,3.19,distanceFromHull);
      if(throttle>.001){
        float track=max(0.,2.38-q.x);
        float edge=abs(q.y+.085*ripple)-(.21+.303*track);
        float wash=exp(-abs(edge)*(4.8-.25*track))*(1.-smoothstep(1.7,8.7,track));
        float screw=exp(-2.6*abs(q.y))*smoothstep(1.9,3.3,-q.x)*(1.-smoothstep(3.,8.,-q.x));
        float wake=throttle*(wash+screw)*smoothstep(-.12,.26,salt.b+.13*spray);
        c+=vec3(.39,.52,.64)*wake;
        opacity=max(opacity,min(1.,wake*1.2));
      }
      gl_FragColor=vec4(c,opacity);
      #include <colorspace_fragment>
    }`
  });
  surface.add(new T.Mesh(new T.PlaneGeometry(20,20,135,115),material));
  const {boat,signal}=makeBoat(secured,sky);
  const mooring=secured?rigMooring(surface,boat,sky):null;
  surface.add(boat);
  function update(t,rescue,flash,course,acknowledged=false){
    clock.value=t;
    drift.value.set(course?.x??0,course?.z??0);
    throttle.value=Math.min(1,(course?.speed??0)*.71);
    const x=.12*Math.sin(t*.79),z=.13*Math.sin(t*1.114);
    const yaw=(course?.heading??.26)+.048*Math.sin(.756*t),cs=Math.cos(yaw),sn=Math.sin(yaw);
    const wave=(a,b)=>height(drift.value.x+x+a*cs+b*sn,drift.value.y+z-a*sn+b*cs,t);
    const bow=wave(1.68,0),stern=wave(-1.68,0);
    const port=wave(0,-.61),starboard=wave(0,.61);
    // Sample under the hull's footprint. Average the buoyant response so a
    // short crest lifts one end instead of translating the entire boat.
    const heave=(bow+stern+port+starboard+2*wave(0,0))/6;
    boat.position.set(x,heave-.016,z);
    boat.rotation.set((port-starboard)*.435,yaw,(bow-stern)*.289,"YXZ");
    pose.value.set(x,z,cs,sn);
    light.value=+flash;
    signal(rescue,flash,t,acknowledged);
    mooring?.(t,height);
  }
  return {surface,boat,update};
}

// The telescope has its own narrow field of view and a fixed focus plane.
// Render only when the player is actually using it.
export function soundings(scene,set,c) {
  const photo=set.harbour;
  const makeBoat=makeVessels(set);
  const quay=set.uniforms.dawn.value;
  const exterior=sea(makeBoat,quay);
  exterior.surface.rotation.y=Math.PI;
  exterior.surface.scale.setScalar(.745);
  exterior.surface.position.set(-4.55,-1.68,21.64);
  scene.add(exterior.surface);
  const berth=sea(makeBoat,quay,true);
  berth.surface.name="winter-mooring";
  berth.surface.rotation.y=Math.PI-.49;
  berth.surface.scale.setScalar(.745);
  berth.surface.position.set(5.14,-1.68,23.84);
  berth.surface.visible=false;
  scene.add(berth.surface);
  let viewer;
  function createView(){
    const stage=new T.Scene(), camera=new T.PerspectiveCamera(26,1.46,.05,60);
    const body=sea(makeBoat,photo);
    stage.add(body.surface);
    const horizon=new T.Mesh(new T.PlaneGeometry(68,43),new T.MeshBasicMaterial({map:photo}));
    horizon.position.set(0,3.2,-19);
    stage.add(horizon);
    const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
    renderer.setSize(584,400,false);
    const canvas=renderer.domElement;
    canvas.ariaLabel="Telescope view across Carra Sound";
    camera.position.set(0,3.51,11.64);
    let prev=-1,lastMode="";
    return (mount,s,t,signalTime)=>{
      const mode=[s.az,s.alt,s.reduced].join();
      if(canvas.parentNode!==mount)mount.prepend(canvas);
      else if(mode===lastMode && t>=prev && t-prev<.075)return;
      prev=t;lastMode=mode;
      const x=(s.az-c.col)*8.33;
      const z=(s.alt-c.row)*7.918;
      camera.position.set(x,3.51,11.64);
      camera.lookAt(x,1.222,0);
      body.surface.position.set(0,0,z);
      body.surface.visible=c.col===s.az&&c.row===s.alt;
      horizon.position.x=(s.az-1)*-3;
      horizon.position.y=5.9+(s.alt-1)*2.19;
      body.update(t,false,s.reduced||pulseAt(c.pulse,signalTime)>=0);
      renderer.render(stage,camera);
    };
  }
  let previous=null,track=0;
  exterior.surface.name="harbour-approach";
  function sail(s,t,showGallery,signalTime=t,elapsed=0){
    if(s.signal!==previous){track=0;previous=s.signal}
    if(s.reduced)track=14;
    else if(showGallery&&s.position.z>=7.52)track=Math.min(14,track+elapsed);
    const course=approach(track);
    exterior.surface.visible=showGallery&&!!s.signal;
    if(exterior.surface.visible){
      exterior.surface.position.set(-4.55-course.x*.745,-1.68,21.64-course.z*.745);
      const steady=s.signal==="transit"||s.reduced;
      exterior.update(t,s.signal==="bell",steady||(s.signal==="bell"?t%1.63<.62:pulseAt(c.pulse,t)>=0),course,!!s.privateLine);
    }
    berth.surface.visible=showGallery&&s.signal==="bell"&&s.secured;
    if(berth.surface.visible)berth.update(t,false,false);
    const mount=document.getElementById("finder");
    if(mount){
      viewer??=createView();
      viewer(mount,s,t,signalTime);
    }
    return exterior.surface.visible?course.speed:0;
  }
  // The sight and the picked object share the rendered hull. Distant
  // water and the transparent lamp halo never take an interaction.
  const pickable=[];
  for(const [id,body] of [["inbound",exterior],["moored",berth]]){
    const add=o=>{
      if(o.isMesh){o.userData.vessel=id;pickable.push(o)}
    };
    body.boat.traverse(add);
    body.surface.getObjectByName("winter-buoy")?.traverse(add);
  }
  const centre=new T.Vector3();
  sail.centre=id=>{
    const moored=id==="moored";
    const hull=moored?berth:exterior;
    centre.copy(hull.surface.position);
    centre.y+=1.06;
    if(moored)centre.x-=.67;
    return centre;
  };
  sail.pick=ray=>{
    if(ray.ray.direction.z<.06||!exterior.surface.visible)return null;
    const near=ray.far;
    ray.far=34;
    const valid=h=>{
      for(let obj=h.object;obj;obj=obj.parent)if(!obj.visible)return false;
      return true;
    };
    const h=ray.intersectObjects(pickable,false).find(valid);
    ray.far=near;
    if(!h)return null;
    return {id:h.object.userData.vessel,point:h.point,distance:h.distance};
  };
  return sail;
}
