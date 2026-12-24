"""Halve the download of an exported room. Nothing about the room changes.

    /opt/escape-tools/bin/python art/kit/compact.py assets/afterlight/station.bin

export.py writes plain vertex and index arrays, which gzip can't do much with.
This stores the steps between neighbours instead, one byte plane at a time, and
the light charts as differences from the pixels round them. The arrays that come
back out (assets/js/kit/unpack.js) are the same to the byte. Every file is
unpacked again here and compared before it is written.

Run it after export.py. A file that is already compact is left alone.
"""

import argparse
import gzip
import json
import struct
from pathlib import Path

import numpy as np


def planes(a):
    """Unsigned ints to bytes, all the low bytes first."""
    return a.astype(a.dtype.newbyteorder("<")).view("u1").reshape(-1, a.dtype.itemsize).T.tobytes()


def steps(a):
    return np.diff(a, axis=0, prepend=np.zeros((1, a.shape[1]), a.dtype)).astype(a.dtype)


def columns(a):
    return b"".join(planes(a[:, k : k + 1].copy()) for k in range(a.shape[1]))


def paeth(a):
    left, up, corner = np.zeros_like(a), np.zeros_like(a), np.zeros_like(a)
    left[:, 1:], up[1:], corner[1:, 1:] = a[:, :-1], a[:-1], a[:-1, :-1]
    x, y, z = np.abs(up - corner), np.abs(left - corner), np.abs(left + up - 2 * corner)
    return np.where((x <= y) & (x <= z), left, np.where(y <= z, up, corner))


def split(raw):
    size = struct.unpack("<I", raw[:4])[0]
    return json.loads(raw[4 : 4 + size]), 4 + size


def pack(raw):
    head, at = split(raw)
    out = bytearray()

    def take(kind, count, width):
        nonlocal at
        a = np.frombuffer(raw, kind, count * width, at).reshape(count, width)
        at += a.nbytes + (-a.nbytes) % 4
        return a

    for _, count, corners, *_ in head["meshes"]:
        at_ = steps(take("<u2", count, 3)).astype("<i2").astype("i4")
        out += columns(((at_ << 1) ^ (at_ >> 15)).astype("<u2"))
        out += columns(steps(take("u1", count, 3)))
        out += take("u1", count, 1).tobytes()
        out += columns(steps(take("<u2", count, 2)))
        out += columns(steps(take("<u2", count, 2)))
        out += take("u1", count, 4).tobytes()
        kind = "<u2" if count < 65536 else "<u4"
        index = take(kind, corners, 1)[:, 0].astype("i8")
        # Most corners are the next new vertex or one met a moment ago.
        top = np.maximum.accumulate(np.concatenate([[-1], index]))[:-1]
        out += planes((top + 1 - index).astype(kind))
    width, height = head["atlas"]
    chart = np.frombuffer(raw, "u1", width * height * 4, at).reshape(height, width, 4).astype("i2")
    out += ((chart - paeth(chart)) & 255).astype("u1").tobytes()
    head["compact"] = 1
    text = json.dumps(head, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    return struct.pack("<I", len(text)) + text + bytes(out)


def unpack(raw):
    """The mirror of assets/js/kit/unpack.js, to prove nothing was lost."""
    head, at = split(raw)
    out = bytearray()

    def grab(kind, count, width):
        nonlocal at
        size = np.dtype(kind).itemsize
        a = np.empty((count, width), kind)
        for k in range(width):
            b = np.frombuffer(raw, "u1", count * size, at).reshape(size, count)
            a[:, k] = b.T.copy().view(kind)[:, 0]
            at += count * size
        return a

    def put(a):
        out.extend(a.tobytes())
        out.extend(bytes(-len(out) % 4))

    for _, count, corners, *_ in head["meshes"]:
        z = grab("<u2", count, 3)
        put(np.cumsum((z >> 1) ^ (-(z & 1).astype("i4")).astype("<u2"), axis=0, dtype="<u2"))
        put(np.cumsum(grab("u1", count, 3), axis=0, dtype="u1"))
        put(np.frombuffer(raw, "u1", count, at))
        at += count
        put(np.cumsum(grab("<u2", count, 2), axis=0, dtype="<u2"))
        put(np.cumsum(grab("<u2", count, 2), axis=0, dtype="<u2"))
        put(np.frombuffer(raw, "u1", count * 4, at))
        at += count * 4
        kind = "<u2" if count < 65536 else "<u4"
        mask, top, index = (65535 if count < 65536 else 2**32 - 1), -1, []
        for e in grab(kind, corners, 1)[:, 0].tolist():
            f = (top + 1 - e) & mask
            top = max(top, f)
            index.append(f)
        put(np.array(index, kind))
    width, height = head["atlas"]
    d = np.frombuffer(raw, "u1", width * height * 4, at).reshape(height, width, 4).astype("i4")
    chart = np.zeros((height + 1, width + 1, 4), "i4")
    # Along each diagonal every pixel's neighbours are already known.
    for s in range(width + height - 1):
        y = np.arange(max(0, s - width + 1), min(height, s + 1))
        x = s - y
        left, up, corner = chart[y + 1, x], chart[y, x + 1], chart[y, x]
        a, b, c = np.abs(up - corner), np.abs(left - corner), np.abs(left + up - 2 * corner)
        guess = np.where((a <= b) & (a <= c), left, np.where(b <= c, up, corner))
        chart[y + 1, x + 1] = (guess + d[y, x]) & 255
    out.extend(chart[1:, 1:].astype("u1").tobytes())
    return bytes(out)


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("room", type=Path, help="A .bin from export.py, rewritten in place")
    path = args.parse_args().room
    before = path.read_bytes()
    plain = gzip.decompress(before)
    head, start = split(plain)
    if head.get("compact"):
        raise SystemExit(f"{path} is already compact")
    small = pack(plain)
    if unpack(small) != plain[start:]:
        raise SystemExit("The packed room did not come back the same. Nothing was written.")
    after = gzip.compress(small, 9, mtime=0)
    path.write_bytes(after)
    print(f"Same scene, {len(before) / 1e6:.1f} to {len(after) / 1e6:.1f} MB")
