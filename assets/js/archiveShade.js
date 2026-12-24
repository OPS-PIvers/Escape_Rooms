// Night Shift's own light: three places with three sets of reflections, and
// one hour of the night in which the sky outside goes from dark to dawn.
//
//   office   z < 3.2      the desk lamp, the sconces, the harbour window
//   passage  z < 10.24    three opal globes, and dawn through the quay screen
//   Stage 4  beyond       lanterns and the watchman's fire under an open sky
//
// The set is baked twice over (art/night_shift/stage.py): what always burns in
// one channel, what changes in the other. On the quay it is the sky that
// changes, so there the lamps ride in the switched channel and the sky's
// light is turned down here until morning.
import * as T from "../vendor/three.module.min.js";
import { asset, loadProbe } from "./archiveModel.js";
import { HINGES } from "./archiveWalk.js";

// The lamps as the shaders see them (metres, Three.js axes).
const LAMPS = `
const vec3 DOOR_LAMP=vec3(0.,3.33,10.91);
const vec3 PIER_LAMP=vec3(3.4,2.97,14.4);
const vec3 FIRE=vec3(2.2,.56,12.62);
// The quay door: its hinge (x, z), and how wide and tall the leaf is.
const vec2 GATE=vec2(${HINGES.gate.x},${HINGES.gate.z});
const vec2 LEAF=vec2(1.194,2.14);
`;

// Value noise that also runs in the small shaders, and a guttering fire.
export const noiseShader = `
float nsHash(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.zyx+31.32);
  return fract((p.x+p.y)*p.z);
}
float nsNoise(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(mix(nsHash(i),nsHash(i+vec3(1,0,0)),f.x),
                 mix(nsHash(i+vec3(0,1,0)),nsHash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(nsHash(i+vec3(0,0,1)),nsHash(i+vec3(1,0,1)),f.x),
                 mix(nsHash(i+vec3(0,1,1)),nsHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float gutter(float t){
  return sin(t*7.3)*.5+sin(t*11.9+1.3)*.32+sin(t*3.1+.4)*.42;
}`;

// The far bank from Stage 4: one picture of the dawn, printed down for night.
// By night only its small warm lamps keep their strength.
export const skyShader = `
#ifndef BANK_ROW
#define BANK_ROW
// The picture's row for a height above the horizon. It stops 45 degrees up,
// so higher rays close in on its top edge and never run past it.
float bankRow(float y){
  float x=asin(clamp(y,-1.,1.))*.8;
  if(x>.30)x=.30+.33*(1.-exp((.30-x)/.33));
  if(x<-.20)x=-.20-.155*(1.-exp((x+.20)/.155));
  return .363+x;
}
// Light comes back before colour does: a blue hour first, and the sunrise
// only toward the end of it.
vec3 waking(vec3 c,vec3 wide,float day){
  float glow=max(0.,wide.r-wide.b);
  vec3 blue=vec3(.62,.76,1.02)*dot(c,vec3(.25,.6,.15))/(1.+3.*glow);
  // The sunrise here is the one the office sees: rose, not orange.
  c=mix(c,vec3(dot(c,vec3(.3,.55,.15)))*vec3(1.30,.90,.93),.42*smoothstep(.02,.30,glow));
  return mix(blue,c,smoothstep(.30,.92,day));
}
// The lamps along the far bank: where each stands in dawn.webp, and how
// strong it is. A new picture needs a new list.
vec3 bankLamp(int i){
  return i==0?vec3(.1343,.4080,.40):i==1?vec3(.1408,.4073,.45):i==2?vec3(.1477,.4066,.40):
    i==3?vec3(.1524,.4060,.30):i==4?vec3(.3295,.4016,1.):i==5?vec3(.3386,.3920,.45):
    i==6?vec3(.3508,.3918,.45):i==7?vec3(.4672,.4023,.75):i==8?vec3(.5772,.4001,.95):
    i==9?vec3(.7105,.3988,1.):i==10?vec3(.8944,.3936,.75):vec3(.9706,.3949,.90);
}
// By night each has a round glow in the rain, and a long column of light on
// the water under it that the ripples break up.
vec3 bankLight(vec2 uv,float ripple){
  float deep=.354-uv.y,glow=0.,column=0.;
  for(int i=0;i<12;i++){
    vec3 l=bankLamp(i);
    vec2 q=(uv-l.xy)*vec2(2021.,720.);
    if(abs(q.x)>110.)continue;
    float r=dot(q,q);
    glow+=l.z*(.50*exp(-r*.036)+.15*exp(-r*.0042)+.045*exp(-r*.0008));
    float wide=4.2+max(deep,0.)*62.;
    column+=l.z*exp(-q.x*q.x/(wide*wide))*4.2/wide;
  }
  // Out of the water the glow stops at the river wall.
  glow*=smoothstep(.335,.375,uv.y);
  column*=smoothstep(0.,.008,deep)*exp(-deep*8.5)*ripple;
  return vec3(1.,.53,.20)*glow+vec3(1.,.58,.24)*column*.62;
}
#endif
vec3 farBank(sampler2D dawn,vec3 r,float day,float soft){
  vec2 uv=vec2(.5-atan(r.x,r.z)/3.51,bankRow(r.y));
  vec3 c=texture2D(dawn,uv,soft).rgb;
  // Overhead the panorama would pinch into streaks, so the same clouds are
  // laid flat there, as a ceiling that runs toward the horizon.
  float up=smoothstep(.30,.56,r.y);
  if(up>0.){
    vec2 q=r.xz/(r.y+.16);
    vec2 roof=abs(fract(vec2(q.x*.13+.27,q.y*.60+.11))*2.-1.);
    c=mix(c,texture2D(dawn,vec2(.04+.55*roof.x,.71+.28*roof.y),soft).rgb,up);
  }
  vec3 wide=texture2D(dawn,uv,5.).rgb;
  if(day>.998)return waking(c,wide,1.);
  float grey=dot(c,vec3(.25,.6,.15)),glow=max(0.,wide.r-wide.b);
  // The sunrise itself is taken out of the picture, not just darkened.
  float level=grey/(1.+6.*glow);
  vec3 night=vec3(.105,.155,.27)*level*(.6+2.2*level);
  // Lamps stand below the roofs, and their reflections clear of the sun's.
  float lamps=smoothstep(.1,.32,c.r-wide.r-.45*glow)*smoothstep(.03,.2,c.r-c.b);
  lamps*=smoothstep(.424,.402,uv.y)*mix(1.-smoothstep(.02,.09,glow),1.,smoothstep(.355,.37,uv.y));
  // In the water the picture has the sunrise among its lamps, so the columns
  // under them are laid in afresh, on the picture's own ripples.
  lamps*=step(.356,uv.y);
  float ripple=clamp(.42+7.*(grey-dot(texture2D(dawn,uv,3.4).rgb,vec3(.25,.6,.15))),.06,1.7);
  night+=vec3(1.,.6,.25)*lamps*1.1+bankLight(uv,ripple);
  return mix(night,waking(c,wide,day),day);
}`;

