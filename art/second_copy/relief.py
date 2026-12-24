"""Gallery I's Three Waters table: a plaster relief model of Minnesota,
its lakes and rivers, and the three channels the game lights from the Hill
of Three Waters (north to Hudson Bay, south to the Gulf of Mexico, east
through Lake Superior to the Atlantic).

The model is geometry, not a picture: the state stands a few millimetres
proud of its neighbours with its land shaded in three painted bands by
height, the lakes are flat glazed water, the rivers painted ribbons. The
shapes are simplified from latitude and longitude (good to a few km, as a
museum model would be), and the heights are a smooth sketch of the real
landforms: the Red River valley, the Coteau des Prairies, the moraines of
the middle, the Mesabi Range and the North Shore highlands, the deep
Mississippi and Minnesota river valleys.

build(cx, cy, z) models it with the bed's centre at (cx, cy) and its base
at height z, and writes the three channels, the gates and the spring to
assets/second_copy/relief.json for the game's light trace
(assets/js/second_copy/props.js).
"""

import json
from functools import lru_cache
from math import cos, exp, floor, hypot, radians
from pathlib import Path

import studio
from props import finishes as F
from studio import box, cyl, group, lathe, material, mesh, text

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "assets" / "second_copy" / "relief.json"

# The bed: 1.62 m east-west by 1.72 m north-south, centred on 93.4 W, 46.4 N.
LON0, LAT0 = -93.4, 46.4
SCALE = 0.2775  # metres per degree of latitude
KX = SCALE * cos(radians(46.0))
BED_W, BED_D = 1.62, 1.72
LIFT = 0.006  # the state's plinth over its neighbours
WATER_Z = 0.0004  # the big lakes off the state, painted on the bed
VERT = 0.105 / 520.0  # metres of model per metre of land above 180 m


def xy(lon, lat):
    return (lon - LON0) * KX, (lat - LAT0) * SCALE


# ---- Shapes (longitude, latitude) ---------------------------------------------

BORDER = [
    (-96.45, 43.50), (-91.22, 43.50),
    # Up the Mississippi, then the St. Croix.
    (-91.30, 43.83), (-91.64, 44.05), (-92.03, 44.38), (-92.25, 44.45), (-92.53, 44.57), (-92.80, 44.75),
    (-92.76, 44.95), (-92.81, 45.06), (-92.75, 45.25), (-92.65, 45.40), (-92.75, 45.57), (-92.88, 45.75),
    (-92.62, 45.95), (-92.29, 46.08), (-92.29, 46.42), (-92.20, 46.65),
    # The North Shore of Lake Superior.
    (-92.10, 46.75), (-91.80, 46.95), (-91.40, 47.15), (-91.00, 47.35), (-90.60, 47.55), (-90.20, 47.75),
    (-89.95, 47.85), (-89.58, 47.98),
    # The boundary waters, Rainy Lake and the Rainy River.
    (-90.00, 48.10), (-90.80, 48.20), (-91.40, 48.06), (-91.70, 48.12), (-92.00, 48.33), (-92.30, 48.35),
    (-92.60, 48.45), (-93.00, 48.62), (-93.40, 48.60), (-93.80, 48.52), (-94.20, 48.65), (-94.60, 48.72),
    # Across Lake of the Woods to the Northwest Angle, then the 49th parallel.
    (-95.15, 49.38), (-95.15, 49.00), (-97.23, 49.00),
    # Down the Red River.
    (-97.15, 48.60), (-97.15, 48.20), (-97.03, 47.92), (-96.85, 47.50), (-96.79, 46.88), (-96.60, 46.40),
    (-96.56, 45.94), (-96.68, 45.75), (-96.84, 45.60), (-96.45, 45.30),
]

