"""The old front entrance of a public building of the 1910s, seen from
inside: a carved stone doorway, a big clock on it, an arched window over it,
wall lanterns, an oak hall bench, and the wayfinding that gathers by a
museum's doors (a map of the wing, a rack of gallery guides). First built
for the south end of The Second Copy's hall. Wall pieces stand on a +Y wall
face at y = 0, front toward -Y, centred on x = 0; metres.
"""

from math import atan2, cos, hypot, pi, sin, tau
from random import Random

import studio
from props import finishes as F
from props import museum
from props.exhibits import grid, lathe, setting, tufted_pads, width, wrap
from props.museum import trim
from studio import bar, box, brass, bronze, ebony, group, item, light, mark, mesh, oak, ring, text, tube

FLAT = (pi / 2, 0, 0)  # a turned piece lying on the wall, its top to the room


def _turned(profile, m, n, span=tau, y=0.0, z=0.0, inside=False):
    """A big turned moulding lying on the wall, every segment kept (the
    shared lathe thins them out for the game). `inside` looks inward."""
    volume = sum((a[0] + b[0]) ** 2 * (b[1] - a[1]) for a, b in zip(profile, profile[1:]))
    if (volume < 0) != inside or (volume == 0 and profile[0][0] < profile[-1][0]):
        profile = profile[::-1]
    return studio.obj(m.name, studio.turned(tuple(profile), m, n, span), (0, y, z), FLAT)


def _slab(outline, y0, y1, m, name="Cut stone"):
    """A flat shape in the wall plane, from y0 (its face) back to y1:
    `outline` is (x, z) points, counter-clockwise seen from the room."""
    n = len(outline)
    verts = [(x, y0, z) for x, z in outline] + [(x, y1, z) for x, z in outline]
    faces = [tuple(range(n))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    return mesh(name, verts, faces, m)


def _curve(points, per=8):
    """A smooth line through (x, z) points."""
    out = []
    pts = [points[0], *points, points[-1]]
    for a, b, c, d in zip(pts, pts[1:], pts[2:], pts[3:]):
        for k in range(per):
            t = k / per
            out.append(tuple(0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t**3) for i in (0, 1)))
    return out + [points[-1]]


def _band(path, wide, y0, y1, m, side=1):
    """A square-edged stone band along `path` ((x, z) points), wide(t)
    across, its face at y0 with softened arrises, back to y1; side=-1
    mirrors it."""
    rows = []
    for i, (x, z) in enumerate(path):
        (ax, az), (bx, bz) = path[max(0, i - 1)], path[min(len(path) - 1, i + 1)]
        ln = hypot(bx - ax, bz - az) or 1
        nx, nz = -(bz - az) / ln, (bx - ax) / ln
        h = wide(i / (len(path) - 1)) / 2
        e = min(0.006, h * 0.4)
        section = [(-h, y1), (-h, y0 + e), (-h + e, y0), (-h * 0.35, y0 + e), (h * 0.35, y0 + e), (h - e, y0), (h, y0 + e), (h, y1)]
        rows.append([(side * (x + nx * s), y, z + nz * s) for s, y in section][::-side])
    return grid(rows, m, "Stone band", smooth=False)


# ---- The doorway ---------------------------------------------------------------


