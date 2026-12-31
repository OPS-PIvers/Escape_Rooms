"""Find what stands on the floor and what lies on the tables, for the thin
dark line under each of them.

    /opt/escape-tools/bin/python art/kit/grounds.py --room art/media_center room.bin

A baked light sample is about 25 mm wide, too coarse for the line where a
glide presses into carpet or a laptop sits on a desk. This reads an exported
room, finds the footprint of every such thing and writes it into the file's
header as `grounds`; the room draws them (assets/js/media/daylight.js
contacts()). Run it after export.py and before compact.py. It takes seconds,
so a change here needs no new bake.

The room's stage.py says what to look at:
    STANDS   a pattern for the names of what stands on the floor
    MOVING   pieces that move in play: they get no line and carry none
"""

import argparse
import gzip
import json
import struct
import sys
from math import cos, pi, sin
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from compact import split  # noqa: E402

REACH = 0.13  # how far the shade is drawn past a footprint, metres
TOPS = (0.30, 1.25)  # heights of table tops worth a look
SMALLEST_TOP = 0.08  # square metres: a cafeteria tray counts, a keyboard under its keys does not


def meshes(raw):
    """Name, plan positions, normal z and triangles of each mesh."""
    head, at = split(raw)
    for name, count, corners, origin, span, *_ in head["meshes"]:
        arrays = []
        for kind, width in (("<u2", 3), ("i1", 3), ("u1", 1), ("<u2", 2), ("<u2", 2), ("u1", 4)):
            a = np.frombuffer(raw, kind, count * width, at).reshape(count, width)
            at += a.nbytes + -a.nbytes % 4
            arrays.append(a)
        faces = np.frombuffer(raw, "<u2" if count < 65536 else "<u4", corners, at)
        at += faces.nbytes + -faces.nbytes % 4
        yield name, np.array(origin) + arrays[0] * (np.array(span) / 65535), arrays[1][:, 2] / 127, faces.reshape(-1, 3).astype("i8")


def pieces(keys, faces):
    """A label for each point: points of touching triangles share one."""
    _, spot = np.unique(keys, axis=0, return_inverse=True)
    spot = spot.reshape(-1)
    label = np.arange(spot.max() + 1)
    corners = spot[faces]
    while True:
        low = label[corners].min(axis=1)
        new = label.copy()
        for k in range(3):
            np.minimum.at(new, corners[:, k], low)
            np.minimum.at(new, label[corners[:, k]], low)
        new = new[new]
        if (new == label).all():
            return label[spot]
        label = new


def hull(points):
    points = sorted(set(map(tuple, np.round(points, 5).tolist())))
    if len(points) < 3:
        return points

    def half(seq):
        out = []
        for p in seq:
            while len(out) > 1 and (out[-1][0] - out[-2][0]) * (p[1] - out[-2][1]) - (out[-1][1] - out[-2][1]) * (p[0] - out[-2][0]) <= 0:
                out.pop()
            out.append(p)
        return out[:-1]

    return half(points) + half(points[::-1])


def area(ring):
    return abs(sum(a[0] * b[1] - a[1] * b[0] for a, b in zip(ring, ring[1:] + ring[:1]))) / 2


def footprint(points):
    """The tightest rounded box round the points, however it is turned:
    centre, cosine, sine, half sizes and the radius of its corners."""
    ring = hull(points)
    if len(ring) < 3:
        return None
    flat, best = np.array(ring), None
    for k in range(60):
        c, s = cos(k * pi / 120), sin(k * pi / 120)
        u, v = flat[:, 0] * c + flat[:, 1] * s, flat[:, 1] * c - flat[:, 0] * s
        w, d = np.ptp(u) / 2, np.ptp(v) / 2
        size = (w + 0.005) * (d + 0.005)
        if best is None or size < best[0] - 1e-7:
            best = size, (u.max() + u.min()) / 2, (v.max() + v.min()) / 2, c, s, w, d
    _, u, v, c, s, w, d = best
    # What the hull leaves out of the box, it leaves out at the corners.
    gone = max(0.0, 4 * w * d - area(ring))
    round_ = min(w, d, (gone / (4 - pi)) ** 0.5)
    return u * c - v * s, u * s + v * c, c, s, w, d, round_


