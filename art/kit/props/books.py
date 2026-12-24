"""Library books for any shelf: single books, rows spine-out and stacks.

Built on Night Shift's bound volume (room.py::volume: a page block set
back inside two boards and a rounded back) and The Last Lesson's shelf
rows (classroom.py::book_row: mixed heights, a book leaning at the end),
with the media center's printed jackets and call-number labels.

A room may register a "spines" picture (art.register): a strip of
SPINE_COLS x 2 printed spine designs, columns 2j and 2j+1 in jacket
colour j, each cell SPINE_T wide (art/media_center/paint.py::spines
paints one). Without it the spines are plain cloth with a white label.

    with group((x, front_y, shelf_z)):   # spines at y = 0 facing -Y
        books(w, tallest, depth, rng=Random(4))
"""

from math import sin
from random import Random

from studio import box, cyl, group, item, mark, plane

from props import art
from props import finishes as F

# Laminated jacket colours under mylar, as a school library buys them.
JACKETS = (
    "7e2228", "1f3a66", "2c5536", "c39a3a", "ddd6c4", "1c1c20",
    "5a3552", "b5532c", "37718f", "8a7a5c", "4d3626", "5d6670",
)
SPINE_COLS = 24
SPINE_T = 0.045
# A room whose spine pictures have no call number on them can number each
# book as it is shelved: a function of the book's thickness that returns
# (material, uv, width, height) for its label, or None to leave it off
# (art/media_center/shared.py).
call_label = None
# A room can keep the same title from standing twice within a shelf or so.
no_repeats = False
_shown = []
_jackets = []
_rng = Random(31)


def jackets():
    if not _jackets:
        from studio import material

        _jackets.extend(material(f"Book jacket {c}", c, 0.42, speckle=30, micro=200, coat=0.35) for c in JACKETS)
    return _jackets


def spine_uv(j, variant, t):
    """(material, uv) of printed spine design `variant` (0-3) in jacket
    colour j, cropped about its middle to a book t metres thick."""
    pic = art.get("spines")
    if not pic:
        return None
    mat, (u0, v0, u1, v1) = pic
    cw = (u1 - u0) / SPINE_COLS
    ch = (v1 - v0) / 2
    col = 2 * j + variant % 2
    row = variant // 2
    uc = u0 + (col + 0.5) * cw
    half = 0.5 * cw * min(0.92, t / SPINE_T)
    top = v1 - row * ch
    return mat, (uc - half, top - ch + 0.0015, uc + half, top - 0.0015)


def book(t, bh, d, j, out=0.0, rng=None, bound=False, imprint=True):
    """One book of jacket colour j standing at the origin's foot: spine t
    wide at y = out facing -Y, bh tall, d deep, page edges on top.

    bound=True models it like Night Shift's volumes: two boards a
    little proud of a page block, and a rounded back that catches the
    light. Use it for shelves the player stands at; leave it off for
    rows seen from across the room (it costs about four times the
    vertices)."""
    rng = rng or _rng
    m = jackets()[j]
    variant = rng.randrange(4)
    if no_repeats and imprint:
        for _ in range(3):
            if (j, variant) not in _shown:
                break
            variant = (variant + 1) % 4
        _shown.append((j, variant))
        del _shown[:-36]
    pic = spine_uv(j, variant, t)
    if bound and t > 0.017:
        board = 0.0022
        # Page block, set back from the boards' edges. It starts behind the
        # rounded back: corners buried in there bake black, and the shade
        # runs along the pages until the book looks hollow.
        box(0, out + (d + 0.0075) / 2, bh / 2, t - 2 * board, d - 0.0095, bh - 0.006, F.pages, 0)
        for s in (-1, 1):
            box(s * (t / 2 - board / 2), out + d / 2, bh / 2, board, d, bh, m, 0)
        # The rounded back, a flattened half round proud of the boards.
        bulge = min(0.006, t * 0.22)
        with group((0, out + 0.004, bh / 2), scale=(1, bulge / (t / 2), 1)):
            cyl(0, 0, 0, t / 2, bh - 0.002, m, n=12)
        front = out + 0.004 - bulge - 0.0006
    else:
        box(0, out + d / 2, bh / 2, t - 0.0015, d, bh, m, 0)
        box(0, out + d / 2 + 0.003, bh + 0.0006, t - 0.005, d - 0.008, 0.0012, F.pages, 0)
        front = out - 0.0012
    if not imprint:  # The game wraps this volume in its own printed jacket.
        return
    if pic:
        plane((0, front, bh / 2), t - 0.0015, bh - 0.004, pic[0], pic[1])
    else:
        # A white call-number label near the foot.
        box(0, front, 0.035, t * 0.8, 0.001, 0.03, F.label_white, 0)
    label = call_label and call_label(t)
    if label:
        mat, uv, lw, lh = label
        plane((0, front - 0.0004, 0.012 + lh / 2), lw, lh, mat, uv)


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


