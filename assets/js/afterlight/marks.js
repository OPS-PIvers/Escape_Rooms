// What lies on a surface without being a thing of its own: the shadow and the
// stained light under each vessel on the island, and the wet boot prints from
// the gallery door to the coat peg and on toward the receiver. The glass is
// drawn live and the station's light is baked, so without these it would float.
import * as T from "../../vendor/three.module.min.js";
import {at,shadows} from "./trim.js";

const top=.9192;
// x, z, heading, left foot, how wet. They dry as they go.
const prints=[
  [.083,3.094,2.557,1,1],[-.095,2.752,2.459,0,.98],[-.475,2.779,3.103,1,.97],[-.835,2.688,-2.804,0,.96],
  [-1.042,2.492,1.93,0,.82],[-1.336,2.264,2.27,1,.73],[-1.447,1.907,2.242,0,.63],[-1.816,1.76,2.499,1,.53],
  [-1.987,1.423,2.403,0,.44],[-2.371,1.326,2.566,1,.34],[-2.485,.959,1.962,0,.24],
];
// Where the coat and the boots have dripped: x, z, radius, squash.
const pools=[[-1.03,3.02,.19,.62],[-.84,2.9,.045,.8],[-1.27,2.93,.03,.8],[-.93,2.83,.021,.8],[-1.16,2.85,.016,.85]];