// The harbour from the office window: two pictures of the basin, one by night
// and one at first light, taken from the same spot to the pixel, so
// the hour turns from one to the other without the ship or a roof moving. The
// far bank stands at eye level from every spot in the room, as anything that
// far off does, and the pictures are flat, 80 degrees wide. Past their edges
// the low sheds run on into the mist.
export const harbourShader = `
// Back and forth between the edge of a picture and w inside it.
float turnedBack(float t,float w){return w-abs(w-mod(t,2.*w));}
// There and back along 0..1, turning at every whole number.
float fold(float p){return abs(fract(p*.5)*2.-1.);}
// The picture carried on past its edge, t beyond it, from the strips at its two
// ends: w.y wide on the left, w.z on the right. Each turns back every w.x, and
// always while the other one shows, so that nothing meets its own reflection.
vec3 carriedOn(sampler2D shot,float t,float y,vec3 w,float soft){
  float p=(t-.05)/w.x;
  return mix(texture2D(shot,vec2(1.-w.z*fold(p+.5),y),soft).rgb,
    texture2D(shot,vec2(w.y*fold(p),y),soft).rgb,.5-.5*cos(6.28319*p));
}
// The sky past the edge: the colours it has at that end of the picture, and
// clouds from the quiet upper left of it, larger, running on without a seam.
vec3 skyOn(sampler2D shot,float t,float y,bool left_){
  float along=fold(t*1.35+.06),slow=fold(t*2.2+.5);
  vec3 tone=texture2D(shot,vec2(left_?.03+.13*slow:.97-.12*slow,y),6.).rgb;
  vec2 q=vec2(left_?.02+.43*along:.45-.43*along,.70+.27*clamp((y-.49)/.51,0.,1.));
  vec3 cloud=texture2D(shot,q,.0).rgb/max(texture2D(shot,q,6.).rgb,vec3(.002));
  return tone*mix(vec3(1.),clamp(cloud,.45,1.9),smoothstep(.50,.60,y));
}
vec3 harbourPicture(sampler2D shot,vec2 uv,vec2 look,float soft,float up,float drift){
  // Each edge of the frame cuts through the gable of a shed. Turned back at
  // the ridge, u past it, the picture finishes the gable and its bit of quay.
  bool left_=uv.x<.5;
  float u=left_?-uv.x:uv.x-.9952,t=max(-uv.x,uv.x-1.);
  vec2 at_=uv;
  if(u>0.)at_.x=left_?min(u,.09):.9952-min(u,.09);
  if(uv.y>1.)at_.y=1.-turnedBack(uv.y-1.,.13);
  if(uv.y<0.)at_.y=turnedBack(-uv.y,.24);
  vec3 c=texture2D(shot,at_,soft).rgb;
  // Beyond them the river runs on into the mist: sky and water from the quiet
  // strips at both ends of the picture, and a far bank that is barely there.
  if(t>-.10){
    bool sky=at_.y>.4295;
    float under_=smoothstep(0.,.02,.492-at_.y);
    vec3 on=sky?skyOn(shot,t,max(at_.y,.500),left_):carriedOn(shot,t,min(at_.y,.4165),vec3(.17,.165,.140),soft);
    if(at_.y>.385&&at_.y<.492){
      vec3 air=sky?on:skyOn(shot,t,.500,left_);
      float line=smoothstep(.4285,.4305,at_.y);
      on=mix(mix(on,air,.62*smoothstep(.385,.4295,at_.y)),air,line);
      vec3 bank=texture2D(shot,vec2(.178+.033*fold(t*5.+.3),at_.y),1.).rgb/
        max(texture2D(shot,vec2(.190,.481),3.).rgb,vec3(.004));
      on*=mix(vec3(1.),min(bank,vec3(1.)),.42*line*smoothstep(.03,.12,t)*(1.-smoothstep(.463,.476,at_.y)));
    }
    if(u>0.){
      float rake=(left_?.4838:.4712)-.68*u;
      float keep=max((1.-smoothstep(.0262,.0269,u))*(1.-smoothstep(rake-.0006,rake+.0008,at_.y)),
        (1.-smoothstep(.0580,.0587,u))*(1.-smoothstep(.4304,.4316,at_.y)));
      vec3 open_=sky?mix(texture2D(shot,vec2(at_.x,max(at_.y,left_?.489:.474)),soft+2.*under_).rgb,on,smoothstep(0.,.07,u)):on;
      c=mix(open_,c,keep);
    }
    c=mix(c,on,smoothstep(-.10,.015,t)*max(smoothstep(.482,.515,at_.y),1.-smoothstep(.408,.4195,at_.y)));
  }
  // Straight up a flat picture would draw out into streaks, so its clouds are
  // laid overhead as a ceiling, clear of the moon and the mastheads.
  if(up>0.){
    vec2 lid=abs(fract(look)*2.-1.);
    c=mix(c,texture2D(shot,vec2(.03+.44*lid.x,.73+.25*lid.y),1.).rgb,up);
  }
  // Two blocks in the picture are thirty years too young for 1936. The one
  // behind the left-hand shed goes: the sky to either side of it is carried
  // across, down to the slope of the roof and the tops of the trees.
  if(at_.x>.112&&at_.x<.184&&at_.y>.450&&at_.y<.500){
    float x=at_.x;
    float roof=x<.1293?.4703-(x-.1180)*.09+.0021*smoothstep(.1262,.1293,x):mix(.4712,.4618,(x-.1293)/.0127);
    float leaves=.4640+.0026*smoothstep(.143,.158,x)+.0034*(nsNoise(vec3(x*620.,2.7,1.))-.5)+.0022*(nsNoise(vec3(x*1700.,7.1,3.))-.5);
    float top=mix(roof,leaves,smoothstep(.1405,.1445,x));
    vec3 clear=mix(texture2D(shot,vec2(.1125,max(at_.y,.4775)),1.5).rgb,
      texture2D(shot,vec2(.1830,max(at_.y,.4745)),1.5).rgb,smoothstep(.114,.182,x));
    c=mix(c,clear,smoothstep(top,top+.0016,at_.y)*(1.-smoothstep(.489,.498,at_.y))*
      smoothstep(.1135,.1165,x)*(1.-smoothstep(.1750,.1815,x)));
  }
  // The other, at the far end of the warehouses, is lost in the mist that lies
  // past it, which stirs a little.
  if(at_.x>.5&&at_.y>.40&&at_.y<.60){
    vec2 q=at_+(nsNoise(vec3(uv*vec2(34.,40.),drift))-.5)*vec2(.016,.008);
    // It thickens along the row, shed by shed, lying deepest on the quay.
    float bank=nsNoise(vec3(uv*vec2(17.,24.),drift*.7+9.));
    float low_=1.-smoothstep(.436,.530,at_.y);
    float veil=.97*max(smoothstep(.722-.045*bank-.030*low_,.768-.012*bank,q.x),
      (.26+.30*low_)*smoothstep(.585,.735,q.x+.03*bank))*(1.-smoothstep(.805,.860,q.x))*
      smoothstep(.424,.442,at_.y)*(1.-smoothstep(.530,.585,q.y+.012*bank));
    if(veil>.001){
      // As pale as the sky straight above, and a little thicker on the water.
      vec3 above=texture2D(shot,vec2(at_.x,.548),3.5).rgb;
      vec3 low=texture2D(shot,vec2(.838,.468),4.5).rgb;
      vec3 mist=mix(mix(above,low,.80),above,smoothstep(.430,.535,at_.y));
      // The lamps along there still burn through it.
      vec3 lit=max(vec3(0.),c-mist*1.6)*smoothstep(.10,.30,c.r-c.b*1.4);
      c=mix(c,mist+lit*.8,veil);
    }
  }
  return c;
}
vec3 harbourView(sampler2D night,sampler2D morning,vec3 d,vec3 eye,vec2 bend,float seconds,float day){
  float ahead=max(-d.z,.03);
  vec2 slant=vec2(d.x/ahead+.05*(eye.x+.26),d.y/ahead);
  // Past the edge of the frame the view turns with the angle, not its
  // tangent, or a glance along the wall would squeeze the sky into stripes.
  float past=max(0.,atan(abs(slant.x))-.6947);
  if(past>0.)slant=vec2(sign(slant.x)*(.8333+past*1.694),slant.y/length(vec2(1.,slant.x))*mix(1.3017,1.,min(1.,past*2.)));
  // From the door the gap between the curtains frames the steamer.
  vec2 uv=vec2(.445+slant.x*.60,.434+slant.y*.90)+bend;
  float side=max(-uv.x,uv.x-1.);
  float soft=clamp(side*3.,0.,2.)+clamp(-uv.y*3.,0.,2.);
  float up=smoothstep(.42,.56,d.y);
  vec2 look=d.xz/(max(d.y,.05)+.16)*vec2(.20,.45)+vec2(.31,.36);
  // The water moves: the picture's own ripples sway, more the nearer they
  // lie, and the wind comes over them in cats' paws.
  float deep=max(.422-uv.y,0.);
  float gust=.35+1.3*nsNoise(vec3(uv.x*7.-seconds*.05,uv.y*26.,seconds*.11));
  float wave=.57*sin(uv.y*692./(1.+deep*5.)+uv.x*31.+seconds*2.6)+
             .39*sin(uv.y*435./(1.+deep*5.)+sin(uv.x*134.)+seconds*1.9);
  vec2 lap=vec2(wave*.0011,wave*.0007)*gust*smoothstep(0.,.05,deep)*(1.+5.*deep);
  // Below the frame the water is the picture turned over: shake it up so that
  // nothing meets its own mirror image.
  float under=max(0.,.03-uv.y);
  lap.x+=min(under*.5,.011)*(sin(uv.y*307.+seconds*.9)+.8*sin(uv.y*523.+uv.x*23.))-under*.55;
  float glitter=1.+.20*wave*gust*smoothstep(.004,.06,deep);
  float far=smoothstep(.08,.70,side)*smoothstep(.02,.34,uv.y)*(1.-smoothstep(.60,.90,uv.y));
  float foot=smoothstep(0.,.45,-uv.y);
  vec3 dark=harbourPicture(night,uv+lap,look,soft,up,seconds*.06)*glitter;
  dark=mix(dark,vec3(.0165,.0215,.0290),far*.75);
  dark=mix(dark,vec3(.0040,.0065,.0105),foot*.8);
  if(day<.002)return dark;
  vec3 c=harbourPicture(morning,uv+lap,look,soft,up,seconds*.06)*(1.+.5*(glitter-1.));
  c=mix(c,vec3(.245,.262,.315),far*.75);
  c=mix(c,vec3(.060,.080,.108),foot*.6);
  // Light comes back before colour does: a blue hour first, and the pink only
  // toward the end of it. The lamps stay warm throughout.
  float glow=max(0.,c.r-c.b*1.04);
  vec3 blue=mix(vec3(.72,.90,1.20)*dot(c,vec3(.25,.6,.15))/(1.+1.5*glow),c,smoothstep(.05,.25,c.r-c.b*1.6));
  return mix(dark,mix(blue,c,smoothstep(.30,.92,day)),day);
}
// The film curve run backward: what to hand to the tone step (archiveModel.js)
// for a photograph to come out of it looking as it did going in.
vec3 unfilm(vec3 y){
  y=clamp(y,0.,.96);
  vec3 a=2.51-2.43*y,b=.03-.59*y;
  return (sqrt(b*b+.56*a*y)-b)/(2.*a)/.79;
}`;

