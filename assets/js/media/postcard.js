// The fifth page, print lab and final note use the same two crop marks.
// Keep this independent of the original random stream, including old saves.
export const emblems = ["star", "heart", "moon", "flower", "sun"];
export const signs = ["★", "♥", "☾", "✿", "☀"];

export function cardKey(seed) {
  const hat = seed % 5;
  const bell = (hat + 1 + ((seed >>> 6) % 4)) % 5;
  return {
    drawer: 1 + (((seed >>> 9) + 3 * (seed % 7)) % 7),
    marks: [hat, bell],
    position: ((seed >>> 10) + bell + hat) % 4,
    // A staggered column of apertures in a paper grille.
    holes: Array.from({ length: 7 }, (_, row) => (hat + row * 3 + (row % 2 ? bell : 0)) % 4),
  };
}

export function cutCopy(p, key, stop) {
  if (!p.stock || p.cuts >= 2 || !Number.isInteger(stop) || stop < 0 || stop >= 5) return false;
  if (key.marks[p.cuts] !== stop) {
    // Only waste an expendable copy. The original stays in the flat file.
    p.scraps++;
    p.cuts = 0;
    return false;
  }
  p.cuts++;
  return true;
}

export function replyEnding(s, base) {
  if (!s.gave || !s.gaveReply || !s.proof?.reply) return base;
  if (base === "credits") return "live";
  if (base === "twenty" || base === "both") return "waiting";
  return base;
}

// A drawing on Jess’s photocopy. Hard paths for the two cows, a different
// stamp on the hat and the bell for each case. Text equivalents below.
export function dairySlip(seed) {
  const { marks: [hat, bell] } = cardKey(seed);
  const cow = (x, lean, hatOn) => `
    <g transform="translate(${x} 96) rotate(${lean})">
      <path d="M-44 -7 Q-88 -45 -85 -12 Q-83 11 -49 10 M44 -7 Q83 -40 85 -11 Q81 14 42 9"/>
      <path d="M-33 -26 Q-59 -37 -51 -62 Q-39 -41 -20 -42 M33 -27 Q59 -37 51 -62 Q39 -41 20 -42"/>
      <path d="M-43 32 Q-71 -51 0 -52 Q67 -54 42 34 L36 54 L-39 54Z"/>
      <path d="M-42 -36 Q-3 -39 -7 -10 Q-8 15 -48 14 Q-55 -12 -42 -36Z" fill="#524a67"/>
      <ellipse fill="white" cx="-22" cy="-9" rx="8" ry="12"/>
      <ellipse fill="white" cx="21" cy="-8" rx="8" ry="12"/>
      <g fill="#39304b"><ellipse cx="-19" cy="-9" rx="3" ry="6"/><ellipse cx="19" cy="-7" rx="3" ry="6"/></g>
      <path fill="#f5d4cc" d="M-47 32 Q-49 9 0 10 Q52 9 48 36 Q45 60 0 59 Q-49 58 -47 32Z"/>
      <path fill="#383041" d="M-14 24 q-12 -3 -7 9 q9 4 7 -9 M14 24 q12 -3 7 9 q-9 4 -7 -9"/>
      <path fill="none" d="M-14 42 q10 12 31 -1"/>
      ${hatOn ? `<g transform="translate(-3 -56) rotate(-5)">
        <path fill="#f0d599" d="M-55 1 L-33 -4 L-30 -35 L25 -34 L32 -5 L53 1 Q0 11 -55 1Z"/>
        <text y="-9">${signs[hat]}</text></g>`
        : `<path d="M-36 59 Q1 84 35 56 M-17 62 L-24 94 L24 94 L17 62 Z" fill="#f0d599"/>
        <text y="87">${signs[bell]}</text>`}
    </g>`;
  return `<div class="dairy">
    <svg viewBox="0 0 390 205" role="img" aria-label="Two hand-drawn cows. Kay’s hat has a ${emblems[hat]}. Jess’s bell has a ${emblems[bell]}.">
      <g stroke="#44354c" stroke-width="2.8" fill="#fffef9" stroke-linejoin="round">${cow(98,-6,true)}${cow(288,7,false)}</g>
    </svg>
    <p>Us, on the dairy sign. You get the hat. I get the bell.</p>
    <p class="crop-key">For the old window trick in the print lab<br>Hat first · ${emblems[hat]} &nbsp; / &nbsp; Bell second · ${emblems[bell]}</p>
  </div>`;
}

export function messageRows(variant) {
  return ["JESS", "SATURDAY", "AT TWO", "I’LL BE", "IN THE", variant ? "LIBRARY" : "BOOTH", "— KAY"];
}

// Three routine messages in the same code. All four readings make sense.
// Only Kay's note belongs in Jess's pages.
const notices = [
  ["CREW", "MONDAY", "AT TEN", "MEET", "BY THE", "DOORS", "— ED"],
  ["BAND", "FRIDAY", "AT NOON", "PLAY", "ON THE", "STAGE", "— JO"],
  ["TEAM", "TUESDAY", "AT FIVE", "RUN", "TO THE", "GYM", "— LEE"],
];

export function windowWords(seed, variant, position) {
  const index = (position - cardKey(seed).position + 4) % 4;
  return index ? notices[index - 1] : messageRows(variant);
}

// The fixed card is four columns wide. A seven-column strip can slide
// through four detents behind it without ever wrapping a row.
export function grille(seed, variant, position = null) {
  const { holes } = cardKey(seed);
  const covered = position !== null;
  const readings = [0,1,2,3].map(i => windowWords(seed,variant,i));
  let cells = "";
  for (let row = 0; row < 7; row++) for (let col = 0; col < 4; col++) {
    const offset = col + (position ?? 0) - holes[row];
    const word = readings[(offset + 4) % 4][row];
    cells += `<span aria-hidden="true" class="${covered ? col === holes[row] ? "window" : "hidden-ink" : ""}">${word}</span>`;
  }
  return `<div class="grille ${covered ? "masked" : ""}" role="img" aria-label="${covered ? readings[position].join(" ") : "A letterpress sheet covered in words in four columns"}">${cells}</div>`;
}
