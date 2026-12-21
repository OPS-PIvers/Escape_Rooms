// Lighting local to the media center. The first bounce, the mullions and
// the east roller shades are baked. Broad window reflections and the
// response of dark materials to that light need the viewing direction.
import * as T from "../../vendor/three.module.min.js";

// The ceiling runs in banks from west to east. `grid` is how far the power
// has come back (0 dark, 1 all lit), so the light crosses the room as it
// returns. A panel is on or off; the floor under a bank's edge is between.
export const power = `
// A flashlight with a hot centre, a wide spill and a little bounce off
// whatever it hits. It is stopped down close up, as eyes would do.
#define TORCH_BEAM(c,f,d2) ((.78*smoothstep(.925,.997,c)+.29*smoothstep(.72,.955,c))*max(.05,f)*17./(8.5+d2)+.055/(1.+.12*d2))
// Lanterns and emergency lamps count for little once the banks are on.
#define STANDING (1.-.5*lampNow)
uniform float grid;
float lampHere(){
  vec2 inside=step(vec2(-9.,-5.7),at.xz)*step(at.xz,vec2(-5.3,-1.3));
  float x=at.y>2.84?floor((at.x-.305)/2.44+.5)*2.44+.305:at.x;
  float place=clamp((x+9.4)/24.4,0.,1.);
  return smoothstep(place,place+.13,grid*1.14)*(inside.x*inside.y>.5?lamp:1.);
}`;

