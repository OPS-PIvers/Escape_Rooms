"""Repack the exported room for the browser, without losing a bit of it.

    python3 art/media_center/compact.py /tmp/room.bin assets/media/room.bin

The shared exporter writes each mesh as plain arrays and gzips them. Those
bytes squeeze badly: a vertex is mostly like the one before it, but gzip
can't see that through 16-bit numbers. Here every array is stored as the
difference from the vertex before, small differences as small numbers, low
and high bytes apart, one kind of number after another for the whole room.
The light atlas is stored as the error of a guess from three neighbouring
texels, as PNG does. assets/js/media/unpack.js turns it back; this script
does too, and checks the two are the same bytes before it writes anything.
libdeflate's slower level 12 then packs the lot. The room is about half the
size it was. Browsers still decode the outside as an ordinary gzip stream.
"""

import argparse
import ctypes as C
from ctypes.util import find_library
import gzip
import json
import struct
from pathlib import Path

import numpy as np

# The arrays of one mesh as export.py writes them: type and values a vertex.
ARRAYS = (("<u2", 3), ("i1", 3), ("u1", 1), ("<u2", 2), ("<u2", 2), ("u1", 4))


def compress(raw):
    name = find_library("deflate")
    if not name:
        raise SystemExit("Install libdeflate (Debian libdeflate0) for the packing step.")
    lib = C.CDLL(name)

    def signature(fn, result, *args):
        fn.restype, fn.argtypes = result, args
        return fn

    ptr, size = C.c_void_p, C.c_size_t
    allocate = signature(lib.libdeflate_alloc_compressor, ptr, C.c_int)
    encode = signature(lib.libdeflate_gzip_compress, size, ptr, ptr, size, ptr, size)
    release = signature(lib.libdeflate_free_compressor, None, ptr)
    compressor = allocate(12)
    if not compressor:
        raise MemoryError("Could not allocate compressor")
    try:
        out = C.create_string_buffer(len(raw))
        count = encode(compressor, raw, len(raw), out, len(raw))
        if not count or gzip.decompress(out[:count]) != raw:
            raise ValueError("Packed room failed verification")
        return out[:count]
    finally:
        release(compressor)


def parse(raw):
    """The header and every array of an exported room, in file order."""
    n = struct.unpack("<I", raw[:4])[0]
    head = json.loads(raw[4:4 + n])
    start = at = 4 + n

    def read(kind, shape):
        nonlocal at
        a = np.frombuffer(raw, kind, int(np.prod(shape)), at).reshape(shape)
        at += a.nbytes
        at += -(at - start) % 4
        return a

    meshes = []
    for _, count, indices, *_ in head["meshes"]:
        arrays = [read(kind, (count, width)) for kind, width in ARRAYS]
        arrays.append(read("<u2" if count < 65536 else "<u4", (indices, 1)))
        meshes.append(arrays)
    w, h = head["atlas"]
    return head, meshes, read("u1", (h, w, 4))


def steps(a):
    """Each row less the one before it."""
    out = a.astype(np.int32)
    out[1:] -= a[:-1].astype(np.int32)
    return out


def folded(d, kind):
    """Signed differences as small unsigned numbers: 0, -1, 1, -2, 2..."""
    d = d.astype(kind)
    bits = d.dtype.itemsize * 8 - 1
    return ((d << 1) ^ (d >> bits)).astype("<u%d" % d.dtype.itemsize)


def planes(q):
    """Column by column, low bytes and then high bytes."""
    each = q.dtype.itemsize
    raw = np.ascontiguousarray(q).view("u1").reshape(*q.shape, each)
    return raw.transpose(1, 2, 0).tobytes()


def ahead(index):
    """An index as how far it falls short of the next unused vertex, in
    24 bits (one that skips ahead wraps round)."""
    i = index[:, 0].astype(np.int64)
    top = np.maximum.accumulate(np.concatenate([[-1], i[:-1]])) + 1
    return (top - i).astype("<u4")[:, None]


def tinted(a):
    """Light: red and blue as their difference from green."""
    a = a.astype(np.int32).copy()
    a[..., 0] -= a[..., 1]
    a[..., 2] -= a[..., 1]
    return a


