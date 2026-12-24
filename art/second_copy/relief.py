"""Gallery I's Three Waters table: a plaster relief model of Minnesota and
its neighbours, and the three channels the game lights from the Hill of
Three Waters (north to Hudson Bay, south to the Gulf of Mexico, east through
Lake Superior to the Atlantic).

The model is geometry, not a picture. Its land is the real land, from NOAA's
ETOPO 2022 heights, and its lakes, rivers and border are Natural Earth's
(relief_data.py gathers both into data/minnesota.json.gz). As in any relief
map this wide, height is stretched so a hill can be seen, small rises more
than broad ones. The state is painted in five bands by height, its
neighbours are left in bare plaster, the lakes are flat glazed water, and
the rivers run in channels cut into the land.

build(cx, cy, z) models it with the bed's centre at (cx, cy) and its base
at height z, and writes the three channels, the gates and the spring to
assets/second_copy/relief.json for the game's light trace
(assets/js/second_copy/props.js).
"""

import gzip
import json
from functools import lru_cache
from math import cos, hypot, radians, sin
from pathlib import Path

import bpy
import numpy as np

import studio
from props import exhibits
from studio import box, group, lathe, material, text

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "assets" / "second_copy" / "relief.json"

# The bed: 1.62 m east-west by 1.72 m north-south, centred on 93.4 W, 46.4 N.
LON0, LAT0 = -93.4, 46.4
SCALE = 0.2775  # metres per degree of latitude
KX = SCALE * cos(radians(46.0))
BED_W, BED_D = 1.62, 1.72
CELL = 0.005
NX, NY = round(BED_W / CELL), round(BED_D / CELL)
# Metres of model per metre of land: over the country at large, and for what
# stands above or below the country round it.
BROAD, LOCAL = 0.000115, 0.00036
SEA = 0.003  # Lake Superior's level over the bed's base; 183 m on the ground
BANDS = (285.0, 355.0, 425.0, 490.0)


def xy(lon, lat):
    return (lon - LON0) * KX, (lat - LAT0) * SCALE


# The Hill of Three Waters, near Hibbing.
HILL = (-92.94, 47.45)
# Which sea each channel's water reaches (the gate the game wants).
SEAS = {"north": "Hudson Bay", "south": "Gulf of Mexico", "east": "Atlantic Ocean"}

NEIGHBOURS = [
    ("NORTH DAKOTA", -97.0, 46.55, 1.5708), ("SOUTH DAKOTA", -97.05, 44.5, 1.5708), ("IOWA", -93.4, 43.375, 0),
    ("WISCONSIN", -91.0, 45.3, 0), ("ONTARIO", -91.3, 48.95, 0), ("MANITOBA", -96.3, 49.25, 0),
    # Kept west of the bed's east rim, so the whole name reads, and south
    # of the east channel's light along the lake.
    ("LAKE SUPERIOR", -90.16, 47.0, 0.12),
]
# Smaller names on the land itself.
NAMES = [
    ("HILL OF THREE WATERS", -92.02, 47.345, 0.0, 0.0165), ("Mississippi River", -93.42, 45.6, -0.72, 0.0185), ("Minnesota River", -95.4, 44.36, -0.42, 0.0185),
    ("Red River", -96.55, 47.45, 1.72, 0.0185), ("Mesabi Range", -92.2, 47.6, 0.35, 0.0165), ("Lake of the Woods", -94.88, 49.12, 0.0, 0.0125),
    ("Mille Lacs", -93.65, 46.24, 0.0, 0.0105), ("Red Lake", -95.03, 47.975, 0.0, 0.0095),
]


# ---- Lines ---------------------------------------------------------------------


@lru_cache(None)
def data():
    with gzip.open(HERE / "data" / "minnesota.json.gz") as f:
        return json.load(f)


