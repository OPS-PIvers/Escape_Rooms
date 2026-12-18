"""Printed art for The Ghost Print Job (the media center).

    python3 art/media_center/paint.py

Writes art/media_center/materials.png (the room's art atlas, with the kit's
walnut swatch kept in its quadrant so `timber()` still works) and, in
assets/media/, materials.webp and the dusk view out of the west windows
(west.webp). Surfaces, posters, student art and the window view are
Paul's pictures in photos/; what is still drawn here is type (signs, labels,
titles) and the placeholders listed in quality-pass-2/IMAGE-PROMPTS.md.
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


# Paul's pictures (answers to quality-pass-2/IMAGE-PROMPTS.md), kept in
# art/media_center/photos/. Only resized, cropped and stacked here.
PHOTOS = HERE / "photos"


def photo(name):
    return Image.open(PHOTOS / name).convert("RGB")


def fit(img, size):
    """Crop `img` at its centre to the aspect of `size`, then resize."""
    w, h = size
    s = min(img.width / w, img.height / h)
    cw, ch = round(w * s), round(h * s)
    x0, y0 = (img.width - cw) // 2, (img.height - ch) // 2
    return img.crop((x0, y0, x0 + cw, y0 + ch)).resize(size, Image.LANCZOS)


def mute(img, contrast, toward):
    """Tone only: pull a picture's contrast toward a colour (the photos'
    carpet is softer and bluer than the generated one)."""
    a = np.asarray(img, np.float32)
    mean = a.reshape(-1, 3).mean(0)
    a = mean + (a - mean) * contrast
    a = a + (np.array(toward, np.float32) - mean) * 0.6
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def desat(img, keep):
    """Tone only: keep `keep` of the picture's saturation."""
    a = np.asarray(img, np.float32)
    grey = a.mean(-1, keepdims=True)
    return Image.fromarray(np.clip(grey + (a - grey) * keep, 0, 255).astype(np.uint8))


def stack(img, cols, rows):
    out = Image.new("RGB", (img.width * cols, img.height * rows))
    for i in range(cols):
        for j in range(rows):
            out.paste(img, (i * img.width, j * img.height))
    return out


POSTER_ART = {"lighthouse": "poster-1.jpg", "winter": "poster-2.jpg", "moons": "poster-3.jpg", "field": "poster-4.jpg"}
# Titles set in type over each cover: ink, author, lines, size, face.
POSTER_TITLES = {
    "lighthouse": ((246, 236, 206), "M. E. HOLLOWAY", ["THE LIGHTHOUSE", "AT GULL POINT"], 26, "Serif-Bold"),
    "winter": ((34, 36, 40), "JOSEPH RED CLOUD", ["WINTER", "COUNT"], 44, "Serif-Bold"),
    "moons": ((232, 190, 90), "ADA LINDQVIST", ["PAPER", "MOONS"], 42, "Sans-Bold"),
    "field": ((70, 52, 22), "TERESA OYELARAN", ["THE LONG", "FIELD"], 40, "Serif-Bold"),
    "signal": ((240, 240, 240), "DANIEL OKAFOR", ["SIGNAL", "FIRE"], 46, "Sans-Bold"),
}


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

    # The cover art is Paul's picture (from-paul/poster-N.jpg); the title is
    # set over its calm top band. "signal" has no picture yet: a flat
    # placeholder until one arrives.
    art_file = POSTER_ART.get(key)
    if art_file:
        cover.paste(fit(photo(art_file), cover.size), (0, 0))
    else:
        c.rectangle([0, 0, cw, ch], fill=(30, 30, 34))
    ink, by, lines, size, face = POSTER_TITLES[key]
    title(lines, ink, 18, size, face)
    c.text((20, ch - 30), by, font=by_font, fill=ink)
    img.paste(cover, (m * K, m * K))
    # The library's line under each cover.
    lf = font("Sans-Bold", 17)
    line = "READ"
    d.text(((w - d.textlength(line, font=lf)) / 2, h - m - 26), line, font=lf, fill=(40, 40, 40))
    del title_font
    return grain(img, 0.02, hash(key) % 1000)


