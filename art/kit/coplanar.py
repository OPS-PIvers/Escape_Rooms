"""List faces of a baked room that lie in one plane, face the same way and
overlap, so they flicker against each other in the game.

    python art/kit/coplanar.py assets/media/room.bin [--piece building] [--min 0.01]

Axis-aligned rectangles only, which is what walls, frames and boxes are
made of. Pairs that differ in finish come first; the area is in square
metres. Buried pairs are listed too: judge them by where they are.
"""
import argparse
from collections import defaultdict
import gzip
import json
import struct

import numpy as np


def faces(path):
    raw = gzip.open(path).read()
    head = struct.unpack("<I", raw[:4])[0]
    meta = json.loads(raw[4 : 4 + head])
    cursor = 4 + head

    def take(kind, count):
        nonlocal cursor
        a = np.frombuffer(raw, kind, count, cursor)
        cursor = (cursor + a.nbytes + 3) & ~3
        return a

    planes = defaultdict(set)
    for piece, count, size, origin, span, _ in meta["meshes"]:
        pos = take("<u2", count * 3).reshape(-1, 3)
        normal = take("i1", count * 3).reshape(-1, 3)
        style = take("u1", count)
        take("<u2", count * 2), take("<u2", count * 2), take("u1", count * 4)
        index = take("<u2" if count < 65536 else "<u4", size).reshape(-1, 3)
        points = np.array(origin) + pos * np.array(span) / 65535
        n = normal[index[:, 0]]
        axis = np.abs(n).argmax(1)
        flat = np.abs(n).max(1) > 126
        for t, d, a, s in zip(points[index[flat]], n[flat], axis[flat], style[index[flat, 0]]):
            if np.ptp(t[:, a]) > 2e-4:
                continue
            side = [k for k in range(3) if k != a]
            lo, hi = t[:, side].min(0), t[:, side].max(0)
            area = np.linalg.norm(np.cross(t[1] - t[0], t[2] - t[0]))
            # Half of a rectangle has twice its own area as a bounding box.
            if area < 4e-4 or abs(area - np.prod(hi - lo)) > 1e-4 * max(1, area):
                continue
            key = (int(a), int(np.sign(d[a])))
            planes[key].add((round(float(t[:, a].mean()), 4), *np.round(lo, 3).tolist(), *np.round(hi, 3).tolist(), piece, meta["palette"][s][0]))
    return planes


def overlaps(planes, piece=None, least=0.01):
    found = []
    for (axis, sign), group in planes.items():
        group = sorted(group)
        for i, a in enumerate(group):
            for b in group[i + 1 :]:
                if b[0] - a[0] > 4e-4:
                    break
                if piece and piece not in (a[5], b[5]):
                    continue
                w = min(a[3], b[3]) - max(a[1], b[1])
                h = min(a[4], b[4]) - max(a[2], b[2])
                if w > 0.004 and h > 0.004 and w * h >= least:
                    found.append((a[6] == b[6], -round(w * h, 4), "xyz"[axis] + "-+"[sign > 0], a, b))
    return sorted(found)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("room")
    parser.add_argument("--piece")
    parser.add_argument("--min", type=float, default=0.01)
    args = parser.parse_args()
    found = overlaps(faces(args.room), args.piece, args.min)
    for _, area, way, a, b in found:
        print(f"{-area:7.3f} m2  {way} at {a[0]:.3f}  {a[5]} / {a[6]} {a[1:5]}  x  {b[5]} / {b[6]} {b[1:5]}")
    print(f"{len(found)} overlapping pairs")
