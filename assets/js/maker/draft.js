// Whole missions a teacher doesn't have to build by hand: one made from a
// pasted quiz, and one drafted by the AI tool a school already uses. Neither
// sends anything anywhere: the teacher copies a prompt out and pastes the
// answer back.
import { STAGES, spotOf } from "./stages.js";
import { clean, solve, check } from "./mission.js";

// What a quiz mission is about in each room, whatever the subject.
const STORIES = {
  "archive.html": {
    title: "The Night Clerk’s Exam",
    intro: "The night clerk locks every door by midnight and leaves questions for whoever is still inside. Each right answer gives you one digit. Collect the digits, open the doors and get out to the river.",
    ending: "The bell rings out over the water. Somewhere below, a boat turns toward the steps to fetch you.",
  },
  "lesson.html": {
    title: "Kept After School",
    intro: "The teacher has gone home and the front door is locked. On the desk is one line: “Show me what you know.” Questions are hidden around the schoolroom. Each right answer gives you one digit of a code.",
    ending: "The lock turns and cold air comes in. On the outside of the door is a note: “Well done. See you tomorrow.”",
  },
  "media.html": {
    title: "After the Bell",
    intro: "You stayed to finish a project and the doors locked on their timer. The media specialist left a way out for anyone who has been paying attention in class. Answer the questions and collect the codes.",
    ending: "The door clicks open. You have time to get to your locker before the next class.",
  },
  "science_lab.html": {
    title: "Storm Watch",
    intro: "A storm has cut off the research station, and every lock has gone to its backup code. The codes are held by the station’s training questions. Answer them, open the doors and get out on deck.",
    ending: "The outer door swings open. The rain has stopped, and a boat is already on its way in.",
  },
  "second_copy.html": {
    title: "The Last Tour",
    intro: "The museum closes in a few minutes and the last tour has left without you. The guard runs a quiz trail for school groups, and its codes open the doors on the way out. Find the questions and follow the trail.",
    ending: "The exit opens onto the street just as the lights go down behind you.",
  },
};

// quiz: [{ q, o, c, w }]. Questions fill the room's objects round by round.
// Every object gives one digit, and the digits of a round open its door.
export const QUIZ_MIN = 4,
  QUIZ_MAX = 60;
export function fromQuiz(room, { title = "", questions, minutes = 0 }) {
  const stage = STAGES[room],
    story = STORIES[room];
  const list = questions.slice(0, QUIZ_MAX);
  const rounds = Math.min(stage.chain.length, list.length < 8 ? 1 : list.length < 12 ? 2 : 3);
  let n = [...JSON.stringify(list.map((q) => q.q))].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const digit = () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0), 1 + Math.floor((n / 4294967296) * 9));
  const things = [];
  let at = 0;
  for (let r = 0; r < rounds; r++) {
    const { places, lock } = stage.chain[r];
    const share = Math.ceil((list.length - at) / (rounds - r));
    const batch = list.slice(at, at + share);
    at += share;
    const used = places.slice(0, Math.min(places.length, batch.length));
    const door = spotOf(stage, lock),
      doorId = "door" + (r + 1);
    const digits = used.map(digit);
    used.forEach((spot, i) => {
      const mine = batch.filter((_, k) => k % used.length === i);
      things.push({
        id: `q${r + 1}${i + 1}`,
        spot,
        title: spotOf(stage, spot).name,
        lock: { kind: "choice", ask: "", questions: mine.map(({ q, o, c, w }) => ({ q, o, c, ...(w ? { w } : {}) })) },
        text: `Digit ${i + 1} of ${used.length} for “${door.name}” is ${digits[i]}.`,
        ...(r ? { after: "door" + r } : {}),
      });
    });
    things.push({
      id: doorId,
      spot: lock,
      title: door.name,
      lock: { kind: "code", ask: "Put your digits in order.", answer: digits.join(""), hint: "Each question you answered gave you one digit. They are all in your notebook." },
      clue: used.map((_, i) => `q${r + 1}${i + 1}`),
      ...(r ? { after: "door" + r } : {}),
      ...(r === rounds - 1 ? { end: true } : {}),
    });
  }
  return clean({ v: 1, room, title: title || story.title, intro: story.intro, ending: story.ending, minutes, things }).mission;
}

