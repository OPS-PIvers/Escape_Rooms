"""The media center's shell: carpet and vinyl, drop ceiling and LED panels,
block-tile and painted walls, the west windows, the half wall and the
classroom wing east of it with its own windows, the main doors, the staff
door, the book drop and the two glass-fronted study rooms."""

from math import pi

from studio import box, cyl, group, item, light, text

from shared import (
    DOOR_A,
    DOOR_B,
    HEIGHT,
    MAIN,
    OPEN_H,
    PART,
    ROOM_A,
    ROOM_B,
    SILL_IN,
    STUDY_Y,
    VINYL,
    WALL,
    WEST_HEAD,
    WEST_SILL,
    WEST_WIN,
    X0,
    X1,
    Y0,
    Y1,
    COLUMN,
    EAST_WIN,
    HALF_T,
    HALF_Y0,
    WING_X1,
    alu,
    black_plastic,
    chrome,
    door_oak,
    laminate,
    exit_glow,
    frame_grey,
    led,
    paint,
    tiled,
    trim_grey,
    wall_face,
)

# Which LED panels exist: (x index, y index) on the 0.61 m grid, 2x4 panels.
PANEL_A = (-14, -10, -6, -2, 2, 6, 10, 16, 20, 24)
PANEL_B = (-9, -5, -1, 3, 7)
G = 0.61


def wall(length, holes, *, tile=False, base=True):
    """A wall along local x from -length/2 to length/2, its room face at
    y = 0 facing -Y, solid behind. holes: (x0, x1, z0, z1)."""
    half = length / 2
    cursor = -half
    spans = []
    for a, b, lo, hi in sorted(holes):
        if a > cursor:
            spans.append((cursor, a))
        # Above and below the opening.
        box((a + b) / 2, WALL / 2, (hi + HEIGHT) / 2, b - a, WALL, HEIGHT - hi, paint, 0)
        if lo > 0:
            box((a + b) / 2, WALL / 2, lo / 2, b - a, WALL, lo, paint, 0)
            if tile:
                wall_face(a, b, 0, lo, -0.002, -1, "tile", 1.22, -half)
        if tile:
            wall_face(a, b, hi, HEIGHT, -0.002, -1, "tile", 1.22, -half)
        cursor = b
    if cursor < half:
        spans.append((cursor, half))
    for a, b in spans:
        box((a + b) / 2, WALL / 2, HEIGHT / 2, b - a, WALL, HEIGHT, paint, 0)
        if tile:
            wall_face(a, b, 0, HEIGHT, -0.002, -1, "tile", 1.22, -half)
        elif base:
            box((a + b) / 2, -0.006, 0.05, b - a, 0.012, 0.1, trim_grey, 0.001)


def floors():
    with item("building"):
        # Carpet tiles a metre square, each turned a random quarter, so the
        # long seams run off in all directions like the real floor.
        def turn(i, j):
            return (i * 7 + j * 13 + (i * j) % 5) % 4

        vx0, vx1, vy0, vy1 = VINYL
        tiled(X0, vx0, Y0, Y1, 0, 1.0, "carpet", rotate=turn)
        tiled(vx0, vx1, Y0, vy0, 0, 1.0, "carpet", rotate=turn)
        tiled(vx0, vx1, vy1, Y1, 0, 1.0, "carpet", rotate=turn)
        tiled(vx0, vx1, vy0, vy1, 0.001, 1.22, "vinyl")
        # A metal edge strip where carpet meets vinyl.
        box(vx0, (vy0 + vy1) / 2, 0.003, 0.03, vy1 - vy0, 0.006, alu, 0.001)
        box((vx0 + vx1) / 2, vy0, 0.003, vx1 - vx0, 0.03, 0.006, alu, 0.001)
        box((vx0 + vx1) / 2, vy1, 0.003, vx1 - vx0, 0.03, 0.006, alu, 0.001)
        # Study rooms.
        tiled(ROOM_A[0], ROOM_B[1], Y1, STUDY_Y, 0, 1.0, "carpet", rotate=turn)
        # The classroom wing.
        tiled(X1, WING_X1, Y0, Y1, 0, 1.0, "carpet", rotate=turn)
        # The slab under everything, so nothing shows through gaps.
        box(0, 1.4, -0.06, X1 - X0 + 0.6, STUDY_Y - Y0 + 0.6, 0.1, trim_grey, 0)
        box((X1 + WING_X1) / 2, 0, -0.06, WING_X1 - X1 + 0.6, Y1 - Y0 + 0.6, 0.1, trim_grey, 0)


