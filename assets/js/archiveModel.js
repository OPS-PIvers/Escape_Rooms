// Load the actual walkable Blender set. Each moving piece has its own
// transform and bounding box. There is no panoramic background in the room.
import * as T from "../vendor/three.module.min.js";
import { steady } from "./kit/steady.js";
import { unpack } from "./kit/unpack.js";

const source = globalThis.document?.getElementById("room-assets");
const packed = source ? JSON.parse(source.textContent) : null;
export const asset = (path) => packed?.[path] ?? path;

// When frame time is high we can omit per-pixel highlights while the
// player moves. Keep the textures and light charts, including the lamp.
const fastFragment = `
#define FAST_PREVIEW
uniform sampler2D patterns;
uniform sampler2D atlas;
uniform sampler2D harbour;
uniform float lamp;
uniform vec3 lampTint;
uniform float torch;
uniform vec4 carriedAt;
uniform vec3 carriedTint;
#ifdef THING
uniform vec4 here;
uniform vec3 keyed;
varying vec3 axis;
#endif
varying vec4 paint;
varying vec4 coat;
varying vec4 baked;
varying vec4 coords;
varying vec3 at;
varying float surfaceKind;
/* roomPower */
#ifndef STANDING
#define STANDING(l) (l)
#endif
void main(){
 float lampNow=lampHere();
 vec4 light=coords.z>.0?texture2D(atlas,coords.zw):baked;
 #ifdef FINE_LIGHT
 light*=light;
 #endif
 light*=3.26923;
 light*=light;
 #ifdef THING
 light=here*min(1.15,1.45*pow(baked.g*3.26923,2.))*mix(.3,1.2,pow(.5+.5*dot(normalize(axis),keyed),1.25));
 #endif
 vec3 albedo=paint.rgb;
 vec3 sky=vec3(.26,.19,.12);
 if(paint.a>.5&&paint.a<2.5)albedo*=texture2D(patterns,coords.xy).rgb;
 /* roomAlbedo */
 vec3 c=albedo*(STANDING(light.rgb)+light.a*lampNow*lampTint+coat.y*sky);
 if(paint.a>3.5)c+=albedo*coat.w*(paint.a>6.2?1.-lampNow:paint.a>4.5?lampNow:1.);
 vec3 v=normalize(cameraPosition-at);
 if(paint.a>2.5&&paint.a<3.5){
    vec2 uv=.5+vec2((-v.x+.067*(cameraPosition.x+.26))*.84,
                   (-v.y-.19+.048*(cameraPosition.y-1.32))*1.34);
    c=texture2D(harbour,clamp(uv,.001,.999)).rgb*vec3(.63,1.,1.58)+vec3(.012,.029,.06);
 }
 if(torch>.0){
    vec3 forward=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
    c+=albedo*smoothstep(.832,.982,dot(v,forward))*.77;
 }
 if(carriedAt.w>0.){
    vec3 toGlow=carriedAt.xyz-at;
    float far2=dot(toGlow,toGlow);
    c+=albedo*carriedTint*carriedAt.w*.6/(.12+far2)*smoothstep(36.,4.,far2)*smoothstep(0.,.02,far2);
 }
 /* roomFinish */
 gl_FragColor=vec4(sqrt(clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),.0,1.)),1.);
}`;

