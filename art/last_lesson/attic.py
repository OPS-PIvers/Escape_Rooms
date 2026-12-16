"""The attic over the classroom: a pitched roof on bare rafters, a plank
walkway down the middle, the chimney climbing the north-west corner.

Floor at 3.86. The rafters' undersides fall from 2.0 m of headroom at the
ridge (y = 0) to 0.25 m at the eaves (y = +-3.6). The time capsule is
walled up behind loose bricks in the chimney's south face, where only a
crawl reaches. assets/js/lesson/walk.js keeps the same numbers.
"""

from math import atan2, cos, pi, sin, tau

from classroom import CHIMNEY, HALF_X, HALF_Y, HATCH, HEIGHT, desk_frame, desk_lid
from shared import brickwork, cream, mortar, oak, pine, rafter
import studio
from studio import (
    timber,
    aged,
    ball,
    bar,
    black,
    brass,
    box,
    cyl,
    dark,
    gold,
    group,
    item,
    iron,
    lathe,
    light,
    linen,
    material,
    paper,
    ring,
    text,
    tube,
    up_close,
    wood,
)

FLOOR = 3.86
EAVE = 4.11  # rafter underside at y = +-HALF_Y
RIDGE = 5.86  # rafter underside at y = 0
DEPTH = 0.167  # rafter depth, measured vertically
PITCH = atan2(RIDGE - EAVE, HALF_Y)
WALK = 0.45  # walkway half-width
GABLE = HALF_X + 0.06

lath = timber("Sawn lath", (2.4, 3.7, 3.9), 0.9, 0.0)
studio.woods.add(lath)
boards = material("Roof boards", "4e3d2b", 0.9, speckle=40, micro=120)
moon = material("Moonlit louvre", "8ea6cf", 0.6, emit=("8ea6cf", 0.6))
rope = material("Hemp rope", "a48a5c", 0.9, speckle=60)
star_card = material("Gilt card", "b08a3c", 0.5, 0.5, speckle=40)
ticking = material("Dress form ticking", "c9bfa6", 0.85, speckle=50)
leather = material("Trunk leather", "4a2c1a", 0.6, speckle=40)


def roof_z(y):
    """Underside of the rafters above y."""
    return RIDGE - (RIDGE - EAVE) * min(abs(y), HALF_Y) / HALF_Y


def floor():
    # Joists between the classroom ceiling and the attic floor, lath between.
    hx0, hx1, hy0, hy1 = HATCH
    # The lath stops at the same trimmed opening as the ceiling below.
    for a, b, c, d in ((-HALF_X, hx0, -HALF_Y, HALF_Y), (hx1, HALF_X, -HALF_Y, HALF_Y),
                       (hx0, hx1, -HALF_Y, hy0), (hx0, hx1, hy1, HALF_Y)):
        # Rough sawn lath boards between the joists (a grained surface, not
        # one box per strip, to keep the offline file small).
        box((a + b) / 2, (c + d) / 2, 3.67, b - a, d - c, 0.02, lath, 0.0)
    x = -HALF_X + 0.2
    while x < HALF_X:
        if hx0 - 0.04 < x < hx1 + 0.04:
            for a, b in ((-HALF_Y, hy0 - 0.06), (hy1 + 0.06, HALF_Y)):
                box(x, (a + b) / 2, 3.76, 0.05, b - a, 0.18, rafter, 0.004)
        else:
            box(x, 0, 3.76, 0.05, 2 * HALF_Y, 0.18, rafter, 0.004)
        x += 0.4
    # Trimmers round the hatch opening.
    for s in (-1, 1):
        box((hx0 + hx1) / 2, (hy0 + hy1) / 2 + s * ((hy1 - hy0) / 2 + 0.03), 3.76, hx1 - hx0 + 0.12, 0.05, 0.18, rafter, 0.004)
        box((hx0 + hx1) / 2 + s * ((hx1 - hx0) / 2 + 0.03), (hy0 + hy1) / 2, 3.76, 0.05, hy1 - hy0, 0.18, rafter, 0.004)
    # The walkway: planks laid across the joists down the middle,
    # and a landing round the hatch.
    k = 0
    y = -WALK
    while y < WALK - 0.01:
        w = min(0.18, WALK - y)
        box(0, y + w / 2, FLOOR - 0.01, 2 * HALF_X - 0.1, w - 0.006, 0.02, pine, 0.002)
        y += w
        k += 1
    for a, b, c, d in ((hx0 - 0.35, hx0, hy0 - 0.3, -WALK), (hx1, hx1 + 0.3, hy0 - 0.3, -WALK), (hx0, hx1, hy0 - 0.3, hy0)):
        box((a + b) / 2, (c + d) / 2, FLOOR - 0.01, b - a - 0.006, d - c - 0.006, 0.02, pine, 0.002)
    # Two loose planks somebody laid towards the chimney.
    cx = (CHIMNEY[0] + CHIMNEY[1]) / 2
    for s, tw in ((-0.12, 0.02), (0.12, -0.015)):
        with group((cx + s, (WALK + CHIMNEY[2]) / 2, FLOOR - 0.005), rot=(0, 0, tw)):
            box(0, 0, 0, 0.2, CHIMNEY[2] - WALK - 0.02, 0.022, pine, 0.003)


