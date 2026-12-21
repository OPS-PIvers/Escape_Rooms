"""The media center's shell, laid out from the teacher's floor plan: carpet
and vinyl, drop ceiling and LED panels, block-tile and painted walls, the
office fronts along the west side (Study Rooms A and B and three staff
offices), the half wall between the desk and the classroom, the
classroom's north windows and the main doors in the south wall.

front() is modelled in the turned frame (see shared.py) and stage.py
builds it inside the quarter turn; everything else here is in the plan
frame."""

from math import ceil, floor, pi, sin

from forms import loft
from studio import box, cyl, group, item, light, mark, material, mesh, plane, text, tube

from props.doors import frame, hang, pair
from props.decor import square_diffuser
from props import finishes as F

fixture_white = F.ceiling_white
black_plastic = F.black_plastic
grille = material("Speaker grille", "d9d9d4", 0.6, speckle=140)
chrome_head = F.chrome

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
CARPET = 2.0  # metres per carpet picture (photos/carpet.jpg)
BLOCK = 1.6  # metres per wall picture: block-wall.jpg stacked two high
shade_fabric = material("Shade fabric", "8e9196", 0.85, speckle=60)
tbar = material("Ceiling T-bar", "bcbcb9", 0.53, 0.06)
steel_door = material("Door steel", "8d9094", 0.42, 0.3)
sign_red = material("Sign red", "c11f26", 0.4)
snow = material("Drifted snow", "e6edf5", 0.92, micro=60)
office_led = material("Office LED lens", "ffffff", 0.3, emit=("fff6ea", 5.5))
# The offices reach back to the turned STUDY_Y: plan x from -STUDY_Y,
# moved EAST with the rest of the office column.
OFFICE_X0 = -STUDY_Y + EAST


def wall(length, holes, *, tile=False, base=True):
    """A wall along local x from -length/2 to length/2, its room face at
    y = 0 facing -Y, solid behind. holes: (x0, x1, z0, z1)."""
    # Only expose the end grain on the reveals. A row of closed boxes
    # left buried, shadowed end faces at every join, visible as subpixel
    # black lines over the windows and doors.
    def span(a,b,lo,hi,lap=0):
        # The pieces over and under an opening tuck 3 mm behind their tall
        # neighbours: where corners only meet, pinholes sparkle through.
        a, b, front = a - lap, b + lap, .0002 if lap else 0
        verts = [(x,y,z) for z in (lo,hi) for y in (front,WALL) for x in (a,b)]
        faces = [(0,1,5,4),(2,6,7,3),(0,2,3,1),(4,5,7,6)]
        if tile:
            # Finish the room face in tile. Leaving a second unlit face
            # 2 mm behind it gave dark chequers across the long diagonal
            # from the printer to the booths.
            faces = faces[1:]
            wall_face(a,b,lo,hi,front,-1,"tile",BLOCK,-length/2)
        mesh("Wall span",verts,faces,paint)

    def jamb(x,lo,hi,direction):
        face = (0,1,2,3) if direction > 0 else (0,3,2,1)
        mesh("Reveal",[(x,0,lo),(x,WALL,lo),(x,WALL,hi),(x,0,hi)],[face],paint)

    half = length / 2
    jamb(-half,0,HEIGHT,-1)
    jamb(half,0,HEIGHT,1)
    cursor = -half
    spans = []
    for a, b, lo, hi in sorted(holes):
        if a > cursor:
            spans.append((cursor, a))
        # Above and below the opening.
        jamb(a,lo,hi,1)
        jamb(b,lo,hi,-1)
        span(a,b,hi,HEIGHT,.003)
        if lo > 0:
            span(a,b,0,lo,.003)
        cursor = b
    if cursor < half:
        spans.append((cursor, half))
    for a, b in spans:
        span(a,b,0,HEIGHT)
        if base and not tile:
            box((a + b) / 2, -0.006, 0.05, b - a, 0.012, 0.1, trim_grey, 0.001)


