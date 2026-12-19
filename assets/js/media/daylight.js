// Lighting local to the media center. The first bounce, the mullions and
// the east roller shades are baked. Broad window reflections and the
// response of dark materials to that light need the viewing direction.
import * as T from "../../vendor/three.module.min.js";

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
  // The camera's toe holds the texture of black cloth even against the
  // white tops. Keep contact shadows and leave the switchable office dark.
  float booth=step(at.x,-5.86)*step(5.4,at.z)*step(at.z,8.65);
  float office=step(at.x,-5.3)*step(-5.7,at.z)*step(at.z,-1.3);
  float bounce=(1.-booth*.62)*(1.-office*(1.-lamp)*.86);
  c+=vec3(.94,.989,1.10)*bounce*((.003+.007*black)*(.42+.71*fill)+.007*grazing*black);
  c+=vec3(.52,.77,1.18)*skyFacing*(.39*albedo+.008)*(.32+.65*fill);
  c*=vec3(1.+.016*fill,1.,.973)+vec3(-.065,.066,.23)*windowLight;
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
    c+=vec3(.028,.046,.081)*windowLight;
  }
  if(at.y<.002&&kind>1.5&&kind<2.5&&coords.x<.25&&coords.y>.75){
    // Short-pile charcoal carpet, with brushed fibres and quieter seams.
    c=mix(c,vec3(.074,.075,.081)*fill,.23);
    c+=vec3(.024,.029,.037)*fill*grazing;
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

// A distant view is projected by the ray through the glass, not mapped
// to a plane a few centimetres behind a sash. Walk sideways and foreground
// frames pass the trees. Both views use the existing anonymised winter art.
export function winterWindows(scene, view) {
  view.colorSpace = T.SRGBColorSpace;
  view.wrapS = T.MirroredRepeatWrapping;
  const panel = (x,z,yaw) => {
    const mat = new T.ShaderMaterial({
      uniforms:{trees:{value:view},east:{value:yaw!==0}},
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
        varying vec3 point;
        void main(){
          vec3 ray=normalize(point-cameraPosition);
          float offset=east?cameraPosition.z-2.675:cameraPosition.x-11.4;
          float horizontal=east?ray.z:ray.x;
          float angle=asin(clamp(horizontal,-1.,1.));
          float u=.49+(east?-1.:1.)*(.35*angle+.022*offset);
          float v=.51+.04*(cameraPosition.y-1.53)+ray.y*1.25;
          vec3 vista=texture2D(trees,vec2(u,clamp(v,.004,.996))).rgb;
          vec3 snow=vec3(.82,.912,1.);
          vec3 sky=vec3(.54,.794,1.);
          // Diffuse light off snow fills in the branches. Away from
          // the horizon the image gives way to sky and the snowfield.
          vec3 c=vista*vec3(1.12,1.47,1.80)+vec3(.108,.178,.263);
          c=mix(c,snow,1.-smoothstep(.015,.19,v));
          c=mix(c,sky,smoothstep(.86,.99,v));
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
