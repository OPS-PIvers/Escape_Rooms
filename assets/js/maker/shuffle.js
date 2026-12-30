// The same shuffle every time for one lock, so closing a card changes nothing.
export function shuffled(list, seed) {
  let n = [...seed].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 7) >>> 0;
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    const j = n % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  // Never already in the right order.
  if (out.length > 1 && out.every((v, i) => v === list[i])) out.push(out.shift());
  return out;
}
