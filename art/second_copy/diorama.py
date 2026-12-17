"""Gallery I's glacier diorama: a model of the ice front as it melted
back across Minnesota about 12,000 years ago, behind glass in the north
wall. The kit builds the window, recess and backdrop
(museum.diorama_window); this builds the scene inside it, in the recess's
frame (x across the window, y back from the wall face, z up, the sill at
z = 0):

- the ice sheet at the back left, its blue cliff face calving into
- a meltwater lake, with a few bergs and a braided outwash stream,
- a front moraine of grey till with tundra moss, and boulders the ice
  carried (erratics) left lying on it,
- a kettle pond where a buried block of ice melted out.

All of it is modelled geometry in the kit's finishes; nothing is a picture.
The backdrop is a flat placeholder until its painting arrives (IMAGES.md).
"""

from math import cos, exp, hypot, pi, sin

import studio
from props import finishes as F
from studio import ball, group, mesh

# The piece the tundra moss goes in.
MOSS = "diorama-moss"
# Medial moraines: lines of rubble riding back across the ice.
MORAINES = (-1.15, -0.35)


def _rng(seed):
    a = seed & 0xFFFFFFFF

    def r():
        nonlocal a
        a = (a * 1664525 + 1013904223) & 0xFFFFFFFF
        return a / 2**32

    return r


def _wave(x, y, k):
    return sin(x * 7.3 * k + 1.7) * sin(y * 5.9 * k - 0.6) + 0.5 * sin(x * 15.1 * k - y * 11.3 * k + 0.4)


def _smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


class Scene:
    def __init__(self, w, depth, wall_t):
        self.w, self.depth, self.wall_t = w, depth, wall_t
        self.y0 = wall_t + 0.04

    # Ice: high at the back left, a cliff along a wavy front.
    def ice_front(self, x):
        return 0.78 + 0.18 * (x / self.w) + 0.05 * sin(x * 6.1)

    ICE_X = 0.75
    # Crevasses run along the front, at these distances behind it.
    CREVASSES = (0.13, 0.21, 0.32)

    def ice_top(self, x, y):
        """The ice surface behind the front, before the cliff rounds it:
        broken into seracs at the lip, split by crevasses behind."""
        f = self.ice_front(x)
        b = y - f
        top = 0.34 + 0.2 * b - 0.16 * max(0.0, x - 0.1) + 0.012 * _wave(x, y, 2.0)
        # The front stands higher in places, slumped lower in others.
        top += 0.04 * sin(x * 4.1 + 0.6) + 0.02 * sin(x * 11.3)
        # Seracs: blocks and towers along the lip where the ice breaks.
        lip = max(0.0, 1 - b / 0.1)
        top += lip * 0.035 * max(0.0, sin(x * 37) * sin(x * 13 + 0.7) + 0.3 * sin(x * 71 + 2.0)) ** 0.6
        for c in self.CREVASSES:
            cut = max(0.0, 1 - abs(b - c) / 0.017) ** 0.7
            top -= cut * 0.075 * max(0.0, 0.35 + 0.65 * sin(x * 9 + c * 40))
        # The ice thins to its east edge in a lower cliff.
        side = min(1.0, max(0.0, (self.ICE_X - x) / 0.06)) ** 0.35
        return top * side

    def ice(self, x, y):
        f = self.ice_front(x)
        if x >= self.ICE_X or y <= f:
            return -1.0
        return self.ice_top(x, y) * min(1.0, (y - f) / 0.05) ** 0.35

    def lake(self, x, y):
        """Signed: negative inside the meltwater lake."""
        cx, cy = 0.15, 0.62
        return hypot((x - cx) / 0.95, (y - cy) / 0.3) - 1 + 0.06 * sin(x * 9) * cos(y * 7)

    WATER = 0.0
    KETTLE = (1.42, 0.62, 0.14)

    def ground(self, x, y):
        """The till surface (z above the sill)."""
        z = 0.02
        # The front moraine, a ridge across the front with a gap.
        z += 0.1 * exp(-((y - 0.48) / 0.08) ** 2) * (0.6 + 0.4 * sin(x * 3.1 + 0.8))
        # Rising to the outwash plain at the right.
        z += 0.06 * max(0.0, x - 0.6)
        z += 0.012 * _wave(x, y, 3.0) + 0.004 * sin(x * 41 + y * 17) * sin(y * 37 - x * 5)
        # The lake bed, sunk below the water with a sloping shore.
        d = self.lake(x, y)
        if d < 0.14:
            z = -0.035 + (z + 0.035) * _smooth((d + 0.05) / 0.19)
        # The kettle pond: a round hollow.
        kx, ky, kr = self.KETTLE
        k = hypot(x - kx, y - ky)
        if k < kr:
            z -= 0.06 * (1 - k / kr) ** 1.5
        # Down to a thin edge at the front of the case.
        return 0.004 + (z - 0.004) * _smooth((y - self.y0) / 0.12)

    def kettle_level(self):
        kx, ky, kr = self.KETTLE
        return self.ground(kx + kr * 0.55, ky) - 0.004