export const finish = `
  // The two banks of winter windows. No spill through the stack partition.
  vec2 northDelta=vec2(at.x-clamp(at.x,9.65,13.15),at.z+9.);
  vec2 eastDelta=vec2(14.29-at.x,at.z-clamp(at.z,-.95,6.3));
  float north=step(5.12,at.x)/(1.+dot(northDelta,northDelta)*.089);
  float east=step(0.,at.x)/(1.+dot(eastDelta,eastDelta)*.083);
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
    c+=albedo*vec3(.90,.97,1.05)*(.62+.10*sin(at.y*9.+at.x+at.z));
  // A ceiling panel with no power is grey plastic, not a dim lamp.
  if(kind>5.5 && kind<6.2) c*=mix(.4,1.,lampNow);
  // The camera's toe holds the texture of black cloth even against the
  // white tops. Keep contact shadows and leave the switchable office dark.
  float booth=step(at.x,-5.86)*step(5.4,at.z)*step(at.z,8.65);
  float office=step(at.x,-5.3)*step(-5.7,at.z)*step(at.z,-1.3);
  float bounce=(1.-booth*.62)*(1.-office*(1.-lampNow)*.86);
  c+=vec3(.94,.989,1.10)*bounce*((.003+.007*black)*(.42+.71*fill)+.007*grazing*black);
  c+=vec3(.70,.83,1.02)*skyFacing*(.39*albedo+.008)*(.32+.65*fill);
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
    float shade=.24*edgeShade+.34*pocket+.43*foot;
    c*=max(.18,1.-(1.-.95*max(n.y,0.))*(shade+.58*obscure));
  }
  if(kind>5.5 && kind<6.2 && at.y>2.85) {
    // Warm centre and slightly cooler edges of a prismatic LED diffuser.
    vec2 localPanel=abs(fract(at.xz/.61)-.5);
    float glowAtEdge=smoothstep(.28,.465,max(localPanel.x,localPanel.y));
    albedo*=mix(vec3(1.,.93,.764),vec3(.57,.61,.644),glowAtEdge);
  }
  if(at.y>2.895){
    // Slightly warmer mineral tiles than the painted T-bar. The dark
    // shadow line is filtered by coverage, including at a grazing angle.
    vec2 pitch=abs(fract(at.xz/.61+.5)-.5)*.61;
    vec2 px=clamp(fwidth(at.xz),vec2(.001),vec2(.08));
    vec2 edge=clamp(vec2(.5)+(vec2(.011)-pitch)/px,0.,1.);
    float flange=max(edge.x,edge.y);
    vec2 rim=clamp(vec2(.5)+(vec2(.014)-pitch)/px,0.,1.);
    float line=max(rim.x,rim.y)-flange;
    float cell=hash3(vec3(floor(at.xz/.61),.7));
    c*=vec3(.675,.675,.682)*(.962+.069*cell);
    c*=1.-line*.48-flange*.055;
    c+=vec3(.036,.046,.060)*windowLight;
  }
  if(at.y<.002&&kind>1.5&&kind<2.5&&coords.x<.25&&coords.y>.75){
    // Short-pile charcoal carpet, with brushed fibres and quieter seams.
    c=mix(c,vec3(.074,.075,.081)*fill,.23);
    c+=vec3(.024,.029,.037)*fill*grazing;
    // The real tiles are a greyer blue, and they catch the snow light in
    // a pool in front of the glass.
    c=mix(c,vec3(dot(c,vec3(.3,.55,.15))),.38);
    c*=1.+vec3(1.0,1.12,1.25)*min(1.,windowLight*.9);
  }
  // Compression-weave backrests and perforations on the folding tables.
  // The projection follows the dominant local axis of the fabric.
  if(kind<.5 && abs(coat.x-.86)<.002 && black>.9){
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
    c*=mix(1.-hole*.87,.841,smoothstep(.19,.87,footprint));
  }
`;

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
        // One sheet of falling snow, a flake to a cell. The wind leans it
        // over, and a flake smears a little along the way it falls. Each
        // column of cells falls at its own pace, so no two keep formation.
        float flakes(vec2 p,float size,float fall,float lean,float soft){
          p.x+=p.y*lean+seconds*fall*lean*.35;
          p/=size;
          float lane=floor(p.x);
          p.y+=seconds*fall/size*(.78+.44*speck(vec2(lane,size*77.)));
          vec2 id=vec2(lane,floor(p.y)),f=fract(p)-.5;
          float r=speck(id+size*911.);
          vec2 middle=vec2(speck(id+3.7)-.5,speck(id+8.1)-.5)*vec2(.66,.5);
          middle.x+=.1*sin(seconds*(1.+2.*r)+r*40.);
          float wide=mix(.05,.15,r*r);
          float d=length((f-middle)*vec2(1.,.55));
          float blur=max(fwidth(p.x),soft);
          // Keep the light of a flake thinner than a pixel, not its size.
          float faint=min(1.,wide*2.2/blur);
          return step(size>.02?.56:.38,r)*faint*(1.-smoothstep(wide-blur*.5,wide+blur,d));
        }
        void main(){
          vec3 ray=normalize(point-cameraPosition);
          float offset=east?cameraPosition.z-2.675:cameraPosition.x-11.4;
          float horizontal=east?ray.z:ray.x;
          float angle=asin(clamp(horizontal,-1.,1.));
          float u=.49+(east?-1.:1.)*(.35*angle+.022*offset);
          float v=.51+.04*(cameraPosition.y-1.53)+ray.y*1.25;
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
          vec3 storm=vec3(.64,.70,.765);
          // Squalls drift across the lot: the far side comes and goes.
          vec2 drift=vec2(angle*3.2+seconds*.11,ray.y*5.-seconds*.02);
          float squall=.6*gust(drift)+.4*gust(drift*2.3+seconds*.07);
          float haze=clamp(.40+.42*squall+.16*smoothstep(.4,.8,v),0.,.93);
          c=mix(mix(vec3(grey),c,.42)*vec3(.84,.91,1.),storm,haze);
          vec2 air=vec2(angle,ray.y);
          float lean=.34+.3*gust(vec2(seconds*.09,3.));
          // From across the room only the distant snow is in view.
          float near=1.-smoothstep(2.,7.5,distance(point,cameraPosition));
          float far=max(flakes(air,.0075,.055,lean,.12)*.34,flakes(air+.37,.0125,.10,lean,.10)*.46);
          float close=max(flakes(air+.71,.024,.20,lean*1.1,.09)*.66*mix(.35,1.,near),
            flakes(air+1.3,.062,.46,lean*1.25,.16)*.42*near);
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