const power = `
uniform float day;
uniform float gate;
uniform sampler2D morning;
uniform sampler2D brickwork;
uniform sampler2D planking;
uniform sampler2D portrait;
#ifdef FAST_PREVIEW
uniform float seconds;
uniform sampler2D dawn;
varying vec3 axis;
#endif
#define THREAD .0015
${LAMPS}${noiseShader}${harbourShader}
bool quayside(){return at.z>10.24;}
bool passage(){return at.z>3.2&&at.z<10.24;}
// How much of the quay door a line from o along d runs into: x, with soft
// edges that widen with the distance, and y, how far along the line that is.
vec2 leaf(vec3 o,vec3 d,float spread){
  vec2 along=vec2(-cos(gate),sin(gate)),w=GATE-o.xz;
  float turn=d.x*along.y-d.z*along.x;
  if(abs(turn)<1e-4)return vec2(0.);
  float t=(w.x*along.y-w.y*along.x)/turn,s=(w.x*d.z-w.y*d.x)/turn,y=o.y+d.y*t;
  if(t<=0.)return vec2(0.);
  float soft=.012+spread*t;
  return vec2(smoothstep(-soft,soft,s)*smoothstep(LEAF.x+soft,LEAF.x-soft,s)*
    smoothstep(LEAF.y+soft,LEAF.y-soft,y)*smoothstep(.2,.9,gate),t);
}
// What a lamp at p gives a level board here.
float falls(vec3 p){
  vec3 to=p-at;
  float d2=dot(to,to);
  return max(to.y,0.)/(d2*sqrt(d2)+.05);
}
// The open door stands a finger's breadth off the deck, and hides half the sky
// from the boards beside it: what is left of the light along its foot.
float underDoor(){
  if(gate<.2||at.y>.03||at.z<10.14)return 1.;
  vec2 along=vec2(-cos(gate),sin(gate)),q=at.xz-GATE-.05*vec2(-along.y,along.x);
  float off=max(length(q-along*clamp(dot(q,along),0.,LEAF.x))-.025,0.);
  return 1.-(.52*exp(-22.*off)+.32*exp(-5.*off))*smoothstep(.2,.9,gate);
}
float lampHere(){
  if(at.z>10.14){
    vec2 q=at.xz-FIRE.xz;
    float burns=1.+.16*gutter(seconds)*exp(-.42*dot(q,q));
    // The bake has the quay door shut. Open, it keeps the light of the lamp
    // over it off the deck behind.
    if(gate>.2){
      vec3 to=DOOR_LAMP-at;
      vec2 met=leaf(at,to,0.);
      if(met.x>0.&&met.y<1.&&met.y*length(to)>.10){
        float most=falls(DOOR_LAMP);
        most/=most+falls(PIER_LAMP)+falls(PIER_LAMP*vec3(-1.,1.,1.))+.8*falls(FIRE)+.012;
        burns*=1.-.90*most*leaf(at,to,.10/max(.12,1.-met.y)).x;
      }
    }
    return burns*underDoor();
  }
  return at.z>3.2?day:lamp;
}
// Sky light: moon and cloud until morning. The rest of the set stands as baked.
vec3 standingLight(){
  return quayside()?mix(vec3(.10,.15,.25),vec3(1.04,.97,.98),day)*underDoor():vec3(1.);
}
vec3 glowTint(){
  return at.z>10.14?vec3(1.,.64,.31):at.z>3.2?vec3(1.,.70,.45):lampTint;
}
#define STANDING standingLight()
#define STANDING_FAST standingLight()
#define lampTint glowTint()
`;

// Material families of this set's own (archiveModel.js grainOf). Every timber
// shares one photograph of figured walnut. Plain woods keep only part of its
// figure: the fraction over 1 is half of what they lose.
// Finishes that show a photograph of their own (art/night_shift/pictured.py).
const PICTURED = ["Pictured brick", "Pictured plank", "Argosy portrait"];
function grain([name, , , , kind]) {
  // Rope, by the way it runs (see the strands in `detail`).
  const own = PICTURED.findIndex((word) => name.startsWith(word));
  if (own >= 0) return 20 + own;
  if (/^Rope hawser/.test(name)) return /turns/.test(name) ? 4.4 : /hanging/.test(name) ? 4.3 : 4.2;
  if (kind !== 1) return undefined;
  if (/^(Crate pine|Barrel oak)/.test(name)) return 1.31;
  if (/^(Deck board|Tarred pile)/.test(name)) return 1.24;
  if (/^(Fumed oak|Oak panelling)/.test(name)) return 1.14;
  return undefined;
}
const plain = `
  if(paint.a>.5&&paint.a<1.5&&surfaceKind>1.05)
    albedo=mix(paint.rgb*vec3(.101,.032,.013),albedo,1.-2.*(surfaceKind-1.));
`;

