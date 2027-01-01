"""Loose furniture on the main floor and in the study rooms: the training
tables and mesh chairs facing the big display, the three high-top tables
(one with the jigsaw), cafe tables, low shelving, the game shelf, the flag,
the clock, the book posters over the study rooms and the study rooms' own
tables. classroom() and lounge() are in the plan frame; posters(),
study_rooms() and offices() in the turned frame (see shared.py).

Each builder models its piece at the origin facing -Y (its front, or the
way a sitter looks, toward -Y) and is placed with group()."""

from math import cos, pi, sin
from random import Random

from studio import box, cyl, group, item, mark, marking, material, plane, text, tube

from layout import COVERS, POSTERS, UV, print_uv, sign_uv
from props.decor import backpack, flag, jigsaw, pinned, poster_frame, recycling_bin, sanitizer_dispenser, sign_holder, trash_can, wall_clock
from props.electronics import desk_phone, display, keyboard, laptop, mouse, slim_monitor
from props.seating import bar_stool as stool
from props import workspace, finishes as F
from props.seating import club_chair, high_back_chair, poly_chair, sectional, booth_bench, wing_chair, wire_stool
from props.seating import nesting_chair as mesh_chair
from props.shelving import bookcase, cover_stand, face_out_shelf, ream_shelf
from props.tables import (
    bar_counter,
    base_cabinets,
    booth_table,
    conference_table,
    cube_table,
    oval_table,
    puzzle_table,
    side_table,
    round_table,
    square_table,
    training_table,
    wall_cabinets,
)
from shared import (
    CLASS_COLS,
    CLASS_ROWS,
    DOOR_A,
    DOOR_B,
    HALF_CAF,
    MAIN,
    SCREEN_X,
    SOUTH_ROOMS,
    PLAN_Y0,
    SOUTH_Y,
    HALF_X,
    HIGHTOPS,
    NORTH_WIN,
    OFFICES,
    PLAN_X1,
    PLAN_Y1,
    ROOM_A,
    ROOM_B,
    STUDY_CY,
    STUDY_Y,
    MY_MOVE,
    Y1,
    alu,
    atlas,
    black_plastic,
    honey,
    shelve,
    PLAN_X0,
    WALL,
    PART,
)
import lived_in

rng = Random(31)
# The jigsaw is the lighthouse poster's picture without its lettering (a
# crop of its atlas cell). This is only its baked base: the game draws the
# face over it at full resolution with its cut lines and the four holes,
# which change with each game (assets/js/media/props.js).
JIGSAW_CROP = (54 / 503, 150 / 674, 450 / 503, 528 / 674)
# paint.py::spines paints SPINE_COLS columns of spine designs in two rows:
# column 2j and 2j+1 are jacket colour j, each cell a 4.5 cm spine.
SPINE_COLS = 24
SPINE_T = 0.045


def classroom():
    """East of the half wall: five rows of three 1.8 m training tables,
    each with two chairs side by side on its south side, all facing the big
    display on the north wall."""
    k = 0
    c = 0
    for y in CLASS_ROWS:
        for x in CLASS_COLS:
            with item(f"table-{k}"), group((x + rng.uniform(-0.02, 0.02), y, 0), rot=(0, 0, rng.uniform(-0.015, 0.015))):
                training_table(1.8, 0.6, folding=True)
            k += 1
            # Tucked in, as a class is told to leave them: pulled out, the
            # backs stood a hand's width from the row behind.
            for dx in (-0.42, 0.42):
                with item(f"chair-{c}"), group((x + dx + rng.uniform(-0.02, 0.02), y - 0.37 - rng.uniform(0, 0.06), 0), rot=(0, 0, pi + rng.uniform(-0.08, 0.08))):
                    mesh_chair(arms=False, folding=True)
                c += 1
    with item("display"), group((SCREEN_X, PLAN_Y1 - 0.42, 0)):
        # Its lead goes to an outlet on the wall behind it.
        display(lead=[(0.47, 0.24, 0.07), (0.56, 0.36, 0.075), (0.61, 0.388, 0.16), (0.62, 0.387, 0.262)])
        with group((0.62, 0.42, 0.30)):
            workspace.outlet()
            box(0, -0.020, -0.025, 0.030, 0.026, 0.032, F.black_plastic, 0.004)
    # The teacher's table to the side of the display, toward the windows.
    with item("lectern"), group((10.9, PLAN_Y1 - 0.5, 0), rot=(0, 0, -0.05)):
        training_table(1.2, 0.6)
        with group((0.1, 0, 0.74)):
            laptop()
        with group((-.362,.062,.74)):
            workspace.stack(5,seed=93)
        with group((.415,-.04,.74),rot=(0,0,-.04)):
            workspace.stack(2,seed=81)
    with item("flag"), group((NORTH_WIN[1] + 0.45, PLAN_Y1, 1.72)):
        flag(1.3, strands=150)
    # Two bookcases of fiction on the east wall, south of the exit.
    for y in (3.6, 2.45):
        with item("shelf-fiction"), group((PLAN_X1 - 0.2, y, 0), rot=(0, 0, -pi / 2)):
            lived_in.fiction(first=y == 3.6)
    lived_in.classroom(CLASS_COLS, CLASS_ROWS)
    return c