class Rocks:
    """Many small faceted pieces, merged into one mesh per material."""

    def __init__(self):
        self.parts = {}

    def add(self, m, x, y, z, rx, ry, rz, r, yaw=0.0, seg=7, rings=5, rough=0.25, smooth=False):
        verts, faces = self.parts.setdefault((m.name, smooth), (m, [], []))[1:]
        base = len(verts)
        c, s_ = cos(yaw), sin(yaw)
        verts.append((x, y, z + rz))
        for i in range(1, rings):
            ph = pi * i / rings
            for j in range(seg):
                th = 2 * pi * j / seg + 0.4 * r() * min(1.0, 10 / seg)
                k = 1 + rough * (r() - 0.5) * 2
                px, py, pz = rx * k * sin(ph) * cos(th), ry * k * sin(ph) * sin(th), rz * k * cos(ph)
                # Flattened underneath, where it beds into the till.
                pz = max(pz, -0.35 * rz)
                verts.append((x + px * c - py * s_, y + px * s_ + py * c, z + pz))
        verts.append((x, y, z - 0.35 * rz))
        top, bot = base, len(verts) - 1
        ring = lambda i, j: base + 1 + i * seg + j % seg
        for j in range(seg):
            faces.append((top, ring(0, j), ring(0, j + 1)))
            for i in range(rings - 2):
                faces.append((ring(i, j), ring(i + 1, j), ring(i + 1, j + 1), ring(i, j + 1)))
            faces.append((ring(rings - 2, j + 1), ring(rings - 2, j), bot))

    def boulder(self, m, x, y, z, rx, ry, rz, r, yaw=0.0, e=0.5, seg=22, rings=13):
        """A weathered block: a superellipsoid (flat faces, rounded
        edges) bent by slow waves, not speckled per vertex, so it reads
        as stone rather than a lump. Flattened underneath."""
        verts, faces = self.parts.setdefault((m.name, True), (m, [], []))[1:]
        base = len(verts)
        c, s_ = cos(yaw), sin(yaw)
        a1, a2, a3 = 6.28 * r(), 6.28 * r(), 6.28 * r()

        def se(v, p):
            return (1 if v >= 0 else -1) * abs(v) ** p

        def at(ph, th):
            k = 1 + 0.07 * sin(2 * th + a1) * sin(3 * ph + a2) + 0.04 * sin(5 * th + 2 * ph + a3)
            px = rx * k * se(sin(ph), e) * se(cos(th), e)
            py = ry * k * se(sin(ph), e) * se(sin(th), e)
            pz = max(rz * k * se(cos(ph), e), -0.4 * rz)
            return (x + px * c - py * s_, y + px * s_ + py * c, z + pz)

        verts.append(at(0.0, 0.0))
        for i in range(1, rings):
            for j in range(seg):
                verts.append(at(pi * i / rings, 2 * pi * j / seg))
        verts.append((x, y, z - 0.4 * rz))
        top, bot = base, len(verts) - 1
        ring = lambda i, j: base + 1 + i * seg + j % seg
        for j in range(seg):
            faces.append((top, ring(0, j), ring(0, j + 1)))
            for i in range(rings - 2):
                faces.append((ring(i, j), ring(i + 1, j), ring(i + 1, j + 1), ring(i, j + 1)))
            faces.append((ring(rings - 2, j + 1), ring(rings - 2, j), bot))

    def emit(self):
        for (name, smooth), (m, verts, faces) in self.parts.items():
            if m is F.tundra:
                # Low moss cushions cast no shadow (stage.py): flat discs
                # this close to the till ring themselves in dark halos.
                with studio.item(MOSS):
                    mesh("Diorama " + name, verts, faces, m, smooth)
            else:
                mesh("Diorama " + name, verts, faces, m, smooth)


