"""The working end of the media center: the circulation desk with its
photo wall, computer and phone, the copier, the Chromebook cart, the
returns cart, the book bin under the drop and the compact shelving on
its rails, with an old print server forgotten on the fixed range."""

from math import cos, pi, sin, tau
from random import Random

from studio import box, cyl, group, item, plane, ring, text, tube

from layout import UV, print_uv, range_uv, sign_uv
from shared import (
    AISLE,
    DESK_RX,
    DESK_X,
    DESK_Y0,
    DESK_Y1,
    FIXED_Y,
    RANGE_D,
    RANGE_H,
    RANGE_X0,
    RANGE_X1,
    VINYL,
    Y0,
    alu,
    atlas,
    black_plastic,
    chrome,
    chromebook,
    copier_dark,
    copier_white,
    enamel,
    enamel_light,
    honey,
    laminate,
    laminate_grey,
    range_south,
    rubber,
    screen_dark,
    screen_glow,
    silver,
)
from furniture import books, caster, mesh_chair
from studio import material

rng = Random(57)
beige = material("Beige plastic", "cfc4a8", 0.5)
paper_white = material("Copy paper", "f4f4f0", 0.7)
sanitizer = material("Sanitizer bottle", "d9e8ea", 0.2, coat=0.5)
bin_grey = material("Bin grey", "7a7d80", 0.45)
TOP = 1.07  # transaction counter
DOOR_SWING = 1.9  # the cart's doors, open (assets/js/media/view.js)
WORK = 0.76  # staff work surface


def panel_run(x, y0, y1, h, face):
    """Grey laminate front panels from y0 to y1 at x, facing -X (face=-1),
    split into 1.2 m modules with dark reveals."""
    n = max(1, round((y1 - y0) / 1.2))
    step = (y1 - y0) / n
    for k in range(n):
        a = y0 + k * step
        box(x, a + step / 2, h / 2 + 0.01, 0.05, step - 0.012, h - 0.02, laminate_grey, 0.003)
        box(x - face * 0.005, a, h / 2, 0.04, 0.012, h, black_plastic, 0)


def desk():
    """Circulation desk: a long counter facing west with a lowered middle,
    a return along the north, and a staff work surface behind both."""
    lo, hi = -0.25, 0.85  # the lowered (accessible) stretch
    # West face.
    panel_run(DESK_X, DESK_Y0, lo, TOP, -1)
    panel_run(DESK_X, hi, DESK_Y1, TOP, -1)
    box(DESK_X, (lo + hi) / 2, WORK / 2, 0.05, hi - lo, WORK, laminate_grey, 0.003)
    # Transaction tops overhang toward the customer.
    for a, b in ((DESK_Y0, lo), (hi, DESK_Y1 + 0.05)):
        box(DESK_X - 0.1, (a + b) / 2, TOP + 0.015, 0.38, b - a, 0.03, laminate, 0.004)
    box(DESK_X - 0.06, (lo + hi) / 2, WORK + 0.015, 0.2, hi - lo, 0.03, laminate, 0.004)
    # North return, facing north.
    with group((0, 0, 0)):
        n = 2
        step = (DESK_RX - DESK_X) / n
        for k in range(n):
            a = DESK_X + k * step
            box(a + step / 2, DESK_Y1 + 0.025, TOP / 2 + 0.01, step - 0.012, 0.05, TOP - 0.02, laminate_grey, 0.003)
        box((DESK_X + DESK_RX) / 2, DESK_Y1 + 0.1, TOP + 0.015, DESK_RX - DESK_X + 0.05, 0.36, 0.03, laminate, 0.004)
        box(DESK_RX, DESK_Y1 - 0.3, TOP / 2, 0.05, 0.7, TOP, laminate_grey, 0.003)
    # South end panel.
    box(DESK_X + 0.37, DESK_Y0, TOP / 2, 0.7, 0.05, TOP, laminate_grey, 0.003)
    # Staff work surfaces.
    box(DESK_X + 0.38, (DESK_Y0 + DESK_Y1) / 2, WORK, 0.7, DESK_Y1 - DESK_Y0, 0.03, laminate, 0.004)
    box((DESK_X + 0.73 + DESK_RX) / 2, DESK_Y1 - 0.35, WORK, DESK_RX - DESK_X - 0.73, 0.7, 0.03, laminate, 0.004)
    # Photo wall: prints taped along both faces.
    k = 0
    for y in [DESK_Y0 + 0.25 + i * 0.27 for i in range(6)] + [hi + 0.2 + i * 0.27 for i in range(4)]:
        z = 0.75 + (0.28 if k % 2 else 0) + rng.uniform(-0.03, 0.03)
        with group((DESK_X - 0.027, y, z), rot=(0, 0, -pi / 2 + rng.uniform(-0.04, 0.04))):
            plane((0, 0, 0), 0.2, 0.25, atlas, print_uv(k % 6))
        k += 1
    for x in [DESK_X + 0.3 + i * 0.3 for i in range(6)]:
        z = 0.72 + (0.3 if k % 2 else 0)
        with group((x, DESK_Y1 + 0.052, z), rot=(0, 0, pi)):
            plane((0, 0, 0), 0.2, 0.25, atlas, print_uv(k % 6))
        k += 1
    # "Please return books here" card in a stand on the counter.
    with group((DESK_X - 0.12, -1.25, TOP + 0.03), rot=(0, 0, -pi / 2)):
        box(0, 0.02, 0.06, 0.24, 0.004, 0.12, alu, 0.001, rot=(0.25, 0, 0))
        plane((0, 0.0, 0.065), 0.22, 0.05, atlas, sign_uv(3), rot=(pi / 2 - 0.25, 0, 0))
    # Sanitizer and a pencil cup on the counter.
    cyl(DESK_X - 0.15, 1.6, TOP + 0.1, 0.035, 0.17, sanitizer)
    cyl(DESK_X - 0.15, 1.6, TOP + 0.2, 0.012, 0.03, copier_white)
    cyl(DESK_X - 0.12, 0.95, TOP + 0.06, 0.04, 0.09, chromebook)


