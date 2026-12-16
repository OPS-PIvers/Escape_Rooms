// One source for the slate, the sheet on the desk and their notebook copies.
// These were written before the storm, for the families visiting Room 4.
export const slate = {
  greeting: "Goodbye, Pine Hollow!",
  date: "Thursday, February 14, 1957",
  supper: ["After supper", "Class of ’47 desk exhibit", "Slides at the piano"],
  bus: ["Monday", "Bus at seven", "Bring your lunch"],
  erased: "Can our clock come too?",
};

export const remarks = [
  "Ten years ago, sixteen seventh graders wrote letters to the people they’d be in June of 1957. We sealed them in a green tin. I promised I’d never ask where they hid it.",
  "Well, the wreckers start at seven tomorrow morning. I’m going to have to break my promise.",
  "If any of you knows where that tin is, will you stay a minute after supper?",
];

export function speechNotes() {
  return (
    '<div class="letter remarks">' +
    remarks.map((line) => "<p>" + line + "</p>").join("") +
    '<p><i>In pencil, after supper</i> <span class="margin-note">No one knew.</span></p></div>' +
    '<aside class="packing-slip"><b>Room 4 &nbsp; · &nbsp; Packing list</b>' +
    "<p>Class of ’47 desk exhibit, in seating order from the green register.</p>" +
    "<p>14 keepsakes from the last day of school<br>2 pieces of mail in the absentees’ desks</p></aside>"
  );
}

export function blackboard(lit) {
  const panel = ([title, ...lines]) => "<p><b>" + title + "</b><br>" + lines.join("<br>") + "</p>";
  return (
    '<div class="chalk"><p class="board-title">' +
    slate.greeting +
    '</p><p class="chalk-date">' +
    slate.date +
    '</p><div class="board-lists">' +
    panel(slate.supper) +
    panel(slate.bus) +
    "</div></div>" +
    (lit
      ? '<p class="smudge">Under the bus reminder, the light picks up a child’s uneven printing.</p><p class="rubbed-out">“' +
        slate.erased +
        "”</p>"
      : '<p class="smudge">Someone rubbed out a line under Monday’s reminder. A question mark is just visible at the edge of the chalk dust.</p>')
  );
}

export function clockAfterword(s) {
  return s.seen.includes("ghost")
    ? '<p class="clock-answer">That first Monday, the children hear a familiar ticking on the bus. In the front seat, wrapped in Mr Olsen’s scarf, is the Pine Hollow clock.</p>'
    : "";
}
