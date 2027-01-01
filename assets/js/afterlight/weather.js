import * as T from "../../vendor/three.module.min.js";

// Everything outside the glass. The horizon is a painted panorama kept at
// infinity; the rain, the tower's beam, the lightning and Moth's lamp are
// worked out in the shader so they answer to the watch as it goes on.
const vertexShader=`
  varying vec3 world;
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    world=p.xyz;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`;
const shared=`
  uniform sampler2D photo;
  uniform float time, signal, tower, sweep, night, bolt, mast, drift;
  varying vec3 world;
  float hash(vec2 u){vec3 p=fract(vec3(u.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
  }
  float fbm(vec2 p){return .5*noise(p)+.27*noise(p*2.07+4.1)+.15*noise(p*4.3+9.7)+.08*noise(p*8.9+1.3);}
  // Two shafts turn about the lamp, a real distance off, so they stretch,
  // foreshorten and cross the eye the way a lighthouse does in rain.
  float shafts(vec3 v,vec3 lamp){
    v=normalize(v);
    float sum=0.;
    for(int i=0;i<2;i++){
      float a=sweep+float(i)*3.14159;
      vec3 b=normalize(vec3(cos(a),-.012,sin(a)));
      float vb=dot(v,b),d=-dot(v,lamp),e=-dot(b,lamp),k=max(.0004,1.-vb*vb);
      float s=(e-vb*d)/k,t=(vb*e-d)/k;
      vec3 gap=t*v-lamp-s*b;
      float w=.42+.052*max(0.,s);
      float body=exp(-dot(gap,gap)/(w*w))*step(0.,t);
      sum+=body*smoothstep(-.2,1.6,s)*exp(-s*.017)/(1.+.02*s*s*.05);
    }
    return sum;
  }
  // The picture seen that way: 'coast' is set for each side of the station.
  vec3 coast(vec2 uv,float lod);
  // Panorama with moving water, then light added on top of it.
  vec3 view(vec2 uv,vec3 v,vec3 lamp,float lod){
    float sea=1.-smoothstep(.385,.45,uv.y);
    float near=clamp((.45-uv.y)*2.4,0.,1.);
    float w=sin(uv.x*(150.-90.*near)+time*.9+7.*noise(uv*vec2(30.,90.)+vec2(0.,time*.35)));
    vec2 q=uv+vec2(.0009,.0021)*sea*near*w;
    vec3 c=coast(clamp(q,.002,.998),lod);
    float gleam=noise(vec2(uv.x*260.-time*.7,uv.y*820.+time*1.9))*noise(vec2(uv.x*120.+time*.5,uv.y*410.-time));
    c*=1.+sea*(1.1*gleam-.27)*(1.-.18*lod);
    // Dusk closes in while the watch runs on.
    float warm=smoothstep(.02,.3,c.r-c.b);
    c*=mix(vec3(1.),mix(vec3(.30,.36,.5),vec3(.42,.27,.3),warm),night);
    // Lightning, far off and behind the cloud.
    float cloud=smoothstep(.44,.72,uv.y);
    c+=vec3(.42,.5,.7)*bolt*cloud*exp(-pow((uv.x-.66)*3.4,2.))*(.25+1.6*c.b);
    float air=.72+.5*noise(vec2(atan(v.x,v.z)*40.,v.y*70.)+time*vec2(1.3,2.7));
    // Coming straight at the eye a shaft is all glare and no shape.
    float beam=shafts(v,lamp)*tower*(1.-.72*pow(abs(dot(vec2(cos(sweep),sin(sweep)),normalize(lamp.xz))),14.));
    vec3 tone=mix(vec3(1.,.83,.55),vec3(.93,.97,1.),signal);
    c+=tone*beam*air*.62;
    c+=tone*sea*beam*(.3+gleam);
    vec3 dir=normalize(lamp);
    float off=length(normalize(v)-dir);
    float look=pow(abs(dot(vec2(cos(sweep),sin(sweep)),normalize(dir.xz))),26.);
    c+=tone*tower*(.00005+.00027*look)/(off*off+.000028);
    c+=tone*tower*look*.055*exp(-off*7.);
    // Moth, set down on the Teeth a little more with everything you do. Far
    // off she is only a spark on her mast. Close in there is a hull under it.
    vec2 home=mix(vec2(.605,.418),vec2(.772,.268),drift)+vec2(0.,.022*drift*(1.-drift));
    float size=mix(.0016,.0088,drift);
    home+=size*vec2(.45*sin(time*.7),.5*sin(time*1.31));
    vec2 m=(uv-home)*vec2(1.5,1.);
    vec2 h=vec2(m.x+m.y*.1*sin(time*.9),m.y+size*2.1)/size;
    float sheer=.42+.26*h.x*h.x*(h.x>0.?.55:.2);
    float hull=smoothstep(.12,-.08,abs(h.x-.08*h.y)-1.35-.35*h.y)*smoothstep(-.62,-.4,h.y)*smoothstep(sheer+.1,sheer-.06,h.y);
    float cabin=smoothstep(.08,-.05,max(abs(h.x+.1)-.42,abs(h.y-.72)-.42));
    float pole=smoothstep(.07,.02,abs(h.x-.02))*smoothstep(-.1,.2,h.y)*smoothstep(2.12,2.05,h.y);
    float near_=smoothstep(.12,.55,drift);
    c=mix(c,vec3(.012,.018,.026)+.18*c,max(hull,max(cabin,pole*.8))*near_*.92);
    c+=vec3(1.,.62,.26)*smoothstep(.06,-.04,max(abs(h.x-.12)-.12,abs(h.y-.8)-.13))*near_*.5;
    c+=vec3(.20,.25,.29)*near_*exp(-pow((h.y+.55-.1*sin(h.x*5.+time*2.))*3.2,2.))*smoothstep(2.6,1.,abs(h.x))*(.35+gleam*2.);
    float core=mix(1.,3.4,drift);
    c+=vec3(1.,.78,.42)*mast*(.0000042*core/(dot(m,m)+.0000032*core)+.05*exp(-dot(m,m)*9000./core));
    c+=vec3(1.,.7,.34)*mast*(.16+.1*drift)*sea*exp(-abs(m.x)*(260.+900.*max(0.,-m.y))/core)*exp(-max(0.,-m.y)*26.)*step(m.y,0.)*gleam*2.;
    return c;
  }`;