# The open floor (plan frame), mirrored in assets/js/media/walk.js, from
# the teacher's detailed plan (/mnt/project-files/media-center/
# floor-plan-detailed.png, 41 px per metre). Pillars (shared.PILLARS) in
# two rows; the red bench booths in the middle between the east pair; the
# lounge chairs in rows of three round two oval tables along the east
# wall; two tall privacy chairs either side of the south-east pillar; the
# blue sectionals with their face-out displays east of the high-tops; low
# square tables with a chair on each side by the copier and by the south
# rooms; three low shelves across the way into the Half Caf.
LOWER = ((3.7, -0.1), (6.0, -0.1), (3.85, -10.0), (6.45, -10.0))
BOOTHS = (-1.35, -3.74)  # booth table centres (y), long axis N-S
BOOTH_X = 8.28
LOUNGE_XS = (11.33, 12.35, 13.37)  # the three chairs of each row
LOUNGE_ROWS = ((-0.32, 0.0), (-2.54, pi), (-3.94, 0.0), (-5.75, pi))  # (y, facing)
OVALS = (-1.44, -4.85)
# Mostly navy, a grey pair side by side and a boxy red one at a row's end,
# as they stand in the photos.
LOUNGE_CLOTH = {2: "chair_red", 4: "chair_ash", 5: "chair_ash", 11: "chair_red"}
PRIVACY = ((13.8, -6.68, 0.46), (13.8, -8.65, 0.30))  # x, y, how far to its right the table stands
# The reading group, between the high-tops and booths and down toward the
# south pillars (the plan's dashed box, and IMG_3307 and 3308): two corner
# couches facing each other well apart, open carpet between them and a low
# table of its own in front of each. The north one is the games chest
# (CHEST in assets/js/media/walk.js). Keep every shelf attached to its L.
READING = (3.0, -4.75)
CHEST = (READING[0], -3.92)
LOW_TABLE = (READING[0] - 0.13, -5.52)
SECTIONALS = ((READING[0]-.5, READING[1]+2, 0.0), (READING[0]+.5, READING[1]-2, pi))
# How each high-top stool was left: how far it was pulled out, slid along
# the table and turned. Nobody tucks them all in square.
PUSHED = (
    (0.0, 0.03, 0.12), (0.13, -0.05, -0.42), (0.02, -0.02, -0.16), (-0.03, 0.05, 0.08), (0.10, 0.04, 0.46), (0.0, -0.03, -0.21),
    (0.03, 0.05, -0.33), (-0.02, 0.0, 0.05), (0.12, -0.04, 0.38), (0.0, 0.03, -0.12), (0.01, 0.05, 0.24), (0.08, 0.0, -0.29),
    (-0.03, 0.0, -0.06), (0.05, 0.05, 0.31), (0.0, -0.05, 0.17), (0.12, 0.02, -0.36), (0.02, 0.0, -0.1), (-0.02, 0.04, 0.14),
)
# Copy paper on a shelf hard against the pillar's south face, facing east
# like the copier; the bins stand behind it, west.
REAMS = (1.08, 0.095)
BIN_RECYCLE = (0.63, 0.28)
BIN_TRASH = (0.64, -0.22)
# (shell.py stops the floor strip either side of the second.)
LUNCH_SHELVES = ((-3.95, -10.95, 0.0), (-1.86, -11.1, -0.35), (0.02, -11.88, -0.65))


