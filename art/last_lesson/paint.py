"""Printed art for The Last Lesson, drawn from scratch.

    python3 art/last_lesson/paint.py

Writes art/last_lesson/materials.png (the room's art atlas, with the kit's
walnut swatch kept in the same quadrant so `timber()` still works),
art/last_lesson/snow.png (the schoolyard seen through the windows) and
assets/lesson/map.webp (the pull-down map at reading size).

land.png is the GLOBE 1 km land mask (NOAA, public domain) reduced to
4096 x 2048, equirectangular, north up, 180 W on the left.
"""

import random
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

from layout import UV

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
LIB = "/usr/share/fonts/truetype/liberation/Liberation"

# Cities on the map. The postcard sends the player to one of them; the
# globe takes its latitude and longitude to the nearest ten degrees.
CITIES = [
    ("Reykjavik", 64.1, -21.9),
    ("Anchorage", 61.2, -149.9),
    ("Tokyo", 35.7, 139.7),
    ("Cairo", 30.0, 31.2),
    ("Bombay", 19.1, 72.9),
    ("Honolulu", 21.3, -157.9),
    ("Nairobi", -1.3, 36.8),
    ("Lima", -12.0, -77.0),
    ("Rio de Janeiro", -22.9, -43.2),
    ("Cape Town", -33.9, 18.4),
    ("Sydney", -33.9, 151.2),
    ("Wellington", -41.3, 174.8),
    ("London", 51.5, -0.1),
    ("New York", 40.7, -74.0),
    ("Minneapolis", 45.0, -93.3),
    ("Moscow", 55.8, 37.6),
    ("Peking", 39.9, 116.4),
    ("Buenos Aires", -34.6, -58.4),
]


def font(style, size):
    return ImageFont.truetype(f"{LIB}{style}.ttf", size)