def ceilings():
    with item("building"):
        tiled(X0, X1, Y0, Y1, HEIGHT, 2 * G, "ceiling", face=-1)
        tiled(ROOM_A[0], ROOM_B[1], Y1, STUDY_Y, HEIGHT, 2 * G, "ceiling", face=-1)
        tiled(X1, WING_X1, Y0, Y1, HEIGHT, 2 * G, "ceiling", face=-1)
        box(0, 1.4, HEIGHT + 0.08, X1 - X0 + 0.6, STUDY_Y - Y0 + 0.6, 0.1, paint, 0)
        box((X1 + WING_X1) / 2, 0, HEIGHT + 0.08, WING_X1 - X1 + 0.6, Y1 - Y0 + 0.6, 0.1, paint, 0)
    # Every 2x4 LED troffer is on: it's the middle of a school day.
    with item("lights"):
        for a in PANEL_A:
            for b in PANEL_B:
                panel((a + 0.5) * G, (b + 1) * G)
        # One in each study room.
        panel((ROOM_A[0] + ROOM_A[1]) / 2, 7.4, power=34)
        panel((ROOM_B[0] + ROOM_B[1]) / 2, 7.4, power=34)


def panel(x, y, power=52):
    box(x, y, HEIGHT - 0.012, G - 0.02, 2 * G - 0.02, 0.024, alu, 0.002)
    box(x, y, HEIGHT - 0.026, G - 0.07, 2 * G - 0.07, 0.006, led, 0)
    light((x, y, HEIGHT - 0.06), power, "fff3e3", G - 0.08, (x, y, 0), 2 * G - 0.08)


def storefront(x0, x1, z0, z1, mullions=(), depth=0.1, m=frame_grey, w=0.05):
    """A grey aluminium frame around a glazed opening along local x, room
    face at y = 0. The glass itself is drawn live by the game."""
    for x in (x0 + w / 2, x1 - w / 2, *mullions):
        box(x, depth / 2 - 0.01, (z0 + z1) / 2, w, depth, z1 - z0, m, 0.002)
    for z in (z0 + w / 2, z1 - w / 2):
        box((x0 + x1) / 2, depth / 2 - 0.01, z, x1 - x0, depth, w, m, 0.002)


def door_leaf(w, h, m=door_oak, glass=False, lever=1):
    """A door slab hinged at local x = 0, swinging into -Y, closed along +x.
    Lever on the far edge at 1.02 m, on the room side (-Y)."""
    if glass:
        for x in (0.03, w - 0.03):
            box(x, 0, h / 2, 0.06, 0.045, h, m, 0.003)
        box(w / 2, 0, h - 0.05, w, 0.045, 0.1, m, 0.003)
        box(w / 2, 0, 0.12, w, 0.045, 0.24, m, 0.003)
        # Push bars on both faces.
        for s in (-1, 1):
            box(w / 2, s * 0.07, 1.0, w - 0.16, 0.035, 0.05, chrome, 0.01)
            for x in (0.1, w - 0.1):
                box(x, s * 0.045, 1.0, 0.03, 0.05, 0.06, chrome, 0.005)
    else:
        box(w / 2, 0, h / 2, w - 0.006, 0.045, h - 0.006, m, 0.003)
        for s in (-1, 1):
            cyl(w - 0.07, s * 0.04, 1.02, 0.025, 0.02, chrome, rot=(pi / 2, 0, 0))
            box(w - 0.12, s * 0.06, 1.02, 0.12, 0.018, 0.018, chrome, 0.008)
        # Kick plate.
        box(w / 2, -0.024, 0.12, w - 0.04, 0.003, 0.22, alu, 0)