def lounge(c):
    """The open floor south of the desk."""
    s = 0
    for n, (hx, hy) in enumerate(HIGHTOPS):
        name = "puzzle-table" if n == 0 else "hightop"
        with item(name), group((hx, hy, 0), rot=(0, 0, pi / 2)):
            puzzle_table(2.25, ends=F.whitewash, top=F.whitewash)
            if n == 0:
                # The aides' lighthouse jigsaw, done but for four pieces in
                # a row near the top right of the sky, and its box.
                with group((0.42, 0.02, 0.98), rot=(0, 0, 0.03)):
                    jigsaw("lighthouse", 0.56, 0.6, crop=JIGSAW_CROP, seams=False)
                with group((-0.12, 0.08, 0.98)):
                    lived_in.puzzle_box(JIGSAW_CROP)
                with group((0.02, 0.40, 0.98), rot=(0, 0, 0.12)):
                    lived_in.puzzle_sign()
        # Three stools down each long side.
        for dy in (-0.72, 0.0, 0.72):
            for side in (-1, 1):
                out, along, turn = PUSHED[s]
                with item(f"stool-{s}"), group((hx + side * (0.7 + out), hy + dy + along, 0), rot=(0, 0, (-pi / 2 if side > 0 else pi / 2) + turn)):
                    stool()
                s += 1
    # Low square tables, one chair on each side.
    for i, (x, y) in enumerate(LOWER):
        with item(f"table-cafe-{i}"), group((x, y, 0), rot=(0, 0, rng.uniform(-0.04, 0.04))):
            square_table()
        for dx, dy, r in ((0, 0.64, 0.0), (0, -0.64, pi), (0.64, 0, -pi / 2), (-0.64, 0, pi / 2)):
            with item(f"chair-{c}"), group((x + dx, y + dy, 0), rot=(0, 0, r + rng.uniform(-0.12, 0.12))):
                poly_chair() if (c + i) % 5 else mesh_chair(arms=False)
            c += 1
    for i, yc in enumerate(BOOTHS):
        with item(f"booth-{i}"):
            with group((BOOTH_X, yc, 0), rot=(0, 0, pi / 2)):
                booth_table(2.1, 0.9, panel=F.whitewash)
            for side in (-1, 1):
                with group((BOOTH_X + side * 0.76, yc, 0), rot=(0, 0, -side * pi / 2)):
                    booth_bench(2.1)
    k = 0
    for y, face in LOUNGE_ROWS:
        for x in LOUNGE_XS:
            # The end chairs of each three turn in toward the oval table.
            side = (x > LOUNGE_XS[1]) - (x < LOUNGE_XS[1])
            turn = -side * 0.2 * (1 if face == 0.0 else -1)
            with item(f"lounge-{k}"), group((x + rng.uniform(-0.03, 0.03), y, 0), rot=(0, 0, face + turn + rng.uniform(-0.04, 0.04))):
                cloth = getattr(F, LOUNGE_CLOTH.get(k, "chair_navy"))
                (club_chair if cloth is F.chair_red else wing_chair)(cloth)
            k += 1
    for i, y in enumerate(OVALS):
        with item(f"lounge-table-{i}"), group((LOUNGE_XS[1], y, 0)):
            oval_table(2.0, 0.7)
    # The privacy chairs by the pillar, a laptop table at the arm of each.
    for i, (x, y, right) in enumerate(PRIVACY):
        with item(f"lounge-tall-{i}"), group((x, y, 0), rot=(0, 0, -pi / 2 + (0.08 if i else -0.08))), marking(free=True):
            high_back_chair()
            # At the front corner, its foot just under the chair's edge.
            with group((right, -0.75, 0)):
                side_table()
    # Mostly covers, as on the real ones. No title twice on one case; the
    # few that show on both cases of a corner sit at their far ends.
    novels = {**dict.fromkeys(POSTERS), **COVERS}
    for n, (sx, sy, r) in enumerate(SECTIONALS):
        with item("sofa"), group((sx, sy, 0), rot=(0, 0, r)):
            sectional()
        # Low displays wrap the outside of the couch, hard against its
        # backs, their books to the room. The end one runs on to the corner.
        order = list(novels)
        Random(41 + n).shuffle(order)
        with item("shelf-3"), group((sx, sy + (0.58 if n == 0 else -0.58), 0), rot=(0, 0, pi + r)):
            face_out_shelf(2.2, 1.0, keys=order[:15], rng=Random(104+n), rows=[[3, 2, 2], [2, 2, 3]], boards=COVERS)
        with item("shelf-3"), group((sx, sy, 0), rot=(0, 0, r)), group((-1.29, -0.225, 0), rot=(0, 0, -pi / 2)):
            face_out_shelf(1.97, 1.0, keys=order[15:] + order[1:9], rng=Random(205+n), card=False, rows=[[2, 2, 3], [2, 3, 1]], boards=COVERS)
            # Reading lists and a few more covers along the top.
            with group((-0.62, -0.07, 1.0), rot=(0, 0, 0.10)):
                sign_holder(*((("WINTER", "READS"), F.enamel_red) if n else (("WORLD", "LIT", "PICKS"), F.poly_navy)))
            with group((-0.26 if n else 0.62, -0.05, 1.0), rot=(0, 0, -0.07)):
                cover_stand(order[9], 0.86, boards=COVERS, back=True)
    with item("table-low"), group((*LOW_TABLE, 0), rot=(0, 0, 0.05)):
        cube_table(wood="greige")
    with item("game-chest"), group((*CHEST, 0)):
        cube_table(lid="game-lid", wood="greige")
        with item("game-pieces"),group((.156,0,.34)):
            workspace.game_tray()
        from props import museum
        with item("game-pad"),group((-.112,-.01,.34),rot=(0,0,-.053)):
            museum.folder(.245,.308,board=F.flag_blue)
            with group((-.012,-.005,.013)):
                museum.notepad(.187,.244)
    # A magnetic bookmark on a bound volume on the north display.
    from props.books import book
    with item("shelf-3"),group((2.919,-2.166,1),rot=(0,0,pi-.085)):
        with group((-.094,-.105,.015),rot=(0,pi/2,0)):
            book(.03,.188,.22,2,rng=Random(81),bound=True)
        with item("game-key"),group((.003,.038,.030)):
            workspace.magnetic_bookmark()
    # Copy paper on a low shelf beside the copier.
    with item("reams"), group((REAMS[0], REAMS[1], 0), rot=(0, 0, pi / 2)):
        ream_shelf()
    # Three low shelves across the way into the Half Caf, to keep the
    # lunch crowd out: new books, graphic novels, the yearbooks.
    stock = (lived_in.new_books, lived_in.graphic_novels, lived_in.yearbooks)
    for i, (x, y, r) in enumerate(LUNCH_SHELVES):
        with item(f"shelf-{i}"), group((x, y, 0), rot=(0, 0, r)):
            stock[i]()
    shelve()
    lived_in.lounge(LOUNGE_XS, OVALS, LOWER, BOOTH_X, BOOTHS)
    # On the half wall over the Chromebook cart, like the real one.
    with item("clock"), group((HALF_X - 0.005, 5.48, 2.32), rot=(0, 0, -pi / 2)):
        wall_clock()
        # The day's schedule, the cart's rules and a bell.
        with group((.14, 0, -.56)):
            pinned((atlas, UV["schedule"]), .24, .32, tilt=.012)
        with group((-.17, 0, -.54), rot=(0, -.018, 0)):
            flyer("CHROMEBOOK HELP")
        box(.59,-.021,.226,.182,.045,.086,F.laminate,.009)
        for side in (-1,1):
            cyl(.59+.047*side,-.045,.226,.022,.005,F.panel_grey,rot=(pi/2,0,0))
    with item("chromebooks"):
        with group((HALF_X-.002,4.59,.286),rot=(0,0,-pi/2)):
            workspace.outlet()
            box(0,-.025,-.025,.032,.044,.035,F.black_plastic,.004)
        # Cord from the charging cabinet with slack by the wall.
        tube([(4.908,4.59,.262),(4.875,4.59,.251),(4.843,4.591,.212),
              (4.796,4.562,.068),(4.78,4.551,.03),(4.76,4.542,.012),
              (4.73,4.539,.006),(4.708,4.541,.0055)], .005, F.rubber, bezier=True, steps=5)
        tube([(4.708,4.541,.0055),(4.573,4.696,.0055),(4.612,4.81,.0055),
              (4.73,4.77,.0055),(4.766,4.64,.0055),(4.872,4.778,.0055),
              (4.866,4.87,.0055)], .005, F.rubber, bezier=True, steps=9)
        tube([(4.866,4.87,.0055),(4.866,4.903,.014),(4.863,4.93,.047),
              (4.849,4.989,.21),(4.843,4.996,.23)], .005, F.rubber, bezier=True, steps=6)
    with item("bin"):
        with group((BIN_RECYCLE[0], BIN_RECYCLE[1], 0), rot=(0, 0, pi / 2 + 0.06)):
            recycling_bin()
        with group((BIN_TRASH[0], BIN_TRASH[1], 0)):
            trash_can()
    return c


