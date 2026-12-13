// Physical positions here match the lights, curtain pleats and glazing in
// art/night_shift/room.py. Effects stay anchored as the camera turns.
import * as T from "../vendor/three.module.min.js";
const rainShader = `
uniform sampler2D harbour;
uniform float seconds;
varying vec3 wall;
vec2 randomPair(vec2 a){
  vec3 p = fract(a.xyx * vec3(.1031,.1030,.0973));
  p += dot(p,p.yzx+33.33);
  return fract((p.xx+p.yz)*p.zy);
}
// Screen-space slopes for beads of water on a vertical pane. The motion
// is quantized into laps so each trickle passes behind the lower rail.
vec3 bead(vec2 cell, float falling) {
  vec2 id=floor(cell);
  vec2 r=randomPair(id);
  vec2 p=fract(cell) - .5 - .58*(r-.5);
  float radius=mix(.028,.139,r.x*r.x);
  p.y *= mix(.79,.53,falling);
  float dist=length(p)/radius;
  vec2 slope=p/radius*(1.-smoothstep(.76,1.,dist));
  float tail=falling*(1.-smoothstep(.0,.026,abs(p.x)))*smoothstep(.0,.08,p.y)*(1.-smoothstep(.08,.5,p.y));
  return vec3(slope,tail);
}
void main(){
  vec2 p=wall.xy;
  float fold=pow(min(1.,abs((p.y-.085)/2.937-.40)*1.89),.66);
  if(abs(p.x)>1.276-.437*fold||abs(abs(p.x)-.531)<.042||
    abs(p.y-1.196)<.039||abs(p.y-2.34)<.041)discard;

  float t=seconds*.24;
  vec2 cell=p*vec2(14.,3.1);
  float lane=randomPair(vec2(floor(cell.x),1.)).x;
  cell.y+=t*(.54+lane)+.115*sin(5.*t+lane*19.);
  cell.x+=sin(p.y*24.)*.026;
  vec3 slope=bead(p*32.,0.)+.83*bead(cell,1.);
  float amount=dot(slope.xy,slope.xy);
  if(amount<.001&&slope.z<.01)discard;
  vec3 view=normalize(wall-cameraPosition);
  vec2 uv=.5+vec2((view.x+.067*(cameraPosition.x+.26))*.84,(view.y-.19+.048*(cameraPosition.y-1.32))*1.34);
  vec3 glass=texture2D(harbour,clamp(uv+.014*slope.xy,.001,.999)).rgb;
  float highlight=pow(max(dot(slope.xy,vec2(-.55,-.835)),.0),5.);
  glass+=vec3(.62,.80,1.)*(highlight*.9+slope.z*.04);
  gl_FragColor=vec4(glass,min(.93,amount*1.9+.44*slope.z));
  #include <colorspace_fragment>
}`;

// A pair of warm, rising filaments that spread and disperse over the cup.
function coffee(wall, seconds) {
  const vapor = new T.Mesh(
    new T.PlaneGeometry(0.195, 0.241),
    new T.ShaderMaterial({
      uniforms: { seconds },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 at;
     void main(){
       at=uv;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
      fragmentShader: `varying vec2 at;uniform float seconds;
     float curl(float k){
       float height=at.y;
       float t=height*6.-seconds*1.7+k*10.;
       float centre=.5+k*.053+.16*height*sin(t+1.4*sin(2.47*height+seconds*.9));
       centre+=.045*height*sin(k+t*3.+cos(t*2.));
       float dx=abs(at.x-centre);
       float width=.037+.095*height+.032*cos(t+.6*k);
       return exp(-dx*dx/(width*width))*(.62+.38*cos(.6*t));
     }
     void main(){
       float veil=smoothstep(0.,.14,at.y)*(1.-smoothstep(.13,1.,at.y));
       gl_FragColor=vec4(.96,.905,.83,.113*veil*(curl(1.)+curl(-1.)));
     }`,
    }),
  );
  vapor.position.set(0.849, 0.994, -1.167);
  vapor.onBeforeRender = (_, __, camera) => {
    vapor.rotation.y = Math.atan2(
      camera.position.x - vapor.position.x,
      camera.position.z - vapor.position.z,
    );
    vapor.updateMatrixWorld();
  };
  wall.add(vapor);
}
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, a] of [
    [0, 0.95],
    [0.09, 0.78],
    [0.28, 0.38],
    [0.59, 0.087],
    [1, 0],
  ])
    g.addColorStop(r, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}

export function atmosphere(scene, desk) {
  const seconds = { value: 0 };
  coffee(scene, seconds);
  const pane = new T.Mesh(
    new T.PlaneGeometry(2.56, 1.88),
    new T.ShaderMaterial({
      uniforms: { harbour: { value: desk }, seconds },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 wall;void main(){
    vec4 point=modelMatrix*vec4(position,1.);
    wall=point.xyz; gl_Position=projectionMatrix*viewMatrix*point;
  }`,
      fragmentShader: rainShader,
    }),
  );
  pane.position.set(0, 1.98, -3.168);
  scene.add(pane);
  const glow = glowTexture();
  function halo(wall, x, y, z, w, h, power) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        color: 0xffb356,
        map: glow,
        transparent: true,
        opacity: power,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sprite.scale.set(w, h, 1);
    sprite.position.set(x, y, z);
    wall.add(sprite);
    return sprite;
  }
  for (const [i, x, y] of [
    [0, 1.63, 2.16],
    [1, 1.174, 2.219],
    [2, 1.113, 2.12],
    [3, 1.377, 2.05],
  ]) {
    const wall = new T.Group();
    wall.rotation.y = (-i * Math.PI) / 2;
    scene.add(wall);
    for (let side of [-1, 1]) halo(wall, x * side, y, -2.845, 0.88, 1.1, 0.28);
  }
  const bank = halo(scene, 0.671, 1.138, -0.866, 0.744, 0.417, 0.29);
  halo(scene, 2.165, 1.415, 2.52, 0.94, 0.95, 0.19);
  // Motes are in room space and drift only within the pools of light.
  const geometry = new T.BufferGeometry();
  const positions = [];
  let seed = 41;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 288; i++) {
    const a = rand() * Math.PI * 2,
      d = 0.76 + rand() * 1.31;
    positions.push(Math.sin(a) * d, 0.97 + rand() * 1.281, Math.cos(a) * d);
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  const specks = new T.Points(
    geometry,
    new T.ShaderMaterial({
      uniforms: { seconds },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float seconds;
      varying float opacity;
      void main(){
       float k=position.x*371.+position.y*43.;
       vec3 p=position+vec3(.062*sin(seconds*.316+k),.097*sin(k+seconds*.224),.03*sin(k+seconds*.413));
       vec4 pos=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*pos;
       gl_PointSize=clamp((1.6+sin(k)*1.3)/max(.33,-pos.z),1.,4.);
       opacity=.33*pow(max(.0,sin(seconds*.68+k)),3.);
      }`,
      fragmentShader: `varying float opacity;
      void main(){
        float fade=1.-smoothstep(.03,.5,distance(gl_PointCoord,vec2(.5)));
        gl_FragColor=vec4(1.,.89,.66,opacity*fade);
      }`,
    }),
  );
  scene.add(specks);
  return (time, lit) => {
    seconds.value = time;
    bank.material.opacity = 0.29 * lit;
  };
}
