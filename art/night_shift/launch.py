"""The pilot launch that comes alongside Stage 4. Bow toward -X."""

from math import cos, exp, pi, sin, tau

import studio
from quay import awning, enamel, glass, oxide, ship_white, wire
from studio import (
    aged,
    ball,
    bar,
    black,
    box,
    brass,
    bronze,
    cyl,
    front,
    group,
    hide,
    iron,
    lathe,
    leaf,
    light,
    mesh,
    ring,
    text,
    tube,
)
from wooden import mahogany_dark, rail, varnish

# Station x, half breadth at the gunwale, height of the gunwale.
STATIONS = [
    (-2.94, 0.03, 0.79),
    (-2.49, 0.416, 0.69),
    (-1.984, 0.607, 0.615),
    (-1.46, 0.694, 0.58),
    (-0.7, 0.743, 0.56),
    (0.13, 0.762, 0.555),
    (0.858, 0.735, 0.56),
    (1.63, 0.675, 0.585),
    (2.188, 0.575, 0.62),
    (2.443, 0.48, 0.645),
]
SOLE = 0.27  # floor of the well
DECK = 0.52


def faired(count=30):
    """The stations as a smooth sheer and plan line."""
    out = []
    n = len(STATIONS) - 1
    for i in range(count + 1):
        s = i / count * n
        k = min(int(s), n - 1)
        t = s - k
        p = [STATIONS[max(0, min(n, k + d))] for d in (-1, 0, 1, 2)]
        out.append(
            tuple(
                0.5
                * (
                    2 * p[1][a]
                    + (p[2][a] - p[0][a]) * t
                    + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * t * t
                    + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * t**3
                )
                for a in range(3)
            )
        )
    return out


LINES = faired()


def skin(station, f):
    """A point on the hull: f runs from the keel (0) to the gunwale (1)."""
    x, w, h = station
    return x, w * (0.24 + 0.76 * sin(f * 1.5)), h * f


def at(x):
    """Half breadth and height of the gunwale at x."""
    for (a, w0, h0), (b, w1, h1) in zip(LINES, LINES[1:]):
        if x <= b:
            t = (x - a) / (b - a)
            return w0 + (w1 - w0) * t, h0 + (h1 - h0) * t
    return LINES[-1][1:]


def hull():
    strakes = 8
    for side in (-1, 1):
        for k in range(strakes):
            pts, faces = [], []
            for station in LINES:
                x, w, z = skin(station, k / strakes)
                x1, w1, z1 = skin(station, (k + 1) / strakes)
                # Each plank laps 9 mm over the one below it.
                pts += [(x, side * (w + 0.0005), z - 0.012), (x, side * (w + 0.011), z - 0.012), (x1, side * (w1 + 0.0015), z1)]
            for i in range(0, len(pts) - 3, 3):
                quad = [(i, i + 1, i + 4, i + 3), (i + 1, i + 2, i + 5, i + 4)]
                faces += quad if side < 0 else [tuple(reversed(f)) for f in quad]
            mesh("Clinker", pts, faces, oxide if k < 2 else ship_white if k == strakes - 1 else enamel, False)
        tube([(x, side * (w + 0.006), h * 0.875) for x, w, h in LINES[1:]], 0.006, leaf)
        rail([(x, side * (w + 0.004), h + 0.012) for x, w, h in LINES], 0.03, varnish, flat=0.75)
        rail([(x, side * (w + 0.018), h - 0.085) for x, w, h in LINES[1:]], 0.019, varnish)
        # Inside of the planking, with sawn ribs.
        inner, faces = [], []
        for x, w, h in LINES:
            for f in (0.35, 0.6, 0.8, 1):
                _, b, z = skin((x, w, h), f)
                inner.append((x, side * (b - 0.02), z))
        for i in range(len(LINES) - 1):
            for j in range(3):
                q = i * 4 + j
                quad = (q, q + 1, q + 5, q + 4)
                faces.append(quad if side > 0 else tuple(reversed(quad)))
        mesh("Ceiling plank", inner, faces, hide, True)
        for x in [-1.3 + 0.36 * i for i in range(9)]:
            w, h = at(x)
            rail([(x, side * (skin((x, w, h), f)[1] - 0.034), skin((x, w, h), f)[2]) for f in (0.5, 0.65, 0.8, 0.97)], 0.013, varnish)
    # Stem, keel line and transom.
    rail([(-2.955, 0, 0.0), (-2.99, 0, 0.35), (-2.975, 0, 0.7), (-2.95, 0, 0.86)], 0.032, varnish, bezier=True)
    x, w, h = LINES[-1]
    face = [skin((x, w, h), f / 8) for f in range(9)]
    pts = [(x - 0.004, b, z) for _, b, z in face] + [(x - 0.004, -b, z) for _, b, z in reversed(face)]
    uv = [(0.52 + 0.3 * (p[1] + 0.5), 0.1 + 0.3 * p[2]) for p in pts]
    mesh("Transom", pts, [tuple(range(len(pts)))], varnish, uv=uv)
    rail([(x, -w, h + 0.012), (x, 0, h + 0.03), (x, w, h + 0.012)], 0.03, varnish, bezier=True)
    text("P.L.A.  7", x + 0.0015, 0, h * 0.66, 0.1, leaf, "Serif-Bold", (pi / 2, 0, pi / 2))


