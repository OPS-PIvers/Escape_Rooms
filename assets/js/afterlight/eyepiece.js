// What the survey telescope shows: the whole Sound at low power, or one lamp
// and the hull under it at high power. Built the first time somebody looks,
// and drawn only while they are looking.
import * as T from "../../vendor/three.module.min.js";
import {vessel,water,ride,surge} from "./soundings.js";
import {shoreline,buoy,marker,perch} from "./shoreline.js";
import {drift,flashing} from "./case.js";
import {height,rows,west,place,afloat,lampHeight,onCross,reading} from "./horizon.js";

const field=[21,8.6];
const fade=`
  float hash(vec2 u){vec3 p=fract(vec3(u.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(.8,.6,-.6,.8)*p*2.05+3.1;a*=.5;}return s;}`;
const flat=`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

function build(photo,c){
  const stage=new T.Scene(),camera=new T.PerspectiveCamera(field[0],1,2,240);
  camera.rotation.order="YXZ";camera.position.set(0,height,0);
  const haze=new T.Color(.050,.071,.098);
  stage.fog=new T.FogExp2(haze,.0118);stage.background=haze.clone();
  stage.add(new T.HemisphereLight(0x8fa4c4,0x1f2c33,1.75));
  const rim=new T.DirectionalLight(0xff9c66,1.35);rim.position.set(-6,3,-5);stage.add(rim);
  const front=new T.DirectionalLight(0x9fb8dc,1.15);front.position.set(3,5,6);stage.add(front);

  // Cloud over the hills comes from the painting outside the window.
  const sky=photo.clone();sky.repeat.set(.5,.30);sky.offset.set(.22,.66);sky.needsUpdate=true;
  const cloud=new T.Mesh(new T.PlaneGeometry(190,62),new T.MeshBasicMaterial({map:sky,fog:false}));
  cloud.position.set(-12,34,-168);stage.add(cloud);

  const land=shoreline(stage);
  const {mesh:surface,uniforms:swell}=water({width:96,depth:56,columns:250,lines:150,wide:true,at:[-4,-48]});
  stage.add(surface);
  // A deep floor under it so the trough of a wave never shows a gap.
  const teeth=place(c.lamps.find(v=>v.id==="perch").square);
  [[west,rows[0],.95],[west+-1.6,rows[1]-.5,.85],[west+1.7,rows[1]+.5,.85],[west,rows[2],1.9],[teeth[0],teeth[1],.95],[teeth[0]-1.5,teeth[1]+.3,.7],[teeth[0]+1.5,teeth[1],.8],[teeth[0]+.5,teeth[1]+1,.55]]
    .forEach((r,i)=>swell.rocks.value[i].set(...r));

  // Every lamp hangs in its own squall until you have logged it.
  const lampGlow=new T.ShaderMaterial({uniforms:{on:{value:1}},transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,vertexShader:flat,
    fragmentShader:`uniform float on;varying vec2 u;void main(){float d=length(u-.5)*2.;
      vec3 c=vec3(1.,.93,.74)*(smoothstep(.055,.020,d)*2.2+exp(-d*d*420.)*.9)+vec3(1.,.72,.36)*(exp(-d*d*90.)*.62+exp(-d*7.4)*.34);
      gl_FragColor=vec4(c*on*smoothstep(1.,.6,d),1.);
      #include <colorspace_fragment>
    }`});
  const streak=new T.ShaderMaterial({uniforms:{on:{value:1},time:{value:0},at:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:flat,
    fragmentShader:`uniform float on,time,at;varying vec2 u;${fade}
      void main(){float x=abs(u.x-.5)*2.,y=1.-u.y;
        float glints=smoothstep(.42,.72,noise(vec2(u.x*5.+at,y*26.-time*2.3))*.6+noise(vec2(u.x*13.-at,y*61.+time*1.7))*.5);
        float w=.16+.55*y;
        gl_FragColor=vec4(vec3(1.,.70,.34)*on*glints*exp(-x*x/(w*w))*exp(-y*2.6)*.75,1.);
        #include <colorspace_fragment>
      }`});
  const squall=new T.ShaderMaterial({uniforms:{time:{value:0},at:{value:0},thick:{value:1},dark:{value:0},high:{value:3},gap:{value:new T.Vector3()}},transparent:true,depthWrite:false,vertexShader:flat,
    fragmentShader:`uniform float time,at,thick,dark,high;uniform vec3 gap;varying vec2 u;${fade}
      void main(){vec2 p=(u-.5)*2.;
        float veil=fbm(vec2(u.x*3.+p.y*.7+at,u.y*2.2+time*.22))*.7+fbm(vec2(u.x*17.+p.y*4.,u.y*3.-time*-1.1)+at)*.5;
        float a=smoothstep(1.,.28,length(p*vec2(1.,1.08))+.35*(veil-.55));
        // The rain has parted over the lamp you logged, even where this one's squall crosses it.
        a*=mix(1.,smoothstep(2.0,4.3,length((u-gap.xy)*vec2(9.5,7.4))+.9*(veil-.55)),gap.z);
        // Something dark carries the lamp. Until it is logged there is no telling what.
        vec2 q=(u-.5)*vec2(9.5,7.4)+vec2(0.,1.7);
        float soft=.55+.30*(veil-.55),hull=smoothstep(soft,-soft*.35,max(abs(q.x+.15)-1.35+.5*smoothstep(1.1,.0,q.y),abs(q.y-.42)-.34));
        float stem=smoothstep(.17,.02,abs(q.x))*smoothstep(.3,.9,q.y)*smoothstep(high,high-.25,q.y);
        float body=hull*.95;
        gl_FragColor=vec4(vec3(.056,.079,.108)*(.86+.32*veil)*(1.-.35*dark)*(1.-.60*max(body,stem*.7)),a*thick*(.90+.09*veil));
        #include <colorspace_fragment>
      }`});
  const make={moth:()=>vessel(),launch:()=>vessel(true),buoy:()=>({boat:buoy()}),marker:()=>({boat:marker()}),perch:()=>({boat:perch()})};
  const lamps=c.lamps.map((lamp,i)=>{
    const {boat,halo,lamp:bulb,update}=make[lamp.id]();
    if(halo)halo.visible=false;
    const holder=new T.Group();holder.add(boat);stage.add(holder);
    const glow=new T.Mesh(new T.PlaneGeometry(3.4,3.4),lampGlow.clone()),track=new T.Mesh(new T.PlaneGeometry(1.7,4.6),streak.clone()),veil=new T.Mesh(new T.PlaneGeometry(9.5,7.4),squall.clone());
    glow.renderOrder=9;track.renderOrder=7;veil.renderOrder=8;
    track.material.uniforms.at.value=veil.material.uniforms.at.value=i*7.3;
    stage.add(glow,track,veil);
    return {lamp,i,boat,bulb,update,holder,glow,track,veil,thick:1,top:new T.Vector3()};
  });

  // Glass: rain across the view, a dim rim, and fine lines engraved in it.
  const front_=new T.Scene(),flatCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const glass=new T.ShaderMaterial({uniforms:{time:{value:0},power:{value:0},px:{value:640}},transparent:true,depthTest:false,depthWrite:false,vertexShader:`varying vec2 u;void main(){u=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform float time,power,px;varying vec2 u;${fade}
      float streaks(vec2 p,float n,float speed){p.x+=p.y*.24;float col=floor(p.x*n),h=hash(vec2(col,n));
        float y=fract(p.y*(.35+.2*h)+time*speed*(.8+.4*h)+h*7.),x=fract(p.x*n)-.5;
        return smoothstep(.5,.1,abs(x))*smoothstep(0.,.05,y)*smoothstep(.26,.05,y)*step(.45,h);}
      void main(){
        float r=length(u),w=2./px;
        float rain=streaks(u,46.,1.5)*.5+streaks(u*1.4+3.,30.,1.1)*.4;
        vec4 c=vec4(vec3(.42,.52,.62)*rain*.17,rain*.05);
        // Cross with a gap in the middle, and a mark each degree or so.
        vec2 a=abs(u);
        float cross=max(smoothstep(w*1.3,w*.4,a.x)*step(.045,a.y),smoothstep(w*1.3,w*.4,a.y)*step(.045,a.x));
        float every=mix(.0952,.2326,power);
        vec2 tick=abs(fract(u/every+.5)-.5)*every;
        cross=max(cross,smoothstep(w*1.1,w*.3,tick.x)*step(a.y,.016)*step(.05,a.x));
        cross=max(cross,smoothstep(w*1.1,w*.3,tick.y)*step(a.x,.016)*step(.05,a.y));
        c=mix(c,vec4(.012,.016,.018,1.),cross*.86);
        // The tube closes in at the edge, with a little colour where it does.
        float shut=smoothstep(.80,.995,r);
        c.rgb+=vec3(.05,.02,.06)*smoothstep(.90,.97,r)*(1.-smoothstep(.97,.995,r));
        c=mix(c,vec4(.004,.007,.009,1.),shut);
        gl_FragColor=c;
        #include <colorspace_fragment>
      }`});
  const pane=new T.Mesh(new T.PlaneGeometry(2,2),glass);pane.frustumCulled=false;front_.add(pane);

  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"});
  renderer.autoClear=false;
  const canvas=renderer.domElement,caption=document.createElement("div"),read=document.createElement("div");
  caption.className="cross";read.className="reading";caption.setAttribute("role","status");
  const sight=new T.Vector3();
  let hold=null,size=0,prev=-9,mode="",power=null,aim=null,cost=0,pace=0;
  // Drag the view, as if the tube were in your hand. A wheel changes eyepiece.
  let point=()=>{},turn=()=>{};
  canvas.addEventListener("pointerdown",e=>{if(!e.button){hold=[e.pointerId,e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);canvas.classList.add("held")}});
  canvas.addEventListener("pointermove",e=>{
    if(!hold||hold[0]!==e.pointerId)return;
    const k=camera.fov*Math.PI/180/canvas.clientHeight;
    point(-(e.clientX-hold[1])*k*1.05,(e.clientY-hold[2])*k);hold=[e.pointerId,e.clientX,e.clientY];
  });
  for(const end of ["pointerup","pointercancel"])canvas.addEventListener(end,()=>{hold=null;canvas.classList.remove("held")});
  canvas.addEventListener("wheel",e=>{e.preventDefault();turn(e.deltaY<0?1:0)},{passive:false});

  return (mount,s,t,move,changePower)=>{
    point=move;turn=changePower;
    if(canvas.parentNode!==mount){mount.prepend(canvas);mount.append(caption,read);mode=""}
    const wide=Math.round(mount.clientWidth*Math.min(devicePixelRatio,2,900/Math.max(1,mount.clientWidth)));
    if(wide&&wide!==size){size=wide;renderer.setSize(size,size,false);glass.uniforms.px.value=size;mode=""}
    const key=[s.aim,s.power,s.sight,s.logged,s.reduced].join();
    const now=performance.now()/1000,dt=Math.min(.2,now-prev);
    if(key===mode&&(now-prev<pace||s.reduced&&power===s.power))return;
    prev=now;
    const settled=s.reduced||power===null||mode==="";
    power=settled?s.power:power+(s.power-power)*Math.min(1,dt*7);if(Math.abs(power-s.power)<.002)power=s.power;
    aim=settled?[...s.aim]:aim.map((v,i)=>v+(s.aim[i]-v)*Math.min(1,dt*(hold?30:11)));
    mode=power===s.power?key:key+"~";
    const night=Math.min(1,s.elapsed/2700)*.8,k=drift(s),shake=s.reduced?0:(1-power*.55)*.0006;
    camera.fov=field[0]*(field[1]/field[0])**power;
    camera.rotation.set(aim[1]+shake*Math.sin(t*1.7),-aim[0]+shake*Math.sin(t*1.23+2),0);
    camera.updateProjectionMatrix();
    swell.clock.value=t;swell.dark.value=night;
    glass.uniforms.time.value=s.reduced?.4:t;glass.uniforms.power.value=power;
    cloud.material.color.setScalar(1.15-.6*night);
    stage.fog.color.copy(haze).multiplyScalar(1-.35*night);stage.background.copy(stage.fog.color);
    land(t);
    const pick=s.logged.length?s.sight:-1;
    swell.hull.value.z=0;
    for(const o of lamps){
      const [x,z]=afloat(c,o.i,k),solid=o.lamp.id==="perch",boat=o.lamp.id==="moth"||o.lamp.id==="launch";
      if(solid)o.holder.position.set(x,0,z);
      else{
        const r=ride(x,z,t,o.lamp.id==="launch"),loose=o.lamp.id==="marker"?2.2:1.4;
        o.holder.position.set(x,boat?r.y:surge(x,z,t)+(o.lamp.id==="buoy"?.05:.02),z);
        // Boats lie to the wind side on to the station; marks swing loose.
        o.holder.rotation.set(r.roll*(boat?1:loose),boat?r.yaw+(o.lamp.id==="launch"?.35:0):.4,r.pitch*(boat?1:loose),"YXZ");
      }
      o.update?.(t);o.boat.userData.update?.(t);
      // Nothing of the hull shows before its squall has begun to part.
      const lit=s.reduced||flashing(o.lamp.pulse,t%(8*.55*1.35)/1.35);
      if(o.bulb)o.bulb.material.color.setHex(lit?0xfff3c8:0x5a3014);
      const top=o.top.set(o.lamp.id==="moth"||o.lamp.id==="launch"?.2:o.lamp.id==="marker"?.09:0,o.lamp.id==="perch"?3.12:o.lamp.id==="buoy"?2.6:o.lamp.id==="marker"?1.28:3.2,0);
      o.holder.updateMatrixWorld();o.holder.localToWorld(top);
      o.glow.position.copy(top);o.glow.quaternion.copy(camera.quaternion);o.glow.scale.setScalar(1.25-.35*power);
      o.glow.material.uniforms.on.value=lit?1:.055;
      o.track.position.set(top.x,.12,z+2.5);o.track.rotation.set(-Math.PI/2+.12,0,0);
      o.track.material.uniforms.on.value=lit?1:.05;o.track.material.uniforms.time.value=t;
      const clear=s.logged.includes(o.i);
      o.thick=settled&&mode!==""?+!clear:o.thick+(+!clear-o.thick)*Math.min(1,dt*1.6);
      o.holder.visible=o.thick<.96;
      o.veil.material.uniforms.thick.value=o.thick;o.veil.visible=o.thick>.01;
      o.veil.material.uniforms.high.value=top.y;o.veil.material.uniforms.time.value=t;o.veil.material.uniforms.dark.value=night;
      o.veil.quaternion.copy(camera.quaternion);
      o.veil.position.set(x,1.7,z).lerp(camera.position,.055);
      if(o.i===pick&&boat)swell.hull.value.set(x,z,1);
    }
    const chosen=lamps.find(o=>o.i===pick);
    for(const o of lamps){
      // The logged lamp owns the close view: any other near it burns low.
      if(chosen&&o!==chosen&&!s.logged.includes(o.i)){o.glow.material.uniforms.on.value*=1-.72*power;o.track.material.uniforms.on.value*=1-.86*power}
      const gap=o.veil.material.uniforms.gap.value;
      if(!chosen||o===chosen){gap.z=0;continue}
      // Where the line of sight to the chosen lamp passes through this veil.
      const [x,z]=afloat(c,pick,k),far=o.veil.position.distanceTo(camera.position);
      sight.set(x,1.7,z).sub(camera.position).normalize().multiplyScalar(far).add(camera.position);
      o.veil.updateMatrixWorld();o.veil.worldToLocal(sight);
      gap.set(.5+sight.x/9.5,.5+sight.y/7.4,1-chosen.thick);
    }
    const start=performance.now();
    renderer.clear();renderer.render(stage,camera);renderer.render(front_,flatCamera);
    // A machine that can't keep up draws the view less often, not worse.
    cost=cost*.8+(performance.now()-start)*.2;pace=cost>45?.16:cost>22?.07:.028;
    const words=onCross(c,s.aim,k,s.logged);
    if(caption.textContent!==words)caption.textContent=words;
    const angle=reading(s.aim);if(read.textContent!==angle)read.textContent=angle;
  };
}

export function eyepiece(photo,c){
  let view=null;
  return (s,t,aim,power)=>{
    const mount=document.getElementById("finder");
    if(!mount)return;
    view??=build(photo,c);
    view(mount,s,t,aim,power);
  };
}
