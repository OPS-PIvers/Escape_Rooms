// The relay room and laboratory have different boundaries, lights and
// reflection centres. Project rays onto the enclosing room before sampling
// the probes. Fixed mip levels keep micro-bevels from changing the blur.
export const finish = `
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

vec3 roomLights(vec3 v,vec3 n,vec3 r,float rough,float shine,vec3 light){
  bool relay=at.z>3.43;
  vec3 dir=reflectedRay(at,r,relay);
  float lod=clamp(.25+rough*10.,.5,7.);
  vec3 room=relay?textureLod(relayReflection,dir,lod).rgb:
                  textureLod(roomReflection,dir,lod).rgb;
  vec3 s=(.018+room*1.55+room*room*2.25)*(.52+.48*min(light,vec3(1.6)));
  if(relay){
    // The inspection cabinet, red safe light and fog-bell fitting.
    s+=vec3(1.,.86,.59)*2.2*spec(v,n,vec3(-1.34,1.41,5.44),shine*.48);
    s+=vec3(1.,.18,.04)*1.75*spec(v,n,vec3(sign(at.x)*1.79,2.13,5.44),shine*.77);
    s+=vec3(.45,.81,1.)*5.3*spec(v,n,vec3(0.,2.72,4.42),shine*.48);
    s+=vec3(1.,.52,.17)*3.9*spec(v,n,vec3(-1.43,2.31,6.83),shine);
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
`;

// Close-range finishes for the station's own materials. The shared kit's
// polish and metal families are tuned to small walnut-room props. Cabinets,
// tiles and long pipe runs need softer, larger wear, without a visible lattice.
export const grain=([name,,,,kind,,metal])=>{
  if(kind!==0)return undefined;
  if(/enamel/i.test(name))return 20;
  if(name==="Sea tile")return 21;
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
#ifndef LOW_POWER
if(family>=20){
  float h=0.,k=1.,dr=0.;
  float facing=smoothstep(.1,.4,dot(n,v));
  if(family==20){
    // Sprayed enamel: faint orange peel, hand-darkened patches, and scuffs
    // from boots and mop heads along the plinth.
    float broad=cloud(at*3.1),fine=cloud(at*23.);
    float peel=noise3(at*430.)*resolve(.0023,footprint);
    float kick=(1.-smoothstep(.1,.52,at.y))*smoothstep(.43,.72,cloud(at*vec3(5.,19.,5.)));
    float chip=smoothstep(.755,.775,cloud(at*41.))*(1.-smoothstep(.0,.9,at.y))*resolve(.006,footprint);
    k=.93+.13*broad+.035*(fine-.5);
    k*=1.-.2*kick;
    albedo=mix(albedo*k,vec3(.045,.043,.04),chip*.8);
    dr=.10*(broad-.45)+.05*(fine-.5)+.18*kick+.25*chip;
    h=.000022*peel*facing-.00005*chip;
  }else if(family==21){
    // Crackle-glazed tile: pooled colour, a little waviness.
    float pool=cloud(at*6.),wave=cloud(at*31.);
    albedo*=.8+.4*pool;
    dr=.07*(wave-.5);
    h=.00017*wave*facing;
  }else if(family==22){
    // Metals: soft tarnish and fingerprints, no direction on long runs.
    float tarnish=cloud(at*9.),spot=cloud(at*58.);
    albedo*=.8+.34*tarnish+.05*(spot-.5);
    dr=.17*(tarnish-.48)+.07*(spot-.5);
  }else if(family==23){
    // Riven slate, sealed and mopped. Low areas keep a skin of water.
    float riven=cloud(at*vec3(5.,5.,7.)),grit=cloud(at*vec3(70.,70.,85.));
    float damp=smoothstep(.46,.6,cloud(at*vec3(1.35,1.,1.1)+7.));
    albedo*=(.72+.55*riven+.14*(grit-.5))*(1.-.24*damp);
    dr=.12*(grit-.5)+.1*(riven-.5)-.2*damp;
    h=(.0011*riven+.00016*grit*resolve(.012,footprint))*(1.-.75*damp)*facing;
  }else if(family==24){
    // Honed slate and matt panels: rubbed smooth, wiped marks, no pebble.
    float wipe=cloud(at*vec3(7.,11.,7.)),grit=noise3(at*900.)*resolve(.0011,footprint);
    albedo*=.86+.3*wipe+.05*grit;
    dr=.16*(wipe-.5);
    h=.00001*grit;
  }
  rough=clamp(rough+dr,.06,1.);
  gloss=clamp(gloss-dr,0.,.95);
  n=relief(n,h);
  c=albedo*light;
}
#endif
`;