def monitor():
    """Office monitor on a stand, screen to -Y, the screen picture on 'screen'."""
    box(0, 0, 0.02, 0.24, 0.2, 0.015, black_plastic, 0.004)
    box(0, 0.05, 0.2, 0.06, 0.03, 0.34, black_plastic, 0.006)
    box(0, 0.0, 0.36, 0.56, 0.05, 0.34, black_plastic, 0.008)
    plane((0, -0.026, 0.37), 0.52, 0.3, atlas, UV["screen"])


def staff_side():
    with item("computer"), group((DESK_X + 0.42, 1.0, WORK + 0.015), rot=(0, 0, pi / 2)):
        monitor()
        box(0, -0.3, 0.01, 0.44, 0.14, 0.02, black_plastic, 0.004)
        box(0.32, -0.3, 0.012, 0.06, 0.1, 0.025, black_plastic, 0.012)
        # A barcode scanner in its cradle.
        box(-0.35, -0.2, 0.05, 0.07, 0.07, 0.1, black_plastic, 0.01)
    with item("phone"), group((DESK_X + 0.42, -0.55, WORK + 0.015), rot=(0, 0, pi / 2 + 0.2)):
        box(0, 0, 0.03, 0.2, 0.22, 0.06, black_plastic, 0.01, rot=(0.25, 0, 0))
        box(-0.07, 0.01, 0.075, 0.05, 0.2, 0.04, black_plastic, 0.015)
    # Drawer pedestal under the counter; the top drawer slides out to +X.
    px, py = DESK_X + 0.38, -1.35
    box(px, py, 0.35, 0.6, 0.42, 0.7, laminate_grey, 0.003)
    with item("drawer"), group((px + 0.31, py, 0.58)):
        box(0, 0, 0, 0.02, 0.4, 0.16, laminate_grey, 0.003)
        box(0.018, 0, 0, 0.012, 0.16, 0.02, alu, 0.004)
    for z in (0.38, 0.17):
        box(px + 0.31, py, z, 0.02, 0.4, 0.2, laminate_grey, 0.003)
        box(px + 0.328, py, z + 0.06, 0.012, 0.16, 0.02, alu, 0.004)
    with item("chair-desk"), group((DESK_X + 1.05, 0.4, 0), rot=(0, 0, pi / 2 + 0.4)):
        mesh_chair()
    # Blue tub of returns on the return worksurface.
    with item("book-tub"), group((4.15, DESK_Y1 - 0.35, WORK + 0.015)):
        from shared import bin_blue

        box(0, 0, 0.12, 0.6, 0.4, 0.24, bin_blue, 0.02)
        with group((0, 0.05, 0.2), rot=(0.3, 0, 0)):
            books(0.5, 0.2, 0.1)