# Round from Duluth: the North Shore, across the open lake off the bed's east
# edge, then Wisconsin's shore back west by the Bayfield Peninsula.
SUPERIOR = [
    (-92.20, 46.65), (-92.10, 46.75), (-91.80, 46.95), (-91.40, 47.15), (-91.00, 47.35), (-90.60, 47.55),
    (-90.20, 47.75), (-89.95, 47.85), (-89.58, 47.98), (-88.9, 48.1), (-88.6, 47.6), (-88.9, 47.0), (-89.31, 46.87),
    (-89.62, 46.83), (-89.9, 46.78), (-90.18, 46.64), (-90.44, 46.57), (-90.68, 46.64), (-90.86, 46.60), (-90.91, 46.65),
    (-90.80, 46.78), (-90.78, 46.90), (-90.88, 46.95), (-91.05, 46.89), (-91.21, 46.87), (-91.39, 46.80),
    (-91.60, 46.76), (-91.80, 46.70), (-92.00, 46.71), (-92.10, 46.69),
]


def ellipse(lon, lat, a, b, n=28, tilt=0.0):
    from math import sin, pi

    pts = []
    for i in range(n):
        t = 2 * pi * i / n
        u, v = a * cos(t), b * sin(t)
        pts.append((lon + u * cos(tilt) - v * sin(tilt), lat + u * sin(tilt) + v * cos(tilt)))
    return pts


LAKES = {
    "Lake of the Woods": [(-95.32, 48.84), (-95.05, 48.71), (-94.64, 48.73), (-94.52, 48.95), (-94.62, 49.22), (-94.95, 49.37), (-95.18, 49.30), (-95.30, 49.05)],
    "Upper Red Lake": [(-95.02, 48.20), (-94.55, 48.27), (-94.45, 48.12), (-94.82, 48.05)],
    "Lower Red Lake": [(-95.27, 48.06), (-94.86, 48.04), (-94.76, 47.93), (-95.12, 47.89)],
    "Rainy Lake": [(-93.05, 48.60), (-92.62, 48.50), (-92.55, 48.60), (-92.95, 48.68)],
    "Mille Lacs": ellipse(-93.65, 46.24, 0.17, 0.12),
    "Leech Lake": ellipse(-94.40, 47.15, 0.21, 0.11, tilt=0.3),
    "Winnibigoshish": ellipse(-94.06, 47.44, 0.11, 0.08),
    "Vermilion": ellipse(-92.30, 47.88, 0.15, 0.04, tilt=0.2),
    "Lake Itasca": ellipse(-95.20, 47.20, 0.025, 0.04),
}

# The Hill of Three Waters, near Hibbing.
HILL = (-92.94, 47.45)

RIVERS = {
    "Mississippi": [
        (-95.20, 47.24), (-95.10, 47.45), (-94.88, 47.47), (-94.55, 47.42), (-94.25, 47.43), (-93.80, 47.32),
        (-93.53, 47.24), (-93.35, 47.05), (-93.27, 46.99), (-93.49, 46.71), (-93.71, 46.53), (-94.20, 46.36),
        (-94.36, 45.98), (-94.16, 45.56), (-93.57, 45.30), (-93.39, 45.20), (-93.27, 44.98), (-93.09, 44.94),
        (-92.85, 44.74), (-92.53, 44.57), (-92.25, 44.45), (-92.03, 44.38), (-91.64, 44.05), (-91.30, 43.83),
        (-91.22, 43.50), (-91.16, 43.30),
    ],
    "Minnesota": [
        (-96.45, 45.30), (-96.00, 45.10), (-95.72, 44.94), (-95.55, 44.81), (-95.12, 44.54), (-94.46, 44.31),
        (-94.00, 44.16), (-93.95, 44.32), (-93.91, 44.46), (-93.52, 44.80), (-93.18, 44.89),
    ],
    "Red": [
        (-96.56, 45.94), (-96.60, 46.40), (-96.79, 46.88), (-96.85, 47.50), (-97.03, 47.92), (-97.15, 48.20),
        (-97.15, 48.60), (-97.23, 49.00), (-97.22, 49.5),
    ],
    "St. Croix": [(-92.29, 46.10), (-92.62, 45.95), (-92.88, 45.75), (-92.75, 45.57), (-92.65, 45.40), (-92.75, 45.25), (-92.81, 45.06), (-92.76, 44.95), (-92.80, 44.75)],
    "Red Lake": [(-95.00, 47.93), (-95.60, 47.90), (-96.18, 48.12), (-96.60, 47.77), (-97.03, 47.92)],
    "Rainy": [(-93.00, 48.62), (-93.40, 48.60), (-93.80, 48.52), (-94.20, 48.65), (-94.60, 48.72)],
    "Little Fork": [HILL, (-93.05, 47.75), (-93.25, 48.00), (-93.45, 48.25), (-93.56, 48.55)],
    "Swan": [HILL, (-93.05, 47.30), (-93.20, 47.10), (-93.27, 46.99)],
    "St. Louis": [HILL, (-92.85, 47.30), (-92.92, 47.10), (-92.92, 46.93), (-92.70, 46.75), (-92.40, 46.65), (-92.15, 46.72)],
}