const albedo = `
  // Brick, planks and the portrait each show a photograph. The first two are
  // toned by the finish's colour over the photograph's average.
  if(surfaceKind>19.5){
    if(surfaceKind<20.5)albedo*=texture2D(brickwork,coords.xy).rgb/vec3(.1617,.1044,.0625);
    else if(surfaceKind<21.5)albedo*=texture2D(planking,vec2(coords.x,coords.y*2.)).rgb/vec3(.1446,.1212,.0983);
    else albedo=texture2D(portrait,coords.xy).rgb;
  }
#ifdef FAST_PREVIEW
  // Metal is mostly reflection, which the moving preview leaves out.
  albedo*=1.-.55*coat.y;
#endif
#if defined(FAST_PREVIEW)||defined(LOW_POWER)
${plain}
#endif
#ifndef FAST_PREVIEW
  // Air and dust scatter a little light into the darkest corners.
  if(at.z<10.2)light+=vec3(.013,.0105,.0085);
  // The office walls are one paint, but by night the sconces light it warm and
  // the far corners get only blue from the window. An eye makes one colour of
  // that, so the walls keep the brightness and lose most of the blue.
  float wall=at.z<3.3?max(smoothstep(2.75,2.98,abs(at.x)),smoothstep(2.75,2.98,at.z)):0.;
  // What the lit half of a wall sends back keeps its corners from going black.
  light+=vec3(.052,.041,.028)*wall*smoothstep(.8,1.2,at.y);
  if(at.z<3.3){
    vec3 cosy=vec3(1.27,.98,.60)*dot(light,vec3(.3,.55,.15));
    light=mix(light,mix(cosy,vec3(1.08,.99,.86)*dot(light,vec3(.3,.55,.15)),day),wall*.88*smoothstep(-.25,.45,(light.b-light.r*.55)/(light.g+.001)));
    // Green velvet by a blue window would turn teal along its edge.
    if(surfaceKind>4.5&&surfaceKind<5.5&&at.z<-2.6)light=mix(light,cosy,.62*(1.-day));
  }
  // The head of the window and the curtains' heading face nothing but the lit
  // ceiling behind you.
  if(at.z<-2.80&&at.y>2.1&&at.y<3.1)light+=vec3(.074,.058,.042)*smoothstep(2.1,2.8,at.y);
  // Morning at the office window: a tall pane of low, rosy light, softened
  // where the desk and chair stand in its way.
  if(day>.001&&at.z<3.1){
    // Where the lamps leave the floor black, under the desk and round the feet
    // of things, the morning hardly reaches either.
    float shade_=1.;
    if(at.y<.05&&n.y>.5)shade_=mix(.05,1.,smoothstep(.03,.42,dot(light,vec3(.3,.55,.15))));
    vec3 before=light;
    // The night's blue on the frames and the desk turns to morning grey.
    light+=day*max(0.,light.b-light.r)*vec3(1.05,.66,.34);
    vec3 to=vec3(clamp(at.x,-.9,.9),max(1.35,min(2.7,at.y+.4)),-3.0)-at;
    float reach=dot(to,to);
    to/=sqrt(reach);
    float open=max(0.,-to.z)*max(0.,dot(n,to)*.86+.14);
    // The desk and the chair stand between the window and the rug.
    float over=(at.z+.35)/max(.05,-to.z);
    float clear=1.;
    if(at.z>-.35)
      clear=mix(1.,smoothstep(.50,1.15,at.y+to.y*over),1.-smoothstep(.75,1.25,abs(at.x+to.x*over)));
    // Eyes grow used to the dark of the room: the boards show the morning
    // more than the meter would.
    float boards=1.+2.6*smoothstep(.5,.95,n.y)*(1.-smoothstep(.05,.9,at.y));
    light+=vec3(.93,.87,.87)*(day*day*2.25*clear*boards*open/(1.05+reach*.46));
    light+=day*vec3(.036,.038,.043);
    light=mix(before,light,shade_);
    // The frame itself: its sides and the sill look straight at the sky.
    if(at.z<-2.93&&abs(at.x)<1.47&&at.y>.9)
      light+=day*vec3(.62,.64,.72)*(.10+.62*max(abs(n.x),max(n.y,-n.y*.5)));
  }
  // Morning on the threshold: the door posts and the end of the floor look
  // straight out at it.
  if(day>.001&&at.z>9.2&&at.z<10.4)
    light+=day*vec3(.36,.33,.35)*pow(smoothstep(9.2,10.3,at.z),1.6)*(.18+.82*max(abs(n.x),max(n.y,0.)));
  // Each signal lights its own post, the boards round it and the launch.
  // The lens shines outward, so its iron foot stands in its own shade.
  if(at.z>10.24){
    for(int i=0;i<4;i++){
      vec3 to=vec3(i==0?2.456:i==1?.866:i==2?-.866:-2.456,1.292,14.728)-at;
      float d2=dot(to,to);
      to/=sqrt(d2);
      float beam=.10+.90*sqrt(1.-to.y*to.y);
      light+=lanterns[i]*(3.4*beam*max(0.,dot(n,to)*.88+.12)*smoothstep(.02,.08,d2)/(.30+d2));
    }
  }
#endif
  // It has rained all night on the quay. Whatever faces the sky is dark with
  // it, and the boards hold a skin of water: thin over the grain, deeper where
  // a board has worn hollow, and gone down the gap between one and the next.
  float film=0.,pool=0.;
  if(at.z>10.26&&(surfaceKind<8.5||surfaceKind>9.5)&&(paint.a<2.5)){
    film=smoothstep(.45,.92,normalize(axis).y);
    // The awning keeps the launch dry under it.
    if(at.z>15.55&&at.y<.40)film*=.35;
    if(at.y<.03&&at.y>-.064&&at.z<15.2){
      float row=floor((at.z-10.1705)/.183);
      float worn=.66*nsNoise(vec3(at.x*1.15+row*7.3,row*3.1+at.z*1.4,3.))+
        .34*nsNoise(vec3(at.x*3.9-row*2.7,at.z*9.,7.));
      pool=smoothstep(.43,.66,worn);
    }
    bool boards=at.y<.03&&at.y>-.064&&at.z<15.2;
    // The gaps between them hold forty years of tar and wet dirt.
    if(boards&&surfaceKind<21.5&&surfaceKind>20.5)
      albedo=mix(albedo,dot(albedo,vec3(.3,.55,.15))*vec3(.24,.20,.17),1.-smoothstep(.25,.62,normalize(axis).y));
    vec2 pan=abs(at.xz-FIRE.xz);
    if(boards&&max(pan.x,pan.y)<.374){
      // The iron tray under the fire: ash baked dry beneath the grate, and
      // rusty scale with rain standing in the dips toward the rim.
      boards=false;
      float out_=length(at.xz-FIRE.xz)+.10*(nsNoise(vec3(at.xz*9.,2.))-.5);
      float scale=nsNoise(vec3(at.xz*31.,5.))*.6+nsNoise(vec3(at.xz*88.,1.))*.4;
      pool=smoothstep(.50,.62,nsNoise(vec3(at.xz*7.,8.))*.75+.25*scale)*smoothstep(.20,.33,out_);
      film*=smoothstep(.17,.31,out_);
      float grit=nsNoise(vec3(at.xz*240.,4.))-.5;
      vec3 crust=mix(vec3(.017,.013,.011),vec3(.062,.026,.011),smoothstep(.42,.70,scale+.22*grit));
      // Sheet iron flakes in rings and islands, each with a lifted dark edge.
      float flake=abs(nsNoise(vec3(at.xz*23.,6.))-.5);
      crust*=1.-.55*(1.-smoothstep(.0,.035,flake));
      float ash_=(1.-smoothstep(.10,.27,out_))*smoothstep(.20,.62,scale+.14);
      albedo=mix(mix(albedo*.8,crust,.62),vec3(.130,.120,.110)*(.45+.8*scale+.55*grit),ash_*.80);
      #ifndef FAST_PREVIEW
      metal*=.12;
      rough=mix(.80,.94,ash_);
      #endif
    }
    albedo*=mix(vec3(1.),boards?vec3(.37,.345,.33):vec3(.56,.53,.51),film)*mix(1.,.80,pool);
    #ifndef FAST_PREVIEW
    // The water does the shining (see soaked below), so the wood under it
    // must not shine as well.
    rough=mix(rough,.72,film*step(metal,.5));
    gloss=1.-rough;
    #endif
  }
`;

