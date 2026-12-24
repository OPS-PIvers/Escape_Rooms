// The river from Stage 4: the far bank, the near water, the watchman's fire
// and the launch. The hour comes from the shared `day` uniform.
import * as T from "../vendor/three.module.min.js";
import { glowTexture, hover } from "./archiveAtmosphere.js";
import { noiseShader, skyShader } from "./archiveShade.js";

const bearings = [2.456, 0.866, -0.866, -2.456];
const colors = [0x252f32, 0xff3821, 0x25ed91, 0xfff3cd];

const lights = `
uniform sampler2D dawn;
uniform float day;
uniform float seconds;
${noiseShader}${skyShader}
`;
function seascape(shared, clock) {
  const group = new T.Group();
  const boat = { value: new T.Vector3(9, 0, 0) };
  const uniforms = {
    dawn: shared.dawn,
    day: shared.day,
    lanterns: shared.lanterns,
    seconds: clock,
    boat,
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(22, 36, 24),
    new T.ShaderMaterial({
      depthWrite: false,
      side: T.BackSide,
      uniforms,
      vertexShader: `varying vec3 dir;
      void main(){
         dir=position;
         gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
      }`,
      fragmentShader: `${lights}
     varying vec3 dir;
     void main(){
       vec3 r=normalize(dir);
       vec3 c=farBank(dawn,r,day,0.);
       // Rags of mist lie on the water under the far bank and never quite hold
       // still. They stay low: the ship behind them keeps her hull.
       // Its own drift bends it, so that no edge of it runs level.
       vec2 lie=vec2(r.x*7.+seconds*.016,seconds*.012);
       float lift=nsNoise(vec3(lie,2.))+.5*nsNoise(vec3(lie*2.7,5.))-.75;
       float y=r.y+lift*.017;
       float drift=.55*nsNoise(vec3(r.x*11.+y*37.+seconds*.021,y*58.-r.x*6.,seconds*.017))+
         .30*nsNoise(vec3(r.x*29.-y*61.-seconds*.013,y*120.+r.x*17.,seconds*.03))+
         .15*nsNoise(vec3(r.x*73.+y*90.,y*260.-r.x*31.,seconds*.04));
       // It thins out over the water more slowly than it rises.
       float bank=exp(-pow((y+.006)*(y<-.006?40.:66.),2.))*smoothstep(.30,.80,drift);
       c=mix(c,mix(vec3(.026,.038,.058),vec3(.37,.31,.315),day),bank*mix(.46,.36,day));
       gl_FragColor=vec4(c,1.);
       #include <colorspace_fragment>
     }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 20;
  const river = new T.Mesh(
    new T.PlaneGeometry(49, 25, 116, 71),
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `varying vec3 at;
     uniform float seconds;
     void main(){
       at=vec3(position.x,-.693,position.y+25.6);
       at.y+=.022*sin(2.1*at.z+at.x*.55+seconds*1.29)+.011*cos(at.x*2.27-at.z*3.2+seconds*1.91);
       gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
     }`,
      fragmentShader: `${lights}
    uniform vec3 lanterns[4];
    uniform vec3 boat;
    varying vec3 at;
    // Wind ripples riding on a slack tide, four sizes of them, each gone
    // before it is finer than a pixel.
    float chop(vec2 p,float px){
      float h=0.;
      h+=.0340*nsNoise(vec3(p.x*1.1+seconds*.21,p.y*2.3-seconds*.33,seconds*.23));
      h+=.0135*nsNoise(vec3(p.x*3.1-seconds*.30,p.y*6.3-seconds*.55,seconds*.42+7.))*(1.-smoothstep(.03,.13,px));
      h+=.0052*nsNoise(vec3(p.x*8.3+seconds*.5,p.y*15.7-seconds*.8,seconds*.8+3.))*(1.-smoothstep(.012,.05,px));
      h+=.0017*nsNoise(vec3(p.x*23.-seconds*.9,p.y*39.-seconds,seconds*1.3+9.))*(1.-smoothstep(.005,.02,px));
      return h;
    }
    float glitter(vec3 r,vec3 lamp,float tight){
      vec3 l=lamp-at;
      float d2=dot(l,l);
      return pow(max(0.,dot(r,l/sqrt(d2))),tight)*tight/(9.+d2);
    }
    void main(){
      vec3 v=normalize(at-cameraPosition);
      vec2 p=at.xz;
      float px=length(fwidth(p))*.7;
      float e=max(.012,px);
      float h=chop(p,px);
      vec3 n=normalize(vec3(h-chop(p+vec2(e,0.),px),e,h-chop(p+vec2(0.,e),px)));
      n=normalize(mix(n,vec3(0.,1.,0.),smoothstep(.05,.4,px)*.7));
      vec3 r=reflect(v,n);
      r.y=abs(r.y)+.004;
      float fresnel=.02+.98*pow(1.-clamp(dot(-v,n),0.,1.),5.);
      vec3 mirror=farBank(dawn,normalize(r),day,1.1);
      // The launch lies in its own reflection, broken up by the ripples.
      vec3 lo=vec3(-2.35,-.8,15.62)+boat,hi=vec3(2.75,.44,17.1)+boat;
      vec3 k0=(lo-at)/r,k1=(hi-at)/r;
      vec3 near=min(k0,k1),far=max(k0,k1);
      float t0=max(max(near.x,near.y),near.z),t1=min(min(far.x,far.y),far.z);
      if(t1>max(t0,0.)&&t0<6.){
        float up=at.y+r.y*max(t0,0.);
        vec3 hull=mix(vec3(.010,.016,.020),vec3(.075,.10,.115),day);
        hull=mix(hull,mix(vec3(.05,.035,.02),vec3(.36,.30,.24),day),smoothstep(.16,.24,up));
        mirror=mix(mirror,hull,.88);
      }
      vec3 deep=mix(vec3(.0035,.0065,.0105),vec3(.028,.041,.045),day);
      vec3 water=deep+mirror*fresnel;
      // Long broken columns of light under every lamp on the stage.
      vec3 warm=vec3(1.,.58,.24);
      float lamp=glitter(r,vec3(3.4,2.97,14.4),90.)+glitter(r,vec3(-3.4,2.97,14.4),90.);
      water+=warm*lamp*.9*(fresnel+.03);
      water+=vec3(1.,.35,.09)*glitter(r,vec3(2.2,.6,12.62),60.)*.35*(fresnel+.03);
      for(int i=0;i<4;i++){
        float x=i==0?2.456:i==1?.866:i==2?-.866:-2.456;
        water+=lanterns[i]*glitter(r,vec3(x,1.292,14.728),120.)*.8*(fresnel+.04);
      }
      // Farther out the river is the picture's own.
      vec3 c=mix(farBank(dawn,v,day,0.),water,smoothstep(.055,.25,-v.y));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  river.frustumCulled = false;
  group.add(sky, river);
  return { group, boat };
}

// The watchman's coke fire: low flames off the top of the basket, a few
// sparks, and heat that lights the mist round it.
function fire(clock, glow) {
  const group = new T.Group();
  group.position.set(2.2, 0, 12.62);
  const level = { value: 1 };
  const flames = new T.Mesh(
    new T.PlaneGeometry(0.44, 0.46),
    new T.ShaderMaterial({
      uniforms: { seconds: clock, level },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 st;
      void main(){ st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 st;
      uniform float seconds;
      uniform float level;
      ${noiseShader}
      void main(){
        // Coke burns with a low, lazy flame: one ragged sheet that leans,
        // opens into holes and tears off at the top, blue at the root.
        float y=st.y,x=(st.x-.5)*2.,t=seconds;
        x+=(nsNoise(vec3(x*1.3,y*2.6-t*1.1,t*.31))-.5)*.75*y;
        float turn=.62*nsNoise(vec3(x*4.2,y*3.4-t*2.0,t*.40))+.38*nsNoise(vec3(x*9.5,y*7.5-t*3.3,t*.73+4.));
        float gust=nsNoise(vec3(x*2.7,t*.8,2.));
        float top=pow(max(0.,1.-x*x*1.15),.8)*(.16+.72*gust*gust);
        float body=smoothstep(-.02,.30,top-y+(turn-.5)*.46);
        body*=smoothstep(.30,.62,turn+.34*(1.-y/max(top,.05)));
        body*=smoothstep(0.,.06,y)*smoothstep(1.,.86,y)*smoothstep(1.,.82,abs(x));
        float hot=body*(1.15-.8*y)*(.6+.7*turn);
        vec3 c=mix(vec3(1.,.15,.012),vec3(1.,.50,.12),smoothstep(.15,.85,hot));
        c+=vec3(.10,.16,.10)*smoothstep(.75,1.2,hot);
        c=mix(c,vec3(.12,.18,.75),(1.-smoothstep(.03,.15,y))*.45);
        gl_FragColor=vec4(c,clamp(body,0.,1.)*mix(.74,.30,smoothstep(.1,.9,y))*level);
        #include <colorspace_fragment>
      }`,
    }),
  );
  flames.position.y = 0.865;
  flames.onBeforeRender = (_, __, camera) => {
    flames.rotation.y = Math.atan2(
      camera.position.x - group.position.x,
      camera.position.z - group.position.z,
    );
    flames.updateMatrixWorld();
    // The sheet has no depth, so it thins out as you look down on it.
    const down =
      (camera.position.y - 0.86) /
      Math.hypot(camera.position.x - group.position.x, camera.position.z - group.position.z);
    level.value = T.MathUtils.clamp(1.25 - down, 0.12, 1);
  };
  const seeds = new Float32Array(24 * 3).map((_, i) => ((i * 7919) % 997) / 997);
  const dust = new T.BufferGeometry();
  dust.setAttribute("position", new T.BufferAttribute(seeds, 3));
  const sparks = new T.Points(
    dust,
    new T.ShaderMaterial({
      uniforms: { seconds: clock },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float seconds;
      varying float heat;
      void main(){
        float life=fract(position.x+seconds*(.17+.16*position.y));
        float turn=position.z*40.+life*5.;
        vec3 p=vec3(cos(turn)*(.05+.22*life*position.y),.68+life*(.7+1.1*position.z),sin(turn)*(.05+.2*life));
        p.x+=life*life*.35;
        heat=step(.55,fract(position.z*13.7+floor(seconds*.21+position.x)*.37))*(1.-life)*smoothstep(0.,.08,life);
        vec4 q=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*q;
        gl_PointSize=clamp(5./max(.4,-q.z),1.2,5.);
      }`,
      fragmentShader: `varying float heat;
      void main(){
        float d=1.-smoothstep(.1,.5,distance(gl_PointCoord,vec2(.5)));
        gl_FragColor=vec4(1.,.45,.12,heat*d);
      }`,
    }),
  );
  sparks.frustumCulled = false;
  const warmth = halo(glow, 0xff6a20, 1.9, 1.7, 0.3);
  warmth.position.set(0, 0.62, 0);
  group.add(hover(warmth), flames, sparks);
  return { group, warmth };
}
function halo(map, color, w, h, opacity) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      color,
      map,
      transparent: true,
      opacity,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sprite.scale.set(w, h, 1);
  return sprite;
}

function signalLens(id, { day, dawn }) {
  const group = new T.Group();
  group.position.set(bearings[id], 1.292, 14.728);
  const tint = new T.Color(colors[0]);
  const lit = { value: 0 };
  const glass = new T.ShaderMaterial({
    uniforms: { tint: { value: tint }, lit, day, dawn },
    vertexShader: `
      varying vec3 at;
      varying vec3 facing;
      varying vec2 st;
      void main(){
         vec4 p=modelMatrix*vec4(position,1.);
         at=p.xyz;
         facing=mat3(modelMatrix)*normal;
         st=uv;
         gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
     varying vec3 at;
     varying vec3 facing;
     varying vec2 st;
     uniform vec3 tint;
     uniform float lit;
     uniform float day;
     uniform sampler2D dawn;
     ${noiseShader}${skyShader}
     void main(){
       // A drum lens: a plain belt round the middle and prisms above and below
       // it, each a small upright of glass that bends its own slice of light.
       vec3 v=normalize(cameraPosition-at);
       vec3 n=normalize(facing);
       float front=clamp(dot(v,n),0.,1.);
       float y=st.y-.5,k=y*19.;
       float px=fwidth(k);
       float ring=fract(k)-.5,belt=1.-smoothstep(.070,.078,abs(y));
       float fine=1.-smoothstep(.25,.8,px);
       // Where one prism meets the next there is a dark seam, and a bright
       // edge just under it.
       float seam=(1.-smoothstep(.0,.16,.5-abs(ring)))*(1.-belt)*fine;
       float edge=exp(-pow((ring-.27)*9.,2.))*(1.-belt)*fine;
       // Sight lines through the axis meet the flame. Off to the sides there
       // is only coloured glass.
       vec2 side=normalize(vec2(-v.z,v.x));
       float off=dot(n.xz,side);
       float flame=exp(-off*off*9.)*(.55+.45*exp(-y*y*60.));
       vec3 deep=tint*tint*(.52+.36*front);
       vec3 hot=mix(tint,vec3(1.,.93,.80),.30*flame)*(.50+1.25*flame);
       vec3 on=mix(deep,hot,clamp(.25+1.1*flame,0.,1.));
       on*=(1.-.48*seam)*(1.+.30*edge+.12*belt);
       // Unlit, it shows the river upside down in every ring, the dark burner
       // on the axis, and the iron behind.
       vec3 through=-v;
       through.xz-=side*off*1.1;
       through.y=-through.y*.5+(belt>.5?-y*3.:-ring*.62)+.10;
       vec3 seen=farBank(dawn,normalize(through),day,mix(2.4,4.2,belt));
       // The belt is a burning glass: bright across its middle, dark where it
       // rolls away to the first prism.
       seen*=1.+belt*(.42*exp(-pow((y-.012)*46.,2.))-.50*smoothstep(.040,.074,abs(y)));
       float burner=(1.-smoothstep(.09,.27,abs(off)))*smoothstep(-.44,-.32,y)*(1.-smoothstep(.02,.12,y));
       vec3 off_=seen*(.62+.25*front)*vec3(.90,1.,.98);
       off_=mix(off_,mix(vec3(.010,.009,.008),vec3(.085,.070,.052),day),burner*.62);
       off_*=(1.-.55*seam)*(1.+.5*edge);
       // Lamplight and sky on the outside of the glass.
       vec3 r=reflect(-v,n);
       float rim=.04+.96*pow(1.-front,5.);
       vec3 outside=farBank(dawn,normalize(vec3(r.x,abs(r.y),r.z)),day,1.);
       vec3 a=normalize(vec3(3.4,2.97,14.4)-at),b=normalize(vec3(-3.4,2.97,14.4)-at),c=normalize(vec3(0.,3.33,10.91)-at);
       float shine=pow(max(0.,dot(r,a)),240.)+pow(max(0.,dot(r,b)),240.)+.7*pow(max(0.,dot(r,c)),240.);
       // On a drum the glint draws out into a line that the rings break up.
       vec2 flat_=normalize(r.xz);
       float line=pow(max(0.,dot(flat_,normalize(a.xz))),600.)+pow(max(0.,dot(flat_,normalize(b.xz))),600.)+.6*pow(max(0.,dot(flat_,normalize(c.xz))),600.);
       vec3 glass=mix(off_,on,lit);
       glass+=outside*rim*(1.-.6*lit)+vec3(1.,.72,.40)*(shine*.9+line*.22*(.35+.65*edge+.5*belt));
       glass*=1.-.60*smoothstep(.40,.5,abs(y));
       // Lit glass rolls off toward white and keeps its ribs.
       glass=mix(glass,1.06*(1.-exp(-1.25*glass)),lit);
       gl_FragColor=vec4(glass,1.);
       #include <colorspace_fragment>
     }`,
  });
  const bulb = new T.Mesh(
    new T.CylinderGeometry(0.164, 0.164, 0.376, 64),
    glass,
  );
  bulb.name = "signal-" + id;
  group.add(bulb);
  const bands = [];
  // Hoops of rolled brass, blacked by the weather and worn on the edges.
  const hoop = new T.LatheGeometry(
    [
      [0.1645, -0.0145],
      [0.1685, -0.0145],
      [0.1712, -0.0125],
      [0.1722, -0.0075],
      [0.1722, 0.0075],
      [0.1712, 0.0125],
      [0.1685, 0.0145],
      [0.1645, 0.0145],
    ].map(([r, h]) => new T.Vector2(r, h)),
    56,
  );
  const japanned = new T.ShaderMaterial({
    uniforms: { day, lit, tint: { value: tint } },
    vertexShader: `varying vec3 at;varying vec3 facing;varying float edge;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      at=p.xyz;facing=mat3(modelMatrix)*normal;edge=position.y/.0145;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `varying vec3 at;varying vec3 facing;varying float edge;
    uniform float day;uniform float lit;uniform vec3 tint;
    void main(){
      vec3 v=normalize(cameraPosition-at),n=normalize(facing),r=reflect(-v,n);
      vec3 body=mix(vec3(.030,.021,.013),vec3(.058,.042,.027),smoothstep(.55,.95,abs(edge)));
      vec3 sky=mix(vec3(.05,.07,.11),vec3(.75,.66,.66),day);
      vec3 c=body*(sky*(.6+.6*n.y)+vec3(.55,.36,.2)*(.35+.65*max(0.,dot(n.xz,normalize(vec2(0.,-1.))))));
      // The lanterns either side draw a line down the metal; the lens lights its lips.
      for(int i=0;i<2;i++){
        vec3 l=normalize(vec3(i==0?3.4:-3.4,2.97,14.4)-at);
        c+=vec3(1.,.66,.34)*(.05*max(0.,dot(n,l))+.55*pow(max(0.,dot(normalize(r.xz),normalize(l.xz))),70.)*(.35+.65*smoothstep(-.4,.8,r.y+.4)))*.30;
      }
      c+=sky*.10*pow(1.-max(0.,dot(v,n)),4.);
      c+=tint*lit*.16*smoothstep(.80,1.,abs(edge));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  });
  for (let i = 0; i < 3; i++) {
    const ring = new T.Mesh(hoop, japanned);
    ring.name = bulb.name;
    group.add(ring);
    bands.push(ring);
  }
  const shine = new T.SpriteMaterial({
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  });
  const image = document.createElement("canvas");
  image.width = image.height = 64;
  const pen = image.getContext("2d");
  const falloff = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  falloff.addColorStop(0, "#fffffff2");
  falloff.addColorStop(0.35, "#ffffff5c");
  falloff.addColorStop(1, "#ffffff00");
  pen.fillStyle = falloff;
  pen.fillRect(0, 0, 64, 64);
  shine.map = new T.CanvasTexture(image);
  const halo = new T.Sprite(shine);
  halo.scale.set(1.13, 1.29, 1);
  group.add(hover(halo, { near: 0.5, far: 2.2 }));
  let previous = -1;
  return {
    group,
    set(setting) {
      if (previous === setting) return;
      previous = setting;
      tint.setHex(colors[setting]);
      lit.value = setting ? 1 : 0;
      shine.color.copy(tint);
      halo.visible = setting > 0;
      halo.userData.strength = setting === 3 ? 0.23 : 0.42;
      bands.forEach((band, i) => {
        band.visible = i < setting;
        band.position.y = (i - (setting - 1) / 2) * 0.079;
      });
    },
  };
}
// The same thin rain the office hears on its window, out over the deck and the
// river. It shows where a lamp catches it, and it is over by morning.
function drizzle(clock, day) {
  const count = 900;
  const seeds = new Float32Array(count * 6);
  const ends = new Float32Array(count * 2);
  let k = 7;
  const next = () => (k = (k * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    const drop = [next(), next(), next()];
    seeds.set(drop, i * 6);
    seeds.set(drop, i * 6 + 3);
    ends[i * 2 + 1] = 1;
  }
  const drops = new T.BufferGeometry();
  drops.setAttribute("position", new T.BufferAttribute(seeds, 3));
  drops.setAttribute("end", new T.BufferAttribute(ends, 1));
  const lines = new T.LineSegments(
    drops,
    new T.ShaderMaterial({
      uniforms: { seconds: clock, day },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute float end;uniform float seconds;uniform float day;varying vec3 glow;
      void main(){
        // Mostly fine drops, and a few fat ones that fall faster and show longer.
        float fat=pow(fract(position.x*91.+position.z*17.),5.);
        float fall=5.2+1.6*fract(position.x*37.)+2.4*fat;
        vec3 p=vec3(mix(-6.5,6.5,position.x),4.9-mod(position.y*6.4+seconds*fall,6.4),mix(10.55,19.5,position.z));
        // It comes over the river in curtains, and the gusts lean on it.
        float gust=.5+.5*sin(p.x*.62+p.z*.47-seconds*1.15+1.7*sin(p.z*.31+seconds*.37));
        p.x+=(p.y-2.4)*(.012+.045*gust);
        p+=vec3(.012+.045*gust,1.,.006)*end*(.030+.013*fall+.11*fat);
        vec3 a=p-vec3(3.4,2.97,14.4),b=p-vec3(-3.4,2.97,14.4),c=p-vec3(0.,3.2,11.);
        float near=1./(.35+dot(a,a))+1./(.35+dot(b,b))+.7/(.3+dot(c,c));
        glow=vec3(.020,.025,.034)*(.35+1.3*gust)+vec3(1.,.66,.34)*.135*near;
        glow*=(.62+.9*fat)*(1.-smoothstep(.02,.45,day));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        glow*=smoothstep(.35,1.4,gl_Position.w)*(.45+.55*end);
      }`,
      fragmentShader: `varying vec3 glow;void main(){gl_FragColor=vec4(glow,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  lines.frustumCulled = false;
  lines.name = "drizzle";
  return lines;
}

// Where the drops land: a crown of spray no bigger than a coin, for a tenth of
// a second, on the deck and on whatever stands open to the sky.
function splashes(clock, day) {
  const count = 420;
  const seeds = new Float32Array(count * 3);
  let k = 11;
  for (let i = 0; i < seeds.length; i++) seeds[i] = (k = (k * 48271) % 2147483647) / 2147483647;
  const spots = new T.BufferGeometry();
  spots.setAttribute("position", new T.BufferAttribute(seeds, 3));
  const tall = { value: 384 };
  const points = new T.Points(
    spots,
    new T.ShaderMaterial({
      uniforms: { seconds: clock, day, tall },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float seconds;uniform float day;uniform float tall;varying vec3 glow;varying float life;
      void main(){
        float beat=seconds*(2.1+1.3*position.z)+position.x*17.;
        vec2 at=fract(position.xy+floor(beat)*vec2(.618,.7548));
        life=fract(beat)*3.4;
        vec3 p=vec3(mix(-3.75,3.75,at.x),.012,mix(10.6,15.05,at.y));
        vec3 a=p-vec3(3.4,2.97,14.4),b=p-vec3(-3.4,2.97,14.4),c=p-vec3(0.,3.2,11.),f=p-vec3(2.2,.6,12.62);
        float near=1./(.5+dot(a,a))+1./(.5+dot(b,b))+.9/(.5+dot(c,c));
        glow=(vec3(.05,.06,.08)+vec3(1.,.66,.34)*1.15*near+vec3(1.,.4,.12)*.30/(.2+dot(f,f)))
          *(1.-smoothstep(.02,.45,day))*step(life,1.);
        vec4 q=viewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*q;
        gl_PointSize=life>1.?0.:clamp(.021*projectionMatrix[1][1]*tall/max(.5,-q.z),2.,26.);
      }`,
      fragmentShader: `varying vec3 glow;varying float life;
      void main(){
        // A low ring seen from the side, with the drop thrown up in the middle.
        vec2 p=(gl_PointCoord-vec2(.5,.62))*2.;
        float r=length(p*vec2(1.,2.3)),front=.25+.65*life;
        float crown=exp(-pow((r-front)*7.,2.))*(1.-life);
        float jet=exp(-pow(p.x*9.,2.))*smoothstep(.0,-.25,p.y)*smoothstep(-.95,-.3,p.y)*(1.-life)*.7;
        gl_FragColor=vec4(glow*(crown+jet),1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  const size = new T.Vector2();
  points.onBeforeRender = (renderer) => {
    tall.value = renderer.getDrawingBufferSize(size).y / 2;
  };
  points.frustumCulled = false;
  points.name = "splashes";
  return points;
}

export function riverScene(scene, parts, uniforms) {
  const clock = { value: 0 };
  const sea = seascape(uniforms, clock);
  const glow = glowTexture();
  const coals = fire(clock, glow);
  // Lamps in damp air: each has a soft ring of lit mist round it.
  const mist = [
    [3.4, 2.97, 14.4, 1.7],
    [-3.4, 2.97, 14.4, 1.7],
    [0, 3.3, 10.95, 1.35],
  ].map(([x, y, z, size]) => {
    const ring = halo(glow, 0xffb063, size, size, 0.4);
    ring.position.set(x, y, z);
    return hover(ring, { reach: 0.75 });
  });
  const lenses = bearings.map((_, i) => signalLens(i, uniforms));
  const dock = new T.Group();
  scene.add(dock);
  const rain = drizzle(clock, uniforms.day);
  dock.add(sea.group, coals.group, rain, splashes(clock, uniforms.day), ...mist, ...lenses.map((o) => o.group));
  for (const name of [
    "landing",
    "yard",
    "pier",
    "brazier",
    "freight",
    "berths",
    "bell",
    "launch",
    ...bearings.map((_, i) => "signal-" + i),
  ]) {
    dock.add(parts[name]);
  }
  const position = parts.launch;
  let moor = 0;
  return function update(state, dt, time, visible) {
    dock.visible = visible;
    clock.value = time;
    for (let i = 0; i < lenses.length; i++) {
      const level = state.signals[i];
      lenses[i].set(level);
      uniforms.lanterns.value[i].setHex(level ? colors[level] : 0);
    }
    const was = moor;
    moor = state.called ? Math.min(1, moor + dt / 4.26) : 0;
    position.visible = moor > 0;
    position.position.x = 8.7 * (1 - moor) ** 2;
    position.position.y =
      0.043 * Math.sin(time * 1.69) + 0.013 * Math.cos(time * 2.687);
    position.rotation.z = 0.015 * Math.sin(time * 1.1);
    sea.boat.value.set(moor > 0 ? position.position.x : 40, position.position.y, 0);
    const dusk = 1 - uniforms.day.value;
    for (const ring of mist) ring.material.opacity = 0.14 + 0.3 * dusk;
    rain.visible = dusk > 0.55;
    coals.warmth.material.opacity =
      (0.1 + 0.15 * dusk) * (1 + 0.14 * Math.sin(time * 7.3) + 0.1 * Math.sin(time * 11.9));
    return { arrived: moor === 1, moving: was !== moor };
  };
}
