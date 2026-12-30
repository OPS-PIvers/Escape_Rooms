// Missions made in the Room Maker: what one is, the link that carries it, and
// the working out that tells a teacher whether a student can finish it.
// Nothing here touches the page, so Node can test all of it.
//
//   { v: 1, room, title, intro, minutes, marks, ending, form, things: [...] }
//
// A thing is one place in the room with something to find there:
//
//   id      "a1"
//   spot    an object in the room (stages.js), or
//   at      { p: [x, y, z], n: [x, y, z], look: "note" } for one put anywhere.
//           look "ink" shows only under a UV light. look "sight" is painted
//           across the room and can be read from one place: eye [x, y, z]
//   title   what the student sees at the top of the card
//   text    what they read once it is open
//   pic     a small picture, kept inside the mission. alt: its description
//   gate    questions to answer before the lock can be worked at all
//   lock    what they solve first, or nothing for a plain clue
//   clue    the things that hold this lock's answer
//   gives   the name of an item they pick up. uv: it is the UV light
//   torn    the page is in pieces, and is put together before it can be read
//   after   the thing that must be open before this one can be found
//   end     opening it finishes the mission. all: only once everything else is open
//   lost    a clue to this lock was deleted, and nobody has looked at it since
import { cleanForm } from "../archiveQuiz.js";
import { STAGES, spotOf, doorsTo } from "./stages.js";

export const LIMITS = { things: 60, title: 80, text: 2400, ask: 600, intro: 1500, answer: 80, questions: 12, pic: 400000, ink: 60, sight: 16, torn: 420, tags: 8 };
export const LOOKS = { note: "Note", envelope: "Envelope", poster: "Poster", box: "Lockbox", device: "Puzzle panel", ink: "Hidden writing", sight: "Painted word" };
// Painted in the room: no card to open and nothing to lock.
export const isPaint = (thing) => ["ink", "sight"].includes(thing.at?.look);
export const LOCKS = {
  code: "Number code",
  word: "Word or phrase",
  choice: "Multiple choice",
  order: "Put in order",
  match: "Match pairs",
  arrows: "Arrow lock",
  tags: "Find it in the room",
  switches: "True or false switches",
  scale: "Balance scale",
  clock: "Set the clock",
  gauge: "Set the gauge",
  item: "Needs an item",
};
// Locks with a machine to work by hand (bench.js).
export const DEVICES = ["code", "match", "arrows", "switches", "scale", "clock", "gauge"];
export const ARROWS = { U: "Up", D: "Down", L: "Left", R: "Right" };

const text = (v, max) => (typeof v === "string" || typeof v === "number" ? String(v) : "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim().slice(0, max);
const list = (v) => (Array.isArray(v) ? v : []);
const number = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const amount = (v, places = 2) => (text(v, 20) !== "" && Number.isFinite(Number(v)) && Math.abs(v) < 1e6 ? Number(Number(v).toFixed(places)) : null);
const triple = (v) => (Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n) && Math.abs(n) < 200) ? v.map((n) => Math.round(n * 1000) / 1000) : null);

