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

from functools import lru_cache
from math import atan2, cos, exp, hypot, log, pi, sin
from random import Random

import atlas
import studio
from props import exhibits
from props import finishes as F
from studio import ball, box, cyl, ebony, group, lathe, mesh, oak, text

# The board (inside its rim) and the rivers' centre lines, each with its
# half width. The Minnesota comes in along the front from the left and runs
# out along the island's near side; the Mississippi comes down from the back
# and turns along its far side; a short reach at the island's tip joins them.
W, D = 1.3, 0.52
MINNESOTA = [(-0.72, -0.168), (-0.5, -0.186), (-0.26, -0.174), (0.0, -0.186), (0.2, -0.17), (0.36, -0.15), (0.5, -0.15), (0.74, -0.185)]
MISSISSIPPI = [(0.375, 0.34), (0.415, 0.2), (0.435, 0.1), (0.452, 0.045), (0.5, 0.022), (0.58, 0.036), (0.74, 0.06)]
MEETING = [(0.448, 0.045), (0.44, -0.05), (0.43, -0.15)]
REACHES = ((MINNESOTA, 0.033), (MISSISSIPPI, 0.03), (MEETING, 0.04))
PIKE = (0.582, -0.062)  # where the island's name goes
PLATEAU, FLOOD, FAR = 0.075, 0.014, 0.034
WATER = 0.008
FORT = (0.075, 0.05, 0.0)  # centre of the walls on the plateau, yaw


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


def _wander(x, y, k=1.0, p=0.0):
    """A slow wave over the ground, about -1 to 1."""
    x, y = x * k, y * k
    return 0.5 * sin(x * 31 + 3.1 * sin(y * 17 + p) + p) + 0.3 * sin(y * 47 - x * 22 + 2 * p) + 0.2 * sin(x * 83 + y * 61 + p)


@lru_cache(None)
def shore(x, y):
    """How far (x, y) stands from the water's edge: over 0 on land."""
    d = 0.0
    k = 0.014
    for line, half in REACHES:
        d += exp(-(_river((x, y), line)[0] - half) / k)
    return -k * log(d) + 0.0032 * _wander(x, y)


def _side(x, y):
    """Which ground a point is on: the fort's bluff, the island, or a far
    bank."""
    sm = _river((x, y), MINNESOTA)[1]
    ss = _river((x, y), MISSISSIPPI)[1]
    if x > 0.45 and sm > 0 and y < 0.03:
        return "island"
    return "bluff" if sm > 0 and ss < 0 else "island" if sm > 0 else "far"


@lru_cache(None)
def _rise(x, y):
    """How far up the limestone face (x, y) is: 0 at its foot and below, 1
    on the plateau, and 0 everywhere the land has no bluff. Its line works
    in and out along small ravines."""
    if _side(x, y) != "bluff":
        return 0.0
    # Straight past the fort, whose walls stand near the edge.
    calm = 0.35 + 0.65 * _smooth(0.24, 0.34, abs(x - FORT[0]))
    s = shore(x, y) + 0.0085 * calm * _wander(x, y, 0.8, 1.3)
    return _smooth(0.03, 0.052, s)


@lru_cache(None)
def height(x, y):
    """The model's ground at (x, y)."""
    s = shore(x, y)
    if s <= 0:
        # Under the water, only so the bank meets its level at the shore.
        return WATER + 0.4 * s
    side = _side(x, y)
    bank = WATER + (FLOOD - WATER) * _smooth(0.0, 0.014, s) + 0.0012 * _smooth(0, 0.02, s) * _wander(x, y, 1.7)
    if side == "bluff":
        up = _rise(x, y)
        wob = 0.004 * sin(x * 31 + y * 17) * up
        # Level ground under the fort, so its walls stand on the grass and
        # not in it (the set is lit per vertex).
        ex = max(abs(x - FORT[0]) - 0.27, abs(y - FORT[1] - 0.03) - 0.15, 0.0)
        return bank + (PLATEAU - FLOOD) * up + wob * _smooth(0.0, 0.04, ex)
    if side == "island":
        return bank + 0.004 * _smooth(0.01, 0.03, s)
    return bank + (FAR - FLOOD) * _smooth(0.02, 0.13, s) + 0.002 * sin(x * 23 - y * 29) * _smooth(0, 0.03, s)


def _fold(t):
    """0..1..0, so a picture runs on without a seam."""
    t %= 2.0
    return t if t <= 1.0 else 2.0 - t


def _ground_uv(name):
    u0, v0, u1, v1 = atlas.uv2(name)
    return lambda a, b: (u0 + (u1 - u0) * (0.01 + 0.98 * a), v0 + (v1 - v0) * (0.01 + 0.98 * b))


