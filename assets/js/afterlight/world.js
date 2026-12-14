import * as T from "../../vendor/three.module.min.js";
import { loadSet } from "../archiveModel.js";

const sky = "assets/afterlight/sound.webp";

// The glass stays in the frame while the horizon stays at infinity.
// Separate moving rivulets, wavelets and the light on the tower.
function storm(scene, photo) {
  const uniforms = {
    photo: { value: photo },
    time: { value: 0 },
    signal: { value: 0 },
  };
  const window = new T.Mesh(new T.PlaneGeometry(5.25, 1.88), new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 world;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      uniform sampler2D photo;
      uniform float time, signal;
      varying vec3 world;
      float hash(vec2 u){return fract(sin(dot(u,vec2(71.19,199.6)))*4391.879);}
      vec2 drop(vec2 u, float t){
        float seed=hash(vec2(floor(u.x),3.));
        u.y+=t*(.22+seed*.85);
        float h=hash(floor(u));
        vec2 d=fract(u)-.18-.64*vec2(h,fract(h*11.));
        d.y*=.66;
        return d*(1.-smoothstep(.005,.091,length(d)))*step(.36,h);
      }
      void main(){
        vec3 v=normalize(world-cameraPosition);
        vec2 p=vec2(.359,.604)+vec2(atan(v.x,-v.z)*.46,asin(v.y)*.76);
        vec2 q=world.xy;
        q.x-=q.y*.13;
        vec2 drip=drop(q*vec2(23.,15.),time)+drop(q*vec2(49.,36.),0.);
        p+=drip*.14;
        float sea=1.-smoothstep(.1,.48,p.y);
        p.y+=sea*.002*sin(p.x*62.+time*1.4+sin(p.y*320.));
        vec2 uv=abs(fract((p+1.)*.5)*2.-1.);
        uv.x=max(.003,p.x<0.?uv.x*.16:uv.x);
        vec3 c=texture2D(photo,uv).rgb*1.54+vec3(.008,.016,.025);
        c*=1.+sea*.19*sin(p.y*604.+sin(p.x*102.)+time*2.);
        c+=max(0.,drip.y)*1.68;
        vec2 lamp=(p-vec2(.1815,.708))*vec2(1.5,1.);
        c+=vec3(1.,.74,.38)*signal*.00016/(dot(lamp,lamp)+.00001);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }));
  window.position.set(0, 1.82, -3.412);
  scene.add(window);
  return uniforms;
}

export async function world(canvas) {
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:false});
  const scene = new T.Scene();
  scene.background = new T.Color(0x14202a);
  const camera = new T.PerspectiveCamera(59, 1, .023, 48);
  camera.rotation.order="YXZ";
  const set = await loadSet(scene, false, Math.min(8,renderer.capabilities.getMaxAnisotropy()), {
    mesh:"assets/afterlight/station.bin", sky, defines:{ OPTICS:1 },
  });
  const rain = storm(scene, set.harbour);
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2500000/(w*h))));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener("resize",resize);
  function draw(t) {
    set.uniforms.seconds.value=rain.time.value=t;
    renderer.render(scene,camera);
  }
  return { ...set, camera, scene, draw, renderer, rain };
}