def turn(i, j):
    # A hashed quarter turn per 2 m square, so the repeat makes no grid.
    h = (i * 73856093) ^ (j * 19349663) ^ (i * j * 83492791)
    return (h >> 7) % 4


def floors():
    # Its own piece so it gets finer light charts (contact shadows) than
    # the walls and ceiling.
    with item("floor"):
        # Carpet: Paul's picture covers 2 m square (4 x 4 tiles with angled
        # stripe facets); squares are turned here and there so the repeat
        # doesn't show.
        vx0, vx1, vy0, vy1 = PLAN_VINYL
        tiled(PLAN_X0, PLAN_X1, PLAN_Y0, vy0, 0, CARPET, "carpet", rotate=turn)
        tiled(PLAN_X0, vx0, vy0, PLAN_Y1, 0, CARPET, "carpet", rotate=turn)
        tiled(vx1, PLAN_X1, vy0, PLAN_Y1, 0, CARPET, "carpet", rotate=turn)
        tiled(vx0, vx1, vy0, vy1, 0.001, 1.22, "vinyl")
        box(vx0, (vy0 + vy1) / 2, 0.003, 0.03, vy1 - vy0, 0.006, alu, 0.001)
        box((vx0 + vx1) / 2, vy0, 0.003, vx1 - vx0, 0.03, 0.006, alu, 0.001)
        # The offices and study rooms.
        tiled(OFFICE_X0, PLAN_X0, FRONT[0], PLAN_Y1, 0, CARPET, "carpet", rotate=turn)
        # The Half Caf and Conference Room B (seen through its window).
        hx0, hx1, hy0, hy1 = HALF_CAF
        tiled(hx0, hx1, hy0, hy1, 0, CARPET, "carpet", rotate=turn)
        tiled(SOUTH_ROOMS[0][0], SOUTH_ROOMS[0][1], SOUTH_Y, PLAN_Y0, 0, CARPET, "carpet", rotate=turn)
        # The slab under everything, so nothing shows through gaps.
        x0, x1, y0, y1 = OFFICE_X0, PLAN_X1, hy0, PLAN_Y1
        box((x0 + x1) / 2, (y0 + y1) / 2, -0.06, x1 - x0 + 0.6, y1 - y0 + 0.6, 0.1, trim_grey, 0)