def hollow(foot, area):
    """Whether a footprint is mostly the hole in a loop of cord or a ring of
    piping: its box would fill the loop with shade like a black mat."""
    return min(foot[4:6]) > 0.02 and area < 0.2 * 4 * foot[4] * foot[5]


def open_middle(foot, tris):
    """The same for a coiled cord, whose turns lie over one another and add
    up to a big area: whether seen from above there is nothing over most of
    the middle half of the footprint. tris: its triangles, in plan."""
    x, y, c, s, w, d, _ = foot
    if min(w, d) < 0.02:
        return False
    a, b, q = tris[:, 0], tris[:, 1], tris[:, 2]
    sides = [(a, b), (b, q), (q, a)]
    bare = 0
    for u in (-0.4, -0.2, 0, 0.2, 0.4):
        for v in (-0.4, -0.2, 0, 0.2, 0.4):
            p = x + u * w * c - v * d * s, y + u * w * s + v * d * c
            turn = np.array([(k[:, 0] - j[:, 0]) * (p[1] - j[:, 1]) - (k[:, 1] - j[:, 1]) * (p[0] - j[:, 0]) for j, k in sides])
            bare += not ((turn >= 0).all(axis=0) | (turn <= 0).all(axis=0)).any()
    return bare > 15


def clip(ring, tri):
    """The part of a convex ring inside a triangle (both counterclockwise)."""
    for a, b in zip(tri, tri[1:] + tri[:1]):
        side = [(b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) for p in ring]
        out = []
        for k, p in enumerate(ring):
            q, s, t = ring[k - 1], side[k], side[k - 1]
            if (s >= 0) != (t >= 0):
                f = t / (t - s)
                out.append((q[0] + f * (p[0] - q[0]), q[1] + f * (p[1] - q[1])))
            if s >= 0:
                out.append(p)
        ring = out
        if len(ring) < 3:
            return None
    return ring


