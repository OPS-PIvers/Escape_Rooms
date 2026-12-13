// Load the actual walkable Blender set. Each moving piece has its own
// transform and bounding box. There is no panoramic background in the room.
import * as T from "../vendor/three.module.min.js";

const source = globalThis.document?.getElementById("room-assets");
const packed = source ? JSON.parse(source.textContent) : null;
export const asset = (path) => packed?.[path] ?? path;

// When frame time is high we can omit per-pixel highlights while the
// player moves. Keep the textures and light charts, including the lamp.
const fastFragment = `
uniform sampler2D patterns;
uniform sampler2D atlas;
uniform sampler2D harbour;
uniform float lamp;
uniform float torch;
varying vec4 paint;
varying vec4 coat;
varying vec4 baked;
varying vec4 coords;
varying vec3 at;
void main(){
 vec4 light=coords.z>.0?texture2D(atlas,coords.zw):baked;
 light*=3.26923;
 light*=light;
 vec3 albedo=paint.rgb;
 vec3 sky=vec3(.26,.19,.12);
 if(paint.a>.5&&paint.a<2.5)albedo*=texture2D(patterns,coords.xy).rgb;
 vec3 c=albedo*(light.rgb+light.a*lamp*vec3(1.,.63,.276)+coat.y*sky);
 if(paint.a>3.5)c+=albedo*coat.w*(paint.a>4.5?lamp:1.);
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
 gl_FragColor=vec4(sqrt(clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),.0,1.)),1.);
}`;

const surfaceVertex = `
attribute vec4 pigment;
attribute vec4 finish;
attribute vec4 energy;
attribute vec2 chart;
varying vec4 paint;
varying vec4 coat;
varying vec4 baked;
varying vec4 coords;
varying vec3 axis;
varying vec3 at;
void main(){
  paint=pigment;
  coat=finish;
  coords=vec4(uv,chart);
  baked=energy;
  vec4 pos=modelMatrix*vec4(position,1.);
  at=pos.xyz;
  axis=mat3(modelMatrix)*normal;
  gl_Position=projectionMatrix*viewMatrix*pos;
}`;
const surfaceFragment = `
uniform sampler2D patterns;
uniform sampler2D atlas;
uniform sampler2D harbour;
uniform samplerCube roomReflection;
uniform sampler2D dawn;
uniform vec3 lanterns[4];
uniform float lamp;
uniform float torch;
uniform float seconds;
uniform float exposure;
varying vec4 paint;
varying vec4 coat;
varying vec4 baked;
varying vec4 coords;
varying vec3 axis;
varying vec3 at;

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
vec3 tone(vec3 x){
  x*=exposure;
  vec3 film=clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),.0,1.);
  float luma=dot(film,vec3(.236,.672,.092));
  return mix(film,vec3(luma),.104);
}
void main(){
  vec3 v=cameraPosition-at;
  float d=length(v);
  v/=max(.001,d);
  vec3 n=normalize(axis);
  if(dot(n,v)<0.)n=-n;
  float rough=coat.x;
  float metal=coat.y;
  float gloss=1.-rough;
  float kind=paint.a;
  vec4 illumination=coords.z>.0?texture2D(atlas,coords.zw):baked;
  illumination*=3.26923;
  illumination*=illumination;
  vec3 light=illumination.rgb+lamp*illumination.a*vec3(1.,.63,.276);
  vec3 albedo=paint.rgb;
  if(kind>.5&&kind<2.5){
    vec3 wood=texture2D(patterns,coords.xy).rgb;
    albedo*=wood;
    if(kind<1.5)rough+=.095-.52*wood.r;
  }
  vec3 forward=vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
  float beam=smoothstep(.832,.982,dot(v,forward))*max(.04,dot(n,v))*torch;
  light+=vec3(1.,.932,.757)*(4.1*beam/(.39+d*d));
  if(kind>4.5&&kind<5.5)albedo*=vec3(.21,.21,.29);
  vec3 c=albedo*light;
  bool outside=at.z>10.32;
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
    s=reflection(r,gloss)*(.52+.48*min(light,vec3(1.6)));
    s+=vec3(1.,.78,.4)*(5.8*spec(v,n,vec3(.0,2.61,0.),shine)+
      2.1*spec(v,n,vec3(sign(at.x)*2.68,2.29,sign(at.z)*1.3),shine)+
      1.6*lamp*spec(v,n,vec3(.671,1.105,-.866),shine));
    s+=vec3(.38,.61,1.)*3.1*spec(v,n,vec3(.07,2.25,-2.975),shine*.42);
    }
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
     float glow=coat.w*(kind>4.5?lamp:1.);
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
  #ifdef LOW_POWER
  gl_FragColor=vec4(sqrt(tone(c)),1.);
  #else
  gl_FragColor=vec4(tone(c),1.);
  #include <colorspace_fragment>
  #endif
}`;