# How far each counter stool was left out from the counter, and its turn.
CAF_STOOLS = ((0.0, 0.03), (0.03, -0.05), (0.17, 0.09), (0.0, -0.04), (0.14, -0.10), (0.02, 0.02))


# The middle of the two café tables: 0.7 m clear of the booths behind them.
CAF_TABLE_Y = -14.24


def half_caf(c):
    """The Half Caf, between the cafeteria and the media center: a high
    counter with six stools along Conference Room A's back, two tables,
    and a row of wall booths along the south wall."""
    hx0, hx1, hy0, hy1 = HALF_CAF
    with item("cafe-counter"), group(((hx0 + 0.02 + 3.25 / 2), hy1 - 0.4, 0)):
        bar_counter(3.25, 0.6, 1.0)
    # Three each side of the counter's middle leg, elbow room between them.
    for k, (out, turn) in enumerate(CAF_STOOLS):
        x = hx0 + 0.02 + 3.25 / 2 + (0.29 + 0.525 * (k % 3)) * (1 if k > 2 else -1)
        with item(f"stool-{100 + k}"), group((x, hy1 - 0.90 - out, 0), rot=(0, 0, pi + turn)):
            wire_stool()
    # Two tables a metre clear of the main doors, with a 0.9 m aisle
    # between the counter stools and their chairs (on the north side, so
    # the booths along the wall keep their own way in).
    for i, x in enumerate((hx0 + 2.25, hx0 + 4.1)):
        y = CAF_TABLE_Y
        # Turned so the screen hangs away from the chairs' knees.
        with item(f"table-cafe-{4 + i}"), group((x, y, 0), rot=(0, 0, pi)):
            training_table(1.5, 0.6)
        for dx in (-0.38, 0.38):
            for dy, r in ((0.505, 0.0),):
                with item(f"chair-{c}"), group((x + dx, y + dy, 0), rot=(0, 0, r + rng.uniform(-0.15, 0.15))):
                    poly_chair()
                c += 1
    lived_in.half_caf([(hx0 + 2.25, CAF_TABLE_Y), (hx0 + 4.1, CAF_TABLE_Y)], (hx0 + 0.02 + 3.25 / 2, hy1 - 0.4, 1.0001),
                      [hx0 + 0.875 + i * 1.75 for i in range(6)], hy0 + 0.02)
    lived_in.half_caf_wall(hx0, PLAN_X0 - WALL, ROOM_A[0] - PART, 1.0, MAIN[1] + 0.50)
    # Wall booths: a table end-on to the south wall, a bench either side.
    for i in range(6):
        x = hx0 + 0.875 + i * 1.75
        with item(f"booth-{2 + i}"):
            # End-on to the wall: 0.9 m deep, like the plan's.
            with group((x, hy0 + 0.47, 0), rot=(0, 0, pi / 2)):
                booth_table(0.9, 0.75)
            for side in (-1, 1):
                with group((x + side * 0.625, hy0 + 0.47, 0), rot=(0, 0, -side * pi / 2)):
                    booth_bench(0.9, 0.5)
    return c