const detail = `${plain}
  if(family==4&&surfaceKind>4.1){
    // Three strands laid up into a rope: along the deck, hanging from the
    // bell, or in turns round a mooring pile.
    float along=local.x,round=atan(n.y,n.z);
    if(surfaceKind>4.35){
      vec2 q=local.xz-vec2(sign(local.x)*3.45,15.47);
      along=atan(q.x,q.y)*.168;
      round=atan(n.y,dot(n.xz,normalize(q)));
    }else if(surfaceKind>4.25){along=local.y;round=atan(n.x,n.z);}
    float turn=3.*round+along*(surfaceKind>4.25&&surfaceKind<4.35?300.:190.);
    float strand=abs(cos(turn*.5)),fine_=resolve(.012,footprint);
    float yarn=.5+.5*sin(turn*5.5-along*900.);
    albedo*=mix(.70,(.34+.72*smoothstep(.0,.55,strand))*(1.-.16*yarn*resolve(.003,footprint)),fine_);
    height=(.0034*strand+.0002*yarn*resolve(.003,footprint))*fine_;
    rough=.86;
  }
  if(family==1&&at.z>3.2){
    // The doors and the joinery out here are met at arm's length, closer than
    // the swatch was cut for: straight fibres a millimetre or two apart.
    vec2 f=coords.xy*vec2(50.,900.),fw=fwidth(f);
    float px=max(fw.x,fw.y),near=1.-smoothstep(.25,.70,px),close=1.-smoothstep(.10,.28,px);
    if(near>0.){
      float wave=f.y+1.3*noise3(vec3(f.x*.6,f.y*.03,2.));
      float line=noise3(vec3(f.x*.45,wave,6.))-.5,hair=noise3(vec3(f.x*1.3,wave*2.7,1.))-.5;
      line=near*line+close*.8*hair;
      albedo*=max(.4,1.+.95*line);
      rough-=.10*line;
    }
  }
  // Old hide is dressed, not lacquered.
  if(family==2)rough=max(rough,.53);
  // Oxblood stays oxblood, however pink the morning.
  if(family==2&&at.z<0.)albedo*=1.-.34*day;
  if(family==5&&at.z>3.4&&at.z<10.&&at.y<.03){
    // Haircord: fine cords the length of the runner, and a paler, flatter
    // path down the middle where fifty years of clerks have walked.
    float cords=resolve(.0026,footprint),wide=resolve(.012,footprint);
    float cord=abs(sin(at.x*900.)),knot=nsNoise(vec3(floor(at.x*286.5)*3.7,at.z*170.,2.));
    albedo*=1.+cords*(.62*cord*(.7+.6*knot)-.42);
    albedo*=1.+wide*.30*(nsNoise(vec3(at.x*210.,at.z*46.,9.))-.5);
    float worn=exp(-at.x*at.x*9.)*(.55+.9*nsNoise(vec3(at.x*2.6,at.z*1.1,4.)));
    albedo*=mix(vec3(.86,.84,.84),vec3(1.22,1.26,1.24),clamp(worn,0.,1.));
    height+=.0007*cord*cords;
  }
  if((family==7||family==20)&&at.z>10.24&&at.y>.38){
    // Streaks where a century of rain has carried the soot down the wall.
    vec2 face=vec2(abs(n.x)>.5?at.z:at.x,at.y);
    float run=nsNoise(vec3(face.x*5.3,face.y*.55,6.))*.6+nsNoise(vec3(face.x*17.,face.y*1.3,1.))*.4;
    albedo*=mix(1.06,.79,smoothstep(.42,.78,run));
    if(family==7){
      // Mortar and stone are sand, down to the grain.
      float clump=noise3(vec3(face*210.,2.))*resolve(.0048,footprint),grit=noise3(vec3(face*760.,5.))*resolve(.0013,footprint);
      albedo*=(.80+.40*noise3(vec3(face*34.,at.x-at.z)))*(1.+.62*(clump-.5*resolve(.0048,footprint))+.55*(grit-.5*resolve(.0013,footprint)));
      height+=.0005*clump+.00016*grit;
    }
  }
  if(family>19&&family<23){
    // The photographs' own pits, grain and brushwork, as relief: how much
    // darker each spot is than what lies round it.
    float fine_=resolve(family==22?.002:.004,footprint);
    if(fine_>0.){
      vec3 dot_=vec3(.3,.55,.15);
      vec2 q=vec2(coords.x,coords.y*2.);
      float pit=family==20?dot(texture2D(brickwork,coords.xy).rgb-texture2D(brickwork,coords.xy,3.).rgb,dot_)/.11:
        family==21?dot(texture2D(planking,q).rgb-texture2D(planking,q,3.).rgb,dot_)/.12:
        dot(texture2D(portrait,coords.xy).rgb-texture2D(portrait,coords.xy,2.).rgb,dot_)/.35;
      height+=clamp(pit,-1.,1.)*fine_*(family==20?.00085:family==21?.00050:.00016);
      rough=clamp(rough-(family==22?0.:.10*pit*fine_),.2,.97);
    }
  }
  // The end of a brick looks across a narrow joint at the next one, and never
  // sees a lamp to shine by.
  if(family==20&&abs(axis.y)<.6*length(axis)&&max(abs(axis.x),abs(axis.z))<.96*length(axis))rough=max(rough,.9);
  // The panelling round the walls has had fifty years of dusters and no polish.
  if(family==1&&at.z<3.2&&at.y<.98&&abs(n.y)<.6&&max(abs(at.x),abs(at.z))>3.)rough=max(rough,.52);
`;

