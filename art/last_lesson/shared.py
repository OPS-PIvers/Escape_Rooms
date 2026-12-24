"""Materials and atlas regions shared by the classroom and the nook.

Material names choose the game shader's close-up detail family
(see art/CATALOG.md): "plaster" and "slate" get masonry grit, "felt" and
"velvet" get pile, "Bookcloth" and "wool" keep their speckle."""

from math import cos, pi, sin
from random import Random

from layout import UV
import studio
from studio import box, material, timber

# The kit's woods all multiply one walnut swatch (in linear colour), so pale
# woods need large green and blue factors to lose the walnut's red.
maple = timber("Maple", (3.0, 5.2, 6.0), 0.55, 0.1)
# Seventy years of boots: the floor is duller than the desks.
floor_maple = timber("Floor maple", (2.7, 4.5, 5.0), 0.7, 0.04)
beadboard = timber("Varnished beadboard", (2.1, 3.3, 3.2), 0.48, 0.16)
# Golden quarter-sawn oak for the school's millwork and desks, warmer and
# yellower than the kit's walnut-based oak.
oak = timber("Golden oak", (2.5, 4.0, 4.2), 0.42, 0.2)
# Rough sawn pine for the ladders, the attic and Mr Olsen's bench.
pine = timber("Ladder pine", (2.6, 4.2, 4.0), 0.6, 0.1)
rafter = timber("Attic rafters", (1.95, 3.1, 3.3), 0.9, 0.0)
# Every box in these materials gets veneer UVs like the kit's woods.
studio.woods.update({maple, floor_maple, beadboard, oak, pine, rafter})
plaster = material("Schoolroom plaster", "a7ad8f", 0.86, speckle=4, micro=45)
cream = material("Cream plaster", "d9cdb0", 0.84, speckle=4, micro=45)
slate = material("Chalk slate", "46534c", 0.82, speckle=6, micro=160)
chalk = material("Chalk", "ece8dc", 0.92)
felt = material("Eraser felt", "4b4038", 0.95, speckle=40)
radiator_paint = material("Silver radiator enamel", "9c9a93", 0.42, 0.62, speckle=20, micro=120)


def map_uv():
    return UV["map"]


# Common red brick, a few shades, and grey lime mortar.
bricks = [material("Brick" + str(i), v, 0.86, speckle=20, micro=90) for i, v in enumerate(["6e3f30", "7b4a38", "5f372c", "86513c", "6a4134", "744234"])]
mortar = material("Lime mortar plaster", "a89f8d", 0.95, speckle=8, micro=60)
COURSE = 0.116
CORNER = 0.031  # how far the bricks of the next face stand out
HEADER = 0.133  # the end of a brick, seen round the corner


def courses(w, z0, z1):
    """Running-bond bricks for a face w wide from z0 to z1: yields
    (course, x0, x1, z) in the face's own frame, x from -w/2."""
    j = 0
    while z0 + (j + 1) * COURSE <= z1 + 0.02:
        left, edge = -w / 2, -w / 2
        while edge < w / 2 - 0.015:
            length = min(w / 2 - edge, 0.279 if edge > left or j % 2 == 0 else 0.133)
            yield j, edge, edge + length, z0 + j * COURSE + 0.058
            edge += length
        j += 1


def straight(o, stretch=0.36, start=0.662):
    """Draw a timber's figure out along its length, so it reads as a sawn
    beam's straight grain and not as a sheet of veneer. Every side is cut
    from the clean middle of the maple scan: its ends carry a scratched
    house and an ink blot, which would come out a foot tall."""
    o.data = o.data.copy()
    layer = o.data.uv_layers.active.data
    sides = {}
    for face in o.data.polygons:
        sides.setdefault(tuple(round(c) for c in face.normal), []).extend(face.loop_indices)
    for loops in sides.values():
        first = min(layer[i].uv[0] for i in loops)
        for i in loops:
            layer[i].uv[0] = start + (layer[i].uv[0] - first) * stretch
    return o


