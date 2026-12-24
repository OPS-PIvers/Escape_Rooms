"""Gallery II's model of Fort Snelling at Bdote, about 1825: the stone fort
on the point of the bluff above the meeting of the Minnesota and
Mississippi rivers, Pike Island in the confluence, the wooded bottom
lands and the far banks. Built in the model's own frame, centred on the
base board, x along the case, the confluence toward +X, its board's top
at z = 0.

The fort is drawn from the old fort's plan (HABS MN-56, Library of
Congress): a long lozenge of stone walls, the half-moon battery at its
point over the rivers, the round tower at its landward end, a hexagonal
and a pentagonal tower on its flanks, barracks along the walls, the
commandant's house and a parade ground. At about 1:450.
"""

from math import atan2, cos, exp, hypot, pi, sin
from random import Random

import atlas
import studio
from diorama import _water
from props import finishes as F
from studio import box, cyl, ebony, group, lathe, mesh, oak, text

# The board (inside its rim) and the two rivers' centre lines. The
# Minnesota comes in along the front from the left; the Mississippi down
# from the back; they meet off the bluff's point and leave to the right.
W, D = 1.3, 0.52
MINNESOTA = [(-0.7, -0.17), (-0.35, -0.19), (0.0, -0.17), (0.3, -0.15), (0.46, -0.13), (0.7, -0.1)]
MISSISSIPPI = [(0.42, 0.3), (0.445, 0.16), (0.465, 0.03), (0.49, -0.09)]
PIKE = (0.585, 0.0, 0.052, 0.062)  # island centre and half axes
PLATEAU, FLOOD, FAR = 0.075, 0.014, 0.034
WATER = 0.008
FORT = (0.09, 0.05, 0.0)  # centre of the walls on the plateau, yaw


def _seg_dist(p, a, b):
    ax, ay = a
    bx, by = b
    px, py = p
    dx, dy = bx - ax, by - ay
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    qx, qy = ax + t * dx, ay + t * dy
    # Which side of the line the point is on (left of a -> b is > 0).
    side = dx * (py - ay) - dy * (px - ax)
    return hypot(px - qx, py - qy), side


def _river(p, line):
    best = (9.0, 0.0)
    for a, b in zip(line, line[1:]):
        d, s = _seg_dist(p, a, b)
        if d < best[0]:
            best = (d, s)
    return best


