"""Prove that a change to the kit left the other rooms alone, without a bake.

    /opt/escape-tools/bin/python art/kit/fingerprint.py                   # every room
    /opt/escape-tools/bin/python art/kit/fingerprint.py --room art/last_lesson
    /opt/escape-tools/bin/python art/kit/fingerprint.py --since HEAD~1

Models each room twice, with the kit as it was at --since (default: where
this branch left origin/main) and as it is now, and compares every part:
its corners, normals, texture coordinates, faces, place and finish, and the
lamps. Prints one line a room and exits 1 if any room changed, naming the
pieces. A minute or two for all of them, against a full bake for each.

Part numbers (Oak.012) are left out on purpose: Blender may hand them out in
another order from one run to the next. Not covered: the export rules, the
light baker and the pictures the finishes use. For those, bake Night Shift
and compare the file (see README.md).
"""

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOMS = ["night_shift", "last_lesson", "afterlight", "media_center", "second_copy", "starter"]


def model(tree, room, out):
    """Build one room from the sources in `tree`, one line for every part."""
    sys.path[:0] = [str(tree / "art/kit")]
    os.chdir(tree)
    import bpy
    import export
    import numpy as np

    export.load_stage(tree / "art" / room).build(True)
    graph = bpy.context.evaluated_depsgraph_get()
    shapes, finish = {}, {}

    def shape(o):
        ev = o.evaluated_get(graph)
        g = ev.to_mesh()

        def read(data, field, k, kind="f4"):
            a = np.empty(len(data) * k, kind)
            data.foreach_get(field, a)
            return a.reshape(-1, k)

        at = read(g.vertices, "co", 3)[read(g.loops, "vertex_index", 1, "i4").ravel()]
        start, count = (read(g.polygons, f, 1, "i4").ravel() for f in ("loop_start", "loop_total"))
        # Each corner with the ones before and after it round its face.
        face = np.repeat(np.arange(len(count)), count)
        k = np.arange(len(at)) - start[face]
        after = start[face] + (k + 1) % count[face]
        before = start[face] + (k - 1) % count[face]
        uv = read(g.uv_layers.active.data, "uv", 2) if g.uv_layers else np.zeros((len(at), 0), "f4")
        rows = np.concatenate((at, read(g.corner_normals, "vector", 3), uv, at[before], at[after]), axis=1)
        # A last-digit wobble isn't a change; + 0.0 turns -0 into 0. Blender
        # may list the same faces in another order each run, so sort them.
        rows = np.round(rows, 4) + 0.0
        rows = rows[np.lexsort(rows.T[::-1])]
        ev.to_mesh_clear()
        return hashlib.sha1(rows.tobytes() + str((len(rows), len(count))).encode()).hexdigest()

    parts = []
    for o in bpy.data.objects:
        place = np.round(np.array(o.matrix_world), 5) + 0.0
        if o.type == "LIGHT":
            look = [str(np.round(np.asarray(export.light(o), "f4"), 4).tolist())]
        elif o.type in {"MESH", "FONT", "CURVE"} and not o.hide_render:
            if o.data not in shapes:
                shapes[o.data] = shape(o)
            m = o.active_material
            if m not in finish:
                name, *rest = export.palette(m)
                finish[m] = repr((re.sub(r"\.\d{3,}$", "", name), rest))
            look = [shapes[o.data], finish[m]]
        else:
            continue
        name = re.sub(r"\.\d{3,}$", "", o.name)
        key = hashlib.sha1(repr((o.get("piece"), name, place.tolist(), look)).encode()).hexdigest()
        parts.append([f"{o.get('piece')}: {name}", key])
    if not parts:
        raise SystemExit("nothing was built")
    Path(out).write_text(json.dumps(parts))


def main():
    args = argparse.ArgumentParser()
    args.add_argument("--room", type=Path, action="append", help="art/<room>; repeat for more (default: all)")
    args.add_argument("--since", help="commit to compare with")
    args.add_argument("--jobs", type=int, default=3)
    args.add_argument("--model", nargs=3, help=argparse.SUPPRESS)
    opt = args.parse_args()
    if opt.model:
        return model(Path(opt.model[0]), *opt.model[1:])

    here = Path(__file__).resolve().parents[2]
    git = lambda *a: subprocess.run(["git", "-C", str(here), *a], check=True, capture_output=True, text=True).stdout.strip()
    since = git("rev-parse", opt.since) if opt.since else git("merge-base", "origin/main", "HEAD")
    rooms = [r.name for r in opt.room] if opt.room else ROOMS
    with tempfile.TemporaryDirectory() as tmp:
        old = Path(tmp) / "before"
        git("worktree", "add", "--detach", str(old), since)
        try:

            def build(job):
                tree, room = job
                out = Path(tmp) / f"{tree.name}-{room}.json"
                run = subprocess.run([sys.executable, __file__, "--model", str(tree), room, str(out)], capture_output=True, text=True)
                return json.loads(out.read_text()) if run.returncode == 0 and out.exists() else run.stderr[-1500:]

            jobs = [(tree, room) for room in rooms for tree in (old, here)]
            with ThreadPoolExecutor(opt.jobs) as pool:
                built = dict(zip(jobs, pool.map(build, jobs)))
        finally:
            git("worktree", "remove", "--force", str(old))
    bad = 0
    for room in rooms:
        a, b = built[old, room], built[here, room]
        if isinstance(a, str) or isinstance(b, str):
            print(f"{room}: didn't build\n{a if isinstance(a, str) else b}")
            bad += 1
            continue
        ca, cb = Counter(map(tuple, a)), Counter(map(tuple, b))
        lost, new = ca - cb, cb - ca
        if not lost and not new:
            print(f"{room}: unchanged, {len(b)} parts")
            continue
        bad += 1
        print(f"{room}: CHANGED, {sum(lost.values())} parts gone or altered, {sum(new.values())} new or altered")
        where = Counter()
        for (label, _), n in (lost + new).items():
            where[label] += n
        for label, n in where.most_common(12):
            print(f"    {label} ({n})")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
