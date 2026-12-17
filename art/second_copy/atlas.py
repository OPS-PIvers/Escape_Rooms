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
    # Top row: Gallery I's diorama backdrop, a cyclorama about 5.8 x 1.85 m
    # (3.1:1), and the rotunda frames, 1.7 x 1.25 m.
    "g1_diorama_sky.jpg": (0, 0, 2160, 697),
    "rotunda_capitol.jpg": (2160, 0, 3108, 697),
    "rotunda_falls.jpg": (3108, 0, 4056, 697),
    # Hall paintings, 1.5 x 1.05 m (10:7).
    "hall_prairie.jpg": (0, 697, 1024, 1414),
    "hall_pines.jpg": (1024, 697, 2048, 1414),
    "hall_north_shore.jpg": (2048, 697, 3072, 1414),
    "hall_river_bluffs.jpg": (3072, 697, 4096, 1414),
    # Gallery I's biome photographs, 1.5 x 1.0 m (3:2), Gallery III's first
    # capitol, 1.0 x 0.75 m, and the timeline bay pictures, 0.46 x 0.34 m.
    "g1_prairie.jpg": (0, 1414, 951, 2048),
    "g1_big_woods.jpg": (951, 1414, 1902, 2048),
    "g1_north_woods.jpg": (1902, 1414, 2853, 2048),
    "g3_capitol.jpg": (2853, 1414, 3698, 2048),
    "bay_1849.jpg": (3698, 1414, 4096, 1709),
    "bay_1948.jpg": (3698, 1709, 4096, 2004),
    # Gallery III: the map table's bed, 1.86 x 1.11 m, the treaty print,
    # 1.62 x 0.9 m, and Ramsey, 1.0 x 1.25 m.
    "map_cessions.jpg": (0, 2048, 2048, 3270),
    "g3_treaty.jpg": (0, 3270, 1300, 3992),
    "g3_ramsey.jpg": (1300, 3270, 1960, 4095),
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
