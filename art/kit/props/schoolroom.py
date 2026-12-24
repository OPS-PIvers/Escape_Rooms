"""Fittings of an old schoolroom: a cast-iron column radiator with its valve,
a hand-knitted scarf on a peg, a hinged globe that opens like a box and a
silver prize cup.

Built at the origin, front toward -Y."""

from math import asin, cos, exp, pi, sin, sqrt, tau
from pathlib import Path
from random import Random

from mathutils import Vector

from forms import loft, sheet
from props.boiler_room import casting, spline, swept, valve_wheel, worn_casting
from props.workspace import pencil
from studio import bar, box, brass, cyl, group, lathe, mark, material, mesh, text, tube, wood

radiator_silver = material("Radiator aluminium enamel", "a9a79f", 0.53, 0.35, speckle=20, micro=120)
nickel = material("Vent nickel", "b9b6ac", 0.24, 0.6)
knit = material("Red knit wool", "8a2a22", 0.95, speckle=60)
pasteboard = material("Globe pasteboard", "bda67c", 0.9, speckle=18, micro=200)
cup_silver = material("Prize cup silver", "c9c6bd", 0.2, 0.92, speckle=10)
base_black = material("Prize cup base", "17130f", 0.22, coat=0.5)
engraved = material("Engraved letters", "2c2822", 0.6)
stoneware = material("Salt-glazed stoneware", "6d4b30", 0.3, coat=0.5, speckle=24)
jar_dark = material("Stoneware inside", "2b1d13", 0.7)
apple_skin = material("Apple polish", "8e1b14", 0.28, coat=0.5)
apple_stalk = material("Apple stalk", "3b2614", 0.8)
slate_grey = material("School slate", "605f5a", 0.62, speckle=14, micro=120)
slate_chalk = material("Old chalk on slate", "a9adab", 0.95)
HAND = str(Path(__file__).resolve().parents[2] / "media_center" / "fonts" / "kalam-latin-400-normal.woff")
lining = material("Globe lining felt", "3d2a24", 0.95, speckle=40)


def _oval(cx, cy, z, a, b, n=16, k=1.0):
    return [(cx + a * abs(cos(t)) ** k * (1 if cos(t) >= 0 else -1), cy + b * abs(sin(t)) ** k * (1 if sin(t) >= 0 else -1), z) for t in (i * tau / n for i in range(n))]


