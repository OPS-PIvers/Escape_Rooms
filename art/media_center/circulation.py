"""The working end of the media center: the circulation desk with its
photo wall, computer and phone, the copier, the Chromebook cart, the
returns cart, the book bin under the drop and the compact shelving on
its rails, with an old print server forgotten on the fixed range."""

from math import cos, pi, sin, tau
from random import Random

from studio import box, cyl, group, item, mark, plane, text, tube

from layout import print_uv, range_uv, sign_uv
from shared import (
    BOOK_BIN,
    RETURNS,
    CART,
    COPIER,
    DESK_X,
    DESK_Y0,
    DESK_Y1,
    FIXED_Y,
    RANGE_D,
    RANGE_H,
    RANGE_X0,
    RANGE_X1,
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
    screen_glow,
    silver,
)
from forms import loft, rrect
from props.books import book, books
from props.electronics import keyboard, mouse, slim_monitor
from props.finishes import edge_band, grey_plastic
from props.seating import caster
from props.seating import nesting_chair as mesh_chair
from studio import material

rng = Random(57)
beige = material("Beige plastic", "cfc4a8", 0.5)
paper_white = material("Copy paper", "f4f4f0", 0.7)
tape = material("Clear tape", "e9e6d8", 0.3, coat=0.4)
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
    """Circulation desk: one long counter facing the main floor with a
    lowered middle and a staff work surface behind it. Its far end (low
    y here) meets the half wall."""
    lo, hi = -0.25, 0.85  # the lowered (accessible) stretch
    # West face.
    panel_run(DESK_X, DESK_Y0, lo, TOP, -1)
    panel_run(DESK_X, hi, DESK_Y1, TOP, -1)
    box(DESK_X, (lo + hi) / 2, WORK / 2, 0.05, hi - lo, WORK, laminate_grey, 0.003)
    # Transaction tops overhang toward the customer.
    for a, b in ((DESK_Y0, lo), (hi, DESK_Y1 + 0.05)):
        box(DESK_X - 0.1, (a + b) / 2, TOP + 0.015, 0.38, b - a, 0.03, laminate, 0.004)
        # A dark edge band on the customer side, as the real counter has.
        box(DESK_X - 0.2915, (a + b) / 2, TOP + 0.015, 0.003, b - a - 0.006, 0.026, edge_band, 0)
    box(DESK_X - 0.06, (lo + hi) / 2, WORK + 0.015, 0.2, hi - lo, 0.03, laminate, 0.004)
    box(DESK_X - 0.1615, (lo + hi) / 2, WORK + 0.015, 0.003, hi - lo - 0.006, 0.026, edge_band, 0)
    # End panels.
    for y in (DESK_Y0, DESK_Y1):
        box(DESK_X + 0.37, y, TOP / 2, 0.7, 0.05, TOP, laminate_grey, 0.003)
    # Staff work surfaces.
    box(DESK_X + 0.38, (DESK_Y0 + DESK_Y1) / 2, WORK, 0.7, DESK_Y1 - DESK_Y0, 0.03, laminate, 0.004)
    with group((DESK_X + 0.38, (DESK_Y0 + DESK_Y1) / 2, 0)):
        mark("table", w=0.7, d=DESK_Y1 - DESK_Y0, h=WORK + 0.015)
    # Photo wall: prints taped along both faces.
    k = 0
    for y in [DESK_Y0 + 0.25 + i * 0.27 for i in range(6)] + [hi + 0.2 + i * 0.27 for i in range(4)]:
        z = 0.6 + (0.28 if k % 2 else 0) + rng.uniform(-0.03, 0.03)
        # Each print sits a little crooked in the plane of the panel, held
        # by a strip of tape across each top corner.
        with group((DESK_X - 0.0265, y, z), rot=(0, 0, -pi / 2)):
            roll = rng.uniform(-0.05, 0.05)
            plane((0, 0, 0), 0.2, 0.25, atlas, print_uv(k % 6), rot=(pi / 2, roll, 0))
            with group((0, -0.0012, 0), rot=(0, roll, 0)):
                for sx in (-1, 1):
                    box(sx * 0.093, 0, 0.118, 0.045, 0.0006, 0.016, tape, 0, rot=(0, sx * 0.75, 0))
        k += 1
    # "Please return books here" card in a stand on the counter.
    with group((DESK_X - 0.12, -1.25, TOP + 0.03), rot=(0, 0, -pi / 2)):
        box(0, 0.02, 0.06, 0.24, 0.004, 0.12, alu, 0.001, rot=(0.25, 0, 0))
        plane((0, 0.0, 0.065), 0.22, 0.05, atlas, sign_uv(3), rot=(pi / 2 - 0.25, 0, 0))
    # Sanitizer and a pencil cup on the counter.
    cyl(DESK_X - 0.15, 1.6, TOP + 0.1, 0.035, 0.17, sanitizer)
    cyl(DESK_X - 0.15, 1.6, TOP + 0.2, 0.012, 0.03, copier_white)
    cyl(DESK_X - 0.12, 0.95, TOP + 0.06, 0.04, 0.09, chromebook)


