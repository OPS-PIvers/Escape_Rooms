// Pine Hollow has four pendants, east-facing sashes and a much lower desk
// lamp than the archive. Project the reflection ray back onto these walls.
export const schoolLight = `
uniform float morning;
uniform float headlights;
uniform vec3 blinds;
uniform sampler2D furniture;
// Set by the sawn pine of family 25, which carries its own figure.
float sawn=0.;
// Set by the zinc-coated steel of family 26.
float galvanised=0.;

// Distances below the head of the sash for the three cloth shades.
float shadeLight(vec2 hit,float softness) {
  float len=hit.x < -1.15 ? blinds.x : (hit.x > 1.15 ? blinds.z : blinds.y);
  return 1.-.92*smoothstep(3.06-len-softness,3.06-len+softness,hit.y);
}
// The cellar's masonry in relief. Its baked light is one value for each
// fingertip of wall, so the tooth of the stone is lit here: the slope of the
// surface toward the bulb, or toward the open trapdoor before it is on.
float rockHeight(vec3 p,float layered,float footprint) {
  vec3 q=p*mix(vec3(1.),vec3(.4,1.7,.4),layered);
  float broken=1.-abs(2.*noise3(q*10.+2.)-1.), picked=1.-abs(2.*noise3(q*33.+4.)-1.);
  return .0046*broken+.0018*picked*resolve(.02,footprint)+.0011*noise3(p*92.)*resolve(.011,footprint)
    +.0004*noise3(p*265.)*resolve(.0038,footprint);
}
float mortarHeight(vec3 p,float footprint) {
  return .003*noise3(p*21.)+.0011*(1.-abs(2.*noise3(p*57.)-1.))*resolve(.012,footprint)
    +.0009*noise3(p*175.)*resolve(.0057,footprint)+.0004*noise3(p*470.)*resolve(.0021,footprint);
}
float raking(vec3 n,float footprint,float layered,out float height) {
  vec3 sun=normalize(mix(vec3(-2.2,.1,-2.95),vec3(-.9,-.74,-2.8),bulb)-at);
  float square=dot(n,sun);
  vec3 along=sun-n*square;
  float lean=length(along), stride=max(.0011,footprint*.8);
  vec3 ahead=at+along/max(lean,.001)*stride;
  height=layered<0.?mortarHeight(at,footprint):rockHeight(at,layered,footprint);
  float next=layered<0.?mortarHeight(ahead,footprint):rockHeight(ahead,layered,footprint);
  return clamp(1.-(next-height)/stride*lean/max(square,.4),.38,1.5);
}
vec3 roomLights(vec3 v, vec3 n, vec3 r, float rough, float shine, vec3 light) {
  // The schoolroom probe shouldn't put windows on cellar pipework.
  if (downstairs() || at.x < -4.01 || at.y > 3.61) {
    if (downstairs()) {
      // The open damper glints on iron and coal; the bulb on everything.
      vec3 fire = vec3(1.,.42,.12)*spec(v,n,vec3(-2.78,-1.84,-2.075),shine)*step(-2.8,at.x);
      // Iron and enamel lean toward the bright side of the room.
      // Blades and castings are never quite flat, so the dark of the room
      // and the bright side run through one another in them.
      vec3 bent = r+.5*(1.-.8*galvanised)*(vec3(noise3(at*vec3(9.,31.,9.)),noise3(at*vec3(13.,17.,13.)+5.),noise3(at*11.+9.))-.5);
      float toward = smoothstep(-.25,.95,dot(normalize(bent),normalize(vec3(-.9,-.7,-2.6)-at)));
      // The snow-lit chute behind the boiler.
      fire += vec3(.16,.24,.42)*spec(v,n,vec3(-3.95,-.65,-1.),shine)*step(at.x,-2.4);
      // Zinc runs in streaks down a can; castings are cloudy all over.
      float cloudy = mix(noise3(at*37.),noise3(at*vec3(61.,3.,61.)),galvanised);
      return light*mix(.27,1.12,toward)*(.8+.4*cloudy) + fire*2.2 + bulb*vec3(1.,.72,.4)*spec(v,n,vec3(-.9,-.74,-2.8),shine)*3.4;
    }
    vec3 source = at.x < -4. ? vec3(-5.5,2.9,-.8) : vec3(3.9,4.95,0.);
    vec3 tint = at.y > 3.61 ? vec3(.45,.64,1.) : vec3(1.,.69,.35);
    // Bare metal has to have a room in it: lamps, dark shelves and pale
    // walls, borrowed from next door and scaled to the light on this spot.
    vec3 near = textureLod(roomReflection,r*vec3(-1.,1.,1.),clamp(rough*9.5,.6,7.)).rgb;
    near = mix(vec3(dot(near,vec3(.3,.59,.11))),near,.45);
    return light*mix(vec3(.43),.24+2.5*near,smoothstep(.35,.7,bare)) + tint*spec(v,n,source,shine)*2.6;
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
// The trapdoor's shaft belongs to the cellar all the way up its lining, so
// the two storeys' colour doesn't change halfway along a board.
export const schoolPower = `uniform float bulb;
bool downstairs(){return at.y<-.05||(at.y<.168&&at.x>-2.6&&at.x<-1.79&&at.z<-2.69&&at.z>-3.46);}
float lampHere(){return downstairs()?bulb:lamp;}`;

// Project light through the east wall using the actual window centres.
// The full shader also grades the baked lamp pool and the dark corners.
export const schoolSurface = `
  #ifndef LOW_POWER
  // The drift under the yard door gives out in grains, down among the powder
  // that the floor draws round it.
  if (family==7 && at.y<-2.55 && at.y>-2.6005 && at.z<-.55 && at.z>-.95 && abs(at.x+1.2)<.5) {
    float lift=at.y+2.5995, grain=.6*noise3(at*260.)+.4*noise3(at*95.+7.), line=.012*max(0.,grain-.3);
    float bare=mix(1.-smoothstep(.0004,.0065,lift),1.-smoothstep(line-.0006,line+.0006,lift),resolve(.0045,footprint));
    c=mix(c,vec3(.66,.685,.735)*light,bare);
  }
  #endif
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
  // Miss Avery's lamp: green glass cased over white, brightest where the bulb
  // is, thicker and darker as it turns away. The set shader adds a flat green
  // of its own afterwards, so take that off first.
  if (paint.a>4.5 && paint.a<5.5 && at.y>.5) {
    float along=dot(at.xz-vec2(.68,-2.67),vec2(.955,.296));
    float h=(at.y-1.335)/.095;
    float bulbAt=exp2(-pow(along/.1,2.)-pow((h-.2)/.6,2.));
    float turned=1.-max(0.,dot(n,v));
    vec3 lit=vec3(.006,.15,.052)*(.42+1.35*bulbAt)+vec3(.075,.13,.02)*bulbAt*bulbAt;
    lit*=(1.-.62*turned*turned)*(.93+.14*noise3(at*vec3(19.,60.,19.)));
    vec3 cold=vec3(.004,.05,.022)*(.35+light);
    float inner=1.-smoothstep(.14,.206,abs(at.x-.671));
    // The flat ends are seen against the dark inside of the shade, and only
    // the rolled edges mirror the window.
    float end=smoothstep(.8,.97,abs(dot(n.xz,vec2(.955,.296))));
    lit*=1.-.45*end;
    rough=mix(rough,.62,end);
    gloss*=1.-.85*end;
    c=mix(cold,lit,lamp)-mix(vec3(.002,.022,.009),vec3(.002,.235,.074)*(.59+.41*inner),lamp);
    albedo=vec3(0.);
  }
  // The loft lantern: the bulb shows as a hot heart in the opal globe,
  // cooler and yellower toward the rim and the ends.
  if (at.x<-4.01 && at.y>2.9 && length(at.xz-vec2(-5.3,-2.95))<.2) {
    if (paint.a>3.5 && paint.a<4.5) {
      float facing=max(0.,dot(n,v));
      float up=(at.y-3.185)*17.;
      float body=facing*exp2(-up*up*.55);
      vec3 opal=mix(vec3(.36,.17,.05),vec3(1.02,.72,.38),smoothstep(.05,.8,body));
      opal+=vec3(1.5,1.25,.86)*exp2(-(1.-facing)*11.-up*up*3.2);
      c=vec3(0.);
      albedo=opal/max(.01,coat.w);
    } else {
      // The tin gets back what the walls and ceiling round it throw.
      light+=vec3(.62,.5,.32)*(.55+.45*n.y);
      c=albedo*light;
    }
  }
  if (at.x > -4.01 && at.y >= -.01 && at.y <= 3.61 && !downstairs()) {
    vec3 old = c;
    float oak = step(.5,paint.a)*(1.-step(1.5,paint.a));
    // The underside of a desk's lid is baked shut. Raised, it looks out over
    // the room and takes the light the desks and floor send back.
    if (at.y>.735 && at.y<1.3 && abs(at.x)<2.65 && at.z>-1.2 && at.z<2.75 && n.z>.35 && n.y<.75) {
      float shut=1.-smoothstep(.03,.3,dot(light,vec3(.3,.59,.11)));
      light+=vec3(.36,.27,.17)*shut;
      c+=albedo*vec3(.36,.27,.17)*shut;
    }
    // The school uses close-grained maple. Keep the original woodcut
    // direction on every board, preserving the dark bevels and pores.
    // Pigment on the individual lids already compensates for the scan.
    if (oak>.5 && paint.r>1.9) {
      vec2 uv=(coords.xy-vec2(.506,.006))/.488;
      vec3 veneer=texture2D(furniture,vec2(.009+.982*uv.x,.262+.225*uv.y)).rgb;
      vec3 maple=veneer*paint.rgb*vec3(.212,.206,.258);
      bool floorBoard=paint.r>2.63 && paint.r<2.8 && n.y>.84;
      float mixMaple=floorBoard?.63:.72;
      #ifndef LOW_POWER
      // The walnut under it has dark clouds a hand wide. Repeated down an
      // aisle they look like stains: the floor keeps the grain and loses them.
      if(floorBoard) {
        vec2 near=vec2(.506,.006)+.488*clamp(uv,.02,.98);
        float cloud=dot(textureLod(patterns,near,6.).rgb,vec3(.3,.59,.11));
        c*=mix(1.,clamp(.0506/max(cloud,.01),.55,1.9),.85);
      }
      #endif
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
    if (at.z<-3.55 && at.x>1.6 && at.y>1.02 && n.z>.5) {
      // Lamp and moon meet in the corner by the flag. Side by side their two
      // colours look like damp in the plaster, which the eye would even out.
      float both=dot(light,vec3(.3,.59,.11));
      c*=mix(vec3(1.),both*vec3(1.05,1.,.86)/max(light,vec3(.03)),.62*smoothstep(1.6,2.5,at.x));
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
    // By the coats only the moon reaches the wall. The eye has settled on the
    // lamps and would see grey there, not blue.
    float cold=smoothstep(.8,1.5,light.b/max(light.r,.0005))*smoothstep(2.9,3.45,at.z);
    c=mix(c,dot(c,vec3(.3,.59,.11))*vec3(1.08,1.,.88),.62*cold);
    if(paint.a>3.5)c=old;
  } else if (paint.a<3.5) {
    // Elsewhere in the building the exposed pine has the same dark
    // medullary rays but less contrast than the shared walnut sample.
    if (paint.a>.5 && paint.a<1.5 && paint.r>1.9 && sawn<.5) {
      vec2 uv = (coords.xy-vec2(.506,.006))/.488;
      vec3 pine = texture2D(furniture,vec2(.008+.98*uv.x,.008+.223*uv.y)).rgb;
      c=mix(c,(pine*vec3(.25,.26,.29)*paint.rgb+.009)*light,.58);
    }
    // Warm lamps on stained wood run to orange; the eye takes some back.
    if (!downstairs()) c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.85);
    // What little bounces about in the joist bays of the attic and in the
    // corner under the loft: the eye, used to the dark, still reads shapes.
    if (at.y>3.61) c+=albedo*vec3(.042,.048,.061);
    else if (at.x<-4.01 && at.y>-.05) c+=albedo*vec3(.13,.099,.076)*(1.-smoothstep(1.3,1.75,at.y))*(1.-smoothstep(-3.1,-1.3,at.z));
    if (at.x<-4.01 && abs(at.y)<.03 && n.y>.65) {
      // Contact under the feet of the loft's posts and the storage deck's.
      vec2 loft=max(abs(vec2(min(abs(at.x+7.14),abs(at.x+5.)),at.z+2.05))-.045,0.);
      vec2 side=max(abs(at.xz+vec2(4.28,2.335))-.045,0.);
      vec2 deck=max(abs(vec2(min(abs(at.x+5.09),min(abs(at.x+7.14),abs(at.x+6.125))),at.z+2.76))-.03,0.);
      float foot=min(min(dot(loft,loft),dot(side,side)),dot(deck,deck));
      float shade=.36*exp2(-foot*2600.)+.26*exp2(-foot*170.);
      c*=1.-shade;
      // The torch lights the boards afterwards, from their own colour.
      albedo*=1.-shade;
      gloss*=1.-shade;
    }
    if (downstairs()) {
      // Firelight on brown wood runs to red; the eye takes some of it back.
      c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,mix(.66,.78,bulb))*mix(vec3(.93,1.02,1.03),vec3(.96,1.015,1.01),bulb);
      c+=albedo*vec3(.014,.0135,.015);
      // The snow behind the chute's glass spills over the coal, and catches
      // the broken faces that happen to be turned the right way.
      vec3 chute=vec3(-3.98,-.66,-1.)-at;
      float glow=1./(1.+1.6*dot(chute,chute));
      float fuel=dot(paint.rgb,vec3(1.));
      c+=albedo*vec3(.34,.46,.7)*glow*(.35+.65*max(0.,dot(n,normalize(chute))));
      if (at.x<-2.95 && at.z>-1.45 && at.y<-1.7 && fuel>.05 && fuel<.12) {
        float turn=max(0.,dot(n,normalize(normalize(chute)+v)));
        float warm=max(0.,dot(n,normalize(normalize(vec3(-.9,-.7,-2.6)-at)+v)));
        c+=vec3(.03,.039,.055)*(pow(turn,9.)+.12)+mix(vec3(.028,.019,.012),vec3(.06,.047,.033),bulb)*pow(warm,10.);
      }
      // The lit floor and the open trapdoor throw a little back up into the
      // joists, less the farther they are from it.
      vec3 pool=vec3(-1.2,-2.5,-2.4)-at;
      c+=albedo*mix(vec3(.34,.27,.2),vec3(.42,.33,.23),bulb)*smoothstep(-1.1,-.5,at.y)*(.55-.45*n.y)/(1.+.16*dot(pool,pool));
      #ifndef LOW_POWER
      if (metal>.84) {
        // Tool steel: ground lengthways, darker with age, browning in spots.
        float ground=noise3(at*vec3(5.,390.,60.))*resolve(.0026,footprint)+.5*(1.-resolve(.0026,footprint));
        float age=noise3(at*vec3(7.,16.,9.)+3.);
        float rust=smoothstep(.62,.86,noise3(at*61.)*.55+.45*noise3(at*17.+7.));
        vec3 worn=vec3(.84,.92,1.02)*(.34+.42*age)*(.78+.44*ground);
        worn=mix(worn,vec3(.5,.31,.19),.62*rust);
        albedo*=worn;
        c*=worn;
      }
      #endif
      if (paint.a<.5) {
        // Soot: up the bricks round the flue and the cleanout door, and over
        // the fire door. Dust and fly ash lie on whatever faces up.
        float patchy=.55+.9*noise3(at*vec3(9.,5.,9.));
        vec3 flue=at-vec3(-3.6,-.58,-2.7), clean=(at-vec3(-3.65,-2.02,-2.72))*vec3(1.5,1.,1.5);
        vec3 door=(at-vec3(-2.8,-1.58,-2.075))*vec3(1.,1.15,1.6);
        float soot=.62*exp2(-dot(flue,flue)*7.)+.5*exp2(-dot(clean,clean)*9.)+.42*exp2(-dot(door,door)*16.);
        c*=1.-min(.72,soot*patchy);
        if (n.y>.55 && at.y>-2.55) {
          float near=exp2(-max(0.,length(at.xz-vec2(-3.1,-1.8))-.8)*1.3);
          float film=(.2+.36*near)*smoothstep(.25,.8,noise3(at*vec3(13.,1.,13.))*.6+.4*noise3(at*57.)+.12);
          c=mix(c,vec3(.17,.16,.148)*light,film*smoothstep(.55,.9,n.y));
          gloss*=1.-film;
        }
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
  if (kind === 1) return /^(rough-sawn|subfloor|weathered|attic rafters|roof sheathing|sawn lath|ladder pine)/i.test(name) ? 25 : undefined;
  if (kind !== 0) return undefined;
  if (/^cellar floor/i.test(name)) return 24;
  if (/^fieldstone/i.test(name)) return 21;
  if (/joint plaster/i.test(name)) return 22;
  if (/^(schoolroom|cream) plaster/i.test(name)) return 20;
  if (/^glitter card/i.test(name)) return 23;
  if (/^galvanised/i.test(name)) return 26;
  if (/^brick\d/i.test(name)) return 27;
  if (/^broken coal/i.test(name)) return 28;
  if (/knit wool/i.test(name)) return 29;
  if (/ticking|canvas/i.test(name)) return 4;
  if (/^cold ash/i.test(name)) return 22;
  if (/^drifted snow/i.test(name)) return 7;
  if (/^records/i.test(name)) return 3;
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
      // Field stone split by hand: planes and pick marks, mineral grains in
      // it, rust in its seams, and old limewash flaking off with torn edges.
      float kin=fract(dot(paint.rgb,vec3(37.,91.,53.)));
      float relief=raking(n,footprint,step(.55,kin),height);
      float cloud=noise3(q*5.+paint.rgb*40.), mid=noise3(q*23.+3.), pit=noise3(q*92.);
      pit=mix(.5,pit,resolve(.011,footprint));
      vec3 rock=paint.rgb*(.7+.36*cloud+.14*mid+.12*pit+.08*dust);
      rock=mix(rock,rock*vec3(1.17,.94,.74),.8*smoothstep(.52,.8,noise3(q*4.+21.)));
      float grains=resolve(.0026,footprint);
      rock*=1.+grains*.36*(noise3(q*310.+9.)+noise3(q*430.+1.)-1.);
      float torn=.5*noise3(q*7.+9.)+.24*mid+.16*pit+.1*fine;
      float soft=.012+min(.05,footprint*9.);
      float lime=.3*smoothstep(.42,.62,torn)+.32*smoothstep(.555-soft,.555+soft,torn);
      albedo=mix(rock,vec3(.47,.445,.385)*(.84+.2*mid+.1*fine),lime)*mix(1.,relief,.9);
      rough=.94;
    } else if (family==23) {
      // Glitter shaken over glue: every flake lies at its own angle.
      vec3 flake=floor(q*340.);
      float seen=resolve(.0075,footprint);
      vec3 lie=vec3(hash3(flake),hash3(flake+7.),hash3(flake+19.))-.5;
      n=normalize(n+lie*.9*seen);
      albedo*=mix(1.,.6+.85*(lie.x+.5),seen)*(.88+.24*noise3(q*19.+5.));
      rough=mix(rough,.3,seen);
    } else if (family==26) {
      // Hot-dipped zinc: a patchwork of crystals, each lying its own way,
      // gone chalky in streaks where water has run.
      vec3 s=at*78., cell=floor(s-.5);
      float near=9., grain=0.;
      vec3 lie=vec3(0.);
      for (int i=0;i<8;i++) {
        vec3 o=cell+vec3(float(i&1),float((i>>1)&1),float((i>>2)&1));
        vec3 seed=vec3(hash3(o+.5),hash3(o+17.5),hash3(o+41.5));
        vec3 gap=o+seed-s;
        float far=dot(gap,gap);
        if (far<near) { near=far; grain=seed.x; lie=seed-.5; }
      }
      float seen=resolve(.012,footprint);
      float streak=noise3(at*vec3(48.,3.4,48.)+7.), bloom=smoothstep(.45,.95,.6*streak+.4*noise3(at*17.));
      albedo*=mix(1.,.93+.14*grain,seen)*(.9+.16*streak);
      albedo=mix(albedo,vec3(.36,.37,.36),.16*bloom)*vec3(.88,1.,1.14);
      n=normalize(n+lie*.05*seen);
      rough=clamp(.36+.07*mix(.5,grain,seen)+.2*bloom,.05,1.);
      galvanised=1.;
    } else if (family==27) {
      // Common brick: clouded by the kiln, sanded faces, dark iron spots,
      // a drag mark here and there, and lime washed out of the joints.
      float cloud=noise3(q*8.), mid=noise3(q*37.+3.);
      float sand=mix(.5,noise3(q*230.),resolve(.0044,footprint));
      // Specks of iron, two or three millimetres across, thicker in some bricks.
      float rich=noise3(q*6.1+40.);
      float spots=smoothstep(.68-.1*rich,.96,noise3(q*390.+9.))*resolve(.0025,footprint);
      float flash=smoothstep(.55,.85,noise3(q*4.3+21.));
      albedo*=(.72+.3*cloud+.2*mid+.16*sand+.08*fine);
      albedo*=mix(vec3(1.),vec3(.66,.6,.64),.6*flash);
      albedo*=1.-.45*spots;
      float bloom=smoothstep(.6,.86,.6*noise3(q*13.+5.)+.4*mid);
      albedo=mix(albedo,vec3(.36,.29,.24)*(.75+.4*sand),.22*bloom);
      // Small drag marks, and soot that has settled into the rougher faces.
      float pits=smoothstep(.7,.92,.72*noise3(q*vec3(150.,96.,150.)+31.)+.28*mid)*resolve(.0065,footprint);
      albedo*=1.-.3*pits;
      albedo*=1.-.28*smoothstep(.45,.85,.65*noise3(q*3.1+60.)+.35*mid);
      height=.0005*mid+.0004*sand-.0007*pits+.00005*dust;
      rough=clamp(.93-.05*flash,.05,1.);
    } else if (family==25) {
      // Pine straight from the saw, gone brown and grey: bands of hard late
      // wood that part round the knots, bowed kerf marks across the grain,
      // raised fibre, with old dust on whatever faces up.
      sawn=1.;
      float wornPine=step(2.55,paint.r);
      // Metres along the board and across it.
      vec2 run=(coords.xy-vec2(.506,.006))/vec2(.31,.48);
      vec2 cell=run/vec2(.46,.15), flow=run;
      float knot=0., ring=0., core=0.;
      for (int i=0;i<4;i++) {
        vec2 id=floor(cell-.5)+vec2(float(i&1),float(i>>1));
        vec3 seed=vec3(id,paint.g*3.);
        float size=hash3(seed+29.);
        if (hash3(seed+3.)>.4) continue;
        size=mix(.0055,.0165,size*size);
        vec2 d=run-(id+.5+.5*vec2(hash3(seed+11.)-.5,hash3(seed+19.)-.5))*vec2(.46,.15);
        // The grain runs round it, tighter the nearer.
        flow.y-=.8*d.y*exp2(-dot(d*vec2(.34,1.),d*vec2(.34,1.))/(size*size*7.));
        float far=length(d*vec2(.78,1.))/size+.16*(noise3(vec3(d*210.,seed.x))-.5);
        float inside=1.-smoothstep(.86,1.04,far);
        knot=max(knot,inside);
        core=max(core,inside*(1.-.8*far));
        ring=max(ring,exp2(-pow((far-1.)*6.5,2.)));
      }
      // Broad flat-sawn figure that reads across the room, and the closer
      // bands inside it. Both are read a little soft: the thresholds below
      // sharpen them again, and a line under two pixels wide would crawl.
      vec2 vw=fwidth(run*vec2(.38,1.5)*2048.);
      float seen=(1.-smoothstep(1.6,7.,max(vw.x,vw.y)))*smoothstep(.06,.3,dot(n,v));
      float broad=texture2D(woodDetail,flow*vec2(.13,.52)+.37,1.).r*2.;
      float rings=mix(1.,texture2D(woodDetail,flow*vec2(.38,1.5),.8).r*2.,seen);
      float late=clamp((1.-smoothstep(.56,1.04,rings))*seen+.7*(1.-smoothstep(.62,1.02,broad)),0.,1.);
      vec2 fine2=run*vec2(1.7,5.3);
      vec2 fv=fwidth(fine2*2048.);
      float fibre=mix(1.,texture2D(woodDetail,fine2).r*2.,(1.-smoothstep(1.,3.5,max(fv.x,fv.y)))*smoothstep(.12,.4,dot(n,v)));
      float bow=2.6*noise3(vec3(coords.y*17.,coords.x*2.3,1.));
      float pitch=coords.x*245.+bow+1.9*noise3(vec3(coords.x*83.,coords.y*9.,7.));
      float pw=fwidth(pitch);
      float tooth=fract(pitch);
      float kerf=smoothstep(0.,.22,tooth)*(1.-smoothstep(.62,1.,tooth));
      float held=.7*smoothstep(.54,.84,noise3(vec3(coords.x*17.,coords.y*31.,4.)));
      kerf=mix(.5,kerf,(1.-smoothstep(.12,.36,pw))*held*(1.-.6*wornPine));
      vec2 fg=vec2(coords.x*210.,flow.y*1632.);
      vec2 fw=fwidth(vec2(coords.x*210.,run.y*1632.));
      float split=1.-abs(2.*noise3(vec3(fg.x*.22,fg.y+1.9*noise3(vec3(fg.x*.3,fg.y*.05,5.)),9.))-1.);
      split=pow(split,9.)*(1.-smoothstep(.1,.34,max(fw.x,fw.y)))*(1.-knot);
      // Weather and smoke draw along the board.
      float cloud=.55*noise3(vec3(run.x*1.9,run.y*15.,dot(q,vec3(1.7))))+.27*noise3(vec3(run.x*7.,run.y*70.,3.))+.18*noise3(q*4.);
      vec3 tone=paint.rgb*vec3(.1,.032,.013);
      float deep=dot(tone,vec3(.3,.59,.11));
      // Honey, darkened by sixty years of coal smoke.
      tone=mix(tone,deep*vec3(1.52,.92,.47),.68)*(downstairs()?.95:.76);
      tone*=mix(vec3(1.2,1.22,1.24),vec3(.56,.44,.36),late)*(.88+.12*rings);
      tone=mix(tone,deep*vec3(.72,.4,.21)*(.78+.3*fibre),knot*.8);
      tone*=1.-.5*core-.52*ring;
      // Stained by iron, wet and smoke, unevenly.
      tone*=(.72+.4*cloud+.07*fine)*(.95+.1*kerf)*(1.-.34*split)*mix(1.,fibre,.34);
      float grey=(.2+.34*smoothstep(.35,.75,cloud))*(1.-.6*wornPine)*(1.-.4*knot);
      albedo=mix(tone,dot(tone,vec3(.3,.59,.11))*vec3(1.05,1.,.92),grey);
      if (n.y>.5) {
        float lies=smoothstep(.2,.8,.55*noise3(q*8.+3.)+.3*noise3(q*47.)+.25*dust)*smoothstep(.5,.85,n.y);
        lies*=mix(.42,.18,wornPine);
        albedo=mix(albedo,vec3(.2,.19,.172),lies);
      }
      height=.0001*kerf-.00022*split+.00012*late+.00004*fibre+.00006*fine+.0004*knot-.0004*ring;
      rough=max(rough,.9);
    } else if (family==28) {
      // Soft coal: it breaks in shells and ledges, bright bands lying
      // between dull ones, with its own dust over every face.
      float bed=noise3(q*vec3(38.,170.,38.)), shell=noise3(q*74.), chip=noise3(q*210.);
      vec3 lie=vec3(shell,noise3(q*74.+31.),noise3(q*74.+57.))-.5;
      n=normalize(n+lie*.75*resolve(.013,footprint)+(vec3(chip,noise3(q*210.+9.),noise3(q*210.+23.))-.5)*.4*resolve(.0045,footprint));
      float dull=smoothstep(.4,.62,bed*.7+.3*noise3(q*21.));
      albedo*=mix(1.25,.72,dull)*(.8+.4*chip);
      albedo=mix(albedo,vec3(.05,.049,.05),(.24+.4*smoothstep(.4,.75,dust*.5+.5*fine))*smoothstep(-.1,.9,n.y));
      rough=clamp(mix(.4,.82,dull)+.16*fine,.05,1.);
      height=.0004*shell+.0003*chip;
    } else if (family==29) {
      // Knitted ribs: every stitch a pair of strands leaning into a V. The
      // scarf counts its ribs along u and 1.12 m of rows along v.
      float cord=abs(fract(coords.x*19.)-.5);
      float rows=coords.y*236.+cord*1.5;
      float stitch=fract(rows), near=resolve(.0047,footprint);
      float strand=mix(.6,smoothstep(0.,.3,stitch)*(1.-smoothstep(.62,1.,stitch)),near);
      float middle=mix(.5,smoothstep(0.,.09,cord)*(1.-smoothstep(.34,.5,cord)),resolve(.004,footprint));
      float fluff=noise3(q*vec3(520.));
      albedo*=(.6+.42*strand)*(.66+.42*middle)*(.86+.28*mix(.5,fluff,resolve(.002,footprint)))*(.9+.2*noise3(q*34.));
      height=.0009*strand*near+.0004*middle+.0001*fluff;
      rough=1.;
    } else if (family==24) {
      // The cellar floor: a lean slab floated by hand, with everything that
      // has been dropped, dragged and shovelled across it since.
      vec2 f=at.xz;
      vec3 w=vec3(f.x,1.7,f.y);
      float broad=noise3(w*1.15+3.), cloud=noise3(w*3.9+8.), mid=noise3(w*14.);
      // The float swung in arcs; its edge left low ridges.
      vec2 centre=vec2(.9+.7*floor(f.x*.8),-4.4-.4*floor(f.x*.8));
      float arm=length(f-centre);
      float swing=noise3(vec3(arm*36.+1.6*mid,atan(f.y-centre.y,f.x-centre.x)*2.4,3.));
      float ridge=noise3(vec3(arm*150.,atan(f.y-centre.y,f.x-centre.x)*9.,6.));
      ridge=mix(.5,ridge,resolve(.0065,footprint));
      float sand=mix(.5,noise3(w*240.),resolve(.0042,footprint));
      float grit=mix(.5,noise3(w*640.+4.),resolve(.0016,footprint));
      // Aggregate shows where boots have taken the skin off.
      vec2 a=f-vec2(-2.15,-2.55), b=f-vec2(-1.05,-2.55);
      float walk=clamp(exp2(-dot(a,a)*1.5)+.8*exp2(-dot(b,b)*1.2)+.7*exp2(-pow((f.y+1.95+.12*sin(f.x*2.))*2.3,2.))*step(-2.9,f.x),0.,1.);
      walk*=smoothstep(.2,.65,cloud*.6+broad*.5);
      float stone=smoothstep(.69,.76,noise3(w*88.+11.))*resolve(.009,footprint)*walk;
      vec3 tone=paint.rgb*(.62+.3*broad+.22*cloud+.12*mid)*(.97+.06*swing)*(.86+.12*sand+.1*grit+.07*ridge);
      tone*=mix(vec3(1.),vec3(1.05,1.,.93),smoothstep(.4,.8,noise3(w*2.1+17.)));
      tone=mix(tone,tone*1.17,.75*walk);
      tone=mix(tone,paint.rgb*mix(vec3(.5,.49,.47),vec3(1.25,1.18,1.06),hash3(floor(w*44.))),stone*.65);
      height=.0003*swing+.0002*ridge+.00022*sand+.00006*grit-.0003*stone;
      float rub=.93-.16*walk*(1.-.4*sand);
      // Joints struck with a grooving tool, chipped along their edges, dirt in them.
      float gap=min(min(abs(f.x+2.35),abs(f.x+.85)),abs(f.y+2.1));
      float worn=noise3(w*9.+2.), nick=noise3(w*58.+2.);
      float chip=.0041+.0016*worn+.0068*smoothstep(.74,.93,nick)*smoothstep(.4,.7,worn);
      float groove=(1.-smoothstep(chip*.62,chip+.0012,gap));
      float shoulder=1.-smoothstep(.006,.03,gap);
      tone*=1.+.1*shoulder*(1.-groove);
      tone=mix(tone,vec3(.052,.048,.043)*(.7+.6*sand),groove*.88);
      height-=.0022*groove*resolve(.012,footprint);
      // Hairline cracks wander between the joints.
      // (two of them, struck across the bays), jagged at the scale of the sand.
      float jag=.085*(noise3(w*6.1)-.5)+.03*(noise3(w*23.)-.5)+.012*(noise3(w*71.)-.5);
      float first=abs(f.y+1.02+.36*(f.x+.4)+.16*sin(f.x*2.3)+jag);
      float second=abs(f.x+3.02-.42*(f.y+2.9)+.1*sin(f.y*3.7)+jag);
      float crack=max((1.-smoothstep(.0004,.0021+footprint*.35,first))*step(-.85,f.x),
                      (1.-smoothstep(.0004,.0019+footprint*.35,second))*step(f.y,-2.1)*step(f.x,-2.35));
      crack*=smoothstep(.22,.42,noise3(w*5.+40.))*resolve(.007,footprint);
      tone*=1.-.6*crack;
      height-=.0009*crack;
      // Limewash dripped along the foot of the walls, and the grey tide of
      // dirt no broom gets out of the corners.
      float wall=min(min(f.x+4.,.6-f.x),min(-.6-f.y,f.y+3.6));
      // Splashes, worn thin: heavy in the middle, broken up by the sand and
      // gone at the edges.
      float drip=smoothstep(.62,.88,.78*noise3(w*47.+13.)+.22*noise3(w*170.))*(1.-smoothstep(.04,.46,wall))*resolve(.012,footprint);
      drip*=.35+.65*smoothstep(.3,.7,sand+.25*(noise3(w*93.)-.5));
      tone=mix(tone,vec3(.4,.388,.35),drip*.5);
      tone*=1.-.44*exp2(-max(0.,wall)*(9.+6.*cloud));
      // Coal dust trodden out of the bin toward the fire door; ash by the can.
      vec2 bin=(f-vec2(-3.02,-1.18))*vec2(1.25,1.), fire=(f-vec2(-2.74,-1.95))*vec2(1.2,.9);
      float black=1.15*exp2(-dot(bin,bin)*2.7)+.75*exp2(-dot(fire,fire)*4.6);
      float speck=.5*mid+.3*noise3(w*63.)+.2*sand;
      black=clamp(black*(.4+1.15*speck),0.,1.);
      float crumbs=smoothstep(.79,.84,noise3(w*128.+6.)+.2*(black-.5))*step(.1,black)*resolve(.007,footprint);
      tone=mix(tone,vec3(.032,.031,.033)*(.8+.5*grit),clamp(.82*black+.9*crumbs,0.,.92));
      vec2 can=f-vec2(-2.4,-.94);
      float ashes=exp2(-dot(can,can)*7.5)*smoothstep(.36,.66,speck+.1);
      tone=mix(tone,vec3(.33,.32,.305)*(.8+.4*sand),.62*ashes);
      // A thin ring of damp round the drain.
      float wet=1.-smoothstep(.12,.21,length(f-vec2(-2.02,-1.62))+.05*(cloud-.5)+.03*(mid-.5));
      tone*=1.-.26*wet;
      rub=mix(rub,.5,wet*.85);
      // Powder blown in under the yard door, thinning out past the drift
      // that lies on the sill into single grains.
      vec2 sill=vec2(max(0.,abs(f.x+1.2)-.3)*1.5,max(0.,-.62-f.y));
      float blown=1.-smoothstep(.13,.4,length(sill)+.11*(noise3(w*9.+21.)-.5)+.05*(noise3(w*37.)-.5));
      float powder=mix(smoothstep(.12,.95,blown),smoothstep(.8-.62*blown,.92-.6*blown,.62*noise3(w*310.+9.)+.38*noise3(w*120.+5.)),resolve(.0045,footprint));
      tone=mix(tone,vec3(.72,.75,.81),min(.94,1.25*blown)*powder);
      rub=mix(rub,.86,blown*powder);
      rough=mix(rub,.95,clamp(black+ashes,0.,1.));
      height*=1.-.5*wet;
      albedo=tone;
    } else {
      // Lime mortar with coarse sand and grit in it, raked back from the
      // stones: pocked where grains have dropped out, grey with cellar dirt.
      float relief=raking(n,footprint,-1.,height);
      float grains=resolve(.004,footprint), sand=mix(.5,noise3(q*210.),resolve(.0048,footprint));
      float dirt=noise3(q*6.+5.);
      albedo*=(.5+.26*dirt+.14*noise3(q*29.)+.2*sand+.12*fine)*mix(vec3(.96,.97,.97),vec3(1.04,1.,.93),dirt);
      albedo*=1.+grains*(.34*(noise3(q*240.+17.)-.5)-.3*smoothstep(.62,.95,noise3(q*190.+31.)));
      albedo*=mix(1.,relief,.9);
      rough=.97;
    }
  }
`;
