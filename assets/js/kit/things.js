// Things you can pick up, carry, look at closely, use on something else and
// put down anywhere, in any room. They stay where they are left, through a
// reload too, and the room knows what is out of place (outOfPlace.js).
//
//   const hands = await carry({ view, model, file: "assets/archive/things.bin",
//     list, sockets, fixtures, verb, use, save, sound, toast, voice });
//   hands.load(state);          // after view.apply(state)
//   view.extend(hands);         // the view asks: look, examine, key, step, label
//
// The models come from art/things. A view needs only a few lines to take part:
// see `extend` in archiveView.js. Room Maker opens the same views without this.
import * as T from "../../vendor/three.module.min.js";
import { asset } from "../archiveModel.js";
import { HELD, describe, mend, outOfPlace } from "./outOfPlace.js";
import { heightAt, meet, within } from "./near.js";

const REACH = 2.02;
const GROUND = 2.3;
const { clamp, damp } = T.MathUtils;
const reduce = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)");
const down = new T.Vector3(0, -1, 0);
// The side light comes from: overhead, and over the left shoulder in the hand.
const above = new T.Vector3(0.3, 0.84, 0.45).normalize();
const shoulder = new T.Vector3(-0.55, 0.62, 0.56).normalize();

// A soft dark patch under a thing, or a thin line round where it will go.
const patch = (ring) =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -6,
    uniforms: { span: { value: new T.Vector2() }, corner: { value: 0.01 }, soft: { value: 0.02 }, ink: { value: new T.Vector4(0, 0, 0, 0.6) }, off: { value: new T.Vector2() }, limb: { value: new T.Vector4() }, bend: { value: 0 } },
    vertexShader: "varying vec2 at;void main(){at=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "uniform vec2 span;uniform vec2 off;uniform vec4 limb;uniform float bend;uniform float corner;uniform float soft;uniform vec4 ink;varying vec2 at;void main(){vec2 q=abs(at-off)-span+corner;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-corner;if(limb.z>0.){q=abs(at-limb.xy)-limb.zw+bend;d=min(d,length(max(q,0.))+min(max(q.x,q.y),0.)-bend);}" +
      (ring
        ? "float w=max(.0012,fwidth(d));float a=1.-smoothstep(0.,w,abs(d-.006)-.0011);gl_FragColor=vec4(ink.rgb,ink.a*(a+.1*step(d,.006)));}"
        : "float a=1.-smoothstep(-soft*.55,soft,d);float touch=step(soft,.04)*(1.-smoothstep(-.0005,.0045,d));gl_FragColor=vec4(ink.rgb,ink.a*max(.72*a*a,touch));}"),
  });

const CSS = `
#carry{position:absolute;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:3;display:flex;gap:6px;align-items:center;max-width:min(94vw,640px);font:500 14px/1.35 system-ui,sans-serif;color:#f4efe4;pointer-events:none}
#carry[hidden],#carry-label[hidden],#carry-text[hidden]{display:none}
#carry b{font-weight:600;padding:8px 13px;background:rgba(14,13,12,.78);border-radius:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#carry button{pointer-events:auto;min-height:38px;padding:6px 12px;border:1px solid rgba(255,255,255,.28);border-radius:8px;background:rgba(14,13,12,.78);color:inherit;font:inherit;white-space:nowrap;cursor:pointer}
#carry button:hover{background:rgba(50,46,40,.92)}
#carry button:focus-visible{outline:2px solid #ffd88a;outline-offset:2px}
#carry kbd{font:600 12px system-ui,sans-serif;opacity:.75;margin-right:7px}
#carry-label{position:absolute;left:50%;top:calc(50% + 34px);transform:translateX(-50%);z-index:3;padding:6px 12px;border-radius:7px;background:rgba(14,13,12,.74);color:#f8f3e8;font:500 14px/1.35 system-ui,sans-serif;white-space:nowrap;pointer-events:none}
#carry-text{position:absolute;left:50%;bottom:calc(max(18px,env(safe-area-inset-bottom)) + 54px);transform:translateX(-50%);z-index:3;box-sizing:border-box;width:min(92vw,520px);padding:14px 18px;border-radius:10px;background:rgba(14,13,12,.93);color:#f8f3e8;font:400 16px/1.5 system-ui,sans-serif}
#hud.studying #focus{display:none}
@media not all and (pointer:coarse){#hud.carrying #toast{bottom:calc(max(18px,env(safe-area-inset-bottom)) + 54px)}#hud.studying #toast{visibility:hidden}}
#carry-text p{margin:0 0 6px}
#carry-text .read-aloud{display:inline-flex;align-items:center;gap:7px;width:auto;margin-top:4px}
#carry-text .read-aloud svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7}
@media (pointer:coarse){#carry{bottom:auto;top:calc(max(12px,env(safe-area-inset-top)) + 58px);transform:none;left:auto;right:12px;flex-direction:column;align-items:flex-end;max-width:52vw}#carry kbd{display:none}#carry button{min-height:44px}#carry-text{bottom:auto;top:max(12px,env(safe-area-inset-top));left:12px;transform:none;width:min(44vw,420px);font-size:15px}}
@media (pointer:coarse) and (orientation:portrait){#carry{top:calc(max(12px,env(safe-area-inset-top)) + 100px)}#carry-text{top:auto;bottom:210px;width:calc(100vw - 24px)}}
`;

