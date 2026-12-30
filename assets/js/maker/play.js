// Plays a mission from the Room Maker in one of the baked rooms. The mission
// comes from the address (#m=...), from a mission file, or from the page
// itself in an offline file. With ?edit the Room Maker drives this page from
// outside, through window.stageEditor (edit.js).
import * as T from "../../vendor/three.module.min.js";
import { $, h, prose } from "./dom.js";
import { STAGES, spotAt, spotOf } from "./stages.js";
import { clean, readAny, unpackLink, thingOf, thingAt, nameOf, placeOf, needsOf, reachable, solve, nextUp, hintsFor, questionsOf, answerText, dealt, markOf, isRight, isPaint, DEVICES } from "./mission.js";
import { lockBody } from "./locks.js";
import { place, remove, tag } from "./props.js";
import { beam, footmark, joined, sight } from "./signs.js";
import { board } from "./torn.js";
import { aimAt, cast, flood, solids, standFor } from "./seats.js";
import { asset } from "../archiveModel.js";
import { loadMessage } from "../kit/steady.js";
import { lookSetting } from "../kit/look.js";
import { readAloud, textOf } from "../kit/readAloud.js";
import { safeStore } from "../kit/detail.js";
import { scoreCode, scorePanel } from "../kit/scoreCode.js";

const query = new URLSearchParams(location.search);
const editing = query.has("edit");
const store = safeStore();
const dialog = $("dialog"),
  article = $("article"),
  canvas = $("#room"),
  hud = $("#hud");
const voice = readAloud("room-maker");
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const plural = (n, one, many = one + "s") => n + " " + (n === 1 ? one : many);

let mission = null,
  stage = null, // the room's entry in STAGES
  live = null, // its running view
  s = null, // the state the view animates from
  run = null, // this student's progress
  key = "",
  readers = new Map(),
  order = [],
  questions = [],
  playing = false,
  mode = "wait", // wait, play or edit
  shown = null, // the thing whose card is open
  opening = false;
const props = new Map();
let uv = null; // the UV light
// What stands open now, by spot.
let moved = new Map();

// ---- The room --------------------------------------------------------------
const hooks = {
  progress: () => {},
  interact: (name, point) => mode === "play" && interact(name, point),
  sound: (kind, value) => cue(kind, value),
  toast,
  pause: () => mode === "play" && menu(),
  journal: () => mode === "play" && notebook(),
  save: () => keep(),
  floorPlan: () => {},
  torch: () => {},
  onClimbChange: () => {},
  minutes: () => 720,
  runs: () => false,
};
function cue(kind, value) {
  if (!live) return;
  live.sound.sound(stage?.cues[kind] ?? kind, value);
}
async function openStage(room, progress) {
  stage = STAGES[room];
  document.body.dataset.room = room.replace(".html", "");
  hooks.progress = progress;
  // The rooms and the notes paint their words once, so the faces come first.
  const faces = ["", "italic ", "bold "].map((style) => style + "30px Georgia").concat("30px Goudy", "30px Ink", "30px Type");
  await Promise.all(faces.map((face) => document.fonts.load(face, "A1"))).catch(() => {});
  live = await stage.load(hooks);
  uv = beam(live);
}
function setStage(saved) {
  const [state, puzzle] = live.fresh();
  s = state;
  if (saved) s.player = { ...s.player, ...saved };
  if (!s.player) delete s.player;
  live.view.apply(s, puzzle);
  live.view.mark();
}
// Moves the real thing: the drawer slides, the lid lifts, the door swings.
function move(spot, on) {
  if (!spot?.open) return;
  spot.open(s, on);
  live.view.mark();
}
// Only what can be seen on it. The rest changes with every key a teacher types.
const looks = ({ at, title, text, lock }) => JSON.stringify(isPaint({ at }) ? [at, text] : [at, title, lock ? { ...lock, hint: "", why: "" } : text]);
function furnish(list) {
  // What hasn't changed stays: a painted sign takes a moment to lay out.
  const want = new Map(list.filter((t) => t.at).map((t) => [t.id, looks(t)]));
  for (const [id, group] of props)
    if (group.userData.key !== want.get(id) || mode !== "edit") {
      remove(live.view.scene, group);
      props.delete(id);
    }
  for (const thing of list) if (thing.at && !props.has(thing.id)) putIn(thing);
  live.view.mark();
}
function putIn(thing) {
  live.view.scene.updateMatrixWorld();
  const group = thing.at.look === "sight" ? add(live.view.scene, sight(live, thing, stage.paint)) : place(live.view.scene, thing);
  group.userData.key = looks(thing);
  props.set(thing.id, group);
}
const add = (scene, o) => (scene.add(o), o);
// Where a thing is, for its marker and for the way to it.
function pointOf(thing) {
  if (isPaint(thing) && mode === "play") return null;
  if (thing.at) return new T.Vector3(...thing.at.p).addScaledVector(new T.Vector3(...thing.at.n), 0.06);
  const look = spotOf(stage, thing.spot).look;
  return look ? new T.Vector3(...look) : null;
}