const lighting = `
uniform samplerCube hallReflection;
uniform samplerCube quayReflection;
${skyShader}
// Where a reflected ray meets the walls of the space it is in, seen from
// the spot the six pictures were taken. Without this a lamp's reflection
// slides about the floor instead of lying under the lamp.
vec3 boxed(vec3 r,vec3 lo,vec3 hi,vec3 eye){
  vec3 p=clamp(at,lo+.01,hi-.01);
  vec3 k=max((hi-p)/r,(lo-p)/r);
  return normalize(p+r*min(min(k.x,k.y),k.z)-eye);
}
vec4 probe(samplerCube map,vec3 d,float rough){
  #ifdef LOW_POWER
  return textureCube(map,vec3(-d.x,d.y,d.z));
  #else
  // Pick the blur outright: seen from close by, a bias alone would leave a
  // rough board mirroring the lamps as sharply as glass.
  vec3 dx=dFdx(d),dy=dFdy(d);
  float fine=7.+.5*log2(max(1e-9,max(dot(dx,dx),dot(dy,dy))));
  return textureLod(map,vec3(-d.x,d.y,d.z),max(fine,.3+5.7*rough));
  #endif
}
// Brings the printed-down lamps in the pictures back above white.
vec3 opened(vec3 c){return c*1.7+c*c*c*vec3(3.6,2.7,1.7);}
// Rings where drops land, as a tilt of the water's surface.
vec2 plops(vec2 p,float px){
  vec2 tilt=vec2(0.);
  for(int k=0;k<2;k++){
    float size=k==0?7.:11.,beat=seconds*(k==0?1.3:1.7);
    vec2 q=p*size+float(k)*3.7,cell=floor(q);
    float when=nsHash(vec3(cell,float(k)+2.)),turn=floor(beat+when),life=fract(beat+when);
    vec2 spot=.25+.5*vec2(nsHash(vec3(cell,turn+.3)),nsHash(vec3(cell.yx,turn+5.1)));
    vec2 away=fract(q)-spot;
    float l=length(away)+1e-4,front=l-life*.42;
    tilt+=away/l*sin(front*70.)*exp(-front*front*330.)*(1.-life)*(1.-life);
  }
  return tilt*(1.-smoothstep(.006,.02,px));
}
// What stands on the deck, seen in the water that lies on it. Each upright is
// a post with a lamp at its head, smeared toward the eye by the roughness.
vec3 upright(vec3 o,vec3 d,vec2 foot,vec2 post,vec3 head,vec3 glow,vec3 c,float rough){
  vec2 q=foot-o.xz;
  float len=length(d.xz)+1e-4,t=dot(q,d.xz)/(len*len);
  if(t<=0.)return c;
  float miss=abs(q.x*d.z-q.y*d.x)/len,y=o.y+d.y*t,far=t*len;
  float soft=.012+far*rough*.34,tall=.02+far*rough*1.7;
  float wide=post.x+soft;
  float dark=(1.-smoothstep(post.x-soft*.6,wide,miss))*(1.-smoothstep(post.y-tall,post.y+tall,y));
  c=mix(c,vec3(.006,.008,.009)+.004*glow,dark*.9*min(1.,post.x/soft*1.5));
  // The lamp's light is spread over the streak, not added to.
  float across=exp(-miss*miss/((head.x+soft)*(head.x+soft)));
  float up=y-clamp(y,head.y,head.z);
  // Long tails: wet boards drag a lamp right out to the foot of its post.
  float along=pow(1.+up*up/(tall*tall+.0004),-1.3);
  float thin=head.x/(head.x+soft)*(head.z-head.y+.08)/(head.z-head.y+.08+tall);
  return c+glow*across*along*thin;
}
// The fire's basket as a soft pillar of light, for water lying close beside
// it: how near the ray passes to the axis, wherever along the ray that is.
float basket(vec3 o,vec3 d,float rough){
  vec3 w=o-vec3(FIRE.x,.30,FIRE.z);
  float b=d.y,t=max(0.,(b*w.y-dot(d,w))/max(1e-3,1.-b*b));
  float up=clamp(w.y+t*b,0.,.38);
  t=max(0.,dot(d,vec3(0.,up,0.)-w));
  float gap=max(0.,length(w+d*t-vec3(0.,up,0.))-.12),soft=.05+t*rough*.9;
  return .12/(.12+soft)/(1.+gap*gap/(soft*soft));
}
vec3 soaked(vec3 v,vec3 n,float pool,bool boards){
  float px=length(fwidth(at.xz))*.7;
  float rain=1.-smoothstep(.02,.45,day);
  vec3 m=n;
  float rough=.34;
  if(boards){
    // Each board is cupped a little and lies at a slant of its own, so a
    // streak of light breaks from one to the next.
    float row=(at.z-10.1705)/.183,k=floor(row);
    vec2 lean=vec2(nsHash(vec3(k,floor(at.x*.37+k*.61),4.))-.5,nsHash(vec3(k,2.,8.))-.5)*vec2(.018,.05);
    lean.y+=(fract(row)-.5)*.05*(1.-pool);
    float grain=nsNoise(vec3(at.x*9.,at.z*150.,1.))-.5,skin=nsNoise(vec3(at.x*21.,at.z*47.,5.+seconds*.2))-.5;
    lean+=vec2(skin*.03,grain*.11*(1.-smoothstep(.002,.006,px)))*(1.-pool);
    lean+=vec2(nsNoise(vec3(at.xz*17.,seconds*.9))-.5,nsNoise(vec3(at.zx*19.,seconds*.8+4.))-.5)*.018*pool;
    lean+=plops(at.xz,px)*mix(.035,.11,pool)*rain;
    m=normalize(vec3(lean.x,1.,lean.y));
    rough=mix(.30,.18,pool);
  }
  vec2 pan=abs(at.xz-FIRE.xz);
  bool tray=at.y<.03&&at.y>0.&&max(pan.x,pan.y)<.374;
  if(tray){
    // Beaten sheet, buckled by the heat, with a skin of rough scale.
    vec2 lean=vec2(nsNoise(vec3(at.xz*6.,1.))-.5,nsNoise(vec3(at.xz*6.,7.))-.5)*.10;
    lean+=(vec2(nsNoise(vec3(at.xz*58.,3.))-.5,nsNoise(vec3(at.xz*58.,9.))-.5)*.34*(1.-.85*pool))*(1.-smoothstep(.004,.012,px));
    lean+=plops(at.xz,px)*.10*pool*rain;
    m=normalize(vec3(lean.x,1.,lean.y));
    rough=mix(.42,.12,pool);
  }
  vec3 r=reflect(-v,m);
  r.y=abs(r.y)+.002;
  r=normalize(r);
  float fresnel=.035+.965*pow(1.-clamp(dot(v,m),0.,1.),4.2);
  vec3 way=boxed(r,vec3(-3.93,-.02,10.32),vec3(3.93,60.,70.),vec3(0.,1.475,12.5));
  vec4 near=probe(quayReflection,way,max(rough,.42));
  // The pictures' lamps are burnt out to white: give the light its amber back.
  // The fire in them is laid flat on the brickwork behind it, where a second,
  // false one would glow in the boards. The real one is drawn below.
  vec3 shown=opened(near.rgb)*(1.-.94*smoothstep(.88,.97,dot(way,normalize(FIRE-vec3(0.,1.475,12.5)))));
  shown*=mix(vec3(1.),vec3(1.12,.74,.42),smoothstep(.10,.9,min(shown.g,shown.b)*1.6));
  vec3 c=shown*.55+(1.-near.a)*farBank(dawn,r,day,1.+5.*rough)*mix(2.6,1.,day);
  if(tray)return (c+vec3(1.,.40,.10)*(15.+2.*gutter(seconds))*basket(at,r,rough))*fresnel*mix(.30,1.,pool);
  if(!boards)return c*fresnel*mix(1.,.7,day);
  vec3 warm=vec3(1.,.60,.27)*(1.-.72*day);
  for(int i=0;i<2;i++)
    c=upright(at,r,vec2(i==0?3.4:-3.4,14.4),vec2(.075,2.55),vec3(.15,2.78,3.12),warm*190.,c,rough);
  for(int i=0;i<4;i++)
    c=upright(at,r,vec2(i==0?2.456:i==1?.866:i==2?-.866:-2.456,14.728),vec2(.075,1.05),vec3(.14,1.13,1.45),lanterns[i]*85.,c,rough);
  c=upright(at,r,vec2(0.,14.90),vec2(.06,1.2),vec3(.05,1.,1.),vec3(0.),c,rough);
  c=upright(at,r,FIRE.xz,vec2(.20,.26),vec3(.16,.34,.70),vec3(1.,.40,.10)*(16.+2.*gutter(seconds)),c,rough);
  c=upright(at,r,DOOR_LAMP.xz,vec2(.001,.0),vec3(.12,3.22,3.36),warm*80.,c,rough);
  // The open quay door stands in it too, dark against the lit glass.
  if(gate>.2){
    vec2 met=leaf(at,r,.02+rough*.30);
    c=mix(c,vec3(.040,.013,.006)+.10*c,met.x*.92);
    // Edge on, it is still two inches thick.
    vec2 tip=GATE+LEAF.x*vec2(-cos(gate),sin(gate));
    c=mix(c,upright(at,r,tip,vec2(.052,LEAF.y),vec3(.05,1.,1.),vec3(0.),c,rough),smoothstep(.2,.9,gate));
  }
  // From far off a pixel takes in many boards, each throwing the lamps its own
  // way, so the streaks thin out into a dull sheen.
  c=mix(c,c*.72/(1.+7.*max(c.r,max(c.g,c.b))),smoothstep(.016,.060,px));
  return c*fresnel*mix(1.,underDoor(),.8);
}
vec3 roomLights(vec3 v,vec3 n,vec3 r,float rough,float shine,vec3 light){
  float gloss=1.-rough;
  r+=vec3(1e-4);
  vec3 s;
  if(at.z>10.24){
    // Round brass bends the world too far to correct for where it stands.
    vec3 d=normalize(mix(boxed(r,vec3(-3.93,-.02,10.32),vec3(3.93,60.,70.),vec3(0.,1.475,12.5)),r,bare));
    // A painted board flat on the wall is too dull to show one lamp apart.
    float painted=smoothstep(.97,.995,max(abs(n.x),abs(n.z)))*(1.-bare);
    // Nor does the door's old varnish, at whatever angle it stands.
    if(paint.a>.5&&paint.a<1.5)painted=max(painted,.85*(1.-smoothstep(.2,.5,abs(n.y))));
    vec4 seen=probe(quayReflection,d,max(rough,.24+.56*painted));
    vec3 sky=farBank(dawn,r,day,1.2+4.*rough);
    s=opened(seen.rgb)+seen.a*day*vec3(.10,.085,.08);
    s+=(1.-seen.a)*sky*.94+vec3(.010,.013,.02)*(1.+3.*day);
    vec3 warm=vec3(1.,.60,.27);
    float glint=0.;
    for(int i=0;i<2;i++)
      glint+=30.*spec(v,n,vec3(i==0?3.4:-3.4,2.97,14.4),shine*.7);
    glint+=26.*spec(v,n,DOOR_LAMP,shine*.7);
    float dull=1.-.85*painted;
    s+=warm*glint;
    s+=vec3(1.,.38,.10)*(9.+1.5*gutter(seconds))*dull*spec(v,n,FIRE,shine*.45);
    for(int i=0;i<4;i++)
      s+=lanterns[i]*22.*dull*spec(v,n,vec3(i==0?2.456:i==1?.866:i==2?-.866:-2.456,1.292,14.728),shine*.5);
    return s*(.55+.45*min(light,vec3(1.4)));
  }
  if(at.z>3.2){
    vec3 d=boxed(r,vec3(-1.4,0.,3.36),vec3(1.4,2.94,10.08),vec3(0.,1.475,6.75));
    // A flat board on the wall would mirror the picture's own edges.
    float board=smoothstep(.97,.995,abs(n.x));
    // So does the edge of the quay door, folded back into its doorway.
    if(at.z>10.08&&paint.a>.5&&paint.a<1.5)board=1.;
    s=.008+opened(probe(hallReflection,d,max(rough,.80*board)).rgb)*(1.-.55*board);
    for(int i=0;i<3;i++)
      s+=vec3(1.,.76,.43)*3.4*(at.z>10.08?1.-.8*board:1.)*spec(v,n,vec3(0.,2.435,i==0?4.64:i==1?6.87:9.),shine*.8);
    s+=vec3(1.,.66,.46)*day*2.6*spec(v,n,vec3(clamp(at.x,-.6,.6),2.4,10.1),shine*.3);
    return s*(.46+.54*min(light,vec3(1.6)));
  }
  vec3 d=boxed(r,vec3(-3.2,0.,-3.2),vec3(3.2,3.45,3.2),vec3(0.,1.475,0.));
  s=.012+opened(probe(roomReflection,d,rough).rgb);
  // The dado is waxed, not varnished: no lamp or window shows in it whole.
  float dado=(1.-smoothstep(.95,1.02,at.y))*smoothstep(2.93,3.02,max(abs(at.x),abs(at.z)))*(1.-smoothstep(.4,.8,abs(n.y)));
  s*=1.-.62*dado;
  // The window is a dim thing by night, whatever polish it lands on.
  // Down among the furniture nothing sees the pane itself, only what comes off
  // the boards.
  float low=1.-smoothstep(.45,1.15,at.y);
  s*=mix(vec3(1.),mix(vec3(.62,.58,.50),vec3(.44,.33,.24),low),smoothstep(0.,.10,s.b-s.r));
  // The six pictures were taken by night: warm the window in them at dawn.
  s+=day*max(0.,s.b-s.r)*vec3(2.6,1.3,.5);
  s*=.50+.50*min(light,vec3(1.6));
  s+=vec3(1.,.78,.4)*(4.6*spec(v,n,vec3(0.,2.61,0.),shine)+
    1.15*spec(v,n,vec3(sign(at.x)*2.68,2.29,sign(at.z)*1.3),shine*.8)+
    1.6*lamp*spec(v,n,vec3(.671,1.105,-.866),shine));
  vec3 pane=mix(vec3(.38,.55,.82)*.7,vec3(1.,.84,.78)*3.2,day)*mix(smoothstep(.40,1.2,at.y),smoothstep(-.1,.9,at.y),day);
  s+=pane*(1.-.7*dado)*spec(v,n,vec3(clamp(at.x,-.8,.8),2.1,-2.975),shine*.42);
  return s;
}
`;

