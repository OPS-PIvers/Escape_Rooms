"""Loose furniture on the main floor and in the study rooms: the training
tables and mesh chairs facing the big display, the three high-top tables
(one with the jigsaw), cafe tables, low shelving, the game shelf, the flag,
the clock, the book posters over the study rooms and the study rooms' own
tables. classroom() and lounge() are in the plan frame; posters(),
study_rooms() and offices() in the turned frame (see shared.py).

Each builder models its piece at the origin facing -Y (its front, or the
way a sitter looks, toward -Y) and is placed with group()."""

from math import cos, pi, sin, tau
from random import Random

from studio import ball, box, cyl, group, item, lathe, plane, ring, text, tube

from layout import POSTERS, UV, sign_uv
from pieces import bar_stool as stool
from pieces import caster, flag, wall_clock
from pieces import nesting_chair as mesh_chair
from pieces import (
    booth_bench,
    booth_table,
    cube_table,
    high_back_chair,
    oval_table,
    face_out_shelf,
    lounge_chair,
    poly_chair,
    ream_shelf,
    recycling_bin,
    sectional,
    square_table,
    trash_can,
)
from shared import (
    CLASS_COLS,
    CLASS_ROWS,
    HALF_X,
    HEIGHT,
    HIGHTOPS,
    NORTH_WIN,
    OFFICES,
    PLAN_X1,
    PLAN_Y0,
    PLAN_Y1,
    ROOM_A,
    ROOM_B,
    STUDY_CY,
    STUDY_Y,
    MY_MOVE,
    WALL,
    Y1,
    alu,
    atlas,
    bin_blue,
    black_plastic,
    cardboard,
    chrome,
    chromebook,
    flag_blue,
    flag_red,
    flag_white,
    frame_grey,
    gilt,
    honey,
    jackets,
    pages,
    spine_art,
    laminate,
    laminate_grey,
    mesh_black,
    red,
    rubber,
    screen_dark,
    seat_fabric,
    silver,
)

rng = Random(31)
# paint.py::spines paints SPINE_COLS columns of spine designs in two rows:
# column 2j and 2j+1 are jacket colour j, each cell a 4.5 cm spine.
SPINE_COLS = 24
SPINE_T = 0.045


def spine_uv(j, variant, t):
    """UV of a printed spine of colour j, design 0-3, cropped about its
    middle to a book t metres thick."""
    u0, v0, u1, v1 = UV["spines"]
    cw = (u1 - u0) / SPINE_COLS
    ch = (v1 - v0) / 2
    col = 2 * j + variant % 2
    row = variant // 2
    uc = u0 + (col + 0.5) * cw
    half = 0.5 * cw * min(0.92, t / SPINE_T)
    top = v1 - row * ch
    return (uc - half, top - ch + 0.0015, uc + half, top - 0.0015)


def book(t, bh, d, j, out=0.0):
    """One book of jacket colour j standing at the origin's foot: its spine
    t wide at y = out facing -Y, page edges on top, its printed spine."""
    box(0, out + d / 2, bh / 2, t - 0.0015, d, bh, jackets[j], 0)
    box(0, out + d / 2 + 0.003, bh + 0.0006, t - 0.005, d - 0.008, 0.0012, pages, 0)
    plane((0, out - 0.0012, bh / 2), t - 0.0015, bh, spine_art, spine_uv(j, rng.randrange(4), t))


def books(w, h, depth=0.2):
    """A shelf's worth of real library books standing spine-out across w,
    centred on x = 0, spines at y = 0 facing -Y, on z = 0: mixed heights,
    thicknesses and jackets with printed titles and call-number labels,
    page edges on top, a few pushed back, and now and then one leaning
    on its neighbour at the end of the row."""
    x = -w / 2 + rng.uniform(0.0, 0.02)
    end = w / 2
    lean = rng.random() < 0.45 and w > 0.3
    while True:
        t = rng.choice((0.016, 0.02, 0.024, 0.028, 0.032, 0.038, 0.045))
        if x + t > end - (0.07 if lean else 0):
            break
        # Mostly hardcover YA height, some taller, the odd paperback.
        bh = h * rng.choice((0.7, 0.78, 0.84, 0.88, 0.9, 0.93, 0.96, 1.0))
        d = depth * rng.uniform(0.78, 1.0)
        with group((x + t / 2, 0, 0)):
            book(t, bh, d, rng.randrange(len(jackets)), rng.uniform(0.0, 0.01))
        x += t + rng.uniform(0.0, 0.0015)
    if lean:
        bh = h * 0.85
        t = 0.026
        with group((x + bh * sin(0.3) + 0.003, 0.004, 0), rot=(0, -0.3, 0)):
            with group((t / 2, 0, 0)):
                book(t, bh, depth * 0.9, rng.randrange(len(jackets)))


