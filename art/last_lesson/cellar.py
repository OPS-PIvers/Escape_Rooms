"""Mr Olsen's boiler room, under the front of the classroom.

x -4.0..0.6, y 0.6..3.6, floor at -2.6, the joists' underside at -0.3.
A fixed ladder comes down the trapdoor shaft. The boiler stands under the
chimney; the old school records are on steel shelves along the east wall.
assets/js/lesson/walk.js keeps the same numbers for collisions.
"""

from math import cos, pi, sin, tau

from props import doors
from classroom import CHIMNEY, TRAP, chair, ink_black
from shared import brickwork, cream, mortar, oak, pine
import studio
from studio import (
    timber,
    aged,
    ball,
    bar,
    black,
    box,
    brass,
    cyl,
    dark,
    group,
    item,
    iron,
    ivory,
    lathe,
    light,
    linen,
    material,
    mark,
    paper,
    ring,
    steel,
    text,
    tube,
    up_close,
    wood,
)

X0, X1 = -4.0, 0.6
Y0, Y1 = 0.6, 3.6
FLOOR = -2.6
CEIL = -0.3
YARD = (-1.65, -0.75, 1.92)  # left jamb, right jamb, lintel
BOILER = (-3.95, -2.85, 1.55, 2.6)
SHELF_X = 0.2  # front of the records shelving
SHELF_Y = (1.25, 3.05)
# Box rows (bottom of each box) and columns (north to south), as the game reads them.
BOX_Z = (-0.98, -1.48, -1.98, -2.48)
BOX_Y = (2.73, 2.15, 1.57)

stone = material("Board-formed concrete", "8a877f", 0.95, speckle=46, micro=160)
seam = material("Form seam", "77746c", 0.95, speckle=20)
footing = material("Cellar footing plaster", "5b5850", 0.95, speckle=10, micro=80)
casing = timber("Weathered casing", (1.05, 1.35, 1.4), 0.75, 0.02)
studio.woods.add(casing)
concrete = material("Cellar floor concrete", "6a675f", 0.9, speckle=8, micro=60)
enamel = material("Boiler enamel", "34503f", 0.55, 0.25, speckle=24, micro=150)
fire = material("Firebox glow", "ff7a2a", 0.6, emit=("ff8a3a", 14))
lagging = material("Pipe lagging", "cfc6b2", 0.92, speckle=30)
coal = material("Coal", "151515", 0.32, speckle=30)
shelf_steel = material("Shelf steel", "5c5f5a", 0.5, 0.6, speckle=20)
cardboard = material("Records cardboard", "8a6a44", 0.88, speckle=30)
grey_board = material("Records grey board", "5d5d52", 0.85, speckle=24)
snowglass = material("Snowed glass", "a9bfdc", 0.5, emit=("a9bfdc", 0.35))
red_paint = material("Valve red", "8a1f17", 0.5, coat=0.2)
galvanised = material("Galvanised steel", "8d8f88", 0.4, 0.8, speckle=30)
horn_green = material("Horn enamel", "283a2c", 0.35, 0.3, coat=0.4)