def column_radiator(sections=14, h=0.7, m=radiator_silver, pipe=-1):
    """A three-column steam radiator, standing along X. The supply valve and
    its riser are at the `pipe` end, the air vent at the other."""
    pitch, depth = 0.064, 0.2
    span = sections * pitch
    lo, hi = 0.115, h - 0.045
    mark("furniture", w=span, d=depth, h=h)
    for i in range(sections):
        x = (i - (sections - 1) / 2) * pitch
        # Headers: a loaf along the depth, top and bottom.
        for z, up in ((hi, 1), (lo, -1)):
            tall = 0.05
            loft(
                [_oval(x, 0, z + up * s * tall, 0.028 * a, depth / 2 * b, 20, 0.8) for s, a, b in ((-0.8, 0.62, 0.86), (-0.4, 0.92, 0.95), (0, 1.0, 1.0), (0.4, 0.9, 0.97), (0.72, 0.62, 0.87), (0.88, 0.3, 0.7))][:: up],
                m, name=m.name,
            )
        for y in (-0.068, 0, 0.068):
            loft(
                [_oval(x, y, z, 0.0215 * a, 0.0265 * a, 12) for z, a in ((lo + 0.012, 1.15), (lo + 0.045, 1.0), (lo + 0.09, 0.93), ((lo + hi) / 2, 0.9), (hi - 0.09, 0.93), (hi - 0.045, 1.0), (hi - 0.012, 1.15))],
                m, cap=(False, False), name=m.name,
            )
        # A raised bead down the front column, and the nipples between.
        bar((x, -0.0945, lo + 0.06), (x, -0.0945, hi - 0.06), 0.0032, m, n=8)
        if i:
            for z in (hi, lo):
                cyl(x - pitch / 2, 0, z, 0.0235, 0.012, m, (0, pi / 2, 0), n=24)
    for s in (-1, 1):
        x = s * (sections - 1) / 2 * pitch
        for y in (-0.066, 0.066):
            turn = 1 if y > 0 else -1
            loft(
                [_oval(x, y + turn * dy, z, a, b, 14, 0.85) for z, a, b, dy in ((0.0, 0.024, 0.024, 0.016), (0.012, 0.025, 0.026, 0.016), (0.022, 0.017, 0.017, 0.011), (0.05, 0.0165, 0.017, 0.002), (0.095, 0.024, 0.026, 0))],
                m, name=m.name,
            )
        # End plugs on the headers.
        for z in (hi, lo):
            cyl(x + s * 0.03, 0, z, 0.02, 0.012, m, (0, pi / 2, 0), n=24)
            if z == hi or s != pipe:
                cyl(x + s * 0.037, 0, z, 0.0125, 0.008, m, (0, pi / 2, 0), n=6)
    # The angle valve: riser, body, union nut, wheel.
    x = pipe * ((sections - 1) / 2 * pitch + 0.105)
    lathe(x, 0, 0, [(0.0138, 0), (0.034, 0.0), (0.034, 0.003), (0.028, 0.009), (0.0142, 0.011)], nickel, 36)
    lathe(x, 0, 0, [(0.0135, 0.0), (0.0135, 0.07), (0.021, 0.072), (0.0215, 0.09), (0.018, 0.094), (0.022, 0.1), (0.026, 0.115), (0.022, 0.135), (0.017, 0.139), (0.019, 0.143), (0.019, 0.156), (0.012, 0.16), (0.006, 0.163), (0.006, 0.18)], casting, 32)
    bar((x, 0, lo), (x - pipe * 0.075, 0, lo), 0.0145, casting, n=20)
    cyl(x - pipe * 0.043, 0, lo, 0.0235, 0.02, worn_casting, (0, pi / 2, 0), n=8)
    with group((x, 0, 0.182), rot=(-pi / 2, 0, 0)):
        valve_wheel(0.034)
    # A bullet air vent on the far end.
    x = -pipe * ((sections - 1) / 2 * pitch + 0.03)
    with group((x, 0, h * 0.62), rot=(0, -pipe * pi / 2, 0)):
        cyl(0, 0, 0.006, 0.006, 0.02, nickel, n=14)
    lathe(x - pipe * 0.024, 0, h * 0.62 - 0.014, [(0, 0), (0.008, 0), (0.011, 0.004), (0.011, 0.034), (0.0085, 0.046), (0.004, 0.053), (0, 0.054)], nickel, 28)


