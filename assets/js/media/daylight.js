// Lighting local to the media center. The first bounce, the mullions and
// the east roller shades are baked. Broad window reflections and the
// response of dark materials to that light need the viewing direction.
import * as T from "../../vendor/three.module.min.js";
import { asset } from "../archiveModel.js";

// The ceiling runs in banks from west to east. `grid` is how far the power
// has come back (0 dark, 1 all lit), so the light crosses the room as it
// returns. A panel is on or off; the floor under a bank's edge is between.
export const power = `
// A flashlight with a hot centre, a wide spill and a little bounce off
// whatever it hits. It is stopped down close up, as eyes would do, and
// held back from anything you bend over, so the pool of light covers it.
// Eyes narrow at something bright an arm's length away: white panels close
// by would otherwise burn out.
uniform float held;
#define TORCH_BEAM(c,f,d2) ((.98*smoothstep(.93,.995,mix(c,1.,held))+.27*smoothstep(.72,.955,mix(c,1.,held)))*max(.05,f)*30./(18.+d2)*(1.-.42*(1.-held)/(1.+.35*d2))+.05/(1.+.12*d2))
// With the banks off, what light there is stands out from what there isn't:
// the corners no lamp or window reaches fall away, the pools hold.
// The battery lamps burn only while the banks are out, but their light is
// baked with the window's. They are the warm part of it (ffe6c2; the window
// is cool), so that much is taken out again as the banks come on. The print
// lab and the recording booth keep their own warm lamps.
vec3 standing(vec3 l,float on){
  vec3 dark=l*mix(.50,1.12,smoothstep(.015,.30,dot(l,vec3(.3,.55,.15))));
  float own=step(at.x,-5.7)*step(1.9,at.z)*step(at.z,8.7);
  float battery=(1.-own)*clamp((l.r-l.b)/.46,0.,l.r);
  vec3 lit=.5*max(l-battery*vec3(1.,.79,.54),0.);
  return mix(dark,lit,on);
}
#define STANDING(l) standing(l,lampNow)
// School maple laminate has a finer, fainter figure than old veneer.
#define VENEER .2
// A school's desk legs and door bars are wiped, not aged.
#define TARNISH .25
// Books facing out on a stand carry the depth in their page block
// (art/kit/props/shelving.py::faced_book).
#define LEAF_STACK (coords.y>.2&&coords.y<.3?coords.x:-1.)
uniform float grid;
uniform sampler2D carpetMap;
uniform sampler2D coverMap;
uniform sampler2D weaveMap;
uniform sampler2D chairMap;
uniform sampler2D smudgeMap;
uniform sampler2D wallMap;
#define CARPET (surfaceKind>23.5&&surfaceKind<24.5)
#define CLOTH (surfaceKind>25.5&&surfaceKind<26.5)
#define LINED (surfaceKind>27.5&&surfaceKind<28.5)
#define MOULDED (surfaceKind>20.5&&surfaceKind<21.5)
#define JACKET (surfaceKind>26.5&&surfaceKind<27.5)
#define VINYL (surfaceKind>28.5&&surfaceKind<29.5)
// The storm outside: how much of a clear winter day's light is left.
#define STORM .55
// The navy upholstery's threads as a share of its own mean brightness. The
// picture is 30 cm square.
float cloth(vec2 q){ return dot(texture2D(weaveMap,q/.3).rgb,vec3(.3,.55,.15))/.0442; }
// Yarns of uneven shade, 0 to 1. The moving view's shader has
// no noise of its own, so it lives here for both.
float yarns(vec2 q){
  vec2 i=floor(q),f=fract(q);
  f=f*f*(3.-2.*f);
  vec4 k=vec4(i.x+i.y*57.,i.x+1.+i.y*57.,i.x+(i.y+1.)*57.,i.x+1.+(i.y+1.)*57.);
  k=fract(fract(k*.1031)*(fract(k*.1031)+33.33)*7.7);
  return mix(mix(k.x,k.y,f.x),mix(k.z,k.w,f.x),f.y);
}
float lampHere(){
  vec2 inside=step(vec2(-9.,-5.7),at.xz)*step(at.xz,vec2(-5.3,-1.3));
  float x=at.y>2.84?floor((at.x-.305)/1.83+.5)*1.83+.305:at.x;
  float place=clamp((x+9.4)/24.4,0.,1.);
  return smoothstep(place,place+.13,grid*1.14)*(inside.x*inside.y>.5?lamp:1.);
}`;

