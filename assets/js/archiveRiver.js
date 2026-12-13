// A distant dawn skyline, with moving water and a launch at dock scale.
import * as T from "../vendor/three.module.min.js";

const bearings = [2.456, 0.866, -0.866, -2.456];
const colors = [0x252f32, 0xff3821, 0x25ed91, 0xfff3cd];

const skySample = `
 uniform sampler2D dawn;
 vec3 sky(vec3 r){
    float u=.5-atan(r.x,r.z)/3.51;
    float v=.363+asin(clamp(r.y,-1.,1.))*.80;
    return texture2D(dawn,vec2(u,v)).rgb;
 }
`;
function seascape(dawn, clock) {
  const group = new T.Group();
  const uniforms = { dawn: { value: dawn }, seconds: clock };
  const sky = new T.Mesh(
    new T.SphereGeometry(22, 36, 24),
    new T.ShaderMaterial({
      depthWrite: false,
      side: T.BackSide,
      uniforms,
      vertexShader: `varying vec3 dir;
      void main(){
         dir=position;
         gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
      }`,
      fragmentShader:
        skySample +
        `
     varying vec3 dir;
     void main(){
       gl_FragColor=vec4(sky(normalize(dir)),1.);
       #include <colorspace_fragment>
     }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 20;
  const river = new T.Mesh(
    new T.PlaneGeometry(49, 25, 116, 71),
    new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      vertexShader: `varying vec3 at;
     uniform float seconds;
     void main(){
       at=vec3(position.x,-.693,position.y+25.6);
       at.y+=.026*sin(2.9*at.z+at.x*.75+seconds*1.69)+.013*cos(at.x*3.27-at.z*6.2+seconds*2.31);
       gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
     }`,
      fragmentShader:
        skySample +
        `
    varying vec3 at;
    uniform float seconds;
    void main(){
      vec3 r=normalize(at-cameraPosition);
      float w=sin(12.6*at.z+3.72*seconds+sin(4.21*at.x+.74*seconds));
      w+=sin(24.*at.z-2.12*at.x+2.3*seconds)*.4;
      w+=.53*cos(15.1*at.x-51.*at.z-4.*seconds);
      vec3 reflection=sky(normalize(vec3(r.x+.042*w,-r.y+.12*w,r.z)));
      float edge=smoothstep(.07,.36,-r.y);
      vec3 water=mix(sky(r),reflection*.52+vec3(.012,.027,.036),edge);
      gl_FragColor=vec4(water*(.95+.106*w),1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  river.frustumCulled = false;
  group.add(sky, river);
  return group;
}

function signalLens(id) {
  const group = new T.Group();
  group.position.set(bearings[id], 1.292, 14.728);
  const tint = new T.Color(colors[0]);
  const lit = { value: 0 };
  const glass = new T.ShaderMaterial({
    uniforms: { tint: { value: tint }, lit },
    vertexShader: `
      varying vec3 at;
      varying vec3 facing;
      varying vec2 st;
      void main(){
         vec4 p=modelMatrix*vec4(position,1.);
         at=p.xyz;
         facing=mat3(modelMatrix)*normal;
         st=uv;
         gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
     varying vec3 at;
     varying vec3 facing;
     varying vec2 st;
     uniform vec3 tint;
     uniform float lit;
     void main(){
       vec3 v=normalize(cameraPosition-at);
       vec3 n=normalize(facing);
       float rim=pow(1.-abs(dot(v,n)),3.);
       float y=st.y-.5;
       float rib=.5+.5*cos(125.66*y);
       vec3 sky=mix(vec3(.021,.022,.02),vec3(.18,.23,.28),smoothstep(-.5,.49,y));
       vec3 glass=mix(tint+sky*.31,tint*(.81+.43*rib-.81*y*y),lit);
       float highlight=pow(max(0.,dot(reflect(-v,n),normalize(vec3(.57,.25,-1.)))),19.);
       glass+=lit*vec3(.44,.32,.19)*exp(-pow(abs(y)*4.6,2.))*.76;
       glass+=sky*rim+vec3(1.,.845,.628)*highlight*(.25+.56*rib);
       glass*=1.-.57*smoothstep(.37,.5,abs(y));
       gl_FragColor=vec4(glass,1.);
       #include <colorspace_fragment>
     }`,
  });
  const bulb = new T.Mesh(
    new T.CylinderGeometry(0.164, 0.164, 0.376, 32),
    glass,
  );
  bulb.name = "signal-" + id;
  group.add(bulb);
  const bands = [];
  for (let i = 0; i < 3; i++) {
    const ring = new T.Mesh(
      new T.CylinderGeometry(0.169, 0.169, 0.028, 32),
      new T.MeshBasicMaterial({ color: 0x38322a }),
    );
    ring.name = bulb.name;
    group.add(ring);
    bands.push(ring);
  }
  const shine = new T.SpriteMaterial({
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  });
  const image = document.createElement("canvas");
  image.width = image.height = 64;
  const pen = image.getContext("2d");
  const falloff = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
  falloff.addColorStop(0, "#fffffff2");
  falloff.addColorStop(0.35, "#ffffff5c");
  falloff.addColorStop(1, "#ffffff00");
  pen.fillStyle = falloff;
  pen.fillRect(0, 0, 64, 64);
  shine.map = new T.CanvasTexture(image);
  const halo = new T.Sprite(shine);
  halo.position.z = -0.19;
  halo.scale.set(1.13, 1.29, 1);
  group.add(halo);
  let previous = -1;
  return {
    group,
    set(setting) {
      if (previous === setting) return;
      previous = setting;
      tint.setHex(colors[setting]);
      lit.value = setting ? 1 : 0;
      shine.color.copy(tint);
      halo.visible = setting > 0;
      shine.opacity = setting === 3 ? 0.23 : 0.42;
      bands.forEach((band, i) => {
        band.visible = i < setting;
        band.position.y = (i - (setting - 1) / 2) * 0.079;
      });
    },
  };
}
export function riverScene(scene, parts, uniforms) {
  const map = uniforms.dawn.value;
  const clock = { value: 0 };
  const sea = seascape(map, clock);
  const lenses = bearings.map((_, i) => signalLens(i));
  const dock = new T.Group();
  scene.add(dock);
  dock.add(sea, ...lenses.map((o) => o.group));
  for (const name of [
    "landing",
    "freight",
    "berths",
    "bell",
    "launch",
    ...bearings.map((_, i) => "signal-" + i),
  ]) {
    dock.add(parts[name]);
  }
  const position = parts.launch;
  let moor = 0;
  return function update(state, dt, time, visible) {
    dock.visible = visible;
    clock.value = time;
    for (let i = 0; i < lenses.length; i++) {
      const level = state.signals[i];
      lenses[i].set(level);
      uniforms.lanterns.value[i].setHex(level ? colors[level] : 0);
    }
    const was = moor;
    moor = state.called ? Math.min(1, moor + dt / 4.26) : 0;
    position.visible = moor > 0;
    position.position.x = 8.7 * (1 - moor) ** 2;
    position.position.y =
      0.043 * Math.sin(time * 1.69) + 0.013 * Math.cos(time * 2.687);
    position.rotation.z = 0.015 * Math.sin(time * 1.1);
    return { arrived: moor === 1, moving: was !== moor };
  };
}