def planked(x0, x1, z):
    """A laid deck: narrow planks run fore and aft, caulked between."""
    width = 0.082
    for j in range(-9, 10):
        y = j * width
        # Each edge of a plank runs out where it meets the inside of the hull,
        # so its end is cut to the curve.
        steps = [x0 + (x1 - x0) * i / 160 for i in range(161)]
        ends = []
        for edge in (y - width / 2 + 0.0028, y + width / 2 - 0.0028):
            kept = [x for x in steps if at(x)[0] - 0.026 > abs(edge)]
            ends.append((kept[0], kept[-1], edge) if len(kept) > 1 else None)
        if not any(ends):
            continue
        if not all(ends):
            # The last sliver comes to a point.
            a, b, edge = ends[0] or ends[1]
            other = y - (edge - y)
            middle = (a + b) / 2
            ends = [e or (middle - 0.01, middle + 0.01, other * 0.98 + edge * 0.02) for e in ends]
        (a0, b0, e0), (a1, b1, e1) = ends
        shade = 0.008 + 0.055 * ((j * 7) % 8)
        top = [(a0, e0, z), (b0, e0, z), (b1, e1, z), (a1, e1, z)]
        low = [(x, w, z - 0.022) for x, w, _ in top]
        mesh("Deck plank", top + low, [(0, 1, 2, 3), (1, 0, 4, 5), (2, 1, 5, 6), (3, 2, 6, 7), (0, 3, 7, 4)], varnish,
             uv=[(0.51 + 0.2 * (x - x0), shade + 0.045 * (i in (2, 3))) for i, (x, _, _) in enumerate(top + top)])
    pts, faces = [], []
    xs = [x0 + (x1 - x0) * i / 12 for i in range(13)]
    for x in xs:
        w = at(x)[0] - 0.018
        pts += [(x, -w, z - 0.006), (x, w, z - 0.006)]
    for i in range(0, 24, 2):
        faces.append((i, i + 2, i + 3, i + 1))
    mesh("Caulking", pts, faces, black)


