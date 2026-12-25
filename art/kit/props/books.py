"""Library books for any shelf: single books, rows spine-out and stacks.

Built on Night Shift's bound volume (room.py::volume: a page block set
back inside two boards and a rounded back) and The Last Lesson's shelf
rows (classroom.py::book_row: mixed heights, a book leaning at the end),
with the media center's printed jackets and call-number labels.

A room may register a "spines" picture (art.register): a strip of
SPINE_COLS x SPINE_ROWS printed spine designs, columns 2j and 2j+1 in jacket
colour j, each cell SPINE_T wide (art/media_center/paint.py::spines
paints one). Without it the spines are plain cloth with a white label.
A room whose picture has more than two rows sets books.SPINE_ROWS.

    with group((x, front_y, shelf_z)):   # spines at y = 0 facing -Y
        books(w, tallest, depth, rng=Random(4))
"""

from functools import lru_cache
from math import pi, sin
from random import Random

from forms import sheet
from studio import box, cyl, gold, group, item, mark, obj, plane, surface, text

from props import art
from props import finishes as F

# Laminated jacket colours under mylar, as a school library buys them.
JACKETS = (
    "7e2228", "1f3a66", "2c5536", "c39a3a", "ddd6c4", "1c1c20",
    "5a3552", "b5532c", "37718f", "8a7a5c", "4d3626", "5d6670",
)
SPINE_COLS = 24
SPINE_ROWS = 2
SPINE_T = 0.045
# A room whose spine pictures have no call number on them can number each
# book as it is shelved: a function of the book's thickness that returns
# a list of (material, uv, width, height, height above its foot), the parts
# of its label from the bottom up, or nothing to leave it off
# (art/media_center/shared.py).
call_label = None
# Titles for the big books that lie flat at the end of a row.
OVERSIZE = (
    "ATLAS OF THE NORTH", "BIRDS OF THE LAKES", "THE NIGHT SKY", "TREES AND FERNS", "SHIPS AND HARBORS",
    "GREAT RAILWAYS", "A HISTORY OF MAPS", "WILD FLOWERS", "THE ARCTIC", "RIVERS OF THE WORLD",
)
_jackets = []
_rng = Random(31)


def jackets():
    if not _jackets:
        from studio import material

        _jackets.extend(material(f"Book jacket {c}", c, 0.42, speckle=30, micro=200, coat=0.35) for c in JACKETS)
    return _jackets


def spine_uv(j, variant, t):
    """(material, uv) of printed spine design `variant` (0-3, two to a row) in jacket
    colour j, cropped about its middle to a book t metres thick."""
    pic = art.get("spines")
    if not pic:
        return None
    mat, (u0, v0, u1, v1) = pic
    cw = (u1 - u0) / SPINE_COLS
    ch = (v1 - v0) / SPINE_ROWS
    col = 2 * j + variant % 2
    row = variant // 2
    uc = u0 + (col + 0.5) * cw
    half = 0.5 * cw * min(0.92, t / SPINE_T)
    top = v1 - row * ch
    return mat, (uc - half, top - ch + 0.0015, uc + half, top - 0.0015)


# Shelved books that nobody handles can show their page edges as one face on
# top, without the four slivers round it. A room with thousands of them sets it.
page_tops_only = False


@lru_cache(None)
def _leaves(t, d, h, top_only=False):
    """A page block whose texture coordinates say where across its thickness
    a point lies: x the distance from one cover in metres, y half plus five
    times the whole thickness. A room's shader can rule leaves with them
    (assets/js/media/daylight.js)."""
    x, y, z = t / 2, d / 2, h / 2
    verts = [(a, b, c) for c in (-z, z) for b in (-y, y) for a in (-x, x)]
    faces = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (3, 2, 6, 7), (0, 4, 6, 2), (1, 3, 7, 5)]
    if top_only:
        faces, verts = [(0, 1, 3, 2)], verts[4:]
    return surface("Pages", verts, faces, F.pages, uv=[(a + x, 0.5 + 5 * t) for a, _, _ in verts])


def _pages(y, z, t, d, h, top_only=False):
    return obj("Pages", _leaves(t, d, h, top_only), (0, y, z))