def _even(pts, step):
    """Points along a polyline every `step` metres or closer."""
    out = [tuple(pts[0])]
    for a, b in zip(pts, pts[1:]):
        n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / step))
        out += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    return out


def _eased(pts, passes=2):
    """The line with its corners rounded off, its ends kept."""
    for _ in range(passes):
        pts = [pts[0]] + [tuple(0.25 * a[k] + 0.5 * b[k] + 0.25 * c[k] for k in (0, 1)) for a, b, c in zip(pts, pts[1:], pts[2:])] + [pts[-1]]
    return pts


def _line(pts):
    return _eased(_even([xy(*p) for p in pts], 0.003))


def _creek(a, b, *via):
    """A stream with no survey line of its own, wandering through `via`."""
    pts = _even([xy(*p) for p in (a, *via, b)], 0.004)
    out = []
    for i, p in enumerate(pts):
        q, r = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        L = hypot(r[0] - q[0], r[1] - q[1]) or 1
        ends = min(1.0, i / 4, (len(pts) - 1 - i) / 4)
        k = ends * (0.0028 * sin(i * 0.83) + 0.0016 * sin(i * 1.9 + 1.0))
        out.append((p[0] - (r[1] - q[1]) / L * k, p[1] + (r[0] - q[0]) / L * k))
    return _eased(out, 3)


def _along(line, a, b):
    """The part of a line from its point nearest a to its point nearest b
    (model metres), turned to run from a."""
    near = lambda q: min(range(len(line)), key=lambda i: hypot(line[i][0] - q[0], line[i][1] - q[1]))  # noqa: E731
    i, j = near(a), near(b)
    return line[i : j + 1] if i <= j else line[j : i + 1][::-1]


@lru_cache(None)
def rivers():
    """Every river: (line in model metres, half width, how deep it is cut)."""
    R = data()["rivers"]
    out = []
    for name, parts in R.items():
        big = name in ("Mississippi", "Minnesota", "Red", "St. Croix", "Rainy")
        mid = name in ("Saint Louis", "Little Fork", "Sturgeon", "Red Lake", "Chippewa", "Wisconsin", "Des Moines", "Big Sioux")
        for part in parts:
            # Natural Earth calls two reaches elsewhere St. Louis as well.
            if name == "Saint Louis" and part[0][0] < -92.2:
                continue
            out.append((_line(part), 0.0021 if big else 0.0016 if mid else 0.0012, 0.0042 if big else 0.003 if mid else 0.002))
    for c in channels().values():
        out.append((c["head"], 0.0016, 0.003))
    return out


@lru_cache(None)
def channels():
    """The three ways a drop leaves the hill, to the edge of the bed: the
    creek that takes it off the hill, then the real rivers."""
    R = {k: [_line(p) for p in v] for k, v in data()["rivers"].items()}
    long_ = lambda name: max(R[name], key=len)  # noqa: E731
    sturgeon = long_("Sturgeon")
    louis = max(R["Saint Louis"], key=len)
    out = {}
    # North: the Sturgeon and Little Fork to the Rainy, then Lake of the Woods.
    join = (-92.86, 47.70)
    first = _along(sturgeon, xy(*join), xy(-92.99, 47.81))
    fork = _along(long_("Little Fork"), xy(-93.03, 47.89), xy(-93.58, 48.52))
    rainy = _along(min(R["Rainy"], key=lambda p: abs(p[0][0] - xy(-93.3768, 0)[0]) + abs(p[-1][1] - xy(0, 48.863)[1])), fork[-1], xy(-94.7126, 48.863))
    lake = _eased(_even([rainy[-1]] + [xy(*p) for p in ((-94.80, 48.98), (-94.78, 49.15), (-94.62, 49.32), (-94.50, 49.5))], 0.004), 12)
    head = _creek(HILL, (first[0][0] / KX + LON0, first[0][1] / SCALE + LAT0), (-92.96, 47.57))
    out["north"] = dict(head=head, line=head + first + fork + rainy + lake)
    # South: the Swan to the Mississippi, and down it.
    river = long_("Mississippi")
    run = _along(river, xy(-93.27, 46.99), xy(-91.16, 43.28))
    head = _creek(HILL, (run[0][0] / KX + LON0, run[0][1] / SCALE + LAT0), (-93.10, 47.28), (-93.16, 47.12))
    out["south"] = dict(head=head, line=head + run)
    # East: the St. Louis to Duluth, then the length of the open lake.
    run = _along(louis, xy(-92.80, 47.22), xy(-92.11, 46.768))
    lake = _eased(_even([run[-1]] + [xy(*p) for p in ((-91.95, 46.80), (-91.45, 47.00), (-90.80, 47.20), (-90.1, 47.30), (-89.21, 47.36))], 0.004), 20)
    head = _creek(HILL, (run[0][0] / KX + LON0, run[0][1] / SCALE + LAT0), (-92.88, 47.33))
    out["east"] = dict(head=head, line=head + run + lake)
    return out