def shell():
    w, d = X1 - X0, Y1 - Y0
    box((X0 + X1) / 2, (Y0 + Y1) / 2, FLOOR - 0.05, w + 0.6, d + 0.6, 0.1, concrete)
    t = 0.3
    h = CEIL - FLOOR + 0.04
    zc = (FLOOR + CEIL) / 2 + 0.02
    box(X0 - t / 2, (Y0 + Y1) / 2, zc, t, d + 2 * t, h, stone)
    box(X1 + t / 2, (Y0 + Y1) / 2, zc, t, d + 2 * t, h, stone)
    left, right, head = YARD
    # A return behind the hinge leaves room for the thickness of the
    # planks when the door swings fully out into the yard.
    for a, b in ((X0, left - 0.04), (right, X1)):
        box((a + b) / 2, Y0 - t / 2, zc, b - a, t, h, stone)
        box((a + b) / 2, Y0 + 0.01, FLOOR + 0.2, b - a, 0.04, 0.4, footing)
    box((left + right - 0.04) / 2, Y0 - t / 2, zc + head / 2, right - left + 0.04, t, h - head, stone)
    with group((0, Y0, FLOOR)):
        # A broad weathered casing so the plank door reads as hung in the wall.
        doors.frame(*YARD, y=-0.02, m=casing, depth=0.09, w=0.085)
    box((X0 + X1) / 2, Y1 + t / 2, zc, w, t, h, stone)
    # Board-formed foundation: the joints of the form boards stand a few
    # millimetres proud in level courses round the walls.
    left, right, head = YARD
    z = FLOOR + 0.55
    while z < CEIL - 0.1:
        box(X0 + 0.003, (Y0 + Y1) / 2, z, 0.004, d, 0.008, seam, 0.0)
        box(X1 - 0.003, (Y0 + Y1) / 2, z, 0.004, d, 0.008, seam, 0.0)
        box((X0 + X1) / 2, Y1 - 0.003, z, w, 0.004, 0.008, seam, 0.0)
        for a, b in ((X0, left - 0.11), (right + 0.09, X1)) if z < FLOOR + head + 0.1 else ((X0, X1),):
            box((a + b) / 2, Y0 + 0.003, z, b - a, 0.004, 0.008, seam, 0.0)
        z += 0.3
    # Saw-cut joints in the floor slab.
    for x in (-2.5, -1.0):
        box(x, (Y0 + Y1) / 2, FLOOR + 0.0005, 0.008, d, 0.001, seam, 0.0)
    box((X0 + X1) / 2, 2.1, FLOOR + 0.0005, w, 0.008, 0.001, seam, 0.0)
    # A darker footing along the bottom of every wall.
    for x, y, ww, dd in ((X0 + 0.01, (Y0 + Y1) / 2, 0.04, d), (X1 - 0.01, (Y0 + Y1) / 2, 0.04, d), ((X0 + X1) / 2, Y1 - 0.01, w, 0.04)):
        box(x, y, FLOOR + 0.2, ww, dd, 0.4, footing)
    # The classroom floor from below: subfloor boards on joists, open at the shaft.
    tx0, tx1, ty0, ty1 = TRAP
    for a, b, c, e in ((X0, tx0, Y0, Y1), (tx1, X1, Y0, Y1), (tx0, tx1, Y0, ty0), (tx0, tx1, ty1, Y1)):
        box((a + b) / 2, (c + e) / 2, -0.05, b - a, e - c, 0.02, wood)
    y = Y0 + 0.2
    while y < Y1 - 0.05:
        if ty0 - 0.03 < y < ty1 + 0.03:
            for a, b in ((X0, tx0), (tx1, X1)):
                box((a + b) / 2, y, -0.17, b - a, 0.05, 0.22, pine, 0.004)
        else:
            box((X0 + X1) / 2, y, -0.17, X1 - X0, 0.05, 0.22, pine, 0.004)
        y += 0.4
    # Headers framing the shaft.
    for s in (-1, 1):
        box((tx0 + tx1) / 2, (ty0 + ty1) / 2 + s * ((ty1 - ty0) / 2 + 0.03), -0.17, tx1 - tx0 + 0.1, 0.05, 0.22, pine, 0.004)


def chimney_base():
    x0, x1, y0, y1 = CHIMNEY
    with item("chimney-cellar"):
        box((x0 + x1) / 2, (y0 + y1) / 2 + 0.01, (FLOOR + CEIL) / 2, x1 - x0 - 0.02, y1 - y0, CEIL - FLOOR, mortar)
        with group(((x0 + x1) / 2, y0, 0)):
            brickwork(x1 - x0, FLOOR, CEIL, colour=3)
        with group((x1, (y0 + y1) / 2, 0), rot=(0, 0, pi / 2)):
            brickwork(y1 - y0, FLOOR, CEIL, colour=4)
        with up_close():
            # Cleanout door near the floor.
            box((x0 + x1) / 2, y0 - 0.03, FLOOR + 0.3, 0.26, 0.02, 0.22, iron, 0.006)
            cyl((x0 + x1) / 2 + 0.08, y0 - 0.045, FLOOR + 0.3, 0.012, 0.02, iron, (pi / 2, 0, 0), n=12)


