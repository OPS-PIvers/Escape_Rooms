"""Printed art for The Last Lesson, drawn from scratch.

    python3 art/last_lesson/paint.py

Writes art/last_lesson/materials.png (the room's art atlas, with the kit's
walnut swatch kept in the same quadrant so `timber()` still works),
assets/lesson/map.webp (the pull-down map at reading size) and the views out
of the building, cropped from the paintings in views/: yard.webp (the east
windows), oculus.webp, vent-east.webp, vent-west.webp, chute.webp and
class1947.webp (the class photograph's close-up).

land.png is the GLOBE 1 km land mask (NOAA, public domain) reduced to
4096 x 2048, equirectangular, north up, 180 W on the left.
"""

import random
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

from layout import CARDS, UV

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


# Handwriting, shared with the media center.
HANDS = ROOT / "art/media_center/fonts"
ROUNDHAND = ROOT / "assets/second_copy/fonts/PinyonScript-Regular.ttf"


def font(style, size):
    if style[0].islower():
        return ImageFont.truetype(str(HANDS / f"{style}-latin-400-normal.woff"), size)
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
    # A roundhand, as the copybooks taught it.
    hand = ImageFont.truetype(str(ROUNDHAND), int(h * 0.46))
    small = ImageFont.truetype(str(ROUNDHAND), int(h * 0.4))
    for i, ch in enumerate(letters):
        x = cell * i
        d.rectangle([x + 3, 4, x + cell - 3, h - 4], fill=(236, 228, 206))
        d.line([(x + 6, h * 0.5), (x + cell - 6, h * 0.5)], fill=(176, 64, 56), width=2)
        d.text((x + cell * 0.5, h * 0.27), ch + ch.lower(), font=big, fill=(28, 28, 32), anchor="mm")
        d.text((x + cell * 0.5, h * 0.85), ch + ch.lower(), font=small if ch in "MWN" else hand, fill=(24, 38, 92), anchor="ms", stroke_width=1, stroke_fill=(24, 38, 92))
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
    # Three figures have to fit the same square as two.
    f, narrow = font("Sans-Bold", 21), font("Sans-Bold", 16)
    for r in range(13):
        for c in range(13):
            x = 30 + c * cell
            y = 84 + r * (h - 110) / 13
            v = "×" if r == c == 0 else str(c if r == 0 else r if c == 0 else r * c)
            if r == 0 or c == 0:
                d.rectangle([x, y, x + cell - 2, y + (h - 110) / 13 - 2], fill=(200, 210, 222))
            d.text((x + cell / 2, y + (h - 110) / 26), v, font=f if len(v) < 3 else narrow, fill=(30, 30, 40), anchor="mm")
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
    d.text((w / 2, 104), "District No. 4  ·  County Bee", font=font("Serif-Italic", 24), fill=gold, anchor="mm")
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
        # The knife marks where the 1947 name was are cut in classroom.py.
        y += 37
    return img


def bulletin(w, h):
    """Cork board with the notices drawn flat at their CARDS rectangles. The
    stage lifts each notice off the cork as its own curled card with a pin,
    so the cork under a card never shows."""
    rng = random.Random(14)
    base = Image.new("RGB", (w, h), (168, 118, 72))
    base = grain(base, 0.18, 15, 2)
    base = blotch(base, 0.18, 16, 30)
    d = ImageDraw.Draw(base)
    d.rectangle([0, 0, w - 1, h - 1], outline=(70, 44, 24), width=18)
    # Old pin holes and the pale ghosts of notices taken down years ago.
    for _ in range(160):
        x, y = rng.randrange(20, w - 20), rng.randrange(20, h - 20)
        d.ellipse([x - 2, y - 2, x + 2, y + 2], fill=(92, 60, 36))
    notices = [
        ((242, 236, 218), "NOTICE", ["This building closes", "Friday, 15 February 1957.", "Demolition at dawn by", "O. Pruitt & Nephew,", "Wreckers."], 22, "Mono-Regular", "Mono-Bold"),
        ((236, 226, 160), "LOST & FOUND", ["One red mitten. A harmonica.", "MISSING: my window pole!", "Borrowed for the flag", "again? Back on its hooks,", "please. E.A."], 27, "kalam", "kalam"),
        ((214, 228, 238), "COUNTY SPELLING BEE", ["Saturday 7 June 1947", "Grange Hall, 2 o'clock", "Good luck, Ruth & Walter!"], 24, "Serif-Regular", "Serif-Bold"),
        ((242, 236, 218), "CLASS OF '47", ["Time capsule to be", "opened June 1957.", "Location: TOP SECRET!", "(Don't bother asking.)"], 28, "patrick-hand", "patrick-hand"),
        ((236, 214, 214), "BOOK FAIR", ["Return all library", "books before the", "last day!"], 28, "kalam", "kalam"),
        ((242, 236, 218), "BELL DRILL", ["Three rings: line up.", "Four rings: indoors.", "Five rings: home time."], 21, "Mono-Regular", "Mono-Bold"),
    ]
    for (x, y, cw, ch, _tilt), (color, heading, lines, size, face, bold) in zip(CARDS, notices):
        c = Image.new("RGB", (cw, ch), color)
        cd = ImageDraw.Draw(c)
        # Fountain-pen blue for what was written by hand.
        ink = (30, 38, 74) if face[0].islower() else (34, 28, 24)
        cd.text((cw / 2, 44), heading, font=font(bold, size + 6), fill=ink, anchor="mm")
        yy = 84
        for line in lines:
            cd.text((cw / 2, yy), line, font=font(face, size), fill=ink, anchor="mm")
            yy += size * (1.22 if face[0].islower() else 1.35)
        c = grain(c, 0.03, rng.randrange(99))
        # Sun-faded edges and a thumb-smudge or two.
        cd = ImageDraw.Draw(c)
        cd.rectangle([0, 0, cw - 1, ch - 1], outline=tuple(int(v * 0.9) for v in color), width=3)
        base.paste(c, (x, y))
    return base