def conf_b(c):
    """Conference Room B, behind its glass on the south side: a long
    table with six chairs a side, base and hanging cabinets on the back
    wall at the west end."""
    x0, x1 = SOUTH_ROOMS[0]
    # Centred between the front wall and the back, east of the cabinets,
    # so there's a way round behind the chairs.
    cx, cy = (x0 + x1) / 2 + 0.72, (PLAN_Y0 - 0.15 + SOUTH_Y) / 2  # inside the 15 cm front wall
    with item("conf-b"), group((cx, cy, 0)):
        conference_table(3.4, 1.0)
    for k in range(6):
        x = cx - 1.5 + k * 0.6
        for dy, r in ((0.62, 0.0), (-0.62, pi)):
            with item(f"chair-{c}"), group((x + rng.uniform(-0.03, 0.03), cy + dy, 0), rot=(0, 0, r + rng.uniform(-0.05, 0.05))):
                mesh_chair()
            c += 1
    with item("conf-b"):
        with group((x0 + 0.25 + 0.7, SOUTH_Y + 0.3, 0), rot=(0, 0, pi)):
            base_cabinets(1.4, fitted=True)
        with group((x0 + 0.25 + 0.7, SOUTH_Y + 0.17, 2.25), rot=(0, 0, pi)):
            wall_cabinets(1.4)
    return c


def posters():
    """Five framed book posters along the north wall over the study rooms,
    each with a little numbered plate under it."""
    xs = (-4.1, -2.95, -1.3, -0.15, 2.6)
    for i, (key, x) in enumerate(zip(POSTERS, xs)):
        with item(f"poster-{i}"), group((x, Y1, 2.53)):
            poster_frame(key, .46, .62, mount=.046)
            box(0, -0.008, -0.336, 0.06, 0.006, 0.032, alu, 0.002)
            text(str(i + 1), 0, -0.012, -0.336, 0.026, black_plastic, "Sans-Bold")


