"""Mr Olsen's boiler room, under the front of the classroom.

x -4.0..0.6, y 0.6..3.6, floor at -2.6, the joists' underside at -0.3.
A fixed ladder comes down the trapdoor shaft. The boiler stands under the
chimney with its doors toward the room; the old school records are on steel
shelves along the east wall. assets/js/lesson/walk.js keeps the same numbers
for collisions.

The coals, the moon in the coal chute and the lamps of Room 4 above the open
trapdoor light the room. The bulb over the bench is a switched light: its
share is baked on its own, and the game turns it up when the chain is pulled.
"""

from math import cos, pi, sin, tau
from pathlib import Path
from random import Random

import studio
from classroom import CHIMNEY, TRAP, chair, ink_black
from mathutils import Vector
from props import boiler_room as kit
from props import books, doors
from shared import CORNER, brickwork, mortar, oak, pine
from studio import (
    ball,
    bar,
    box,
    brass,
    cyl,
    dark,
    group,
    iron,
    item,
    lathe,
    light,
    material,
    paper,
    ring,
    text,
    timber,
    up_close,
    wood,
)

X0, X1 = -4.0, 0.6
Y0, Y1 = 0.6, 3.6
FLOOR = -2.6
CEIL = -0.3
YARD = (-1.65, -0.75, 1.92)  # left jamb, right jamb, lintel
BOILER = (-3.9, -2.9, 1.55, 2.6)
CHUTE = (0.7, 1.3, CEIL - 0.53, CEIL - 0.17)  # y and z of the opening
SHELF_X = 0.2  # front of the records shelving
LINING = 0.021  # the boards round the trapdoor's shaft (classroom.py)
SHELF_Y = (1.25, 3.05)
# Box rows (bottom of each box) and columns (north to south), as the game reads them.
BOX_Z = (-0.98, -1.48, -1.98, -2.48)
BOX_Y = (2.73, 2.15, 1.57)
BULB = (-0.9, 2.8)

casing = timber("Weathered casing", (1.05, 1.35, 1.4), 0.75, 0.02)
rough_pine = timber("Rough-sawn joist", (1.7, 2.7, 2.7), 0.9, 0.0)
rough_board = timber("Subfloor board", (1.25, 1.85, 1.75), 0.92, 0.0)
rung = timber("Ash rung", (2.2, 3.3, 3.4), 0.5, 0.1)
studio.woods.update({casing, rough_pine, rough_board, rung})
# Its trowel marks, joints, cracks, coal dust and damp are drawn by the game
# (family 24 in assets/js/lesson/light.js), placed by position in the room.
concrete = material("Cellar floor plaster", "8a8780", 0.92, speckle=8, micro=60)
lagging = material("Pipe lagging plaster", "d2c9b6", 0.92, speckle=30)
lagging_band = material("Lagging band", "8b8f8b", 0.4, 0.8, speckle=20)
shelf_steel = material("Shelf steel", "5c5f5a", 0.5, 0.6, speckle=20)
cardboard = material("Records cardboard", "8a6a44", 0.88, speckle=30)
grey_board = material("Records grey board", "5d5d52", 0.85, speckle=24)
porcelain = material("Knob porcelain", "e6e1d2", 0.25, coat=0.4)
snowglass = material("Snowed glass", "a9bfdc", 0.5, emit=("a9bfdc", 0.35))
red_ink = material("Calendar red", "8a1f17", 0.6)

HAND = str(Path(__file__).resolve().parent.parent / "media_center" / "fonts" / "kalam-latin-400-normal.woff")