// ---- Loading ---------------------------------------------------------------
async function boot() {
  if (editing) return (await import("./edit.js")).attach({ openStage, tag, setStage, furnish, move, begin, stop, pointOf, props, live: () => live, state: () => s, stage: () => stage, setMode });
  let found = null;
  const packed = window.CUSTOM_GAME_DATA;
  const code = location.hash.match(/^#m=([\w-]+)/),
    ready = location.hash.match(/^#ready=(\w+)$/);
  try {
    if (packed) found = clean(packed).mission;
    else if (code) found = clean(await unpackLink(code[1])).mission;
    else if (ready) found = clean((await import("./samples.js")).sampleFor(ready[1] + ".html").mission).mission;
  } catch {}
  if (!found || !found.things.length) return ask(!!code || !!ready || !!packed);
  welcome(found);
}
function ask(broken) {
  document.title = "Escape room";
  const note = h("p", { class: "error", role: "alert" }, broken ? "This link is damaged. Ask your teacher for the link again." : "");
  const file = h("input", {
    type: "file",
    accept: ".json,.escape,application/json",
    id: "file",
    onchange: async () => {
      const got = file.files[0] && (await readAny(await file.files[0].text()));
      if (got?.things.length) return welcome(got);
      note.textContent = "This file isn’t a mission. Select the file your teacher shared.";
    },
  });
  $("#start").replaceChildren(h("h1", {}, "Open a mission"), note, h("p", {}, "Open the link from your teacher, or select a mission file."), h("label", { for: "file", class: "button main" }, "Select a file"), file, h("a", { href: "maker.html", class: "quiet" }, "Make your own mission"));
}
addEventListener("hashchange", () => !editing && location.reload());

function welcome(found) {
  mission = found;
  stage = STAGES[mission.room];
  key = "maker-play-" + markOf(mission);
  document.title = mission.title || "Escape room";
  $("#cover").style.backgroundImage = `url("${asset(stage.picture)}")`;
  let saved = null;
  try {
    saved = JSON.parse(store.get(key));
  } catch {}
  if (!Array.isArray(saved?.open)) saved = null;
  const finished = !!saved?.done;
  let players = saved?.team?.[0] || 1,
    me = saved?.team?.[1] || 1;
  const go = h("button", { type: "button", class: "main", disabled: true }, "Loading");
  const again = saved && h("button", { type: "button", disabled: true }, finished ? "Play again" : "Start over");
  const bar = h("progress", { max: "1", value: "0", "aria-label": "Loading the room" });
  const note = h("p", { class: "error", role: "alert" });
  const team = h("div", { class: "team" });
  const paint = () => {
    const pick = (label, values, now, name, set) =>
      h(
        "fieldset",
        {},
        h("legend", {}, label),
        h(
          "div",
          { class: "segments" },
          values.map((v) => h("button", { type: "button", "aria-pressed": String(v === now), onclick: () => (set(v), paint()) }, name(v))),
        ),
      );
    team.replaceChildren(
      ...[
        pick("Players", [1, 2, 3, 4], players, (v) => (v === 1 ? "Just me" : String(v)), (v) => ((players = v), (me = Math.min(me, v)))),
        players > 1 && pick("You are", Array.from({ length: players }, (_, i) => i + 1), me, (v) => "Player " + v, (v) => (me = v)),
        players > 1 && h("p", { class: "small" }, "Sit together. Each player uses their own computer and reads different clues. Every player needs a different number."),
      ].filter(Boolean),
    );
  };
  paint();
  const clues = dealt(mission, 2).size > 1;
  $("#start").replaceChildren(
    ...[
      h("h1", {}, mission.title || "Escape room"),
      ...prose(mission.intro),
      mission.minutes ? h("p", { class: "small" }, `You have ${plural(mission.minutes, "minute")}.`) : null,
      clues && !saved ? team : null,
      saved && h("p", { class: "small", id: "saved" }, finished ? "You finished this mission." : `${saved.open.length} of ${mission.things.length} found so far.`),
      note,
      h("div", { class: "row" }, go, again),
      bar,
      window.CUSTOM_GAME_DATA ? null : h("p", { class: "small" }, "Your place is saved on this computer."),
    ].filter(Boolean),
  );
  const load = async () => {
    note.textContent = "";
    try {
      await openStage(mission.room, (got, total) => (bar.value = Math.min(1, got / (total || 1))));
      go.disabled = false;
      if (again) again.disabled = false;
      go.textContent = finished ? "See my score" : saved ? "Keep going" : "Start";
      bar.hidden = true;
      go.onclick = () => begin(mission, { saved, team: [players, me] });
      if (again)
        again.onclick = () => {
          // The saved game stays until the new one starts.
          saved = null;
          again.remove();
          if (clues) $("#saved").replaceWith(team);
          else $("#saved").remove();
          go.textContent = "Start";
        };
    } catch (error) {
      console.error(error);
      note.textContent = loadMessage(error, "The room couldn’t open. Close other tabs, then try again.");
      go.disabled = false;
      go.textContent = "Try again";
      go.onclick = () => location.reload();
    }
  };
  load();
}

// ---- A game ----------------------------------------------------------------
const fresh = (team) => ({ v: 1, open: [], seen: {}, locks: {}, hints: {}, results: {}, time: 0, team, player: null, done: false, over: false });
function setMode(next) {
  mode = next;
  playing = next === "play";
  document.body.classList.toggle("menu", next === "wait");
  document.body.classList.toggle("editing", next === "edit");
  $("#welcome").hidden = next !== "wait";
  hud.hidden = next !== "play";
}
function begin(next, { saved = null, team = [1, 1] } = {}) {
  mission = next;
  key = "maker-play-" + markOf(mission);
  run = saved || fresh(team);
  run.team ||= team;
  questions = questionsOf(mission);
  readers = dealt(mission, run.team[0]);
  order = solve(mission).order;
  closeCard();
  endHunt(true);
  light(false);
  setStage(run.player);
  if (!run.player && stage.start) {
    const { stand, look } = spotOf(stage, stage.start);
    Object.assign(live.view.player, { feet: 0 }, aimAt(stand, look, live.view.camera.position.y));
  }
  moved = new Map();
  furnish(mission.things.filter((t) => !t.after || run.open.includes(t.after)));
  for (const id of run.open) {
    const thing = thingOf(mission, id);
    if (thing?.spot) {
      move(spotOf(stage, thing.spot), true);
      moved.set(spotOf(stage, thing.spot), true);
    }
    props.get(id)?.userData.open?.(1);
  }
  setMode("play");
  rings.forEach((o) => o.removeFromParent());
  rings.clear();
  for (const t of mission.things) if (t.at?.look === "sight" && run.hints["?" + t.id] && !run.open.includes(t.id)) showRing(t);
  live.sound.startSound();
  $("#basics").classList.remove("fade");
  if (!run.time) setTimeout(() => $("#basics").classList.add("fade"), 20000);
  makeMarks();
  status();
  last = performance.now();
  canvas.focus({ preventScroll: true });
  const looking = run.hunt && thingOf(mission, run.hunt);
  if (looking?.lock?.kind === "tags" && !run.open.includes(run.hunt)) startHunt(looking);
  // The last lock was open when the tab closed.
  if (run.done || mission.things.some((t) => t.end && run.open.includes(t.id))) finish(run.done);
}
function stop() {
  closeCard();
  endHunt(true);
  light(false);
  rings.forEach((o) => o.removeFromParent());
  rings.clear();
  setMode("wait");
  $("#marks").replaceChildren();
}
let kept = 0;
function keep(now = false) {
  if (mode !== "play" || editing || !run) return;
  const t = performance.now();
  if (!now && t - kept < 1500) return;
  kept = t;
  const p = live.view.player;
  run.player = { x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch, crouch: p.crouch };
  run.when = Date.now();
  tidy();
  store.set(key, JSON.stringify(run));
}
// A shared computer sees many missions. Keep the last twelve.
let tidied = false;
function tidy() {
  if (tidied) return;
  tidied = true;
  try {
    const mine = Object.keys(localStorage).filter((k) => k.startsWith("maker-play-") && k !== key);
    const when = (k) => JSON.parse(localStorage.getItem(k))?.when || 0;
    mine.sort((a, b) => when(b) - when(a)).slice(11).forEach((k) => localStorage.removeItem(k));
  } catch {}
}
addEventListener("pagehide", () => keep(true));

const opened = (id) => run.open.includes(id);
const openSet = () => new Set(run.open);
const items = () => run.open.map((id) => thingOf(mission, id)?.gives).filter(Boolean);

let last = 0;
setInterval(() => {
  const now = performance.now();
  if (mode === "play" && run && !run.done && !dialog.classList.contains("paused")) {
    run.time += now - last;
    if (mission.minutes && !run.over && run.time >= mission.minutes * 60000 && !dialog.open) timeUp();
    clock();
  }
  last = now;
}, 250);
function clock() {
  const el = $("#clock");
  el.hidden = !mission.minutes;
  if (el.hidden) return;
  const left = Math.max(0, Math.ceil(mission.minutes * 60 - run.time / 1000));
  const text = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
  if (el.textContent !== text) el.textContent = text;
  el.classList.toggle("low", left <= 60);
}
function status() {
  const open = run.open.length;
  $("#count").textContent = `${open} of ${mission.things.length} found`;
  const have = items();
  $("#items").hidden = !have.length;
  $("#items").textContent = have.length ? "You have: " + have.join(", ") : "";
  $("#uv").hidden = !hasLight();
  const pages = run.open.map((id) => thingOf(mission, id)).filter((t) => t.text || t.pic || (t.lock && t.lock.kind !== "item")).length;
  $("#notes").textContent = pages ? `Notebook (${pages})` : "Notebook";
  clock();
}

// ---- Examining -------------------------------------------------------------
let answered = false;
function interact(name, point) {
  answered = true;
  if (opening || dialog.open || !run) return;
  $("#basics").classList.add("fade");
  if (hunt && !plainDoor(name, point)) return hang(name, point);
  if (name.startsWith("maker:")) return open(thingOf(mission, name.slice(6)));
  const spot = spotAt(stage, name, point);
  const thing = spot && thingAt(mission, spot.id);
  // Its name was showing, so it is what they meant: a lamp cord or a thin
  // stand is easy to miss by a hair.
  if (!thing && named && !spot?.door) return open(named.thing);
  if (!spot) return;
  // A door that is only a door swings again once its lock is off.
  const bare = thing && spot.open && opened(thing.id) && !thing.text && !thing.pic && !thing.gives;
  if (thing && !bare && reachable(mission, thing, openSet())) return open(thing);
  // Nothing hidden here. Drawers and doors still work.
  if (spot.open) {
    const on = !(moved.get(spot) ?? !!spot.on);
    moved.set(spot, on);
    move(spot, on);
    cue(spot.door ? "door" : "open");
    if (spot.door) return;
  }
  if (!bare) toast(spot.name + ". Nothing here.");
}
// While tags are being hung, a shut door nobody asked for still opens.
function plainDoor(name, point) {
  const spot = !name.startsWith("tag:") && spotAt(stage, name, point);
  return !!spot?.door && !!spot.open && !(moved.get(spot) ?? !!spot.on) && !hunt.lock.spots.includes(spot.id) && !thingAt(mission, spot.id);
}
function open(thing) {
  if (opened(thing.id) || thing.lock) return card(thing);
  release(thing);
}
// The lock is off: the object moves, then its card comes up.
async function release(thing) {
  opening = true;
  run.open.push(thing.id);
  const spot = thing.spot && spotOf(stage, thing.spot);
  if (spot?.open) moved.set(spot, true);
  const group = props.get(thing.id);
  if (thing.lock) cue("unlock");
  endHunt();
  closeCard();
  if (spot?.open || group?.userData.open) {
    await wait(thing.lock ? 260 : 40);
    if (spot?.open) {
      cue(spot.door ? "door" : "open");
      move(spot, true);
    }
    if (group?.userData.open) swing(group.userData.open);
    await wait(650);
  }
  // Things that only turn up now.
  for (const later of mission.things) if (later.after === thing.id && later.at && !props.has(later.id)) putIn(later);
  rings.get(thing.id)?.removeFromParent();
  live.view.mark();
  opening = false;
  if (mode !== "play") return;
  makeMarks();
  status();
  keep(true);
  if (isPaint(thing)) {
    cue("paper");
    toast("Found: " + thing.text);
  } else if (thing.text || thing.pic || thing.gives) card(thing, true);
  else if (thing.end) finish();
  else toast(spot?.door ? spot.name + " is open." : "Unlocked: " + nameOf(thing, stage));
}
function swing(set) {
  const from = performance.now();
  const step = () => {
    const t = Math.min(1, (performance.now() - from) / 520);
    set(1 - (1 - t) ** 3);
    live.view.mark();
    if (t < 1) requestAnimationFrame(step);
  };
  step();
}

// ---- Cards -----------------------------------------------------------------
let after = null;
function show(content, { kind = "", close = true, then = null } = {}) {
  voice.stop();
  after = then;
  dialog.className = kind;
  $("#close").hidden = !close;
  dialog.dataset.stay = close ? "" : "yes";
  article.replaceChildren(...[content].flat(5).filter(Boolean));
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function closeCard() {
  after = null;
  if (dialog.open) dialog.close();
}
$("#close").onclick = () => dialog.close();
dialog.addEventListener("cancel", (e) => dialog.dataset.stay && e.preventDefault());
dialog.addEventListener("click", (e) => {
  if (e.target !== dialog || dialog.dataset.stay || dialog.querySelector(".lock")) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
});
dialog.addEventListener("close", () => {
  // This event comes late. The next card may already be up.
  if (dialog.open) return;
  voice.stop();
  shown = null;
  live?.view.settle();
  live?.view.mark();
  canvas.focus({ preventScroll: true });
  const next = after;
  after = null;
  if (next) next();
  // The score code stays up until they play again, whatever closed it.
  else if (run?.done && mode === "play" && !editing) finish(true);
});
// A machine in the room is called what the teacher called it.
const placeNow = (thing) => (thing.at?.look === "device" ? nameOf(thing, stage) : placeOf(thing, stage));
const heading = (thing) => {
  const name = nameOf(thing, stage),
    where = placeNow(thing);
  return [name !== where && h("p", { class: "where" }, where), h("h2", { id: "title" }, name)];
};
const picture = (thing) => thing.pic && h("img", { class: "pic", src: thing.pic, alt: thing.alt || "" });

// What a lock asked and what opened it. Later clues may look back at it.
function solved(thing) {
  const lock = thing.lock;
  if (!lock || lock.kind === "item") return null;
  const row = (ask, answer) => [ask && prose(ask), h("p", { class: "answered" }, answer)];
  if (lock.kind === "choice") return h("div", { class: "solved" }, prose(lock.ask), lock.questions.map((q) => row(q.q, q.o[q.c])));
  if (lock.kind === "order") return h("div", { class: "solved" }, prose(lock.ask), h("ol", {}, lock.items.map((i) => h("li", {}, i))));
  if (lock.kind === "match") return h("div", { class: "solved" }, prose(lock.ask), h("ul", {}, lock.pairs.map(([a, b]) => h("li", {}, h("b", {}, a), ": " + b))));
  if (lock.kind === "switches") return h("div", { class: "solved" }, prose(lock.ask), h("ul", {}, lock.rows.map(([t, on]) => h("li", {}, t + ": ", h("b", {}, on ? "true" : "false")))));
  return h("div", { class: "solved" }, row(lock.ask, answerText(thing, mission, true)));
}
function pageOf(thing, old = true) {
  return [old && solved(thing), wordsOf(thing)];
}
function wordsOf(thing) {
  const reader = readers.get(thing.id);
  if (reader && reader !== run.team[1] && !run.seen["x" + thing.id]) return waitFor(thing, reader);
  if (thing.torn && !run.seen["t" + thing.id]) return [h("p", {}, "This page is in pieces."), h("button", { type: "button", onclick: () => card(thing) }, "Put it together")];
  return [prose(thing.text), picture(thing)];
}
// Another player has this page. If they never come, it can be read anyway.
function waitFor(thing, reader) {
  run.seen[thing.id] ||= Math.round(run.time) || 1;
  const box = h("div", { class: "other" }, h("p", { class: "big" }, `Only Player ${reader} can read this one.`), h("p", {}, `Ask Player ${reader} to read it to you.`));
  const button = h(
    "button",
    {
      type: "button",
      onclick: () => {
        run.seen["x" + thing.id] = 1;
        keep(true);
        box.replaceWith(...[prose(thing.text), picture(thing)].flat().filter(Boolean));
      },
    },
    "Read it here",
  );
  const tick = () => {
    if (!button.isConnected && box.isConnected === false && ticks++) return;
    const left = Math.ceil(45 - (run.time - run.seen[thing.id]) / 1000);
    button.disabled = left > 0;
    button.textContent = left > 0 ? `Player ${reader} isn’t here (${left})` : `Player ${reader} isn’t here`;
    if (left > 0) setTimeout(tick, 500);
  };
  let ticks = 0;
  tick();
  box.append(button);
  return box;
}

function card(thing, isNew = false) {
  shown = thing;
  if (!opened(thing.id)) return lockCard(thing);
  if (isNew) cue(thing.gives ? "take" : "paper");
  const words = !readers.get(thing.id) || readers.get(thing.id) === run.team[1] || run.seen["x" + thing.id];
  if (thing.torn && words && !run.seen["t" + thing.id]) return tornCard(thing, isNew);
  const leave = h("button", { type: "button", class: "main", onclick: () => dialog.close() }, thing.end && isNew ? "Finish" : "Close");
  show([...heading(thing), pageOf(thing, !isNew), thing.gives && h("p", { class: "gain" }, isNew ? "You picked up: " : "You found: ", h("b", {}, thing.gives), thing.uv && isNew && h("span", { class: "mouse" }, ". Press U to turn it on.")), h("div", { class: "row" }, leave, words && thing.text && voice.button(() => textOf(article)))], {
    then: thing.end && !run.done ? finish : null,
  });
  // A long page starts at its top, not at its button.
  leave.focus({ preventScroll: true });
}

// The page is in pieces. It counts as read once they lie in place.
function tornCard(thing, isNew) {
  const page = board(() => [prose(thing.text), picture(thing)].flat().filter(Boolean), thing.id, {
    placed: run.seen["p" + thing.id],
    click(placed) {
      run.seen["p" + thing.id] = placed;
      cue("click");
      keep(true);
    },
    done() {
      run.seen["t" + thing.id] = 1;
      keep(true);
      cue("paper");
      setTimeout(() => page.isConnected && dialog.open && card(thing, isNew), 700);
    },
  });
  show([...heading(thing), h("p", { class: "step" }, "Drag the pieces onto the page."), page], { then: thing.end && !run.done ? finish : null, kind: "locked" });
  page.lay();
}
function lockCard(thing, wake = false) {
  const lock = thing.lock;
  const waiting = thing.all ? needsOf(mission, thing).filter((n) => n.why === "all" && !opened(n.id)).length : 0;
  if (waiting) {
    show([...heading(thing), h("p", { class: "big" }, "This one opens last."), h("p", {}, `You still have ${plural(waiting, "place")} to open. The rings and the hints lead you there.`), h("div", { class: "row" }, h("button", { type: "button", class: "main", onclick: () => dialog.close() }, "Close"))]);
    return;
  }
  const state = (run.locks[thing.id] ||= { wrong: 0 });
  const tiers = hintsFor(mission, thing).slice(1);
  const told = () => lock.kind !== "item" && (run.hints[thing.id] || 0) >= tiers.length;
  const say = h("p", { class: "say", role: "status" });
  const hintBox = h("div", { class: "hints", role: "status" });
  if (thing.gate && !state.gate) return gateCard(thing, state, say);
  const at = numbersOf(thing);
  const mark = (i, right, first) => {
    // An answer that was shown isn't one they worked out.
    if (told()) first = false;
    const kept = run.results[at[i]];
    run.results[at[i]] = { first: kept ? kept.first && right && first : right && first, right };
  };
  const machine = DEVICES.includes(lock.kind);
  const byHand = machine && store.get("maker-buttons") !== "1";
  const body = lockBody(thing, {
    state,
    wake,
    hands: byHand,
    width: Math.min(860, innerWidth * 0.94) - (innerWidth < 620 ? 36 : 64),
    sound: cue,
    hunt: () => startHunt(thing),
    items: (lock.needs || []).map((id) => ({ name: thingOf(mission, id)?.gives || "An item", have: opened(id) })),
    answered: (i, first, missed = false) => {
      mark(i, !missed, first);
      if (!missed) say.textContent = "";
      state.tried = true;
      keep(true);
    },
    right: () => {
      if (at.length && lock.kind !== "choice") mark(0, true, !state.wrong);
      run.locks[thing.id] = { ...state, at: 0 };
      if (lock.why && lock.kind !== "choice") {
        // The explanation is worth a look before the door opens.
        cue("unlock");
        const on = h("button", { type: "button", class: "main", onclick: () => dialog.close() }, "Open");
        show([...heading(thing), h("p", { class: "say good" }, "Correct."), prose(lock.why), h("div", { class: "row" }, on)], { then: () => release(thing) });
        on.focus();
        return;
      }
      release(thing);
    },
    wrong: (words, given, why) => {
      say.className = "say bad" + (why ? " why" : "");
      say.textContent = words;
      if (given === null) return;
      cue("wrong");
      state.wrong++;
      state.tried = true;
      if (at.length && lock.kind !== "choice") mark(0, false, false);
      body.classList.remove("shake");
      void body.offsetWidth;
      body.classList.add("shake");
      slowDown();
      keep(true);
    },
  });
  // Trying every number is slower than finding the clue. The wait is part of
  // the game, so closing the card doesn't end it.
  function slowDown() {
    if (lock.kind === "choice") return;
    state.tries = [...(state.tries || []), run.time].slice(-4);
    if (state.tries.length < 4 || run.time - state.tries[0] > 30000) return;
    state.tries = [];
    state.wait = run.time + 10000;
    waitOut();
  }
  function waitOut() {
    body.inert = true;
    const tick = () => {
      if (!body.isConnected) return;
      const left = Math.ceil((state.wait - run.time) / 1000);
      say.className = "say bad";
      say.textContent = left > 0 ? `Look for a clue. You can try again in ${left} seconds.` : "";
      if (left > 0) return setTimeout(tick, 400);
      body.inert = false;
    };
    tick();
  }
  const hint = h("button", { type: "button", onclick: () => giveHint() }, "Hint");
  const paintHints = () => {
    const n = Math.min(tiers.length, run.hints[thing.id] || 0);
    hintBox.replaceChildren(...tiers.slice(0, n).map((t) => h("p", {}, t)));
    hint.hidden = n >= tiers.length;
    hint.textContent = lock.kind !== "item" && n === tiers.length - 1 ? "Show the answer" : "Hint";
  };
  const giveHint = () => {
    if (hint.textContent === "Show the answer" && !state.tried) {
      say.className = "say";
      say.textContent = "Try it once first. Then you can see the answer.";
      return;
    }
    run.hints[thing.id] = (run.hints[thing.id] || 0) + 1;
    paintHints();
    keep(true);
  };
  paintHints();
  show(
    [
      ...heading(thing),
      prose(lock.ask),
      body,
      say,
      hintBox,
      h("div", { class: "row foot" }, hint, voice.button(() => textOf(article)), machine && (body.classList.contains("hands") || !byHand) && swap()),
      book(),
    ],
    { kind: "locked" + (body.classList.contains("hands") ? " wide" : "") },
  );
  if (state.wait > run.time) waitOut();
  if (!matchMedia("(pointer: coarse)").matches) body.querySelector("input, canvas, .answer:not([disabled])")?.focus({ preventScroll: true });
  function swap() {
    return h("button", { type: "button", onclick: () => (store.set("maker-buttons", byHand ? "1" : ""), lockCard(thing)) }, byHand ? "Use buttons" : "Work it by hand");
  }
}
// This lock's places in the list of questions. gate: its first questions.
const numbersOf = (thing, gate = false) => questions.map((q, i) => (q.key.startsWith(thing.id + ":") && /:g\d+$/.test(q.key) === gate ? i : -1)).filter((i) => i >= 0);
// Questions first. Then the lock itself comes up, ready to be worked.
function gateCard(thing, state, say) {
  const at = numbersOf(thing, true);
  state.first ||= {};
  const body = lockBody(
    { id: thing.id + "g", lock: { kind: "choice", questions: thing.gate } },
    {
      state: state.first,
      answered(i, first, missed = false) {
        const kept = run.results[at[i]];
        const right = !missed;
        run.results[at[i]] = { first: kept ? kept.first && right && first : right && first, right };
        if (right) say.textContent = "";
        keep(true);
      },
      right() {
        state.gate = true;
        keep(true);
        cue("unlock");
        lockCard(thing, true);
      },
      wrong(words, given, why) {
        say.className = "say bad" + (why ? " why" : "");
        say.textContent = words;
        cue("wrong");
      },
    },
  );
  show([...heading(thing), h("p", { class: "step" }, thing.gate.length > 1 ? "Answer these questions to reach the lock." : "Answer this question to reach the lock."), body, say, h("div", { class: "row foot" }, voice.button(() => textOf(article))), book()], { kind: "locked" });
  if (!matchMedia("(pointer: coarse)").matches) body.querySelector(".answer:not([disabled])")?.focus();
}

// ---- Find it in the room ---------------------------------------------------
// The card closes and the player hangs tags on the room's own objects.
let hunt = null;
const hung = new Map();
function startHunt(thing) {
  hunt = thing;
  run.hunt = thing.id;
  (run.locks[thing.id] ||= { wrong: 0 }).picks ||= [];
  closeCard();
  document.body.classList.add("hunting");
  $("#hunt").hidden = false;
  $("#hunt-ask").textContent = thing.lock.ask || nameOf(thing, stage);
  $("#hunt-say").textContent = "";
  paintHunt();
}
function endHunt(leave = false) {
  hunt = null;
  if (run && !leave) delete run.hunt;
  $("#hunt").hidden = true;
  document.body.classList.remove("hunting");
  hung.forEach((g) => remove(live.view.scene, g));
  hung.clear();
  live?.view.mark();
}
function paintHunt() {
  const { spots, ordered } = hunt.lock,
    { picks, sure = [] } = run.locks[hunt.id];
  $("#hunt-tags").replaceChildren(
    ...spots.map((_, i) => {
      const spot = picks[i] && spotOf(stage, picks[i]);
      return h("li", { class: spot ? "hung" + (sure.includes(spot.id) && (!ordered || spots[i] === spot.id) ? " sure" : "") : "" }, h("b", {}, ordered ? i + 1 : spot ? "✓" : ""), spot ? h("button", { type: "button", title: "Take this tag off", onclick: () => hang("tag:" + spot.id) }, spot.name) : h("span", {}, "Select an object"));
    }),
  );
  $("#hunt-check").disabled = picks.length < spots.length;
  const want = new Map(picks.map((id, i) => [id, ordered ? i + 1 : 0]));
  for (const [id, g] of hung)
    if (!want.has(id) || g.userData.n !== want.get(id)) {
      remove(live.view.scene, g);
      hung.delete(id);
    }
  for (const [id, n] of want)
    if (!hung.has(id)) {
      const g = tag(live.view.scene, spotOf(stage, id), n);
      g.userData.n = n;
      hung.set(id, g);
    }
  live.view.mark();
}
function hang(name, point) {
  const { spots } = hunt.lock,
    state = run.locks[hunt.id];
  const spot = name.startsWith("tag:") ? spotOf(stage, name.slice(4)) : spotAt(stage, name, point);
  if (!spot) return name.startsWith("maker:") ? toast("Tags go on the room’s own objects.") : undefined;
  $("#hunt-say").textContent = "";
  if (state.picks.includes(spot.id)) {
    state.picks = state.picks.filter((id) => id !== spot.id);
    cue("click");
  } else if (state.picks.length >= spots.length) {
    if (spots.length > 1) return toast("Every tag is used. Take one off first.");
    state.picks = [spot.id];
    cue("paper");
  } else {
    state.picks = [...state.picks, spot.id];
    cue("paper");
  }
  paintHunt();
  keep(true);
}
function checkHunt() {
  if (!hunt || $("#hunt-check").disabled) return;
  const thing = hunt,
    { lock } = thing,
    state = run.locks[thing.id];
  const say = $("#hunt-say");
  if (state.wait > run.time) return void (say.textContent = `Look for a clue. You can check again in ${Math.ceil((state.wait - run.time) / 1000)} seconds.`);
  const [i] = numbersOf(thing);
  const told = (run.hints[thing.id] || 0) >= hintsFor(mission, thing).length - 1;
  const kept = run.results[i];
  const right = isRight(lock, state.picks);
  run.results[i] = { first: right && !state.wrong && !told && (kept ? kept.first : true), right };
  if (right) {
    endHunt();
    run.locks[thing.id] = { ...state, at: 0 };
    if (lock.why) {
      cue("unlock");
      return show([...heading(thing), h("p", { class: "say good" }, "Correct."), prose(lock.why), h("div", { class: "row" }, h("button", { type: "button", class: "main", onclick: () => dialog.close() }, "Open"))], { then: () => release(thing) });
    }
    return void release(thing);
  }
  cue("wrong");
  state.wrong++;
  state.tried = true;
  const good = state.picks.filter((id, k) => (lock.ordered ? lock.spots[k] === id : lock.spots.includes(id))).length;
  if (state.wrong > 1 && lock.spots.length > 1) state.sure = state.picks.filter((id, k) => (lock.ordered ? lock.spots[k] === id : lock.spots.includes(id)));
  paintHunt();
  say.textContent = lock.spots.length > 1 ? `${good} of ${lock.spots.length} tags are right.` : "Not that one.";
  state.tries = [...(state.tries || []), run.time].slice(-4);
  if (state.tries.length === 4 && run.time - state.tries[0] < 40000) {
    state.tries = [];
    state.wait = run.time + 10000;
  }
  keep(true);
}
$("#hunt-check").onclick = () => {
  checkHunt();
  if (hunt) canvas.focus({ preventScroll: true });
};
$("#hunt-stop").onclick = () => {
  endHunt();
  keep(true);
  canvas.focus({ preventScroll: true });
};

// ---- Words in the room -----------------------------------------------------
const hasLight = () => run.open.some((id) => thingOf(mission, id)?.uv);
function light(on) {
  uv?.set(on);
  document.body.classList.toggle("uv", !!on);
  $("#uv").setAttribute("aria-pressed", String(!!on));
}
const rings = new Map();
function showRing(thing) {
  if (rings.has(thing.id)) return;
  const from = new T.Vector3(...thing.at.eye);
  const floor = cast(solids(live.view.scene), live.view.camera, from, from.clone().setY(from.y - 1), 3);
  const ring = footmark(thing, floor ? floor.point.y : from.y - 1.6);
  live.view.scene.add(ring);
  rings.set(thing.id, ring);
  live.view.mark();
}
// Looked at for a moment, painted words count as found.
const dwell = { id: null, since: 0 };
const face = new T.Vector3(),
  toward = new T.Vector3();
function reads(thing, camera) {
  if (thing.at.look === "sight") return joined(thing, camera);
  if (!uv.on) return false;
  toward.set(...thing.at.p).sub(camera.position);
  const far = toward.length();
  if (far > 3.4 || toward.dot(face.set(...thing.at.n)) > -0.3 * far) return false;
  return camera.getWorldDirection(face).dot(toward.divideScalar(far)) > 0.965;
}
function watchPaint(now, camera) {
  if (opening || hunt) return;
  const open = openSet();
  const thing = mission.things.find((t) => isPaint(t) && !open.has(t.id) && props.has(t.id) && reads(t, camera));
  if (!thing) return void (dwell.id = null);
  if (dwell.id !== thing.id) return void ((dwell.id = thing.id), (dwell.since = now));
  if (now - dwell.since < 550) return;
  dwell.id = null;
  if (thing.at.look === "ink" && !seen({ thing, point: new T.Vector3(...thing.at.p).addScaledVector(new T.Vector3(...thing.at.n), 0.05) }, camera, camera.position.distanceTo(toward.set(...thing.at.p)))) return void ((dwell.id = thing.id), (dwell.since = now + 600));
  release(thing);
}

// ---- Notebook, hints, menu -------------------------------------------------
function notes() {
  return run.open
    .map((id) => thingOf(mission, id))
    .filter((t) => t && (t.text || t.pic || (t.lock && t.lock.kind !== "item")))
    .reverse()
    .map((t) => h("section", { class: "entry" }, h("h3", {}, nameOf(t, stage)), pageOf(t)));
}
function book() {
  const pages = notes();
  return pages.length ? h("details", { class: "book" }, h("summary", {}, `Notebook (${pages.length})`), pages) : null;
}
function notebook() {
  const pages = notes(),
    have = items();
  show([
    h("h2", { id: "title" }, "Notebook"),
    have.length ? h("p", { class: "gain" }, "You have: ", h("b", {}, have.join(", "))) : null,
    pages.length ? pages : h("p", {}, "Clues you find are kept here."),
  ]);
}
function help() {
  const thing = nextUp(mission, openSet());
  if (!thing) return;
  const tiers = hintsFor(mission, thing);
  const id = "?" + thing.id;
  const paint = isPaint(thing);
  run.hints[id] = paint ? Math.min(tiers.length - 1, (run.hints[id] || 0) + 1) : 1;
  const all = paint && run.hints[id] === tiers.length - 1;
  keep(true);
  const seenLock = run.locks[thing.id];
  if (thing.at?.look === "sight") showRing(thing);
  show([
    h("h2", { id: "title" }, "Hint"),
    h("p", { class: "big" }, tiers[0]),
    paint && tiers.slice(1, run.hints[id] + 1).map((t) => h("p", {}, t)),
    thing.at?.look === "sight" && h("p", {}, "A ring on the floor now marks the place."),
    thing.lock && seenLock ? h("p", {}, "The card there has more hints.") : null,
    paint && !all && h("p", {}, "Select Hint again to learn more."),
    h("div", { class: "row" }, h("button", { type: "button", class: "main", onclick: () => dialog.close() }, "Close")),
  ], { then: all ? () => release(thing) : null });
}
function menu() {
  const sound = h("button", {
    type: "button",
    onclick: () => {
      muted = !live.sound.toggleSound();
      paint();
    },
  });
  const paint = () => (sound.textContent = muted ? "Turn sound on" : "Turn sound off");
  paint();
  const sharp = h("div", { class: "picture", role: "group", "aria-label": "Picture" }, h("span", {}, "Picture"));
  const choice = h("div", { class: "picture-choice" });
  for (const [name, label] of [
    ["smooth", "Smooth"],
    ["sharp", "Sharp"],
  ])
    choice.append(
      h("button", {
        type: "button",
        onclick: () => {
          live.view.quality(name);
          marks();
        },
        data: { name },
      }, label),
    );
  const marks = () => [...choice.children].forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.name === live.view.quality())));
  sharp.append(choice);
  marks();
  show(
    [
      h("h2", { id: "title" }, "Paused"),
      h("div", { class: "row" }, h("button", { type: "button", class: "main", onclick: () => dialog.close() }, "Keep playing"), sound),
      lookSetting(),
      sharp,
      voice.setting(),
      h(
        "table",
        { class: "keys mouse" },
        [
          ["Walk", "W A S D. Hold Shift to go faster."],
          ["Look", "Drag, or the arrow keys. M locks the mouse."],
          ["Examine", "Click, or E"],
          ["Notebook", "J"],
          ["Hint", "H"],
          ...(hasLight() ? [["UV light", "U"]] : []),
          ["Crouch", "C"],
        ].map(([a, b]) => h("tr", {}, h("th", {}, a), h("td", {}, b))),
      ),
      !editing && scoreSoFar(),
      !editing &&
        h("div", { class: "row foot" }, restart()),
    ],
    { kind: "paused" },
  );
}
let muted = false;
function restart(label = "Start over") {
  const b = h("button", { type: "button" }, label);
  b.onclick = () => {
    if (b.dataset.sure) return begin(mission, { team: run.team });
    b.dataset.sure = "yes";
    b.textContent = run.done ? "Erase my score and play again" : "Erase my progress and start over";
  };
  return b;
}

