// The north shore, the western rocks and the marks on the water, modelled for
// the survey telescope. One unit is a little under two metres. Everything is
// built from stones, slates and displaced rock, so it holds up at high power.
import * as T from "../../vendor/three.module.min.js";
import {column,rows,west} from "./horizon.js";

const V=(x,y,z)=>new T.Vector3(x,y,z),up=V(0,1,0);
let seed=7;
const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const jitter=k=>(rnd()-.5)*2*k;
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const cell=(x,y,z)=>{const n=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return n-Math.floor(n)};
function noise(x,y,z=0){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=n=>n*n*(3-2*n),u=f(x-i),v=f(y-j),w=f(z-k),mix=(a,b,t)=>a+(b-a)*t;
  const face=n=>mix(mix(cell(i,j,n),cell(i+1,j,n),u),mix(cell(i,j+1,n),cell(i+1,j+1,n),u),v);
  return mix(face(k),face(k+1),w);
}
const ridged=(x,y,z)=>1-Math.abs(noise(x,y,z)*2-1);

// The waterline, the same curve the breakers follow in soundings.js.
const waterline=x=>-69.3-(.5*Math.sin(x*.31+1)+.28*Math.sin(x*.83)+.16*Math.sin(x*2.1+.6));
function ground(x,z){
  const u=waterline(x)-z;
  if(u<0)return u*.5;
  let y=.62*smooth(0,1.1,u)+.10*Math.max(0,u-1)+.16*noise(x*1.3,z*1.3)*smooth(.2,1.5,u);
  y+=smooth(9,52,u)*(12.5+5.5*Math.sin(x*.071+1.9)+3.4*Math.sin(x*.19+.4))+smooth(4,20,u)*2.3*noise(x*.16+9,z*.13);
  y+=smooth(10,30,u)*(1.5*ridged(x*.23,z*.2,1)+.5*noise(x*.8,z*.8));
  // Level ground under the chapel and the kiln, and the quarry cut into the hill.
  for(const [cx,r] of [[-column,2.9],[column,2.6]]){
    const k=1-smooth(r*.75,r*1.35,Math.hypot(x-cx,(u-3.6)*.9));y+=(.92-y)*k;
  }
  // A shoulder of the hill stands forward here, and the quarry is a bite out
  // of it: turf comes down on both sides and closes over the top.
  const back=waterline(0)-z,wide=Math.abs(x+.22*Math.sin(z*2.3)+.10*Math.sin(z*6.1));
  y+=2.75*smooth(4.3,7.4,back)*(1-smooth(10,21,back))*(1-smooth(4.1,9.5,Math.abs(x)))*(.80+.26*noise(x*1.1,z*1.1,4)+.12*noise(x*2.7,z*2.7,6));
  const inside=1-smooth(2.95,3.65,wide),cut=smooth(.4,1.2,u)*(1-smooth(7.5,8.1,back));
  y+=(.78+.07*noise(x*3,z*3)-y)*inside*cut;
  return y;
}
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function terrain(){
  const nx=250,nz=104,pos=[],col=[],idx=[];
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const x=-46+88*i/nx,z=-67.6-62*(j/nz)**2.1;pos.push(x,ground(x,z),z);
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;idx.push(a,a+1,b,b,a+1,b+1)}
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const n=g.attributes.normal;
  for(let i=0;i<pos.length;i+=3){
    const [x,y,z]=[pos[i],pos[i+1],pos[i+2]],flat=n.getY(i/3),patch=noise(x*.7,z*.7,3),fine=noise(x*3.1,z*3.1,5);
    const rock=[.115+.05*fine,.117+.05*fine,.120+.05*fine],turf=lerp([.060,.082,.046],[.094,.090,.052],fine),heather=[.078+.03*fine,.052,.058];
    let c=lerp(turf,heather,smooth(.45,.7,patch)*smooth(1.6,4,y));
    c=lerp(c,rock,Math.max(1-smooth(.62,.84,flat),smooth(.62,.8,fine)*.55));
    c=lerp([.026,.030,.034],lerp([.070,.056,.028],c,smooth(.42,.62,y)),smooth(.12,.34,y));
    const bare=(1-smooth(2.8,3.3,Math.abs(x)))*(1-smooth(5.4,6.2,waterline(x)-z))*smooth(.6,1.2,waterline(x)-z);
    c=lerp(c,[.20+.05*fine,.198+.05*fine,.19+.05*fine],bare*.8);
    // Grass holds the steep sides of the quarry together.
    const flank=(1-smooth(8,10,Math.abs(x)))*smooth(3.9,5,waterline(0)-z)*(1-smooth(9.5,12,waterline(0)-z));
    c=lerp(c,lerp(turf,rock,.45*smooth(.5,.75,fine)),flank*(1-bare)*.85);
    col.push(...c);
  }
  g.setAttribute("color",new T.Float32BufferAttribute(col,3));
  return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,metalness:0}));
}