const finish = `
#ifndef FAST_PREVIEW
if(film>.01)
  c+=soaked(v,n,pool,at.y<.03&&at.y>-.064&&at.z<15.2&&max(abs(at.x-FIRE.x),abs(at.z-FIRE.z))>.374)*film;
#endif
// How near a sight line through ribbed glass passes to a lamp behind it.
#define BEHIND(p,w) exp(-dot((cameraPosition+ray*((p).z-cameraPosition.z)-(p)).xy*(w),(cameraPosition+ray*((p).z-cameraPosition.z)-(p)).xy*(w)))
{
  float part=paint.a;
  #ifdef FAST_PREVIEW
  float facing=.8;
  #else
  float facing=clamp(dot(n,v),0.,1.);
  #endif
  if(part>2.5&&part<3.5){
    c=unfilm(harbourView(harbour,morning,-v,cameraPosition,vec2(0.),seconds,day));
  }else if(part>7.5&&part<8.5||part>9.35&&part<9.45){
    // Reeded glass draws each lamp behind it out sideways into a soft bar.
    bool out_=part>9.;
    float reed=sin(at.x*291.+sin(at.y*5.1)*.17);
    float high=smoothstep(.2,2.7,at.y);
    vec3 ray=(at-cameraPosition)/(at.z-cameraPosition.z);
    if(out_){
      c=mix(vec3(.10,.034,.012),vec3(.40,.20,.075),high);
      for(int i=0;i<3;i++)
        c+=vec3(2.1,.92,.36)*(i==0?1.:i==1?.6:.35)*BEHIND(vec3(0.,2.435,i==0?9.:i==1?6.87:4.64),vec2(.95,2.4));
      c*=1.+.12*reed;
    }else{
      vec3 dark=vec3(.0085,.0112,.0165)*(1.+.9*high);
      dark+=vec3(1.,.62,.29)*(.30*BEHIND(DOOR_LAMP,vec2(1.8,3.4))+
        .16*BEHIND(PIER_LAMP,vec2(1.5,3.2))+.16*BEHIND(PIER_LAMP*vec3(-1.,1.,1.),vec2(1.5,3.2)));
      dark+=vec3(1.,.36,.10)*(.13+.03*gutter(seconds))*BEHIND(FIRE,vec2(1.6,2.2));
      // Low down the ribs show the wet deck and the rail, not the sky.
      float deck=smoothstep(.35,1.25,at.y+.06*reed);
      vec3 dawnlit=mix(vec3(.30,.20,.17),vec3(.53,.37,.31),smoothstep(.9,2.5,at.y+.048*reed));
      dawnlit+=vec3(0.,.02,.06)*smoothstep(-.2,.9,at.x);
      dawnlit=mix(mix(vec3(.13,.145,.18),vec3(.31,.355,.43),high),dawnlit,smoothstep(.30,.92,day));
      dawnlit*=mix(vec3(.36,.30,.25),vec3(1.),deck);
      dark*=mix(vec3(1.05,.72,.50),vec3(1.),deck);
      c=mix(dark,dawnlit,day);
      c*=1.+.13*reed+.047*sin(at.x*23.+at.y*.91);
    }
  }else if(part>4.5&&part<5.5){
    // Cased glass: white opal inside, emerald outside. Lit, the green glows
    // where the bulb is near and stays deep toward the ends and the fold.
    vec3 was=albedo*coat.w*lampNow+mix(vec3(.002,.022,.009),vec3(.002,.235,.074)*(.59+.41*(1.-smoothstep(.14,.206,abs(at.x-.671)))),lamp);
    vec3 shine=max(vec3(0.),c-was);
    vec3 to=vec3(clamp(at.x,.60,.742),1.098,-.866)-at;
    float near=dot(to,to);
    #ifdef FAST_PREVIEW
    float inner=0.;
    #else
    float inner=step(0.,dot(n,to));
    #endif
    float glow=exp(-near*95.)*1.1+exp(-near*26.)*.42;
    vec3 green=mix(vec3(.0006,.026,.010),vec3(.006,.215,.078),clamp(glow,0.,1.))*(.6+.6*glow);
    green+=vec3(.07,.13,.035)*pow(clamp(glow,0.,1.3),4.);
    vec3 opal=vec3(1.9,1.32,.72)*(.34+.9*glow);
    c=shine*mix(1.,.55,inner)+mix(vec3(.002,.020,.008),mix(green,opal,inner),lamp);
  }else if(part>8.95&&part<9.05){
    // Coke: each lump wears a dull crust that has split over the fire inside
    // it, and burns brighter the deeper it lies. The heat wanders slowly
    // through the heap and flares with a gust.
    float shell=.137+.13*(at.y-.27);
    float deep=max((shell+.012-length(at.xz-FIRE.xz))/.055,(.690-at.y)/.10-1.6*step(.58,at.y)-9.*step(at.y,.58));
    float slow=nsNoise(at*vec3(13.,9.,13.)+vec3(0.,-seconds*.16,seconds*.11));
    float heat=clamp((deep*.52+slow*.80-.16)*(1.+.07*gutter(seconds)),0.,1.05);
    float lumpy=nsNoise(at*46.+3.),grit=nsNoise(at*170.);
    float split=1.-abs(2.*nsNoise(at*61.+vec3(0.,seconds*.05,0.))-1.);
    float crust=smoothstep(.36,.60,lumpy*.72+grit*.28+.20-heat*.34);
    float burn=heat*(1.-crust)+heat*.92*smoothstep(.84,.98,split)*crust;
    #ifdef FAST_PREVIEW
    vec3 ash=vec3(.02,.018,.016);
    #else
    vec3 ash=vec3(.040,.035,.032)*(.45+1.1*grit)*min(light,vec3(1.6));
    #endif
    c=ash*(1.-smoothstep(.1,.5,burn))+vec3(1.,.13,.010)*smoothstep(.05,.55,burn)*.80
      +vec3(.62,.31,.03)*smoothstep(.40,.95,burn)+vec3(.5,.42,.20)*pow(max(0.,burn-.62),2.)*3.;
  }else if(part>9.55&&part<9.65){
    // Lantern panes: the mantle inside, and old glass around it.
    vec3 core=vec3(sign(at.x)*3.4,2.95,14.4)-cameraPosition;
    float miss=length(cross(core,-v));
    c=vec3(1.,.47,.165)*(.62+3.4*exp(-miss*miss*170.)+1.25*exp(-miss*miss*24.));
    c*=.9+.16*nsNoise(at*vec3(38.,9.,38.));
  }else if(part>6.95&&part<7.05){
    // The office door's ribbed light: the lamps of the room beyond it.
    // It swings with the door, so the ribs are counted across the glass
    // itself, and any lamp that stands behind it may shine through.
    #ifdef FAST_PREVIEW
    vec3 glass=at;
    float fine_=0.;
    #else
    vec3 glass=local;
    float fine_=1.-smoothstep(.005,.015,length(fwidth(glass)));
    #endif
    float turn=glass.x*291.+sin(glass.y*5.1)*.17;
    vec3 sight=normalize(at-cameraPosition);
    float here=length(at-cameraPosition);
    c=mix(vec3(.20,.085,.032),vec3(.46,.235,.095),smoothstep(1.5,2.4,at.y));
    for(int i=0;i<4;i++){
      vec3 k=(i==0?vec3(0.,2.61,0.):i==1?vec3(2.165,1.45,2.52):i==2?vec3(0.,2.435,4.64):vec3(0.,2.435,6.87))-cameraPosition;
      float t=dot(k,sight);
      // Each rib is a lens that throws the lamp a little to one side.
      vec3 off=k-sight*t+vec3(-sight.z,0.,sight.x)*cos(turn)*.20*fine_;
      vec2 miss=vec2(length(off.xz)*1.15,off.y*2.3);
      c+=vec3(1.7,.74,.29)*(i==1?.3:i==3?.55:1.)*exp(-dot(miss,miss))*smoothstep(here,here+.35,t);
    }
    c*=1.+.15*sin(turn)*fine_+.05*sin(glass.x*23.+glass.y*.91);
  }else if(part>9.75&&part<9.85){
    // Pleated parchment: the bulb shows as a bright waist.
    float up=(at.y-1.40)/.105;
    c=vec3(1.75,.80,.31)*(.30+.95*exp(-up*up))*mix(.62,1.,facing);
  }else if(part>9.65&&part<9.75){
    // Opal glass: brightest where you look straight through at the bulb,
    // falling off toward the rim, so a globe reads as a globe.
    float body=mix(.34,1.,pow(facing,.8));
    if(at.z>3.3&&at.z<10.1&&abs(at.x)>.9){
      // The striplights over the boards: a filament down each tube, hottest
      // in the middle and dull at the caps.
      float u=abs(at.z-(at.z<5.8?4.68:at.z<7.97?6.91:9.02))-.23,hot=exp(-u*u*52.);
      c=vec3(2.1,.98,.40)*(.16+.92*hot)*mix(.6,1.,facing)+vec3(.55,.38,.2)*hot*pow(facing,3.);
    }else c=vec3(2.45,1.04,.42)*body+vec3(.5,.36,.2)*pow(facing,7.);
  }
}
`;

