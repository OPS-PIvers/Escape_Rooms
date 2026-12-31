"""The media center's shell, laid out from the teacher's floor plan: carpet
and vinyl, drop ceiling and LED panels, block-tile and painted walls, the
office fronts along the west side (Study Rooms A and B and three staff
offices), the half wall between the desk and the classroom, the
classroom's north windows and the main doors in the south wall.

front() is modelled in the turned frame (see shared.py) and stage.py
builds it inside the quarter turn; everything else here is in the plan
frame."""

from math import pi, sin

from forms import loft
from studio import box, cyl, group, item, light, mark, material, mesh, plane, text, tube

from props.doors import door_closer, frame as door_frame, hang, lockers, pair
from props.decor import convector, square_diffuser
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
    door_walnut,
    window_frame,
    exit_glow,
    frame_grey,
    laminate,
    led,
    paint,
    navy_beam,
    paint_near,
    paint_post,
    tiled,
    trim_grey,
    wall_face,
)

G = 0.61
CARPET = 2.0
BLOCK = 1.6  # metres per wall picture: block-wall.jpg stacked two high
shade_fabric = material("Shade fabric", "4c4f52", 0.85, speckle=60)
pale_shade = material("Shade fabric pale", "bfc1bd", 0.8, speckle=40)
# Powder coat, flat enough that a flashlight finds no shine in it.
post_black = material("Window post black", "1c1d1f", 0.66)
# The mean of the carpet picture as daylight.js shows it, for the bounced light.
carpet = material("Carpet", "525357", 0.95)
steel_door = material("Door steel", "8d9094", 0.42, 0.3)
sign_red = material("Sign red", "c11f26", 0.4)
snow = material("Drifted snow", "e6edf5", 0.92, micro=60)
office_led = material("Office LED lens", "ffffff", 0.3, emit=("fff6ea", 5.5))
# The offices reach back to the turned STUDY_Y: plan x from -STUDY_Y,
# moved EAST with the rest of the office column.
OFFICE_X0 = -STUDY_Y + EAST


def frame(x0, x1, head, **kw):
    """A door frame a hair inside its opening: flush with the plaster of the
    reveal the two would flicker against each other. The centimetre of its
    sides that stands proud of the wall has a light chart of its own: lit
    from its four corners, two of them down on the floor, it was a black
    line the height of the door."""
    e = 0.0015
    door_frame(x0 + e, x1 - e, head - e, **kw)
    # Further out than the file's rounding (0.6 mm), or the two would flicker.
    out, zs = JAMB - e + 0.0014, (0.002, head + JAMB - e - 0.002)
    for x, turn, xs in ((x0 - out, -pi / 2, (0.0002, 0.0082)), (x1 + out, pi / 2, (-0.0082, -0.0002))):
        with group((x, 0, 0), rot=(0, 0, turn)):
            panel_face(xs, zs, 0, frame_grey, name="Frame side")


# Every height at which some wall has a corner. A wall's two ends get a point
# at each, so it meets the wall round the corner point for point: a corner
# against the middle of a neighbour's edge lets pinholes sparkle through.
JAMB = 0.05  # how wide a door frame's members are (props.doors.frame)
PINS = sorted({WEST_SILL, WEST_HEAD, SILL_IN, OPEN_H, OPEN_H + 0.04, OPEN_H + JAMB, OPEN_H + 0.3, BLOCK})


def panel_face(xs, zs, y, mat, name="Wall face", uv=None, density=31.0, soft=0.05):
    """A flat wall face looking to -Y with points at every x and z given and
    one light chart over the whole of it. Its edges take their light from
    8 mm in: they run 3 mm into the walls they meet."""
    verts = [(x, y, z) for z in zs for x in xs]
    k = len(xs)
    faces = [(k * j + i, k * j + i + 1, k * (j + 1) + i + 1, k * (j + 1) + i) for j in range(len(zs) - 1) for i in range(k - 1)]
    o = mesh(name, verts, faces, mat, uv=uv and [uv(x, z) for z in zs for x in xs])
    o["gridded"] = (float(k - 1), float(len(zs) - 1), density, soft, 0.008)
    return o