def boiler():
    """A sectional cast-iron boiler, firebox door glowing at the front."""
    x0, x1, y0, y1 = BOILER
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    top = FLOOR + 1.5
    with item("boiler"):
        box(cx + 0.03, cy, FLOOR + 0.06, x1 - x0 + 0.06, y1 - y0 + 0.12, 0.12, concrete, 0.01)
        n = 7
        sw = (x1 - x0) / n
        for i in range(n):
            x = x0 + (i + 0.5) * sw
            box(x, cy, (FLOOR + 0.12 + top) / 2, sw - 0.012, y1 - y0, top - FLOOR - 0.12, enamel, 0.03)
            # Ribs on each section's top and sides.
            box(x, cy, top + 0.02, sw - 0.03, y1 - y0 - 0.1, 0.04, enamel, 0.012)
        # Jacket front with the doors.
        box(cx, y0 - 0.02, (FLOOR + 0.12 + top) / 2, x1 - x0 + 0.02, 0.04, top - FLOOR - 0.12, enamel, 0.02)
        with up_close():
            # Firebox door: an iron plate with glowing draught slots.
            fz = FLOOR + 0.72
            box(cx, y0 - 0.06, fz, 0.42, 0.04, 0.32, iron, 0.01)
            for k in range(5):
                box(cx - 0.14 + k * 0.07, y0 - 0.081, fz - 0.06, 0.035, 0.004, 0.12, fire)
            # The door stands ajar a crack at its latch side.
            box(cx + 0.205, y0 - 0.081, fz, 0.012, 0.004, 0.28, fire)
            ring(cx + 0.16, y0 - 0.09, fz + 0.02, 0.025, 0.006, iron, (pi / 2, 0, 0))
            for s in (-1, 1):
                cyl(cx - 0.22, y0 - 0.07, fz + s * 0.1, 0.015, 0.06, iron, n=12)
            # Ash door below, and a draft damper above.
            box(cx, y0 - 0.055, FLOOR + 0.3, 0.42, 0.03, 0.18, iron, 0.008)
            box(cx, y0 - 0.055, FLOOR + 1.12, 0.3, 0.03, 0.12, iron, 0.008)
            text("HOLLOW COUNTY FOUNDRY", cx, y0 - 0.043, FLOOR + 1.3, 0.03, brass, "Serif-Bold")
            # Pressure gauge and water glass.
            gx, gz = cx + 0.33, top - 0.15
            cyl(gx, y0 - 0.06, gz, 0.07, 0.04, brass, (pi / 2, 0, 0), n=32)
            cyl(gx, y0 - 0.081, gz, 0.06, 0.002, ivory, (pi / 2, 0, 0), n=32)
            box(gx + 0.015, y0 - 0.084, gz + 0.01, 0.004, 0.002, 0.045, ink_black, 0, (0, 0.6, 0))
            bar((cx - 0.36, y0 - 0.05, top - 0.45), (cx - 0.36, y0 - 0.05, top - 0.1), 0.012, linen, n=10)
            for z in (top - 0.47, top - 0.08):
                cyl(cx - 0.36, y0 - 0.05, z, 0.02, 0.04, brass, n=12)
    # The glow from the draught slots.
    light((cx, y0 - 0.35, FLOOR + 0.7), 22, "ff8a3a", 0.12)
    light((cx, y0 - 0.15, FLOOR + 0.25), 6, "ff6a2a", 0.1)
    # Flue into the chimney, steam main along the ceiling to the risers.
    with item("pipes"):
        fx = -3.62
        tube([(fx, y1 - 0.25, top), (fx, y1 - 0.25, top + 0.35), (fx, y1 + 0.05, top + 0.55), (fx, CHIMNEY[2] + 0.02, top + 0.6)], 0.09, black, bezier=True)
        ring(fx, CHIMNEY[2] - 0.01, top + 0.6, 0.1, 0.015, iron, (pi / 2, 0, 0))
        # Both runs hug the joists, clear of the records shelving below.
        tube([(cx + 0.3, cy - 0.2, top + 0.02), (cx + 0.3, cy - 0.2, CEIL - 0.2)], 0.06, lagging)
        # They run east under the joists and turn up through the floor to the
        # classroom radiators before they reach the records shelving.
        rise = SHELF_X - 0.25
        tube([(cx + 0.3, cy - 0.2, CEIL - 0.2), (cx + 0.6, cy - 0.2, CEIL - 0.1), (rise - 0.15, cy - 0.2, CEIL - 0.1), (rise, cy - 0.2, CEIL - 0.04), (rise, cy - 0.2, CEIL + 0.05)], 0.06, lagging, bezier=True)
        # An upright and a separate overhead run, coupled at the elbow.
        elbow = (cx - 0.2, y1 - 0.1, CEIL - 0.08)
        tube([(cx - 0.2, y1 - 0.1, top), elbow], 0.035, iron)
        ball(*elbow, 0.044, 0.044, 0.044, iron)
        tube([elbow, (rise + 0.1, y1 - 0.1, CEIL - 0.08), (rise + 0.1, y1 - 0.1, CEIL + 0.05)], 0.035, iron)
        for x in (-1.4, -0.2):
            ring(x, cy - 0.2, CEIL - 0.1, 0.065, 0.008, iron, (0, pi / 2, 0))
        with up_close():
            cyl(cx + 0.3, cy - 0.2, top + 0.4, 0.035, 0.08, brass, n=16)
            ring(cx + 0.3, cy - 0.26, top + 0.4, 0.07, 0.008, red_paint, (pi / 2, 0, 0), n=24)
            for k in range(4):
                a = k * tau / 4
                bar((cx + 0.3, cy - 0.26, top + 0.4), (cx + 0.3 + 0.07 * cos(a), cy - 0.26, top + 0.4 + 0.07 * sin(a)), 0.005, red_paint, n=6)