def prints(w=341, h=512):
    """Six pieces of student art for the circulation desk's photo wall,
    Paul's pictures from-paul/art-1..6.jpg, each on a white paper border."""
    img = canvas(w, h, (250, 250, 250))
    for i in range(6):
        u0, v0, u1, v1 = print_uv(i)
        cu0, cv0, cu1, cv1 = UV["prints"]
        x0 = round((u0 - cu0) / (cu1 - cu0) * w) + 4
        x1 = round((u1 - cu0) / (cu1 - cu0) * w) - 4
        y0 = round((cv1 - v1) / (cv1 - cv0) * h) + 4
        y1 = round((cv1 - v0) / (cv1 - cv0) * h) - 4
        size = ((x1 - x0) * K, (y1 - y0) * K)
        img.paste(photo(f"art-{i + 1}.jpg").resize(size, Image.LANCZOS), (x0 * K, y0 * K))
    return img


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


def west_view():
    """Paul's west-view.jpg (4:1), cropped at the centre to the window
    pane's 9 x 2.85 m (props.js)."""
    img = photo("west-view.jpg")
    cw = round(img.height * 9 / 2.85)
    x0 = (img.width - cw) // 2
    return img.crop((x0, 0, x0 + cw, img.height))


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
    """Two upholstery swatches stacked in one cell, squeezed to fit (the
    seat meshes stretch them back): top, the booths' red and white
    triangles (Paul's booth-fabric.jpg, 60 cm square); bottom, the navy
    lounge weave (navy-fabric.jpg, 30 cm square)."""
    img = canvas(w, h, (230, 228, 224))
    half = img.height // 2
    img.paste(desat(photo("booth-fabric.jpg"), 0.8).resize((img.width, half), Image.LANCZOS), (0, 0))
    img.paste(photo("navy-fabric.jpg").resize((img.width, img.height - half), Image.LANCZOS), (0, half))
    return img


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
    """The room's veneer in the quadrant where the kit keeps its walnut, so
    `timber()` multiplies it the same way: Paul's maple.jpg (1.2 x 0.3 m,
    grain along u) stacked four high into a square, its colour scaled to
    the walnut's mean so the kit's colour factors still land."""
    kit = Image.open(ROOT / "art/kit/materials.png").convert("RGB")
    w, h = kit.size
    mean = np.asarray(kit.crop((w // 2, h // 2, w, h)), np.float32).reshape(-1, 3).mean(0)
    maple = photo("maple.jpg")
    sq = Image.new("RGB", (maple.width, maple.height * 4))
    for k in range(4):
        sq.paste(maple, (0, k * maple.height))
    a = np.asarray(sq.resize((size, size), Image.LANCZOS), np.float32)
    a *= (mean / a.reshape(-1, 3).mean(0))[None, None, :]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def main():
    atlas = Image.new("RGB", (SIZE, SIZE), (128, 128, 128))

    def put(uv, art):
        u0, v0, u1, v1 = uv
        box = (round(u0 * SIZE), round((1 - v1) * SIZE), round(u1 * SIZE), round((1 - v0) * SIZE))
        atlas.paste(art.resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS), box[:2])

    # Carpet: one 2 m square of planks. Ceiling: two by two 61 cm tiles
    # (the T-bar grid is geometry, shell.py). Wall: the 1.6 x 0.8 m block
    # picture stacked two high, 1.6 m square.
    put(UV["carpet"], mute(photo("carpet.jpg"), 0.55, (72, 78, 94)))
    put(UV["ceiling"], mute(stack(photo("ceiling-tile.jpg"), 2, 2), 1.0, (196, 195, 189)))
    put(UV["tile"], stack(photo("block-wall.jpg"), 1, 2))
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