def wall(length, holes, *, tile=False, base=True, ends=True, behind=None, soft=0.05):
    """A wall along local x from -length/2 to length/2, its room face at
    y = 0 facing -Y, solid behind. holes: (x0, x1, z0, z1). ends=False for
    one that stops against other walls: an unlit end buried in the join
    shows through it as dark specks from across the room. behind: the rooms
    on its back as (x0, x1, texels a metre). Its back is then cut where the
    partitions meet it, so the light in a room's corner starts at the corner
    over and under a window alike. soft: how far its light is spread, more
    where chairs standing near it leave smudges."""
    # Only expose the end grain on the reveals. A row of closed boxes
    # left buried, shadowed end faces at every join, visible as subpixel
    # black lines over the windows and doors.
    # Every piece is cut at the same heights, so corner meets corner all
    # along each join (see PINS).
    # Where the block pattern starts: as far as it can be from cutting a
    # sliver off beside an opening, too thin to get its own light chart.
    edges = [-length / 2, length / 2, *(x for h in holes for x in h[:2])]

    def sliver(first):
        gaps = [(x - first) % BLOCK for x in edges]
        return min(min(g, BLOCK - g) or BLOCK for g in (round(g, 4) % BLOCK for g in gaps))

    start = max((-length / 2 + BLOCK * k / 32 for k in range(32)), key=lambda first: round(sliver(first), 3))
    levels = sorted({0, HEIGHT, *(z for h in holes for z in h[2:])})
    half = length / 2
    inside = sorted({x for h in holes for x in h[:2]})

    def pinned(lo, hi):
        return [lo, *(z for z in PINS if lo + 1e-4 < z < hi - 1e-4), hi]

    def rows(lo,hi):
        at = [z for z in levels if lo <= z <= hi]
        return zip(at,at[1:])

    def piece(a,b,lo,hi):
        across = [x for x in inside if a + 1e-6 < x < b - 1e-6]
        if tile:
            # Finish the room face in tile. Leaving a second unlit face
            # 2 mm behind it gave dark chequers across the long diagonal
            # from the printer to the booths.
            wall_face(a,b,lo,hi,0,-1,"tile",BLOCK,start,across,PINS)
        ends = any(abs(abs(x) - half) < 1e-6 for x in (a, b))
        xs, zs = [a, *across, b], pinned(lo, hi) if ends else [lo, hi]
        if not tile:
            panel_face(xs, zs, 0, paint, soft=soft)
        # The back alone. Closing the top and bottom of each piece too left
        # unlit faces on edge along every join, showing as a dotted line.
        with group((0, WALL, 0), rot=(0, 0, pi)):
            for r0, r1, fine in behind or [(a, b, 31.0)]:
                # 3 mm into the partition, so the corner has no pinholes.
                r0, r1 = max(a, r0 - 0.003), min(b, r1 + 0.003)
                if r1 - r0 > 0.01:
                    panel_face([-r1, *(-x for x in reversed(across) if r0 < x < r1), -r0], zs, 0, paint, "Wall span", density=fine)

    def jamb(x,lo,hi,direction):
        face = (0,1,2,3) if direction > 0 else (0,3,2,1)
        if abs(x) == half:
            # The wall's own end, seen where it stops at an outside corner.
            with group((x, 0, 0), rot=(0, 0, direction * pi / 2)):
                panel_face([0, WALL] if direction > 0 else [-WALL, 0], pinned(lo, hi), 0, paint, "Wall end")
            return
        for z0, z1 in rows(lo,hi):
            mesh("Reveal",[(x,0,z0),(x,WALL,z0),(x,WALL,z1),(x,0,z1)],[face],paint)

    if ends:
        jamb(-half,0,HEIGHT,-1)
        jamb(half,0,HEIGHT,1)
    for a, b, lo, hi in sorted(holes):
        jamb(a,lo,hi,1)
        jamb(b,lo,hi,-1)
        # The sill and the head.
        for z, face in ((lo, (0, 1, 2, 3)), (hi, (0, 3, 2, 1))):
            if 0 < z < HEIGHT:
                mesh("Reveal",[(a,0,z),(b,0,z),(b,WALL,z),(a,WALL,z)],[face],paint)
    # Row by row, each piece from one opening to the next: over the doors
    # the wall is one length, with no joint in its light above each frame.
    for lo, hi in zip(levels, levels[1:]):
        cursor = -half
        for a, b in sorted((a, b) for a, b, z0, z1 in holes if z0 < hi - 1e-6 and z1 > lo + 1e-6):
            if a > cursor + 1e-6:
                piece(cursor,a,lo,hi)
            cursor = max(cursor, b)
        if cursor < half - 1e-6:
            piece(cursor,half,lo,hi)
    if base:
        # The vinyl base runs from door to door, under the windows too.
        at = -half
        for a, b in sorted((a, b) for a, b, lo, _ in holes if lo == 0) + [(half, None)]:
            if a - at > 0.001:
                box((at + a) / 2, -0.006, 0.05, a - at, 0.012, 0.1, trim_grey, 0.001)
            at = b


def floors():
    # Its own piece so it gets finer light charts (contact shadows) than
    # the walls and ceiling.
    with item("floor"):
        # Carpet: laid in 2 m squares for the light charts. Its picture
        # (carpet.webp, 2 m square) is put on by daylight.js.
        vx0, vx1, vy0, vy1 = PLAN_VINYL
        tiled(PLAN_X0, PLAN_X1, PLAN_Y0, vy0, 0, CARPET, "papers", mat=carpet)
        tiled(PLAN_X0, HALF_CAF[1], PLAN_Y0 - 0.03, PLAN_Y0, 0, CARPET, "papers", mat=carpet)
        tiled(PLAN_X0, vx0, vy0, PLAN_Y1, 0, CARPET, "papers", mat=carpet)
        tiled(vx1, PLAN_X1, vy0, PLAN_Y1, 0, CARPET, "papers", mat=carpet)
        tiled(vx0, vx1, vy0, vy1, 0.001, 1.22, "vinyl")
        box(vx0, (vy0 + vy1) / 2, 0.003, 0.03, vy1 - vy0, 0.006, alu, 0.001)
        box((vx0 + vx1) / 2, vy0, 0.003, vx1 - vx0, 0.03, 0.006, alu, 0.001)
        # The offices and study rooms.
        tiled(OFFICE_X0, PLAN_X0, FRONT[0], PLAN_Y1, 0, CARPET, "papers", mat=carpet)
        # The Half Caf and Conference Room B (seen through its window).
        hx0, hx1, hy0, hy1 = HALF_CAF
        # The Half Caf is hard floor, like the cafeteria it opens from.
        tiled(hx0, hx1, hy0, hy1 - 0.03, 0.001, 1.22, "vinyl")
        # The strip where it meets the carpet, but for where the shelves stand.
        tiled(PLAN_X0 - WALL, PLAN_X0, hy1 - 0.03, hy1, 0.001, 1.22, "vinyl")
        for a, b in ((PLAN_X0, -4.57), (-3.33, -2.56), (-1.22, hx1)):
            box((a + b) / 2, hy1 - 0.03, 0.003, b - a, 0.03, 0.006, alu, 0.001)
        tiled(SOUTH_ROOMS[0][0], SOUTH_ROOMS[0][1], SOUTH_Y, PLAN_Y0, 0, CARPET, "papers", mat=carpet)
        # The slab under everything, so nothing shows through gaps.
        x0, x1, y0, y1 = OFFICE_X0, PLAN_X1, hy0, PLAN_Y1
        box((x0 + x1) / 2, (y0 + y1) / 2, -0.06, x1 - x0 + 0.6, y1 - y0 + 0.6, 0.1, trim_grey, 0)