const surfaceVertex = `
attribute vec4 pigment;
attribute vec4 finish;
attribute vec4 energy;
attribute vec2 chart;
attribute float grain;
varying vec4 paint;
varying vec3 local;
varying float surfaceKind;
varying vec4 coat;
varying vec4 baked;
varying vec4 coords;
varying vec3 axis;
varying vec3 at;
void main(){
  paint=pigment;
  coat=finish;
  local=position;
  surfaceKind=grain;
  coords=vec4(uv,chart);
  baked=energy;
  vec4 pos=modelMatrix*vec4(position,1.);
  at=pos.xyz;
  axis=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*pos;
}`;
const surfaceFragment = `
uniform sampler2D woodDetail;
uniform sampler2D patterns;
uniform sampler2D atlas;
uniform sampler2D harbour;
uniform samplerCube roomReflection;
uniform sampler2D dawn;
uniform vec3 lanterns[4];
uniform float lamp;
uniform vec3 lampTint;
uniform float torch;
uniform float seconds;
uniform float exposure;
uniform vec4 carriedAt;
uniform vec3 carriedTint;
#ifdef THING
uniform vec4 here;
uniform vec3 keyed;
#endif
varying vec4 paint;
varying vec4 coat;
varying vec4 baked;
varying vec4 coords;
varying vec3 axis;
varying vec3 at;
varying vec3 local;
varying float surfaceKind;

// Close-range surface detail. The export stores one flat colour per
// material, so pores, grain, fibre and wear are generated here from the
// object-space position and fade out before they become smaller than a
// pixel. Heights are in metres, scaled so slopes stay gentle (about
// 0.05 to 0.25), and only tilt the highlight normal.
float hash3(vec3 p){
  p=fract(p*.1031);
  p+=dot(p,p.zyx+31.32);
  return fract((p.x+p.y)*p.z);
}
float noise3(vec3 p){
  vec3 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),
                 mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),
                 mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
// 1 at full detail, 0 before a feature of size l (metres) spans fewer
// than about 1.5 pixels, so nothing finer than the pixel grid can alias.
// Features cut from noise with a threshold (ridges, scratches) are thinner
// than their noise cell and pass that smaller width. fwidth summed over
// three axes runs about 1.7 times the pixel size.
float resolve(float l,float footprint){
  return 1.-smoothstep(.2*l,.7*l,footprint*.6);
}

#if __VERSION__>=300
// Nine bilinear taps that add up to a 4x4 Catmull-Rom filter.
vec3 sharpSample(vec2 uv,vec2 size){
  vec2 p=uv*size-.5,i=floor(p)+.5,f=fract(p);
  vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f);
  vec2 w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);
  vec2 w12=w1+w2,o12=w2/w12;
  vec2 t0=(i-1.)/size,t3=(i+2.)/size,t12=(i+o12)/size;
  vec3 c=vec3(0.);
  c+=textureLod(patterns,vec2(t0.x,t0.y),0.).rgb*w0.x*w0.y;
  c+=textureLod(patterns,vec2(t12.x,t0.y),0.).rgb*w12.x*w0.y;
  c+=textureLod(patterns,vec2(t3.x,t0.y),0.).rgb*w3.x*w0.y;
  c+=textureLod(patterns,vec2(t0.x,t12.y),0.).rgb*w0.x*w12.y;
  c+=textureLod(patterns,vec2(t12.x,t12.y),0.).rgb*w12.x*w12.y;
  c+=textureLod(patterns,vec2(t3.x,t12.y),0.).rgb*w3.x*w12.y;
  c+=textureLod(patterns,vec2(t0.x,t3.y),0.).rgb*w0.x*w3.y;
  c+=textureLod(patterns,vec2(t12.x,t3.y),0.).rgb*w12.x*w3.y;
  c+=textureLod(patterns,vec2(t3.x,t3.y),0.).rgb*w3.x*w3.y;
  return clamp(c,0.,1.);
}
#endif
// Very small highlights from the window and the sconces. The shadowed
// irradiance of the 60 lights is already in the atlas or vertex stream.
vec3 reflection(vec3 r,float gloss){
  #ifdef LOW_POWER
  vec3 room=textureCube(roomReflection,vec3(-r.x,r.y,r.z)).rgb;
  #else
  vec3 room=textureCube(roomReflection,vec3(-r.x,r.y,r.z),3.3*(1.-gloss)).rgb;
  #endif
  vec3 ambient=.015+room*2.1+room*room*5.;
  vec3 sky=vec3(.37,.68,1.)*pow(max(-r.z,0.),13.)*gloss;
  vec3 arch=abs(r);
  float strip=smoothstep(.16,.98,arch.x)*exp(-abs(r.y-.31)*11.)*
     (exp(-abs(arch.z-.387)*34.)+exp(-abs(arch.z-.77)*48.));
  return ambient+sky+vec3(6.,4.,2.)*strip;
}
// A damp surface on the landing sees the dawn sky rather than the
// office. The four coloured pools follow the physical selector lamps.
vec3 waterfront(vec3 r,float rough){
  float a=atan(r.x,r.z);
  vec2 uv=vec2(.5-a/3.51,.363+asin(clamp(r.y,-1.,1.))*.8);
  vec3 sky=texture2D(dawn,uv,1.6+4.*rough).rgb;
  float wall=smoothstep(1.39,1.99,abs(a))*(1.-smoothstep(.47,.74,r.y));
  return mix(sky*.94,vec3(.086,.062,.044),wall)+vec3(.057,.078,.117);
}
vec3 lampReflections(vec3 r){
  // The reflection ray intersects the line of lamps at the end of the pier.
  float t=(1.292-at.y)/max(.01,r.y);
  vec2 contact=at.xz+t*r.xz;
  vec3 sum=vec3(0.);
  for(int i=0;i<4;i++){
    float x=i==0?2.456:i==1?.866:i==2?-.866:-2.456;
    vec2 offset=(contact-vec2(x,14.728))*vec2(3.2,1.45);
    float d=dot(offset,offset);
    sum+=lanterns[i]*.18/(.32+d*d);
  }
  return sum*smoothstep(.05,.36,r.y);
}
float spec(vec3 v,vec3 n,vec3 p,float shine){
  vec3 d=p-at;
  vec3 l=normalize(d);
  vec3 h=normalize(v+l);
  return pow(max(.0,dot(n,h)),shine)*max(dot(n,l),0.)/(.45+dot(d,d));
}
/* roomPower */
// The flashlight's reach: c is how centred, f how square-on, d2 how far
// (squared). A room may shape its own beam, and turn down what the baked
// standing light adds while the switched lamps are on.
#ifndef TORCH_BEAM
#define TORCH_BEAM(c,f,d2) (4.1*smoothstep(.832,.982,c)*max(.04,f)/(.39+d2))
#endif
#ifndef STANDING
#define STANDING(l) (l)
#endif
// How far into the stack a book's page edge lies, in metres, for a book that
// stands up; -1 for one lying flat, whose leaves pile up its height.
#ifndef LEAF_STACK
#define LEAF_STACK -1.
#endif
// How cloudy handled metal is, 0 to 1.
#ifndef TARNISH
#define TARNISH 1.
#endif
// How strongly the photographed veneer shows over a timber's own figure.
#ifndef VENEER
#define VENEER .48
#endif
// The width of one thread in woven finishes, in metres.
#ifndef THREAD
#define THREAD .004
#endif
// How metallic the surface being lit is, for a room's own roomLights().
float bare=0.;
/* roomLighting */
vec3 tone(vec3 x){
  x*=exposure;
  vec3 film=clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),.0,1.);
  float luma=dot(film,vec3(.236,.672,.092));
  return mix(film,vec3(luma),.104);
}
void main(){
  float lampNow=lampHere();
  vec3 v=cameraPosition-at;
  float d=length(v);
  v/=max(.001,d);
  vec3 n=normalize(axis);
  if(dot(n,v)<0.)n=-n;
  float rough=coat.x;
  float metal=coat.y;
  bare=metal;
  float gloss=1.-rough;
  float kind=paint.a;
  vec4 illumination=coords.z>.0?texture2D(atlas,coords.zw):baked;
  #ifdef FINE_LIGHT
  illumination*=illumination;
  #endif
  illumination*=3.26923;
  illumination*=illumination;
  #ifdef THING
  // Something carried by hand (kit/things.js): its bake holds only how open
  // each spot is, and here is the light of the place it is in now.
  // keyed is the side the light comes from, so round things look round.
  float open_=min(1.15,1.45*pow(baked.g*3.26923,2.));
  float turnedTo=pow(.5+.5*dot(n,keyed),1.25);
  illumination=here*open_*mix(.3,1.2,turnedTo);
  #endif
  vec3 light=STANDING(illumination.rgb)+lampNow*illumination.a*lampTint;
  vec3 albedo=paint.rgb;
  if(kind>.5&&kind<2.5){
    vec3 wood=texture2D(patterns,coords.xy).rgb;
    albedo*=wood;
    if(kind<1.5)rough+=.095-.52*wood.r;
  }
  /* roomAlbedo */
  #ifndef LOW_POWER
  // Close-range detail by material family (see grainOf).
  int family=int(surfaceKind+.5);
  if(kind>1.5&&kind<2.5&&n.y>.9&&at.y<.05)family=5;
  float footprint=length(fwidth(local));
  // Pores live in the swatch's texture space, which some trims stretch,
  // so they fade by their own size on screen rather than by distance.
  vec2 g=coords.xy*vec2(2600.,26000.);
  vec2 gw=fwidth(g);
  float poreDetail=1.-smoothstep(.1,.3,max(gw.x,gw.y));
  float height=0.;
  float before=rough;
  #if __VERSION__>=300
  // The printed swatches hold a few hundred texels per metre. Up close,
  // rebuild the detail that bilinear magnification smears away.
  if(kind>.5&&kind<2.5){
    vec2 size=vec2(textureSize(patterns,0));
    vec2 t=coords.xy*size;
    vec2 tw=fwidth(t);
    float texelPx=max(tw.x,tw.y);
    // Catmull-Rom instead of bilinear: edges in the grain, the chart's
    // linework and the rug's design stay sharp without a texel grid.
    float magnified=1.-smoothstep(.45,1.,texelPx);
    if(magnified>0.){
      vec3 crisp=sharpSample(coords.xy,size);
      if(family==5){
        // Knots sit in staggered rows, one per texel of the design: shade
        // each as a soft tuft so the pile reads as wool, not as squares.
        vec2 k=t;
        k.x+=.5*mod(floor(k.y),2.);
        vec2 f=fract(k)-.5;
        float dome=1.-smoothstep(.1,.36,dot(f*vec2(1.,1.35),f*vec2(1.,1.35)));
        float jitter=hash3(vec3(floor(k),4.))-.5;
        crisp*=(.9+.13*dome)*(1.+.08*jitter);
        height+=.00025*dome*magnified;
      }
      albedo=mix(albedo,paint.rgb*crisp,magnified);
    }
  }
  #endif
  if(family==1){
    // Fine figure from a 2K photograph of real veneer (ambientCG Wood051,
    // CC0), kept as a ratio to its own blur so it adds grain lines and
    // pores to the swatch's figure without changing its colour. Four
    // times the swatch's texel density; its mipmaps average to 1.
    vec2 veneer=(coords.xy-vec2(.506,.006))*vec2(4.1,2.05);
    float fineGrain=texture2D(woodDetail,veneer).r*2.;
    // Thin mouldings seen edge-on squeeze many fibres into a pixel: let
    // the detail go before it turns to speckle.
    vec2 vw=fwidth(veneer*2048.);
    float veneerDetail=(1.-smoothstep(1.,3.,max(vw.x,vw.y)))*smoothstep(.18,.5,dot(n,v));
    fineGrain=mix(1.,fineGrain,veneerDetail);
    albedo*=mix(1.,fineGrain,VENEER);
    height+=.0000625*VENEER*(fineGrain-1.);
    rough+=.06*(1.-fineGrain);
    // Open pores and rays follow the grain of the swatch (along u).
    float pore=smoothstep(.6,.86,noise3(vec3(g,0.)))*poreDetail;
    float ray=noise3(vec3(g*vec2(.08,.3),3.1));
    albedo*=1.-.28*pore-.05*poreDetail*(ray-.5);
    // Fibre: long, thin, slightly wavy lines along the grain at a few
    // tenths of a millimetre, denser where the figure is dark, so the
    // veneer stays sharp when the swatch itself runs out of texels.
    vec2 fg=coords.xy*vec2(300.,6000.);
    vec2 fgw=fwidth(fg);
    float lineDetail=1.-smoothstep(.15,.45,max(fgw.x,fgw.y));
    if(lineDetail>0.){
      float wave=fg.y+1.6*noise3(vec3(fg.x*.35,fg.y*.04,5.));
      float r1=1.-abs(2.*noise3(vec3(fg.x*.5,wave,9.))-1.);
      float r2=1.-abs(2.*noise3(vec3(fg.x*.9,wave*1.9,2.))-1.);
      float dark=1.-smoothstep(.15,.6,dot(albedo,vec3(.4,.4,.2))/max(.05,dot(paint.rgb,vec3(.4,.4,.2))));
      float fibre=(pow(r1,7.)*(.55+.6*dark)+.5*pow(r2,9.))*lineDetail;
      albedo*=1.-.3*clamp(fibre,0.,1.);
      height-=.000015*fibre;
    }
    rough+=.16*pore+.09*(noise3(local*11.)-.5);
    height-=.00002*pore;
  }else if(family==2){
    // Pebbled hide with a few softer creases.
    float a=noise3(local*1100.),b=noise3(local*2600.+7.);
    float pebble=(1.-abs(2.*a-1.))*resolve(.0006,footprint);
    float pits=b*resolve(.00038,footprint);
    albedo*=.9+.16*pebble+.06*pits+.08*(noise3(local*38.)-.5);
    rough+=.14*(.5-pebble)+.05*pits;
    height=.00007*pebble+.00002*pits;
  }else if(family==3){
    // Laid paper: mottling, fibre and a faint chain line.
    float fibre=noise3(local*vec3(2400.,900.,2400.))*resolve(.00042,footprint);
    albedo*=.965+.05*fibre+.05*(noise3(local*26.)-.5);
    rough+=.06*fibre;
    height=.00001*fibre;
  }else if(family==4){
    // Plain weave in the plane of the surface.
    vec3 m=abs(n);
    vec2 q=m.x>m.y&&m.x>m.z?local.yz:m.y>m.z?local.xz:local.xy;
    float f=resolve(THREAD,footprint);  // a regular pattern needs more pixels per thread
    float weave=(.5+.5*sin(q.x*3300.)*sin(q.y*3300.))*f;
    float slub=noise3(vec3(q*vec2(60.,700.),1.));
    albedo*=.86+.2*weave+.1*(slub-.5);
    rough+=.08*(1.-weave);
    height=.00006*weave;
  }else if(family==5){
    // Pile: velvet, felt and the rug catch light fibre by fibre.
    float a=noise3(local*2200.)*resolve(.00045,footprint);
    float b=noise3(local*260.)*resolve(.0038,footprint);
    albedo*=.84+.22*a+.14*(b-.5);
    rough=min(1.,rough+.1);
    height+=.000025*a;
  }else if(family==6){
    // Handled metal: tarnish, fine brushing and the odd scratch.
    float tarnish=mix(.5,noise3(local*32.),TARNISH);
    float brush=noise3(local*vec3(90.,1800.,1800.))*resolve(.00056,footprint);
    float scratch=smoothstep(.93,.99,noise3(local*vec3(25.,800.,800.)+5.))
      *resolve(.0003,footprint);
    albedo*=.82+.3*tarnish;
    rough+=.16*(tarnish-.5)+.08*brush+.05*scratch;
    height=.000006*brush-.00001*scratch;
  }else if(family==7){
    // Plaster, brick and slate grit.
    float a=noise3(local*350.)*resolve(.0029,footprint);
    float b=noise3(local*1300.+2.)*resolve(.00077,footprint);
    albedo*=.85+.2*a+.12*b;
    height=.00036*a+.00004*b;
  }else if(family==8){
    // Polished finishes: fingerprints and wiped patches only.
    float smudge=smoothstep(.45,.85,noise3(local*70.));
    float dust=noise3(local*2400.)*resolve(.00042,footprint);
    rough+=.17*smudge+.04*dust;
    height=.000004*dust;
  }else if(family==9){
    // The cut edge of a book lying flat: leaves in sewn gatherings, no two
    // lined up, with the dust of years darkest at the top.
    float up=LEAF_STACK,stack=up<0.?local.y:up;
    float along=dot(up<0.?local.xz:local.xy,vec2(5.7,8.3));
    float fine=resolve(.0009,footprint),coarse=resolve(.0032,footprint);
    float leaf=noise3(vec3(stack*2100.,along*1.9,3.));
    float sewn=noise3(vec3(stack*430.,along*.6,8.));
    albedo*=vec3(.90,.86,.78)+vec3(.14,.15,.17)*(leaf-.5)*2.*fine+vec3(.13,.15,.18)*(sewn-.5)*2.*coarse;
    rough+=.1;
    height=.00005*leaf*fine+.00007*sewn*coarse;
  }
  /* roomDetail */
  rough=clamp(rough,.03,1.);
  gloss-=rough-before;
  // Bump from the height field's screen-space slope (surface gradient).
  // Seen edge-on the screen derivatives are unstable and relief is lost
  // in reality too, so the relief flattens at grazing angles.
  height*=smoothstep(.12,.42,dot(n,v));
  vec3 dpx=dFdx(at),dpy=dFdy(at);
  float dhx=dFdx(height),dhy=dFdy(height);
  vec3 r1=cross(dpy,n),r2=cross(n,dpx);
  float det=dot(dpx,r1);
  if(abs(det)>1e-12){
    vec3 bumped=normalize(abs(det)*n-sign(det)*(dhx*r1+dhy*r2));
    // Thin trims can give outlier slopes; real relief tilts only a little.
    vec3 lean=bumped-n*dot(bumped,n);
    float tilt=length(lean);
    if(tilt>.25)bumped=n*.968+lean*(.25/tilt);
    // A little occlusion in the low points of the relief.
    albedo*=1.-.35*clamp(1.-dot(bumped,n),0.,.4);
    n=bumped;
  }
  // Specular antialiasing: where the normal changes within a pixel, widen
  // the highlight instead of letting it sparkle (Kaplanyan and Hoffman).
  vec3 dn=fwidth(n);
  float spread=min(.18,dot(dn,dn));
  float widened=sqrt(rough*rough+spread);
  gloss-=widened-rough;
  rough=widened;
  #endif
  vec3 forward=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
  light+=vec3(1.,.932,.757)*(torch*TORCH_BEAM(dot(v,forward),dot(n,v),d*d));
  // A lamp that is carried about: where it is, and how strong (off at 0).
  if(carriedAt.w>0.){
    vec3 toGlow=carriedAt.xyz-at;
    float far2=dot(toGlow,toGlow);
    light+=carriedTint*carriedAt.w*(.12+.88*max(0.,dot(n,toGlow)/sqrt(far2+1e-4)))/(.12+far2)*smoothstep(36.,4.,far2)*smoothstep(0.,.02,far2);
  }
  if(kind>4.5&&kind<5.5)albedo*=vec3(.21,.21,.29);
  vec3 c=albedo*light;
  /* roomSurface */
  // Night Shift's waterfront lies beyond z = 10.32; other rooms that reach
  // that far pass outside: false so their floors don't mirror its dawn.
  #ifdef NO_OUTSIDE
  bool outside=false;
  #else
  bool outside=at.z>10.32;
  #endif
  bool wet=outside&&at.y<.03&&at.y>-.064&&n.y>.87;
  if(wet)rough=.26;
  if(rough<.62||metal>.05){
    vec3 r=reflect(-v,n);
    float shine=exp2(9.7-6.7*rough);
    float f=pow(max(.0,1.-dot(n,v)),5.);
    float strength=(.038+coat.z*.13+f*.39)*gloss;
    vec3 base=mix(vec3(strength),albedo,metal);
    vec3 s;
    if(outside){
      s=waterfront(r,rough);
      s+=vec3(1.,.54,.196)*46.*spec(v,n,vec3(sign(at.x)*3.47,2.957,14.13),shine*.65);
      if(wet){
         float grain=texture2D(patterns,coords.xy).r;
         base=vec3(.064+.33*f+.08*grain);
         s+=lampReflections(r)*(.4+2.1*grain);
      }
    }else{
    #ifdef ROOM_LIGHTING
    s=roomLights(v,n,r,rough,shine,light);
    #else
    s=reflection(r,gloss)*(.52+.48*min(light,vec3(1.6)));
    s+=vec3(1.,.78,.4)*(5.8*spec(v,n,vec3(.0,2.61,0.),shine)+
      2.1*spec(v,n,vec3(sign(at.x)*2.68,2.29,sign(at.z)*1.3),shine)+
      1.6*lamp*spec(v,n,vec3(.671,1.105,-.866),shine));
    s+=vec3(.38,.61,1.)*3.1*spec(v,n,vec3(.07,2.25,-2.975),shine*.42);
    #endif
    }
    #ifdef THING
    // Polished brass mirrors the dark side of a room as well as the bright.
    s*=mix(1.,open_*mix(.16,1.35,turnedTo*turnedTo),.35+.65*metal);
    #endif
    c=c*(1.-metal*.87)+s*base;
  }
  if(kind>6.5){
     // Ribbed privacy glass. Low-frequency colour separates the warm
     // transom and the sky while retaining the light between mullions.
     float flute=sin(at.x*291.+sin(at.y*5.1)*.17);
     float high=smoothstep(.3,2.5,at.y+.048*flute);
     if(kind>7.5){
        c=mix(vec3(.37,.306,.215),vec3(1.91,1.135,.465),high);
        c+=vec3(.04,.049,.15)*smoothstep(-.15,.84,at.x);
     }else c=vec3(1.,.704,.365)*(.37+.32*high);
     c*=1.+.13*flute+.047*sin(at.x*23.+at.y*.91);
  }else if(kind>3.5){
     float glow=coat.w*(kind>6.2?1.-lampNow:kind>4.5?lampNow:1.);
     c+=albedo*glow;
     if(kind>4.5&&kind<5.5){
       float inner=1.-smoothstep(.14,.206,abs(at.x-.671));
       c+=mix(vec3(.002,.022,.009),vec3(.002,.235,.074)*(.59+.41*inner),lamp);
     }
  }
  if(kind>2.5&&kind<3.5){
    // Deep harbour beyond the near glazing. Keep the skyline at a distance
    // so it has much less parallax than the mullions when walking.
    vec2 uv=.5+vec2((-v.x+.067*(cameraPosition.x+.26))*.84,
                   (-v.y-.19+.048*(cameraPosition.y-1.32))*1.34);
    vec3 city=texture2D(harbour,clamp(uv,.001,.999)).rgb;
    float wave=(.57*sin(uv.y*692.+uv.x*31.+seconds*3.)+
                .39*sin(uv.y*435.+sin(uv.x*234.)+seconds*2.1));
    c=city*vec3(.63,1.,1.58)*(1.+.33*wave*(1.-smoothstep(.25,.43,uv.y)));
    c+=vec3(.012,.029,.06);
  }
  /* roomFinish */
  #ifdef LOW_POWER
  gl_FragColor=vec4(sqrt(tone(c)),1.);
  #else
  gl_FragColor=vec4(tone(c),1.);
  #include <colorspace_fragment>
  #ifdef FINE_LIGHT
  // A step of noise under the last bit, so dim walls don't band.
  gl_FragColor.rgb+=(hash3(vec3(gl_FragCoord.xy,3.))+hash3(vec3(gl_FragCoord.yx,8.))-1.)/255.;
  #endif
  #endif
}`;

