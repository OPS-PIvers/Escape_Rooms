"""The school play's leftovers: a dress form, a paper crown, the big stage
star on its broom handle and a camel-back costume trunk.

Everything is built at the origin, on the floor, front toward -Y."""

from math import cos, exp, pi, sin, tau
from random import Random

from mathutils import Vector

from forms import loft
from props.boiler_room import grained, spline, swept
from studio import ball, bar, box, brass, cyl, group, iron, lathe, material, mesh, steel, wood

ticking = material("Dress form ticking", "cbbfa5", 0.86, speckle=60, micro=260)
seam_tape = material("Dress form tape", "8a7a5c", 0.8, speckle=40)
gilt_paper = material("Gilt paper", "d6a844", 0.4, 0.4, speckle=30, micro=70)
glitter = material("Glitter card", "d9a53a", 0.34, 0.5, speckle=300, micro=420)
card_back = material("Corrugated card", "9b7a50", 0.9, speckle=30)
parcel_tape = material("Gummed tape", "b89a63", 0.55, speckle=18)
trunk_canvas = material("Trunk canvas", "3d4438", 0.8, speckle=40, micro=240)
trunk_iron = material("Trunk ironwork", "3a3835", 0.5, 0.55, speckle=20, micro=150)
strap = material("Trunk leather", "4a2c1a", 0.6, speckle=40)

# Height, half width, half depth and how far the middle sits forward.
BODY = [
    (0.735, 0.156, 0.112, 0.0),
    (0.775, 0.168, 0.12, 0.002),
    (0.84, 0.176, 0.124, 0.006),
    (0.91, 0.166, 0.115, 0.004),
    (0.98, 0.134, 0.096, -0.002),
    (1.03, 0.122, 0.089, -0.004),
    (1.08, 0.128, 0.094, -0.005),
    (1.15, 0.148, 0.106, -0.006),
    (1.21, 0.158, 0.11, -0.004),
    (1.27, 0.163, 0.1, 0.0),
    (1.32, 0.17, 0.085, 0.006),
    (1.352, 0.158, 0.073, 0.01),
    (1.374, 0.118, 0.061, 0.012),
    (1.392, 0.077, 0.053, 0.011),
    (1.415, 0.056, 0.05, 0.008),
    (1.455, 0.051, 0.049, 0.004),
    (1.475, 0.052, 0.05, 0.004),
]


def _skin(z, a, out=0.0):
    """A point on the body at height z and angle a (0 at its left, -pi/2 in
    front)."""
    rows = BODY
    z = min(max(z, rows[0][0]), rows[-1][0])
    k = next((i for i in range(len(rows) - 1) if z <= rows[i + 1][0]), len(rows) - 2)
    p = [rows[min(max(k + d, 0), len(rows) - 1)] for d in (-1, 0, 1, 2)]
    t = (z - p[1][0]) / (p[2][0] - p[1][0])

    def ease(i):
        a_, b, c, d = (q[i] for q in p)
        return 0.5 * (2 * b + (c - a_) * t + (2 * a_ - 5 * b + 4 * c - d) * t * t + (3 * b - a_ - 3 * c + d) * t**3)

    w, d, y = ease(1), ease(2), ease(3)
    c, s = cos(a), sin(a)
    x = w * abs(c) ** 0.86 * (1 if c >= 0 else -1)
    v = d * abs(s) ** 0.9 * (1 if s >= 0 else -1)
    # The bust, moulded in one soft shelf as they were.
    for side in (-1, 1):
        q = ((x - side * 0.068) / 0.052) ** 2 + ((z - 1.185) / 0.056) ** 2
        if v < 0:
            v -= 0.034 * exp(-q)
    n = Vector((c / max(w, 0.01), s / max(d, 0.01), 0)).normalized()
    return (x + n.x * out, y + v + n.y * out, z)