def ceilings():
    hx0, hx1, hy0, hy1 = HALF_CAF
    with item("building"):
        tiled(OFFICE_X0, PLAN_X1, PLAN_Y0, PLAN_Y1, HEIGHT, 2 * G, "ceiling", face=-1)
        # Not over the bulkhead: tiles shut inside it bake black, and the dark
        # spreads out beside it.
        tiled(hx0, PLAN_X0, hy0, hy1, HEIGHT, 2 * G, "ceiling", face=-1)
        tiled(PLAN_X0, hx1, hy0, hy1 - 0.196, HEIGHT, 2 * G, "ceiling", face=-1)
        tiled(SOUTH_ROOMS[0][0], SOUTH_ROOMS[0][1], SOUTH_Y, PLAN_Y0, HEIGHT, 2 * G, "ceiling", face=-1)
    # The white T-bar grid every 0.61 m is drawn by the game, in finish of
    # assets/js/media/daylight.js: a bar is narrower than a light sample.
    with item("building"):
        x0, x1, y0, y1 = OFFICE_X0, PLAN_X1, hy0, PLAN_Y1
        box((x0 + x1) / 2, (y0 + y1) / 2, HEIGHT + 0.08, x1 - x0 + 0.6, y1 - y0 + 0.6, 0.1, paint, 0)
    # Every 2x2 LED panel is on: it's the middle of a school day. They hang
    # in every third tile both ways, as in the photos (view.js reflects them).
    from shared import PILLARS, COLUMN

    posts = [*PILLARS, (-COLUMN[1], COLUMN[0])]
    with item("lights"):
        for a in range(-18, 26, 3):
            for b in range(-27, 15, 3):
                x, y = (a + 0.5) * G, (b + 0.5) * G
                main = PLAN_X0 + 0.5 < x < PLAN_X1 - 0.4 and PLAN_Y0 + 0.7 < y < PLAN_Y1 - 0.7 and abs(x - HALF_X) > 0.5
                main = main and not (x > SE_OFFICE[0] - 0.4 and y < SE_OFFICE[1] + 0.7)
                caf = hx0 + 0.5 < x < hx1 - 0.4 and hy0 + 0.7 < y < hy1 - 0.3
                clear = all(abs(x - px) > 0.6 or abs(y - py) > 0.9 for px, py in posts)
                if (main or caf) and clear:
                    panel(x, y, power=31, tiles=1)
    # Between the troffers, like the photos: square supply diffusers and
    # round speaker grilles on the grid, a sprinkler head here and there.
    with item("building"):
        for i in range(15):
            for j in range(14):
                x, y = (3 * i - 16.5) * G, (3 * j - 25.5) * G
                main = PLAN_X0 + 0.5 < x < PLAN_X1 - 0.4 and PLAN_Y0 + 0.5 < y < PLAN_Y1 - 0.5 and abs(x - HALF_X) > 0.5
                main = main and not (x > SE_OFFICE[0] - 0.4 and y < SE_OFFICE[1] + 0.5)
                caf = hx0 + 0.5 < x < hx1 - 0.4 and hy0 + 0.5 < y < hy1 - 0.3
                clear = all(abs(x - px) > 0.6 or abs(y - py) > 0.6 for px, py in posts)
                if not ((main or caf) and clear):
                    continue
                k = (i + 2 * j) % 5
                if k == 0:
                    with group((x,y,HEIGHT)):
                        square_diffuser()
                elif k == 2:
                    speaker(x, y)
                elif k == 4:
                    sprinkler(x, y)
    with item("lights"):
        # One in each office and study room. The walk-in office's is on its
        # own switch (stage.py), so its lens can go dark with it.
        for k, (a, b) in enumerate((ROOM_A, ROOM_B, *OFFICES)):
            if k == 3:
                continue
            panel(-(STUDY_Y + Y1) / 2 + EAST, (a + b) / 2, power=(54, 54, 54, 0, 66, 100)[k])
        # Conference Room B.
        a, b = SOUTH_ROOMS[0]
        panel((a + b) / 2, (SOUTH_Y + PLAN_Y0) / 2, power=54)
    with item("office-light"):
        a, b = OFFICES[1]
        panel(-(STUDY_Y + Y1) / 2 + EAST, (a + b) / 2, power=80, lens=office_led)


def window_bay(a, b, drops, seed):
    """One bay of the outside windows, as in the photos: painted aluminium
    nearly to the ceiling, a transom a third of a metre or so down, a
    narrow sash that opens between two fixed panes, black posts between the
    three, a dark ledge, and a charcoal roller shade to each pane. drops:
    how far each shade is down."""
    lo, hi = WEST_SILL, WEST_HEAD
    wide = b - a
    s0, s1 = a + wide * .3, a + wide * .3 + .56
    bar = hi - .52
    storefront(a, b, lo, hi, [s0, s1], depth=0.16, m=window_frame, w=0.05)
    box((a + b) / 2, .07, bar, wide - .06, .14, .05, window_frame, .002)
    # The sash: its own frame let into the mullions and the transom (a gap
    # thinner than a pixel draws as a dashed line) and a catch.
    for x in (s0 + .043, s1 - .043):
        box(x, .034, (lo + bar) / 2, .046, .05, bar - lo - .04, window_frame, .003)
    box((s0 + s1) / 2, .034, lo + .064, s1 - s0 - .05, .05, .046, window_frame, .003)
    # The top rail stands a little proud of the transom it closes against.
    box((s0 + s1) / 2, .0265, bar - .042, s1 - s0 - .05, .065, .046, window_frame, .003)
    # A bead of caulk slopes from the frame's own corner to the wall. Any
    # step here, however small, shows its thin side as a black line.
    for x, out in ((a, -1), (b, 1)):
        verts = [(px, py, z) for z in (lo, hi) for px, py in ((x, -.01), (x + out * .021, -.0006))]
        mesh("Window bead", verts, [(0, 1, 3, 2) if out > 0 else (2, 3, 1, 0)], window_frame)
    box(s1 - .046, -.002, lo + .55, .022, .05, .12, window_frame, .004)
    # The ledge inside, and the drift outside.
    box((a + b) / 2, .05, lo - .012, wide + .05, .2, .034, trim_grey, .004)
    snow_ledge(a, b, lo, seed)
    # Black posts between the panes, each with the weight on the end of a
    # shade's chain, and a shade to each pane on a slim roller. They hang in
    # front of the frame.
    for x in (s0, s1):
        box(x, -.0165, (lo + hi) / 2 + .01, .058, .014, hi - lo + .02, post_black, 0)
        box(x + .012, -.027, lo + .47, .011, .009, .045, window_frame, .003)
    for (x0, x1), drop in zip(((a + .006, s0 - .031), (s0 + .031, s1 - .031), (s1 + .031, b - .006)), drops):
        x, wide = (x0 + x1) / 2, x1 - x0
        box(x, -.031, hi - .004, wide, .052, .052, frame_grey, .012)
        box(x, -.0335, hi - .026 - drop / 2, wide - .012, .003, drop, shade_fabric, 0)
        box(x, -.0335, hi - .026 - drop, wide - .012, .012, .02, frame_grey, .003)


