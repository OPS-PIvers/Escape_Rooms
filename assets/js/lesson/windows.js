// Looking back through the school windows. The interior is a still taken
// in this room. It slides with the eye behind a separate reflection of
// the eastern field. Frost is densest where the putty meets the glass.
import * as T from "../../vendor/three.module.min.js";
import { mesh, add } from "../kit/craft.js";
import { asset } from "../archiveModel.js";
import { WINGS } from "./schoolhouse.js";

export async function panes(scene) {
  const room = await new T.TextureLoader().loadAsync(asset("assets/lesson/panes.webp"));
  room.colorSpace = T.SRGBColorSpace;
  const material = new T.ShaderMaterial({
    uniforms: { sky: { value: scene.background }, room: { value: room }, lit: { value: 1 } },
    vertexShader: `
      varying vec3 world;
      varying vec2 pane;
      void main() {
        pane = uv;
        world = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `
      uniform sampler2D sky, room;
      uniform float lit;
      varying vec3 world;
      varying vec2 pane;
      float noise(vec2 p) {
        vec3 p3=fract(vec3(p.xyx)*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float grain(vec2 p) {
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(noise(i),noise(i+vec2(1.,0.)),f.x),mix(noise(i+vec2(0.,1.)),noise(i+1.),f.x),f.y);
      }
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        vec3 reflected=reflect(ray,vec3(0.,0.,1.));
        vec2 light=vec2(atan(reflected.z,reflected.x)*.15915494,asin(reflected.y)*.31830989)+.5;
        vec2 inside=vec2(.5-world.x*.062,(world.y-1.)*.27+.19)+vec2(-.205,.292)*ray.xy;
        vec2 id=fract(pane*vec2(3.,4.));
        vec2 edge=min(id,1.-id)*vec2(.67,1.);
        float salt=grain(world.xy*275.);
        float drop=grain(world.xy*24.);
        float ice=1.-smoothstep(0.,.12+.06*drop,min(edge.x,edge.y)+.086*(salt-.5));
        vec3 day=texture2D(sky,light+.004*(drop-.5)).rgb;
        vec3 night=texture2D(room,clamp(inside,.02,.98)).rgb*vec3(1.72,1.29,.88)*lit+vec3(.045,.012,.004)*(.2+.8*lit);
        vec3 color=mix(night,day,.16+.55*pow(1.-abs(ray.z),2.));
        color=mix(color,vec3(.61,.72,.86),ice*(.12+.5*drop*salt)+.044*salt);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  // Only Room 4 still has its lamps on. The other classrooms are dark.
  const dark = material.clone();
  dark.uniforms = { ...material.uniforms, lit: { value: 0.07 } };
  const pane = new T.PlaneGeometry(1.2, 2.064);
  const glaze = (mat, x, z) => (add(scene, mesh(pane, mat), x, 2.06, z).rotation.y = Math.PI);
  for (const x of [-3.93, -2.03, 2.03, 3.93]) glaze(material, x, 5.79);
  for (const x of WINGS.windows) for (const side of [-1, 1]) glaze(dark, side * x, WINGS.z - 0.21);
}