def coal_bin():
    x0, x1, y0, y1 = X0 + 0.04, -3.05, Y0 + 0.04, 1.4
    with item("coal"):
        h = 0.8
        for s in range(5):
            box(x1 - 0.02, (y0 + y1) / 2, FLOOR + 0.08 + s * 0.16, 0.04, y1 - y0, 0.15, pine, 0.004)
            box((x0 + x1) / 2, y1 - 0.02, FLOOR + 0.08 + s * 0.16, x1 - x0, 0.04, 0.15, pine, 0.004)
        box(x1 - 0.02, y1 - 0.02, FLOOR + h / 2, 0.07, 0.07, h, pine, 0.006)
        # A heap of coal against the wall, spilling forward.
        for i in range(70):
            a = (i * 0.618) % 1
            b = (i * 0.414) % 1
            x = x0 + 0.145 + a * (x1 - x0 - 0.325)
            y = y0 + 0.125 + b * (y1 - y0 - 0.29)
            peak = 0.55 * (1 - 0.6 * ((x - x0) / (x1 - x0))) * (1 - 0.4 * ((y - y0) / (y1 - y0)))
            r = 0.07 + 0.04 * ((i * 7) % 5) / 5
            ball(x, y, FLOOR + max(r, peak - 0.08 * ((i * 3) % 4)), r * 1.4, r * 1.2, r, coal)
        # Shovel leaning on the bin.
        tube([(x1 + 0.05, y1 - 0.3, FLOOR + 0.02), (x1 + 0.25, y1 - 0.3, FLOOR + 1.0)], 0.014, wood)
        box(x1 + 0.03, y1 - 0.3, FLOOR + 0.14, 0.22, 0.02, 0.24, iron, 0.01, (0, -0.2, 0))
    # The coal chute window, snowed over, high in the west wall.
    with item("chute"):
        wy, wz = 1.0, CEIL - 0.35
        box(X0 + 0.035, wy, wz, 0.06, 0.6, 0.36, oak, 0.006)
        box(X0 + 0.055, wy, wz, 0.02, 0.5, 0.26, snowglass)
        box(X0 + 0.075, wy, wz, 0.02, 0.02, 0.26, oak, 0.003)
    light((X0 - 0.5, wy, wz), 18, "a5bde6", 0.4, (-3.2, 1.2, FLOOR), 0.3)


def ladder():
    """Iron-runged ladder fixed under the trapdoor, against its north edge."""
    tx0, tx1, ty0, ty1 = TRAP
    cx = (tx0 + tx1) / 2
    y = ty1 - 0.04
    with item("cellar-ladder"):
        for s in (-1, 1):
            box(cx + s * 0.22, y, (FLOOR + 0.125) / 2, 0.05, 0.06, 0.125 - FLOOR, pine, 0.006)
        z = FLOOR + 0.28
        while z < 0.15:
            cyl(cx, y - 0.01, z, 0.016, 0.44, iron, (0, pi / 2, 0), n=12)
            z += 0.28