def knit_scarf(front=0.62, back=0.5, width=0.15, m=knit, ribs=19):
    """A ribbed scarf hung over a peg at the origin (the wall is behind,
    +Y): two long tails, gathered at the peg, with a tied fringe. Its UVs
    count the ribs across (u) and the rows of stitches down it (v)."""
    rng = Random(6)
    rows, fine = 84, 4
    cols = ribs * fine + 1

    def centre(t):
        """t -1 at the front hem, 0 over the peg, 1 at the back hem."""
        if t < 0:
            s = -t
            return (-0.026 * s - 0.008 * sin(s * 4.2), -0.03 - 0.014 * min(1, s * 6), 0.012 - front * s)
        return (0.045 * t + 0.01 * sin(t * 4), 0.012 + 0.006 * min(1, t * 6), 0.012 - back * t)

    grid = []
    for i in range(rows + 1):
        t = -1 + 2 * i / rows
        s = abs(t)
        x, y, z = centre(t)
        over = exp(-((t / 0.045) ** 2))
        if s < 0.05:
            y = -0.028 + (0.046) * (t / 0.05 * 0.5 + 0.5)
        z += 0.012 * over
        w = width * (0.36 + 0.6 * (1 - exp(-s * 2.6))) * (1 + 0.035 * sin(s * 7 + (2 if t > 0 else 0)))
        # Deep soft folds where it is gathered, opening out toward the hem.
        deep = 0.0135 * exp(-s * 1.1) + 0.0035
        side = 1 if t > 0 else -1
        row = []
        for j in range(cols):
            u = j / (cols - 1) * 2 - 1
            a = u * pi * 1.9 + 0.8 + 0.9 * t + 0.5 * sin(3 * t)
            fold = sin(a) * deep + 0.25 * deep * sin(2.3 * a + 5 * t)
            slope = cos(a) * deep * pi * 1.9 / (w / 2)
            # Each rib is a round cord standing up from the furrows.
            rib = 0.0021 * (abs(sin(pi * j / fine)) ** 0.7) * (0.55 + 0.45 * min(1, s * 5))
            run = 1 / sqrt(1 + slope * slope)
            row.append((
                x + u * w / 2 - side * rib * slope * run,
                y + fold - (0.006 if t < 0 else -0.002) + side * rib * run,
                z - 0.006 * (1 - u * u) * over + 0.004 * u * s + 0.003 * s * sin(5 * u + 1),
            ))
        grid.append(row)
    cloth = sheet(grid, 0.005, m, name=m.name)
    points = (rows + 1) * cols
    layer = cloth.data.uv_layers.active or cloth.data.uv_layers.new()
    for loop in cloth.data.loops:
        i, j = divmod(loop.vertex_index % points, cols)
        layer.data[loop.index].uv = (j / (cols - 1), i / rows)
    for row in (grid[0], grid[-1]):
        for j in range(fine // 2, cols, fine * 2):
            x, y, z = row[j]
            dx, dy = rng.uniform(-0.006, 0.006), rng.uniform(-0.004, 0.004)
            long = rng.uniform(0.05, 0.064)
            cyl(x, y, z - 0.004, 0.0036, 0.009, m, n=12)
            for k in range(5):
                a = k * tau / 5 + rng.random()
                fx, fy = cos(a) * 0.0045, sin(a) * 0.0035
                tube([(x + fx * 0.3, y + fy * 0.3, z - 0.004), (x + fx + dx * 0.4, y + fy + dy * 0.5, z - long * 0.55), (x + fx * 1.2 + dx, y + fy + dy, z - long * rng.uniform(0.9, 1.05))], 0.0012, m, res=1)


def globe_bowl(r, up, floor=None):
    """The inside of half a globe: pasteboard shell, the cut edge at the
    equator and, in the lower half, a felt-covered floor `floor` below it."""
    inner = r - 0.007
    s = 1 if up else -1
    rings, segs = 14, 48
    verts, faces = [], []
    # The two halves stand a hair apart, so closed they never share a face.
    gap = 0.0007
    first = asin(gap / inner)
    lowest = min(pi / 2, asin(floor / inner)) if floor else pi / 2
    lats = [first + i / rings * (lowest - first) for i in range(rings + 1)]
    for lat in lats:
        for i in range(segs + 1):
            a = i / segs * tau
            verts.append((inner * cos(lat) * cos(a), inner * cos(lat) * sin(a), s * inner * sin(lat)))
    for j in range(rings):
        for i in range(segs):
            q = j * (segs + 1) + i
            f = (q, q + 1, q + segs + 2, q + segs + 1)
            faces.append(f[::-1] if up else f)
    mesh(pasteboard.name, verts, faces, pasteboard, True)
    rim = [(q * cos(i / segs * tau), q * sin(i / segs * tau), s * gap) for q in (inner, r - gap) for i in range(segs + 1)]
    edge = [(i, i + 1, i + segs + 2, i + segs + 1) for i in range(segs)]
    mesh(pasteboard.name, rim, [e if up else e[::-1] for e in edge], pasteboard)
    if floor:
        wide = sqrt(inner * inner - floor * floor)
        lathe(0, 0, -floor, [(wide + 0.001, 0.0), (0, 0.0)], lining, 48)
        bar((0, 0, -floor), (0, 0, -floor + 0.012), 0.004, brass, n=12)


def loving_cup(words=("COUNTY", "SPELLING BEE"), h=0.27):
    """A two-handled silver prize cup on a black turned base with an engraved
    plate, `h` tall over all. The words are set in type on the plate."""
    k = h / 0.27
    with group(scale=(k, k, k)):
        lathe(0, 0, 0, [(0, 0), (0.058, 0), (0.06, 0.003), (0.06, 0.012), (0.055, 0.016), (0.049, 0.022), (0.047, 0.05), (0.05, 0.056), (0.05, 0.062), (0.044, 0.066), (0, 0.066)], base_black, 64)
        # The plate, bent to the base.
        n, r = 14, 0.0487
        grid = [[((r + 0.001) * sin(a), -(r + 0.001) * cos(a), z) for a in [(-0.62 + 1.24 * i / n) for i in range(n + 1)]] for z in (0.0245, 0.0475)]
        sheet(grid, 0.0008, cup_silver, name=cup_silver.name)
        for line, z in zip(words, (0.0385, 0.0285)):
            text(line, 0, -r - 0.0022, z, 0.0062, engraved, "Serif-Bold")
        # Foot, stem and bowl, one turning; the rim rolls over to a lit inside.
        lathe(0, 0, 0.066, [
            (0, 0), (0.036, 0), (0.0365, 0.003), (0.033, 0.007), (0.02, 0.013), (0.0105, 0.021), (0.0075, 0.031), (0.0105, 0.037), (0.0125, 0.041),
            (0.0095, 0.045), (0.0085, 0.049), (0.017, 0.055), (0.032, 0.066), (0.0425, 0.083), (0.0475, 0.104), (0.0485, 0.122), (0.0495, 0.124),
            (0.0495, 0.128), (0.0485, 0.13), (0.0485, 0.15), (0.0505, 0.172), (0.055, 0.19), (0.0585, 0.199), (0.0588, 0.2025), (0.0565, 0.204), (0.0535, 0.199),
            (0.0488, 0.172), (0.0468, 0.13), (0.046, 0.104), (0.04, 0.082), (0.026, 0.066), (0, 0.06),
        ], cup_silver, 72)
        for s in (-1, 1):
            # Ear handles: out from the rim, a thumb scroll, home to the bowl.
            path = [(0.05, 0.158), (0.064, 0.176), (0.082, 0.184), (0.095, 0.172), (0.097, 0.152), (0.088, 0.127), (0.07, 0.108), (0.053, 0.1), (0.045, 0.096)]
            path = spline([(s * x, 0, 0.066 + z) for x, z in path], 6, False)
            m = len(path) - 1
            swept(path, [0.0042 - 0.0014 * abs(2 * i / m - 1) for i in range(m + 1)], cup_silver, 14)
            curl = [(s * (0.0905 + 0.0085 * (1 - t) * cos(1.2 + 5.2 * t)), 0, 0.066 + 0.1855 + 0.0085 * (1 - t) * sin(1.2 + 5.2 * t)) for t in [i / 14 for i in range(14)]]
            swept(curl, [0.003 - 0.0012 * i / 13 for i in range(14)], cup_silver, 10)


def pencil_jar(count=5):
    """A squat stoneware jar of sharpened pencils. Each stands with its foot
    across the jar and leans on the lip, all turned the same way round, so no
    two cross."""
    mark("furniture", w=0.09, d=0.09, h=0.17)
    lathe(0, 0, 0, [(0, 0), (0.031, 0), (0.034, 0.003), (0.0347, 0.03), (0.0342, 0.076), (0.0358, 0.084), (0.0366, 0.089), (0.0355, 0.093), (0.0325, 0.0925), (0.0311, 0.088)], stoneware, 40)
    lathe(0, 0, 0, [(0.0311, 0.088), (0.0305, 0.07), (0.0302, 0.018), (0.027, 0.011), (0, 0.0105)], jar_dark, 40)
    for i in range(count):
        a = i * tau / count + 0.3
        foot = Vector((0.0225 * cos(a + 2.2), 0.0225 * sin(a + 2.2), 0.0145))
        lip = Vector((0.0268 * cos(a), 0.0268 * sin(a), 0.0925))
        way = (lip - foot).normalized()
        long = (0.137, 0.112, 0.146, 0.128, 0.121)[i % 5]
        # The rubber end stands in the jar; one was put in the wrong way up.
        up = -1 if i == 3 else 1
        middle = foot + way * (long / 2 + 0.019)
        with group(tuple(middle), rot=tuple((way * up).to_track_quat("X", "Z").to_euler())), group((0, 0, -0.0036)):
            pencil(long)


def apple(r=0.039):
    """An apple for the teacher: shoulders, a stalk in its hollow, and the
    five faint lobes it stands on."""
    mark("furniture", w=2 * r, d=2 * r, h=0.085)
    k = r / 0.039
    side = spline([(0.0005, 0.0075, 0), (0.007, 0.0045, 0), (0.0135, 0.0002, 0), (0.0225, 0.002, 0), (0.0315, 0.0115, 0), (0.0375, 0.027, 0), (0.039, 0.0415, 0), (0.0358, 0.055, 0), (0.0275, 0.0645, 0), (0.0175, 0.0668, 0), (0.009, 0.0625, 0), (0.004, 0.0562, 0), (0.0005, 0.0545, 0)], 3, closed=False)
    n = 36
    verts = []
    for p in side:
        low = max(0.0, 1 - p[1] / 0.045)
        high = max(0.0, (p[1] - 0.045) / 0.022)
        for i in range(n):
            t = i * tau / n
            f = 1 + (0.075 * low + 0.03 * high) * cos(5 * t) + 0.022 * cos(t + 0.8) + 0.012 * cos(2 * t)
            verts.append((p[0] * f * cos(t) * k, p[0] * f * sin(t) * k, (p[1] + 0.0016 * high * cos(t - 0.6)) * k))
    rows = len(side)
    faces = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(rows - 1) for i in range(n)]
    mesh("Apple", verts, faces, apple_skin, True)
    stalk = [(0, 0, 0.053 * k), (0.0006, 0.0004, 0.062 * k), (0.0022, 0.0012, 0.072 * k), (0.0052, 0.0022, 0.081 * k)]
    line = spline(stalk, 4, closed=False)
    swept(line, [0.0011 + 0.0009 * (i / (len(line) - 1)) ** 4 for i in range(len(line))], apple_stalk, 8)


def school_slate(w=0.3, h=0.22, sums=()):
    """A scholar's slate lying flat: a grey panel let into a lapped wooden
    frame, with the ghost of the last lesson on it."""
    rail, thick = 0.023, 0.011
    for s in (-1, 1):
        box(0, s * (h - rail) / 2, thick / 2, w, rail, thick, wood, 0.0022)
        # The stiles run under the rails at the lapped corners.
        box(s * (w - rail) / 2, 0, thick / 2 - 0.0006, rail, h - 0.004, thick - 0.0012, wood, 0.0018)
        for t in (-1, 1):
            cyl(s * (w - rail) / 2, t * (h - rail) / 2, thick, 0.0022, 0.0008, brass, n=10)
    box(0, 0, 0.0055, w - 2 * rail + 0.006, h - 2 * rail + 0.006, 0.005, slate_grey, 0)
    for x, y, words, size in sums:
        text(words, x, y, 0.0083, size, slate_chalk, HAND, (0, 0, 0.03))