def stone_doorway(w=2.12, head=2.46, lines=(), jamb=0.2, shaft=0.3):
    """A carved stone doorway round an opening w wide and `head` high:
    moulded jambs, fluted pilasters, and an entablature with `lines` in
    bronze letters on its frieze under a dentilled cornice. The lintel is
    0.3 m deep, for an exit sign. Returns (half its width at the plinths,
    the height of the cornice's top)."""
    stone, dark = F.limestone, F.limestone_dark
    edge = w / 2 + jamb
    for s in (-1, 1):
        # Let 1.2 cm into the wall, so no slit opens behind its bevel.
        # It runs on behind the pilaster, and the outer bead fills the angle
        # between the two: any slot there would be black.
        box(s * (w / 2 + jamb / 2 + 0.02), -0.034, head / 2 + 0.01, jamb + 0.04, 0.092, head + 0.02, stone, 0.006)
        box(s * (w / 2 + 0.03), -0.086, head / 2, 0.034, 0.022, head, dark, 0.008)
        box(s * (edge + 0.004), -0.074, (head + 0.3) / 2, 0.05, 0.04, head + 0.3, dark, 0.006)
        with group((s * (edge + shaft / 2 + 0.02), 0, 0)):
            museum.pilaster(head + 0.3, shaft)
    # The lintel stands 4 mm proud and the jambs run up behind it: two
    # bevels meeting end to end would leave a black slot across the stone.
    box(0, -0.036, head + 0.15, w + 2 * jamb + 0.08, 0.096, 0.3, stone, 0.003)
    box(0, -0.086, head + 0.03, w + 0.094, 0.022, 0.034, dark, 0.008)
    # The entablature: three fasciae, the frieze, dentils, the cornice.
    top = head + 0.3
    long_ = 2 * (edge + shaft + 0.04)
    for z, h, d, grow, m in [
        (0.03, 0.06, 0.15, 0.0, dark),
        (0.085, 0.05, 0.165, 0.03, dark),
        (0.122, 0.024, 0.185, 0.07, dark),
        (0.304, 0.34, 0.14, -0.02, stone),
        (0.487, 0.026, 0.17, 0.04, dark),
        (0.525, 0.05, 0.185, 0.07, stone),
        (0.59, 0.08, 0.30, 0.30, dark),
        (0.647, 0.034, 0.33, 0.36, stone),
        (0.68, 0.032, 0.36, 0.42, dark),
    ]:
        box(0, (0.012 - d) / 2, top + z, long_ + grow, d + 0.012, h, m, 0.005)
    count = round(long_ / 0.068)
    for i in range(count):
        box(-long_ / 2 + long_ * (i + 0.5) / count, -0.205, top + 0.525, 0.04, 0.056, 0.048, dark, 0.002)
    with item(museum.MARKS):
        for k, line in enumerate(lines):
            size = min(0.112, (long_ - 0.35) / (width(line, 1.0, "Serif-Bold") * 1.12))
            text(line, 0, -0.1414, top + 0.304 + (len(lines) - 1) * 0.074 - k * 0.148, size, F.sign_bronze, "Serif-Bold", spacing=1.12)
    return edge + shaft / 2 + 0.02 + (shaft + 0.1) / 2, top + 0.696


NUMERALS = ("XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI")