def view(name, box=None, size=None, scale=1.0):
    """One of the paintings in views/, cropped to a window's shape.
    box is (left, top, right, bottom) as fractions of the picture."""
    img = Image.open(HERE / "views" / name).convert("RGB")
    if box:
        w, h = img.size
        img = img.crop((round(box[0] * w), round(box[1] * h), round(box[2] * w), round(box[3] * h)))
    if size:
        img = img.resize(size, Image.LANCZOS)
    if scale != 1.0:
        img = Image.fromarray(np.clip(np.asarray(img).astype(np.float32) * scale, 0, 255).astype(np.uint8))
    return img


def wood_swatch(size):
    kit = Image.open(ROOT / "art/kit/materials.png").convert("RGB")
    w, h = kit.size
    return kit.crop((w // 2, h // 2, w, h)).resize((size, size), Image.LANCZOS)


def spines(w, h):
    """A 24 × 3 strip for props.books.spine_uv: six bindings per cloth
    colour, each cell a spine 45 mm wide and 250 mm tall at true proportions.
    Titles and labels keep to the centreline, because a thinner book shows
    only the middle of its cell."""
    titles = [
        "WILD FLOWERS", "THE SECRET GARDEN", "PETER PAN", "WIND AND WEATHER",
        "RIVERS", "THE JUNGLE BOOK", "THE LITTLE PRINCE", "KING ARTHUR",
        "BIRDS OF THE NORTH", "THE WATER BABIES", "KIM", "LITTLE WOMEN",
        "A CHILD’S GARDEN", "THE GOLDEN ROAD", "MAPS AND STARS", "BLACK BEAUTY",
        "MY ÁNTONIA", "THE BLUE FAIRY BOOK", "THE ODYSSEY", "THE CALL OF THE WILD",
        "TREASURE ISLAND", "THE RAILWAY CHILDREN", "THE SEA WOLF", "THE LOST WORLD",
        "ROBIN HOOD", "THE WIND IN THE WILLOWS", "A TALE OF TWO CITIES", "RIP VAN WINKLE",
        "THE WHITE BIRCH", "FIELD NOTES", "PRAIRIE DAYS", "A BOOK OF VERSE",
        "GREAT EXPECTATIONS", "THE SNOW QUEEN", "THE TIME MACHINE", "THE BLACK ARROW",
        "ANNE OF GREEN GABLES", "UP NORTH", "THE SILVER SKATES", "ROSE IN BLOOM",
        "THE LAST OF THE MOHICANS", "THE LIGHT IN THE FOREST", "ROBINSON CRUSOE", "KILMENY",
        "THE SINGING TREE", "HOMER PRICE", "THE SWISS FAMILY", "THE WONDER BOOK",
        "SILAS MARNER", "KIDNAPPED", "HEIDI", "THE STORY OF STEAM",
        "IVANHOE", "JANE EYRE", "THE OREGON TRAIL", "WHITE FANG",
        "OLIVER TWIST", "MOBY DICK", "LITTLE MEN", "OUR NATIVE TREES",
        "LORNA DOONE", "AESOP’S FABLES", "THE PATHFINDER", "PINOCCHIO",
        "MEN OF IRON", "THE ICE AGE", "CAPTAINS COURAGEOUS", "HANS BRINKER",
        "THE FLINT KNIFE", "DAVID COPPERFIELD", "SMALL ENGINES", "THE PRAIRIE",
    ]
    colours = ["742329", "263755", "344b33", "a47631", "c4a971", "292326",
               "53344b", "974626", "365c65", "826238", "442923", "445365"]
    rows = len(titles) // 24
    cw, ch = 276, 1536  # 6144 pixels to the metre, reduced at the end
    img = Image.new("RGB", (w, h))
    for i, title in enumerate(titles):
        col, row = i % 24, i // 24
        design = col % 2 + 2 * row
        light = col // 2 in (3, 4)
        cell = Image.new("RGB", (cw, ch), "#" + colours[col // 2])
        d = ImageDraw.Draw(cell)
        foil = "#402314" if light else "#ecc680"

        def rules(*heights, wide=7):
            for y in heights:
                d.rectangle((0, y, cw, y + wide), fill=foil)

        ink, lo, hi = foil, 96, 1160
        if design == 0:
            rules(62, 78, 1408, 1424)
        elif design == 2:  # a contrasting title piece between fillets
            d.rectangle((0, 150, cw, 1130), fill="#5a2320" if light else "#1d1816")
            rules(136, 1130)
            ink, lo, hi = "#ecc680", 166, 1116
        elif design == 3:  # sewn on raised bands
            for y in (110, 1160, 1440):
                d.rectangle((0, y - 11, cw, y - 5), fill=shade(colours[col // 2], 1.35))
                d.rectangle((0, y + 5, cw, y + 12), fill=shade(colours[col // 2], 0.62))
            lo, hi = 140, 1130
        elif design == 4:
            rules(1408, wide=16)
            rules(62, wide=16)
        elif design == 5:
            rules(1424)
        face = font("Serif-Bold" if (i + row) % 2 else "Serif-Regular", 92)
        long = round(d.textlength(title, font=face))
        line = Image.new("L", (long + 8, 128))
        ImageDraw.Draw(line).text((4, 64), title, font=face, fill=255, anchor="lm")
        # A little condensed, as spine lettering is, and more if it's long.
        long = min(round(line.width * 0.84), hi - lo - 40)
        line = line.resize((long, 128), Image.LANCZOS).transpose(Image.Transpose.ROTATE_270)
        cell.paste(Image.new("RGB", line.size, ink), (cw // 2 - 64, (lo + hi - long) // 2), line)
        # The library's own label, read with the book standing up.
        d.rectangle((8, 1222, cw - 8, 1378), fill="#e5d6b3", outline="#98775a", width=4)
        mark = title.replace("THE ", "").replace("A ", "", 1 if title.startswith("A ") else 0)[:3]
        for y, words in ((1262, "F" if design % 3 else "J"), (1334, mark)):
            d.text((cw // 2, y), words, font=font("Mono-Bold", 74), fill="#2a1c10", anchor="mm")
        left, right = round(col * w / 24), round((col + 1) * w / 24)
        top, foot = round(row * h / rows), round((row + 1) * h / rows)
        img.paste(cell.resize((right - left, foot - top), Image.LANCZOS), (left, top))
    return grain(img, 0.03, 41)


def shade(colour, k):
    return tuple(min(255, round(int(colour[c:c + 2], 16) * k)) for c in (0, 2, 4))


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
    # The class photograph on the west wall; the frame is 4:3, the atlas
    # square is stretched back by the frame's shape.
    put("photo", view("class1947.webp"))
    put("spines", spines(1024, 1024))
    # The kit's walnut stays in its quadrant (u .5-1, v 0-.5).
    atlas.paste(wood_swatch(size // 2), (size // 2, size // 2))
    atlas.save(HERE / "materials.png")
    atlas.save(out / "materials.webp", quality=87, method=6)
    # Views out of the building, drawn live in front of the baked set.
    # East windows: three panes 2.0 by 2.6, a third of the painting each.
    view("schoolyard.webp").save(out / "yard.webp", quality=86)
    # The round window in the nook: the moon.
    view("moonrise.webp", (0.05, 0.0, 0.3, 1.0), (512, 512)).save(out / "oculus.webp", quality=86)
    # The attic vents: over the treetops east, the moonlit edge of the woods west.
    view("treetops.webp", (0.0, 0.45, 1.0, 1.0), (512, 282)).save(out / "vent-east.webp", quality=86)
    view("moonrise.webp", (0.7, 0.0, 0.95, 1.0), (512, 512)).save(out / "vent-west.webp", quality=86)
    # The coal chute: drifts right up against the glass.
    view("drifts.webp", (0.02, 0.0, 0.98, 1.0), (512, 266), 0.8).save(out / "chute.webp", quality=86)
    # The class photograph at reading size, for its close-up.
    view("class1947.webp").save(out / "class1947.webp", quality=86)
    print("painted", out)


if __name__ == "__main__":
    main()