export async function carry({
  view, model, file, list, sockets = [], fixtures = [], verb = () => "", use = () => false, moved = () => {},
  save, sound = () => {}, toast, voice, busy = () => false, noRest = /door|drawer|lid|hatch|gate|chair/, dress = {}, step: roomStep, unlit = 0.05,
}) {
  const { scene, camera, renderer } = view;
  const meshes = await model.things(asset(file));
  if (!camera.parent) scene.add(camera);
  const things = new Map();
  const parts = {};
  const hud = document.querySelector("#hud");
  let s = null,
    held = null,
    turned = null, // while looking closely: { yaw, pitch }
    spot = null, // where G would put it: { x, y, z, yaw, home?, socket?, floor }
    aimed = null,
    tick = 0,
    lit = 0;

  // --- Models ---------------------------------------------------------------
  const shade = patch(false),
    outline = patch(true);
  const quad = new T.PlaneGeometry(1, 1);
  const ghost = new T.Mesh(quad, outline);
  ghost.rotation.order = "YXZ";
  ghost.renderOrder = 4;
  ghost.visible = false;
  ghost.raycast = () => {};
  scene.add(ghost);
  for (const [id, mesh] of Object.entries(meshes)) {
    mesh.name = "";
    parts[id] = mesh;
  }
  for (const def of list) {
    const group = new T.Group();
    const own = parts[def.id];
    if (!own) throw new Error("No model for " + def.id + " in " + file);
    const light = own.userData.here,
      keyed = above.clone();
    group.add(own);
    for (const [part, at] of Object.entries(def.parts ?? {})) {
      parts[part].position.fromArray(at);
      group.add(parts[part]);
    }
    dress[def.id]?.(group, parts);
    group.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(own);
    const shadow = new T.Mesh(quad, shade.clone());
    shadow.rotation.order = "YXZ";
    shadow.renderOrder = 1;
    shadow.raycast = () => {};
    scene.add(shadow);
    // What it stands on, which for a rock or a mug is less than its width.
    const base = new T.Box3(),
      at = new T.Vector3();
    const corners = own.geometry.attributes.position;
    const near = box.min.y + Math.min(0.012, (box.max.y - box.min.y) * 0.25);
    for (let i = 0; i < corners.count; i++) if (corners.getY(i) < near) base.expandByPoint(at.fromBufferAttribute(corners, i));
    const solid = [];
    group.traverse((m) => {
      if (!m.isMesh) return;
      // A thing in the hand is drawn in front of everything, so it never
      // pokes through a wall or the desk you lean over.
      const before = m.onBeforeRender;
      m.onBeforeRender = (...all) => {
        before.apply(m, all);
        if (held === def.id) renderer.getContext().depthRange(0, 0.05);
      };
      m.onAfterRender = () => held === def.id && renderer.getContext().depthRange(0, 1);
      // The room's own raycast leaves these to examine() below.
      m.raycast = () => {};
      if (!m.material.transparent) solid.push(m);
      if (m.userData.here) (m.material.uniforms.here.value = light), (m.material.uniforms.keyed.value = keyed);
    });
    things.set(def.id, {
      def, group, shadow, light, keyed, solid, box, base,
      radius: Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2,
      size: box.getSize(new T.Vector3()).length() / 2,
      goal: null, // moving to: { position, quaternion }
      glow: new T.Vector4(),
    });
  }
  const mid = new T.Vector3();

  // --- The room around them ---------------------------------------------------
  const own = new Set();
  for (const { solid } of things.values()) for (const m of solid) own.add(m);
  function solids(all) {
    const out = [];
    scene.traverseVisible((m) => {
      if (!m.isMesh || m.isInstancedMesh || own.has(m) || m === ghost) return;
      if (all ? !m.material.transparent : m.name) out.push(m);
    });
    return out;
  }
  const shown = (t) => t.solid.filter((m) => m.visible);
  const lying = () => [...things.values()].filter((t) => t.def.id !== held && t.group.visible);
  // The light at a corner of the room's bake, as the shader reads it.
  function bakedAt({ object, corners, weights }, out) {
    const { chart, energy } = object.geometry.attributes;
    if (!energy) return null;
    let u = 0, v = 0;
    corners.forEach((c, i) => {
      u += chart.getX(c) * weights[i];
      v += chart.getY(c) * weights[i];
    });
    const px = [0, 0, 0, 0];
    if (chart.getX(corners[0]) > 0) {
      const { data, width, height } = model.uniforms.atlas.value.image;
      const at = 4 * (clamp(Math.floor(v * height), 0, height - 1) * width + clamp(Math.floor(u * width), 0, width - 1));
      for (let k = 0; k < 4; k++) px[k] = data[at + k] / 255;
    } else corners.forEach((c, i) => px.forEach((_, k) => (px[k] += energy.getComponent(c, k) * weights[i])));
    return out.fromArray(px.map((x) => ((model.fineLight ? x * x : x) * 3.26923) ** 2));
  }
  const sample = new T.Vector4(),
    from = new T.Vector3();
  function lightAt(x, y, z, r, out) {
    out.set(0, 0, 0, 0);
    let n = 0;
    for (const [i, j] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const hit = meet(model.meshes, from.set(x + i * r, y + 0.12, z + j * r), down, 3);
      if (!hit || !bakedAt(hit, sample)) continue;
      out.add(sample);
      n++;
    }
    if (n) out.divideScalar(n);
    out.x = Math.max(out.x, unlit);
    out.y = Math.max(out.y, unlit);
    out.z = Math.max(out.z, unlit);
    return out;
  }

  // Something of ours that stays put: a balance, a table. It is lit and
  // shaded like the rest, but the room's own examine finds it by `name`.
  function still(id, [x, y, z, yaw = 0], name, { corner, shadow = 0.6, soft = 0.02 } = {}) {
    const mesh = parts[id];
    const group = new T.Group();
    group.position.set(x, y, z);
    group.rotation.y = yaw;
    group.add(mesh);
    mesh.name = name;
    scene.add(group);
    const { min, max } = mesh.geometry.boundingBox;
    const w = max.x - min.x, d = max.z - min.z;
    lightAt(x, y, z, Math.min(0.3, Math.max(w, d) * 0.4), mesh.userData.here);
    const under = new T.Mesh(quad, shade.clone());
    const u = under.material.uniforms;
    u.span.value.set(w / 2, d / 2);
    u.corner.value = corner ?? 0.01;
    u.soft.value = soft;
    u.ink.value.w = shadow;
    under.rotation.x = -Math.PI / 2;
    under.raycast = () => {};
    under.position.set((min.x + max.x) / 2, 0.0012, (min.z + max.z) / 2);
    under.scale.set(w + soft * 3, d + soft * 3, 1);
    group.add(under);
    group.updateMatrixWorld(true);
    return group;
  }

  // --- Where things are ----------------------------------------------------------
  const homeOf = (t) => ({ x: t.def.home[0], y: t.def.home[1], z: t.def.home[2], yaw: t.def.home[3] || 0 });
  const socketAt = (id) => sockets.find((k) => k.id === id);
  function socketPose(k, id) {
    const at = typeof k.at === "function" ? k.at(id) : k.at;
    return { x: at[0], y: at[1], z: at[2], yaw: at[3] || 0 };
  }
  const placeOf = (t) => {
    const at = s?.things[t.def.id];
    return !at ? homeOf(t) : at === HELD ? null : at.in ? socketPose(socketAt(at.in), t.def.id) : at;
  };
  const turnY = new T.Quaternion(),
    yAxis = new T.Vector3(0, 1, 0);
  function settle(t, at, now) {
    if (t.group.parent !== scene) scene.attach(t.group);
    t.keyed.copy(above);
    const position = new T.Vector3(at.x, at.y, at.z),
      quaternion = new T.Quaternion().setFromAxisAngle(yAxis, at.yaw);
    t.goal = now ? null : { position, quaternion };
    if (now) {
      t.group.position.copy(position);
      t.group.quaternion.copy(quaternion);
    }
    t.group.scale.setScalar(1);
    lightAt(at.x, at.y, at.z, Math.min(0.1, t.radius * 0.7), t.glow);
    if (now) t.light.copy(t.glow);
    // Its shadow on whatever it stands on.
    const w = t.base.max.x - t.base.min.x, d = t.base.max.z - t.base.min.z, h = Math.min(0.12, t.box.max.y);
    const soft = 0.007 + h * 0.15;
    t.base.getCenter(mid).applyQuaternion(quaternion);
    t.shadow.position.set(at.x + mid.x, at.y + 0.0012, at.z + mid.z);
    t.shadow.rotation.set(-Math.PI / 2, at.yaw, 0);
    t.shadow.scale.set(w + soft * 2.4, d + soft * 2.4, 1);
    const u = t.shadow.material.uniforms;
    u.span.value.set(w / 2, d / 2);
    u.corner.value = t.def.corner ?? Math.min(w, d) * 0.42;
    u.soft.value = soft;
    // A shape of two parts, such as a glass and its handle: [x, z, half
    // width, half depth, corner] for each, in the thing's own frame.
    if (t.def.foot) {
      const [a, b] = t.def.foot;
      t.base.getCenter(mid);
      u.off.value.set(a[0] - mid.x, mid.z - a[1]);
      u.span.value.set(a[2], a[3]);
      u.corner.value = a[4];
      u.limb.value.set(b[0] - mid.x, mid.z - b[1], b[2], b[3]);
      u.bend.value = b[4];
      u.soft.value = Math.min(soft, 0.007);
    }
    u.ink.value.w = t.def.shadow ?? 0.74;
    t.shadow.visible = t.group.visible && !(s?.things[t.def.id]?.in && socketAt(s.things[t.def.id].in).noShadow);
  }
  const holdQ = new T.Quaternion(),
    holdP = new T.Vector3(),
    euler = new T.Euler();
  function handPose(t) {
    const show = (typeof t.def.show === "function" ? t.def.show(s) : t.def.show) ?? [0, 0, 0];
    const hold = (typeof t.def.hold === "function" ? t.def.hold(aimed) : t.def.hold) ?? {};
    t.box.getCenter(mid);
    if (turned) {
      // Up close: in the middle of the view, turned by the mouse.
      // On a phone held sideways the words stand to the left, not below.
      const beside = !words.hidden && words.offsetTop < innerHeight * 0.25;
      const clear = words.hidden ? 0.72 : beside ? 0.84 : clamp(words.offsetTop / innerHeight, 0.3, 1);
      const half = Math.tan((camera.fov * Math.PI) / 360);
      const fit = (t.size * 1.08) / (half * clear);
      const right = beside ? words.offsetLeft + words.offsetWidth : 0;
      const middle = beside ? (right + innerWidth - bar.offsetWidth - 12) / innerWidth - 1 : 0;
      const wide = (t.size * 1.22) / (Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
      holdQ.setFromEuler(euler.set(turned.pitch, turned.yaw, 0, "XYZ"));
      turnY.setFromEuler(euler.set(...show, "XYZ"));
      holdQ.multiply(turnY);
      holdP.copy(mid).applyQuaternion(holdQ).negate();
      const away = Math.max(0.17, fit, wide);
      holdP.z -= away;
      holdP.y += beside ? 0 : away * half * (1 - clear - 0.05);
      holdP.x += away * half * camera.aspect * middle;
      return;
    }
    holdQ.setFromEuler(euler.set(...(hold.turn ?? [0.12, -0.35, 0.04]), "XYZ"));
    const far = hold.far ?? 0.34 + t.size * 1.25;
    const x = (hold.x ?? 0.5) * Math.min(1, camera.aspect * 0.8);
    if (hold.centre) mid.fromArray(hold.centre);
    holdP.copy(mid).applyQuaternion(holdQ).negate();
    holdP.x += far * Math.tan((camera.fov * Math.PI) / 360) * x;
    holdP.y -= far * Math.tan((camera.fov * Math.PI) / 360) * (hold.y ?? 0.55);
    holdP.z -= far;
  }

  // --- Aiming ----------------------------------------------------------------------
  const origin = new T.Vector3(),
    aim = new T.Vector3();
  function line(x = innerWidth / 2, y = innerHeight / 2) {
    camera.updateMatrixWorld();
    origin.setFromMatrixPosition(camera.matrixWorld);
    aim.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight, 0.5).unproject(camera).sub(origin).normalize();
  }
  const ray = new T.Ray(),
    back = new T.Matrix4(),
    region = new T.Box3();
  function look(x, y) {
    line(x, y);
    const hit = meet(solids(false), origin, aim, 4.7);
    let best = null;
    // Small things are easier to point at than they look.
    for (const t of lying()) {
      const h = meet(shown(t), origin, aim, hit?.distance ?? 4.7);
      if (h && h.distance < (best?.distance ?? hit?.distance ?? 4.7)) best = { ...h, thing: t.def.id };
    }
    // Through a glass tube or the gap of a magnet still counts, and so does a
    // near miss of something tiny.
    if (!best && hit)
      for (const t of lying()) {
        back.copy(t.group.matrixWorld).invert();
        ray.origin.copy(origin).applyMatrix4(back);
        ray.direction.copy(aim).transformDirection(back);
        const grow = t.size < 0.075 ? Math.max(0.012, 0.03 - t.size * 0.3) : 0;
        const p = ray.intersectBox(region.copy(t.box).expandByScalar(grow), from);
        const along = p ? p.distanceTo(ray.origin) : Infinity;
        if (along < Math.min(hit.distance + 0.01, best?.distance ?? Infinity)) best = { thing: t.def.id, distance: along, point: p.clone().applyMatrix4(t.group.matrixWorld) };
      }
    return best ?? (hit && { ...hit, name: hit.object.name });
  }

  // Would `t` stand here, clear of everything? Its corners must rest on one
  // level surface, with nothing in the way above it.
  function fits(t, x, y, z, yaw, room = solids(true)) {
    const grow = 0.004;
    const { min, max } = t.box;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const cx = (min.x + max.x) / 2, cz = (min.z + max.z) / 2;
    const w = (max.x - min.x) / 2 + grow, d = (max.z - min.z) / 2 + grow;
    const spots = [];
    for (const i of [-1, -0.5, 0, 0.5, 1])
      for (const j of [-1, -0.5, 0, 0.5, 1]) {
        const px = cx + i * w, pz = cz + j * d;
        spots.push([x + px * cos + pz * sin, z - px * sin + pz * cos]);
      }
    region.makeEmpty();
    for (const [a, b] of spots) region.expandByPoint(from.set(a, y, b));
    region.min.y = y - 0.012;
    region.max.y = y + max.y + 0.01;
    const others = lying().filter((o) => o !== t).flatMap(shown);
    const tris = within([...room, ...others], region);
    for (const [a, b] of spots) {
      const top = heightAt(tris, a, b);
      if (Math.abs(top - y) > 0.0065) return false;
    }
    // Something thin may stand between the points: an upright pen, a post.
    const up = y + 0.02;
    for (let i = 0; i < tris.length; i += 9) {
      if (Math.max(tris[i + 1], tris[i + 4], tris[i + 7]) < up) continue;
      const mx = (tris[i] + tris[i + 3] + tris[i + 6]) / 3 - x, mz = (tris[i + 2] + tris[i + 5] + tris[i + 8]) / 3 - z;
      const lx = mx * cos - mz * sin - cx, lz = mx * sin + mz * cos - cz;
      if (Math.abs(lx) < w && Math.abs(lz) < d) return false;
    }
    return true;
  }
  const free = (k, id) => (!k.takes || k.takes(id, s)) && !Object.entries(s.things).some(([other, at]) => other !== id && (at.in === k.id || k.with?.includes(at.in)));
  function choose() {
    const t = things.get(held);
    line();
    const room = solids(false);
    const hit = meet(room, origin, aim, GROUND);
    const far = (hit?.distance ?? GROUND) + 0.12;
    const nearLine = (p, r) => {
      const to = from.set(p.x, p.y + Math.min(0.05, t.size * 0.5), p.z).sub(origin);
      const along = to.dot(aim);
      if (along < 0.1 || along > GROUND || Math.sqrt(Math.max(0, to.lengthSq() - along * along)) > r) return false;
      if (along < far) return true;
      // On a high shelf the front edge is nearer. It is enough to see the place.
      const long = to.length();
      const block = meet(room, origin, to.normalize(), long);
      return !block || block.distance > long - 0.03;
    };
    // A holder made for it, its own place, then any level surface.
    let best = null;
    for (const k of sockets) {
      if (!free(k, held)) continue;
      const p = socketPose(k, held);
      const reach = k.reach ?? 0.09;
      if (!nearLine(p, reach)) continue;
      const off = from.set(p.x, p.y, p.z).sub(origin).cross(aim).length();
      if (!best || off < best.off) best = { ...p, socket: k.id, off };
    }
    if (best) return best;
    const home = homeOf(t);
    if (nearLine(home, Math.max(0.09, t.radius)) && fits(t, home.x, home.y, home.z, home.yaw)) return { ...home, home: true };
    if (!hit || hit.normal.y < 0.985 || noRest.test(hit.object.name)) return null;
    const yaw = -view.player.yaw + (t.def.faces ?? 0);
    const { x, y, z } = hit.point;
    if (!fits(t, x, y, z, yaw)) return null;
    return { x, y, z, yaw, floor: y - footing() < 0.03 };
  }
  // How high the ground is where the player stands.
  const footing = () => (view.player.feet ?? 0);
  // With nowhere to put it in view, the floor beside the player.
  function atFeet() {
    const t = things.get(held);
    const { x, z, yaw } = view.player;
    const room = solids(true);
    for (const r of [0.5, 0.65, 0.35, 0.85])
      for (const a of [0.35, 0, -0.35, 0.8, -0.8, 1.4, -1.4, 2.4, -2.4, Math.PI]) {
        const px = x + Math.sin(yaw + a) * r, pz = z - Math.cos(yaw + a) * r;
        const y = footing() + 0.002;
        const hit = meet(room, from.set(px, y + 0.9, pz), down, 1.2);
        if (!hit || Math.abs(hit.point.y - footing()) > 0.05 || hit.normal.y < 0.985) continue;
        // Not through a wall to the next room.
        const way = new T.Vector3(px - x, 0, pz - z);
        const long = way.length();
        if (meet(room, new T.Vector3(x, y + 0.35, z), way.normalize(), long + 0.05)) continue;
        if (fits(t, px, hit.point.y, pz, -yaw, room)) return { x: px, y: hit.point.y, z: pz, yaw: -yaw, floor: true };
      }
    return null;
  }

  // --- The hand -------------------------------------------------------------------
  function take(id) {
    if (held || busy()) {
      toast(busy() || "Your hands are full. Put down " + things.get(held).def.name + " first.");
      return true;
    }
    const t = things.get(id);
    const was = s.things[id];
    held = id;
    s.things[id] = HELD;
    camera.updateMatrixWorld();
    camera.attach(t.group);
    t.goal = "hand";
    t.shadow.visible = false;
    sound("take");
    toast("");
    moved(id, was, HELD, s);
    lit = 0;
    panel();
    save();
    view.mark();
    return true;
  }
  function put(where) {
    if (!held) return false;
    const id = held,
      t = things.get(id);
    where ??= choose() ?? atFeet();
    if (!where) {
      toast("There is no room to put it down here.");
      return true;
    }
    turned = null;
    held = null;
    if (where.home) delete s.things[id];
    else if (where.socket) s.things[id] = { in: where.socket };
    else {
      const r4 = (v) => Math.round(v * 1e4) / 1e4;
      s.things[id] = { x: r4(where.x), y: r4(where.y), z: r4(where.z), yaw: r4(where.yaw), ...(where.floor ? { floor: true } : {}) };
    }
    settle(t, placeOf(t), !!reduce?.matches);
    ghost.visible = false;
    spot = null;
    sound("put");
    moved(id, HELD, s.things[id], s);
    panel();
    save();
    view.mark();
    return true;
  }
  function inspect(on = !turned) {
    if (!held) return false;
    turned = on ? { yaw: 0, pitch: 0 } : null;
    if (!on) voice?.stop?.();
    ghost.visible = false;
    panel();
    view.mark();
    return true;
  }

  // --- On the screen ----------------------------------------------------------------
  if (!document.querySelector("#carry-style")) {
    const style = document.createElement("style");
    style.id = "carry-style";
    style.textContent = CSS;
    document.head.append(style);
  }
  const make = (tag, id) => {
    const el = document.createElement(tag);
    el.id = id;
    el.hidden = true;
    hud.append(el);
    return el;
  };
  const bar = make("div", "carry"),
    label = make("div", "carry-label"),
    words = make("div", "carry-text");
  words.setAttribute("role", "status");
  const nameTag = document.createElement("b");
  const button = (key, run) => {
    const b = document.createElement("button");
    b.type = "button";
    b.onclick = () => {
      run();
      document.querySelector("#room, canvas")?.focus?.({ preventScroll: true });
    };
    b.dataset.key = key;
    return b;
  };
  const putButton = button("G", () => put()),
    lookButton = button("R", () => inspect());
  bar.append(nameTag, putButton, lookButton);
  const say = (b, text) => (b.innerHTML = "<kbd>" + b.dataset.key + "</kbd>") && b.append(text);
  const cap = (text) => text[0].toUpperCase() + text.slice(1);
  const short = (def) => cap(def.name.replace(/^(the|a|an) /, ""));
  function panel() {
    bar.hidden = !held;
    words.hidden = !turned;
    hud.classList.toggle("carrying", !!held);
    hud.classList.toggle("studying", !!turned);
    if (!held) return;
    const { def } = things.get(held);
    nameTag.textContent = short(def);
    say(putButton, spot?.home ? "Put it back" : spot?.socket ? socketAt(spot.socket).verb || "Set it there" : "Put it down");
    say(lookButton, turned ? "Lower it" : "Look closer");
    if (turned) {
      const text = typeof def.text === "function" ? def.text(s) : def.text;
      words.replaceChildren();
      for (const part of String(text || short(def) + ".").split("\n")) {
        const p = document.createElement("p");
        p.textContent = part;
        words.append(p);
      }
      if (voice?.button) words.append(voice.button(() => text));
    }
  }
  const labelFor = (hit) => {
    if (!hit || hit.distance > REACH) return "";
    if (held) return verb(held, hit, s) || "";
    return hit.thing ? "Pick up " + things.get(hit.thing).def.name : verb(null, hit, s) || "";
  };

  // --- What the view asks -----------------------------------------------------------
  const lastEye = new T.Vector3(),
    lastTurn = new T.Quaternion(),
    sway = new T.Vector3(),
    q = new T.Quaternion();
  let stride = 0;
  const api = {
    // A look with the mouse: true if it turned the thing in the hand instead.
    look(dx, dy) {
      if (!turned) return false;
      turned.yaw += dx * 1.7;
      turned.pitch = clamp(turned.pitch + dy * 1.7, -1.9, 1.9);
      view.mark();
      return true;
    },
    // A click or E. True if it was for something carried.
    examine(x, y) {
      if (!s) return false;
      if (turned) return inspect(false);
      const hit = look(x, y);
      if (!hit) return false;
      const near = hit.distance <= REACH;
      if (near && use(held, hit, s, api)) {
        panel();
        view.mark();
        return true;
      }
      if (!hit.thing) return false;
      if (!near) toast("Out of reach.");
      else take(hit.thing);
      return true;
    },
    key(code) {
      if (!held) return false;
      if (code === "KeyG") return put();
      if (code === "KeyR") return inspect();
      if (code === "Escape" && turned) return inspect(false);
      return false;
    },
    // Does the label belong to a carried thing just now?
    label: () => !label.hidden || !!turned,
    get held() {
      return held;
    },
    // Once a frame. True while anything of ours moves.
    step(dt, now) {
      if (!s) return false;
      let moving = !!roomStep?.(s, dt, now, api);
      camera.updateMatrixWorld();
      const eyeMoved = lastEye.distanceTo(camera.position) > 1e-4,
        eyeTurned = Math.abs(lastTurn.dot(camera.quaternion)) < 0.9999999;
      if (held) {
        const t = things.get(held);
        // It lags behind a turn of the head and swings with the stride.
        if (eyeTurned) {
          q.copy(lastTurn).invert().multiply(camera.quaternion);
          sway.x = clamp(sway.x + q.y * 0.32, -0.035, 0.035);
          sway.y = clamp(sway.y - q.x * 0.26, -0.03, 0.03);
        }
        const still = !!reduce?.matches;
        if (still) sway.set(0, 0, 0);
        sway.x = damp(sway.x, 0, 9, dt);
        sway.y = damp(sway.y, 0, 9, dt);
        if (eyeMoved) stride += lastEye.distanceTo(camera.position);
        handPose(t);
        if (!turned) {
          holdP.x += sway.x + (still ? 0 : Math.sin(stride * 4.3) * 0.0035);
          holdP.y += sway.y - (still ? 0 : Math.abs(Math.cos(stride * 4.3)) * 0.004);
        }
        const p = t.group.position;
        const k = still ? 1 : 1 - Math.exp(-(turned || t.goal === "hand" ? 13 : 24) * dt);
        p.lerp(holdP, k);
        t.group.quaternion.slerp(holdQ, k);
        const off = p.distanceTo(holdP) + t.group.quaternion.angleTo(holdQ) * 0.05;
        if (off < 0.0006) t.goal = null;
        if (off > 0.0004 || Math.abs(sway.x) + Math.abs(sway.y) > 0.0004) moving = true;
        t.keyed.copy(shoulder).transformDirection(camera.matrixWorld);
        // The light where the hand is, a few times a second.
        if (now > lit) {
          lit = now + 260;
          const { x, z } = camera.position;
          const f = -0.35;
          const e = camera.matrixWorld.elements;
          lightAt(x + e[8] * f, camera.position.y - 0.5, z + e[10] * f, 0.18, t.glow);
        }
        if (turned) for (const c of ["x", "y", "z"]) sample[c] = Math.max(t.glow[c], 0.36);
        else sample.copy(t.glow);
        sample.w = t.glow.w;
        if (t.light.distanceTo?.(sample) > 0.004 || Math.abs(t.light.x - sample.x) + Math.abs(t.light.w - sample.w) > 0.004) moving = true;
        t.light.lerp(sample, 1 - Math.exp(-7 * dt));
      }
      for (const t of things.values()) {
        if (!t.goal || t.goal === "hand") continue;
        const k = 1 - Math.exp(-17 * dt);
        t.group.position.lerp(t.goal.position, k);
        t.group.quaternion.slerp(t.goal.quaternion, k);
        t.light.lerp(t.glow, k);
        if (t.group.position.distanceTo(t.goal.position) < 0.0006 && t.group.quaternion.angleTo(t.goal.quaternion) < 0.004) {
          t.group.position.copy(t.goal.position);
          t.group.quaternion.copy(t.goal.quaternion);
          t.light.copy(t.glow);
          t.goal = null;
        }
        moving = true;
      }
      // What is under the crosshair, and where the thing would go.
      if (now > tick && (eyeMoved || eyeTurned || moving || api.fresh)) {
        tick = now + 70;
        api.fresh = eyeMoved || eyeTurned || moving;
        aimed = look();
        const text = turned ? "" : labelFor(aimed);
        if (label.textContent !== text) label.textContent = text;
        label.hidden = !text;
        const before = spot?.home ? 1 : spot?.socket ?? 0;
        spot = held && !turned ? choose() : null;
        ghost.visible = !!spot;
        if (spot) {
          const t = things.get(held);
          const w = t.box.max.x - t.box.min.x, d = t.box.max.z - t.box.min.z;
          t.box.getCenter(mid).applyAxisAngle(yAxis, spot.yaw);
          ghost.position.set(spot.x + mid.x, spot.y + 0.002, spot.z + mid.z);
          ghost.rotation.set(-Math.PI / 2, spot.yaw, 0);
          ghost.scale.set(w + 0.05, d + 0.05, 1);
          const u = outline.uniforms;
          u.span.value.set(w / 2, d / 2);
          u.corner.value = t.def.corner ?? Math.min(w, d) * 0.42;
          u.ink.value.set(...(spot.home || spot.socket ? [1, 0.78, 0.34, 0.95] : [1, 1, 1, 0.62]));
        }
        if ((spot?.home ? 1 : spot?.socket ?? 0) !== before) panel();
        view.mark();
      }
      lastEye.copy(camera.position);
      lastTurn.copy(camera.quaternion);
      return moving;
    },
    // --- For the room ---------------------------------------------------------------
    load(state) {
      s = state;
      s.things = mend(s.things, list, sockets);
      held = Object.keys(s.things).find((id) => s.things[id] === HELD) ?? null;
      turned = null;
      spot = null;
      ghost.visible = false;
      label.hidden = true;
      api.fresh = true;
      scene.updateMatrixWorld(true);
      for (const t of things.values()) {
        t.goal = null;
        if (t.def.id === held) {
          t.group.visible = true;
          camera.attach(t.group);
          handPose(t);
          t.group.position.copy(holdP);
          t.group.quaternion.copy(holdQ);
          t.group.scale.setScalar(1);
          t.shadow.visible = false;
        } else {
          t.group.visible = !t.def.hidden?.(s);
          settle(t, placeOf(t), true);
        }
      }
      lit = 0;
      panel();
      view.mark();
    },
    // Show or hide things whose turn has come (a key out of a drain).
    refresh() {
      for (const t of things.values()) {
        const on = !t.def.hidden?.(s);
        if (on !== t.group.visible) {
          t.group.visible = on;
          if (t.def.id !== held) settle(t, placeOf(t), true);
        }
      }
      api.fresh = true;
      panel();
      view.mark();
    },
    // Used up: the thing in the hand is gone for now (its `hidden` says so).
    spend() {
      const t = things.get(held);
      if (!t) return;
      delete s.things[held];
      held = null;
      turned = null;
      ghost.visible = false;
      settle(t, homeOf(t), true);
      api.refresh();
      save();
    },
    // For a view of somewhere else: the hand is empty there.
    stow(away = true) {
      if (held) things.get(held).group.visible = !away;
    },
    // For the checks: where G would put it from here.
    aim: () => choose(),
    still, take, put, inspect, fits, meet, solids, pointed: look, lightAt, parts, things,
    where: (id) => s?.things[id],
    in: (socket) => Object.keys(s?.things ?? {}).find((id) => s.things[id].in === socket),
    // Put a thing somewhere by the story's own doing.
    send(id, where) {
      const t = things.get(id);
      if (held === id) held = turned = null;
      if (where) s.things[id] = where;
      else delete s.things[id];
      settle(t, placeOf(t), false);
      panel();
      save();
      view.mark();
    },
    followSockets(ids) {
      for (const id of ids) {
        const thing = api.in(id);
        if (!thing) continue;
        const t = things.get(thing);
        const p = socketPose(socketAt(id), thing);
        if (t.goal && t.goal !== "hand") t.goal.position.set(p.x, p.y, p.z);
        else t.group.position.set(p.x, p.y, p.z);
      }
    },
    outOfPlace: () => outOfPlace(s, { list, sockets, fixtures }),
    // The list for the pause menu: nothing, or a heading and a line for each.
    report() {
      const found = api.outOfPlace();
      const box = document.createElement("details");
      box.className = "out-of-place";
      const head = document.createElement("summary");
      head.textContent = found.length ? "Out of place: " + found.length : "Everything is where you found it";
      box.append(head);
      const ul = document.createElement("ul");
      for (const item of found) {
        const li = document.createElement("li");
        li.textContent = describe(item);
        ul.append(li);
      }
      if (found.length) box.append(ul);
      return box;
    },
    // For the checks: does every thing stand clear, on something, at home?
    audit() {
      const room = solids(true);
      return list.map((def) => {
        const t = things.get(def.id);
        const h = homeOf(t);
        const hit = meet(room, new T.Vector3(h.x, h.y + 0.02, h.z), down, 3);
        return { id: def.id, home: def.home, stands: fits(t, h.x, h.y, h.z, h.yaw, room), gap: hit ? h.y - hit.point.y : null, on: hit?.object.name, tris: t.solid.reduce((n, m) => n + m.geometry.index.count / 3, 0) };
      });
    },
  };
  return api;
}
