// The Room Maker's hold on a room. maker.js opens play.html?edit in a frame
// and calls window.stageEditor to show a mission, place things and try it.
import * as T from "../../vendor/three.module.min.js";
import { $, h } from "./dom.js";
import { spotAt, spotOf } from "./stages.js";
import { nameOf, solve } from "./mission.js";
import { flood, solids, seat, standFor, aimAt } from "./seats.js";

export function attach(room) {
  const canvas = $("#room"),
    marks = $("#marks");
  let mission = null,
    chosen = null,
    placing = null,
    moving = false,
    pins = [],
    ground = null,
    down = null;
  const on = { pick() {}, place() {}, choose() {} };
  const live = () => room.live(),
    camera = () => live().view.camera;
  const ray = new T.Raycaster();

  function hitAt(x, y) {
    const view = live().view;
    ray.layers.enableAll();
    ray.setFromCamera(new T.Vector2((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight), view.camera);
    ray.near = 0.05;
    ray.far = 40;
    const list = [];
    view.scene.traverseVisible((o) => o.isMesh && o.geometry?.attributes?.position && list.push(o));
    // Look through glass, rain and soft shadows to the thing behind.
    return ray.intersectObjects(list, false).find((k) => !/^(borosilicate|glass|pane)|shadow|rain|snow|beam|glow/i.test(k.object.name) && !(k.object.material?.transparent && !k.object.name));
  }
  function tap(x, y) {
    const hit = hitAt(x, y);
    if (!hit) return;
    const name = hit.object.name || "";
    if (name.startsWith("maker:") && !placing) return on.choose(name.slice(6));
    // Something kept in an object moves to another object, if that is what was hit.
    const onto = moving && spotAt(room.stage(), name, hit.point);
    if (onto) return on.pick(onto.id);
    if (placing) {
      const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      if (n.dot(ray.ray.direction) > 0) n.negate();
      // Walls and tables are flat, whatever the mesh's own small slopes say.
      if (Math.abs(n.y) > 0.86) n.set(0, Math.sign(n.y), 0);
      else if (Math.abs(n.y) < 0.35) n.setY(0).normalize();
      // A painted word is read from where the teacher stands now.
      if (placing === "sight") {
        const eye = live().view.camera.position.toArray();
        if (hit.distance < 1.2) return on.place(null, "close");
        return on.place({ p: hit.point.toArray(), n: n.toArray(), look: placing, eye }, "");
      }
      const at = { p: hit.point.toArray(), n: n.toArray(), look: placing, turn: -room.live().view.player.yaw };
      if (n.y < -0.5) return on.place(null, "ceiling");
      const free = !!standFor(at.p, at.n, survey());
      return on.place(at, free ? "" : "far");
    }
    const spot = spotAt(room.stage(), name, hit.point);
    on.pick(spot ? spot.id : null);
  }
  canvas.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }), true);
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (document.body.classList.contains("editing") && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 7) tap(e.clientX, e.clientY);
      down = null;
    },
    true,
  );
  addEventListener("keydown", (e) => {
    if (!document.body.classList.contains("editing")) return;
    if (e.code === "KeyE") tap(innerWidth / 2, innerHeight / 2);
    if (e.key === "Escape") on.escape?.();
  });

  // Where a player could walk with every door open.
  function survey() {
    const view = live().view;
    // Doors take a moment to swing open. Measure again once they have.
    const doors = JSON.stringify(view.pose || room.state());
    if (ground?.doors === doors) return ground;
    view.seeAll?.();
    view.scene.updateMatrixWorld(true);
    const cells = flood(live(), { ...view.player });
    ground = { doors, cells, objects: solids(view.scene), camera: view.camera, eye: view.camera.position.y };
    view.mark();
    return ground;
  }
  function look(to) {
    if (!to) return;
    Object.assign(live().view.player, { feet: 0, ladder: null, mantle: null }, to);
    live().view.mark();
  }

  // Pins: a dot on every object that can hold something, a numbered label on
  // the ones that do.
  function paint() {
    const stage = room.stage();
    const order = mission ? solve(mission).order.map((t) => t.id) : [];
    pins = [];
    for (const spot of stage.spots) {
      if (!spot.look || mission?.things.some((t) => t.spot === spot.id)) continue;
      pins.push({ at: new T.Vector3(...spot.look), el: h("button", { class: "dot", title: spot.name, "aria-label": spot.name + (spot.door ? ", a door" : ""), onclick: () => on.pick(spot.id) }, h("span", {}, spot.name + (spot.door ? " (door)" : ""))), range: 7 });
    }
    for (const thing of mission?.things || []) {
      const at = room.pointOf(thing);
      const n = order.indexOf(thing.id) + 1;
      if (at) pins.push({ at, el: h("button", { class: "pin" + (thing.id === chosen ? " chosen" : "") + (thing.lock ? " locked" : ""), "aria-label": nameOf(thing, stage), onclick: () => on.choose(thing.id) }, h("b", {}, n || "?"), h("span", {}, nameOf(thing, stage))), range: 12 });
    }
    marks.replaceChildren(...pins.map((p) => p.el));
  }
  const v = new T.Vector3();
  function draw() {
    requestAnimationFrame(draw);
    if (!document.body.classList.contains("editing") || !live()) return;
    marks.hidden = false;
    const cam = camera(),
      stage = room.stage();
    const here = stage.area(cam.position);
    for (const pin of pins) {
      const far = pin.at.distanceTo(cam.position);
      v.copy(pin.at).project(cam);
      const show = far < pin.range && v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02 && (far < 3.2 || stage.area(pin.at) === here);
      pin.el.hidden = !show;
      if (show) {
        pin.el.style.transform = `translate(${(((v.x + 1) / 2) * innerWidth).toFixed(1)}px,${(((1 - v.y) / 2) * innerHeight).toFixed(1)}px)`;
        pin.el.style.zIndex = String(1000 - Math.round(far * 40));
      }
    }
  }
  requestAnimationFrame(draw);

  const editor = {
    on,
    async open(page, progress) {
      await room.openStage(page, progress);
      room.setStage();
      room.setMode("edit");
      // Doors stand open while a teacher builds, so every part can be walked.
      for (const spot of room.stage().spots) if (spot.door) room.move(spot, true);
      document.body.classList.add("ready");
      canvas.focus({ preventScroll: true });
    },
    show(next, id) {
      mission = next;
      chosen = id;
      // The teacher sees hidden writing without its light.
      room.furnish(mission.things.map((t) => (t.at?.look === "ink" ? { ...t, at: { ...t.at, show: true } } : t)));
      paint();
    },
    // The same things, another one picked out: no need to build them again.
    choose(id) {
      chosen = id;
      paint();
    },
    placing(look, fromObject = false) {
      placing = look;
      moving = fromObject;
      document.body.classList.toggle("placing", !!look);
    },
    goTo(thing) {
      const eye = camera().position.y;
      if (thing.spot) {
        const spot = spotOf(room.stage(), thing.spot);
        if (spot.stand) look(aimAt(spot.stand, spot.look, eye));
        return;
      }
      if (thing.at.eye) return look({ ...aimAt([thing.at.eye[0], thing.at.eye[2]], thing.at.p, thing.at.eye[1]) });
      const stand = standFor(thing.at.p, thing.at.n, survey(), thing.at.look === "device" ? (thing.at.turn ?? 0) : null);
      if (stand) look(aimAt(stand, thing.at.p, eye));
    },
    // How far the pieces of a painted word slide apart. Near 0 is a flat wall.
    slide: (id) => room.props.get(id)?.userData.slide ?? 1,
    reach: (at) => !!standFor(at.p, at.n, survey()),
    play(next) {
      room.begin(next, { team: [1, 1] });
    },
    edit(next, id) {
      const p = live().view.player;
      const at = { x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch };
      room.stop();
      room.setStage(at);
      room.setMode("edit");
      for (const spot of room.stage().spots) if (spot.door) room.move(spot, true);
      editor.show(next, id);
    },
    // For tools/maker_spots.cjs. Doors are measured shut, from the side a
    // student comes from. ready() waits until nothing moves.
    async measure(ready) {
      const stage = room.stage(),
        doors = stage.spots.filter((spot) => spot.door);
      await ready();
      const wide = survey();
      const seats = Object.fromEntries(stage.spots.filter((spot) => !spot.door).map((spot) => [spot.id, seat(stage, spot, wide)]));
      for (const door of doors) room.move(door, false);
      await ready();
      const shut = survey();
      for (const door of doors) seats[door.id] = seat(stage, door, { ...shut, cells: wide.cells.filter((c) => stage.area(c) === door.area) });
      return { cells: wide.cells.length, seats };
    },
    lookAt: look,
    aimAt,
    room,
  };
  window.stageEditor = editor;
  document.body.classList.add("driven");
  $("#welcome").hidden = true;
  parent !== window && parent.postMessage("stage-editor", location.origin);
}