def entrance_clock(r=0.34, name="hall-clock"):
    """A public clock in a stone surround with a scroll at either side,
    standing on a ledge at z = 0 (a cornice's top): a white dial with Roman
    numerals in a brass bezel. The dial is item `name`; the hands are
    `name`-hour and `name`-minute, both at twelve, to be turned about the
    dial's centre. Returns that centre's height."""
    stone, dark = F.limestone, F.limestone_dark
    zc = 0.06 + r + 0.1
    box(0, -0.094, 0.03, 2.5 * r * 2 + 0.24, 0.2, 0.06, dark, 0.006)
    with group((0, 0, zc)):
        _turned([(r + 0.1, -0.012), (r + 0.1, 0.075), (r + 0.09, 0.09), (r + 0.066, 0.092), (r + 0.06, 0.108), (r + 0.05, 0.122), (r + 0.03, 0.128), (r + 0.012, 0.12), (r, 0.1), (r - 0.004, 0.03)], stone, 96)
        with item(name):
            _turned([(r + 0.002, 0.03), (r + 0.002, 0.1), (r - 0.008, 0.108), (r - 0.02, 0.104), (r - 0.03, 0.085), (r - 0.032, 0.062)], brass, 96)
            face = [(q * (r - 0.03), 0.063) for q in (0, 0.12, 0.3, 0.5, 0.7, 0.85, 0.95, 1)]
            _turned(face, F.enamel_white, 96)
            for q, half in ((r * 0.845, 0.0011), (r * 0.79, 0.0011)):
                _turned([(q - half, 0.0642), (q + half, 0.0642)], studio.ink, 96)
            for k in range(60):
                a = tau * k / 60
                with group((r * 0.8175 * sin(a), -0.0644, r * 0.8175 * cos(a)), rot=(0, a, 0)):
                    box(0, 0, 0, 0.0075 if k % 5 == 0 else 0.0026, 0.0006, r * 0.055, studio.ink, 0)
            for k, mark_ in enumerate(NUMERALS):
                with group((0, 0, 0), rot=(0, tau * k / 12, 0)):
                    text(mark_, 0, -0.0645, r * 0.645, r * 0.225, studio.ink, "Serif-Bold", spacing=0.92)
        for part, ln, wide, y in (("hour", r * 0.52, 0.021, 0.073), ("minute", r * 0.77, 0.015, 0.081)):
            with item(f"{name}-{part}"):
                _hand(ln, wide, y)
                lathe(0, -y + 0.004, 0, [(0, 0), (0.02, 0), (0.02, 0.006), (0.014, 0.0085), (0, 0.009)], studio.black, n=32, rot=FLAT)
    # The scrolls: a raised band winding out of a small coil against the
    # surround, down and out into a large one on the ledge.
    for s in (-1, 1):
        coil, small = (r + 0.42, 0.155), (r + 0.095, zc + r * 0.55)
        low = []
        for k in range(11):
            a = -pi * 0.5 + (10 - k) * pi / 4
            q = 0.016 + 0.0079 * k
            low.append((coil[0] + q * cos(a), coil[1] + q * sin(a)))
        rise = [(coil[0] - 0.13, coil[1] + 0.1), (r + 0.2, zc - 0.08), (r + 0.155, zc + r * 0.32)]
        high = [(small[0] + q * cos(a), small[1] + q * sin(a)) for q, a in ((0.05 - 0.008 * k, k * pi / 3.2) for k in range(6))]
        path = _curve([*low, *rise, *high], 5)
        with group((0, 0, 0)):
            _band(path, lambda t: 0.034 - 0.012 * abs(t * 2 - 1), -0.135, 0.004, stone, s)
            # The solid stone below the sweep.
            sweep = _curve([low[-1], *rise, high[0]], 6)
            to, end = r + 0.05, atan2(high[0][1] - zc, high[0][0])
            under = [(to * cos(a), zc + to * sin(a)) for a in (end + (-pi / 2 - end) * i / 16 for i in range(17))]
            _slab([(s * x, z) for x, z in [(0, 0.055), (coil[0] - 0.01, 0.055), *sweep, *under]][::s], -0.085, 0.004, dark)
            lathe(s * coil[0], 0.004, coil[1], [(0.1, 0), (0.1, 0.085), (0, 0.09)], dark, n=48, rot=FLAT)
            for (x, z), q in ((coil, 0.022), (small, 0.014)):
                lathe(s * x, 0.0, z, [(q, 0.08), (q, 0.128), (q * 0.6, 0.14), (0, 0.143)], stone, n=32, rot=FLAT)
    return zc


def _hand(ln, wide, y):
    """A pierced-looking spade hand, `ln` long, pointing up from its boss,
    with a short tail."""
    h = wide / 2
    tip = [(h * 0.5, ln * 0.62), (h * 1.5, ln * 0.7), (h * 1.75, ln * 0.77), (h * 1.1, ln * 0.85), (h * 0.35, ln * 0.93), (0, ln)]
    right = [(h * 0.9, -ln * 0.22), (h * 0.5, -ln * 0.05), (h * 0.62, 0.0), *tip]
    _slab([(x, z) for x, z in right] + [(-x, z) for x, z in right[-2::-1]], -y, -y + 0.0025, studio.black, "Clock hand")


# ---- The arched window ---------------------------------------------------------