def find(raw, stands, moving):
    things, tops, out = [], [], []
    for name, at, up, faces in meshes(raw):
        if name in moving or name == "building":
            continue
        label_of = pieces(np.rint(at * 20000).astype("i8"), faces)
        a, b, c = (at[faces[:, k], :2] for k in range(3))
        flat = abs((b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])) / 2
        # What each part covers seen from above, its top and underside once.
        covers = np.bincount(label_of[faces[:, 0]], flat, len(at)) / 2
        if stands.search(name):
            # Everything of it within 2 cm of the floor, joined up.
            low = abs(at[:, 2]) <= 0.02
            some = faces[low[faces].any(axis=1)]
            if len(some):
                keys = np.rint(at[:, :2] * 500).astype("i8")
                on_floor = [[p for p in tri if low[p]] for tri in some.tolist()]
                flat = np.array([[t[0], t[1 % len(t)], t[2 % len(t)]] for t in on_floor])
                label = pieces(keys, flat)
                tall = set(label[flat[(~low[some]).any(axis=1)][:, 0]].tolist())
                used = np.unique(flat)
                for one in np.unique(label[used]):
                    under = used[label[used] == one]
                    foot = footprint(at[under, :2])
                    if foot and hollow(foot, covers[np.unique(label_of[under])].sum()):
                        continue
                    # A side table's foot is a plate on the carpet: too thin.
                    if foot and (one in tall or min(foot[4:6]) < 0.1):
                        out.append((name, 0.0, 0.3, foot, None))
        order = np.argsort(label_of, kind="stable")
        owner = label_of[faces[:, 0]]
        by_owner = np.argsort(owner, kind="stable")
        for points in np.split(order, np.flatnonzero(np.diff(label_of[order])) + 1):
            low, high = at[points, 2].min(), at[points, 2].max()
            if TOPS[0] < low < TOPS[1] and high - low > 0.0035:
                one = label_of[points[0]]
                first, last = np.searchsorted(owner, (one, one + 1), sorter=by_owner)
                things.append((name, low, high, at[points], covers[one], at[faces[by_owner[first:last]]][:, :, :2]))
        # Level faces, joined where they touch at one height.
        flat = faces[(up[faces] > 0.999).all(axis=1) & (np.ptp(at[faces][:, :, 2], axis=1) < 0.0004)]
        height = at[flat][:, :, 2].mean(axis=1)
        flat = flat[(height > TOPS[0]) & (height < TOPS[1])]
        if not len(flat):
            continue
        joined = pieces(np.rint(at * 5000).astype("i8"), flat)
        for one in np.unique(joined[flat[:, 0]]):
            tris = at[flat[joined[flat[:, 0]] == one]]
            a, b, c = tris[:, 0], tris[:, 1], tris[:, 2]
            twice = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
            if abs(twice).sum() / 2 > SMALLEST_TOP:
                tops.append((name, tris[:, :, 2].mean(), tris[:, :, :2][abs(twice) > 1e-8], tris[:, :, :2].min(axis=(0, 1)), tris[:, :, :2].max(axis=(0, 1))))
    beside = np.array([[*p[:, :2].min(axis=0), *p[:, :2].max(axis=0), low] for _, low, _, p, *_ in things]).reshape(-1, 5)
    for name, low, high, points, seen, tris in things:
        middle = (points[:, :2].min(axis=0) + points[:, :2].max(axis=0)) / 2
        for top in tops:
            if not -0.004 < low - top[1] < 0.003 or (middle < top[3]).any() or (middle > top[4]).any():
                continue
            foot = footprint(points[points[:, 2] < top[1] + 0.012, :2])
            if foot is None or max(foot[4:6]) < 0.004:
                continue
            if hollow(foot, seen) or open_middle(foot, tris):
                break
            # The slab under a laminate, or one of a row of books or folders
            # that already shade one another.
            if 4 * foot[4] * foot[5] > 0.5 * np.prod(top[4] - top[3]):
                break
            x0, y0, x1, y1, z = beside.T
            a, b = points[:, :2].min(axis=0) - 0.005, points[:, :2].max(axis=0) + 0.005
            close = (x0 < b[0]) & (x1 > a[0]) & (y0 < b[1]) & (y1 > a[1]) & (abs(z - low) < 0.01)
            if high - low > 5 * min(foot[4:6]) and min(foot[4:6]) > 0.003 and close.sum() > 2:
                break
            out.append((name, top[1], high - top[1], foot, top[2]))
            break
    grounds = []
    for name, height, tall, (x, y, c, s, w, d, corner), tris in out:
        reach = REACH if tris is None else min(REACH, 0.03 + tall)
        ring = [(x + a * (w + reach) * c - b * (d + reach) * s, y + a * (w + reach) * s + b * (d + reach) * c) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        if tris is None:
            rings = [ring]
        else:
            rings = []
            for tri in tris.tolist():
                a, b, q = tri
                if (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) < 0:
                    tri = [a, q, b]
                part = clip(ring, tri)
                if part and area(part) > 1e-7:
                    rings.append(part)
        if rings:
            r4 = lambda v: round(float(v), 4)  # noqa: E731
            grounds.append([[r4(v) for v in (x, y, c, s, w, d, corner, tall, height)], [[r4(v) for p in part for v in p] for part in rings]])
    return grounds, out


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    args.add_argument("--room", type=Path, required=True)
    args.add_argument("file", type=Path, help="A .bin from export.py, rewritten in place")
    args.add_argument("--list", action="store_true", help="Print what was found and leave the file alone")
    args = args.parse_args()
    sys.path.insert(0, str(args.room.resolve()))
    import stage

    whole = gzip.decompress(args.file.read_bytes())
    head, at = split(whole)
    if head.get("compact"):
        raise SystemExit(f"{args.file} is already compact: run this on export.py's own file")
    found, notes = find(whole, stage.STANDS, stage.MOVING)
    if args.list:
        for name, height, tall, foot, _ in notes:
            print(f"{name:24} {height:.3f} m, {tall:.3f} high at {foot[0]:.2f}, {foot[1]:.2f}: {2 * foot[4]:.3f} x {2 * foot[5]:.3f}, corners {foot[6]:.3f}")
        raise SystemExit
    head["grounds"] = found
    top = json.dumps(head, separators=(",", ":")).encode()
    top += b" " * (-len(top) % 4)
    with args.file.open("wb") as file, gzip.GzipFile(filename="", mode="wb", fileobj=file, mtime=0, compresslevel=9) as stream:
        stream.write(struct.pack("<I", len(top)) + top + whole[at:])
    print(f"{len(found)} footprints ({sum(1 for n in notes if n[4] is None)} on the floor), {args.file.stat().st_size / 1e6:.2f} MB")
