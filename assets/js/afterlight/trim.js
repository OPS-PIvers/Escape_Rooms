// Small live fittings that stand among the baked ones: how they are shaped,
// what they are made of, and the soft shadow each leaves on what it is fixed to.
import * as T from "../../vendor/three.module.min.js";

// Colour, and how much of a metal it is.
export const steel=[.60,.63,.64,1],brass=[.72,.50,.20,1],black=[.022,.025,.027,.25],backing=[.030,.034,.040,.1],
  silvered=[.90,.96,.97,1.6],edge=[.46,.66,.62,.5],white=[.70,.70,.66,0],scarlet=[.34,.020,.012,.12];

const fragmentShader=`
  uniform samplerCube reflection;uniform vec3 glow;uniform float rough,lens;
  varying vec3 world,n;varying vec2 u;varying vec4 k;
  void main(){
    vec3 a=normalize(n)*(gl_FrontFacing?1.:-1.),v=normalize(cameraPosition-world),r=reflect(-v,a);
    // The strip over the bench, and what comes off the island and the ceiling.
    float key=max(dot(a,normalize(vec3(-.62*sign(world.x),.76,.18))),0.),sky=.5+.5*a.y;
    vec3 light=vec3(.95,1.,1.02)*key*.62+mix(vec3(.10,.11,.11),vec3(.27,.29,.30),sky);
    vec3 room=textureCube(reflection,vec3(-r.x,r.y,r.z),rough).rgb;
    float metal=min(k.a,1.),fresnel=pow(1.-max(dot(a,v),0.),5.);
    float strip=pow(max(dot(r,normalize(vec3(-.55*sign(world.x),.82,.10))),0.),60.);
    vec3 c=k.rgb*light*(1.-.72*metal)+(room*1.5+strip*1.6)*mix(vec3(.04+.5*fresnel),k.rgb,metal)*max(1.,k.a);
    // A pressed lens: rings of prism round a clear eye, brightest over the lamp.
    if(lens>0.){
      float d=length(u)/lens,ring=.5+.5*cos(d*30.),fine=clamp(fwidth(d)*8.,0.,1.);
      float body=.20+.95*exp(-d*d*2.6)+.16*(mix(ring,.5,fine)-.5)*step(.3,d);
      c+=glow*body*(1.-.55*smoothstep(.80,1.,d))+dot(glow,vec3(.33))*exp(-d*d*16.)*.55;
    }
    gl_FragColor=vec4(sqrt(max(c,0.)),1.);
  }`;
const vertexShader=`
  attribute vec4 finish;varying vec3 world,n;varying vec2 u;varying vec4 k;
  void main(){
    k=finish;u=position.xy;n=mat3(modelMatrix)*normal;
    vec4 w=modelMatrix*vec4(position,1.);world=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;
  }`;
// How blurred its reflections are, and the radius of the lens if it is one.
export const trim=(reflection,rough=2.5,lens=0)=>new T.ShaderMaterial({vertexShader,fragmentShader,
  uniforms:{reflection:reflection||{value:null},glow:{value:new T.Color(0,0,0)},rough:{value:rough},lens:{value:lens}}});

// Several shapes in several finishes, as one.
export function assemble(pieces){
  const position=[],normal=[],finish=[],p=new T.Vector3(),q=new T.Vector3(),turn=new T.Matrix3();
  for(const [shape,colour,at=new T.Matrix4()] of pieces){
    const g=shape.index?shape.toNonIndexed():shape;turn.getNormalMatrix(at);
    for(let i=0;i<g.attributes.position.count;i++){
      p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(at);q.fromBufferAttribute(g.attributes.normal,i).applyMatrix3(turn).normalize();
      position.push(...p);normal.push(...q);finish.push(...colour);
    }
    g.dispose();shape.dispose();
  }
  const out=new T.BufferGeometry();
  out.setAttribute("position",new T.Float32BufferAttribute(position,3));
  out.setAttribute("normal",new T.Float32BufferAttribute(normal,3));
  out.setAttribute("finish",new T.Float32BufferAttribute(finish,4));
  return out;
}
export const at=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).setPosition(x,y,z);
// The soft shadow behind a sheet w by h that is held at its top edge and
// stands off by `lift` at the foot, on a face just behind it.
export function sheetShadow(w,h,lift){
  const pad=.03,mesh=new T.Mesh(new T.PlaneGeometry(w+pad*2,h+pad*2),new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec2 u;void main(){u=(uv-.5)*vec2(${(w+pad*2).toFixed(4)},${(h+pad*2).toFixed(4)});gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 u;void main(){float t=clamp(.5-u.y/${h.toFixed(4)},0.,1.),off=${lift.toFixed(4)}*t*t,s=.0014+off*1.1;
      vec2 q=abs(u+vec2(0.,off*.9))-vec2(${(w/2).toFixed(4)},${(h/2).toFixed(4)});float d=length(max(q,0.))+min(max(q.x,q.y),0.);
      gl_FragColor=vec4(0.,0.,0.,mix(.34,.5,t)*(1.-smoothstep(-s,s*1.5,d)));}`}));
  mesh.raycast=()=>{};mesh.renderOrder=-4;
  return mesh;
}
export const turned=(points,n=48)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n).rotateX(Math.PI/2);

// Soft dark patches where round things of radius r meet a flat face: one for
// each matrix, lying a hair above it and falling a little below centre. A low
// thing has a tight one: raise `fade`.
export function shadows(r,places,fall=.007,fade=85){
  const size=r*2+.07*Math.min(1,170/fade),mesh=new T.InstancedMesh(new T.PlaneGeometry(size,size),new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:`varying vec2 u;void main(){u=(uv-.5)*${size.toFixed(4)};gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 u;void main(){float d=length(u+vec2(0.,${fall.toFixed(4)}))-${r.toFixed(4)};
      gl_FragColor=vec4(0.,0.,0.,.62*exp(-max(d,0.)*${fade.toFixed(1)})*smoothstep(${(size/2).toFixed(4)},${(size/2-Math.min(.02,1.7/fade)).toFixed(4)},length(u)));}`}),places.length);
  places.forEach((m,i)=>mesh.setMatrixAt(i,m));
  mesh.raycast=()=>{};mesh.renderOrder=-4;
  return mesh;
}