def guess(a):
    """The Paeth guess of every texel from its left, upper and upper-left."""
    i = a.astype(np.int16)
    left = np.pad(i, ((0, 0), (1, 0), (0, 0)))[:, :-1]
    up = np.pad(i, ((1, 0), (0, 0), (0, 0)))[:-1]
    corner = np.pad(i, ((1, 0), (1, 0), (0, 0)))[:-1, :-1]
    g = left + up - corner
    a, b, c = abs(g - left), abs(g - up), abs(g - corner)
    return np.where((a <= b) & (a <= c), left, np.where(b <= c, up, corner))


def pack(raw):
    head, meshes, atlas = parse(raw)
    head["packed"] = 1
    text = json.dumps(head, separators=(",", ":")).encode()
    out = [struct.pack("<I", len(text)), text]
    out += [planes(folded(steps(m[0]), "<i2")) for m in meshes]
    out += [planes(steps(m[1]).astype("i1")) for m in meshes]
    out += [planes(m[2]) for m in meshes]
    out += [planes(folded(steps(m[3]), "<i2")) for m in meshes]
    out += [planes(folded(steps(m[4]), "<i2")) for m in meshes]
    out += [planes(steps(tinted(m[5])).astype("i1")) for m in meshes]
    out += [planes(ahead(m[6]))[: 3 * len(m[6])] for m in meshes]
    out.append(planes((tinted(atlas.astype(np.int16) - guess(atlas))).astype("i1").reshape(-1, 4)))
    return b"".join(out)


def unpack(packed, original):
    """pack() backwards, as unpack.js does it. Returns the exported bytes."""
    n = struct.unpack("<I", packed[:4])[0]
    head = json.loads(packed[4:4 + n])
    del head["packed"]
    at = 4 + n
    rows = head["meshes"]
    done = [[] for _ in rows]

    def read(length):
        nonlocal at
        at += length
        return np.frombuffer(packed, "u1", length, at - length)

    def column(count, width, each):
        return np.ascontiguousarray(read(count * width * each).reshape(width, each, count).transpose(2, 0, 1)).view("<u%d" % each).reshape(count, width)

    def unfolded(q):
        return ((q >> 1) ^ (-(q & 1).astype(np.int32)).astype(q.dtype)).astype(q.dtype)

    for (kind, width) in ARRAYS:
        for k, (_, count, *_) in enumerate(rows):
            if kind == "<u2":
                a = np.cumsum(unfolded(column(count, width, 2)), axis=0, dtype="<u2")
            elif width == 1:
                a = column(count, 1, 1)
            else:
                a = np.cumsum(column(count, width, 1), axis=0, dtype="u1")
                if width == 4:
                    a[:, 0] += a[:, 1]
                    a[:, 2] += a[:, 1]
            done[k].append(a)
    for k, (_, count, indices, *_) in enumerate(rows):
        q = read(3 * indices).reshape(3, indices).astype(np.int64)
        short = (q[0] | q[1] << 8 | q[2] << 16).tolist()
        top, out = 0, []
        for v in short:
            i = (top - v) & 0xFFFFFF
            out.append(i)
            if i >= top:
                top = i + 1
        done[k].append(np.array(out, "<u2" if count < 65536 else "<u4"))
    w, h = head["atlas"]
    r = read(w * h * 4).reshape(4, h, w).transpose(1, 2, 0).copy()
    r[..., 0] += r[..., 1]
    r[..., 2] += r[..., 1]
    # The guess needs its neighbours first; check it against the original's.
    atlas = np.frombuffer(original, "u1", w * h * 4, len(original) - w * h * 4).reshape(h, w, 4)
    if ((guess(atlas) + r.astype(np.int16)) & 255 != atlas).any():
        raise ValueError("The light atlas failed verification")
    text = original[4:4 + struct.unpack("<I", original[:4])[0]]
    if json.loads(text) != head:
        raise ValueError("The header failed verification")
    body = bytearray()
    for arrays in done:
        for a in arrays:
            body += a.tobytes()
            body += b"\0" * (-len(body) % 4)
    return original[:4] + text + bytes(body) + atlas.tobytes()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    original = args.source.read_bytes()
    raw = gzip.decompress(original)
    packed = pack(raw)
    if unpack(packed, raw) != raw:
        raise SystemExit("The packed room does not unpack to the same scene.")
    small = compress(packed)
    args.destination.write_bytes(small)
    print(f"Verified identical scene. {len(original):,} to {len(small):,} bytes.")
