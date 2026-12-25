"""Fit the photographed surfaces of the school to the game.

These are scans of real wood, stone, brick and snow, all public domain (CC0):
see README.md for where each one comes from. Nothing is painted here. Each
photo is turned so its grain runs across, made smaller, and compressed; its
relief is laid level, and shares a second picture with its gloss (normal x,
normal y, roughness). Of
the snow only a square with no dents or cracks is kept: they would come round
again on every ledge.

    python3 surfaces.py <folder of downloaded scans>
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[3] / "assets/lesson/school"
# name: (files, turn so the grain runs across, pixels for colour, for relief,
# and the part of the scan to keep, from left, top, right and bottom)
SCANS = {
    "paint": ("green_rough_planks", False, 2048, 1536),
    "wood": ("wood_planks_grey", True, 1024, 1024),
    "stone": ("stone_wall_04", False, 1024, 768),
    "brick": ("red_brick", False, 1024, 768),
    "bead": ("white_planks_clean", False, 768, 768),
    "snow": ("snow_02", False, 0, 768, (318, 484, 1086, 1252)),
}


def fit(scans):
    for name, (stem, turn, big, small, *part) in SCANS.items():
        read = lambda kind: Image.open(scans / f"{stem}_{kind}.jpg")
        colour = read("Diffuse").convert("RGB")
        relief = np.asarray(read("nor_gl").convert("RGB"))
        gloss = np.asarray(read("Rough").convert("L"))
        if turn:
            colour = colour.transpose(Image.Transpose.ROTATE_90)
            relief, gloss = np.rot90(relief), np.rot90(gloss)
            relief = np.stack([255 - relief[..., 1], relief[..., 0], relief[..., 2]], -1)
        if big:
            colour.resize((big, big), Image.Resampling.LANCZOS).save(OUT / f"{name}.webp", quality=80, method=6)
        both = np.dstack([relief[..., 0], relief[..., 1], gloss])
        if part:
            left, top, right, bottom = part[0]
            both = both[top:bottom, left:right]
        # Two of the scans lie at a tilt of 8 degrees, and every board cut
        # from them would face a little away from where it is nailed.
        level = both[..., :2] + 127.5 - both[..., :2].mean((0, 1))
        both = Image.fromarray(np.dstack([level.round().clip(0, 255).astype(np.uint8), both[..., 2]]))
        both.resize((small, small), Image.Resampling.LANCZOS).save(OUT / f"{name}-relief.jpg", quality=82, subsampling=0, optimize=True)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    fit(Path(sys.argv[1]))