// ---- The end ---------------------------------------------------------------
const hintCount = () => Object.values(run.hints).reduce((a, b) => a + b, 0);
function codePanel(finished) {
  if (!questions.length || editing) return null;
  const code = scoreCode({ room: "play.html", lesson: { questions }, quiz: { results: run.results, flags: 0 }, ending: finished ? "Finished" : null, hints: hintCount(), seconds: run.time / 1000 });
  const box = h("div");
  box.innerHTML = scorePanel(code, finished, mission.form || "");
  return box;
}
const scoreSoFar = () => questions.length && h("details", {}, h("summary", {}, "Score so far"), codePanel(false));
function finish(again = false) {
  run.done = true;
  if (again !== true) cue("end");
  keep(true);
  const minutes = Math.floor(run.time / 60000),
    seconds = Math.floor(run.time / 1000) % 60;
  const right = questions.filter((_, i) => run.results[i]?.first).length;
  show(
    [
      h("h2", { id: "title" }, "You finished"),
      mission.ending ? prose(mission.ending) : h("p", {}, "You opened the last lock."),
      h(
        "dl",
        { class: "stats" },
        [
          ["Time", minutes ? `${minutes} min ${seconds} s` : `${seconds} s`],
          questions.length && ["Right first time", `${right} of ${questions.length}`],
          ["Hints", String(hintCount())],
        ]
          .filter(Boolean)
          .map(([a, b]) => h("div", {}, h("dt", {}, a), h("dd", {}, b))),
      ),
      codePanel(true),
      h("div", { class: "row foot" }, editing ? h("button", { type: "button", class: "main", onclick: () => dialog.close() }, "Close") : restart("Play again")),
    ],
    { kind: "done", close: editing },
  );
  window.dispatchEvent(new CustomEvent("maker-finished"));
}
function timeUp() {
  run.over = true;
  keep(true);
  show([
    h("h2", { id: "title" }, "Time is up"),
    h("p", {}, `You found ${run.open.length} of ${mission.things.length}.`),
    h("div", { class: "row" }, h("button", { type: "button", class: "main", onclick: () => dialog.close() }, "Keep going")),
    codePanel(false),
  ]);
}

