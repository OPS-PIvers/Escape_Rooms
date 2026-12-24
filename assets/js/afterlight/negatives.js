// The strip on the negative reader. What the control camera saw is modelled
// here, lit by its flash and photographed once for each frame. The strip and
// the loupe then show that picture the way colour film holds it: dark for
// light, on an orange base.
import * as T from "../../vendor/three.module.min.js";
import {frameMarks,frameTime} from "./case.js";

// Metres on the reader. Half-frame 35 mm film, a little over nine times life size.
export const strip={wide:.702,high:.323,pitch:.1755,frame:[.163,.219]};
const shot=[480,644],[tall]=[shot[1]/shot[0]];
// The part of a frame that fills the loupe, as tall as it is wide.
const loupe=170/288;

// How film answers light: every layer thins as more reaches it.
const response=`
  float grain(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  vec3 film(vec3 seen){return vec3(.82,.345,.125)*pow(1.+max(seen,0.)*vec3(24.,21.,16.),vec3(-.62,-.74,-.86));}`;
const flat=`varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;

const finish=(color,roughness,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
function slab(w,h,d,r,material){
  const s=new T.Shape(),x=w/2-r,y=h/2-r;
  s.absarc(x,y,r,0,Math.PI/2);s.absarc(-x,y,r,Math.PI/2,Math.PI);s.absarc(-x,-y,r,Math.PI,Math.PI*1.5);s.absarc(x,-y,r,Math.PI*1.5,Math.PI*2);
  const b=Math.min(r,d)*.3,g=new T.ExtrudeGeometry(s,{depth:d-b,bevelSize:b,bevelThickness:b,bevelOffset:-b,bevelSegments:3,curveSegments:8});
  return new T.Mesh(g,material);
}
// Turned about the line of sight; the profile may run either way.
const lathe=(points,material,n=96)=>{if(points[0][1]>points.at(-1)[1])points=[...points].reverse();const m=new T.Mesh(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n),material);m.rotation.x=Math.PI/2;return m};
const tube=(points,r,material,n=60)=>new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),n,r,10),material);

// One control lens in its cassette, with the relay contact beside it. The
// frame is one unit wide.
function subject(){
  const stage=new T.Scene();stage.background=new T.Color(.004,.005,.006);
  const enamel=finish(0x2b4d49,.46,.15),iron=finish(0x34383a,.52,.5),steel=finish(0xa4aaac,.38,.45),brass=finish(0xc9974a,.34,.45),
    bakelite=finish(0x17120f,.30),cloth=finish(0x6b5a45,.95),paint=finish(0xf4f0e2,.6);
  const add=(m,x=0,y=0,z=0,to=stage)=>{m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;to.add(m);return m};
  const bolt=(x,y,z,r,to=stage)=>{
    add(lathe([[0,0],[r*1.5,0],[r*1.5,r*.18],[0,r*.18]],steel,28),x,y,z,to);
    const head=add(lathe([[0,r],[r*.8,r],[r,r*.8],[r,0]],steel,6),x,y,z,to);head.rotation.y=x*9+y*5;return head;
  };
  // The bulkhead: two plates, a cover strip over the joint, and a stiffener.
  add(slab(2.2,2.4,.05,.02,enamel),0,0,-.05);
  add(slab(2.2,.13,.02,.008,enamel),0,.455,0);
  for(let i=0;i<8;i++)add(lathe([[0,.012],[.011,.009],[.017,0]],enamel,20),-.62+.18*i,.455,.018);
  add(slab(.60,.70,.030,.05,iron),-.135,0,0);
  for(const [x,y] of [[-.385,.30],[.115,.30],[-.385,-.30],[.115,-.30]])bolt(x,y,.03,.016);

  // The seat, and the toothed ring the lens turns in.
  const lens=new T.Group();lens.position.set(-.135,0,.03);stage.add(lens);
  add(lathe([[.20,0],[.300,0],[.300,.030],[.288,.042],[.20,.042]],iron,120),0,0,0,lens);
  const mount=new T.Group();lens.add(mount);
  add(lathe([[.196,.03],[.262,.03],[.262,.078],[.254,.086],[.226,.086],[.222,.080],[.204,.080],[.196,.062]],steel,120),0,0,0,mount);
  const teeth=new T.InstancedMesh(slab(.0085,.020,.040,.002,steel).geometry,steel,72),spot=new T.Object3D();
  for(let i=0;i<72;i++){const a=i*Math.PI/36;spot.position.set(.268*Math.sin(a),.268*Math.cos(a),.036);spot.rotation.z=-a;spot.updateMatrix();teeth.setMatrixAt(i,spot.matrix)}
  add(teeth,0,0,0,mount);
  for(let i=0;i<6;i++){const a=(i+.5)*Math.PI/3;add(lathe([[0,.006],[.008,.005],[.0095,0]],iron,20),.243*Math.sin(a),.243*Math.cos(a),.085,mount)}
  // A pressed lens: steps of prism round a clear eye.
  const steps=[[0,.112],[.05,.108],[.085,.098],[.104,.088]];
  for(const r of [.105,.135,.165])steps.push([r,.100],[r+.012,.098],[r+.026,.084],[r+.029,.076]);
  steps.push([.20,.070]);
  add(lathe(steps,finish(0x263f3a,.12,0,{envMapIntensity:1.5}),120),0,0,0,mount);
  // The painted index on the mount, and the fixed mark it belongs beside.
  const arrow=new T.Shape();arrow.moveTo(0,.232);arrow.lineTo(.043,.140);arrow.lineTo(.013,.150);arrow.lineTo(-.013,.150);arrow.lineTo(-.043,.140);arrow.closePath();
  add(new T.Mesh(new T.ExtrudeGeometry(arrow,{depth:.008,bevelSize:.002,bevelThickness:.002,bevelSegments:2}),paint),0,0,.104,mount);
  add(slab(.012,.040,.010,.003,paint),0,.305,.028,lens);

  // Cracked through: one line in from the rim, forking at the middle.
  const crack=new T.Group();lens.add(crack);
  const glint=new T.MeshBasicMaterial({color:new T.Color(2.2,2.3,2.2),side:T.DoubleSide}),facet=new T.MeshBasicMaterial({color:new T.Color(.42,.48,.46),side:T.DoubleSide,transparent:true,opacity:.38});
  const height=(x,y)=>.116-.55*(x*x+y*y);
  let seed=7;const jog=()=>{seed=(seed*16807)%2147483647;return seed/2147483647-.5};
  const split=(line,width,material,shift=0)=>{
    const pts=[];
    line.forEach((p,i)=>{if(!i){pts.push(p);return}const q=line[i-1];for(let k=1;k<=6;k++){const f=k/6,w=k===6?0:.0075;pts.push([q[0]+(p[0]-q[0])*f+jog()*w,q[1]+(p[1]-q[1])*f+jog()*w])}});
    const pos=[],index=[];
    pts.forEach((p,i)=>{
      const a=pts[Math.max(i-1,0)],b=pts[Math.min(i+1,pts.length-1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l;
      const w=width*(1-.55*i/pts.length)*(1+.9*jog());
      for(const s of [-1,1]){const x=p[0]+nx*(w*s+shift),y=p[1]+ny*(w*s+shift);pos.push(x,y,height(x,y)+.002)}
      if(i)index.push(2*i-2,2*i-1,2*i,2*i,2*i-1,2*i+1);
    });
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(index);
    crack.add(new T.Mesh(g,material));
  };
  const k=.00365,stem=[[-52,20],[-34,15],[-16,9],[-10,-5]],lower=[[-10,-5],[14,-10],[27,-24],[40,-37]],upper=[[-10,-5],[11,15],[29,10],[45,23]];
  for(const line of [stem,lower,upper]){
    const at=line.map(p=>p.map(v=>v*k));
    split(at,.0036,glint);split(at,.0070,facet,.0074);
  }
  for(const line of [[[-16,9],[-22,28],[-18,41]],[[14,-10],[8,-24],[12,-38]],[[29,10],[41,2]]])split(line.map(p=>p.map(v=>v*k)),.0016,glint);

  // The keeper contact: two silver studs on a bakelite block, and their leads.
  add(slab(.205,.50,.052,.016,bakelite),.345,0,0);
  for(const y of [-.212,.212])add(lathe([[0,.010],[.010,.009],[.013,0]],brass,24),.345,y,.052);
  for(const s of [-1,1]){
    const y=.122*s;
    add(lathe([[0,.044],[.036,.044],[.043,.038],[.043,.026],[.056,.026],[.060,.020],[.060,0]],brass,48),.345,y,.052);
    add(lathe([[0,.050],[.020,.049],[.025,.043]],steel,40),.345,y,.052);
    add(slab(.030,.085,.008,.006,brass),.345,y+.066*s,.054);
  }
  add(tube([[.345,.205,.066],[.345,.27,.085],[.352,.36,.075],[.36,.50,.045],[.36,.80,.035]],.0145,cloth));
  add(tube([[.345,-.205,.066],[.345,-.27,.085],[.335,-.36,.080],[.30,-.47,.045],[.30,-.80,.035]],.0145,cloth));
  for(const [x,y] of [[.36,.56],[.302,-.52]]){add(slab(.075,.030,.012,.006,steel),x,y,.045);bolt(x+.028,y,.052,.007)}
  // Welded: the metal ran and set between the studs, and scorched the block.
  const weld=new T.Group(),slag=finish(0xd6d2c6,.44,.2);stage.add(weld);
  const run=[];for(let i=0;i<=14;i++)run.push([.345+.009*Math.sin(i*1.9),-.098+.014*i,.098+.005*Math.sin(i*2.7)]);
  const seam=add(tube(run,.027,slag,90),0,0,0,weld),lump=seam.geometry.attributes.position;
  for(let i=0;i<lump.count;i++){const y=lump.getY(i),f=1+.26*Math.sin(y*61)+.16*Math.sin(y*133+1.4);lump.setX(i,.345+(lump.getX(i)-.345)*f);lump.setZ(i,.098+(lump.getZ(i)-.098)*f)}
  seam.geometry.computeVertexNormals();
  for(const [x,y,r] of [[.388,-.03,.009],[.302,.045,.007],[.395,.05,.005],[.296,-.055,.006]])add(new T.Mesh(new T.SphereGeometry(r,16,12),slag),x,y,.056,weld);

  // The worm that turns the cassette, in its brackets.
  const worm=new T.Group();worm.position.set(-.135,-.372,.07);stage.add(worm);
  const shaft=add(new T.Mesh(new T.CylinderGeometry(.017,.017,1.4,28),steel),0,0,0,worm);shaft.rotation.z=Math.PI/2;
  const helix=[];for(let i=0;i<=180;i++){const a=i*Math.PI/10;helix.push([-.13+.26*i/180,.029*Math.cos(a),.029*Math.sin(a)])}
  add(new T.Mesh(new T.CylinderGeometry(.027,.027,.27,32),brass),0,0,0,worm).rotation.z=Math.PI/2;
  add(tube(helix,.0075,brass,720),0,0,0,worm);
  for(const x of [-.235,.215]){add(slab(.075,.115,.060,.014,iron),x,-.012,-.070,worm);add(new T.Mesh(new T.CylinderGeometry(.034,.034,.062,40),iron),x,0,0,worm).rotation.z=Math.PI/2;bolt(x,-.050,-.012,.009,worm)}

  const flash=new T.SpotLight(0xfff4e4,34,12,.42,.75,2);flash.position.set(-.92,1.05,2.7);flash.target.position.set(.02,-.02,0);
  flash.castShadow=true;flash.shadow.mapSize.set(1024,1024);flash.shadow.camera.near=1.5;flash.shadow.camera.far=5;flash.shadow.bias=-.0006;flash.shadow.normalBias=.004;flash.shadow.radius=3;
  stage.add(flash,flash.target,new T.HemisphereLight(0xcfe0ea,0x40382e,.42));
  const camera=new T.PerspectiveCamera(2*Math.atan(tall/6)*180/Math.PI,1/tall,.5,8);
  camera.position.set(.34,-.20,2.97);camera.lookAt(0,0,.03);
  return {stage,camera,pose([fork,down,bridge]){crack.visible=fork;mount.rotation.z=down?Math.PI:0;weld.visible=bridge}};
}

export function negatives(renderer,c,probe){
  const n=c.order.length,sheet=new T.WebGLRenderTarget(shot[0]*n,shot[1],{type:T.HalfFloatType,samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:4});
  const late=c.order.map(t=>t>=c.strike?1:0);
  const picture=`
    uniform sampler2D sheet;uniform float late[${n}];
    // Lightning gets in at the edge of the glass and streaks the exposure.
    float streak(vec2 p){vec2 a=p-vec2(.30,.44),d=normalize(vec2(.80,.42));float l=dot(a,d),w=abs(dot(a,vec2(-d.y,d.x)));
      return (exp(-w*w*2600.)*.9+exp(-w*w*160.)*.22)*exp(-l*l*7.);}
    vec3 seen(int i,vec2 p,float soft){
      vec2 q=clamp(p,vec2(.004),vec2(.996));
      vec3 s=textureLod(sheet,vec2((q.x+float(i))/${n}.,q.y),soft).rgb;
      vec2 e=p-.5;s*=1.-.62*dot(e,e);
      return s+vec3(.86,.94,1.)*streak(vec2(p.x,(p.y-.5)*${tall.toFixed(4)}+.5))*late[i];
    }`;
  let ready=false;
  function expose(){
    if(ready)return;
    ready=true;
    const {stage,camera,pose}=subject();
    if(probe)stage.environment=probe;
    const {autoClear,shadowMap,toneMapping}=renderer,before=renderer.getRenderTarget(),shadows=shadowMap.enabled,kind=shadowMap.type;
    renderer.autoClear=true;shadowMap.enabled=true;shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.NoToneMapping;
    sheet.scissorTest=true;
    c.order.forEach((_,i)=>{
      pose(frameMarks(c,i));
      sheet.viewport.set(i*shot[0],0,...shot);sheet.scissor.set(i*shot[0],0,...shot);
      renderer.setRenderTarget(sheet);renderer.render(stage,camera);
    });
    renderer.setRenderTarget(before);
    renderer.autoClear=autoClear;shadowMap.enabled=shadows;shadowMap.type=kind;renderer.toneMapping=toneMapping;
    stage.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}o.shadow?.dispose()});
  }

  // What was exposed on the film besides the picture: the frame, the time,
  // and the maker's edge print.
  const type=document.createElement("canvas");type.width=1404;type.height=646;
  const g=type.getContext("2d"),scale=type.width/strip.wide;
  g.fillStyle="#000";g.fillRect(0,0,type.width,type.height);g.textBaseline="middle";
  const middle=i=>type.width/2+(i-(n-1)/2)*strip.pitch*scale;
  c.order.forEach((_,i)=>{
    const x=middle(i),half=strip.frame[1]*scale/2;
    g.font="bold 40px monospace";
    g.fillStyle="#f00";g.textAlign="left";g.fillText("K/"+"ABCD"[i],x-140,type.height/2-half+36);
    g.fillStyle="#0f0";g.textAlign="right";g.fillText(frameTime(c,i),x+142,type.height/2+half-34);
    g.fillStyle="#8a0000";g.font="bold 17px sans-serif";g.textAlign="center";
    g.fillText(`${11+i}`,x-80,type.height-13);g.fillText(`${11+i}A`,x+84,type.height-13);g.fillText("SAFETY FILM",x,14);
    for(const [a,b] of [[x-62,type.height-13],[x+108,type.height-13]]){g.beginPath();g.moveTo(a,b-6);g.lineTo(a+9,b);g.lineTo(a,b+6);g.fill()}
  });
  const print=new T.CanvasTexture(type);print.anisotropy=8;
  const uniforms={sheet:{value:sheet.texture},late:{value:late},print:{value:print},light:{value:new T.Color()},gain:{value:new Float32Array(n)},soft:{value:0},fog:{value:0},stamped:{value:1}};
  // Fogged through the wrong filter, soft until it is printed, and then sharp.
  function show({light,printed=true,clear=true,frame=-1}){
    expose();
    uniforms.light.value.setHex(light);uniforms.soft.value=printed?0:3.4;uniforms.fog.value=printed?0:clear?.25:.90;uniforms.stamped.value=printed?1:0;
    for(let i=0;i<n;i++)uniforms.gain.value[i]=printed?(i===frame?1.22:.74):1;
  }
  const mesh=new T.Mesh(new T.PlaneGeometry(strip.wide,strip.high),new T.ShaderMaterial({uniforms,vertexShader:flat,toneMapped:false,fragmentShader:`
    uniform sampler2D print;uniform vec3 light;uniform float gain[${n}],soft,fog,stamped;varying vec2 u;
    ${response}${picture}
    float block(vec2 p,vec2 half_,float r){vec2 q=abs(p)-half_+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
    void main(){
      vec2 p=(u-.5)*vec2(${strip.wide},${strip.high});
      float px=max(fwidth(p.x),fwidth(p.y)),stamp=dot(texture2D(print,u).rg,vec2(1.,stamped));
      float at=p.x/${strip.pitch}+${(n/2).toFixed(1)};int i=int(clamp(floor(at),0.,${n-1}.));
      vec2 f=vec2(p.x-(float(i)-${((n-1)/2).toFixed(1)})*${strip.pitch},p.y);
      const vec2 size=vec2(${strip.frame});
      float edge=smoothstep(px*.6,-px*.6,block(f,size*.5,.0022));
      vec3 clear=film(vec3(0.)),c=film(vec3(stamp*2.));
      float speck=grain(floor(p*4200.));
      if(edge>0.){
        float lod=max(log2(px/size.x*${shot[0]}.),0.);
        vec3 s=seen(i,f/size+.5,max(lod,soft));
        s=mix(s,vec3(.30),fog)*(1.+.24*(speck-.5))+stamp*4.;
        c=mix(c,film(s)*gain[i],edge);
      }
      // Holes punched four to a frame let the light straight through.
      float row=abs(p.y)-.1300,k=(fract(p.x/.043875)-.5)*.043875;
      float hole=smoothstep(px*.6,-px*.6,block(vec2(k,row),vec2(.0091,.0128),.0032));
      float rim=smoothstep(.0032,.0,abs(block(vec2(k,row),vec2(.0091,.0128),.0032)));
      c*=1.-.22*rim;
      c=mix(c,vec3(1.),hole);
      // It bows a little, so the lamp overhead slides along it.
      c=c*(.97+.05*sin(p.x*7.+1.))*light+vec3(.020,.017,.014)*smoothstep(.02,.16,p.y)*(1.-hole);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`}));

  // One frame under the loupe, as an image the panel can lay out.
  const kept=[];
  function enlarge(i){
    if(kept[i])return kept[i];
    expose();
    const size=[640,Math.round(640*loupe)],out=new T.WebGLRenderTarget(...size),eye=new T.OrthographicCamera(-.5,.5,.5,-.5,0,2);
    const quad=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms:{...uniforms,pick:{value:i}},vertexShader:flat,toneMapped:false,fragmentShader:`
      uniform int pick;varying vec2 u;${response}${picture}
      void main(){
        vec3 s=seen(pick,vec2(u.x,.5+(u.y-.5)*${(loupe/tall).toFixed(5)}),0.)*(1.+.20*(grain(floor(u*vec2(520.,307.)))-.5));
        gl_FragColor=sRGBTransferOETF(vec4(film(s)*vec3(1.,.96,.86),1.));
      }`})),scene=new T.Scene();
    quad.position.z=-1;scene.add(quad);
    const before=renderer.getRenderTarget(),bytes=new Uint8Array(size[0]*size[1]*4);
    renderer.setRenderTarget(out);renderer.render(scene,eye);renderer.readRenderTargetPixels(out,0,0,...size,bytes);renderer.setRenderTarget(before);
    const canvas=document.createElement("canvas");[canvas.width,canvas.height]=size;
    const ctx=canvas.getContext("2d"),image=ctx.createImageData(...size),row=size[0]*4;
    for(let y=0;y<size[1];y++)image.data.set(bytes.subarray((size[1]-1-y)*row,(size[1]-y)*row),y*row);
    ctx.putImageData(image,0,0);
    out.dispose();quad.geometry.dispose();quad.material.dispose();
    return kept[i]=canvas.toDataURL("image/jpeg",.88);
  }
  return {mesh,show,enlarge};
}