def terrain():
    nx, ny = 220, 88
    turf, rock = _ground_uv("tex_tundra.jpg"), _ground_uv("tex_strata.jpg")

    def turf_uv(x, y, z):
        return turf((y + D / 2) / D, (x + W / 2) / W)

    def current(x, y):
        # Still water with a breath of current in it.
        a = 0.011 * sin(x * 210 + 60 * y + 3 * sin(y * 70)) + 0.007 * sin(x * 97 - y * 260)
        return (a, 0.6 * a, 1.0)

    exhibits.cut_sheet(
        "Model ground",
        [-W / 2 + W * i / nx for i in range(nx + 1)],
        [-D / 2 + D * j / ny for j in range(ny + 1)],
        height,
        [
            dict(m=F.model_river, field=lambda x, y: -shore(x, y) - 0.007 - 0.003 * _wander(x, y, 0.7, 4.0), level=WATER, normal=current),
            dict(m=F.model_shallow, field=lambda x, y: -shore(x, y), level=WATER, normal=current),
            # Sand in bars along the water, none where the bank is cut.
            dict(m=F.model_sand, field=lambda x, y: 0.002 + 0.009 * _wander(x, y, 0.45, 2.0) - shore(x, y)),
            dict(m=F.model_turf, field=lambda x, y: 0.05 - _rise(x, y), uv=turf_uv),
            dict(m=F.strata, field=lambda x, y: 0.93 - _rise(x, y), uv=lambda x, y, z: rock(_fold((x - y) / 0.17 + 14), 0.2 + 0.6 * min(1.0, z / PLATEAU))),
            dict(m=F.model_turf, uv=turf_uv),
        ],
    )


def cut_edge():
    """The four sides where the model is sawn off, painted dark."""
    n = 90
    for (xa, ya), (xb, yb) in (((-W / 2, -D / 2), (W / 2, -D / 2)), ((W / 2, -D / 2), (W / 2, D / 2)), ((W / 2, D / 2), (-W / 2, D / 2)), ((-W / 2, D / 2), (-W / 2, -D / 2))):
        verts, faces = [], []
        for i in range(n + 1):
            t = i / n
            x, y = xa + (xb - xa) * t, ya + (yb - ya) * t
            top = WATER if shore(x, y) <= 0 else height(x, y)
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