// Loose stones, slates and blocks, drawn together.
class Pile{
  list=[];
  put(m,w,h,d,tone){this.list.push([m.clone().scale(V(w,h,d)),tone])}
  // A wall in its own plane, facing +z, laid in broken courses.
  wall(frame,{w,h,from=0,sw=.25,sh=.13,thick=.16,tone,inside=()=>true,taper=0,rough=.012}){
    for(let y=from,row=0;y<h;row++){
      const rise=sh*(.82+.36*rnd());
      let x=-w/2-(row%2)*sw*.5;
      while(x<w/2){
        const run=sw*(.62+.76*rnd()),a=Math.max(x,-w/2),b=Math.min(x+run,w/2);x+=run;
        const mid=(a+b)/2,ym=y+rise/2;
        if(b-a<.03||ym>h||!inside(mid,ym))continue;
        const k=1-taper*ym;
        this.put(frame.clone().multiply(new T.Matrix4().compose(V(mid*k,ym,-ym*taper*w*.5+jitter(rough)),new T.Quaternion().setFromEuler(new T.Euler(jitter(.02),jitter(.03),jitter(.015))),V(1,1,1))),(b-a)*k-.012,rise-.011,thick,shade(tone));
      }
      y+=rise;
    }
  }
  // One pitch of a roof: rows of slates lapped from the eaves up.
  roof(frame,{w,run,tone}){
    const step=.105;
    for(let r=0;r*step<run;r++)for(let x=-w/2-(r%2)*.06;x<w/2;x+=.125){
      this.put(frame.clone().multiply(new T.Matrix4().compose(V(x+.06,.018+jitter(.003),-r*step),new T.Quaternion().setFromEuler(new T.Euler(.10+jitter(.02),0,jitter(.012))),V(1,1,1))),.118,.012,.17,shade(tone));
    }
  }
  // A dry-stone dyke that follows the ground.
  dyke(points,h=.42){
    for(let i=1;i<points.length;i++){
      const [x0,z0]=points[i-1],[x1,z1]=points[i],len=Math.hypot(x1-x0,z1-z0),yaw=-Math.atan2(z1-z0,x1-x0);
      for(let d=0;d<len;d+=.2)for(let y=0;y<h;y+=.105){
        if(y>h-.12&&rnd()<.3)continue;
        const t=(d+jitter(.05))/len,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;
        this.put(new T.Matrix4().compose(V(x,ground(x,z)+y+.03,z),new T.Quaternion().setFromEuler(new T.Euler(jitter(.1),yaw+jitter(.15),jitter(.1))),V(1,1,1)),.19+jitter(.04),.105,.2,shade([.115,.118,.12]));
      }
    }
  }
  mesh(){
    const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.9}),this.list.length),c=new T.Color();
    this.list.forEach(([matrix,tone],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,c.setRGB(...tone))});
    m.frustumCulled=false;return m;
  }
}
const shade=tone=>{const k=.78+.44*rnd();return tone.map(v=>v*k)};
const at=(x,y,z,yaw=0,pitch=0,roll=0)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,"YXZ")),V(1,1,1));
const matt=(color,rough=.8,metal=0)=>new T.MeshStandardMaterial({color,roughness:rough,metalness:metal});
const glow=(color,k=1)=>{const m=new T.MeshBasicMaterial({color});m.color.multiplyScalar(k);return m};
function rod(parent,m,a,b,r,r2=r,n=10){
  const p=V(...a),q=V(...b),d=q.clone().sub(p),o=new T.Mesh(new T.CylinderGeometry(r2,r,d.length(),n),m);
  o.position.lerpVectors(p,q,.5);o.quaternion.setFromUnitVectors(up,d.normalize());parent.add(o);return o;
}
function box(parent,m,x,y,z,w,h,d,yaw=0,pitch=0,roll=0){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.rotation.set(pitch,yaw,roll,"YXZ");parent.add(o);return o;
}