// Close-up families of this room's own finishes (archiveModel.js grainOf).
export function grain([name, , , , kind]) {
  if (kind !== 0) return undefined;
  if (name === "Carpet") return 24;
  if (/^(Novel cover|Paper print|Sticky label print)$/.test(name)) return 25;
  if (/^(Sectional blue|Lounge weave|Pale grey|Charcoal seat|Armchair (navy|ash|red)) felt$|^Sofa back fabric$/.test(name)) return 26;
  if (/^Book jacket /.test(name)) return 27;
  if (name === "Triangle line felt") return 28;
  if (/ vinyl$/i.test(name) && /seat/i.test(name)) return 29;
  if (/laminate|copier white/i.test(name)) return 20;
  if (/polypropylene/i.test(name)) return 21;
  if (/eggshell wall/i.test(name)) return 22;
  if (/copier charcoal|graphite|black plastic|beige plastic/i.test(name)) return 23;
  return undefined;
}
// Four of Paul's pictures repeat across whole surfaces (paint.py::surfaces).
// Three are laid by where the surface is in the room: the carpet, hand and
// cloth marks on hard surfaces, and rolled wall paint. The fourth is the
// tall chairs' cloth, laid by each cushion's own coordinates.
export async function surfaces(anisotropy) {
  const loader = new T.TextureLoader();
  const maps = await Promise.all(["carpet", "smudges", "wall", "covers", "chair-cloth"].map((name) => loader.loadAsync(asset("assets/media/" + name + ".webp"))));
  for (const map of maps) {
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = anisotropy;
  }
  // The navy weave shares the covers' sheet (layout.py PRINTS.weave). Cut out
  // into a picture of its own it can repeat without its neighbours showing.
  const cut = document.createElement("canvas");
  cut.width = cut.height = 512;
  cut.getContext("2d").drawImage(maps[3].image, 1242, 3222, 508, 508, 0, 0, 512, 512);
  const weave = new T.CanvasTexture(cut, undefined, T.RepeatWrapping, T.RepeatWrapping);
  weave.anisotropy = anisotropy;
  weave.colorSpace = maps[0].colorSpace = maps[3].colorSpace = maps[4].colorSpace = T.SRGBColorSpace;
  return { carpetMap: { value: maps[0] }, smudgeMap: { value: maps[1] }, wallMap: { value: maps[2] }, coverMap: { value: maps[3] }, weaveMap: { value: weave }, chairMap: { value: maps[4] } };
}
export const albedo = `
  // The face-out novels and the small printed goods, each mapped to its
  // place on the sheet (layout.py::novel_uv, sheet_uv).
  if(surfaceKind>24.5&&surfaceKind<25.5)albedo=texture2D(coverMap,coords.xy).rgb;
  // The tall chairs' cushions: 44 x 50 cm of cloth (seating._lay_cloth), a
  // little greyer than the picture, as in the photos.
  if(LINED)albedo=texture2D(chairMap,coords.xy/vec2(.44,.495)).rgb*vec3(.77,.78,.79);
  // The tub chairs are covered in the same navy cloth as the tall ones,
  // laid from whichever sides a curve faces.
  if(CLOTH){
    vec3 side=pow(abs(normalize(cross(dFdx(at),dFdy(at)))),vec3(6.));
    side/=side.x+side.y+side.z;
    // From a distance the picture repeats across a seat as broad stripes: let
    // the threads blend into plain cloth before they are too fine to see.
    float far=smoothstep(.0007,.0030,length(fwidth(at)));
    float weave=side.x*cloth(at.zy)+side.y*cloth(at.xz)+side.z*cloth(at.xy);
    vec3 plain=vec3(dot(albedo,vec3(.3,.55,.15)));
    // Every yarn takes the dye a little differently, which is what tells
    // cloth from paint across a room. The grey armchairs are a heathered
    // cloth, with light and dark flecks.
    float grey=(1.-smoothstep(.02,.05,(max(albedo.r,albedo.b)-min(albedo.r,albedo.b))/max(plain.g,.01)))*(1.-smoothstep(.38,.43,plain.g));
    vec2 yarn=side.y>.5?at.xz:vec2(side.x>.5?at.z:at.x,at.y);
    float across=length(fwidth(yarn));
    float heather=(yarns(yarn*vec2(430.,380.))-.5)*(1.-smoothstep(.0009,.0026,across))
      +.5*(yarns(yarn*vec2(170.,130.)+9.)-.5)*(1.-smoothstep(.0026,.0070,across));
    float slub=(yarns(yarn*vec2(46.,210.)+3.)+yarns(yarn.yx*vec2(52.,230.)+17.)-1.)*(1.-smoothstep(.0030,.0085,across));
    albedo=mix(plain,albedo,.74)*mix(1.,weave,.55*(1.-far))*(1.+.34*heather*grey+(.16*heather+.15*slub)*(1.-grey));
  }
  if(CARPET){
    // The real floor is 60 cm tiles, most of them cut by a thin navy line
    // into two directions of stripe. The picture is 4 x 4 of them. Each
    // line runs from a third of the way along one edge to two thirds along
    // the far one, so a run of tiles that lean by turns joins into a zigzag,
    // and stops dead where a tile runs the other way, as on the real floor.
    vec2 q=vec2(at.x,-at.z)/.6;
    vec2 tile=floor(q),in1=fract(q)-.5;
    vec3 pick=fract(sin(vec3(dot(tile,vec2(12.99,78.23)),dot(tile,vec2(39.35,11.14)),dot(tile,vec2(73.16,52.24))))*vec3(4375.85,2281.37,9643.21));
    vec2 block=floor(tile*.5);
    float across=step(.5,fract(sin(dot(block,vec2(27.17,61.71)))*3571.9));
    if(pick.y>.82)across=1.-across;
    vec2 run=across>.5?tile.yx:tile;
    float lean=(mod(run.y,2.)<.5?1.:-1.)*(fract(sin(run.x*41.3+across*9.7)*917.3)<.5?1.:-1.);
    #if __VERSION__>=300
    // Two times in three one of the six two-way tiles, then one of the
    // three with only a line, then one of the seven plain ones.
    float draw=pick.x<.66?pick.x/.66*6.:pick.x<.86?6.+(pick.x-.66)/.20*3.:9.+(pick.x-.86)/.14*7.;
    int which=int(min(draw,15.));
    vec2 cell=vec2(float((0xf24199ceu>>(2*which))&3u),float((0xc16ef05au>>(2*which))&3u));
    float lies=float((0x87u>>which)&1u),leans=((0x122u>>which)&1u)>0u?-1.:1.;
    // The picture's line is drawn broad: take in the cloth either side.
    if(which<9){
      vec2 square=normalize(across>.5?vec2(-.343*lean,1.):vec2(1.,-.343*lean));
      float off=dot(in1,square),far=abs(off);
      float from=far<.0060?far*1.92:far<.07?mix(.0115,.07,(far-.0060)/.064):far;
      in1+=square*(from-far)*sign(off);
    }
    vec2 turned=lies!=across?in1.yx:in1;
    if(leans!=lean)turned.x=-turned.x;
    if(pick.z<.5)turned=-turned;
    #else
    vec2 cell=floor(pick.xy*4.),turned=in1;
    #endif
    vec2 spot=(cell+.5+turned*.996)/4.;
    // The tile's edges must not count as distance, or a blurred line
    // is drawn round each one.
    vec2 gx=dFdx(q)*.21,gy=dFdy(q)*.21;
    #if __VERSION__>=300
    if(lies!=across){gx=gx.yx;gy=gy.yx;}
    if(leans!=lean){gx.x=-gx.x;gy.x=-gy.x;}
    #endif
    #if __VERSION__>=300
    vec3 yarn=textureGrad(carpetMap,spot,gx,gy).rgb;
    #else
    vec3 yarn=texture2D(carpetMap,spot).rgb;
    #endif
    // The picture's lines are broader and brighter than the real ones.
    // Under the room's cream light they are nearer black than blue, and
    // the ground about them is as dark as in Paul's photos.
    yarn*=mix(vec3(.62),vec3(.60,.46,.28),smoothstep(.015,.06,yarn.b-yarn.r));
    yarn*=1.03-.30*smoothstep(.07,.20,dot(yarn,vec3(.3,.55,.15)));
    // Seams between tiles: a hairline, gone in the distance.
    vec2 rim=.5-abs(in1);
    float seam=1.-smoothstep(.0015,.0045,min(rim.x,rim.y));
    yarn*=1.-.28*seam*(1.-smoothstep(.002,.008,length(fwidth(q))));
    albedo=mix(yarn,vec3(dot(yarn,vec3(.3,.55,.15))),.12)*vec3(.91,.95,1.10);
  }
  // Small lettering is cut from flat shapes (stage.py::small_print). Once a
  // stroke is thinner than a pixel, some of it lands on the screen and some
  // doesn't, and a label turns to crumbs. Let it pale into the card it is
  // printed on instead, as print does across a room. (The moving preview has
  // paint.a and no kind.)
  if(paint.a>.1&&paint.a<.4){
    vec3 step16=floor(fract(coords.x*4096.*vec3(1./4096.,1./256.,1./16.))*16.)/15.;
    float stroke=coords.y*.05*.10,pixel=length(fwidth(at))*.71;
    albedo=mix(albedo,step16*step16,.86*(1.-smoothstep(.40,1.15,stroke/max(pixel,1e-6))));
  }
`;
// What hands, cloths, sleeves and chair backs leave behind. Mostly in the
// shine: a used tabletop is clean from above and marked against the light.
export const detail = `
  // A satin school door is sprayed, not waxed by hand: the set's patchy
  // polish turns to camouflage in a flashlight, so take most of it back.
  if(family==1)rough-=.082*(noise3(local*11.)-.5);
  if(family==20){
    vec2 q=abs(n.y)>.6?at.xz:abs(n.x)>.6?at.zy:at.xy;
    // Fingerprints, cloth arcs, cup rings and scratches, laid twice at
    // sizes that don't divide, so no table shows the picture's repeat.
    float haze=noise3(vec3(q*3.4,7.));
    float marks=max(texture2D(smudgeMap,q*1.31).r,
      .8*texture2D(smudgeMap,mat2(-.59,.81,-.81,-.59)*q*.93+.37).r);
    rough+=.32*marks+.10*(haze-.5);
    albedo*=1.+.02*(haze-.5)-(n.y>.6?.10:.045)*marks;
    // The pressed texture of the laminate itself.
    height+=.000012*noise3(local*900.)*resolve(.0011,footprint);
  }else if(family==21){
    // Moulded shells: a fine leathery grain, polished where people sit.
    float a=noise3(local*760.),b=noise3(local*1500.+3.);
    float pebble=(a*.65+b*.35)*resolve(.0013,footprint);
    float worn=smoothstep(.35,.75,noise3(local*9.));
    height+=.00005*pebble;
    // Any more wear than this shows as blotches of reflected ceiling.
    rough=coat.x+.006*(.5-worn)+.05*(1.-resolve(.0013,footprint));
    float scuff=smoothstep(.93,.99,noise3(vec3(local.x*30.,local.y*330.,local.z*30.)+8.))*resolve(.003,footprint);
    albedo=mix(albedo,vec3(dot(albedo,vec3(.33)))+.10,.05*scuff);
  }else if(family==22){
    // Rolled paint: a low stipple, lap marks you only half see, and dull
    // scuffs at the height of chair backs, bags and shoes.
    vec2 q=abs(n.x)>.6?at.zy:at.xy;
    float stipple=noise3(at*420.)*.6+noise3(at*880.)*.4;
    height+=.00013*stipple*resolve(.0024,footprint);
    // The painted wall's own picture, twice over at unlike sizes so its
    // patches and scuffs don't line up into a pattern.
    float rolled=texture2D(wallMap,q*.667).r-.5
      +.7*(texture2D(wallMap,mat2(-1.,0.,0.,1.)*q*.41+.23).r-.5);
    float cloud=noise3(vec3(q*1.1,5.))-.5;
    albedo*=1.+.13*rolled+.020*cloud;
    height+=.00010*rolled*resolve(.003,footprint);
    float low=smoothstep(1.1,.25,at.y);
    float mark=smoothstep(.70,.90,noise3(vec3(q.x*5.,q.y*38.,6.)))*smoothstep(.5,.75,noise3(vec3(q.x*1.3,q.y*3.,8.)));
    albedo*=1.-vec3(.022,.024,.026)*mark*low-vec3(.03,.033,.042)*low*(.4+noise3(vec3(q*2.7,3.)));
  }else if(family==23){
    float pebble=noise3(local*1150.)*resolve(.0009,footprint);
    height+=.00003*pebble;
    float dust=noise3(local*7.);
    // Little enough that the shine never drops out (the set stops drawing
    // one at .62): a full smudge left black holes in a flashlight's glare.
    rough+=.05*(dust-.5)+.05*texture2D(smudgeMap,(abs(n.y)>.6?at.xz:abs(n.x)>.6?at.zy:at.xy)*1.7).r;
    albedo+=.007*smoothstep(.4,.8,dust)*max(0.,n.y);
  }else if(family==26){
    // Heavy basket-woven cloth: the threads stand up, and the sheen goes
    // where people's arms have been.
    vec2 q=abs(n.y)>.6?at.xz:abs(n.x)>.6?at.zy:at.xy;
    height+=.00026*cloth(q)*resolve(.0011,footprint);
    // Rubbed a shade paler along the arms and the front of the seat.
    albedo*=1.+.16*(noise3(local*6.)-.5)+.08*(noise3(local*21.)-.5);
  }else if(family==28){
    // The lines are woven in, so only the cloth's own threads stand up.
    height+=.00030*dot(texture2D(chairMap,coords.xy/vec2(.44,.495)).rgb,vec3(.3,.55,.15))*resolve(.0011,footprint);
  }else if(family==29){
    // Upholstery vinyl: a pressed leather grain, little plates between fine
    // creases, rubbed smoother where people sit. Two sizes, so that neither
    // reads as a pattern.
    float a=noise3(local*520.),b=noise3(local*1130.+7.);
    float plate=smoothstep(.0,.16,abs(a-.5))*.7+smoothstep(.0,.2,abs(b-.5))*.3;
    height+=.00006*plate*resolve(.0016,footprint);
    float worn=noise3(vec3(local.xz*5.,2.))*max(0.,n.y);
    rough+=.05-.07*worn+.05*(1.-resolve(.0016,footprint));
    albedo*=1.+.09*(noise3(local*4.)-.5)-.10*(1.-plate)*resolve(.0016,footprint);
  }else if(family==9&&n.y>.5&&coords.y>.5){
    // The top of a shelved book: leaves ruled across its thickness, darker
    // where they go down between the covers (books.py::_leaves).
    float thick=(coords.y-.5)*.2,u=coords.x,wide=fwidth(u);
    float leaf=(noise3(vec3(u*2600.,at.z*2.+at.x*2.,3.))-.5)*(1.-smoothstep(.00018,.0005,wide));
    float sewn=(noise3(vec3(u*620.,at.z+at.x,8.))-.5)*(1.-smoothstep(.0007,.002,wide));
    float side=min(u,thick-u);
    albedo*=(1.+.42*leaf+.34*sewn)*(1.-.5*exp(-side*1100.))*vec3(.95,.93,.88);
  }else if(family==24){
    // Loop pile: the bright yarns stand up, with a little fuzz between.
    float yarn=dot(albedo,vec3(.3,.55,.15));
    float fuzz=noise3(local*1900.)*resolve(.0005,footprint);
    height+=.0016*yarn*resolve(.0030,footprint)+.00002*fuzz;
    albedo*=.94+.12*fuzz+.10*(noise3(vec3(at.xz*.9,3.))-.5);
  }
`;

