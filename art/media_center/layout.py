"""Where each picture sits in the media center's art atlas (materials.png).
Shared by paint.py, which draws it, and the Blender stage, which maps it.

Atlas layout in UV (u0, v0, u1, v1), v up. The kit's walnut swatch keeps
its quadrant (u 0.5-1, v 0-0.5) so timber() works unchanged."""

# Surface swatches, each 1024 px square in the 4096 px atlas. Real sizes are in shared.py.
UV = {
    # Printed paper goods: school notices, board game boxes, paper reams.
    # (The carpet is its own repeating texture, carpet.webp.)
    "papers": (0.001, 0.751, 0.249, 0.999),
    "ceiling": (0.251, 0.751, 0.499, 0.999),
    "tile": (0.001, 0.501, 0.249, 0.749),
    "vinyl": (0.251, 0.501, 0.499, 0.749),
    # Modern library spines, eight rows (top half of the lower-left quadrant).
    "spines": (0.001, 0.251, 0.499, 0.499),
}
# Pictures in the upper-right quadrant, a 4 x 3 grid of 512 x 683 px cells:
# the five framed book posters, the photo-wall sheet, then the staff
# office's two painted Don Quixote boards, its bell schedule, a spare cell
# and (two cells wide) the signed banner on its back wall. A
# picture is drawn at its own aspect and squeezed into its cell; the mesh
# it's mapped to stretches it back.
POSTERS = ["lighthouse", "winter", "moons", "field", "signal"]
CELLS = POSTERS + ["prints", "quixote-blue", "quixote-cream", "schedule", "fabric"]
for i, key in enumerate(CELLS):
    col, row = i % 4, i // 4
    UV[key] = (0.5 + col / 8 + 0.001, 1 - (row + 1) / 6 + 0.001, 0.5 + (col + 1) / 8 - 0.001, 1 - row / 6 - 0.001)
UV["banner"] = (0.75 + 0.001, 0.5 + 0.001, 1 - 0.001, 0.5 + 1 / 6 - 0.001)
# Small things along the bottom of the lower-left quadrant (each 256 px tall).
UV["whiteboard"] = (0.001, 0.126, 0.249, 0.249)
UV["bulletin"] = (0.251, 0.126, 0.374, 0.249)
UV["screen"] = (0.376, 0.126, 0.499, 0.249)
UV["signs"] = (0.001, 0.001, 0.249, 0.124)
UV["ranges"] = (0.251, 0.001, 0.499, 0.124)

# The sign strip: rows of 64 px in a 512 x 256 picture.
SIGNS = ["STUDY ROOM A", "STUDY ROOM B", "MEDIA CENTER", "PLEASE RETURN BOOKS HERE"]
# Range end labels: six cards of 170 x 128 px in a 512 x 256 picture.
RANGES = [
    ("000 – 199", "General Works · Philosophy"),
    ("200 – 399", "Religion · Social Sciences"),
    ("400 – 599", "Language · Science"),
    ("600 – 799", "Technology · The Arts"),
    ("800 – 899", "Literature"),
    ("900 – 999", "History · Geography"),
]


# What each print in the "papers" cell is. The game boxes' colours are the
# nearest of shelving.GAME_COLOURS, for the sides of each box.
NOTICES = ["BOOK CLUB", "TUTORING", "QUIET PLEASE", "WINTER READING", "CHROMEBOOK HELP", "LOST AND FOUND", "STUDY ROOMS", "DEBATE TEAM"]
GAMES = [("ORBIT", 7), ("MARKET DAY", 2), ("LAST TRAIN", 0), ("WORDSMITH", 5), ("MANOR HOUSE", 7), ("CHESS", 6),
         ("TRADE WINDS", 1), ("QUICK THINK", 1), ("FOSSIL HUNT", 6), ("SKYLINE", 1), ("1000 PIECES", 6)]


# The library's face-out novels, in the order of the teacher's two sheets
# (photos/covers-1.jpg, covers-2.jpg: 4 x 2 each). They have their own
# texture, covers.webp, 4 x 4. Each names its board colour (books.JACKETS).
COVERS = {"cabin": "1f3a66", "bicycle": "b5532c", "lake": "5d6670", "crow": "1c1c20",
          "teacups": "ddd6c4", "ring": "5a3552", "path": "2c5536", "rooftops": "5a3552",
          "court": "2c5536", "lamp": "1c1c20", "leaves": "7e2228", "wishes": "ddd6c4",
          "pilot": "37718f", "keep": "5a3552", "viaduct": "37718f", "desk": "ddd6c4"}


# covers.webp: the sixteen novels, 4 x 4, and under them the room's small
# printed things (paint.py::small_print), each at x, y, w, h in pixels.
SHEET = (2048, 4096)
COVER_CELL = (512, 683)
PRINTS = {
    "calls": (0, 2736, 2016, 480),
    "years": (0, 3220, 1232, 440),
    "weave": (1240, 3220, 512, 512),
    "wordsmith": (1760, 3220, 288, 188),
    "tape": (1760, 3412, 288, 46),
    "pencil": (1760, 3462, 288, 96),
    "top-new": (1760, 3562, 288, 80),
    "top-years": (1760, 3646, 288, 80),
    "work-0": (0, 3700, 300, 388),
    "work-1": (304, 3700, 300, 388),
    "work-2": (608, 3700, 300, 388),
    "work-3": (912, 3700, 300, 388),
    "tent": (1240, 3740, 330, 220),
    "top-graphic": (1240, 3964, 288, 80),
    "notes": (1580, 3740, 300, 340),
}