async function decodeSet() {
  const res = await fetch(asset("assets/archive/office.bin"));
  if (!res.ok) throw new Error("Missing office mesh");
  const stream = res.body.pipeThrough(new DecompressionStream("gzip"));
  const buffer = await new Response(stream).arrayBuffer();
  const length = new DataView(buffer).getUint32(0, true);
  const data = JSON.parse(
    new TextDecoder().decode(new Uint8Array(buffer, 4, length)),
  );
  let cursor = 4 + length;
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
  g.setAttribute("energy", new T.BufferAttribute(energy, 4, true));
  g.setIndex(new T.BufferAttribute(index, 1));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  const mesh = new T.Mesh(g, material);
  mesh.name = name;
  mesh.userData.previewCount = previewCount ?? numIndices;
  parent.add(mesh);
}
export async function loadSet(scene, software = false) {
  const loader = new T.TextureLoader();
  const [{ data, take }, patterns, harbour, probe, dawn] = await Promise.all([
    decodeSet(),
    loader.loadAsync(asset("assets/archive/materials.webp")),
    loader.loadAsync(asset("assets/archive/thames.webp")),
    new T.CubeTextureLoader().loadAsync(
      ["records", "safe", "ceiling", "floor", "exit", "desk"].map((name) =>
        asset("assets/archive/env/" + name + ".webp"),
      ),
    ),
    loader.loadAsync(asset("assets/archive/dawn.webp")),
  ]);
  dawn.colorSpace = T.SRGBColorSpace;
  dawn.wrapS = T.MirroredRepeatWrapping;
  probe.colorSpace = T.SRGBColorSpace;
  scene.environment = probe;
  for (const t of [patterns, harbour]) {
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = software ? 1 : 4;
  }
  const uniforms = {
    dawn: { value: dawn },
    lanterns: { value: Array.from({ length: 4 }, () => new T.Color(0)) },
    patterns: { value: patterns },
    harbour: { value: harbour },
    atlas: { value: null },
    lamp: { value: 1 },
    torch: { value: 0 },
    seconds: { value: 0 },
    exposure: { value: 0.79 },
    roomReflection: { value: probe },
  };
  function surface(fragmentShader, side) {
    return new T.ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader,
      uniforms,
      side,
      defines: software ? { LOW_POWER: 1 } : {},
    });
  }
  const material = surface(surfaceFragment, T.FrontSide);
  const sheet = surface(surfaceFragment, T.DoubleSide);
  // Fabric, prints and single-sided sails need to be seen from behind.
  // Cull back faces on the solid millwork and metal for both passes.
  const twoSided = new Set([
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
  ]);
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
  const meshes = Object.values(parts).flatMap((part) => part.children);
  function preview(enabled) {
    for (const mesh of meshes) {
      if (mesh.name === "lenses") continue;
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
  return { parts, uniforms, harbour, preview, meshes };
}
