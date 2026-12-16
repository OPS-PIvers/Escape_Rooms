// Pine Hollow has four pendants, east-facing sashes and a much lower desk
// lamp than the archive. Project the reflection ray back onto these walls.
export const schoolLight = `
uniform float morning;
uniform float headlights;
uniform vec3 blinds;
uniform sampler2D furniture;
// Distances below the head of the sash for the three cloth shades.
float shadeLight(vec2 hit,float softness) {
  float len=hit.x < -1.15 ? blinds.x : (hit.x > 1.15 ? blinds.z : blinds.y);
  return 1.-.92*smoothstep(3.06-len-softness,3.06-len+softness,hit.y);
}
vec3 roomLights(vec3 v, vec3 n, vec3 r, float rough, float shine, vec3 light) {
  // The schoolroom probe shouldn't put windows on cellar pipework.
  if (at.y < -.05 || at.x < -4.01 || at.y > 3.61) {
    vec3 source = at.y < 0. ? vec3(-1.2,-.46,-1.) :
      (at.x < -4. ? vec3(-5.5,2.9,-.8) : vec3(3.9,4.95,0.));
    vec3 tint = at.y > 3.61 ? vec3(.45,.64,1.) : vec3(1.,.69,.35);
    return light*.43 + tint*spec(v,n,source,shine)*2.6;
  }
  vec3 walls = mix(vec3(-4.,0.,-3.6),vec3(4.,3.6,3.6),step(vec3(0.),r));
  vec3 t = abs(walls-at)/max(abs(r),vec3(.0001));
  vec3 hit = at + r*min(t.x,min(t.y,t.z));
  vec3 dir = (hit-vec3(0.,1.5,.6))*vec3(-1.,1.,1.);
  vec3 room = textureLod(roomReflection,dir,clamp(rough*9.5,.6,7.)).rgb;
  vec3 result = (.012+room*1.52+room*room*1.6)*(.46+.54*min(light,vec3(1.4)));
  vec3 nearest = vec3(at.x<0.?-2.:2.,2.52,at.z<.2?-1.2:1.6);
  result += vec3(1.,.75,.45)*(3.6*spec(v,n,nearest,shine)+1.4*lamp*spec(v,n,vec3(.68,1.29,-2.67),shine));
  if(r.x>.001) {
    vec2 q=at.zy+r.zy*((4.-at.x)/r.x);
    float clearGlass=shadeLight(q,.058+rough*.17);
    q-=vec2(clamp(floor(q.x/2.3+.5),-1.,1.)*2.3,1.98);
    float dist=max(abs(q.x)-.56,abs(q.y)-.98);
    float blur=.02+rough*.47;
    float panes=1.-smoothstep(-blur,blur,dist);
    panes*=.55+.45*smoothstep(0.,blur,abs(q.y));
    result+=mix(vec3(.38,.59,.98),vec3(1.4,.98,.72),morning)*panes*clearGlass*(1.4-rough);
  }
  return result;
}
`;

