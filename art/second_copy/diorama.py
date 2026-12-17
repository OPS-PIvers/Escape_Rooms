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


def _rng(seed):
    a = seed & 0xFFFFFFFF

    def r():
        nonlocal a
        a = (a * 1664525 + 1013904223) & 0xFFFFFFFF
        return a / 2**32

    return r


def _wave(x, y, k):
    return sin(x * 7.3 * k + 1.7) * sin(y * 5.9 * k - 0.6) + 0.5 * sin(x * 15.1 * k - y * 11.3 * k + 0.4)


class Scene:
    def __init__(self, w, depth, wall_t):
        self.w, self.depth, self.wall_t = w, depth, wall_t
        self.y0 = wall_t + 0.04

    # Ice: high at the back left, a cliff along a wavy front.
    def ice_front(self, x):
        return 0.78 + 0.18 * (x / self.w) + 0.05 * sin(x * 6.1)

    ICE_X = 0.75

    def ice_top(self, x, y):
        """The ice surface behind the front, before the cliff rounds it."""
        f = self.ice_front(x)
        top = 0.34 + 0.2 * (y - f) - 0.16 * max(0.0, x - 0.1) + 0.012 * _wave(x, y, 2.0)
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

    def ground(self, x, y):
        """The till surface (z above the sill)."""
        z = 0.02
        # The front moraine, a ridge across the front with a gap.
        z += 0.1 * exp(-((y - 0.48) / 0.08) ** 2) * (0.6 + 0.4 * sin(x * 3.1 + 0.8))
        # Rising to the outwash plain at the right.
        z += 0.06 * max(0.0, x - 0.6)
        z += 0.012 * _wave(x, y, 3.0)
        # The lake bed and the kettle pond.
        d = self.lake(x, y)
        if d < 0.15:
            s = max(0.0, d) / 0.15
            z = -0.02 + (z + 0.02) * s * s * (3 - 2 * s)
        k = hypot(x - 1.05, y - 0.55)
        if k < 0.16:
            z -= 0.05 * (1 - k / 0.16) ** 2
        return z


