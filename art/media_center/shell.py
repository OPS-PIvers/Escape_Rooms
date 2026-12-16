"""The media center's shell, laid out from the teacher's floor plan: carpet
and vinyl, drop ceiling and LED panels, block-tile and painted walls, the
office fronts along the west side (Study Rooms A and B and three staff
offices), the half wall between the desk and the classroom, the
classroom's north windows and the main doors in the south wall.

front() is modelled in the turned frame (see shared.py) and stage.py
builds it inside the quarter turn; everything else here is in the plan
frame."""

from math import pi

from studio import box, cyl, group, item, light, material, text, tube

from shared import (
    DOOR_A,
    DOOR_B,
    DOOR_NORTH,
    HALF_CAF,
    SE_OFFICE,
    SOUTH_ROOMS,
    SOUTH_Y,
    FRONT,
    HALF_T,
    HALF_X,
    HALF_Y0,
    HEIGHT,
    MAIN,
    EAST,
    NORTH_WIN,
    OFFICES,
    OPEN_H,
    PART,
    PLAN_VINYL,
    PLAN_X0,
    PLAN_X1,
    PLAN_Y0,
    PLAN_Y1,
    ROOM_A,
    ROOM_B,
    SILL_IN,
    STUDY_Y,
    WALL,
    WEST_HEAD,
    WEST_SILL,
    Y1,
    alu,
    black_plastic,
    chrome,
    door_oak,
    exit_glow,
    frame_grey,
    laminate,
    led,
    paint,
    tiled,
    trim_grey,
    wall_face,
)

G = 0.61
steel_door = material("Door steel", "8d9094", 0.42, 0.3)
sign_red = material("Sign red", "c11f26", 0.4)
office_led = material("Office LED lens", "ffffff", 0.3, emit=("fff6ea", 5.5))
# The offices reach back to the turned STUDY_Y: plan x from -STUDY_Y,
# moved EAST with the rest of the office column.
OFFICE_X0 = -STUDY_Y + EAST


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


def turn(i, j):
    return (i * 7 + j * 13 + (i * j) % 5) % 4


def floors():
    with item("building"):
        # Carpet tiles a metre square, each turned a random quarter, so the
        # long seams run off in all directions like the real floor.
        vx0, vx1, vy0, vy1 = PLAN_VINYL
        tiled(PLAN_X0, PLAN_X1, PLAN_Y0, vy0, 0, 1.0, "carpet", rotate=turn)
        tiled(PLAN_X0, vx0, vy0, PLAN_Y1, 0, 1.0, "carpet", rotate=turn)
        tiled(vx1, PLAN_X1, vy0, PLAN_Y1, 0, 1.0, "carpet", rotate=turn)
        tiled(vx0, vx1, vy0, vy1, 0.001, 1.22, "vinyl")
        box(vx0, (vy0 + vy1) / 2, 0.003, 0.03, vy1 - vy0, 0.006, alu, 0.001)
        box((vx0 + vx1) / 2, vy0, 0.003, vx1 - vx0, 0.03, 0.006, alu, 0.001)
        # The offices and study rooms.
        tiled(OFFICE_X0, PLAN_X0, FRONT[0], PLAN_Y1, 0, 1.0, "carpet", rotate=turn)
        # The Half Caf and Conference Room B (seen through its window).
        hx0, hx1, hy0, hy1 = HALF_CAF
        tiled(hx0, hx1, hy0, hy1, 0, 1.0, "carpet", rotate=turn)
        tiled(SOUTH_ROOMS[0][0], SOUTH_ROOMS[0][1], SOUTH_Y, PLAN_Y0, 0, 1.0, "carpet", rotate=turn)
        # The slab under everything, so nothing shows through gaps.
        x0, x1, y0, y1 = OFFICE_X0, PLAN_X1, hy0, PLAN_Y1
        box((x0 + x1) / 2, (y0 + y1) / 2, -0.06, x1 - x0 + 0.6, y1 - y0 + 0.6, 0.1, trim_grey, 0)


