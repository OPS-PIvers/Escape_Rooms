import * as T from "../../vendor/three.module.min.js";

// The liquids in the flasks, beakers and tubes. Each one is a turned body
// standing on its own axis, so the path a line of sight takes through it can
// be worked out exactly: bend in at the front, cross the liquid, bend out at
// the back. That is what turns the room upside down in a full flask, and why
// a thin tube is paler than a wide one.
const names=["liquid","bathwater","feed0","feed1","feed2","stock"];
export const liquidNames=names;

// Joins the triangles into separate bodies and gives every vertex the axis,
// the foot, the surface and the widest radius of the body it belongs to.
function bodies(g){
  const p=g.attributes.position,n=p.count,parent=new Uint32Array(n).map((_,i)=>i);
  const root=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i};
  const join=(a,b)=>{a=root(a);b=root(b);if(a!==b)parent[a]=b};
  const at=new Map();
  for(let i=0;i<n;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*5e4)).join();
    if(at.has(key))join(i,at.get(key));else at.set(key,i);
  }
  const index=g.index.array;
  for(let i=0;i<index.length;i+=3){join(index[i],index[i+1]);join(index[i],index[i+2])}
  const boxes=new Map();
  for(let i=0;i<n;i++){
    const k=root(i);let b=boxes.get(k);
    if(!b)boxes.set(k,b=new T.Box3());
    b.expandByPoint(new T.Vector3().fromBufferAttribute(p,i));
  }
  const axis=new Float32Array(n*3),reach=new Float32Array(n*2);
  for(let i=0;i<n;i++){
    const b=boxes.get(root(i));
    axis.set([(b.min.x+b.max.x)/2,b.min.y,(b.min.z+b.max.z)/2],i*3);
    reach.set([b.max.y,(b.max.x-b.min.x)/2],i*2);
  }
  g.setAttribute("stand",new T.BufferAttribute(axis,3));
  g.setAttribute("reach",new T.BufferAttribute(reach,2));
}

const vertexShader=`
  attribute vec3 stand;attribute vec2 reach;attribute vec4 pigment,finish;
  varying vec3 world,axis;varying vec4 tint;varying vec4 body;varying float top;
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    world=p.xyz;axis=normalize(mat3(modelMatrix)*normal);tint=vec4(pigment.rgb,finish.x);
    vec3 foot=(modelMatrix*vec4(stand,1.)).xyz;
    body=vec4(foot,reach.y);
    top=(modelMatrix*vec4(stand.x,reach.x,stand.z,1.)).y;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`;