def study_rooms(c):
    """Conference Room A (the game's Study Room A) has a round table for
    four; Conference Room C (Study Room B) a long table across the room,
    plan east-west, which is turned y here."""
    ax = (ROOM_A[0] + ROOM_A[1]) / 2
    ay = STUDY_CY + 0.15  # a little toward the back wall, clear of the door
    with item("study-a"), group((ax, ay, 0)):
        round_table(1.07)
    # Two chairs toward the door and two toward the back wall, splayed so
    # there's a way round the table along the side walls.
    for a in (pi / 2 - 0.48, pi / 2 + 0.48, -pi / 2 - 0.48, -pi / 2 + 0.48):
        with item(f"chair-{c}"), group((ax + 0.77 * cos(a), ay + 0.77 * sin(a), 0), rot=(0, 0, a - pi / 2 + rng.uniform(-0.15, 0.15))):
            mesh_chair()
        c += 1
    bx = (ROOM_B[0] + ROOM_B[1]) / 2
    # Long axis plan north-south, so both ends of the table stay open.
    with item("study-b"), group((bx, STUDY_CY + 0.08, 0)):
        training_table(1.8, 1.0)
    for dy, r in ((0.8, 0.0), (-0.8, pi)):
        for dx in (-0.45, 0.45):
            with item(f"chair-{c}"), group((bx + dx, STUDY_CY + 0.08 + dy, 0), rot=(0, 0, r + rng.uniform(-0.15, 0.15))):
                mesh_chair()
            c += 1
    for sign, (d0, d1) in enumerate((DOOR_A, DOOR_B)):
        # Room sign over the door, on the main-floor face.
        plane(((d0 + d1) / 2, Y1 - 0.004, 2.25), 0.42, 0.08, atlas, sign_uv(sign))
    # Whiteboard on Room A's back wall, cork board in Room B.
    with item("study-a"):
        plane((ax, STUDY_Y - 0.034, 1.45), 1.6, 0.8, atlas, UV["whiteboard"])
        box(ax, STUDY_Y - 0.02, 1.45, 1.66, 0.025, 0.86, alu, 0.004)
        box(ax, STUDY_Y - 0.06, 1.03, 1.2, 0.06, 0.02, alu, 0.004)
        # Theo's things: a backpack on a chair and an open Chromebook.
        with group((ax - 0.85, STUDY_Y - 0.3, 0), rot=(0, 0, 0.3)):
            backpack("3a4f2e")
        with group((ax - 0.21, STUDY_CY - 0.07, 0.74), rot=(0, 0, 0.2)):  # props.js puts its screen here
            laptop()
        lived_in.board_tray(ax, STUDY_Y - 0.066, 1.041)
        # Framed work from the art room on the side wall.
        with group((ROOM_A[0], STUDY_CY + 0.35, 1.55), rot=(0, 0, pi / 2)):
            poster_frame(w=.52, h=.52, picture=(atlas, print_uv(1)), mount=.055)
    lived_in.study_a(ax, ay)
    lived_in.study_b(bx, STUDY_CY + 0.08, STUDY_Y - 0.01)
    with item("study-b"):
        with group((bx, STUDY_Y - 0.01, 1.5)):
            plane((0, -0.012, 0), 1.0, 1.0, atlas, UV["bulletin"])
            box(0, -0.005, 0, 1.04, 0.012, 1.04, honey, 0.004)
    return c




paper = material("Office paper", "f2f2ee", 0.7)
mug_white = material("Mug white", "eeeeea", 0.25, coat=0.4)
mug_blue = material("Mug blue", "2b4a8c", 0.25, coat=0.4)