def ceilings():
    hx0, hx1, hy0, hy1 = HALF_CAF
    with item("building"):
        tiled(OFFICE_X0, PLAN_X1, PLAN_Y0, PLAN_Y1, HEIGHT, 2 * G, "ceiling", face=-1)
        tiled(hx0, hx1, hy0, hy1, HEIGHT, 2 * G, "ceiling", face=-1)
        tiled(SOUTH_ROOMS[0][0], SOUTH_ROOMS[0][1], SOUTH_Y, PLAN_Y0, HEIGHT, 2 * G, "ceiling", face=-1)
        x0, x1, y0, y1 = OFFICE_X0, PLAN_X1, hy0, PLAN_Y1
        box((x0 + x1) / 2, (y0 + y1) / 2, HEIGHT + 0.08, x1 - x0 + 0.6, y1 - y0 + 0.6, 0.1, paint, 0)
    # Every 2x4 LED troffer is on: it's the middle of a school day. They run
    # north-south on the 0.61 m grid, every fourth column and row.
    from shared import PILLARS, COLUMN

    posts = [*PILLARS, (-COLUMN[1], COLUMN[0])]
    with item("lights"):
        for a in range(-16, 26, 4):
            for b in range(-28, 15, 4):
                x, y = (a + 0.5) * G, (b + 1) * G
                main = PLAN_X0 + 0.5 < x < PLAN_X1 - 0.4 and PLAN_Y0 + 0.7 < y < PLAN_Y1 - 0.7 and abs(x - HALF_X) > 0.5
                main = main and not (x > SE_OFFICE[0] - 0.4 and y < SE_OFFICE[1] + 0.7)
                caf = hx0 + 0.5 < x < hx1 - 0.4 and hy0 + 0.7 < y < hy1 - 0.3
                clear = all(abs(x - px) > 0.6 or abs(y - py) > 0.9 for px, py in posts)
                if (main or caf) and clear:
                    panel(x, y)
        # One in each office and study room. The walk-in office's is on its
        # own switch (stage.py), so its lens can go dark with it.
        for k, (a, b) in enumerate((ROOM_A, ROOM_B, *OFFICES)):
            if k == 3:
                continue
            panel(-(STUDY_Y + Y1) / 2 + EAST, (a + b) / 2, power=34)
        # Conference Room B.
        a, b = SOUTH_ROOMS[0]
        panel((a + b) / 2, (SOUTH_Y + PLAN_Y0) / 2, power=34)
    with item("office-light"):
        a, b = OFFICES[1]
        panel(-(STUDY_Y + Y1) / 2 + EAST, (a + b) / 2, power=40, lens=office_led)


def panel(x, y, power=52, lens=None):
    box(x, y, HEIGHT - 0.012, G - 0.02, 2 * G - 0.02, 0.024, alu, 0.002)
    box(x, y, HEIGHT - 0.026, G - 0.07, 2 * G - 0.07, 0.006, lens or led, 0)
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


