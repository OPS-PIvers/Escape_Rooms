"""Printed art for The Ghost Print Job (the media center), drawn from scratch.

    python3 art/media_center/paint.py

Writes art/media_center/materials.png (the room's art atlas, with the kit's
walnut swatch kept in its quadrant so `timber()` still works) and, in
assets/media/, materials.webp and the dusk view out of the west windows
(west.webp). Every picture here is drawn by this script: no photographs.
"""

import random
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

from layout import POSTERS, RANGES, SIGNS, UV, print_uv, range_uv, sign_uv

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
LIB = "/usr/share/fonts/truetype/liberation/Liberation"
SIZE = 4096
# Every picture is drawn at K times the size its coordinates are written in
# (see Pen), so the atlas holds twice the detail without rewriting each one.
K = SIZE // 2048


def font(style, size):
    return ImageFont.truetype(f"{LIB}{style}.ttf", round(size * K))


def canvas(w, h, colour):
    return Image.new("RGB", (round(w * K), round(h * K)), colour)


class Pen:
    """ImageDraw in the pictures' own coordinates, drawn K times larger."""

    def __init__(self, img):
        self.d = ImageDraw.Draw(img)

    @staticmethod
    def _xy(xy):
        return [tuple(v * K for v in p) if isinstance(p, tuple) else p * K for p in xy]

    def _kw(self, kw, stroke=False):
        if stroke or "outline" in kw:
            kw.setdefault("width", 1)
        if "width" in kw:
            kw["width"] = max(1, round(kw["width"] * K))
        return kw

    def rectangle(self, xy, **kw):
        self.d.rectangle(self._xy(xy), **self._kw(kw))

    def ellipse(self, xy, **kw):
        self.d.ellipse(self._xy(xy), **self._kw(kw))

    def line(self, xy, **kw):
        self.d.line(self._xy(xy), **self._kw(kw, True))

    def polygon(self, xy, **kw):
        self.d.polygon(self._xy(xy), **self._kw(kw))

    def text(self, xy, text, **kw):
        self.d.text((xy[0] * K, xy[1] * K), text, **kw)

    def textlength(self, text, **kw):
        return self.d.textlength(text, **kw) / K