// 1 at full morning, 0 until the last half hour. With no clock to beat, the
// night is over whenever you step outside.
// Returned in linear light, on a curve that looks like a steady change.
export function daylight({ untimed, limit, elapsed }) {
  if (untimed) return 1;
  const t = 1 - (limit - elapsed) / 1800;
  return Math.min(1, Math.max(0, t)) ** 1.8;
}

// The set's own photographs. thames_wide.webp goes in through loadSet's own slot for
// the view from the window.
const PHOTOGRAPHS = {
  morning: "thames_dawn_wide",
  brickwork: "quay_brick",
  planking: "quay_planks",
  portrait: "argosy_portrait",
};
async function photographs(plain) {
  const loader = new T.TextureLoader();
  const uniforms = {};
  await Promise.all(
    Object.entries(PHOTOGRAPHS).map(async ([slot, file]) => {
      const t = await loader.loadAsync(asset("assets/archive/" + file + ".webp"));
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = plain ? 1 : 16;
      // The planks run on from the foot of the sheet to its head.
      if (slot === "planking") t.wrapT = T.RepeatWrapping;
      uniforms[slot] = { value: t };
    }),
  );
  return uniforms;
}

// plain: a machine without a graphics chip, which filters textures simply.
export async function shade(plain = false) {
  const [pictures, hall, quay] = await Promise.all([
    photographs(plain),
    ...["hall-", "quay-"].map((prefix) => loadProbe("assets/archive/env", prefix)),
  ]);
  return {
    textures: { thames: "assets/archive/thames_wide.webp" },
    power,
    albedo,
    detail,
    lighting,
    finish,
    outside: false,
    fineLight: true,
    grain,
    uniforms: {
      ...pictures,
      day: { value: 0 },
      gate: { value: 0 }, // how far the quay door has swung, in radians
      hallReflection: { value: hall },
      quayReflection: { value: quay },
    },
  };
}
