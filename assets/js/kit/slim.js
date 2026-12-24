// Shrink a loaded set before its first frame, for rooms with millions of
// vertices: loadSet writes each vertex's colour and finish as eight 32-bit
// floats and its light-chart place as two more. Half floats and 16-bit
// fractions hold the same values to well under what a screen can show, in
// 20 bytes a vertex less, both in memory and on the graphics card.
import * as T from "../../vendor/three.module.min.js";

const half = T.DataUtils.toHalfFloat;
export function slim(meshes) {
  let saved = 0;
  for (const { geometry: g } of meshes) {
    for (const name of ["pigment", "finish"]) {
      const from = g.attributes[name];
      if (!(from?.array instanceof Float32Array)) continue;
      const a = from.array,
        k = from.itemSize,
        out = new Uint16Array(a.length);
      for (let i = 0; i < a.length; i += k) {
        // Neighbouring vertices nearly always wear the same finish.
        let same = i > 0;
        for (let j = 0; same && j < k; j++) same = a[i + j] === a[i + j - k];
        if (same) out.copyWithin(i, i - k, i);
        else for (let j = 0; j < k; j++) out[i + j] = half(a[i + j]);
      }
      const to = new T.Float16BufferAttribute(0, k);
      to.array = out;
      to.count = out.length / k;
      g.setAttribute(name, to);
      saved += a.byteLength - out.byteLength;
    }
    const chart = g.attributes.chart;
    if (chart?.array instanceof Float32Array) {
      const out = new Uint16Array(chart.array.length);
      for (let i = 0; i < out.length; i++) out[i] = Math.round(chart.array[i] * 65535);
      g.setAttribute("chart", new T.BufferAttribute(out, 2, true));
      saved += out.byteLength;
    }
  }
  return saved;
}