def books(w, h, depth=0.2, rng=None, bound=False, stack=0.0, lean=None):
    """A shelf's worth of books standing spine-out across w, centred on
    x = 0, spines at y = 0 facing -Y, on z = 0: mixed heights, thicknesses
    and jackets, a few pushed back, and now and then one leaning on its
    neighbour at the end of the row (as in The Last Lesson's rows).

    stack: the chance (0-1) that the row ends in a short pile lying flat
    instead, as librarians shelve oversize books (Night Shift's ledgers)."""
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
    while True:
        t = rng.choice((0.016, 0.02, 0.024, 0.028, 0.032, 0.038, 0.045))
        if x + t > end - (0.07 if lean else 0):
            break
        # Mostly hardcover YA height, some taller, the odd paperback.
        bh = h * rng.choice((0.7, 0.78, 0.84, 0.88, 0.9, 0.93, 0.96, 1.0))
        d = depth * rng.uniform(0.78, 1.0)
        with group((x + t / 2, 0, 0)):
            j = rng.randrange(n)
            while j in near:
                j = (j + 1) % n
            near = [*near[-3:], j]
            book(t, bh, d, j, rng.uniform(0.0, 0.01), rng, bound)
        x += t + rng.uniform(0.0, 0.0015)
    if lean:
        bh = h * 0.85
        t = 0.026
        with group((x + bh * sin(0.3) + 0.003, 0.004, 0), rot=(0, -0.3, 0)):
            with group((t / 2, 0, 0)):
                j = rng.randrange(n)
                while j in near:
                    j = (j + 1) % n
                book(t, bh, depth * 0.9, j, 0.0, rng, bound)
    if pile:
        flat(end + 0.13, rng.randint(2, 4), depth, rng)


def flat(x, count, depth, rng=None):
    """A short pile of big books lying flat, spines to -Y, centred on x."""
    rng = rng or _rng
    z = 0.0
    for k in range(count):
        bw = rng.uniform(0.2, 0.25)
        th = rng.uniform(0.018, 0.035)
        d = depth * rng.uniform(0.85, 1.0)
        j = rng.randrange(len(jackets()))
        with group((x + rng.uniform(-0.01, 0.01), d / 2, z), rot=(0, 0, rng.uniform(-0.05, 0.05))):
            # Two boards, a spine and the page block set in from their edges.
            cloth = jackets()[j]
            for side in (0.0015, th - 0.0015):
                box(0, 0, side, bw, d, 0.0028, cloth, 0)
            box(0, -d / 2 + 0.0016, th / 2, bw, 0.003, th - 0.0005, cloth, 0)
            box(0, 0, th / 2, bw - 0.009, d - 0.008, th - 0.0058, F.pages, 0)
        z += th


def bookend(x, h=0.16):
    """A black steel L bookend standing at x, its upright facing -X."""
    box(x, 0.09, 0.0008, 0.12, 0.13, 0.0016, F.black_plastic, 0)
    box(x - 0.059, 0.09, h / 2, 0.0016, 0.13, h, F.black_plastic, 0)


def shelf_label(w, z=0.0):
    """A clear label holder clipped to a shelf's front edge, centred on
    x = 0 at y = 0 facing -Y."""
    box(0, -0.003, z, min(0.12, w * 0.5), 0.004, 0.03, F.label_white, 0.001)