const vertexShader=`
  attribute vec3 kind;attribute vec4 shape;attribute vec3 dye;
  varying vec3 world,k,ink;varying vec4 s;varying vec2 u;
  void main(){k=kind;s=shape;ink=dye;u=uv;world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const fragmentShader=`
  uniform samplerCube reflection;uniform float lamp;
  varying vec3 world,k,ink;varying vec4 s;varying vec2 u;
  float hash(vec2 u){vec3 p=fract(vec3(u.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float t=0.,a=.5;for(int i=0;i<4;i++){t+=a*noise(p);p=mat2(.8,.6,-.6,.8)*p*2.03+3.1;a*=.5;}return t;}
  // A film of water: it darkens what it wets and mirrors the room.
  void film(float wet,vec2 tilt){
    vec3 v=normalize(cameraPosition-world),n=normalize(vec3(tilt.x,1.,tilt.y)),r=reflect(-v,n);
    float fresnel=.03+.97*pow(1.-max(dot(n,v),0.),5.);
    vec3 room=textureCube(reflection,vec3(-r.x,r.y,r.z)).rgb;
    gl_FragColor=vec4(sqrt(room*fresnel*1.15)*wet*.62,wet*mix(.52,.30,fresnel));
  }
  void main(){
    if(k.x<.5){
      // Under a vessel. u is in radii of its foot; s holds the foot's radius,
      // the height of what fills it and the way the bench lamp throws it.
      float r=length(u),h=s.y/s.x;
      float under=smoothstep(1.03,.80,r)*.17,rim=exp(-pow((r-1.0)/.05,2.))*.30;
      float near=smoothstep(.97,1.0,r)*exp(-(r-1.)/.21)*.42;
      // The long soft shadow away from the lamp, stained by what it came through.
      float along=dot(u,s.zw),side=dot(u,vec2(-s.w,s.z)),reach=min(2.6,.55*h+.7);
      float wide=1.02+.16*max(along,0.);
      float thrown=smoothstep(wide+.10+.12*max(along,0.),wide-.18-.10*max(along,0.),abs(side))
        *smoothstep(-.4,.35,along)*smoothstep(reach+1.,reach-.5,along)*smoothstep(.93,1.02,r);
      float power=thrown*(.21+.19*lamp)*exp(-max(along-1.,0.)*.42);
      // The liquid gathers the light into a bright heart in the middle of it.
      float heart=exp(-pow(side/.30,2.))*exp(-pow((along-1.30)/.52,2.))*smoothstep(1.,1.08,r)*k.y;
      float fade=smoothstep(3.7,2.4,r);
      // Seen past the liquid's edge, the thick foot of the glass carries its
      // colour round and dims the bench below it.
      float foot=smoothstep(.70,.88,r)*smoothstep(1.01,.95,r)*.30;
      // Clear water and its glass hold back very little.
      float clear_=smoothstep(.40,.75,min(ink.r,min(ink.g,ink.b)));power*=1.-.72*clear_;near*=1.-.35*clear_;foot*=1.-.80*clear_;rim*=1.-.50*clear_;
      float dark=clamp(under+rim+near+power+foot,0.,.78)*fade;
      vec3 stain=mix(vec3(.55),ink,.75*k.y);
      gl_FragColor=vec4((stain*power*.62+ink*ink*foot*.62+(ink*.8+.2)*heart*(.03+.08*lamp))*fade,dark);
    }else if(k.x<1.5){
      // A wellington's sole, u in centimetres: toe forward, outside edge out.
      vec2 p=u;p.x-=.45*smoothstep(-4.,9.,p.y)*exp(-pow((p.y-4.)/9.,2.));
      float fray=(fbm(u*.95+s.x*9.)-.47)*1.6;
      float fore=length((p-vec2(.0,5.2))/vec2(4.7,8.0)),heel=length((p-vec2(-.1,-9.6))/vec2(3.6,4.3));
      float waist=length((p-vec2(-.5,-3.4))/vec2(2.5,4.2));
      float d=min(min(fore,heel),waist+.22*(1.-k.y));
      float body=smoothstep(1.03,.90,d+fray*.10);
      // Zigzag bars, with the water squeezed out along their edges.
      float zig=abs(fract(p.x*.34+.5)-.5)*1.7;
      // Too far off to tell the bars apart, they run together.
      float near_=1.-smoothstep(.35,1.1,length(fwidth(u))),tread=mix(.62,smoothstep(-.35,.45,sin((p.y+zig)*3.4)+.5*(k.y-.5)+fray*.5),near_);
      if(p.y<-1.8&&p.y>-5.4)tread*=.35*k.y;
      float dried=smoothstep(.72-.62*k.y,.86-.45*k.y,fbm(u*.42+s.x*31.));
      float line=smoothstep(.80,.95,d+fray*.10)*body*.35;
      float wet=body*clamp(mix(.16,1.,tread)+line,0.,1.)*mix(dried,1.,smoothstep(.55,1.,k.y))*(.30+.70*k.y);
      film(wet,(vec2(noise(u*1.9),noise(u*1.9+7.))-.5)*.09*near_);
    }else{
      float a=atan(u.y,u.x),r=length(u);
      float edge=1.+.17*sin(2.*a+s.x*7.)+.10*sin(3.*a+s.x*3.)+.05*sin(7.*a+s.x)+.10*(fbm(u*3.+s.x)-.5);
      float wet=smoothstep(edge*.80,edge*.765,r);
      // Surface tension rounds the lip, which is where it catches the light.
      float lip=smoothstep(.60,.78,r/edge)*wet;
      film(wet,normalize(u+1e-4)*lip*.42+(vec2(noise(world.xz*26.),noise(world.xz*26.+5.))-.5)*.02);
    }
  }`;

// Coloured bottles are clear to the light bake, so the ones out on the wall
// benches get their contact shadow here. The island's are done with the dyes.
export function underBottles(set){
  const found=new Map();
  for(const mesh of set.parts.stock?.children??[]){
    const {stand,reach}=mesh.geometry.attributes;
    if(!stand)continue;
    for(let i=0;i<stand.count;i++){
      const [x,y,z,r]=[stand.getX(i),stand.getY(i),stand.getZ(i),reach.getY(i)];
      if(y<.86||y>.93||Math.abs(x)<1.55&&z>-1.4&&z<.2||r<.028)continue;
      found.set([x,z].map(v=>v.toFixed(2)).join(),[x,y,z,Math.round(r*500)/500]);
    }
  }
  const group=new T.Group();
  for(const size of new Set([...found.values()].map(b=>b[3])))
    group.add(shadows(size,[...found.values()].filter(b=>b[3]===size).map(([x,y,z])=>at(x,y+.0009,z,-Math.PI/2)),.010));
  group.name="contact";
  return group;
}

// The rubber feet of the two loose stools are too small for the light bake to
// ground them. Plan position and heading as in instruments.py.
export function underStools(){
  const feet=[];
  for(const [x,y,turn] of [[-2.72,-.42,.3],[2.73,-.98,1.1]])for(let i=0;i<4;i++){
    const a=Math.PI/4+i*Math.PI/2+turn;
    feet.push(at(x+.197*Math.cos(a),.0021,-y-.197*Math.sin(a),-Math.PI/2));
  }
  const patch=shadows(.0155,feet,.004);patch.name="contact";
  return patch;
}

// One flat patch for each mark, all in one draw.
export function marks(set){
  const position=[],uv=[],kind=[],shape=[],dye=[],index=[];
  const patch=(x,y,z,half,turn,span,k,s,ink=[1,1,1])=>{
    const n=position.length/3,c=Math.cos(turn),q=Math.sin(turn);
    for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const right=a*half[0],on=b*half[1];
      // Forward is along the heading, measured the way the plan is drawn.
      position.push(x+on*c+right*q,y,z-on*q+right*c);uv.push(a*span[0],b*span[1]);
      kind.push(...k);shape.push(...s);dye.push(...ink);
    }
    index.push(n,n+1,n+2,n,n+2,n+3);
  };
  // Each body of liquid on the island stands in a vessel a little wider. A
  // coloured bottle is its own vessel, rounded in at the foot.
  const seen=new Set();
  for(const name of ["liquid","stock"])for(const mesh of set.parts[name]?.children??[]){
    const {stand,reach,pigment}=mesh.geometry.attributes;
    if(!stand)continue;
    for(let i=0;i<stand.count;i++){
      const x=stand.getX(i),y=stand.getY(i),z=stand.getZ(i),r=reach.getY(i)*(name==="stock"?.93:1.05),key=[x,z].map(v=>v.toFixed(2)).join();
      if(seen.has(key)||y<top-.002||y>top+.02||r<.028)continue;
      seen.add(key);
      const from=[x-.64,z+.78],far=Math.hypot(...from)||1,m=3.8;
      // The camera looks along the page here, so u runs with x and v with z.
      const n=position.length/3;
      for(const [a,b] of [[-m,-m],[-m,m],[m,m],[m,-m]]){
        position.push(x+a*r,top+.0004*(seen.size%7)/7,z+b*r);uv.push(a,b);kind.push(0,name==="stock"?.45:1,0);
        shape.push(r,reach.getX(i)-top,from[0]/far,from[1]/far);dye.push(pigment.getX(i),pigment.getY(i),pigment.getZ(i));
      }
      index.push(n,n+1,n+2,n,n+2,n+3);
    }
  }
  prints.forEach(([x,z,heading,left,wet],i)=>patch(x,.0019+.00002*i,z,[.062,.160],heading,[left?-6.2:6.2,16],[1,wet,0],[i+.37,0,0,0]));
  pools.forEach(([x,z,r,squash],i)=>patch(x,.0016+.00002*i,z,[r*1.35,r*squash*1.35],Math.PI/2,[1.35,1.35],[2,1,0],[i*1.7+.4,0,0,0]));
  const g=new T.BufferGeometry();
  const put=(name,data,n)=>g.setAttribute(name,new T.Float32BufferAttribute(data,n));
  put("position",position,3);put("uv",uv,2);put("kind",kind,3);put("shape",shape,4);put("dye",dye,3);g.setIndex(index);
  const mesh=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:{reflection:set.uniforms.roomReflection,lamp:set.uniforms.lamp},vertexShader,fragmentShader,
    transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
  }));
  mesh.name="marks";mesh.renderOrder=-5;mesh.frustumCulled=false;mesh.raycast=()=>{};
  return mesh;
}
