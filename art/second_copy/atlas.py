"""The Second Copy's picture atlas: the pictures that have arrived
(IMAGES.md, in art/second_copy/pictures/) pasted whole into fixed slots,
and an oak veneer photograph in the wood quadrant (u .5-1, v 0-.5), where
the exporter maps every wood finish. Nothing here is drawn: each picture is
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
# of the frame or bed it fills. The bottom-right quadrant is the wood
# swatch and stays clear. Each picture is cropped to its slot's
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
    # Gallery III: the map on the map table, 0.94 x 1.11 m, lying on its
    # side in its slot (TURNED); the treaty print, 1.62 x 0.9 m, and Ramsey,
    # 1.0 x 1.25 m.
    "map_minnesota2.jpg": (0, 2048, 1445, 3270),
    "g3_treaty.jpg": (0, 3270, 1300, 3992),
    "g3_ramsey.jpg": (1300, 3270, 1960, 4095),
    # The diorama's ice front, a photograph laid over the modelled cliff
    # (diorama.py), on its side (TURNED).
    "g1_ice_front.jpg": (1446, 2048, 2046, 3062),
}

# The second sheet, 4096 x 4096: pictures for the galleries opened after
# the atlas filled. view.js loads it in the set's `dawn` slot (no window
# here looks out at Night Shift's dawn) and draws the "Art second sheet"
# finish (shader kind 6.3, stage.py) from it. Slots as above.
SHEET2 = {
    # Gallery II: Dred and Harriet Scott, 1.2 x 0.68 m; the fort on its
    # bluff, 0.88 x 0.85 m; the Grand Portage map, 1.5 x 1.0 m; the
    # voyageur painting over the canoe, 2.0 x 1.0 m.
    "g2_scott.jpg": (0, 0, 1664, 943),
    "g2_fort.jpg": (2048, 0, 2668, 599),
    # Gallery III: Saint Paul in 1853, 1.1 x 0.84 m.
    "g3_saint_paul.jpg": (2048, 606, 2776, 1161),
    "g2_portage.jpg": (0, 1161, 1536, 2185),
    "g2_voyageurs.jpg": (1536, 1161, 3584, 2185),
    # Gallery IV: Ditterline's map of Gettysburg, 0.93 x 1.15 m.
    "g4_gettysburg.jpg": (1270, 2190, 2085, 3200),
    # Gallery V: the railroad map, 1.33 x 2.0 m; the banner load; the ore
    # docks; the mill's packing floor; the Mahoning pit; emigrants on deck.
    "g5_railroad.jpg": (0, 2190, 1264, 4090),
    "g5_logs.jpg": (2095, 2190, 2995, 2851),
    "g5_ore_docks.jpg": (3000, 2190, 3900, 2886),
    "g5_flour.jpg": (3340, 2892, 4090, 3387),
    "g5_mahoning.jpg": (3340, 3392, 4085, 3959),
    "g5_emigrants.jpg": (3260, 0, 3900, 560),
    # Gallery VI: the suffrage banner, two garden posters, the capitol.
    "g6_suffrage.jpg": (2095, 2892, 3335, 3612),
    "g6_vitamins.jpg": (1270, 3205, 1830, 4085),
    "g6_capitol.jpg": (1840, 3618, 2460, 4087),
    "g6_grow.jpg": (2490, 3618, 3180, 4086),
    # Photographs of ground and stone for the models (all Poly Haven, CC0):
    # tundra from the air, a layered cliff, and a course of masonry.
    "tex_tundra.jpg": (3584, 1161, 4096, 2185),
    "tex_strata.jpg": (3260, 565, 3900, 1161),
    # White birch bark, 0.4 m square, for the canoe maker's rolls (prompt 16).
    "birch_white.jpg": (2676, 2, 3256, 582),
    # Rust-red rock for the iron ore (Poly Haven, Rock Face, CC0).
    "tex_rock_face.jpg": (0, 949, 1664, 1159),
    # Red pine bark, about 1 x 2 m, for the sawlogs (Poly Haven, CC0).
    "tex_pine_bark.jpg": (1670, 0, 2046, 1161),
    "tex_masonry.jpg": (3260, 3960, 4096, 4095),
}
# The two city photographs either side of the hall's old front doors, each
# 1.3 x 0.59 m, on a small sheet of their own (cities.webp, CITIES_SIZE
# pixels, shader kind 6.2 in view.js): both big sheets are full.
CITIES = {"hall_minneapolis.jpg": (0, 0, 1312, 596), "hall_saint_paul.jpg": (0, 596, 1312, 1192)}
CITIES_SIZE = (1312, 1192)
# How much of its colour a photograph keeps: this bark was shot wet, and its
# flakes glow orange under the gallery's warm lamps.
MUTED = {"tex_pine_bark.jpg": 0.6}
# Pictures that lie on their side in their slot, turned a quarter to the
# left (their top edge at the slot's left): turned_uv() gives a plane's UVs.
TURNED = {"map_minnesota2.jpg", "g1_ice_front.jpg"}

# The canoe's bark picture, its own sheet (not in the atlas).
BARK = "canoe_bark.jpg"
# The beaver pelts' fur, a tiling picture on its own sheet too
# (museum.fur_uv, shader kind 6.45 in view.js).
FUR = "beaver_fur.jpg"
# Photographs of real material, both CC0: oak veneer (Poly Haven, Oak
# Veneer 01, 1.83 m square, turned so its grain runs along u) for the wood
# swatch, and a warm mottled marble (ambientCG, Marble007) standing in for
# Kasota limestone and its burrow mottles, which view.js lays over every
# stone finish.
OAK = "tex_oak_veneer.jpg"
WINDOW = "hall_window_view.jpg"
STONE = "tex_limestone.jpg"
# The swatch is levelled to this linear grey, so each wood's multiplier
# (local.py) is its colour over WOOD_MEAN.
WOOD_MEAN = 0.1

# Pixels kept clear inside each slot's edge in the UVs, against bleeding.
INSET = 3


def uv(file):
    """The slot's (u0, v0, u1, v1), v up, as studio.plane takes it."""
    x0, y0, x1, y1 = SLOTS[file]
    x0, y0, x1, y1 = x0 + INSET, y0 + INSET, x1 - INSET, y1 - INSET
    return (x0 / SIZE, 1 - y1 / SIZE, x1 / SIZE, 1 - y0 / SIZE)


