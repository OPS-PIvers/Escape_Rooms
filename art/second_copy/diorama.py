"""Gallery I's glacier diorama: a model of the ice front as it melted
back across Minnesota about 12,000 years ago, behind glass in the north
wall. The kit builds the window, recess and backdrop
(museum.diorama_window); this builds the scene inside it, in the recess's
frame (x across the window, y back from the wall face, z up, the sill at
z = 0):

- the ice front at the left, a jagged cliff running back out of sight,
  calving into
- a meltwater lake, with a few bergs,
- a front moraine of grey till with tundra moss, and boulders the ice
  carried (erratics) left lying on it,
- a far bank of gravel, an uneven rise that runs along the lake's other
  shore and hides where the modelled ground ends and the painted country
  begins,
- a kettle pond where a buried block of ice melted out.

The cliff is modelled from a photograph of a real ice front (Hubbard
Glacier, US Forest Service, public domain: IMAGES.md) and that photograph is
laid back over it, as a habitat diorama's painter would work: its skyline
gives the crest, its light and shade the relief. The ground carries a CC0
photograph of tundra seen from the air.
"""

from math import atan2, cos, exp, hypot, pi, sin
from pathlib import Path

import atlas
import studio
from props import exhibits
from props import finishes as F
from studio import ball, group, item, mesh

PICTURE = "g1_ice_front.jpg"
TUNDRA = "tex_tundra.jpg"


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

    # The ice front's plan: it comes in at the left, near the glass, and
    # runs back to the right until the haze takes it. Laid out along rays
    # from where a visitor stands, so the photograph keeps its perspective.
    EYE = (0.0, -1.0)
    PLANE, SCALE, LEFT = 0.66, 0.00114, -2.32

    def column(self, s, back=0.0):
        """Column s (0 left, 1 right) of the ice front: its foot (x, y) and
        how many metres one picture pixel is there."""
        x0 = self.LEFT + s * 1850 * self.SCALE
        y = 0.37 + 0.95 * s**1.15 + back
        k = (y - self.EYE[1]) / (self.PLANE - self.EYE[1])
        return self.EYE[0] + (x0 - self.EYE[0]) * k, y, self.SCALE * k

    def ice(self, x, y):
        """Positive behind the ice front, negative in front of it."""
        best = None
        for i in range(41):
            fx, fy, _ = self.column(i / 40)
            if best is None or abs(fx - x) < best[0]:
                best = (abs(fx - x), fy)
        return y - best[1] if best[0] < 0.06 else -1.0

    def lake(self, x, y):
        """Signed: negative inside the meltwater lake, which lies between
        the ice and a wandering shore that runs back to the right."""
        shore = 0.43 + 0.035 * sin(x * 3.1 + 0.8) + 0.014 * sin(x * 11.0) + 0.5 * max(0.0, x - 0.1) + 0.35 * max(0.0, x - 0.75)
        return max((shore - y) / 0.3, (y - self.far_shore(x)) / 0.3)

    def backdrop(self, x):
        """How far back the painted curve stands at x (museum.diorama_window)."""
        c = min(1.0, abs(x) / (self.w / 2))
        return self.wall_t + 0.05 + (self.depth - self.wall_t - 0.08) * (1 - c * c) ** 0.15

    def far_shore(self, x):
        """The lake's far waterline, wandering a hand's breadth in front of
        the painting."""
        return self.backdrop(x) - 0.235 + 0.03 * sin(x * 4.3 + 0.4) + 0.016 * sin(x * 12.7 + 1.1) + 0.007 * sin(x * 31.0)

    def bank(self, x, y):
        """The far bank's rise: a gravel ridge whose uneven crest stands
        between the visitor's eye and the foot of the painting."""
        rise = 0.052 + 0.016 * sin(x * 2.9 + 2.2) + 0.012 * sin(x * 7.7 + 0.5) + 0.006 * sin(x * 17.3)
        back = self.backdrop(x) - y
        return rise * _smooth((0.2 - back) / 0.13)

    WATER = 0.0
    KETTLE = (1.42, 0.62, 0.14)

    def ground(self, x, y):
        """The till surface (z above the sill)."""
        z = 0.02
        # The front moraine, a ridge across the front with a gap.
        z += 0.05 * exp(-((y - 0.42) / 0.05) ** 2) * (0.6 + 0.4 * sin(x * 3.1 + 0.8)) * _smooth((x + 1.3) / 0.6)
        # Rising to the outwash plain at the right.
        z += 0.06 * max(0.0, x - 0.6)
        z += 0.012 * _wave(x, y, 3.0) + 0.004 * sin(x * 41 + y * 17) * sin(y * 37 - x * 5)
        z += self.bank(x, y)
        # The lake bed, sunk below the water with a sloping shore.
        d = self.lake(x, y)
        if d < 0.14:
            z = -0.05 + (z + 0.05) * _smooth((d + 0.12) / 0.26)
        # The kettle pond: a round hollow.
        kx, ky, kr = self.KETTLE
        k = self.pond(x, y)
        if k < kr:
            z -= 0.06 * (1 - k / kr) ** 1.5
        # Down to a thin edge at the front of the case. At the right end,
        # where the painting curves round to meet the glass, the ground
        # stands up against it.
        end = _smooth((x / (self.w / 2) - 0.78) / 0.16)
        return 0.004 + (z + 0.03 * end - 0.004) * _smooth((y - self.y0) / (0.12 - 0.095 * end))

    def pond(self, x, y):
        """How far out from the kettle pond's middle, on a wandering shore
        longer than it is deep."""
        kx, ky, _ = self.KETTLE
        dx, dy = (x - kx) / 1.35, (y - ky) / 0.95
        a = atan2(dy, dx)
        return hypot(dx, dy) * (1 + 0.13 * sin(2 * a + 0.7) + 0.09 * sin(3 * a + 2.1) + 0.05 * sin(7 * a))

    def kettle_level(self):
        kx, ky, kr = self.KETTLE
        return self.ground(kx + kr * 0.7, ky) - 0.004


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

    def emit(self):
        for (name, smooth), (m, verts, faces) in self.parts.items():
            mesh("Diorama " + name, verts, faces, m, smooth)


