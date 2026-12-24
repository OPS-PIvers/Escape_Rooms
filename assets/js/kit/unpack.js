// Undoes art/kit/compact.py. A compact room holds the steps between vertices
// in byte planes and the light charts as differences from their neighbours,
// because gzip shrinks those to less than half. This rebuilds the arrays that
// export.py wrote, to the byte, so the rest of the loader never knows.
export function unpack(data, buffer, cursor) {
  const src = new Uint8Array(buffer);
  const pad = (n) => (n + 3) & ~3;
  const [width, height] = data.atlas;
  let size = width * height * 4;
  for (const [, count, corners] of data.meshes)
    size += pad(count * 6) + pad(count * 3) + pad(count) + 3 * (count * 4) + pad(corners * (count < 65536 ? 2 : 4));
  const out = new ArrayBuffer(size);
  let at = 0;
  const next = (Type, count) => {
    const a = new Type(out, at, count);
    at = pad(at + a.byteLength);
    return a;
  };
  const words = (count, columns, zigzag) => {
    const a = next(Uint16Array, count * columns);
    for (let k = 0; k < columns; k++) {
      const high = cursor + count;
      let v = 0;
      for (let i = 0, j = k; i < count; i++, j += columns) {
        const d = src[cursor + i] | (src[high + i] << 8);
        v = (v + (zigzag ? (d >> 1) ^ -(d & 1) : d)) & 65535;
        a[j] = v;
      }
      cursor += count * 2;
    }
  };
  const copy = (count) => {
    next(Uint8Array, count).set(src.subarray(cursor, cursor + count));
    cursor += count;
  };
  for (const [, count, corners] of data.meshes) {
    words(count, 3, true);
    const normal = next(Uint8Array, count * 3);
    for (let k = 0; k < 3; k++) {
      let v = 0;
      for (let i = 0; i < count; i++) normal[i * 3 + k] = v = (v + src[cursor++]) & 255;
    }
    copy(count);
    words(count, 2);
    words(count, 2);
    copy(count * 4);
    // Each corner counts back from the newest vertex met so far.
    const wide = count >= 65536;
    const index = next(wide ? Uint32Array : Uint16Array, corners);
    let fresh = 0;
    for (let i = 0; i < corners; i++) {
      const p = cursor + i;
      let back = src[p] | (src[p + corners] << 8);
      if (wide) back |= (src[p + corners * 2] << 16) | (src[p + corners * 3] << 24);
      const v = wide ? (fresh - back) >>> 0 : (fresh - back) & 65535;
      index[i] = v;
      if (v >= fresh) fresh = v + 1;
    }
    cursor += corners * (wide ? 4 : 2);
  }
  const chart = next(Uint8Array, width * height * 4);
  const row = width * 4;
  for (let y = 0, i = 0; y < height; y++)
    for (let x = 0; x < row; x++, i++) {
      const left = x > 3 ? chart[i - 4] : 0;
      const up = y ? chart[i - row] : 0;
      const corner = x > 3 && y ? chart[i - row - 4] : 0;
      const a = Math.abs(up - corner);
      const b = Math.abs(left - corner);
      const c = Math.abs(left + up - 2 * corner);
      chart[i] = (a <= b && a <= c ? left : b <= c ? up : corner) + src[cursor++];
    }
  return out;
}