def uv2(file):
    """A second-sheet slot's (u0, v0, u1, v1), as uv() gives."""
    x0, y0, x1, y1 = SHEET2[file]
    x0, y0, x1, y1 = x0 + INSET, y0 + INSET, x1 - INSET, y1 - INSET
    return (x0 / SIZE, 1 - y1 / SIZE, x1 / SIZE, 1 - y0 / SIZE)


def uv_cities(file):
    """A city photograph's (u0, v0, u1, v1), as uv() gives."""
    (x0, y0, x1, y1), (w, h) = CITIES[file], CITIES_SIZE
    return ((x0 + INSET) / w, 1 - (y1 - INSET) / h, (x1 - INSET) / w, 1 - (y0 + INSET) / h)


def turned_uv(file):
    """The slot's corners for a picture in TURNED, as the picture's bottom
    left, bottom right, top right and top left corners."""
    u0, v0, u1, v1 = uv(file)
    return [(u1, v0), (u1, v1), (u0, v1), (u0, v0)]


def arrived():
    return {file for file in SLOTS if (HERE / "pictures" / file).exists()}


def arrived2():
    return {file for file in SHEET2 if (HERE / "pictures" / file).exists()}


def levelled(picture, mean):
    """A material photograph with its average colour taken out: every
    channel averages `mean` (linear), so only its figure is left."""
    import numpy as np
    from PIL import Image

    lin = (np.asarray(picture, "f4") / 255) ** 2.2
    lin *= mean / lin.reshape(-1, 3).mean(axis=0)
    return Image.fromarray(np.rint(lin.clip(0, 1) ** (1 / 2.2) * 255).astype("u1"))