def snow_ledge(x0, x1, z, seed):
    """What the wind has left on the ledge outside a window: a soft bank
    along the glass, swept up into the corners. It leans away from the
    glass: a steep face there would catch no sky and look hollow."""
    n, rows = 64, []
    for i in range(n + 1):
        t = i / n
        x = x0 + .062 + (x1 - x0 - .124) * t
        corner = max(0, 1 - min(t, 1 - t) * (x1 - x0) / .34) ** 2
        high = .046 + .011 * sin(x * 3.1 + seed) + .006 * sin(x * 8.7 + 2 * seed) + .003 * sin(x * 23) + .055 * corner
        rows.append([(x, y, z - .012 + high * h) for y, h in
                     ((.152, .16), (.160, .40), (.172, .62), (.190, .82), (.215, .96), (.24, 1), (.27, .88), (.295, .55), (.308, .1))])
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
    # Flush in the grid: a slim white trim round a lens set a little above
    # it, so there is no box hanging down and no two faces nearly touching.
    w, t = G - 0.022, 0.016
    for s in (-1, 1):
        box(x + s * (w - t) / 2, y, HEIGHT - 0.005, t, L - 0.022, 0.01, fixture_white, 0.001)
        box(x, y + s * (L - 0.022 - t) / 2, HEIGHT - 0.005, w - 2 * t, t, 0.01, fixture_white, 0.001)
    plane((x, y, HEIGHT - 0.0045), w - 2 * t, L - 0.022 - 2 * t, lens or led, rot=(pi, 0, 0))
    light((x, y, HEIGHT - 0.06), power, "fff3e3", G - 0.08, (x, y, 0), L - 0.08)


def storefront(x0, x1, z0, z1, mullions=(), depth=0.1, m=frame_grey, w=0.05, ends=(True, True)):
    """A grey aluminium frame around a glazed opening along local x, room
    face at y = 0. ends: whether it has its own upright at x0 and at x1.
    The glass itself is drawn live by the game."""
    sides = [x for x, end in zip((x0 + w / 2, x1 - w / 2), ends) if end]
    for x in (*sides, *mullions):
        box(x, depth / 2 - 0.01, (z0 + z1) / 2, w, depth, z1 - z0, m, 0.002)
    for z in (z0 + w / 2, z1 - w / 2):
        box((x0 + x1) / 2, depth / 2 - 0.01, z, x1 - x0, depth, w, m, 0.002)