def training_table(w=1.5, d=0.6, h=0.74):
    """Flip-top training table: white top, silver T legs on casters, a grey
    perforated modesty panel."""
    box(0, 0, h - 0.0125, w, d, 0.025, laminate, 0.003)
    box(0, 0, h - 0.0275, w - 0.02, d - 0.02, 0.006, rubber, 0.001)
    # Grommet.
    cyl(w * 0.28, d * 0.3, h + 0.0005, 0.03, 0.002, black_plastic, n=20)
    for s in (-1, 1):
        x = s * (w / 2 - 0.12)
        box(x, 0, h / 2 - 0.02, 0.05, 0.035, h - 0.08, silver, 0.008)
        box(x, 0, 0.065, 0.05, d - 0.05, 0.035, silver, 0.008)
        # Angled brace up to the top rail.
        box(x, 0, h - 0.07, 0.045, d - 0.14, 0.035, silver, 0.008)
        for y in (-(d / 2 - 0.05), d / 2 - 0.05):
            caster(x, y)
    box(0, d * 0.2, h - 0.25, w - 0.3, 0.008, 0.32, alu, 0.002)


def puzzle_table(w=2.4):
    """High-top table in whitewashed laminate, slab ends to the floor."""
    d, h = 1.0, 0.98
    box(0, 0, h - 0.019, w, d, 0.038, laminate_grey, 0.003)
    for s in (-1, 1):
        box(s * (w / 2 - 0.019), 0, (h - 0.038) / 2, 0.038, d, h - 0.038, laminate_grey, 0.003)
    box(0, 0, h - 0.25, w - 0.08, 0.03, 0.4, laminate_grey, 0.002)


def cafe_table():
    box(0, 0, 0.735, 0.8, 0.8, 0.03, laminate, 0.004)
    cyl(0, 0, 0.36, 0.035, 0.7, silver)
    for a in range(4):
        r = pi / 4 + a * pi / 2
        box(0.24 * cos(r), 0.24 * sin(r), 0.03, 0.5, 0.05, 0.03, silver, 0.008, rot=(0, 0, r))


def game_shelf():
    """Low honey-oak case of board games and jigsaw boxes."""
    w, d, h = 1.0, 0.36, 0.92
    for s in (-1, 1):
        box(s * (w / 2 - 0.01), 0, h / 2, 0.02, d, h, honey)
    box(0, 0.17, h / 2, w, 0.015, h, honey)
    for z in (0.06, 0.35, 0.64, h - 0.01):
        box(0, 0, z, w - 0.02, d, 0.02, honey)
    colours = ["c43b2b", "2f63b8", "e8b628", "2a8a4a", "7c3e9a", "e07a2a", "d9d4c8", "1d1d1d"]
    from studio import material

    games = [material("Game box " + c, c, 0.4) for c in colours]
    for z in (0.07, 0.36, 0.65):
        y = 0.0
        stack = 0.0
        x = -w / 2 + 0.05
        while x < w / 2 - 0.25:
            bw = rng.uniform(0.25, 0.33)
            n = rng.randint(2, 5)
            stack = z
            for k in range(n):
                hh = rng.uniform(0.04, 0.07)
                box(x + bw / 2 + rng.uniform(-0.01, 0.01), y - 0.02, stack + hh / 2 + 0.011, bw, 0.24, hh, rng.choice(games), 0.003)
                stack += hh
                if stack > z + 0.25:
                    break
            x += bw + 0.03