export const finish = `
  // The two banks of winter windows. No spill through the stack partition.
  vec2 northDelta=vec2(at.x-clamp(at.x,9.65,13.15),at.z+9.);
  vec2 eastDelta=vec2(14.29-at.x,at.z-clamp(at.z,-.95,6.3));
  float north=STORM*step(5.12,at.x)/(1.+dot(northDelta,northDelta)*.089);
  float east=STORM*step(0.,at.x)/(1.+dot(eastDelta,eastDelta)*.083);
  vec3 toGlass=vec3(east,.15,-north);
  float windowLight=north+east;
  float skyFacing=max(dot(n,toGlass),0.)+.26*windowLight;
  float incidence=clamp(dot(n,v),0.,1.);
  float grazing=(1.-incidence)*(1.-incidence);
  float value=dot(albedo,vec3(.26,.64,.10));
  float black=1.-smoothstep(.025,.12,value);
  float fill=clamp(dot(light,vec3(.26,.64,.10)),.05,1.2);
  // Snow light through the weave of the roller shades.
  if(abs(coat.x-.85)<.001&&at.y>1.&&(at.x>14.24||at.z<-8.95))
    c+=albedo*vec3(.90,.97,1.05)*STORM*(.72+.10*sin(at.y*9.+at.x+at.z));
  // In the storm light the window glow dies away across the room.
  c*=1.-.42*(1.-lampNow)*max(n.x,0.)*(1.-abs(n.y))*smoothstep(3.,11.,14.3-at.x)*step(-5.86,at.x)*(1.-smoothstep(7.5,10.5,at.z));
  // A ceiling panel with no power is grey plastic, not a dim lamp.
  if(kind>5.5 && kind<6.2) c*=mix(vec3(.78,.80,.83),vec3(1.),lampNow);
  // The camera's toe holds the texture of black cloth even against the
  // white tops. Keep contact shadows and leave the switchable office dark.
  float booth=step(at.x,-5.86)*step(5.4,at.z)*step(at.z,8.65);
  float office=step(at.x,-5.3)*step(-5.7,at.z)*step(at.z,-1.3);
  float bounce=(1.-booth*.62)*(1.-office*(1.-lampNow)*.86);
  c+=vec3(.94,.989,1.10)*bounce*((.003+.007*black)*(.42+.71*fill)+.007*grazing*black);
  c+=vec3(.70,.83,1.02)*skyFacing*(.39*albedo+.008)*(.32+.65*fill);
  // No corner of a lit room is ink: a little always finds its way in.
  c+=albedo*vec3(.95,.98,1.04)*.065*lampNow*bounce*(1.-smoothstep(.0,.12,dot(light,vec3(.26,.64,.10))));
  c*=vec3(1.+.016*fill,1.,.973)+vec3(-.02,.03,.09)*windowLight;
  // A rolling range can't cast permanent shadows on its neighbour.
  // Approximate occlusion inside each 34 cm shelf bay in the range's
  // unrolled coordinates, including the narrow contact at each foot.
  if(local.z< -6.15 && local.z> -8.95 && local.x>-.69 && local.x<3.03 &&
     at.y>.127 && at.y<2.22) {
    float depth=.31-abs(fract((local.x+.69)/.62)-.5)*.62;
    float bay=.466667-abs(fract((-local.z-6.15)/.933333)-.5)*.933333;
    float shelf=mod(local.y-.12,.34);
    float obscure=smoothstep(.0,.15,depth);
    float edgeShade=1.-smoothstep(.012,.12,bay);
    float pocket=1.-smoothstep(.015,.174,.34-shelf);
    float foot=1.-smoothstep(.009,.034,shelf);
    // Only inside the bay: the uprights' and lips' own faces are flush with
    // its front and stand in the open.
    float shade=(.24*edgeShade+.34*pocket+.43*foot)*smoothstep(.004,.03,depth);
    c*=max(.18,1.-(1.-.95*max(n.y,0.))*(shade+.58*obscure));
  }
  if(kind>5.5 && kind<6.2 && at.y>2.85) {
    // Warm centre and dimmer, creamier edges of a prismatic LED diffuser.
    vec2 localPanel=abs(fract(at.xz/.61)-.5);
    float glowAtEdge=smoothstep(.28,.465,max(localPanel.x,localPanel.y));
    albedo*=mix(vec3(.215,.2,.152),vec3(.15,.138,.102),glowAtEdge);
  }
  if(at.y>2.895){
    // Slightly warmer mineral tiles than the painted T-bar, which is drawn
    // here with the light of the tile beside it: a bar 2 cm wide is narrower
    // than a light sample. Its shadow line is filtered by coverage, including
    // at a grazing angle.
    vec2 pitch=abs(fract(at.xz/.61+.5)-.5)*.61;
    vec2 px=clamp(fwidth(at.xz),vec2(.001),vec2(.08));
    vec2 edge=clamp(vec2(.5)+(vec2(.011)-pitch)/px,0.,1.);
    float flange=max(edge.x,edge.y);
    vec2 rim=clamp(vec2(.5)+(vec2(.014)-pitch)/px,0.,1.);
    float line=max(rim.x,rim.y)-flange;
    float cell=hash3(vec3(floor(at.xz/.61),.7));
    float tiles=step(kind,3.)*step(.5,-n.y);
    c*=mix(vec3(1.),vec3(1.02,1.01,1.)*(.962+.069*cell),tiles);
    c=mix(c,c/max(albedo,vec3(.05))*vec3(.80,.80,.79),flange*tiles);
    c*=1.-line*.42*tiles;
    // Only bounced light reaches a ceiling whose lamps are let into it. An
    // eye in the room still reads white tile, over the dark carpet too.
    float up=dot(light,vec3(.26,.64,.10));
    c*=mix(1.,clamp(pow(.76/max(up,.03),.62),1.,2.6),lampNow*tiles);
    c+=vec3(.036,.046,.060)*windowLight;
  }
  if(CLOTH||LINED){
    // Loose fibre ends stand off woven cloth and catch the light where it
    // turns away from you: a seat's edges and arms read as soft and round.
    float rim=grazing*(.35+.65*grazing);
    c+=(mix(albedo,vec3(value),.35)*.85+vec3(.012,.0125,.0135))*rim*fill;
  }
  if(CARPET){
    // The pile's sheen at a low angle, and the snow light in a pool in
    // front of the glass.
    c+=vec3(.024,.027,.033)*fill*grazing;
    c*=1.+vec3(1.0,1.12,1.25)*min(1.,windowLight*.9);
  }
  // Compression-weave backrests and perforations on the folding tables.
  // The projection follows the dominant local axis of the fabric.
  if(kind<.5 && !CLOTH && abs(coat.x-.86)<.002 && black>.9){
    vec2 threads=vec2(abs(n.x)>abs(n.z)?local.z:local.x,local.y)*vec2(290.,221.);
    float detail=1.-smoothstep(.15,.76,max(fwidth(threads.x),fwidth(threads.y)));
    vec2 strand=abs(fract(threads)-.5);
    float holes=(1.-smoothstep(.21,.37,max(strand.x,strand.y)))*detail;
    c+=vec3(.018,.021,.027)*(.55+.56*fill+.75*grazing+.9*skyFacing)*(1.-holes);
    c*=1.-holes*.48;
  }
  if(abs(coat.x-.62)<.001&&abs(coat.y-.35)<.001){
    vec2 dots=vec2(abs(n.x)>abs(n.z)?local.z:local.x,local.y)*74.;
    float footprint=max(fwidth(dots.x),fwidth(dots.y));
    float radius=length(fract(dots)-.5);
    float hole=1.-smoothstep(.185,.32,radius);
    c*=mix(1.-hole*.87,.841,smoothstep(.15,.55,footprint));
  }
`;