def build(w, depth, wall_t=0.3):
    sc = Scene(w, depth, wall_t)
    r = _rng(12000)
    n_x, n_y = 72, 30
    xs = [-w / 2 - 0.02 + (w + 0.04) * i / n_x for i in range(n_x + 1)]
    ys = [sc.y0 + (depth - sc.y0 - 0.05) * j / n_y for j in range(n_y + 1)]

    # The till as one grid, each cell painted by what it is: wet lake
    # bed, till or moss. Cells wholly under the ice are left out.
    verts = [(x, y, sc.ground(x, y)) for y in ys for x in xs]
    groups = {}
    for j in range(n_y):
        for i in range(n_x):
            a = j * (n_x + 1) + i
            f = (a, a + 1, a + n_x + 2, a + n_x + 1)
            pts = [verts[k] for k in f]
            if all(sc.ice(p[0], p[1]) > p[2] + 0.02 for p in pts):
                continue
            cx = sum(p[0] for p in pts) / 4
            cy = sum(p[1] for p in pts) / 4
            if sc.lake(cx, cy) < 0.02:
                m = F.till
            elif hypot(cx - 1.05, cy - 0.55) < 0.12:
                m = F.till
            else:
                m = F.tundra if _wave(cx, cy, 2.3) + 0.4 * sin(cx * 23 + cy * 17) > 0.55 else F.till
            groups.setdefault(m.name, (m, []))[1].append(f)
    for m, faces in groups.values():
        used = sorted({k for f in faces for k in f})
        remap = {k: n for n, k in enumerate(used)}
        mesh("Diorama ground", [verts[k] for k in used], [tuple(remap[k] for k in f) for f in faces], m, True)
    _ice(sc, xs[0], depth - 0.05)
    # The meltwater lake and the kettle pond, flat and glazed.
    _water(lambda x, y: sc.lake(x, y), 0.0, -w / 2, w / 2, sc.y0, depth, 0.03)
    _water(lambda x, y: hypot(x - 1.05, y - 0.55) - 0.1, 0.0, 0.9, 1.2, 0.4, 0.7, 0.02, level=sc.ground(1.05, 0.55) + 0.025)
    # Bergs calved into the lake.
    for x, y, s in ((-0.2, 0.74, 0.07), (0.1, 0.66, 0.045), (0.42, 0.7, 0.05), (-0.45, 0.66, 0.035)):
        if sc.ice(x, y) < 0 and sc.lake(x, y) < 0:
            _berg(x, y, s, r)
    # Boulders the ice dropped: on the moraine and the outwash.
    placed = 0
    while placed < 26:
        x = -w / 2 + 0.1 + r() * (w - 0.2)
        y = sc.y0 + 0.02 + r() * 0.45
        if sc.lake(x, y) < 0.05 or sc.ice(x, y) > 0:
            continue
        size = 0.012 + 0.05 * r() ** 2.2
        m = F.granite_pink if r() < 0.35 else F.granite
        z = sc.ground(x, y)
        ball(x, y, z + size * 0.25, size * (1.1 + 0.4 * r()), size * (0.9 + 0.3 * r()), size * (0.65 + 0.25 * r()), m, rot=(0.3 * r(), 0.3 * r(), pi * r()), n=12)
        placed += 1
    # One big erratic on the ridge, front and centre.
    ball(0.35, sc.y0 + 0.16, sc.ground(0.35, sc.y0 + 0.16) + 0.04, 0.18, 0.13, 0.11, F.granite, rot=(0.1, -0.15, 0.6), n=9)
    # A braided outwash stream from the ice's foot to the lake.
    for off in (-0.02, 0.025):
        pts = []
        for k in range(14):
            t = k / 13
            x = 0.62 + 0.35 * t + off * sin(t * 9)
            y = sc.ice_front(0.62) + 0.02 - 0.3 * t
            pts.append((x, y, sc.ground(x, y) + 0.003))
        studio.tube(pts, 0.006, F.meltwater)


def _ice(sc, x0, back):
    """The ice sheet on its own grid that follows the front, so the cliff
    is one clean face: rows run back from just under the till at the
    front, finely up the cliff and coarser over the top. Steep faces are
    the cliff's blue, the rest the white top."""
    xs = [x0 + k * 0.04 for k in range(int((sc.ICE_X - 0.08 - x0) / 0.04) + 1)]
    xs += [sc.ICE_X - 0.08 + k * 0.01 for k in range(1, 8)] + [sc.ICE_X - 0.004]
    ss = [-0.02, 0.0, 0.004, 0.01, 0.02, 0.032, 0.045, 0.06, 0.08]
    while ss[-1] < back:
        ss.append(ss[-1] + 0.035)

    def z(x, s):
        y = min(back, sc.ice_front(x) + s)
        if s <= 0.0:
            return y, sc.ground(x, y) - 0.012
        return y, max(sc.ground(x, y) - 0.012, sc.ice_top(x, y) * min(1.0, s / 0.05) ** 0.35)

    verts = []
    for s in ss:
        for x in xs:
            y, h = z(x, s)
            verts.append((x, y, h))
    n = len(xs)
    top, cliff = [], []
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
            (cliff if nz < 0.55 * hypot(nx, ny, nz) else top).append(f)
    for faces, m in ((top, F.glacier_ice), (cliff, F.glacier_shadow)):
        used = sorted({k for f in faces for k in f})
        remap = {k: q for q, k in enumerate(used)}
        mesh("Diorama ice", [verts[k] for k in used], [tuple(remap[k] for k in f) for f in faces], m, True)


def _water(field, _unused, x0, x1, y0, y1, step, level=0.004):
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
    if faces:
        mesh("Diorama water", verts, faces, F.meltwater)


def _berg(x, y, s, r):
    """A small tabular berg: an irregular slab, white over blue."""
    n = 7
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