def front():
    """The office fronts (turned frame: the wall along y = Y1 facing -Y,
    rooms behind it): Study Rooms A and B with their glass and doors, and
    three staff offices with a door and a window each. As in the photos,
    a window and the door beside it are one frame: a single post between
    them, and one head running level over both."""
    a0, a1 = FRONT
    mid = (a0 + a1) / 2
    head = OPEN_H + JAMB
    # Study Room A (Conference Room A) and B (Conference Room C) have their
    # doors at the north end and glass south of them.
    holes = [
        (ROOM_A[0] + 0.2, DOOR_A[0], SILL_IN, head),
        (DOOR_A[0], DOOR_A[1], 0, OPEN_H),
        (DOOR_B[0], DOOR_B[1], 0, OPEN_H),
        (ROOM_B[0] + 0.2, DOOR_B[0], SILL_IN, head),
    ]
    office_doors = []
    for k, (o0, o1) in enumerate(OFFICES):
        if k in DOOR_NORTH:
            door = (o1 - 1.05, o1 - 0.15)
            holes.append((o0 + 0.2, door[0], SILL_IN, head))
        else:
            door = (o0 + 0.15, o0 + 1.05)
            holes.append((door[1], o1 - 0.2, SILL_IN, head))
        office_doors.append(door)
        holes.append((*door, 0, OPEN_H))
    local = [(a - mid, b - mid, lo, hi) for a, b, lo, hi in holes]
    with item("building"), group((mid, Y1, 0)):
        rooms = [(x0 - mid, x1 - mid, 62.0 if (x0, x1) == OFFICES[1] else 31.0) for x0, x1 in (ROOM_A, ROOM_B, *OFFICES)]
        wall(a1 - a0, local, behind=rooms)
        doors_at = {round(x, 4) for a, b, lo, _ in local if not lo for x in (a, b)}
        for a, b, lo, hi in local:
            if not lo:
                frame(a, b, hi)
                # Steel right through the wall, as the post by the window is:
                # a leg each side (that post stands on one of them) and the
                # head between, a hair proud of the plaster in the opening.
                at = [x for lo2, hi2, z, _ in local if z for x in (lo2, hi2)]
                skin, y, deep = 0.0015, (0.09 + WALL + 0.008) / 2, WALL + 0.008 - 0.09
                for x, s in ((a, -1), (b, 1)):
                    tall = SILL_IN if any(abs(x - w) < 1e-4 for w in at) else hi + JAMB - skin
                    box(x + s * (JAMB / 2 - skin), y, tall / 2, JAMB, deep, tall, frame_grey, 0)
                box((a + b) / 2, y, hi + JAMB / 2 - skin, b - a - 2 * skin, deep, JAMB, frame_grey, 0)
                continue
            # The door's jamb is the post at this end; behind it the post is
            # filled out through the wall.
            left = round(a, 4) in doors_at
            x, s = (a, 1) if left else (b, -1)
            post = x - s * 0.0015, x + s * (JAMB - 0.0015)
            box(sum(post) / 2, (0.09 + WALL + 0.008) / 2, (lo + hi) / 2, JAMB, WALL + 0.008 - 0.09, hi - lo, frame_grey, 0.002)
            a, b = (post[1], b) if left else (a, post[1])
            # Three panes, as in the photos; two in a narrow one.
            n = 3 if b - a > 1.5 else 2
            storefront(a, b, lo, hi, [a + (b - a) * k / n for k in range(1, n)], ends=(not left, left))
            box((a + b) / 2, WALL / 2, lo - 0.002, b - a, WALL + 0.04, 0.02, frame_grey, 0.002)
    # Door A is locked; door B stands open; the staff offices are shut.
    # The study rooms' doors open out over the main floor (their tables
    # fill the rooms); assets/js/media/view.js swings door A to 1.3.
    hang(*DOOR_A, OPEN_H, "door-a", hinge="right", y=Y1 + 0.03, swing=1.3, into=1, m=door_walnut, rose=0.009, closer=False)
    hang(*DOOR_B, OPEN_H, "door-b", y=Y1 + 0.03, open_=-1.15, into=-1, m=door_walnut, rose=0.009)
    for k, (d0, d1) in enumerate(office_doors):
        # The office you can walk into (the second) has its own door
        # (office.py hangs its coat hooks); the game swings it open and
        # shut, in against the south wall (view.js: 1.5).
        if k == 1:
            hang(d0, d1, OPEN_H, "door-office", y=Y1 + 0.03, swing=1.5, into=1, m=door_walnut, rose=0.009, closer=False)
            continue
        if k == 2:
            hang(d0, d1, OPEN_H, "lab-door", hinge="right", y=Y1 + 0.03, swing=1.5, into=1, m=door_walnut, rose=0.009, closer=False)
            continue
        hang(d0, d1, OPEN_H, f"office-door-{k}", hinge="right", y=Y1 + 0.03, into=-1, m=door_walnut, rose=0.009)
    # Partitions between the rooms and the back wall.
    with item("building"):
        bounds = sorted([ROOM_A, ROOM_B, *OFFICES])
        # The northmost office ends on the building's own north wall.
        cuts = {bounds[0][0] - PART / 2}
        if bounds[-1][1] < PLAN_Y1 - 0.01:
            cuts.add(bounds[-1][1] + PART / 2)
        for (p0, p1), (q0, q1) in zip(bounds, bounds[1:]):
            cuts.add((p1 + q0) / 2)
        for x in cuts:
            if abs(x + 5.39) < .001:
                for a, b in [(Y1 + WALL, 7.72), (8.78, STUDY_Y)]:
                    box(x, (a+b)/2, HEIGHT/2, PART, b-a, HEIGHT, paint, 0)
                box(x, 8.25, (HEIGHT+2.12)/2, PART, 1.06, HEIGHT-2.12, paint, 0)
                # A steel frame lines the way through, like the room's other
                # doors, trimmed on the booth's side. The case covers the lab's.
                for y, s in ((7.72, 1), (8.78, -1)):
                    box(x, y + s * .006, 1.06, PART + .002, .012, 2.12, frame_grey, .001)
                    box(x - PART / 2 - .008, y - s * .019, 1.085, .016, .05, 2.17, frame_grey, .002)
                box(x, 8.25, 2.114, PART + .002, 1.036, .012, frame_grey, .001)
                box(x - PART / 2 - .008, 8.25, 2.139, .016, 1.148, .05, frame_grey, .002)
                continue
            # The canvases hang a hand's width apart beside the walk-in
            # office's tack board: too narrow a gap for the walls' own light.
            hung = abs(x - PART / 2 - OFFICES[1][1]) < .001
            box(x, (Y1 + STUDY_Y) / 2 + WALL / 2, HEIGHT / 2, PART, STUDY_Y - Y1 - WALL, HEIGHT, paint_near if hung else paint, 0)
        # It stops at Room A's outer face: past that it lies in the same
        # plane as the Half Caf's west wall and shows through as a dark strip.
        south, north = ROOM_A[0] - PART, a1 + PART
        box((south + north) / 2, STUDY_Y + PART / 2, HEIGHT / 2, north - south, PART, HEIGHT, paint, 0)
        # The base runs all the way round each room: back, both sides, and
        # under the window beside its door.
        for x0, x1 in bounds:
            box((x0 + x1) / 2, STUDY_Y - 0.006, 0.05, x1 - x0, 0.012, 0.1, trim_grey, 0.001)
            for x in (x0 + 0.006, x1 - 0.006):
                runs = [(Y1 + WALL, STUDY_Y - 0.012)]
                if abs(x + 5.39) < 0.1:  # the way between the print lab and the booth
                    # The lab's timber track runs along this wall on its side.
                    runs = [(Y1 + WALL, 7.72), (8.78, STUDY_Y - 0.012)] if x < -5.39 else []
                for a, b in runs:
                    box(x, (a + b) / 2, 0.05, 0.012, b - a, 0.1, trim_grey, 0.001)
            at = x0 + 0.012
            for a, b in sorted((a + mid - JAMB, b + mid + JAMB) for a, b, lo, _ in local if lo == 0 and x0 < (a + b) / 2 + mid < x1) + [(x1 - 0.012, None)]:
                if a - at > 0.02:
                    box((at + a) / 2, Y1 + WALL + 0.006, 0.05, a - at, 0.012, 0.1, trim_grey, 0.001)
                at = b