async function decodeSet(path, onProgress) {
  const stream = (await steady(asset(path), onProgress)).pipeThrough(new DecompressionStream("gzip"));
  let buffer = await new Response(stream).arrayBuffer();
  const length = new DataView(buffer).getUint32(0, true);
  const data = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 4, length)),
  );
  let cursor = 4 + length;
  if (data.compact) {
    buffer = unpack(data, buffer, cursor);
    cursor = 0;
  }
  const take = (Type, count) => {
    const array = new Type(buffer, cursor, count);
    cursor = (cursor + array.byteLength + 3) & ~3;
    return array;
  };
  return { data, take };
}
function addGeometry(row, take, data, material, parent) {
  const [name, count, numIndices, origin, span, previewCount] = row;
  const pos = take(Uint16Array, count * 3);
  const normal = take(Int8Array, count * 3);
  const styles = take(Uint8Array, count);
  const tex = take(Uint16Array, count * 2);
  const lm = take(Uint16Array, count * 2);
  const energy = take(Uint8Array, count * 4);
  const index = take(count < 65536 ? Uint16Array : Uint32Array, numIndices);
  const position = new Float32Array(pos.length);
  const chart = new Float32Array(lm.length);
  const tint = new Float32Array(count * 4);
  const gloss = new Float32Array(count * 4);
  const grain = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const p = 3 * i;
    position[p] = origin[0] + (pos[p] * span[0]) / 65535;
    position[p + 1] = origin[2] + (pos[p + 2] * span[2]) / 65535;
    position[p + 2] = -origin[1] - (pos[p + 1] * span[1]) / 65535;
    const up = normal[p + 2];
    normal[p + 2] = -normal[p + 1];
    normal[p + 1] = up;
    const style = data.palette[styles[i]];
    for (let k = 0; k < 4; k++) {
      tint[4 * i + k] = style[1 + k];
      gloss[4 * i + k] = style[5 + k];
    }
    grain[i] = data.grains[styles[i]];
    chart[i * 2] = lm[i * 2] / (data.atlas[0] * 2);
    chart[i * 2 + 1] = lm[i * 2 + 1] / (data.atlas[1] * 2);
    if (style[4] === 3) {
      position[p] *= 12;
      position[p + 1] = (position[p + 1] - 2) * 8 + 2;
      position[p + 2] = -4.5;
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(position, 3));
  g.setAttribute("normal", new T.BufferAttribute(normal, 3, true));
  g.setAttribute("uv", new T.BufferAttribute(tex, 2, true));
  g.setAttribute("chart", new T.BufferAttribute(chart, 2));
  g.setAttribute("pigment", new T.BufferAttribute(tint, 4));
  g.setAttribute("finish", new T.BufferAttribute(gloss, 4));
  g.setAttribute("grain", new T.BufferAttribute(grain, 1));
  g.setAttribute("energy", new T.BufferAttribute(energy, 4, true));
  g.setIndex(new T.BufferAttribute(index, 1));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  const mesh = new T.Mesh(g, material);
  mesh.name = name;
  mesh.userData.previewCount = previewCount ?? numIndices;
  parent.add(mesh);
}
// Material families for close-range detail in the surface shader.
// 1 wood, 2 leather, 3 paper, 4 woven, 5 pile, 6 metal, 7 masonry, 8 polish,
// 9 the page edges of a book lying flat.
function grainOf([name, , , , kind, , metal]) {
  if (kind === 1) return 1;
  if (kind !== 0) return 0;
  if (/leather|oxhide/i.test(name)) return 2;
  if (/^(parchment|white stock|cardboard|grey board)$/i.test(name)) return 3;
  if (/^page edges$/i.test(name)) return 9;
  if (/grasscloth|tarpaulin|hawser|braided/i.test(name)) return 4;
  if (/felt|velvet/i.test(name)) return 5;
  if (metal > 0.5) return 6;
  if (/plaster|brick|slate|oxide/i.test(name)) return 7;
  if (/bakelite|lacquer|china|glaze|tortoise|wax|ivory|dock green|launch blue/i.test(name))
    return 8;
  return 0;
}

