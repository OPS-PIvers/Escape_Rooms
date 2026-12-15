import * as T from "../../vendor/three.module.min.js";
import {sectorName} from "./case.js";
import {readings} from "./transit.js";
import {pulseAt,slot} from "./signals.js";

const v=(...xyz)=>new T.Vector3(...xyz);
const east=-Math.PI/2;

function register(part,w,h,p,angle,label){
  const plate=label(part,w,h,1880,p,[0,angle,0],()=>{});
  const map=plate.material.map;
  const ctx=map.image.getContext("2d");
  let last;
  return (key,paint)=>{
    if(key===last)return;
    last=key;
    const height=1000*h/w;
    ctx.fillStyle="#111a1b";
    ctx.fillRect(0,0,1000,height);
    ctx.fillStyle="#ffe5a1";ctx.font="bold 80px monospace";
    paint(ctx,height/2);
    map.needsUpdate=true;
  };
}

// Warm standby light and one timed burst on transmission. Grazing rays
// pick up more of the cut rings. The backing lens is the baked glass.
function pilotLight(part,mount){
  const bulb=mount(part,new T.SphereGeometry(.062,32,20),0xffbf68,1.532,1.721,5.437);
  const strength={value:0};
  const glass=new T.Mesh(new T.CircleGeometry(.342,80),new T.ShaderMaterial({
    uniforms:{strength},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 p;
      varying vec3 eye;
      void main(){
        p=2.*uv-1.;
        vec4 world=modelMatrix*vec4(position,1.);
        eye=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      uniform float strength;
      varying vec2 p;
      varying vec3 eye;
      void main(){
        vec3 dir=normalize(eye);
        float r=length(p),band=fract(14.25*r-.07);
        float glow=exp(-3.7*length(p+.29*dir.zy));
        float prism=.32+.68*pow(1.-band,3.);
        float intensity=glow*(.77+.48*prism)+.41*prism;
        vec3 light=mix(vec3(1.,.43,.10),vec3(.72,1.,.98),smoothstep(.28,.8,strength));
        gl_FragColor=vec4(light*intensity*strength,1.-smoothstep(.93,1.,r));
      }`
  }));
  glass.position.set(1.533,1.721,5.437);
  glass.rotation.y=east;
  part.add(glass);
  return (s,flashing)=>{
    bulb.material.color.setHex(s.signal==="bell"?0x233439:flashing?0xf2ffff:s.signal?0x95d9cc:0xffbd68);
    strength.value=s.signal==="bell"?0:flashing?1.15:s.signal?.49:.25;
  };
}

export function relay(parts,{mount,label,hand,pivot}){
  const xAxis=v(1,0,0),zAxis=v(0,0,1);
  const lamp=pilotLight(parts.signal,mount);
  const panel=register(parts.signal,.567,.061,v(1.445,1.058,5.437),east,label);
  const line=register(parts.report,.609,.081,v(1.432,.918,6.595),Math.PI,label);
  const meters=[-1,1].map(s=>hand("signal",v(1.607,1.295,5.437+.296*s),east,.069,.0033,0xb21e12));
  const sector=[-1,1].map(s=>v(1.45,1.023,5.437+.466*s));
  const channels=[0,1,2].map(i=>{
    const x=1.697-i*.265;
    const meter=hand("report",v(x,1.405,6.82),Math.PI,.073,.0036,0xb61a0c);
    const lights=[-1,0,1].map(j=>mount(parts.report,new T.SphereGeometry(.011,16,8),0xf2cd87,x-.054*j,1.202,6.835));
    return {meter,lights,axis:v(x,1.101,6.836),value:0};
  });
  const bellPivot=v(-1.432,1.699,6.935);
  const telescope=parts["mov-survey"],centre=v(1.922,1.536,-2.634);
  const phi=.067;
  const sightDials=[-.16,.16].map(x=>v(1.922+x*Math.cos(phi)+.12*Math.sin(phi),1.331,-2.634-x*Math.sin(phi)+.12*Math.cos(phi)));
  const barrelAxis=v(Math.sin(phi),0,Math.cos(phi));
  const aim=[1,1],angles=new T.Euler(0,0,0,"YXZ");
  let lastReply="",lastSignal=null,elapsed=6,lastSector=0,lastKey=-1,depth=0;
  return function animate(s,dt,step){
    const transmit=s.signal!==lastSignal&&s.signal;
    if(transmit)elapsed=0;
    lastSignal=s.signal;
    const clip=s.signal==="bell"?3.2:6*slot;
    elapsed=step(elapsed,clip,1);
    const flashing=s.signal==="beam"&&elapsed<clip&&pulseAt(s.answer,elapsed)!==-1;
    lamp(s,flashing);
    const pull=s.signal==="bell"&&elapsed<clip?.32*Math.sin(8.6*elapsed)*Math.exp(-1.18*elapsed):0;
    pivot(parts["mov-clapper"],bellPivot,zAxis,pull);
    if(lastReply!==s.answer||transmit){
      lastKey=transmit?3:lastReply.length>s.answer.length?2:Number(s.answer.at(-1));
      lastReply=s.answer;depth=.016;
    }
    depth=step(depth,0,.085);
    for(let i=0;i<4;i++)parts["mov-pulse"+i].position.x=i===lastKey?depth:0;
    lastSector=step(lastSector,s.sector,13);
    sector.forEach((pos,i)=>pivot(parts["mov-sector"+i],pos,xAxis,(lastSector-4)*.44));
    const pair=s.signal==="transit"?readings(s.specimen,s.tilt):null;
    meters[0](pair?-1.77+pair[0]*.035:flashing?1.71:-1.86+s.answer.length*.5);
    meters[1](pair?-1.77+pair[1]*.035:s.signal==="beam"?1.68:-1.77+lastSector*.44);
    const word=sectorName(s.sector);
    panel(word+s.answer+s.signal,(g,y)=>{
      g.fillStyle=s.signal?"#94e6de":"#ffc876";g.fillText(word,102,y+4);
      if(pair){
        g.fillText("A "+pair[0]+"   B "+pair[1],618,y+4);
        return;
      }
      for(let i=0;i<6;i++){
        const x=283+i*124;
        const dash=s.answer[i]==="1";
        g.fillStyle=s.answer[i]?(s.signal?"#9bffdf":"#ffe2aa"):"#3a4646";
        if(dash)g.fillRect(x-44,y-11,88,22);
        else {g.beginPath();g.arc(x,y,18,0,Math.PI*2);g.fill()}
      }
    });
    const draft=s.finding===null?"NO REPORT":["GLASS","MOUNT","TRIAL"][s.finding];
    const status=s.signal==="transit"?"WIRE / IN USE":(s.signal?"SENT":s.finding===null?"HOLD":"DRAFT")+" / "+draft;
    line(status,(g,y)=>{g.font="bold 73px monospace";g.fillText(status,500,y+4)});
    channels.forEach((ch,i)=>{
      const selected=s.finding===i;
      ch.value=step(ch.value,+selected,5);
      ch.meter(-1.77+ch.value*3.32);
      pivot(parts["mov-wire"+i],ch.axis,zAxis,.7-1.4*ch.value);
      const live=selected?(s.signal&&s.signal!=="transit"?2:1):0;
      ch.lights.forEach((light,j)=>light.material.color.setHex([0xffac4d,0xff4833,0x74ffc2][j]).multiplyScalar(live===j?1:.052));
    });
    aim[0]=step(aim[0],s.az,5);
    aim[1]=step(aim[1],s.alt,5);
    angles.set((1-aim[1])*.097,(1-aim[0])*.163,0);
    telescope.quaternion.setFromEuler(angles);
    telescope.position.copy(centre).applyQuaternion(telescope.quaternion).negate().add(centre);
    sightDials.forEach((pos,i)=>pivot(parts["mov-sight"+i],pos,barrelAxis,(1-aim[i])*.76));
  };
}