def book(t, bh, d, j, out=0.0, rng=None, bound=False, imprint=True, variant=None):
    """One book of jacket colour j standing at the origin's foot: spine t
    wide at y = out facing -Y, bh tall, d deep, page edges on top.

    bound=True models it like Night Shift's volumes: two boards a
    little proud of a page block, and a rounded back that catches the
    light. Use it for shelves the player stands at; leave it off for
    rows seen from across the room (it costs about four times the
    vertices). variant picks one of the jacket's four printed titles."""
    rng = rng or _rng
    m = jackets()[j]
    pic = spine_uv(j, rng.randrange(2 * SPINE_ROWS) if variant is None else variant, t)
    if bound and t > 0.017:
        board = 0.0022
        # Page block, set back from the boards' edges. It starts behind the
        # rounded back: corners buried in there bake black, and the shade
        # runs along the pages until the book looks hollow.
        _pages(out + (d + 0.0075) / 2, bh / 2, t - 2 * board, d - 0.0095, bh - 0.006)
        for s in (-1, 1):
            box(s * (t / 2 - board / 2), out + d / 2, bh / 2, board, d, bh, m, 0)
        # The rounded back, a flattened half round proud of the boards.
        bulge = min(0.006, t * 0.22)
        with group((0, out + 0.004, bh / 2), scale=(1, bulge / (t / 2), 1)):
            cyl(0, 0, 0, t / 2, bh - 0.002, m, n=12)
        front = out + 0.004 - bulge - 0.0006
    else:
        box(0, out + d / 2, bh / 2, t - 0.0015, d, bh, m, 0)
        _pages(out + d / 2 + 0.003, bh + 0.0006, t - 0.005, d - 0.008, 0.0012, page_tops_only)
        front = out - 0.0012
    if not imprint:  # The game wraps this volume in its own printed jacket.
        return
    if pic:
        plane((0, front, bh / 2), t - 0.0015, bh - 0.004, pic[0], pic[1])
    else:
        # A white call-number label near the foot.
        box(0, front, 0.035, t * 0.8, 0.001, 0.03, F.label_white, 0)
    for mat, uv, lw, lh, up in call_label(t) if call_label else ():
        plane((0, front - 0.0004, 0.012 + up + lh / 2), lw, lh, mat, uv)


def reference_set(prefix, count, w, depth=.231, seed=216):
    """Individually removable reference volumes. Each gets a live spine."""
    rng = Random(seed)
    mark("furniture", w=w,d=depth+.016,h=.293)
    weights = [rng.uniform(.76,1.23) for _ in range(count)]
    x = -w/2
    for i,weight in enumerate(weights):
        step = w * weight / sum(weights)
        with item(prefix+str(i)), group((x+step/2,0,0)):
            book(step-.0025,rng.uniform(.232,.291),depth-rng.random()*.031,
                 (7*i+1)%12,rng.uniform(0,.013),rng,bound=True,imprint=False)
        x += step


def books(w, h, depth=0.2, rng=None, bound=False, stack=0.0, lean=None, once=False):
    """A shelf's worth of books standing spine-out across w, centred on
    x = 0, spines at y = 0 facing -Y, on z = 0: mixed heights, thicknesses
    and jackets, a few pushed back, and now and then one leaning on its
    neighbour at the end of the row (as in The Last Lesson's rows).

    stack: the chance (0-1) that the row ends in a short pile lying flat
    instead, as librarians shelve oversize books (Night Shift's ledgers).
    once: print each title once before any comes round again. Pass one list
    to every shelf of a case to carry the count on from shelf to shelf."""
    rng = rng or _rng
    x = -w / 2 + rng.uniform(0.0, 0.02)
    end = w / 2
    pile = w > 0.45 and rng.random() < stack
    if pile:
        end -= 0.26
    if lean is None:
        lean = rng.random() < 0.45 and w > 0.3 and not pile
    n = len(jackets())
    near = []  # the last few jackets: no two alike within reach
    used = once if isinstance(once, list) else []  # the titles printed so far
    once = once is not False

    def title(j):
        """The next jacket from j on, not just used, with a fresh title."""
        each = 2 * SPINE_ROWS
        printed = len(used) // (each * n) * each * n
        # A new round leaves the last two dozen titles till later.
        fresh = [q for q in ((c, v) for c in range(n) for v in range(each)) if q not in used[printed:]]
        j, v = min(fresh, key=lambda q: (q in used[-24:], q[0] in near, (q[0] - j) % n, (q[1] + j) % each))
        used.append((j, v))
        return j, v

    while True:
        t = rng.choice((0.016, 0.02, 0.024, 0.028, 0.032, 0.038, 0.045))
        if x + t > end - (0.07 if lean else 0):
            break
        # Mostly hardcover YA height, some taller, the odd paperback.
        bh = h * rng.choice((0.7, 0.78, 0.84, 0.88, 0.9, 0.93, 0.96, 1.0))
        d = depth * rng.uniform(0.78, 1.0)
        with group((x + t / 2, 0, 0)):
            j, v = rng.randrange(n), None
            if once:
                j, v = title(j)
            while j in near and not once:
                j = (j + 1) % n
            near = [*near[-3:], j]
            book(t, bh, d, j, rng.uniform(0.0, 0.01), rng, bound, variant=v)
        x += t + rng.uniform(0.0, 0.0015)
    if lean:
        bh = h * 0.85
        t = 0.026
        with group((x + bh * sin(0.3) + 0.003, 0.004, 0), rot=(0, -0.3, 0)):
            with group((t / 2, 0, 0)):
                j, v = rng.randrange(n), None
                if once:
                    j, v = title(j)
                while j in near and not once:
                    j = (j + 1) % n
                book(t, bh, depth * 0.9, j, 0.0, rng, bound, variant=v)
    if pile:
        flat(end + 0.13, rng.randint(2, 4), depth, rng, rng.sample(OVERSIZE, 4) if once else ())


