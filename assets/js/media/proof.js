import { cardKey } from "./postcard.js";

// The second trail is generated separately so a resumed game keeps every
// original answer (including the cuts and rotations of the jigsaw).
export const edition = seed => ((seed >>> 5) ^ seed) & 1;

export function proofCase(c) {
  const [h, m] = c.sent.time.split(" ")[0].split(":").map(Number);
  const code = String((h + 12) * 100 + m);
  const variant = edition(c.seed);
  const order = [0, 1, 2];
  const n = c.seed % 6;
  order.unshift(...order.splice(n % 3, 1));
  if (n >= 3) [order[1], order[2]] = [order[2], order[1]];
  return {
    code, variant, order, timeline: timeline({ variant }), drawer: cardKey(c.seed).drawer,
    // A half-turn is two clicks. Directions face the square socket.
    winds: variant ? [1, -2, 1] : [-1, 2, -1],
    // The films start on three different corners, so no plate hides another.
    offsets: order.map((_,i) => 1 + ((order[(i+1)%3] + (c.seed >>> 9)) % 3)),
  };
}
export const newProof = () => ({
  open: false, plate: [0, 0, 0], registered: false,
  handle: false, fitted: false, winding: 0, resets: 0, booth: false,
  splice: [], restored: false, tail: false, disposition: null,
  checked: [], verified: false,
  // The removable grille is optional, even in teacher-led games.
  file: 0, stock: false, cuts: 0, scraps: 0, strip: null, reply: false,
});

export function wind(p, key, direction) {
  if (!p.fitted || p.booth || ![1, -1].includes(direction)) return false;
  const sequence = key.winds.flatMap(v => Array(Math.abs(v)).fill(Math.sign(v)));
  if (sequence[p.winding] !== direction) {
    p.winding = 0;
    p.resets++;
    return false;
  }
  p.booth = ++p.winding === sequence.length;
  return true;
}

export function dispositionEnding(s) {
  const p = s.proof;
  if (!p?.restored || !p.disposition) return null;
  if (p.disposition === "seal") return s.gave ? "both" : "sealed";
  if (p.disposition === "master") return p.tail ? "overrun" : "air";
  if (p.disposition === "cut" && p.verified && s.gave && !p.tail) return "credits";
  if (p.disposition === "cut") return "edit";
  return null;
}

export const inks = ["Cyan", "Magenta", "Yellow"];
export const colors = ["#009ec8", "#df2861", "#f6c913"];
export const instructions = (key, mirrored = false) => key.winds.map(n =>
  ((mirrored ? -n : n) < 0 ? "left" : "right") + " " + Math.abs(n)
).join("  /  ");

export function angles(p, key) {
  return p.plate.map((turns, i) => (turns + key.offsets[i]) % 4);
}

// Both the tabletop and examination view use the very same separations.
// The black target is fixed. Each acetate has an asymmetric corner mark.
export function drawProof(ctx, p, key) {
  ctx.fillStyle = "#fff9df";
  ctx.fillRect(0, 0, 360, 360);
  ctx.save();
  ctx.translate(180,180);
  ctx.textAlign = "center";
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "#243131";
  ctx.strokeRect(-151,-151,302,302);
  ctx.strokeRect(-147,-147,294,294);
  ctx.strokeRect(-171,-171,25,25);
  ctx.fillStyle = "#243131";
  ctx.font = "bold 11px monospace";
  ctx.fillText("▲   REGISTER   /   06",0,-160);
  angles(p, key).forEach((turn, i) => {
    ctx.save();
    ctx.rotate(turn*Math.PI/2);
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = ctx.strokeStyle = colors[i];
    ctx.beginPath();
    ctx.arc(-158,-158,9,0,Math.PI*2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0,-20,68+i*10,-2.94,-.2);
    ctx.stroke();
    for (let j=-10;j<=10;j++) {
      const h = 6 + Math.abs(Math.sin(j*1.8))*Math.max(0,51-Math.abs(j)*5);
      ctx.fillRect(j*11-5+i*2,-20-h,7,h*2);
    }
    ctx.font = "900 44px sans-serif";
    ctx.fillText("SIDE  B",i*2-2,84);
    ctx.font = "bold 14px monospace";
    ctx.fillText("KAY   +   JESS",i-1,110);
    ctx.restore();
  });
  if (p.registered || !angles(p,key).some(Boolean)) {
    ctx.fillStyle = "#162c32";
    ctx.font = "bold 13px monospace";
    ctx.fillText("BACK   /   " + instructions(key,true).toUpperCase(),0,135);
    ctx.fillText("WINDOW CARDS   /   FLAT FILE  0" + key.drawer,0,169);
  }
  ctx.restore();
}

export const cuts = [
  ["The hall", "The metal double doors clunk. A locker bangs twice. A girl counts in on her fingers, then laughs. “Sorry, you can’t hear that on radio.”"],
  ["The desk", "A stamp hits paper. Two little beeps. Someone whispers, “We have to give this back by lunch.”"],
  ["The road", "An engine turns over. Three quick notes on the horn. A seat spring creaks under the microphone."],
];

export const cue = key => key.variant
  ? "Start on the bus. Come through the double doors. Sign the recorder back in."
  : "Check out the recorder. Go through the double doors. Catch the bus.";
export const timeline = key => key.variant ? [2,0,1] : [1,0,2];
export const restoredText = key => key.variant
  ? "“Last stop, the library. I’m Kay.” A breath. “Just Kay today. Jess got into the summer radio program. I recorded the bus on my own. I didn’t think I could.” Under the last word, somebody on the bus starts clapping."
  : "“You’re listening to the trip home. I’m Jess.” “And I’m Kay. She’s the one who held the mic out the window.” “She’s the one who caught it.” Two girls dissolve into laughter. The driver plays the horn again.";
