// The moving half of the optical interlock: five mirrors on turntables, two
// pickups, the lamps in the ports, and the beam that joins them up.
import * as T from "../../vendor/three.module.min.js";
import {trace} from "./case.js";
import {fan} from "./instruments.js";
import {assemble,at,turned,trim,shadows,steel,brass,black,backing,silvered,edge,white} from "./trim.js";

const pitch=.16,corners=14;
// Heights off the face of the panel. The beam runs at the height of the middle
// of each mirror, and clears the pickups and the bare posts.
const deck=.0265,run=.036;
// A slab of plate glass on edge in two clips, silvered along the face that
// works. Its long side is the mirror you see from the front of the board.
function slab(){
  return assemble([
    [new T.BoxGeometry(.112,.0052,.021),silvered,at(0,.0034,.0115)],
    [new T.BoxGeometry(.112,.0014,.021),edge,at(0,.0067,.0115)],
    [new T.BoxGeometry(.114,.0060,.0195),backing,at(0,-.0022,.0108)],
    ...[-1,1].flatMap(s=>[
      [new T.BoxGeometry(.0085,.0185,.0235),steel,at(s*.0530,0,.0118)],
      [new T.CylinderGeometry(.0030,.0030,.0022,18).rotateX(Math.PI/2),brass,at(s*.0530,0,.0245)],
      [new T.BoxGeometry(.0044,.0008,.0006),black,at(s*.0530,0,.0257,0,0,.6)],
    ]),
    // The pointer that says which way it is set.
    [new T.BoxGeometry(.0030,.016,.0012),white,at(0,-.0245,.0008)],
  ]);
}