// ---- Reading ---------------------------------------------------------------
// A mission can come from a link, a file or an AI answer, so nothing in it is
// trusted: every field is copied out by name, cut to size and put in type.
// Notes say what had to be dropped, for the teacher who pasted it.
export function cleanLock(raw, tell = () => {}, stage = null) {
  if (!raw || typeof raw !== "object") return null;
  const kind = String(raw.kind || "").toLowerCase();
  if (!Object.hasOwn(LOCKS, kind)) return null;
  const lock = { kind, ask: text(raw.ask, LIMITS.ask) };
  if (kind === "code") {
    const given = text(raw.answer, 40);
    lock.answer = given.replace(/\D/g, "").slice(0, 8);
    if (/[^\d\s-]/.test(given) || given.replace(/\D/g, "").length > 8) tell(`The code “${given}” was changed to “${lock.answer}”. A code is 2 to 8 digits. Check the clue for it.`);
  }
  if (kind === "word") lock.answers = (Array.isArray(raw.answers) ? raw.answers : [raw.answers ?? raw.answer]).map((a) => text(a, LIMITS.answer)).filter((a) => plain(a)).slice(0, 12);
  if (kind === "choice") {
    lock.questions = list(raw.questions).map(cleanQuestion).slice(0, LIMITS.questions);
    if (list(raw.questions).length > LIMITS.questions) tell(`Only the first ${LIMITS.questions} questions were kept.`);
  }
  if (["order", "match"].includes(kind) && list(raw.items ?? raw.pairs).length > 8) tell("Only the first 8 lines were kept.");
  if (kind === "order") lock.items = list(raw.items).map((t) => text(t, 160)).filter(Boolean).slice(0, 8);
  if (kind === "match")
    lock.pairs = list(raw.pairs)
      .map((p) => (Array.isArray(p) ? [text(p[0], 160), text(p[1], 160)] : ["", ""]))
      .filter((p) => p[0] || p[1])
      .slice(0, 8);
  if (kind === "arrows") lock.answer = arrowsOf(raw.answer).slice(0, 8);
  if (kind === "tags") {
    const given = list(raw.spots).map((s) => text(s, 40));
    lock.spots = [...new Set(given)].filter((s) => !stage || spotOf(stage, s)).slice(0, LIMITS.tags);
    if (lock.spots.length < new Set(given).size) tell("Some of the objects to find aren’t in this room. They were left out.");
    if (raw.ordered === true) lock.ordered = true;
  }
  if (kind === "switches")
    lock.rows = list(raw.rows)
      .map((r) => (Array.isArray(r) ? r : [r?.text ?? r?.statement ?? r?.q, r?.on ?? r?.true ?? r?.answer ?? r?.correct]))
      .map(([say, on]) => {
        const yes = /^(true|t|on|yes|y|1)$/i.test(String(on).trim());
        if (!yes && !/^(false|f|off|no|n|0)$/i.test(String(on).trim())) tell(`We can’t tell if “${text(say, 110)}” is true. It is set to false. Check it.`);
        return [text(say, 110), yes];
      })
      .filter((r) => r[0])
      .slice(0, 8);
  if (kind === "scale") {
    lock.goal = amount(raw.goal);
    lock.weights = list(raw.weights).map((w) => amount(w)).filter((w) => w > 0).slice(0, 8);
    const load = text(raw.load, 40);
    if (load) lock.load = load;
  }
  if (kind === "clock") {
    const m = text(raw.answer, 12).match(/^(\d{1,2})[:.](\d\d)/);
    const minutes = m && m[1] < 25 && m[2] < 60 ? (m[1] % 12) * 60 + Math.round(m[2] / 5) * 5 : null;
    lock.answer = minutes === null ? "" : (Math.floor(minutes / 60) % 12 || 12) + ":" + String(minutes % 60).padStart(2, "0");
    if (m && lock.answer && Number(m[2]) % 5) tell(`The clock moves in steps of 5 minutes, so ${m[0]} was changed to ${lock.answer}. Check the clue for it.`);
  }
  if (kind === "gauge") {
    lock.min = amount(raw.min) ?? 0;
    lock.max = amount(raw.max) ?? 100;
    lock.step = Math.abs(amount(raw.step)) || 1;
    lock.answer = amount(raw.answer);
    if (["min", "max", "step", "answer"].some((k) => /\.\d\d\d*[1-9]/.test(String(raw[k] ?? "")))) tell("The gauge keeps two places after the point. Check its numbers.");
    const unit = text(raw.unit, 14);
    if (unit) lock.unit = unit;
  }
  const seen = text(raw.seen, 40);
  if (seen && stage && spotOf(stage, seen)) lock.seen = seen;
  if (kind === "item") lock.needs = list(raw.needs).map((t) => text(t, 24)).filter(Boolean).slice(0, 6);
  for (const key of ["hint", "why"]) {
    const t = text(raw[key], LIMITS.ask);
    if (t) lock[key] = t;
  }
  return lock;
}
// "Up, up, left" and "UUL" and "↑↑←" all mean the same three presses.
export function arrowsOf(value) {
  const source = String(Array.isArray(value) ? value.join(" ") : (value ?? "")).toUpperCase();
  const words = source.replace(/[↑⬆]/g, " U ").replace(/[↓⬇]/g, " D ").replace(/[←⬅]/g, " L ").replace(/[→➡]/g, " R ").replace(/\bNORTH\b|\bUP\b/g, " U ").replace(/\bSOUTH\b|\bDOWN\b/g, " D ").replace(/\bWEST\b|\bLEFT\b/g, " L ").replace(/\bEAST\b|\bRIGHT\b/g, " R ");
  return words.replace(/[^UDLR]/g, "");
}
function cleanQuestion(raw) {
  // Empty options go. The right answer keeps its words, not its number.
  const given = list(raw?.o ?? raw?.options).slice(0, 4).map((t) => text(t, 240));
  const at = raw?.c ?? raw?.answer;
  // A number, a letter, or the right answer itself, whichever a tool wrote.
  const said = text(at, 240);
  const named = given.findIndex((o) => o && o.toLowerCase() === said.toLowerCase());
  const c = said === "" ? -1 : /^\d+$/.test(said) ? Number(said) : named >= 0 ? named : /^[a-d][).]?$/i.test(said) ? "abcd".indexOf(said[0].toLowerCase()) : -1;
  const o = given.filter(Boolean);
  const right = Number.isInteger(c) && given[c] ? given.slice(0, c).filter(Boolean).length : -1;
  const q = { q: text(raw?.q ?? raw?.question, LIMITS.ask), o, c: right };
  const w = text(raw?.w ?? raw?.why, LIMITS.ask);
  if (w) q.w = w;
  return q;
}
export function clean(raw) {
  const notes = [];
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { mission: null, notes: ["This isn’t a mission."] };
  const room = String(raw.room || "");
  if (!Object.hasOwn(STAGES, room)) return { mission: null, notes: ["The room in this mission doesn’t exist."] };
  const stage = STAGES[room];
  const mission = {
    v: 1,
    room,
    title: text(raw.title, LIMITS.title),
    intro: text(raw.intro, LIMITS.intro),
    minutes: Math.max(0, Math.min(180, Math.round(number(raw.minutes)))),
    marks: raw.marks !== false,
    ending: text(raw.ending, LIMITS.intro),
    things: [],
  };
  const form = cleanForm(raw.form);
  if (form) mission.form = form;
  const ids = new Set(),
    used = new Set();
  const source = list(raw.things);
  if (source.length > LIMITS.things) notes.push(`Only the first ${LIMITS.things} clues and locks were kept.`);
  for (const t of source.slice(0, LIMITS.things)) {
    if (!t || typeof t !== "object") continue;
    let id = text(t.id, 24).replace(/[^\w-]/g, "");
    if (!id || ids.has(id)) id = freshId(ids);
    const thing = { id, title: text(t.title, LIMITS.title), text: text(t.text, LIMITS.text) };
    const spot = String(t.spot || "");
    if (spot) {
      if (!spotOf(stage, spot)) {
        notes.push(`“${thing.title || spot}” was left out. This room has no “${spot.slice(0, 40)}”.`);
        continue;
      }
      if (used.has(spot)) {
        notes.push(`“${thing.title || spot}” was left out. “${spotOf(stage, spot).name}” already holds something.`);
        continue;
      }
      used.add(spot);
      thing.spot = spot;
    } else {
      const p = triple(t.at?.p),
        n = triple(t.at?.n);
      if (!p || !n) {
        notes.push(`“${thing.title || "One clue"}” was left out. It has no place in the room.`);
        continue;
      }
      thing.at = { p, n, look: Object.hasOwn(LOOKS, t.at.look) ? t.at.look : "note" };
      if (thing.at.look === "sight") {
        const eye = triple(t.at.eye);
        if (eye && Math.hypot(...eye.map((v, i) => v - p[i])) > 0.4) thing.at.eye = eye;
        else thing.at.look = "poster";
      }
      if (thing.at.look === "ink" && t.at.wide >= 0.3 && t.at.wide < 1) thing.at.wide = Math.round(t.at.wide * 100) / 100;
      if (Number.isFinite(t.at.turn)) thing.at.turn = Math.round(t.at.turn * 1000) / 1000;
    }
    if (typeof t.pic === "string" && /^data:image\/(webp|png|jpeg);base64,[a-z0-9+/=]+$/i.test(t.pic) && t.pic.length < LIMITS.pic) {
      thing.pic = t.pic;
      const alt = text(t.alt, 300);
      if (alt) thing.alt = alt;
    }
    thing.lock = cleanLock(t.lock, (say) => notes.push(`“${thing.title || spotOf(stage, thing.spot)?.name || "One lock"}”: ${say}`), stage);
    const gate = list(t.gate?.questions ?? t.gate).map(cleanQuestion).slice(0, LIMITS.questions);
    if (isPaint(thing)) {
      if (t.lock || gate.length) notes.push(`“${thing.title || LOOKS[thing.at.look]}” is painted in the room and can’t be locked. Its lock was left out.`);
      thing.lock = null;
      thing.text = thing.text.replace(/\s+/g, " ").slice(0, LIMITS[thing.at.look]).trim();
    } else if (gate.length) {
      // Questions with nothing behind them are a lock of their own.
      if (thing.lock) thing.gate = gate;
      else if (!t.lock) thing.lock = { kind: "choice", ask: "", questions: gate };
    }
    if (t.lock && !thing.lock && !isPaint(thing)) notes.push(`“${thing.title || "One lock"}” has a lock of an unknown kind. It is now a plain clue.`);
    thing.clue = list(t.clue ?? t.lock?.clue).map((c) => text(c, 24));
    const gives = text(t.gives?.name ?? t.gives, 60);
    if (gives && !isPaint(thing)) thing.gives = gives;
    if (thing.gives && t.uv === true) thing.uv = true;
    if (t.torn === true && (thing.text || thing.pic) && !isPaint(thing)) thing.torn = true;
    const after = text(t.after, 24);
    if (after) thing.after = after;
    if (t.end === true) thing.end = true;
    if (t.end === true && t.all === true) thing.all = true;
    if (t.lost === true && thing.lock) thing.lost = true;
    ids.add(id);
    mission.things.push(thing);
  }
  // Links between things that no longer point anywhere.
  for (const thing of mission.things) {
    thing.clue = [...new Set(thing.clue)].filter((c) => ids.has(c) && c !== thing.id);
    if (thing.after && (!ids.has(thing.after) || thing.after === thing.id)) delete thing.after;
    if (thing.lock?.kind === "item") thing.lock.needs = [...new Set(thing.lock.needs)].filter((n) => ids.has(n) && n !== thing.id);
  }
  let ended = false;
  for (const thing of mission.things) {
    if (ended) delete thing.end, delete thing.all;
    ended ||= !!thing.end;
  }
  // One UV light is enough.
  let lit = false;
  for (const thing of mission.things) {
    if (lit) delete thing.uv;
    lit ||= !!thing.uv;
  }
  return { mission, notes };
}
export function freshId(taken) {
  for (let i = 1; ; i++) if (!taken.has("a" + i)) return "a" + i;
}
export const blank = (room) => ({ v: 1, room, title: "", intro: "", minutes: 0, marks: true, ending: "", things: [] });