def low_shelf(w=1.8, h=1.1, d=0.5):
    """Double-sided low library shelving in honey oak, books both sides."""
    for s in (-1, 1):
        box(s * (w / 2 - 0.015), 0, h / 2, 0.03, d, h, honey, 0.003)
    box(0, 0, h - 0.01, w, d + 0.02, 0.02, honey, 0.003)
    box(0, 0, 0.05, w - 0.04, d, 0.1, honey, 0.003)
    box(0, 0, h / 2, w - 0.04, 0.015, h - 0.1, honey)
    for z in (0.1, 0.6):
        box(0, 0, z + 0.008, w - 0.04, d, 0.016, honey)
        for side in (-1, 1):
            with group((0, side * 0.12, z + 0.016), rot=(0, 0, 0 if side < 0 else pi)):
                books(w - 0.08, rng.uniform(0.2, 0.24), 0.2)


def bookcase(w=0.9, h=1.9, d=0.32, shelves=5):
    """Honey-oak bookcase full of fiction, front to -Y."""
    for s in (-1, 1):
        box(s * (w / 2 - 0.01), 0, h / 2, 0.02, d, h, honey)
    box(0, d / 2 - 0.006, h / 2, w, 0.012, h, honey)
    box(0, 0, h - 0.01, w, d, 0.02, honey)
    step = (h - 0.12) / shelves
    for k in range(shelves):
        z = 0.08 + k * step
        box(0, 0, z, w - 0.02, d, 0.02, honey)
        with group((0, -0.03, z + 0.01)):
            books(w - 0.06, min(step - 0.06, rng.uniform(0.2, 0.25)), 0.22)
    box(0, -d / 2 + 0.01, 0.04, w - 0.02, 0.02, 0.08, honey)


def display():
    """Interactive flat panel on a mobile stand: two posts, a base with
    casters and a shelf. The screen faces -Y. The game draws on 'screen'."""
    sw, sh = 1.93, 1.11
    zc = 1.3
    box(0, 0, zc, sw + 0.03, 0.08, sh + 0.03, black_plastic, 0.01)
    box(0, -0.041, zc, sw - 0.02, 0.002, sh - 0.02, screen_dark, 0)
    box(0, -0.045, zc - sh / 2 - 0.003, 0.08, 0.004, 0.012, alu, 0.001)
    for s in (-1, 1):
        box(s * 0.35, 0.08, 0.8, 0.06, 0.04, 1.5, black_plastic, 0.006)
        box(s * 0.35, 0.04, 0.05, 0.08, 0.7, 0.05, black_plastic, 0.006)
        for y in (-0.28, 0.36):
            caster(s * 0.35, y)
    box(0, 0.08, 0.95, 0.76, 0.04, 0.06, black_plastic, 0.006)
    box(0, -0.12, 0.5, 0.7, 0.35, 0.02, black_plastic, 0.004)
    # A tangle of cables down one post.
    tube([(0.34, 0.1, zc - 0.4), (0.37, 0.14, 0.7), (0.4, 0.12, 0.3), (0.5, 0.3, 0.004)], 0.006, rubber, bezier=True)


def poster_frame(key, w=0.44, h=0.66):
    """A thin grey metal frame around one of the five book posters."""
    plane((0, -0.012, 0), w, h, atlas, UV[key])
    for s in (-1, 1):
        box(s * (w / 2 + 0.009), -0.008, 0, 0.018, 0.02, h + 0.036, frame_grey, 0.002)
        box(0, -0.008, s * (h / 2 + 0.009), w, 0.02, 0.018, frame_grey, 0.002)


def backpack(colour):
    from studio import material

    m = material("Backpack " + colour, colour, 0.75, speckle=60)
    box(0, 0, 0.22, 0.3, 0.17, 0.42, m, 0.05)
    box(0, -0.1, 0.16, 0.24, 0.06, 0.22, m, 0.03)
    for s in (-1, 1):
        tube([(s * 0.09, 0.08, 0.42), (s * 0.11, 0.14, 0.3), (s * 0.1, 0.1, 0.06)], 0.014, black_plastic, bezier=True)