def staff_side():
    with item("computer"), group((DESK_X + 0.42, 1.0, WORK + 0.015), rot=(0, 0, pi / 2)):
        # The catalog's picture is live (assets/js/media/props.js).
        with group((0, 0, 0.37)):
            slim_monitor(0.56, 0.33, neck=0.205)
        with group((-0.02, -0.3, 0)):
            keyboard()
        mouse(0.3, -0.3)
        box(0.3, -0.3, 0.001, 0.22, 0.19, 0.002, rubber, 0.001)
        # A barcode scanner standing in its cradle.
        with group((-0.36, -0.18, 0)):
            loft([rrect(0.08, 0.1, 0.03, 4, 0), rrect(0.08, 0.1, 0.03, 4, 0.03)], black_plastic, name="Scanner cradle")
            with group((0, 0.0, 0.03), rot=(-0.35, 0, 0)):
                cyl(0, 0, 0.06, 0.018, 0.12, black_plastic, n=16)
                loft([rrect(0.07, 0.04, 0.018, 4, 0.12), rrect(0.075, 0.075, 0.02, 4, 0.17), rrect(0.06, 0.06, 0.016, 4, 0.18)], black_plastic, name="Scanner head")
                box(0, -0.036, 0.165, 0.045, 0.002, 0.018, material("Scanner window", "5a1014", 0.2, coat=0.6), 0)
    with item("phone"), group((DESK_X + 0.42, -0.55, WORK + 0.015), rot=(0, 0, pi / 2 + 0.2)):
        box(0, 0, 0.055, 0.2, 0.22, 0.06, black_plastic, 0.01, rot=(0.25, 0, 0))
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
    with item("chair-desk"), group((DESK_X + 1.0, 0.4, 0), rot=(0, 0, -pi / 2 + 0.4)):
        mesh_chair()
    # The holds shelf: books waiting for students between two bookends on
    # the return worksurface, a paper slip in each.
    with item("book-tub"), group((DESK_X + 0.45, DESK_Y1 - 0.45, WORK + 0.015), rot=(0, 0, pi / 2)):
        x = -0.24
        for k in range(11):
            t = rng.choice((0.022, 0.026, 0.03, 0.034, 0.04))
            bh = rng.uniform(0.19, 0.25)
            with group((x + t / 2, -0.1, 0), rot=(0, 0, rng.uniform(-0.03, 0.03))):
                book(t, bh, rng.uniform(0.15, 0.19), rng.randrange(12))
                box(rng.uniform(-0.003, 0.003), 0.06, bh + 0.035, 0.0008, 0.07, 0.08, paper_white, 0, rot=(0, rng.uniform(-0.1, 0.1), 0))
            x += t + 0.001
        for bx in (-0.255, x + 0.01):
            box(bx, -0.02, 0.09, 0.0025, 0.13, 0.18, black_plastic, 0.0008)
            box(bx + (0.06 if bx < 0 else -0.06), -0.02, 0.001, 0.12, 0.13, 0.0025, black_plastic, 0.0008)
        # A printed label on the shelf edge.
        box(0, -0.205, 0.02, 0.2, 0.002, 0.04, paper_white, 0)
        text("HOLDS", 0, -0.207, 0.02, 0.024, black_plastic, "Sans-Bold")