// Names of the meshes that are seen from behind as well as the front.
export const TWO_SIDED = [
  "window",
  "palm",
  "coat",
  "ship",
  "chair",
  "launch",
  "letter",
  "ledger",
  "sight",
  "painting",
  "map",
  "gallery",
  "chart",
  "desk",
  "sideboard",
  "hall",
  "lamp",
];
export async function loadProbe(dir, prefix = "") {
  const probe = await new T.CubeTextureLoader().loadAsync(
    ["records", "safe", "ceiling", "floor", "exit", "desk"].map((name) =>
      asset(dir + "/" + prefix + name + ".webp"),
    ),
  );
  probe.colorSpace = T.SRGBColorSpace;
  return probe;
}

// options: set (mesh file), textures { materials, thames, dawn, wood_detail },
// probe (folder holding the six environment faces), twoSided (mesh names
// to draw double-sided) and onProgress(loaded, total) for the mesh download.
// Every path goes through asset() for the offline pack.
export async function loadSet(scene, software = false, anisotropy = 4, options = {}) {
  const {
    set = "assets/archive/office.bin",
    textures = {},
    probe: probeDir = "assets/archive/env",
    twoSided: twoSidedNames = TWO_SIDED,
    onProgress,
  } = options;
  const paths = {
    materials: "assets/archive/materials.webp",
    thames: "assets/archive/thames.webp",
    dawn: "assets/archive/dawn.webp",
    wood_detail: "assets/archive/wood_detail.webp",
    ...textures,
  };
  const loader = new T.TextureLoader();
  const [{ data, take }, patterns, harbour, probe, dawn, veneer] = await Promise.all([
    // A room may pack its set its own way (media/unpack.js).
    (options.decode ?? decodeSet)(set, onProgress),
    loader.loadAsync(asset(paths.materials)),
    loader.loadAsync(asset(paths.thames)),
    loadProbe(probeDir),
    loader.loadAsync(asset(paths.dawn)),
    loader.loadAsync(asset(paths.wood_detail)),
  ]);
  veneer.wrapS = veneer.wrapT = T.RepeatWrapping;
  veneer.anisotropy = software ? 1 : anisotropy;
  // A room may name families of its own (20 and up) and shade
  // them in `detail` (height, rough and albedo, before the relief) or `surface`.
  data.grains = data.palette.map((row) => options.grain?.(row) ?? grainOf(row));
  dawn.colorSpace = T.SRGBColorSpace;
  dawn.wrapS = T.MirroredRepeatWrapping;
  scene.environment = probe;
  for (const t of [patterns, harbour]) {
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = software ? 1 : anisotropy;
  }
  const uniforms = {
    dawn: { value: dawn },
    lanterns: { value: Array.from({ length: 4 }, () => new T.Color(0)) },
    patterns: { value: patterns },
    woodDetail: { value: veneer },
    harbour: { value: harbour },
    atlas: { value: null },
    lamp: { value: 1 },
    // The colour of the switched lights' baked light: Night Shift's desk lamp.
    lampTint: { value: new T.Vector3(1, 0.63, 0.276) },
    torch: { value: 0 },
    seconds: { value: 0 },
    exposure: { value: 0.79 },
    carriedAt: { value: new T.Vector4() },
    carriedTint: { value: new T.Vector3(1, 0.86, 0.66) },
    roomReflection: { value: probe },
    ...options.uniforms,
  };
  // A room may supply lampHere() when its switched light isn't the same
  // everywhere (ceiling banks that come on in turn). Kind 5 and 6 surfaces
  // glow with it; kind 6.4 is a battery light that glows while it is out.
  // A room may supply roomLights() for local highlights and reflections.
  // The default shader, moving preview and geometry streams stay shared.
  function surface(fragmentShader, side, extra) {
    return new T.ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader: fragmentShader
        .replace("/* roomPower */", () => options.power ?? "float lampHere(){return lamp;}")
        .replace("/* roomLighting */", () => options.lighting ?? "")
        .replace("/* roomAlbedo */", () => options.albedo ?? "")
        .replace("/* roomDetail */", () => options.detail ?? "")
        .replace("/* roomSurface */", () => options.surface ?? "")
        // The last word on a pixel's colour `c`, in both shaders.
        .replace("/* roomFinish */", () => options.finish ?? ""),
      uniforms: extra ? { ...uniforms, ...extra } : uniforms,
      side,
      defines: { ...(extra ? { THING: 1 } : {}), ...(software ? { LOW_POWER: 1 } : {}), ...(options.lighting ? { ROOM_LIGHTING: 1 } : {}), ...(options.outside === false ? { NO_OUTSIDE: 1 } : {}), ...(options.fineLight ? { FINE_LIGHT: 1 } : {}) },
    });
  }
  const material = surface(surfaceFragment, T.FrontSide);
  const sheet = surface(surfaceFragment, T.DoubleSide);
  // Fabric, prints and single-sided sails need to be seen from behind.
  // Cull back faces on the solid millwork and metal for both passes.
  const twoSided = new Set(twoSidedNames);
  const fast = surface(fastFragment, T.FrontSide);
  const fabric = surface(fastFragment, T.DoubleSide);
  // Only the curved front surface of each prescription lens contributes
  // a coating reflection. The blotter remains visible through both lenses.
  const crystal = surface(
    `
    uniform samplerCube roomReflection;
    varying vec3 at;
    varying vec3 axis;
    void main() {
      vec3 v=normalize(cameraPosition-at);
      vec3 n=normalize(axis);
      vec3 r=reflect(-v,n);
      vec3 environment=textureCube(roomReflection,vec3(-r.x,r.y,r.z)).rgb;
      float fresnel=pow(1.-clamp(dot(n,v),0.,1.),4.);
      float glint=pow(max(0.,dot(r,normalize(vec3(.3,.56,-1.)))),42.);
      vec3 color=vec3(.08,.155,.16)+1.6*environment+glint*vec3(.63,.82,1.);
      gl_FragColor=vec4(color,.22+.43*fresnel+.22*glint);
      #include <colorspace_fragment>
    }
  `,
    T.FrontSide,
  );
  crystal.transparent = true;
  crystal.depthWrite = false;
  const parts = {};
  for (const row of data.meshes) {
    const name = row[0];
    if (!parts[name]) {
      parts[name] = new T.Group();
      parts[name].name = name;
      scene.add(parts[name]);
    }
    addGeometry(
      row,
      take,
      data,
      name === "lenses" ? crystal : twoSided.has(name) ? sheet : material,
      parts[name],
    );
  }
  const [w, h] = data.atlas;
  const atlas = new T.DataTexture(take(Uint8Array, w * h * 4), w, h);
  atlas.minFilter = atlas.magFilter = T.LinearFilter;
  atlas.needsUpdate = true;
  uniforms.atlas.value = atlas;
  scene.updateMatrixWorld();
  const custom = new Set(options.customMaterials ?? []);
  const meshes = Object.values(parts).flatMap((part) => part.children);
  function preview(enabled) {
    for (const mesh of meshes) {
      if (mesh.name === "lenses" || custom.has(mesh.name)) continue;
      const back = twoSided.has(mesh.name);
      mesh.material = enabled
        ? back
          ? fabric
          : fast
        : back
          ? sheet
          : material;
      mesh.geometry.setDrawRange(
        0,
        enabled ? mesh.userData.previewCount : Infinity,
      );
    }
  }
  // The things a player can carry (art/things), each a mesh about its own
  // origin, lit by its `here`: the light of wherever it is.
  async function things(path) {
    const { data, take } = await decodeSet(path);
    data.grains = data.palette.map((row) => options.grain?.(row) ?? grainOf(row));
    const out = {};
    for (const row of data.meshes) {
      const holder = new T.Group();
      addGeometry(row, take, data, null, holder);
      const mesh = holder.children[0];
      const g = mesh.geometry;
      const mid = g.boundingBox.getCenter(new T.Vector3());
      g.translate(-1.2 * Math.round(mid.x / 1.2), 0, -1.2 * Math.round(mid.z / 1.2));
      g.computeBoundingBox();
      g.computeBoundingSphere();
      const here = { value: new T.Vector4(0.5, 0.5, 0.5, 0) };
      mesh.material = surface(surfaceFragment, T.DoubleSide, { here, keyed: { value: new T.Vector3(0.3, 0.84, 0.45).normalize() } });
      mesh.userData.here = here.value;
      out[mesh.name.replace("thing-", "")] = mesh;
    }
    return out;
  }
  return { parts, uniforms, harbour, preview, meshes, quick: fast, things, fineLight: !!options.fineLight, grounds: data.grounds ?? [] };
}