def dress_seams(n=72):
    """The dummy's piped seams, waist tape and arm plates. In a baked room give them a piece
    of their own that casts no shadow: a cord a millimetre thick would smear
    its shade across the whole panel under it."""
    # Piped seams, front, back, sides and through the bust, and a waist tape.
    for a in (-pi / 2, pi / 2, 0.0, pi):
        painted = [_skin(0.742 + 0.72 * i / 44, a, 0.0006) for i in range(45)]
        swept(painted, 0.0011, seam_tape, 6)
    for s in (-1, 1):
        painted = []
        for i in range(41):
            t = i / 40
            z = 0.742 + 0.585 * t
            painted.append(_skin(z, -pi / 2 + s * (0.52 - 0.1 * sin(pi * t) + 0.3 * t * t), 0.0006))
        swept(painted, 0.001, seam_tape, 6)
    loft([[_skin(z, k * tau / n, o) for k in range(n)] for z, o in ((1.024, 0.0005), (1.0245, 0.0018), (1.0355, 0.0018), (1.036, 0.0005))], seam_tape, cap=(False, False), name=seam_tape.name)
    # Bound plates where the arms would be, shaped to the shoulder they sit on.
    for s in (-1, 1):
        def plate_at(q, turn, out):
            y, z = 0.047 * q * cos(turn), 1.268 + 0.058 * q * sin(turn)
            a = min(1.0, abs(y) / 0.1) ** (1 / 0.9) * (1 if y > 0 else -1)
            return _skin(z, a if s > 0 else pi - a, out)

        rings = [[plate_at(q, s * k * tau / 48, out) for k in range(48)] for q, out in ((1.02, -0.002), (1.0, 0.0022), (0.97, 0.0034), (0.8, 0.0036), (0.5, 0.0038), (0.2, 0.004), (0.02, 0.004))]
        loft(rings, seam_tape, cap=(False, True), name=seam_tape.name)
        cord = [plate_at(0.985, k * tau / 48, 0.003) for k in range(49)]
        swept(cord, 0.0021, seam_tape, 8)
        x, y, z = plate_at(0.01, 0, 0.004)
        ball(x, y, z, 0.003, 0.0075, 0.0075, brass)



def dress_form(crown=True, seams=True):
    """A tailor's dummy on a turned pole and three iron feet, 1.5 m."""
    # Feet: cast scrolls out from a collar.
    for k in range(3):
        a = k * tau / 3 + pi / 2
        path = spline([(0.028, 0.2), (0.075, 0.225), (0.135, 0.17), (0.19, 0.07), (0.245, 0.022), (0.272, 0.034)], 7, False)
        swept([(r * cos(a), r * sin(a), z) for r, z in path], [0.0125 - 0.004 * i / (len(path) - 1) for i in range(len(path))], iron, 14)
        ball(0.245 * cos(a), 0.245 * sin(a), 0.011, 0.017, 0.017, 0.011, iron)
    lathe(0, 0, 0, [(0, 0.15), (0.012, 0.152), (0.02, 0.165), (0.031, 0.18), (0.033, 0.215), (0.024, 0.235), (0.03, 0.25), (0.03, 0.262), (0.021, 0.27), (0, 0.27)], iron, 40)
    lathe(0, 0, 0, [(0.0155, 0.265), (0.02, 0.29), (0.026, 0.33), (0.0185, 0.38), (0.0165, 0.43), (0.022, 0.45), (0.022, 0.462), (0.0165, 0.475), (0.0155, 0.74)], wood, 36)
    # The height screw.
    cyl(0.028, 0, 0.456, 0.005, 0.03, brass, (0, pi / 2, 0), n=16)
    box(0.047, 0, 0.456, 0.006, 0.008, 0.026, brass, 0.002)
    n, zs = 72, [0.735 + (1.475 - 0.735) * i / 58 for i in range(59)]
    loft([[_skin(z, k * tau / n) for k in range(n)] for z in zs], ticking, cap=(False, False), name=ticking.name)
    # The base board under the hips and the cap on the neck.
    loft([[_skin(0.735, k * tau / n, o)[:2] + (z,) for k in range(n)] for z, o in ((0.722, -0.004), (0.724, 0.0015), (0.738, 0.0015), (0.74, -0.001))], wood, name="Base board")
    lathe(0, 0.004, 1.473, [(0, 0), (0.051, 0), (0.0535, 0.003), (0.0535, 0.009), (0.046, 0.014), (0.02, 0.018), (0.012, 0.024), (0.014, 0.034), (0.02, 0.042), (0.0185, 0.054), (0.009, 0.061), (0, 0.062)], wood, 44)
    if seams:
        dress_seams()
    if crown:
        with group((0, 0.004, 1.489), rot=(0.05, -0.09, 0.3)):
            paper_crown(0.0585)
        for a in (-1.9, -1.2):
            ball(0.0605 * cos(a), 0.004 + 0.0605 * sin(a), 1.499, 0.0022, 0.0022, 0.0022, steel)


