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

import studio
from props import finishes as F
from studio import box, cyl, ebony, group, lathe, mesh, oak, text

# The board (inside its rim) and the two rivers' centre lines. The
# Minnesota comes in along the front from the left; the Mississippi down
# from the back; they meet off the bluff's point and leave to the right.
W, D = 1.3, 0.52
MINNESOTA = [(-0.7, -0.17), (-0.35, -0.19), (0.0, -0.17), (0.3, -0.15), (0.46, -0.13), (0.7, -0.1)]
MISSISSIPPI = [(0.36, 0.3), (0.39, 0.16), (0.42, 0.02), (0.46, -0.1)]
PIKE = (0.56, -0.02, 0.07, 0.04)  # island centre and half axes
PLATEAU, FLOOD, FAR = 0.075, 0.014, 0.034
WATER = 0.008
FORT = (0.15, 0.05, 0.0)  # centre of the walls on the plateau, yaw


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
        ex = max(abs(x - FORT[0]) - 0.27, abs(y - FORT[1]) - 0.12, 0.0)
        wob *= _smooth(0.0, 0.04, ex)
        return foot + (PLATEAU - FLOOD) * rise + wob
    rise = _smooth(hw + 0.05, hw + 0.16, near)
    return FLOOD * bank + (FAR - FLOOD) * rise + 0.002 * sin(x * 23 - y * 29)


def terrain():
    nx, ny = 220, 88
    xs = [-W / 2 + W * i / nx for i in range(nx + 1)]
    ys = [-D / 2 + D * j / ny for j in range(ny + 1)]
    z = [[height(x, y) for x in xs] for y in ys]
    # Each cell as two triangles, each coloured by its own slope and
    # height, so the bluff's edges step half as coarsely.
    groups = {F.model_grass: [], F.model_bluff: [], F.model_flat: []}
    cell = W / nx
    for j in range(ny):
        for i in range(nx):
            for tri in (((i, j), (i + 1, j), (i + 1, j + 1)), ((i, j), (i + 1, j + 1), (i, j + 1))):
                zs = [z[b][a] for a, b in tri]
                if max(zs) < WATER - 0.001:
                    continue
                slope = (max(zs) - min(zs)) / cell
                top = sum(zs) / 3
                if slope > 0.9:
                    m = F.model_bluff
                elif top > PLATEAU * 0.8:
                    m = F.model_grass
                else:
                    m = F.model_flat
                groups[m].append(tri)
    for m, tris in groups.items():
        index, verts, faces = {}, [], []
        for tri in tris:
            face = []
            for key in tri:
                if key not in index:
                    index[key] = len(verts)
                    verts.append((xs[key[0]], ys[key[1]], z[key[1]][key[0]]))
                face.append(index[key])
            faces.append(tuple(face))
        if faces:
            mesh("Model ground", verts, faces, m, True)
    # The rivers: one sheet of glaze under the ground, showing in the beds.
    box(0, 0, WATER - 0.001, W, D, 0.002, F.model_river, 0)


def _blobs(points, m, name="Model trees"):
    """Trees as low-poly blobs (an eight-sided double cone each), merged
    into one mesh."""
    verts, faces = [], []
    for x, y, z, r, h in points:
        k = len(verts)
        verts.append((x, y, z + h))
        for a in range(8):
            t = 2 * pi * a / 8
            verts.append((x + r * cos(t), y + r * sin(t), z + h * 0.42))
        verts.append((x, y, z))
        for a in range(8):
            b = (a + 1) % 8
            faces.append((k, k + 1 + a, k + 1 + b))
            faces.append((k + 9, k + 1 + b, k + 1 + a))
    mesh(name, verts, faces, m, True)