def ceilings():
    hx0, hx1, hy0, hy1 = HALF_CAF
    with item("building"):
        tiled(OFFICE_X0, PLAN_X1, PLAN_Y0, PLAN_Y1, HEIGHT, 2 * G, "ceiling", face=-1)
        tiled(hx0, hx1, hy0, hy1, HEIGHT, 2 * G, "ceiling", face=-1)
        tiled(SOUTH_ROOMS[0][0], SOUTH_ROOMS[0][1], SOUTH_Y, PLAN_Y0, HEIGHT, 2 * G, "ceiling", face=-1)
    with item("ceiling-grid"):
        # The white T-bar grid every 0.61 m (the ceiling picture is bare
        # tile): thin flanges just under the tile face.
        for gx0, gx1, gy0, gy1 in ((OFFICE_X0, PLAN_X1, PLAN_Y0, PLAN_Y1), (hx0, hx1, hy0, hy1), (SOUTH_ROOMS[0][0], SOUTH_ROOMS[0][1], SOUTH_Y, PLAN_Y0)):
            for k in range(ceil(gx0 / G + 1e-6), floor(gx1 / G - 1e-6) + 1):
                plane((k*G,(gy0+gy1)/2,HEIGHT-.002),.021,gy1-gy0,tbar,rot=(pi,0,0))
            for k in range(ceil(gy0 / G + 1e-6), floor(gy1 / G - 1e-6) + 1):
                plane(((gx0+gx1)/2,k*G,HEIGHT-.0025),gx1-gx0,.021,tbar,rot=(pi,0,0))
    with item("building"):
        x0, x1, y0, y1 = OFFICE_X0, PLAN_X1, hy0, PLAN_Y1
        box((x0 + x1) / 2, (y0 + y1) / 2, HEIGHT + 0.08, x1 - x0 + 0.6, y1 - y0 + 0.6, 0.1, paint, 0)
    # Every 2x2 LED panel is on: it's the middle of a school day. They run
    # north-south on the 0.61 m grid, every fourth column and row.
    from shared import PILLARS, COLUMN

    posts = [*PILLARS, (-COLUMN[1], COLUMN[0])]
    with item("lights"):
        for a in range(-16, 26, 4):
            for b in range(-28, 15, 4):
                x, y = (a + 0.5) * G, (b + 0.5) * G
                main = PLAN_X0 + 0.5 < x < PLAN_X1 - 0.4 and PLAN_Y0 + 0.7 < y < PLAN_Y1 - 0.7 and abs(x - HALF_X) > 0.5
                main = main and not (x > SE_OFFICE[0] - 0.4 and y < SE_OFFICE[1] + 0.7)
                caf = hx0 + 0.5 < x < hx1 - 0.4 and hy0 + 0.7 < y < hy1 - 0.3
                clear = all(abs(x - px) > 0.6 or abs(y - py) > 0.9 for px, py in posts)
                if (main or caf) and clear:
                    panel(x, y, tiles=1)
    # Between the troffers, like the photos: square supply diffusers and
    # round speaker grilles on the grid, a sprinkler head here and there.
    with item("building"):
        for a in range(-16, 26, 4):
            for b in range(-28, 15, 4):
                x, y = (a + 2.5) * G, (b + 2.5) * G
                main = PLAN_X0 + 0.5 < x < PLAN_X1 - 0.4 and PLAN_Y0 + 0.5 < y < PLAN_Y1 - 0.5 and abs(x - HALF_X) > 0.5
                main = main and not (x > SE_OFFICE[0] - 0.4 and y < SE_OFFICE[1] + 0.5)
                caf = hx0 + 0.5 < x < hx1 - 0.4 and hy0 + 0.5 < y < hy1 - 0.3
                clear = all(abs(x - px) > 0.6 or abs(y - py) > 0.6 for px, py in posts)
                if not ((main or caf) and clear):
                    continue
                k = (a // 4) + 3 * (b // 4)
                if k % 3 == 0:
                    with group((x,y,HEIGHT)):
                        square_diffuser()
                elif k % 3 == 1:
                    speaker(x, y)
                else:
                    sprinkler(x, y)
    with item("lights"):
        # One in each office and study room. The walk-in office's is on its
        # own switch (stage.py), so its lens can go dark with it.
        for k, (a, b) in enumerate((ROOM_A, ROOM_B, *OFFICES)):
            if k in (3, 5):
                continue
            panel(-(STUDY_Y + Y1) / 2 + EAST, (a + b) / 2, power=54)
            upward(-(STUDY_Y + Y1) / 2 + EAST, (a + b) / 2)
        # Conference Room B.
        a, b = SOUTH_ROOMS[0]
        panel((a + b) / 2, (SOUTH_Y + PLAN_Y0) / 2, power=54)
        upward((a + b) / 2, (SOUTH_Y + PLAN_Y0) / 2)
    with item("office-light"):
        a, b = OFFICES[1]
        panel(-(STUDY_Y + Y1) / 2 + EAST, (a + b) / 2, power=58, lens=office_led)
        upward(-(STUDY_Y + Y1) / 2 + EAST, (a + b) / 2)


def upward(x, y):
    """What a small room's desk and white walls send back to its ceiling."""
    light((x, y, .95), 15, "f4f1ea", 1.5, (x, y, HEIGHT), 1.5)


def snow_ledge(x0, x1, z, seed):
    """What the wind has left on the ledge outside a window: a soft bank
    along the glass, swept up into the corners."""
    n, rows = 64, []
    for i in range(n + 1):
        t = i / n
        x = x0 + .062 + (x1 - x0 - .124) * t
        corner = max(0, 1 - min(t, 1 - t) * (x1 - x0) / .34) ** 2
        high = .046 + .011 * sin(x * 3.1 + seed) + .006 * sin(x * 8.7 + 2 * seed) + .003 * sin(x * 23) + .055 * corner
        rows.append([(x, y, z - .012 + high * h) for y, h in
                     ((.152, 0), (.153, .55), (.162, .86), (.185, 1), (.215, 1.02), (.25, .9), (.285, .6), (.305, .2), (.308, 0))])
    loft(rows, snow, name="Snow ledge")


def speaker(x, y):
    """A round ceiling speaker grille in a white trim ring."""
    z = HEIGHT - 0.004
    cyl(x, y, z, 0.16, 0.008, fixture_white, n=32)
    cyl(x, y, z - 0.005, 0.135, 0.004, grille, n=32)


def sprinkler(x, y):
    """A recessed sprinkler head: an escutcheon cup and a small deflector."""
    z = HEIGHT - 0.004
    cyl(x, y, z, 0.03, 0.008, fixture_white, n=16)
    cyl(x, y, z - 0.02, 0.006, 0.03, chrome_head, n=8)
    cyl(x, y, z - 0.036, 0.014, 0.003, chrome_head, n=12)


def panel(x, y, power=52, lens=None, tiles=2):
    """An LED flat panel in the ceiling grid: 2x2 ft (tiles=1) on the main
    floor as in the photos, 2x4 (tiles=2) in the small rooms."""
    L = tiles * G
    box(x, y, HEIGHT - 0.012, G - 0.02, L - 0.02, 0.024, alu, 0.002)
    box(x, y, HEIGHT - 0.026, G - 0.07, L - 0.07, 0.006, lens or led, 0)
    light((x, y, HEIGHT - 0.06), power, "fff3e3", G - 0.08, (x, y, 0), L - 0.08)


def storefront(x0, x1, z0, z1, mullions=(), depth=0.1, m=frame_grey, w=0.05):
    """A grey aluminium frame around a glazed opening along local x, room
    face at y = 0. The glass itself is drawn live by the game."""
    for x in (x0 + w / 2, x1 - w / 2, *mullions):
        box(x, depth / 2 - 0.01, (z0 + z1) / 2, w, depth, z1 - z0, m, 0.002)
    for z in (z0 + w / 2, z1 - w / 2):
        box((x0 + x1) / 2, depth / 2 - 0.01, z, x1 - x0, depth, w, m, 0.002)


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
                frame(a, b, hi)
    # Door A is locked; door B stands open; the staff offices are shut.
    # The study rooms' doors open out over the main floor (their tables
    # fill the rooms); assets/js/media/view.js swings door A to 1.3.
    hang(*DOOR_A, OPEN_H, "door-a", hinge="right", y=Y1 + 0.03, swing=1.3, into=1)
    hang(*DOOR_B, OPEN_H, "door-b", y=Y1 + 0.03, open_=-1.15, into=-1)
    for k, (d0, d1) in enumerate(office_doors):
        # The office you can walk into (the second) has its own door
        # (office.py hangs its coat hooks); the game swings it open and
        # shut, in against the south wall (view.js: 1.5).
        if k == 1:
            hang(d0, d1, OPEN_H, "door-office", y=Y1 + 0.03, swing=1.5, into=1)
            continue
        if k == 2:
            hang(d0, d1, OPEN_H, "lab-door", hinge="right", y=Y1 + 0.03, swing=1.5, into=1)
            continue
        hang(d0, d1, OPEN_H, f"office-door-{k}", hinge="right", y=Y1 + 0.03, into=-1)
    # Partitions between the rooms and the back wall.
    with item("building"):
        bounds = sorted([ROOM_A, ROOM_B, *OFFICES])
        cuts = {bounds[0][0] - PART / 2, bounds[-1][1] + PART / 2}
        for (p0, p1), (q0, q1) in zip(bounds, bounds[1:]):
            cuts.add((p1 + q0) / 2)
        for x in cuts:
            if abs(x + 5.39) < .001:
                for a, b in [(Y1 + WALL, 7.72), (8.78, STUDY_Y)]:
                    box(x, (a+b)/2, HEIGHT/2, PART, b-a, HEIGHT, paint, 0)
                box(x, 8.25, (HEIGHT+2.12)/2, PART, 1.06, HEIGHT-2.12, paint, 0)
                continue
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
        frame(e0 + 0.05, e1 - 0.05, OPEN_H - 0.01, depth=0.2)
        storefront(a, b, WEST_SILL, WEST_HEAD, [a + 1.2, a + 1.8], depth=0.16, m=frame_grey, w=0.06)
        box((a + b) / 2, 0.06, WEST_SILL - 0.01, b - a, 0.18, 0.03, laminate, 0.004)
        box((a + b) / 2, -0.06, WEST_HEAD + 0.08, b - a, 0.1, 0.1, frame_grey, 0.01)
        snow_ledge(a, b, WEST_SILL, 1)
        # Top lights and a black rubber seal inside the movable sash.
        box((a+b)/2, .055, 1.98, b-a-.075,.068,.042,frame_grey,.002)
        for x in (a+1.271, a+1.73):
            box(x,.038,1.388,.039,.055,1.097,frame_grey,.003)
        for z in (.85,1.935):
            box(a+1.5,.038,z,.476,.055,.034,frame_grey,.002)
        box(a+1.683,-.008,1.34,.023,.065,.163,frame_grey,.004)
        box((a+b)/2, .01, 2.225, b-a-.07, .014, .117,shade_fabric,.001)
        # A fin-tube radiator along the low block wall.
        box((a+b)/2, -.077, .196, b-a-.12, .151,.295,trim_grey,.003)
        box((a+b)/2, -.083, .359, b-a-.094, .175,.03,frame_grey,.004)
        for i in range(82):
            box(a+.13+i*.041, -.114,.375,.022,.075,.002,black_plastic,0)
        for i in range(4):
            box((a+b)/2,-.154,.106+i*.024,b-a-.19,.004,.012,black_plastic,0)
    light(((w0 + w1) / 2, PLAN_Y1 + 0.4, 1.7), 230, "8fbcff", 3.05, ((w0 + w1) / 2, PLAN_Y1 - 4, 0.6), 1.4)
    emergency_exit()
    # East wall: block tile, three bays of windows along its south part
    # behind the booths and lounge chairs (the photos), tile piers between.
    ey0 = SE_OFFICE[1]
    mid_y = (ey0 + PLAN_Y1) / 2
    with item("building"), group((PLAN_X1, mid_y, 0), rot=(0, 0, -pi / 2)):
        # Local x runs south here: a plan y maps to local mid_y - y.
        holes = [(mid_y - y1, mid_y - y0, WEST_SILL, WEST_HEAD) for y0, y1 in EAST_WIN]
        wall(PLAN_Y1 - ey0, holes, tile=True)
        for bay, (a, b, lo, hi) in enumerate(holes):
            storefront(a, b, lo, hi, [(a + b) / 2], depth=0.16, m=frame_grey, w=0.06)
            box((a + b) / 2, 0.06, lo - 0.01, b - a, 0.18, 0.03, laminate, 0.004)
            snow_ledge(a, b, lo, bay + 2)
            # Adjacent solar shades are set independently.
            drop = [.27, .79, .55][bay]
            box((a + b) / 2, 0.1, hi - 0.06, b - a + 0.06, 0.12, 0.12, frame_grey, 0.01)
            box((a + b) / 2, 0.08, hi - 0.06 - drop/2, b - a - 0.04, 0.004, drop, shade_fabric, 0.001)
            cyl(b - 0.08, 0.07, hi - 0.06 - 0.45, 0.003, 0.7, trim_grey)
            box((a + b) / 2, 0.075, hi - 0.06 - drop, b - a - 0.04, 0.02, 0.025, frame_grey, 0.004)
    for y0, y1 in EAST_WIN:
        light((PLAN_X1 + 0.4, (y0 + y1) / 2, 1.7), 150, "94c0ff", 2.0, (PLAN_X1 - 4, (y0 + y1) / 2, 0.6), 1.2)
    # No sun: it's snowing hard. The windows are the only daylight there is.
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
    w = x1 - x0 - 0.11
    h = OPEN_H - 0.02
    with group((x0 + 0.055, PLAN_Y1 + 0.03, 0)):
        # An exit opens outward, onto the way out.
        mark("door", leaf="exit-door", opening=(-0.005, w + 0.005, OPEN_H - 0.01), swing=1.4, into=1)
    with item("exit-door"), group((x0 + 0.055, PLAN_Y1 + 0.03, 0)):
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
            cyl(0.0, -0.02, z, 0.01, 0.1, alu, n=12)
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
SE_DOOR = (12.25, 13.15)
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
            with group((0, PLAN_Y0, 0), rot=(0, 0, pi)):
                frame(-b, -a, OPEN_H)
        with group((0, sy, 0), rot=(0, 0, pi)):
            frame(-SE_DOOR[1], -SE_DOOR[0], OPEN_H)
        a, b = CONF_B_WIN
        with group((0, PLAN_Y0, 0), rot=(0, 0, pi)):
            storefront(-b, -a, SILL_IN, OPEN_H, [-b + (b - a) * k / 4 for k in range(1, 4)])
            box(-(a + b) / 2, WALL / 2, SILL_IN - 0.01, b - a, WALL + 0.04, 0.02, frame_grey, 0.002)
        _room_sign(SOUTH_DOORS[0][1] + 0.3, PLAN_Y0 + 0.01, "CONFERENCE B", pi)
        _room_sign(SOUTH_DOORS[1][1] + 0.3, PLAN_Y0 + 0.01, "STAFF ONLY", pi)
    # Shut, each in its frame, hinged to swing into its room (south).
    for (a, b), name in zip(SOUTH_DOORS, ("conf-b-door", "staff-door")):
        with group((0, PLAN_Y0, 0), rot=(0, 0, pi)):
            hang(-b, -a, OPEN_H, name, y=0.03, into=1)
    with group((0, sy, 0), rot=(0, 0, pi)):
        hang(-SE_DOOR[1], -SE_DOOR[0], OPEN_H, "office-door-se", y=0.03, into=1)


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
            frame(m0, m1, OPEN_H + 0.3, depth=0.14)
    light((hx0 - 2.0, (m0 + m1) / 2, HEIGHT - 0.1), 9, "ffe6c2", 0.6, (hx0 - 2.0, (m0 + m1) / 2, 0), 1.2)
    # The pair hinge on their outer edges, meet in the middle and open
    # out into the corridor, the way out of the building.
    with group((hx0, 0, 0), rot=(0, 0, pi / 2)):
        pair(m0, m1, OPEN_H + 0.3, ("door-r", "door-l"), y=0.06, swing=1.4, into=1, m=frame_grey)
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


def bounce():
    """The light the carpet, desks and walls throw back up. The baker has
    no real second bounce, so broad, dim lights a little above the desks
    face the ceiling: the tiles brighten round the room's middle and fall
    off into the corners, as in the photos, instead of one flat grey."""
    with item("lights"):
        for x in (PLAN_X0 + 2.6, PLAN_X0 + 7.6, PLAN_X0 + 12.6, PLAN_X1 - 2.6):
            for y in (PLAN_Y0 + 2.8, PLAN_Y0 + 8.0, PLAN_Y0 + 13.2, PLAN_Y1 - 2.8):
                light((x, y, 1.0), 50, "f4f1ea", 4.4, (x, y, HEIGHT), 4.4)


def build():
    """The plan-frame shell. stage.py adds front() and column() inside the
    quarter turn."""
    floors()
    ceilings()
    bounce()
    outer()
    pillars()