def build(w, depth, wall_t=0.3):
    sc = Scene(w, depth, wall_t)
    r = _rng(12000)
    n_x, n_y = 96, 42
    xs = [-w / 2 - 0.02 + (w + 0.04) * i / n_x for i in range(n_x + 1)]
    ys = [sc.y0 + (depth - sc.y0 - 0.05) * j / n_y for j in range(n_y + 1)]

    # The till as one grid. Cells wholly under the ice are left out.
    verts = [(x, y, sc.ground(x, y)) for y in ys for x in xs]
    faces = []
    for j in range(n_y):
        for i in range(n_x):
            a = j * (n_x + 1) + i
            f = (a, a + 1, a + n_x + 2, a + n_x + 1)
            if all(sc.ice(verts[k][0], verts[k][1]) > verts[k][2] + 0.02 for k in f):
                continue
            faces.append(f)
    used = sorted({k for f in faces for k in f})
    remap = {k: n for n, k in enumerate(used)}
    mesh("Diorama ground", [verts[k] for k in used], [tuple(remap[k] for k in f) for f in faces], F.till, True)
    _ice(sc, xs[0], depth - 0.05)
    # The meltwater lake and the kettle pond: flat glaze wherever the
    # ground dips under their level, so each meets its own shore.
    kx, ky, kr = sc.KETTLE
    _water(lambda x, y: sc.ground(x, y) - sc.WATER if hypot(x - kx, y - ky) > kr else 1.0, -w / 2, w / 2, sc.y0, depth - 0.05, 0.02, level=sc.WATER)
    lv = sc.kettle_level()
    _water(lambda x, y: sc.ground(x, y) - lv if hypot(x - kx, y - ky) < kr else 1.0, kx - kr, kx + kr, ky - kr, ky + kr, 0.012, level=lv, m=F.kettle_water)

    def dry(x, y, margin=0.004):
        return sc.ice(x, y) < 0 and sc.ground(x, y) > sc.WATER + margin and hypot(x - kx, y - ky) > kr * 0.8

    # Bergs calved into the lake, and blocks fallen at the cliff's foot.
    for x, y, s in ((-0.2, 0.74, 0.07), (0.1, 0.66, 0.045), (0.42, 0.7, 0.05), (-0.45, 0.66, 0.035)):
        if sc.ice(x, y) < 0 and sc.ground(x, y) < sc.WATER:
            _berg(x, y, s, r)
    rocks = Rocks()
    for k in range(11):
        x = -1.55 + k * 0.21 + 0.08 * r()
        y = sc.ice_front(x) - 0.02 - 0.07 * r()
        s = 0.025 + 0.05 * r() ** 1.5
        m = F.glacier_shadow if k % 3 else F.glacier_ice
        rocks.add(m, x, y, sc.WATER + s * 0.15, s * (1.1 + 0.6 * r()), s * (0.8 + 0.4 * r()), s * (0.7 + 0.5 * r()), r, yaw=pi * r(), seg=9, rings=6, rough=0.22)
    # Boulders the ice dropped: on the moraine and the outwash.
    placed = 0
    while placed < 30:
        x = -w / 2 + 0.1 + r() * (w - 0.2)
        y = sc.y0 + 0.03 + r() * 0.5
        if not dry(x, y, 0.01):
            continue
        size = 0.012 + 0.045 * r() ** 2.2
        m = F.granite_pink if r() < 0.3 else F.granite
        rocks.boulder(m, x, y, sc.ground(x, y), size * (1.1 + 0.4 * r()), size * (0.9 + 0.3 * r()), size * (0.6 + 0.25 * r()), r, yaw=pi * r(), e=0.45 + 0.25 * r(), seg=14, rings=9)
        placed += 1
    # One big erratic on the ridge, front and centre, split by frost.
    ex, ey = 0.35, sc.y0 + 0.16
    ez = sc.ground(ex, ey)
    rocks.boulder(F.granite, ex, ey, ez + 0.025, 0.16, 0.115, 0.1, r, yaw=0.6, e=0.42, seg=28, rings=16)
    rocks.boulder(F.granite_pink, ex + 0.17, ey - 0.03, sc.ground(ex + 0.17, ey - 0.03) + 0.008, 0.05, 0.04, 0.035, r, yaw=1.4, e=0.5, seg=18, rings=11)
    # Gravel and cobbles over the till, thickest on the moraine.
    placed = 0
    while placed < 260:
        x = -w / 2 + 0.03 + r() * (w - 0.06)
        y = sc.y0 + 0.01 + r() * (depth - sc.y0 - 0.1)
        if not dry(x, y):
            continue
        ridge = exp(-((y - 0.48) / 0.12) ** 2)
        if r() > 0.35 + 0.65 * ridge:
            continue
        size = 0.003 + 0.008 * r() ** 2
        m = (F.granite, F.granite_pink, F.till)[int(r() * 2.99)]
        rocks.add(m, x, y, sc.ground(x, y), size * (1 + 0.5 * r()), size, size * 0.6, r, yaw=pi * r(), seg=5, rings=3, rough=0.3)
        placed += 1
    # Tundra: low cushions of moss and sedge on the drier ground.
    placed = 0
    while placed < 150:
        x = -w / 2 + 0.05 + r() * (w - 0.1)
        y = sc.y0 + 0.02 + r() * (depth - sc.y0 - 0.12)
        if not dry(x, y, 0.012) or _wave(x, y, 2.3) < -0.2:
            continue
        size = 0.015 + 0.03 * r()
        rocks.add(F.tundra, x, y, sc.ground(x, y) - 0.002, size * (1 + 0.6 * r()), size, 0.006 + 0.006 * r(), r, yaw=pi * r(), seg=8, rings=3, rough=0.2, smooth=True)
        placed += 1
    # Rubble carried on the ice along the medial moraines.
    back = depth - 0.06
    for mx in MORAINES:
        placed = 0
        while placed < 90:
            y = sc.ice_front(mx) + 0.07 + r() * (back - sc.ice_front(mx) - 0.08)
            x = mx + 0.022 * (2 * r() - 1) + 0.008 * sin(y * 20)
            h = sc.ice(x, y)
            if h <= 0:
                continue
            size = 0.004 + 0.011 * r() ** 2
            m = (F.granite, F.granite_pink, F.glacier_dirty)[int(r() * 2.99)]
            rocks.add(m, x, y, h - size * 0.2, size * (1 + 0.5 * r()), size, size * 0.7, r, yaw=pi * r(), seg=6, rings=4, rough=0.3)
            placed += 1
    rocks.emit()
    # Footlights hidden behind the front lip, as habitat dioramas have,
    # washing up onto the ice face that the header lights only graze.
    for x in (-1.1, -0.35, 0.4):
        studio.light((x, sc.y0 - 0.02, 0.02), 3.5, "e4eefa", 0.9, (x, 0.85, 0.32), 0.05)
    # A braided outwash stream from the ice's foot to the lake.
    for off in (-0.02, 0.025):
        pts = []
        for k in range(14):
            t = k / 13
            x = 0.62 + 0.35 * t + off * sin(t * 9)
            y = sc.ice_front(0.62) + 0.02 - 0.3 * t
            pts.append((x, y, max(sc.WATER, sc.ground(x, y)) + 0.002))
        studio.tube(pts, 0.006, F.meltwater)