def build(w, depth, wall_t=0.3):
    sc = Scene(w, depth, wall_t)
    r = _rng(12000)
    n_x, n_y = 120, 62
    xs = [-w / 2 - 0.02 + (w + 0.04) * i / n_x for i in range(n_x + 1)]
    ys = [wall_t + 0.012] + [sc.y0 + (depth + 0.03 - sc.y0) * j / (n_y - 1) for j in range(n_y)]

    # The till as one grid, cut along the waterline: only what stands dry
    # shows, and the lake holds nothing but reflections. Cells wholly under
    # the ice are left out.
    verts = [(x, y, sc.ground(x, y)) for y in ys for x in xs]
    faces, shore = [], []
    under = sc.WATER - 0.003
    for j in range(n_y):
        for i in range(n_x):
            a = j * (n_x + 1) + i
            f = (a, a + 1, a + n_x + 2, a + n_x + 1)
            if all(sc.ice(verts[k][0], verts[k][1]) > 0.12 for k in f) or all(verts[k][2] < under for k in f):
                continue
            if all(verts[k][2] >= under for k in f):
                faces.append(f)
                continue
            cut = []
            for p, q in zip(f, f[1:] + f[:1]):
                a_, b_ = verts[p], verts[q]
                if a_[2] >= under:
                    cut.append(a_)
                if (a_[2] >= under) != (b_[2] >= under):
                    t = (under - a_[2]) / (b_[2] - a_[2])
                    cut.append(tuple(a_[k] + t * (b_[k] - a_[k]) for k in range(3)))
            if len(cut) >= 3:
                shore.append(cut)
    used = sorted({k for f in faces for k in f})
    remap = {k: n for n, k in enumerate(used)}
    # Tundra from the air, folded back on itself halfway across so it runs
    # twice over the ground without a seam.
    u0, v0, u1, v1 = atlas.uv2(TUNDRA)

    def tundra(x, y):
        fold = abs((x + w / 2 + 0.02) / (w / 2 + 0.02) - 1.0)
        # The picture climbs with the ground, or it would streak down the
        # steep front edge at the right.
        return (u0 + (u1 - u0) * min(1.0, max(0.0, y - sc.y0 + sc.ground(x, y)) / 1.3), v0 + (v1 - v0) * min(1.0, max(0.0, fold)))

    mesh("Diorama ground", [verts[k] for k in used], [tuple(remap[k] for k in f) for f in faces], F.tundra_ground, True, uv=[tundra(verts[k][0], verts[k][1]) for k in used])
    # The cut cells apart, for the light chart's sake (as in _water).
    pts = [p for cut in shore for p in cut]
    ends, k = [], 0
    for cut in shore:
        ends.append(tuple(range(k, k + len(cut))))
        k += len(cut)
    mesh("Diorama shoreline", pts, ends, F.tundra_ground, True, uv=[tundra(p[0], p[1]) for p in pts])
    _ice(sc)
    # The lake's surface is live (props.js, a thin tinted sheet at the
    # sill's level): what shows in it is the ice and the sky again, built
    # upside down underneath. The kettle pond is a flat glaze.
    _ice(sc, mirror=True)
    # The far bank shows in it too. A piece of its own: at the near end the
    # reflection hangs below the sill, in the thickness of the wall.
    m_x, m_y = 90, 9
    under, tint, tiles = [], [], []
    for j in range(m_y + 1):
        for i in range(m_x + 1):
            x = -0.5 + (w / 2 + 0.5) * i / m_x
            y = sc.far_shore(x) - 0.01 + 0.2 * j / m_y
            under.append((x, y, -max(0.0, sc.ground(x, y))))
            tint.append(tundra(x, y))
    for j in range(m_y):
        for i in range(m_x):
            a = j * (m_x + 1) + i
            tiles.append((a, a + m_x + 1, a + m_x + 2, a + 1))
    with item("diorama-mirror"):
        mesh("Diorama bank below", under, tiles, F.tundra_ground, True, uv=tint)
    kx, ky, kr = sc.KETTLE
    lv = sc.kettle_level()
    _water(lambda x, y: sc.ground(x, y) - lv if sc.pond(x, y) < kr else 1.0, kx - 1.7 * kr, kx + 1.7 * kr, ky - 1.3 * kr, ky + 1.3 * kr, 0.006, level=lv, m=F.kettle_water)

    def dry(x, y, margin=0.004):
        return sc.ice(x, y) < 0 and sc.ground(x, y) > sc.WATER + margin and hypot(x - kx, y - ky) > kr * 0.8

    # Bergs calved into the lake, each in open water, and brash ice along
    # the cliff's foot.
    for x, y, size in ((-0.36, 0.8, 0.085), (0.0, 0.92, 0.062), (0.27, 0.74, 0.048), (-0.74, 0.6, 0.052), (0.5, 0.98, 0.05), (0.2, 1.08, 0.04)):
        if sc.ice(x, y) < 0 and all(sc.lake(x + a * size, y + b * size) < -0.12 for a, b in ((-1, 0), (1, 0), (0, -1), (0, 1))):
            _berg(x, y, size, r)
    rocks = Rocks()
    for k in range(150):
        t = r()
        x, y, _ = sc.column(t)
        y -= 0.015 + 0.16 * r() ** 2
        x += 0.02 * (r() - 0.5)
        if sc.ground(x, y) > sc.WATER or abs(x) > w / 2:
            continue
        size = 0.004 + 0.016 * r() ** 2.5
        rocks.add(F.glacier_ice, x, y, sc.WATER + size * 0.1, size * (1.1 + 0.8 * r()), size * (0.8 + 0.4 * r()), size * (0.5 + 0.4 * r()), r, yaw=pi * r(), seg=7, rings=4, rough=0.25)
    # Boulders the ice dropped: on the moraine and the outwash, rough
    # broken granite with its corners rubbed, no two touching.
    slate = (*atlas.uv2("tex_strata.jpg"), 0.34)
    big = [(0.98, 0.66, 0.13), (1.13, 0.6, 0.05), (kx, ky, kr)]
    placed = 0
    while placed < 26:
        x = -w / 2 + 0.1 + r() * (w - 0.2)
        y = sc.y0 + 0.03 + r() * 0.5
        size = 0.012 + 0.04 * r() ** 2.4
        if not dry(x, y, 0.01) or any(hypot(x - a, y - b) < 1.3 * size + c for a, b, c in big):
            continue
        big.append((x, y, 1.3 * size))
        m = (F.granite_picture, F.granite_picture, F.granite_warm)[int(r() * 2.99)]
        with group((x, y, sc.ground(x, y) - size * 0.16), rot=(0.3 * (r() - 0.5), 0.3 * (r() - 0.5), 2 * pi * r())):
            exhibits.specimen(size, placed + 40, m, 0.68, wrap=slate, detail=4 if size > 0.024 else 3, rough=0.8, cuts=9, worn=0.15 + 0.4 * r())
        placed += 1
    # A painted lip along the front of the case, so nothing shows of the
    # underside of the ground and the water behind it, and a black slip up
    # each side, where the ice and the painting run on out of sight.
    studio.box(0, sc.wall_t + 0.008, -0.214, w, 0.012, 0.45, F.case_felt, 0)
    for sx in (-1, 1):
        studio.box(sx * (w / 2 - 0.012), sc.wall_t + 0.004, 0.86, 0.034, 0.012, 1.78, F.case_felt, 0)
    # One big erratic out on the plain, split by frost, well back from the
    # glass.
    ex, ey = 0.98, 0.66
    ez = sc.ground(ex, ey)
    with group((ex, ey, ez - 0.02), rot=(0.12, -0.08, 0.6)):
        exhibits.specimen(0.105, 21, F.granite_picture, 0.8, wrap=(*atlas.uv2("tex_strata.jpg"), 0.5), detail=5, cuts=9, worn=0.22)
    with group((ex + 0.165, ey - 0.07, sc.ground(ex + 0.165, ey - 0.07) - 0.008), rot=(0, 0.1, 1.4)):
        exhibits.specimen(0.042, 12, F.granite_picture, 0.7, wrap=slate, cuts=8)
    # Gravel and cobbles over the till, thickest on the moraine.
    placed = 0
    while placed < 420:
        x = -w / 2 + 0.03 + r() * (w - 0.06)
        y = sc.y0 + 0.01 + r() * (depth - sc.y0 - 0.1)
        if not dry(x, y):
            continue
        ridge = exp(-((y - 0.48) / 0.12) ** 2)
        # And along the far bank's waterline.
        ridge = max(ridge, exp(-((y - sc.far_shore(x) - 0.02) / 0.03) ** 2))
        if r() > 0.3 + 0.7 * ridge:
            continue
        size = 0.003 + 0.008 * r() ** 2
        m = (F.granite, F.cobble_b, F.till)[int(r() * 2.99)]
        rocks.add(m, x, y, sc.ground(x, y), size * (1 + 0.5 * r()), size, size * 0.6, r, yaw=pi * r(), seg=5, rings=3, rough=0.3)
        placed += 1
    rocks.emit()
    # Footlights hidden behind the front lip, as habitat dioramas have,
    # washing up onto the ice face that the header lights only graze.
    for x in (-1.1, -0.35, 0.4):
        studio.light((x, sc.y0 - 0.02, 0.02), 3.5, "e4eefa", 0.9, (x, 0.85, 0.32), 0.05)