def copier():
    """Floor-standing copier, front to -Y, like the one by the pillar: a
    charcoal paper deck of three drawers on a toe plinth, the white print
    engine with its output bay, the scanner bed, the document feeder with
    paper in its tray, and the touch panel on a tilted arm."""
    W, D = 0.62, 0.64
    box(0, 0.01, 0.03, W - 0.06, D - 0.06, 0.06, copier_dark, 0.004)
    loft([rrect(W, D, 0.025, 4, 0.06), rrect(W, D, 0.025, 4, 0.49)], copier_dark, name="Copier deck")
    for k, (z0, z1) in enumerate(((0.07, 0.205), (0.211, 0.346), (0.352, 0.487))):
        zc = (z0 + z1) / 2
        box(0, -D / 2 - 0.006, zc, W - 0.03, 0.014, z1 - z0, copier_dark, 0.004)
        # Recessed pull along the top edge and the paper gauge window.
        box(0, -D / 2 - 0.0135, z1 - 0.022, 0.3, 0.003, 0.018, black_plastic, 0)
        box(0.2, -D / 2 - 0.0135, zc - 0.02, 0.05, 0.002, 0.012, material("Gauge white", "dcdcd8", 0.4), 0)
    # Print engine: white, rounded, with the dark output bay.
    by0, by1 = -D / 2 + 0.01, -D / 2 + 0.36
    for z0, z1 in ((0.49, 0.565), (0.775, 0.86)):
        loft([rrect(W, D - 0.02, 0.03, 5, z0, 0, 0.01), rrect(W, D - 0.02, 0.03, 5, z1, 0, 0.01)], copier_white, name="Copier engine")
    # Behind and beside the output bay.
    box(0, (by1 + D / 2) / 2 + 0.005, 0.67, W, D / 2 - by1 + 0.01, 0.21, copier_white, 0.004)
    for sx in (-1, 1):
        box(sx * (W / 2 - 0.02), (by0 + by1) / 2, 0.67, 0.04, by1 - by0, 0.21, copier_white, 0.004)
    # The bay is open at the front: floor, roof and back in charcoal.
    for z in (0.57, 0.77):
        box(0, (by0 + by1) / 2, z, W - 0.08, by1 - by0, 0.01, copier_dark, 0.002)
    box(0, by1, 0.67, W - 0.08, 0.01, 0.2, copier_dark, 0.002)
    box(0, -D / 2 + 0.005, 0.77, W - 0.06, 0.012, 0.02, copier_white, 0.004)
    with item("tray"):
        for k in range(6):
            box(0.02 + rng.uniform(-0.01, 0.01), -0.14, 0.577 + k * 0.003, 0.22, 0.29, 0.002, paper_white, 0, rot=(0, 0, rng.uniform(-0.04, 0.04)))
    # Front access door seam and the toner door handle.
    box(-W / 2 + 0.005, -D / 2 + 0.01, 0.67, 0.004, 0.004, 0.34, black_plastic, 0)
    box(0.26, -D / 2 + 0.004, 0.53, 0.06, 0.006, 0.02, copier_dark, 0.003)
    # Scanner bed and the document feeder on top.
    loft([rrect(W + 0.01, D, 0.02, 4, 0.86), rrect(W + 0.01, D, 0.02, 4, 0.95)], copier_white, name="Scanner bed")
    loft([rrect(0.52, 0.44, 0.04, 5, 0.95, 0, 0.06), rrect(0.5, 0.42, 0.04, 5, 1.03, 0, 0.06)], copier_white, name="Document feeder")
    box(0, 0.06, 1.035, 0.44, 0.34, 0.01, copier_dark, 0.004)
    with group((0.02, 0.08, 1.05), rot=(-0.12, 0, 0)):
        box(0, 0, 0, 0.3, 0.3, 0.006, copier_dark, 0.002)
        for k in range(5):
            box(0, 0.01, 0.006 + k * 0.002, 0.216, 0.279, 0.0018, paper_white, 0)
        box(0.12, 0, 0.012, 0.006, 0.2, 0.012, grey_plastic, 0)
    # Touch panel on its arm, angled up to the user.
    box(0.2, -D / 2 - 0.04, 0.9, 0.08, 0.1, 0.03, copier_white, 0.008)
    with group((0.2, -D / 2 - 0.1, 0.93), rot=(0.75, 0, 0)):
        loft([rrect(0.28, 0.18, 0.015, 4, -0.012), rrect(0.28, 0.18, 0.015, 4, 0.012)], copier_dark, name="Copier panel")
        box(0, 0, 0.0125, 0.22, 0.13, 0.002, screen_glow, 0)
        cyl(0.125, -0.06, 0.013, 0.008, 0.003, material("Start green", "3fd46a", 0.3, emit=("3fd46a", 1.5)), n=12)
    # The brand's red badge.
    cyl(-0.22, -D / 2 + 0.008, 0.82, 0.03, 0.006, material("Badge red", "c8262b", 0.3), rot=(pi / 2, 0, 0), n=20)
    for x in (-0.25, 0.25):
        for y in (-0.26, 0.28):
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
    """Library book truck in honey oak, front to -Y: shaped end panels
    with hand holes, a centre spine, three tiers of shelves sloping down
    to the spine on each side so the books lean back, a kick rail, a
    chrome push handle and four swivel casters."""
    w, d, h = 0.9, 0.46, 1.04
    base = 0.11
    # End panels, a hand hole near the top through both faces.
    for s_ in (-1, 1):
        x = s_ * (w / 2 - 0.011)
        box(x, 0, (h + base) / 2 - 0.02, 0.022, d, h - base + 0.04, honey, 0.012)
        for f in (-1, 1):
            hole = rrect(0.16, 0.04, 0.02, 5)
            loft([[(x + f * 0.0105, py, pz + h - 0.12) for py, pz, _ in hole],
                  [(x + f * 0.0113, py, pz + h - 0.12) for py, pz, _ in hole]], material("Hand hole", "1b1510", 0.8), name="Hand hole")
    # Centre spine.
    box(0, 0, (h + base) / 2, w - 0.04, 0.018, h - base - 0.02, honey, 0.003)
    # Bottom deck and kick rails.
    box(0, 0, base + 0.01, w - 0.04, d - 0.02, 0.02, honey, 0.003)
    for sy in (-1, 1):
        box(0, sy * (d / 2 - 0.012), base + 0.04, w - 0.04, 0.02, 0.07, honey, 0.004)
    tilt = 0.22
    for z in (0.17, 0.52, 0.86):
        for side in (-1, 1):
            with group((0, 0, 0), rot=(0, 0, 0 if side < 0 else pi)):
                with group((0, -d / 2 + 0.01, z + 0.05), rot=(-tilt, 0, 0)):
                    # The shelf slopes from its front lip down to the spine.
                    box(0, 0.105, -0.008, w - 0.044, 0.21, 0.016, honey, 0.003)
                    box(0, 0.0, 0.012, w - 0.044, 0.016, 0.04, honey, 0.004)
                    with group((0, 0.018, 0)):
                        books(w - 0.09, rng.uniform(0.19, 0.24), 0.175)
    # Push handle on one end.
    hx = w / 2 + 0.06
    tube([(w / 2 - 0.01, -0.13, h - 0.1), (hx, -0.13, h - 0.08), (hx, 0.13, h - 0.08), (w / 2 - 0.01, 0.13, h - 0.1)], 0.012, chrome)
    for sx in (-1, 1):
        for sy in (-1, 1):
            caster(sx * (w / 2 - 0.07), sy * (d / 2 - 0.07), 0.07)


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
    box(0, 0, 0.075, 0.42, 0.22, 0.15, beige, 0.008)
    box(-0.12, -0.112, 0.1, 0.13, 0.004, 0.025, material("Drive slot", "3a3a36", 0.4), 0)
    box(0.15, -0.112, 0.04, 0.012, 0.004, 0.012, material("Power LED", "40ff60", 0.3, emit=("40ff60", 3.0)), 0)
    box(0.0, 0.01, 0.19, 0.18, 0.13, 0.05, beige, 0.006)
    box(0.07, -0.056, 0.19, 0.006, 0.004, 0.006, material("Link LED", "ffb020", 0.3, emit=("ffb020", 3.0)), 0)
    # Cables to the outlet strip on the centre divider behind.
    tube([(0.18, 0.1, 0.1), (0.24, 0.13, 0.11), (0.3, 0.13, 0.02)], 0.004, material("Grey cable", "8a8c8a", 0.6), bezier=True)
    tube([(0.05, 0.07, 0.19), (0.1, 0.12, 0.24), (0.3, 0.13, 0.28)], 0.003, material("Blue cable", "3866c8", 0.5), bezier=True)