# The three ways a drop leaves the hill, to the edge of the bed. Each is
# drawn by the game as a light that runs from the hill to its gate.
CHANNELS = {
    "north": RIVERS["Little Fork"][:-1] + [(-93.56, 48.55), (-93.80, 48.52), (-94.20, 48.65), (-94.60, 48.73), (-94.72, 49.00), (-94.62, 49.30), (-94.50, 49.50)],
    "south": RIVERS["Swan"] + RIVERS["Mississippi"][9:],
    "east": RIVERS["St. Louis"] + [(-91.60, 46.90), (-91.00, 47.08), (-90.40, 47.22), (-89.70, 47.32), (-89.21, 47.36)],
}
# Which sea each channel's water reaches (the gate the game wants).
SEAS = {"north": "Hudson Bay", "south": "Gulf of Mexico", "east": "Atlantic Ocean"}

NEIGHBOURS = [
    ("NORTH DAKOTA", -98.0, 47.6, 0), ("SOUTH DAKOTA", -97.4, 44.4, 0), ("IOWA", -93.4, 43.36, 0),
    ("WISCONSIN", -91.0, 45.3, 0), ("ONTARIO", -91.0, 49.0, 0), ("MANITOBA", -96.4, 49.3, 0),
    # Kept west of the bed's east rim, so the whole name reads, and south
    # of the east channel's light along the lake.
    ("LAKE SUPERIOR", -90.25, 47.0, 0.12),
]


# ---- Heights -----------------------------------------------------------------------


def _seg_dist(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    L = dx * dx + dy * dy
    t = 0.0 if L == 0 else max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / L))
    return hypot(px - ax - t * dx, py - ay - t * dy)


def _line_dist(lon, lat, pts):
    # In degrees of latitude, longitude shrunk to match.
    k = cos(radians(46.0))
    return min(_seg_dist(lon * k, lat, a[0] * k, a[1], b[0] * k, b[1]) for a, b in zip(pts, pts[1:]))


def _bump(lon, lat, clon, clat, r):
    k = cos(radians(46.0))
    d2 = ((lon - clon) * k) ** 2 + (lat - clat) ** 2
    return exp(-d2 / (r * r))


def elevation(lon, lat):
    """A smooth sketch of the land's height in metres."""
    return _elevation(round(lon, 7), round(lat, 7))


