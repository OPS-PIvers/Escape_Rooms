import {enamel} from "./enamel.js";
// The relay room and laboratory have different boundaries, lights and
// reflection centres. Project rays onto the enclosing room before sampling
// the probes. Fixed mip levels keep micro-bevels from changing the blur.
export const finish = enamel + `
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