def _ice(sc, mirror=False):
    """The ice front: a grid over the photograph, a column to every few
    pixels from its skyline down to the water, pushed in and out by the
    picture's own light and shade (cracks and overhangs are dark, blocks
    standing forward are light), with a strip of ice running back from the
    crest. `mirror` builds it again upside down under the lake, a little
    coarser: the reflection."""
    import numpy as np
    from PIL import Image, ImageFilter

    picture = Image.open(Path(__file__).resolve().parent / "pictures" / PICTURE).convert("RGB")
    W, H = picture.size
    soft = np.asarray(picture.filter(ImageFilter.GaussianBlur(1.2)), "f4")
    # The skyline: down each column, the first pixel unlike the sky above it.
    crest = []
    for x in range(W):
        sky = soft[2:10, x].mean(0)
        for y in range(10, H - 60):
            if np.abs(soft[y, x] - sky).max() > 15 or np.abs(soft[y + 4, x] - soft[y - 4, x]).max() > 17:
                break
            sky = sky * 0.97 + soft[y, x] * 0.03
        crest.append(y)
    crest = np.array(crest, "f4")

    def water(px):
        """The picture's waterline, in pixels down."""
        return float(np.interp(px, [0, 650, 1400, W], [1086, 1080, 1046, 1042]))

    def blurred(radius):
        g = np.asarray(picture.convert("L").filter(ImageFilter.GaussianBlur(radius)), "f4") / 255
        return g

    fine, broad, wide = blurred(5), blurred(22), blurred(120)
    n, m = (130, 37) if mirror else (260, 74)
    flip = -1 if mirror else 1
    corners = atlas.turned_uv(PICTURE)

    def uv(px, py):
        u, v = min(1.0, max(0.0, px / W)), 1 - min(1.0, max(0.0, py / H))
        bl, br, tr, tl = corners
        return tuple((bl[k] * (1 - u) + br[k] * u) * (1 - v) + (tl[k] * (1 - u) + tr[k] * u) * v for k in (0, 1))

    side = -sc.w / 2 + 0.006

    def turned(x, y, z):
        """Where the front would run on through the case's left side, it
        turns there and comes forward to the glass instead, so no cut edge
        shows against the painted sky."""
        if x >= side:
            return x, y, z
        past = side - x
        return side, max(sc.wall_t + 0.03, y - past * 1.1), z

    verts, uvs, faces, low = [], [], [], []
    for i in range(n + 1):
        px = (W - 1) * i / n
        lo, hi = max(0, int(px) - 3), min(W, int(px) + 4)
        # A hair inside the skyline, so no sky shows along the crest.
        top, foot = float(crest[lo:hi].max()) + 3, water(px)
        # The far end sinks out of sight behind the lake.
        top = foot + (top - foot) * min(1.0, (n - i) / (0.09 * n)) ** 0.7
        for j in range(m + 1):
            py = foot + (top - foot) * j / m
            a, b = min(H - 1, int(py)), int(px)
            q = min(1.0, (foot - py) / 60)
            out = 0.26 * (broad[a, b] - wide[a, b]) + 0.1 * (fine[a, b] - broad[a, b])
            # Leaning back a little toward the top, undercut at the water.
            back = 0.0 - out * q + 0.05 * ((foot - py) / 900) ** 2 + 0.02 * (1 - q)
            x, y, scale = sc.column(i / n, back)
            verts.append(turned(x, y, flip * ((foot - py) * scale - 0.004)))
            uvs.append(uv(px, py))
        # Back from the crest, over the top of the ice.
        x, y, scale = sc.column(i / n, back)
        z = (foot - top) * scale - 0.004
        low.append(z < 0.5 and not mirror)
        for q in range(1, 5):
            verts.append(turned(x, y + 0.045 * q, z - 0.012 * q + 0.01 * sin(px * 0.031 + q * 2.1)))
            uvs.append(uv(px, top + 26 * q))
    rows = m + 5
    for i in range(n):
        # Its top shows only where the front stands lower than the eye.
        for j in range(rows - 1 if low[i] and low[i + 1] else m):
            a = i * rows + j
            f = (a, a + rows, a + rows + 1, a + 1)
            faces.append(f[::-1] if mirror else f)
    used = sorted({k for f in faces for k in f})
    remap = {k: q for q, k in enumerate(used)}
    mesh("Diorama ice", [verts[k] for k in used], [tuple(remap[k] for k in f) for f in faces], F.ice_front, True, uv=[uvs[k] for k in used])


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
    """A small berg: a broken block of the same ice, its picture taken from
    a patch of the front's own face."""
    n, m = 18, 7
    corners = atlas.turned_uv(PICTURE)
    # A patch of the face, clear of the sky and the water.
    cu, cv, su = 0.12 + 0.3 * r(), 0.3 + 0.2 * r(), 0.07 + 0.04 * r()

    def uv(u, v):
        bl, br, tr, tl = corners
        return tuple((bl[k] * (1 - u) + br[k] * u) * (1 - v) + (tl[k] * (1 - u) + tr[k] * u) * v for k in (0, 1))

    lobes = [0.72 + 0.45 * r() for _ in range(7)]
    peaks = [0.35 + 0.75 * r() for _ in range(6)]

    def pick(v, t):
        t = (t % 1.0) * len(v)
        i = int(t)
        return v[i] * (1 - t + i) + v[(i + 1) % len(v)] * (t - i)

    verts, uvs, faces = [], [], []
    for j in range(m + 1):
        f = j / m
        for i in range(n):
            t = i / n
            a = 2 * pi * t
            # In steps, like broken ice, drawn in toward an uneven top.
            rr = s * pick(lobes, t) * (1 - 0.55 * f**2.2)
            z = s * (-0.08 + 0.95 * pick(peaks, t + 0.05) * min(1.0, f * 1.35))
            verts.append((x + rr * cos(a), y + rr * sin(a) * 0.75, z))
            uvs.append(uv(cu + su * cos(a) * (1 - 0.4 * f), cv + su * 1.4 * f + su * 0.5 * sin(a)))
    for j in range(m):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    k = len(verts)
    verts.append((x, y, s * 0.42))
    uvs.append(uv(cu, cv + su * 1.8))
    for i in range(n):
        faces.append((m * n + i, m * n + (i + 1) % n, k))
    mesh("Berg", verts, faces, F.ice_front, True, uv=uvs)