def front():
    """The office fronts (turned frame: the wall along y = Y1 facing -Y,
    rooms behind it): Study Rooms A and B with their glass and doors, and
    three staff offices with a door and a window each."""
    a0, a1 = FRONT
    mid = (a0 + a1) / 2
    # Study Room A (Conference Room A) and B (Conference Room C) have their
    # doors at the north end and glass south of them.
    holes = [
        (ROOM_A[0] + 0.2, DOOR_A[0] - 0.12, SILL_IN, OPEN_H),
        (DOOR_A[0], DOOR_A[1], 0, OPEN_H),
        (DOOR_B[0], DOOR_B[1], 0, OPEN_H),
        (ROOM_B[0] + 0.2, DOOR_B[0] - 0.12, SILL_IN, OPEN_H),
    ]
    office_doors = []
    for k, (o0, o1) in enumerate(OFFICES):
        if k in DOOR_NORTH:
            door = (o1 - 1.05, o1 - 0.15)
            holes.append((o0 + 0.2, door[0] - 0.12, SILL_IN, OPEN_H))
        else:
            door = (o0 + 0.15, o0 + 1.05)
            holes.append((door[1] + 0.12, o1 - 0.2, SILL_IN, OPEN_H))
        office_doors.append(door)
        holes.append((*door, 0, OPEN_H))
    local = [(a - mid, b - mid, lo, hi) for a, b, lo, hi in holes]
    with item("building"), group((mid, Y1, 0)):
        wall(a1 - a0, local)
        for a, b, lo, hi in local:
            if lo > 0:
                n = max(1, round((b - a) / 1.0))
                storefront(a, b, lo, hi, [a + (b - a) * k / n for k in range(1, n)])
                box((a + b) / 2, WALL / 2, lo - 0.01, b - a, WALL + 0.04, 0.02, frame_grey, 0.002)
            else:
                storefront(a - 0.05, b + 0.05, 0, hi + 0.05)
    # Door A is locked; door B stands open; the staff offices are shut.
    with item("door-a"), group((DOOR_A[1] - 0.02, Y1 + 0.03, 0), rot=(0, 0, pi)):
        door_leaf(DOOR_A[1] - DOOR_A[0] - 0.05, OPEN_H - 0.02)
    with item("door-b"), group((DOOR_B[0] + 0.02, Y1 + 0.03, 0), rot=(0, 0, -1.25)):
        door_leaf(DOOR_B[1] - DOOR_B[0] - 0.05, OPEN_H - 0.02)
    for k, (d0, d1) in enumerate(office_doors):
        # The office you can walk into (the second) has its own door
        # (office.py hangs its coat hooks); the game swings it open and shut.
        if k == 1:
            # Hinged on its south jamb and filling the frame, so it shuts
            # tight and swings in against the south wall.
            with item("door-office"), group((d0 + 0.003, Y1 + 0.03, 0)):
                door_leaf(d1 - d0 - 0.006, OPEN_H - 0.006)
            continue
        with item("office-doors"):
            with group((d1 - 0.02, Y1 + 0.03, 0), rot=(0, 0, pi)):
                door_leaf(d1 - d0 - 0.05, OPEN_H - 0.02)
    # Partitions between the rooms and the back wall.
    with item("building"):
        bounds = sorted([ROOM_A, ROOM_B, *OFFICES])
        cuts = {bounds[0][0] - PART / 2, bounds[-1][1] + PART / 2}
        for (p0, p1), (q0, q1) in zip(bounds, bounds[1:]):
            cuts.add((p1 + q0) / 2)
        for x in cuts:
            box(x, (Y1 + STUDY_Y) / 2 + WALL / 2, HEIGHT / 2, PART, STUDY_Y - Y1 - WALL, HEIGHT, paint, 0)
        box(mid, STUDY_Y + PART / 2, HEIGHT / 2, a1 - a0 + 2 * PART, PART, HEIGHT, paint, 0)
        for x0, x1 in bounds:
            box((x0 + x1) / 2, STUDY_Y - 0.006, 0.05, x1 - x0, 0.012, 0.1, trim_grey, 0.001)


def outer():
    """The north, east and south walls (plan frame) and the half wall."""
    span_x = PLAN_X1 - OFFICE_X0
    mid_x = (OFFICE_X0 + PLAN_X1) / 2
    # North wall: block tile, the classroom's windows east of the screen.
    w0, w1 = NORTH_WIN
    with item("building"), group((mid_x, PLAN_Y1, 0)):
        a, b = w0 - mid_x, w1 - mid_x
        e0, e1 = EXIT_DOOR[0] - mid_x, EXIT_DOOR[1] - mid_x
        wall(span_x, [(a, b, WEST_SILL, WEST_HEAD), (e0, e1, 0, OPEN_H + 0.04)], tile=True)
        storefront(e0, e1, 0, OPEN_H + 0.04, depth=0.2, m=frame_grey, w=0.05)
        storefront(a, b, WEST_SILL, WEST_HEAD, [a + 1.2, a + 1.8], depth=0.16, m=frame_grey, w=0.06)
        box((a + b) / 2, 0.06, WEST_SILL - 0.01, b - a, 0.18, 0.03, laminate, 0.004)
        box((a + b) / 2, -0.06, WEST_HEAD + 0.08, b - a, 0.1, 0.1, frame_grey, 0.01)
    light(((w0 + w1) / 2, PLAN_Y1 + 0.4, 1.7), 110, "dfe9ff", 2.6, ((w0 + w1) / 2, PLAN_Y1 - 4, 0.6), 1.4)
    emergency_exit()
    # East wall: block tile, three bays of windows along its south part
    # behind the booths and lounge chairs (the photos), tile piers between.
    ey0 = SE_OFFICE[1]
    mid_y = (ey0 + PLAN_Y1) / 2
    with item("building"), group((PLAN_X1, mid_y, 0), rot=(0, 0, -pi / 2)):
        # Local x runs south here: a plan y maps to local mid_y - y.
        holes = [(mid_y - y1, mid_y - y0, WEST_SILL, WEST_HEAD) for y0, y1 in EAST_WIN]
        wall(PLAN_Y1 - ey0, holes, tile=True)
        for a, b, lo, hi in holes:
            storefront(a, b, lo, hi, [(a + b) / 2], depth=0.16, m=frame_grey, w=0.06)
            box((a + b) / 2, 0.06, lo - 0.01, b - a, 0.18, 0.03, laminate, 0.004)
            # Grey roller blinds, pulled a third of the way down.
            box((a + b) / 2, 0.1, hi - 0.06, b - a + 0.06, 0.12, 0.12, frame_grey, 0.01)
            box((a + b) / 2, 0.08, hi - 0.06 - 0.3, b - a - 0.04, 0.006, 0.6, trim_grey, 0.001)
            box((a + b) / 2, 0.075, hi - 0.06 - 0.6, b - a - 0.04, 0.02, 0.025, frame_grey, 0.004)
    for y0, y1 in EAST_WIN:
        light((PLAN_X1 + 0.4, (y0 + y1) / 2, 1.7), 70, "dfe9ff", 2.0, (PLAN_X1 - 4, (y0 + y1) / 2, 0.6), 1.2)
    # The south rooms, the corner office and the Half Caf.
    south()
    half_caf_walls()
    # The half wall, full height, from the north wall to the desk's front.
    with item("building"):
        y = (HALF_Y0 + PLAN_Y1) / 2
        box(HALF_X + HALF_T / 2, y, HEIGHT / 2, HALF_T, PLAN_Y1 - HALF_Y0, HEIGHT, paint, 0.004)
        for x in (HALF_X - 0.006, HALF_X + HALF_T + 0.006):
            box(x, y, 0.05, 0.012, PLAN_Y1 - HALF_Y0, 0.1, trim_grey, 0.001)
        box(HALF_X + HALF_T / 2, HALF_Y0 - 0.006, 0.05, HALF_T + 0.024, 0.012, 0.1, trim_grey, 0.001)