def roof():
    run = (HALF_Y ** 2 + (RIDGE - EAVE) ** 2) ** 0.5
    for side in (-1, 1):
        # A slope is a rotation about x; side +1 falls to the north.
        rot = (-side * PITCH, 0, 0)
        nz, ny = cos(PITCH), side * sin(PITCH)
        mid_y = side * HALF_Y / 2
        mid_z = (RIDGE + EAVE) / 2
        # Roof boards over the rafters.
        box(0, mid_y + ny * (DEPTH * nz + 0.012), mid_z + nz * (DEPTH * nz + 0.012), 2 * GABLE, run + 0.2, 0.024, boards, 0.002, rot)
        # Rafters every 0.6 m.
        x = -HALF_X + 0.1
        while x < HALF_X:
            box(x, mid_y + ny * DEPTH * nz / 2, mid_z + nz * DEPTH * nz / 2, 0.05, run, DEPTH * nz, rafter, 0.004, rot)
            x += 0.6
        # Purlin halfway up each slope.
        py = side * HALF_Y * 0.55
        box(0, py, roof_z(py) - 0.06, 2 * HALF_X, 0.1, 0.12, rafter, 0.006, rot)
        # Wall plate and a low knee board at the eaves.
        box(0, side * (HALF_Y - 0.06), FLOOR + 0.06, 2 * HALF_X, 0.12, 0.12, rafter, 0.006)
        # The knee board runs down to the lath: blocking between the joists
        # so no daylight shows under the wall plate.
        box(0, side * (HALF_Y - 0.1), (3.66 + EAVE + 0.08) / 2, 2 * HALF_X, 0.02, EAVE + 0.08 - 3.66, boards, 0.002)
    # Ridge board.
    box(0, 0, RIDGE + DEPTH / 2, 2 * HALF_X, 0.04, DEPTH + 0.04, rafter, 0.004)
    # Collar ties high enough to walk under.
    tz = 5.55
    reach = HALF_Y * (RIDGE - tz) / (RIDGE - EAVE)
    x = -HALF_X + 0.1 + 1.2
    while x < HALF_X - 0.5:
        box(x + 0.04, 0, tz, 0.04, 2 * reach, 0.12, rafter, 0.004)
        x += 1.8


def gable(side):
    """End wall: vertical boards up to the roof line, a round louvred vent."""
    x = side * (HALF_X + 0.02)
    y = -HALF_Y
    while y < HALF_Y - 0.01:
        w = min(0.2, HALF_Y - y)
        top = roof_z(y + w / 2) + DEPTH
        box(x, y + w / 2, (3.66 + top) / 2, 0.025, w - 0.002, top - 3.66, boards, 0.002)
        y += w
    vx = x - side * 0.03
    with item(f"vent-{'east' if side > 0 else 'west'}"):
        ring(vx, 0, 4.95, 0.26, 0.03, wood, (0, pi / 2, 0), n=40)
        cyl(vx + side * 0.01, 0, 4.95, 0.25, 0.01, moon, (0, pi / 2, 0), n=40)
        for k in range(-3, 4):
            w = 2 * (0.25 ** 2 - (k * 0.065) ** 2) ** 0.5
            box(vx - side * 0.01, 0, 4.95 + k * 0.065, 0.012, w, 0.03, wood, 0.002, (0, side * 0.5, 0))
    # Winter moonlight through the vent, falling down the walkway.
    light((x - side * 0.12, 0, 4.95), 40, "9fb6e8", 0.45, (x - side * 3.0, 0.2, FLOOR), 0.45)


