"""A reading corner in an old school library: lamps, an open dictionary, a
floor cushion and a blanket, rolled wall maps, tied magazines and cartons.

Everything is built at the origin, on the floor or the table, front toward
-Y; the lamps hang from a ceiling at z = 0."""

from math import cos, exp, pi, sin, tau
from random import Random

from mathutils import Vector, noise

from forms import loft
from props.boiler_room import enamel_white, galvanised, spline, swept
from studio import (
    ball, bar, box, brass, cyl, dark, group, iron, lathe, material, mesh, opalescent, paper, ring, tube, wood,
)

shade_green = material("Shade enamel green", "1f4a3a", 0.26, 0.05, coat=0.5)
page_edges = material("Page edges", "d8c79f", 0.8, speckle=70, micro=420)
buckram = material("Dictionary bookcloth", "5a2420", 0.72, speckle=60, micro=300)
moleskin = material("Cushion wool", "6d2f2a", 0.95, speckle=50)
blanket_wool = material("Blanket wool", "56604f", 0.95, speckle=60)
blanket_stripe = material("Blanket wool stripe", "c4b48e", 0.95, speckle=60)
map_linen = material("Map linen", "cbb98e", 0.85, speckle=60, micro=260)
string = material("Parcel string", "b9a27a", 0.9, speckle=80)
yellow_cover = material("Magazine yellow", "c99a2e", 0.55, speckle=20)
kraft = material("Kraft carton", "8d6d47", 0.88, speckle=30)


# --- Lamps --------------------------------------------------------------------
def enamel_pendant(drop=1.15, r=0.2, rod=True):
    """An enamelled steel shade, green outside and white inside, on a brass
    rod or a cord from the ceiling. Its opal bulb is a little inside the rim."""
    lathe(0, 0, 0, [(0, 0), (0.055, 0), (0.055, -0.006), (0.05, -0.02), (0.03, -0.034), (0.012, -0.038), (0, -0.038)], brass, 48)
    top = -drop + 0.2
    if rod:
        lathe(0, 0, 0, [(0.0062, -0.03), (0.0062, top)], brass, 20)
        ball(0, 0, -0.04, 0.011, 0.011, 0.009, brass)
    else:
        for k in range(2):
            tube([(0.0024 * cos(i * 0.9 + k * pi), 0.0024 * sin(i * 0.9 + k * pi), -0.03 + (top + 0.03) * i / 60) for i in range(61)], 0.0021, dark, res=1)
    z = -drop
    # Socket cup with its collar of holes.
    lathe(0, 0, z, [(0, 0.21), (0.012, 0.21), (0.018, 0.2), (0.021, 0.185), (0.021, 0.165), (0.029, 0.16), (0.031, 0.15), (0.0315, 0.137)], brass, 40)
    k = r / 0.2
    outer = [(0.0315, 0.14), (0.045, 0.1385), (0.066, 0.132), (0.094, 0.115), (0.122, 0.09), (0.148, 0.061), (0.17, 0.033), (0.186, 0.012), (0.1935, 0.003)]
    outer = [(a * k if a > 0.05 else a, b) for a, b in outer]
    lathe(0, 0, z, outer, shade_green, 72)
    lathe(0, 0, z, [(a - 0.0022, b - 0.0022) for a, b in reversed(outer)], enamel_white, 72)
    ring(0, 0, z + 0.0015, 0.1945 * k, 0.0036, shade_green, n=72)
    lathe(0, 0, z, [(0.0135, 0.145), (0.0165, 0.13), (0.03, 0.105), (0.036, 0.08), (0.034, 0.058), (0.023, 0.04), (0.01, 0.033), (0, 0.032)], opalescent, 48)


