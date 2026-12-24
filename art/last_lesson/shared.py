"""Materials and atlas regions shared by the classroom and the nook.

Material names choose the game shader's close-up detail family
(see art/CATALOG.md): "plaster" and "slate" get masonry grit, "felt" and
"velvet" get pile, "Bookcloth" and "wool" keep their speckle."""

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
mortar = material("Lime mortar plaster", "8d8576", 0.95, speckle=8, micro=60)
COURSE = 0.116
CORNER = 0.031  # how far the bricks of the next face stand out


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


def brickwork(w, z0, z1, loose=None, colour=0, left=0.0, right=0.0, joint=None):
    """A brick face at y = 0 facing -Y. `loose(j, a, b)` may return an
    item name for a brick the game moves; everything else stays put. Where
    two faces meet at a corner, give one `right` and the other `left`: their
    end bricks lap over it in turn, course by course.

    Every bed and head joint is its own strip of mortar, struck about 5 mm
    behind the bricks. (One slab behind them all would be lit through its
    hidden parts and bake black.) Loose bricks have none: it was raked out."""
    joint = joint or mortar
    face = CORNER - 0.0055
    for j, a, b, z in courses(w, z0, z1):
        h = abs(hash((j, round(a, 3), colour))) % len(bricks)
        name = loose(j, a, b) if loose else None
        jitter = (((j * 7 + int(a * 100)) % 5) - 2) * 0.0015
        if name:
            # A whole brick, so it has a body when it comes out.
            with studio.item(name):
                box((a + b) / 2, 0.0155 + jitter, z, b - a - 0.008, 0.095, 0.106, bricks[h], 0.004)
            continue
        last = b > w / 2 - 0.001
        # A brick that turns the corner runs right out to it, flush, or its
        # end leaves a notch down the arris.
        ends = [0.004, 0.004]
        if not last:
            box(b, -face / 2, z, 0.0075, face, 0.106, joint, 0)
        end = b + face if last and right else b
        if z + 0.063 < z1:
            box((a + end) / 2, -face / 2, z + 0.058, end - a, face, 0.0095, joint, 0)
        if last and j % 2 == 0:
            b += right
            if right:
                ends[1], jitter = 0.0, 0.0
        elif a < 0.001 - w / 2 and j % 2:
            a -= left
            if left:
                ends[0], jitter = 0.0, 0.0
        a, b = a + ends[0], b - ends[1]
        box((a + b) / 2, -0.012 + jitter, z, b - a, 0.04, 0.106, bricks[h], 0.004)