@lru_cache(None)
def _elevation(lon, lat):
    from math import sin

    e = 370.0
    # The Red River valley and the old bed of Lake Agassiz in the north-west.
    e -= 110 * max(0.0, min(1.0, (-95.7 - lon) / 1.2)) * max(0.0, min(1.0, (lat - 45.9) / 0.4))
    e -= 40 * _bump(lon, lat, -95.2, 48.3, 0.7)
    # Coteau des Prairies, south-west.
    e += 170 * _bump(lon, lat, -96.2, 44.15, 0.55)
    # Moraines of the middle: Itasca and Alexandria.
    e += 90 * _bump(lon, lat, -95.3, 46.5, 0.6) + 50 * _bump(lon, lat, -94.9, 47.2, 0.35)
    # The Arrowhead: the North Shore highlands and the Mesabi Range.
    e += 220 * _bump(lon, lat, -90.7, 47.85, 0.55) + 110 * _bump(lon, lat, -91.6, 47.6, 0.5)
    e += 120 * exp(-(_line_dist(lon, lat, [(-93.6, 47.22), (-92.94, 47.45), (-91.9, 47.62)]) / 0.06) ** 2)
    # South-east bluff country.
    e += 50 * _bump(lon, lat, -91.9, 43.85, 0.35)
    # A low south-east and the falling land along the rivers.
    e -= 25 * max(0.0, min(1.0, (lon + 94.0) / 2.5)) * max(0.0, min(1.0, (45.3 - lat) / 1.5))
    for name, depth, width in (("Minnesota", 70, 0.05), ("Mississippi", 45, 0.035), ("St. Croix", 40, 0.03), ("Red", 15, 0.05)):
        d = _line_dist(lon, lat, RIVERS[name])
        if name == "Mississippi" and lat < 44.95:
            depth, width = 90, 0.05
        e -= depth * exp(-((d / width) ** 2))
    # Down to Lake Superior.
    d = _line_dist(lon, lat, SUPERIOR[:9])
    e = 183 + (e - 183) * min(1.0, d / 0.09) ** 0.6
    # A little texture: rolling till, never above a few metres.
    e += 6 * sin(lon * 13.1 + lat * 7.3) * sin(lat * 11.7 - lon * 3.1)
    # Broader hills and hollows a modeller would carve, so the plaster
    # catches the light: a few tens of metres, less in the old lake beds.
    flat = 1.0 - 0.7 * max(0.0, min(1.0, (-95.7 - lon) / 1.0))
    e += flat * (14 * sin(lon * 5.3 - lat * 3.9 + 1.1) * sin(lat * 6.1 + lon * 2.2) + 9 * sin(lon * 9.7 + 0.4) * sin(lat * 8.9 - 1.3))
    return e


def inside(x, y, poly):
    return _inside(round(x, 7), round(y, 7), tuple(poly))


@lru_cache(None)
def _inside(x, y, poly):
    c = False
    j = len(poly) - 1
    for i in range(len(poly)):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            c = not c
        j = i
    return c


def raw_height(lon, lat):
    """Model height of the land above the bed's base, metres."""
    return LIFT + max(0.0, elevation(lon, lat) - 180.0) * VERT


SHORE = 0.012  # model metres over which the land falls to a lake's level


@lru_cache(None)
def lake_level(name):
    return min(raw_height(lon, lat) for lon, lat in _resample(LAKES[name], 0.02))


def _lake_box(name):
    pts = LAKES[name]
    k = SHORE / SCALE * 2
    return min(p[0] for p in pts) - k * 2, max(p[0] for p in pts) + k * 2, min(p[1] for p in pts) - k, max(p[1] for p in pts) + k


BOXES = {}


def lake_distance(lon, lat):
    """(signed distance in model metres to the nearest lake shore, the
    lake's name): negative inside a lake. (inf, None) far from any."""
    if not BOXES:
        BOXES.update({n: _lake_box(n) for n in LAKES})
    best = (float("inf"), None)
    px, py = xy(lon, lat)
    for name, (a, b, c, d) in BOXES.items():
        if not (a <= lon <= b and c <= lat <= d):
            continue
        poly = [xy(*q) for q in LAKES[name]]
        dist = min(_seg_dist(px, py, *poly[i], *poly[(i + 1) % len(poly)]) for i in range(len(poly)))
        if inside(lon, lat, LAKES[name]):
            dist = -dist
        if dist < best[0]:
            best = (dist, name)
    return best


def height(lon, lat):
    """The state's surface: the land, falling to each lake's level at its
    shore, flat across the lake."""
    return _height(round(lon, 7), round(lat, 7))


@lru_cache(None)
def _height(lon, lat):
    h = raw_height(lon, lat)
    d, name = lake_distance(lon, lat)
    if name is None or d >= SHORE:
        return h
    level = lake_level(name)
    if d <= 0:
        return level
    s = d / SHORE
    s = s * s * (3 - 2 * s)
    return level + max(0.0, h - level) * s


# ---- Geometry helpers -----------------------------------------------------------------


def _clip(poly, inside_fn, cut):
    """Sutherland-Hodgman: keep the part of poly where inside_fn holds;
    cut(a, b) gives the crossing point on edge a-b."""
    out = []
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        ia, ib = inside_fn(a), inside_fn(b)
        if ia:
            out.append(a)
        if ia != ib:
            out.append(cut(a, b))
    return out


