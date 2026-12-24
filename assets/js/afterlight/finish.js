// The relay room and laboratory have different boundaries, lights and
// reflection centres. Project rays onto the enclosing room before sampling
// the probes. Fixed mip levels keep micro-bevels from changing the blur.
export const finish = `
#define LOOKS 8
uniform samplerCube relayReflection;
vec3 reflectedRay(vec3 p, vec3 ray, bool relay){
  vec3 lo = relay ? vec3(-2.2,0.,3.56) : vec3(-3.77,0.,-3.38);
  vec3 hi = relay ? vec3( 2.2,2.97,7.48) : vec3(3.77,3.28,3.38);
  vec3 pos=clamp(p,lo+.01,hi-.01);
  vec3 plane=mix(lo,hi,step(vec3(0.),ray));
  vec3 reach=abs(plane-pos)/max(abs(ray),vec3(.0001));
  vec3 hit=pos+ray*min(reach.x,min(reach.y,reach.z));
  vec3 centre=vec3(0.,1.59,relay?5.55:.95);
  return (hit-centre)*vec3(-1.,1.,1.);
}

uniform float beamGlow;
// How far the surface turns across one pixel, for thin rods and pipes.
vec3 bendX=vec3(0.),bendY=vec3(0.);
vec3 lightsAt(vec3 v,vec3 n,vec3 r,float rough,float shine,vec3 light){
  // Out on the gallery there is only weather: a dim sky, the last light in
  // the west, the sea, and the two caged lamps beside the door.
  if(at.z>7.56){
    float blur=.05+rough*.5,turn=r.x/max(.05,length(r.xz));
    vec3 cloud_=mix(vec3(.21,.17,.23),vec3(.080,.098,.155),smoothstep(.05,.75,r.y));
    cloud_+=vec3(1.75,.68,.40)*exp(-pow((turn-.22)*1.9,2.))*exp(-abs(r.y-.13)*(8.-5.*rough))*smoothstep(-.1,.3,r.z);
    vec3 sea=mix(vec3(.018,.032,.050),vec3(.17,.13,.15),pow(1.-min(1.,abs(r.y)),7.));
    vec3 sky=mix(sea,cloud_,smoothstep(-blur,blur,r.y));
    // The station itself stands behind you, up to its flashing.
    float wall=smoothstep(.10,-.12,r.z)*smoothstep(3.0,2.6,at.y+r.y*max(0.,at.z-7.65)/max(.02,-r.z));
    // It is lit round the two lamps, and so are the boards under you.
    vec3 lampAt=vec3(sign(at.x)*1.622,1.834,7.65);
    vec3 plate=at+r*max(0.,at.z-7.65)/max(.02,-r.z);
    sky=mix(sky,vec3(.012,.030,.036)+vec3(.55,.50,.29)*exp(-3.2*dot(plate.xy-lampAt.xy,plate.xy-lampAt.xy)),wall);
    vec3 board=at+r*at.y/max(.02,-r.y);
    float deck_=smoothstep(.02,-.10,r.y)*smoothstep(.12,-.12,max(board.z-10.2,abs(board.x)-2.2))*step(7.6,board.z);
    float pool=exp(-1.1*dot(board.xz-vec2(lampAt.x,8.15),board.xz-vec2(lampAt.x,8.15)));
    sky=mix(sky,vec3(.030,.034,.042)+vec3(.62,.40,.20)*pool,deck_);
    return sky*(1.-.35*rough)
      +vec3(1.,.62,.26)*(3.4*spec(v,n,vec3(1.622,1.834,7.87),shine*.6)+3.4*spec(v,n,vec3(-1.622,1.834,7.87),shine*.6));
  }
  bool relay=at.z>3.43;
  vec3 dir=reflectedRay(at,r,relay);
  float lod=clamp(.25+rough*10.,.5,7.);
  vec3 room=relay?textureLod(relayReflection,dir,lod).rgb:
                  textureLod(roomReflection,dir,lod).rgb;
  vec3 s=(.018+room*1.55+room*room*2.25)*(.52+.48*min(light,vec3(1.6)));
  if(relay){
    // Broad painted walls show no lamp of their own: a round highlight there,
    // away from any fitting, reads as a stain.
    // The inspection cabinet, red safe light and fog-bell fitting.
    s+=vec3(1.,.86,.59)*2.2*spec(v,n,vec3(-1.34,1.41,5.44),shine*.48);
    s+=vec3(1.,.18,.04)*1.75*spec(v,n,vec3(sign(at.x)*1.79,2.13,5.44),shine*.77);
    s+=vec3(.45,.81,1.)*5.3*spec(v,n,vec3(0.,2.72,4.42),shine*.48);
    s+=vec3(1.,.52,.17)*3.9*spec(v,n,vec3(-1.43,2.31,6.83),shine);
    // The lamps in the probe smudge it too, so it takes only the probe's haze.
    if(abs(n.y)<.5&&max(abs(at.x)-2.06,max(at.z-7.36,3.64-at.z))>0.){
      vec3 haze=textureLod(relayReflection,r,7.).rgb;
      s=mix(s,(.018+haze*1.55)*(.52+.48*min(light,vec3(1.6))),.96)*.22;
    }
  }else{
    // Reflected daylight is constrained to the actual six panes.
    vec2 windowPoint=at.xy+r.xy*((-3.39-at.z)/min(r.z,-.0005));
    float edge=.04+.58*rough;
    vec2 bounds=abs(windowPoint-vec2(0.,1.84))-vec2(2.53,.82);
    float rectangle=1.-smoothstep(-edge,edge,max(bounds.x,bounds.y));
    float pane=abs(fract(windowPoint.x/.855+.5)-.5);
    float mullion=smoothstep(.0,.04+edge,pane);
    float daylight=rectangle*(.39+.61*mullion)*smoothstep(0.,.49,-r.z);
    s+=vec3(.44,.74,1.03)*daylight*(.94-rough*.73);
    s+=vec3(.52,.79,1.)*(6.9*spec(v,n,vec3(sign(at.x)*1.93,2.8,0.),shine*.7)
      +3.*spec(v,n,vec3(0.,2.,-3.2),shine*.35));
    s+=vec3(1.,.52,.17)*(2.65*lamp*spec(v,n,vec3(.64,1.42,-.78),shine)
      +3.1*spec(v,n,vec3(sign(at.x)*2.94,2.31,-3.1),shine));
  }
  return s;
}
// A pipe a few pixels wide mirrors half the room in each of them. Sampled
// once, the window bars and lamps break up into dashes, so take several
// looks across the pixel wherever the surface turns that fast.
vec3 roomLights(vec3 v,vec3 n,vec3 r,float rough,float shine,vec3 light){
  float turn=dot(bendX,bendX)+dot(bendY,bendY);
  if(turn<.0012)return lightsAt(v,n,r,rough,shine,light);
  vec3 sum=vec3(0.);
  for(int i=0;i<LOOKS;i++){
    float t=(float(i)+.5)/float(LOOKS);
    vec3 m=normalize(n+bendX*(t-.5)*1.5+bendY*(fract(t*float(LOOKS)*.382)-.5)*1.5);
    if(dot(m,v)<.02)m=normalize(m+v*(.02-dot(m,v)));
    sum+=lightsAt(v,m,reflect(-v,m),rough,shine,light);
  }
  return sum/float(LOOKS);
}
`;