def north():
    holes = [
        (ROOM_A[0] + 0.2, DOOR_A[0] - 0.12, SILL_IN, OPEN_H),
        (DOOR_A[0], DOOR_A[1], 0, OPEN_H),
        (DOOR_B[0], DOOR_B[1], 0, OPEN_H),
        (DOOR_B[1] + 0.12, ROOM_B[1] - 0.2, SILL_IN, OPEN_H),
    ]
    with item("building"), group((0, Y1, 0)):
        wall(X1 - X0, holes)
        a0, a1 = holes[0][:2]
        storefront(a0, a1, SILL_IN, OPEN_H, [a0 + (a1 - a0) * k / 3 for k in (1, 2)])
        b0, b1 = holes[3][:2]
        storefront(b0, b1, SILL_IN, OPEN_H, [(b0 + b1) / 2])
        for d0, d1 in (DOOR_A, DOOR_B):
            storefront(d0 - 0.05, d1 + 0.05, 0, OPEN_H + 0.05)
        # Sills.
        for a, b, lo, _ in (holes[0], holes[3]):
            box((a + b) / 2, WALL / 2, lo - 0.01, b - a, WALL + 0.04, 0.02, frame_grey, 0.002)
    # Door A is locked; door B stands open.
    with item("door-a"), group((DOOR_A[1] - 0.02, Y1 + 0.03, 0), rot=(0, 0, pi)):
        door_leaf(DOOR_A[1] - DOOR_A[0] - 0.05, OPEN_H - 0.02)
    with item("door-b"), group((DOOR_B[0] + 0.02, Y1 + 0.03, 0), rot=(0, 0, -1.25)):
        door_leaf(DOOR_B[1] - DOOR_B[0] - 0.05, OPEN_H - 0.02)
    # Study room partitions and back wall.
    with item("building"):
        for x in (ROOM_A[0] - PART / 2, (ROOM_A[1] + ROOM_B[0]) / 2, ROOM_B[1] + PART / 2):
            box(x, (Y1 + STUDY_Y) / 2 + WALL / 2, HEIGHT / 2, PART, STUDY_Y - Y1 - WALL, HEIGHT, paint, 0)
        box((ROOM_A[0] + ROOM_B[1]) / 2, STUDY_Y + PART / 2, HEIGHT / 2, ROOM_B[1] - ROOM_A[0] + 2 * PART, PART, HEIGHT, paint, 0)
        for x0, x1 in (ROOM_A, ROOM_B):
            box((x0 + x1) / 2, STUDY_Y - 0.006, 0.05, x1 - x0, 0.012, 0.1, trim_grey, 0.001)
            for x in (x0 + 0.006, x1 - 0.006):
                box(x, (Y1 + STUDY_Y) / 2 + WALL / 2, 0.05, 0.012, STUDY_Y - Y1 - WALL, 0.1, trim_grey, 0.001)


def south():
    holes = [
        (-MAIN[1] - 0.25, -MAIN[0], 0, OPEN_H + 0.3),
        (-2.2, -1.8, 0.92, 1.06),
        (-7.25, -6.25, 0, OPEN_H + 0.04),
    ]
    with item("building"), group((0, Y0, 0), rot=(0, 0, pi)):
        wall(X1 - X0, holes, tile=True)
        # Main doors: a pair of glass doors and a sidelight, transom above.
        x0, x1 = holes[0][:2]
        storefront(x0, x1, 0, OPEN_H + 0.3, [x0 + 0.25, x1 - 0.95 * 2 - 0.02], depth=0.14)
        box((x0 + x1) / 2 + 0.12, 0.06, OPEN_H + 0.02, x1 - x0 - 0.25, 0.14, 0.06, frame_grey, 0.002)
        # Book drop: a steel chute through the wall into a bin.
        storefront(-2.2, -1.8, 0.92, 1.06, depth=0.24, m=alu, w=0.02)
        box(-2.0, -0.02, 1.08, 0.5, 0.05, 0.03, alu, 0.004)
        # Staff door frame.
        storefront(-7.25, -6.25, 0, OPEN_H + 0.04, depth=0.16)
        # Corridor beyond the main doors, lit by its own panels.
        box(0, 3.2, -0.02, 6, 6, 0.04, trim_grey, 0)
        box(0, 3.2, HEIGHT, 6, 6, 0.04, paint, 0)
        box(0, 4.2, HEIGHT / 2, 6, 0.1, HEIGHT, paint, 0)
        for x in (-3, 3):
            box(x, 3.2, HEIGHT / 2, 0.1, 6, HEIGHT, paint, 0)
        light((0, 2.0, HEIGHT - 0.1), 30, "eef2ff", 0.6, (0, 2.0, 0), 1.2)
    # The pair hinge on their outer edges and meet in the middle.
    with item("door-l"), group((MAIN[0] + 0.02, Y0 - 0.07, 0)):
        door_leaf(0.92, OPEN_H + 0.26, frame_grey, glass=True)
    with item("door-r"), group((MAIN[1] - 0.02, Y0 - 0.07, 0), rot=(0, 0, pi)):
        door_leaf(0.92, OPEN_H + 0.26, frame_grey, glass=True)
    with item("staff-door"), group((7.23, Y0 - 0.04, 0), rot=(0, 0, pi)):
        door_leaf(0.96, OPEN_H, door_oak)
    # Lit EXIT sign over the main doors and over the staff door.
    for x in (0.0, 6.75):
        with item("exit-sign"), group((x, Y0 + 0.08, OPEN_H + 0.5)):
            box(0, 0, 0, 0.34, 0.05, 0.17, black_plastic, 0.006)
            box(0, -0.026, 0, 0.3, 0.004, 0.13, exit_glow, 0)
            text("EXIT", 0, -0.03, 0, 0.09, black_plastic, "Sans-Bold")