def _smooth(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def height(x, y):
    """The model's ground at (x, y)."""
    dm, sm = _river((x, y), MINNESOTA)
    ds, ss = _river((x, y), MISSISSIPPI)
    # The bluff is behind the Minnesota (left of its flow) and west of the
    # Mississippi (right of its flow, looking downstream).
    bluff = sm > 0 and (ss < 0 or ds > 0.5)
    near = min(dm, ds)
    hw = 0.032 if dm < ds else 0.026
    if x > 0.46 and y < -0.1 + 0.02:
        hw = 0.045
    # Pike Island.
    ix, iy, ia, ib = PIKE
    island = ((x - ix) / ia) ** 2 + ((y - iy) / ib) ** 2
    if island < 1.0:
        return FLOOD + 0.006 * (1 - island)
    if near < hw:
        return 0.0
    bank = _smooth(hw, hw + 0.012, near)
    if bluff:
        # Bottom land along the foot, then the limestone face up to the
        # plateau, steepest near the point.
        foot = FLOOD * bank
        rise = _smooth(hw + 0.035, hw + 0.06, near)
        wob = 0.004 * sin(x * 31 + y * 17) * rise
        # Level ground under the fort, so its walls stand on the grass and
        # not in it (the set is lit per vertex).
        ex = max(abs(x - FORT[0]) - 0.27, abs(y - FORT[1] - 0.03) - 0.15, 0.0)
        wob *= _smooth(0.0, 0.04, ex)
        return foot + (PLATEAU - FLOOD) * rise + wob
    rise = _smooth(hw + 0.05, hw + 0.16, near)
    return FLOOD * bank + (FAR - FLOOD) * rise + 0.002 * sin(x * 23 - y * 29)


def _rise(x, y):
    """How far up the limestone face (x, y) is: 0 at its foot and below, 1
    on the plateau, and 0 everywhere the land has no bluff."""
    dm, sm = _river((x, y), MINNESOTA)
    ds, ss = _river((x, y), MISSISSIPPI)
    if not (sm > 0 and (ss < 0 or ds > 0.5)):
        return 0.0
    near = min(dm, ds)
    hw = 0.032 if dm < ds else 0.026
    return _smooth(hw + 0.035, hw + 0.06, near)


def _clip(poly, k, level, above):
    """The part of a polygon of (x, y, z, rise) points where value k is
    over (or under) `level`."""
    out = []
    for p, q in zip(poly, poly[1:] + poly[:1]):
        a, b = p[k] - level, q[k] - level
        if (a >= 0) == above:
            out.append(p)
        if (a >= 0) != (b >= 0):
            t = a / (a - b)
            out.append(tuple(p[i] + t * (q[i] - p[i]) for i in range(len(p))))
    return out


def _fold(t):
    """0..1..0, so a picture runs on without a seam."""
    t %= 2.0
    return t if t <= 1.0 else 2.0 - t


def terrain():
    nx, ny = 200, 80
    pts = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = -W / 2 + W * i / nx, -D / 2 + D * j / ny
            pts.append((x, y, height(x, y), _rise(x, y)))
    # Turf and bare limestone meet along clean lines: each cell is cut
    # where the face begins and ends.
    turf, face = [], []
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            for tri in ((a, a + 1, a + nx + 2), (a, a + nx + 2, a + nx + 1)):
                poly = [pts[k] for k in tri]
                if max(p[2] for p in poly) < WATER - 0.003:
                    continue
                for part, out in ((_clip(poly, 3, 0.05, False), turf), (_clip(poly, 3, 0.93, True), turf)):
                    if len(part) > 2:
                        out.append(part)
                mid = _clip(poly, 3, 0.05, True)
                mid = _clip(mid, 3, 0.93, False) if len(mid) > 2 else []
                if len(mid) > 2:
                    face.append(mid)
    u0, v0, u1, v1 = atlas.uv2("tex_tundra.jpg")
    s0, t0, s1, t1 = atlas.uv2("tex_strata.jpg")

    def turf_uv(x, y):
        return (u0 + (u1 - u0) * _fold((y + D / 2) / 0.27), v0 + (v1 - v0) * _fold((x + W / 2) / 0.54))

    def face_uv(x, y, z):
        return (s0 + (s1 - s0) * _fold((x - y) / 0.32 + 7), t0 + (t1 - t0) * (0.2 + 0.6 * min(1.0, z / PLATEAU)))

    for polys, m, uv in ((turf, F.model_turf, lambda p: turf_uv(p[0], p[1])), (face, F.strata, lambda p: face_uv(p[0], p[1], p[2]))):
        index, verts, uvs, faces = {}, [], [], []
        for poly in polys:
            f = []
            for p in poly:
                key = (round(p[0], 5), round(p[1], 5))
                if key not in index:
                    index[key] = len(verts)
                    verts.append(p[:3])
                    uvs.append(uv(p))
                if not f or f[-1] != index[key]:
                    f.append(index[key])
            if f[0] == f[-1]:
                f.pop()
            if len(f) > 2:
                # Fans, so every piece is a triangle and lights alike.
                faces += [(f[0], f[k], f[k + 1]) for k in range(1, len(f) - 1)]
        mesh("Model ground", verts, faces, m, True, uv=uvs)
    # The rivers, cut along their own banks.
    _water(lambda x, y: height(x, y) - WATER, -W / 2, W / 2, -D / 2, D / 2, 0.02, level=WATER, m=F.model_river)


def cut_edge():
    """The four sides where the model is sawn off, painted dark."""
    n = 90
    for (xa, ya), (xb, yb) in (((-W / 2, -D / 2), (W / 2, -D / 2)), ((W / 2, -D / 2), (W / 2, D / 2)), ((W / 2, D / 2), (-W / 2, D / 2)), ((-W / 2, D / 2), (-W / 2, -D / 2))):
        verts, faces = [], []
        for i in range(n + 1):
            t = i / n
            x, y = xa + (xb - xa) * t, ya + (yb - ya) * t
            top = max(WATER, height(x, y))
            verts += [(x, y, -0.002), (x, y, top * 0.5), (x, y, top + 0.0002)]
        for i in range(n):
            a = 3 * i
            faces += [(a, a + 3, a + 4, a + 1), (a + 1, a + 4, a + 5, a + 2)]
        mesh("Model edge", verts, faces, F.model_edge)


def road():
    """The wagon road along the bluff top to the gate by the round tower."""
    pts = [(-W / 2, 0.12), (-0.5, 0.1), (-0.36, 0.115), (-0.24, 0.085), (FORT[0] - 0.225, FORT[1] + 0.012)]
    verts, faces = [], []
    n = 40
    for i in range(n + 1):
        t = i / n * (len(pts) - 1)
        k = min(len(pts) - 2, int(t))
        f = t - k
        f = f * f * (3 - 2 * f)
        x, y = (pts[k][q] + (pts[k + 1][q] - pts[k][q]) * f for q in (0, 1))
        for off in (0.0065, -0.0065):
            verts.append((x, y + off, height(x, y + off) + 0.0009))
    for i in range(n):
        a = 2 * i
        faces.append((a + 1, a + 3, a + 2, a))
    mesh("Model road", verts, faces, F.model_road, True)


def _blobs(points, m, name="Model trees"):
    """Tree crowns: small rounded, lumpy heads, merged into one mesh."""
    rnd = Random(7)
    verts, faces = [], []
    seg, rings = 9, 5
    for x, y, z, r, h in points:
        k = len(verts)
        turn, lump = rnd.uniform(0, 6), [rnd.uniform(0.78, 1.2) for _ in range(seg * rings)]
        verts.append((x, y, z + h))
        for i in range(1, rings):
            ph = pi * i / rings
            for a in range(seg):
                t = 2 * pi * a / seg + turn
                q = lump[i * seg + a] * sin(ph) ** 0.8
                verts.append((x + r * q * cos(t), y + r * q * sin(t), z + h * (0.56 + 0.44 * cos(ph)) * (0.94 + 0.06 * lump[a])))
        verts.append((x, y, z + 0.0006))
        ring = lambda i, a: k + 1 + (i - 1) * seg + a % seg
        for a in range(seg):
            faces.append((k, ring(1, a), ring(1, a + 1)))
            for i in range(1, rings - 1):
                faces.append((ring(i, a), ring(i + 1, a), ring(i + 1, a + 1), ring(i, a + 1)))
            faces.append((ring(rings - 1, a + 1), ring(rings - 1, a), len(verts) - 1))
    mesh(name, verts, faces, m, True)


def trees():
    rnd = Random(1825)
    leafy, pines = [], []
    for _ in range(3600):
        x, y = rnd.uniform(-W / 2 + 0.02, W / 2 - 0.02), rnd.uniform(-D / 2 + 0.02, D / 2 - 0.02)
        z = height(x, y)
        if z < WATER + 0.002 or min(height(x + dx, y + dy) for dx, dy in ((0.012, 0), (-0.012, 0), (0, 0.012), (0, -0.012))) < WATER + 0.001:
            continue
        # Room for the names.
        if any(abs(x - lx) < lw and abs(y - ly) < lh for lx, ly, lw, lh in CLEAR):
            continue
        # Keep the fort's ground, its approach and the parade clear.
        fx, fy, _ = FORT
        if hypot((x - fx) / 0.31, (y - fy) / 0.13) < 1.1:
            continue
        dm, _ = _river((x, y), MINNESOTA)
        ds, _ = _river((x, y), MISSISSIPPI)
        near = min(dm, ds)
        # Woods thick on the bottom lands and far banks, thin on the
        # plateau's prairie, none on the bare limestone face.
        if z > PLATEAU * 0.8:
            keep = 0.06
        elif FLOOD + 0.006 < z < PLATEAU * 0.8 and near < 0.12:
            keep = 0.0
        else:
            keep = 0.55 if near < 0.2 else 0.3
        if rnd.random() > keep:
            continue
        if 0.03 < _rise(x, y) < 0.985:
            continue
        r = rnd.uniform(0.0075, 0.0135)
        (pines if rnd.random() < 0.15 else leafy).append((x, y, z, r, r * rnd.uniform(1.3, 1.8)))
        if len(leafy) + len(pines) > 430:
            break
    _blobs(leafy, F.model_tree)
    _blobs(pines, F.model_tree_dark, "Model pines")


def _gable(x, y, z, w, d, h, ridge, m, roof, yaw=0.0):
    """A small building: walls w x d x h and a gable roof along x."""
    with group((x, y, z), rot=(0, 0, yaw)):
        box(0, 0, h / 2, w, d, h, m, 0.0006)
        o = 0.003
        verts = [(-w / 2 - o, -d / 2 - o, h), (w / 2 + o, -d / 2 - o, h), (w / 2 + o, 0, h + ridge), (-w / 2 - o, 0, h + ridge),
                 (-w / 2 - o, d / 2 + o, h), (w / 2 + o, d / 2 + o, h)]
        mesh("Model roof", verts, [(0, 1, 2, 3), (3, 2, 5, 4), (0, 3, 4), (1, 5, 2), (0, 4, 5, 1)], roof)


def _wall(ln, t, h, m, nx=12, nz=3):
    """A curtain wall along x on z = 0, as a mesh with vertices all along
    both faces: the set is lit per vertex, and a plain box's only corners
    are buried in the towers and the ground, which leaves it black."""
    verts, faces = [], []

    def grid(y, flip):
        base = len(verts)
        for k in range(nz + 1):
            for i in range(nx + 1):
                verts.append((-ln / 2 + ln * i / nx, y, h * k / nz))
        for k in range(nz):
            for i in range(nx):
                a = base + k * (nx + 1) + i
                q = (a, a + 1, a + nx + 2, a + nx + 1)
                faces.append(q[::-1] if flip else q)

    grid(-t / 2, False)
    grid(t / 2, True)
    base = len(verts)
    for i in range(nx + 1):
        verts += [(-ln / 2 + ln * i / nx, -t / 2, h), (-ln / 2 + ln * i / nx, t / 2, h)]
    for i in range(nx):
        a = base + 2 * i
        faces.append((a, a + 2, a + 3, a + 1))
    u0, v0, u1, v1 = atlas.uv2("tex_masonry.jpg")
    uvs = [(u0 + (u1 - u0) * _fold((x + ln / 2) / 0.12), v0 + (v1 - v0) * min(1.0, z / 0.03)) for x, _, z in verts]
    mesh("Model wall", verts, faces, m, uv=uvs)


def fort():
    fx, fy, yaw = FORT
    stone, roof = F.model_stone, F.model_roof
    z = PLATEAU
    # The lozenge: the point (half-moon battery) toward the rivers (+X),
    # the round tower at the landward end (-X), a tower on each flank.
    L, Wd = 0.2, 0.075
    corners = {"point": (L, 0.0), "back": (-L, 0.0), "north": (-0.02, Wd), "south": (0.02, -Wd)}
    order = ("back", "north", "point", "south")
    t, hgt = 0.008, 0.026
    with group((fx, fy, z), rot=(0, 0, yaw)):
        # The parade ground, gravel inside the walls.
        # A fine grid, since the set is lit per vertex and the corners
        # are under the towers. (The corners run clockwise seen from
        # above, so each cell is wound the other way to face up.)
        n = 12
        q = [corners[k] if k != "point" else (L - 0.03, 0.0) for k in order]
        verts = []
        for j in range(n + 1):
            for i in range(n + 1):
                u, v = i / n, j / n
                x = (1 - u) * (1 - v) * q[0][0] + u * (1 - v) * q[1][0] + u * v * q[2][0] + (1 - u) * v * q[3][0]
                y = (1 - u) * (1 - v) * q[0][1] + u * (1 - v) * q[1][1] + u * v * q[2][1] + (1 - u) * v * q[3][1]
                verts.append((x, y, 0.0015))
        faces = [((j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1, j * (n + 1) + i) for j in range(n) for i in range(n)]
        mesh("Model parade", verts, faces, F.model_flat)
        # The curtain walls, the pair toward the rivers stopping where they
        # meet the battery's curve.
        bc, br, sweep = L - 0.045, 0.037, 2.29
        mx, my = bc + br * cos(sweep), br * sin(sweep)
        for (x0, y0), (x1, y1) in ((corners["back"], corners["north"]), (corners["north"], (mx, my)), ((mx, -my), corners["south"]), (corners["south"], corners["back"])):
            ln = hypot(x1 - x0, y1 - y0)
            ang = atan2(y1 - y0, x1 - x0)
            with group(((x0 + x1) / 2, (y0 + y1) / 2, 0), rot=(0, 0, ang)):
                _wall(ln, t, hgt, F.masonry)
        # The round tower, the hexagonal and pentagonal towers.
        bx, by = corners["back"]
        # Towers with rings of vertices part way up, lit clear of the roof.
        lathe(bx, by, 0, [(0, 0), (0.018, 0), (0.018, 0.015), (0.018, 0.03), (0.018, 0.044), (0, 0.044)], stone, n=24)
        lathe(bx, by, 0.044, [(0, 0), (0.021, 0), (0.0, 0.016)], roof, n=24)
        for key, n in (("north", 6), ("south", 5)):
            cx, cy = corners[key]
            lathe(cx, cy, 0, [(0, 0), (0.015, 0), (0.015, 0.013), (0.015, 0.026), (0.015, 0.038), (0, 0.038)], stone, n=n)
            lathe(cx, cy, 0.038, [(0, 0), (0.017, 0), (0.0, 0.012)], roof, n=n)
        # The half-moon battery at the point.
        px, py = bc, 0.0
        verts, faces = [], []
        for i in range(21):
            a = -sweep + 2 * sweep * i / 20
            for r in (br - 0.004, br + 0.004):
                for zz in (0.0, hgt):
                    verts.append((px + r * cos(a), py + r * sin(a), zz))
        for i in range(20):
            k = 4 * i
            faces += [(k + 2, k + 6, k + 7, k + 3), (k + 1, k + 3, k + 7, k + 5), (k + 0, k + 1, k + 5, k + 4)]
        mesh("Model battery", verts, faces, stone)
        cyl(px, py, 0.0016, br, 0.003, F.model_flat, n=32)
        # Inside: long barracks along both flanks, the commandant's house
        # in the middle, officers' quarters, the magazine and the guard
        # house by the gate at the landward end.
        for sy in (1, -1):
            _gable(-0.085, sy * 0.026, 0, 0.09, 0.016, 0.014, 0.008, stone, roof, sy * 0.3)
        _gable(0.06, 0.0, 0, 0.05, 0.022, 0.02, 0.01, stone, roof)
        _gable(0.12, 0.022, 0, 0.04, 0.014, 0.014, 0.007, stone, roof, -0.3)
        _gable(0.12, -0.022, 0, 0.04, 0.014, 0.014, 0.007, stone, roof, 0.3)
        _gable(-0.155, -0.012, 0, 0.022, 0.014, 0.012, 0.006, stone, roof, 0.4)
        cyl(0.02, -0.035, 0.007, 0.008, 0.014, stone, n=12)
        # Chimneys on the long roofs.
        for sy in (1, -1):
            for q in (-0.03, 0.0, 0.03):
                box(-0.085 + q * cos(0.3), sy * (0.026 + q * sin(0.3)), 0.0245, 0.0035, 0.0035, 0.009, stone, 0.0004)
        for q in (-0.016, 0.016):
            box(0.06 + q, 0.0, 0.0325, 0.004, 0.004, 0.009, stone, 0.0004)
        # The flagstaff on the parade.
        cyl(-0.02, 0.0, 0.045, 0.0012, 0.09, F.cart_grey, n=6)


# Names on the model: text, x, y, angle, size, and the ground kept clear of
# trees round each that stands on land.
NAMES = (
    ("MINNESOTA RIVER", -0.3, -0.19, 0.03, 0.026),
    ("MISSISSIPPI", 0.452, 0.135, -1.42, 0.021),
    ("BDOTE", 0.575, -0.115, 0.1, 0.028),
    ("PIKE ISLAND", 0.585, 0.0, 0.0, 0.0165),
    ("FORT SNELLING", FORT[0] - 0.02, FORT[1] + 0.145, 0.0, 0.032),
)
CLEAR = ((0.585, 0.0, 0.07, 0.016), (FORT[0] - 0.02, FORT[1] + 0.145, 0.19, 0.026))


def labels():
    """River names and Bdote, set in type on the model, pale on the water
    and dark on the land."""
    for name, x, y, a, size in NAMES:
        wet = height(x, y) < WATER
        text(name, x, y, (WATER if wet else height(x, y)) + 0.0014, size, F.board_field if wet else ebony, "Serif-Bold", rot=(0, 0, a), spacing=1.1)


def build():
    """The whole model on its base, the base 1.36 x 0.58 m, 3 cm thick
    under a felt rim."""
    box(0, 0, 0.015, W + 0.06, D + 0.06, 0.03, oak, 0.004)
    with group((0, 0, 0.03)):
        # A low frame, and the land's own cut edge standing over it.
        for sy in (-1, 1):
            box(0, sy * (D / 2 + 0.012), 0.005, W + 0.05, 0.022, 0.012, oak, 0.003)
        for sx in (-1, 1):
            box(sx * (W / 2 + 0.012), 0, 0.005, 0.022, D, 0.012, oak, 0.003)
        cut_edge()
        road()
        terrain()
        trees()
        fort()
        labels()