// Close-range finishes for the station's own materials. The shared kit's
// polish and metal families are tuned to small walnut-room props. Cabinets,
// tiles and long pipe runs need softer, larger wear, without a visible lattice.
export const grain=([name,,,,kind,,metal])=>{
  if(kind!==0)return undefined;
  if(/enamel/i.test(name))return 20;
  if(/bakelite|lacquer|glaze|porthole/i.test(name))return 25;
  if(name==="Sea tile")return 21;
  if(/^plaster/i.test(name))return 26;
  if(/^slate \d/i.test(name))return 23;
  if(/^slate work/i.test(name))return 24;
  if(metal>.5)return 22;
  return undefined;
};
export const helpers=`
const mat3 spin=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
float cloud(vec3 p){
  float sum=.5*noise3(p);p=spin*p*2.03+3.1;
  sum+=.28*noise3(p);p=spin*p*2.11+1.7;
  return (sum+.22*noise3(p));
}
// Tilt from the slope of the noise itself, worked out at every pixel. The
// screen-space version steps in 2 x 2 blocks, which glossy tiles show.
vec3 ripple(vec3 n,float scale,float depth){
  // Turned, so that no flat face lies along the grid of the noise.
  vec3 p=spin*at*scale;const float e=.35;
  float h=noise3(p);
  vec3 g=vec3(noise3(p+vec3(e,0.,0.)),noise3(p+vec3(0.,e,0.)),noise3(p+vec3(0.,0.,e)))-h;
  g=(g*spin)*depth*scale/e;
  return normalize(n-(g-n*dot(g,n)));
}
vec3 relief(vec3 n,float h){
  vec3 dx=dFdx(at),dy=dFdy(at);
  vec3 a=cross(dy,n),b=cross(n,dx);
  float det=dot(dx,a);
  if(abs(det)<1e-12)return n;
  vec3 m=normalize(abs(det)*n-sign(det)*(dFdx(h)*a+dFdy(h)*b));
  vec3 lean=m-n*dot(m,n);
  float tilt=length(lean);
  return tilt>.2?normalize(n+lean*(.2/tilt)):m;
}
`;
export const wear=`
// The signal lamp at full power lights the room it stands in.
if(beamGlow>.01&&at.z>3.5&&at.z<7.5){
  vec3 to=vec3(1.12,1.72,5.437)-at;float far_=dot(to,to);
  light+=beamGlow*vec3(1.,.80,.52)*(.60*max(0.,dot(n,to)/sqrt(far_))+.12)/(.25+far_);
  c=albedo*light;
}
// What the floor and benches send up reaches the beams and brackets under the
// roof, which no lamp below them does.
if(at.z<7.6&&at.y>1.6){
  float over=smoothstep(1.7,2.4,at.y)*(at.z<3.45?1.:.45);
  light+=over*(.10+.24*max(0.,-n.y))*vec3(1.,.94,.82)*exp(-4.*dot(light,vec3(.333)));
  c=albedo*light;
}
#ifndef LOW_POWER
if(family>=20){
  float h=0.,k=1.,dr=0.;
  float facing=smoothstep(.1,.4,dot(n,v));
  vec3 plain=n;
  if(metal>.3){bendX=dFdx(n);bendY=dFdy(n);}
  if(family==22){rough=coat.x;gloss=1.-rough;}
  if(family==20){
    // Sprayed enamel: faint orange peel, hand-darkened patches, and scuffs
    // from boots and mop heads along the plinth.
    float broad=cloud(at*3.1),fine=cloud(at*23.);
    float peel=noise3(at*430.)*resolve(.0023,footprint);
    float kick=(1.-smoothstep(.1,.52,at.y))*smoothstep(.40,.80,cloud(at*vec3(5.,13.,5.)));
    float chip=smoothstep(.735,.765,cloud(at*27.))*(1.-smoothstep(.06,.34,at.y))*resolve(.010,footprint);
    k=.965+.07*broad+.035*(fine-.5);
    k*=1.-.12*kick;
    albedo=mix(albedo*k,vec3(.045,.043,.04),chip*.8);
    dr=.13+.05*(broad-.45)+.04*(fine-.5)+.14*kick+.25*chip;
    h=-.00005*chip;
    if(peel>.001)n=ripple(n,430.,.000035*facing*resolve(.0023,footprint));
    if(at.z>7.60){
      // Paint that has faced the Sound for twenty winters. Salt dries in
      // tide marks, rain draws it down the plates, and every lap and rivet
      // weeps a little rust.
      float run=cloud(vec3(at.x*21.,at.y*.9,at.z*21.)),fine_=cloud(vec3(at.x*63.,at.y*2.6,at.z*63.));
      float bloom=smoothstep(.40,.78,cloud(at*vec3(2.6,1.7,2.6))+.22*(run-.5));
      float low=1.-smoothstep(.05,1.15,at.y+.5*(broad-.5)),streak=smoothstep(.52,.80,.62*run+.38*fine_);
      // Water hangs under each lap: the wall's own, or the ribs of the screens.
      vec2 laps=at.z<7.72?vec2(1.072,2.200):vec2(1.200,2.380);
      vec2 below=laps-at.y;
      below=exp(-max(vec2(0.),below)*vec2(3.2,2.6))*smoothstep(vec2(-.004),vec2(.012),below);
      float under=max(below.x,below.y);
      albedo=mix(albedo,vec3(.215,.255,.255),.30*bloom+.20*low*fine_);
      albedo*=1.-.30*streak*(.35+.65*under);
      float weep=smoothstep(.60,.80,run)*under*smoothstep(.35,.62,fine_);
      albedo=mix(albedo,vec3(.150,.062,.026),weep*.62);
      // Chips: the paint has lifted off its primer with a pale broken edge, and
      // each one has bled down the plate below it. Every plate has its own.
      vec3 sheet=floor(plain*2.+.5)*.5,spot=at+sheet*dot(at,sheet)*13.;
      float nest=cloud(spot*1.9+7.),chip=cloud(spot*17.)+.10*(cloud(spot*83.)-.5)*resolve(.012,footprint)+.26*(smoothstep(.30,.72,nest)-.62)+.05*under-.012,flake=smoothstep(.716,.742,chip+.05*(cloud(spot*61.)-.5)*resolve(.009,footprint)),core=smoothstep(.742,.790,chip+.10*(fine_-.5));
      float edge=smoothstep(.712,.722,chip)*(1.-flake)*smoothstep(.45,.72,cloud(spot*37.))*resolve(.006,footprint),bled=0.;
      // Rust creeps out under the paint before it lifts.
      float creep=smoothstep(.600,.722,chip)*(.55+.45*smoothstep(.35,.65,cloud(spot*43.)));
      // Rain draws the stain down in threads: each thread starts at its own
      // height and thins on the way, so no copy of the chip's outline shows.
      float thread=noise3(vec3(spot.x*150.,spot.y*1.3,spot.z*150.)),lane=noise3(vec3(spot.x*47.,2.,spot.z*47.));
      float span=.10+.16*lane;
      for(int i=0;i<8;i++){
        float down=(float(i)+thread)/8.;
        vec3 q=(spot+vec3(0.,.004+span*down,0.))*17.;float lift=.26*(smoothstep(.30,.72,nest)-.62)+.05*under;
        bled+=smoothstep(.565-lift+.03*down,.640-lift+.02*down,.5*noise3(q)+.28*noise3(spin*q*2.03+3.1))*(1.-down);
      }
      bled=min(1.,bled*.36);bled*=bled*(3.-2.*bled);
      albedo=mix(albedo,vec3(.150,.066,.030),bled*(1.-abs(plain.y))*(.35+.55*thread)*.80);
      albedo=mix(albedo,vec3(.112,.066,.042),creep*creep*.62);
      albedo=mix(albedo,vec3(.17,.21,.20),edge*.13);
      albedo=mix(albedo,mix(vec3(.108,.050,.030),vec3(.050,.026,.018),core)*(.72+.56*cloud(spot*97.)),flake*.94);
      h+=(-.00022*flake-.00010*core*fine_)*resolve(.006,footprint);
      dr+=.16*bloom+.12*streak+.3*max(flake,max(weep,bled)*.6);
    }
  }else if(family==21){
    // Crackle-glazed tile: pooled colour, a little waviness.
    float pool=cloud(at*6.),wave=cloud(at*31.);
    albedo*=.8+.4*pool;
    dr=.24+.07*(wave-.5);
    n=ripple(ripple(n,31.,.00011*facing),73.,.00003*facing);
  }else if(family==25){
    // Lacquer, bakelite and glazes: smooth, with a wiped-on variation. The
    // plinths under the benches are kicked dull.
    float wipe=cloud(at*13.);
    dr=.07*(wipe-.4);
    if(at.y<.17)dr+=.5;
  }else if(family==22){
    // Metals: soft tarnish and fingerprints, no direction on long runs.
    float tarnish=cloud(at*9.),spot=cloud(at*58.);
    albedo*=.8+.34*tarnish+.05*(spot-.5);
    dr=.05+.17*(tarnish-.48)+.07*(spot-.5);
    // Handles, latches and rods are satin: hands and wire wool see to that.
    dr+=.17*smoothstep(40.,130.,sqrt(dot(bendX,bendX)+dot(bendY,bendY))/max(footprint,1e-5));
    if(abs(plain.z)>.9&&at.y<.62&&at.z<7.72&&dot(bendX,bendX)+dot(bendY,bendY)<1e-6){
      // The kick plates are chequered steel. Boots keep the tops of the bars
      // bright, and what they bring in stays in the hollows, low down.
      vec2 q=vec2(at.x,at.y-.310)/.0300,cell=floor(q),in_=(fract(q)-.5)*.0300;
      float lean=mod(cell.x+cell.y,2.)<.5?1.:-1.;
      vec2 bar=vec2(in_.x+lean*in_.y,in_.y-lean*in_.x)*.7071;
      float half_=.0036*(1.-pow(min(1.,abs(bar.x)/.0132),2.)),lap=max(footprint*.7,.0009);
      float raised=smoothstep(-lap,lap,half_-abs(bar.y)),seen=resolve(.0070,footprint);
      raised=mix(.19,raised,seen);
      float dirt=smoothstep(.20,1.,.45*cloud(vec3(at.x*7.,at.y*11.,5.))+1.9*(.34-at.y))*(1.-raised);
      float worn=raised*(.70+.30*smoothstep(.20,.75,cloud(vec3(at.x*4.,at.y*5.,9.))));
      albedo*=(.80+.52*worn)*(1.-.42*dirt);dr=.08-.16*worn+.18*dirt+.04*(spot-.5);
      h=.0011*raised*seen*facing;
    }
    // The bright strip along the sill would mirror each lamp as a stain.
    if(at.z<-3.2&&abs(at.x)<2.64&&abs(at.y-1.)<.05)dr+=.34;
  }else if(family==23&&at.z>7.6&&at.y<.02&&n.y>.6){
    // Larch deck boards, silvered by weather and wet through. The rain stands
    // in the low places and takes the colour of the sky.
    float b=(at.z-7.5955)/.177,id=floor(b),across=(fract(b)-.5)*.177;
    float b1=hash3(vec3(id,3.,7.)),b2=hash3(vec3(id,8.,2.)),b3=hash3(vec3(id,1.,5.));
    float warp=cloud(vec3(at.x*1.15+b1*31.,b2*9.,across*8.));
    // Reeded for the feet: straight grooves run the length of each board, clear
    // of its edges, and the ridges between them are worn along the usual path.
    float reach=(abs(across)-.0765)/max(footprint,.0004),land=clamp(.5-reach,0.,1.);
    float reed=abs(fract(across/.0118)-.5)*.0118,soft=max(footprint*.75,.00045);
    float groove=mix(.36,smoothstep(.0021+soft,.0021-soft,.0059-reed),resolve(.0118,footprint))*land;
    // Tight, straight growth rings, parting round a knot in some of the boards.
    vec2 k=vec2((at.x-(b1-.5)*3.6)*.30,across-(b2-.5)*.09);float k2=dot(k,k)+(b3<.45?0.:9.),knot=exp(-k2*9000.),round_=exp(-k2*1300.);
    float drift=(cloud(vec3(at.x*.9+b1*31.,b2*9.,across*3.))-.45)*.030;
    float late=noise3(vec3(at.x*1.4+b1*50.,b3*9.,(across+drift+round_*.012)*640.));
    float ring_=smoothstep(.30,.75,late);ring_=mix(.5,ring_,resolve(.0032,footprint));
    float fibre=noise3(vec3(at.x*22.+b2*50.,1.,at.z*1500.))-.5;fibre*=resolve(.0014,footprint);
    float tread=exp(-at.x*at.x*2.2)*(.6+.4*warp);
    // Silver over brown: weather greys the ridges and leaves the wood in the grooves.
    vec3 larch=mix(vec3(.186,.174,.152),vec3(.182,.146,.102),b3*.6);
    albedo=larch*(.66+.40*ring_+.30*fibre+.20*tread)*(.74+.44*b2)*(.86+.28*warp);
    albedo=mix(albedo,vec3(.030,.021,.015),knot*.8);
    albedo*=1.-.74*groove;
    // Drying checks open along the grain near the ends of the boards.
    float check=smoothstep(.80,.86,noise3(vec3(at.x*3.1+b3*40.,2.,(across+drift)*230.)))*resolve(.003,footprint)*(1.-groove);
    albedo*=1.-.55*check;
    // Two countersunk screws in every board over each joist.
    vec2 q=vec2(mod(at.x+.33,.66)-.33,abs(across)-.053);float d=length(q),sink=smoothstep(.0092,.0080,d)*resolve(.005,footprint),screw=smoothstep(.0068,.0060,d)*resolve(.004,footprint);
    float slot=smoothstep(.0011,.0006,abs(q.x*cos(b1*9.+floor((at.x+.33)/.66))+q.y*sin(b1*9.+floor((at.x+.33)/.66))))*screw*resolve(.0016,footprint);
    albedo=mix(albedo,vec3(.020,.017,.014),sink);
    albedo=mix(albedo,vec3(.118,.112,.104)*(1.-.8*slot),screw);groove*=1.-sink;
    float pool=smoothstep(.46,.60,cloud(vec3(at.x*1.5+b3*.35,4.,at.z*2.1))+.16*(warp-.5)-1.6*max(0.,abs(across)-.070));
    albedo*=mix(.80,.52,pool);
    dr=mix(-.16+.12*(1.-ring_)+.10*fibre+.14*groove,-.32,pool);
    h=(-.00075*groove*resolve(.0118,footprint)+.00005*ring_+.00004*fibre-.0003*check-.0005*sink+.0003*screw)*(1.-.90*pool)*facing;
  }else if(family==23){
    // Riven slate, sealed and mopped. Each slab was split from its own block,
    // so it has its own colour, its own lie, and shallow steps where the
    // layers let go. Its edges are dressed and worn pale.
    bool slab=at.z<3.5&&at.y<.02;
    vec2 q=slab?(at.xz+vec2(3.8,3.4))/vec2(.76,.68):vec2(floor((at.z-3.576)/.491),0.);
    vec2 id=floor(q),in_=(fract(q)-.5)*vec2(.76,.68);
    float a1=hash3(vec3(id,1.)),a2=hash3(vec3(id,5.)),a3=hash3(vec3(id,9.));
    float t=a2*6.28;vec2 u=mat2(cos(t),sin(t),-sin(t),cos(t))*at.xz+id*3.7;
    float grit=cloud(vec3(u*74.,at.y*74.)),bed=cloud(vec3(u.x*2.3,a1*9.,u.y*5.2)),lie=cloud(vec3(u*9.,a3*7.));
    float layers=(bed+.07*lie)*(2.6+1.6*a3),part=fract(layers);
    float ledge=smoothstep(0.,.34,part),level=(floor(layers)+ledge)/4.;
    vec3 stone=mix(vec3(.90,.98,1.08),mix(vec3(1.10,1.02,.90),vec3(.94,1.06,.98),a3),a2);
    albedo*=stone*(.98+.62*a1)*(.80+.26*lie+.16*bed+.20*(grit-.5));
    // Iron in the stone weeps a little rust in one slab out of six.
    float rust=smoothstep(.46,.78,cloud(vec3(u.x*3.,3.,u.y*8.))+.28*(lie-.5))*(.55+.9*grit)*step(.80,a1);
    albedo=mix(albedo,vec3(.098,.066,.042),rust*.24);
    float rim=slab?min(.3768-abs(in_.x),.3368-abs(in_.y)):.2,worn=(1.-smoothstep(.002,.013+.010*lie,rim))*float(slab);
    albedo=mix(albedo,vec3(.115,.120,.112),worn*.55);
    // From far off and low down the joint is thinner than a pixel. The slab's
    // own rim takes its shade, or it would show as a row of dots.
    vec2 reach=fwidth(at.xz);
    if(slab)albedo*=1.-.46*smoothstep(.0012,.007,max(reach.x,reach.y))*max(1.-smoothstep(0.,reach.x*.9+.0001,.3768-abs(in_.x)),1.-smoothstep(0.,reach.y*.9+.0001,.3368-abs(in_.y)));
    // Traffic has polished the way round the island.
    float path=slab?smoothstep(.95,.25,abs(length(max(abs(at.xz-vec2(0.,-.59))-vec2(1.45,.55),0.))-.62)):0.;
    dr=.12+.10*(grit-.5)+.12*(lie-.5)+.10*worn-.13*path*(.6+.8*bed);
    // The deck plates of Projection are only wiped down. Any more polish and
    // each lamp leaves a round stain of itself on them.
    if(!slab&&at.z>3.5&&at.y<.02)dr+=.42;
    h=(.0016*level+.00035*lie+.00012*grit*resolve(.012,footprint)-.0011*worn*worn)*facing;
  }else if(family==26){
    // Lime plaster under old distemper: trowel sweeps, a fine sand and the
    // odd damp bloom. The octaves are turned, so no square lattice shows.
    float trowel=cloud(at*vec3(2.1,3.3,2.1)),sand=cloud(at*170.)*resolve(.004,footprint),bloom=cloud(at*9.);
    albedo*=.93+.09*trowel+.05*(bloom-.45)+.05*(sand-.45)*resolve(.004,footprint);
    h=.00022*trowel+.00007*sand;
    // Dead matt: any sheen would show the probe's own few texels as plaid.
    dr=1.;
  }else if(family==24){
    // Honed slate and matt panels: rubbed smooth, wiped marks, no pebble.
    float wipe=cloud(at*vec3(7.,11.,7.)),grit=noise3(at*900.)*resolve(.0011,footprint);
    albedo*=.86+.3*wipe+.05*grit;
    // Upright, they face the lamps square on and would hold them as smudges.
    dr=.16*(wipe-.5)+.30*step(abs(plain.y),.3);
    h=.00001*grit;
  }
  rough=clamp(rough+dr,.06,1.);
  gloss=clamp(gloss-dr,0.,.95);
  n=relief(n,h);
  // The relief above can turn within a pixel, so widen the highlight again.
  vec3 turn=family==22?n-plain:fwidth(n);
  float wide=sqrt(rough*rough+min(.2,1.6*dot(turn,turn)));
  gloss=max(0.,gloss-(wide-rough));rough=min(1.,wide);
  c=albedo*light;
  // Clean metal scatters next to nothing: outside, it is all reflection.
  if(metal>.5&&at.z>7.56)c*=.45;
}
#endif
// Tubes and lamp glasses are brightest where you look straight into them.
if(kind>5.5&&kind<6.5)albedo*=mix(vec3(.72,.62,.46),vec3(1.06),smoothstep(.1,.8,dot(n,v)));
if(kind>3.5&&kind<4.5)albedo*=mix(vec3(.30,.26,.24),vec3(1.12),smoothstep(.05,.8,dot(n,v)))
  +(albedo.r>albedo.g*8.?vec3(.0,.20,.10)*smoothstep(.55,1.,dot(n,v)):vec3(0.));
`;