def shell():
    w, d = X1 - X0, Y1 - Y0
    box((X0 + X1) / 2, (Y0 + Y1) / 2, FLOOR - 0.05, w + 0.6, d + 0.6, 0.1, concrete)
    left, right, head = YARD
    # Whitewashed rubble on four sides, each wall in its own frame: x runs
    # to the right as you face it.
    with group((X0, Y1, 0)):
        kit.rubble_wall(w, FLOOR, CEIL, seed=11)
    with group((X1, Y1, 0), rot=(0, 0, -pi / 2)):
        kit.rubble_wall(d, FLOOR, CEIL, seed=12)
    with group((X0, Y0, 0), rot=(0, 0, pi / 2)):
        a, b = CHUTE[0] - Y0, CHUTE[1] - Y0
        kit.rubble_wall(d, FLOOR, CEIL, [(a, b, CHUTE[2], CHUTE[3]), (a - 0.13, b + 0.13, CHUTE[3], CHUTE[3] + 0.105)], seed=13, dress=0.004)
        # A hewn lintel carries the wall over the coal chute's window.
        with up_close():
            box((a + b) / 2, 0.07, CHUTE[3] + 0.0525, b - a + 0.25, 0.18, 0.1, rough_pine, 0.007)
    with group((X1, Y0, 0), rot=(0, 0, pi)):
        # A return behind the hinge leaves room for the thickness of the
        # planks when the door swings fully out into the yard.
        kit.rubble_wall(w, FLOOR, CEIL, [(X1 - right, X1 - left + 0.04, FLOOR, FLOOR + head)], seed=14, dress=0.088)
    with group((0, Y0, FLOOR)):
        # A broad weathered casing so the plank door reads as hung in the wall.
        doors.frame(*YARD, y=-0.02, m=casing, depth=0.09, w=0.085)
        # The mason ran a fillet of mortar round it, from its arris down on to
        # the stones.
        kit.mortar_fillet(left - 0.0845, right + 0.0845, head + 0.0845, rise=0.0625)
    # The four corners, where two walls' joint faces would leave a slot.
    for x in (X0 - 0.15, X1 + 0.15):
        for y in (Y0 - 0.15, Y1 + 0.15):
            box(x, y, (FLOOR + CEIL) / 2, 0.3, 0.3, CEIL - FLOOR, kit.whitewash_joint, 0)
    # Sill and rim timbers close the joist space on top of the walls.
    for x, y, ww, dd in (
        ((X0 + X1) / 2, Y0 - 0.14, w + 0.56, 0.28),
        ((X0 + X1) / 2, Y1 + 0.14, w + 0.56, 0.28),
        (X0 - 0.14, (Y0 + Y1) / 2, 0.28, d - 0.002),
        (X1 + 0.14, (Y0 + Y1) / 2, 0.28, d - 0.002),
    ):
        box(x, y, CEIL + 0.12, ww, dd, 0.238, rough_pine, 0.004)
    # A drain by the boiler.
    with up_close(), group((-2.02, 1.62, FLOOR)):
        kit.floor_drain()
    ceiling(w, d)


def ceiling(w, d):
    """The classroom floor from below: subfloor boards on joists, with cross
    bridging between them, open at the trapdoor's shaft."""
    tx0, tx1, ty0, ty1 = TRAP
    n = 33
    bw = w / n
    for i in range(n):
        x = X0 + (i + 0.5) * bw
        left, right = x - bw / 2, x + bw / 2
        runs = [(left, right, Y0, Y1)]
        if right > tx0 and left < tx1:
            # Cut at the shaft; one it only partly crosses is ripped to fit.
            runs = [(left, right, Y0, ty0 - LINING), (left, right, ty1 + LINING, Y1), (left, tx0 - LINING, ty0 - LINING, ty1 + LINING), (tx1 + LINING, right, ty0 - LINING, ty1 + LINING)]
        for c, e, a, b in runs:
            if b - a > 0.02 and e - c > 0.012:
                box((c + e) / 2, (a + b) / 2, -0.05, e - c - 0.004, b - a, 0.02, rough_board, 0.001)
    # Dark over the boards' gaps, so no light of the room above leaks in.
    # Held back behind the shaft's lining, or their edges show through it.
    ox0, ox1, oy0, oy1 = tx0 - LINING, tx1 + LINING, ty0 - LINING, ty1 + LINING
    for a, b, c, e in ((X0, ox0, Y0, Y1), (ox1, X1, Y0, Y1), (ox0, ox1, Y0, oy0), (ox0, ox1, oy1, Y1)):
        box((a + b) / 2, (c + e) / 2, -0.036, b - a, e - c, 0.006, dark, 0)
    rows = [Y0 + 0.2 + 0.4 * k for k in range(8)]
    for y in rows:
        if ty0 - 0.03 < y < ty1 + 0.03:
            for a, b in ((X0, tx0 - LINING), (tx1 + LINING, X1)):
                box((a + b) / 2, y, -0.17, b - a, 0.05, 0.22, rough_pine, 0.004)
        elif y > CHIMNEY[2] - 0.03:
            a = CHIMNEY[1] + 0.05
            box((a + X1) / 2, y, -0.17, X1 - a, 0.05, 0.22, rough_pine, 0.004)
        else:
            box((X0 + X1) / 2, y, -0.17, X1 - X0, 0.05, 0.22, rough_pine, 0.004)
    # A trimmer carries the short joists past the chimney.
    box(CHIMNEY[1] + 0.075, (2.425 + Y1) / 2, -0.17, 0.05, Y1 - 2.425, 0.22, rough_pine, 0.004)
    for x in (-3.2, -0.98, 0.24):
        for a, b in zip(rows, rows[1:]):
            if tx0 - 0.2 < x < tx1 + 0.2 and b > ty0:
                continue
            for s in (-1, 1):
                box(x + s * 0.022, (a + b) / 2, -0.17, 0.038, 0.385, 0.019, rough_pine, 0.002, (s * 0.47, 0, 0))
    # Headers framing the shaft.
    for s in (-1, 1):
        box((tx0 + tx1) / 2, (ty0 + ty1) / 2 + s * ((ty1 - ty0) / 2 + 0.03), -0.17, tx1 - tx0 + 0.1, 0.05, 0.22, rough_pine, 0.004)
    # Room 4's lamps shine down the open shaft, from just under the rebate the
    # door rests in: brightest on the lining's top, fading on the way down.
    light(((tx0 + tx1) / 2, (ty0 + ty1) / 2, 0.128), 27, "ffd9b0", 0.34, ((tx0 + tx1) / 2 + 0.06, (ty0 + ty1) / 2 - 0.12, FLOOR), 0.6)