def laptop(open_=True):
    box(0, 0, 0.008, 0.32, 0.22, 0.016, chromebook, 0.004)
    box(0, -0.02, 0.0165, 0.27, 0.11, 0.001, black_plastic, 0)
    if open_:
        with group((0, 0.11, 0.016), rot=(-0.3, 0, 0)):
            box(0, 0, 0.11, 0.32, 0.008, 0.22, chromebook, 0.003)
            box(0, -0.0045, 0.11, 0.29, 0.001, 0.18, screen_dark, 0)


def classroom():
    """East of the half wall: four rows of four training tables, chairs on
    their south side, all facing the big display on the north wall."""
    k = 0
    c = 0
    for y in CLASS_ROWS:
        for x in CLASS_COLS:
            with item(f"table-{k}"), group((x + rng.uniform(-0.03, 0.03), y, 0), rot=(0, 0, rng.uniform(-0.03, 0.03))):
                training_table()
            k += 1
            for dx in (-0.38, 0.38):
                with item(f"chair-{c}"), group((x + 0.87 * dx + rng.uniform(-0.03, 0.03), y - 0.52 - rng.uniform(-0.02, 0.04), 0), rot=(0, 0, pi + rng.uniform(-0.2, 0.2))):
                    mesh_chair()
                c += 1
    with item("display"), group((SCREEN_X, PLAN_Y1 - 0.42, 0), rot=(0, 0, 0.04)):
        display()
    # The teacher's table beside the display.
    # The teacher's table on the far side of the display from the exit.
    with item("lectern"), group((6.4, PLAN_Y1 - 0.5, 0), rot=(0, 0, 0.08)):
        training_table(1.2, 0.6)
        with group((0.1, 0, 0.74)):
            laptop()
    with item("flag"), group((NORTH_WIN[1] + 0.45, PLAN_Y1, 1.72)):
        flag(1.3)
    with item("shelf-fiction"), group((PLAN_X1 - 0.21, 6.6, 0), rot=(0, 0, -pi / 2)):
        bookcase()
    return c


# The open floor (plan frame), mirrored in assets/js/media/walk.js, from
# the teacher's detailed plan (/mnt/project-files/media-center/
# floor-plan-detailed.png). A grid of pillars (shared.PILLARS) runs
# across the floor in two rows; the red bench booths stand in the middle
# between the east pair, the lounge chairs in groups of three round oval
# tables along the east wall, two tall privacy chairs either side of the
# south-east pillar, the blue sectional with its face-out displays east of
# the high-tops, low square tables by the copier and by the south wall.
CAFES = ((2.15, 1.95, 0.03), (3.45, 1.95, -0.04), (1.9, -4.6, 0.05), (3.4, -4.6, -0.06))
SEATS = [
    (2.15, 1.25, pi + 0.1, "blue"), (2.15, 2.67, -0.08, "blue"),
    (3.45, 1.25, pi - 0.12, "mesh"),
    (1.9, -3.88, 0.12, "blue"), (1.18, -4.6, -pi / 2 + 0.1, "blue"),
    (3.4, -3.88, -0.1, "mesh"),
]
BOOTHS = (0.7, -1.2)  # booth table centres (y), long axis N-S
BOOTH_X = 5.1
LOUNGE_XS = (7.45, 8.3, 9.15)  # the three chairs of each row
LOUNGE_ROWS = ((1.3, 0.0), (-0.3, pi), (-1.14, 0.0), (-2.72, pi))  # (y, facing)
OVALS = (0.5, -1.93)
PRIVACY = ((10.0, -2.62), (10.0, -3.98))
SECTIONAL = (2.2, -1.0)
# The pillar is plan (0.3, 1.95), 0.44 square. Copy paper on a shelf hard
# against its south face, facing east like the copier; the bins stand
# behind the shelf, west, with room to pass the high-top stools.
REAMS = (0.31, 1.265, 0)
BIN_RECYCLE = (-0.14, 1.45, 0)
BIN_TRASH = (-0.13, 0.95, 0)