def crusted(x, y, z, w, d, h, m, seed):
    """Old mortar left on the hidden sides of a brick that comes out: thin
    torn patches over its bed, its ends and its back, none on its face."""
    rng = Random(seed)
    sides = (  # centre, the two directions across it, and which way it faces
        ((0, 0, h / 2), (w / 2, 0, 0), (0, d / 2, 0), (0, 0, 1), 5), ((0, 0, -h / 2), (-w / 2, 0, 0), (0, d / 2, 0), (0, 0, -1), 3),
        ((w / 2, 0, 0), (0, d / 2, 0), (0, 0, h / 2), (1, 0, 0), 2), ((-w / 2, 0, 0), (0, -d / 2, 0), (0, 0, h / 2), (-1, 0, 0), 2),
        ((0, d / 2, 0), (-w / 2, 0, 0), (0, 0, h / 2), (0, 1, 0), 4),
    )
    for c, u, v, out, count in sides:
        lu, lv = sum(map(abs, u)), sum(map(abs, v))
        for _ in range(count):
            reach = rng.uniform(0.35, 0.8) * min(lu, lv)
            cu, cv = (rng.uniform(-1, 1) * max(0, 1 - reach * 1.25 / size) for size in (lu, lv))
            wide = rng.uniform(1, 1.7) if lu > 1.6 * lv else 1
            turns, rim = rng.uniform(0, 6), [rng.uniform(0.62, 1.12) for _ in range(18)]
            verts = [tuple(p + c[i] + u[i] * cu + v[i] * cv + out[i] * 0.0017 for i, p in enumerate((x, y, z)))]
            for ring, lift in ((0.8, 0.0015), (1.0, 0.0001)):
                for k in range(18):
                    t = 2 * pi * k / 18
                    q = reach * ring * (rim[k] + rim[k - 1]) / 2 * (0.9 + 0.1 * sin(3 * t + turns))
                    a, b = cu + q * wide * cos(t) / lu, cv + q * sin(t) / lv
                    a, b = max(-0.97, min(0.97, a)), max(-0.97, min(0.97, b))
                    verts.append(tuple(p + c[i] + u[i] * a + v[i] * b + out[i] * lift for i, p in enumerate((x, y, z))))
            faces = [(0, 1 + k, 1 + (k + 1) % 18) for k in range(18)]
            faces += [(1 + k, 19 + k, 19 + (k + 1) % 18, 1 + (k + 1) % 18) for k in range(18)]
            studio.mesh(m.name, verts, faces, m, True)


def brickwork(w, z0, z1, loose=None, colour=0, left=0.0, right=0.0, joint=None, headers=False):
    """A brick face at y = 0 facing -Y. `loose(j, a, b)` may return an
    item name for a brick the game moves; everything else stays put. Where
    two faces meet at a corner, give one `right` and the other `left`: their
    end bricks lap over it in turn, course by course. With `headers` a lapping
    brick shows its whole end on the other face, which stops short for it.

    Every bed and head joint is its own strip of mortar, struck about 5 mm
    behind the bricks. (One slab behind them all would be lit through its
    hidden parts and bake black.) Loose bricks have none: it was raked out."""
    joint = joint or mortar
    face = CORNER - (0.0032 if headers else 0.0055)
    for j, a, b, z in courses(w, z0, z1):
        h = abs(hash((j, round(a, 3), colour))) % len(bricks)
        name = loose(j, a, b) if loose else None
        jitter = (((j * 7 + int(a * 100)) % 5) - 2) * (0.0007 if headers else 0.0015)
        if name:
            # A whole brick, so it has a body when it comes out.
            with studio.item(name):
                box((a + b) / 2, 0.0155 + jitter, z, b - a - 0.008, 0.095, 0.106, bricks[h], 0.004)
                crusted((a + b) / 2, 0.0155 + jitter, z, b - a - 0.008, 0.095, 0.106, joint, 31 + j)
            continue
        last = b > w / 2 - 0.001
        bed = [a, b + face if last and right else b]
        if headers:
            # Room for the end of the other face's brick, and its joint.
            stop = w / 2 - HEADER + CORNER
            if right and j % 2:
                if a > stop - 0.03:
                    continue
                if b > stop - 0.03:
                    b, last, bed[1] = stop, False, w / 2 + face
            if left and j % 2 == 0:
                if b < 0.03 - stop:
                    continue
                if a < 0.03 - stop:
                    a, bed[0] = -stop, -w / 2
                    box(a, -face / 2, z, 0.0075, face, 0.106, joint, 0)
        # A brick that turns the corner runs right out to it, flush, or its
        # end leaves a notch down the arris.
        ends = [0.004, 0.004]
        if not last:
            box(b, -face / 2, z, 0.0075, face, 0.106, joint, 0)
        if z + 0.063 < z1:
            box(sum(bed) / 2, -face / 2, z + 0.058, bed[1] - bed[0], face, 0.0095, joint, 0)
        if last and j % 2 == 0:
            b += right
            if right:
                ends[1], jitter = 0.0, 0.0
        elif a < 0.001 - w / 2 and j % 2:
            a -= left
            if left:
                ends[0], jitter = 0.0, 0.0
        turns = headers and 0.0 in ends
        a, b = a + ends[0], b - ends[1]
        if turns:
            box((a + b) / 2, HEADER / 2 - 0.032, z, b - a, HEADER, 0.106, bricks[h], 0.004)
        else:
            box((a + b) / 2, -0.012 + jitter, z, b - a, 0.04, 0.106, bricks[h], 0.004)
