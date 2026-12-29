"""Find the pictures that changed between two runs of tools/room_shots.cjs.

    /opt/escape-tools/bin/python tools/compare_shots.py BEFORE AFTER [OUT]

The same pose of an unchanged room comes out the same to the pixel, so any
difference is real, apart from a few drifting snowflakes. Lists every picture
as same, changed, new or gone. For each changed one, writes before and after
side by side to OUT (default AFTER/changed) with a red frame round the area
that differs, for you and the reviewer to look at.
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

STEP = 8  # of 255: smaller differences can't be seen
SHARE = 0.0005  # of the picture: fewer pixels than this are snow


def main():
    before, after = Path(sys.argv[1]), Path(sys.argv[2])
    out = Path(sys.argv[3]) if len(sys.argv) > 3 else after / "changed"
    a, b = ({p.name: p for p in sorted(d.glob("*.png"))} for d in (before, after))
    if not a or not b:
        sys.exit(f"No pictures in {before if not a else after}")
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("*.png"):
        if old.name in a or old.name in b:
            old.unlink()
    changed = []
    for name in sorted(a.keys() | b.keys()):
        if name not in a or name not in b:
            changed.append(name)
            print(("new     " if name in b else "gone    ") + name)
            continue
        x, y = Image.open(a[name]).convert("RGB"), Image.open(b[name]).convert("RGB")
        if x.size != y.size:
            sys.exit(f"{name}: {x.size} and {y.size}. Take both sets at the same --scale")
        off = np.abs(np.asarray(x, "i2") - np.asarray(y, "i2")).max(2) > STEP
        share = off.mean()
        if share < SHARE:
            # Say so when something small moved: a tiny prop is worth a look.
            print("same    " + name + (f"  ({off.sum()} pixels differ)" if off.any() else ""))
            continue
        changed.append(name)
        rows, cols = np.flatnonzero(off.any(1)), np.flatnonzero(off.any(0))
        print(f"changed {name}  {share:.2%} of it")
        pair = Image.new("RGB", (x.width * 2 + 8, x.height), "white")
        pair.paste(x, (0, 0))
        pair.paste(y, (x.width + 8, 0))
        draw = ImageDraw.Draw(pair)
        for left in (0, x.width + 8):
            draw.rectangle((left + cols[0] - 3, rows[0] - 3, left + cols[-1] + 3, rows[-1] + 3), outline="red", width=2)
        pair.save(out / name)
    print(f"{len(changed)} of {len(a.keys() | b.keys())} pictures changed" + (f", side by side in {out}" if changed else ""))


if __name__ == "__main__":
    main()