// The thin dark line where a glide, a wheel or a table end presses into the
// carpet, or a laptop sits on a desk: tighter than a 25 mm light sample can
// hold. art/kit/grounds.py finds the footprints and cuts each patch off at
// the edge of its table, so this only draws them, all in one draw.
export function contacts(grounds, scene, strength = 1) {
  const vertices = [], edge = [], form = [], faces = [];
  for (const [[x, z, c, s, w, d, corner, tall, height], rings] of grounds) {
    for (const ring of rings) {
      const n = vertices.length / 3;
      for (let i = 0; i < ring.length; i += 2) {
        // The plan's y runs toward -z.
        const u = ring[i] - x, v = ring[i + 1] - z;
        vertices.push(ring[i], height + (height ? .0009 : .0016), -ring[i + 1]);
        edge.push(u * c + v * s, v * c - u * s, w, d);
        form.push(corner, height ? tall : 0);
        if (i > 2) faces.push(n, n + i / 2 - 1, n + i / 2);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("edge", new T.Float32BufferAttribute(edge, 4));
  geo.setAttribute("form", new T.Float32BufferAttribute(form, 2));
  geo.setIndex(faces);
  const mesh = new T.Mesh(geo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    defines: { STRENGTH: strength.toFixed(2) },
    vertexShader: `
      attribute vec4 edge;
      attribute vec2 form;
      varying vec4 foot;
      varying vec2 shape;
      void main(){ foot=edge; shape=form; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      varying vec4 foot;
      varying vec2 shape;
      void main(){
        float d=max(0.,length(max(vec2(0.),abs(foot.xy)-foot.zw+shape.x))-shape.x);
        float shade;
        if(shape.y>0.){
          // On a table: a line under the edge, and a softer shade as wide as
          // the thing is high.
          float high=min(shape.y,.12);
          shade=.42*exp(-d/.0035)+.26*smoothstep(0.,.03,high)*exp(-d/(.006+.22*high));
          shade*=1.-smoothstep(.6,1.,d/min(.13,.03+shape.y));
        }else{
          float size=smoothstep(.01,.2,min(foot.z,foot.w)+.12*max(foot.z,foot.w));
          // A glide or a wire runner only marks the floor right beside it.
          float stout=smoothstep(.003,.035,min(foot.z,foot.w));
          shade=.50*exp(-d/mix(.0055,.011,stout))+mix(.45,1.,stout)*mix(.16,.34,size)*exp(-d/mix(.026,.045,size));
          shade*=1.-smoothstep(.08,.128,d);
        }
        gl_FragColor=vec4(0.,0.,0.,shade*STRENGTH);
      }`,
  }));
  mesh.name = "contacts";
  mesh.raycast = () => {};
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  scene.add(mesh);
  return mesh;
}

// The same shade for things that ride on a moving part, or hang on an upright
// one: a drawer's floor, a cabinet door. Each is [x, y, half width, half
// depth, corner, how high it stands] on the plane of `parent` (its x and -z),
// cut off at `clip`: x0, y0, x1, y1.
export function shadesOn(parent, things, [x0, y0, x1, y1], strength) {
  return contacts(things.map(([x, y, w, d, corner, tall]) => {
    const a = Math.max(x0, x - w - .13), b = Math.max(y0, y - d - .13);
    const c = Math.min(x1, x + w + .13), e = Math.min(y1, y + d + .13);
    return [[x, y, 1, 0, w, d, corner, tall, 1e-6], [[a, b, c, b, c, e, a, e]]];
  }), parent, strength);
}
// And along a cord lying in a loop through `points`, `half` thick.
export function cordShade(parent, points, half, strength) {
  const n = points.length, reach = half + .010;
  const out = points.map((p, i) => {
    const a = points[(i + n - 1) % n], b = points[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[1] - a[1]) / l * reach, (a[0] - b[0]) / l * reach];
  });
  return contacts(points.map((p, i) => {
    const j = (i + 1) % n, q = points[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (q[0] - p[0]) / l, (q[1] - p[1]) / l, 1, half, 0, .012, 1e-6],
      [[p[0] - out[i][0], p[1] - out[i][1], p[0] + out[i][0], p[1] + out[i][1], q[0] + out[j][0], q[1] + out[j][1], q[0] - out[j][0], q[1] - out[j][1]]]];
  }), parent, strength);
}