def squab(x, y, z, a, b, deep=0.068):
    """A stuffed leather cushion, half as long as `a` and half as wide as `b`:
    crowned, drawn down at its buttons, piped round the top and bottom seams."""
    across, along = 20, 32
    buttons = [(sx * 0.5, sy * 0.42) for sx in (-1, 1) for sy in (-1, 1)]

    def outline(u, v):
        """Round the corners of a square by pulling them in."""
        k = 1 - 0.035 * (u * v) ** 4
        return u * a * k, v * b * k

    pts, faces = [], []
    for i in range(along + 1):
        u = 2 * i / along - 1
        for j in range(across + 1):
            v = 2 * j / across - 1
            px, py = outline(u, v)
            crown = 0.026 * ((1 - abs(u) ** 5) * (1 - abs(v) ** 4)) ** 0.6
            dip = 0.0
            for bu, bv in buttons:
                d = (((u - bu) * a) ** 2 + ((v - bv) * b) ** 2) ** 0.5
                dip += 0.019 * exp(-((d / 0.022) ** 2)) + 0.007 * exp(-((d / 0.06) ** 2))
            pts.append((x + px, y + py, z + deep - 0.016 + crown - dip * (1 - abs(u) ** 8) * (1 - abs(v) ** 8)))
            if i and j:
                k = len(pts) - 1
                faces.append((k - across - 2, k - 1, k, k - across - 1))
    mesh("Squab", pts, faces, hide, True)
    rim = [(t, -1) for t in span_(along)] + [(1, t) for t in span_(across)] + [(-t, 1) for t in span_(along)] + [(-1, -t) for t in span_(across)]
    loop = [outline(u, v) for u, v in rim]
    side, faces = [], []
    levels = [(0.0, 0.0), (0.004, 0.3), (0.0055, 0.55), (0.004, 0.8), (0.0, 1.0)]
    for n, (px, py) in enumerate(loop + loop[:1]):
        d = (px * px + py * py) ** 0.5
        for out, t in levels:
            side.append((x + px * (1 + out / d), y + py * (1 + out / d), z + t * (deep - 0.016)))
        if n:
            for q in range(len(levels) - 1):
                k = (n - 1) * len(levels) + q
                faces.append((k, k + len(levels), k + len(levels) + 1, k + 1))
    mesh("Squab wall", side, faces, hide, True)
    for h in (0.003, deep - 0.016):
        tube([(x + px, y + py, z + h) for px, py in loop], 0.0042, hide, closed=True)
    for bu, bv in buttons:
        px, py = outline(bu, bv)
        ball(x + px, y + py, z + deep - 0.0125, 0.0095, 0.0095, 0.0055, hide, n=14)


def span_(n):
    return [2 * i / n - 1 for i in range(n)]


def well():
    """Open cockpit between the two decks: sole, coaming, benches, engine."""
    a, b = -1.52, 1.72
    pts, faces = [], []
    xs = [a + (b - a) * i / 10 for i in range(11)]
    for x in xs:
        w = at(x)[0] - 0.05
        pts += [(x, -w, SOLE), (x, w, SOLE)]
    for i in range(0, 20, 2):
        faces.append((i, i + 2, i + 3, i + 1))
    mesh("Sole", pts, faces, mahogany_dark, uv=[(0.52 + 0.13 * (p[0] + 1.6), 0.1 + 0.18 * (p[1] + 0.8)) for p in pts])
    for x, face in ((a, 1), (b, -1)):
        w = at(x)[0] - 0.03
        box(x, 0, (SOLE + DECK) / 2, 0.03, 2 * w, DECK - SOLE, mahogany_dark, 0.004)
        box(x + face * 0.004, 0, DECK + 0.045, 0.034, 2 * w * 0.93, 0.13, varnish, 0.008)
    for side in (-1, 1):
        # Side benches with buttoned leather squabs.
        for x0, x1 in ((-1.44, -0.46), (0.68, 1.64)):
            mid = (x0 + x1) / 2
            y = side * (min(at(x0)[0], at(x1)[0]) - 0.2)
            box(mid, y, 0.445, x1 - x0, 0.3, 0.026, varnish, 0.006)
            box(mid, y - side * 0.135, 0.36, x1 - x0, 0.02, 0.17, mahogany_dark, 0.003)
            for i in range(2):
                half = (x1 - x0 - 0.04) / 4
                squab(mid + (2 * i - 1) * half, y, 0.458, half - 0.004, 0.137)
    # Engine casing, its louvres and the funnel with a brass collar.
    with group((0.1, 0, 0)):
        box(0, 0, 0.5, 0.82, 0.56, 0.46, mahogany_dark, 0.01)
        for side in (-1, 1):
            for j in range(7):
                box(0, side * 0.283, 0.36 + j * 0.045, 0.62, 0.012, 0.02, aged, 0.002, (side * 0.5, 0, 0))
        box(0, 0, 0.745, 0.88, 0.62, 0.035, varnish, 0.008)
        for x in (-0.36, 0.36):
            for y in (-0.23, 0.23):
                cyl(x, y, 0.765, 0.013, 0.008, brass, n=14)
        lathe(0.2, 0, 0.76, [(0.17, 0), (0.17, 0.02), (0.15, 0.04), (0.133, 0.05), (0.133, 1.2)], iron, 32)
        lathe(0.2, 0, 1.96, [(0.133, 0), (0.15, 0.01), (0.153, 0.1), (0.146, 0.115), (0.13, 0.115), (0.12, 0.0)], oxide, 32)
        for z in (0.88, 1.9):
            ring(0.2, 0, z, 0.136, 0.009, brass)
        # Pressure gauge and a whistle on a stub pipe.
        bar((-0.2, 0.1, 0.76), (-0.2, 0.1, 0.92), 0.012, brass)
        cyl(-0.2, 0.1, 0.965, 0.052, 0.03, brass, (0, pi / 2, 0))
        cyl(-0.2165, 0.1, 0.965, 0.044, 0.003, ship_white, (0, pi / 2, 0))
        box(-0.219, 0.106, 0.975, 0.001, 0.004, 0.034, black, 0, (0.7, 0, 0))
        lathe(-0.2, -0.12, 0.76, [(0.016, 0), (0.016, 0.1), (0.026, 0.11), (0.026, 0.19), (0.012, 0.2), (0.012, 0.22), (0, 0.226)], brass, 20)
    # Wheel on a bulkhead box, forward.
    with group((-0.88, 0.2, SOLE)):
        box(0, 0, 0.36, 0.14, 0.24, 0.72, varnish, 0.01)
        cyl(-0.1, 0, 0.62, 0.02, 0.16, brass, (0, pi / 2, 0))
        with group((0.13, 0, 0.62), rot=(0, 0, 0)):
            cyl(-0.03, 0, 0, 0.018, 0.09, brass, (0, pi / 2, 0))
            pts = [(0, 0.17 * cos(tau * i / 24), 0.17 * sin(tau * i / 24)) for i in range(25)]
            rail(pts, 0.013, varnish, n=10)
            cyl(0, 0, 0, 0.034, 0.03, brass, (0, pi / 2, 0))
            for j in range(6):
                a = tau * j / 6
                rail([(0, 0.02 * cos(a), 0.02 * sin(a)), (0, 0.235 * cos(a), 0.235 * sin(a))], 0.0085, varnish, n=8)