def lounge(c):
    """The open floor south of the desk: the three high-tops down the
    south-west (the jigsaw on the first), cafe tables, low shelving, the
    clock on the half wall and a recycling bin by the pillar."""
    s = 0
    for n, (hx, hy) in enumerate(HIGHTOPS):
        name = "puzzle-table" if n == 0 else "hightop"
        with item(name), group((hx, hy, 0), rot=(0, 0, pi / 2)):
            puzzle_table(1.8)
            if n == 0:
                # The jigsaw's box stands on end at one corner.
                box(0.65, 0.32, 1.12, 0.3, 0.06, 0.24, cardboard, 0.003)
        for dy in (-0.45, 0.45):
            for side in (-1, 1):
                with item(f"stool-{s}"), group((hx + side * 0.68, hy + dy + rng.uniform(-0.06, 0.06), 0), rot=(0, 0, (-pi / 2 if side > 0 else pi / 2) + rng.uniform(-0.25, 0.25))):
                    stool()
                s += 1
    # The open floor east of the high-tops, from the teacher's photos:
    # square café tables with blue shell chairs (and a stray mesh chair),
    # long tables with red and white bench sofas by the east windows, two blue lounge
    # chairs by the windows, a blue sectional backed by a face-out display.
    for i, (x, y, r) in enumerate(CAFES):
        with item(f"table-cafe-{i}"), group((x, y, 0), rot=(0, 0, r)):
            square_table()
    for x, y, r, kind in SEATS:
        with item(f"chair-{c}"), group((x, y, 0), rot=(0, 0, r)):
            poly_chair() if kind == "blue" else mesh_chair(arms=False)
        c += 1
    for i, yc in enumerate(BOOTHS):
        with item(f"booth-{i}"):
            with group((BOOTH_X, yc, 0), rot=(0, 0, pi / 2)):
                booth_table()
            for side in (-1, 1):
                with group((BOOTH_X + side * 0.58, yc, 0), rot=(0, 0, -side * pi / 2)):
                    booth_bench()
    k = 0
    for y, face in LOUNGE_ROWS:
        for x in LOUNGE_XS:
            with item(f"lounge-{k}"), group((x, y, 0), rot=(0, 0, face + rng.uniform(-0.03, 0.03))):
                lounge_chair()
            k += 1
    for i, y in enumerate(OVALS):
        with item(f"lounge-table-{i}"), group((LOUNGE_XS[1], y, 0)):
            oval_table(1.9, 0.55)
    for i, (x, y) in enumerate(PRIVACY):
        with item(f"lounge-tall-{i}"), group((x, y, 0), rot=(0, 0, -pi / 2 + (0.1 if i else -0.1))):
            high_back_chair()
    sx, sy = SECTIONAL
    with item("sofa"), group((sx, sy, 0)):
        sectional()
    with item("shelf-3"), group((sx, sy + 0.58, 0), rot=(0, 0, pi)):
        face_out_shelf(2.2, 1.0)
    with item("shelf-3"), group((sx - 1.29, sy - 0.6, 0), rot=(0, 0, -pi / 2)):
        face_out_shelf(1.2, 1.0, keys=("moons", "winter", "lighthouse"))
    with item("sofa"), group((sx + 0.25, sy - 1.0, 0)):
        cube_table()
    # Copy paper on a low shelf beside the copier.
    with item("reams"), group((REAMS[0], REAMS[1], 0), rot=(0, 0, pi / 2)):
        ream_shelf()
    # Low shelving: new books and graphic novels along the south wall, the
    # yearbooks and the paperbacks out on the floor.
    for i, x in enumerate((-3.4, -1.3)):
        with item(f"shelf-{i}"), group((x, PLAN_Y0 + 0.4, 0), rot=(0, 0, pi)):
            low_shelf()
    with item("shelf-2"), group((-0.6, -1.9, 0), rot=(0, 0, pi / 2)):
        low_shelf(1.6)
    # On the half wall over the Chromebook cart, like the real one.
    with item("clock"), group((HALF_X - 0.005, 5.85, 2.32), rot=(0, 0, -pi / 2)):
        wall_clock()
    # The big blue recycling bin and a black trash can either side of the
    # copier, which stands with its back to the pillar.
    with item("bin"):
        with group(BIN_RECYCLE, rot=(0, 0, pi / 2 + 0.06)):
            recycling_bin()
        with group(BIN_TRASH):
            trash_can()
    return c