# ---- The land ------------------------------------------------------------------


def _blur(a, sigma):
    n = int(3 * sigma + 1)
    k = np.exp(-0.5 * (np.arange(-n, n + 1) / sigma) ** 2)
    k /= k.sum()
    for axis in (0, 1):
        pad = [(n, n) if q == axis else (0, 0) for q in (0, 1)]
        a = np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), axis, np.pad(a, pad, mode="edge"))
    return a


def _smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def _away(X, Y, pts, reach, closed=False):
    """Every node's distance to a line, up to `reach`, and how far along it
    the nearest point is (in points)."""
    D, S = np.full(X.shape, reach), np.zeros(X.shape)
    pts = list(pts) + ([pts[0]] if closed else [])
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        i0, i1 = (int((v + BED_W / 2 + s * reach) / CELL) + (s > 0) for v, s in ((min(a[0], b[0]), -1), (max(a[0], b[0]), 1)))
        j0, j1 = (int((v + BED_D / 2 + s * reach) / CELL) + (s > 0) for v, s in ((min(a[1], b[1]), -1), (max(a[1], b[1]), 1)))
        w = np.s_[max(0, j0) : max(0, j1 + 1), max(0, i0) : max(0, i1 + 1)]
        if not X[w].size:
            continue
        dx, dy = b[0] - a[0], b[1] - a[1]
        t = np.clip(((X[w] - a[0]) * dx + (Y[w] - a[1]) * dy) / max(1e-12, dx * dx + dy * dy), 0, 1)
        d = np.hypot(X[w] - a[0] - t * dx, Y[w] - a[1] - t * dy)
        near = d < D[w]
        D[w] = np.where(near, d, D[w])
        S[w] = np.where(near, i + t, S[w])
    return D, S


def _within(X, Y, poly):
    c = np.zeros(X.shape, bool)
    for (xi, yi), (xj, yj) in zip(poly, poly[-1:] + poly[:-1]):
        if yi != yj:
            c ^= ((yi > Y) != (yj > Y)) & (X < (xj - xi) * (Y - yi) / (yj - yi) + xi)
    return c