def outer():
    """The north, east and south walls (plan frame) and the half wall."""
    span_x = PLAN_X1 - OFFICE_X0
    mid_x = (OFFICE_X0 + PLAN_X1) / 2
    # North wall: block tile, the classroom's windows east of the screen.
    w0, w1 = NORTH_WIN
    with item("building"), group((mid_x, PLAN_Y1, 0)):
        a, b = w0 - mid_x, w1 - mid_x
        e0, e1 = EXIT_DOOR[0] - mid_x, EXIT_DOOR[1] - mid_x
        wall(span_x, [(a, b, WEST_SILL, WEST_HEAD), (e0, e1, 0, OPEN_H + 0.04)], tile=True, base=False)
        # The base stops where the sound booth, with its own, begins.
        for x0, x1 in ((-5.648 - mid_x, e0), (e1, PLAN_X1 - mid_x)):
            box((x0 + x1) / 2, -0.006, 0.05, x1 - x0, 0.012, 0.1, trim_grey, 0.001)
        frame(e0 + 0.05, e1 - 0.05, OPEN_H - 0.01, depth=0.2)
        # The stops the leaf shuts against, which keep the daylight out.
        j0, j1, head = e0 + 0.05, e1 - 0.05, OPEN_H - 0.01
        for x in (j0 + 0.0075, j1 - 0.0075):
            box(x, -0.0015, head / 2, 0.018, 0.015, head, frame_grey, 0)
        box((j0 + j1) / 2, -0.0015, head - 0.0075, j1 - j0, 0.015, 0.018, frame_grey, 0)
        window_bay(a, b, (.24, .24, .36), 1)
        with group(((a + b) / 2, 0, 0)):
            convector(b - a - .1)
    light(((w0 + w1) / 2, PLAN_Y1 + 0.4, 1.7), 140, "b6cae6", 3.05, ((w0 + w1) / 2, PLAN_Y1 - 4, 0.6), 1.4)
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
            window_bay(a, b, ((.26, .26, .56), (.74, 1.2, .40), (.42, .26, .26))[bay], bay + 2)
            with group(((a + b) / 2, 0, 0)):
                convector(b - a - 0.07)
    for y0, y1 in EAST_WIN:
        light((PLAN_X1 + 0.4, (y0 + y1) / 2, 1.7), 92, "b6cae6", 2.0, (PLAN_X1 - 4, (y0 + y1) / 2, 0.6), 1.2)
    # No sun: it's snowing hard enough to lose the far side of the lot, so
    # the windows give the grey light of a late afternoon and no more.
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


def exit_sign():
    """A lit exit sign, face to -Y: green letters let into the white face of
    a thermoplastic housing, a canopy above it."""
    box(0, 0, 0, 0.330, 0.046, 0.190, fixture_white, 0.007)
    box(0, -0.0236, 0, 0.306, 0.0024, 0.166, laminate, 0.0008)
    text("EXIT", 0, -0.0258, 0, 0.128, exit_glow, "Sans-Bold")
    box(0, 0, 0.0985, 0.120, 0.060, 0.009, fixture_white, 0.003)
    cyl(0.140, -0.0252, -0.0735, 0.0030, 0.0016, F.red, rot=(pi / 2, 0, 0), n=12)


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
        door_closer(h)
    with item("exit-sign"), group(((x0 + x1) / 2, PLAN_Y1 - 0.08, OPEN_H + 0.3)):
        exit_sign()


def _wall_x(x0, x1, y, holes, faces=-1, tile=False, soft=0.05):
    """A wall along plan x from x0 to x1 whose room face is at y, facing
    -Y (faces=-1, the room south of it) or +Y (faces=1). holes in plan x."""
    mid = (x0 + x1) / 2
    if faces < 0:
        with group((mid, y, 0)):
            wall(x1 - x0, [(a - mid, b - mid, lo, hi) for a, b, lo, hi in holes], tile=tile, soft=soft)
    else:
        with group((mid, y, 0), rot=(0, 0, pi)):
            wall(x1 - x0, [(mid - b, mid - a, lo, hi) for a, b, lo, hi in holes], tile=tile, soft=soft)


def _wall_y(y0, y1, x, holes, faces=1, tile=False, ends=True):
    """A wall along plan y whose room face is at x, facing +X (faces=1) or
    -X. holes in plan y."""
    mid = (y0 + y1) / 2
    if faces > 0:
        # Local x runs north: plan y maps to local y - mid.
        with group((x, mid, 0), rot=(0, 0, -pi / 2 + pi)):
            wall(y1 - y0, [(a - mid, b - mid, lo, hi) for a, b, lo, hi in holes], tile=tile, ends=ends)
    else:
        with group((x, mid, 0), rot=(0, 0, -pi / 2)):
            wall(y1 - y0, [(mid - b, mid - a, lo, hi) for a, b, lo, hi in holes], tile=tile, ends=ends)


def _room_sign(x, y, label, rz=0):
    """A room's plate beside its door, one or two lines."""
    lines = label.split("\n")
    with group((x, y, 1.62), rot=(0, 0, rz)):
        box(0, -0.008, 0, 0.27, 0.012, 0.1 + 0.05 * (len(lines) - 1), frame_grey, 0.003)
        for k, line in enumerate(lines):
            text(line, 0, -0.016, 0.026 * (len(lines) - 1 - 2 * k), 0.034, laminate, "Sans-Bold")


SOUTH_DOORS = ((1.85, 2.75), (8.12, 8.95))  # Conference Room B, the office
SE_DOOR = (12.45, 13.35)
CONF_B_WIN = (3.2, 7.4)
# The staff office's window, and the corner office's: one that turns the
# corner beside its door, one the door's other side (IMG_3306, IMG_3307).
# assets/js/media/props.js glazes them.
STAFF_WIN = (9.5, 11.6)
SE_WIN_WEST = (-11.0, -9.94)  # in plan y
SE_WINS = ((12.05, 12.33), (13.5, 14.14))