def chimney():
    """The chimney rises through the corner. Three bricks of its south face
    come away; behind them is a cavity, and the capsule."""
    x0, x1, y0, y1 = CHIMNEY
    cx = (x0 + x1) / 2
    top = roof_z(y0) + DEPTH + 0.1
    # Cavity in the chimney's own frame: x -0.16..0.27, courses 1 to 3.
    ca, cb = cx - 0.16, cx + 0.27
    cz0, cz1 = FLOOR + 0.116, FLOOR + 4 * 0.116
    depth = 0.45
    with item("chimney-attic"):
        for a, b, c, d, lo, hi in (
            (x0, ca, y0, y1, FLOOR - 0.2, top),
            (cb, x1, y0, y1, FLOOR - 0.2, top),
            (ca, cb, y0, y1, FLOOR - 0.2, cz0),
            (ca, cb, y0, y1, cz1, top),
            (ca, cb, y0 + depth, y1, cz0, cz1),
        ):
            box((a + b) / 2, (c + d) / 2 + 0.01, (lo + hi) / 2, b - a, d - c, hi - lo, mortar)
        # Soot lining the cavity: back, floor, roof and sides.
        box(cx + 0.055, y0 + depth - 0.005, (cz0 + cz1) / 2, cb - ca, 0.01, cz1 - cz0, dark)
        box(cx + 0.055, y0 + depth / 2 + 0.02, cz0 + 0.003, cb - ca, depth, 0.006, dark)
        box(cx + 0.055, y0 + depth / 2 + 0.02, cz1 - 0.003, cb - ca, depth, 0.006, dark)
        for x in (ca + 0.003, cb - 0.003):
            box(x, y0 + depth / 2 + 0.02, (cz0 + cz1) / 2, 0.006, depth, cz1 - cz0, dark)

        def loose(j, a, b):
            return "bricks-loose" if j in (1, 2, 3) and a < 0.12 and b > 0.0 else None

        with group((cx, y0, 0)):
            brickwork(x1 - x0, FLOOR, top, loose, colour=5)
        with group((x1, (y0 + y1) / 2, 0), rot=(0, 0, pi / 2)):
            brickwork(y1 - y0, FLOOR, top, colour=0)
        # Flashing where the chimney meets the roof boards.
        box(cx, y0 - 0.01, top - 0.04, x1 - x0 + 0.06, 0.04, 0.03, aged, 0.004)


def tackle():
    """Block and tackle hanging from the purlin over the hatch. The
    pulley puzzle rigs it; the hanging rope is drawn by the game."""
    hx0, hx1, hy0, hy1 = HATCH
    cx, cy = (hx0 + hx1) / 2, (hy0 + hy1) / 2
    z = roof_z(cy) - 0.08
    # The classroom's pendants are lit below: their glow comes up through
    # the open hatch and lights the underside of the roof.
    light((cx, cy, FLOOR - 0.25), 45, "ffc98a", 0.8, (cx, cy, RIDGE), 0.6)
    with item("tackle"):
        # A beam across two rafters with an iron eye.
        box(cx, cy, z, 1.25, 0.08, 0.1, oak, 0.006)
        ring(cx, cy, z - 0.08, 0.035, 0.008, iron, (0, pi / 2, 0), n=16)
        with up_close():
            with group((cx, cy, z - 0.24)):
                box(0, 0, 0, 0.06, 0.1, 0.2, wood, 0.01)
                for k in (-1, 1):
                    cyl(0, k * 0.0, 0.03 * k, 0.07, 0.02, iron, (0, pi / 2, 0), n=24)
                ring(0, 0, 0.13, 0.025, 0.006, iron, (0, pi / 2, 0), n=12)
                ring(0, 0, -0.13, 0.025, 0.006, iron, (0, pi / 2, 0), n=12)
        # A coil of rope on the landing and the lowering hook.
        for k in range(5):
            ring(hx1 + 0.17, hy0 - 0.12, FLOOR + 0.02 + k * 0.022, 0.13 - k * 0.006, 0.012, rope, n=28)
        bar((hx1 + 0.17, hy0 - 0.12, FLOOR + 0.12), (hx1 + 0.17, hy0 - 0.04, FLOOR + 0.2), 0.008, rope, n=8)
        tube([(hx1 + 0.17, hy0 - 0.04, FLOOR + 0.2), (hx1 + 0.12, hy0 + 0.0, FLOOR + 0.14), (hx1 + 0.1, hy0 + 0.05, FLOOR + 0.06)], 0.012, iron, bezier=True)


def old_desk(x, y, angle, z=0.0, upside_down=False):
    """A retired pupil's desk, the same casting as the classroom's.
    Upside down it rests on its lid."""
    lift = 0.742 if upside_down else 0.0
    rot = (pi if upside_down else 0, 0, angle)
    with group((x, y, FLOOR + z + lift), rot=rot):
        desk_frame(seat=False)
        desk_lid()