def chimney_base():
    x0, x1, y0, y1 = CHIMNEY
    with item("chimney-cellar"):
        # It goes on up through the floor of the classroom.
        top = -0.04
        box((x0 + x1) / 2, (y0 + y1) / 2 + 0.01, (FLOOR + top) / 2, x1 - x0 - 0.02, y1 - y0, top - FLOOR, mortar)
        with group(((x0 + x1) / 2, y0, 0)):
            brickwork(x1 - x0, FLOOR, top, colour=3, right=CORNER, headers=True)
        with group((x1, (y0 + y1) / 2, 0), rot=(0, 0, pi / 2)):
            brickwork(y1 - y0, FLOOR, top, colour=4, left=CORNER, headers=True)
            with up_close():
                # The cleanout door, and the fire irons on their nails.
                with group((0.06, -0.034, FLOOR + 0.36)):
                    box(0, 0.008, 0, 0.31, 0.02, 0.37, kit.casting, 0.004)
                    kit.cast_door(0.24, 0.3, 0.02, hinge=1)
                    bar((-0.1, -0.02, 0.0), (-0.1, -0.05, 0.0), 0.006, kit.worn_casting)
                    ball(-0.1, -0.052, 0, 0.011, 0.009, 0.011, kit.worn_casting)
                for k, make in enumerate((kit.poker, kit.ash_rake, None)):
                    x, z = -0.27 + 0.2 * k, FLOOR + 1.72
                    with group((x, -0.034, z)):
                        kit.nail()
                        box(0, -0.0012, -0.052 if make is None else 0.045, 0.105, 0.0016, 0.03, paper, 0)
                        text(("POKER", "ASH RAKE", "FLUE HOOK")[k], 0, -0.0024, -0.052 if make is None else 0.045, 0.0165, ink_black, HAND)
                    if make:
                        with kit.on_wall(x, -0.046, z - 0.016):
                            make()