def offices(c):
    """The other two staff offices: a desk against the back wall, a chair
    and a low bookcase, seen through their windows. The one you can walk
    into is office.py's."""
    for k, (o0, o1) in enumerate(OFFICES):
        if k in (1, 2, 3):
            continue
        cx = (o0 + o1) / 2
        with item(f"table-office-{round(o0)}"):
            with group((cx + 0.2, STUDY_Y - 0.4, 0), rot=(0, 0, pi)):
                training_table(1.5, 0.7)
            # A working desk: two monitors, keyboard and mouse, a phone,
            # papers and a mug, a pen cup.
            top = 0.74
            for dx, turn in ((-0.29, 0.18), (0.29, -0.18)):
                with group((cx + 0.2 + dx, STUDY_Y - 0.22, top), rot=(0, 0, turn)), group((0, 0, 0.37)):
                    slim_monitor(0.54, 0.32, neck=0.205)
            with group((cx + 0.2, STUDY_Y - 0.55, top)):
                keyboard()
            with group((cx + 0.2, STUDY_Y - 0.55, top)):
                mouse(0.32, 0.0)
            with group((cx - 0.34, STUDY_Y - 0.44, top), rot=(0, 0, 0.15 + 0.05 * k)):
                desk_phone(cord_back=True)
            for j in range(4 + k):
                box(cx + 0.78, STUDY_Y - 0.45, top + 0.002 + j * 0.004, 0.216, 0.279, 0.003, paper, 0, rot=(0, 0, rng.uniform(-0.12, 0.12)))
            cyl(cx + 0.7, STUDY_Y - 0.68, top + 0.05, 0.04, 0.1, mug_white if k % 2 else mug_blue)
            cyl(cx - 0.5, STUDY_Y - 0.15, top + 0.05, 0.035, 0.1, black_plastic)
        with item(f"chair-{c}"), group((cx + 0.2, STUDY_Y - 1.05, 0), rot=(0, 0, pi + rng.uniform(-0.4, 0.4))):
            mesh_chair()
        c += 1
        with item(f"shelf-office-{round(o0)}"), group((o1 - 0.25, (Y1 + STUDY_Y) / 2 + 0.3, 0), rot=(0, 0, -pi / 2)):
            bookcase(0.9, 1.2, 0.32, 3, once=[])
    return c


pale_blue = material("Flyer blue", "c9dcea", 0.7)


def notice(title, lines, paper=F.copy_paper, w=.216, h=.279):
    """A photocopied flyer taped at the origin, its face toward -Y."""
    box(0, -.0012, 0, w, .0012, h, paper, 0)
    text(title, 0, -.0022, h * .30, min(.03, 1.45 * w / len(title)), black_plastic, "Sans-Bold")
    box(0, -.0021, h * .23, w * .8, .0006, .0016, black_plastic, 0)
    for k, line in enumerate(lines):
        text(line, 0, -.0022, h * (.10 - .115 * k), min(.0165, 1.7 * w / max(map(len, lines))), black_plastic, "Sans-Regular")


def flyer(key, w=.216, h=.279):
    """One of Paul's printed notices taped at the origin, facing -Y."""
    from layout import NOTICES, paper_uv

    box(0, -.0008, 0, w, .0008, h, F.copy_paper, 0)
    plane((0, -.0019, 0), w, h, atlas, paper_uv("notice", NOTICES.index(key)))


def dressing():
    """What a school pins to its pillars and doors (the photos): prints down
    the copier's pillar with the bell schedule under them, a sanitizer
    dispenser by the booths, club flyers, framed student work over the
    south windows. None of it is a clue."""
    from shared import COLUMN, PILLARS

    half = .2215
    px, py = -COLUMN[1], COLUMN[0]
    with item("dressing"):
        # South face, over the copy paper; west face, toward the offices.
        for face, sheets in (((px, py - half, 0), (4, 3, 5)), ((px - half, py, 0), (0, 1, 2))):
            with group(face, rot=(0, 0, 0 if face[1] < py else -pi / 2)):
                for k, index in enumerate(sheets):
                    with group((.008 * (-1) ** k, 0, 2.42 - .30 * k)):
                        pinned((atlas, print_uv(index)), .27, .27, tilt=.012 * (1 - k))
                if face[1] < py:
                    with group((0, 0, 1.47)):
                        pinned((atlas, UV["schedule"]), .24, .32)
        # The pillar by the booths and the one across from the lounge.
        with group((PILLARS[0][0], PILLARS[0][1] - half, 0)):
            with group((0, 0, 1.12)):
                sanitizer_dispenser()
            with group((0, 0, 1.74)):
                pinned((atlas, UV["schedule"]), .27, .36, tilt=-.008)
        x, y = PILLARS[3]
        with group((x, y + half, 0), rot=(0, 0, pi)):
            with group((0, 0, 1.12)):
                sanitizer_dispenser()
            with group((-.02, 0, 1.70)):
                flyer("WINTER READING")
        with group((x - half, y, 1.62), rot=(0, 0, -pi / 2)):
            flyer("BOOK CLUB")
        # Framed work from the art room, over the south windows.
        for x, index in ((3.95, 1), (5.3, 3), (6.65, 0), (10.55, 5)):
            with group((x, PLAN_Y0, 2.46), rot=(0, 0, pi)):
                poster_frame(w=.52, h=.52, picture=(atlas, print_uv(index)), mount=.055)
    # Flyers on two of the shut doors, on their front faces.
    with item("conf-b-door"), group((2.30, PLAN_Y0 - .007, 1.52), rot=(0, 0, pi)):
        notice("RESERVED", ("Yearbook staff", "Periods 6 and 7"), w=.279, h=.216)