export function weather(scene,photo,photo2){
  for(const p of [photo,photo2]){p.generateMipmaps=true;p.minFilter=T.LinearMipmapLinearFilter;p.wrapS=p.wrapT=T.ClampToEdgeWrapping;p.needsUpdate=true}
  const uniforms={
    photo:{value:photo},photo2:{value:photo2},time:{value:0},signal:{value:0},tower:{value:1},
    sweep:{value:0},night:{value:0},bolt:{value:0},mast:{value:0},drift:{value:0},
  };
  const pane=new T.Mesh(new T.PlaneGeometry(5.25,1.88),new T.ShaderMaterial({
    uniforms,vertexShader,
    fragmentShader:shared+`
      vec3 coast(vec2 uv,float lod){return textureLod(photo,uv,lod).rgb;}
      // Beads that sit on the glass and grow until they run.
      vec3 beads(vec2 u,float grow){
        vec2 id=floor(u),f=fract(u)-.5;
        float h=hash(id),k=fract(h*31.7);
        float life=fract(h*7.3+time*(.012+.02*k));
        float r=(.09+.25*h*h)*smoothstep(0.,.25,life)*(1.-smoothstep(.93,1.,life))*grow;
        vec2 d=f-(vec2(k,fract(h*57.1))-.5)*(1.-2.*r)*.8;
        d+=.06*vec2(noise(u*3.1),noise(u*2.7+9.))-.03;
        float l=length(d*vec2(1.,.86));
        float m=smoothstep(r,r*.72,l)*step(.42,h);
        return vec3(d/max(r,.02)*m,m);
      }
      // Runners: a rounded head in some columns, a long cleared track above
      // it, and the small drops the track breaks into.
      vec4 runner(vec2 u,float s){
        float col=floor(u.x);
        float h=hash(vec2(col,s)),len=5.5;
        float y=u.y+time*(.12+.34*h*h)+h*61.;
        float cell=floor(y/len),k=hash(vec2(col+7.,cell+s));
        float on=step(.5,k);
        float head=1.1+2.4*fract(k*17.)+.45*sin(time*(.2+.3*k)+k*20.)+.13*sin(time*1.7+k*9.);
        float dy=mod(y,len)-head;
        float bend=.13*sin(u.y*1.7+k*19.)+.045*sin(u.y*5.3+k*5.);
        float x=fract(u.x)-.5-(k-.5)*.4-bend;
        float r=.10+.07*fract(k*5.3);
        // Round below, drawn up a little into the track above.
        vec2 d=vec2(x,dy*(dy>0.?.42:.8));
        float m=smoothstep(r,r*.7,length(d))*on;
        float reach=3.1*fract(k*29.)+.6;
        float track=smoothstep(r*.8,r*.4,abs(x))*smoothstep(0.,.1,dy)*smoothstep(reach,reach*.25,dy)*on;
        vec2 g=vec2(x*8.,dy*3.1);
        float gh=max(.12,hash(vec2(floor(g.y),col*3.+cell)));
        vec2 e=vec2(g.x-(gh-.5)*.9,(fract(g.y)-.5)*1.4);
        float left=smoothstep(.42*gh,.26*gh,length(e))*step(.12,dy)*step(dy,reach*.9)*on;
        return vec4(d/r*m+e*left*1.4,max(m,left),track);
      }
      void main(){
        vec3 v=normalize(world-cameraPosition);
        vec2 g=world.xy;g.x-=g.y*.05;
        float px=length(fwidth(world.xy));
        float detail=1.-smoothstep(.0035,.011,px);
        vec4 a=runner(g*vec2(10.5,8.),1.),b=runner(g*vec2(17.,13.)+3.7,2.);
        vec3 s=beads(g*43.,1.)*1.,t=beads(g*vec2(88.,84.)+5.3,.9);
        float track=max(a.w,b.w*.8);
        s*=1.-track;t*=1.-track;
        float fine=1.-smoothstep(.0016,.005,px);
        vec2 bend=a.xy+b.xy*.85+s.xy*.8*detail+t.xy*.6*fine;
        float mask=clamp(a.z+b.z+s.z*detail+t.z*fine,0.,1.);
        // Condensation gathers in the corners of each light.
        vec2 lite=vec2(abs(fract(world.x/.855+.5)-.5)*2.,(world.y-.98)/1.68);
        float mist=smoothstep(.55,1.1,1.-lite.x+.55*(1.-smoothstep(0.,.34,lite.y))+.3*fbm(world.xy*7.)-.13)*.8;
        mist=clamp(mist-.06,0.,.75)*(1.-track)*(1.-mask);
        // The sea meets the sky a hair below your eye. Set lower, its line bows.
        vec2 p=vec2(.359,.474)+vec2(atan(v.x,-v.z)*.46,asin(v.y)*.85);
        // Water lenses turn the view over.
        p-=bend*vec2(.085,.12);
        p.y+=track*.004*sin(world.y*60.);
        vec2 uv=abs(fract((p+1.)*.5)*2.-1.);
        uv.x=max(.003,p.x<0.?uv.x*.16:uv.x);
        vec3 lamp=96.*vec3(-.3623,.2718,-.8915);
        vec3 c=view(uv,v+vec3(-bend*.09,0.),lamp,mist*4.2+mask*1.2);
        c=c*1.5+vec3(.008,.016,.025);
        c=mix(c,vec3(.075,.105,.135)*(1.-.45*night)+c*.72,mist*.5);
        // A bright lower lip and a dark crown on every drop.
        float lip=smoothstep(.35,1.,-bend.y)*mask,crownShade=smoothstep(.25,1.,bend.y)*mask;
        c*=1.-.38*crownShade;
        c+=vec3(.42,.5,.58)*lip*.34*(1.-.5*night);
        c/=1.+.22*max(vec3(0.),c-.55);
        gl_FragColor=vec4(max(c,vec3(0.)),1.);
        #include <colorspace_fragment>
      }`,
  }));
  pane.position.set(0,1.82,-3.412);
  scene.add(pane);
  // The gallery looks the other way, over the open sea to the south. The
  // cliffs run on along the west, with the lighthouse on them.
  const outside=new T.Mesh(new T.SphereGeometry(29,48,32),new T.ShaderMaterial({
    uniforms,side:T.BackSide,vertexShader,
    fragmentShader:shared+`
      uniform sampler2D photo2;
      // The second picture was taken in the last of the daylight. This brings
      // it down to the first one's dusk: darker, bluer, the whites held back.
      vec3 dusk(vec3 c){return pow(c,vec3(1.12,1.08,1.0))*vec3(.50,.55,.68);}
      vec3 coast(vec2 uv,float lod){
        vec2 at=uv+vec2(0.,.021);
        vec3 raw=textureLod(photo2,at,lod).rgb;
        // The picture is drawn larger than it is: bring its edges back.
        vec3 c=dusk(max(raw*.4,raw+.55*(raw-textureLod(photo2,at,lod+1.8).rgb)));
        // The lighthouse is the first picture's own, cut along its outline and
        // set down behind the brink of the headland, where the sky ends.
        vec2 p=vec2(1.-uv.x,uv.y+.044),t=p-vec2(.181,.660);
        float wide=t.y<.039?.0068-.02*max(0.,t.y):t.y<.047?.0090:t.y<.064?.0060:t.y<.068?.0032:.0009;
        float tower_=smoothstep(.0007,-.0003,abs(t.x)-wide)*step(-.02,t.y)*smoothstep(.0735,.0725,t.y);
        float house=smoothstep(.0007,-.0003,abs(p.x-.1632)-.0128)*step(.64,p.y)*smoothstep(.6765,.6755,p.y);
        float open_=smoothstep(.09,.15,dot(raw,vec3(.33)));
        return mix(c,textureLod(photo,p,lod).rgb,max(tower_,house)*open_);
      }
      // Straight down over the rail the painting has run out. The water there
      // is laid flat under you instead: two casts of the painting's own near
      // water, turned across each other and drifting, so no edge or fold shows.
      vec2 fold(vec2 q){return vec2(.31,.012)+vec2(.40,.185)*abs(mod(q,2.)-1.);}
      vec3 below(vec3 d){
        vec2 q=d.xz/max(.12,-d.y);
        q+=.10*vec2(noise(q*2.3+time*.21),noise(q*2.3+9.-time*.17))-.05;
        vec2 a=q*vec2(.62,1.95)+vec2(.2+time*.010,.35-time*.036);
        vec2 b=mat2(.90,.44,-.44,.90)*q*vec2(.71,1.62)+vec2(4.7-time*.012,1.3-time*.024);
        vec3 one=dusk(textureLod(photo2,fold(a),.3).rgb),two=dusk(textureLod(photo2,fold(b),.3).rgb);
        float pick=smoothstep(.38,.62,fbm(q*1.5+vec2(time*.04,-time*.03)));
        vec3 c=mix(one,two,pick);
        // Swell going past underneath, and foam torn off the rocks.
        // Close under you the painting is stretched thin, so its own smaller
        // ripples are laid over it again, fine and running the other way.
        float close_=smoothstep(.42,.80,-d.y);
        vec2 e=fold(b*2.9+vec2(time*.05,time*.08));
        vec3 crisp=textureLod(photo2,e,0.).rgb,soft=textureLod(photo2,e,5.).rgb;
        c*=mix(1.,clamp((dot(crisp,vec3(.33))+.03)/(dot(soft,vec3(.33))+.03),.45,2.1),.85*close_);
        float heave=fbm(q*1.15+vec2(-time*.10,time*.13));
        c*=.62+.72*heave;
        return c*mix(vec3(1.),vec3(.30,.36,.5),night);
      }
      // And the same overhead, where it runs out again: its own high cloud,
      // spread level above you and driving in off the sea.
      vec3 above(vec3 d){
        vec2 q=d.xz/max(.12,d.y);
        q+=.16*vec2(fbm(q*1.3+3.),fbm(q*1.3+11.))-.08;
        vec2 a=q*vec2(.52,1.05)+vec2(.6+time*.0022,.3-time*.006);
        vec2 b=mat2(.88,.47,-.47,.88)*q*vec2(.61,1.25)+vec2(3.1,1.7-time*.007);
        vec3 one=dusk(textureLod(photo2,vec2(.05,.735)+vec2(.72,.235)*abs(mod(a,2.)-1.),1.2).rgb);
        vec3 two=dusk(textureLod(photo2,vec2(.05,.735)+vec2(.72,.235)*abs(mod(b,2.)-1.),1.2).rgb);
        vec3 c=mix(one,two,smoothstep(.36,.64,fbm(q*.9+vec2(5.,-time*.01))));
        return c*mix(vec3(1.),vec3(.30,.36,.5),night);
      }
      void main(){
        vec3 d=normalize(world-cameraPosition);
        vec2 p=vec2(.5-atan(d.x,d.z)/3.14159,.48+asin(d.y)*.57);
        // The painting covers the half of the horizon ahead. Towards either end
        // a squall closes the view and stays shut behind, so neither the coast
        // nor the light ever repeats in reverse.
        float out_=abs(p.x-.5);
        float swirl=fbm(vec2(out_*15.+time*.02,p.y*6.));
        float squall=smoothstep(.40-.03*p.y,.497,out_+.11*(swirl-.5));
        p.x=1.-abs(mod(p.x,2.)-1.);
        vec3 lamp=96.*vec3(-.798,.317,.513);
        vec3 c=view(p,d,lamp,squall*.6);
        float under=1.-smoothstep(.03,.17,p.y+.05*(noise(d.xz*9.+time*.1)-.5));
        if(under>0.)c=mix(c,below(d),under);
        float over_=smoothstep(.76,.95,p.y+.06*(fbm(d.xz*4.+5.)-.5));
        if(over_>0.)c=mix(c,above(d),over_);
        squall=mix(squall,smoothstep(.34,-.52,d.z+.5*(fbm(d.xz*2.6+7.)-.5)),smoothstep(.80,1.05,p.y));
        c=c*1.12+vec3(.010,.017,.027);
        // Curtains of rain, lit from the open sky on one side, lifting a little
        // where they meet the water.
        float slant=out_*46.+(p.y-.4)*16.,fall=fbm(vec2(slant,p.y*3.5+time*.5)),band=fbm(vec2(slant*.23+3.,p.y*2.4));
        vec3 air=mix(vec3(.050,.074,.112),vec3(.034,.050,.084),smoothstep(.45,.75,p.y));
        float falls=.42+.85*band+.5*(fall-.5)+.55*(fbm(vec2(out_*9.+time*.006,p.y*5.+2.))-.42);
        // Overhead the curtains would all run to a point, so there it is cloud.
        vec2 over=d.xz/max(.2,d.y);
        air*=mix(falls,.50+.62*fbm(over*1.7+vec2(time*.015,2.)),smoothstep(.62,.86,p.y));
        // Under it the water, with its own chop, running up into the rain.
        float deep=max(.012,.452-p.y),row_=1./deep;
        vec2 w=vec2(out_*26.*(1.+.09*row_),row_*2.6);
        float chop=fbm(w*vec2(1.,1.3)+vec2(time*.10,time*.16)),lace=fbm(w*vec2(3.1,3.6)-vec2(time*.12,-time*.2));
        vec3 water=mix(vec3(.011,.025,.044),vec3(.034,.066,.104),smoothstep(.3,.68,chop));
        water+=vec3(.20,.26,.32)*smoothstep(.60,.76,chop*.62+lace*.46)*smoothstep(.02,.09,deep);
        vec3 veil=mix(water,air,smoothstep(.425,.452,p.y));
        c=mix(c,veil*(1.-.55*night),squall);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }));
  scene.add(outside);
  // Rain in the air beyond the rail: slanted streaks that fall past the
  // camera and wrap, fading at both ends.
  const count=1500,data=new Float32Array(count*6),end=new Float32Array(count*2);
  let seed=9;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<count;i++){
    const x=rnd()*16-8,y=rnd()*7,z=rnd()*13,len=.7+rnd()*.6;
    data.set([x,y,z,x,y,z],i*6);end[i*2]=0;end[i*2+1]=len;
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.BufferAttribute(data,3));
  g.setAttribute("end",new T.BufferAttribute(end,1));
  const spray=new T.LineSegments(g,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute float end;uniform float time;varying float fade;
      void main(){
        vec3 p=position;
        float fall=mod(p.y-time*(6.4+fract(p.x*7.)*1.7),7.);
        p.y=fall-2.1+end*.17;p.x+=(fall)*.27+end*.046;p.z=8.02+p.z;
        if(p.z<10.2&&abs(p.x)<2.3)p.x+=sign(p.x)*2.4;
        vec4 q=viewMatrix*vec4(p,1.);
        fade=(end>0.?0.:1.)*smoothstep(.4,1.6,-q.z)*(1.-smoothstep(5.,12.,-q.z));
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`varying float fade;uniform float night;
      void main(){gl_FragColor=vec4(vec3(.46,.58,.68)*(1.-.5*night)*fade*.5,1.);}`
  }));
  spray.frustumCulled=false;spray.raycast=()=>{};
  scene.add(spray);
  let next=11,struck=-9,last=0;
  return {uniforms,spray,update(t,s,outsideNow,pulse,drift=0){
    uniforms.time.value=t;
    spray.visible=outsideNow&&!s.reduced;
    // The faulty light races round the wrong arc. Once the answer goes out it
    // slows and settles on the channel. A recall puts the tower dark.
    uniforms.tower.value=s.signal==="bell"?0:1;
    uniforms.signal.value=s.signal==="beam"?1:0;
    uniforms.sweep.value=s.reduced?2.45:s.signal==="beam"?1.9+.05*Math.sin(t*.4):t*.62;
    uniforms.night.value=Math.min(1,s.elapsed/2700)*.8+(s.signal?.1:0);
    if(!s.reduced&&t>next){struck=t;next=t+17+((t*7.13)%23)}
    // She never jumps: each new position is reached over a few seconds.
    const goal=s.signal?0:drift;
    uniforms.drift.value=s.reduced||uniforms.drift.value===0&&t<1?goal:uniforms.drift.value+(goal-uniforms.drift.value)*Math.min(1,Math.max(0,t-last)*.35);
    last=t;
    const d=t-struck;
    uniforms.bolt.value=s.reduced||d<0||d>1.6?0:(Math.exp(-d*5)+.7*Math.exp(-Math.abs(d-.32)*14))*.9;
    uniforms.mast.value=s.signal?(outsideNow?0:.7):pulse;
  }};
}