class Land:
    """The model's surface on a grid of nodes CELL apart: its height, how
    far each node is from water and from the border, and its band."""

    def __init__(self):
        d = data()
        x, y = np.linspace(-BED_W / 2, BED_W / 2, NX + 1), np.linspace(-BED_D / 2, BED_D / 2, NY + 1)
        X, Y = self.X, self.Y = np.meshgrid(x, y)
        raw = np.maximum(183.0, np.array(d["heights"], float))
        u = np.clip((X / KX + LON0 - d["west"]) / d["step"], 0, raw.shape[1] - 1.001)
        v = np.clip((Y / SCALE + LAT0 - d["south"]) / d["step"], 0, raw.shape[0] - 1.001)
        i, j = u.astype(int), v.astype(int)
        s, t = u - i, v - j
        e = (raw[j, i] * (1 - s) + raw[j, i + 1] * s) * (1 - t) + (raw[j + 1, i] * (1 - s) + raw[j + 1, i + 1] * s) * t
        fine, broad = _blur(e, 0.8), _blur(e, 10)
        H = SEA + 0.0015 + BROAD * (broad - 183) + LOCAL * 55 * np.tanh((fine - broad) / 55)
        self.band = _blur(e, 2.2)
        # Quieter ground under the names.
        calm, flat = _blur(H, 5), _blur(H, 14)
        wide = {n[0]: 1.55 for n in NEIGHBOURS}
        for label, lon, lat, rot, size in [(*n, 0.028) for n in NEIGHBOURS] + NAMES:
            px, py = xy(lon, lat)
            a, b = (X - px) * cos(rot) + (Y - py) * sin(rot), (Y - py) * cos(rot) - (X - px) * sin(rot)
            k = _smooth(1.6 - np.maximum(np.abs(a) / (0.36 * wide.get(label, 1) * size * len(label) + 0.012), np.abs(b) / (size * (1.3 if label in wide else 0.95))))
            H = H + ((flat if label in wide else calm) - H) * (0.96 if label in wide else 0.9) * k
        H = np.maximum(H, SEA + 0.0012)
        # The rivers, each lying in the bottom of its own channel.
        self.runs = []
        cut = np.full(X.shape, np.inf)
        for line, half, depth in rivers():
            line = [p for p in line if abs(p[0]) < BED_W / 2 + 0.006 and abs(p[1]) < BED_D / 2 + 0.006]
            if len(line) < 3:
                continue
            level = self.sample(H, line, 0.006, np.min) - depth * 0.55
            level = np.convolve(np.pad(level, 6, mode="edge"), np.full(13, 1 / 13), "valid")
            level = np.maximum(level, SEA + 0.0004)
            D, S = _away(X, Y, line, 0.014)
            w = np.interp(S, np.arange(len(line)), level) - 0.0011
            bank = w + (H - w) * _smooth((D - half - 0.0012) / 0.0075)
            cut = np.minimum(cut, np.where(D < 0.014, bank, np.inf))
            self.runs.append((line, half, level))
        H = np.minimum(H, cut)
        # The lakes, each flat, the land falling to its shore.
        self.wet, self.level = np.full(X.shape, 1.0), np.full(X.shape, SEA)
        self.lakes = []
        for name, parts in d["lakes"].items():
            for part in parts:
                shore = _eased([xy(*p) for p in (part[:-1] if part[0] == part[-1] else part)], 1)
                if len(shore) < 8 or max(abs(p[0]) for p in shore) > 2 and name != "Lake Superior":
                    continue
                D, _ = _away(X, Y, shore, 0.03, closed=True)
                D = np.where(_within(X, Y, shore), -D, D)
                if not (D < 0).any():
                    continue
                level = SEA if name == "Lake Superior" else float(np.percentile(H[(D > -0.03) & (D < 0.004)], 12)) - 0.0006
                H = np.where(D < 0.012, level + np.maximum(0.0007, H - level) * _smooth((D + 0.0008) / 0.0125), H)
                H = np.where(D <= 0, level, H)
                nearer = D < self.wet
                self.wet, self.level = np.where(nearer, D, self.wet), np.where(nearer, level, self.level)
        self.H = H
        gy, gx = np.gradient(H, CELL)
        N = np.stack((-gx, -gy, np.ones_like(H)), -1)
        self.N = N / np.linalg.norm(N, axis=-1, keepdims=True)
        out = np.full(X.shape, 1.0)
        for part in d["border"]:
            line = [xy(*p) for p in part]
            D, _ = _away(X, Y, line, 0.03, closed=True)
            out = np.minimum(out, np.where(_within(X, Y, line), -D, D))
        self.out = out

    @staticmethod
    def sample(A, pts, reach=0.0, over=np.max):
        """A at points of the bed: bilinear, or `over` of a ring `reach`
        round each."""
        P = np.asarray(pts, float)[:, :2]
        around = [(0, 0)] + ([(reach * cos(a), reach * sin(a)) for a in np.arange(8) * 0.7854] if reach else [])
        rows = []
        for dx, dy in around:
            u = np.clip((P[:, 0] + dx + BED_W / 2) / CELL, 0, NX - 1e-6)
            v = np.clip((P[:, 1] + dy + BED_D / 2) / CELL, 0, NY - 1e-6)
            i, j = u.astype(int), v.astype(int)
            s, t = u - i, v - j
            # The two triangles of the cell, split from its south-west corner.
            a, b, c, d = A[j, i], A[j, i + 1], A[j + 1, i + 1], A[j + 1, i]
            rows.append(np.where(s >= t, a + (b - a) * s + (c - b) * t, a + (c - d) * s + (d - a) * t))
        return over(np.array(rows), axis=0)

    def paint(self, j, i):
        """A node's finish: water, one of the state's bands, or plaster."""
        return "water" if self.wet[j, i] <= 0 else "plain" if self.out[j, i] > 0 else f"band{sum(self.band[j, i] >= b for b in BANDS)}"