def boiler():
    """The boiler, doors toward the room, and everything it feeds."""
    x0, x1, y0, y1 = BOILER
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    top = FLOOR + 1.46
    with item("boiler"), group((cx, cy, FLOOR), rot=(0, 0, pi / 2)):
        kit.sectional_boiler(y1 - y0, x1 - x0, top - FLOOR, chain="boiler-chain")
    # Light from the open damper and under the ash door.
    front = x1 + 0.1
    light((front, cy, FLOOR + 0.765), 36, "ff9450", 0.26, (front + 2.0, cy, FLOOR + 0.35), 0.1)
    light((front, cy, FLOOR + 0.29), 7, "ff7a38", 0.24, (front + 1.0, cy, FLOOR - 0.1), 0.03)
    with item("pipes"):
        # Flue into the chimney.
        fx = -3.66
        kit.stovepipe([(fx, y1 - 0.27, top - 0.02), (fx, y1 - 0.27, top + 0.12), (fx, y1 - 0.24, top + 0.34), (fx, y1 - 0.1, top + 0.46), (fx, CHIMNEY[2] + 0.02, top + 0.47)])
        ring(fx, CHIMNEY[2] - 0.036, top + 0.47, 0.108, 0.018, kit.casting, (pi / 2, 0, 0))
        with up_close(), group((fx + 0.092, y1 - 0.265, top + 0.16), rot=(0, 0, 0)):
            cyl(0.012, 0, 0, 0.005, 0.03, kit.tool_steel, (0, pi / 2, 0), n=14)
            with group((0.04, 0, 0), rot=(0, 0.5, 0)):
                kit.coil_grip(0.05, 0.009, 0.002)
        # The steam main: a flanged riser, lagged, hugging the joists on its
        # way east, clear of the records shelving below. It turns up through
        # the floor to the classroom radiators before it gets there.
        sx, sy = cx + 0.12, cy - 0.2
        rise = SHELF_X - 0.25
        for z in (0.0, 0.02):
            lathe(sx, sy, top + z, [(0.03, 0), (0.1, 0), (0.1, 0.016), (0.03, 0.016)], kit.casting, 40)
        for k in range(6):
            a = k * tau / 6
            cyl(sx + 0.08 * cos(a), sy + 0.08 * sin(a), top + 0.018, 0.0105, 0.052, kit.worn_casting, n=6)
        main = [(sx, sy, top + 0.03), (sx, sy, CEIL - 0.42), (sx + 0.05, sy, CEIL - 0.2), (sx + 0.24, sy, CEIL - 0.1), (sx + 0.6, sy, CEIL - 0.095), (-1.6, sy, CEIL - 0.095), (rise - 0.17, sy, CEIL - 0.095)]
        path = kit.spline(main, 6, False)
        kit.swept(path, 0.058, lagging, 24)
        bands(path, 0.058, 0.62)
        # A cast elbow turns it up between the joists, bare, with a bead at
        # each mouth, and the lagging takes over again as far as the floor.
        turn = [(rise - 0.12 + 0.12 * sin(a), sy, CEIL + 0.025 - 0.12 * cos(a)) for a in (pi / 2 * i / 10 for i in range(11))]
        kit.swept([(rise - 0.18, sy, CEIL - 0.095), *turn, (rise, sy, CEIL + 0.06)], 0.05, kit.casting, 28)
        for at, rot in (((rise - 0.145, sy, CEIL - 0.095), (0, pi / 2, 0)), ((rise, sy, CEIL + 0.05), (0, 0, 0))):
            with group(at, rot=rot):
                lathe(0, 0, 0, [(0.049, -0.026), (0.06, -0.024), (0.0645, -0.016), (0.0645, 0.016), (0.06, 0.024), (0.049, 0.026)], kit.casting, 40)
        cyl(rise, sy, (CEIL + 0.07 - 0.062) / 2, 0.058, -0.062 - CEIL - 0.07, lagging, n=28)
        lathe(rise, sy, -0.0605, [(0.05, 0), (0.084, 0), (0.084, -0.003), (0.076, -0.007), (0.05, -0.007)], kit.casting, 40)
        with up_close(), group((sx, sy, top + 0.3)):
            lathe(0, 0, 0, [(0.058, -0.085), (0.07, -0.08), (0.07, -0.065), (0.052, -0.055), (0.066, -0.03), (0.07, 0), (0.066, 0.03), (0.052, 0.055), (0.07, 0.065), (0.07, 0.08), (0.058, 0.085)], kit.casting, 40)
            with group((0, -0.13, 0)):
                cyl(0, 0.05, 0, 0.026, 0.05, kit.casting, (pi / 2, 0, 0), n=6)
                kit.valve_wheel(0.066)
        # The condensate return comes home along the wall behind, and drops
        # to the boiler clear of the flue.
        by = y1 - 0.1
        back = kit.spline([(cx + 0.16, by, top - 0.01), (cx + 0.16, by, CEIL - 0.16), (cx + 0.2, by, CEIL - 0.09), (cx + 0.27, by, CEIL - 0.08), (-1.4, by, CEIL - 0.08), (rise + 0.02, by, CEIL - 0.08), (rise + 0.09, by, CEIL - 0.05), (rise + 0.1, by, CEIL + 0.05)], 5, False)
        kit.swept(back, 0.026, kit.casting, 16)
        for x in (-2.75, -1.0):
            cyl(x, by, CEIL - 0.08, 0.036, 0.06, kit.casting, (0, pi / 2, 0), n=28)
        # Strap hangers from the joists.
        for x, y, r in ((-2.4, sy, 0.061), (-0.8, sy, 0.061), (-2.0, by, 0.029), (-0.5, by, 0.029)):
            z = CEIL - 0.095 if r > 0.05 else CEIL - 0.08
            ring(x, y, z, r + 0.002, 0.004, kit.casting, (0, pi / 2, 0), n=36)
            box(x, y, z + r + 0.02, 0.022, 0.003, 0.05, iron, 0.001)