def workbench():
    x0, x1 = -1.7, -0.3
    y0, y1 = 3.2, Y1 - 0.04
    top = FLOOR + 0.88
    with item("bench-olsen"):
        with group(((x0 + x1) / 2, (y0 + y1) / 2, FLOOR)):
            mark("table", w=x1 - x0, d=y1 - y0, h=top - FLOOR)
        box((x0 + x1) / 2, (y0 + y1) / 2, top - 0.03, x1 - x0, y1 - y0, 0.06, pine, 0.006)
        for x in (x0 + 0.05, x1 - 0.05):
            for y in (y0 + 0.05, y1 - 0.05):
                box(x, y, (FLOOR + top) / 2, 0.07, 0.07, top - FLOOR - 0.06, pine, 0.006)
        box((x0 + x1) / 2, (y0 + y1) / 2, FLOOR + 0.2, x1 - x0 - 0.1, y1 - y0 - 0.05, 0.03, pine, 0.004)
        # Pegboard with tools on the wall above.
        box((x0 + x1) / 2, Y1 - 0.02, top + 0.5, x1 - x0, 0.02, 0.7, cardboard)
        with up_close():
            bar((x0 + 0.2, Y1 - 0.05, top + 0.25), (x0 + 0.2, Y1 - 0.05, top + 0.6), 0.012, wood, n=8)
            box(x0 + 0.2, Y1 - 0.05, top + 0.62, 0.12, 0.03, 0.04, iron, 0.004)
            box(x0 + 0.5, Y1 - 0.04, top + 0.45, 0.06, 0.012, 0.4, steel, 0.002, (0, 0.1, 0))
            box(x0 + 0.5, Y1 - 0.05, top + 0.68, 0.1, 0.03, 0.1, wood, 0.006)
            bar((x0 + 0.8, Y1 - 0.05, top + 0.25), (x0 + 0.8, Y1 - 0.05, top + 0.55), 0.01, steel, n=8)
            ring(x0 + 0.8, Y1 - 0.05, top + 0.58, 0.03, 0.008, steel, (pi / 2, 0, 0), n=16)
            # Vice at the east end, an oil can and a can of nails.
            box(x1 - 0.12, y0 + 0.08, top + 0.07, 0.14, 0.16, 0.1, iron, 0.01)
            bar((x1 - 0.12, y0 - 0.02, top + 0.05), (x1 - 0.12, y0 - 0.1, top + 0.05), 0.008, steel, n=8)
            lathe(x0 + 1.0, y0 + 0.2, top, [(0, 0), (0.06, 0), (0.06, 0.08), (0.02, 0.12), (0.008, 0.22), (0, 0.22)], galvanised, 20)
            cyl(x0 + 0.65, y0 + 0.2, top + 0.06, 0.05, 0.12, galvanised, n=20)
            # Mr Olsen's tin mug.
            cyl(x0 + 0.35, y0 + 0.12, top + 0.045, 0.04, 0.09, enamel, n=20)
    with item("scale"), up_close(), group((x0 + 0.25, y0 + 0.2, top)):
        lathe(0, 0, 0, [(0, 0), (0.08, 0), (0.08, 0.02), (0.02, 0.04), (0.012, 0.3), (0, 0.3)], brass, 24)
        bar((-0.16, 0, 0.3), (0.16, 0, 0.3), 0.006, brass, n=8)
        for s in (-1, 1):
            for k in range(3):
                a = k * tau / 3
                bar((s * 0.16, 0, 0.3), (s * 0.16 + 0.05 * cos(a), 0.05 * sin(a), 0.14), 0.0015, brass, n=4)
            lathe(s * 0.16, 0, 0.12, [(0, 0), (0.07, 0.02), (0.075, 0.03), (0, 0.025)], brass, 24)
    # A high chair pulled up to the workbench.
    with item("olsen-chair"), group((-0.91, 2.78, FLOOR), rot=(0, 0, 3.06)):
        chair(0.55)
    # Calendar from the coal merchant.
    with item("cellar-calendar"):
        box(-0.15, Y1 - 0.015, top + 0.55, 0.3, 0.01, 0.4, paper)
        text("HOLLOW COUNTY COAL", -0.15, Y1 - 0.021, top + 0.7, 0.025, ink_black, "Serif-Bold")
        text("FEBRUARY 1957", -0.15, Y1 - 0.021, top + 0.64, 0.02, red_paint, "Serif-Bold")
        for r in range(4):
            box(-0.15, Y1 - 0.021, top + 0.58 - r * 0.06, 0.24, 0.001, 0.002, ink_black, 0)


