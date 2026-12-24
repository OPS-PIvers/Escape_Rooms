// Ms. Varga on the radio. She's down at the main doors with the buses and
// can hear you, so what you find comes back to you in her voice. Each call
// is heard once, in order, when nothing is open. She never gives an answer
// away, and she goes quiet at the one moment that matters.
const has = (s, id) => s.items.includes(id);
const outage = (s) => s.power === false;

export const calls = [
  ["dark", outage,
    "There go the lights. You all right in there? The class is safe in the cafeteria, and I’m at the main doors with ninety kids and a bus in the snowbank. Use your flashlight."],
  ["copier", (s) => outage(s) && s.trayFull,
    "Was that the copier? It’s on a red outlet. Those run off the generator. Go and see what it wants."],
  ["letter", (s) => has(s, "page2"),
    "Signed J, to somebody called K. That’s page two? Then page one’s about. Theo was at the copier at 11:02. He booked Study Room A."],
  ["poem", (s) => has(s, "page1"),
    "A poem. Huh. Well, if it wants you to look something up, my computer’s on a red outlet too."],
  ["shelf", (s) => s.found && !has(s, "envelope"),
    "The nine hundreds. That’s the range at the back, the one that doesn’t roll. Mind your toes on the others."],
  ["envelope", (s) => has(s, "envelope") && !s.serverIn,
    "The lighthouse puzzle? I put that out every December. It’s never been finished. I always thought we’d lost the pieces."],
  ["server", (s) => s.serverIn,
    "Say that name again? … J. Moreno. Two thousand and six. … Sorry. Bad signal. Finish the puzzle. Please."],
  ["lab", (s) => s.proof?.open && !s.proof.handle,
    "The print lab? That’s on the red circuit too, then. There’s a bookcase in there on rails. The crank’s locked in the Chromebook cart. I put it there myself."],
  ["booth", (s) => s.proof?.booth && !s.proof.restored,
    "You’re where? … Behind the bookcase. … I haven’t been in there since I was… Is the tape machine still there?"],
  ["tape", (s) => s.proof?.restored && !s.released,
    "You left your radio on. I heard that. … No, I’m fine. It’s the snow. Keep going."],
  ["sky", (s) => s.flipped && !s.released,
    "The whole sky? All of it? Don’t let anybody touch that table."],
  ["lights", (s) => s.released && !outage(s),
    "Lights! They got the line back up. What did it print? … No. Don’t read it to me. Leave me a note. I’m on my way."],
];

// The next thing she'd say, or nothing.
export const nextCall = (s) => {
  const heard = s.heard || [];
  // A call whose moment has passed is never played late.
  const last = Math.max(-1, ...heard.map((id) => calls.findIndex(([k]) => k === id)));
  for (let i = calls.length - 1; i > last; i--) if (calls[i][1](s)) return i === 1 && !heard.includes("dark") ? calls[0] : calls[i];
  return null;
};