// ---- AI --------------------------------------------------------------------
export function aiPrompt(room, { topic, grade = "", minutes = 30, count = 9 }) {
  const stage = STAGES[room];
  const places = Object.entries(stage.areas).map(([id, area]) => {
    const list = stage.spots.filter((s) => s.area === id).map((s) => `${s.id} (${s.name})`);
    const door = area.door && spotOf(stage, area.door);
    return `${area.name}${door ? `, reached through "${door.id}"` : ", where students start"}: ${list.join(", ")}`;
  });
  return `Write an escape room mission for a class. Students walk through a 3D room, find clues in objects and open locks.

Topic: ${topic}${grade ? "\nStudents: " + grade : ""}
Length: about ${minutes} minutes, ${count} objects
Room: ${stage.place}

Objects you can use. Copy the id exactly. Use each id once at most.
${places.join("\n")}

Reply with one block of JSON and nothing else, in this shape:

{
  "title": "Under 50 characters",
  "intro": "Two short paragraphs. Who the students are, what is wrong, what they must do.",
  "minutes": ${minutes},
  "ending": "Two or three sentences shown when they finish.",
  "things": [
    { "id": "a1", "spot": "an object id", "title": "Short title", "text": "A clue the student reads." },
    { "id": "a2", "spot": "an object id", "title": "Short title",
      "lock": { "kind": "code", "ask": "What the lock says.", "answer": "4172", "hint": "A nudge that doesn't give the answer." },
      "clue": ["a1"], "text": "What is inside once it opens.", "gives": "Name of an item, if they pick one up" },
    { "id": "a3", "spot": "an object id", "title": "Short title", "end": true,
      "lock": { "kind": "item", "ask": "What the lock says.", "needs": ["a2"] } }
  ]
}

Kinds of lock:
- code: "answer" is 2 to 8 digits.
- word: "answers" is a list of every spelling to accept.
- choice: "questions" is a list of { "q": "question", "o": ["option", "option", "option", "option"], "c": 0, "w": "why the right answer is right" }. "c" is the place of the right option, counting from 0.
- order: "items" is 3 to 6 short lines in the right order.
- match: "pairs" is 3 to 6 pairs, each ["left", "right"].
- arrows: "answer" uses the letters U, D, L and R, 3 to 6 of them.
- item: "needs" is a list of ids. Each of those things must have "gives".

Rules:
- Students must use the topic to open locks. A code should be worked out from a clue and not just copied.
- "clue" lists the ids of the things that hold a lock's answer. Those things must be reachable before the lock.
- An object in another area can only be reached after its door is open. Put a lock on the door if you use one.
- Use at least four kinds of lock. Exactly one thing has "end": true, and it needs what came before.
- Every clue in "text" must match the answer it leads to. Work through the whole mission once to check.
- Only one answer can be right in every order and match lock.
- Check every fact. Use words these students can read. Keep each text under 90 words.
- No violence, no real people from the school, nothing scary.`;
}

// The mission in an AI tool's answer, put right where that can be done
// safely. notes: what the teacher should know. mission is null if it can't
// be read at all.
export function readDraft(answer, room) {
  const data = findJSON(String(answer));
  if (!data) return { mission: null, notes: [unfinished(String(answer)) ? "This answer stops partway. Ask the AI tool to continue, then paste both parts together." : "We can’t read this answer. Copy the whole answer, from the first { to the last }."] };
  const stage = STAGES[room];
  const things = Array.isArray(data.things) ? data.things : [];
  // Tools often write an object's name where its id should be.
  const byName = new Map(stage.spots.flatMap((s) => [[s.id.toLowerCase(), s.id], [s.name.toLowerCase(), s.id]]));
  for (const t of things) {
    if (!t || typeof t !== "object") continue;
    const spot = String(t.spot ?? "").toLowerCase().replace(/\s*\(.*\)$/, "").trim();
    if (byName.has(spot)) t.spot = byName.get(spot);
    // And a title where its id should be.
    const idOf = (v) => (things.some((x) => x?.id === v) ? v : (things.find((x) => [x?.title, x?.spot].some((k) => k && String(k).toLowerCase() === String(v).toLowerCase()))?.id ?? v));
    const ids = (v) => (typeof v === "string" ? [v] : Array.isArray(v) ? v : []).map(idOf);
    if (t.clue) t.clue = ids(t.clue);
    if (t.lock?.clue) t.lock.clue = ids(t.lock.clue);
    if (t.lock?.needs) t.lock.needs = ids(t.lock.needs);
    if (t.lock?.kind) t.lock.kind = String(t.lock.kind).toLowerCase().trim();
    if (t.lock?.kind === "choice" && !t.lock.questions && t.lock.q) t.lock.questions = [t.lock];
  }
  const { mission, notes } = clean({ ...data, v: 1, room });
  if (!mission?.things.length) return { mission: null, notes: notes.length ? notes : ["This answer has no clues or locks in it. Ask the AI tool to try again."] };
  // Something has to be last.
  if (!mission.things.some((t) => t.end)) {
    const last = solve(mission).order.filter((t) => t.lock).pop();
    if (last) last.end = true;
  }
  const found = check(mission);
  if (found.stops.length) notes.push(found.stops.length === 1 ? "One thing needs fixing. It is listed under Check." : `${found.stops.length} things need fixing. They are listed under Check.`);
  return { mission, notes };
}
// More brackets open than shut: the tool ran out of room.
function unfinished(text) {
  const body = text.slice(text.indexOf("{")).replace(/"(?:[^"\\]|\\.)*"/g, "");
  return text.includes("{") && (body.match(/[{[]/g) || []).length > (body.match(/[}\]]/g) || []).length;
}
// A line break typed inside a string, which JSON doesn't allow.
const oneLine = (text) => text.replace(/"(?:[^"\\]|\\[\s\S])*"/g, (s) => s.replace(/\r?\n/g, "\\n").replace(/\t/g, "\\t"));
function findJSON(text) {
  const from = text.indexOf("{"),
    to = text.lastIndexOf("}");
  if (from < 0 || to < from) return null;
  const body = text.slice(from, to + 1);
  const tries = [
    body,
    // Trailing commas and comments.
    body.replace(/^\s*\/\/.*$/gm, "").replace(/,(\s*[}\]])/g, "$1"),
    // A word processor's curly quotes around keys and values.
    body.replace(/[“”](?=\s*[:,}\]])|(?<=[{[,:]\s*)[“”]/g, '"').replace(/,(\s*[}\]])/g, "$1"),
  ];
  for (const t of [...tries, ...tries.map(oneLine)])
    try {
      const data = JSON.parse(t);
      if (data && typeof data === "object") return data.mission && !data.things ? data.mission : data;
    } catch {}
  return null;
}