def paper_crown(r=0.09, h=0.075, points=7):
    """A crown cut from gilt paper, its points a little bent."""
    n = points * 16
    rng = Random(3)
    lean = [rng.uniform(-0.1, 0.24) for _ in range(points)]

    def rim(k, t, skin):
        u = k / n * points
        i, f = int(u) % points, u % 1.0
        tip = 1 - abs(f - 0.5) * 2
        top = h * (0.42 + 0.58 * tip)
        z = top * t
        q = r + skin + lean[i] * max(0.0, z - h * 0.4) + 0.05 * z
        a = k / n * tau
        return (q * cos(a), q * sin(a), z)

    ups = [0, 0.25, 0.5, 0.75, 1.0]
    walls = [[rim(k, t, 0.0008) for k in range(n)] for t in ups] + [[rim(k, t, 0.0) for k in range(n)] for t in reversed(ups)]
    loft(walls + walls[:1], gilt_paper, cap=(False, False), smooth=False, name=gilt_paper.name)
    # The lapped join at the back.
    with group((0, r + 0.0022, h * 0.21)):
        box(0, 0, 0, 0.018, 0.0008, h * 0.4, gilt_paper, 0)


def play_star(r=0.36, inner=0.155, handle=0.95):
    """The star over the stable: two layers of card folded to a ridge, gold
    with glitter, taped to a broom handle. It lies face up, handle to -Y."""
    z = 0.03
    rng = Random(9)
    tips = []
    for k in range(10):
        q = r if k % 2 == 0 else inner
        a = k * tau / 10 + pi / 2
        bend = rng.uniform(-0.007, 0.012) if k % 2 == 0 else 0
        tips.append(Vector((q * cos(a), q * sin(a), z + bend)))
    top = Vector((0, 0, z + 0.05))
    # Each facet in small triangles, so the light can turn across it.
    step = 6
    for k in range(10):
        a, b = tips[k], tips[(k + 1) % 10]
        verts, faces, index = [], [], {}
        for i in range(step + 1):
            for j in range(step + 1 - i):
                p = top + (a - top) * (i / step) + (b - top) * (j / step)
                index[i, j] = len(verts)
                verts.append(tuple(p))
        for i in range(step):
            for j in range(step - i):
                faces.append((index[i, j], index[i + 1, j], index[i, j + 1]))
                if j < step - i - 1:
                    faces.append((index[i + 1, j], index[i + 1, j + 1], index[i, j + 1]))
        mesh(glitter.name, verts, faces, glitter)
    # The card's cut edge and its back.
    low = [p - Vector((0, 0, 0.005)) for p in tips]
    ring_ = [tuple(p) for p in tips] + [tuple(p) for p in low]
    mesh(card_back.name, ring_, [(k + 10, (k + 1) % 10 + 10, (k + 1) % 10, k) for k in range(10)], card_back)
    mesh(card_back.name, [tuple(p) for p in low] + [(0, 0, z - 0.005)], [((k + 1) % 10, k, 10) for k in range(10)], card_back)
    cyl(0, 0.02 - (handle + 0.2) / 2 + 0.1, 0.0125, 0.0125, handle + 0.2, wood, (pi / 2, 0, 0), n=20)
    ball(0, 0.02 - handle - 0.1, 0.0125, 0.0125, 0.008, 0.0125, wood)
    # Glitter that has come off.
    for k in range(34):
        box(rng.uniform(-0.29, 0.29), rng.uniform(-0.6, 0.42), 0.0007, 0.0036, 0.0028, 0.0006, glitter, 0, (0, 0, rng.uniform(0, 3)))