function chapel(stones,scene){
  const x=-column,z=waterline(x)-3.7,F=at(x,.9,z,.62),lime=[.40,.405,.40],w=1.9,len=3.1,eaves=1.3,ridge=2.42;
  const g=new T.Group();g.applyMatrix4(F);scene.add(g);
  const dark=matt(0x2b3238,1),slate=[.075,.086,.098];
  // Solid behind the stones, so no daylight shows between them.
  const s=new T.Shape([new T.Vector2(-w/2+.09,-.3),new T.Vector2(w/2-.09,-.3),new T.Vector2(w/2-.09,eaves-.02),new T.Vector2(0,ridge-.10),new T.Vector2(-w/2+.09,eaves-.02)]);
  const core=new T.Mesh(new T.ExtrudeGeometry(s,{depth:len-.24,bevelEnabled:false}),dark);core.position.z=-len/2+.12;g.add(core);
  const pitch=Math.atan2(ridge-eaves,w/2),slope=Math.hypot(ridge-eaves,w/2)+.14;
  const front=F.clone().multiply(at(0,0,len/2-.06)),flank=F.clone().multiply(at(w/2-.06,0,0,Math.PI/2)),far=F.clone().multiply(at(-w/2+.06,0,0,-Math.PI/2));
  stones.wall(front,{w,h:ridge+.1,from:-.3,tone:lime,inside:(a,y)=>y<eaves+(1-Math.abs(a)/(w/2))*(ridge-eaves)+.05&&!(Math.abs(a)<.22&&y<.62)&&!(a*a+(y-.62)**2<.05)&&!(Math.abs(a)<.10&&y>1.16&&y<1.62)});
  const lancet=(a,y)=>[-.95,0,.95].some(c=>Math.abs(a-c)<.11&&y>.48&&y<.98);
  stones.wall(flank,{w:len,h:eaves,from:-.3,tone:lime,inside:(a,y)=>!lancet(a,y)});
  stones.wall(far,{w:len,h:eaves,from:-.3,tone:lime});
  for(const q of [-1,1]){
    const M=F.clone().multiply(at(q*(w/2+.07),eaves-.09,0,q*Math.PI/2)).multiply(at(0,0,0,0,pitch));
    stones.roof(M,{w:len+.12,run:slope,tone:slate});
  }
  for(let i=0;i<15;i++)stones.put(F.clone().multiply(at(0,ridge+.045,-len/2+.08+i*.212)),.15,.07,.205,shade([.12,.125,.13]));
  // Windows: one candle in a jar behind the middle lancet, and the west light.
  for(const c of [-.95,0,.95])box(g,c===0?glow(0xff9a45,.55):glow(0x2c3640,.35),w/2-.10,.73,-c,.02,.5,.22);
  box(g,glow(0xff9a45,.34),0,1.39,len/2-.1,.2,.46,.02);box(g,matt(0x6a4a30),0,.36,len/2-.09,.46,.92,.03);
  // Bellcote on the seaward gable.
  for(const q of [-1,1])for(let i=0;i<4;i++)stones.put(F.clone().multiply(at(q*.2,ridge+.1+i*.12,len/2-.16)),.16,.115,.2,shade(lime));
  stones.put(F.clone().multiply(at(0,ridge+.6,len/2-.16)),.66,.08,.28,shade([.16,.165,.17]));
  stones.put(F.clone().multiply(at(0,ridge+.70,len/2-.16)),.34,.12,.24,shade(lime));
  const bell=new T.Mesh(new T.LatheGeometry([[0,.2],[.03,.19],[.055,.1],[.075,.03],[.095,0]].map(p=>new T.Vector2(...p)),18),matt(0x5b4a2a,.45,.7));bell.position.set(0,ridge+.28,len/2-.16);g.add(bell);
  // The burial ground: a dyke round it and a few leaning stones.
  const at2=(a,b)=>{const p=V(a,0,b).applyMatrix4(F);return [p.x,p.z]};
  stones.dyke([at2(-1.7,2.6),at2(-.35,2.7)]);stones.dyke([at2(.35,2.7),at2(2.7,2.5),at2(2.75,-1.9)]);stones.dyke([at2(-1.7,2.6),at2(-1.8,-1.6)]);
  for(const [a,b,h,r] of [[1.5,1.7,.42,.12],[1.9,1.0,.5,-.1],[2.2,.1,.36,.2],[1.55,.35,.44,-.05],[2.15,1.9,.4,.07],[-1.2,1.9,.38,-.14]]){
    const [px,pz]=at2(a,b);stones.put(at(px,ground(px,pz)+h/2-.03,pz,.62+jitter(.2),jitter(.1),r),.22,h,.06,shade([.13,.135,.14]));
  }
}
// The worked face: one skin of rock carried up over three lifts and the
// benches between them. It breaks along leaning joints and dipping beds, so
// every block stands a little proud of the next and turns its own way.
function face(scene,z){
  const run=[[.62,.62],[1.72,.44],[1.78,-.06],[2.74,-.22],[2.80,-.70],[3.62,-.86],[3.86,-1.25],[4.35,-2.3]],reach=[0];
  for(let i=1;i<run.length;i++)reach.push(reach[i-1]+Math.hypot(run[i][0]-run[i-1][0],run[i][1]-run[i-1][1]));
  const nx=190,ny=128,pos=[],col=[],idx=[],tone=[.215,.209,.196],turf=[.070,.086,.058];
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const a=-3.75+7.5*i/nx,s=reach.at(-1)*j/ny;let k=1;while(k<run.length-1&&reach[k]<s)k++;
    const f=(s-reach[k-1])/(reach[k]-reach[k-1]),bench=run[k-1][0]+.1>run[k][0]?1:0,lift=k<3?0:k<5?1:2;
    let y=run[k-1][0]+(run[k][0]-run[k-1][0])*f,d=run[k-1][1]+(run[k][1]-run[k-1][1])*f;
    // Joints lean and wander; beds dip gently to the east.
    const A=a+.16*(noise(a*1.1,y*1.3,lift)-.5)+.10*y,Y=y+.07*a+.14*(noise(a*.8,y*.9,7+lift)-.5);
    const wide=.50+.34*cell(Math.floor(A/1.7),lift,3),u=A/wide,c=Math.floor(u),fu=u-c,tall=.25+.28*cell(c,lift,5),v=Y/tall+cell(c,lift,1),r=Math.floor(v),fv=v-r;
    const edge=Math.min(fu*wide,(1-fu)*wide,fv*tall*1.4,(1-fv)*tall*1.4),crack=1-smooth(.012,.055,edge);
    let out=.34*(cell(c,lift,11)-.5)+.26*(cell(c,r,lift+13)-.5)+.34*(cell(r,c,lift+17)-.5)*(fu-.5)*wide+.30*(cell(c,r,lift+19)-.5)*(fv-.5)*tall;
    out+=.06*(noise(a*5,y*5,2)-.5)+.035*(noise(a*13,y*13,4)-.5)-.085*crack;
    // It runs out in broken, grown-over ground at both ends and at the top.
    const worn=smooth(2.7-.10*lift,3.6,Math.abs(a-.1*lift)+.34*(noise(y*1.7,a*.6,9)-.5)),top=smooth(3.45,3.85,y+.35*(noise(a*1.4,3)-.5));
    y-=(k>1?.26*cell(c,lift,23)+.12*noise(a*2.6,lift,1):0)*(1-top);
    const px=a+.05*(noise(a*4,y*4,6)-.5),pz=z+d+out*(1-.85*worn)*(bench?.4:1)-.35*worn,low=Math.min(y,ground(Math.sign(a)*3.9,pz)-.30+.25*noise(a*2,y*2,21));
    pos.push(px,y+(low-y)*worn,pz);
    const grown=Math.min(1,Math.max(smooth(.05,.6,worn),top,bench*smooth(.38,.62,noise(a*2.2,y*3,12))*.9)*(.75+.5*noise(a*6,y*6,8)));
    const k2=(.80+.36*cell(c,r,29))*(1-.62*crack)*(.76+.42*noise(a*4.6,y*.7,14))*(.86+.28*noise(a*15,y*15,15));
    col.push(...lerp(tone.map(q=>q*k2),turf.map(q=>q*(.7+.6*noise(a*9,y*9,16))),grown));
  }
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+nx+1;idx.push(a,a+1,b,b,a+1,b+1)}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  scene.add(new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide})));
}
function quarry(stones,scene){
  const z=waterline(0)-5.75,tone=[.205,.200,.188],turf=[.075,.088,.070];
  face(scene,z);
  // Spoil and sods along the foot of it and down both ends.
  for(let i=0;i<190;i++){const a=jitter(3.7),e=Math.abs(a)/3.7,h=.10+.26*rnd();stones.put(at(a,.70+(e>.72?2.4*rnd()*(1.35-e):.10*rnd()),z+.40+.5*rnd()+.25*e,rnd()*6,jitter(.5),jitter(.5)),.16+.34*rnd(),h,.2+.3*rnd(),shade(lerp(tone,turf,.45+.5*rnd())))}
  // Squared blocks waiting for a boat that no longer comes.
  for(const [a,b,y] of [[-1.9,3.6,0],[-1.25,3.7,0],[-1.6,3.65,.36],[-2.3,2.5,0],[1.9,2.1,0],[2.45,2.2,0],[2.2,2.15,.34]])
    stones.put(at(a,.97+y,waterline(0)-b,jitter(.2)),.56,.34,.42,shade(lerp(tone,[.3,.3,.29],.5)));
  for(let i=0;i<150;i++){const a=1.1+jitter(1.5),b=4.6+jitter(.9);stones.put(at(a,.82+.55*Math.max(0,1-Math.hypot((a-1.1)/1.5,(b-4.8)))*rnd()*1.4,waterline(0)-b,rnd()*6,rnd()*6,rnd()*6),.1+.2*rnd(),.08+.14*rnd(),.1+.16*rnd(),shade(tone))}
  // The derrick: mast, jib, stays and a hook left swinging.
  const g=new T.Group();g.position.set(-.35,.78,waterline(0)-3.0);scene.add(g);
  const iron=matt(0x2b2f31,.7,.4),timber=matt(0x4a3c2e,.9);
  rod(g,timber,[0,0,0],[0,4.6,0],.105,.075);rod(g,timber,[.05,.35,.05],[2.5,3.7,.9],.075,.05);
  rod(g,iron,[0,4.55,0],[2.5,3.7,.9],.014);rod(g,iron,[0,4.55,0],[-2.6,2.9,-2.8],.012);rod(g,iron,[0,4.55,0],[2.1,3.3,-3.2],.012);rod(g,iron,[0,4.55,0],[-2.7,.1,1.0],.012);
  box(g,iron,0,.16,0,.6,.3,.6);box(g,iron,-.3,.42,.12,.36,.34,.42);
  const fall=new T.Group();fall.position.set(2.5,3.68,.9);g.add(fall);rod(fall,iron,[0,0,0],[0,-1.65,0],.011);box(fall,iron,0,-1.72,0,.1,.18,.07);
  const hook=new T.Mesh(new T.TorusGeometry(.07,.018,8,18,4.6),iron);hook.position.set(0,-1.87,0);fall.add(hook);
  // A tin hut with its door off.
  const hut=new T.Group();hut.position.set(2.35,.8,waterline(0)-4.35);hut.rotation.y=-.35;scene.add(hut);
  const tin=matt(0x4c3a30,.75,.35);box(hut,tin,0,.42,0,1.05,.84,.8);box(hut,matt(0x070809,1),-.1,.33,.401,.3,.62,.01);
  for(let i=0;i<14;i++)for(const q of [-1,1])box(hut,matt(0x5d4636,.7,.35),-.6+i*.092,.93,q*.23,.05,.02,.54,0,q*.42);
  return {update:t=>{fall.rotation.set(.07*Math.sin(t*.9),0,.09*Math.sin(t*.7+1))}};
}
function kiln(stones,scene){
  const x=column,z=waterline(x)-3.7,F=at(x,.86,z,-.42),tone=[.185,.172,.155],w=2.5,h=2.75,eye=(a,y)=>Math.abs(a)<.56&&y<.62||a*a+(y-.62)**2<.56*.56;
  const g=new T.Group();g.applyMatrix4(F);scene.add(g);
  const core=new T.Mesh(new T.CylinderGeometry(w*.5*.8,w*.5*.985,h+.2,4,1),matt(0x12110f,1));core.rotation.y=Math.PI/4;core.scale.set(1.30,1,1.30);core.position.y=h/2-.15;
  // The draw arch goes right in, so the core is only the back of it.
  core.scale.z=.6;core.position.z=-.42;g.add(core);
  for(let k=0;k<4;k++){
    const M=F.clone().multiply(at(0,0,0,k*Math.PI/2)).multiply(at(0,0,w/2-.08));
    stones.wall(M,{w,h,from:-.3,sw:.3,sh:.165,thick:k?.2:.34,tone,taper:.062,rough:.02,inside:(a,y)=>k||!eye(a,y)});
  }
  // Dressed voussoirs round the arch, a string course and the rim.
  for(let i=0;i<=12;i++){const a=Math.PI*i/12;stones.put(F.clone().multiply(at(.64*Math.cos(a),.62+.64*Math.sin(a),w/2-.10,0,0,a-Math.PI/2)),.16,.2,.36,shade([.27,.25,.22]))}
  for(const q of [-1,1])for(let i=0;i<5;i++)stones.put(F.clone().multiply(at(q*.64,-.12+i*.165,w/2-.06)),.17,.155,.36,shade([.27,.25,.22]));
  for(let k=0;k<4;k++){const M=F.clone().multiply(at(0,0,0,k*Math.PI/2)).multiply(at(0,h+.05,w/2*.80));for(let i=0;i<8;i++)stones.put(M.clone().multiply(at(-.93+i*.265,0,0)),.255,.13,.34,shade([.21,.2,.18]))}
  // Side walls and floor of the arch, with what is left of a fire at the back.
  box(g,matt(0x2a2018,1),0,-.02,w/2-.7,1.15,.05,1.3);for(const q of [-1,1])box(g,matt(0x2e241b,1),q*.6,.4,w/2-.75,.08,.9,1.1);
  const fire=new T.Mesh(new T.PlaneGeometry(1.1,1.2),new T.ShaderMaterial({uniforms:{t:{value:0}},vertexShader:"varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"uniform float t;varying vec2 u;void main(){float k=exp(-u.y*3.6)*(1.-pow(abs(u.x-.5)*1.9,2.));k*=.8+.2*sin(t*5.+u.x*9.)*sin(t*3.1);gl_FragColor=vec4(vec3(.9,.26,.05)*k*.8+vec3(.012,.010,.009),1.);\n#include <colorspace_fragment>\n}"}));
  fire.position.set(0,.55,w/2-1.22);g.add(fire);
  const warm=new T.PointLight(0xff7a30,1.6,3.2,1.8);warm.position.set(0,.45,w/2-.45);g.add(warm);
  // The charging ramp, up the landward side.
  const R=F.clone().multiply(at(w/2+1.25,0,-.75,0));
  stones.wall(R,{w:3.1,h:2.5,from:-.4,sw:.32,sh:.17,thick:.5,tone:lerp(tone,[.12,.125,.115],.4),inside:(a,y)=>y<2.45-(a+1.55)*.72});
  stones.dyke([[x-2.4,z+1.9],[x-3.6,z+.4],[x-4.6,z-2.2]]);
  return {update:t=>{fire.material.uniforms.t.value=t;warm.intensity=1.45+.35*Math.sin(t*5.3)*Math.sin(t*3.7)}};
}

// Sea rock. shape(u,v) gives a point on a smooth body; layered noise breaks it
// into ledges and clefts.
function crag(shape,nu,nv,{rough=1,cap=99,white=0}={}){
  const pos=[],idx=[],col=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const [p,o]=shape(i/nu*Math.PI*2,j/nv),q=p.clone();
    const ledge=Math.floor(p.y*2.3+noise(p.x,p.z,2)*1.2);
    const k=(.34*(ridged(p.x*.85,p.y*.55,p.z*.85)-.55)+.17*(ridged(p.x*2.1,p.y*1.2,p.z*2.1)-.5)+.07*(noise(p.x*5.2,p.y*4,p.z*5.2)-.5)+.12*(cell(ledge,3,1)-.5))*rough;
    q.addScaledVector(o,k);pos.push(q.x,q.y+.05*(noise(p.x*3,p.z*3,7)-.5),q.z);
  }
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;idx.push(a,b,a+1,b,b+1,a+1)}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const n=g.attributes.normal;
  // The two edges of the wrap share their normals, so no seam shows.
  for(let j=0;j<=nv;j++){const a=j*(nu+1),b=a+nu,m=V(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,...m.toArray());n.setXYZ(b,...m.toArray())}
  for(let i=0;i<pos.length;i+=3){
    const [x,y,z]=[pos[i],pos[i+1],pos[i+2]],f=noise(x*4,y*4,z*4),flat=n.getY(i/3);
    let c=[.088+.05*f,.090+.05*f,.096+.05*f];
    c=lerp(c,[.30,.30,.285],white*smooth(.35,.75,flat)*smooth(1.2,2.4,y)*(.5+.5*f)+white*.5*smooth(.62,.8,noise(x*7,y*.8,z*7))*smooth(1.4,2.6,y));
    c=lerp(c,[.060,.082,.044],smooth(.55,.85,flat)*smooth(cap-.45,cap-.1,y));
    c=lerp([.022,.026,.029],c,smooth(.15,.62,y));
    col.push(...c);
  }
  g.setAttribute("color",new T.Float32BufferAttribute(col,3));
  return new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.82}));
}
const pillar=(tall,r,{lean=[0,0],square=0}={})=>(a,t)=>{
  const k=square?(Math.abs(Math.cos(a))**square+Math.abs(Math.sin(a))**square)**(-1/square):1;
  const closed=t>.9?Math.sqrt(Math.max(0,1-((t-.9)/.1)**2)):1,rr=r(Math.min(t,.9)/.9)*k*closed;
  const y=-.8+(tall+.8)*Math.min(1,t/.9)+(t>.9?.12*Math.sin((t-.9)/.1*Math.PI/2):0);
  const o=V(Math.cos(a),t>.9?.5:.1,Math.sin(a)).normalize();
  return [V(rr*Math.cos(a)+lean[0]*Math.max(0,y),y,rr*Math.sin(a)+lean[1]*Math.max(0,y)),o];
};
function westRocks(scene){
  const needle=crag(pillar(5.6,t=>1.05*(1-t)**.62+.16,{lean:[.05,.02]}),84,96,{rough:.9});
  const path=new T.CatmullRomCurve3([[-1.75,-.9],[-1.62,.9],[-1.15,2.35],[-.1,3.02],[1.05,2.72],[1.72,1.45],[1.95,-.9]].map(([x,y])=>V(x,y,0))),frames=path.computeFrenetFrames(80);
  const girth=t=>.98-.42*Math.sin(Math.PI*Math.min(1,Math.max(0,t)))+.18*Math.max(0,.4-t);
  const arch=crag((a,t)=>{
    const p=path.getPointAt(t),i=Math.round(t*80),o=frames.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i],Math.sin(a));
    return [p.addScaledVector(o,girth(t)*(1+.25*Math.abs(o.z))),o];
  },72,110,{rough:.95,cap:3.55});
  const stack=crag(pillar(3.7,t=>1.95-.32*t,{square:5}),108,72,{rough:1.05,cap:3.85,white:1});
  [needle,arch,stack].forEach((m,i)=>{m.position.set(west,0,rows[i]);m.rotation.y=[.6,.33,.75][i];scene.add(m)});
}