def _knots(seed, x0=-3.0, x1=3.0):
    r = _rng(seed)
    out, x = [], x0
    while x < x1:
        v = r() - 0.5
        out.append((x, v))
        # Now and then the next slab stands out or back in a sharp step,
        # its side a narrow face that catches shadow like a fresh crack.
        if r() < 0.4:
            x += 0.012
            out.append((x, v + (0.55 if v < 0 else -0.55)))
        x += 0.045 + 0.07 * r()
    out.append((x, r() - 0.5))
    return out


def _knot(knots, x):
    for (a, A), (b, B) in zip(knots, knots[1:]):
        if x <= b:
            return A + (B - A) * (x - a) / (b - a)
    return knots[-1][1]


KNOTS = (_knots(11), _knots(23), _knots(37))


def _ice(sc, x0, back):
    """The ice sheet on its own grid that follows the front, so the cliff
    is one clean face: rows run back from just under the till at the
    front, finely up the cliff and through each crevasse, coarser over the
    top. The cliff is fluted by melt. Steep faces are the cliff's blue,
    the rest the white top."""
    xs = [x0 + k * 0.02 for k in range(int((sc.ICE_X - 0.08 - x0) / 0.02) + 1)]
    xs += [sc.ICE_X - 0.08 + k * 0.01 for k in range(1, 8)] + [sc.ICE_X - 0.004]
    # Rows up the cliff at even steps of height (z grows as s ** 0.35
    # up to s = 0.05), so the face is shaded smoothly from foot to lip.
    ss = [-0.02, 0.0] + [round(0.05 * f ** (1 / 0.35), 6) for f in (0.07, 0.14, 0.21, 0.28, 0.36, 0.44, 0.52, 0.6, 0.68, 0.76, 0.84, 0.92)] + [0.05, 0.06, 0.08, 0.1]
    while ss[-1] < back:
        ss.append(ss[-1] + 0.035)
    for c in sc.CREVASSES:
        ss += [c - 0.02, c - 0.012, c - 0.006, c, c + 0.006, c + 0.012, c + 0.02]
    ss = sorted(set(round(v, 6) for v in ss))

    def z(x, s):
        # The face is broken into flat fracture planes: the depth is
        # pieced linearly between knots at uneven spacing along the front,
        # with its own knots at the foot, at mid height and at the lip, so
        # each piece is a tilted plane meeting its neighbours in sharp
        # creases, a fractured face and not a moulded or fluted one.
        flute = 0.0
        if s <= 0.06:
            f = min(1.0, max(0.0, s) / 0.05) ** 0.35
            lo, hi, w = (0, 1, f / 0.5) if f < 0.5 else (1, 2, (f - 0.5) / 0.5)
            flute = 0.045 * (_knot(KNOTS[lo], x) * (1 - w) + _knot(KNOTS[hi], x) * w)
        y = min(back, sc.ice_front(x) + s + flute)
        if s <= 0.0:
            return y, sc.ground(x, y) - 0.012
        return y, max(sc.ground(x, y) - 0.012, sc.ice_top(x, y) * lift(x, min(1.0, s / 0.05) ** 0.35))

    # The cliff's rows bent so set rows run along wavy lines: the top of
    # the debris band at the foot and two thin layers in the ice. Faces
    # take their colour by row, so each colour edge follows its line
    # smoothly instead of stepping from column to column.
    def anchors(x):
        band = 0.18 + 0.06 * sin(x * 6.0) + 0.02 * sin(x * 17.0 + 1.3)
        c1 = 0.45 + 0.03 * sin(x * 5.0 + 2.9)
        c2 = 0.69 + 0.025 * sin(x * 4.1 + 0.7)
        return [(0.0, 0.0), (0.21, band), (0.36, c1 - 0.018), (0.44, c1 + 0.018), (0.68, c2 - 0.014), (0.76, c2 + 0.014), (1.0, 1.0)]

    def lift(x, f):
        pts = anchors(x)
        for (a, A), (b, B) in zip(pts, pts[1:]):
            if f <= b + 1e-9:
                return A + (B - A) * (f - a) / (b - a)
        return 1.0

    verts = []
    for s in ss:
        for x in xs:
            y, h = z(x, s)
            verts.append((x, y, h))
    n = len(xs)
    top, cliff, dirty, strata, deep = [], [], [], [], []
    for j in range(len(ss) - 1):
        for i in range(n - 1):
            a = j * n + i
            f = (a, a + 1, a + n + 1, a + n)
            pts = [verts[k] for k in f]
            if min(p[1] for p in pts) >= back - 1e-6:
                continue
            ax, ay, az = (pts[2][k] - pts[0][k] for k in range(3))
            bx, by, bz = (pts[3][k] - pts[1][k] for k in range(3))
            nx, ny, nz = ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx
            zc = sum(p[2] for p in pts) / 4
            xc = sum(p[0] for p in pts) / 4
            steep = nz < 0.55 * hypot(nx, ny, nz)
            face = ss[j + 1] <= 0.06
            # A band of rock debris along the cliff's foot, its top edge
            # wandering, and two dark medial moraines riding back across
            # the top.
            # Height up the face, 0 at the foot and 1 at the lip.
            frac = sum(min(1.0, max(0.0, v) / 0.05) ** 0.35 for v in (ss[j], ss[j + 1])) / 2
            layer = 0.36 < frac < 0.44 or 0.68 < frac < 0.76
            if face:
                (dirty if frac < 0.21 else strata if layer else cliff).append(f)
            elif not steep and any(abs(xc - mx) < 0.02 + 0.008 * sin(sum(p[1] for p in pts) * 20) for mx in MORAINES):
                dirty.append(f)
            else:
                (deep if steep else top).append(f)
    for faces, m, smooth in ((top, F.glacier_ice, True), (cliff, F.glacier_shadow, True), (strata, F.glacier_strata, True), (dirty, F.glacier_dirty, True), (deep, F.glacier_deep, True)):
        if not faces:
            continue
        used = sorted({k for f in faces for k in f})
        remap = {k: q for q, k in enumerate(used)}
        mesh("Diorama ice", [verts[k] for k in used], [tuple(remap[k] for k in f) for f in faces], m, smooth)