// ---- Markers ---------------------------------------------------------------
// A small ring on everything still worth a look, and its name when the player
// aims at it. A ring behind a wall stays hidden: one ray is cast at a time,
// and only while the player stands still.
const marksBox = $("#marks");
let marks = [];
const ray = new T.Raycaster(),
  v = new T.Vector3(),
  aim = { x: 0, y: 0, mouse: false };
addEventListener("pointermove", (e) => ((aim.x = e.clientX), (aim.y = e.clientY), (aim.mouse = e.pointerType === "mouse" && e.target === canvas)));
function makeMarks() {
  const open = openSet();
  const old = new Map(marks.map((m) => [m.thing.id, m]));
  marks = mission.things
    .filter((t) => !open.has(t.id) && reachable(mission, t, open))
    .map((thing) => old.get(thing.id) || { thing, point: pointOf(thing), el: h("i", { class: "mark" }), clear: false, x: NaN, z: NaN })
    .filter((m) => m.point);
  marksBox.replaceChildren(...marks.map((m) => m.el));
}
// The thing whose name is showing.
let named = null;
// A click that met nothing at all still opens what was named under it.
function missed(e) {
  if (mode !== "play" || editing) return;
  if (e.type === "keydown" ? e.code !== "KeyE" || e.repeat || dialog.open : e.target !== canvas && !document.pointerLockElement) return;
  const { clientX: x, clientY: y } = e;
  answered = false;
  const go = () => setTimeout(() => !answered && !opening && !dialog.open && !hunt && named && open(named.thing), 30);
  if (e.type === "keydown") return go();
  addEventListener("pointerup", (up) => Math.hypot(up.clientX - x, up.clientY - y) < 7 && e.pointerType === "mouse" && go(), { once: true, capture: true });
}
addEventListener("pointerdown", missed, true);
addEventListener("keydown", missed, true);
const still = { x: 0, z: 0, since: 0, turn: 0 };
let tested = 0,
  pause = 110;