def copier():
    """Floor-standing copier, front to -Y: paper drawers, the print engine
    with its output bay, the scanner and document feeder, a tilted panel."""
    box(0, 0, 0.24, 0.62, 0.66, 0.46, copier_white, 0.01)
    for z in (0.1, 0.24, 0.38):
        box(0, -0.332, z, 0.58, 0.006, 0.004, copier_dark, 0)
        box(0, -0.335, z + 0.05, 0.16, 0.01, 0.02, copier_dark, 0.004)
    box(0, 0.02, 0.62, 0.62, 0.62, 0.32, copier_white, 0.01)
    # Output bay: a dark recess with paper in it.
    box(0, -0.12, 0.62, 0.5, 0.42, 0.16, copier_dark, 0.004)
    with item("tray"):
        for k in range(6):
            box(0.02 + rng.uniform(-0.01, 0.01), -0.14, 0.55 + k * 0.003, 0.22, 0.29, 0.002, paper_white, 0, rot=(0, 0, rng.uniform(-0.04, 0.04)))
    box(0, 0.02, 0.84, 0.62, 0.62, 0.12, copier_white, 0.01)
    box(0, 0.04, 0.92, 0.5, 0.42, 0.06, copier_dark, 0.01)
    with group((0.2, -0.34, 0.86), rot=(0.7, 0, 0)):
        box(0, 0, 0, 0.26, 0.17, 0.02, copier_dark, 0.006)
        box(0, -0.011, 0.0, 0.22, 0.003, 0.13, screen_glow, 0, rot=(pi / 2, 0, 0))
    # The red badge of the brand on the front.
    cyl(-0.22, -0.335, 0.72, 0.035, 0.008, material("Badge red", "c8262b", 0.3), rot=(pi / 2, 0, 0))
    for x in (-0.25, 0.25):
        for y in (-0.28, 0.3):
            caster(x, y, 0.015)


def chromebook_cart():
    """Grey steel charging cart, doors to -Y, thirty Chromebooks in slots."""
    w, d, h = 0.96, 0.6, 1.0
    box(0, 0, h / 2 + 0.08, w, d, h - 0.06, enamel, 0.008)
    box(0, 0, h + 0.07, w + 0.03, d + 0.03, 0.03, enamel, 0.008)
    # Vents on the sides.
    for s in (-1, 1):
        for k in range(5):
            box(s * (w / 2 + 0.001), 0, 0.3 + k * 0.05, 0.004, 0.3, 0.012, black_plastic, 0)
    # Inside: Chromebooks standing in slots, seen when the doors open.
    box(0, 0.02, 0.62, w - 0.06, d - 0.1, 0.012, enamel_light, 0)
    for row, z in enumerate((0.36, 0.78)):
        for k in range(15):
            x = -w / 2 + 0.06 + k * (w - 0.12) / 14
            if (row, k) in ((0, 3), (1, 9)):
                continue
            box(x, 0.02, z, 0.02, 0.3, 0.22, chromebook, 0.003)
    # The doors are modelled (and baked) swung open, so the inside of the
    # cart gets light; the game turns them shut until the lock is solved.
    for side, name in ((-1, "cart-door-l"), (1, "cart-door-r")):
        with item(name), group((side * (w / 2 - 0.005), -d / 2 - 0.006, 0.58), rot=(0, 0, side * DOOR_SWING)):
            box(-side * w / 4, 0, 0, w / 2 - 0.012, 0.012, h - 0.1, enamel, 0.004)
            box(-side * (w / 2 - 0.06), -0.015, 0.05, 0.02, 0.02, 0.18, chrome, 0.006)
            for k in range(6):
                box(-side * w / 4, -0.007, 0.25 + k * 0.025, w / 2 - 0.12, 0.002, 0.008, black_plastic, 0)
    # The combination lock that holds the doors.
    with item("cart-lock"), group((0, -d / 2 - 0.03, 0.62)):
        box(0, 0, 0, 0.05, 0.025, 0.07, black_plastic, 0.006)
        for k in range(4):
            cyl(0, -0.014, 0.02 - k * 0.013, 0.012, 0.01, alu, rot=(0, pi / 2, 0), n=12)
    # Push handle and casters.
    for s in (-1, 1):
        box(s * (w / 2 + 0.03), -0.2, h - 0.05, 0.025, 0.025, 0.08, chrome, 0.006)
    tube([(-(w / 2 + 0.03), -0.2, h - 0.01), (w / 2 + 0.03, -0.2, h - 0.01)], 0.013, chrome)
    for sx in (-1, 1):
        for sy in (-1, 1):
            caster(sx * (w / 2 - 0.06), sy * (d / 2 - 0.06))
    # Sign-out clipboard on top.
    with item("clipboard"), group((-0.18, 0.05, h + 0.087), rot=(0, 0, 0.15)):
        box(0, 0, 0, 0.23, 0.32, 0.004, material("Hardboard", "6b4a2e", 0.6), 0.002)
        box(0, 0.14, 0.006, 0.1, 0.03, 0.01, alu, 0.003)
        box(0, -0.01, 0.0025, 0.21, 0.28, 0.001, paper_white, 0)