export function interlock(c,reflection){
  const {posts,cells,entry,exit}=c.board,group=new T.Group();
  group.name="optics";group.position.set(3.2555,1.404,.379);group.rotation.y=-Math.PI/2;
  const spot=k=>[(k%5-2)*pitch,(2-Math.floor(k/5))*pitch];
  const finish=(rough,lens)=>trim(reflection,rough,lens);
  const add=(geometry,material,x=0,y=0,z=0)=>{const m=new T.Mesh(geometry,material);m.name="optics";m.position.set(x,y,z);group.add(m);return m};

  // What stands still: a turntable for each mirror and a collar for each pickup.
  const fixed=[];
  for(const k of posts){
    const [x,y]=spot(k);
    fixed.push([turned([[.0605,0],[.0605,.0125],[.0590,.0145],[.0560,.0145],[.0545,.0125]]),steel,at(x,y,0)],
      [turned([[.0545,.0100],[.0530,.0240],[.0510,.0262],[0,.0262]]),black,at(x,y,0)]);
    // Three stops: clear, and a tick for each way it will go.
    for(const a of [0,Math.PI/4,-Math.PI/4])fixed.push([new T.BoxGeometry(.0016,.0060,.0005),white,at(x+.0575*Math.sin(a),y-.0575*Math.cos(a),.0148,0,0,a)]);
  }
  for(const k of cells){
    const [x,y]=spot(k);
    fixed.push([turned([[.0520,0],[.0520,.0100],[.0500,.0170],[.0470,.0205],[.0430,.0215],[.0405,.0200],[.0400,.0140]]),brass,at(x,y,0)]);
    for(let i=0;i<4;i++)fixed.push([new T.CylinderGeometry(.0024,.0024,.0020,6).rotateX(Math.PI/2),steel,at(x+.0465*Math.cos(Math.PI/4+i*Math.PI/2),y+.0465*Math.sin(Math.PI/4+i*Math.PI/2),.0212)]);
  }
  add(assemble(fixed),finish());

  group.add(shadows(.054,[...posts,...cells].map(k=>at(...spot(k),.0012))));

  const mirrors=posts.map(k=>{const [x,y]=spot(k);return add(slab(),finish(1),x,y,deck)});
  // Each mirror is geared to a knob on the desk below. The bar across the top
  // of the knob always lies the way the mirror does.
  const knobs=posts.map((_,i)=>add(assemble([
    [new T.BoxGeometry(.078,.0075,.0125),black,at(0,.0036,0)],
    [new T.BoxGeometry(.070,.0012,.0024),white,at(0,.0078,0)],
    [new T.CylinderGeometry(.0085,.0095,.0095,24),steel,at(0,.0046,0)],
  ]),finish(2),(i-2)*.236,-.3632,.2525));
  // Amber glass that turns green when it has enough light.
  const dome=()=>assemble([[turned([[.0410,.0130],[.0350,.0190],[.0260,.0228],[.0140,.0250],[0,.0256]]),[.10,.055,.010,.0]]]);
  const pickups=cells.map(k=>add(dome(),finish(3,.041),...spot(k),0));
  const port=()=>assemble([[turned([[.0190,.0490],[.0170,.0520],[.0100,.0542],[0,.0548]],32),[.05,.06,.07,0]],
    [turned([[.0235,.0380],[.0235,.0525],[.0222,.0538],[.0200,.0538],[.0188,.0524],[.0188,.0500]],40),black]]);
  const source=add(port(),finish(2,.0195),-.457,(2-entry)*pitch,0),target=add(port(),finish(2,.0195),.457,(2-exit)*pitch,0);

  // All of the beam is drawn at once, so where it turns a corner it is no
  // brighter than where it runs straight.
  const path=()=>Array.from({length:corners},()=>new T.Vector2());
  const uniforms={red:{value:path()},green:{value:path()},blue:{value:path()},count:{value:0},split:{value:0},lose:{value:new T.Vector3()}};
  const beam=new T.Mesh(new T.PlaneGeometry(1.06,1.0),new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec2 red[${corners}],green[${corners}],blue[${corners}];uniform vec3 lose;uniform int count;uniform float split;varying vec2 u;
      float off(vec2 a,vec2 b){vec2 p=u-a,q=b-a;return length(p-q*clamp(dot(p,q)/max(dot(q,q),1e-7),0.,1.));}
      void main(){
        vec3 d=vec3(9.);
        for(int i=1;i<${corners};i++){
          if(i>=count)break;
          d.g=min(d.g,off(green[i-1],green[i]));
          if(split>.5){d.r=min(d.r,off(red[i-1],red[i]));d.b=min(d.b,off(blue[i-1],blue[i]));}
        }
        // Never thinner than the screen can draw.
        float px=length(vec2(dFdx(u.x),dFdy(u.y))),w=max(split>.5?.0021:.0024,px*.62);
        vec3 core=exp(-d*d/(w*w)),halo=exp(-d*d/(.010*.010))*.20+exp(-d/.017)*.12;
        // A beam that misses the port goes out in the dark edge of the board.
        float end=lose.z>.5?smoothstep(0.,.075,distance(u,lose.xy)):1.;
        vec3 c=split>.5?vec3(1.,.13,.10)*(core.r*.8+halo.r)+vec3(.16,1.,.26)*(core.g*.6+halo.g)+vec3(.17,.33,1.)*(core.b*.95+halo.b)
          :vec3(.70,1.,1.)*core.g*1.1+vec3(.07,.72,.86)*halo.g*1.5;
        gl_FragColor=vec4(c*end,1.);
      }`}));
  beam.position.z=run;beam.renderOrder=3;beam.raycast=()=>{};group.add(beam);

  // Down to the corners, then stopped at the collar of a port or the last line
  // of the grid.
  function lay(slot,points,misses){
    const bends=points.filter((p,i)=>{
      if(!i||i===points.length-1)return true;
      const [a,b]=[points[i-1],points[i+1]];
      return Math.abs((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]))>1e-6;
    }).slice(0,corners);
    const n=bends.length;
    bends.forEach(([x,y],i)=>{
      if(!i)x=Math.max(x,-2.857+2+.13);
      else if(i===n-1){x=misses?Math.max(-.62,Math.min(4.62,x)):Math.min(x,4.857-.13);y=Math.max(-.62,Math.min(4.62,y))}
      slot.value[i].set((x-2)*pitch,(2-y)*pitch);
    });
    for(let i=n;i<corners;i++)slot.value[i].copy(slot.value[n-1]);
    return n;
  }
  const glow=(mesh,r,g,b)=>mesh.material.uniforms.glow.value.setRGB(r,g,b);
  const settled=mirrors.map(()=>null);
  function set(s,dt){
    const wrong=s.fitted&&s.lens!==c.batch,found=trace(c.board,s.mirrors),live=k=>s.fitted&&!wrong&&found.lit.has(k);
    if(s.fitted)glow(source,.10,.82,.95);else glow(source,.004,.03,.05);
    if(live(cells[0])&&live(cells[1])&&found.ok)glow(target,.08,.85,.24);else glow(target,.42,.17,.02);
    pickups.forEach((m,i)=>live(cells[i])?glow(m,.05,.62,.17):glow(m,.30,.135,.012));
    beam.visible=s.fitted;
    if(s.fitted){
      const last=found.points.at(-1),misses=!(last[0]===5&&last[1]===exit);
      uniforms.count.value=lay(uniforms.green,found.points,misses);uniforms.split.value=+wrong;
      if(wrong){
        // Each colour drifts a little further out at every step.
        const spread=k=>fan(found.points,k).filter((p,i,all)=>!i||Math.hypot(p[0]-all[i-1][0],p[1]-all[i-1][1])>.001);
        const [r,g,b]=[.042,0,-.042].map(spread);
        uniforms.count.value=Math.max(lay(uniforms.red,r,true),lay(uniforms.green,g,true),lay(uniforms.blue,b,true));
      }
      const e=uniforms.green.value[corners-1];uniforms.lose.value.set(e.x,e.y,+(misses||wrong));
    }
  }
  // Turn each mirror to where it was put. Clear lies it down below the beam.
  const angles=[0,Math.PI/4,-Math.PI/4];
  function turn(s,dt){
    let moving=false;
    mirrors.forEach((m,i)=>{
      const goal=[angles[s.mirrors[i]],s.mirrors[i]?1:.22];
      const now=settled[i]??=[...goal];
      now.forEach((v,n)=>{const left=goal[n]-v;if(!left)return;moving=true;now[n]=Math.abs(left)<.004?goal[n]:v+left*Math.min(1,dt*13)});
      m.rotation.z=now[0];m.scale.z=now[1];knobs[i].rotation.y=now[0];
    });
    return moving;
  }
  const lights=(s,k)=>s.fitted&&s.lens===c.batch&&trace(c.board,s.mirrors).lit.has(k);
  return {group,set,turn,lights};
}
