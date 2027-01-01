// What can be carried in the media center (kit/things.js), and the puzzle that
// links four of them: two batteries light a lantern, and the lantern, set down
// in the right place, turns a tangle of tin strips into a shadow you can read.
import * as T from "../../vendor/three.module.min.js";

export const FILE = "assets/media/things.bin";
// The same three places as art/kit/props/handheld.py, SCULPTURE to SCULPTURE_WALL:
// where it stands, where the lantern has to stand (its glow is GLOW above its
// foot), and the wall behind.
export const SCULPTURE = [-7.5, 0.74, -0.365];
export const LAMP = [-7.2, 0.74, 0.5];
const GLOW = 0.107;
const TABLE = { x0: -7.83, x1: -6.83, z0: -0.6, z1: 1.2 };
const WALL = { z: -1.2, x0: -8.93, x1: -6.35, y0: 0.12, y1: 2.6 };

export const lit = (s) => s.cells?.length === 2;
const cells = (s) => (s.cells?.length ?? 0);
export const list = [
  {
    id: "lantern", name: "the camping lantern", home: [1.17, 1.0, 2.88, -1.2], corner: 0.055, parts: { "lantern-door": [0, 0.0158, 0.055] }, show: [0.25, 0, 0], hold: { turn: [0.12, 0.5, 0], x: 0.62, y: 0.42 },
    text: (s) => (lit(s) ? "The lantern is warm in your hand. It throws a hard, clean shadow." : "A camping lantern from the storm kit. " + (cells(s) ? "One battery is in. It needs one more." : "The battery door hangs open. It takes two D cells.")),
  },
  { id: "cell1", name: "the D battery", home: [-2.2, 0.98, 4.9, 0.6], corner: 0.016, hidden: (s) => !!s.cells?.includes("cell1"), text: "A D battery from the storm kit. The lantern takes two." },
  { id: "cell2", name: "the other D battery", home: [-8.72, 0.747, -4.5, 0.2], corner: 0.016, hidden: (s) => !!s.cells?.includes("cell2"), text: "The storm kit’s other D battery. Somebody borrowed it and never put it back." },
  { id: "stapler", name: "the stapler", home: [0.28, 0.775, -3.98, 0.5], corner: 0.012, hold: { turn: [0.3, -0.7, 0.05] }, text: "The front desk stapler, labeled PROPERTY OF THE LIBRARY. It wanders off about once a week." },
  { id: "tape", name: "the tape dispenser", home: [-1.9, 0.775, -3.95, -0.4], corner: 0.014, hold: { turn: [0.25, -0.8, 0] }, text: "A weighted tape dispenser. The end of the roll has stuck to itself again." },
  { id: "mug", name: "the coffee mug", home: [-6.95, 0.74, -3.62, 1.1], corner: 0.04, hold: { turn: [0.12, 0.6, 0] }, text: "A coffee mug, long cold. Somebody left in a hurry to dig out a bus." },
  { id: "duck", name: "the rubber duck", home: [0.75, 1.1, -3.5, 0.3], corner: 0.03, text: "A rubber duck. Explain your problem to it, out loud, one step at a time. It works more often than you would think." },
  { id: "jar", name: "the pencil jar", home: [-1.68, 1.1, -3.51, 0.8], corner: 0.035, hold: { turn: [0.1, 0.2, 0] }, text: "Golf pencils for the catalog slips. Nobody has filled in a slip since 2011." },
];
export const sockets = [
  { id: "spot", name: "in front of the sculpture", takes: (id, s) => id === "lantern" && lit(s), at: [...LAMP, 0.4], reach: 0.075, verb: "Set it down here", right: () => true },
];
export const fixtures = [
  { id: "drawer", name: "The front desk drawer, open", moved: (s) => !!s.drawerOpen },
  { id: "cart", name: "The Chromebook cart, open", moved: (s) => !!s.cartOpen },
  { id: "office", name: "The staff office door, open", moved: (s) => !!s.officeOpen },
];
export const noRest = /door|drawer|lid|range|cart|truck|tray|chair|stool|booth-deck|spool|copier|lab-(arm|trimmer|proof|crank)|laptop|keyboard/;

