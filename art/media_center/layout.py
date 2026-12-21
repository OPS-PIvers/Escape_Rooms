"""Where each picture sits in the media center's art atlas (materials.png).
Shared by paint.py, which draws it, and the Blender stage, which maps it.

Atlas layout in UV (u0, v0, u1, v1), v up. The kit's walnut swatch keeps
its quadrant (u 0.5-1, v 0-0.5) so timber() works unchanged."""

# Surface swatches, each 1024 px square in the 4096 px atlas. Real sizes are in shared.py.
UV = {
    "carpet": (0.001, 0.751, 0.249, 0.999),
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