def steamer_trunk(w=0.76, d=0.44, h=0.34, crown=0.15):
    """A camel-back trunk: canvas on a pine box, bent oak slats over the
    lid, stamped iron corners, a hasp lock and leather end handles."""
    box(0, 0, h / 2 + 0.012, w, d, h - 0.024, trunk_canvas, 0.006)
    for x in (-w / 2 + 0.05, w / 2 - 0.05):
        for y in (-d / 2 + 0.05, d / 2 - 0.05):
            cyl(x, y, 0.007, 0.014, 0.014, trunk_iron, n=20)
    # The lid's end profile, an arch over the box.
    n = 26

    def arch(x, lift=0.0, foot=0.0):
        return [(x, -(d / 2 + lift) * cos(pi * i / n), h + foot + 0.036 * min(1, 2.6 * sin(pi * i / n)) + (crown - 0.036 + lift) * max(0.0, sin(pi * i / n)) ** 0.8) for i in range(n + 1)] + [(x, d / 2 + lift, h + 0.002), (x, -d / 2 - lift, h + 0.002)]

    loft([arch(x) for x in (-w / 2, w / 2)], trunk_canvas, smooth=False, name=trunk_canvas.name)
    # Slats: three over the lid from front to back, two along the box.
    for x in (-w * 0.32, 0.0, w * 0.32):
        outer, under = arch(0, 0.0085)[: n + 1], arch(0, 0.0)[: n + 1]
        verts = [(x + s * 0.022, y, z) for s in (-1, 1) for _, y, z in outer] + [(x + s * 0.022, y, z) for s in (-1, 1) for _, y, z in under]
        k = n + 1
        faces = [(i, k + i, k + i + 1, i + 1) for i in range(n)] + [(2 * k + i, i, i + 1, 2 * k + i + 1) for i in range(n)] + [(k + i, 3 * k + i, 3 * k + i + 1, k + i + 1) for i in range(n)]
        grained(mesh(wood.name, verts, faces, wood))
        for y in (-d / 2 - 0.0085, d / 2 + 0.0085):
            box(x, y, h / 2 + 0.01, 0.044, 0.012, h - 0.05, wood, 0.002)
            for z in (0.04, h - 0.035, h + 0.03):
                ball(x, y * (1 + 0.012 / d), z, 0.006, 0.004, 0.006, brass)
    for y in (-d / 2 - 0.006, d / 2 + 0.006):
        for z in (0.03, h - 0.014, h + 0.018):
            box(0, y, z, w + 0.006, 0.01, 0.024, trunk_iron, 0.002)
    for x in (-w / 2 - 0.004, w / 2 + 0.004):
        for z in (0.03, h - 0.014, h + 0.018):
            box(x, 0, z, 0.01, d + 0.02, 0.024, trunk_iron, 0.002)
        # Corner clasps.
        for y in (-d / 2 + 0.018, d / 2 - 0.018):
            box(x * 1.006, y, h / 2, 0.007, 0.05, h - 0.03, trunk_iron, 0.002)
        # A leather handle, stitched into two loops.
        s = 1 if x > 0 else -1
        grip = [(x + s * (0.012 + 0.03 * sin(pi * i / 14)), -0.085 + 0.17 * i / 14, h * 0.62 - 0.012 * sin(pi * i / 14)) for i in range(15)]
        swept(grip, 0.0095, strap, 12)
        for y in (-0.088, 0.088):
            box(x + s * 0.011, y, h * 0.62, 0.012, 0.03, 0.045, trunk_iron, 0.003)
            for z in (-0.014, 0.014):
                ball(x + s * 0.017, y, h * 0.62 + z, 0.003, 0.004, 0.004, brass)
    # Hasp lock in the middle, with a draw bolt on each side of it.
    f = -d / 2 - 0.0125
    box(0.058, f + 0.001, h - 0.03, 0.062, 0.008, 0.085, brass, 0.003)
    box(0.058, f - 0.004, h + 0.01, 0.036, 0.006, 0.07, brass, 0.003)
    cyl(0.058, f - 0.0045, h - 0.045, 0.009, 0.006, brass, (pi / 2, 0, 0), n=24)
    box(0.058, f - 0.0077, h - 0.0455, 0.0026, 0.0008, 0.009, trunk_iron, 0)
    for x in (-w * 0.2, w * 0.24):
        box(x, f - 0.002, h - 0.006, 0.02, 0.008, 0.075, brass, 0.002)
        bar((x - 0.012, f - 0.008, h + 0.02), (x + 0.012, f - 0.008, h + 0.02), 0.003, brass, n=12)