def records():
    """Steel shelving of school records along the east wall, one box a year,
    labelled on the front by the game."""
    y0, y1 = SHELF_Y
    with item("records"):
        for y in (y0 + 0.02, y1 - 0.02):
            for x in (SHELF_X + 0.02, X1 - 0.05):
                box(x, y, FLOOR + 1.0, 0.03, 0.03, 2.0, shelf_steel, 0.003)
        for z in (-2.5, -2.0, -1.5, -1.0, -0.62):
            box((SHELF_X + X1 - 0.03) / 2, (y0 + y1) / 2, z, X1 - SHELF_X - 0.05, y1 - y0, 0.02, shelf_steel, 0.003)
        for row, zb in enumerate(BOX_Z):
            for col, yc in enumerate(BOX_Y):
                m = cardboard if (row + col) % 3 else grey_board
                box((SHELF_X + X1) / 2 + 0.015, yc, zb + 0.14, 0.29, 0.5, 0.28, m, 0.008)
                box((SHELF_X + X1) / 2 + 0.015, yc, zb + 0.29, 0.30, 0.51, 0.03, m, 0.006)
                with up_close():
                    ring(SHELF_X + 0.06, yc, zb + 0.08, 0.02, 0.004, aged, (0, pi / 2, 0), n=12)
        # A few loose ledgers on the top.
        for i in range(4):
            box(SHELF_X + 0.2, 2.5 + i * 0.05, -0.47, 0.25, 0.04, 0.3, ink_black if i % 2 else oak, 0.004)


def gramophone():
    with item("gramophone"):
        from quay import crate

        crate(0.2, 0.92, FLOOR, 0.48, 0.1, stencil="DIST. 4", stencil_sub="MUSIC")
        with up_close(), group((0.2, 0.92, FLOOR + 0.48), rot=(0, 0, 0.4)):
            box(0, 0, 0.08, 0.34, 0.34, 0.16, wood, 0.01)
            cyl(0, 0, 0.165, 0.14, 0.01, black, n=40)
            cyl(0, 0, 0.172, 0.12, 0.004, horn_green, n=40)
            cyl(0, 0, 0.175, 0.04, 0.003, paper, n=24)
            cyl(0.13, 0.12, 0.19, 0.02, 0.05, brass, n=16)
            tube([(0.13, 0.12, 0.21), (0.08, 0.04, 0.22), (0.03, -0.01, 0.2)], 0.008, brass, bezier=True)
            box(0.17, 0, 0.1, 0.02, 0.02, 0.06, wood, 0.004)
            tube([(0.18, 0.0, 0.1), (0.22, 0.0, 0.1)], 0.006, brass)
            # The horn, turned on a lathe and tilted up and out.
            with group((0.1, 0.12, 0.24), rot=(-0.9, 0.0, 0.3)):
                lathe(0, 0, 0, [(0.015, 0), (0.02, 0.12), (0.04, 0.24), (0.08, 0.34), (0.16, 0.42), (0.2, 0.44), (0.19, 0.445), (0.15, 0.425), (0.07, 0.335), (0.03, 0.235), (0.012, 0.12), (0.01, 0)], horn_green, 40)
        # A stack of 78s in brown sleeves.
        for i in range(6):
            box(-0.265, 0.881, FLOOR + 0.005 + i * 0.01, 0.26, 0.26, 0.01, cardboard if i % 2 else paper, 0.002, (0, 0, 0.1 * i))


def odds():
    with item("bulb"), up_close():
        bar((-0.9, 2.8, -0.28), (-0.9, 2.8, -0.6), 0.004, black, n=6)
        cyl(-0.9, 2.8, -0.63, 0.02, 0.06, brass, n=16)
        ball(-0.9, 2.8, -0.7, 0.055, 0.055, 0.075, linen)
        bar((-0.88, 2.8, -0.64), (-0.88, 2.8, -0.95), 0.002, steel, n=4)
    with item("ashcan"):
        cyl(-2.55, 1.05, FLOOR + 0.3, 0.22, 0.6, galvanised, n=28)
        ring(-2.55, 1.05, FLOOR + 0.6, 0.22, 0.012, galvanised, n=28)
        for z in (0.15, 0.45):
            ring(-2.55, 1.05, FLOOR + z, 0.222, 0.008, galvanised, n=28)
    # The outside door to the coal yard, drifted shut.
    with group((0, Y0, FLOOR)):
        doors.hang(*YARD, "cellar-door", y=0.02, swing=-pi / 2, into=-1, m=pine, builder=doors.braced)
        # A ribbon of snow, blown under the plank door from the yard.
        with item("cellar-door"):
            # One low tapered drift along the sill with two soft heaps,
            # not a row of beads.
            mid = (YARD[0] + YARD[1]) / 2
            ball(mid, 0.075, 0.011, (YARD[1] - YARD[0]) * 0.47, 0.05, 0.014, cream)
            for dx, r in ((-0.22, 0.07), (0.18, 0.09)):
                ball(mid + dx, 0.085, 0.017, r, 0.045, 0.02, cream)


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