@lru_cache(None)
def land():
    return Land()


def materials():
    return dict(
        band0=material("Relief valley plaster", "71875a", 0.82, speckle=30, micro=60),
        band1=material("Relief lowland plaster", "919c66", 0.82, speckle=30, micro=60),
        band2=material("Relief upland plaster", "b3a671", 0.82, speckle=30, micro=60),
        band3=material("Relief highland plaster", "a4875f", 0.82, speckle=30, micro=60),
        band4=material("Relief summit plaster", "84644a", 0.82, speckle=30, micro=60),
        plain=material("Relief bed plaster", "cdc4ae", 0.86, speckle=20, micro=50),
        water=material("Relief water glaze", "3f6f8b", 0.18, coat=0.6),
        river=material("Relief river glaze", "35657f", 0.25, coat=0.4),
        ink=material("Relief lettering", "3f3227", 0.6),
        border=material("Relief border paint", "7a3f31", 0.7),
    )


def _surface(M):
    """The land and the lakes: whole cells where one paint covers them, and
    cells cut along the shore, the border and the bands where it changes."""
    L = land()
    tag = np.zeros(L.H.shape, int)
    names = ["water", "plain", "band0", "band1", "band2", "band3", "band4"]
    tag = np.where(L.wet <= 0, 0, np.where(L.out > 0, 1, 2 + sum((L.band >= b).astype(int) for b in BANDS)))
    P = np.stack((L.X, L.Y, L.H), -1).reshape(-1, 3)
    N = L.N.reshape(-1, 3)
    fields = [L.wet.ravel(), L.out.ravel()] + [L.band.ravel() - b for b in BANDS]
    base = (np.arange(NY)[:, None] * (NX + 1) + np.arange(NX)).ravel()
    corner = np.stack((base, base + 1, base + NX + 2, base + NX + 1), -1)
    kinds = tag.ravel()[corner]
    whole = (kinds == kinds[:, :1]).all(1)
    pieces = {n: [] for n in names}
    for a, b, c, d in corner[~whole]:
        for tri in ((a, b, c), (a, c, d)):
            # Each point as its weights on the grid's nodes.
            todo = [[{int(k): 1.0} for k in tri]]
            value = lambda p, f: sum(w * f[k] for k, w in p.items())  # noqa: E731
            done = []
            for q, f in enumerate(fields):
                later = []
                for poly in todo:
                    vals = [value(p, f) for p in poly]
                    parts = ([], [])
                    for k in range(len(poly)):
                        p0, p1, f0, f1 = poly[k], poly[(k + 1) % len(poly)], vals[k], vals[(k + 1) % len(poly)]
                        parts[int(f0 > 0)].append(p0)
                        if (f0 > 0) != (f1 > 0):
                            t = f0 / (f0 - f1)
                            mix = {n: w * (1 - t) for n, w in p0.items()}
                            for n, w in p1.items():
                                mix[n] = mix.get(n, 0) + w * t
                            parts[0].append(mix)
                            parts[1].append(mix)
                    low, high = parts
                    if q == 0:
                        done += [("water", low)]
                        later += [high]
                    elif q == 1:
                        done += [("plain", high)]
                        later += [low]
                    else:
                        done += [(f"band{q - 2}", low)]
                        later += [high]
                todo = [p for p in later if len(p) >= 3]
            done += [("band4", p) for p in todo]
            for n, poly in done:
                if len(poly) >= 3:
                    pieces[n].append(poly)
    for q, n in enumerate(names):
        cells = corner[whole & (kinds[:, 0] == q)]
        used, back = np.unique(cells, return_inverse=True)
        verts, normals = [tuple(p) for p in P[used]], [tuple(p) for p in N[used]]
        faces = [tuple(f) for f in back.reshape(-1, 4)]
        if n == "water":
            normals = [(0.0, 0.0, 1.0)] * len(verts)
        for poly in pieces[n]:
            k = len(verts)
            for p in poly:
                pos = sum(w * P[i] for i, w in p.items())
                nor = sum(w * N[i] for i, w in p.items())
                if n == "water":
                    # Flat, from the corners that lie in it.
                    i = min(p, key=lambda i: L.wet.ravel()[i])
                    pos, nor = (pos[0], pos[1], L.level.ravel()[i]), (0.0, 0.0, 1.0)
                verts.append(tuple(pos))
                normals.append(tuple(nor))
            faces.append(tuple(range(k, k + len(poly))))
        if faces:
            exhibits.shaded("Relief " + n, verts, normals, faces, M[n])