def _clip_convex(subject, window):
    """subject clipped by a convex counter-clockwise window."""
    out = subject
    for i in range(len(window)):
        if not out:
            break
        p, q = window[i], window[(i + 1) % len(window)]

        def side(v, p=p, q=q):
            return (q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0])

        def cut(a, b, side=side):
            sa, sb = side(a), side(b)
            t = sa / (sa - sb)
            return (a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]))

        out = _clip(out, lambda v, side=side: side(v) >= 0, cut)
    return out


def _area(poly):
    return 0.5 * sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))


def ears(poly):
    """Triangulate a simple polygon by ear clipping: index triples."""
    pts = list(poly)
    if _area(pts) < 0:
        idx = list(range(len(pts)))[::-1]
    else:
        idx = list(range(len(pts)))
    tris = []

    def convex(a, b, c):
        return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 1e-14

    def contains(a, b, c, p):
        d1 = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
        d2 = (c[0] - b[0]) * (p[1] - b[1]) - (c[1] - b[1]) * (p[0] - b[0])
        d3 = (a[0] - c[0]) * (p[1] - c[1]) - (a[1] - c[1]) * (p[0] - c[0])
        return d1 >= 0 and d2 >= 0 and d3 >= 0

    guard = 0
    while len(idx) > 3 and guard < 10000:
        guard += 1
        for k in range(len(idx)):
            i0, i1, i2 = idx[k - 1], idx[k], idx[(k + 1) % len(idx)]
            a, b, c = pts[i0], pts[i1], pts[i2]
            if not convex(a, b, c):
                continue
            if any(contains(a, b, c, pts[j]) for j in idx if j not in (i0, i1, i2)):
                continue
            tris.append((i0, i1, i2))
            idx.pop(k)
            break
        else:
            break
    if len(idx) == 3:
        tris.append(tuple(idx))
    return tris


class Builder:
    """Collects faces by material and emits one mesh per material."""

    def __init__(self, name):
        self.name = name
        self.parts = {}

    def poly(self, m, pts3):
        verts, faces = self.parts.setdefault(m.name, (m, [], []))[1:]
        k = len(verts)
        verts.extend(pts3)
        faces.append(tuple(range(k, k + len(pts3))))

    def emit(self, smooth=True):
        for m, verts, faces in self.parts.values():
            if not faces:
                continue
            # Weld coincident vertices so smooth shading spans cells.
            keys, remap, out = {}, [], []
            for v in verts:
                key = (round(v[0], 6), round(v[1], 6), round(v[2], 6))
                if key not in keys:
                    keys[key] = len(out)
                    out.append(v)
                remap.append(keys[key])
            mesh(self.name, out, [tuple(remap[i] for i in f) for f in faces], m, smooth)


def _resample(pts, step):
    """Points along a polyline (x, y) every `step` metres or closer."""
    out = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        n = max(1, int(hypot(b[0] - a[0], b[1] - a[1]) / step))
        for i in range(1, n + 1):
            out.append((a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n))
    return out


def _unxy(x, y):
    return x / KX + LON0, y / SCALE + LAT0


def surface_z(x, y):
    """Top of the model at bed point (x, y): the state (land or lake),
    the big lakes on the bed outside it, or the plain bed."""
    lon, lat = _unxy(x, y)
    if inside(lon, lat, BORDER):
        return height(lon, lat)
    if inside(lon, lat, SUPERIOR) or inside(lon, lat, LAKES["Lake of the Woods"]):
        return WATER_Z
    return 0.0


# ---- The model ---------------------------------------------------------------------------

BANDS = (330.0, 440.0)


def materials():
    return dict(
        low=material("Relief lowland plaster", "889463", 0.82, speckle=30, micro=60),
        mid=material("Relief upland plaster", "b3a671", 0.82, speckle=30, micro=60),
        high=material("Relief highland plaster", "9c8060", 0.82, speckle=30, micro=60),
        side=material("Relief plinth plaster", "c7bfa9", 0.85, speckle=20),
        base=material("Relief bed plaster", "d9d0bb", 0.86, speckle=20, micro=50),
        water=material("Relief water glaze", "4e7891", 0.18, coat=0.6),
        river=material("Relief river glaze", "3f6c8a", 0.25, coat=0.4),
        ink=material("Relief lettering", "5b4c3c", 0.6),
    )