def bands(path, r, every):
    """The tinned straps that hold canvas lagging on a pipe."""
    P = [Vector(p) for p in path]
    run = every * 0.5
    for a, b in zip(P, P[1:]):
        run += (b - a).length
        if run < every:
            continue
        run = 0
        q = (b - a).to_track_quat("Z", "Y").to_euler()
        with group(tuple(b), rot=tuple(q)):
            lathe(0, 0, 0, [(r, -0.013), (r + 0.0016, -0.012), (r + 0.0016, 0.012), (r, 0.013)], lagging_band, 32)


def coal_bin():
    x0, x1, y0, y1 = X0 + 0.04, -3.05, Y0 + 0.04, 1.4
    with item("coal"):
        # Five boards on the boiler's side; three at the front, to shovel over.
        for s in range(5):
            z = FLOOR + 0.085 + s * 0.162
            if s < 3:
                box(x1 - 0.02, (y0 + y1) / 2 - 0.03, z, 0.036, y1 - y0 - 0.06, 0.156, rough_pine, 0.004)
            box((x0 + x1) / 2 - 0.03, y1 - 0.02, z, x1 - x0 - 0.06, 0.036, 0.156, rough_pine, 0.004)
        for x, y, h in ((x1 - 0.035, y1 - 0.035, 0.84), (x1 - 0.035, y0 + 0.035, 0.56), (x0 + 0.035, y1 - 0.055, 0.84)):
            box(x, y, FLOOR + h / 2, 0.07, 0.07, h, pine, 0.006)
        w, d = x1 - x0 - 0.05, y1 - y0 - 0.05
        with up_close(), group((x0 + w / 2 + 0.005, y0 + d / 2 + 0.005, FLOOR)):
            # Highest under the chute, down to the front boards.
            kit.coal_heap(w, d, lambda u, v: 0.2 + 0.52 * (1 - u) ** 1.3 * (1 - 0.7 * (2 * v - 0.95) ** 2) + 0.1 * (1 - u), 620)
        rng = Random(5)
        for x, y, s in ((-2.98, 0.86, 0.05), (-2.93, 1.02, 0.036), (-2.97, 1.24, 0.06), (-2.86, 1.2, 0.03), (-2.9, 0.78, 0.028)):
            kit.lump(x, y, FLOOR + s * 0.5, s, rng)
        # The shovel stands where it was driven in.
        with up_close(), group((-3.27, 0.98, FLOOR + 0.2), rot=(0.12, 0.42, -0.5)):
            kit.coal_shovel(handle=wood)
    # The coal chute window, snowed over, high in the west wall.
    with item("chute"):
        ya, yb, za, zb = CHUTE
        wy, wz = (ya + yb) / 2, (za + zb) / 2
        # Hung well back in the thickness of the wall, over a sloping sill.
        x = X0 - 0.165
        for y in (ya + 0.025, yb - 0.025):
            box(x, y, wz, 0.07, 0.05, zb - za, oak, 0.004)
        for z in (za + 0.025, zb - 0.025):
            box(x, wy, z, 0.07, yb - ya - 0.1, 0.05, oak, 0.004)
        box(x, wy, wz, 0.012, yb - ya - 0.1, zb - za - 0.1, snowglass, 0)
        box(x + 0.014, wy, wz, 0.022, 0.018, zb - za - 0.1, oak, 0.003)
        with up_close():
            box(X0 - 0.062, wy, za + 0.03, 0.146, yb - ya - 0.004, 0.022, kit.whitewash_joint, 0.004, (0, 0.2, 0))
            cyl(x + 0.041, wy, za + 0.028, 0.008, 0.012, iron, (0, pi / 2, 0), n=16)
            box(x + 0.047, wy, za + 0.022, 0.006, 0.012, 0.044, iron, 0.002)
    light((x + 0.03, wy, wz), 26, "8fb0ea", 0.48, (-3.0, 1.35, FLOOR), 0.24)


