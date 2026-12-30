// What a missed question leaves behind, in every room: the teacher's
// explanation, read before the next question comes up. Only questions that
// have one stop here.
const esc = (t) => String(t).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

export const whyHTML = (missed, cost = "") =>
  '<div class="why"><small>Not that one</small><p class="slip-q">' +
  esc(missed.q) +
  '</p><p class="why-text">' +
  esc(missed.w) +
  "</p>" +
  (cost ? '<p class="why-cost">' + cost.trim() + "</p>" : "") +
  "</div>";

// Fills a room's card with the explanation. next() brings up the next question.
export function explain(box, missed, cost, next) {
  box.innerHTML = whyHTML(missed, cost) + '<button type="button" class="why-next">Next question</button>';
  // Reading an explanation never costs time, even over a running puzzle.
  const clock = box.closest("dialog.ticking");
  clock?.classList.remove("ticking");
  box.querySelector("button").onclick = () => {
    clock?.classList.add("ticking");
    next();
  };
  // The answer buttons have gone, and the keyboard's place with them.
  box.tabIndex = -1;
  box.focus({ preventScroll: true });
}