EXIT_DOOR = (5.6, 6.55)  # the classroom's emergency exit, plan x
EAST_WIN = ((-6.3, -4.15), (-3.75, -1.6), (-1.2, 0.95))  # east windows behind the lounge chairs, plan y


def emergency_exit():
    """A steel emergency exit door in the north wall between the half wall
    and the display: closed, a panic bar across it, a red EMERGENCY EXIT
    ONLY / ALARM WILL SOUND sign and the alarm box above the bar, a lit
    exit sign over the frame."""
    x0, x1 = EXIT_DOOR
    w = x1 - x0 - 0.1
    h = OPEN_H - 0.02
    with item("exit-door"), group((x0 + 0.05, PLAN_Y1 + 0.03, 0)):
        box(w / 2, 0, h / 2 + 0.01, w - 0.006, 0.045, h - 0.006, steel_door, 0.004)
        # Panic bar: a housing at the hinge end, the push pad across.
        box(w / 2 + 0.02, -0.05, 0.98, w - 0.16, 0.05, 0.075, alu, 0.012)
        box(w / 2 + 0.02, -0.078, 0.98, w - 0.3, 0.012, 0.05, black_plastic, 0.006)
        for x in (0.09, w - 0.05):
            box(x, -0.04, 0.98, 0.08, 0.035, 0.1, alu, 0.01)
        # The sign on the door.
        box(w / 2, -0.024, 1.45, 0.5, 0.004, 0.24, sign_red, 0.002)
        for z, label, size in ((1.52, "EMERGENCY EXIT ONLY", 0.034), (1.45, "ALARM WILL SOUND", 0.045), (1.38, "PUSH UNTIL ALARM SOUNDS", 0.022)):
            text(label, w / 2, -0.027, z, size, laminate, "Sans-Bold")
        # The alarm box on the door above the bar.
        box(w - 0.2, -0.045, 1.18, 0.24, 0.05, 0.11, laminate, 0.008)
        box(w - 0.12, -0.071, 1.18, 0.03, 0.004, 0.03, sign_red, 0.002)
        text("ALARMED", w - 0.24, -0.071, 1.18, 0.02, sign_red, "Sans-Bold")
        cyl(w - 0.3, -0.07, 1.18, 0.008, 0.006, alu, rot=(pi / 2, 0, 0), n=12)
        # Hinges and the closer on top.
        for z in (0.3, 1.1, 1.85):
            cyl(-0.01, -0.02, z, 0.01, 0.1, alu, n=12)
        box(0.3, -0.05, h - 0.08, 0.34, 0.06, 0.07, alu, 0.01)
        tube([(0.45, -0.08, h - 0.08), (0.62, -0.1, h - 0.02)], 0.008, alu)
    with item("exit-sign"), group(((x0 + x1) / 2, PLAN_Y1 - 0.08, OPEN_H + 0.3)):
        box(0, 0, 0, 0.34, 0.05, 0.17, black_plastic, 0.006)
        box(0, -0.026, 0, 0.3, 0.004, 0.13, exit_glow, 0)
        text("EXIT", 0, -0.03, 0, 0.09, black_plastic, "Sans-Bold")


