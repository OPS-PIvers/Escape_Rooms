// Moth, the harbour launch and the water round them, shared by the telescope
// (eyepiece.js) and the outer gallery.
import * as T from "../../vendor/three.module.min.js";

const point=(...v)=>new T.Vector3(...v);
const up=point(0,1,0);
const tau=2*Math.PI;
// Moth is a 9 m creel boat. The hull is lofted from a waterline plan, a sheer
// and a raked stem, then planked in laps so each strake throws a thin shadow.
export function vessel(rescue=false){
  const boat=new T.Group(),batches=new Map();
  const paint=(color,rough=.6,metal=.05)=>new T.MeshStandardMaterial({color,roughness:rough,metalness:metal,envMapIntensity:.3});
  const hull=paint(rescue?0xe0671b:0x1b4a5c,.42),stripe=paint(0xd8c9a0,.5),red=paint(0x7d2413,.7),cream=paint(0xcfc8ae,.52),roof=paint(rescue?0xc9551a:0x7d2413,.5);
  const deck=paint(0x6b5a43,.85),inside=paint(0x5e6a62,.75),glass=paint(0x0e2027,.08,.2),iron=paint(0x15181b,.6,.3),metal=paint(0x8d9391,.38,.6),oil=paint(0xd9820f,.45),slate=paint(0x27363a,.6),skin=paint(0x9a6a52,.8),rope=paint(0x8d774f,.95),wood=paint(0x6a3d22,.55);
  const glow=color=>new T.MeshBasicMaterial({color});
  const cabin=glow(0xffb254),port=glow(0xff3120),starboard=glow(0x4dffa0);
  // Everything fixed is merged by material: a dozen draws, not two hundred.
  function add(geometry,m,matrix=new T.Matrix4()){
    const g=geometry.index?geometry.toNonIndexed():geometry;
    g.applyMatrix4(matrix);
    if(!batches.has(m))batches.set(m,[]);
    batches.get(m).push(g);
  }
  const at=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new T.Matrix4().compose(point(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),point(sx,sy,sz));
  function box(m,x,y,z,w,h,d,...turn){add(new T.BoxGeometry(w,h,d),m,at(x,y,z,...turn))}
  function rod(m,a,b,r,r2=r){
    const from=point(...a),to=point(...b),v=to.clone().sub(from);
    add(new T.CylinderGeometry(r2,r,v.length(),10),m,new T.Matrix4().compose(from.clone().lerp(to,.5),new T.Quaternion().setFromUnitVectors(up,v.clone().normalize()),point(1,1,1)));
  }
  function line(m,pts,r,closed=false){add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>point(...p)),closed),pts.length*7,r,7,closed),m)}
  const plan=t=>t>.44?Math.max(0,1-Math.pow((t-.44)/.56,2.35)):1-.34*Math.pow((.44-t)/.44,2.2);
  const sheer=t=>.47+.13*Math.pow(1-t,2)+.44*Math.pow(t,3.1),keel=t=>-.62+.5*Math.pow(t,7);
  const bow=t=>Math.pow(t,3);
  function side(t,y){
    const h=Math.min(1,Math.max(0,(y-keel(t))/(sheer(t)-keel(t))));
    const w=plan(t)*Math.pow(h,.33+.82*bow(t))*(.93+.07*h);
    return [-2.65+5.05*t+.52*bow(t)*h-.06*(1-t)*h,y,w];
  }
  // A strip of planking between two height functions, laid down both sides.
  function strake(m,lo,hi,proudLo=0,proudHi=0,rows=1){
    const n=46,pos=[],idx=[];
    for(const s of [-1,1])for(let i=0;i<=n;i++)for(let j=0;j<=rows;j++){
      const t=i/n,k=j/rows,y=lo(t)+(hi(t)-lo(t))*k,[x,yy,z]=side(t,y),out=proudLo+(proudHi-proudLo)*k;
      pos.push(x,yy,s*(z+(z>.001?out:out*.4)));
    }
    const row=rows+1,half=(n+1)*row;
    for(let q=0;q<2;q++)for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
      const a=q*half+i*row+j,b=a+1,c=a+row,d=c+1;
      q?idx.push(a,c,b,b,c,d):idx.push(a,b,c,b,d,c);
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));
    g.setIndex(idx);g.computeVertexNormals();add(g,m);
  }
  const wl=()=>.045;
  strake(red,t=>keel(t)+.001,t=>Math.min(wl(),sheer(t)),0,0,7);
  strake(stripe,wl,()=>.095);
  const laps=6,lap=(t,j)=>.095+(sheer(t)-.075-.095)*j/laps;
  for(let j=0;j<laps;j++)strake(hull,t=>lap(t,j),t=>lap(t,j+1),.021,.004,2);
  strake(stripe,t=>sheer(t)-.075,sheer,.012,.012);
  // Rubbing strake, capping rail and the inside of the bulwark.
  const edge=(dy,out,n=30)=>s=>Array.from({length:n+1},(_,i)=>{const t=i/n*.992,y=sheer(t)+dy,[x,,z]=side(t,y);return [x,y,s*(z+out)]});
  for(const s of [-1,1]){
    line(wood,edge(-.075,.026)(s),.021);line(wood,edge(.012,-.012)(s),.034);
    line(rope,edge(-.145,.02)(s).slice(3,20),.012);
  }
  strake(inside,t=>sheer(t)-.3,sheer,-.035,-.035);
  {
    const s=new T.Shape(),pts=[];
    for(let i=0;i<=30;i++){const t=i/30*.93,[x,,z]=side(t,.31);pts.push([x,Math.max(0,z-.03)])}
    pts.forEach(([x,z],i)=>i?s.lineTo(x,z):s.moveTo(x,z));
    [...pts].reverse().forEach(([x,z])=>s.lineTo(x,-z));
    add(new T.ShapeGeometry(s),deck,at(0,.31,0,-Math.PI/2));
    const tr=new T.Shape(),ys=Array.from({length:11},(_,i)=>keel(0)+(sheer(0)-keel(0))*i/10);
    ys.forEach((y,i)=>{const z=side(0,y)[2];i?tr.lineTo(z,y):tr.moveTo(z,y)});[...ys].reverse().forEach(y=>tr.lineTo(-side(0,y)[2],y));
    add(new T.ShapeGeometry(tr),hull,at(-2.66,0,0,0,-Math.PI/2));
  }
  // Wheelhouse: raked front, rounded roof with an overhang, real openings.
  const prof=(pts,depth,bevel=.03)=>{const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3});g.translate(0,0,-depth/2);return g};
  add(prof([[-.55,.36],[.98,.36],[1.255,.6],[1.24,1.12],[-.55,1.12]],1.22),cream);
  add(prof([[-.53,1.6],[1.1,1.6],[1.09,1.69],[-.53,1.69]],1.24),cream);
  for(const s of [-1,1])for(const x of [-.545,.02,.56,1.165]){
    const w=x>1?.10:.085;box(cream,x-(x>1?.03:0),1.36,s*.6,w,.52,.07,0,0,x>1?.1:0);
  }
  for(const z of [-.2,.2])box(cream,1.17,1.36,z,.07,.52,.06,0,0,.1);
  box(cream,-.56,1.36,-.42,.06,.5,.4);box(cream,-.56,1.36,.46,.06,.5,.3);
  add(prof([[-.72,1.71],[1.36,1.71],[1.31,1.79],[-.7,1.77]],1.42,.035),roof);
  box(wood,.32,1.128,0,1.92,.035,1.33);
  // The floor inside is dark, so the sills read as the edge of a room.
  box(iron,.31,1.151,0,1.72,.012,1.10);
  add(new T.TorusGeometry(.15,.013,8,30),wood,at(.93,1.27,0,0,Math.PI/2));
  for(let k=0;k<3;k++)box(wood,.93,1.27,0,.014,.29,.016,k*Math.PI/3);
  box(wood,1.02,1.19,0,.12,.09,.5);
  // Lit inside: back wall and a chart table, so silhouettes read.
  box(cabin,-.49,1.36,.05,.02,.44,.5);box(cabin,.3,1.67,0,1.3,.012,.8);
  for(const s of [-1,1])box(glass,.33,1.36,s*.575,1.55,.48,.008);
  box(glass,1.16,1.36,0,.008,.48,1.1,0,0,.1);
  box(wood,-.585,.74,-.33,.03,.86,.42);
  // Deck gear: hauler, fish boxes, creels, hatch, winch and scuppers.
  box(wood,-1.42,.44,0,.86,.2,.82);box(slate,-1.42,.552,0,.92,.03,.9);
  for(let i=0;i<4;i++)box(wood,-2.12+(i%2)*.04,.37+.11*(i>>1),(i%2?.27:-.3),.42,.1,.28);
  for(const [x,z,r] of [[-1.35,-.03,.2],[-1.62,.17,-.4]]){
    // Creels: hoops over a slatted base with netting lines.
    for(let k=0;k<4;k++){
      const a=[];for(let j=0;j<=8;j++){const q=Math.PI*j/8;a.push([x-.2+.135*k,.575+.2*Math.sin(q),z+.15*Math.cos(q)])}
      line(rope,a,.0095);
    }
    for(let j=0;j<=6;j++){const q=Math.PI*j/6;rod(rope,[x-.2,.575+.2*Math.sin(q),z+.15*Math.cos(q)],[x+.205,.575+.2*Math.sin(q),z+.15*Math.cos(q)],.005)}
    box(wood,x,.572,z,.46,.018,.33);
  }
  add(new T.CylinderGeometry(.11,.11,.42,18),iron,at(1.72,.53,0,Math.PI/2));rod(metal,[1.72,.53,-.3],[1.72,.53,.3],.035);
  for(const s of [-1,1])box(iron,1.72,.42,s*.26,.2,.3,.05);
  rod(iron,[-.36,1.75,.36],[-.36,2.3,.36],.06);rod(iron,[-.36,2.3,.36],[-.46,2.38,.36],.055);
  // Mast, crosstree, stays, a derrick and the radio whip.
  rod(wood,[.24,1.7,0],[.2,3.16,0],.047,.03);rod(wood,[.215,2.6,-.5],[.215,2.6,.5],.022);
  rod(wood,[.2,1.86,0],[-1.7,2.33,0],.034,.022);
  const stay=(a,b)=>rod(iron,a,b,.0068);
  stay([.2,3.08,0],[2.85,.94,0]);stay([.2,3.08,0],[-2.655,.66,-.3]);
  box(iron,2.85,.925,0,.07,.05,.05);
  // A capped transom with a post at each quarter, and the cleats on it.
  const quarter=side(0,sheer(0))[2];
  box(wood,-2.655,.625,0,.075,.045,2*quarter+.05);
  for(const s of [-1,1]){rod(wood,[-2.655,.02,s*side(0,.05)[2]],[-2.655,.63,s*quarter],.04);box(iron,-2.655,.66,s*.3,.05,.03,.06)}
  for(const s of [-1,1]){for(const x of [-.5,.86]){stay([.2,3.0,0],[x,1.8,s*.71]);box(iron,x,1.8,s*.715,.05,.035,.03)}stay([.215,2.6,s*.5],[.2,3.08,0])}
  stay([.2,2.98,0],[-1.7,2.33,0]);stay([-1.7,2.33,0],[-2.655,.66,.3]);
  rod(metal,[.95,1.76,-.45],[.99,3.1,-.45],.007);
  // Rails, stanchions, life-ring, tyres and side lamps.
  for(const s of [-1,1]){
    const rail=[];
    for(const t of [.7,.78,.86,.93]){const [x,,z]=side(t,sheer(t));rod(metal,[x,sheer(t),s*z],[x,sheer(t)+.33,s*z*.97],.012);rail.push([x,sheer(t)+.33,s*z*.97])}
    rail.push([side(1,sheer(1))[0]-.02,sheer(1)+.36,0]);line(metal,rail,.013);
    for(const t of [.13,.33,.55]){
      const [x,,z]=side(t,.35);
      add(new T.TorusGeometry(.115,.046,10,26),iron,at(x,.24,s*(z+.055),.12*s));
      rod(rope,[x,.34,s*(z+.05)],[x,sheer(t),s*(side(t,sheer(t))[2]+.03)],.008);
    }
    box(s>0?starboard:port,.86,1.86,s*.62,.1,.07,.05);box(iron,.86,1.85,s*.585,.2,.12,.02);
  }
  add(new T.TorusGeometry(.17,.045,12,36),oil,at(.05,.86,.645));
  for(let k=0;k<4;k++)add(new T.TorusGeometry(.17,.0475,12,8,.34),cream,at(.05,.86,.645,0,0,k*Math.PI/2+.3));
  // People: long oilskins, sou'westers, sea boots and gloves. Each faces +X;
  // an arm is given by its elbow and its hand.
  const face=paint(0xb07c60,.75),glove=paint(0x2a2d2b,.7),scarf=paint(0x6e2620,.9);
  function bake(map,target){
    for(const [m,list] of map){
      let n=0;for(const g of list)n+=g.attributes.position.count;
      const pos=new Float32Array(n*3),nor=new Float32Array(n*3);let o=0;
      for(const g of list){pos.set(g.attributes.position.array,o);nor.set(g.attributes.normal.array,o);o+=g.attributes.position.array.length;g.dispose()}
      const g=new T.BufferGeometry();
      g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));
      if([hull,red,stripe,inside,deck,oil,slate].includes(m))m.side=T.DoubleSide;
      if(m===glass){m.transparent=true;m.opacity=.45}
      const mesh=new T.Mesh(g,m);if(m===glass)mesh.renderOrder=2;target.add(mesh);
    }
  }
  const spun=(pts,n=22)=>new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),n);
  function person(x,y,z,m,facing,arms,lean=0){
    const g=new T.Group(),own=new Map();g.position.set(x,y,z);g.rotation.y=facing;
    const put=(geo,mat,matrix)=>{const q=geo.index?geo.toNonIndexed():geo;q.applyMatrix4(matrix);if(!own.has(mat))own.set(mat,[]);own.get(mat).push(q)};
    // Coat: skirt flaring over the boots, belted waist, sloped shoulders.
    const coat=spun([[.128,.17],[.137,.175],[.128,.27],[.108,.38],[.105,.43],[.113,.52],[.108,.575],[.082,.615],[.045,.645],[.04,.655]],28);
    const pos=coat.attributes.position;
    for(let i=0;i<pos.count;i++){
      const a=Math.atan2(pos.getZ(i),pos.getX(i)),h=pos.getY(i),k=1+.055*Math.sin(a*7+x*9)*Math.max(0,(.43-h)/.26);
      pos.setX(i,pos.getX(i)*k*.78+lean*(h-.17));pos.setZ(i,pos.getZ(i)*k*1.16);
    }
    coat.computeVertexNormals();put(coat,m,at(0,0,0));
    for(const s of [-1,1]){
      put(new T.CylinderGeometry(.043,.04,.2,14),iron,at(0,.1,s*.058));
      put(new T.SphereGeometry(.045,14,10),iron,at(.032,.026,s*.06,0,0,0,1.5,.62,.86));
    }
    const hx=lean*.55+.008;
    put(new T.TorusGeometry(.044,.017,8,20),scarf,at(hx-.004,.655,0,Math.PI/2));
    put(new T.SphereGeometry(.056,18,14),face,at(hx+.006,.722,0,0,0,0,.98,1.16,.9));
    put(new T.SphereGeometry(.012,8,6),face,at(hx+.063,.716,0));
    // Sou'wester: round crown, narrow brim in front, long flap behind.
    put(spun([[0,.071],[.03,.066],[.055,.045],[.066,.012],[.068,0],[.094,-.022],[.096,-.026],[.066,-.008]],24),m,at(hx-.012,.752,0,0,0,.24,1.12,1,.98));
    for(const [[ex,ey,ez],[wx,wy,wz],s] of arms){
      const a=point(lean*.4,.572,s*.108),b=point(ex,ey,ez),c=point(wx,wy,wz);
      const limb=(p,q,r0,r1)=>{const v=q.clone().sub(p);put(new T.CylinderGeometry(r1,r0,v.length(),14),m,new T.Matrix4().compose(p.clone().lerp(q,.5),new T.Quaternion().setFromUnitVectors(up,v.normalize()),point(1,1,1)))};
      limb(a,b,.044,.038);limb(b,c,.038,.043);
      put(new T.SphereGeometry(.046,12,10),m,at(a.x,a.y,a.z));put(new T.SphereGeometry(.038,12,10),m,at(b.x,b.y,b.z));
      const tip=c.clone().lerp(b,-.16);put(new T.SphereGeometry(.03,12,10),glove,at(tip.x,tip.y,tip.z,0,0,0,1.1,1.15,.8));
    }
    bake(own,g);boat.add(g);return {g};
  }
  let lantern=null,pumping=null;
  if(!rescue){
    person(.66,.735,0,oil,0,[[[.1,.5,.15],[.215,.55,.125],1],[[.1,.5,-.15],[.215,.55,-.125],-1]],.1);
    pumping=person(-.98,.31,.42,oil,.5,[[[.1,.46,.14],[.23,.46,.05],1],[[.1,.45,-.13],[.23,.42,.01],-1]],.22);
    person(-2.05,.31,-.12,oil,-.35,[[[.11,.5,-.16],[.24,.64,-.2],-1],[[.02,.44,.17],[.1,.35,.13],1]]);
    // The lantern hangs from the raised glove.
    lantern=new T.Group();lantern.position.set(-1.734,.859,-.224);
    const glowing=new T.Mesh(new T.SphereGeometry(.03,14,10),glow(0xffd48a));glowing.scale.y=1.25;lantern.add(glowing);
    for(const [y,r,h] of [[-.045,.038,.022],[.045,.034,.018]]){const o=new T.Mesh(new T.CylinderGeometry(r*.8,r,h,14),iron);o.position.y=y;lantern.add(o)}
    const bail=new T.Mesh(new T.TorusGeometry(.036,.004,6,18,Math.PI),iron);bail.position.y=.058;lantern.add(bail);boat.add(lantern);
    rod(iron,[-.74,.31,.5],[-.74,.8,.5],.018);rod(iron,[-.74,.79,.44],[-.74,.79,.56],.012);
  }else{
    const down=[[[.02,.44,.17],[.09,.33,.14],1],[[.02,.44,-.17],[.09,.33,-.14],-1]],wave=[[[.02,.7,.17],[.05,.88,.16],1],down[1]];
    person(.66,.735,0,oil,0,down);person(-1.1,.31,.3,oil,-1.2,wave);person(-1.7,.31,.12,oil,-1.5,down);
    person(-2.15,.31,.3,slate,-1.2,down);person(1.75,.45,-.2,oil,.2,down);
  }
  bake(batches,boat);
  const lamp=new T.Mesh(new T.SphereGeometry(.05,12,8),glow(0xffedad));lamp.position.set(.2,3.2,0);boat.add(lamp);
  const disk=document.createElement("canvas");disk.width=disk.height=128;
  const ctx=disk.getContext("2d"),gradient=ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,"#fffff2");gradient.addColorStop(.1,"#ffe1a8a0");gradient.addColorStop(.35,"#ffc06a26");gradient.addColorStop(1,"#ffb43200");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const flare=new T.CanvasTexture(disk);
  const halo=new T.Sprite(new T.SpriteMaterial({map:flare,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  halo.position.copy(lamp.position);halo.scale.setScalar(1.6);boat.add(halo);
  if(lantern){const s=halo.clone();s.material=halo.material.clone();s.material.opacity=.6;s.position.set(0,0,0);s.scale.setScalar(.5);lantern.add(s)}
  const name=document.createElement("canvas");name.width=512;name.height=128;
  const brush=name.getContext("2d");brush.font="bold 92px Georgia, serif";brush.fillStyle=rescue?"#15242a":"#efe6cb";brush.textAlign="center";
  brush.fillText(rescue?"CARRA":"MOTH",256,96);
  const sign=new T.CanvasTexture(name);sign.colorSpace=T.SRGBColorSpace;
  for(const s of [-1,1]){
    const [x,,z]=side(.8,.44),[x1,,z1]=side(.7,.44);
    const plate=new T.Mesh(new T.PlaneGeometry(.62,.155),new T.MeshStandardMaterial({map:sign,transparent:true,roughness:.5}));
    plate.position.set((x+x1)/2,.44,s*((z+z1)/2+.045));plate.rotation.set(-.32*s,s>0?-Math.atan2(z-z1,x-x1):Math.PI+Math.atan2(z-z1,x-x1),0,"YXZ");
    plate.rotation.x=-.3;boat.add(plate);
  }
  return {boat,halo,lamp,update(t){
    if(pumping){const k=Math.sin(t*4.2);pumping.g.rotation.z=-.16-.1*k;pumping.g.position.y=.31-.02*k}
    if(lantern){lantern.rotation.z=.16*Math.sin(t*1.7);lantern.rotation.x=.12*Math.sin(t*1.3)}
  }};
}

// Four crossing swells. The same sum runs in the vertex shader and here, so
// the hull heaves, pitches and rolls on the water you can see under it.
const swells=[[.115,.82,.57,1.10,0],[.075,1.15,-1.31,1.62,1.3],[.045,-2.35,1.72,2.35,.4],[.022,3.6,3.1,3.1,2.2]];
// How soon the weather closes in: the water and the shore fade alike.
export const mist=.0098;
export const surge=(x,z,t)=>swells.reduce((h,[a,kx,kz,w,p])=>h+a*Math.sin(kx*x+kz*z+w*t+p),0);

// wide: the whole Sound as the telescope sees it, with rocks and a shore for
// the swell to break on. Otherwise a round patch with one hull in the middle.
export function water({width=20,depth=20,columns=150,lines=150,wide=false,at=[0,0]}={}){
  const uniforms={clock:{value:0},dark:{value:0},hull:{value:new T.Vector3(0,0,1)},rocks:{value:Array.from({length:8},()=>new T.Vector3(0,900,0))},lamps:{value:Array.from({length:5},()=>new T.Vector4(0,3,0,0))}};
  const material=new T.ShaderMaterial({
    uniforms,transparent:!wide,depthWrite:true,side:T.DoubleSide,defines:wide?{WIDE:1}:{},
    vertexShader:`
    uniform float clock;
    varying vec3 pos,seen;
    varying vec2 still_;
    varying float crest;
    void main(){
      vec3 p=vec3(position.x+${at[0].toFixed(1)},0.,position.y+${at[1].toFixed(1)});
      vec3 rest=p;still_=p.xz;
      ${swells.map(([a,x,z,w,f])=>`p.y+=${a.toFixed(4)}*sin(${x.toFixed(3)}*rest.x+${z.toFixed(3)}*rest.z+${w.toFixed(3)}*clock+${f.toFixed(2)});`).join("\n      ")}
      p.xz+=.05*vec2(cos(.82*rest.x+.57*rest.z+1.1*clock),cos(1.15*rest.x-1.31*rest.z+1.62*clock+1.3));
      crest=p.y;pos=p;
      vec4 q=modelMatrix*vec4(p,1.);seen=q.xyz;
      gl_Position=projectionMatrix*viewMatrix*q;
    }`,
    fragmentShader:`
    uniform float clock,dark;
    uniform vec3 hull;
    uniform vec3 rocks[8];
    #ifdef WIDE
    uniform vec4 lamps[5];
    #endif
    varying vec3 pos,seen;
    varying vec2 still_;
    varying float crest;
    float hash(vec2 u){vec3 p=fract(vec3(u.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(.8,.6,-.6,.8)*p*2.05+3.1;a*=.5;}return s;}
    float chop(vec2 p){return fbm(p*2.4+vec2(clock*.5,-clock*.3))*.12+fbm(p*vec2(7.,5.)-vec2(clock*.8,clock*.5))*.045;}
    void main(){
      // The slope of the same four swells, so no facet of the mesh shows.
      vec2 lean=vec2(0.);
      ${swells.map(([a,x,z,w,f])=>`lean+=vec2(${(a*x).toFixed(5)},${(a*z).toFixed(5)})*cos(${x.toFixed(3)}*still_.x+${z.toFixed(3)}*still_.y+${w.toFixed(3)}*clock+${f.toFixed(2)});`).join("\n      ")}
      vec3 n=normalize(vec3(-lean.x,1.,-lean.y));
      float far=length(cameraPosition-seen);
      float e=.03+.004*far,h=chop(pos.xz);
      vec2 g=vec2(chop(pos.xz+vec2(e,0.))-h,chop(pos.xz+vec2(0.,e))-h)/e;
      n=normalize(n-vec3(g.x,0.,g.y)*.85);
      vec3 v=normalize(cameraPosition-seen);
      vec3 w=n;
      float f=.02+.98*pow(1.-max(0.,dot(w,v)),5.);
      vec3 r=reflect(-v,w);
      // Dusk overhead, the last colour low in the opening of the Sound.
      vec3 sky=mix(vec3(.078,.104,.155),vec3(.034,.052,.09),smoothstep(0.,.75,r.y));
      float west=exp(-pow(atan(r.x,abs(r.z)+.001)*1.7+.1,2.));
      sky+=vec3(.105,.052,.05)*west*exp(-abs(r.y-.1)*7.)*(1.-.75*dark);
      vec3 deep=vec3(.0095,.021,.037),lit=vec3(.021,.05,.071);
      vec3 c=mix(deep,lit,smoothstep(-.1,.26,crest)*.8+.2*max(0.,n.x));
      c=mix(c,sky,f*.72);
      // The same slate blue as the water in the painting beyond.
      c*=vec3(.80,.94,1.07);
      #ifndef WIDE
      // Seen from the rail the painting is a shade deeper than from above it.
      c*=vec3(.66,.79,.87);
      #endif
      // Torn foam along the breaking crests and round the hull.
      float lace=fbm(pos.xz*5.5+vec2(clock*.13,-clock*.2)),fine=fbm(pos.xz*17.-clock*.3);
      float top=smoothstep(.115,.235,crest+.17*(lace-.5));
      // Distance off her waterline plan, turned with her heading.
      float yaw=.27+.07*sin(.41*clock),cy=cos(yaw),sy=sin(yaw);
      vec2 o=pos.xz-hull.xy;
      vec2 b=vec2(o.x*cy-o.y*sy,o.x*sy+o.y*cy);
      float st=clamp((b.x+2.65)/5.05,0.,1.);
      float wide=st>.44?1.-pow((st-.44)/.56,2.35):1.-.34*pow((.44-st)/.44,2.2);
      float off=max(abs(b.y)-wide*.80,max(b.x-2.42,-2.70-b.x));
      float hug=exp(-pow(max(0.,off)*3.4,2.));
      // Wet shade right under the planks, with a broken lip of foam on it.
      float shade=exp(-max(0.,off)*9.);
      float lip=exp(-pow((off-.040-.09*lace)*10.,2.))*smoothstep(.14,.42,noise(b*vec2(5.,7.)+vec2(clock*.9,0.)));
      // Bow wave peeling away on both sides, and the slick she leaves astern.
      vec2 s=vec2(o.x,abs(o.y));
      float peel=exp(-pow((s.y-.16-.36*(2.6-s.x))*3.4,2.))*smoothstep(2.9,2.3,s.x)*smoothstep(-1.6,1.9,s.x);
      float wake=smoothstep(-2.3,-2.9,s.x)*exp(-pow(s.y/(.85+.12*(-2.6-s.x)),4.))*smoothstep(-7.5,-3.,s.x);
      hug=max(hug,max(peel*.95,wake*.8))*hull.z;shade*=hull.z;lip*=hull.z;
      #ifdef WIDE
      // Swell breaking on the stacks, the reef and the far shore.
      for(int i=0;i<8;i++){
        float d=length(pos.xz-rocks[i].xy)-rocks[i].z;
        float run=sin(d*3.1-clock*1.5+float(i)*2.1+lace*3.);
        hug=max(hug,exp(-pow(max(0.,d-.1)*1.25,2.))*(.62+.38*run)*step(.01,rocks[i].z));
        shade=max(shade,exp(-max(0.,d)*5.)*.8*step(.01,rocks[i].z));
      }
      float beach=pos.z+69.3+.5*sin(pos.x*.31+1.)+.28*sin(pos.x*.83)+.16*sin(pos.x*2.1+.6);
      hug=max(hug,exp(-pow(max(0.,beach)*.85,2.))*(.55+.45*sin(beach*2.6+clock*1.1+lace*4.)));
      #endif
      float foam=clamp(top*smoothstep(.36,.62,lace)+hug*smoothstep(.36,.66,lace+.13*sin(clock*1.3)),0.,1.)*(.3+.7*smoothstep(.34,.6,fine))*(.74+.26*smoothstep(.36,.58,fbm(pos.xz*41.+clock*.2)));
      c*=1.-.6*shade;
      foam=max(foam,lip*(.62+.38*smoothstep(.3,.6,fine)));
      c=mix(c,vec3(.33,.41,.49),foam*.82);
      // Mast lamp and cabin light broken up on the water.
      float d=length(o-vec2(.3,1.2));
      c+=hull.z*vec3(.9,.47,.15)*.55*exp(-d*1.15)*pow(max(0.,dot(r,normalize(vec3(-o.x+.3,1.5,-o.y+.2)))),12.);
      c*=1.-.42*dark;
      #ifdef WIDE
      // Each lamp's path of light, broken on the faces of the waves that tilt
      // toward you. It is in the water, so any hull stands in front of it.
      for(int i=0;i<5;i++){
        if(lamps[i].w<.02)continue;
        vec3 to=lamps[i].xyz-seen;float near_=length(to.xz);
        vec3 aim=normalize(to),half_=normalize(aim+v);
        // Seen this far off, a wave face is smaller than a pixel: keep the
        // path narrow across and long toward the eye.
        vec2 along=normalize(v.xz),flat_=to.xz;
        float across=abs(flat_.x*along.y-flat_.y*along.x),toward=-dot(flat_,along);
        float path=exp(-pow(across/(.16+.10*max(0.,-toward)+.05*near_),2.))*exp(-pow(max(0.,near_-.4)/3.4,2.));
        float glint=smoothstep(.985,.9995,dot(n,half_))*1.6+.22*smoothstep(.93,.99,dot(n,half_));
        c+=lamps[i].w*vec3(1.,.70,.36)*path*glint*(1.-.8*foam);
      }
      // Rain and distance.
      float haze=1.-exp(-pow(far*${mist},2.));
      c=mix(c,vec3(.050,.071,.098)*(1.-.35*dark),haze*.8);
      gl_FragColor=vec4(c,1.);
      #else
      float edge=1.-smoothstep(3.0,7.0,length(pos.xz*vec2(.94,1.12))*(1.+.22*(noise(pos.xz*.8)-.5)));
      gl_FragColor=vec4(c,edge*.985);
      #endif
      #include <colorspace_fragment>
    }`
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(width,depth,columns,lines),material);
  mesh.raycast=()=>{};mesh.frustumCulled=!wide;
  return {mesh,uniforms};
}
// How a hull lies on the water at a place: height, roll, heading and pitch.
export function ride(x,z,t,rescue=false){
  const yaw=.27+.07*Math.sin(.41*t),cos=Math.cos(yaw),sin=Math.sin(yaw);
  const probe=(a,b)=>surge(x+a*cos+b*sin,z-a*sin+b*cos,t);
  const fore=probe(1.7,0),aft=probe(-1.7,0),left=probe(0,.75),right=probe(0,-.75);
  return {y:(fore+aft+left+right)/4-.10,roll:-Math.atan2(left-right,1.5)*.9+(rescue?0:.045),yaw,pitch:Math.atan2(fore-aft,3.4)*.95+.015};
}

function sea(){
  const surface=new T.Group(),{mesh,uniforms}=water();
  surface.add(mesh);
  const moth=vessel(),launch=vessel(true);
  surface.add(moth.boat,launch.boat);
  // A hundred metres of rain lies between her and the rail: it takes the
  // edge off every colour and lifts the darks, but not the lamps.
  const mist=new T.Color(.060,.082,.108),seen=new Set();
  surface.traverse(o=>{
    const m=o.material;if(!m?.isMeshStandardMaterial||seen.has(m))return;seen.add(m);
    const grey=.3*m.color.r+.59*m.color.g+.11*m.color.b;
    m.color.lerp(new T.Color(grey,grey,grey),.06).lerp(mist,.13);m.emissive.copy(mist).multiplyScalar(.16);
  });
  const fill=new T.HemisphereLight(0x8fa4c4,0x1f2c33,1.5);
  const rim=new T.DirectionalLight(0xff9c66,1.9);rim.position.set(3,1.6,-5);
  const front=new T.DirectionalLight(0x9fb8dc,.75);front.position.set(-2,4,5);
  const work=new T.PointLight(0xffb765,2.6,4.5,1.6);work.position.set(-1.5,1.5,.1);
  surface.add(fill,rim,front,work);
  function update(t,rescue,flash,night=0){
    const {boat,lamp,halo,update:tick}=rescue?launch:moth;
    uniforms.clock.value=t;uniforms.dark.value=night;
    launch.boat.visible=rescue;moth.boat.visible=!rescue;
    const at=ride(0,0,t,rescue);
    boat.position.set(.1*Math.sin(t*.5),at.y,.1*Math.sin(t*.37));
    boat.rotation.set(at.roll,at.yaw,at.pitch,"YXZ");
    tick(t);
    halo.visible=flash;lamp.material.color.setHex(flash?0xfff3c8:0x5a3014);
  }
  return {surface,update};
}

// Moth, or the launch with her crew, seen from the outer gallery.
export function soundings(scene){
  const exterior=sea();
  exterior.surface.rotation.y=Math.PI;
  exterior.surface.scale.setScalar(.745);
  exterior.surface.position.set(-4.55,-1.68,21.64);
  scene.add(exterior.surface);
  return (s,t,showGallery)=>{
    exterior.surface.visible=showGallery&&!!s.signal;
    if(exterior.surface.visible)exterior.update(t,s.signal==="bell",s.reduced||t%1.63<.62,Math.min(1,s.elapsed/2700)*.8+.1);
  };
}