// ---- Answers ---------------------------------------------------------------
// Case, spaces, accents and punctuation never make a right answer wrong. In
// a number they matter: -5 isn't 5, 1.5 isn't 15 and 3/4 isn't 34.
export const plain = (value) => {
  const said = String(value ?? "").replace(/(\d)(?=[¼-¾⅐-⅞])/g, "$1 ").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().trim();
  return (
    said
      .replace(/&/g, "and")
      .replace(/^(the|an?)\s+(?=\S)/, "")
      .replace(/[−–]/g, "-")
      .replace(/⁄/g, "/")
      .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
      .replace(/(^|[=(,]\s*)-\s*[$£€]?\s*(?=\.?\d)/g, "$1\u0001")
      .replace(/(\d)\s+(?=\d+\s*\/\s*\d)/g, "$1\u0002")
      .replace(/(\d)\s*\/\s*(?=\d)/g, "$1\u0003")
      .replace(/(^|[^\d])\.(?=\d)/g, "$10\u0004")
      .replace(/(\d)\.(?=\d)/g, "$1\u0004")
      .replace(/[^\p{L}\p{N}\u0001-\u0004]/gu, "") || said.replace(/\s/g, "")
  );
};
export function isRight(lock, given) {
  switch (lock.kind) {
    case "code":
      return String(given).replace(/\D/g, "") === lock.answer && !!lock.answer;
    case "word":
      return !!plain(given) && lock.answers.some((a) => plain(a) === plain(given));
    case "order":
      return lock.items.length > 1 && list(given).length === lock.items.length && lock.items.every((t, i) => t === given[i]);
    case "match":
      return lock.pairs.length > 1 && lock.pairs.every((p, i) => p[1] === given?.[i]);
    case "arrows":
      return !!lock.answer && arrowsOf(given) === lock.answer;
    case "tags":
      return lock.spots.length > 0 && list(given).length === lock.spots.length && lock.spots.every((s, i) => (lock.ordered ? given[i] === s : given.includes(s)));
    case "switches":
      return lock.rows.length > 1 && lock.rows.every((r, i) => r[1] === !!given?.[i]);
    case "scale":
      return list(given).length > 0 && cents(list(given).reduce((a, b) => a + Number(b), 0)) === cents(lock.goal);
    case "clock":
      return !!lock.answer && given === lock.answer;
    case "gauge":
      return lock.answer !== null && given !== "" && given !== null && cents(given) === cents(lock.answer);
    default:
      return false;
  }
}
const cents = (n) => Math.round(Number(n) * 100);
// Weights that balance the scale, or null. The fewest, so the key stays short.
export function balance({ goal, weights }) {
  let best = null;
  for (let bits = 1; bits < 1 << weights.length; bits++) {
    const pick = weights.filter((_, i) => bits & (1 << i));
    if (cents(pick.reduce((a, b) => a + b, 0)) === cents(goal) && (!best || pick.length < best.length)) best = pick;
  }
  return best;
}
// One letter out in a word of some length. Never for numbers, and never two:
// hypertonic and hypotonic are different answers.
export function nearly(lock, given) {
  const b = plain(given);
  return lock.answers.some((answer) => {
    const a = plain(answer);
    if (a.length < 5 || /\d/.test(a + b) || Math.abs(a.length - b.length) > 2) return false;
    let row = Array.from({ length: b.length + 1 }, (_, i) => i),
      last = null;
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) {
        next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
        if (last && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], last[j - 2] + 1);
      }
      last = row;
      row = next;
    }
    return row[b.length] === 1;
  });
}
// The answer in words, for the answer key and the last hint.
// short: one spelling of a word, for students.
export function answerText(thing, mission, short = false) {
  const lock = thing.lock;
  switch (lock?.kind) {
    case "code":
      return lock.answer;
    case "word":
      return short ? lock.answers[0] || "" : lock.answers.join(" or ");
    case "choice":
      return lock.questions.map((q) => q.o[q.c] ?? "").join("; ");
    case "order":
      return lock.items.map((t, i) => `${i + 1}. ${t}`).join("  ");
    case "match":
      return lock.pairs.map(([a, b]) => `${a}: ${b}`).join("; ");
    case "arrows":
      return [...lock.answer].map((a) => ARROWS[a]).join(", ");
    case "tags":
      return lock.spots.map((s, i) => (lock.ordered ? i + 1 + ". " : "") + spotOf(STAGES[mission.room], s).name).join(lock.ordered ? "  " : ", ");
    case "switches":
      return "On: " + lock.rows.filter((r) => r[1]).map((r) => r[0]).join("; ");
    case "scale":
      return (balance(lock) || []).join(" + ");
    case "clock":
      return lock.answer;
    case "gauge":
      return lock.answer + (lock.unit ? " " + lock.unit : "");
    case "item":
      return lock.needs.map((id) => thingOf(mission, id)?.gives).filter(Boolean).join(", ");
  }
  return "";
}