def build(cx, cy, z, cell=0.01, dials=None):
    M = materials()
    hw, hd = BED_W / 2, BED_D / 2
    border = [xy(*p) for p in BORDER]
    if _area(border) < 0:
        border = border[::-1]
    with group((cx, cy, z)):
        # The bed outside the state: plain plaster.
        box(0, 0, -0.004, BED_W, BED_D, 0.008, M["base"], 0)
        # Lake Superior, clipped to the bed.
        shore = _smooth([xy(*p) for p in SUPERIOR])
        shore = shore[::-1] if _area(shore) < 0 else shore
        window = [(-hw, -hd), (hw, -hd), (hw, hd), (-hw, hd)]
        sup = _clip_convex(shore, window)
        lakes = Builder("Relief water")
        # The shoreline, in the rivers' blue.
        line = Builder("Relief shore")
        for (ax, ay), (bx, by) in zip(sup, sup[1:] + sup[:1]):
            if any(abs(ax - e) < 1e-6 and abs(bx - e) < 1e-6 for e in (-hw, hw)) or any(abs(ay - e) < 1e-6 and abs(by - e) < 1e-6 for e in (-hd, hd)):
                continue
            L = hypot(bx - ax, by - ay) or 1
            nx, ny = -(by - ay) / L * 0.0012, (bx - ax) / L * 0.0012
            line.poly(M["river"], [(ax - nx, ay - ny, WATER_Z + 0.0005), (bx - nx, by - ny, WATER_Z + 0.0005), (bx + nx, by + ny, WATER_Z + 0.0005), (ax + nx, ay + ny, WATER_Z + 0.0005)])
        line.emit(smooth=False)
        for a, b, c in ears(sup):
            lakes.poly(M["water"], [(*sup[a], WATER_Z), (*sup[b], WATER_Z), (*sup[c], WATER_Z)])
        # The state: each grid triangle clipped to the border, then cut
        # along the band heights so the painted bands have clean edges.
        land = Builder("Relief land")
        nx, ny = int(BED_W / cell), int(BED_D / cell)
        for i in range(nx):
            x0 = -hw + i * cell
            for j in range(ny):
                y0 = -hd + j * cell
                sq = [(x0, y0), (x0 + cell, y0), (x0 + cell, y0 + cell), (x0, y0 + cell)]
                corners = [inside(*_unxy(*p), BORDER) for p in sq]
                if all(corners):
                    pieces = [sq]
                else:
                    pieces = [_clip_convex(border, sq)] if any(corners) or _near_border(sq, border) else []
                    pieces = [p for p in pieces if len(p) >= 3 and abs(_area(p)) > 1e-9]
                for piece in pieces:
                    tris = [[piece[a], piece[b], piece[c]] for a, b, c in ears(piece)] if len(piece) > 4 or piece is not sq else [piece]
                    for tri in tris:
                        _banded(land, M, tri)
        land.emit()
        # The plinth wall round the state.
        side = Builder("Relief plinth")
        for a, b in zip(border, border[1:] + border[:1]):
            for p, q in zip(_resample([a, b], cell)[:-1], _resample([a, b], cell)[1:]):
                hp, hq = height(*_unxy(*p)), height(*_unxy(*q))
                side.poly(M["side"], [(p[0], p[1], 0.0), (q[0], q[1], 0.0), (q[0], q[1], hq), (p[0], p[1], hp)])
        side.emit(smooth=False)
        # Lake of the Woods reaches north out of the state: its water on
        # the bed there, under the state's own (cut into the land below).
        poly = [xy(*p) for p in LAKES["Lake of the Woods"]]
        if _area(poly) < 0:
            poly = poly[::-1]
        for a, b, c in ears(poly):
            lakes.poly(M["water"], [(*poly[a], WATER_Z), (*poly[b], WATER_Z), (*poly[c], WATER_Z)])
        lakes.emit(smooth=False)
        # Rivers, painted ribbons a hair over the land.
        rivers = Builder("Relief rivers")
        for name, pts in RIVERS.items():
            width = 0.0055 if name in ("Mississippi", "Minnesota", "Red", "St. Croix", "Rainy") else 0.0038
            _ribbon(rivers, M["river"], [xy(*p) for p in pts], width, 0.0002)
        rivers.emit()
        # Neighbours and the lake, lettered on the bed.
        for label, lon, lat, rot in NEIGHBOURS:
            x, y = xy(lon, lat)
            if abs(x) < hw - 0.05 and abs(y) < hd - 0.02:
                lake = label.startswith("LAKE")
                text(label, x, y, 0.0025 if lake else 0.0004, 0.026 if lake else 0.028, M["base"] if lake else M["ink"], "Serif-Bold", rot=(0, 0, rot), spacing=1.2 if lake else 1.3)
        # The Hill of Three Waters: a brass spring point with a name plate.
        hx, hy = xy(*HILL)
        hz = height(*HILL)
        lathe(hx, hy, hz - 0.001, [(0, 0), (0.007, 0), (0.0075, 0.002), (0.005, 0.004), (0.0028, 0.0055), (0, 0.006)], studio.brass, n=24)
        # Its name plate stands on two pins, clear of the highest ground
        # under it.
        px, py = hx + 0.115, hy + 0.034
        pz = max(_over(px + 0.19 * (i / 12 - 0.5), py + 0.036 * (j / 3 - 0.5)) for i in range(13) for j in range(4)) + 0.0012
        box(px, py, pz, 0.19, 0.036, 0.0016, studio.brass, 0.0005)
        text("HILL OF THREE WATERS", px, py, pz + 0.0009, 0.0118, M["ink"], "Sans-Bold", rot=(0, 0, 0))
        for sx in (-1, 1):
            cyl(px + sx * 0.087, py, pz - 0.008, 0.0016, 0.016, studio.brass, n=10)
    _write(cx, cy, z, dials or {})


