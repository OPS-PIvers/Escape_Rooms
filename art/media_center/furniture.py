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
    MY_OFFICE,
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
H_SPINE = (UV["spines"][3] - UV["spines"][1]) / 4


def spine_row(k):
    """UV of one of the four rows of spines, cropped to a random stretch."""
    u0, v0, u1, v1 = UV["spines"]
    row = k % 4
    a = u0 + rng.uniform(0, 0.25) * (u1 - u0)
    return (a, v1 - (row + 1) * H_SPINE + 0.002, a + 0.5 * (u1 - u0), v1 - row * H_SPINE - 0.002)


def books(w, h, depth=0.2):
    """A shelf's worth of books: a dark block with a printed row of spines
    on its front (-Y), standing on z = 0."""
    box(0, depth / 2 + 0.004, h / 2, w, depth, h, black_plastic, 0.002)
    u0, v0, u1, v1 = spine_row(rng.randrange(4))
    # Keep the spines about 2.6 cm a book: crop the strip to the width.
    span = (u1 - u0) * min(1, w / 0.9)
    plane((0, -0.001, h / 2), w, h, atlas, (u0, v0, u0 + span, v1))


def caster(x, y, z=0.03):
    cyl(x, y, z, 0.025, 0.022, rubber, rot=(pi / 2, 0, 0), n=12)
    box(x, y, z + 0.035, 0.03, 0.03, 0.03, black_plastic, 0.004)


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


def mesh_chair():
    """Nesting chair: black mesh back, padded seat, black frame, arms, casters."""
    seat = 0.47
    box(0, 0, seat, 0.48, 0.45, 0.06, seat_fabric, 0.02)
    box(0, 0, seat - 0.04, 0.44, 0.4, 0.025, black_plastic, 0.004)
    # Back: frame and mesh.
    with group((0, 0.24, seat + 0.32), rot=(-0.14, 0, 0)):
        box(0, 0, 0, 0.46, 0.012, 0.42, mesh_black, 0.01)
        for s in (-1, 1):
            box(s * 0.235, 0, 0, 0.025, 0.03, 0.46, black_plastic, 0.008)
        box(0, 0, 0.225, 0.48, 0.03, 0.03, black_plastic, 0.01)
        box(0, 0, -0.2, 0.46, 0.03, 0.03, black_plastic, 0.008)
    # Legs and arms.
    for s in (-1, 1):
        x = s * 0.245
        tube([(x, -0.22, 0.05), (x, -0.16, seat - 0.03), (x, 0.2, seat - 0.03), (x, 0.26, 0.05)], 0.012, black_plastic)
        tube([(x, -0.12, seat + 0.03), (x, -0.1, seat + 0.2), (x, 0.18, seat + 0.2), (x, 0.24, seat + 0.12)], 0.011, black_plastic)
        box(x, 0.04, seat + 0.205, 0.04, 0.24, 0.02, black_plastic, 0.008)
        for y in (-0.22, 0.26):
            caster(x, y, 0.028)


def stool():
    """Counter stool: red polypropylene shell on four silver legs with a foot
    ring, like the ones round the puzzle table."""
    seat = 0.76
    box(0, 0, seat, 0.42, 0.4, 0.03, red, 0.012)
    with group((0, 0.2, seat + 0.2), rot=(-0.16, 0, 0)):
        box(0, 0, 0, 0.42, 0.025, 0.32, red, 0.012)
    for s in (-1, 1):
        box(s * 0.2, 0.18, seat + 0.05, 0.02, 0.03, 0.12, red, 0.006)
    for sx in (-1, 1):
        for sy in (-1, 1):
            tube([(sx * 0.17, sy * 0.16, seat - 0.02), (sx * 0.21, sy * 0.2, 0.01)], 0.011, silver)
    for z, r in ((0.3, 0.19),):
        ring(0, 0, z, r, 0.009, silver)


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


def flag():
    """Classroom flag on a pole slanting up and out from a wall bracket at
    the origin; the wall is at y = 0, the room toward -Y."""
    a, length = 0.72, 1.15
    tip = (0, -length * sin(a), length * cos(a))
    with group(rot=(a, 0, 0)):
        cyl(0, 0, length / 2, 0.01, length, gilt)
    ball(*tip, 0.03, 0.03, 0.03, gilt)
    box(0, 0.01, 0, 0.05, 0.02, 0.1, black_plastic, 0.004)
    # The cloth hangs from the upper half of the pole, stripes and canton,
    # draped flat across the room.
    fw, fh = 0.82, 0.54
    with group((0, -0.08, 0.62 - fh / 2), rot=(0, 0, -pi / 2)):
        for k in range(13):
            z = fh / 2 - (k + 0.5) * fh / 13
            plane((fw / 2 - 0.02, 0, z), fw, fh / 13 + 0.0005, flag_red if k % 2 == 0 else flag_white)
            plane((fw / 2 - 0.02, 0.001, z), fw, fh / 13 + 0.0005, flag_red if k % 2 == 0 else flag_white, rot=(pi / 2, 0, pi))
        plane((0.17, -0.002, fh / 2 - 0.15), 0.34, 0.29, flag_blue)
        plane((0.17, 0.003, fh / 2 - 0.15), 0.34, 0.29, flag_blue, rot=(pi / 2, 0, pi))