// ---- Working it out --------------------------------------------------------
export const thingOf = (mission, id) => mission.things.find((t) => t.id === id);
export const thingAt = (mission, spot) => mission.things.find((t) => t.spot === spot);
// A wall between two parts belongs to the side its words face.
export const areaOf = (thing, stage) => {
  if (thing.spot) return spotOf(stage, thing.spot).area;
  const [x, y, z] = (thing.at.eye ?? thing.at.p).map((v, i) => v + (thing.at.eye ? 0 : thing.at.n[i] * 0.25));
  return stage.area({ x, y, z });
};
export const nameOf = (thing, stage) => thing.title || (thing.spot ? spotOf(stage, thing.spot).name : LOOKS[thing.at.look]);
export const placeOf = (thing, stage) => (thing.spot ? spotOf(stage, thing.spot).name : LOOKS[thing.at.look]);
export const isLocked = (thing) => !!thing.lock;

// The things that must be open before this one can be, and why.
export function needsOf(mission, thing) {
  const stage = STAGES[mission.room];
  const out = [];
  for (const door of doorsTo(stage, areaOf(thing, stage))) {
    const held = thingAt(mission, door.id);
    if (held && held !== thing) out.push({ id: held.id, why: "door" });
  }
  // To tag an object or read it, students must be able to stand in front of it.
  for (const spot of [...(thing.lock?.spots || []), thing.lock?.seen].filter(Boolean))
    for (const door of [...doorsTo(stage, spotOf(stage, spot).area)]) {
      const held = thingAt(mission, door.id);
      if (held && !out.some((n) => n.id === held.id)) out.push({ id: held.id, why: "sees" });
    }
  if (thing.at?.look === "ink") {
    const light = mission.things.find((t) => t.uv);
    if (light) out.push({ id: light.id, why: "uv" });
  }
  if (thing.after) out.push({ id: thing.after, why: "after" });
  if (thing.lock?.kind === "item") for (const id of thing.lock.needs) out.push({ id, why: "item" });
  for (const id of thing.clue || []) out.push({ id, why: "clue" });
  if (thing.end && thing.all) {
    // Everything that doesn't itself wait for the last lock.
    const behind = new Set([thing.id]);
    for (let size = 0; size !== behind.size; ) {
      size = behind.size;
      for (const t of mission.things) if (!behind.has(t.id) && needsOf(mission, t).some((n) => behind.has(n.id))) behind.add(t.id);
    }
    for (const t of mission.things) if (!behind.has(t.id) && !out.some((n) => n.id === t.id)) out.push({ id: t.id, why: "all" });
  }
  return out;
}
// Can the student get to it? (Knowing the answer is another matter.)
export const reachable = (mission, thing, open) => needsOf(mission, thing).every((n) => ["clue", "item", "all", "sees", "uv"].includes(n.why) || open.has(n.id));