def _near_border(sq, border):
    xs = [p[0] for p in sq]
    ys = [p[1] for p in sq]
    return any(min(xs) <= p[0] <= max(xs) and min(ys) <= p[1] <= max(ys) for p in border)


def _band(e):
    return "low" if e < BANDS[0] else ("mid" if e < BANDS[1] else "high")


def _split(pieces, f, t):
    """Cut each convex piece where the field f crosses t (linear along
    edges): (below, above) lists."""
    lo_all, hi_all = [], []
    for poly in pieces:
        vals = {p: f(p) for p in poly}

        def cut(a, b):
            fa, fb = vals.get(a, f(a)), vals.get(b, f(b))
            s = (t - fa) / (fb - fa)
            return (a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1]))

        lo = _clip(poly, lambda p: vals.get(p, f(p)) < t, cut)
        hi = _clip(poly, lambda p: vals.get(p, f(p)) >= t, cut)
        if len(lo) >= 3:
            lo_all.append(lo)
        if len(hi) >= 3:
            hi_all.append(hi)
    return lo_all, hi_all


def _banded(land, M, tri):
    """Split a piece of the state at the lake shores and along the band
    heights, and add each piece in its paint: lakes flat at their level,
    land at its height."""
    shore = lambda p: lake_distance(*_unxy(*p))[0]  # noqa: E731
    wet, dry = _split([tri], shore, 0.0)
    for poly in wet:
        cxx = sum(p[0] for p in poly) / len(poly)
        cyy = sum(p[1] for p in poly) / len(poly)
        name = lake_distance(*_unxy(cxx, cyy))[1]
        level = lake_level(name)
        land.poly(M["water"], [(p[0], p[1], level) for p in poly])
    el = lambda p: elevation(*_unxy(*p))  # noqa: E731
    pieces = {"low": dry}
    pieces["low"], rest = _split(dry, el, BANDS[0])
    pieces["mid"], pieces["high"] = _split(rest, el, BANDS[1])
    for band, polys in pieces.items():
        for poly in polys:
            land.poly(M[band], [(p[0], p[1], height(*_unxy(*p))) for p in poly])