def shelter():
    """A canvas awning laced to brass stanchions, crowned to shed the rain."""
    x0, x1 = -1.12, 1.3
    half = 0.72
    top = 1.66
    cols, rows = 14, 12
    pts, faces = [], []
    for i in range(cols + 1):
        x = x0 + (x1 - x0) * i / cols
        # The cloth dips a little between the hoops.
        sag = 0.012 * abs(sin(pi * (x - x0) / (x1 - x0) * 3))
        for j in range(rows + 1):
            u = j / rows * 2 - 1
            pts.append((x, u * half, top + 0.115 * (1 - u * u) - sag * (1 - u * u * 0.4)))
            if i and j:
                k = len(pts) - 1
                faces.append((k - rows - 2, k - rows - 1 + 0, k, k - 1))
    mesh("Awning", pts, [tuple(reversed(f)) for f in faces], awning, True)
    for side in (-1, 1):
        # Scalloped valance with the owner's name.
        n = 44
        pts, faces = [], []
        for i in range(n + 1):
            x = x0 + (x1 - x0) * i / n
            drop = 0.105 + 0.022 * abs(sin(pi * i / n * 11))
            pts += [(x, side * half, top + 0.002), (x, side * (half + 0.004), top - drop)]
            if i:
                k = 2 * i
                quad = (k - 2, k - 1, k + 1, k)
                faces.append(quad if side < 0 else tuple(reversed(quad)))
        mesh("Valance", pts, faces, enamel, True)
        tube([(pts[2 * i + 1][0], pts[2 * i + 1][1], pts[2 * i + 1][2]) for i in range(n + 1)], 0.0035, leaf)
        text("PORT   OF   LONDON", 0.09, side * (half + 0.0075), top - 0.055, 0.062, leaf, "Serif-Bold",
             (pi / 2, 0, 0 if side < 0 else pi))
        for x in (x0 + 0.05, 0.62, x1 - 0.05):
            w, h = at(x)
            y = side * (half - 0.03)
            bar((x, y, h * 0.98), (x, y, top + 0.01), 0.0125, brass, 14)
            lathe(x, y, h + 0.012, [(0.034, 0), (0.034, 0.008), (0.018, 0.022), (0, 0.022)], brass, 18)
        rail([(x0, side * (half - 0.004), top), (x1, side * (half - 0.004), top)], 0.014, varnish)
    for x in (x0, 0.09, x1):
        tube([(x, half * u, top + 0.108 * (1 - u * u) - 0.03) for u in [i / 6 - 1 for i in range(13)]], 0.009, brass)
    # The funnel leaves through a leather collar.
    lathe(0.3, 0, top + 0.085, [(0.215, 0), (0.2, 0.022), (0.14, 0.032)], hide, 28)