def shaded_window(a, b, panes=1, post=0):
    """In a wall's own frame: an office window with a pale roller shade
    down behind each pane. post: the side (-1 or 1) where a corner post
    stands in place of the jamb."""
    step, w = (b - a) / panes, 0.05
    stops = [a + w / 2, *(a + step * k for k in range(1, panes)), b - w / 2]
    for i, x in enumerate(stops):
        if not (post < 0 and i == 0 or post > 0 and i == panes):
            box(x, 0.04, (SILL_IN + OPEN_H) / 2, w, 0.1, OPEN_H - SILL_IN, frame_grey, 0.002)
    # Head and sill run between the uprights: a short one with its ends
    # buried in them takes its light from inside and bakes half black.
    for x0, x1 in zip(stops, stops[1:]):
        for z in (SILL_IN + w / 2, OPEN_H - w / 2):
            box((x0 + x1) / 2, 0.04, z, x1 - x0 - w, 0.1, w, frame_grey, 0)
    box((a + b) / 2, WALL / 2, SILL_IN - 0.002, b - a, WALL + 0.04, 0.02, frame_grey, 0.002)
    for k in range(panes):
        x = a + step * (k + 0.5)
        box(x, 0.104, (SILL_IN + OPEN_H) / 2 + 0.01, step - 0.03, 0.002, OPEN_H - SILL_IN - 0.03, pale_shade, 0)
        box(x, 0.106, SILL_IN + 0.062, step - 0.03, 0.012, 0.02, frame_grey, 0.003)


def south():
    """The south rooms' front wall: Conference Room B with its door and a
    long window, the office beside it; the corner office's walls and door.
    The doors are shut."""
    (b0, b1), (o0, o1) = SOUTH_ROOMS
    sx, sy = SE_OFFICE
    holes = [(*SOUTH_DOORS[0], 0, OPEN_H), (*SOUTH_DOORS[1], 0, OPEN_H), (*CONF_B_WIN, SILL_IN, OPEN_H), (*STAFF_WIN, SILL_IN, OPEN_H)]
    with item("building"):
        _wall_x(b0, sx, PLAN_Y0, holes, faces=1, soft=0.16)
        # The corner office: its north wall (door) and west wall.
        _wall_x(sx, PLAN_X1, sy, [(*SE_DOOR, 0, OPEN_H), *((*w, SILL_IN, OPEN_H) for w in SE_WINS)], faces=1)
        # At a corner the front wall's end shows; the side wall stops behind
        # it, or the two faces fight along a dashed line.
        _wall_y(PLAN_Y0, sy - WALL, sx, [(*SE_WIN_WEST, SILL_IN, OPEN_H)], faces=-1, ends=False)
        # The base turns both corners with the walls' ends.
        for x, y in ((b0, PLAN_Y0), (sx, sy)):
            box(x - 0.006, y - WALL / 2 + 0.006, 0.05, 0.012, WALL + 0.012, 0.1, trim_grey, 0.001)
        # The south rooms' back wall and partitions (beyond the doors).
        box((b0 + WALL + o1) / 2, SOUTH_Y - WALL / 2, HEIGHT / 2, o1 - b0 - WALL, WALL, HEIGHT, paint, 0)
        box(b1, (SOUTH_Y + PLAN_Y0 - WALL) / 2, HEIGHT / 2, PART, PLAN_Y0 - WALL - SOUTH_Y, HEIGHT, paint, 0)
        box(o1 + PART / 2, (SOUTH_Y + PLAN_Y0 - WALL) / 2, HEIGHT / 2, PART, PLAN_Y0 - WALL - SOUTH_Y, HEIGHT, paint, 0)
        for a, b in SOUTH_DOORS:
            with group((0, PLAN_Y0, 0), rot=(0, 0, pi)):
                frame(-b, -a, OPEN_H)
        with group((0, sy, 0), rot=(0, 0, pi)):
            frame(-SE_DOOR[1], -SE_DOOR[0], OPEN_H)
        a, b = CONF_B_WIN
        with group((0, PLAN_Y0, 0), rot=(0, 0, pi)):
            storefront(-b, -a, SILL_IN, OPEN_H, [-b + (b - a) * k / 6 for k in range(1, 6)])
            box(-(a + b) / 2, WALL / 2, SILL_IN - 0.002, b - a, WALL + 0.04, 0.02, frame_grey, 0.002)
            shaded_window(-STAFF_WIN[1], -STAFF_WIN[0], 2)
        with group((0, sy, 0), rot=(0, 0, pi)):
            shaded_window(-SE_WINS[0][1], -SE_WINS[0][0], post=1)
            shaded_window(-SE_WINS[1][1], -SE_WINS[1][0])
        with group((sx, 0, 0), rot=(0, 0, -pi / 2)):
            shaded_window(-SE_WIN_WEST[1], -SE_WIN_WEST[0], post=-1)
        # The post the window turns round, and its corner of the sill.
        x0, x1, y0, y1 = sx - 0.014, SE_WINS[0][0] + 0.05, SE_WIN_WEST[1] - 0.05, sy + 0.014
        box((x0 + x1) / 2, (y0 + y1) / 2, (SILL_IN + OPEN_H) / 2, x1 - x0, y1 - y0, OPEN_H - SILL_IN, frame_grey, 0.003)
        x0, y1 = sx - 0.02, sy + 0.02
        box((x0 + x1) / 2, (y0 + y1) / 2, SILL_IN - 0.002, x1 - x0, y1 - y0, 0.02, frame_grey, 0.002)
        _room_sign((SOUTH_DOORS[0][1] + CONF_B_WIN[0]) / 2, PLAN_Y0 + 0.01, "CONFERENCE\nROOM B", pi)
        _room_sign(SOUTH_DOORS[1][1] + 0.3, PLAN_Y0 + 0.01, "STAFF ONLY", pi)
    # Shut, each in its frame, hinged to swing into its room (south).
    for (a, b), name in zip(SOUTH_DOORS, ("conf-b-door", "staff-door")):
        with group((0, PLAN_Y0, 0), rot=(0, 0, pi)):
            hang(-b, -a, OPEN_H, name, y=0.03, into=1, m=door_walnut, rose=0.009)
    with group((0, sy, 0), rot=(0, 0, pi)):
        hang(-SE_DOOR[1], -SE_DOOR[0], OPEN_H, "office-door-se", y=0.03, into=1, m=door_walnut, rose=0.009)


