// The second trail is generated separately so a resumed game keeps every
// original answer (including the cuts and rotations of the jigsaw).
export function proofCase(c) {
  const [h, m] = c.sent.time.split(" ")[0].split(":").map(Number);
  const code = String((h + 12) * 100 + m);
  const variant = ((c.seed >>> 5) ^ c.seed) & 1;
  const order = [0, 1, 2];
  const n = c.seed % 6;
  order.unshift(...order.splice(n % 3, 1));
  if (n >= 3) [order[1], order[2]] = [order[2], order[1]];
  return {
    code, variant, order,
    // A half-turn is two clicks. The order on the card is from the
    // operator's side. In the lab we stand behind the gate.
    winds: variant ? [1, -2, 1] : [-1, 2, -1],
    offsets: [1 + (c.seed % 3), 1 + ((c.seed >>> 4) % 3), 1 + ((c.seed >>> 8) % 3)],
  };
}
export const newProof = () => ({
  open: false, plate: [0, 0, 0], registered: false,
  handle: false, fitted: false, winding: 0, booth: false,
  splice: [], restored: false, tail: false, disposition: null,
});

export function wind(p, key, direction) {
  if (!p.fitted || p.booth || ![1, -1].includes(direction)) return false;
  const sequence = key.winds.flatMap(v => Array(Math.abs(v)).fill(Math.sign(v)));
  if (sequence[p.winding] !== direction) {
    p.winding = 0;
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
  if (p.disposition === "cut" && p.tail) return "edit";
  return null;
}