def _band_of_paint(m, runs):
    """Ribbons, as (points (x, y, z), half width): each lies level across."""
    verts, faces = [], []
    for pts, half in runs:
        for i, p in enumerate(pts):
            a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
            dx, dy = b[0] - a[0], b[1] - a[1]
            k = half / (hypot(dx, dy) or 1)
            verts += [(p[0] + dy * k, p[1] - dx * k, p[2]), (p[0] - dy * k, p[1] + dx * k, p[2])]
            if i:
                q = len(verts)
                faces.append((q - 4, q - 2, q - 1, q - 3))
    if faces:
        exhibits.shaded("Relief paint", verts, [(0.0, 0.0, 1.0)] * len(verts), faces, m)


def _name(label, lon, lat, rot, size, m, spacing, font="Serif-Bold"):
    """A name painted on the model: type cut into small triangles, and each
    corner laid on the ground under it."""
    import bmesh

    o = text(label, 0, 0, 0, size, m, font, rot=(0, 0, 0), spacing=spacing)
    flat = studio.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    studio.data.objects.remove(o)
    bm = bmesh.new()
    bm.from_mesh(flat)
    studio.data.meshes.remove(flat)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    for _ in range(3):
        wide = [e for e in bm.edges if e.calc_length() > 0.006]
        if wide:
            bmesh.ops.subdivide_edges(bm, edges=wide, cuts=1)
            bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    px, py = xy(lon, lat)
    at = [(px + v.co.x * cos(rot) - v.co.y * sin(rot), py + v.co.x * sin(rot) + v.co.y * cos(rot)) for v in bm.verts]
    top = land().sample(land().H, at, 0.0015) + 0.0006
    # Face up, whichever way the type was wound.
    bm.normal_update()
    up = sum(f.normal.z * f.calc_area() for f in bm.faces) > 0
    faces = [tuple(v.index for v in f.verts)[:: 1 if up else -1] for f in bm.faces]
    bm.free()
    exhibits.shaded("Relief name", [(a, b, float(c)) for (a, b), c in zip(at, top)], [(0.0, 0.0, 1.0)] * len(at), faces, m)