// Opens everything that can be opened, round by round, the way a student who
// reads every clue would. Opening one thing never closes another, so this
// finds every thing that can be reached.
export function solve(mission) {
  const open = new Set(),
    order = [],
    rounds = [];
  for (;;) {
    const next = mission.things.filter((t) => !open.has(t.id) && needsOf(mission, t).every((n) => open.has(n.id)));
    if (!next.length) break;
    // The last door comes last, whatever else is still shut.
    const now = next.filter((t) => !t.end);
    const take = now.length ? now : next;
    take.sort((a, b) => !!a.lock - !!b.lock);
    for (const t of take) {
      open.add(t.id);
      order.push(t);
    }
    rounds.push(take);
  }
  return { open, order, rounds, stuck: mission.things.filter((t) => !open.has(t.id)) };
}
// Everything the last lock depends on. The rest can be skipped.
export function neededFor(mission) {
  const end = mission.things.find((t) => t.end);
  const needed = new Set(end ? [end.id] : []);
  for (const id of needed) for (const n of needsOf(mission, thingOf(mission, id))) needed.add(n.id);
  return needed;
}
function questionProblem(questions, first = "Question") {
  const i = questions.findIndex((q) => !q.q || q.o.length < 2 || q.c < 0);
  if (i < 0) return "";
  const q = questions[i],
    which = questions.length > 1 ? `${first} ${i + 1}` : `The ${first.toLowerCase()}`;
  return !q.q ? `${which} is empty.` : q.o.length < 2 ? `${which} needs at least 2 answers.` : `${which} has no right answer marked.`;
}
// What a lock is still missing, in the teacher's words.
export function lockProblem(thing) {
  const lock = thing.lock;
  if (!lock) return "";
  const first = thing.gate && questionProblem(thing.gate, "First question");
  if (first) return first;
  switch (lock.kind) {
    case "code":
      return lock.answer.length < 2 ? "Add a code of 2 to 8 digits." : "";
    case "word":
      return lock.answers.length ? "" : "Add the answer.";
    case "choice": {
      if (!lock.questions.length) return "Add a question.";
      return questionProblem(lock.questions);
    }
    case "order":
      return lock.items.length < 3 ? "Add at least 3 items." : new Set(lock.items).size < lock.items.length ? "Two items are the same." : "";
    case "match":
      if (lock.pairs.length < 3 || lock.pairs.some((p) => !p[0] || !p[1])) return "Add at least 3 full pairs.";
      return new Set(lock.pairs.map((p) => p[0])).size < lock.pairs.length || new Set(lock.pairs.map((p) => p[1])).size < lock.pairs.length ? "Two pairs share the same words." : "";
    case "arrows":
      return lock.answer.length < 3 ? "Add at least 3 arrows." : "";
    case "tags":
      return lock.spots.length ? "" : "Select the objects students must find.";
    case "switches":
      return lock.rows.length < 3 ? "Add at least 3 statements." : !lock.rows.some((r) => r[1]) ? "Mark at least one statement true." : "";
    case "scale":
      return !(lock.goal > 0) ? "Add the weight to balance." : lock.weights.length < 2 ? "Add at least 2 weights." : !balance(lock) ? `No set of these weights adds up to ${lock.goal}.` : "";
    case "clock":
      return lock.answer ? "" : "Add a time, such as 3:40.";
    case "gauge": {
      if (lock.answer === null) return "Add the right reading.";
      if (lock.max <= lock.min) return "The gauge must end higher than it starts.";
      if (lock.answer < lock.min || lock.answer > lock.max) return "The right reading isn’t on the gauge.";
      if ((lock.max - lock.min) / lock.step > 200) return "The gauge has too many steps. Use a larger step.";
      return Math.abs((lock.answer - lock.min) / lock.step - Math.round((lock.answer - lock.min) / lock.step)) > 1e-6 ? "The needle can’t stop on the right reading. Change the step." : "";
    }
    case "item":
      return lock.needs.length ? "" : "Select the item that opens it.";
  }
  return "";
}
// { stops: things that make the mission impossible, notes: worth a look }
export function check(mission) {
  const stage = STAGES[mission.room];
  const stops = [],
    notes = [];
  const name = (t) => `“${nameOf(t, stage)}”`;
  if (!mission.things.length) return { stops: [{ say: "Add a clue or a lock to the room." }], notes, ...solve(mission), needed: new Set() };
  if (!mission.title) stops.push({ id: null, field: "title", say: "Add a title." });
  for (const t of mission.things) {
    const say = lockProblem(t);
    if (say) stops.push({ id: t.id, say: `${name(t)}: ${say}` });
    else if (!t.lock && !t.text && !t.pic && !t.gives && !t.end) stops.push({ id: t.id, say: `${name(t)} is empty. Add text or a picture.` });
    if (t.at?.look === "ink" && !mission.things.some((x) => x.uv)) stops.push({ id: t.id, say: `${name(t)} needs a UV light. Select a clue that holds an item, then mark the item as the UV light.` });
    if (t.torn && t.text.length > LIMITS.torn) stops.push({ id: t.id, say: `${name(t)}: a torn page holds ${LIMITS.torn} letters. This one has ${t.text.length}.` });
    if (t.lock?.kind === "item")
      for (const id of t.lock.needs) if (!thingOf(mission, id)?.gives) stops.push({ id, say: `${name(thingOf(mission, id))} must give an item to open ${name(t)}.` });
  }
  const end = mission.things.find((t) => t.end);
  if (!end) stops.push({ id: null, field: "end", say: "Select the lock that finishes the mission." });
  const found = solve(mission);
  if (found.stuck.length) {
    // Blame the first cause, not everything behind it.
    const roots = found.stuck.filter((t) => !needsOf(mission, t).some((n) => !found.open.has(n.id) && !reaches(mission, n.id, t.id)));
    const told = new Set();
    for (const t of roots.length ? roots : found.stuck.slice(0, 1)) {
      const n = needsOf(mission, t).find((x) => !found.open.has(x.id));
      if (told.has(n.id)) continue;
      told.add(t.id);
      const other = name(thingOf(mission, n.id));
      const why = { door: `It is behind ${other}`, after: `It appears after ${other}`, item: `It needs the item from ${other}`, clue: `Its answer is in ${other}`, sees: `Students must get past ${other} to work it out`, uv: `The UV light is in ${other}`, all: `It waits for ${other}` }[n.why];
      stops.push({ id: t.id, say: `Students can’t open ${name(t)}. ${why}. ${other} can’t be opened before ${name(t)}.` });
    }
  }
  const needed = neededFor(mission);
  for (const t of mission.things) {
    if ((["code", "arrows"].includes(t.lock?.kind) || (["clock", "gauge"].includes(t.lock?.kind) && !t.lock.ask)) && !t.clue.length && !t.lock.seen && !lockProblem(t)) notes.push({ id: t.id, field: "clue", say: `Where do students find the answer to ${name(t)}?` });
    if (t.lost) notes.push({ id: t.id, field: "clue", lost: true, say: `A clue for ${name(t)} was deleted. Check that students can still work out the answer.` });
  }
  const extra = end && !stops.length ? mission.things.filter((t) => !needed.has(t.id) && found.open.has(t.id)) : [];
  if (extra.length) notes.push({ id: extra[0].id, extra: extra.map((t) => t.id), say: extra.length === 1 ? `Students can finish without opening ${name(extra[0])}.` : `Students can finish without opening ${extra.length} of the clues and locks.` });
  return { stops, notes, ...found, needed };
}
const reaches = (mission, from, to) => {
  const seen = new Set([from]);
  for (const id of seen) {
    if (id === to) return true;
    for (const n of needsOf(mission, thingOf(mission, id))) seen.add(n.id);
  }
  return false;
};