def half_caf_walls():
    """The Half Caf, the cafeteria side of the media center: its west wall
    with the main doors in from the cafeteria corridor, its south wall
    behind the booths, its east wall (Conference Room B's west wall)."""
    hx0, hx1, hy0, hy1 = HALF_CAF
    m0, m1 = MAIN
    with item("building"):
        _wall_y(hy0, hy1, hx0, [(m0, m1, 0, OPEN_H + 0.3)], faces=1, tile=True)
        _wall_x(hx0, hx1, hy0, [], faces=1, tile=True)
        _wall_y(SOUTH_Y, hy1 - WALL, hx1, [], faces=-1, ends=False)
        # Past Conference Room B, in the same pieces: a plain box's edge has no
        # points where this wall's has, and pinholes sparkled down the join.
        _wall_y(hy0, SOUTH_Y, hx1, [], faces=-1, ends=False)
        # The corridor beyond the main doors, lit by its own panels.
        c = (m0 + m1) / 2
        box(hx0 - 3.2, c, -0.03, 6, 6, 0.04, trim_grey, 0)
        tiled(hx0 - 4.15, hx0, c - 2.95, c + 2.95, -0.005, 1.22, "vinyl")
        box(hx0 - 3.2, c, HEIGHT + 0.03, 6, 6, 0.04, paint, 0)
        tiled(hx0 - 4.15, hx0 - WALL, c - 2.95, c + 2.95, HEIGHT, 2 * G, "ceiling", face=-1)
        box(hx0 - 4.2, c, HEIGHT / 2, 0.1, 6, HEIGHT, paint, 0)
        # A navy bulkhead where the Half Caf opens off the media center.
        box((PLAN_X0 + hx1) / 2, hy1 - 0.1, HEIGHT - 0.17, hx1 - PLAN_X0 + 0.012, 0.2, 0.36, navy_beam, 0.004)
        for y in (c - 3, c + 3):
            box(hx0 - 3.2, y, HEIGHT / 2, 6, 0.1, HEIGHT, paint, 0)
        with group((hx0, 0, 0), rot=(0, 0, pi / 2)):
            frame(m0, m1, OPEN_H + 0.3, depth=0.14)
        # Study Room A's back, behind the counter: its base, turning the
        # corner to the front wall's end, and the floor up to that.
        back, corner = ROOM_A[0] - PART, PLAN_X0 - WALL
        box((hx0 + corner) / 2, back - 0.006, 0.05, corner - hx0, 0.012, 0.1, trim_grey, 0.001)
        box(corner + 0.006, (back + hy1) / 2 - 0.012, 0.05, 0.012, hy1 - back, 0.1, trim_grey, 0.001)
        box((corner + PLAN_X0) / 2 + 0.006, hy1 - 0.006, 0.05, WALL + 0.012, 0.012, 0.1, trim_grey, 0.001)
    # Lockers down its far side, a classroom door between them.
    with item("corridor"), group((hx0 - 4.15, c, 0), rot=(0, 0, pi / 2)):
        for at, count in ((-2.28, 4), (1.24, 9)):
            with group((at, -0.162, 0)):
                lockers(count)
        with group((-0.94, 0, 0)):
            box(0, -0.02, 1.05, 0.9, 0.04, 2.1, door_walnut, 0.002)
            for x in (-0.48, 0.48):
                box(x, -0.03, 1.075, 0.06, 0.06, 2.15, frame_grey, 0.002)
            box(0, -0.03, 2.13, 1.02, 0.06, 0.06, frame_grey, 0.002)
            box(0.2, -0.042, 1.45, 0.14, 0.005, 0.7, black_plastic, 0)
            box(0.38, -0.06, 1.02, 0.10, 0.02, 0.02, chrome, 0.004)
    with item("lights"):
        for y in (c - 1.5, c + 1.2):
            panel(hx0 - 2.1, y, power=40)
    # The pair hinge on their outer edges, meet in the middle and open
    # out into the corridor, the way out of the building.
    with group((hx0, 0, 0), rot=(0, 0, pi / 2)):
        pair(m0, m1, OPEN_H + 0.3, ("door-r", "door-l"), y=0.06, swing=1.4, into=1, m=frame_grey)
    with item("exit-sign"), group((hx0 + 0.08, (m0 + m1) / 2, OPEN_H + 0.5), rot=(0, 0, pi / 2)):
        exit_sign()


def column():
    """The pillar south of the desk (turned frame, like the desk)."""
    from shared import COLUMN

    x, y = COLUMN
    with item("building"):
        box(x, y, HEIGHT / 2, 0.44, 0.44, HEIGHT, paint_post, 0)
        box(x, y, 0.05, 0.456, 0.456, 0.1, trim_grey, 0.002)


def pillars():
    """The rest of the pillar grid, in the plan frame."""
    from shared import PILLARS

    with item("building"):
        for x, y in PILLARS:
            box(x, y, HEIGHT / 2, 0.44, 0.44, HEIGHT, paint_post, 0)
            box(x, y, 0.05, 0.456, 0.456, 0.1, trim_grey, 0.002)


def build():
    """The plan-frame shell. stage.py adds front() and column() inside the
    quarter turn."""
    floors()
    ceilings()
    outer()
    pillars()
