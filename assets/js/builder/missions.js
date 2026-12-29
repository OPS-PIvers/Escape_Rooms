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
  // Reads the list again each time, so two open builders don't undo each other.
  const save = (mission) => write([...all().filter((m) => m.id !== mission.id), { ...mission, saved: Date.now() }]);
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
        .map((q) => ({ t: String(q.t ?? q.topic ?? ""), q: String(q.q ?? q.question ?? ""), o: (q.o ?? q.options ?? []).map(String), c: Number(q.c ?? q.answer) }))
        .filter((q) => q.q && q.o.length === 4 && q.c >= 0 && q.c <= 3);
      return { room, config: (!Array.isArray(payload) && payload.config) || {}, questions };
    } catch {
      return null;
    }
  }
  return { inRoom, get, newId, save, remove, readLink };
})();