// --- The lantern's globe ------------------------------------------------------------
const globe = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { on: { value: 0 } },
  vertexShader: "varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}",
  fragmentShader:
    "uniform float on;varying vec3 n;varying vec3 v;void main(){float f=abs(dot(normalize(n),normalize(v)));vec3 off=vec3(.6,.63,.64)*(.55+.45*n.y+.35*smoothstep(.9,1.,dot(normalize(n),normalize(vec3(-.5,.2,.8)))));vec3 hot=mix(vec3(1.,.72,.38),vec3(1.,.96,.86),smoothstep(.1,.85,f));gl_FragColor=vec4(mix(off,hot,on),mix(.42+.4*pow(1.-f,2.),1.,on));\n#include <colorspace_fragment>\n}",
});
let door;
export const dress = {
  lantern(group, parts) {
    door = parts["lantern-door"];
    const glass = new T.Mesh(new T.CylinderGeometry(0.041, 0.041, 0.09, 48, 1, true), globe);
    glass.position.y = GLOW;
    group.add(glass);
  },
};

// --- The shadows -----------------------------------------------------------------------
// The sculpture's own triangles, thrown on the wall from the lantern. The glow
// is as wide as the lantern's globe, so the shadow is laid down eight times
// from eight places across it, each once per pixel (its own stencil bit), and
// the edges soften the further a strip stands from the wall.
const TAPS = 8;
// How much of the lantern's light the table itself keeps from a point on the
// wall: the edge is worked out, not laid down in steps.
const UNDER = `float under(vec3 p,vec3 l){
  float t=(l.y-${SCULPTURE[1].toFixed(3)})/max(.0001,l.y-p.y);
  if(p.y>=l.y||t>=1.)return 0.;
  vec2 x=mix(l.xz,p.xz,t);
  float e=.004+.03*(1.-t);
  return smoothstep(-e,e,x.x-(${TABLE.x0.toFixed(3)}))*smoothstep(-e,e,${TABLE.x1.toFixed(3)}-x.x)*smoothstep(-e,e,x.y-(${TABLE.z0.toFixed(3)}));
}
// The light, and so its shadow, dies away along the wall.
float near(vec3 on,vec4 wall){return smoothstep(0.,.5,min(min(on.x-wall.x,wall.y-on.x),on.y-wall.z));}
`;
function shadows(sculpture) {
  const group = new T.Group();
  const lamp = { value: new T.Vector3() },
    depth = { value: 0 };
  for (let k = 0; k < TAPS; k++) {
    const a = k * 2.39996,
      r = 0.0125 * Math.sqrt((k + 0.5) / TAPS);
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.CustomBlending,
      blendSrc: T.ZeroFactor,
      blendDst: T.SrcColorFactor,
      stencilWrite: true,
      stencilRef: 255,
      stencilFuncMask: 1 << k,
      stencilWriteMask: 1 << k,
      stencilFunc: T.NotEqualStencilFunc,
      stencilZPass: T.ReplaceStencilOp,
      uniforms: { lamp, depth, tap: { value: new T.Vector2(r * Math.cos(a), r * Math.sin(a)) }, wall: { value: new T.Vector4(WALL.x0, WALL.x1, WALL.y0, WALL.y1) } },
      vertexShader: `uniform vec3 lamp;uniform vec2 tap;varying vec3 on;
void main(){
  vec3 l=lamp+vec3(tap,0.),p=(modelMatrix*vec4(position,1.)).xyz;
  float z=${(WALL.z + 0.0035).toFixed(4)};
  float t=(l.z-z)/max(l.z-p.z,.0001);
  on=vec3(l.xy+(p.xy-l.xy)*t,l.z-p.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(on.xy,z,1.);
}`,
      fragmentShader: `uniform vec4 wall;uniform float depth;uniform vec3 lamp;varying vec3 on;
${UNDER}void main(){
  if(on.z<.02||on.x<wall.x||on.x>wall.y||on.y<wall.z||on.y>wall.w)discard;
  vec3 p=vec3(on.xy,${WALL.z.toFixed(3)});
  float d=depth*near(p,wall),c=under(p,lamp);
  // Where the table's shadow lies already, only the rest is taken.
  gl_FragColor=vec4(vec3(pow((1.-d)/(1.-d*c),1./${TAPS}.)),1.);
}`,
    });
    const mesh = new T.Mesh(sculpture.geometry, material);
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false;
    mesh.renderOrder = 2 + k * 0.01;
    mesh.raycast = () => {};
    group.add(mesh);
  }
  const table = new T.Mesh(
    new T.PlaneGeometry(WALL.x1 - WALL.x0, SCULPTURE[1] + 0.02 - WALL.y0),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { lamp, depth, wall: { value: new T.Vector4(WALL.x0, WALL.x1, WALL.y0, WALL.y1) } },
      vertexShader: "varying vec3 at;void main(){vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
      fragmentShader: `uniform vec4 wall;uniform float depth;uniform vec3 lamp;varying vec3 at;
${UNDER}void main(){gl_FragColor=vec4(0.,0.,0.,depth*near(at,wall)*under(at,lamp));}`,
    }),
  );
  table.position.set((WALL.x0 + WALL.x1) / 2, (SCULPTURE[1] + 0.02 + WALL.y0) / 2, WALL.z + 0.0035);
  table.renderOrder = 1.9;
  table.raycast = () => {};
  table.userData.table = true;
  group.add(table);
  group.visible = false;
  return { group, lamp, depth };
}

