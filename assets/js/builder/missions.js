// Missions a teacher has built, kept in this browser so that a refresh or a
// closed laptop costs nothing, and reading a mission back out of its link.
// A plain script like csv.js, so it also loads when the builder is opened
// from a folder. Nothing here touches the page, so Node can test it.
globalThis.missionStore = (() => {
  const KEY = "escape-rooms-missions";
  const PAGES = ["archive.html", "lesson.html", "media.html", "science_lab.html", "second_copy.html", "classic_classroom.html", "office.html", "classic_lab.html"];

  function all() {
    try {
      const list = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(list) ? list.filter((m) => m && m.id && Array.isArray(m.questions)) : [];
    } catch {
      return [];
    }
  }
  function write(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
      return true;
    } catch {
      return false;
    }
  }
  // Newest first.
  const inRoom = (room) => all().filter((m) => m.room === room).sort((a, b) => b.saved - a.saved);
  const get = (id) => all().find((m) => m.id === id) || null;
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // Reads the list again each time, so two open builders don't undo each
  // other's missions. What was shared stays with a mission as it changes.
  const save = (mission) => write([...all().filter((m) => m.id !== mission.id), { shared: get(mission.id)?.shared, ...mission, saved: Date.now() }]);
  // Students play the questions as they were when the link was made, and
  // their score codes match only those. Keep each set that went out.
  function share(id, questions) {
    const m = get(id);
    if (!m || !questions.length) return;
    const same = JSON.stringify(questions);
    const shared = [...(m.shared || []).filter((q) => JSON.stringify(q) !== same), questions].slice(-8);
    write(all().map((x) => (x.id === id ? { ...x, shared } : x)));
  }
  // A mission already here that holds exactly this lesson.
  const find = (room, title, questions) => inRoom(room).find((m) => (m.title || "") === title && JSON.stringify(m.questions) === JSON.stringify(questions));
  const remove = (id) => write(all().filter((m) => m.id !== id));

  // { room, config, questions } from a share link, or null.
  function readLink(text) {
    try {
      const url = new URL(String(text).trim().replace(/\s+/g, ""));
      const data = new URLSearchParams(url.search).get("data") || new URLSearchParams(url.hash.replace(/^#/, "")).get("data");
      let room = url.pathname.split("/").pop();
      if (room === "classroom.html") room = "lesson.html";
      if (!data || !PAGES.includes(room)) return null;
      const bytes = Uint8Array.from(atob(data.replace(/ /g, "+")), (ch) => ch.charCodeAt(0));
      const payload = JSON.parse(new TextDecoder().decode(bytes));
      const list = Array.isArray(payload) ? payload : payload.questions;
      if (!Array.isArray(list)) return null;
      const questions = list
        .map((q) => ({ t: String(q.t ?? q.topic ?? ""), q: String(q.q ?? q.question ?? ""), o: (q.o ?? q.options ?? []).map(String), c: Number(q.c ?? q.answer), ...(q.w ? { w: String(q.w) } : {}) }))
        .filter((q) => q.q && q.o.length >= 2 && q.o.length <= 4 && q.c >= 0 && q.c < q.o.length);
      return { room, config: (!Array.isArray(payload) && payload.config) || {}, questions };
    } catch {
      return null;
    }
  }
  return { KEY, inRoom, get, newId, save, remove, share, find, readLink };
})();