def grain(img, amount, seed=1, scale=1):
    rng = np.random.default_rng(seed)
    w, h = img.size
    n = rng.normal(0, 1, (h // scale + 1, w // scale + 1)).astype(np.float32)
    n = np.kron(n, np.ones((scale, scale), np.float32))[:h, :w]
    a = np.asarray(img).astype(np.float32)
    a *= 1 + amount * n[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def blotch(img, amount, seed=2, blur=60):
    """Low-frequency staining for old paper and card."""
    rng = np.random.default_rng(seed)
    w, h = img.size
    n = rng.random((h // 16 + 1, w // 16 + 1)).astype(np.float32)
    n = Image.fromarray((n * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    n = np.asarray(n.filter(ImageFilter.GaussianBlur(blur // 4))).astype(np.float32) / 255
    a = np.asarray(img).astype(np.float32)
    a *= (1 - amount) + amount * 2 * n[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def world_map(w, h):
    """An old classroom wall map: pastel land, graticule every 10 degrees."""
    land = Image.open(HERE / "land.png").convert("L").resize((w, h), Image.LANCZOS)
    sea = (176, 201, 190)
    paper = (232, 214, 170)
    img = Image.new("RGB", (w, h), sea)
    # Sea depth: a darker band offshore.
    near = land.filter(ImageFilter.MaxFilter(max(3, w // 400 * 2 + 1))).filter(ImageFilter.GaussianBlur(w / 300))
    shade = Image.new("RGB", (w, h), (196, 216, 204))
    img = Image.composite(shade, img, near)
    # Land in a few soft tones, like hand-tinted plates.
    rng = np.random.default_rng(5)
    tint = rng.random((9, 18))
    tint = Image.fromarray((tint * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    tint = np.asarray(tint.filter(ImageFilter.GaussianBlur(w / 80))).astype(np.float32) / 255
    tones = np.array([(229, 205, 152), (214, 196, 150), (228, 190, 160), (206, 206, 158)], np.float32)
    k = np.clip(tint * 3.99, 0, 3.99)
    lo = tones[k.astype(int)]
    hi = tones[np.minimum(k.astype(int) + 1, 3)]
    f = (k - k.astype(int))[..., None]
    land_rgb = Image.fromarray((lo * (1 - f) + hi * f).astype(np.uint8))
    img = Image.composite(land_rgb, img, land)
    coast = ImageChops.subtract(land.filter(ImageFilter.MaxFilter(3)), land.filter(ImageFilter.MinFilter(3)))
    img = Image.composite(Image.new("RGB", (w, h), (92, 70, 48)), img, coast)
    d = ImageDraw.Draw(img)
    s = w / 2048
    line = (120, 96, 72)
    for lat in range(-80, 90, 10):
        y = (90 - lat) / 180 * h
        d.line([(0, y), (w, y)], fill=line, width=max(1, round(2 * s if lat == 0 else 1 * s)))
    for lon in range(-170, 180, 10):
        x = (lon + 180) / 360 * w
        d.line([(x, 0), (x, h)], fill=line, width=max(1, round(2 * s if lon == 0 else 1 * s)))
    small = font("Serif-Bold", round(19 * s))
    for lat in range(-80, 90, 10):
        y = (90 - lat) / 180 * h
        label = "0°" if lat == 0 else f"{abs(lat)}°{'N' if lat > 0 else 'S'}"
        for x in (6 * s, w - 6 * s):
            d.text((x, y - 3 * s), label, font=small, fill=(70, 50, 34), anchor="ls" if x < w / 2 else "rs")
    for lon in range(-160, 180, 20):
        x = (lon + 180) / 360 * w
        label = "0°" if lon == 0 else f"{abs(lon)}°{'E' if lon > 0 else 'W'}"
        for y in (6 * s, h - 6 * s):
            d.text((x + 4 * s, y), label, font=small, fill=(70, 50, 34), anchor="lt" if y < h / 2 else "lb")
    city = font("Serif-Italic", round(23 * s))
    for name, lat, lon in CITIES:
        x = (lon + 180) / 360 * w
        y = (90 - lat) / 180 * h
        r = 5 * s
        d.ellipse([x - r, y - r, x + r, y + r], fill=(150, 30, 24), outline=(60, 20, 10), width=max(1, round(s)))
        left = lon > 140
        d.text(
            (x - 9 * s if left else x + 9 * s, y - 2 * s),
            name,
            font=city,
            fill=(40, 26, 18),
            anchor="rm" if left else "lm",
            stroke_width=max(1, round(2 * s)),
            stroke_fill=(236, 222, 186),
        )
    # Title cartouche in the South Pacific.
    title = font("Serif-Bold", round(44 * s))
    sub = font("Serif-Italic", round(22 * s))
    cx, cy = 0.255 * w, 0.79 * h
    d.rectangle([cx - 230 * s, cy - 52 * s, cx + 230 * s, cy + 52 * s], fill=paper, outline=(80, 60, 40), width=round(3 * s))
    d.rectangle([cx - 222 * s, cy - 44 * s, cx + 222 * s, cy + 44 * s], outline=(80, 60, 40), width=max(1, round(s)))
    d.text((cx, cy - 10 * s), "THE WORLD", font=title, fill=(52, 36, 24), anchor="mm")
    d.text((cx, cy + 27 * s), "Latitude and Longitude  ·  School Edition 1946", font=sub, fill=(52, 36, 24), anchor="mm")
    img = blotch(img, 0.12, 7, 80)
    img = grain(img, 0.035, 3)
    return img


def strip(w, h, letters):
    """The alphabet border above the chalkboard: print and cursive."""
    img = Image.new("RGB", (w, h), (34, 64, 52))
    d = ImageDraw.Draw(img)
    cell = w / len(letters)
    big = font("Serif-Bold", int(h * 0.42))
    hand = font("Serif-BoldItalic", int(h * 0.36))
    for i, ch in enumerate(letters):
        x = cell * i
        d.rectangle([x + 3, 4, x + cell - 3, h - 4], fill=(236, 228, 206))
        d.line([(x + 6, h * 0.5), (x + cell - 6, h * 0.5)], fill=(176, 64, 56), width=2)
        d.text((x + cell * 0.5, h * 0.27), ch + ch.lower(), font=big, fill=(28, 28, 32), anchor="mm")
        d.text((x + cell * 0.5, h * 0.74), ch + ch.lower(), font=hand, fill=(30, 50, 110), anchor="mm")
    return grain(img, 0.03, 4)


def poster(w, h, heading, lines, *, ground=(236, 226, 198), ink=(40, 32, 26), accent=(150, 40, 32), size=None, seed=1):
    img = Image.new("RGB", (w, h), ground)
    d = ImageDraw.Draw(img)
    d.rectangle([10, 10, w - 10, h - 10], outline=accent, width=6)
    d.text((w / 2, 70), heading, font=font("Serif-Bold", int(w * 0.075)), fill=accent, anchor="mm")
    size = size or int(w * 0.052)
    body = font("Serif-Regular", size)
    y = 130
    for line in lines:
        d.text((44, y), line, font=body, fill=ink)
        y += size * 1.45
    return grain(blotch(img, 0.1, seed, 40), 0.03, seed)


def times_table(w, h):
    img = Image.new("RGB", (w, h), (230, 222, 196))
    d = ImageDraw.Draw(img)
    d.rectangle([8, 8, w - 8, h - 8], outline=(30, 60, 110), width=6)
    d.text((w / 2, 46), "MULTIPLICATION", font=font("Serif-Bold", 42), fill=(30, 60, 110), anchor="mm")
    cell = (w - 60) / 13
    f = font("Sans-Bold", 22)
    for r in range(13):
        for c in range(13):
            x = 30 + c * cell
            y = 84 + r * (h - 110) / 13
            v = "×" if r == c == 0 else str(c if r == 0 else r if c == 0 else r * c)
            if r == 0 or c == 0:
                d.rectangle([x, y, x + cell - 2, y + (h - 110) / 13 - 2], fill=(200, 210, 222))
            d.text((x + cell / 2, y + (h - 110) / 26), v, font=f, fill=(30, 30, 40), anchor="mm")
    return grain(blotch(img, 0.1, 8, 40), 0.03, 9)


def calendar(w, h):
    img = Image.new("RGB", (w, h), (238, 230, 210))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, w, 120], fill=(150, 36, 40))
    d.text((w / 2, 60), "FEBRUARY 1957", font=font("Serif-Bold", 56), fill=(250, 240, 220), anchor="mm")
    head = font("Sans-Bold", 24)
    num = font("Serif-Bold", 40)
    cw = (w - 40) / 7
    for i, day in enumerate("SUN MON TUE WED THU FRI SAT".split()):
        d.text((20 + cw * (i + 0.5), 150), day, font=head, fill=(80, 60, 50), anchor="mm")
    # 1 February 1957 was a Friday.
    for n in range(1, 29):
        k = n + 4
        r, c = divmod(k, 7)
        x = 20 + cw * c
        y = 175 + r * 64
        d.rectangle([x + 2, y, x + cw - 2, y + 60], outline=(170, 150, 130), width=2)
        d.text((x + 10, y + 6), str(n), font=num, fill=(40, 30, 28))
        if n < 15:
            d.line([(x + 8, y + 54), (x + cw - 8, y + 6)], fill=(60, 60, 140), width=4)
        if n == 15:
            d.ellipse([x + 2, y - 2, x + cw - 2, y + 62], outline=(170, 20, 20), width=5)
    return grain(blotch(img, 0.08, 10, 40), 0.03, 11)


def honour_roll(w, h):
    """Walnut board with gilt names. 1947 has been left blank."""
    img = Image.new("RGB", (w, h), (78, 44, 24))
    img = grain(blotch(img, 0.25, 12, 30), 0.06, 13, 2)
    d = ImageDraw.Draw(img)
    gold = (226, 186, 104)
    d.rectangle([14, 14, w - 14, h - 14], outline=gold, width=4)
    d.text((w / 2, 62), "SPELLING CHAMPIONS", font=font("Serif-Bold", 40), fill=gold, anchor="mm")
    d.text((w / 2, 104), "Pine Hollow School  ·  County Bee", font=font("Serif-Italic", 24), fill=gold, anchor="mm")
    names = [
        ("1938", "Harold Brandt"),
        ("1939", "Edna Sorensen"),
        ("1940", "Louis Marchetti"),
        ("1941", "Agnes Whitcombe"),
        ("1942", "Clarence Dahl"),
        ("1943", "Mabel Iverson"),
        ("1944", "Doris Kaminski"),
        ("1945", "Arthur Bell"),
        ("1946", "June Halvorsen"),
        ("1947", ""),
        ("1948", "Frank Olafsson"),
        ("1949", "Betty Nakamura"),
        ("1950", "George Lindahl"),
        ("1951", "Rose Petrakis"),
        ("1952", "Eugene Haldane"),
        ("1953", "Carol Swenson"),
        ("1954", "Daniel Okonkwo"),
        ("1955", "Shirley Moen"),
        ("1956", "Paul Ferraro"),
    ]
    f = font("Serif-Regular", 25)
    y = 142
    for year, name in names:
        d.text((60, y), year, font=f, fill=gold)
        if name:
            d.text((150, y), name, font=f, fill=gold)
        else:
            # Scraped gilt: the name was taken off.
            for i in range(9):
                x = 150 + i * 22
                d.line([(x, y + 14), (x + 16, y + 10)], fill=(140, 104, 60), width=3)
        y += 37
    return img


def bulletin(w, h):
    """Cork board with pinned notices."""
    rng = random.Random(14)
    base = Image.new("RGB", (w, h), (168, 118, 72))
    base = grain(base, 0.18, 15, 2)
    base = blotch(base, 0.18, 16, 30)
    d = ImageDraw.Draw(base)
    d.rectangle([0, 0, w - 1, h - 1], outline=(70, 44, 24), width=18)

    def card(x, y, cw, ch, color, heading, lines, size=24, tilt=0):
        c = Image.new("RGB", (cw, ch), color)
        cd = ImageDraw.Draw(c)
        cd.text((cw / 2, 34), heading, font=font("Serif-Bold", size + 6), fill=(30, 24, 20), anchor="mm")
        yy = 70
        for line in lines:
            cd.text((cw / 2, yy), line, font=font("Serif-Regular", size), fill=(40, 34, 30), anchor="mm")
            yy += size * 1.35
        c = grain(c, 0.03, rng.randrange(99))
        c = c.rotate(tilt, expand=True, fillcolor=(0, 0, 0))
        mask = Image.new("L", (cw, ch), 255).rotate(tilt, expand=True)
        base.paste(c, (x, y), mask)
        px = x + c.size[0] // 2
        d.ellipse([px - 8, y + 6, px + 8, y + 22], fill=(190, 30, 30), outline=(90, 10, 10))

    card(40, 40, 460, 300, (242, 236, 218), "NOTICE", [
        "Pine Hollow School closes", "Friday, 15 February 1957.", "Demolition at dawn by", "Hollow County Wrecking Co.", "(foreman W. Pruitt)",
    ], size=22, tilt=-2)
    card(530, 50, 440, 260, (236, 226, 160), "LOST & FOUND", [
        "One red mitten", "A harmonica", "Ask Mr. Gustafson",
    ], tilt=3)
    card(60, 380, 420, 280, (214, 228, 238), "COUNTY SPELLING BEE", [
        "Saturday 7 June 1947", "Grange Hall, 2 o'clock", "Good luck, Ruth & Walter!",
    ], tilt=2)
    card(510, 350, 470, 320, (242, 236, 218), "CLASS OF '47", [
        "Time capsule to be", "opened June 1957.", "Location: TOP SECRET!", "(Don't bother asking.)",
    ], tilt=-3)
    card(170, 700, 360, 260, (236, 214, 214), "BOOK FAIR", [
        "Return all library", "books before the", "last day!",
    ], tilt=4)
    card(560, 710, 400, 250, (242, 236, 218), "BELL DRILL", [
        "Three rings: line up.", "Four rings: indoors.", "Five rings: home time.",
    ], tilt=-1)
    return base


def schoolyard(w, h):
    """A snowy night outside: moon, pines, fence and a far farmhouse light.
    Seen through the windows with parallax, so it is drawn wide."""
    rng = np.random.default_rng(21)
    y = np.linspace(0, 1, h)[:, None]
    top = np.array([10, 16, 34], np.float32)
    low = np.array([44, 58, 86], np.float32)
    sky = top + (low - top) * (y ** 1.6)[..., None]
    sky = np.broadcast_to(sky, (h, w, 3)).copy()
    # Moon glow.
    mx, my = 0.68 * w, 0.2 * h
    xx, yy = np.meshgrid(np.arange(w), np.arange(h))
    dist = np.hypot(xx - mx, yy - my) / h
    sky += (np.exp(-dist * 9) * 70)[..., None] * np.array([0.8, 0.86, 1.0])
    stars = rng.random((h, w)) > 0.9993
    sky[stars & (y[:, 0, None] < 0.55)] = 210
    img = Image.fromarray(np.clip(sky, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    r = 0.035 * h
    d.ellipse([mx - r, my - r, mx + r, my + r], fill=(236, 238, 226))
    horizon = 0.62 * h
    # Far hills and the treeline.
    pts = [(0, h)]
    for i in range(0, w + 1, 8):
        pts.append((i, horizon - 18 - 22 * sin(i / w * 7.1) - 10 * sin(i / w * 23)))
    pts.append((w, h))
    d.polygon(pts, fill=(58, 70, 92))
    draw = [d]
    def pine(x, base, height, color):
        d = draw[0]
        d.rectangle([x - height * 0.03, base - height * 0.15, x + height * 0.03, base], fill=(30, 26, 30))
        for k in range(6):
            t = k / 6
            wid = height * (0.36 - 0.05 * k)
            yb = base - height * (0.1 + t * 0.8)
            d.polygon([(x - wid, yb), (x + wid, yb), (x, yb - height * 0.32)], fill=color)
            # Moonlit snow along each tier, heavier on the moon side.
            d.polygon(
                [(x - wid * 0.2, yb - height * 0.25), (x + wid * 0.95, yb - 1), (x + wid * 0.4, yb - 1)],
                fill=(92, 104, 126),
            )
    pr = random.Random(22)
    for i in range(110):
        x = pr.uniform(0, w)
        hgt = pr.uniform(0.06, 0.13) * h
        pine(x, horizon - 4 + pr.uniform(-6, 8), hgt, (26, 40, 46))
    # Snowfield.
    field = np.asarray(img).astype(np.float32)
    snow = np.array([150, 162, 186], np.float32)
    ground = (y[:, 0] > horizon / h)
    shade = 0.75 + 0.35 * (y[:, 0] - horizon / h) / (1 - horizon / h)
    keep = field.sum(axis=2) < 150  # trees already drawn on the field
    snowy = (snow * shade[:, None])[:, None, :] * np.ones((1, w, 1), np.float32)
    drift = np.asarray(blotch(Image.new("RGB", (w, h), (128, 128, 128)), 0.5, 24, 120)).astype(np.float32) / 128
    snowy *= 0.86 + 0.14 * drift
    mask = ground[:, None] & ~keep
    field[mask] = snowy[mask]
    img = Image.fromarray(np.clip(field, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    draw[0] = d
    for i in range(7):
        x = pr.choice([pr.uniform(0, 0.38), pr.uniform(0.6, 1)]) * w
        pine(x, horizon + pr.uniform(60, 140), pr.uniform(0.22, 0.32) * h, (22, 36, 40))
    # Farmhouse with one lit window, far off.
    fx, fy = 0.22 * w, horizon + 6
    d.polygon([(fx - 40, fy), (fx + 40, fy), (fx + 40, fy - 40), (fx, fy - 70), (fx - 40, fy - 40)], fill=(30, 30, 38))
    d.rectangle([fx - 12, fy - 32, fx + 2, fy - 18], fill=(255, 196, 110))
    # A rail fence in the yard and the flagpole.
    for i in range(0, w, 120):
        d.rectangle([i, horizon + 70, i + 8, horizon + 150], fill=(40, 36, 40))
    d.line([(0, horizon + 92), (w, horizon + 92)], fill=(48, 44, 48), width=6)
    d.line([(0, horizon + 126), (w, horizon + 126)], fill=(48, 44, 48), width=6)
    d.line([(0.47 * w, horizon + 140), (0.47 * w, horizon - 260)], fill=(70, 70, 80), width=7)
    d.ellipse([0.47 * w - 9, horizon - 270, 0.47 * w + 9, horizon - 252], fill=(110, 110, 120))
    img = img.filter(ImageFilter.GaussianBlur(1.8))
    return grain(img, 0.02, 23)


def wood_swatch(size):
    kit = Image.open(ROOT / "art/kit/materials.png").convert("RGB")
    w, h = kit.size
    return kit.crop((w // 2, h // 2, w, h)).resize((size, size), Image.LANCZOS)


def class_photo(w, h):
    """Class of '47 in three rows, sepia, faces left as soft ovals."""
    img = Image.new("RGB", (w, h), (196, 172, 130))
    d = ImageDraw.Draw(img)
    rng = random.Random(30)
    d.rectangle([0, 0, w, h * 0.55], fill=(150, 128, 98))
    for row, (yy, n, scale) in enumerate([(0.36, 7, 1.0), (0.55, 7, 1.08), (0.76, 6, 1.18)]):
        for i in range(n):
            x = w * (0.1 + 0.8 * (i + (0.5 if n == 6 else 0)) / 6.6) + rng.uniform(-5, 5)
            y = h * yy
            s = 26 * scale
            coat = rng.choice([(70, 54, 40), (92, 74, 54), (120, 96, 70), (60, 50, 44)])
            d.rounded_rectangle([x - s * 1.1, y + s * 0.8, x + s * 1.1, y + s * 3.2], radius=12, fill=coat)
            d.ellipse([x - s * 0.62, y - s * 0.8, x + s * 0.62, y + s * 0.85], fill=(214, 186, 146))
            d.chord([x - s * 0.7, y - s * 0.95, x + s * 0.7, y + s * 0.4], 180, 360, fill=rng.choice([(60, 44, 30), (110, 80, 50), (40, 30, 24), (150, 120, 70)]))
    d.rectangle([0, h * 0.9, w, h], fill=(236, 226, 200))
    d.text((w / 2, h * 0.95), "Pine Hollow School  ·  Class of 1947  ·  Miss E. Avery", font=font("Serif-Italic", 26), fill=(60, 44, 30), anchor="mm")
    img = img.filter(ImageFilter.GaussianBlur(2.2))
    img = blotch(img, 0.2, 31, 40)
    return grain(img, 0.05, 32)


def spines(w, h):
    """Cloth book spines: rows of colours with gilt bands, for shelves."""
    img = Image.new("RGB", (w, h), (40, 30, 24))
    d = ImageDraw.Draw(img)
    rng = random.Random(40)
    colours = [(110, 30, 28), (34, 60, 44), (30, 44, 80), (120, 90, 40), (70, 50, 36), (90, 70, 90), (140, 120, 90), (50, 70, 70), (150, 60, 30)]
    rows = 8
    for r in range(rows):
        x = 0
        y0, y1 = r * h / rows + 4, (r + 1) * h / rows - 4
        while x < w:
            bw = rng.randint(18, 44)
            c = rng.choice(colours)
            top = y0 + rng.randint(0, 30)
            d.rectangle([x, top, x + bw - 2, y1], fill=c)
            dark = tuple(int(v * 0.7) for v in c)
            d.line([(x, top), (x, y1)], fill=dark, width=3)
            if rng.random() < 0.7:
                gold = (200, 168, 96)
                yy = top + 16
                d.line([(x + 3, yy), (x + bw - 5, yy)], fill=gold, width=2)
                d.line([(x + 3, y1 - 16), (x + bw - 5, y1 - 16)], fill=gold, width=2)
                d.rectangle([x + 6, top + 34, x + bw - 8, top + 60], fill=tuple(int(v * 0.8) for v in c))
            if rng.random() < 0.5:
                d.rectangle([x + 5, y1 - 40, x + bw - 7, y1 - 26], fill=(226, 216, 190))
            x += bw
    return grain(img, 0.05, 41)


def main():
    size = 2048
    atlas = Image.new("RGB", (size, size), (128, 128, 128))

    def put(key, art):
        u0, v0, u1, v1 = UV[key]
        box = (round(u0 * size), round((1 - v1) * size), round(u1 * size), round((1 - v0) * size))
        atlas.paste(art.resize((box[2] - box[0], box[3] - box[1]), Image.LANCZOS), box[:2])

    big = world_map(4096, 2048)
    out = ROOT / "assets/lesson"
    out.mkdir(parents=True, exist_ok=True)
    big.resize((2400, 1200), Image.LANCZOS).save(out / "map.webp", quality=88)
    put("map", big)
    put("alpha1", strip(1300, 120, "ABCDEFGHIJKLM"))
    put("alpha2", strip(1300, 120, "NOPQRSTUVWXYZ"))
    put("rules", poster(520, 640, "OUR RULES", [
        "1. Be on time.", "2. Raise your hand.", "3. Ink stays on paper.", "4. Return every book.",
        "5. Leave the room better", "    than you found it.",
    ], seed=17))
    put("table", times_table(520, 520))
    put("calendar", calendar(520, 560))
    put("honour", honour_roll(560, 900))
    put("bulletin", bulletin(1000, 1000))
    put("photo", class_photo(1000, 1000))
    put("spines", spines(1024, 1024))
    # The kit's walnut stays in its quadrant (u .5-1, v 0-.5).
    atlas.paste(wood_swatch(size // 2), (size // 2, size // 2))
    atlas.save(HERE / "materials.png")
    atlas.save(out / "materials.webp", quality=92)
    yard = schoolyard(2048, 1024)
    yard.save(HERE / "snow.png")
    yard.save(out / "snow.webp", quality=88)
    print("painted", out)


if __name__ == "__main__":
    main()