def returns_cart():
    """Wooden book truck with shelves both sides, front to -Y."""
    w, h = 0.9, 1.08
    for s in (-1, 1):
        box(s * w / 2, 0, h / 2 + 0.06, 0.025, 0.42, h, honey, 0.004)
    box(0, 0, 0.6, w - 0.03, 0.012, 1.0, honey, 0.002)
    for z in (0.16, 0.56):
        box(0, 0, z, w - 0.03, 0.42, 0.02, honey, 0.003)
        for side in (-1, 1):
            with group((0, side * 0.105, z + 0.01), rot=(0, 0, 0 if side < 0 else pi)):
                books(w - 0.08, rng.uniform(0.21, 0.25), 0.18)
    box(0, 0, h + 0.07, w + 0.03, 0.12, 0.02, honey, 0.004)
    for sx in (-1, 1):
        for sy in (-1, 1):
            caster(sx * (w / 2 - 0.04), sy * 0.16)


def book_bin():
    """Grey depressible book bin on casters under the drop slot."""
    box(0, 0, 0.4, 0.7, 0.5, 0.7, bin_grey, 0.02)
    box(0, 0, 0.76, 0.72, 0.52, 0.03, bin_grey, 0.01)
    for sx in (-1, 1):
        for sy in (-1, 1):
            caster(sx * 0.3, sy * 0.2)


def handwheel():
    """Three-spoke handwheel facing -X at the origin."""
    with group(rot=(0, 0, -pi / 2)):
        cyl(0, -0.03, 0, 0.05, 0.06, black_plastic, rot=(pi / 2, 0, 0), n=24)
        for k in range(3):
            a = k * tau / 3 + pi / 2
            box(0.13 * cos(a), -0.06, 0.13 * sin(a), 0.26, 0.03, 0.04, black_plastic, 0.012, rot=(0, -a, 0))
            cyl(0.25 * cos(a), -0.09, 0.25 * sin(a), 0.025, 0.07, black_plastic, rot=(pi / 2, 0, 0), n=16)