// The same line under the rolling stacks. They travel, so it rides along with
// each one instead of lying in the room.
export function rangeShade(parts) {
  const at = new T.Vector3();
  for (let i = 0; parts["range-" + i]; i++) {
    const range = parts["range-" + i], foot = new T.Box3();
    range.updateWorldMatrix(true, true);
    range.traverse((mesh) => {
      const points = mesh.isMesh && mesh.geometry.attributes.position;
      for (let k = 0; points && k < points.count; k++)
        if (at.fromBufferAttribute(points, k).applyMatrix4(mesh.matrixWorld).y < .05) foot.expandByPoint(at);
    });
    if (foot.isEmpty()) continue;
    const x = (foot.min.x + foot.max.x) / 2, y = -(foot.min.z + foot.max.z) / 2;
    const w = (foot.max.x - foot.min.x) / 2, d = (foot.max.z - foot.min.z) / 2, a = w + .13, b = d + .13;
    const line = contacts([[[x, y, 1, 0, w, d, .004, 0, 0], [[x - a, y - b, x + a, y - b, x + a, y + b, x - a, y + b]]]], range);
    line.name = "range-" + i;
    range.attach(line);
    // Over the steel rails they run on, or those shone on through the shade.
    line.position.y += .0115;
  }
}

// Gentle scatter at the edge of each bright panel, in one draw. Use the
// actual lens triangles so no stray highlights appear over vents, the
// half wall, or the gaps left for columns. The office is on its own switch.
export function panelLight(parts, uniforms) {
  function strips(group) {
    const byCentre = new Map();
    group.traverse(obj => {
      if (!obj.isMesh) return;
      const {position,pigment,normal} = obj.geometry.attributes;
      const index = obj.geometry.index;
      for (let i=0; i<index.count; i+=3) {
        const a = index.getX(i);
        if (pigment.getW(a)<3.5 || normal.getY(a)>-.95 || position.getY(a)<2.85) continue;
        const points = [a,index.getX(i+1),index.getX(i+2)];
        const x = points.map(p=>position.getX(p)), z = points.map(p=>position.getZ(p));
        const x0 = Math.min(...x), x1 = Math.max(...x), z0 = Math.min(...z), z1 = Math.max(...z);
        if (x1-x0<.50 || z1-z0<.50) continue;
        byCentre.set([x0,z0].map(v=>v.toFixed(2)).join(),[x0,x1,z0,z1]);
      }
    });
    const vertices = [], uv = [], faces = [];
    for (const [x0,x1,z0,z1] of byCentre.values()) {
      const n = vertices.length/3;
      const x = (x0+x1)/2, z = (z0+z1)/2;
      const w = (x1-x0)/2, d = (z1-z0)/2;
      for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
        vertices.push(x+(w+.25)*a,2.869,z+(d+.25)*b);
        uv.push(a*(w+.25),b*(d+.25),w,d);
      }
      faces.push(n,n+1,n+2,n,n+2,n+3);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute("edge",new T.Float32BufferAttribute(uv,4));
    geo.setIndex(faces);
    const mat = new T.ShaderMaterial({
      transparent:true, depthWrite:false, blending:T.AdditiveBlending,
      uniforms:{grid:uniforms.grid, lamp:uniforms.lamp},
      vertexShader:`
        attribute vec4 edge;
        varying vec4 diffuser;
        varying vec3 at;
        void main() {
          diffuser=edge;
          at=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec4 diffuser;
        varying vec3 at;
        ${power.replace("uniform float grid;","uniform float grid;uniform float lamp;")}
        void main() {
          vec2 outside=max(vec2(0.),abs(diffuser.xy)-diffuser.zw);
          float d=length(outside);
          float glow=.23*exp(-36.*d)+.082*exp(-12.*d);
          gl_FragColor=vec4(1.,.945,.803,glow*lampHere()*(1.-smoothstep(.18,.25,d)));
        }`,
    });
    const bloom = new T.Mesh(geo,mat);
    bloom.frustumCulled = false;
    group.add(bloom);
    return bloom;
  }
  strips(parts.lights);
  strips(parts["office-light"]);
}