def ladder():
    """A ladder fixed under the trapdoor, against its north edge: pine rails,
    turned ash rungs polished by hands and boots."""
    tx0, tx1, ty0, ty1 = TRAP
    cx = (tx0 + tx1) / 2
    y = ty1 - 0.04
    with item("cellar-ladder"), up_close():
        for s in (-1, 1):
            box(cx + s * 0.22, y, (FLOOR + 0.125) / 2, 0.05, 0.06, 0.125 - FLOOR, pine, 0.006)
        z = FLOOR + 0.28
        while z < 0.15:
            # Turned a little fuller in the middle, and shouldered at the rails.
            with group((cx, y - 0.01, z), rot=(0, 0, pi / 2)):
                kit.turned_along([(-0.246, 0.0125, 0.0125), (-0.198, 0.0125, 0.0125), (-0.196, 0.0155, 0.0155), (-0.11, 0.0175, 0.0172), (0, 0.0182, 0.0176), (0.11, 0.0175, 0.0172), (0.196, 0.0155, 0.0155), (0.198, 0.0125, 0.0125), (0.246, 0.0125, 0.0125)], rung, 18)
            # Each tenon is wedged where it comes through the rail.
            for s in (-1, 1):
                box(cx + s * 0.2462, y - 0.01, z, 0.0012, 0.003, 0.023, wood, 0)
            z += 0.28
        # Iron cleats hold it off the stones.
        for z in (FLOOR + 0.9, FLOOR + 2.0):
            for s in (-1, 1):
                box(cx + s * 0.22, y + 0.032, z, 0.03, 0.004, 0.05, iron, 0.001)


