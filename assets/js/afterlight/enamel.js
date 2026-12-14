// Coordinates are in metres. The porcelain rim and cup rings share the
// island's frame. Wear on the sliding front stays with the drawer instead.
export const enamel=`
#define ROOM_SURFACE
float deposit(vec2 p,float radius,float thickness){
  float d=abs(length(p)-radius);
  return 1.-smoothstep(.0002,thickness,d);
}

// Soft caustic at the foot, broken at the far edge by the angled light.
vec3 tintGlass(vec2 p, float radius, vec3 dye) {
  float d=length(p);
  float shade=smoothstep(radius*.72,radius*1.14,d);
  float glint=deposit(p-vec2(.002,.013),radius*.95,.018);
  float pool=1.-smoothstep(radius*.79,radius+.03,d);
  return (.36*shade-.36)+dye*(glint*.41+pool*.18);
}

void roomSurface(inout vec3 albedo,inout float rough,inout vec3 light,vec3 n){
  bool bench=abs(local.x)<1.512&&abs(local.z+.59)<.6;
  if(bench&&abs(local.y-.919)<.0015&&n.y>.82){
    vec2 p=local.xz;
    // Old rings sit just outside the current marks, like a set of
    // standards put back in a slightly different place after a shift.
    float rubbed=noise3(vec3(p*22.,2.))*.52+noise3(vec3(p*121.,5.))*.48;
    float rings=deposit(p-vec2(1.206,-.271),.113,.006)
                +deposit(p-vec2(.69,-.176),.091,.0031)
                +deposit(p-vec2(-1.29,-.181),.104,.005)
                +deposit(p-vec2(.265,-.649),.049,.0036);
    float aged=smoothstep(.488,.819,rubbed);
    float edge=1.-smoothstep(.004,.042,min(1.511-abs(p.x),.596-abs(p.y+.59)));
    albedo*=vec3(.961,.976,.985)+.058*rubbed-vec3(.19,.29,.41)*(rings*(.11+aged*.57)+edge*rubbed*.46);
    rough=clamp(rough+.121*(rubbed-.5)+.16*aged-.072-.096*rings,.102,.54);
    if(p.x>.66){
      light+=tintGlass(p-vec2(1.302,-.293),.129,vec3(1.,.48,.06));
      light+=tintGlass(p-vec2(1.014,-.222),.084,vec3(.05,.5,.66));
      light+=tintGlass(p-vec2(.818,-.237),.08,vec3(.73,.044,.075));
      light+=tintGlass(p-vec2(1.276,-.572),.079,vec3(.18,.09,.31));
    }else if(p.x< -1.){
      light+=tintGlass(p-vec2(-1.303,-.258),.106,vec3(.11,.39,.57));
      light+=tintGlass(p-vec2(-1.128,-.222),.055,vec3(.71,.27,.05));
      light+=tintGlass(p-vec2(-1.321,-.488),.071,vec3(.21,.07,.37));
    }
    light=max(light,vec3(.04));
  }else if(bench&&local.y<.826&&local.y>.15&&abs(abs(local.z+.59)-.5745)<.01&&abs(n.z)>.7){
    // Worn enamel follows the five pressed faces on both sides.
    float x=abs(mod(local.x+.287,.574)-.287);
    float edge=abs(.276-x);
    float y=local.y;
    float seam=y>.606?min(y-.609,.816-y):min(y-.158,.598-y);
    vec2 p=local.xy;
    float dent=noise3(vec3(p*53.,9.));
    float fleck=noise3(vec3(p*288.,5.));
    float chip=(1.-smoothstep(.001,.01,min(edge,seam)))*smoothstep(.48,.84,.41*dent+.59*fleck);
    float handle=length(vec2(x-.104,y-(y>.606?.713:.53)));
    float halo=1.-smoothstep(.017,.076,handle);
    float scuff=halo*(.9-dent*.49)+.36*dent+.088*fleck;
    albedo=mix(albedo*(1.036-.126*scuff),vec3(.117,.077,.038),chip*.86);
    rough=clamp(rough+.16*chip-.095*halo+.132*(fleck-.5),.14,.73);
  }else if(at.y<.006&&n.y>.84&&at.z<7.39){
    // The slate has two tracks from the cabinet to the doorway. Wet
    // soles leave a longer highlight than the dry perimeter of a slab.
    vec2 p=at.xz;
    float stone=noise3(vec3(p*4.9,6.))+.49*noise3(vec3(p*42.,11.));
    float path=1.-smoothstep(.23,.99,min(abs(abs(p.x)-1.94),abs(p.y-1.19)));
    float polish=path*smoothstep(.09,1.18,stone);
    rough=clamp(rough-.155*polish+.085*(stone-.58),.192,.68);
    albedo*=.893+.131*stone-.123*polish;
  }
}
`;
