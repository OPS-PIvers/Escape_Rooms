"""The Second Copy's picture atlas: the pictures that have arrived
(IMAGES.md, in art/second_copy/pictures/) pasted whole into fixed slots,
and the kit's walnut swatch in its quadrant (u .5-1, v 0-.5), where the
exporter maps every wood finish. Nothing here is drawn: each picture is
only resized into its slot. Run it after adding a picture, then export:

    /opt/escape-tools/bin/python art/second_copy/atlas.py

It writes assets/second_copy/materials.webp, which view.js loads as the
set's `materials` texture. Pictures not yet here leave their slot grey,
and their frames keep a flat placeholder (furnish.picture).
"""

from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SIZE = 4096
# 10:7 slots, two to a quadrant, in image pixels (x0, y0, x1, y1) from the
# top left: the four hall paintings in the top half.
W, H = 1463, 1024
SLOTS = {
    "hall_prairie.jpg": (292, 0, 292 + W, H),
    "hall_pines.jpg": (292, H, 292 + W, 2 * H),
    "hall_north_shore.jpg": (2048 + 292, 0, 2048 + 292 + W, H),
    "hall_river_bluffs.jpg": (2048 + 292, H, 2048 + 292 + W, 2 * H),
}
# Pixels kept clear inside each slot's edge in the UVs, against bleeding.
INSET = 3


def uv(file):
    """The slot's (u0, v0, u1, v1), v up, as studio.plane takes it."""
    x0, y0, x1, y1 = SLOTS[file]
    x0, y0, x1, y1 = x0 + INSET, y0 + INSET, x1 - INSET, y1 - INSET
    return (x0 / SIZE, 1 - y1 / SIZE, x1 / SIZE, 1 - y0 / SIZE)


def arrived():
    return {file for file in SLOTS if (HERE / "pictures" / file).exists()}


def main():
    from PIL import Image

    atlas = Image.new("RGB", (SIZE, SIZE), (128, 128, 128))
    kit = Image.open(ROOT / "art/kit/materials.png").convert("RGB")
    w, h = kit.size
    walnut = kit.crop((w // 2, h // 2, w, h)).resize((SIZE // 2, SIZE // 2), Image.LANCZOS)
    atlas.paste(walnut, (SIZE // 2, SIZE // 2))
    for file in sorted(arrived()):
        x0, y0, x1, y1 = SLOTS[file]
        picture = Image.open(HERE / "pictures" / file).convert("RGB")
        atlas.paste(picture.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
        print("placed", file)
    out = ROOT / "assets/second_copy/materials.webp"
    atlas.save(out, quality=90)
    print("wrote", out, out.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