def trees():
    rnd = Random(1825)
    leafy, pines = [], []
    for _ in range(3600):
        # The crowns stay inside the model's cut edge and off the water.
        x, y = rnd.uniform(-W / 2 + 0.024, W / 2 - 0.024), rnd.uniform(-D / 2 + 0.024, D / 2 - 0.024)
        z = height(x, y)
        if shore(x, y) < 0.016:
            continue
        # Room for the names.
        if any(abs(x - lx) < lw and abs(y - ly) < lh for lx, ly, lw, lh in CLEAR):
            continue
        # Keep the fort's ground, its approach and the parade clear.
        fx, fy, _ = FORT
        if hypot((x - fx) / 0.31, (y - fy) / 0.13) < 1.1:
            continue
        near = shore(x, y) + 0.03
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
        if len(leafy) + len(pines) > 340:
            break
    cast = exhibits.Casting("Model trees")
    # Their foliage is the turf's photograph again, close up.
    for m in (F.foam_leaf, F.foam_dark):
        cast.wraps[m.name] = (*atlas.uv2("tex_tundra.jpg"), 0.085)
    for conifer, group_ in ((False, leafy), (True, pines)):
        for x, y, z, r, h in group_:
            exhibits.model_tree(cast, x, y, z, h * (1.5 if conifer else 1.25), r * (0.75 if conifer else 1.0), rnd, *((F.model_tree, F.model_tree_dark) if conifer else (F.foam_leaf, F.foam_dark)), F.tie_wood, 40, conifer)
    cast.emit()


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
    # The coping takes the courses lengthwise, a strip of them its own width.
    uvs = [(u0 + (u1 - u0) * _fold((x + ln / 2) / 0.12), v0 + (v1 - v0) * (min(1.0, z / 0.03) if k < base else 0.5 + 0.22 * (y > 0))) for k, (x, y, z) in enumerate(verts)]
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
        _tower(*corners["back"], 0.018, 0.044, 0.021, 0.016, 40)
        _tower(*corners["north"], 0.0155, 0.038, 0.0175, 0.012, 6)
        _tower(*corners["south"], 0.0155, 0.038, 0.0175, 0.012, 5)
        # The half-moon battery at the point: a curved wall with its own
        # coping, open at the back.
        px, py = bc, 0.0
        n, rows = 44, 3
        u0, v0, u1, v1 = atlas.uv2("tex_masonry.jpg")
        for r, out in ((br + 0.004, 1), (br - 0.004, -1)):
            verts, normals, uvs, faces = [], [], [], []
            for i in range(n + 1):
                a = -sweep + 2 * sweep * i / n
                for k in range(rows + 1):
                    verts.append((px + r * cos(a), py + r * sin(a), hgt * k / rows))
                    normals.append((out * cos(a), out * sin(a), 0.0))
                    uvs.append((u0 + (u1 - u0) * _fold(r * a / 0.12 + 5), v0 + (v1 - v0) * min(1.0, hgt * k / rows / 0.03)))
            for i in range(n):
                for k in range(rows):
                    q = i * (rows + 1) + k
                    f = (q, q + rows + 1, q + rows + 2, q + 1)
                    faces.append(f if out > 0 else f[::-1])
            exhibits.shaded("Model battery", verts, normals, faces, F.masonry, uvs)
        verts, uvs = [], []
        for i in range(n + 1):
            a = -sweep + 2 * sweep * i / n
            for k, r in enumerate((br + 0.0045, br - 0.0045)):
                verts.append((px + r * cos(a), py + r * sin(a), hgt + 0.0002))
                uvs.append((u0 + (u1 - u0) * _fold(br * a / 0.12 + 5), v0 + (v1 - v0) * (0.5 + 0.22 * k)))
        mesh("Model battery", verts, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], F.masonry, uv=uvs)
        cyl(px, py, 0.0002, br, 0.003, F.model_flat, n=32)
        # A stone pier closes each joint between curtain wall and battery.
        for sy in (-1, 1):
            exhibits.lathe(mx, sy * my, 0, [(0.0064, 0), (0.0064, hgt * 0.35), (0.0064, hgt * 0.7), (0.0064, hgt + 0.0012), (0, hgt + 0.0012)], F.model_stone, n=24)
        # Inside: long barracks along both flanks, the commandant's house
        # in the middle, officers' quarters, the magazine and the guard
        # house by the gate at the landward end.
        # Each stands along its own curtain wall, a lane's width in from it.
        barracks = ((-0.0803, 0.0271, 0.395), (-0.0568, -0.0266, -0.329))
        for x, y, yaw in barracks:
            _gable(x, y, 0, 0.074, 0.015, 0.014, 0.008, stone, roof, yaw)
        _gable(0.045, 0.0, 0, 0.044, 0.02, 0.02, 0.01, stone, roof)
        _gable(0.0948, 0.0207, 0, 0.036, 0.013, 0.014, 0.007, stone, roof, -0.304)
        _gable(0.0931, -0.0248, 0, 0.036, 0.013, 0.014, 0.007, stone, roof, 0.403)
        _gable(-0.151, 0.002, 0, 0.02, 0.013, 0.012, 0.006, stone, roof)
        # The well, under a little cone of a roof.
        cyl(0.012, -0.03, 0.003, 0.0045, 0.006, stone, n=16)
        exhibits.lathe(0.012, -0.03, 0.0095, [(0.0068, 0), (0.0066, 0.0006), (0, 0.0045)], roof, n=16)
        for sx in (-1, 1):
            cyl(0.012 + sx * 0.0042, -0.03, 0.0055, 0.0005, 0.009, F.tie_wood, n=6)
        # Chimneys on the long roofs.
        def chimney(x, y, ridge, yaw=0.0):
            with group((x, y, ridge), rot=(0, 0, yaw)):
                box(0, 0, 0.001, 0.0036, 0.0028, 0.007, F.model_chimney, 0.0003)
                box(0, 0, 0.0046, 0.0046, 0.0038, 0.0012, F.model_chimney, 0.0003)

        for x, y, yaw in barracks:
            for q in (-0.025, 0.0, 0.025):
                chimney(x + q * cos(yaw), y + q * sin(yaw), 0.022, yaw)
        for q in (-0.013, 0.013):
            chimney(0.045 + q, 0.0, 0.03)
        # The flagstaff on the parade.
        cyl(-0.02, 0.0, 0.05, 0.0009, 0.1, F.enamel_white, n=8)
        ball(-0.02, 0.0, 0.1005, 0.0017, 0.0017, 0.0017, F.model_gilt)
        _flag(-0.02, 0.0, 0.0985)