// The bare lamps of the battery units bloom a little to eyes used to the
// dark. One soft sprite each, found from the lens triangles themselves; a
// head glares most down its own beam.
export function standbyGlow(parts, uniforms) {
  const spots = [];
  const gather = (group, reach, lens) => group?.traverse(obj => {
    if (!obj.isMesh) return;
    const { position, pigment, normal } = obj.geometry.attributes;
    const at = new T.Vector3(), face = new T.Vector3();
    for (let i = 0; i < position.count; i++) {
      if (!lens(pigment.getW(i))) continue;
      at.fromBufferAttribute(position, i);
      face.fromBufferAttribute(normal, i);
      let spot = spots.find(q => q.at.distanceTo(at) < reach);
      if (!spot) spots.push(spot = { at: at.clone(), lo: at.clone(), hi: at.clone(), facing: new Map() });
      spot.lo.min(at); spot.hi.max(at);
      // A head looks down, and its flat lens has the most corners that
      // share one normal.
      if (face.y > -.05) continue;
      const key = face.toArray().map(v => v.toFixed(2)).join(), seen = spot.facing.get(key);
      if (seen) seen.count++;
      else spot.facing.set(key, { count: 1, face: face.toArray() });
    }
  });
  gather(parts.emergency, .095, kind => kind > 6.3 && kind < 6.5);
  const at = [], face = [], tint = [];
  for (const q of spots) {
    q.lo.add(q.hi).multiplyScalar(.5);
    at.push(...q.lo);
    face.push(...[...q.facing.values()].sort((a, b) => b.count - a.count)[0].face);
    tint.push(1, .90, .74);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  geo.setAttribute("face", new T.Float32BufferAttribute(face, 3));
  geo.setAttribute("tint", new T.Float32BufferAttribute(tint, 3));
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { grid: uniforms.grid },
    vertexShader: `
      attribute vec3 face;
      attribute vec3 tint;
      uniform float grid;
      varying vec3 colour;
      void main(){
        vec3 toEye=normalize(cameraPosition-position);
        float beam=max(0.,dot(face,toEye));
        colour=tint*(.16+.84*beam*beam)*(1.-.85*grid);
        // Stand just clear of the housing, so it isn't cut in half.
        vec4 p=viewMatrix*vec4(position+toEye*.09,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=min(900.,GLOW_PX/max(.4,-p.z));
      }`.replace("GLOW_PX", "HEIGHT*projectionMatrix[1][1]*.5*.95"),
    fragmentShader: `
      varying vec3 colour;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float glow=.80*exp(-r*13.)+.42*exp(-r*4.2);
        gl_FragColor=vec4(colour*glow*(1.-smoothstep(.62,1.,r)),1.);
      }`,
  });
  const height = { value: 720 };
  mat.uniforms.HEIGHT = height;
  mat.vertexShader = "uniform float HEIGHT;" + mat.vertexShader;
  const glow = new T.Points(geo, mat);
  glow.name = "standby-glow";
  glow.frustumCulled = false;
  glow.onBeforeRender = renderer => { height.value = renderer.getRenderTarget()?.height ?? renderer.domElement.height; };
  parts.lights.add(glow);
  return glow;
}

