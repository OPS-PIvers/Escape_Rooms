// Physical positions here match the lights, curtain pleats and glazing in
// art/night_shift/room.py. Effects stay anchored as the camera turns.
import * as T from "../vendor/three.module.min.js";
import { harbourShader, noiseShader } from "./archiveShade.js";
const rainShader = `
uniform sampler2D harbour;
uniform sampler2D morning;
uniform float seconds;
uniform float day;
varying vec3 wall;
${noiseShader}${harbourShader}
vec2 randomPair(vec2 a){
  vec3 p = fract(a.xyx * vec3(.1031,.1030,.0973));
  p += dot(p,p.yzx+33.33);
  return fract((p.xx+p.yz)*p.zy);
}
// Slopes for beads of water on a vertical pane.
vec2 bead(vec2 cell,float share,float small,float big) {
  vec2 r=randomPair(floor(cell)),q=randomPair(floor(cell)+31.7);
  if(q.x>share)return vec2(0.);
  float radius=mix(small,big,r.x*r.x*r.x);
  vec2 p=fract(cell)-.5-(.96-2.*radius)*(r.yx-.5);
  // Heavier drops sag, and none of them is round.
  p.y*=mix(1.,.74,r.x);
  float a=atan(p.y,p.x);
  float edge=radius*(1.+.13*sin(2.*a+q.y*6.3)+.09*sin(3.*a+q.y*17.));
  return p/edge*(1.-smoothstep(.76,1.,length(p)/edge));
}
// A heavier drop running down its own crooked track, with the wet line it
// leaves behind. Each lane of the pane has its own track, speed and gap.
vec3 trickle(vec2 at, float t) {
  float lane=floor(at.x*9.);
  vec2 own=randomPair(vec2(lane,7.));
  float track=.5+.3*(own.x-.5)+.13*sin(at.y*7.+own.y*40.)+.06*sin(at.y*19.+own.x*30.)+.02*sin(at.y*53.);
  float x=(fract(at.x*9.)-track)/9.;
  float fall=at.y*.8+t*(.25+.6*own.y)+.05*sin(3.*t+own.x*19.)+own.x*8.;
  vec2 lap=randomPair(vec2(lane,floor(fall)));
  if(lap.x>.62)return vec3(0.);
  float y=(fract(fall)-.12)/.8;
  float size=mix(.0032,.0058,lap.y);
  vec2 p=vec2(x,y*(y>0.?.55:.85))/size;
  vec2 slope=p*(1.-smoothstep(.7,1.,length(p)));
  float line=(1.-smoothstep(size*.25,size*.6,abs(x)))*smoothstep(0.,.02,y)*(1.-smoothstep(.1,.85,y));
  return vec3(slope,line*(.55+.45*sin(y*160.+own.x*9.)*sin(y*67.)));
}
void main(){
  vec2 p=wall.xy;
  if(abs(abs(p.x)-.531)<.012||abs(p.y-1.198)<.012||abs(p.y-2.32)<.012)discard;

  // Where the wall's own thickness stands behind the glass, drops would look
  // as if they lay on the timber.
  vec3 view=normalize(wall-cameraPosition);
  vec2 back=p+view.xy/max(.05,-view.z)*.135;
  if(abs(back.x)>1.344||back.y>2.925||back.y<.9985)discard;

  vec3 slope=trickle(p,seconds*.24)*(1.-smoothstep(.05,.6,day));
  // Thick in some places and thin in others: a few fat drops, then the fine
  // spatter between them.
  float gather=nsNoise(vec3(p*3.1,2.))*.65+nsNoise(vec3(p*8.7,5.))*.35;
  vec2 fat=bead(p*13.+vec2(.3,0.),.10+.55*gather,.05,.30);
  slope.xy+=fat;
  if(dot(fat,fat)<.0001){
    slope.xy+=bead(p*37.,smoothstep(.28,.72,gather),.06,.30);
    slope.xy+=.7*bead(p*83.+7.,smoothstep(.40,.80,gather)*.8,.10,.32);
  }
  // No drop hangs over the putty: the pane stops short of its bars.
  vec2 bars=vec2(min(abs(abs(wall.x)-.52),abs(abs(wall.x)-1.366)),min(abs(wall.y-1.198),abs(wall.y-2.32)))-.0235;
  slope*=smoothstep(.007,.016,min(bars.x,bars.y));
  float amount=dot(slope.xy,slope.xy);
  if(amount<.001&&slope.z<.01)discard;
  vec3 glass=harbourView(harbour,morning,view,cameraPosition,.014*slope.xy,seconds,day);
  float highlight=pow(max(dot(slope.xy,vec2(-.55,-.835)),.0),5.);
  glass+=vec3(.62,.80,1.)*(highlight*.9+slope.z*.03);
  gl_FragColor=vec4(glass,min(.93,amount*1.9+.3*slope.z));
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
export function glowTexture() {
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

// Holds a glow in the air just in front of its lamp, from wherever you look,
// and thins it as you walk into it. A glow left standing in the lamp, or too
// close to it, is cut off by the metal in a hard line.
export function hover(sprite, { reach = 0.6, near = 0, far = 0 } = {}) {
  const home = sprite.position.clone();
  const { x: w, y: h } = sprite.scale;
  const lamp = new T.Vector3();
  sprite.onBeforeRender = (_, __, camera) => {
    lamp.copy(home).applyMatrix4(sprite.parent.matrixWorld);
    const away = lamp.distanceTo(camera.position);
    const step = Math.min(reach, away * 0.6);
    // Drawn smaller by as much as it is nearer, so it looks the same size.
    const size = 1 - step / away;
    lamp.lerp(camera.position, step / away);
    sprite.position.copy(sprite.parent.worldToLocal(lamp));
    sprite.scale.set(w * size, h * size, 1);
    if (far)
      sprite.material.opacity =
        (sprite.userData.strength ?? 1) * T.MathUtils.smoothstep(away, near, far);
    sprite.updateMatrixWorld();
  };
  return sprite;
}

export function atmosphere(scene, { harbour, morning, day }) {
  const seconds = { value: 0 };
  coffee(scene, seconds);
  const pane = new T.Mesh(
    new T.PlaneGeometry(2.688, 1.927),
    new T.ShaderMaterial({
      uniforms: { harbour, morning, day, seconds },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 wall;void main(){
    vec4 point=modelMatrix*vec4(position,1.);
    wall=point.xyz; gl_Position=projectionMatrix*viewMatrix*point;
  }`,
      fragmentShader: rainShader,
    }),
  );
  pane.position.set(0, 1.962, -3.168);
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
    return hover(sprite, { reach: 0.34 });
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
  const parchment = halo(scene, 2.173, 1.45, 2.664, 0.94, 0.95, 0.19);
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