def barn_lantern(drop=0.62):
    """A tubular barn lantern wired for a bulb, hung by its bail from a hook."""
    lathe(0, 0, 0, [(0, 0), (0.028, 0), (0.028, -0.004), (0.008, -0.009), (0, -0.009)], iron, 32)
    # Hook, then a chain down to the bail.
    hook = spline([(0, 0, -0.006), (0, 0, -0.03), (0.012, 0, -0.04), (0.012, 0, -0.056), (0, 0, -0.062), (-0.011, 0, -0.054)], 6, False)
    swept(hook, 0.0028, iron, 10)
    z = -drop
    top = z + 0.36
    links = max(1, round((-0.058 - top) / 0.021))
    pitch = (-0.058 - top) / links
    for k in range(links):
        with group((0, 0, -0.058 - (k + 0.5) * pitch), rot=(0, 0, k % 2 * pi / 2)):
            swept(spline([(0.0052, 0, 0.0125), (-0.0052, 0, 0.0125), (-0.0056, 0, 0), (-0.0052, 0, -0.0125), (0.0052, 0, -0.0125), (0.0056, 0, 0)], 4) + [(0.0052, 0, 0.0125)], 0.0013, iron, 6)
    bail = spline([(-0.083, 0, z + 0.2), (-0.088, 0, z + 0.27), (-0.05, 0, z + 0.34), (0, 0, z + 0.362), (0.05, 0, z + 0.34), (0.088, 0, z + 0.27), (0.083, 0, z + 0.2)], 8, False)
    swept(bail, 0.0017, iron, 8)
    # Fount, burner, globe plates, chimney.
    lathe(0, 0, z, [(0, 0), (0.07, 0), (0.075, 0.003), (0.078, 0.01), (0.078, 0.036), (0.073, 0.045), (0.05, 0.053), (0.036, 0.056), (0.036, 0.07), (0.05, 0.073), (0.05, 0.078), (0, 0.078)], galvanised, 56)
    cyl(0.048, -0.03, z + 0.055, 0.013, 0.012, galvanised, n=28)
    lathe(0, 0, z, [(0, 0.226), (0.047, 0.226), (0.05, 0.23), (0.05, 0.237), (0.037, 0.243), (0.037, 0.275), (0.046, 0.28), (0.046, 0.288), (0.03, 0.298), (0.012, 0.303), (0, 0.303)], galvanised, 48)
    # The side tubes carry air down from the chimney to the burner.
    for s in (-1, 1):
        side_tube = spline([(s * 0.036, 0, z + 0.284), (s * 0.066, 0, z + 0.281), (s * 0.085, 0, z + 0.25), (s * 0.087, 0, z + 0.15), (s * 0.086, 0, z + 0.06), (s * 0.074, 0, z + 0.024)], 7, False)
        swept(side_tube, 0.0085, galvanised, 16)
    # Glass: an opal globe, with its wire guard.
    lathe(0, 0, z, [(0.032, 0.078), (0.045, 0.1), (0.054, 0.13), (0.055, 0.155), (0.049, 0.187), (0.036, 0.215), (0.034, 0.226)], opalescent, 56)
    for h, r in ((0.13, 0.0575), (0.178, 0.0545)):
        ring(0, 0, z + h, r, 0.0011, iron, n=56)
    for k in range(2):
        a = pi / 4 + k * pi / 2
        for s in (-1, 1):
            path = spline([(0.04, 0.076), (0.0555, 0.115), (0.0585, 0.15), (0.051, 0.195), (0.04, 0.228)], 6, False)
            swept([(s * q * cos(a), s * q * sin(a), z + h) for q, h in path], 0.0011, iron, 6)


# --- On the table ---------------------------------------------------------------
def page_height(t, thick):
    """How high a page stands t of the way (0..1) from the gutter to the
    fore edge. assets/js/lesson/schoolwork.js bends the print to match."""
    return thick * (1 - exp(-t * 11)) * (1 - 0.34 * t**1.7)


def open_book(w=0.264, d=0.36, thick=0.05, cover=buckram):
    """A big book lying open: two curved blocks of pages falling away from
    the gutter, on cloth boards. x is across the spread, head toward +Y."""
    n = 26
    for s in (-1, 1):
        # Boards, spread a little wider than the pages.
        with group((s * (w / 2 + 0.006), 0, 0.0022)):
            box(0, 0, 0, w + 0.008, d + 0.014, 0.0044, cover, 0.0015)
        top = [(w * (i / n) ** 1.5, page_height((i / n) ** 1.5, thick)) for i in range(n + 1)]
        # The fore edge slopes in where the pages slide over one another.
        out = [(x, max(z, 0.0006)) for x, z in top] + [(w - 0.009, 0.0), (0.0, 0.0)]
        rows = []
        for e in range(9):
            y = -d / 2 + d * e / 8
            rows.append([(s * x, y, 0.0046 + z) for x, z in out])
        k = len(out)
        verts = [p for r in rows for p in r]
        faces, edge = [], []
        for e in range(8):
            for i in range(k - 1):
                q = (e * k + i, e * k + i + 1, (e + 1) * k + i + 1, (e + 1) * k + i)
                (faces if i < n else edge).append(q if s > 0 else q[::-1])
        mesh("Pages", verts, faces, paper, True)
        mesh("Page edges", verts, edge, page_edges)
        # Head and tail: the ends of the leaves, in strips under the curve.
        for e, turn in ((0, 1), (8, -1)):
            pts, strip = [], []
            for i in range(n + 1):
                x, z = out[i]
                foot = min(x, w - 0.009)
                pts += [(s * foot, rows[e][0][1], 0.0046), (s * x, rows[e][0][1], 0.0046 + z)]
            for i in range(n):
                q = (2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1)
                strip.append(q if s * turn > 0 else q[::-1])
            mesh("Page edges", pts, strip, page_edges)
    # The spine under the gutter, and a ribbon.
    box(0, 0, 0.0018, 0.02, d + 0.014, 0.0036, cover, 0.001)


