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
    if (at.y < -.05) {
      // The open damper glints on iron and coal; the bulb on everything.
      vec3 fire = vec3(1.,.42,.12)*spec(v,n,vec3(-2.78,-1.84,-2.075),shine)*step(-2.8,at.x);
      // Iron and enamel lean toward the bright side of the room.
      float toward = smoothstep(-.7,1.,dot(r,normalize(vec3(-.9,-.7,-2.6)-at)));
      // The snow-lit chute behind the boiler.
      fire += vec3(.16,.24,.42)*spec(v,n,vec3(-3.95,-.65,-1.),shine)*step(at.x,-2.4);
      return light*mix(.42,.95,toward) + fire*2.2 + bulb*vec3(1.,.72,.4)*spec(v,n,vec3(-.9,-.74,-2.8),shine)*3.4;
    }
    vec3 source = at.x < -4. ? vec3(-5.5,2.9,-.8) : vec3(3.9,4.95,0.);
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

// The switched share of the baked light is Miss Avery's desk lamp upstairs
// and the bulb over Mr Olsen's bench below the floor.
export const schoolPower = "uniform float bulb;float lampHere(){return at.y<-.05?bulb:lamp;}";

// Project light through the east wall using the actual window centres.
// The full shader also grades the baked lamp pool and the dark corners.
export const schoolSurface = `
  // The coal bed behind the damper: a skin of ash and dull red over white
  // hot hearts, each lump darker as it turns away.
  if (paint.a>3.5 && paint.a<4.5 && at.y<-.05) {
    float body=noise3(at*44.+vec3(0.,-seconds*.09,0.));
    float vein=1.-abs(2.*noise3(at*105.+vec3(0.,seconds*.05,3.))-1.);
    float start=sqrt(coat.w)*.42;
    float heat=(start*.42+.2)*(.3+1.05*body)+.34*vein*vein*start;
    heat+=.05*sin(seconds*1.7+at.z*31.)*body;
    vec3 ember=mix(vec3(.045,.007,.003),vec3(1.,.105,.012),smoothstep(.12,.46,heat));
    ember=mix(ember,vec3(2.3,.74,.12),smoothstep(.42,.74,heat));
    ember=mix(ember,vec3(3.,1.95,.8),smoothstep(.74,1.04,heat));
    c=vec3(0.);
    float turned=max(0.,dot(n,v));
    albedo=ember*(.12+.88*turned*turned)/max(.01,coat.w);
  }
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
    float pool = length((at.xz-vec2(.72,-2.62))*vec2(1.,1.25));
    float task = lamp*(1.-smoothstep(.25,1.6,pool))*low;
    // The bake carries the bounced light and the soft corners; the moonlit
    // side only runs a little cooler.
    vec3 grade = mix(vec3(1.),vec3(.80,.87,.98),east*low);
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
      float deskX = x < 1.5 ? .8 : 2.2;
      float deskZ = clamp(floor((at.z+.55)/.95+.5),0.,3.)*.95-.55;
      vec2 q = vec2(x-deskX,at.z-deskZ);
      vec2 under = (q+vec2(.032,-.018))*vec2(1.69,1.82);
      vec2 foot = max(abs(q)-vec2(.27,.20),0.);
      foot.x = abs(abs(q.x)-.27);
      float contactTerm = exp2(-dot(foot,foot)*98.);
      float shade = .1*exp2(-dot(under,under)*2.35)+.2*contactTerm+.24*exp2(-dot(foot,foot)*1100.);
      c*=1.-shade;
      gloss*=1.-shade*.89;
    }
    // The pendants have milk-glass globes. Their falloff leaves the
    // finish on the desks bright, with a softer edge towards the aisles.
    vec2 lampOffset = vec2(abs(at.x)-2.,abs(at.z-.2)-1.4);
    float wash=exp2(-dot(lampOffset,lampOffset)*.67);
    c*=mix(vec3(.905,.925,.982),vec3(1.18,1.105,.968),wash);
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
    // Warm lamps on stained wood run to orange; the eye takes some back.
    if (at.y>=-.05) c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.85);
    if (at.y<-.05) {
      // Firelight on brown wood runs to red; the eye takes some of it back.
      c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.78);
      // Coal dust, trodden out from the bin and the ash door.
      if (n.y>.8 && at.y<-2.58) {
        vec2 bin=at.xz-vec2(-3.1,-1.15), ash=at.xz-vec2(-2.75,-2.);
        c*=1.-.42*exp2(-dot(bin,bin)*1.6)-.2*exp2(-dot(ash,ash)*2.6);
      }
      // The coals breathe.
      float near=1.-smoothstep(.4,3.2,distance(at,vec3(-2.8,-1.9,-2.075)));
      c*=1.+near*.055*(sin(seconds*2.3)+.6*sin(seconds*5.9+1.7)+.4*sin(seconds*11.3))*(1.-.6*bulb);
    }
  } else if (paint.a>5.5 && at.y<-.05) {
    // The bulb switched off is pearl glass, not a dark flame.
    c=mix(vec3(.62,.6,.55)*dot(light,vec3(.4,.5,.1)),c,bulb);
  }
`;

