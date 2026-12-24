"""A smaller download for big sets (`Rules.packed`). gzip finds little to
squeeze in interleaved 16-bit fields, so each field is laid out in columns
and each value written as its step from the one before; the face list is
written as how far each corner lies behind the newest one. It is lossless,
and roughly halves a set of millions of vertices.
assets/js/archiveModel.js (columns, corners, colours) puts it back together.

    python3 art/kit/packing.py room.bin     repacks a set written without it
"""

import gzip
import json
import struct
import sys

import numpy as np

FIELDS = (("<u2", 3), ("i1", 3), ("u1", 1), ("<u2", 2), ("<u2", 2))


def columns(a, k):
    """Each column's steps, its low bytes and then its high bytes."""
    a = a.reshape(-1, k)
    a = a.view("u1") if a.itemsize == 1 else a
    step = a.copy()
    step[1:] = a[1:] - a[:-1]
    return b"".join(step[:, j].copy().view("u1").reshape(-1, a.itemsize).T.tobytes() for j in range(k))


def corners(faces):
    """Vertices are numbered in the order the faces meet them, so a corner
    is either the next new one (0) or one met a little while ago."""
    f = faces.astype("<i8")
    newest = np.maximum.accumulate(np.concatenate([[-1], f[:-1]])) + 1
    code = (newest - f).astype(faces.dtype)
    return code.view("u1").reshape(-1, faces.itemsize).T.tobytes()


def colours(a, width):
    """Rows of `width` four-byte colours: green, then red and blue as their
    difference from it, then alpha, each as steps along its row."""
    a = a.reshape(-1, width, 4)
    parts = np.stack([a[..., 1], a[..., 0] - a[..., 1], a[..., 2] - a[..., 1], a[..., 3]])
    step = parts.copy()
    step[:, :, 1:] = parts[:, :, 1:] - parts[:, :, :-1]
    return step.tobytes()


def write(output, meta, payload, level=6):
    head = json.dumps(meta, separators=(",", ":")).encode()
    head += b" " * ((-len(head)) % 4)
    with output.open("wb") as file:
        with gzip.GzipFile(filename="", mode="wb", fileobj=file, mtime=0, compresslevel=level) as stream:
            stream.write(struct.pack("<I", len(head)))
            stream.write(head)
            stream.write(payload)


def packed(meta, payload):
    """A plain set's header and payload, packed."""
    at, out = 0, bytearray()

    def take(kind, count):
        nonlocal at
        a = np.frombuffer(payload, kind, count, at)
        at = (at + a.nbytes + 3) & ~3
        return a

    def put(data):
        out.extend(data)
        out.extend(bytes((-len(out)) % 4))

    for _, count, corner_count, *_ in meta["meshes"]:
        for kind, k in FIELDS:
            put(columns(take(kind, count * k), k))
        put(colours(take("u1", count * 4), count))
        put(corners(take("<u2" if count < 65536 else "<u4", corner_count)))
    w, h = meta["atlas"]
    put(colours(take("u1", w * h * 4), w))
    return {**meta, "packed": 1}, bytes(out)


if __name__ == "__main__":
    from pathlib import Path

    path = Path(sys.argv[1])
    raw = gzip.open(path).read()
    size = struct.unpack("<I", raw[:4])[0]
    meta = json.loads(raw[4 : 4 + size])
    if meta.get("packed"):
        sys.exit("already packed")
    write(path, *packed(meta, raw[4 + size :]), level=9)
    print(f"{path}: {path.stat().st_size / 1e6:.1f} MB")