def _wall_x(x0, x1, y, holes, faces=-1, tile=False):
    """A wall along plan x from x0 to x1 whose room face is at y, facing
    -Y (faces=-1, the room south of it) or +Y (faces=1). holes in plan x."""
    mid = (x0 + x1) / 2
    if faces < 0:
        with group((mid, y, 0)):
            wall(x1 - x0, [(a - mid, b - mid, lo, hi) for a, b, lo, hi in holes], tile=tile)
    else:
        with group((mid, y, 0), rot=(0, 0, pi)):
            wall(x1 - x0, [(mid - b, mid - a, lo, hi) for a, b, lo, hi in holes], tile=tile)


def _wall_y(y0, y1, x, holes, faces=1, tile=False):
    """A wall along plan y whose room face is at x, facing +X (faces=1) or
    -X. holes in plan y."""
    mid = (y0 + y1) / 2
    if faces > 0:
        # Local x runs north: plan y maps to local y - mid.
        with group((x, mid, 0), rot=(0, 0, -pi / 2 + pi)):
            wall(y1 - y0, [(a - mid, b - mid, lo, hi) for a, b, lo, hi in holes], tile=tile)
    else:
        with group((x, mid, 0), rot=(0, 0, -pi / 2)):
            wall(y1 - y0, [(mid - b, mid - a, lo, hi) for a, b, lo, hi in holes], tile=tile)


def _room_sign(x, y, label, rz=0):
    with group((x, y, 1.62), rot=(0, 0, rz)):
        box(0, -0.008, 0, 0.36, 0.012, 0.12, frame_grey, 0.003)
        text(label, 0, -0.016, 0, 0.045, laminate, "Sans-Bold")


SOUTH_DOORS = ((1.85, 2.75), (8.12, 8.95))  # Conference Room B, the office
SE_DOOR = (12.1, 13.0)
CONF_B_WIN = (3.2, 7.4)


def south():
    """The south rooms' front wall: Conference Room B with its door and a
    long window, the office beside it; the corner office's walls and door.
    The doors are shut."""
    (b0, b1), (o0, o1) = SOUTH_ROOMS
    sx, sy = SE_OFFICE
    holes = [(*SOUTH_DOORS[0], 0, OPEN_H), (*SOUTH_DOORS[1], 0, OPEN_H), (*CONF_B_WIN, SILL_IN, OPEN_H)]
    with item("building"):
        _wall_x(b0, sx, PLAN_Y0, holes, faces=1)
        # The corner office: its north wall (door) and west wall.
        _wall_x(sx, PLAN_X1, sy, [(*SE_DOOR, 0, OPEN_H)], faces=1)
        _wall_y(PLAN_Y0, sy, sx, [], faces=-1)
        # The south rooms' back wall and partitions (beyond the doors).
        box((b0 + o1) / 2, SOUTH_Y - WALL / 2, HEIGHT / 2, o1 - b0, WALL, HEIGHT, paint, 0)
        box(b1, (SOUTH_Y + PLAN_Y0) / 2, HEIGHT / 2, PART, PLAN_Y0 - SOUTH_Y, HEIGHT, paint, 0)
        box(o1 + PART / 2, (SOUTH_Y + PLAN_Y0) / 2, HEIGHT / 2, PART, PLAN_Y0 - SOUTH_Y, HEIGHT, paint, 0)
        for a, b in SOUTH_DOORS:
            with group((0, PLAN_Y0, 0)):
                with group((0, 0, 0), rot=(0, 0, pi)):
                    storefront(-b - 0.05, -a + 0.05, 0, OPEN_H + 0.05)
        with group((0, sy, 0), rot=(0, 0, pi)):
            storefront(-SE_DOOR[1] - 0.05, -SE_DOOR[0] + 0.05, 0, OPEN_H + 0.05)
        a, b = CONF_B_WIN
        with group((0, PLAN_Y0, 0), rot=(0, 0, pi)):
            storefront(-b, -a, SILL_IN, OPEN_H, [-b + (b - a) * k / 4 for k in range(1, 4)])
            box(-(a + b) / 2, WALL / 2, SILL_IN - 0.01, b - a, WALL + 0.04, 0.02, frame_grey, 0.002)
        _room_sign(SOUTH_DOORS[0][1] + 0.3, PLAN_Y0 + 0.01, "CONFERENCE B", pi)
        _room_sign(SOUTH_DOORS[1][1] + 0.3, PLAN_Y0 + 0.01, "STAFF ONLY", pi)
    for (a, b), name in zip(SOUTH_DOORS, ("office-doors", "staff-door")):
        with item(name), group((a + 0.02, PLAN_Y0 + 0.03, 0)):
            door_leaf(b - a - 0.05, OPEN_H - 0.02)
    with item("office-doors"), group((SE_DOOR[0] + 0.02, sy + 0.03, 0)):
            door_leaf(SE_DOOR[1] - SE_DOOR[0] - 0.05, OPEN_H - 0.02)