def west():
    y0, y1 = WEST_WIN
    with item("building"), group((X0, 0, 0), rot=(0, 0, pi / 2)):
        wall(Y1 - Y0, [(y0, y1, WEST_SILL, WEST_HEAD)], tile=True)
        storefront(y0, y1, WEST_SILL, WEST_HEAD, [y0 + 1.55, y0 + 2.15], depth=0.16, m=frame_grey, w=0.06)
        box((y0 + y1) / 2, 0.06, WEST_SILL - 0.01, y1 - y0, 0.18, 0.03, laminate, 0.004)
        # Roller shade, rolled up, in its cassette.
        box((y0 + y1) / 2, -0.06, WEST_HEAD + 0.08, y1 - y0, 0.1, 0.1, frame_grey, 0.01)
    # Daylight through the glass, cool and soft.
    light((X0 - 0.4, (y0 + y1) / 2, 1.7), 110, "dfe9ff", 2.6, (X0 + 4, (y0 + y1) / 2, 0.6), 1.4)


def east():
    """The half wall between the circulation area and the classroom, then
    the classroom wing: its own north, south and window walls."""
    with item("building"):
        y = (HALF_Y0 + Y1) / 2
        box(X1 + HALF_T / 2, y, HEIGHT / 2, HALF_T, Y1 - HALF_Y0, HEIGHT, paint, 0.004)
        for x in (X1 - 0.006, X1 + HALF_T + 0.006):
            box(x, y, 0.05, 0.012, Y1 - HALF_Y0, 0.1, trim_grey, 0.001)
        box(X1 + HALF_T / 2, HALF_Y0 - 0.006, 0.05, HALF_T + 0.024, 0.012, 0.1, trim_grey, 0.001)
    span = WING_X1 - X1
    with item("building"), group(((X1 + WING_X1) / 2, Y1, 0)):
        wall(span, [], tile=True)
    with item("building"), group(((X1 + WING_X1) / 2, Y0, 0), rot=(0, 0, pi)):
        wall(span, [], tile=True)
    # Facing west, local x runs south: the window spans flip sign.
    y0, y1 = -EAST_WIN[1], -EAST_WIN[0]
    with item("building"), group((WING_X1, 0, 0), rot=(0, 0, -pi / 2)):
        wall(Y1 - Y0, [(y0, y1, WEST_SILL, WEST_HEAD)], tile=True)
        storefront(y0, y1, WEST_SILL, WEST_HEAD, [y0 + 1.25, y0 + 1.85], depth=0.16, m=frame_grey, w=0.06)
        box((y0 + y1) / 2, 0.06, WEST_SILL - 0.01, y1 - y0, 0.18, 0.03, laminate, 0.004)
        box((y0 + y1) / 2, -0.06, WEST_HEAD + 0.08, y1 - y0, 0.1, 0.1, frame_grey, 0.01)
    cy = sum(EAST_WIN) / 2
    light((WING_X1 + 0.4, cy, 1.7), 110, "dfe9ff", 2.6, (WING_X1 - 4, cy, 0.6), 1.4)


def column():
    x, y = COLUMN
    with item("building"):
        box(x, y, HEIGHT / 2, 0.44, 0.44, HEIGHT, paint, 0.006)
        box(x, y, 0.05, 0.456, 0.456, 0.1, trim_grey, 0.002)


def build():
    floors()
    ceilings()
    north()
    south()
    west()
    east()
    column()