const fragmentShader=`
  uniform samplerCube reflection;uniform sampler2D colour;uniform mat4 clip;
  uniform float moving,lamp;uniform vec3 dye;
  varying vec3 world,axis;varying vec4 tint,body;varying float top;
  void main(){
    vec3 v=normalize(cameraPosition-world),n=normalize(axis);
    vec3 ink=tint.rgb*dye;
    float facing=clamp(dot(n,v),0.,1.);
    float surface=smoothstep(.5,.9,n.y);
    // Down through the liquid from where the eye meets it.
    vec3 d=refract(-v,n,1./1.34);
    vec2 q=world.xz-body.xz;
    // The far side of the meniscus faces the axis: it is surface, not wall.
    if(dot(n.xz,q)<0.)surface=1.;
    float r=max(length(q),.004);
    // Above the shoulder of a flask the wall leans in: use the girth here.
    float girth=surface>.5?body.w:r;
    float a=dot(d.xz,d.xz),b=dot(q,d.xz),c=dot(q,q)-girth*girth;
    float across=a>1e-5?(-b+sqrt(max(b*b-a*c,0.)))/a:9.;
    float floor_=d.y<-1e-4?(body.y-world.y)/d.y:9.;
    float lid=d.y>1e-4?(top-world.y)/d.y:9.;
    float path=clamp(min(across,min(floor_,lid)),.001,.3);
    vec3 out_=world+d*path;
    vec3 m=vec3(-(out_.x-body.x),0.,-(out_.z-body.z))/girth;
    bool wall=path>=across-1e-4;
    vec3 away=wall?refract(d,normalize(m+vec3(0.,1e-4,0.)),1.34):d;
    // Near the critical angle the wall turns from a window into a mirror, and
    // shows the floor of the vessel over again.
    float open_=1.;vec3 again=out_;
    if(wall){
      vec3 inward=normalize(m+vec3(0.,1e-4,0.));float lean=dot(d,inward),left=1.-1.34*1.34*(1.-lean*lean);
      open_=smoothstep(.0,.42,sqrt(max(left,0.)));
      vec3 back=reflect(d,inward);again=out_+back*(back.y<-1e-3?min(.3,(body.y-out_.y)/back.y):.3);
      vec2 in_=again.xz-body.xz;again.xz=body.xz+in_*min(1.,body.w*.62/max(length(in_),1e-4));
    }
    // Past the critical angle the ray would turn back inside. Let it slide
    // along the wall instead, which meets the bent rays without a tear.
    if(dot(away,away)<.1)away=normalize(d-normalize(m)*dot(d,normalize(m)));
    // What stands behind: the copied frame, read where that line of sight
    // reaches the bench or the wall beyond.
    // The narrow tubes stand right in front of their frosted strip.
    float reach=body.w<.024?.09:.42;if(body.w<.024){away.y*=.35;open_=1.;}
    float throwing=away.y<-1e-3?min(reach,(body.y-.004-out_.y)/away.y):reach;
    vec3 beyond=out_+away*(floor_<across&&d.y<0.?.012:max(.004,throwing));
    vec4 s=clip*vec4(beyond,1.);
    vec2 uv=s.xy/s.w*.5+.5;
    vec3 behind;
    if(moving<.5){
      behind=texture2D(colour,clamp(uv,.002,.998)).rgb;behind*=behind;
      if(body.w<.062||wall){
        // Bottle glass is uneven: it carries colours through, not outlines. A
        // curved wall squeezes so much of the bench together that it does too.
        vec2 w=vec2(.010,.014)*(wall?1.6:1.)/max(.5,distance(cameraPosition,world));
        vec3 more=vec3(0.);
        for(int i=0;i<8;i++){float t=float(i)*.785+.3;vec3 c=texture2D(colour,clamp(uv+w*vec2(cos(t),sin(t))*(i%2==0?1.:2.1),.002,.998)).rgb;more+=c*c;}
        behind=mix(behind,more/8.,.92);
      }
      float off=max(max(-uv.x,uv.x-1.),max(-uv.y,uv.y-1.));
      vec3 room=textureCube(reflection,vec3(-away.x,away.y,away.z)).rgb;
      behind=mix(behind,room*1.1,smoothstep(0.,.05,off));
      if(open_<1.){
        vec4 f=clip*vec4(again,1.);vec3 foot=texture2D(colour,clamp(f.xy/f.w*.5+.5,.002,.998)).rgb;
        behind=mix(foot*foot,behind,open_);
      }
    }else behind=vec3(.30,.34,.35);
    // A thick brown or green bottle passes light and shade but no picture: the
    // bench it stands on glows in its lower half and the room darkens the rest.
    bool bottle=tint.a<.2;
    if(bottle){
      vec3 bench=vec3(0.);float seen=0.;
      if(moving<.5)for(int i=0;i<8;i++){
        float t=float(i)*.785+.2;
        vec4 f=clip*vec4(body.x+cos(t)*body.w*2.,body.y,body.z+sin(t)*body.w*2.,1.);vec2 p=f.xy/f.w*.5+.5;
        float in_=step(max(abs(p.x-.5),abs(p.y-.5)),.495);vec3 b=texture2D(colour,clamp(p,.002,.998)).rgb;
        bench+=b*b*in_;seen+=in_;
      }
      bench=mix(vec3(.30,.31,.30)*(.25+lamp*.5),bench/max(seen,1.),step(.5,seen));
      vec3 room=textureLod(reflection,vec3(-away.x,away.y,away.z),3.5).rgb*1.1;
      behind=mix(room,bench,smoothstep(.25,-.55,away.y));
    }
    vec3 kept=pow(max(ink,vec3(.002)),vec3(path*10.));
    // Seen edge on there is the most glass to look through.
    if(bottle)kept=pow(kept,vec3(1.35))*mix(kept*.55,vec3(1.),smoothstep(.05,.55,facing));
    // A little light is scattered on the way, most of it from the window side.
    float haze=1.-exp(-path*5.5);
    float north=.5-.5*d.z;
    vec3 inner=ink*ink*(vec3(.035,.05,.062)*(.35+north)+vec3(.13,.075,.03)*lamp*exp(-distance(world.xz,vec2(.7,-.7))*1.5))*haze*(1.+tint.a*26.);
    vec3 c0=behind*kept*.97+inner;
    // The far wall bundles the window into a bright crescent low down.
    float focus=pow(clamp(dot(normalize(m+vec3(0.,.25,0.)),normalize(vec3(.1,.35,1.))),0.,1.),9.)*(1.-surface);
    c0+=kept*vec3(.17,.22,.28)*focus*smoothstep(0.,.03,path);
    vec3 e=reflect(-v,n);
    float fresnel=.021+.979*pow(1.-facing,5.);
    // The copied room is too far off to be mirrored sharply this near: a lamp
    // housing would land on the liquid as a dark block.
    c0=mix(c0,textureLod(reflection,vec3(-e.x,e.y,e.z),3.6).rgb*1.6,fresnel*(surface>.5?1.:.35));
    if(bottle){
      // Polished glass outside: the panes, the lamp and the tubes stand in it.
      c0+=textureLod(reflection,vec3(-e.x,e.y,e.z),1.5).rgb*(.045+.5*pow(1.-facing,5.));
      if(world.z<3.45){
        vec2 pane=world.xy+e.xy*((-3.39-world.z)/min(e.z,-.0005)),edge=abs(pane-vec2(0.,1.84))-vec2(2.53,.82);
        float bars=smoothstep(.02,.10,abs(fract(pane.x/.855+.5)-.5));
        c0+=vec3(.44,.74,1.03)*(1.-smoothstep(-.10,.10,max(edge.x,edge.y)))*bars*smoothstep(0.,.4,-e.z)*(.075+.6*pow(1.-facing,5.));
        c0+=vec3(1.,.62,.28)*lamp*1.5*pow(max(0.,dot(e,normalize(vec3(.64,1.42,-.78)-world))),500.);
        c0+=vec3(.62,.86,1.)*.8*pow(max(0.,dot(e,normalize(vec3(sign(world.x)*1.93,2.8,world.z*.5)-world))),260.);
      }
    }
    // The meniscus: the lifted edge catches the light as a fine bright line.
    float lip=smoothstep(.006,.0015,abs(world.y-top))*(1.-smoothstep(.86,.99,n.y));
    if(!bottle)c0+=lip*(.05+.25*kept)*vec3(.7,.86,1.);
    gl_FragColor=vec4(sqrt(max(c0,vec3(0.))),1.);
  }`;