def ribbon_marker(d=0.36, m=moleskin):
    path = spline([(0.004, d / 2 - 0.01, 0.012), (0.006, 0, 0.0125), (0.012, -d / 2 + 0.02, 0.013), (0.02, -d / 2 - 0.02, 0.004), (0.034, -d / 2 - 0.05, 0.0012)], 6, False)
    verts = [(x + s * 0.003, y, z) for x, y, z in path for s in (-1, 1)]
    mesh(m.name, verts, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2)[::-1] for i in range(len(path) - 1)], m, True)


# --- On the floor -----------------------------------------------------------------
def cushion(w=0.46, d=0.44, h=0.13, m=moleskin):
    """A piped floor cushion that someone has sat in for years."""
    n = 14
    grid = []
    for skin in (1, -1):
        for j in range(n + 1):
            for i in range(n + 1):
                u, v = i / n * 2 - 1, j / n * 2 - 1
                x = u * w / 2 * (1 - 0.06 * (1 - v * v) * abs(u))
                y = v * d / 2 * (1 - 0.06 * (1 - u * u) * abs(v))
                puff = ((1 - u**4) * (1 - v**4)) ** 0.55
                dent = 0.026 * exp(-((u + 0.1) ** 2 + (v - 0.05) ** 2) * 3.2) if skin > 0 else 0
                crease = 0.004 * noise.noise(Vector((u * 2.1, v * 2.3, skin * 3))) * puff
                z = h / 2 + skin * (h / 2) * puff - dent + crease
                grid.append((x, y, max(z, 0.0008)))
    k = n + 1
    faces = []
    for j in range(n):
        for i in range(n):
            q = j * k + i
            faces.append((q, q + 1, q + k + 1, q + k))
            q += k * k
            faces.append((q, q + k, q + k + 1, q + 1))
    mesh(m.name, grid, faces, m, True)
    rim = [grid[i] for i in range(k)] + [grid[j * k + n] for j in range(1, k)] + [grid[n * k + i] for i in range(n - 1, -1, -1)] + [grid[j * k] for j in range(n - 1, 0, -1)]
    swept(rim + rim[:1], 0.0055, blanket_stripe, 10)


def folded_blanket(w=0.44, d=0.32, folds=4, t=0.019):
    """A wool blanket folded in four, rounded where it turns, two pale
    stripes across it."""
    rng = Random(4)
    for f in range(folds):
        dx, dy = rng.uniform(-0.006, 0.006), rng.uniform(-0.007, 0.007)
        z = f * t * 0.94
        ww, dd = w - rng.uniform(0, 0.012), d - rng.uniform(0, 0.012)

        def section(x):
            pts = []
            for k in range(9):
                a = -pi / 2 - pi * k / 8
                pts.append((x, dy - dd / 2 + t / 2 + t / 2 * cos(a), z + t / 2 + t / 2 * sin(a)))
            for k in range(9):
                a = pi / 2 - pi * k / 8
                pts.append((x, dy + dd / 2 - t / 2 + t / 2 * cos(a), z + t / 2 + t / 2 * sin(a)))
            return pts

        cuts = [-ww / 2, -ww * 0.36, -ww * 0.3, ww * 0.3, ww * 0.36, ww / 2]
        for i, (a, b) in enumerate(zip(cuts, cuts[1:])):
            m = blanket_stripe if i in (1, 3) else blanket_wool
            loft([section(dx + a + (b - a) * q / 4) for q in range(5)], m, cap=(i == 0, i == 4), name=m.name)