def posters():
    """Five framed book posters along the north wall over the study rooms,
    each with a little numbered plate under it."""
    xs = (-2.55, -1.4, 0.4, 2.2, 3.35)
    for i, (key, x) in enumerate(zip(POSTERS, xs)):
        with item(f"poster-{i}"), group((x, Y1, 2.47)):
            poster_frame(key)
            box(0, -0.008, -0.38, 0.06, 0.006, 0.035, alu, 0.002)
            text(str(i + 1), 0, -0.012, -0.38, 0.026, black_plastic, "Sans-Bold")


def study_rooms(c):
    for name, (x0, x1), sign in (("study-a", ROOM_A, 0), ("study-b", ROOM_B, 1)):
        cx = (x0 + x1) / 2
        cy = STUDY_CY
        with item(name), group((cx, cy, 0)):
            training_table(1.8, 0.9)
        for dx, dy, r in ((-0.5, -0.7, pi + 0.1), (0.5, -0.7, pi - 0.15), (-0.5, 0.7, 0.1), (0.5, 0.7, -0.2)):
            with item(f"chair-{c}"), group((cx + dx, cy + dy, 0), rot=(0, 0, r)):
                mesh_chair()
            c += 1
        # Room sign beside the door, on the main-floor face.
        u = sign_uv(sign)
        plane((-3.25 if sign == 0 else ROOM_B[1] - 0.3, Y1 - 0.004, 1.55), 0.42, 0.08, atlas, u)
    # Whiteboard on Room A's back wall, cork board in Room B.
    with item("study-a"):
        ax = (ROOM_A[0] + ROOM_A[1]) / 2
        plane((ax, STUDY_Y - 0.034, 1.45), 1.6, 0.8, atlas, UV["whiteboard"])
        box(ax, STUDY_Y - 0.02, 1.45, 1.66, 0.025, 0.86, alu, 0.004)
        box(ax, STUDY_Y - 0.06, 1.03, 1.2, 0.06, 0.02, alu, 0.004)
        cy = STUDY_CY
        # Theo's things: a backpack on a chair and an open Chromebook.
        with group((ax + 0.75, cy + 0.85, 0)):
            backpack("3a4f2e")
        with group((ax - 0.3, cy - 0.15, 0.74), rot=(0, 0, 0.2)):
            laptop()
    with item("study-b"):
        bx = (ROOM_B[0] + ROOM_B[1]) / 2
        with group((bx, STUDY_Y - 0.01, 1.5)):
            plane((0, -0.012, 0), 1.0, 1.0, atlas, UV["bulletin"])
            box(0, -0.005, 0, 1.04, 0.012, 1.04, honey, 0.004)
    return c


SCREEN_X = 4.6


def offices(c):
    """The other two staff offices: a desk against the back wall, a chair
    and a low bookcase, seen through their windows. The one you can walk
    into is office.py's."""
    for k, (o0, o1) in enumerate(OFFICES):
        if k == 1:
            continue
        cx = (o0 + o1) / 2
        with item(f"table-office-{round(o0)}"), group((cx + 0.2, STUDY_Y - 0.4, 0), rot=(0, 0, pi)):
            training_table(1.5, 0.7)
        with item(f"chair-{c}"), group((cx + 0.2, STUDY_Y - 1.05, 0), rot=(0, 0, pi + rng.uniform(-0.4, 0.4))):
            mesh_chair()
        c += 1
        with item(f"shelf-office-{round(o0)}"), group((o1 - 0.25, (Y1 + STUDY_Y) / 2 + 0.3, 0), rot=(0, 0, -pi / 2)):
            bookcase(0.9, 1.2, 0.32, 3)
    return c


def plan_build():
    c = classroom()
    return lounge(c)


def turned_build(c):
    """Inside the quarter turn (see shared.py), and inside stage.py's
    group that moves the office column EAST."""
    posters()
    c = study_rooms(c)
    offices(c)
    import office

    # office.py models the walk-in office at MY_OFFICE; it stands MY_MOVE
    # along the front wall from there.
    with group((MY_MOVE, 0, 0)):
        office.build()
    with item("games"), group((-3.2, Y1 - 0.25, 0)):
        game_shelf()