def view_out():
    """The view through the hall's high windows (prompt 15) as the game
    loads it: view.js hangs it outside them."""
    from PIL import Image

    out = ROOT / "assets/second_copy/window.webp"
    Image.open(HERE / "pictures" / WINDOW).convert("RGB").save(out, quality=86, method=6)
    print("wrote", out, out.stat().st_size // 1024, "KB")


def main():
    from PIL import Image, ImageEnhance

    atlas = Image.new("RGB", (SIZE, SIZE), (128, 128, 128))
    oak = Image.open(HERE / "pictures" / OAK).convert("RGB").transpose(Image.ROTATE_90)
    atlas.paste(levelled(oak.resize((SIZE // 2, SIZE // 2), Image.LANCZOS), WOOD_MEAN), (SIZE // 2, SIZE // 2))
    for file in sorted(arrived()):
        x0, y0, x1, y1 = SLOTS[file]
        picture = Image.open(HERE / "pictures" / file).convert("RGB")
        if file in TURNED:
            picture = picture.transpose(Image.ROTATE_90)
        atlas.paste(picture.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
        print("placed", file)
    out = ROOT / "assets/second_copy/materials.webp"
    atlas.save(out, quality=90)
    print("wrote", out, out.stat().st_size // 1024, "KB")
    sheet = Image.new("RGB", (SIZE, SIZE), (128, 128, 128))
    for file in sorted(arrived2()):
        x0, y0, x1, y1 = SHEET2[file]
        picture = Image.open(HERE / "pictures" / file).convert("RGB")
        if file in MUTED:
            picture = ImageEnhance.Color(picture).enhance(MUTED[file])
        sheet.paste(picture.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
        print("placed", file, "(second sheet)")
    out = ROOT / "assets/second_copy/pictures2.webp"
    sheet.save(out, quality=88)
    print("wrote", out, out.stat().st_size // 1024, "KB")
    sheet = Image.new("RGB", CITIES_SIZE, (128, 128, 128))
    for file, (x0, y0, x1, y1) in CITIES.items():
        picture = Image.open(HERE / "pictures" / file).convert("RGB")
        sheet.paste(picture.resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
    out = ROOT / "assets/second_copy/cities.webp"
    sheet.save(out, quality=90, method=6)
    print("wrote", out, out.stat().st_size // 1024, "KB")
    # The canoe's bark on its own sheet, 2048 x 1024 (1.5 x 0.75 m of bark),
    # which the hull's sheets each take a window of (museum.birchbark_canoe,
    # view.js). Until it arrives, a flat mid-grey placeholder: the shader
    # uses the picture as a ratio to its own average, so flat changes nothing.
    src = HERE / "pictures" / BARK
    bark = Image.open(src).convert("RGB").resize((2048, 1024), Image.LANCZOS) if src.exists() else Image.new("RGB", (8, 8), (128, 128, 128))
    out = ROOT / "assets/second_copy/bark.webp"
    bark.save(out, quality=90)
    print("wrote", out, "(placeholder)" if not src.exists() else "")
    # Its average colour, linear, which the shader divides by: written as a
    # module so the game needs no extra request.
    import numpy as np

    def mean_of(picture):
        lin = (np.asarray(picture, np.float64) / 255) ** 2.2
        return [round(float(v), 5) for v in lin.reshape(-1, 3).mean(axis=0)]

    mean = mean_of(bark)
    # The fur, 1024 x 1024, tiling both ways (prompt 14); flat grey until
    # it arrives, which changes nothing, as for the bark.
    src = HERE / "pictures" / FUR
    fur = Image.open(src).convert("RGB").resize((1024, 1024), Image.LANCZOS) if src.exists() else Image.new("RGB", (8, 8), (128, 128, 128))
    out = ROOT / "assets/second_copy/fur.webp"
    fur.save(out, quality=90)
    print("wrote", out, "(placeholder)" if not src.exists() else "")
    fur_mean = mean_of(fur)
    # The stone, 1024 x 1024, tiling both ways.
    stone = Image.open(HERE / "pictures" / STONE).convert("RGB")
    out = ROOT / "assets/second_copy/stone.webp"
    stone.save(out, quality=88)
    print("wrote", out, out.stat().st_size // 1024, "KB")
    stone_mean = mean_of(stone)
    js = ROOT / "assets/js/second_copy/bark.js"
    js.write_text(
        "// Written by art/second_copy/atlas.py: the material pictures' average\n"
        "// linear colours, which view.js divides each picture by.\n"
        "export const BARK_MEAN = [" + ", ".join(map(str, mean)) + "];\n"
        "export const FUR_MEAN = [" + ", ".join(map(str, fur_mean)) + "];\n"
        "export const STONE_MEAN = [" + ", ".join(map(str, stone_mean)) + "];\n"
    )
    print("wrote", js, mean, fur_mean)
    view_out()


if __name__ == "__main__":
    main()