def lunette(r=1.45, depth=0.4, frame=0.36, rise=0.26, glass=None, glass_item="sky-glass"):
    """A half-round window over a doorway, its sill at z = 0: a stone panel
    with a moulded arch, a keystone and carved bosses, a deep stone reveal
    and an oak sash with radiating bars. It fills a rectangular hole in the
    wall, x +-(r + frame - 0.03) from z = -0.06 to r + rise - 0.03. The glass
    is item `glass_item`, for a room that draws its own view."""
    stone, dark = F.limestone, F.limestone_dark
    wide, high = r + frame, r + rise
    # The panel's face, in rays from the arch to its edge: small cells, for
    # light that falls off smoothly.
    n, m = 72, 7
    rows = []
    for i in range(n + 1):
        a = pi * i / n
        c, s_ = cos(a), sin(a)
        reach = min(wide / abs(c) if abs(c) > 1e-6 else 1e9, high / s_ if s_ > 1e-6 else 1e9)
        inner = r + 0.03
        rows.append([((inner + (reach - inner) * j / m) * c, -0.03, (inner + (reach - inner) * j / m) * s_) for j in range(m + 1)])
    # The corners are square: move the nearest ray's end onto them.
    for s in (-1, 1):
        k = min(range(n + 1), key=lambda i: hypot(rows[i][-1][0] - s * wide, rows[i][-1][2] - high))
        rows[k][-1] = (s * wide, -0.03, high)
    grid(rows, stone, "Window surround", smooth=False)
    # Its edge moulding, on three sides, and a sill across the foot.
    for s in (-1, 1):
        box(s * (wide - 0.01), -0.02, high / 2, 0.07, 0.07, high + 0.05, dark, 0.006)
    box(0, -0.02, high - 0.01, 2 * wide - 0.08, 0.07, 0.07, dark, 0.006)
    box(0, 0.12, -0.035, 2 * wide + 0.16, 0.44, 0.07, dark, 0.008)
    box(0, -0.055, -0.095, 2 * wide + 0.06, 0.11, 0.05, stone, 0.008)
    # The arch: a moulding round it, and the reveal behind.
    _turned([(r + 0.15, 0.028), (r + 0.15, 0.056), (r + 0.135, 0.068), (r + 0.11, 0.068), (r + 0.1, 0.05), (r + 0.05, 0.05), (r + 0.042, 0.064), (r + 0.012, 0.064), (r, 0.05)], dark, 96, pi)
    _turned([(r, 0.052), (r, 0.0), (r, -depth * 0.3), (r, -depth * 0.6), (r, -depth)], stone, 96, pi, inside=True)
    # The keystone, wider at its head, and a carved boss in each corner.
    for s_, d in ((1.0, 0.105), (0.62, 0.122)):
        foot, head = r - 0.035, high + 0.012
        _slab([(-0.085 * s_, foot + 0.02 * (1 - s_)), (0.085 * s_, foot + 0.02 * (1 - s_)), (0.125 * s_, head - 0.05 * (1 - s_)), (-0.125 * s_, head - 0.05 * (1 - s_))], -d, 0.0, dark if s_ == 1 else stone)
    for s in (-1, 1):
        with group((s * (wide - 0.23), -0.028, high - 0.225)):
            lathe(0, 0, 0, [(0.135, 0), (0.135, 0.012), (0.122, 0.022), (0.108, 0.012), (0.1, 0.006), (0, 0.006)], dark, n=64, rot=FLAT)
            for k in range(8):
                a = tau * k / 8
                with group((0, 0, 0), rot=(0, a, 0)):
                    _petal(0.095, 0.034, stone)
            lathe(0, 0, 0, [(0.027, 0.004), (0.027, 0.02), (0.018, 0.03), (0, 0.033)], dark, n=32, rot=FLAT)
    # The sash: an outer frame, two half rings and seven bars.
    y = depth * 0.62
    with group((0, y, 0)):
        for ro, ri, d in ((r + 0.004, r - 0.075, 0.04), (r * 0.71, r * 0.71 - 0.04, 0.026), (r * 0.36, r * 0.36 - 0.05, 0.03)):
            _turned([(ri, -0.028), (ri, d - 0.006), (ri + 0.006, d), (ro - 0.006, d), (ro, d - 0.006), (ro, -0.028)], oak, 72, pi)
        box(0, 0, 0.035, 2 * r - 0.06, 0.07, 0.07, oak, 0.006)
        for k in range(1, 8):
            a = -pi / 2 + pi * k / 8
            lo = r * 0.36 - 0.02
            with group((0, 0, 0), rot=(0, a, 0)):
                box(0, 0, (lo + r - 0.05) / 2, 0.036, 0.05, r - 0.05 - lo, oak, 0.005)
        for a in (-pi / 4, 0, pi / 4):
            with group((0, 0, 0), rot=(0, a, 0)):
                box(0, 0, (r * 0.36) / 2 + 0.01, 0.03, 0.044, r * 0.36 - 0.05, oak, 0.004)
        with item(glass_item):
            _turned([(q * r / 6, -0.02) for q in range(7)], glass or F.clerestory_glass, 72, pi)