def trees():
    rnd = Random(1825)
    leafy, pines = [], []
    for _ in range(900):
        x, y = rnd.uniform(-W / 2 + 0.02, W / 2 - 0.02), rnd.uniform(-D / 2 + 0.02, D / 2 - 0.02)
        z = height(x, y)
        if z < WATER + 0.002:
            continue
        # Keep the fort's ground, its approach and the parade clear.
        fx, fy, _ = FORT
        if hypot((x - fx) / 0.3, (y - fy) / 0.13) < 1.15:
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
        r = rnd.uniform(0.008, 0.014)
        (pines if rnd.random() < 0.15 else leafy).append((x, y, z, r, r * rnd.uniform(1.4, 2.0)))
        if len(leafy) + len(pines) > 260:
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
    mesh("Model wall", verts, faces, m)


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
        q = [corners[k] for k in order]
        verts = []
        for j in range(n + 1):
            for i in range(n + 1):
                u, v = i / n, j / n
                x = (1 - u) * (1 - v) * q[0][0] + u * (1 - v) * q[1][0] + u * v * q[2][0] + (1 - u) * v * q[3][0]
                y = (1 - u) * (1 - v) * q[0][1] + u * (1 - v) * q[1][1] + u * v * q[2][1] + (1 - u) * v * q[3][1]
                verts.append((x, y, 0.0015))
        faces = [((j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1, j * (n + 1) + i) for j in range(n) for i in range(n)]
        mesh("Model parade", verts, faces, F.model_flat)
        for a, b in zip(order, order[1:] + order[:1]):
            (x0, y0), (x1, y1) = corners[a], corners[b]
            ln = hypot(x1 - x0, y1 - y0)
            ang = atan2(y1 - y0, x1 - x0)
            with group(((x0 + x1) / 2, (y0 + y1) / 2, 0), rot=(0, 0, ang)):
                _wall(ln, t, hgt, stone)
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
        px, py = corners["point"]
        verts, faces = [], []
        for i in range(13):
            a = -pi / 2 + pi * i / 12
            for r in (0.034, 0.04):
                for zz in (0.0, hgt):
                    verts.append((px + r * cos(a), py + r * sin(a), zz))
        for i in range(12):
            k = 4 * i
            faces += [(k + 2, k + 6, k + 7, k + 3), (k + 1, k + 3, k + 7, k + 5), (k + 0, k + 1, k + 5, k + 4)]
        mesh("Model battery", verts, faces, stone)
        cyl(px + 0.016, py, 0.0016, 0.034, 0.003, F.model_flat, n=24)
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
        # The flagstaff on the parade.
        cyl(-0.02, 0.0, 0.045, 0.0012, 0.09, F.cart_grey, n=6)


def labels():
    """River names and Bdote, set in small type on the model."""
    ink = ebony
    for name, x, y, a in (("MINNESOTA RIVER", -0.3, -0.19, 0.03), ("MISSISSIPPI RIVER", 0.4, 0.18, -1.37), ("BDOTE", 0.6, -0.14, 0.0), ("PIKE ISLAND", 0.56, -0.02, 0.0)):
        text(name, x, y, WATER + 0.0012 if name != "PIKE ISLAND" else FLOOD + 0.007, 0.014, ink, "Serif-Bold", rot=(0, 0, a), spacing=1.2)
    text("FORT SNELLING", FORT[0] - 0.02, FORT[1] + 0.12, PLATEAU + 0.0055, 0.016, ink, "Serif-Bold", rot=(0, 0, 0), spacing=1.2)


def build():
    """The whole model on its base, the base 1.36 x 0.58 m, 3 cm thick
    under a felt rim."""
    box(0, 0, 0.015, W + 0.06, D + 0.06, 0.03, oak, 0.004)
    with group((0, 0, 0.03)):
        for sy in (-1, 1):
            box(0, sy * (D / 2 + 0.012), 0.04, W + 0.05, 0.024, 0.08, oak, 0.003)
        for sx in (-1, 1):
            box(sx * (W / 2 + 0.012), 0, 0.04, 0.024, D, 0.08, oak, 0.003)
        terrain()
        trees()
        fort()
        labels()