export function liquids(set) {
  const size=new T.Vector2(),origin=new T.Vector2(),clip=new T.Matrix4();
  const shared={reflection:set.uniforms.roomReflection,colour:{value:null},clip:{value:clip},lamp:set.uniforms.lamp,moving:{value:0}};
  const dye=new T.Color(1,1,1);
  let buffer=null,copied=-1;
  for(const name of names)for(const mesh of set.parts[name]?.children??[]){
    if(!mesh.geometry.attributes.pigment)continue;
    bodies(mesh.geometry);
    mesh.material=new T.ShaderMaterial({uniforms:{...shared,dye:{value:name==="bathwater"?dye:new T.Color(1,1,1)}},vertexShader,fragmentShader,transparent:true});
    mesh.renderOrder=-3;
    mesh.onBeforeRender=(renderer,scene,camera)=>{
      if(shared.moving.value||copied===renderer.info.render.frame)return;
      copied=renderer.info.render.frame;
      clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      renderer.getDrawingBufferSize(size);
      if(!buffer||buffer.image.width!==size.x||buffer.image.height!==size.y){
        buffer?.dispose();
        buffer=new T.FramebufferTexture(size.x,size.y);
        buffer.minFilter=buffer.magFilter=T.LinearFilter;
        shared.colour.value=buffer;
      }
      renderer.copyFramebufferToTexture(origin,buffer);
    };
  }
  return {fast:on=>{shared.moving.value=+on},dye};
}