// A distant view is projected by the ray through the glass, not mapped
// to a plane a few centimetres behind a sash. Walk sideways and foreground
// frames pass the trees. Both views use the existing anonymised winter art.
export function winterWindows(scene, view, uniforms) {
  view.colorSpace = T.SRGBColorSpace;
  view.wrapS = T.MirroredRepeatWrapping;
  const panel = (x,z,yaw) => {
    const mat = new T.ShaderMaterial({
      uniforms:{trees:{value:view},east:{value:yaw!==0},seconds:uniforms.seconds},
      vertexShader: `
        varying vec3 point;
        void main(){
          vec4 p=modelMatrix*vec4(position,1.);
          point=p.xyz;
          gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader: `
        uniform sampler2D trees;
        uniform bool east;
        uniform float seconds;
        varying vec3 point;
        float speck(vec2 p){
          p=fract(p*vec2(.1031,.1127));
          p+=dot(p,p.yx+19.19);
          return fract((p.x+p.y)*p.x);
        }
        float gust(vec2 p){
          vec2 i=floor(p),f=fract(p);
          f=f*f*(3.-2.*f);
          return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),mix(speck(i+vec2(0.,1.)),speck(i+vec2(1.)),f.x),f.y);
        }
        // One sheet of falling snow a set way out from the glass, measured
        // in metres so a flake keeps its size: it grows as you walk up to
        // the window and thins to a shimmer from across the room. A flake
        // to a cell. The wind leans the sheet over, and a flake smears a
        // little along the way it falls. Each column of cells falls at its
        // own pace, so no two keep formation.
        float flakes(vec2 p,float cell,float size,float fall,float lean){
          p.x+=p.y*lean+seconds*fall*lean*.35;
          p/=cell;
          float lane=floor(p.x);
          p.y+=seconds*fall/cell*(.78+.44*speck(vec2(lane,cell*77.)));
          vec2 id=vec2(lane,floor(p.y)),f=fract(p)-.5;
          float r=speck(id+cell*911.);
          vec2 middle=vec2(speck(id+3.7)-.5,speck(id+8.1)-.5)*vec2(.7,.6);
          middle.x+=.08*sin(seconds*(1.+2.*r)+r*40.);
          float wide=size/cell*mix(.55,1.5,pow(speck(id+5.9),2.5));
          // Every flake tumbles its own way: some smear long, some hang.
          vec2 off=f-middle;
          float own=speck(id+6.3);
          off.x+=off.y*(own-.5)*1.1;
          float d=length(off*vec2(1.,mix(.48,.95,speck(id+4.4))));
          float blur=max(fwidth(p.x),wide*.7);
          // Keep the light of a flake thinner than a pixel, not its size.
          float faint=min(1.,wide*2./blur);
          return step(.26,r)*faint*mix(.38,1.,own)*(1.-smoothstep(max(0.,wide-blur*.5),wide+blur*.7,d));
        }
        void main(){
          vec3 ray=normalize(point-cameraPosition);
          float offset=east?cameraPosition.z-2.675:cameraPosition.x-11.4;
          float horizontal=east?ray.z:ray.x;
          float angle=asin(clamp(horizontal,-1.,1.));
          // The picture is wide enough to fill the whole view from a chair by
          // the window. From across the room the opening shows a sliver of
          // that, a blur of twigs, so it draws in as you back away and the
          // window keeps showing trees, lot and snow. One scale for a whole
          // window, so nothing in it bends.
          float back=east?abs(point.x-cameraPosition.x):abs(point.z-cameraPosition.z);
          float away=smoothstep(2.,13.,back);
          float u=.49+(east?-1.:1.)*(.35*mix(1.,2.3,away)*angle+.022*offset);
          float v=mix(.51,.43,away)+.04*(cameraPosition.y-1.53)+ray.y*1.25*mix(1.,2.3,away);
          vec3 vista=texture2D(trees,vec2(u,clamp(v,.004,.996))).rgb;
          vec3 snow=vec3(.90,.95,1.);
          vec3 sky=vec3(.72,.84,.96);
          // Diffuse light off snow fills in the branches. Away from
          // the horizon the image gives way to sky and the snowfield.
          vec3 c=vista*vec3(1.30,1.46,1.62)+vec3(.13,.17,.21);
          c=mix(c,snow,1.-smoothstep(.015,.19,v));
          c=mix(c,sky,smoothstep(.86,.99,v));
          // Snow in the air: the trees thin out to a blue-grey nothing.
          float grey=dot(c,vec3(.3,.55,.15));
          vec3 storm=vec3(.565,.622,.690);
          // Squalls drift across the lot: the far side comes and goes.
          vec2 drift=vec2(angle*3.2+seconds*.11,ray.y*5.-seconds*.02);
          float squall=.6*gust(drift)+.4*gust(drift*2.3+seconds*.07);
          float haze=clamp(.60+.40*squall+.14*smoothstep(.4,.8,v),0.,.965);
          c=mix(mix(vec3(grey),c,.42)*vec3(.84,.91,1.),storm,haze);
          float lean=.55+.5*gust(vec2(seconds*.09,3.));
          // The falling snow hangs in sheets behind the glass, each with
          // its own true parallax.
          vec2 here=vec2(east?point.z:point.x,point.y);
          vec2 slope=vec2(horizontal,ray.y)/max(.05,abs(east?ray.x:ray.z));
          float far=max(max(flakes(here+slope*26.,.50,.026,1.4,lean)*.40,
            flakes(here+slope*17.+2.3,.36,.021,1.3,lean)*.46),
            flakes(here+slope*8.+3.7,.21,.0135,1.25,lean)*.58);
          float close=max(flakes(here+slope*3.2+7.1,.17,.0085,1.1,lean*1.1)*.7,
            flakes(here+slope*.9+1.3,.125,.0055,1.,lean*1.25)*.8);
          // White against the trees, all but lost against snow and sky.
          c=mix(c,vec3(.90,.94,.98),far*(.7+.5*squall));
          c=mix(c,vec3(.95,.97,1.),close);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    });
    const pane = new T.Mesh(new T.PlaneGeometry(16,6),mat);
    pane.name = "window";
    pane.position.set(x,1.54,z);
    pane.rotation.y = yaw;
    scene.add(pane);
  };
  panel(11.4,-9.34,0);
  panel(14.63,2.675,-Math.PI/2);
}