def _tower(x, y, r, h, eaves, peak, n):
    """A stone tower with n sides (many for a round one) and a pointed
    roof, with rings of vertices part way up, lit clear of the roof."""
    u0, v0, u1, v1 = atlas.uv2("tex_masonry.jpg")
    round_ = n > 12
    verts, normals, uvs, faces = [], [], [], []
    roof, slope, tiles = [], [], []
    rows = 5
    for i in range(n):
        a, b = 2 * pi * i / n, 2 * pi * (i + 1) / n
        mid = (a + b) / 2
        k = len(verts)
        for t, na in ((a, a if round_ else mid), (b, b if round_ else mid)):
            for q in range(rows + 1):
                verts.append((x + r * cos(t), y + r * sin(t), h * q / rows))
                normals.append((cos(na), sin(na), 0.0))
                uvs.append((u0 + (u1 - u0) * _fold(r * t / 0.12), v0 + (v1 - v0) * _fold(h * q / rows / 0.03)))
        for q in range(rows):
            faces.append((k + q, k + rows + 1 + q, k + rows + 2 + q, k + q + 1))
        k = len(roof)
        for t, na in ((a, a if round_ else mid), (b, b if round_ else mid)):
            for q in range(4):
                f = 1 - q / 3
                roof.append((x + eaves * f * cos(t), y + eaves * f * sin(t), h + peak * (1 - f)))
                slope.append((cos(na) * peak, sin(na) * peak, eaves))
        for q in range(3):
            tiles.append((k + q, k + 4 + q, k + 5 + q, k + q + 1) if q < 2 else (k + q, k + 4 + q, k + 5 + q))
    exhibits.shaded("Model tower", verts, normals, faces, F.masonry, uvs)
    exhibits.shaded("Model roof", roof, [tuple(c / hypot(*s) for c in s) for s in slope], tiles, F.model_roof)
    # The eaves' underside.
    ring = [(x + eaves * cos(2 * pi * i / n), y + eaves * sin(2 * pi * i / n), h - 0.0002) for i in range(n)]
    mesh("Model roof", ring, [tuple(range(n))[::-1]], F.model_roof)


def _flag(x, y, top, w=0.021, h=0.0125):
    """The fort's flag, flying out along x from its staff: thirteen
    stripes and a blue field, in a light wind."""
    n = 14

    def at(u, v, off=0.0):
        return (x + 0.0009 + w * u, y + 0.0016 * sin(7 * u + 0.6) * u + off, top - h * v - 0.0016 * u)

    for k in range(13):
        m = F.flag_faded_red if k % 2 == 0 else F.flag_faded_white
        start = 0.4 if k < 7 else 0.0
        for off, flip in ((0.0, False), (0.0003, True)):
            rows = [[at(start + (1 - start) * i / n, v / 13, off) for i in range(n + 1)] for v in (k, k + 1)]
            exhibits.grid(rows[::-1] if flip else rows, m)
    for off, flip in ((-0.0001, False), (0.0004, True)):
        rows = [[at(0.4 * i / 6, 7 * v / 13 / 3, off) for i in range(7)] for v in range(4)]
        exhibits.grid(rows[::-1] if flip else rows, F.flag_faded_blue)


# Names on the model: text, x, y, angle, size. The two on land are set on
# small ivory plates, with the ground kept clear of trees round them.
NAMES = (
    ("MINNESOTA RIVER", -0.3, -0.177, 0.0, 0.026),
    ("MISSISSIPPI", 0.424, 0.165, -1.35, 0.019),
    ("BDOTE", 0.468, -0.128, -0.04, 0.022),
    ("PIKE ISLAND", *PIKE, -0.05, 0.0125),
    ("FORT SNELLING", FORT[0] - 0.16, FORT[1] + 0.14, 0.0, 0.024),
)
CLEAR = ((PIKE[0], PIKE[1] - 0.03, 0.066, 0.044), (FORT[0] - 0.16, FORT[1] + 0.12, 0.13, 0.045))


def labels():
    """River names and Bdote, set in type on the model: pale on the water,
    and on plates standing just clear of the grass."""
    for name, x, y, a, size in NAMES:
        if shore(x, y) < 0:
            text(name, x, y, WATER + 0.0016, size, F.board_field, "Serif-Bold", rot=(0, 0, a), spacing=1.1)
            continue
        w, d = exhibits.width(name, size, "Serif-Bold") * 1.08 + size * 1.1, size * 1.45
        top = max(height(x + sx * w / 2, y + sy * d / 2) for sx in (-1, 0, 1) for sy in (-1, 0, 1)) + 0.0012
        with group((x, y, 0), rot=(0, 0, a)):
            box(0, 0, top - 0.004, w, d, 0.008, F.board_field, 0.0008)
        text(name, x, y, top + 0.0004, size, ebony, "Serif-Bold", rot=(0, 0, a), spacing=1.05)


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
