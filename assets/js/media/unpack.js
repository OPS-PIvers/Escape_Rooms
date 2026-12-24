// Reads the media center's packed room (art/media_center/compact.py): the
// exporter's arrays, stored as small differences so the file is about half
// the size. Gives loadSet() the same { data, take } as its own decodeSet(),
// one array at a time in the order it asks for them.
import { asset } from "../archiveModel.js";

export async function unpackSet(path, onProgress) {
  const res = await fetch(asset(path));
  if (!res.ok) throw new Error("Missing room mesh");
  let body = res.body;
  if (onProgress) {
    const total = Number(res.headers.get("content-length")) || 0;
    let loaded = 0;
    onProgress(0, total);
    body = body.pipeThrough(new TransformStream({
      transform(chunk, controller) {
        loaded += chunk.byteLength;
        onProgress(total ? Math.min(loaded, total) : loaded, total);
        controller.enqueue(chunk);
      },
    }));
  }
  const bytes = new Uint8Array(await new Response(body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  return unpack(bytes);
}

// Bytes a vertex takes in each of a mesh's arrays, before the triangles:
// position, normal, style, texture, light chart, light.
const BYTES = [6, 3, 1, 4, 4, 4];

export function unpack(bytes) {
  const length = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true);
  const data = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + length)));
  if (data.packed !== 1) throw new Error("Unknown room format");
  // One kind of number follows another for the whole room: find where each
  // mesh's share of each kind begins.
  let at = 4 + length;
  const starts = data.meshes.map(() => []);
  for (const wide of BYTES)
    data.meshes.forEach(([, count], k) => { starts[k].push(at); at += count * wide; });
  data.meshes.forEach(([, , indices], k) => { starts[k].push(at); at += indices * 3; });
  const atlasAt = at;

  // 16-bit columns: low bytes, high bytes; 0, -1, 1, -2, 2...; running sums.
  function wide(from, count, width) {
    const out = new Uint16Array(count * width);
    for (let c = 0; c < width; c++) {
      const low = from + 2 * c * count, high = low + count;
      let v = 0;
      for (let i = 0, o = c; i < count; i++, o += width) {
        const q = bytes[low + i] | bytes[high + i] << 8;
        v += (q >> 1) ^ -(q & 1);
        out[o] = v;
      }
    }
    return out;
  }
  function narrow(Type, from, count, width) {
    const out = new Type(count * width);
    for (let c = 0; c < width; c++) {
      let v = 0;
      for (let i = 0, o = c, p = from + c * count; i < count; i++, o += width, p++) {
        v += bytes[p];
        out[o] = v;
      }
    }
    return out;
  }
  function light(from, count) {
    const out = narrow(Uint8Array, from, count, 4);
    for (let o = 0; o < out.length; o += 4) {
      out[o] += out[o + 1];
      out[o + 2] += out[o + 1];
    }
    return out;
  }
  // An index is how far it falls short of the next vertex not used yet.
  function triangles(Type, from, count) {
    const out = new Type(count), b = from + count, c = b + count;
    let next = 0;
    for (let i = 0; i < count; i++) {
      const v = next - (bytes[from + i] | bytes[b + i] << 8 | bytes[c + i] << 16) & 0xffffff;
      out[i] = v;
      if (v >= next) next = v + 1;
    }
    return out;
  }
  // The light atlas, each texel the error of PNG's guess from the texels to
  // its left, above, and above left.
  function atlas() {
    const [w, h] = data.atlas, size = w * h, line = w * 4;
    const out = new Uint8Array(size * 4);
    const red = atlasAt, green = red + size, blue = green + size, lit = blue + size;
    for (let y = 0, i = 0; y < h; y++) {
      for (let x = 0; x < w; x++, i++) {
        const g = bytes[green + i], o = i * 4;
        for (let c = 0; c < 4; c++) {
          const p = o + c;
          const left = x ? out[p - 4] : 0, up = y ? out[p - line] : 0, corner = x && y ? out[p - line - 4] : 0;
          const a = Math.abs(up - corner), b = Math.abs(left - corner), e = Math.abs(left + up - 2 * corner);
          const best = a <= b && a <= e ? left : b <= e ? up : corner;
          out[p] = best + (c === 0 ? bytes[red + i] + g : c === 1 ? g : c === 2 ? bytes[blue + i] + g : bytes[lit + i]);
        }
      }
    }
    return out;
  }

  let mesh = 0, part = 0;
  const take = (Type, length) => {
    if (mesh === data.meshes.length) return atlas();
    const from = starts[mesh][part], count = data.meshes[mesh][1];
    const out = part === 0 ? wide(from, count, 3)
      : part === 1 ? narrow(Int8Array, from, count, 3)
      : part === 2 ? bytes.slice(from, from + count)
      : part < 5 ? wide(from, count, 2)
      : part === 5 ? light(from, count)
      : triangles(Type, from, data.meshes[mesh][2]);
    if (out.length !== length) throw new Error("The room's arrays are out of step");
    if (++part === 7) { part = 0; mesh++; }
    return out;
  };
  return { data, take };
}