def rolled_map(length=1.1, r=0.034):
    """A wall map rolled on its two wooden rods and tied, standing on end."""
    turns = 26
    path = [((r - 0.012 * i / turns / 2) * cos(i * tau / 13), (r - 0.012 * i / turns / 2) * sin(i * tau / 13)) for i in range(turns + 1)]
    lathe(0, 0, 0, [(r - 0.004, 0.03), (r, 0.032), (r, length - 0.032), (r - 0.004, length - 0.03)], map_linen, 40)
    # The rolled edge at each end, seen as a coil.
    for z, up in ((length - 0.03, 1), (0.03, -1)):
        verts, faces = [], []
        for i, (x, y) in enumerate(path):
            verts += [(x, y, z), (x * 0.955, y * 0.955, z - up * 0.004)]
        for i in range(turns):
            q = (2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1)
            faces.append(q[::-1] if up > 0 else q)
        mesh(map_linen.name, verts, faces, map_linen, True)
        cyl(0, 0, z - up * 0.006, r * 0.8, 0.002, dark, n=28)
    lathe(0, 0, 0, [(0, 0), (0.011, 0.001), (0.0135, 0.008), (0.0125, 0.02), (0.0105, 0.03), (0.0105, length - 0.03), (0.0125, length - 0.02), (0.0135, length - 0.008), (0.011, length - 0.001), (0, length)], wood, 24)
    for z in (length * 0.3, length * 0.68):
        ring(0, 0, z, r + 0.0008, 0.0014, string, n=32)
        ring(0, 0, z + 0.004, r + 0.0008, 0.0014, string, n=32)
        ball(0, -r - 0.002, z + 0.002, 0.004, 0.003, 0.004, string)


def tied_magazines(count=14, w=0.175, d=0.252, seed=3):
    """A bundle of back numbers tied both ways with string."""
    rng = Random(seed)
    z = 0.0
    for k in range(count):
        t = rng.uniform(0.0055, 0.008)
        with group((rng.uniform(-0.003, 0.003), rng.uniform(-0.003, 0.003), z), rot=(0, 0, rng.uniform(-0.015, 0.015))):
            box(0, 0, t / 2, w, d, t - 0.0006, yellow_cover, 0.0008)
            box(0.0012, 0, t / 2, w, d - 0.004, t - 0.003, page_edges, 0)
        z += t
    o = 0.0016
    for loop in (
        [(-w / 2 - o, 0, 0.001), (-w / 2 - o, 0, z + o), (w / 2 + o, 0, z + o), (w / 2 + o, 0, 0.001)],
        [(0.01, -d / 2 - o, 0.001), (0.01, -d / 2 - o, z + o), (0.01, d / 2 + o, z + o), (0.01, d / 2 + o, 0.001)],
    ):
        for a, b in zip(loop, loop[1:]):
            bar(a, b, 0.0014, string, n=8)
    ball(0.01, 0, z + 0.003, 0.0055, 0.0045, 0.0035, string)
    for s in (-1, 1):
        swept(spline([(0.01, 0, z + 0.004), (0.01 + s * 0.024, 0.016, z + 0.009), (0.01 + s * 0.034, 0.001, z + 0.003), (0.01 + s * 0.014, -0.009, z + 0.005), (0.01, 0, z + 0.004)], 5, False), 0.0012, string, 6)
        swept(spline([(0.01, 0, z + 0.004), (0.01 + s * 0.02, -0.03, z + 0.003), (0.01 + s * 0.028, -0.055, z + 0.0022)], 5, False), 0.0012, string, 6)
    return z


def carton(w=0.4, d=0.32, h=0.28, m=kraft, lid=True):
    """A lidded storage carton with metal-stitched corners and a finger ring."""
    box(0, 0, h / 2, w, d, h, m, 0.005)
    if lid:
        box(0, 0, h - 0.024, w + 0.011, d + 0.011, 0.05, m, 0.005)
    with group((0, -d / 2 - 0.0008, h * 0.42)):
        ring(0, 0, 0, 0.017, 0.0032, brass, (pi / 2, 0, 0), n=28)
        cyl(0, 0.0004, 0, 0.0155, 0.001, dark, (pi / 2, 0, 0), n=24)
    for s in (-1, 1):
        for z in (0.022, h - 0.075):
            box(s * (w / 2 - 0.0045), -d / 2 + 0.0045, z, 0.0115, 0.0115, 0.028, galvanised, 0.002)
