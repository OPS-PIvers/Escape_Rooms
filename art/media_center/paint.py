"""Printed art for The Ghost Print Job (the media center).

    python3 art/media_center/paint.py [cells to repaint]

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

from layout import CALLS, COVER_CELL, COVERS, GAMES, NOTICES, POSTERS, PRINTS, RANGES, SHEET, SIGNS, UV, YEARS, call_box, paper_box, print_uv, range_uv, sign_uv, year_box

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
LIB = "/usr/share/fonts/truetype/liberation/Liberation"
SIZE = 4096
# Every picture is drawn at K times the size its coordinates are written in
# (see Pen), so the atlas holds twice the detail without rewriting each one.
K = SIZE // 2048


def font(style, size):
    return ImageFont.truetype(f"{LIB}{style}.ttf", round(size * K))


# Handwriting for what people wrote by hand (open licence, fonts/OFL.txt).
HANDS = {"marker": "kalam-latin-400-normal", "loose": "caveat-latin-700-normal", "round": "patrick-hand-latin-400-normal"}


def hand(style, size):
    return ImageFont.truetype(str(HERE / "fonts" / f"{HANDS[style]}.woff"), round(size * K))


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


POSTER_ART = {"lighthouse": "poster-1.jpg", "winter": "poster-2.jpg", "moons": "poster-3.jpg", "field": "poster-4.jpg", "signal": "poster-5.jpg"}
# Titles set in type over each cover: ink, author, lines, size, face.
POSTER_TITLES = {
    "lighthouse": ((246, 236, 206), "M. E. HOLLOWAY", ["THE LIGHTHOUSE", "AT GULL POINT"], 26, "Serif-Bold"),
    "winter": ((34, 36, 40), "JOSEPH RED CLOUD", ["WINTER", "COUNT"], 44, "Serif-Bold"),
    "moons": ((232, 190, 90), "ADA LINDQVIST", ["PAPER", "MOONS"], 42, "Sans-Bold"),
    "field": ((70, 52, 22), "TERESA OYELARAN", ["THE LONG", "FIELD"], 40, "Serif-Bold"),
    "signal": ((240, 240, 240), "DANIEL OKAFOR", ["SIGNAL", "FIRE"], 46, "Sans-Bold"),
}


def vinyl():
    """Paul's vinyl.jpg: pale grey planks, 1.2 m square."""
    return photo("vinyl.jpg")


# The jacket colours, matching shared.py::JACKETS column for column.
JACKETS = (
    "7e2228", "1f3a66", "2c5536", "c39a3a", "ddd6c4", "1c1c20",
    "5a3552", "b5532c", "37718f", "8a7a5c", "4d3626", "5d6670",
)