def novel_uv(key, inset=0.0015):
    """Where a cover sits in covers.webp."""
    i = list(COVERS).index(key)
    x, y = i % 4 * COVER_CELL[0], i // 4 * COVER_CELL[1]
    u0, v0, u1, v1 = sheet_uv((x, y, *COVER_CELL), 0)
    return (u0 + inset, v0 + inset, u1 - inset, v1 - inset)


def sheet_uv(box, inset=1.0):
    """A pixel box (or the name of one) of covers.webp as u0, v0, u1, v1."""
    x, y, w, h = PRINTS[box] if isinstance(box, str) else box
    return ((x + inset) / SHEET[0], 1 - (y + h - inset) / SHEET[1], (x + w - inset) / SHEET[0], 1 - (y + inset) / SHEET[1])


# Call-number labels, 48 x 60 px each, 24 x 30 mm on the book. Each set runs
# in shelf order: the six ranges of the compact shelving, the novels, the
# graphic novels.
CALL_CELL = (48, 60)
CALL_COLS = 42
CALLS = [(str(i), 44) for i in range(6)] + [("fic", 48), ("gn", 16)]


def call_box(kind, k):
    at = 0
    for name, count in CALLS:
        if name == kind:
            at += min(count - 1, max(0, k))
            break
        at += count
    x, y, *_ = PRINTS["calls"]
    w, h = CALL_CELL
    return (x + at % CALL_COLS * w, y + at // CALL_COLS * h, w, h)


# The yearbooks on the low shelf by the Half Caf, one 44 px spine each.
YEARS = list(range(1999, 2027))


def year_box(year):
    x, y, _, h = PRINTS["years"]
    return (x + (year - YEARS[0]) * 44, y, 44, h)


def paper_box(kind, i=0):
    """Where a print sits in the papers cell: x0, y0, x1, y1 as shares of
    it, y down. notice: 4 x 2; game: 3 across, 4 down; ream: 0 the long
    side of a wrapped ream, 1 its end."""
    if kind == "notice":
        return (i % 4 / 4, i // 4 * .327, (i % 4 + 1) / 4, (i // 4 + 1) * .327)
    if kind == "game":
        return (i % 3 / 3, .654 + i // 3 * .055, (i % 3 + 1) / 3, .654 + (i // 3 + 1) * .055)
    return (.56 * i, .876, (.56, 1)[i], .998)


def paper_uv(kind, i=0, inset=.0024):
    x0, y0, x1, y1 = paper_box(kind, i)
    u0, v0, u1, v1 = UV["papers"]
    w, h = u1 - u0, v1 - v0
    return (u0 + w * (x0 + inset), v1 - h * (y1 - inset), u0 + w * (x1 - inset), v1 - h * (y0 + inset))


def sign_uv(i):
    u0, v0, u1, v1 = UV["signs"]
    h = (v1 - v0) / len(SIGNS)
    return (u0, v1 - (i + 1) * h, u1, v1 - i * h)


def range_uv(i):
    u0, v0, u1, v1 = UV["ranges"]
    col, row = i % 3, i // 3
    w, h = (u1 - u0) / 3, (v1 - v0) / 2
    return (u0 + col * w, v1 - (row + 1) * h, u0 + (col + 1) * w, v1 - row * h)


def fabric_uv(k, inset=0.004):
    """Upholstery swatches in the spare cell: 0 the booths' red and white
    geometric weave (top half), 1 the lounge navy weave (bottom left), 2
    the sectional backs' blue triangle lattice (bottom right)."""
    u0, v0, u1, v1 = UV["fabric"]
    h = (v1 - v0) / 2
    if k == 0:
        # The weave is a grid of 16 x 16 squares that repeats every 8, so
        # its middle 8 x 8 tile without a seam and stay clear of the
        # cell's edges.
        return (u0 + (u1 - u0) / 4, v1 - h * 0.75, u1 - (u1 - u0) / 4, v1 - h / 4)
    w = (u1 - u0) / 2
    a = u0 + (k - 1) * w
    return (a + inset, v0 + inset, a + w - inset, v0 + h - inset)


def cover_uv(key):
    """Just the book cover inside one of the poster pictures (no mat)."""
    u0, v0, u1, v1 = UV[key]
    w, h = u1 - u0, v1 - v0
    return (u0 + w * 36 / 341, v0 + h * 76 / 512, u0 + w * 305 / 341, v1 - h * 36 / 512)


def print_uv(i):
    """The six photographs on the desk's photo wall, 3 x 2 in their cell."""
    u0, v0, u1, v1 = UV["prints"]
    col, row = i % 2, i // 2
    w, h = (u1 - u0) / 2, (v1 - v0) / 3
    return (u0 + col * w, v1 - (row + 1) * h, u0 + (col + 1) * w, v1 - row * h)