def half_caf_walls():
    """The Half Caf, the cafeteria side of the media center: its west wall
    with the main doors in from the cafeteria corridor, its south wall
    behind the booths, its east wall (Conference Room B's west wall)."""
    hx0, hx1, hy0, hy1 = HALF_CAF
    m0, m1 = MAIN
    with item("building"):
        _wall_y(hy0, hy1, hx0, [(m0, m1, 0, OPEN_H + 0.3)], faces=1, tile=True)
        _wall_x(hx0, hx1, hy0, [], faces=1, tile=True)
        _wall_y(SOUTH_Y, hy1, hx1, [], faces=-1)
        box(hx1 + WALL / 2, (hy0 + SOUTH_Y) / 2, HEIGHT / 2, WALL, SOUTH_Y - hy0, HEIGHT, paint, 0)
        # The corridor beyond the main doors, lit by its own panels.
        c = (m0 + m1) / 2
        box(hx0 - 3.2, c, -0.02, 6, 6, 0.04, trim_grey, 0)
        box(hx0 - 3.2, c, HEIGHT, 6, 6, 0.04, paint, 0)
        box(hx0 - 4.2, c, HEIGHT / 2, 0.1, 6, HEIGHT, paint, 0)
        for y in (c - 3, c + 3):
            box(hx0 - 3.2, y, HEIGHT / 2, 6, 0.1, HEIGHT, paint, 0)
        with group((hx0, 0, 0), rot=(0, 0, pi / 2)):
            storefront(m0, m1, 0, OPEN_H + 0.3, [m0 + 0.95, m0 + 0.95 + 0.02], depth=0.14)
    light((hx0 - 2.0, (m0 + m1) / 2, HEIGHT - 0.1), 30, "eef2ff", 0.6, (hx0 - 2.0, (m0 + m1) / 2, 0), 1.2)
    # The pair hinge on their outer edges and meet in the middle.
    with item("door-l"), group((hx0 - 0.07, m1 - 0.02, 0), rot=(0, 0, -pi / 2)):
        door_leaf(0.92, OPEN_H + 0.26, frame_grey, glass=True)
    with item("door-r"), group((hx0 - 0.07, m0 + 0.02, 0), rot=(0, 0, pi / 2)):
        door_leaf(0.92, OPEN_H + 0.26, frame_grey, glass=True)
    with item("exit-sign"), group((hx0 + 0.08, (m0 + m1) / 2, OPEN_H + 0.5), rot=(0, 0, pi / 2)):
        box(0, 0, 0, 0.34, 0.05, 0.17, black_plastic, 0.006)
        box(0, -0.026, 0, 0.3, 0.004, 0.13, exit_glow, 0)
        text("EXIT", 0, -0.03, 0, 0.09, black_plastic, "Sans-Bold")


def column():
    """The pillar south of the desk (turned frame, like the desk)."""
    from shared import COLUMN

    x, y = COLUMN
    with item("building"):
        box(x, y, HEIGHT / 2, 0.44, 0.44, HEIGHT, paint, 0.006)
        box(x, y, 0.05, 0.456, 0.456, 0.1, trim_grey, 0.002)


def pillars():
    """The rest of the pillar grid, in the plan frame."""
    from shared import PILLARS

    with item("building"):
        for x, y in PILLARS:
            box(x, y, HEIGHT / 2, 0.44, 0.44, HEIGHT, paint, 0.006)
            box(x, y, 0.05, 0.456, 0.456, 0.1, trim_grey, 0.002)


def build():
    """The plan-frame shell. stage.py adds front() and column() inside the
    quarter turn."""
    floors()
    ceilings()
    outer()
    pillars()