def workbench():
    x0, x1 = -1.7, -0.3
    y0, y1 = 3.12, Y1 - 0.045
    h = 0.88
    top = FLOOR + h
    with item("bench-olsen"):
        with group(((x0 + x1) / 2, (y0 + y1) / 2, FLOOR)):
            kit.carpenters_bench(x1 - x0, y1 - y0, h, pine)
        with up_close():
            with group(((x0 + x1) / 2, Y1 - 0.062, top + 0.5)):
                kit.tool_board(x1 - x0, 0.72)
            with group((x1 - 0.17, y0 + 0.12, top)):
                kit.bench_vise()
            with group((x0 + 0.82, y0 + 0.2, top), rot=(0, 0, 0.5)):
                kit.pump_oiler()
            with group((x0 + 0.62, y0 + 0.29, top)):
                kit.tin(0.05, 0.115, kit.tin_green, fill="nails")
            with group((x0 + 0.52, y0 + 0.19, top)):
                kit.tin(0.043, 0.062, kit.tin_red, None, "screws", 4)
            with group((x0 + 0.42, y0 + 0.08, top), rot=(0, 0, -2.2)):
                kit.enamel_mug()
            with group((x0 + 1.02, y0 + 0.13, top), rot=(0, 0, 0.35)):
                kit.folded_rag()
            # On the shelf below: paint left from the desks, and his tote.
            for dx, m, turn in ((0.2, kit.section_paint, 0.4), (0.4, kit.tin_red, 2.1)):
                with group((x0 + dx, (y0 + y1) / 2, FLOOR + 0.236), rot=(0, 0, turn)):
                    kit.paint_can(m)
            with group((x0 + 0.86, (y0 + y1) / 2, FLOOR + 0.236), rot=(0, 0, 0.06)):
                kit.tool_tote(m=pine)
    with item("scale"), up_close(), group((x0 + 0.24, y0 + 0.24, top), rot=(0, 0, 0.1)):
        kit.balance_scale()
    # A high chair pulled up to the workbench.
    with item("olsen-chair"), group((-0.91, 2.72, FLOOR), rot=(0, 0, 3.06)):
        chair(0.55)
    # Calendar from the coal merchant, on a nail in a joint.
    with item("cellar-calendar"), up_close(), group((-0.12, Y1 - 0.034, top + 0.52)):
        kit.nail(0.012)
        for k in range(3):
            box(0.0015 * k, 0.0006 * k, -0.2 - 0.001 * k, 0.3, 0.0008, 0.4, paper, 0)
        box(0, -0.002, 0.0, 0.305, 0.006, 0.014, kit.tin_red, 0.001)
        text("HOLLOW COUNTY COAL", 0, -0.0012, -0.045, 0.022, ink_black, "Serif-Bold")
        text("CLEAN HEAT · PROMPT DELIVERY", 0, -0.0012, -0.072, 0.0105, ink_black, "Serif-Regular")
        text("FEBRUARY 1957", 0, -0.0012, -0.103, 0.019, red_ink, "Serif-Bold")
        for r in range(7):
            box(0, -0.0011, -0.128 - r * 0.036, 0.266, 0.0004, 0.0012, ink_black, 0)
        for c in range(8):
            box(-0.133 + c * 0.038, -0.0011, -0.236, 0.0012, 0.0004, 0.216, ink_black, 0)
        for c, day in enumerate("SMTWTFS"):
            text(day, -0.114 + c * 0.038, -0.0012, -0.119, 0.0095, ink_black, "Sans-Bold")
        # 1 February 1957 was a Friday.
        for day in range(1, 29):
            slot = day + 4
            x, z = -0.114 + (slot % 7) * 0.038, -0.146 - (slot // 7) * 0.036
            text(str(day), x - 0.008, -0.0012, z + 0.006, 0.0105, red_ink if slot % 7 == 0 else ink_black, "Serif-Bold")
            if day < 15:
                for k in range(3 + (day * 5) % 3):
                    box(x - 0.006 + k * 0.005, -0.0013, z - 0.009, 0.0009, 0.0003, 0.01, ink_black, 0, (0, 0.12, 0))
        ring(-0.114 + (19 % 7) * 0.038, -0.0014, -0.146 - 2 * 0.036, 0.0155, 0.0009, red_ink, (pi / 2, 0, 0), n=32)


def records():
    """Steel shelving of school records along the east wall, one box a year,
    labelled on the front by the game."""
    y0, y1 = SHELF_Y
    xb = X1 - 0.055
    with item("records"):
        for y, sy in ((y0 + 0.002, 1), (y1 - 0.002, -1)):
            for x, sx in ((SHELF_X, 1), (xb, -1)):
                # Slotted angle posts.
                box(x + sx * 0.0165, y, FLOOR + 1.0, 0.033, 0.003, 2.0, shelf_steel, 0)
                box(x, y + sy * 0.0165, FLOOR + 1.0, 0.003, 0.033, 2.0, shelf_steel, 0)
                for k in range(19):
                    box(x - sx * 0.0018, y + sy * 0.0165, FLOOR + 0.09 + k * 0.1, 0.0006, 0.007, 0.024, dark, 0)
        for z in (-2.5, -2.0, -1.5, -1.0, -0.62):
            w, mid = xb - SHELF_X - 0.008, (SHELF_X + xb) / 2
            box(mid, (y0 + y1) / 2, z, w, y1 - y0 - 0.008, 0.004, shelf_steel, 0)
            for x in (SHELF_X + 0.005, xb - 0.005):
                box(x, (y0 + y1) / 2, z - 0.012, 0.003, y1 - y0 - 0.008, 0.028, shelf_steel, 0.001)
            for y in (y0 + 0.018, y1 - 0.018):
                for e in (-0.005, 0.0):
                    cyl(SHELF_X - 0.003, y, z - 0.012 + e * 0, 0.0075, 0.006, kit.worn_casting, (0, pi / 2, 0), n=6)
        for row, zb in enumerate(BOX_Z):
            for col, yc in enumerate(BOX_Y):
                m = cardboard if (row + col) % 3 else grey_board
                x = (SHELF_X + X1) / 2 + 0.015
                box(x, yc, zb + 0.13, 0.29, 0.5, 0.262, m, 0.006)
                # The lid drops over the box by a hand's width.
                box(x, yc, zb + 0.265, 0.302, 0.512, 0.052, m, 0.005)
                with up_close():
                    ring(SHELF_X + 0.069, yc, zb + 0.075, 0.017, 0.0032, brass, (0, pi / 2, 0), n=28)
                    cyl(SHELF_X + 0.0692, yc, zb + 0.075, 0.0155, 0.001, dark, (0, pi / 2, 0), n=24)
                    for s in (-1, 1):
                        for z in (0.022, 0.225):
                            box(SHELF_X + 0.0745, yc + s * 0.2455, zb + z, 0.012, 0.012, 0.028, kit.galvanised, 0.002)
        # Ledgers on the top, some standing, some fallen.
        with group((0.375, 2.62, -0.618), rot=(0, 0, -pi / 2)):
            books.books(0.6, 0.27, 0.2, rng=Random(4), bound=True)


def gramophone():
    with item("gramophone"):
        from quay import crate

        crate(0.2, 0.92, FLOOR, 0.48, 0.1, stencil="DIST. 4", stencil_sub="MUSIC")
        # Turned so the horn sings into the room.
        with up_close(), group((0.2, 0.93, FLOOR + 0.473), rot=(0, 0, -2.2)):
            kit.gramophone()
        # A stack of 78s in brown sleeves.
        rng = Random(6)
        for i in range(7):
            box(-0.265 + rng.uniform(-0.006, 0.006), 0.881 + rng.uniform(-0.006, 0.006), FLOOR + 0.0022 + i * 0.0042, 0.262, 0.262, 0.0036, cardboard if i % 3 else paper, 0.001, (0, 0, rng.uniform(-0.12, 0.2)))
            if i == 6:
                cyl(-0.265, 0.881, FLOOR + 0.0046 + i * 0.0042, 0.05, 0.0006, kit.shellac, n=40)
                cyl(-0.265, 0.881, FLOOR + 0.0050 + i * 0.0042, 0.034, 0.0006, kit.record_label, n=32)


def odds():
    with item("bulb"), up_close():
        with group((*BULB, -0.281)):
            kit.pull_bulb(0.34)
        light((*BULB, -0.281 - 0.34 - 0.12), 50, "ffd3a4", 0.06)
    with item("cellar"), up_close():
        # The cord's feed: two wires on porcelain knobs along the joist.
        for s, y in ((-1, 2.772), (1, 2.828)):
            bar((BULB[0], y, -0.262), (X1 - 0.01, y, -0.262), 0.0026, dark, n=6)
            for x in (-0.55, -0.05, 0.45):
                lathe(x, y - s * 0.001, -0.262, [(0, -0.014), (0.011, -0.014), (0.013, -0.01), (0.008, -0.003), (0.008, 0.003), (0.013, 0.01), (0.011, 0.014), (0, 0.014)], porcelain, 24, (s * pi / 2, 0, 0))
    with item("ashcan"), up_close():
        with group((-2.55, 1.0, FLOOR), rot=(0, 0, 0.7)):
            kit.ash_can()
        with group((-2.13, 0.79, FLOOR + 0.215), rot=(-1.25, 0, 0.1)):
            kit.ash_can_lid()
    with item("broom"), up_close(), group((-2.95, 3.36, FLOOR + 0.007), rot=(-0.13, 0.0, 0.08)):
        kit.push_broom(m=wood)
    # The outside door to the coal yard, drifted shut.
    with group((0, Y0, FLOOR)):
        doors.hang(*YARD, "cellar-door", y=0.02, swing=-pi / 2, into=-1, m=pine, builder=doors.braced)
        # The strap hinges turn on pins, each on a plate spiked to the jamb.
        with item("cellar"), up_close():
            for z in (0.28, YARD[2] - 2 * doors.GAP - 0.28):
                cyl(YARD[0] - 0.001, 0.077, z, 0.0115, 0.058, iron, n=20)
                ball(YARD[0] - 0.001, 0.077, z + 0.03, 0.0115, 0.0115, 0.006, iron)
                box(YARD[0] - 0.041, 0.073, z, 0.066, 0.008, 0.044, iron, 0.003)
                for x in (0.028, 0.06):
                    ball(YARD[0] - x, 0.0775, z, 0.0095, 0.006, 0.0095, iron)
        # Snow, blown in over the sill from the yard.
        with item("cellar-door"), up_close(), group(((YARD[0] + YARD[1]) / 2, 0.05, 0.0005)):
            kit.drifted_snow(YARD[1] - YARD[0] - 0.02)


def build():
    with item("cellar"):
        shell()
    chimney_base()
    boiler()
    coal_bin()
    ladder()
    workbench()
    records()
    gramophone()
    odds()