// ---- Playing ---------------------------------------------------------------
// The thing a stuck student should go to next: first something they can reach
// and haven't opened that the ending depends on.
export function nextUp(mission, open) {
  const needed = neededFor(mission);
  const ready = solve(mission).order.filter((t) => !open.has(t.id) && needsOf(mission, t).every((n) => open.has(n.id)));
  return ready.find((t) => needed.has(t.id)) || ready[0] || null;
}
// Three hints for one thing, each saying more than the last.
export function hintsFor(mission, thing) {
  const stage = STAGES[mission.room];
  const area = stage.areas[areaOf(thing, stage)].name;
  const place = thing.spot ? spotOf(stage, thing.spot).name : (thing.at.look === "device" && thing.title) || LOOKS[thing.at.look];
  const lock = thing.lock;
  const out = [(lock ? "Work on this next: " : "Something is waiting here: ") + place + ", " + area + "."];
  if (thing.at?.look === "ink") {
    const [x, , z] = thing.at.p;
    const near = stage.spots.filter((s) => s.look && s.area === areaOf(thing, stage)).sort((a, b) => Math.hypot(a.look[0] - x, a.look[2] - z) - Math.hypot(b.look[0] - x, b.look[2] - z))[0];
    const flat = Math.abs(thing.at.n[1]) > 0.7;
    out.push(`Turn on the UV light and look at the ${flat ? (thing.at.p[1] < 0.3 ? "floor" : "tables") : "walls"} there.`);
    if (near) out.push("It is close to this: " + near.name + ".");
  }
  if (thing.at?.look === "sight") out.push("The paint makes sense from one place only. Walk back and forth until the pieces join.");
  if (isPaint(thing)) out.push("It says: " + thing.text);
  if (!lock) return out;
  const from = thing.clue.map((id) => nameOf(thingOf(mission, id), stage));
  if (lock.hint) out.push(lock.hint);
  else if (lock.kind === "item") out.push("You need: " + answerText(thing, mission) + ".");
  else if (from.length) out.push("Read again: " + from.join(", ") + ".");
  else if (lock.seen) out.push("Look closely at this: " + spotOf(stage, lock.seen).name + ".");
  if (lock.kind !== "item") out.push("Answer: " + answerText(thing, mission, true));
  return out;
}
// Every lock as a question, in the order students meet them, so a class's
// score codes show which ones went wrong.
export function questionsOf(mission) {
  const stage = STAGES[mission.room];
  const asked = (id, questions, mark) => questions.map((q, i) => ({ key: id + ":" + mark + i, q: q.q, o: q.o, c: q.c, ...(q.w ? { w: q.w } : {}) }));
  return solve(mission).order.flatMap((t) => [...asked(t.id, t.gate || [], "g"), ...ofLock(t)]);
  function ofLock(t) {
    return !t.lock || t.lock.kind === "item"
      ? []
      : t.lock.kind === "choice"
        ? asked(t.id, t.lock.questions, "")
        : [{ key: t.id + ":0", q: t.lock.ask || nameOf(t, stage), o: [answerText(t, mission)], c: 0, ...(t.lock.why ? { w: t.lock.why } : {}) }];
  }
}
// With a team, each player reads different clues. Locks are for everyone.
// Clues are dealt in the order they turn up, so nobody waits long for one.
export function dealt(mission, players) {
  const readers = new Map();
  if (players < 2) return readers;
  let turn = 0;
  const feeds = new Set(mission.things.flatMap((t) => t.clue));
  for (const t of solve(mission).order) if ((t.text || t.pic) && !t.end && !isPaint(t) && (feeds.has(t.id) || !t.lock)) readers.set(t.id, (turn++ % players) + 1);
  return readers;
}