def _petal(ln, wide, m):
    """A rounded leaf lying on the wall, pointing up from the origin."""
    rows = []
    for i in range(9):
        t = i / 8
        h = wide * sin(pi * min(1, t * 0.92 + 0.06)) ** 0.7
        lift = 0.007 + 0.016 * sin(pi * t) ** 0.8
        rows.append([(h * q, -0.006 - lift * (1 - q * q) ** 0.5, 0.02 + (ln - 0.02) * t) for q in (-1, -0.75, -0.4, 0, 0.4, 0.75, 1)])
    return grid(rows, m, "Leaf")


# ---- What stands along the wall ------------------------------------------------


def wall_lantern(power=9.0, tint="ffca8c"):
    """A bronze lantern with milk-glass panels on a scrolled wall arm, the
    small sister of a hall's pendants. Its middle hangs at z = 0, 0.27 m off
    the wall."""
    box(0, -0.011, 0.02, 0.12, 0.022, 0.42, bronze, 0.006)
    box(0, -0.026, 0.02, 0.078, 0.016, 0.36, bronze, 0.006)
    for z in (-0.13, 0.17):
        lathe(0, -0.032, z, [(0.012, 0), (0.012, 0.006), (0.006, 0.011), (0, 0.012)], brass, n=20, rot=FLAT)
    tube([(0, -0.03, -0.1), (0, -0.1, -0.16), (0, -0.2, -0.1), (0, -0.16, 0.1), (0, -0.11, 0.24), (0, -0.19, 0.335), (0, -0.27, 0.3)], 0.011, bronze, bezier=True)
    tube([(0, -0.03, 0.17), (0, -0.07, 0.2), (0, -0.115, 0.23)], 0.008, bronze, bezier=True)
    with group((0, -0.27, 0)):
        lathe(0, 0, -0.245, [(0, 0), (0.012, 0.004), (0.017, 0.018), (0.01, 0.03), (0.022, 0.044), (0.06, 0.062), (0.092, 0.072), (0.098, 0.082), (0.094, 0.09), (0, 0.09)], bronze, n=6)
        lathe(0, 0, 0.165, [(0, 0), (0.108, 0), (0.114, 0.008), (0.108, 0.016), (0.09, 0.034), (0.05, 0.062), (0.026, 0.086), (0.03, 0.098), (0.02, 0.112), (0.008, 0.13), (0, 0.134)], bronze, n=6)
        ring(0, 0, 0.303, 0.014, 0.0035, bronze, rot=(pi / 2, 0, 0), n=16)
        for k in range(6):
            a = tau * k / 6
            bar((0.094 * cos(a), 0.094 * sin(a), -0.16), (0.1 * cos(a), 0.1 * sin(a), 0.168), 0.0065, bronze, n=8)
            b = a + tau / 12
            with group((0.0825 * cos(b), 0.0825 * sin(b), 0.004), rot=(0, 0, b + pi / 2)):
                box(0, 0, 0, 0.088, 0.004, 0.324, F.lantern_glass, 0)
                box(0, -0.004, 0.07, 0.09, 0.005, 0.007, bronze, 0)
    light((0, -0.27, 0), power, tint, 0.075)