def noise(w, h, cell, seed, blur=0):
    """Smooth value noise in 0..1 at roughly `cell` pixels per feature."""
    rng = np.random.default_rng(seed)
    n = rng.random((h // cell + 2, w // cell + 2)).astype(np.float32)
    img = Image.fromarray((n * 255).astype(np.uint8)).resize((w + cell, h + cell), Image.BICUBIC).crop((0, 0, w, h))
    if blur:
        img = img.filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(img).astype(np.float32) / 255


def grain(img, amount, seed=1):
    rng = np.random.default_rng(seed)
    a = np.asarray(img).astype(np.float32)
    a *= 1 + amount * rng.normal(0, 1, a.shape[:2])[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def carpet(n=512):
    """One metre of the carpet tile: a slate grey-blue cut pile in fine tufted rows,
    with long straight seams of pale yarn that cross the tiles at angles and
    split the floor into big facets, each tufted in a slightly different
    direction and shade."""
    rng = np.random.default_rng(7)
    N = n * K
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / K
    out = np.zeros((N, N), np.float32)
    # Facets: the tile is cut by three seams into regions.
    seams = [((0, 0.18), (1, 0.62)), ((0.34, 0), (0.78, 1)), ((0, 0.86), (0.55, 1))]
    region = np.zeros((N, N), np.int32)
    for k, ((ax, ay), (bx, by)) in enumerate(seams):
        side = (bx - ax) * (y / n - ay) - (by - ay) * (x / n - ax)
        region += (side > 0).astype(np.int32) << k
    angles = {r: rng.uniform(-0.5, 0.5) + (pi / 2 if r % 3 == 0 else 0) for r in range(8)}
    shade = {r: rng.uniform(0.8, 1.15) for r in range(8)}
    streak = rng.random((n * 2,)).astype(np.float32)
    for r in range(8):
        mask = region == r
        if not mask.any():
            continue
        a = angles[r]
        u = (x * cos(a) + y * sin(a)) * 0.9
        idx = (u.astype(np.int32) % (n * 2))
        rows = streak[idx]
        # Tufted rows: the light catches every third tuft line.
        rows = 0.55 + 0.45 * rows + 0.12 * np.sin(u * 2.1)
        out[mask] = (rows * shade[r])[mask]
    fuzz = noise(N, N, 3, 11) * 0.35 + noise(N, N, 40 * K, 12) * 0.25
    out = out * (0.75 + fuzz)
    base = np.array([70, 73, 83], np.float32)
    hi = np.array([99, 102, 113], np.float32)
    t = np.clip((out - 0.55) / 0.9, 0, 1)[..., None]
    rgb = base * (1 - t) + hi * t
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    d = Pen(img)
    # The pale seam yarn, a little broken.
    for (ax, ay), (bx, by) in seams:
        steps = 60
        for i in range(steps):
            if rng.random() < 0.12:
                continue
            p = (ax + (bx - ax) * i / steps) * n, (ay + (by - ay) * i / steps) * n
            q = (ax + (bx - ax) * (i + 1) / steps) * n, (ay + (by - ay) * (i + 1) / steps) * n
            d.line([p, q], fill=(92, 98, 116), width=2)
    return grain(img.filter(ImageFilter.GaussianBlur(0.5)), 0.08, 3)


def ceiling(n=512):
    """Two by two acoustic tiles (1.22 m) in their white T-bar grid."""
    N = n * K
    base = 222 + 18 * (noise(N, N, 2, 21) - 0.5)
    fiss = noise(N, N, 3 * K, 22)
    base -= 40 * np.clip((0.22 - fiss) / 0.22, 0, 1)  # pinholes and fissures
    base -= 10 * noise(N, N, 120 * K, 23)
    rgb = np.stack([base, base - 2, base - 6], -1)
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    d = Pen(img)
    half = n // 2
    for k in (0, half):
        # Tegular shadow line inside the grid, then the bar itself.
        d.rectangle([k - 7, 0, k + 7, n], fill=(196, 194, 190))
        d.rectangle([0, k - 7, n, k + 7], fill=(196, 194, 190))
        d.rectangle([k - 4, 0, k + 4, n], fill=(238, 237, 234))
        d.rectangle([0, k - 4, n, k + 4], fill=(238, 237, 234))
    for k in (n - 1,):
        d.rectangle([k - 4, 0, k + 4, n], fill=(238, 237, 234))
        d.rectangle([0, k - 4, n, k + 4], fill=(238, 237, 234))
    return img


def wall_tile(n=512, count=6):
    """Glazed 8-inch white block tile with pale grout, 1.22 m square."""
    img = canvas(n, n, (196, 196, 191))
    d = Pen(img)
    s = n / count
    rng = random.Random(5)
    for i in range(count):
        for j in range(count):
            v = 236 + rng.randint(-5, 4)
            x0, y0 = i * s + 2, j * s + 2
            d.rectangle([x0, y0, x0 + s - 4, y0 + s - 4], fill=(v, v, v - 3))
            # A soft glaze highlight in the upper left of every tile.
            d.rectangle([x0 + 3, y0 + 3, x0 + s - 12, y0 + 9], fill=(v + 8, v + 8, v + 6))
    return grain(img.filter(ImageFilter.GaussianBlur(0.8)), 0.015, 6)


def vinyl(n=512):
    """Pale grey luxury vinyl planks, 1.22 m swatch, plank ends staggered."""
    img = canvas(n, n, (180, 180, 178))
    d = Pen(img)
    rng = random.Random(9)
    rows = 6
    h = n / rows
    streak = noise(n * K, n * K, 4 * K, 31)
    for r in range(rows):
        x = -rng.randint(0, n // 2)
        while x < n:
            w = rng.randint(n // 2, n)
            v = rng.randint(170, 196)
            d.rectangle([x + 1, r * h + 1, x + w - 1, (r + 1) * h - 1], fill=(v, v, v - 2))
            d.line([(x, r * h), (x, (r + 1) * h)], fill=(140, 140, 138), width=2)
            x += w
        d.line([(0, r * h), (n, r * h)], fill=(140, 140, 138), width=2)
    a = np.asarray(img).astype(np.float32)
    a *= 0.94 + 0.12 * streak[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


# The jacket colours, matching shared.py::JACKETS column for column.
JACKETS = (
    "7e2228", "1f3a66", "2c5536", "c39a3a", "ddd6c4", "1c1c20",
    "5a3552", "b5532c", "37718f", "8a7a5c", "4d3626", "5d6670",
)


def spines(w=1024, h=512):
    """Printed library spines for the modelled books (furniture.py::book):
    24 columns in two rows, each cell one 4.5 cm spine. Columns 2j and 2j+1
    are jacket colour j; the four designs of a colour (two columns, two
    rows) differ in title layout. Every spine gets a white call-number
    label near its foot. Designs keep to the middle so thinner books,
    which crop the cell about its centre, still show them."""
    img = canvas(w, h, (0, 0, 0))
    d = Pen(img)
    rng = random.Random(40)
    cols = 24
    for row in range(2):
        y0, y1 = row * h // 2, (row + 1) * h // 2
        for col in range(cols):
            x0, x1 = round(col * w / cols), round((col + 1) * w / cols)
            c = tuple(int(JACKETS[col // 2][i : i + 2], 16) for i in (0, 2, 4))
            design = (col % 2) + 2 * row
            dark = sum(c) < 400
            ink = (246, 244, 236) if dark else (26, 26, 28)
            accent = rng.choice([(214, 178, 92), (232, 228, 216), (180, 40, 40), (30, 30, 34)])
            if accent == c or (not dark and accent == (232, 228, 216)):
                accent = (30, 30, 34) if not dark else (214, 178, 92)
            d.rectangle([x0, y0, x1, y1], fill=c)
            cx = (x0 + x1) / 2
            mw = (x1 - x0) * 0.34  # half-width of the printed area
            H = y1 - y0

            def lines(top, n, gap, width=2, colour=ink, short=False):
                for k in range(n):
                    half = mw * (rng.uniform(0.45, 0.9) if short else rng.uniform(0.7, 1.0))
                    yy = top + k * gap
                    d.line([(cx - half, yy), (cx + half, yy)], fill=colour, width=width)

            if design == 0:
                # Title stacked high, author lower.
                lines(y0 + H * 0.1, 4, 7, 3)
                lines(y0 + H * 0.52, 2, 6, 2, short=True)
            elif design == 1:
                # A band across the top with the title in it.
                d.rectangle([x0, y0 + H * 0.12, x1, y0 + H * 0.36], fill=accent)
                tint = (246, 244, 236) if sum(accent) < 400 else (26, 26, 28)
                lines(y0 + H * 0.16, 4, 7, 3, tint)
                lines(y0 + H * 0.5, 2, 6, 2, short=True)
            elif design == 2:
                # Thin rules top and bottom, the title between.
                for yy in (y0 + H * 0.06, y0 + H * 0.09, y0 + H * 0.66):
                    d.line([(x0, yy), (x1, yy)], fill=accent, width=2)
                lines(y0 + H * 0.18, 5, 8, 3)
                lines(y0 + H * 0.56, 1, 6, 2, short=True)
            else:
                # A big title block in a pale panel.
                d.rectangle([cx - mw - 3, y0 + H * 0.14, cx + mw + 3, y0 + H * 0.5], fill=accent)
                tint = (246, 244, 236) if sum(accent) < 400 else (26, 26, 28)
                lines(y0 + H * 0.19, 6, 8, 3, tint)
            # Publisher's mark.
            d.rectangle([cx - 4, y0 + H * 0.7, cx + 4, y0 + H * 0.7 + 7], fill=ink)
            # The call number label, and sometimes a genre sticker above.
            d.rectangle([cx - mw - 4, y1 - H * 0.17, cx + mw + 4, y1 - H * 0.06], fill=(246, 244, 236))
            for k in range(3):
                yy = y1 - H * 0.155 + k * 6
                d.line([(cx - mw, yy), (cx + mw * rng.uniform(0.3, 0.9), yy)], fill=(40, 40, 40), width=2)
            if rng.random() < 0.3:
                r = 6
                sy = y1 - H * 0.23
                d.ellipse([cx - r, sy - r, cx + r, sy + r], fill=rng.choice([(230, 60, 60), (60, 160, 240), (250, 205, 40), (90, 190, 90)]))
            # Rounded spine: darker at the edges.
            for k, f in enumerate((0.6, 0.78, 0.9)):
                shade = tuple(int(v * f) for v in c)
                d.line([(x0 + k, y0), (x0 + k, y1)], fill=shade, width=1)
                d.line([(x1 - 1 - k, y0), (x1 - 1 - k, y1)], fill=shade, width=1)
    return grain(img, 0.035, 41)


def poster(key, w=341, h=512):
    """Framed 'read' posters for five invented novels. Each is a cover on a
    white mat, the way the photos show them, with the title in big type."""
    img = canvas(w, h, (244, 243, 238))
    d = Pen(img)
    m = 34
    cw, ch = w - 2 * m, h - 2 * m - 40
    cover = canvas(cw, ch, (0, 0, 0))
    c = Pen(cover)
    title_font = font("Serif-Bold", 38)
    by_font = font("Sans-Regular", 15)
    rng = random.Random(key)

    def title(lines, colour, y, size=38, face="Serif-Bold"):
        f = font(face, size)
        for i, line in enumerate(lines):
            tw = c.textlength(line, font=f)
            c.text(((cw - tw) / 2, y + i * (size + 4)), line, font=f, fill=colour)

    if key == "lighthouse":
        # Night sea, a lighthouse with its beam.
        for yy in range(ch):
            t = yy / ch
            c.line([(0, yy), (cw, yy)], fill=(int(20 + 30 * t), int(36 + 40 * t), int(70 + 30 * t)))
        c.polygon([(cw * 0.55, ch * 0.42), (cw, ch * 0.30), (cw, ch * 0.48)], fill=(250, 232, 160))
        c.rectangle([cw * 0.5, ch * 0.42, cw * 0.6, ch * 0.78], fill=(236, 230, 220))
        for k in range(3):
            c.rectangle([cw * 0.5, ch * (0.5 + k * 0.1), cw * 0.6, ch * (0.53 + k * 0.1)], fill=(180, 40, 40))
        c.polygon([(0, ch * 0.8), (cw * 0.7, ch * 0.76), (cw, ch * 0.82), (cw, ch), (0, ch)], fill=(18, 22, 30))
        title(["THE", "LIGHTHOUSE", "AT GULL POINT"], (250, 240, 210), 24, 30)
        c.text((20, ch - 30), "M. E. HOLLOWAY", font=by_font, fill=(220, 220, 220))
    elif key == "winter":
        c.rectangle([0, 0, cw, ch], fill=(214, 226, 234))
        for i in range(18):
            x = rng.uniform(0, cw)
            hh = rng.uniform(ch * 0.15, ch * 0.45)
            c.line([(x, ch * 0.72), (x, ch * 0.72 - hh)], fill=(40, 44, 50), width=3)
            for k in range(4):
                yy = ch * 0.72 - hh * (0.3 + 0.17 * k)
                c.line([(x, yy), (x + rng.uniform(-24, 24), yy - rng.uniform(8, 22))], fill=(40, 44, 50), width=2)
        c.rectangle([0, ch * 0.72, cw, ch], fill=(246, 248, 250))
        title(["WINTER", "COUNT"], (30, 40, 60), ch * 0.08, 46)
        c.text((20, ch - 30), "JOSEPH RED CLOUD", font=by_font, fill=(60, 70, 90))
    elif key == "moons":
        c.rectangle([0, 0, cw, ch], fill=(36, 30, 64))
        for i in range(5):
            r = 26 + i * 6
            cx, cy = cw * (0.2 + i * 0.15), ch * (0.42 + 0.06 * sin(i))
            c.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(240, 220, 150))
            c.ellipse([cx - r + i * 9 - 10, cy - r, cx + r + i * 9 - 10, cy + r], fill=(36, 30, 64))
        title(["PAPER", "MOONS"], (240, 220, 150), ch * 0.68, 44, "Sans-Bold")
        c.text((20, ch - 30), "ADA LINDQVIST", font=by_font, fill=(200, 190, 220))
    elif key == "field":
        c.rectangle([0, 0, cw, ch * 0.45], fill=(238, 200, 120))
        for k in range(14):
            yy = min(ch - 1, ch * 0.45 + k * k * 1.7)
            c.rectangle([0, yy, cw, ch], fill=(int(160 - k * 6), int(130 - k * 4), int(50 - k * 2)))
        c.ellipse([cw * 0.62, ch * 0.18, cw * 0.82, ch * 0.18 + cw * 0.2], fill=(250, 240, 210))
        title(["THE LONG", "FIELD"], (60, 40, 20), ch * 0.05, 40)
        c.text((20, ch - 30), "TERESA OYELARAN", font=by_font, fill=(250, 240, 220))
    elif key == "signal":
        c.rectangle([0, 0, cw, ch], fill=(18, 18, 20))
        for k in range(40):
            a = rng.uniform(-pi * 0.9, -pi * 0.1)
            r = rng.uniform(20, ch * 0.5)
            x, y = cw / 2 + r * cos(a), ch * 0.75 + r * sin(a)
            c.ellipse([x - 2, y - 2, x + 2, y + 2], fill=(250, rng.randint(120, 200), 40))
        c.polygon([(cw * 0.5, ch * 0.45), (cw * 0.62, ch * 0.78), (cw * 0.38, ch * 0.78)], fill=(240, 120, 30))
        c.polygon([(cw * 0.5, ch * 0.56), (cw * 0.56, ch * 0.78), (cw * 0.44, ch * 0.78)], fill=(250, 220, 90))
        title(["SIGNAL", "FIRE"], (250, 250, 250), ch * 0.08, 48, "Sans-Bold")
        c.text((20, ch - 30), "DANIEL OKAFOR", font=by_font, fill=(200, 200, 200))
    img.paste(cover, (m * K, m * K))
    # The library's line under each cover.
    lf = font("Sans-Bold", 17)
    line = "READ"
    d.text(((w - d.textlength(line, font=lf)) / 2, h - m - 26), line, font=lf, fill=(40, 40, 40))
    del title_font
    return grain(img, 0.02, hash(key) % 1000)


def _sky(d, pw, top, bottom, h):
    for yy in range(int(h)):
        t = yy / max(h - 1, 1)
        d.line([(0, yy), (pw, yy)], fill=tuple(int(top[k] * (1 - t) + bottom[k] * t) for k in range(3)))


def _tree(d, rng, x, base, size, leaf):
    d.line([(x, base), (x, base - size * 0.5)], fill=(70, 52, 38), width=max(2, size * 0.08))
    for _ in range(14):
        ox, oy = rng.gauss(0, size * 0.28), rng.gauss(-size * 0.7, size * 0.22)
        r = size * rng.uniform(0.14, 0.24)
        shade = rng.uniform(0.7, 1.15)
        d.ellipse([x + ox - r, base + oy - r, x + ox + r, base + oy + r], fill=tuple(min(255, int(v * shade)) for v in leaf))


def prints(w=341, h=512):
    """Six photographs for the circulation desk's photo wall, the kind a
    school prints: the football field under lights, the spring musical's
    stage, the robotics club's robot, the school in autumn, a lake on the
    biology trip, the art show wall. No people."""
    img = canvas(w, h, (250, 250, 250))
    rng = random.Random(77)
    for i in range(6):
        u0, v0, u1, v1 = print_uv(i)
        cu0, cv0, cu1, cv1 = UV["prints"]
        x0 = round((u0 - cu0) / (cu1 - cu0) * w) + 5
        x1 = round((u1 - cu0) / (cu1 - cu0) * w) - 5
        y0 = round((cv1 - v1) / (cv1 - cv0) * h) + 5
        y1 = round((cv1 - v0) / (cv1 - cv0) * h) - 5
        pw, ph = x1 - x0, y1 - y0
        p = canvas(pw, ph, (0, 0, 0))
        d = Pen(p)
        hz = ph * 0.45
        if i == 0:  # The field at night under the lights.
            _sky(d, pw, (14, 20, 44), (40, 52, 90), hz)
            d.rectangle([0, hz, pw, ph], fill=(46, 120, 58))
            for k in range(6):
                yy = hz + (ph - hz) * (k + 1) / 7
                d.line([(0, yy), (pw, yy)], fill=(230, 235, 230), width=1)
            for x in (pw * 0.12, pw * 0.88):
                d.line([(x, hz + 4), (x, ph * 0.08)], fill=(150, 150, 150), width=2)
                d.rectangle([x - 9, ph * 0.05, x + 9, ph * 0.11], fill=(255, 250, 220))
            d.rectangle([pw * 0.3, hz - ph * 0.12, pw * 0.7, hz], fill=(60, 64, 72))
            d.rectangle([pw * 0.33, hz - ph * 0.1, pw * 0.67, hz - ph * 0.05], fill=(240, 60, 40))
        elif i == 1:  # The musical's stage: red curtains, warm light, set.
            d.rectangle([0, 0, pw, ph], fill=(24, 16, 18))
            d.polygon([(pw * 0.2, ph * 0.15), (pw * 0.8, ph * 0.15), (pw * 0.95, ph * 0.8), (pw * 0.05, ph * 0.8)], fill=(150, 110, 70))
            d.rectangle([pw * 0.3, ph * 0.3, pw * 0.7, ph * 0.62], fill=(90, 130, 170))
            d.rectangle([pw * 0.42, ph * 0.42, pw * 0.58, ph * 0.62], fill=(200, 170, 110))
            for k in range(6):
                d.rectangle([k * pw * 0.035, 0, (k + 0.8) * pw * 0.035, ph], fill=(150 - k * 8, 20, 28))
                d.rectangle([pw - (k + 0.8) * pw * 0.035, 0, pw - k * pw * 0.035, ph], fill=(150 - k * 8, 20, 28))
            d.rectangle([0, 0, pw, ph * 0.1], fill=(130, 18, 26))
            d.rectangle([0, ph * 0.8, pw, ph], fill=(30, 24, 22))
        elif i == 2:  # The robot on the competition field.
            d.rectangle([0, 0, pw, ph], fill=(70, 72, 80))
            d.polygon([(0, ph * 0.55), (pw, ph * 0.5), (pw, ph), (0, ph)], fill=(120, 122, 126))
            d.line([(0, ph * 0.78), (pw, ph * 0.74)], fill=(220, 200, 40), width=3)
            d.rectangle([pw * 0.3, ph * 0.42, pw * 0.7, ph * 0.7], fill=(40, 44, 52))
            d.rectangle([pw * 0.34, ph * 0.3, pw * 0.44, ph * 0.44], fill=(200, 200, 205))
            d.line([(pw * 0.55, ph * 0.44), (pw * 0.72, ph * 0.22)], fill=(200, 200, 205), width=4)
            d.rectangle([pw * 0.36, ph * 0.5, pw * 0.64, ph * 0.56], fill=(30, 80, 190))
            for x in (pw * 0.34, pw * 0.66):
                d.ellipse([x - 10, ph * 0.64, x + 10, ph * 0.76], fill=(20, 20, 22))
        elif i == 3:  # The school in autumn.
            _sky(d, pw, (120, 170, 220), (200, 220, 235), hz)
            d.rectangle([0, hz, pw, ph], fill=(90, 130, 60))
            d.rectangle([pw * 0.1, hz - ph * 0.2, pw * 0.9, hz + ph * 0.05], fill=(176, 120, 96))
            for k in range(7):
                xx = pw * (0.14 + k * 0.105)
                d.rectangle([xx, hz - ph * 0.15, xx + pw * 0.06, hz - ph * 0.06], fill=(60, 80, 100))
            for x in (pw * 0.05, pw * 0.92):
                _tree(d, rng, x, hz + ph * 0.1, ph * 0.4, (210, 110, 30))
        elif i == 4:  # A lake on the biology trip.
            _sky(d, pw, (110, 160, 215), (210, 225, 235), hz)
            d.polygon([(0, hz), (pw * 0.3, hz - ph * 0.12), (pw * 0.6, hz - ph * 0.05), (pw, hz - ph * 0.15), (pw, hz), (0, hz)], fill=(70, 100, 70))
            d.rectangle([0, hz, pw, ph], fill=(60, 100, 140))
            for k in range(9):
                yy = hz + (ph - hz) * rng.random()
                d.line([(rng.uniform(0, pw), yy), (rng.uniform(0, pw), yy)], fill=(140, 175, 205), width=1)
            for x in (pw * 0.1, pw * 0.25):
                _tree(d, rng, x, hz, ph * 0.3, (40, 90, 45))
        else:  # The art show: framed work on a grey wall.
            d.rectangle([0, 0, pw, ph], fill=(200, 200, 196))
            d.rectangle([0, ph * 0.8, pw, ph], fill=(110, 96, 80))
            for k, (fx, fy, fw, fh) in enumerate(((0.08, 0.15, 0.36, 0.4), (0.54, 0.1, 0.38, 0.3), (0.56, 0.48, 0.3, 0.26))):
                d.rectangle([pw * fx - 3, ph * fy - 3, pw * (fx + fw) + 3, ph * (fy + fh) + 3], fill=(30, 30, 30))
                d.rectangle([pw * fx, ph * fy, pw * (fx + fw), ph * (fy + fh)], fill=[(230, 180, 60), (70, 120, 190), (200, 70, 80)][k])
                d.ellipse([pw * (fx + fw * 0.3), ph * (fy + fh * 0.3), pw * (fx + fw * 0.7), ph * (fy + fh * 0.7)], fill=[(40, 90, 160), (240, 220, 120), (250, 240, 230)][k])
        p = p.filter(ImageFilter.GaussianBlur(0.5 * K))
        img.paste(p, (x0 * K, y0 * K))
    return grain(img, 0.03, 78)


def whiteboard(w=512, h=256):
    img = canvas(w, h, (238, 240, 240))
    d = Pen(img)
    hand = font("Sans-Regular", 22)
    d.text((24, 18), "BOOK CLUB — FRI 12/18", font=font("Sans-Bold", 24), fill=(30, 60, 140))
    d.text((24, 60), "* finish ch. 9–14", font=hand, fill=(40, 40, 40))
    d.text((24, 92), "* snacks: Maya / Theo", font=hand, fill=(40, 40, 40))
    d.text((24, 124), "* vote on Jan. book!!", font=hand, fill=(160, 30, 30))
    d.ellipse([340, 110, 470, 220], outline=(30, 120, 60), width=4)
    d.text((360, 150), "Q&A?", font=font("Sans-Bold", 26), fill=(30, 120, 60))
    a = np.asarray(img).astype(np.float32)
    a -= 10 * noise(w * K, h * K, 60 * K, 91)[..., None]  # ghosting of old marker
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def bulletin(w=256, h=256):
    """A cork board of flyers."""
    img = canvas(w, h, (170, 130, 86))
    a = np.asarray(img).astype(np.float32) * (0.85 + 0.3 * noise(w * K, h * K, 3 * K, 51)[..., None])
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    d = Pen(img)
    rng = random.Random(52)
    for k in range(7):
        x, y = rng.randint(4, 170), rng.randint(4, 170)
        col = rng.choice([(250, 250, 240), (250, 230, 120), (180, 220, 250), (250, 190, 200)])
        d.rectangle([x, y, x + rng.randint(50, 80), y + rng.randint(60, 84)], fill=col)
        for j in range(4):
            d.line([(x + 6, y + 12 + j * 10), (x + 40, y + 12 + j * 10)], fill=(60, 60, 60), width=2)
        d.ellipse([x + 20, y - 3, x + 27, y + 4], fill=(200, 30, 30))
    return img


def screen(w=256, h=256):
    """The circulation computer's monitor at rest: a dark login screen."""
    img = canvas(w, h, (16, 34, 60))
    d = Pen(img)
    d.rectangle([60, 96, 196, 120], fill=(230, 236, 244))
    d.rectangle([60, 132, 196, 156], fill=(230, 236, 244))
    d.text((70, 60), "Library sign-in", font=font("Sans-Bold", 16), fill=(220, 230, 250))
    return img


def signs(w=512, h=256):
    img = canvas(w, h, (250, 250, 248))
    d = Pen(img)
    for i, s in enumerate(SIGNS):
        y0 = i * h / len(SIGNS)
        f = font("Sans-Bold", 30 if len(s) < 16 else 22)
        d.rectangle([0, y0, w, y0 + h / len(SIGNS)], fill=(40, 46, 56) if i < 2 else (250, 250, 248))
        col = (250, 250, 250) if i < 2 else (30, 30, 30)
        tw = d.textlength(s, font=f)
        d.text(((w - tw) / 2, y0 + 16), s, font=f, fill=col)
    return img


def ranges(w=512, h=256):
    """Range-end label cards for the compact shelving."""
    img = canvas(w, h, (236, 236, 232))
    d = Pen(img)
    big = font("Sans-Bold", 30)
    small = font("Sans-Regular", 13)
    cw, ch = w / 3, h / 2
    for i, (span, words) in enumerate(RANGES):
        x0, y0 = (i % 3) * cw, (i // 3) * ch
        d.rectangle([x0 + 3, y0 + 3, x0 + cw - 4, y0 + ch - 4], fill=(252, 252, 250), outline=(30, 30, 30), width=3)
        d.text((x0 + (cw - d.textlength(span, font=big)) / 2, y0 + 30), span, font=big, fill=(20, 20, 20))
        d.text((x0 + (cw - d.textlength(words, font=small)) / 2, y0 + 80), words, font=small, fill=(60, 60, 60))
    return img


def west_view(w=2400, h=760):
    """A bright December morning over the fields west of the school: a pale
    winter sky, snow, a marsh of brown reeds and bare trees."""
    rng = random.Random(3)
    sky = np.zeros((h, w, 3), np.float32)
    t = np.linspace(0, 1, h)[:, None]
    top = np.array([118, 158, 206], np.float32)
    mid = np.array([178, 202, 226], np.float32)
    low = np.array([226, 230, 234], np.float32)
    horizon = 0.62
    a = np.clip(t / horizon, 0, 1)
    col = np.where(a < 0.7, top + (mid - top) * (a / 0.7), mid + (low - mid) * ((a - 0.7) / 0.3))
    sky[:] = col[:, None, :] if col.ndim == 2 else col
    sky = sky.reshape(h, 1, 3).repeat(w, 1) if sky.shape[1] == 1 else sky
    img = Image.fromarray(np.clip(sky, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    hy = int(h * horizon)
    # Distant tree line.
    x = 0
    while x < w:
        tw = rng.randint(10, 40)
        th = rng.randint(14, 60)
        d.ellipse([x, hy - th, x + tw * 2, hy + 10], fill=(118, 104, 98))
        x += tw
    # Snow field with blue shadows.
    for yy in range(hy, h):
        k = (yy - hy) / (h - hy)
        v = (214 + 30 * k, 220 + 28 * k, 232 + 18 * k)
        d.line([(0, yy), (w, yy)], fill=tuple(int(c) for c in v))
    # Brown reeds poking through the snow along the marsh.
    for i in range(900):
        rx = rng.uniform(0, w)
        ry = hy + rng.uniform(4, 70)
        d.line([(rx, ry), (rx + rng.uniform(-3, 3), ry - rng.uniform(6, 22))], fill=(150, 120, 80), width=1)
    img = img.filter(ImageFilter.GaussianBlur(0.8))
    d = ImageDraw.Draw(img)

    def tree(x, y, length, angle, width, depth):
        if depth == 0 or length < 3:
            return
        x2, y2 = x + length * cos(angle), y - length * sin(angle)
        d.line([(x, y), (x2, y2)], fill=(64, 58, 58), width=max(1, int(width)))
        n = rng.randint(2, 4)
        for k in range(n):
            # Branches climb, as on a bare maple or oak, rather than spreading
            # flat.
            spread = (k - (n - 1) / 2) * 0.42 + rng.uniform(-0.2, 0.2)
            a = min(pi - 0.6, max(0.6, angle + spread + 0.25 * (pi / 2 - angle)))
            tree(x2, y2, length * rng.uniform(0.66, 0.8), a, width * 0.62, depth - 1)

    # Spruces in the windbreak behind the field, dark against the snow.
    for i in range(26):
        sx = rng.uniform(0, w)
        sh = rng.uniform(40, 95)
        base = hy + rng.uniform(2, 12)
        for k in range(6):
            yk = base - sh * k / 6
            wk = sh * 0.32 * (1 - k / 6) + 3
            d.polygon([(sx - wk, yk), (sx + wk, yk), (sx, yk - sh / 4)], fill=(38, 54, 46))
    def leader(x, y, height, width):
        # A trunk that keeps going up, branches leaving it all the way.
        n = 7
        for i in range(n):
            seg = height / n * rng.uniform(0.85, 1.15)
            x2, y2 = x + rng.uniform(-4, 4), y - seg
            wd = width * (1 - i / (n + 2))
            d.line([(x, y), (x2, y2)], fill=(64, 58, 58), width=max(1, int(wd)))
            if i >= 2:
                for side in (-1, 1):
                    if rng.random() < 0.8:
                        tree(x2, y2, height * 0.3 * (1.1 - i / n), pi / 2 + side * rng.uniform(0.45, 0.9), wd * 0.55, 5)
            x, y = x2, y2
        tree(x, y, height * 0.12, pi / 2, width * 0.3, 4)

    # Bare trees in the near field, like the ones outside the real windows.
    for tx in (180, 560, 900, 1400, 1760, 2150):
        base = h - rng.randint(60, 140)
        leader(tx, base, rng.uniform(300, 380), 14)
    return grain(img, 0.02, 4)


# ---- The staff office ------------------------------------------------------
def _scrawl(text, size, colour, angle, face="Serif-Italic"):
    """A line of marker or brush lettering on its own transparent layer, tilted."""
    f = font(face, size)
    probe = ImageDraw.Draw(Image.new("L", (1, 1)))
    w = int(probe.textlength(text, font=f)) + 8 * K
    h = int(size * 1.5 * K)
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(layer).text((4 * K, 0), text, font=f, fill=(*colour, 255))
    return layer.rotate(angle, expand=True, resample=Image.BICUBIC)


def _canvas_board(img, seed):
    """Brush texture and a little canvas weave over a painted board."""
    a = np.asarray(img).astype(np.float32)
    h, w = a.shape[:2]
    a *= (0.93 + 0.12 * noise(w, h, 9 * K, seed, blur=K))[..., None]
    weave = (np.indices((h, w)).sum(0) % (2 * K) < K).astype(np.float32)
    a *= (0.985 + 0.03 * weave)[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def _centred(img, layer, cx, y):
    img.paste(layer, (int(cx * K - layer.width / 2), int(y * K)), layer)


def quixote_blue(w=360, h=460):
    """A student's painted canvas, from the teacher's photo: a tall blue
    windmill rising from the bottom edge to a peak near the top, its four
    lattice sails radiating from a hub at the peak, on cream; "Don
    Quixote" brushed in white across the mill, the author under it."""
    img = canvas(w, h, (240, 234, 206))
    d = Pen(img)
    rng = random.Random(41)
    hub = (w * 0.44, h * 0.17)
    # Sails first, so the mill paints over their roots: each a long frame
    # of two rails and cross slats, in two blues.
    for ang, length in ((-2.55, 0.62), (-0.55, 0.72), (0.2, 0.62), (-1.62, 0.3)):
        ux, uy = cos(ang), sin(ang)
        px, py = -uy, ux
        L = length * w
        for side in (0.0, 1.0):
            off = side * 30
            d.line([(hub[0] + px * off, hub[1] + py * off), (hub[0] + ux * L + px * off, hub[1] + uy * L + py * off)], fill=(60, 110, 190), width=4)
        for k in range(1, 12):
            t = 0.12 + k / 12 * 0.86
            x0, y0 = hub[0] + ux * L * t, hub[1] + uy * L * t
            d.line([(x0 - px * 2, y0 - py * 2), (x0 + px * 32, y0 + py * 32)], fill=(70, 125, 205) if k % 2 else (40, 90, 175), width=3)
        for f in (0.33, 0.66):
            d.line([(hub[0] + px * 30 * f + ux * 20, hub[1] + py * 30 * f + uy * 20), (hub[0] + ux * L + px * 30 * f, hub[1] + uy * L + py * 30 * f)], fill=(120, 160, 220), width=2)
    # The mill: a swelling cone from the bottom edge up to the hub, painted
    # in strokes from deep blue on the left to brighter on the right.
    left = [(w * 0.0, h * 1.0), (w * 0.02, h * 0.72), (w * 0.14, h * 0.48), (w * 0.3, h * 0.28), (hub[0] - 8, hub[1] + 4)]
    right = [(hub[0] + 10, hub[1] + 4), (w * 0.58, h * 0.24), (w * 0.72, h * 0.4), (w * 0.86, h * 0.56), (w * 0.98, h * 0.66), (w * 1.0, h * 1.0)]
    d.polygon(left + right, fill=(30, 74, 160))
    for k in range(140):
        t = rng.random()
        y = hub[1] + 10 + (h - hub[1]) * rng.random()
        # Inside the cone at this height.
        frac = (y - hub[1]) / (h - hub[1])
        xa, xb = hub[0] - frac * (hub[0] + 10), hub[0] + frac * (w - hub[0] + 10)
        x = xa + (xb - xa) * t
        c = (int(24 + 40 * t), int(64 + 70 * t + rng.randint(-10, 10)), int(150 + 60 * t))
        d.line([(x, y), (x + rng.uniform(10, 40), y + rng.uniform(-14, 6))], fill=c, width=rng.uniform(4, 10))
    # The little arched door at the peak.
    d.ellipse([hub[0] - 9, hub[1] + 2, hub[0] + 9, hub[1] + 20], fill=(250, 246, 230))
    d.rectangle([hub[0] - 9, hub[1] + 11, hub[0] + 9, hub[1] + 26], fill=(250, 246, 230))
    d.ellipse([hub[0] - 5, hub[1] + 7, hub[0] + 5, hub[1] + 17], fill=(20, 40, 90))
    d.rectangle([hub[0] - 5, hub[1] + 12, hub[0] + 5, hub[1] + 24], fill=(20, 40, 90))
    img = _canvas_board(img, 42)
    _centred(img, _scrawl("Don", 54, (246, 246, 240), 3), w * 0.43, h * 0.47)
    _centred(img, _scrawl("Quixote", 64, (246, 246, 240), 2), w * 0.5, h * 0.58)
    _centred(img, _scrawl("MIGUEL  de  CERVANTES", 13, (240, 240, 236), 1, "Sans-Regular"), w * 0.52, h * 0.84)
    return img


def quixote_cream(w=360, h=460):
    """A student's painted canvas, from the teacher's photo: "DON QUIXOTE"
    in orange brush capitals across the top of a cream board, the author
    small under it, and a black ink sketch low on the right: the knight on
    his thin horse with lance and shield, Sancho on his donkey, the sun."""
    img = canvas(w, h, (244, 236, 206))
    a = np.asarray(img).astype(np.float32)
    yy = np.linspace(0, 1, a.shape[0])[:, None]
    xx = np.linspace(0, 1, a.shape[1])[None, :]
    a[..., 2] += (16 * (1 - yy) * (1 - xx))
    a[..., 1] -= (10 * (1 - yy) * (1 - xx))
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    img = _canvas_board(img, 43)
    orange = (214, 96, 34)
    _centred(img, _scrawl("DON QUIXOTE", 46, orange, 1, "Serif-Regular"), w * 0.5, h * 0.06)
    _centred(img, _scrawl("MIGUEL  de  CERVANTES", 12, orange, 1, "Sans-Regular"), w * 0.5, h * 0.17)
    d = Pen(img)
    ink = (28, 26, 24)
    # The sun, a small loose circle with rays.
    cx, cy = w * 0.6, h * 0.62
    d.ellipse([cx - 9, cy - 7, cx + 9, cy + 7], outline=ink, width=1.5)
    for k in range(9):
        ang = -pi + k * pi / 8
        d.line([(cx + 12 * cos(ang), cy + 10 * sin(ang)), (cx + 18 * cos(ang), cy + 15 * sin(ang))], fill=ink, width=1.2)
    # Don Quixote: a tall, thin horse, the knight upright with lance and
    # round shield.
    hx, hy = w * 0.68, h * 0.86
    d.line([(hx - 20, hy - 30), (hx + 18, hy - 32)], fill=ink, width=2.5)
    for dx, lean in ((-18, -3), (-12, 3), (12, -2), (18, 4)):
        d.line([(hx + dx, hy - 30), (hx + dx + lean, hy + 6)], fill=ink, width=1.6)
    d.line([(hx + 18, hy - 32), (hx + 28, hy - 52)], fill=ink, width=2.2)
    d.polygon([(hx + 26, hy - 56), (hx + 40, hy - 50), (hx + 30, hy - 46)], fill=ink)
    d.line([(hx - 20, hy - 30), (hx - 30, hy - 12)], fill=ink, width=1.5)
    d.line([(hx, hy - 34), (hx + 2, hy - 72)], fill=ink, width=2.5)
    d.ellipse([hx - 3, hy - 84, hx + 7, hy - 72], outline=ink, width=1.5)
    d.line([(hx - 6, hy - 88), (hx + 10, hy - 86)], fill=ink, width=1.5)
    d.ellipse([hx + 6, hy - 66, hx + 20, hy - 50], outline=ink, width=1.8)
    d.line([(hx - 4, hy - 56), (hx + 4, hy - 120)], fill=ink, width=1.6)
    # Sancho on the donkey, short and round, to the left and behind.
    sx, sy = w * 0.47, h * 0.9
    d.ellipse([sx - 18, sy - 22, sx + 16, sy - 8], fill=ink)
    for dx in (-14, -8, 8, 13):
        d.line([(sx + dx, sy - 10), (sx + dx, sy + 6)], fill=ink, width=1.5)
    d.line([(sx + 14, sy - 18), (sx + 26, sy - 26)], fill=ink, width=2)
    d.line([(sx + 24, sy - 30), (sx + 22, sy - 40)], fill=ink, width=1.2)
    d.line([(sx + 28, sy - 30), (sx + 29, sy - 40)], fill=ink, width=1.2)
    d.ellipse([sx - 9, sy - 42, sx + 7, sy - 22], fill=ink)
    d.ellipse([sx - 6, sy - 54, sx + 4, sy - 44], outline=ink, width=1.5)
    # Ground, tufts and a couple of tiny windmills on the horizon.
    rng = random.Random(44)
    d.line([(w * 0.38, h * 0.93), (w * 0.92, h * 0.925)], fill=ink, width=1.2)
    for k in range(9):
        x = w * (0.4 + 0.055 * k) + rng.uniform(-4, 4)
        d.line([(x, h * 0.93), (x - 3, h * 0.915)], fill=ink, width=1)
        d.line([(x, h * 0.93), (x + 3, h * 0.912)], fill=ink, width=1)
    for mx in (w * 0.4, w * 0.86):
        my = h * 0.78
        d.line([(mx, my), (mx, my - 12)], fill=ink, width=1.2)
        for k in range(4):
            ang = k * pi / 2 + 0.4
            d.line([(mx, my - 12), (mx + 8 * cos(ang), my - 12 + 8 * sin(ang))], fill=ink, width=1)
    return img


def fabric(w=512, h=683):
    """Two upholstery swatches stacked in one cell. Top: the booths' woven
    geometric of red, white and grey triangles (from the photos). Bottom:
    the sectionals' navy with a lighter blue triangle lattice."""
    img = canvas(w, h, (230, 228, 224))
    d = Pen(img)
    rng = random.Random(47)
    half = h / 2
    # The booths' weave is fine and mostly white: small right triangles,
    # red and two greys scattered on it.
    n = 12
    cw, ch = w / n, half / 8
    white = (236, 232, 228)
    reds = [white] * 5 + [(182, 52, 58), (198, 84, 82), (178, 172, 170), (206, 202, 198), (146, 44, 50)]
    for j in range(8):
        for i in range(n):
            x0, y0 = i * cw, j * ch
            for tri in (((x0, y0), (x0 + cw, y0), (x0, y0 + ch)), ((x0 + cw, y0), (x0 + cw, y0 + ch), (x0, y0 + ch))):
                d.polygon(list(tri), fill=rng.choice(reds))
    for k in range(9):
        d.line([(0, k * ch), (w, k * ch)], fill=(244, 242, 238), width=1)
    blues = [(38, 46, 72), (44, 54, 84), (34, 41, 64), (78, 92, 122)]
    cw, ch = w / 6, half / 4
    for j in range(4):
        for i in range(6):
            x0, y0 = i * cw, half + j * ch
            for tri in (((x0, y0), (x0 + cw, y0), (x0 + cw / 2, y0 + ch)), ((x0, y0), (x0 + cw / 2, y0 + ch), (x0, y0 + ch)), ((x0 + cw, y0), (x0 + cw, y0 + ch), (x0 + cw / 2, y0 + ch))):
                d.polygon(list(tri), fill=rng.choice(blues[:3]))
            d.line([(x0, y0), (x0 + cw / 2, y0 + ch), (x0 + cw, y0)], fill=(92, 106, 140), width=1.5)
    img = grain(img, 0.06, 48)
    # A woven texture over both.
    a = np.asarray(img).astype(np.float32)
    weave = ((np.indices(a.shape[:2]).sum(0) // K) % 3 == 0).astype(np.float32)
    a *= (0.94 + 0.06 * weave)[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def schedule(w=300, h=400):
    """The bell schedule taped to the hutch."""
    img = canvas(w, h, (248, 248, 244))
    d = Pen(img)
    d.text((20, 18), "Bell Schedule", font=font("Sans-Bold", 24), fill=(20, 30, 60))
    rows = [
        ("1st", "7:50 – 8:44"),
        ("2nd", "8:50 – 9:44"),
        ("3rd", "9:50 – 10:44"),
        ("4th", "10:50 – 11:50"),
        ("Lunch A", "11:50 – 12:20"),
        ("5th", "12:26 – 1:20"),
        ("6th", "1:26 – 2:20"),
        ("7th", "2:26 – 3:15"),
    ]
    f = font("Sans-Regular", 17)
    y = 66
    for i, (a, b) in enumerate(rows):
        if i % 2 == 0:
            d.rectangle([16, y - 4, w - 16, y + 26], fill=(226, 232, 242))
        d.text((24, y), a, font=f, fill=(30, 30, 30))
        d.text((130, y), b, font=f, fill=(30, 30, 30))
        y += 34
    d.rectangle([16, 60, w - 16, y], outline=(120, 130, 150), width=1)
    # Highlighter over 4th period.
    hl = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(hl).rectangle([20 * K, (66 + 3 * 34 - 3) * K, (w - 20) * K, (66 + 3 * 34 + 25) * K], fill=(255, 240, 60, 110))
    img = Image.alpha_composite(img.convert("RGBA"), hl).convert("RGB")
    # Blue painter's tape at the top corners.
    tape = Pen(img)
    tape.polygon([(w * 0.3, 0), (w * 0.7, 0), (w * 0.7, 12), (w * 0.3, 12)], fill=(70, 120, 200))
    return grain(img, 0.02, 44)


def banner(w=600, h=400):
    """A fabric banner a class signed for their teacher: paper flags strung
    across the top, a big thank-you and a crowd of signatures. Invented
    names, no photographs."""
    img = canvas(w, h, (242, 240, 234))
    a = np.asarray(img).astype(np.float32)
    a *= (0.94 + 0.08 * noise(w * K, h * K, 40 * K, 45, blur=4 * K))[..., None]  # fabric folds
    img = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    d = Pen(img)
    rng = random.Random(46)
    colours = [(200, 40, 50), (30, 60, 150), (250, 250, 250), (0, 120, 70), (240, 190, 30), (230, 110, 40), (110, 60, 160)]
    for row, (y0, sag) in enumerate(((14, 26), (56, 18))):
        pts = [(x, y0 + sag * (1 - ((x - w / 2) / (w / 2)) ** 2)) for x in range(0, w + 1, 10)]
        d.line(pts, fill=(80, 80, 80), width=1)
        for i in range(14 - row * 2):
            x = 16 + i * (w - 32) / (13 - row * 2)
            y = y0 + sag * (1 - ((x - w / 2) / (w / 2)) ** 2)
            c1 = colours[(i + row * 3) % len(colours)]
            c2 = colours[(i * 3 + 1 + row) % len(colours)]
            d.polygon([(x - 16, y), (x + 16, y), (x + 16, y + 30), (x - 16, y + 30)], fill=c1)
            d.rectangle([x - 16, y + 10, x + 16, y + 20], fill=c2)
    for text, size, x, y, ang, col in (
        ("THANK YOU!", 64, 0.16, 0.32, 3, (30, 60, 150)),
        ("Best. Class. Ever.", 26, 0.44, 0.52, -4, (200, 40, 50)),
    ):
        layer = _scrawl(text, size, col, ang, "Sans-Bold" if size > 40 else "Serif-Italic")
        img.paste(layer, (int(w * x * K), int(h * y * K)), layer)
    names = ["Ava R.", "Liam", "Sofia!!", "Noah K", "Mia", "Ethan", "Grace", "Lucas", "Zoe", "Owen", "Chloe <3", "Jack",
             "Ella", "Henry", "Nora", "Leo", "Ruby", "Sam", "Isla", "Max", "Maya", "Ben", "Lily", "Caleb"]
    spots = [(0.04, 0.3), (0.05, 0.5), (0.06, 0.68), (0.05, 0.84), (0.2, 0.62), (0.22, 0.78), (0.33, 0.88), (0.36, 0.66),
             (0.5, 0.7), (0.52, 0.84), (0.64, 0.62), (0.66, 0.78), (0.78, 0.86), (0.8, 0.3), (0.82, 0.46), (0.84, 0.64),
             (0.4, 0.76), (0.12, 0.92), (0.45, 0.94), (0.6, 0.93), (0.9, 0.78), (0.28, 0.5), (0.74, 0.5), (0.9, 0.92)]
    inks = [(20, 20, 20), (30, 60, 160), (190, 30, 40), (0, 110, 60), (120, 50, 150), (210, 90, 20)]
    for name, (x, y) in zip(names, spots):
        layer = _scrawl(name, rng.uniform(15, 22), rng.choice(inks), rng.uniform(-14, 14))
        img.paste(layer, (int(w * x * K), int(h * y * K)), layer)
    return grain(img, 0.02, 47)


def wood_swatch(size):
    """The room's veneer, in the quadrant where the kit keeps its walnut so
    `timber()` multiplies it the same way: rift-cut oak and maple as a
    school buys them, straight grain along u with soft growth rings and
    fine pores, not the kit walnut's swirling figure. Kept at the walnut's
    mean colour so the kit's colour factors still land."""
    kit = Image.open(ROOT / "art/kit/materials.png").convert("RGB")
    w, h = kit.size
    walnut = np.asarray(kit.crop((w // 2, h // 2, w, h)), np.float32)
    mean = walnut.reshape(-1, 3).mean(0)
    rng = np.random.default_rng(31)
    n = size
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    # Growth rings: a random profile across v (fine, medium and broad
    # bands, sharp late-wood lines), drifting gently along the board.
    def profile(cell, seed):
        r = np.random.default_rng(seed).random(n // cell + 3).astype(np.float32)
        t = np.arange(n * 2, dtype=np.float32) / cell
        k = t.astype(np.int32) % (len(r) - 1)
        f = t - np.floor(t)
        f = f * f * (3 - 2 * f)
        return r[k] * (1 - f) + r[k + 1] * f

    prof = 0.3 * profile(3, 41) + 0.4 * profile(13, 42) + 0.3 * profile(90, 43)
    late = np.clip((prof - 0.62) / 0.12, 0, 1) ** 2
    drift = 5 * np.sin(x / n * 2 * pi + 0.7) + 2.5 * np.sin(x / n * 2 * pi * 3 + 2.1)
    idx = np.clip((y + drift + n // 2).astype(np.int32), 0, 2 * n - 1)
    rings = (prof[idx] - 0.5) * 1.4 - 0.9 * late[idx]
    # Fine pores: short dark dashes along the grain.
    dashes = Image.fromarray((rng.random((n, n // 24)) * 255).astype(np.uint8))
    pores = np.asarray(dashes.resize((n, n), Image.BILINEAR), np.float32) / 255
    tone = 0.3 * rings - 0.08 * np.clip((0.35 - pores) / 0.35, 0, 1) + 0.03 * (noise(n, n, n // 6, 34) - 0.5)
    rgb = mean[None, None, :] * (1 + tone[..., None] * np.array([1.0, 1.05, 1.12], np.float32))
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))


def main():
    atlas = Image.new("RGB", (SIZE, SIZE), (128, 128, 128))

    def put(uv, art):
        u0, v0, u1, v1 = uv
        box = (round(u0 * SIZE), round((1 - v1) * SIZE), round(u1 * SIZE), round((1 - v0) * SIZE))
        atlas.paste(art.resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS), box[:2])

    put(UV["carpet"], carpet())
    put(UV["ceiling"], ceiling())
    put(UV["tile"], wall_tile())
    put(UV["vinyl"], vinyl())
    put(UV["spines"], spines())
    for key in POSTERS:
        put(UV[key], poster(key))
    put(UV["prints"], prints())
    put(UV["quixote-blue"], quixote_blue())
    put(UV["quixote-cream"], quixote_cream())
    put(UV["schedule"], schedule())
    put(UV["fabric"], fabric())
    put(UV["banner"], banner())
    put(UV["whiteboard"], whiteboard())
    put(UV["bulletin"], bulletin())
    put(UV["screen"], screen())
    put(UV["signs"], signs())
    put(UV["ranges"], ranges())
    # The kit's walnut stays in its quadrant (u .5-1, v 0-.5).
    atlas.paste(wood_swatch(SIZE // 2), (SIZE // 2, SIZE // 2))
    out = ROOT / "assets/media"
    out.mkdir(parents=True, exist_ok=True)
    atlas.save(HERE / "materials.png")
    atlas.save(out / "materials.webp", quality=92)
    west_view().save(out / "west.webp", quality=86)
    print("painted", out)


if __name__ == "__main__":
    main()
