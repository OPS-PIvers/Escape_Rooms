"""The floor the player can walk on, for the game's collision: every cell
of the plan (5 cm) that a wall or a standing prop blocks between ankle
and head height, the same raster art/kit/layout_check.py checks.

    /opt/escape-tools/bin/python art/second_copy/walkmap.py

Writes assets/second_copy/walk.json: the plan's corner and cell size and
each row of cells as alternating run lengths, free first. Doors are left
out: assets/js/second_copy/walk.js shuts them itself. Also `feet`: where
legs, bases and trunks meet the floor, for the soft contact shadows that
are finer than the light charts (assets/js/second_copy/exhibits.js).
Re-run it after moving anything that stands on the floor.
"""

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "kit"))
sys.path.insert(0, str(HERE))

import layout_check as L  # noqa: E402
import numpy as np  # noqa: E402
import stage  # noqa: E402
import studio  # noqa: E402


# Pieces that slide or swing during play, or lie flat.
LOOSE = {"building", "floor", "lights", "track-heads", "sun-blinds", "fire-doors", "diorama", "diorama-mirror", "bark-marks", "dome", "dome-ribs"}
# Thin panels that stand on their bottom edge: the wet-floor sign.
EDGES = {"wet-floor"}
# The depot platform's deck, which the trunks and the wagon stand on.
DECKS = ("platform",)


def foot(points):
    """The smallest rectangle round a footprint: middle, half sizes, turn,
    and whether it is round."""
    hull = np.array(L.hull(points))
    if len(hull) < 3:
        return None
    best = None
    for p, q in zip(hull, np.roll(hull, -1, axis=0)):
        a = np.arctan2(q[1] - p[1], q[0] - p[0])
        c, s = np.cos(a), np.sin(a)
        turned = hull @ np.array([[c, -s], [s, c]])
        lo, hi = turned.min(0), turned.max(0)
        size = (hi - lo) / 2
        if best is None or size[0] * size[1] < best[0]:
            mid = (lo + hi) / 2
            best = (size[0] * size[1], c * mid[0] - s * mid[1], s * mid[0] + c * mid[1], size[0], size[1], a)
    area = 0.5 * abs(np.dot(hull[:, 0], np.roll(hull[:, 1], -1)) - np.dot(hull[:, 1], np.roll(hull[:, 0], -1)))
    _, x, y, w, d, a = best
    return x, y, w, d, a % np.pi, len(hull) > 6 and area < 0.86 * 4 * w * d and w < 1.3 * d and d < 1.3 * w


def feet(items):
    decks = []
    for deck in DECKS:
        # Its planks, as one floor.
        planks = [(lo, hi) for piece, _, lo, hi, _ in items if piece == deck and hi[2] - lo[2] < 0.08]
        decks.append((np.min([p[0] for p in planks], axis=0), np.max([p[1] for p in planks], axis=0)))
    out = []
    for piece, _, lo, hi, pts in items:
        if piece in LOOSE or piece in DECKS or hi[2] - lo[2] < 0.035:
            continue
        for level in {0.0} | {round(float(d[1][2]), 4) for d in decks if (lo[:2] > d[0][:2]).all() and (hi[:2] < d[1][:2]).all()}:
            if not level - 0.02 < lo[2] < level + 0.012:
                continue
            near = foot(pts[pts[:, 2] < max(lo[2], level) + 0.012][:, :2])
            if near and piece in EDGES:
                near = (*near[:2], max(near[2], 0.007), max(near[3], 0.007), *near[4:])
            if near and 0.006 < min(near[2:4]) and max(near[2:4]) < 0.8:
                out.append((*near, level))
    # What stands wholly within another's footprint needs none of its own.
    keep = []
    for f in sorted(out, key=lambda f: -f[2] * f[3]):
        if not any(abs(f[6] - g[6]) < 0.01 and np.hypot(f[0] - g[0], f[1] - g[1]) + max(f[2:4]) < min(g[2:4]) + 0.01 for g in keep):
            keep.append(f)
    return [[round(float(v), 4) for v in f[:5]] + [int(f[5]), round(float(f[6]), 4)] for f in keep]


def main():
    stage.build(True)
    cfg = stage.LAYOUT
    doors = {m["leaf"] for m in studio.marks if m["kind"] == "door"}
    plan = L.Plan(cfg["bounds"])
    items = L.objects(set(cfg["skip"]))
    for piece, o, lo, hi, corners in items:
        if hi[2] < 0.12 or lo[2] > 1.9 or piece in doors:
            continue
        poly = L.hull(corners[:, :2]) if len(corners) < 400 else L.hull(corners[:: max(1, len(corners) // 400), :2])
        if len(poly) >= 3:
            plan.fill(poly, plan.solid)
    rows = []
    for row in plan.solid:
        runs, value, n = [], False, 0
        for cell in row:
            if bool(cell) == value:
                n += 1
            else:
                runs.append(n)
                value, n = not value, 1
        runs.append(n)
        rows.append(runs)
    shadows = feet(items)
    print(len(shadows), "feet")
    out = HERE.parents[1] / "assets/second_copy/walk.json"
    out.write_text(json.dumps(dict(x0=plan.x0, y0=plan.y0, cell=L.CELL, nx=plan.nx, ny=plan.ny, rows=rows, feet=shadows), separators=(",", ":")))
    print(f"{out}: {plan.nx} x {plan.ny} cells, {out.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