def clutter():
    # Retired desks stacked under the south slope.
    with item("attic-desks"):
        # Two standing, one upside down on top, the stack kept under the
        # high middle of the roof.
        old_desk(-1.8, -0.95, 0.1)
        old_desk(-1.18, -1.0, -0.2)
        old_desk(-1.5, -0.98, pi + 0.15, z=0.742, upside_down=True)
        old_desk(1.5, 1.4, 0.3)
    # The cardboard Christmas star from every December play.
    with item("star"), group((0.9, -1.05, FLOOR + 0.025), rot=(pi / 2, 0, 0.5)):
        pts = []
        for k in range(10):
            r = 0.36 if k % 2 == 0 else 0.15
            a = k * tau / 10 + pi / 2
            pts.append((r * cos(a), r * sin(a)))
        for k in range(10):
            a, b = pts[k], pts[(k + 1) % 10]
            bar((a[0], 0, a[1]), (b[0], 0, b[1]), 0.012, star_card, n=6)
        for k in range(0, 10, 2):
            a = pts[k]
            box(a[0] / 2, 0, a[1] / 2, 0.05, 0.012, 0.36, star_card, 0.003, (0, -(k * tau / 10 + pi / 2) + pi / 2, 0))
    # A dress form from the Christmas play's costumes.
    with item("dress-form"), group((-2.6, 0.75, FLOOR)):
        for k in range(3):
            a = k * tau / 3
            bar((0, 0, 0.25), (0.22 * cos(a), 0.22 * sin(a), 0.0065), 0.01, wood, n=8)
        bar((0, 0, 0.25), (0, 0, 0.75), 0.015, wood, n=8)
        lathe(0, 0, 0.72, [(0, 0), (0.15, 0), (0.17, 0.1), (0.14, 0.22), (0.16, 0.38), (0.19, 0.5), (0.1, 0.6), (0.05, 0.64), (0.05, 0.72), (0, 0.72)], ticking, 32)
        cyl(0, 0, 1.47, 0.03, 0.03, wood, n=12)
    # Slates tied with string, a stack of readers, a broken globe stand.
    with item("slates"):
        for k in range(6):
            box(0.4 + 0.004 * k, 0.75, FLOOR + 0.012 + k * 0.014, 0.3, 0.22, 0.012, wood, 0.002, (0, 0, 0.05 * (k % 3)))
            box(0.4 + 0.004 * k, 0.75, FLOOR + 0.019 + k * 0.014, 0.26, 0.18, 0.002, dark, 0.0, (0, 0, 0.05 * (k % 3)))
        for k in range(8):
            box(2.0, 1.05, FLOOR + 0.02 + k * 0.035, 0.24, 0.17, 0.033, paper if k % 3 else cream, 0.003, (0, 0, 0.1 * ((k * 5) % 3)))
    with item("attic-trunk"), group((-0.9, 1.25, FLOOR)):
        # A camel-back steamer trunk: canvas body, oak slats, a rounded
        # lid, brass corner caps, leather end handles and a hasp.
        box(0, 0, 0.16, 0.75, 0.42, 0.32, black, 0.01)
        cyl(0, 0, 0.33, 0.21, 0.75, black, (0, pi / 2, 0), n=24)
        box(0, 0, 0.325, 0.752, 0.43, 0.012, wood, 0.003)
        for x in (-0.25, 0.0, 0.25):
            box(x, 0, 0.16, 0.04, 0.43, 0.32, wood, 0.004)
            box(x, 0, 0.47, 0.04, 0.2, 0.03, wood, 0.004)
        for sx in (-1, 1):
            for sy in (-1, 1):
                box(sx * 0.36, sy * 0.196, 0.04, 0.05, 0.05, 0.08, brass, 0.006)
                box(sx * 0.36, sy * 0.196, 0.3, 0.05, 0.05, 0.06, brass, 0.006)
            box(sx * 0.381, 0, 0.22, 0.012, 0.16, 0.035, leather, 0.004)
        with up_close():
            box(0, -0.218, 0.3, 0.07, 0.012, 0.09, gold, 0.003)
            cyl(0, -0.226, 0.27, 0.014, 0.01, gold, (pi / 2, 0, 0), n=12)
    # Initials cut into the collar tie nearest the chimney end.
    with item("initials"), up_close():
        x = -HALF_X + 0.1 + 1.2 + 0.06
        text("R.L. + W.P.", x + 0.001, 0.05, 5.58, 0.05, dark, "Sans-Bold", (pi / 2, 0, pi / 2))
        text("1947", x + 0.001, 0.05, 5.52, 0.04, dark, "Sans-Bold", (pi / 2, 0, pi / 2))


def build():
    with item("attic"):
        floor()
        roof()
        gable(-1)
        gable(1)
    chimney()
    tackle()
    clutter()