def range_unit(i, fixed=False):
    """One double-faced range, south face at y = 0, from RANGE_X0 to
    RANGE_X1, its end panel and wheel facing west."""
    L = RANGE_X1 - RANGE_X0
    cx = (RANGE_X0 + RANGE_X1) / 2
    d = RANGE_D
    # Carriage and canopy.
    box(cx, d / 2, 0.06, L, d - 0.02, 0.1, enamel, 0.004)
    box(cx, d / 2, RANGE_H + 0.02, L + 0.04, d, 0.04, enamel, 0.004)
    # Uprights and the centre divider.
    for k in range(4):
        x = RANGE_X0 + k * L / 3
        box(x, d / 2, RANGE_H / 2 + 0.05, 0.025, d - 0.02, RANGE_H - 0.06, enamel_light, 0.002)
    box(cx, d / 2, RANGE_H / 2 + 0.05, L, 0.012, RANGE_H - 0.06, enamel_light, 0)
    shelves = [0.12 + k * 0.34 for k in range(6)]
    for z in shelves:
        box(cx, d / 2, z, L - 0.02, d - 0.03, 0.018, enamel_light, 0.002)
    # Books on both faces, section by section.
    for k in range(3):
        sx = RANGE_X0 + (k + 0.5) * L / 3
        for z in shelves:
            for face in (-1, 1):
                if fixed and face < 0 and k == 2 and z == shelves[0]:
                    continue  # the print server sits here
                fy = 0.04 if face < 0 else d - 0.04
                with group((sx, fy, z + 0.009), rot=(0, 0, 0 if face < 0 else pi)):
                    books(L / 3 - 0.05, rng.uniform(0.21, 0.27), 0.24)
    # West end panel: dark grey, a label card, a handwheel.
    ex = RANGE_X0 - 0.025
    box(ex, d / 2, RANGE_H / 2 + 0.02, 0.05, d + 0.01, RANGE_H + 0.04, enamel, 0.008)
    box(ex - 0.027, d / 2, 1.8, 0.004, 0.32, 0.22, alu, 0.002)
    with group((ex - 0.03, d / 2, 1.8), rot=(0, 0, -pi / 2)):
        plane((0, 0, 0), 0.3, 0.2, atlas, range_uv(i))
    if not fixed:
        with group((ex - 0.03, d / 2, 1.08)):
            handwheel()


def print_server():
    """A beige print server from the 2000s and its little box, with cables,
    on the fixed range's bottom shelf, front to -Y."""
    box(0, 0, 0.075, 0.42, 0.3, 0.15, beige, 0.008)
    box(-0.12, -0.152, 0.1, 0.13, 0.004, 0.025, material("Drive slot", "3a3a36", 0.4), 0)
    box(0.15, -0.152, 0.04, 0.012, 0.004, 0.012, material("Power LED", "40ff60", 0.3, emit=("40ff60", 3.0)), 0)
    box(0.0, 0.03, 0.19, 0.18, 0.13, 0.05, beige, 0.006)
    box(0.07, -0.036, 0.19, 0.006, 0.004, 0.006, material("Link LED", "ffb020", 0.3, emit=("ffb020", 3.0)), 0)
    tube([(0.18, 0.15, 0.1), (0.25, 0.25, 0.12), (0.3, 0.32, 0.02)], 0.004, material("Grey cable", "8a8c8a", 0.6), bezier=True)
    tube([(0.05, 0.1, 0.19), (0.1, 0.2, 0.24), (0.32, 0.3, 0.3)], 0.003, material("Blue cable", "3866c8", 0.5), bezier=True)


def shelving():
    vx0, vx1, vy0, vy1 = VINYL
    with item("building"):
        for x in (RANGE_X0 + 0.3, (RANGE_X0 + RANGE_X1) / 2, RANGE_X1 - 0.3):
            box(x, (range_south(0, 1) + FIXED_Y + RANGE_D) / 2, 0.006, 0.05, FIXED_Y + RANGE_D - range_south(0, 1) + 0.1, 0.012, silver, 0.002)
    for i in range(6):
        with item(f"range-{i}"), group((0, range_south(i, 0), 0)):
            range_unit(i, fixed=i == 5)
    with item("server"), group((RANGE_X1 - 0.5, FIXED_Y + 0.17, 0.13)):
        print_server()


CART = (8.6, -1.3)


def build():
    with item("desk"):
        desk()
    staff_side()
    with item("copier"), group((2.3, -3.0, 0), rot=(0, 0, -pi / 2)):
        copier()
    # Backed against the half wall, south of the shelving, on the vinyl.
    with item("chromebooks"), group((CART[0], CART[1], 0), rot=(0, 0, -pi / 2)):
        chromebook_cart()
    with item("returns"), group((2.05, 0.3, 0), rot=(0, 0, -pi / 2 + 0.15)):
        returns_cart()
    with item("book-bin"), group((2.0, Y0 + 0.35, 0)):
        book_bin()
    shelving()