// Close-up families of this room's own finishes (archiveModel.js grainOf).
export function schoolGrain([name, , , , kind]) {
  if (kind !== 0) return undefined;
  if (/^fieldstone/i.test(name)) return 21;
  if (/joint plaster/i.test(name)) return 22;
  if (/^(schoolroom|cream) plaster/i.test(name)) return 20;
  if (/^glitter card/i.test(name)) return 23;
  return undefined;
}
// The grid of the noise is turned out of line with the walls, or its cells
// show as little squares when you stand close.
export const schoolDetail = `
  if (family>=20) {
    vec3 q=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*local;
    float fine=noise3(q*330.)*resolve(.003,footprint)+.5*(1.-resolve(.003,footprint));
    float dust=noise3(q.zxy*940.+2.)*resolve(.00105,footprint)+.5*(1.-resolve(.00105,footprint));
    if (family==20) {
      // Distempered plaster: roller grit over the sweep of the trowel.
      float sweep=.6*noise3(q*vec3(6.,17.,9.))+.4*noise3(q*41.);
      albedo*=.83+.11*fine+.07*dust+.05*sweep;
      height=.0003*fine+.00004*dust;
    } else if (family==21) {
      // Field stone: cloudy colour, rust and lichen, pits and chisel marks,
      // with the old limewash still holding in the hollows.
      float cloud=noise3(q*7.+paint.rgb*40.), mid=noise3(q*27.+3.), pit=noise3(q*92.);
      pit=mix(.5,pit,resolve(.011,footprint));
      vec3 rock=paint.rgb*(.72+.42*cloud+.2*mid)*(.8+.2*pit+.13*fine+.09*dust);
      rock=mix(rock,rock*vec3(1.12,.97,.8),smoothstep(.5,.85,noise3(q*5.+21.)));
      float hollow=smoothstep(.55,.25,pit)*resolve(.008,footprint);
      // Thin wash first, then the thicker flakes with their broken edges.
      float scale=.56*noise3(q*8.+9.)+.22*mid+.09*pit+.08*fine+.05*dust;
      float lime=.34*smoothstep(.28,.64,scale)+.22*smoothstep(.52,.68,scale);
      albedo=mix(rock*(1.-.17*hollow),vec3(.5,.475,.415)*(.86+.16*mid+.1*fine),lime);
      height=.0011*mid+.0005*pit+.00009*fine;
      rough=.94;
    } else if (family==23) {
      // Glitter shaken over glue: every flake lies at its own angle.
      vec3 flake=floor(q*340.);
      float seen=resolve(.0075,footprint);
      vec3 lie=vec3(hash3(flake),hash3(flake+7.),hash3(flake+19.))-.5;
      n=normalize(n+lie*.9*seen);
      albedo*=mix(1.,.6+.85*(lie.x+.5),seen)*(.88+.24*noise3(q*19.+5.));
      rough=mix(rough,.3,seen);
    } else {
      // Lime mortar with coarse sand in it, struck back from the stones.
      float sand=noise3(q*210.);
      sand=mix(.5,sand,resolve(.0048,footprint));
      albedo*=(.72+.2*noise3(q*13.)+.16*sand+.12*fine)*vec3(1.03,1.,.94);
      height=.0004*sand+.0001*fine;
    }
  }
`;