// The red tumbler and the books on the same table stand in the lantern's light:
// middle (x, z) and how far each reaches from it.
const BLOCKS = [[-7.44, 0.29, 0.036], [-7.075, 0.725, 0.1]];
function tableShade(lamp) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { lamp, ink: { value: 0 } },
    vertexShader: "varying vec2 at;void main(){vec4 p=modelMatrix*vec4(position,1.);at=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader: `uniform vec3 lamp;uniform float ink;varying vec2 at;
float keep(vec2 cup,float r){
  vec2 way=lamp.xz-at;
  // Only on the far side of it, and never in a hard line across its middle.
  float past=smoothstep(0.,r,dot(cup-at,normalize(lamp.xz-cup)));
  float t=dot(cup-at,way)/dot(way,way);
  if(t<0.||t>1.)return 0.;
  float off=length(at+way*t-cup),soft=.004+.035*length(at-cup)/max(.08,length(cup-lamp.xz));
  return past*(1.-smoothstep(r-soft*.6,r+soft,off))/(1.+3.*dot(at-cup,at-cup));
}
void main(){
  float light=1.;
  ${BLOCKS.map(([x, z, r]) => `light*=1.-keep(vec2(${x},${z}),${r});`).join("\n  ")}
  gl_FragColor=vec4(0.,0.,0.,ink*(1.-light));
}`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(TABLE.x1 - TABLE.x0, TABLE.z1 - TABLE.z0).rotateX(-Math.PI / 2), material);
  mesh.position.set((TABLE.x0 + TABLE.x1) / 2, SCULPTURE[1] + 0.0015, (TABLE.z0 + TABLE.z1) / 2);
  mesh.renderOrder = 1;
  mesh.raycast = () => {};
  mesh.visible = false;
  return mesh;
}

export function puzzle({ room, sound, toast, look }) {
  let cast, glow, shade;
  const at = new T.Vector3();
  const uniforms = room.model.uniforms;
  const verb = (held, hit, s) => {
    if (/^cell/.test(held ?? "") && hit.thing === "lantern") return "Put the battery in the lantern";
    if (held === "lantern" && /^cell/.test(hit.thing ?? "")) return "Put the battery in the lantern";
    if (!held && hit.name === "sculpture") return "Look at the tin sculpture";
    return "";
  };
  return {
    verb,
    use(held, hit, s, api) {
      const cell = /^cell/.test(held ?? "") && hit.thing === "lantern" ? held : held === "lantern" && /^cell/.test(hit.thing ?? "") ? hit.thing : null;
      if (cell) {
        (s.cells ??= []).push(cell);
        sound("latch");
        if (held === cell) api.spend();
        else api.refresh();
        toast(lit(s) ? "The second battery clicks home and the lantern comes on." : "One battery is in. The lantern takes two.");
        return true;
      }
      if (hit.name === "sculpture") return look("sculpture"), true;
      return false;
    },
    moved(id, from, to, s) {
      if (id !== "lantern" || to?.in !== "spot" || s.shadowRead) return;
      s.shadowRead = true;
      setTimeout(() => {
        sound("chime");
        toast("The strips close up on the wall into three letters. KAY. Jess built this for a friend.", 6000);
      }, 900);
    },
    mount(hands) {
      const [x, y, z] = SCULPTURE;
      const stand = hands.still("sculpture", [x, y, z, 0], "sculpture", { corner: 0.004 });
      cast = shadows(hands.parts.sculpture);
      for (const m of cast.group.children) if (!m.userData.table) m.matrix.copy(stand.matrixWorld);
      shade = tableShade(cast.lamp);
      room.scene.add(cast.group, shade);
      glow = hands.things.get("lantern").group;
    },
    step(s, dt, now, api) {
      const on = lit(s) ? 1 : 0;
      // The battery door hangs open until both cells are in.
      door.rotation.x = on ? 0 : 1.75;
      globe.uniforms.on.value = on;
      if (!on) {
        if (uniforms.carriedAt.value.w) uniforms.carriedAt.value.w = 0;
        cast.group.visible = shade.visible = false;
        return false;
      }
      glow.updateWorldMatrix(true, false);
      at.set(0, GLOW, 0).applyMatrix4(glow.matrixWorld);
      const moving = at.distanceToSquared(cast.lamp.value) > 1e-8;
      cast.lamp.value.copy(at);
      uniforms.carriedAt.value.set(at.x, at.y, at.z, 0.8);
      uniforms.carriedTint.value.set(1, 0.84, 0.62);
      const [x, , z] = SCULPTURE;
      const away = Math.hypot(at.x - x, at.z - z);
      // By day the ceiling lights fill most of the shadow in.
      const lamps = uniforms.grid?.value ?? 1;
      cast.depth.value = (0.8 - 0.42 * lamps) * (1 - T.MathUtils.smoothstep(away, 1.1, 2.6));
      cast.group.visible = at.z > z - 0.1 && at.x > WALL.x0 && at.x < WALL.x1 && cast.depth.value > 0.01;
      shade.material.uniforms.ink.value = 1.05 * cast.depth.value;
      shade.visible = at.y > SCULPTURE[1] && at.y < 1.1 && at.x > TABLE.x0 && at.x < TABLE.x1 && at.z > TABLE.z0 && at.z < TABLE.z1 && cast.depth.value > 0.01;
      return moving;
    },
  };
}
export const sculptureLook = (s) => [
  "Who’s there?",
  "<p>Nine strips of painted tin stand on wires, all at different depths. It looks like an accident with a filing cabinet. A brass plate says <b>WHO’S THERE? J. MORENO 2006</b>.</p>" +
    (s.shadowRead
      ? "<p>With a lamp in the right place, the shadows on the wall join into three letters: <b>KAY</b>.</p>"
      : '<p>A card is tucked under the base. <span class="hand">Needs a small lamp, set down on this table. Not the ceiling lights. Move it about until somebody answers.</span></p>'),
];
