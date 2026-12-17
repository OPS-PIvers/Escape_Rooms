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
# Slots in image pixels (x0, y0, x1, y1) from the top left, each the shape
# of the frame or bed it fills. The bottom-right quadrant is the kit's
# walnut swatch and stays clear. Each picture is cropped to its slot's
# shape before it goes in pictures/ (IMAGES.md), so nothing is stretched.
SLOTS = {
    # Hall paintings, 1.5 x 1.05 m (10:7).
    "hall_prairie.jpg": (0, 0, 1300, 910),
    "hall_pines.jpg": (1300, 0, 2600, 910),
    "hall_north_shore.jpg": (2600, 0, 3900, 910),
    "hall_river_bluffs.jpg": (0, 910, 1300, 1820),
    # Rotunda frames, 1.7 x 1.25 m.
    "rotunda_capitol.jpg": (1300, 910, 2500, 1792),
    "rotunda_falls.jpg": (2500, 910, 3700, 1792),
    # Timeline bay pictures, 0.46 x 0.34 m.
    "bay_1849.jpg": (3700, 910, 4096, 1203),
    "bay_1948.jpg": (3700, 1203, 4096, 1496),
    # Gallery III: the map table's bed, 1.86 x 1.11 m, and three frames.
    "map_cessions.jpg": (0, 2048, 2048, 3270),
    "g3_capitol.jpg": (0, 3270, 800, 3870),
    "g3_ramsey.jpg": (800, 3270, 1420, 4045),
    "g3_treaty.jpg": (1420, 3270, 2048, 3741),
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
