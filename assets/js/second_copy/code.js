// The completion code a student hands in: six characters such as 7KQ-4M2
// that a teacher checks in the builder. It holds how many questions were
// right the first time, how many were asked, the ending and the hints used,
// and nothing about who played. An eight-bit check catches a made-up or
// mistyped code (about one guess in 256 slips through), and five bits of the
// question set say whether it was the teacher's own lesson.
//
//   bits, high to low: check 8 · right 6 · asked 6 · ending 3 · hints 2 · set 5
const DIGITS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford's base 32

function mix(value) {
  let h = 0x9e3779b9 ^ value;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
// Five bits that name a set of questions.
export function setMark(lesson) {
  let h = 2166136261;
  const source = JSON.stringify((lesson?.questions ?? []).map((q) => [q.q, q.o, q.c]));
  for (let i = 0; i < source.length; i++) h = Math.imul(h ^ source.charCodeAt(i), 16777619);
  return mix(h >>> 0) & 31;
}
const limit = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));

export function writeCode({ right, asked, ending, hints, set }) {
  const body = ((limit(right, 63) << 16) | (limit(asked, 63) << 10) | (limit(ending, 7) << 7) | (limit(hints, 3) << 5) | (set & 31)) >>> 0;
  const check = mix(body) & 255;
  // Hide the body behind the check, so near scores don't look alike.
  const hidden = (body ^ (mix(check + 0x5ec0) & 0x3fffff)) >>> 0;
  let n = check * 0x400000 + hidden;
  let out = "";
  for (let i = 0; i < 6; i++) {
    out = DIGITS[n % 32] + out;
    n = Math.floor(n / 32);
  }
  return out.slice(0, 3) + "-" + out.slice(3);
}
export function readCode(text) {
  const clean = String(text)
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
  if (clean.length !== 6) return null;
  let n = 0;
  for (const ch of clean) {
    const v = DIGITS.indexOf(ch);
    if (v < 0) return null;
    n = n * 32 + v;
  }
  const check = Math.floor(n / 0x400000);
  const body = ((n % 0x400000) ^ (mix(check + 0x5ec0) & 0x3fffff)) >>> 0;
  if ((mix(body) & 255) !== check) return null;
  const right = body >>> 16,
    asked = (body >>> 10) & 63;
  if (right > asked) return null;
  return { right, asked, ending: (body >>> 7) & 7, hints: (body >>> 5) & 3, set: body & 31 };
}