def fittings():
    # Foredeck: a coil of rope, a cleat, a mushroom vent and a boathook.
    for k, r in enumerate((0.14, 0.118, 0.096)):
        ring(-2.02, 0.0, DECK + 0.016, r, 0.011, wire, n=36)
        ring(-2.02, 0.004, DECK + 0.036, r - 0.008, 0.011, wire, n=36)
    tube([(-1.9, 0.07, DECK + 0.02), (-2.1, 0.25, DECK + 0.014), (-2.3, 0.12, DECK + 0.014), (-2.42, 0, DECK + 0.05)], 0.011, wire, bezier=True)
    for x in (-2.44, 2.18):
        for s in (-0.05, 0.05):
            cyl(x + s, 0, DECK + 0.02, 0.012, 0.05, brass, n=14)
        rail([(x - 0.13, 0, DECK + 0.045), (x + 0.13, 0, DECK + 0.045)], 0.014, varnish)
    lathe(-1.68, -0.28, DECK, [(0.05, 0), (0.05, 0.06), (0.09, 0.07), (0.075, 0.1), (0, 0.115)], brass, 28)
    # The long boathook lies across the well, on the coamings at both ends.
    y, z = -0.44, DECK + 0.123
    rail([(-1.98, y, z), (1.98, y, z)], 0.0135, varnish, n=12)
    lathe(-1.96, y, z, [(0.0145, 0), (0.0165, 0.004), (0.0165, 0.07), (0.011, 0.09), (0.009, 0.15), (0, 0.17)], brass, 18, (0, -pi / 2, 0))
    tube([(-2.06, y, z), (-2.075, y - 0.025, z), (-2.06, y - 0.052, z), (-2.025, y - 0.056, z)], 0.0065, brass, bezier=True)
    ball(1.985, y, z, 0.021, 0.021, 0.021, varnish, n=16)
    # Side lights and a stern lantern.
    for x, y, m in ((-1.62, -0.6, "red"), (-1.62, 0.6, "green"), (2.12, 0, "white")):
        w, h = at(x)
        z = h + 0.03 if y else DECK
        cyl(x, y, z + 0.015, 0.05, 0.03, brass, n=24)
        lathe(x, y, z + 0.03, [(0.038, 0), (0.046, 0.04), (0.046, 0.075), (0.038, 0.11)], glass if m == "white" else side_glass(m), 20)
        for i in range(4):
            a = tau * (i + 0.5) / 4
            bar((x + 0.049 * cos(a), y + 0.049 * sin(a), z + 0.03), (x + 0.049 * cos(a), y + 0.049 * sin(a), z + 0.14), 0.003, brass, 8)
        lathe(x, y, z + 0.14, [(0.056, 0), (0.05, 0.014), (0.03, 0.03), (0.022, 0.05), (0.03, 0.055), (0, 0.064)], brass, 24)
        ring(x, y, z + 0.222, 0.024, 0.0035, brass, front)
    light((0.1, 0, 1.55), 6, "ffbf7d", 0.12)
    # Rope fenders over the side.
    for x in (-1.45, -0.2, 1.15):
        w, h = at(x)
        for side in (-1, 1):
            y = side * (w + 0.075)
            tube([(x, side * (w - 0.03), h + 0.03), (x, side * (w + 0.05), h + 0.035), (x, y, h - 0.06)], 0.009, wire, bezier=True)
            lathe(x, y, h - 0.36, [(0, 0), (0.03, 0.006), (0.052, 0.05), (0.056, 0.15), (0.052, 0.25), (0.03, 0.29), (0, 0.3)], wire, 16)
            for k in range(6):
                ring(x, y, h - 0.33 + k * 0.048, 0.053, 0.007, wire, n=18)


_glass = {}


def side_glass(name):
    if name not in _glass:
        tint = {"red": "d3341f", "green": "1f9a62"}[name]
        _glass[name] = studio.material("Side light " + name, tint, 0.2, emit=(tint, 2.6))
    return _glass[name]


def launch():
    hull()
    planked(-2.86, -1.52, DECK)
    planked(1.72, 2.43, DECK)
    well()
    shelter()
    fittings()