def spines(w=1024, h=512):
    """Printed library spines for the modelled books (furniture.py::book):
    24 columns in two rows, each cell one 4.5 cm spine. Columns 2j and 2j+1
    are jacket colour j; the four designs of a colour (two columns, two
    rows) differ in title layout. The call-number labels are their own
    prints (small_print), so a shelf can number its books in order. Designs
    keep to the middle so thinner books, which crop the cell about its
    centre, still show them."""
    # The foreground local history books receive their real titles in
    # reading.js. These are the other print runs on surrounding shelves.
    titles = (
        "The Railway Map", "Sails of Fire", "Midwinter Sky", "The Watchtower",
        "The Red Valley", "Back Roads", "Cobalt", "How Rivers Turn",
        "Signal Flags", "The City Atlas", "Salt & Ice", "Field Notes",
        "The Spinning World", "Outpost", "After the Ice", "Longitude",
        "The Port at Dusk", "Transit", "The Long Way", "Under Glass",
        "Ember", "Made of Stone", "The Open Road", "Words on Water",
        "The Old Crossing", "The Silent City", "All the Americas", "The Inland Sea",
        "The Black Hills", "Driftless", "By Riverboat", "The Road West",
        "Cartography", "Miles by Train", "The Mapmaker", "True North",
        "Long Shadows", "The Green Coast", "Foundations", "In the Pines",
        "A Lost Continent", "On the Ridge", "Working Water", "Two Rivers",
        "The Harbor", "An Ocean Apart", "Canyon Country", "Routes of Trade",
    )
    img = canvas(w, h, (0, 0, 0))
    d = Pen(img)
    rng = random.Random(40)
    columns = 24
    ivory, navy, gold = (243, 238, 215), (22, 30, 49), (226, 188, 96)
    for i, title in enumerate(titles):
        row, col = divmod(i, columns)
        x0, x1 = round(col*w/columns), round((col+1)*w/columns)
        y, height = row*h//2, h//2
        cx = (x0+x1)/2
        base = tuple(int(JACKETS[col//2][k:k+2], 16) for k in (0, 2, 4))
        lighter = sum(base) > 427
        ink, trim = (navy, (126, 37, 39)) if lighter else (ivory, gold)
        d.rectangle([x0, y, x1, y+height], fill=base)
        design = (col % 2) + 2*row
        if design == 0:
            for line in (12, 16, 149, 186):
                d.line([(x0+2,y+line),(x1-2,y+line)], fill=trim, width=1)
        elif design == 1:
            d.rectangle([x0, y+140, x1, y+183], fill=trim)
        elif design == 2:
            d.rectangle([x0+5, y+14, x1-5, y+146], fill=ivory)
            ink = navy
        else:
            for line in (20, 143):
                d.line([(x0+4,y+line),(x1-4,y+line)], fill=trim, width=2)
        # Print down the spine, with a gilt or cream publisher's device
        # below it. Keep the text within the thinnest paperback's crop.
        face = ("Serif-Bold", "Sans-Bold", "Serif-Italic", "Sans-Regular")[design]
        line = title.upper() if design in (0, 3) else title
        f = font(face, 14)
        tw = round(f.getlength(line))+3
        strip = Image.new("RGBA", (tw, 18*K))
        ImageDraw.Draw(strip).text((tw/2, 9*K), line, font=f, anchor="mm", fill=ink)
        strip = strip.transpose(Image.Transpose.ROTATE_270)
        length = min(119*K, strip.height)
        strip = strip.resize((strip.width, length), Image.LANCZOS)
        img.paste(strip,(round((cx-9)*K),round((y+82)*K-length/2)),strip)
        logo = navy if design == 1 else trim
        d.ellipse([cx-5,y+159,cx+5,y+169], outline=logo, width=1)
        d.line([(cx-3,y+167),(cx,y+160),(cx+3,y+167)], fill=logo, width=.8)
        # The narrow, rounded shoulder catches a long, diffused highlight.
        band = np.asarray(img.crop((x0*K, y*K, x1*K, (y+height)*K)), np.float32)
        u = np.linspace(-1, 1, band.shape[1])
        shoulder = 1 - .58*u**4 + .12*np.exp(-((u+.53)/.19)**2)
        v = np.linspace(0, 1, len(band))
        ends = 1 - .25*np.exp(-v*32) - .37*np.exp((v-1)*24)
        band *= (ends[:,None] * shoulder)[...,None]
        img.paste(Image.fromarray(np.clip(band,0,255).astype(np.uint8)), (x0*K,y*K))
    return grain(img, 0.034, 41)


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
    if key == "lighthouse":
        # Foam behind the author's name: a soft shade of the sea under it.
        shade = Image.new("L", cover.size, 0)
        ImageDraw.Draw(shade).rectangle([0, (ch - 40) * K, cw * K, ch * K], fill=200)
        cover.paste(Image.new("RGB", cover.size, (22, 44, 74)), (0, 0), shade.filter(ImageFilter.GaussianBlur(9 * K)))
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
    """Study Room A's board: Theo's list for this period on the left, what
    last night's study group left on the right, half rubbed out."""
    img = canvas(w, h, (238, 240, 240))
    d = Pen(img)
    blue, black, red, green = (30, 60, 140), (40, 40, 40), (160, 30, 30), (30, 120, 60)
    # Dry-wipe marker: every line a little off level, no two the same size.
    for text, x, y, size, ang, col, share in (
        ("THEO  4th pd", 18, 10, 31, 1.0, blue, 1),
        ("1. finish enzyme lab", 22, 56, 25, -0.5, black, 1),
        ("2. PRINT IT (2 pgs)", 22, 90, 25, 0.7, black, 1),
        ("3. nurse  11:10  !!", 22, 124, 27, 1.3, red, 1),
        ("4. eat something", 22, 163, 22, -0.8, black, 1),
        ("Mon night:", 300, 12, 23, -0.7, green, .8),
        ("rate = slope", 306, 44, 21, 0.8, green, .7),
        ("37° best, 60° dead", 298, 72, 20, -0.4, black, .62),
        ("QUIZ  FRI", 316, 176, 30, 2.2, red, .85),
    ):
        layer = _scrawl(text, size, col, ang, "marker")
        if share < 1:
            layer.putalpha(layer.getchannel("A").point(lambda v, k=share: round(v * k)))
        img.paste(layer, (x * K, y * K), layer)
    # The two printed pages ticked off, and a curve on its axes.
    d.line([(9, 62), (14, 70), (20, 54)], fill=green, width=2.4)
    d.line([(9, 96), (14, 104), (20, 88)], fill=green, width=2.4)
    d.line([(312, 104), (310, 166), (452, 168)], fill=(70, 74, 80), width=1.8)
    curve = [(312 + 3 * t, 164 - 52 * (t / 26) ** 1.6 if t < 26 else 112 + 50 * ((t - 26) / 14) ** 1.3) for t in range(41)]
    d.line(curve, fill=blue, width=2.4)
    a = np.asarray(img).astype(np.float32)
    a -= 10 * noise(w * K, h * K, 60 * K, 91)[..., None]  # ghosting of old marker
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def bulletin(w=256, h=256):
    """The cork board's own surface: Paul's cork.jpg (60 cm square, cropped
    to the board's share). The notices on it are pinned up as sheets
    (lived_in.py)."""
    return fit(photo("cork.jpg"), (w * K, h * K))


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
        # Two subjects to a card go on two lines, clear of the border.
        for k, line in enumerate(words.split(" · ")):
            d.text((x0 + (cw - d.textlength(line, font=small)) / 2, y0 + 74 + 17 * k), line, font=small, fill=(60, 60, 60))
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
    f = hand(face, size) if face in HANDS else font(face, size)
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
    """A student's painted canvas (Paul's quixote-blue.jpg): the tall blue
    windmill on cream, with "Don Quixote" set in white across the mill
    and the author under it."""
    # In close, as on the real canvas: the sails run off the edges and the
    # mill is wide enough to carry the hand-painted title.
    img = photo("quixote-blue.jpg")
    W, H = img.size
    wide = 0.70 * W
    x0, y0 = 0.155 * W, 0.19 * H
    img = img.crop(tuple(round(v) for v in (x0, y0, x0 + wide, y0 + wide * h / w))).resize((w * K, h * K), Image.LANCZOS)
    white = (246, 246, 240)
    _centred(img, _scrawl("Don", 56, white, 3, "round"), w * 0.40, h * 0.40)
    _centred(img, _scrawl("Quixote", 74, white, 2, "round"), w * 0.5, h * 0.52)
    _centred(img, _scrawl("MIGUEL de CERVANTES", 21, white, 1, "round"), w * 0.5, h * 0.80)
    return img


def quixote_cream(w=360, h=460):
    """A student's painted canvas (Paul's quixote-cream.jpg): the ink
    sketch of the knight and Sancho low on the right, with "DON QUIXOTE"
    set in orange across the top and the author under it."""
    img = fit(photo("quixote-cream.jpg"), (w * K, h * K))
    orange = (214, 96, 34)
    _centred(img, _scrawl("DON QUIXOTE", 60, orange, 1, "round"), w * 0.5, h * 0.04)
    _centred(img, _scrawl("MIGUEL de CERVANTES", 21, orange, 0.6, "round"), w * 0.52, h * 0.20)
    return img


def fabric(w=512, h=683):
    """Three upholstery swatches in one cell, squeezed to fit (the seat
    meshes stretch them back): top, the booths' red and white triangles
    (Paul's booth-fabric.jpg, 60 cm square); bottom left, the navy lounge
    weave (navy-fabric.jpg, 30 cm square); bottom right, the sectional
    backs' triangle lattice (sofa-back.jpg covers 48 cm; its pattern
    repeats every 512 px, so a 1024 px crop is one 24 cm tile)."""
    img = canvas(w, h, (230, 228, 224))
    half = img.height // 2
    mid = img.width // 2
    img.paste(desat(photo("booth-fabric.jpg"), 0.8).resize((img.width, half), Image.LANCZOS), (0, 0))
    img.paste(photo("navy-fabric.jpg").resize((mid, img.height - half), Image.LANCZOS), (0, half))
    # Paul's room photos show it as a deep navy with quiet lines, darker
    # and greyer than the picture.
    lattice = desat(photo("sofa-back.jpg").crop((256, 256, 1280, 1280)), 0.82).point(lambda v: int(v * 0.70))
    img.paste(lattice.resize((img.width - mid, img.height - half), Image.LANCZOS), (mid, half))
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
    """A fabric banner a class signed for their teacher: Paul's banner.jpg
    (paper flags strung across plain cloth), with a big thank-you and a
    crowd of invented signatures set in type."""
    img = fit(photo("banner.jpg"), (w * K, h * K))
    rng = random.Random(46)
    for text, size, x, y, ang, col in (
        ("THANK YOU!", 72, 0.18, 0.25, 3, (30, 60, 150)),
        ("Best. Class. Ever.", 34, 0.4, 0.5, -4, (200, 40, 50)),
    ):
        layer = _scrawl(text, size, col, ang, "marker" if size > 40 else "loose")
        img.paste(layer, (int(w * x * K), int(h * y * K)), layer)
    names = ["Ava R.", "Liam", "Sofia!!", "Noah K", "Mia", "Ethan", "Grace", "Lucas", "Zoe", "Owen", "Chloe <3", "Jack",
             "Ella", "Henry", "Nora", "Leo", "Ruby", "Sam", "Isla", "Max", "Maya", "Ben", "Lily", "Caleb"]
    spots = [(0.05, 0.31), (0.05, 0.51), (0.07, 0.67), (0.05, 0.83), (0.2, 0.62), (0.22, 0.77), (0.35, 0.86), (0.36, 0.64),
             (0.5, 0.7), (0.53, 0.82), (0.65, 0.64), (0.67, 0.77), (0.78, 0.86), (0.88, 0.29), (0.86, 0.45), (0.84, 0.62),
             (0.41, 0.76), (0.15, 0.89), (0.47, 0.89), (0.62, 0.89), (0.86, 0.74), (0.26, 0.5), (0.11, 0.42), (0.89, 0.87)]
    inks = [(20, 20, 20), (30, 60, 160), (190, 30, 40), (0, 110, 60), (120, 50, 150), (210, 90, 20)]
    for name, (x, y) in zip(names, spots):
        layer = _scrawl(name, rng.uniform(20, 29), rng.choice(inks), rng.uniform(-14, 14),
                         rng.choice(tuple(HANDS)))
        img.paste(layer, (int(w * x * K), int(h * y * K)), layer)
    return img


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


def jigsaw_pictures(out):
    """The lighthouse jigsaw on the puzzle table, from Paul's poster-1.jpg
    (only cropped and resized). jigsaw-face.webp is the whole puzzle, the
    part of the picture under the poster's title (furniture.py JIGSAW_CROP
    in the original's pixels). jigsaw.webp is the game's close-up of its
    top right corner, 6.4 x 4.4 of its 23 x 25 pieces, matched to the
    atlas's tone and lifted to how the lit puzzle reads on the table."""
    raw = photo("poster-1.jpg")
    raw.crop((10, 310, 1016, 1387)).save(out / "jigsaw-face.webp", quality=86)
    corner = np.asarray(raw.crop((736, 310, 1017, 499))).astype(float)
    corner = np.clip(corner * np.array([0.982, 0.988, 0.993]) * 1.5, 0, 255).astype("uint8")
    Image.fromarray(corner).resize((768, 528), Image.LANCZOS).save(out / "jigsaw.webp", quality=86)


def papers(size=1016):
    """The printed paper goods, cut from Paul's notices.jpg, board-games.jpg
    and reams.jpg. FULL DECK is left out: its card backs look like a real
    brand's."""
    out = Image.new("RGB", (size, size), (200, 200, 200))

    def paste(kind, i, img, crop):
        x0, y0, x1, y1 = (round(v * size) for v in paper_box(kind, i))
        out.paste(img.crop(crop).resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))

    sheet = photo("notices.jpg")
    for i in range(len(NOTICES)):
        x, y = 53 + i % 4 * 496, 384 + i // 4 * 661
        paste("notice", i, sheet, (x + 2, y + 2, x + 453, y + 617))
    sheet = photo("board-games.jpg")
    for i in range(len(GAMES)):
        row = i if i < 10 else 11
        y = 39 + row * 190.6
        paste("game", i, sheet, (42, round(y), 1708, round(y + 164)))
    sheet = photo("reams.jpg")
    paste("ream", 0, sheet, (110, 1405, 974, 1584))
    paste("ream", 1, sheet, (1156, 1405, 1858, 1584))
    return out


OPEN = "/usr/share/fonts/"
FACES = {"inter": OPEN + "opentype/inter/InterDisplay-Black.otf", "light": OPEN + "opentype/inter/InterDisplay-Medium.otf",
         "slab": OPEN + "truetype/crosextra/Caladea-Bold.ttf", "italic": OPEN + "truetype/crosextra/Caladea-BoldItalic.ttf",
         "humanist": OPEN + "truetype/crosextra/Carlito-Bold.ttf", "mono": OPEN + "truetype/jetbrains-mono/JetBrainsMono-ExtraBold.ttf",
         "classic": OPEN + "truetype/freefont/FreeSerifBold.ttf", "gothic": OPEN + "truetype/freefont/FreeSansBold.ttf",
         "marker": str(HERE / "fonts/kalam-latin-400-normal.woff"), "loose": str(HERE / "fonts/caveat-latin-700-normal.woff"),
         "round": str(HERE / "fonts/patrick-hand-latin-400-normal.woff")}
# Title lines, face, ink, height of the first line (share of the cover),
# how much of the width the longest line takes, then the author, its ink
# and whether it stands over or under the title, or at the foot.
NOVELS = {
    "cabin": (["LAST CABIN", "NORTH"], "slab", (244, 240, 222), .075, .74, "INES CALLOWAY", (214, 232, 222), "under"),
    "bicycle": (["Summer on", "Two Wheels"], "round", (255, 246, 222), .10, .78, "TOMAS BERROW", (120, 36, 30), "under"),
    "lake": (["MORNING ON", "HALE LAKE"], "light", (52, 68, 88), .085, .70, "Hana Whitlock", (52, 68, 88), "over"),
    "crow": (["CROW", "SEASON"], "gothic", (26, 24, 24), .045, .62, "R. J. SORREL", (178, 48, 34), "under"),
    "teacups": (["The Teetering", "Tea Shop"], "loose", (96, 74, 66), .04, .60, "PRIYA VENN", (112, 88, 76), "over"),
    "ring": (["RING", "WALKER"], "mono", (250, 190, 128), .085, .74, "MARCUS OLLERY", (236, 226, 236), "over"),
    "path": (["THE PATH TO", "PINE GATE"], "classic", (34, 74, 52), .09, .76, "WREN HALDANE", (96, 110, 70), "under"),
    "rooftops": (["WATER TOWER", "CLUB"], "marker", (255, 214, 92), .06, .82, "LEO SANTORO-KIM", (232, 222, 244), "under"),
    "court": (["HALF", "COURT"], "inter", (250, 226, 180), .06, .66, "DEE APPLEWOOD", (244, 150, 80), "under"),
    "lamp": (["ONE LAMP", "BURNING"], "classic", (246, 206, 120), .08, .72, "ELI BRANDVOLD", (222, 214, 196), "over"),
    "leaves": (["LOUD", "GREEN PLACES"], "inter", (255, 250, 236), .07, .84, "AMARA FINCH", (22, 72, 56), "under"),
    "wishes": (["A Field Guide", "to Wishes"], "italic", (92, 68, 44), .075, .76, "SUNNY PARK-ELLIS", (134, 108, 78), "under"),
    "pilot": (["Paper", "Pilot"], "light", (255, 255, 255), .08, .62, "G. T. HARROW", (24, 66, 104), "under"),
    "keep": (["THE", "CLOUD KEEP"], "slab", (255, 236, 200), .06, .80, "ODILE MARCHETTI", (255, 236, 216), "under"),
    "viaduct": (["THE VIADUCT", "LINE"], "gothic", (252, 236, 200), .06, .80, "FRANCES WELD", (252, 236, 200), "under"),
    "desk": (["The Desk", "Upstairs"], "italic", (40, 52, 70), .075, .64, "JONAH PELL", (40, 52, 70), "over"),
}


def covers(out):
    """The sixteen face-out novels: the teacher's pictures cut apart, each
    with its title set in type over the calm top of the picture."""
    cw, ch = COVER_CELL
    sheet = Image.new("RGB", SHEET, (200, 200, 200))
    pictures = [photo("covers-1.jpg"), photo("covers-2.jpg")]
    for i, key in enumerate(COVERS):
        src = pictures[i // 8]
        w, h = src.width / 4, src.height / 2
        x, y = i % 4 * w, i % 8 // 4 * h
        # Four pixels in from the cut, clear of the neighbour's colour.
        img = src.crop((round(x) + 4, round(y) + 4, round(x + w) - 4, round(y + h) - 4)).resize((cw * 2, ch * 2), Image.LANCZOS)
        d = ImageDraw.Draw(img)
        lines, face, ink, top, share, by, by_ink, where = NOVELS[key]
        probe = ImageFont.truetype(FACES[face], 100)
        size = 100 * share * img.width / max(d.textlength(s, font=probe) for s in lines)
        size = round(min(size, img.height * .135))
        f, small = ImageFont.truetype(FACES[face], size), ImageFont.truetype(FACES["light"], round(img.width * .043))
        line, at = size * 1.0, top * img.height

        def centred(s, y, font, fill, track=0):
            wide = d.textlength(s, font=font) + track * (len(s) - 1)
            x = (img.width - wide) / 2
            for c in s if track else [s]:
                d.text((x, y), c, font=font, fill=fill, anchor="lt" if not track else "ls")
                x += d.textlength(c, font=font) + track

        if where == "over":
            centred(by, at, small, by_ink, img.width * .008)
            at += img.width * .055
        for s in lines:
            centred(s, at, f, ink)
            at += line
        if where == "under":
            centred(by, at + img.width * .055, small, by_ink, img.width * .008)
        sheet.paste(img.resize((cw, ch), Image.LANCZOS), (i % 4 * cw, i // 4 * ch))
    small_print(sheet)
    sheet.save(out / "covers.webp", quality=84)


INK, PAPER, NAVY, RED, GRAPHITE = (24, 27, 34), (246, 246, 241), (27, 46, 84), (150, 32, 38), (86, 88, 94)


def face(style, size):
    """Type at an exact pixel size, for the sheet under the covers."""
    if style in HANDS:
        return ImageFont.truetype(str(HERE / "fonts" / f"{HANDS[style]}.woff"), size)
    return ImageFont.truetype(f"{LIB}{style}.ttf", size)


def call_numbers(kind, k, count):
    """The two lines on a spine label: number, then the author's letters."""
    names = "ABR AND BAK BEL BRO CAR CHE COL DAV DIA ELL ERD FAL FRE GAR GON HAN HER HOL HUR JAC JOH KEN KIM LAR LEE LIN MAR MCK MOR NGU OLS OYE PAT PER RAM REY ROB SAN SCH SMI STE TAN THO TOR VAN WAL WIL".split()
    pick = random.Random(f"{kind}{k}")
    if kind == "fic":
        return "FIC", names[k * len(names) // count]
    if kind == "gn":
        return "741.5", names[k * len(names) // count]
    lo, span = ((0, 200, 400, 600, 800, 900)[int(kind)], (200, 200, 200, 200, 100, 100)[int(kind)])
    n = lo + span * (k + pick.random() * .9) / count
    return (f"{int(n):03}" if pick.random() < .62 else f"{n:05.1f}"), pick.choice(names)


def small_print(sheet):
    """The type and handwriting on the room's small paper goods: spine
    labels, the yearbooks' spines, shelf cards, homework. Words only; the
    navy weave beside them is Paul's navy-fabric.jpg."""
    d = ImageDraw.Draw(sheet)

    def cell(name, fill=PAPER):
        x, y, w, h = PRINTS[name]
        img = Image.new("RGB", (w * 3, h * 3), fill)
        return img, ImageDraw.Draw(img), w * 3, h * 3

    def put(name, img):
        x, y, w, h = PRINTS[name]
        sheet.paste(img.resize((w, h), Image.LANCZOS), (x, y))

    for kind, count in CALLS:
        for k in range(count):
            x, y, w, h = call_box(kind, k)
            img = Image.new("RGB", (w * 4, h * 4), (241, 240, 232))
            p = ImageDraw.Draw(img)
            number, letters = call_numbers(kind, k, count)
            size = 58 if len(number) <= 3 else 41
            p.text((w * 2, h * .92), number, font=face("Sans-Bold", size), fill=INK, anchor="mm")
            p.text((w * 2, h * 1.98), letters, font=face("Sans-Bold", 54), fill=INK, anchor="mm")
            pick = random.Random(k + 7 * len(kind))
            for j in range(26):
                if pick.random() < .62:
                    p.line([(w * 2 - 52 + 4 * j, h * 2.95), (w * 2 - 52 + 4 * j, h * 3.6)], fill=INK, width=pick.choice((2, 3)))
            sheet.paste(img.resize((w, h), Image.LANCZOS), (x, y))

    themes = ("Off the Map", "2K", "Say It Loud", "Then & Now", "Under One Roof", "Unwritten", "Out Loud", "Keep the Light On",
              "In Our Element", "No Filter", "Hold That Thought", "Ten Below", "Right Here", "Turn the Page", "Snow Day", "All of the Above", "This Is Us",
              "In the Margins", "Same Hall, New Names", "Wide Open", "Loud & Clear", "Our Year Apart", "Still Here", "Back in the Room", "Now Playing", "In Full Color", "Page One", "One More Chapter")
    grounds = ((27, 46, 84), (236, 235, 228), (124, 28, 36), (27, 46, 84), (32, 34, 40), (160, 164, 170))
    for i, year in enumerate(YEARS):
        x, y, w, h = year_box(year)
        img = Image.new("RGB", (h * 3, w * 3), grounds[(i * 5 + i // 6) % len(grounds)])
        p = ImageDraw.Draw(img)
        base = img.getpixel((0, 0))
        light = sum(base) > 400
        ink, trim = (NAVY, RED) if light else ((243, 240, 228), (201, 206, 214))
        # Set along the spine, then turned to read downward.
        W, H = img.size
        p.text((W * .045, H / 2), "YEARBOOK" if i % 3 else "THE YEARBOOK", font=face("Sans-Bold" if i % 2 else "Serif-Bold", 44), fill=ink, anchor="lm")
        p.text((W * .47, H / 2), themes[i], font=face("Serif-Italic" if i % 2 else "Sans-Regular", 38), fill=trim, anchor="mm")
        for u in (.028, .735):
            p.line([(W * u, 10), (W * u, H - 10)], fill=trim, width=5)
        img = img.transpose(Image.Transpose.ROTATE_270)
        p = ImageDraw.Draw(img)
        # The year across the foot, as every yearbook has it.
        p.text((img.width / 2, img.height * .845), str(year)[:2], font=face("Sans-Bold", 82), fill=ink, anchor="mm")
        p.text((img.width / 2, img.height * .912), str(year)[2:], font=face("Sans-Bold", 82), fill=ink, anchor="mm")
        a = np.asarray(img, np.float32)
        u = np.linspace(-1, 1, a.shape[1])
        a = a * (1 - .5 * u ** 4 + .10 * np.exp(-((u + .5) / .2) ** 2))[None, :, None]
        sheet.paste(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((w, h), Image.LANCZOS), (x, y))

    x, y, w, h = PRINTS["weave"]
    sheet.paste(photo("navy-fabric.jpg").resize((w, h), Image.LANCZOS), (x, y))

    # The game's own name on its lid, in its own tiles.
    img, p, W, H = cell("wordsmith", (198, 96, 38))
    p.rectangle([W * .03, H * .05, W * .97, H * .95], outline=(246, 232, 204), width=9)
    tile = W * .092
    for k, c in enumerate("WORDSMITH"):
        cx, cy = W * .5 + (k - 4) * tile * 1.06, H * .44 + (k % 3 - 1) * 7
        p.rounded_rectangle([cx - tile / 2, cy - tile / 2, cx + tile / 2, cy + tile / 2], 12, fill=(244, 230, 200), outline=(150, 112, 62), width=4)
        p.text((cx, cy - 4), c, font=face("Serif-Bold", 62), fill=(58, 40, 26), anchor="mm")
        p.text((cx + tile * .36, cy + tile * .32), str((4, 1, 1, 2, 1, 3, 1, 1, 4)[k]), font=face("Sans-Regular", 17), fill=(58, 40, 26), anchor="mm")
    p.text((W / 2, H * .74), "THE GAME OF GOOD WORDS   ·   2 TO 4 PLAYERS", font=face("Sans-Bold", 29), fill=(250, 238, 214), anchor="mm")
    put("wordsmith", img)

    img, p, W, H = cell("tape", (226, 216, 188))
    p.text((W / 2, H / 2), "LIBRARY AIDES 05–06", font=face("marker", 84), fill=(28, 28, 34), anchor="mm")
    put("tape", img)
    img, p, W, H = cell("pencil", (205, 200, 188))
    p.text((W / 2, H * .33), "K + J, finish by", font=face("loose", 98), fill=(92, 92, 98), anchor="mm")
    p.text((W / 2, H * .70), "graduation!!", font=face("loose", 98), fill=(92, 92, 98), anchor="mm")
    put("pencil", img)
    for name, words in (("top-new", "NEW THIS MONTH"), ("top-years", "YEARBOOKS  1999 – 2026"), ("top-graphic", "GRAPHIC NOVELS")):
        img, p, W, H = cell(name, NAVY)
        size = 100
        while p.textlength(words, font=face("Sans-Bold", size)) > W * .88:
            size -= 2
        p.text((W / 2, H / 2), words, font=face("Sans-Bold", size), fill=(246, 245, 238), anchor="mm")
        put(name, img)
    img, p, W, H = cell("tent")
    p.rectangle([0, 0, W, H * .13], fill=RED)
    p.text((W / 2, H * .36), "Add a piece,", font=face("Serif-Bold", 132), fill=NAVY, anchor="mm")
    p.text((W / 2, H * .58), "take a breath.", font=face("Serif-Bold", 132), fill=NAVY, anchor="mm")
    p.text((W / 2, H * .82), "Please leave the puzzle on the table.", font=face("Sans-Regular", 45), fill=GRAPHITE, anchor="mm")
    put("tent", img)

    # What the class was doing when they were sent out: a source check, one
    # copy hardly started, one half done, one finished; and other homework.
    answers = (
        (),
        ("a museum website", "2019, to go with", "an exhibit"),
        ("state historical society", "2011. to teach people", "about the 1940 storm", "yes: 2 newspapers", "+ a diary"),
    )
    for n, lines in enumerate(answers):
        img, p, W, H = cell(f"work-{n}")
        p.text((W * .08, H * .07), "SOURCE CHECK", font=face("Sans-Bold", 58), fill=INK, anchor="lm")
        p.text((W * .08, H * .125), "Name ____________________   Pd ____", font=face("Sans-Regular", 28), fill=GRAPHITE, anchor="lm")
        p.line([(W * .08, H * .155), (W * .92, H * .155)], fill=INK, width=5)
        row = 0
        for q, (ask, room) in enumerate((("1.  Who made it?", 1), ("2.  When? Why?", 2), ("3.  Can you check it somewhere else?", 2))):
            y0 = H * (.21 + .235 * q)
            p.text((W * .08, y0), ask, font=face("Sans-Bold", 37), fill=INK, anchor="lm")
            for j in range(3):
                p.line([(W * .12, y0 + 78 + 62 * j), (W * .92, y0 + 78 + 62 * j)], fill=(176, 182, 192), width=3)
                if j < room and row < len(lines):
                    p.text((W * .13, y0 + 60 + 62 * j), lines[row], font=face(("round", "loose", "round")[n], 60), fill=((30, 48, 120), (30, 48, 120), (60, 60, 66))[n], anchor="lm")
                    row += 1
        put(f"work-{n}", img)
    img, p, W, H = cell("work-3")
    p.text((W * .08, H * .07), "PRACTICE 4.3", font=face("Serif-Bold", 56), fill=INK, anchor="lm")
    p.text((W * .08, H * .12), "Solve for x. Show your work.", font=face("Serif-Italic", 34), fill=GRAPHITE, anchor="lm")
    sums = (("3x + 7 = 25", "x = 6"), ("5(x − 2) = 40", "x = 10"), ("x² = 81", "x = ±9"), ("2x − 9 = x + 4", "x = 13"), ("4x² − 36 = 0", ""), ("(x + 1)(x − 6) = 0", ""))
    for q, (ask, reply) in enumerate(sums):
        x0, y0 = W * (.08 + .46 * (q % 2)), H * (.21 + .25 * (q // 2))
        p.text((x0, y0), f"{q + 1}.  {ask}", font=face("Serif-Regular", 38), fill=INK, anchor="lm")
        if reply:
            p.text((x0 + 60, y0 + 100), reply, font=face("round", 66), fill=(66, 66, 72), anchor="lm")
    put("work-3", img)
    img, p, W, H = cell("notes", (250, 249, 240))
    for j in range(17):
        p.line([(0, 90 + 58 * j), (W, 90 + 58 * j)], fill=(178, 200, 224), width=3)
    p.line([(W * .13, 0), (W * .13, H)], fill=(214, 130, 134), width=3)
    for j, words in enumerate(("Gilded Age: railroads", "- who got rich? who paid?", "- grain prices (farmers!!)", "", "reform:", "- 1887, first real rule", "- look up: Grange", "", "ask about essay length")):
        p.text((W * .16, 74 + 58 * j), words, font=face("loose", 64), fill=(36, 52, 118), anchor="lm")
    put("notes", img)


def surfaces(out):
    """The four pictures that repeat across whole surfaces, each its own
    texture (daylight.js). The carpet is 4 x 4 tiles of 60 cm. The chair
    cloth keeps the eight columns of triangles that repeat, the ninth being
    odd: 40 x 45 cm, each column's line whole at the right edge. The other
    two are read as numbers, not seen: levels stretched to use the whole
    range."""
    photo("carpet-3.jpg").save(out / "carpet.webp", quality=74)
    photo("chair-fabric.jpg").crop((12, 0, 1831, 2048)).resize((910, 1024), Image.LANCZOS).save(out / "chair-cloth.webp", quality=74)
    marks = np.asarray(photo("smudges.jpg").convert("L").resize((1024, 1024), Image.LANCZOS), np.float32)
    Image.fromarray(np.clip((marks - 4) * 5, 0, 255).astype(np.uint8)).save(out / "smudges.webp", quality=74)
    wall = np.asarray(photo("painted-wall.jpg").convert("L").resize((1024, 1024), Image.LANCZOS), np.float32)
    Image.fromarray(np.clip((wall - wall.mean()) * 4 + 128, 0, 255).astype(np.uint8)).save(out / "wall.webp", quality=70)


def repaint(keys):
    """Repaint only these cells of the atlas (the posters' grain differs
    from run to run, so a full run touches cells that didn't change)."""
    atlas = Image.open(HERE / "materials.png").convert("RGB")
    for key in keys:
        u0, v0, u1, v1 = UV[key]
        box = (round(u0 * SIZE), round((1 - v1) * SIZE), round(u1 * SIZE), round((1 - v0) * SIZE))
        atlas.paste(globals()[key]().resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS), box[:2])
    atlas.save(HERE / "materials.png")
    atlas.save(ROOT / "assets/media/materials.webp", quality=88)


def main():
    atlas = Image.new("RGB", (SIZE, SIZE), (128, 128, 128))

    def put(uv, art):
        u0, v0, u1, v1 = uv
        box = (round(u0 * SIZE), round((1 - v1) * SIZE), round(u1 * SIZE), round((1 - v0) * SIZE))
        atlas.paste(art.resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS), box[:2])

    # Ceiling: two by two 61 cm tiles
    # (the T-bar grid is geometry, shell.py). Wall: the 1.6 x 0.8 m block
    # picture stacked two high, 1.6 m square.
    put(UV["papers"], papers())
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
    atlas.save(out / "materials.webp", quality=88)  # 92 pushed the offline file past 30 MB
    west_view().save(out / "west.webp", quality=86)
    jigsaw_pictures(out)
    surfaces(out)
    covers(out)
    print("painted", out)


if __name__ == "__main__":
    # `paint.py papers signs` repaints just those cells; `surfaces` just
    # the repeating textures.
    import sys

    wanted = sys.argv[1:]
    if "covers" in wanted:
        covers(ROOT / "assets/media")
        wanted.remove("covers")
        if not wanted:
            sys.exit()
    if "surfaces" in wanted:
        surfaces(ROOT / "assets/media")
        wanted.remove("surfaces")
        if not wanted:
            sys.exit()
    repaint(wanted) if wanted else main()