def build(cx, cy, z, dials=None):
    M = materials()
    L = land()
    with group((cx, cy, z)):
        box(0, 0, -0.004, BED_W, BED_D, 0.006, M["plain"], 0)
        _surface(M)
        _band_of_paint(M["river"], [([(p[0], p[1], h) for p, h in zip(line, level)], half) for line, half, level in L.runs])
        # The border, a painted line where no water draws it already.
        wet = np.minimum(L.wet, 1)
        for line, half, _ in L.runs:
            wet = np.minimum(wet, _away(L.X, L.Y, line, 0.02)[0] - half)
        edge = []
        for part in data()["border"]:
            line = _even([xy(*p) for p in part + part[:1]], 0.003)
            dry = L.sample(wet, line) > 0.0035
            tops = L.sample(L.H, line, 0.0012) + 0.0005
            run = []
            for p, ok, h in zip(line, dry, tops):
                if ok:
                    run.append((*p, h))
                if (not ok or p is line[-1]) and run:
                    if len(run) > 4:
                        edge.append((run, 0.0009))
                    run = []
        _band_of_paint(M["border"], edge)
        for label, lon, lat, rot in NEIGHBOURS:
            lake = label.startswith("LAKE")
            _name(label, lon, lat, rot, 0.026 if lake else 0.028, M["plain"] if lake else M["ink"], 1.2 if lake else 1.3)
        for label, lon, lat, rot, size in NAMES:
            on_water = L.sample(L.wet, [xy(lon, lat)])[0] <= 0
            _name(label, lon, lat, rot, size, M["plain"] if on_water else M["ink"], 1.05, "Sans-Bold" if label.isupper() else "Serif-Bold")
        # The Hill of Three Waters: a brass spring point.
        hx, hy = xy(*HILL)
        lathe(hx, hy, L.sample(L.H, [(hx, hy)])[0] - 0.001, [(0, 0), (0.007, 0), (0.0075, 0.002), (0.005, 0.004), (0.0028, 0.0055), (0, 0.006)], studio.brass, n=24)
    _write(cx, cy, z, dials or {})


def trace(key):
    """A channel from the hill to the bed's edge: (x, y, height), a point
    every 4 mm, riding on the water and clear of the banks beside it."""
    L = land()
    pts = _even(channels()[key]["line"], 0.004)
    pts = _eased([p for i, p in enumerate(pts) if not i or hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 0.0015], 2)
    pts = [(max(-BED_W / 2, min(BED_W / 2, a)), max(-BED_D / 2, min(BED_D / 2, b))) for a, b in pts]
    h = L.sample(L.H, pts, 0.0045)
    h = np.array([h[max(0, i - 2) : i + 3].max() for i in range(len(h))])
    h = np.convolve(np.pad(h, 3, mode="edge"), np.full(7, 1 / 7), "valid") + 0.0009
    return [(a, b, c) for (a, b), c in zip(pts, h)]


def _write(cx, cy, z, dials):
    hx, hy = xy(*HILL)
    out = dict(
        note="Written by art/second_copy/relief.py when the set is built. Blender frame (x east, y north, z up).",
        hill=[round(cx + hx, 4), round(cy + hy, 4), round(z + float(land().sample(land().H, [(hx, hy)])[0]) + 0.006, 4)],
        channels={k: [[round(cx + a, 4), round(cy + b, 4), round(z + float(c), 4)] for a, b, c in trace(k)] for k in SEAS},
        seas=SEAS,
        gates=dials,
    )
    text_ = json.dumps(out, separators=(",", ":"))
    if not OUT.exists() or OUT.read_text() != text_:
        OUT.write_text(text_)