def hall_bench(w=1.35, d=0.5, h=0.98, seat=0.45):
    """An oak hall bench of about 1915, its back (y = 0) to a wall: square
    posts, a panelled back, flat arms and a buttoned leather seat."""
    with group((0, -d / 2, 0)), studio.marking(free=True):
        mark("seat", seat=seat)
    p = 0.062
    for s in (-1, 1):
        x = s * (w / 2 - p / 2)
        box(x, -p / 2, h / 2, p, p, h, oak, 0.005)
        box(x, -p / 2, h + 0.008, p + 0.014, p + 0.014, 0.018, ebony, 0.005)
        box(x, -d + p / 2, 0.315, p, p, 0.63, oak, 0.005)
        for y in (-p / 2, -d + p / 2):
            box(x, y, 0.02, p + 0.01, p + 0.01, 0.04, ebony, 0.004)
        # The arm, run a little past its post, with a cleat under its nose.
        box(x, -d / 2 - 0.012, 0.642, 0.088, d - 0.03, 0.026, oak, 0.007)
        box(x, -d + p + 0.02, 0.61, 0.03, 0.05, 0.04, oak, 0.006)
        box(x, -d / 2, 0.36, 0.032, d - 2 * p + 0.01, 0.09, oak, 0.004)
        box(x, -d / 2, 0.14, 0.03, d - 2 * p + 0.01, 0.045, oak, 0.004)
        for k in range(3):
            box(x, -d / 2 + (k - 1) * 0.095, 0.517, 0.014, 0.038, 0.23, oak, 0.003)
    inner = w - 2 * p
    for z, hh, t in ((h - 0.075, 0.1, 0.036), (0.53, 0.08, 0.032)):
        box(0, -p / 2, z, inner + 0.01, t, hh, oak, 0.005)
    count = max(2, round(inner / 0.4))
    zc, tall = (0.57 + h - 0.125) / 2, h - 0.125 - 0.57
    box(0, -p / 2 + 0.008, zc, inner + 0.004, 0.012, tall + 0.02, oak, 0)
    for i in range(count):
        x = -inner / 2 + inner * (i + 0.5) / count
        with group((x, -p / 2, 0)):
            trim(0, -0.006, zc, inner / count - 0.044, tall - 0.006, 0.015, 0.016, ebony)
            box(0, -0.004, zc, inner / count - 0.12, 0.016, tall - 0.082, oak, 0.007)
        if i:
            box(x - inner / count / 2, -p / 2, zc, 0.046, 0.032, tall + 0.01, oak, 0.004)
    box(0, -d + p / 2, 0.352, inner + 0.01, 0.034, 0.1, oak, 0.004)
    trim(0, -d + p / 2 - 0.018, 0.352, inner - 0.06, 0.06, 0.007, 0.007, ebony)
    box(0, -d / 2 - 0.01, 0.392, inner + 0.004, d - 0.075, 0.02, oak, 0.002)
    box(0, -d / 2, 0.14, inner + w * 0.02, 0.03, 0.04, oak, 0.004)
    with group((0, -d / 2 - 0.008, seat - 0.05)):
        tufted_pads(inner - 0.012, d - 0.085, 0.05)


