// Shared pieces for the museum's live props: Blender-frame placement, the
// cases' glass, and paper with words on it.
//
// Positions are worked out in Blender's frame (x east, y north, z up) and
// turned into Three's (x, z, -y) by `at`, so they can be checked against
// art/second_copy and art/kit/props.
import * as T from "../../vendor/three.module.min.js";
import { canvasMap, seeded } from "../kit/craft.js";

export const at = (x, y, z) => new T.Vector3(x, z, -y);
export const named = (mesh, name) => ((mesh.name = name), mesh);

// A Blender-style frame: at (x, y, z), turned rz about the vertical, then
// tilted rx about its own x axis. Children use Three axes in that frame
// (Three +Z is Blender -y, the front).
export function frame(parent, x, y, z, rz = 0, rx = 0) {
  const outer = new T.Group();
  outer.position.copy(at(x, y, z));
  outer.rotation.y = rz;
  const inner = new T.Group();
  inner.rotation.x = rx;
  outer.add(inner);
  parent.add(outer);
  return inner;
}

// ---- Glass ------------------------------------------------------------------
// One reflection probe serves the whole building, taken in the bright
// rotunda. `gain` scales what a pane shows of it, `tint` colours it toward
// the pane's own room: low and warm red in Gallery III, so cream walls and
// dark doorways from elsewhere don't print on its glass.
export function glassMaterial(uniforms, gain = 1, tint = [1, 1, 1]) {
  return new T.ShaderMaterial({
    uniforms: { reflection: uniforms.roomReflection, gain: { value: gain }, tint: { value: new T.Vector3(...tint) } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 world;
      varying vec3 axis;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz;
        axis=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      uniform samplerCube reflection;
      uniform float gain;
      uniform vec3 tint;
      varying vec3 world;
      varying vec3 axis;
      void main(){
        vec3 v=normalize(cameraPosition-world);
        vec3 n=normalize(axis);
        if(dot(n,v)<0.)n=-n;
        vec3 r=reflect(-v,n);
        float grazing=1.-clamp(dot(n,v),0.,1.);
        float fresnel=.04+.9*pow(grazing,4.);
        // Five taps: a soft reflection, as worn old glass gives.
        vec3 q=vec3(-r.x,r.y,r.z),a=normalize(cross(q,vec3(0.,1.,.01))),b=cross(q,a);
        vec3 c=(textureCube(reflection,q).rgb*2.
          +textureCube(reflection,normalize(q+a*.12)).rgb+textureCube(reflection,normalize(q-a*.12)).rgb
          +textureCube(reflection,normalize(q+b*.12)).rgb+textureCube(reflection,normalize(q-b*.12)).rgb)/6.*1.4*gain*tint;
        // The oculus and the clerestory: a soft white sheen from above.
        float sky=pow(max(0.,r.y),6.)*.35*gain;
        gl_FragColor=vec4(c+sky,clamp(.05+fresnel*.8+sky*.4,0.,.9));
      }`,
  });
}
export function pane(parent, w, h, material, name) {
  return named(new T.Mesh(new T.PlaneGeometry(w, h), material), name);
}
// The bronze-framed hood of museum.vitrine(w, d, h, hood).
export function vitrineGlass(parent, x, y, rz, w, d, h, hood, material, name) {
  const top = frame(parent, x, y, h + hood - 0.004, rz);
  const lid = pane(top, w - 0.04, d - 0.04, material, name);
  lid.rotation.x = -Math.PI / 2;
  top.add(lid);
  for (const sy of [-1, 1]) {
    const f = frame(parent, x, y, 0, rz);
    const p = pane(f, w - 0.04, hood - 0.03, material, name);
    p.position.set(0, h + hood / 2, -sy * (d / 2 - 0.016));
    f.add(p);
  }
  for (const sx of [-1, 1]) {
    const f = frame(parent, x, y, 0, rz);
    const p = pane(f, d - 0.04, hood - 0.03, material, name);
    p.rotation.y = Math.PI / 2;
    p.position.set(sx * (w / 2 - 0.016), h + hood / 2, 0);
    f.add(p);
  }
}

// ---- Words on paper ------------------------------------------------------------
export const NOTE_HAND = "NoteHand";
const BLUE_PEN = "rgba(28, 58, 165, 0.95)";
// The curator's index cards: her blue pen on ruled card.
export function indexCard(lines, seed) {
  return (ctx, w, h) => {
    const random = seeded(seed);
    ctx.fillStyle = "#efe9da";
    ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 1;
    const rule = (y, colour) => {
      ctx.strokeStyle = colour;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    };
    rule(30, "rgba(170, 80, 80, 0.35)");
    for (let y = 54; y < h; y += 24) rule(y, "rgba(120, 150, 190, 0.3)");
    ctx.fillStyle = ctx.strokeStyle = BLUE_PEN;
    ctx.lineWidth = 0.5;
    lines.forEach((line, i) => {
      ctx.save();
      ctx.translate(12 + random() * 4, 24 + i * 24 + (random() - 0.5) * 2);
      ctx.rotate(-0.01 + (random() - 0.5) * 0.012);
      let size = i ? 17 : 19;
      do ctx.font = `${size}px "${NOTE_HAND}", cursive`;
      while (ctx.measureText(line).width > w - 26 && (size -= 0.5) > 10);
      ctx.strokeText(line, 0, 0);
      ctx.fillText(line, 0, 0);
      ctx.restore();
    });
  };
}
// Break words into lines no wider than `width` in the context's font.
export function wrapped(ctx, words, width) {
  const lines = [];
  let line = "";
  for (const word of words.split(" ")) {
    const next = line ? line + " " + word : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
// A flat card of w × h metres with words painted on it at `scale` layout
// units a metre. The live lights shine from above, so a card hung on a wall
// takes its picture light as `glow`, the share of its own colour it shows
// whatever way it faces.
export function card(w, h, scale, paint, { k = 2, color = 0xffffff, glow = 0, ...material } = {}) {
  const map = canvasMap(w * scale, h * scale, paint, k);
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, color, roughness: 0.9, ...(glow ? { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow } : {}), ...material }));
}