def flat(x, count, depth, rng=None, titles=()):
    """A short pile of big books lying flat, spines to -Y, centred on x.
    `titles` letters them from the bottom up in gilt, on rounded spines."""
    rng = rng or _rng
    z = 0.0
    for k in range(count):
        bw = rng.uniform(0.2, 0.25)
        th = rng.uniform(0.018, 0.035)
        d = depth * rng.uniform(0.85, 1.0)
        j = rng.randrange(len(jackets()))
        if titles and JACKETS[j] == "ddd6c4":  # gilt doesn't read on cream
            j = 1
        with group((x + rng.uniform(-0.01, 0.01), d / 2, z), rot=(0, 0, rng.uniform(-0.05, 0.05))):
            # Two boards, a spine and the page block set in from their edges.
            cloth = jackets()[j]
            for side in (0.0015, th - 0.0015):
                box(0, 0, side, bw, d, 0.0028, cloth, 0)
            box(0, -d / 2 + 0.0016, th / 2, bw, 0.003, th - 0.0005, cloth, 0)
            box(0, 0, th / 2, bw - 0.009, d - 0.008, th - 0.0058, F.pages, 0)
            if k < len(titles):
                _lettered(bw, d, th, cloth, titles[k], top=k == count - 1)
        z += th


def _lettered(bw, d, th, cloth, title, top):
    """The spine of a flat book, rounded and lettered, and on the top one of
    a pile the tooling of its cover."""
    n = 10
    bow = lambda k: -d / 2 - 0.0034 * sin(pi * k / n)
    rows = [[(x, bow(k), 0.0002 + (th - 0.0004) * k / n) for k in range(n + 1)] for x in (bw / 2, -bw / 2)]
    sheet(rows, 0.0012, cloth, name=cloth.name)
    for x in (-bw * 0.42, -bw * 0.385, bw * 0.2, bw * 0.42):
        sheet([[(x + e, bow(k) - 0.0003, 0.0002 + (th - 0.0004) * k / n) for k in range(1, n)] for e in (0.0009, -0.0009)], 0.0003, gold, name=gold.name)
    text(title, -bw * 0.092, -d / 2 - 0.0039, th / 2, min(0.0125, th * 0.5, bw * 0.95 / len(title)), gold, "Serif-Bold")
    if not top:
        return
    # A frame of gilt fillets, and the title again.
    for inset, line in ((0.013, 0.0011), (0.0165, 0.0005)):
        a, b = bw / 2 - inset, d / 2 - inset
        for s in (-1, 1):
            box(0, s * b, th + 0.0001, 2 * a, line, 0.0002, gold, 0)
            box(s * a, 0, th + 0.0001, line, 2 * b, 0.0002, gold, 0)
    text(title, 0, d * 0.12, th + 0.0003, min(0.018, bw * 1.15 / len(title)), gold, "Serif-Bold", (0, 0, 0))


def bookend(x, h=0.16):
    """A black steel L bookend standing at x, its upright facing -X."""
    box(x, 0.09, 0.0008, 0.12, 0.13, 0.0016, F.black_plastic, 0)
    box(x - 0.059, 0.09, h / 2, 0.0016, 0.13, h, F.black_plastic, 0)


def shelf_label(w, z=0.0):
    """A clear label holder clipped to a shelf's front edge, centred on
    x = 0 at y = 0 facing -Y."""
    box(0, -0.003, z, min(0.12, w * 0.5), 0.004, 0.03, F.label_white, 0.001)