function seen(m, camera, far) {
  ray.layers.enableAll();
  ray.camera = camera;
  v.copy(m.point).sub(camera.position).normalize();
  ray.set(camera.position, v);
  ray.near = 0.1;
  ray.far = Math.max(0.1, far - 0.3);
  const solid = [];
  live.view.scene.traverseVisible((o) => o.isMesh && !/glass|pane|sky|rain|snow|window|glow|beam/i.test(o.name) && !o.material?.transparent && solid.push(o));
  const hit = ray.intersectObjects(solid, false).find((x) => {
    const spot = x.object.name && spotAt(stage, x.object.name, x.point);
    return !(spot && spot.id === m.thing.spot);
  });
  return !hit;
}
function drawMarks(now) {
  requestAnimationFrame(drawMarks);
  if (mode !== "play" || !live || document.hidden) return;
  const name = $("#aim");
  if (dialog.open) {
    named = null;
    marksBox.hidden = name.hidden = true;
    return;
  }
  const camera = live.view.camera,
    p = camera.position;
  watchPaint(now, camera);
  marksBox.hidden = !mission.marks || !!hunt;
  if (Math.hypot(p.x - still.x, p.z - still.z) > 0.02) {
    still.x = p.x;
    still.z = p.z;
    still.since = now;
  }
  let best = null,
    near = 54;
  const ax = aim.mouse && !document.pointerLockElement ? aim.x : innerWidth / 2,
    ay = aim.mouse && !document.pointerLockElement ? aim.y : innerHeight / 2;
  let waiting = null;
  for (const m of marks) {
    const far = m.point.distanceTo(p);
    v.copy(m.point).project(camera);
    const on = far < 7 && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
    const moved = Number.isNaN(m.x) || Math.hypot(m.x - p.x, m.z - p.z) > 0.35;
    if (on && moved && (!waiting || far < waiting.far)) waiting = { m, far };
    const visible = on && m.clear;
    m.el.classList.toggle("on", visible);
    if (!visible) continue;
    const x = ((v.x + 1) / 2) * innerWidth,
      y = ((1 - v.y) / 2) * innerHeight;
    m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    m.el.classList.toggle("reach", far < 2.6);
    const off = Math.hypot(x - ax, y - ay);
    if (off < near && far < 2.8) {
      near = off;
      best = m;
    }
  }
  if (waiting && now - still.since > 130 && now - tested > pause) {
    const { m, far } = waiting;
    m.clear = seen(m, camera, far);
    m.x = p.x;
    m.z = p.z;
    // Looking through a whole room takes a slow computer a while. Never let it
    // take more than a sixth of the time.
    tested = performance.now();
    pause = Math.max(110, (tested - now) * 5);
  }
  named = mission.marks && !hunt ? best : null;
  const label = named ? placeNow(named.thing, stage) : "";
  if (name.textContent !== label) name.textContent = label;
  name.hidden = !label;
}
requestAnimationFrame(drawMarks);

