"""List pieces that pass through each other.

    /tmp/night-shift-tools/bin/python art/kit/overlaps.py --room art/last_lesson

Builds the room's stage, then compares every object's world bounding box with
every object in other pieces. A pair is reported when the boxes overlap by more
than --depth (default 1.5 cm) on all three axes, so things that only touch
(a book on a shelf, a poster on a wall) stay quiet. Thin wall trim such as a
picture rail is caught when a poster or a pole runs through it.

Pass --ignore a,b to skip pairs that are meant to interlock (e.g. a lid and its
desk). Exit status is 1 when anything is reported.
"""

import argparse
import importlib
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def boxes():
    out = []
    for o in bpy.data.objects:
        if o.type not in {"MESH", "CURVE", "FONT"} or not o.get("piece"):
            continue
        corners = [o.matrix_world @ Vector(c) for c in o.bound_box]
        lo = Vector(min(c[i] for c in corners) for i in range(3))
        hi = Vector(max(c[i] for c in corners) for i in range(3))
        out.append((o["piece"], o, lo, hi))
    return out


trees = {}


def tree(o):
    if o.name not in trees:
        # FromObject works in the object's own space; compare in world space.
        deps = bpy.context.evaluated_depsgraph_get()
        geo = o.evaluated_get(deps).to_mesh()
        m = o.matrix_world
        verts = [m @ v.co for v in geo.vertices]
        polys = [tuple(p.vertices) for p in geo.polygons]
        trees[o.name] = BVHTree.FromPolygons(verts, polys)
        o.evaluated_get(deps).to_mesh_clear()
    return trees[o.name]


def overlap(a, b):
    return [min(a[3][i], b[3][i]) - max(a[2][i], b[2][i]) for i in range(3)]


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--room", type=Path, required=True)
    args.add_argument("--depth", type=float, default=0.015)
    args.add_argument("--ignore", default="", help="piece pairs a+b, comma separated")
    args.add_argument("--within", default="", help="only report pairs involving these pieces")
    opt = args.parse_args()
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    sys.path.insert(0, str(opt.room.resolve()))
    stage = importlib.import_module("stage")
    stage.build(True)
    ignore = {tuple(sorted(p.split("+"))) for p in opt.ignore.split(",") if p}
    within = {p for p in opt.within.split(",") if p}
    items = boxes()
    # Sweep along x to keep this quick.
    items.sort(key=lambda b: b[2][0])
    found = {}
    for i, a in enumerate(items):
        for b in items[i + 1 :]:
            if b[2][0] > a[3][0]:
                break
            if a[0] == b[0]:
                continue
            pair = tuple(sorted((a[0], b[0])))
            if pair in ignore or (within and not (set(pair) & within)):
                continue
            d = overlap(a, b)
            # A flat print has no depth on one axis: there it only has to lie
            # inside the other object's span.
            need = [min(opt.depth, a[3][i] - a[2][i], b[3][i] - b[2][i]) for i in range(3)]
            if any(d[i] < need[i] - 1e-5 for i in range(3)):
                continue
            depth = max(min(d), 0.0001)
            if depth <= found.get(pair, (0,))[0] and pair in found:
                continue
            if False or depth <= found.get(pair, (0,))[0]:
                continue
            # The boxes overlap; do the surfaces actually cross?
            if not tree(a[1]).overlap(tree(b[1])):
                continue
            centre = [round((max(a[2][i], b[2][i]) + min(a[3][i], b[3][i])) / 2, 2) for i in range(3)]
            names = (a[1].name, b[1].name) if a[0] == pair[0] else (b[1].name, a[1].name)
            found[pair] = (depth, (*names, centre))
    for pair, (depth, (na, nb, at)) in sorted(found.items(), key=lambda kv: -kv[1][0]):
        print(f"{pair[0]:>18} x {pair[1]:<18} {depth * 100:5.1f} cm  ({na} / {nb} near {at})")
    print(f"{len(found)} overlapping pairs")
    sys.exit(1 if found else 0)


if __name__ == "__main__":
    main()