def shelving():
    with item("building"):
        for x in (RANGE_X0 + 0.3, (RANGE_X0 + RANGE_X1) / 2, RANGE_X1 - 0.3):
            box(x, (range_south(0, 1) + FIXED_Y + RANGE_D) / 2, 0.006, 0.05, FIXED_Y + RANGE_D - range_south(0, 1) + 0.1, 0.012, silver, 0.002)
    for i in range(6):
        with item(f"range-{i}"), group((0, range_south(i, 0), 0)):
            range_unit(i, fixed=i == 5)
    with item("server"), group((RANGE_X1 - 0.5, FIXED_Y + 0.14, 0.13)):
        print_server()


def build():
    """Modelled in the turned frame (see shared.py)."""
    with item("desk"):
        desk()
    staff_side()
    # Beside the pillar, its front to the open floor.
    with item("copier"), group((*COPIER, 0)):
        copier()
    # Behind the desk, backed against the half wall.
    with item("chromebooks"), group((*CART, 0), rot=(0, 0, pi)):
        chromebook_cart()
    # The returns cart and the book bin stand in front of the walk-in
    # office, between the office fronts and the desk's west end.
    with item("returns"), group((*RETURNS, 0), rot=(0, 0, 0.04)):
        returns_cart()
    with item("book-bin"), group((*BOOK_BIN, 0)):
        book_bin()
    shelving()