// ---- Marks on the water ---------------------------------------------------
export function buoy(){
  const g=new T.Group(),red=matt(0x8d2417,.55,.1),iron=matt(0x3a2420,.6,.3),pale=matt(0xb9b19a,.6);
  g.add(new T.Mesh(new T.LatheGeometry([[0,-.9],[.5,-.8],[.86,-.35],[.92,.1],[.92,.34],[.84,.46],[.3,.52],[0,.53]].map(p=>new T.Vector2(...p)),40),red));
  const band=new T.Mesh(new T.CylinderGeometry(.93,.93,.09,40),pale);band.position.y=.24;g.add(band);
  for(let i=0;i<4;i++){
    const a=Math.PI/4+i*Math.PI/2,b=a+Math.PI/2,p=(q,r,y)=>[r*Math.cos(q),y,r*Math.sin(q)];
    rod(g,iron,p(a,.6,.5),p(a,.24,2.35),.035,.028);
    for(const [y,r] of [[1.0,.503],[1.55,.396],[2.1,.289]])rod(g,iron,p(a,r,y),p(b,r,y),.02);
    rod(g,iron,p(a,.6,.5),p(b,.396,1.55),.015);rod(g,iron,p(b,.503,1.0),p(a,.289,2.1),.013);
  }
  for(let i=0;i<4;i++){const a=i*Math.PI/2;box(g,red,.29*Math.cos(a),1.86,.29*Math.sin(a),.42,.56,.02,-a+Math.PI/2)}
  const deck=new T.Mesh(new T.CylinderGeometry(.33,.33,.05,24),iron);deck.position.y=2.38;g.add(deck);
  const cage=new T.Mesh(new T.CylinderGeometry(.10,.12,.30,18),matt(0x8c9690,.2,.1));cage.position.y=2.6;g.add(cage);
  const cap=new T.Mesh(new T.ConeGeometry(.15,.12,18),iron);cap.position.y=2.83;g.add(cap);
  return g;
}
export function marker(){
  const g=new T.Group(),orange=matt(0xe8661c,.5),pole=matt(0xb9a271,.8),black=matt(0x17191a,.8),band=matt(0xe9e4d2,.6);
  rod(g,pole,[0,-.7,0],[.03,1.75,0],.045,.034);
  for(const y of [.55,.85])rod(g,band,[.012,y,0],[.014,y+.13,0],.048,.047);
  for(const [x,y,z,r] of [[.02,.08,.05,.31],[-.52,.02,.18,.22],[.50,.03,-.10,.23]]){const m=new T.Mesh(new T.SphereGeometry(r,22,16),orange);m.position.set(x,y,z);g.add(m)}
  rod(g,black,[-.52,.04,.18],[.50,.04,-.1],.02);
  const flag=new T.Mesh(new T.PlaneGeometry(.62,.40,10,4),new T.MeshStandardMaterial({color:0xd8491c,side:T.DoubleSide,roughness:.9}));flag.position.set(.34,1.60,0);g.add(flag);
  const lantern=new T.Mesh(new T.CylinderGeometry(.06,.07,.16,14),matt(0x99a29b,.3));lantern.position.set(.09,1.28,0);g.add(lantern);
  const p=flag.geometry.attributes.position,rest=p.array.slice();
  g.userData.update=t=>{for(let i=0;i<p.count;i++){const x=rest[i*3]+.31;p.setZ(i,.09*x*4*Math.sin(x*9-t*8));p.setY(i,rest[i*3+1]-x*x*.18)}p.needsUpdate=true;flag.geometry.computeVertexNormals()};
  return g;
}
export function perch(){
  const g=new T.Group(),iron=matt(0x3d2a22,.8,.3);
  // The Teeth: a reef that shows at half tide.
  for(const [x,z,h,r,a] of [[0,0,.95,1.0,.2],[-1.35,.35,.62,.72,1.1],[1.3,-.2,.78,.8,2.2],[.55,.95,.42,.62,.6],[-2.35,-.1,.34,.5,1.9],[2.35,.4,.40,.55,.4]]){
    const m=crag(pillar(h,t=>r*(1-.62*t)),44,26,{rough:.62});m.position.set(x,0,z);m.rotation.y=a;g.add(m);
  }
  rod(g,iron,[0,.5,0],[0,3.25,0],.065,.05);
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3+.4;rod(g,iron,[.55*Math.cos(a),.55,.55*Math.sin(a)],[0,1.75,0],.03,.024)}
  for(const y of [2.35,2.62,2.89]){const o=new T.Mesh(new T.TorusGeometry(y===2.62?.27:.21,.022,8,26),iron);o.rotation.x=Math.PI/2;o.position.y=y;g.add(o)}
  for(let i=0;i<8;i++){const a=i*Math.PI/4;rod(g,iron,[.21*Math.cos(a),2.35,.21*Math.sin(a)],[.27*Math.cos(a),2.62,.27*Math.sin(a)],.014);rod(g,iron,[.27*Math.cos(a),2.62,.27*Math.sin(a)],[.21*Math.cos(a),2.89,.21*Math.sin(a)],.014)}
  return g;
}

export function shoreline(scene){
  const stones=new Pile();
  scene.add(terrain());
  chapel(stones,scene);
  const moving=[quarry(stones,scene),kiln(stones,scene)];
  stones.dyke([[-5.4,waterline(-5.4)-2.6],[-5.9,-80],[-7.4,-88]]);
  stones.dyke([[-20,waterline(-20)-4],[-15,-78],[-13.4,-84]]);
  stones.dyke([[14.6,waterline(14.6)-2.4],[17,-79],[22,-84],[28,-86]]);
  westRocks(scene);
  scene.add(stones.mesh());
  return t=>moving.forEach(m=>m.update(t));
}