def school_day():
    """What the class before left lying about: the reason a real room never
    looks like its brochure. None of it is a clue."""
    from office import cup
    from shared import COLUMN

    hx, hy = HIGHTOPS[0]
    with item("dressing"):
        with group((hx, hy, .98), rot=(0, 0, pi / 2)):
            # Somebody's homework by the jigsaw, half done.
            with group((-.76, -.22, 0), rot=(0, 0, .19)):
                workspace.loose_sheets(3, seed=8)
                with group((.004, .003, .0034), rot=(0, 0, -.03)):
                    lived_in.worksheet("work-3")
                with group((.06, -.05, .0052), rot=(0, 0, 1.06)):
                    workspace.pencil()
            with group((-.92, .17, 0), rot=(0, 0, -.34)):
                workspace.stack(2, seed=11)
            with group((-.47, -.30, 0)):
                cup(0, 0, .036, .19, F.poly_blue, F.black_plastic)
        # A bag slumped against the end of the table.
        with group((hx + .17, hy - 1.125 - .135, 0), rot=(0, 0, .09)):
            backpack("33424f")
        # The other two high-tops.
        with group((HIGHTOPS[1][0], HIGHTOPS[1][1], .98), rot=(0, 0, pi / 2)):
            with group((.61, .19, 0), rot=(0, 0, 2.9)):
                laptop(open_=False)
            with group((-.35, -.24, 0), rot=(0, 0, -.27)):
                workspace.loose_sheets(5, seed=5)
        with group((HIGHTOPS[2][0], HIGHTOPS[2][1], .98), rot=(0, 0, pi / 2)):
            with group((-.68, .21, 0), rot=(0, 0, 3.3)):
                workspace.stack(3, seed=21)
            with group((.2, -.2, 0), rot=(0, 0, .5)):
                workspace.pencil()
        # Tissues beside the toner on the paper shelf, a few test prints.
        with group((REAMS[0], REAMS[1], 1.1), rot=(0, 0, pi / 2)):
            with group((-.315, .02, 0), rot=(0, 0, 1.45)):
                workspace.tissue_box()
        # The copier's lead, to the socket on the back of its pillar.
        px, py = -COLUMN[1], COLUMN[0]
        with group((px + .09, py + .2215, .32), rot=(0, 0, pi)):
            workspace.outlet()
            box(0, -.022, -.025, .034, .036, .032, F.black_plastic, .006)
        tube([(px + .09, py + .262, .295), (px + .095, py + .285, .27), (px + .11, py + .285, .11), (px + .13, py + .29, .018),
              (px + .12, py + .35, .0065), (px + .08, py + .43, .0065), (px + .13, py + .49, .0065), (px + .19, py + .45, .0065),
              (px + .225, py + .425, .03), (px + .238, py + .42, .10)], .0048, F.rubber, bezier=True)


def office_flag():
    """The small flag over the offices, between two doors (the photos)."""
    with item("flag"), group((-5.275, Y1, 2.23), scale=(.56, .56, .56)):
        flag(1.3, strands=150)


def door_flyers():
    """In the turned frame: club flyers on a shut office door."""
    a = OFFICES[3][1] - .6
    with item("office-door-3"), group((a, Y1 + .007, 1.5)):
        with group((-.12, 0, .02), rot=(0, .015, 0)):
            flyer("DEBATE TEAM")
        with group((.13, 0, -.04), rot=(0, -.02, 0)):
            flyer("TUTORING")


def caf_prints():
    """Three more of the art room's prints, over every other booth."""
    hx0, _, hy0, _ = HALF_CAF
    with item("dressing"):
        for i, index in ((1, 2), (3, 4), (5, 1)):
            with group((hx0 + 0.875 + i * 1.75, hy0, 1.80), rot=(0, 0, pi)):
                poster_frame(w=.62, h=.62, picture=(atlas, print_uv(index)), mount=.065)


def plan_build():
    dressing()
    caf_prints()
    school_day()
    c = classroom()
    c = lounge(c)
    c = half_caf(c)
    return conf_b(c)


def turned_build(c):
    """Inside the quarter turn (see shared.py), and inside stage.py's
    group that moves the office column EAST."""
    posters()
    door_flyers()
    office_flag()
    c = study_rooms(c)
    offices(c)
    import office

    # office.py models the walk-in office at MY_OFFICE; it stands MY_MOVE
    # along the front wall from there.
    with group((MY_MOVE, 0, 0)):
        office.build()
    with item("games"), group((-3.2, Y1 - 0.25, 0)):
        lived_in.game_shelf()