def wall_clock():
    """School wall clock, face toward -Y."""
    lathe(0, 0, 0, [(0, 0), (0.17, 0), (0.18, -0.01), (0.18, -0.05), (0.165, -0.055), (0, -0.055)], black_plastic, 40, rot=(pi / 2, 0, 0))
    cyl(0, -0.052, 0, 0.162, 0.004, laminate, rot=(pi / 2, 0, 0))
    for k in range(12):
        a = k * tau / 12
        box(0.135 * sin(a), -0.056, 0.135 * cos(a), 0.008, 0.002, 0.03, black_plastic, 0, rot=(0, -a, 0))
    # Hands: 11:02.
    for a, length, wd in ((11.03 / 12 * tau, 0.08, 0.012), (2 / 60 * tau, 0.125, 0.008)):
        box(length / 2 * sin(a), -0.059, length / 2 * cos(a), wd, 0.002, length, black_plastic, 0, rot=(0, -a, 0))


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
                with item(f"chair-{c}"), group((x + dx + rng.uniform(-0.05, 0.05), y - 0.38 - rng.uniform(-0.03, 0.05), 0), rot=(0, 0, pi + rng.uniform(-0.2, 0.2))):
                    mesh_chair()
                c += 1
    with item("display"), group((SCREEN_X, PLAN_Y1 - 0.42, 0), rot=(0, 0, 0.04)):
        display()
    # The teacher's table beside the display.
    with item("lectern"), group((2.65, PLAN_Y1 - 0.45, 0), rot=(0, 0, 0.08)):
        training_table(1.2, 0.6)
        with group((0.1, 0, 0.74)):
            laptop()
    with item("flag"), group((NORTH_WIN[1] + 0.45, PLAN_Y1 - 0.02, 1.75)):
        flag()
    with item("shelf-fiction"), group((PLAN_X1 - 0.18, 6.6, 0), rot=(0, 0, -pi / 2)):
        bookcase()
    return c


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
    cafes = ((4.2, -1.2), (5.05, -1.2), (6.9, -2.9), (7.75, -2.9), (6.2, 1.0))
    for i, (x, y) in enumerate(cafes):
        with item(f"table-cafe-{i}"), group((x, y, 0)):
            cafe_table()
    seats = [(4.2, -1.85, pi + 0.1), (5.1, -1.9, pi - 0.2), (4.1, -0.55, -0.1), (5.0, -0.5, 0.25)]
    seats += [(6.9, -3.55, pi + 0.15), (7.8, -3.6, pi - 0.1), (6.8, -2.25, 0.2), (7.7, -2.2, -0.15)]
    seats += [(5.55, 1.0, -pi / 2 + 0.2), (6.85, 1.1, pi / 2 - 0.1)]
    for x, y, r in seats:
        with item(f"chair-{c}"), group((x, y, 0), rot=(0, 0, r)):
            mesh_chair()
        c += 1
    # Low shelving: new books and graphic novels along the south wall, the
    # yearbooks and the paperbacks out on the floor.
    for i, x in enumerate((-3.6, -1.4)):
        with item(f"shelf-{i}"), group((x, PLAN_Y0 + 0.4, 0), rot=(0, 0, pi)):
            low_shelf()
    with item("shelf-2"), group((-0.6, -1.9, 0), rot=(0, 0, pi / 2)):
        low_shelf(1.6)
    with item("shelf-3"), group((8.6, -0.6, 0), rot=(0, 0, pi / 2)):
        low_shelf(1.6)
    # On the half wall over the Chromebook cart, like the real one.
    with item("clock"), group((HALF_X - 0.005, 5.85, 2.32), rot=(0, 0, -pi / 2)):
        wall_clock()
    with item("bin"), group((-0.35, 1.65, 0)):
        box(0, 0, 0.33, 0.36, 0.28, 0.66, bin_blue, 0.02)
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
        plane((-3.25 if sign == 0 else 4.0, Y1 - 0.004, 1.55), 0.42, 0.08, atlas, u)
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
    for o0, o1 in OFFICES:
        if (o0, o1) == MY_OFFICE:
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
    """Inside the quarter turn (see shared.py)."""
    posters()
    c = study_rooms(c)
    offices(c)
    import office

    office.build()
    with item("games"), group((5.8, Y1 - 0.25, 0)):
        game_shelf()