def _water(field, x0, x1, y0, y1, step, level=0.004, m=None):
    """A flat water surface where field(x, y) < 0, on a grid of `step`
    cut along the shore."""
    nx, ny = int((x1 - x0) / step), int((y1 - y0) / step)
    verts, faces = [], []
    index = {}

    def v(x, y):
        key = (round(x, 5), round(y, 5))
        if key not in index:
            index[key] = len(verts)
            verts.append((x, y, level))
        return index[key]

    for i in range(nx):
        for j in range(ny):
            xa, ya = x0 + i * step, y0 + j * step
            sq = [(xa, ya), (xa + step, ya), (xa + step, ya + step), (xa, ya + step)]
            vals = [field(*p) for p in sq]
            if all(f >= 0 for f in vals):
                continue
            poly = []
            for k in range(4):
                a, b = sq[k], sq[(k + 1) % 4]
                fa, fb = vals[k], vals[(k + 1) % 4]
                if fa < 0:
                    poly.append(a)
                if (fa < 0) != (fb < 0):
                    t = fa / (fa - fb)
                    poly.append((a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
            if len(poly) >= 3:
                faces.append(tuple(v(*p) for p in poly))
    # Quads and cut shore pieces in separate meshes: a small mesh that
    # mixes them would get light-chart space for its quads only, and the
    # rest would read the chart's empty corner (black).
    for part in ([f for f in faces if len(f) == 4], [f for f in faces if len(f) != 4]):
        if part:
            mesh("Diorama water", verts, part, m or F.meltwater)


def _berg(x, y, s, r):
    """A small tabular berg: an irregular slab, white over blue."""
    n = 11
    ring = []
    for k in range(n):
        a = 2 * pi * k / n + 0.3 * r()
        rr = s * (0.7 + 0.5 * r())
        ring.append((x + rr * cos(a), y + rr * sin(a) * 0.7))
    h = s * (0.35 + 0.3 * r())
    verts = [(px, py, 0.0) for px, py in ring] + [(px * 0.97 + x * 0.03, py * 0.97 + y * 0.03, h) for px, py in ring]
    faces = [tuple(range(n, 2 * n))] + [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)]
    mesh("Berg", verts, faces[1:], F.glacier_shadow)
    mesh("Berg top", verts, [faces[0]], F.glacier_ice)