def _case(w, h, z, title, field):
    """A shallow oak case with a moulded frame, a small cornice and a bronze
    title rail; returns the height its contents may reach."""
    box(0, -0.012, z, w, 0.024, h, field, 0)
    trim(0, -0.03, z, w + 0.09, h + 0.09, 0.055, 0.06, oak)
    trim(0, -0.062, z, w + 0.05, h + 0.05, 0.014, 0.014, ebony)
    trim(0, -0.034, z, w + 0.002, h + 0.002, 0.012, 0.044, ebony)
    top = z + h / 2 + 0.045
    for dz, d, grow, hh, m in ((0.012, 0.078, 0.02, 0.024, ebony), (0.036, 0.098, 0.06, 0.026, oak), (0.057, 0.116, 0.1, 0.018, ebony)):
        box(0, -d / 2, top + dz, w + 0.09 + grow, d, hh, m, 0.005)
    rail = 0.13
    box(0, -0.0255, z + h / 2 - rail / 2 - 0.005, w - 0.02, 0.005, rail, F.sign_bronze, 0)
    size = min(0.082, (w - 0.2) / (width(title, 1.0, "Serif-Bold") * 1.14))
    text(title, 0, -0.0284, z + h / 2 - rail / 2 - 0.005, size, F.sign_gold, "Serif-Bold", spacing=1.14)
    return z + h / 2 - rail - 0.01


def wing_map(galleries, z=1.95, w=1.36, h=1.08, title="THE HISTORIC WING", foot="", here="YOU ARE HERE"):
    """A framed plan of a museum wing, its rooms raised in their galleries'
    colours: `galleries` is six (numeral, name, colour finish), I to III down
    the west side from the north, IV to VI down the east. North is up, and a
    red spot marks the doors at the south end of the hall."""
    top = _case(w, h, z, title, F.board_field)
    base = z - h / 2
    y = -0.0245
    # The plan, 1:48. Hall x +-4, y 0..24; rotunda round (0, 31.2).
    k = 0.0207
    x0, z0 = -w / 2 + 0.355, base + 0.12
    at = lambda px, py: (x0 + px * k, z0 + py * k)

    def room(px0, py0, px1, py1, m, t=0.007):
        (ax, az), (bx, bz) = at(px0, py0), at(px1, py1)
        box((ax + bx) / 2, y - t / 2, (az + bz) / 2, bx - ax, t, bz - az, m, 0.0015)

    room(-4, 0, 4, 24, F.limestone, 0.004)
    room(-1.5, 23.6, 1.5, 25.6, F.limestone, 0.004)
    cx, cz = at(0, 31.2)
    lathe(cx, y, cz, [(6.4 * k, 0), (6.4 * k, 0.0032), (6.25 * k, 0.004), (3.2 * k, 0.004), (0, 0.004)], F.limestone, n=12, rot=FLAT)
    for j in range(8):
        with group((cx, y - 0.0043, cz), rot=(0, tau * j / 8, 0)):
            ln = 0.075 if j % 2 == 0 else 0.05
            mesh("Star", [(-0.011, 0, 0.016), (0.011, 0, 0.016), (0, 0, ln)], [(0, 1, 2)], F.marble_green if j % 2 == 0 else F.sign_bronze)
    for i, (numeral, _, m) in enumerate(galleries):
        south = 16.2 - 8.0 * (i % 3)
        px0 = -12.6 if i < 3 else 4.4
        room(px0, south, px0 + 8.2, south + 7.6, m)
        # The doorway between it and the hall.
        dx = -4.45 if i < 3 else 3.95
        room(dx, south + 2.7, dx + 0.5, south + 4.9, F.limestone, 0.0085)
        tx, tz = at(px0 + 4.1, south + 3.8)
        text(numeral, tx, y - 0.0076, tz, 0.072, F.board_field, "Serif-Bold", spacing=1.0)
    text("HALL", *_flat(at(0, 13), y - 0.0046), 0.03, studio.ink, "Sans-Bold", spacing=1.1)
    text("ROTUNDA", *_flat((cx, cz - 0.098), y - 0.0046), 0.024, studio.ink, "Sans-Bold", spacing=1.1)
    hx, hz = at(0, 1.6)
    lathe(hx, y - 0.004, hz, [(0.0165, 0), (0.0165, 0.004), (0.013, 0.006), (0, 0.007)], F.flag_red, n=32, rot=FLAT)
    text(here, hx, y - 0.0005, base + 0.07, 0.034, F.flag_red, "Sans-Bold", spacing=1.05)
    # North.
    nx, nz = -w / 2 + 0.075, top - 0.105
    mesh("North arrow", [(nx - 0.017, y - 0.001, nz), (nx, y - 0.001, nz + 0.012), (nx + 0.017, y - 0.001, nz), (nx, y - 0.001, nz + 0.06)], [(0, 1, 3), (1, 2, 3)], studio.ink)
    text("N", nx, y - 0.0005, nz - 0.028, 0.042, studio.ink, "Serif-Bold")
    # The key.
    left, room_ = 0.015, w / 2 - 0.12
    pitch = (top - base - 0.2) / 6
    for i, (numeral, name, m) in enumerate(galleries):
        zz = top - 0.055 - pitch * (i + 0.5)
        box(left + 0.045, y - 0.003, zz, 0.09, 0.006, pitch - 0.024, m, 0.0015)
        text(numeral, left + 0.045, y - 0.0066, zz, 0.05, F.board_field, "Serif-Bold", spacing=1.0)
        lines = wrap(name, room_, 0.046, "Serif-Bold")
        step = 0.046 * 0.78 * 1.3
        setting(lines, left + 0.115, y - 0.0004, zz + step * (len(lines) - 1) / 2, 0.046, "Serif-Bold", leading=1.3)
    if foot:
        text(foot, left, y - 0.0005, base + 0.05, 0.027, studio.ink, "Sans-Regular", align="LEFT")