// ---- Controls --------------------------------------------------------------
$("#notes").onclick = notebook;
$("#help").onclick = help;
$("#uv").onclick = () => (light(!uv.on), canvas.focus({ preventScroll: true }));
$("#pause").onclick = menu;
addEventListener("keydown", (e) => {
  if (mode !== "play" || dialog.open || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (e.code === "KeyH") help();
  if (e.code === "KeyU" && hasLight()) light(!uv.on);
  if (e.code === "Enter" && hunt && e.target.tagName !== "BUTTON") checkHunt();
});
let toasting;
function toast(text) {
  const el = $("#toast");
  el.textContent = text;
  el.classList.add("on");
  clearTimeout(toasting);
  toasting = setTimeout(() => el.classList.remove("on"), 2600);
}

// For the checks: read and drive a game without a mouse.
window.play = {
  get mission() { return mission; },
  get run() { return run; },
  get view() { return live?.view; },
  get live() { return live; },
  get stage() { return stage; },
  get state() { return s; },
  get marks() { return marks; },
  get mode() { return mode; },
  open: (id) => open(thingOf(mission, id)),
  hang,
  interact,
  get props() { return props; },
  get hunting() { return hunt?.id; },
  // Stand where this thing, or this object, can be reached, looking at it.
  goTo(id) {
    const thing = thingOf(mission, id) ?? { spot: id },
      spot = thing.spot && spotOf(stage, thing.spot),
      { camera, player } = live.view;
    if (thing.at?.eye) {
      Object.assign(player, { feet: 0 }, aimAt([thing.at.eye[0], thing.at.eye[2]], thing.at.p, thing.at.eye[1]));
      live.view.mark();
      return true;
    }
    const stand = spot ? spot.stand : standFor(thing.at.p, thing.at.n, { cells: flood(live, { ...player }), objects: solids(live.view.scene), camera, eye: camera.position.y }, thing.at?.look === "device" ? (thing.at.turn ?? 0) : null);
    if (!stand) return false;
    Object.assign(player, { feet: 0 }, aimAt(stand, spot ? spot.look : thing.at.p, camera.position.y));
    live.view.mark();
    return true;
  },
};
boot();
