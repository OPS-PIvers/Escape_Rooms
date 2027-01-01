"""Turn the cut-out evergreens into the sheet that the game loads.

    /opt/escape-tools/bin/python art/last_lesson/sky/trees.py

The picture has a pale haze left under its thin edges. Seen from afar, where
several pixels run together, it would show as a white rim, so each tree's own
colours are spread under its edges instead. What shows is left as it is.
"""

from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[2] / "assets/lesson/spruce_2.webp"


def blur(a, sigma):
    n = int(3 * sigma)
    k = np.exp(-0.5 * (np.arange(-n, n + 1) / sigma) ** 2)
    k /= k.sum()
    for axis in (0, 1):
        a = np.apply_along_axis(np.convolve, axis, a, k, "same")
    return a


picture = np.asarray(Image.open(HERE / "evergreens.png").convert("RGBA")).astype(float)
alpha, colour = picture[..., 3], picture[..., :3]
solid = (alpha > 250).astype(float)
under, left = np.full_like(colour, 66.0), np.ones(alpha.shape, bool)
for sigma in (1, 2.5, 6, 16, 40):
    weight = blur(solid, sigma)
    near = np.stack([blur(colour[..., i] * solid, sigma) for i in range(3)], -1) / np.maximum(weight, 1e-9)[..., None]
    found = left & (weight > 0.08)
    under[found] = near[found]
    left &= ~found
own = np.clip((alpha - 150) / 100, 0, 1)[..., None]
sheet = np.dstack([colour * own + under * (1 - own), alpha])
Image.fromarray(np.clip(sheet + 0.5, 0, 255).astype("uint8"), "RGBA").save(OUT, quality=90, method=6, exact=True)
print(OUT, OUT.stat().st_size)