def _flat(at, y):
    return at[0], y, at[1]


def guide_rack(galleries, z=1.95, w=1.36, h=1.08, title="GALLERY GUIDES", seed=8):
    """An oak rack of folded guides, two rows of six, one colour a gallery;
    `galleries` as in wing_map. Some stacks have run low."""
    top = _case(w, h, z, title, oak)
    base = z - h / 2
    rnd = Random(seed)
    pitch = (w - 0.03) / 6
    tall = (top - base - 0.012) / 2
    lw, lh = 0.162, 0.305
    for row in range(2):
        foot = base + 0.008 + (1 - row) * tall
        # The shelf, the back bead over the row, and the lip in front.
        box(0, -0.07, foot + 0.008, w - 0.012, 0.092, 0.016, oak, 0.003)
        box(0, -0.112, foot + 0.034, w - 0.012, 0.012, 0.068, oak, 0.003)
        box(0, -0.1125, foot + 0.071, w - 0.012, 0.017, 0.01, ebony, 0.003)
        for i, (numeral, name, m) in enumerate(galleries):
            x = -(w - 0.03) / 2 + pitch * (i + 0.5)
            if i:
                box(x - pitch / 2, -0.066, foot + 0.1, 0.01, 0.084, 0.19, oak, 0.003)
            box(x, -0.1184, foot + 0.034, 0.062, 0.0016, 0.032, brass, 0.0006)
            text(numeral, x, -0.1195, foot + 0.034, 0.026, studio.ink, "Serif-Bold", spacing=1.0)
            # A stack leaning on the back, in a few bundles, none quite square
            # to the next.
            bundles, thick = rnd.choice(((4, 0.0115), (3, 0.0115), (4, 0.01), (2, 0.009), (1, 0.008)))
            for q in range(bundles):
                with group((x + rnd.uniform(-0.004, 0.004), -0.053 - thick * (q + 0.5), foot + 0.018), rot=(-0.082, rnd.uniform(-0.02, 0.02), 0)):
                    box(0, 0, lh / 2, lw, thick - 0.0004, lh, F.label_card, 0.0008)
                    if q == bundles - 1:
                        f = -thick / 2 - 0.0004
                        box(0, f, lh - 0.071, lw - 0.002, 0.0008, 0.14, m, 0)
                        text(numeral, 0, f - 0.0009, lh - 0.071, 0.088, F.board_field, "Serif-Bold", spacing=1.0)
                        words = wrap(name, lw - 0.018, 0.0178, "Serif-Bold")
                        setting(words, -lw / 2 + 0.01, f - 0.0005, lh - 0.165, 0.0178, "Serif-Bold", leading=1.3)
