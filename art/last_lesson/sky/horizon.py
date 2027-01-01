"""Join the two sunrise pictures into the horizon round the schoolyard.

    /opt/escape-tools/bin/python art/last_lesson/sky/horizon.py

MORNING (assets/lesson/morning.jpg) is the sharp picture of half the horizon, with the sun and the farm.
BACK (back.jpg) goes all the way round but holds half the detail, so it is used only for
the other half, behind the school. Nothing is drawn here: the pictures are
resized, set level, matched in colour where they meet and laid side by side.
"""

from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
WIDE, TALL = 4096, 708  # the whole circle, and the band winter.js lays it in
LEFT, LONG = 142, 2040  # where MORNING lies
SUN = 0.2875  # across MORNING
BACK_SUN = 0.2677  # and across BACK
LOWER = 0.84


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, sigma):
    n = int(3 * sigma)
    k = np.exp(-0.5 * (np.arange(-n, n + 1) / sigma) ** 2)
    pad = np.pad(a, ((n, n), (0, 0)), "edge")
    return np.stack([np.convolve(pad[:, c], k / k.sum(), "valid") for c in range(a.shape[1])], 1)


def picture(path, size):
    return np.asarray(Image.open(path).convert("RGB").resize(size, Image.LANCZOS), float)


def profile(a, x, reach, sigma=14):
    """The mean colour of each row near a column, without its twigs."""
    return blur(np.median(a[:, max(0, x - reach) : x + reach], axis=1), sigma)


def level(a, line, want):
    """Shift each column so that its snow line, `line`, lies at `want`, and
    bring the trees above it down to the height of MORNING's."""
    rows = np.arange(TALL)
    out = np.empty_like(a)
    for x in range(a.shape[1]):
        above = rows - want[x]
        at = np.clip(line[x] + np.where(above < 0, above / LOWER, above), 0, TALL - 1)
        low = np.minimum(at.astype(int), TALL - 2)
        f = (at - low)[:, None]
        out[:, x] = a[low, x] * (1 - f) + a[low + 1, x] * f
    return out


def main(morning, back, out):
    front = picture(morning, (LONG, TALL))
    whole = picture(back, (WIDE, TALL))
    # Its own snow line, read off the picture every so often.
    marks = np.array([[0, 479], [512, 478], [768, 476], [1024, 471], [1280, 465], [1536, 462], [2048, 459], [2560, 458], [2944, 456], [3328, 467], [3840, 478], [4095, 479]])
    line = np.interp(np.arange(WIDE), *marks.T)
    # MORNING's falls a little from left to right.
    sun = LEFT + SUN * LONG
    start = int(round(sun - BACK_SUN * WIDE))
    place = (np.arange(WIDE) + start) % WIDE  # where each column will lie
    want = np.interp(place, [0, LEFT, LEFT + LONG, WIDE], [465, 465, 456, 465])
    whole = level(whole, line, want)
    # Its ends don't meet in colour: each gives way by half, first the whole
    # sky and then, close up, whatever is left of the line between them.
    x = np.arange(WIDE)
    for reach, sigma, far in ((60, 14, 1100), (6, 5, 90)):
        a, b = profile(whole, WIDE - reach, reach, sigma), profile(whole, reach, reach, sigma)
        half = np.sqrt((b + 1) / (a + 1))
        whole *= 1 + (half - 1)[:, None] * smooth(1 - (WIDE - x) / far)[None, :, None]
        whole *= 1 + (1 / half - 1)[:, None] * smooth(1 - x / far)[None, :, None]
    sheet = np.roll(whole, start, 1)
    # Bring it round to MORNING's colours where the two meet.
    for edge, at, side in ((LEFT, 60, -1), (LEFT + LONG, LONG - 60, 1)):
        gap = (profile(front, at, 60) + 1) / (profile(sheet, edge - side * 60, 60) + 1)
        if side > 0:
            # The two tree lines differ in height there: take the sky's match
            # on down to the snow, or it glows over the lower of them.
            down = smooth((np.arange(TALL) - 335) / 25) * smooth((475 - np.arange(TALL)) / 20)
            gap += (gap[335] - gap) * down[:, None]
        far = (x - edge) * side % WIDE
        far = np.where(far > WIDE - 400, 0, far)
        sheet *= 1 + (gap - 1)[:, None] * smooth(1 - far / 900)[None, :, None]
        # The softer woods stand in the haze of the sharper ones beside them.
        haze = profile(front, at, 60)[330 if side > 0 else 380]
        rows = smooth((np.arange(TALL) - (300 if side > 0 else 190)) / 40) * smooth((452 - np.arange(TALL)) / 14)
        mist = (0.52 if side > 0 else 0.34) * rows[:, None] * smooth(1 - far / 1000)[None, :]
        # Only what is darker than the haze: the trees, not the sky.
        mist = mist * smooth((haze.mean() + 12 - sheet.mean(2)) / 45)
        sheet += (haze - sheet) * mist[..., None]
    y = np.arange(TALL)[:, None]
    into = 40 + 260 * smooth((265 - y) / 60)
    along = np.arange(LONG)[None, :]
    veil = (smooth(along / into) * smooth((LONG - 1 - along) / (into + 60)))[..., None]
    part = slice(LEFT, LEFT + LONG)
    sheet[:, part] = sheet[:, part] * (1 - veil) + front * veil
    Image.fromarray(np.clip(sheet + 0.5, 0, 255).astype("uint8")).save(out, quality=90, subsampling=0, optimize=True, progressive=True)
    print(out, Path(out).stat().st_size)


if __name__ == "__main__":
    main(ROOT / "assets/lesson/morning.jpg", Path(__file__).with_name("back.jpg"), ROOT / "assets/lesson/horizon.jpg")