export const tailText = key => key.variant
  ? "“Jess, that was take nineteen. I wanted you to have it before you went away. I was mad you didn’t tell me. I was never mad you got in. Please go.”"
  : "“Kay? This is the copy I sent in. They offered me one place. I wrote back that the piece was ours, and asked if we could split it. They said no. I haven’t told you yet.”";

export const dispositionNames = {
  seal: "Seal the reel for Kay",
  master: "Submit the whole reel for the reunion",
  cut: "Submit only the broadcast section",
};
export const replies = {
  waiting: {
    label: "Friday · A message on the office phone",
    transcript: "A short beep. “Hi, Kay. It’s Jess. I got your note. Saturday still works for me. Same place?” A pause. “You know what? Let’s say the place out loud this time. The library. Two o’clock. I’ll bring the root beers.”",
  },
  live: {
    label: "Three weeks later · Reunion radio",
    transcript: "“Are you ready?” “I’ve been ready since two.”<br>“I’m Kay.” “And I’m Jess.”<br>“And this is Side B.” “Take one!”<br>The bus horn plays its three notes.",
  },
};
export function resolution(kind, key, s) {
  const detail = key.variant
    ? "“Nineteen takes,” she says. “On the first eighteen I kept leaving a space for Jess to say her name.”"
    : "“That horn,” she says. “The driver was my dad. I haven’t heard that in years.”";
  const receipt = s.gave ? "<p>She smooths out page six. “Saturday at two,” she murmurs.</p>" : "";
  const paired = s.gaveReply && s.proof.reply && !["waiting","live"].includes(kind)
    ? "<p>Then she sees the slip you tucked inside. “That’s my writing. I waited for her too.” She slips the two notes into the same envelope.</p>" : "";
  const finish = {
    waiting: "“Wait a second.” She takes your paper mask and slides it across the type. “That’s mine. I made that for Jess. I put it in the flat file on Friday because I was too scared to give it to her.” She lines up the two invitations. Same Saturday. Same time. Two different places.<br><br>The first thing she does is laugh. Then she has to sit down. On a fresh sticky note she writes <i>One place this time. Your pick.</i> She asks the reunion office to pass it on." + (s.proof.disposition === "seal" ? " She takes the sealed reel with her." : ""),
    live: "She slides your paper mask over the type and goes absolutely still. “I thought I was the only one who waited that Saturday.” She puts both invitations in her wallet. She signs off on your edit, exactly to the red leader.<br><br>Three weeks later, you’re at the sound desk. Somebody taps the glass. There are two women outside with root beers and a paper bag. Each has drawn a cow on it. You pull up both microphones.",
    credits: "She checks the signatures on the photocopy against the names on the tape box. “You even stopped at the red bit.” She looks at you over the top of page six. “I don’t think I would have.”<br><br>Three weeks later the club gives you the first pair of headphones. The old program plays. Then there’s a new introduction, taped yesterday at the circulation desk. “I’m Kay.” “And I’m Jess.” A pause. “Sorry, you can’t hear that on radio. We’re holding hands.”",
    sealed: "She turns the envelope over. FOR KAY. “You could’ve put it in the reunion pile.” She runs her thumb under the flap. “Thank you for asking me first.” She pulls up a second chair and hands you one side of the headphones.",
    both: "She reads the last page with the headphones on. Halfway through she stops the tape with her little finger. “I thought we’d both gone quiet on purpose.” She calls the alumni office. “Could you forward a message? Tell her I’ll bring the root beers this time.”",
    air: "At the reunion preview, the tape runs on past the music. A voice says a name. Ms. Varga lunges across two chairs and hits STOP. “Red leader,” she tells the new radio club, once her hands are steady. “That’s where you cut.” They start the transfer again.",
    overrun: "The reunion editor reads your cue sheet. “You listened past the red tape and still marked the whole thing for air?” She crosses out the transfer. Ms. Varga takes the reel home. That evening the club fills its two minutes with the weather.",
    edit: "At the reunion, the speakers cut cleanly to silence at the red leader. Someone in the back row taps out the horn on a glass. Ms. Varga saves the private tail in a box marked RETURN TO BOTH PRODUCERS. On Monday there are two signatures on the release.",
  }[kind];
  return finish ? "<p>“LIBSRV01,” she reads. “So it finally printed.” " +
    (s.proof?.disposition ? "She sees the reel number below the date." : "She turns over the second slip of paper.") + "</p>" +
    receipt + paired + "<p>" + finish + "</p>" + (["sealed","both","edit"].includes(kind) ? "<p>" + detail + "</p>" : "") : "";
}

// Research day: three sets of permission records, filed by source and
// edition. One matches only the accession, one only the take, one both.
export const bundles = ["Amber", "Blue", "Rose"];
export function records(c) {
  const k = proofCase(c);
  const access = "AV–" + c.sent.day + c.word.slice(0,2);
  const take = k.variant ? "19" : "02";
  const other = k.variant ? "02" : "19";
  return k.order.map(index => ({
    access: index === 2 ? "AV–" + c.sent.day + (c.word === "MILLS" ? "DE" : "MI") : access,
    take: index === 0 ? other : take,
    title: (index === 0 ? !k.variant : k.variant) ? "Last Stop" : "The Trip Home",
    match: index === 1,
  }));
}
