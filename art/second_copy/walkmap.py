"""The floor the player can walk on, for the game's collision: every cell
of the plan (5 cm) that a wall or a standing prop blocks between ankle
and head height, the same raster art/kit/layout_check.py checks.

    /opt/escape-tools/bin/python art/second_copy/walkmap.py

Writes assets/second_copy/walk.json: the plan's corner and cell size and
each row of cells as alternating run lengths, free first. Doors are left
out: assets/js/second_copy/walk.js shuts them itself. Re-run it after
moving anything that stands on the floor.
"""

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "kit"))
sys.path.insert(0, str(HERE))

import layout_check as L  # noqa: E402
import stage  # noqa: E402
import studio  # noqa: E402


def main():
    stage.build(True)
    cfg = stage.LAYOUT
    doors = {m["leaf"] for m in studio.marks if m["kind"] == "door"}
    plan = L.Plan(cfg["bounds"])
    for piece, o, lo, hi, corners in L.objects(set(cfg["skip"])):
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
    out = HERE.parents[1] / "assets/second_copy/walk.json"
    out.write_text(json.dumps(dict(x0=plan.x0, y0=plan.y0, cell=L.CELL, nx=plan.nx, ny=plan.ny, rows=rows), separators=(",", ":")))
    print(f"{out}: {plan.nx} x {plan.ny} cells, {out.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