def _smooth(pts, n=5):
    """A closed outline rounded through its points (Catmull-Rom)."""
    out = []
    k = len(pts)
    for i in range(k):
        p0, p1, p2, p3 = (pts[(i + d) % k] for d in (-1, 0, 1, 2))
        for q in range(n):
            t = q / n
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3) for a, b, c, d in zip(p0, p1, p2, p3)))
    return out


def _over(x, y, cell=0.01):
    """The highest corner of the land mesh's cell at (x, y): the mesh is
    flat between its corners, so paint laid at this height never dips under
    it."""
    i, j = floor((x + BED_W / 2) / cell), floor((y + BED_D / 2) / cell)
    corners = [(-BED_W / 2 + (i + a) * cell, -BED_D / 2 + (j + b) * cell) for a in (0, 1) for b in (0, 1)]
    return max([surface_z(x, y)] + [height(*_unxy(*p)) for p in corners if inside(*_unxy(*p), BORDER)])


def _ribbon(builder, m, pts, width, lift):
    """Paint `width` wide along pts, level across (so a river along the
    state's edge keeps to the land and doesn't pour down the plinth) and
    easing over the bumps of the land under it."""
    pts = _resample(pts, 0.004)
    sides = []
    for i, p in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = hypot(dx, dy) or 1
        nx, ny = -dy / L * width / 2, dx / L * width / 2
        sides.append(((p[0] - nx, p[1] - ny), (p[0] + nx, p[1] + ny)))
    top = [max(_over(*l), _over(*r), _over(*p)) for (l, r), p in zip(sides, pts)]
    span = lambda v, i, k: v[max(0, i - k) : i + k + 1]
    top = [max(span(top, i, 3)) for i in range(len(top))]
    top = [sum(span(top, i, 4)) / len(span(top, i, 4)) + lift for i in range(len(top))]
    for i in range(len(pts) - 1):
        (l0, r0), (l1, r1) = sides[i], sides[i + 1]
        builder.poly(m, [(*l0, top[i]), (*l1, top[i + 1]), (*r1, top[i + 1]), (*r0, top[i])])


def channel_points(cx, cy, z):
    """Each channel from the hill to the bed's edge, in the room's frame
    (Blender metres), a point every 8 mm on the model's surface."""
    hw, hd = BED_W / 2, BED_D / 2
    out = {}
    for key, pts in CHANNELS.items():
        line = []
        for p in _resample([xy(*q) for q in pts], 0.008):
            x, y = max(-hw, min(hw, p[0])), max(-hd, min(hd, p[1]))
            # Over the highest corner of the grid cell it crosses: the
            # model's flat triangles ride above a valley's true floor.
            i, j = floor((x + hw) / 0.01), floor((y + hd) / 0.01)
            corners = [surface_z(-hw + (i + a) * 0.01, -hd + (j + b) * 0.01) for a in (0, 1) for b in (0, 1)]
            line.append([cx + x, cy + y, z + max([surface_z(x, y)] + corners) + 0.0016])
        # Never drop more than 3 mm per 8 mm step, from either end: the
        # light eases down off the shore's edge instead of zigzagging over
        # the grid's corners. It only ever rises, so it stays on top.
        for order in (range(1, len(line)), range(len(line) - 2, -1, -1)):
            for i in order:
                j = i - 1 if order.step == 1 else i + 1
                line[i][2] = max(line[i][2], line[j][2] - 0.003)
        out[key] = [[round(v, 4) for v in p] for p in line]
    return out


def _write(cx, cy, z, dials):
    hx, hy = xy(*HILL)
    data = dict(
        note="Written by art/second_copy/relief.py when the set is built. Blender frame (x east, y north, z up).",
        hill=[round(cx + hx, 4), round(cy + hy, 4), round(z + height(*HILL) + 0.006, 4)],
        channels=channel_points(cx, cy, z),
        seas=SEAS,
        gates=dials,
    )
    text_ = json.dumps(data, separators=(",", ":"))
    if not OUT.exists() or OUT.read_text() != text_:
        OUT.write_text(text_)