// Project light through the east wall using the actual window centres.
// The full shader also grades the baked lamp pool and the dark corners.
export const schoolSurface = `
  if (at.x > -4.01 && at.y >= -.01 && at.y <= 3.61) {
    vec3 old = c;
    float oak = step(.5,paint.a)*(1.-step(1.5,paint.a));
    // The school uses close-grained maple. Keep the original woodcut
    // direction on every board, preserving the dark bevels and pores.
    // Pigment on the individual lids already compensates for the scan.
    if (oak>.5 && paint.r>1.9) {
      vec2 uv=(coords.xy-vec2(.506,.006))/.488;
      vec3 veneer=texture2D(furniture,vec2(.009+.982*uv.x,.262+.225*uv.y)).rgb;
      vec3 maple=veneer*paint.rgb*vec3(.212,.206,.258);
      bool floorBoard=paint.r>2.63 && paint.r<2.8 && n.y>.84;
      float mixMaple=floorBoard?.63:.72;
      c=mix(c,(maple+vec3(.014,.01,.008))*light,mixMaple);
      if(floorBoard) {
        // Lighter hard wax where the aisle has worn smooth under boots.
        float centre=abs(at.x);
        float traffic=1.-smoothstep(.06,.63,min(centre,abs(centre-1.47)));
        rough=clamp(rough-.119-.101*traffic,.37,.64);
        gloss=1.-rough;
        c*=.93+.062*traffic;
      }
    }
    if (metal>.60 && metal<.72 && albedo.r<.055) {
      // Satin highlights at the bend of the iron legs and on the feet.
      float edge=pow(1.-max(0.,dot(n,v)),2.);
      albedo=mix(albedo,vec3(.16,.147,.123),.48+.22*edge);
      metal=.49;
      rough=.36;
      gloss=.64;
      c+=vec3(.021,.021,.022)*(.25+max(0.,n.y+.35*n.x))+.012*edge;
    }
    float east = smoothstep(-3.6,4.,at.x);
    float low = 1.-smoothstep(.2,2.45,at.y);
    float wall = max(abs(at.x)/4.,abs(at.z)/3.6);
    float pool = length((at.xz-vec2(.72,-2.62))*vec2(1.,1.25));
    float task = lamp*(1.-smoothstep(.25,1.6,pool))*low;
    vec3 grade = mix(vec3(.81,.79,.82),vec3(.55,.61,.74),east*low);
    grade *= 1.-.16*smoothstep(.72,1.,wall);
    c*=mix(grade,vec3(1.08,.98,.89),task);
    float travel = max(0.,4.-at.x);
    vec2 p = at.zy + travel*vec2(-.41,.31);
    float clearGlass=shadeLight(p,.066+.08*travel);
    p-=vec2(clamp(floor(p.x/2.3+.5),-1.,1.)*2.3,1.975);
    float penumbra=.035+.055*travel;
    float shape=max(abs(p.x)-.58,abs(p.y)-1.);
    float shaft=(1.-smoothstep(-penumbra,penumbra,shape));
    shaft*=.48+.52*smoothstep(.015,.035+penumbra,min(abs(p.y),abs(p.x)));
    float face = max(0.,dot(n,normalize(vec3(1.,.31,-.41))));
    vec3 sky = mix(vec3(.135,.26,.60),vec3(2.02,1.14,.61),morning);
    float drawn=dot(blinds,vec3(.16));
    c*=1.-.14*drawn*east;
    c+=albedo*sky*east*(.09+face*shaft*clearGlass)*(.38+.62*min(1.,light.g*3.));
    // Contact at the cast-iron lyres and a broader penumbra under each
    // desktop. The moving lid is narrower than the fixed book box.
    if (at.y < .022 && n.y > .65 && at.z > -1.54) {
      float x = abs(at.x);
      float deskX = x < 1.475 ? .75 : 2.2;
      float deskZ = clamp(floor((at.z+.55)/.95+.5),0.,3.)*.95-.55;
      vec2 q = vec2(x-deskX,at.z-deskZ);
      vec2 under = (q+vec2(.032,-.018))*vec2(1.69,1.82);
      vec2 foot = max(abs(q)-vec2(.27,.20),0.);
      foot.x = abs(abs(q.x)-.27);
      float contactTerm = exp2(-dot(foot,foot)*98.);
      float shade = .28*exp2(-dot(under,under)*2.35)+.35*contactTerm+.24*exp2(-dot(foot,foot)*1100.);
      c*=1.-shade;
      gloss*=1.-shade*.89;
    }
    // The pendants have milk-glass globes. Their falloff leaves the
    // finish on the desks bright, with a softer edge towards the aisles.
    vec2 lampOffset = vec2(abs(at.x)-2.,abs(at.z-.2)-1.4);
    float wash=exp2(-dot(lampOffset,lampOffset)*.67);
    c*=mix(vec3(.905,.925,.982),vec3(1.18,1.105,.968),wash);
    c*=1.-.125*smoothstep(2.68,3.6,at.y)*smoothstep(.6,1.,wall);
    if (headlights>0.) {
      float spot=length((at.zy-vec2(headlights*10.-5.,2.+travel*.25))*vec2(.55,1.1));
      c+=albedo*vec3(1.,.77,.46)*(1.-smoothstep(.2,1.45,spot))*.85;
    }
    if(paint.a>3.5)c=old;
  } else if (paint.a<3.5) {
    // Elsewhere in the building the exposed pine has the same dark
    // medullary rays but less contrast than the shared walnut sample.
    if (paint.a>.5 && paint.a<1.5 && paint.r>1.9) {
      vec2 uv = (coords.xy-vec2(.506,.006))/.488;
      vec3 pine = texture2D(furniture,vec2(.008+.98*uv.x,.008+.223*uv.y)).rgb;
      c=mix(c,(pine*vec3(.25,.26,.29)*paint.rgb+.009)*light,.58);
    }
    if (at.y<-.01) {
      // The red light from the draught ports can reach the front wall
      // and the coal bin. The back of the boiler stays in shadow.
      vec3 fire = vec3(-3.4,-1.88,-1.39) - at;
      float breath = .91+.063*sin(5.2*seconds)+.03*sin(14.3*seconds+1.3);
      float reach = smoothstep(-1.63,-1.42,at.z)*max(0.,dot(n,normalize(fire)));
      c+=albedo*vec3(1.,.26,.046)*reach*breath*.51/(.24+dot(fire,fire));
      vec3 cellar = vec3(-1.2,-.48,-1.4)-at;
      float diffuse=max(0.,dot(n,normalize(cellar)));
      c+=albedo*vec3(.52,.43,.30)*diffuse/(.86+dot(cellar,cellar));
      vec3 chute=vec3(-3.94,-.65,-1.)-at;
      c+=albedo*vec3(.096,.18,.37)*max(0.,dot(n,normalize(chute)))/(.55+dot(chute,chute));
      if(at.y< -2.57) {
        vec2 plane=at.xz;
        float grit=texture2D(woodDetail,plane*.47).g;
        c=(c+.004)*(.84+.52*grit);
      }
    } else if (at.x < -4.) {
      vec3 oculus = vec3(-7.15,2.9,-.9)-at;
      c+=albedo*vec3(.25,.4,.62)*max(0.,dot(n,normalize(oculus)))/(.63+dot(oculus,oculus));
    } else if(at.y > 3.61) {
      vec3 vent=vec3(at.x>0.?3.96:-3.96,4.95,0.)-at;
      float cone=1.-smoothstep(.3,1.62,length(vent.yz*vec2(.89,.73))-.082*abs(vent.x));
      vec3 sky=mix(vec3(.12,.23,.52),vec3(1.,.65,.36),morning);
      c+=albedo*sky*(.042+cone*max(0.,dot(n,normalize(vent)))/(.53+.27*dot(vent,vent)));
      c+=vec3(.002,.003,.008)*cone;
    }
  }
`;