// ---- Links -----------------------------------------------------------------
const B64 = { "+": "-", "/": "_", "=": "" };
async function pipe(bytes, stream) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
}
// Only what isn't the default is written, so a link stays short.
export function slim(mission) {
  const out = { ...mission, things: mission.things.map((t) => Object.fromEntries(Object.entries(t).filter(([, v]) => v !== null && v !== "" && v !== undefined && !(Array.isArray(v) && !v.length)))) };
  for (const key of ["intro", "ending", "form"]) if (!out[key]) delete out[key];
  if (!out.minutes) delete out.minutes;
  if (out.marks) delete out.marks;
  return out;
}
export async function pack(mission) {
  const bytes = await pipe(new TextEncoder().encode(JSON.stringify(slim(mission))), new CompressionStream("deflate-raw"));
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s).replace(/[+/=]/g, (ch) => B64[ch]);
}
export async function unpackLink(code) {
  const s = atob(String(code).replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = await pipe(Uint8Array.from(s, (ch) => ch.charCodeAt(0)), new DecompressionStream("deflate-raw"));
  return JSON.parse(new TextDecoder().decode(bytes));
}
// The mission in a share link, a mission file or plain JSON, or null.
export async function readAny(value) {
  const source = String(value).trim();
  try {
    const ready = source.match(/#ready=(\w+)\s*$/);
    if (ready) return clean((await import("./samples.js")).sampleFor(ready[1] + ".html").mission).mission;
    const link = source.match(/#m=([\w\s-]+)/);
    return clean(link ? await unpackLink(link[1]) : JSON.parse(source)).mission;
  } catch {
    return null;
  }
}
// A short name for this exact mission, for a student's saved place in it.
export function markOf(mission) {
  let h = 2166136261;
  for (const ch of JSON.stringify(slim(mission))) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return (h >>> 0).toString(36);
}
