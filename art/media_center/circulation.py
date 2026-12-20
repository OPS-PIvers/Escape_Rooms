"""The working end of the media center: the circulation desk with its
photo wall, computer and phone, the copier, the Chromebook cart, the
returns cart, the book bin under the drop and the compact shelving on
its rails, with an old print server forgotten on the fixed range."""

from math import pi
from random import Random

from studio import box, cyl, group, item, mark, plane, text, tube

from layout import POSTERS, cover_uv, print_uv, range_uv, sign_uv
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
from props.books import book, books, reference_set
from props.electronics import charging_device, keyboard, mouse, slim_monitor, desk_phone, print_server
from props import workspace, shelving as shelves_kit, finishes as F
from props.finishes import edge_band, grey_plastic
from props.seating import caster
from props.seating import nesting_chair as mesh_chair
from studio import material, ring

rng = Random(57)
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
        box(x, a + step / 2, h / 2 + 0.01, 0.05, step - 0.004, h - 0.02, laminate_grey, 0.003)
        box(x - face * 0.005, a, h / 2, 0.04, 0.006, h, black_plastic, 0)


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
    # The counter doubles as a gallery. Use the room's original, anonymous
    # art with a sliver of white mount, a few crooked prints and taped corners.
    prints = Random(385)
    # Anonymous still life, colour studies and illustrations from the book
    # posters. Stagger portrait and landscape mats instead of tiling a strip.
    gallery = [print_uv(i) for i in range(6)] + [cover_uv(key) for key in POSTERS]
    for end, cols in [(-2.54, 8), (1.035, 7)]:
        for i in range(cols):
            for row in range(2 if (i+cols) % 4 else 1):
                y = end + i*.272 + prints.uniform(-.012,.012)
                h = prints.choice([.19,.227,.243,.259])
                w = prints.choice([.195,.226,.242])
                z = 1.045 - h/2 - .27*row - prints.uniform(0,.01)
                j = (5*i + 3*row + cols) % len(gallery)
                with group((DESK_X-.026, y, z), rot=(0,0,-pi/2)):
                    with group(rot=(0,prints.uniform(-.035,.035),0)):
                        box(0,0,0,w,.001,h,paper_white,0)
                        plane((0,-.0009,.004),w-.014,h-.024,atlas,gallery[j])
                        for side in (-1,1):
                            box(side*(w/2-.011),-.0016,h/2-.006,.036,.0006,.012,tape,0,
                                rot=(0,side*.62,0))
    # A stack waiting for checkout, a posy from art class and a pack of
    # paper slips on the low stretch of counter. Keep the note clear.
    with group((DESK_X-.116,-1.91,TOP+.03),rot=(0,0,-1.45)):
        workspace.stack(2)
    with group((DESK_X-.045,-.133,WORK+.03)):
        workspace.posy()
    with group((DESK_X-.04,.12,WORK+.03),rot=(0,0,-1.51)):
        workspace.index_cards()
    with group((DESK_X-.14,1.13,TOP+.03)):
        workspace.pen_cup()
    # A second monitor on the high return, with a riser and a loose cord.
    with group((DESK_X-.07,-2.88,TOP+.03),rot=(0,0,pi/2)):
        box(0,0,.013,.635,.317,.026,honey,.005)
        with group((0,0,.026 + .128 + .295/2)):
            slim_monitor(.49,.295,neck=.128)
        tube([(.018,.04,.19),(.025,.033,.052),(.068,.078,.03),(.217,.107,.03),(.307,.078,.031),
              (.322,.076,.009),(.328,.024,.005),(.334,-.19,.005),(.37,-.264,-.08)],.004,rubber,bezier=True)
    # A small award on a plinth, from the student radio club.
    with group((DESK_X-.11,-.45,TOP+.03),rot=(0,0,-pi/2)):
        box(0,0,.011,.13,.09,.022,black_plastic,.004)
        box(0,-.045,.012,.099,.002,.014,F.gilt,0)
        cyl(0,0,.062,.022,.08,F.gilt)
        box(0,0,.154,.107,.016,.107,F.gilt,.004,rot=(0,pi/4,0))
        cyl(0,-.013,.154,.039,.012,black_plastic,rot=(pi/2,0,0))
        text("FM",0,-.02,.154,.026,paper_white,"Sans-Bold")
    # "Please return books here" card in a stand on the counter.
    with group((DESK_X - 0.12, -1.25, TOP + 0.03), rot=(0, 0, -pi / 2)):
        box(0, 0.02, 0.06, 0.24, 0.004, 0.12, alu, 0.001, rot=(0.25, 0, 0))
        plane((0, 0.0, 0.065), 0.22, 0.05, atlas, sign_uv(3), rot=(pi / 2 - 0.25, 0, 0))
    # Sanitizer and a pencil cup on the counter.
    cyl(DESK_X - 0.15, 1.6, TOP + 0.1, 0.035, 0.17, sanitizer)
    cyl(DESK_X - 0.15, 1.6, TOP + 0.2, 0.012, 0.03, copier_white)
    box(DESK_X - .15, 1.62, TOP+.222, .014,.066,.009, copier_white, .002)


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
        box(0,.046,.016,.163,.078,.032,black_plastic,.005)
        with group((0,0,.032)):
            desk_phone(cord_back=True)
    # Drawer pedestal under the counter; the top drawer slides out to +X.
    px, py = DESK_X + 0.38, -1.35
    box(px, py, .25, .6, .42, .5, laminate_grey, .003)
    for side in (-1,1):
        box(px, py+side*.2, .6, .6, .02, .2, laminate_grey, .003)
    box(px-.29, py, .6, .02, .38, .2, laminate_grey, .003)
    box(px, py, .69, .6, .38, .02, laminate_grey, .003)
    with item("drawer"), group((px+.31, py, .58), rot=(0,0,pi/2)):
        workspace.utility_drawer()
        with group((0,0,-.061)):
            workspace.drawer_supplies()
            with group((0,.216,0)):
                workspace.keepsake_tin("KAYAK","tin-lid")
    for z in (0.38, 0.17):
        box(px + 0.31, py, z, 0.02, 0.4, 0.2, laminate_grey, 0.003)
        with group((px+.32,py,z+.06),rot=(0,0,pi/2)):
            workspace.pull_handle()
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


gauge_white = material("Gauge white", "dcdcd8", 0.4)
status_blue = material("Status blue", "3a7bff", 0.3, emit=("3a7bff", 1.5))
badge_red = material("Badge red", "c8262b", 0.3)
start_green = material("Start green", "3fd46a", 0.3, emit=("3fd46a", 1.5))

def copier():
    """Floor-standing copier, front to -Y, like the one by the pillar (the
    photos): a charcoal main body with four paper drawers, a front door
    with a white label plate, the dark output bay and a scanner with its
    document feeder on top, a bypass tray folded out of the left side; a
    white paper tower on its right with a red ring badge, the touch panel
    tilted on top of it."""
    W, D, T = 0.6, 0.62, 0.34  # main body width, depth; the tower's width
    mx = -T / 2 + 0.1  # the main body's centre; the tower sits at +X
    tx = mx + W / 2 + T / 2 + 0.004
    # --- Main body ---------------------------------------------------
    box(mx, 0.01, 0.03, W - 0.06, D - 0.06, 0.06, black_plastic, 0.004)
    loft([rrect(W, D, 0.02, 4, 0.06, mx), rrect(W, D, 0.02, 4, 0.56, mx)], copier_dark, name="Copier deck")
    for k in range(4):
        z0 = 0.07 + k * 0.122
        z1 = z0 + 0.116
        zc = (z0 + z1) / 2
        box(mx, -D / 2 - 0.006, zc, W - 0.024, 0.012, z1 - z0, copier_dark, 0.004)
        # A recessed pull under the drawer's top edge and a paper gauge.
        box(mx, -D / 2 - 0.0125, z1 - 0.024, 0.28, 0.003, 0.02, black_plastic, 0.002)
        box(mx + 0.21, -D / 2 - 0.0125, zc - 0.018, 0.05, 0.002, 0.01, gauge_white, 0)
    # The front door above the drawers, its seams, the label plate and
    # a status light.
    loft([rrect(W, D - 0.01, 0.02, 4, 0.56, mx, 0.005), rrect(W, D - 0.01, 0.02, 4, 0.84, mx, 0.005)], copier_dark, name="Copier engine")
    for x in (mx - W / 2 + 0.01, mx + W / 2 - 0.01):
        box(x, -D / 2 + 0.0, 0.7, 0.004, 0.006, 0.26, black_plastic, 0)
    box(mx, -D / 2 + 0.0, 0.575, W - 0.02, 0.006, 0.004, black_plastic, 0)
    box(mx - 0.06, -D / 2 - 0.002, 0.66, 0.11, 0.004, 0.06, gauge_white, 0.002)
    box(mx - 0.06, -D / 2 - 0.0045, 0.665, 0.08, 0.002, 0.012, black_plastic, 0)
    box(mx - 0.06, -D / 2 - 0.0045, 0.645, 0.06, 0.002, 0.008, black_plastic, 0)
    cyl(mx - 0.06, -D / 2 - 0.002, 0.74, 0.006, 0.004, status_blue, rot=(pi / 2, 0, 0), n=12)
    box(mx + 0.2, -D / 2 - 0.004, 0.8, 0.08, 0.008, 0.018, black_plastic, 0.004)
    # The output bay: open at the front and left, paper on its floor.
    by0, by1 = -D / 2 + 0.01, -D / 2 + 0.34
    box(mx, 0.0, 0.845, W, D - 0.02, 0.01, copier_dark, 0.002)
    box(mx + W / 2 - 0.05, (by1 + D / 2) / 2, 0.895, 0.1, D / 2 - by1, 0.1, copier_dark, 0.004)
    box(mx, (by1 + D / 2) / 2 + 0.0, 0.895, W, D / 2 - by1, 0.1, copier_dark, 0.004)
    with item("tray"):
        for k in range(6):
            box(mx - 0.02 + rng.uniform(-0.01, 0.01), -0.14, 0.852 + k * 0.003, 0.22, 0.29, 0.002, paper_white, 0, rot=(0, 0, rng.uniform(-0.04, 0.04)))
    # Scanner bed and the document feeder, both charcoal.
    loft([rrect(W + 0.01, D, 0.02, 4, 0.945, mx), rrect(W + 0.01, D, 0.02, 4, 1.0, mx)], copier_dark, name="Scanner bed")
    box(mx, -D / 2 + 0.03, 0.973, W - 0.04, 0.004, 0.012, black_plastic, 0)
    loft([rrect(W - 0.04, 0.46, 0.04, 5, 1.0, mx, 0.05), rrect(W - 0.06, 0.44, 0.04, 5, 1.09, mx, 0.05)], copier_dark, name="Document feeder")
    with group((mx - 0.02, 0.0, 1.095), rot=(-0.1, 0, 0)):
        box(0, 0, 0, 0.32, 0.3, 0.006, black_plastic, 0.002)
        for k in range(5):
            box(0, 0.01, 0.006 + k * 0.002, 0.216, 0.279, 0.0018, paper_white, 0)
        box(0.13, 0, 0.012, 0.006, 0.2, 0.012, grey_plastic, 0)
    # Vents on the left side and the bypass tray folded out of it.
    for k in range(7):
        box(mx - W / 2 - 0.001, 0.12, 0.62 + k * 0.025, 0.003, 0.24, 0.008, black_plastic, 0)
    # (A short ledge, nearly flat, as in the photo.)
    with group((mx - W / 2, -0.08, 0.78), rot=(0, -0.08, 0)):
        box(-0.075, 0, 0, 0.15, 0.28, 0.012, grey_plastic, 0.004)
        box(-0.06, 0, 0.008, 0.1, 0.24, 0.002, paper_white, 0)
        box(-0.145, 0, 0.012, 0.012, 0.28, 0.018, grey_plastic, 0.004)
    # --- The white paper tower ---------------------------------------
    loft([rrect(T, D, 0.02, 4, 0.03, tx), rrect(T, D, 0.02, 4, 0.94, tx)], copier_white, name="Copier tower")
    box(tx, 0.0, 0.015, T - 0.04, D - 0.06, 0.03, black_plastic, 0.004)
    for z in (0.32, 0.6):
        box(tx, -D / 2 - 0.001, z, T - 0.02, 0.004, 0.004, grey_plastic, 0)
    box(tx, -D / 2 - 0.004, 0.31, 0.1, 0.006, 0.016, grey_plastic, 0.004)
    box(tx, -D / 2 - 0.004, 0.59, 0.1, 0.006, 0.016, grey_plastic, 0.004)
    cyl(tx - T / 2 + 0.03, -D / 2 - 0.002, 0.08, 0.004, 0.004, black_plastic, rot=(pi / 2, 0, 0), n=10)
    # The red ring badge.
    cyl(tx, -D / 2 - 0.002, 0.8, 0.032, 0.004, badge_red, rot=(pi / 2, 0, 0), n=24)
    cyl(tx, -D / 2 - 0.004, 0.8, 0.02, 0.004, copier_white, rot=(pi / 2, 0, 0), n=20)
    cyl(tx, -D / 2 - 0.006, 0.8, 0.011, 0.004, badge_red, rot=(pi / 2, 0, 0), n=16)
    # Touch panel on top of the tower, tilted up to the user.
    box(tx, 0.0, 0.955, T, D - 0.04, 0.03, copier_white, 0.008)
    with group((tx, -D / 2 + 0.12, 1.0), rot=(0.55, 0, 0)):
        loft([rrect(0.3, 0.2, 0.015, 4, -0.012), rrect(0.3, 0.2, 0.015, 4, 0.012)], black_plastic, name="Copier panel")
        box(0, 0.005, 0.0125, 0.25, 0.15, 0.002, screen_glow, 0)
        cyl(0.13, -0.07, 0.013, 0.008, 0.003, start_green, n=12)
    for x in (mx - 0.25, tx + 0.12):
        for y in (-0.26, 0.26):
            caster(x, y, 0.015)


def chromebook_cart():
    """Grey steel charging cart, doors to -Y, thirty Chromebooks in slots."""
    w, d, h = 0.96, 0.6, 1.0
    # A folded metal carcass with a clear front. A solid block here
    # hides every charger and laptop when the doors are unlocked.
    for s in (-1,1):
        box(s*(w/2-.008),0,h/2+.08,.016,d,h-.06,enamel,.004)
    box(0,d/2-.009,h/2+.08,w-.032,.018,h-.06,enamel,.003)
    box(0,0,.119,w,d,.018,enamel,.003)
    box(0,0,.244,w-.032,d-.005,.014,enamel,.003)
    box(0,-d/2+.01,.177,w-.032,.018,.115,enamel,.003)
    for first,z in ((16,.36),(1,.78)):
        box(0,0,z-.116,w-.038,d-.05,.012,enamel_light,.003)
        # Rolled lip with a recessed number strip below the divider comb.
        box(0,-.254,z-.14,w-.038,.038,.04,enamel,.003)
        box(0,-.273,z-.14,.904,.003,.032,grey_plastic,.001)
        for k in range(16):
            box(-.45+k*.06,0,z-.035,.007,.438,.15,enamel_light,.002)
        # Every slot is independently removable. The two gaps and their
        # absent leads follow the actual loans for this playthrough.
        for k in range(15):
            with item(f"cart-device-{first+k}"), group((-.42+k*.06,0,z-.11)):
                charging_device()
    box(0, 0, h + 0.07, w + 0.03, d + 0.03, 0.03, enamel, 0.008)
    # Vents on the sides.
    for s in (-1, 1):
        for k in range(5):
            box(s * (w / 2 + 0.001), 0, 0.3 + k * 0.05, 0.004, 0.3, 0.012, black_plastic, 0)
    box(0,.02,.62,w-.06,d-.1,.012,enamel_light,0)
    # The doors are modelled (and baked) swung open, so the inside of the
    # cart gets light; the game turns them shut until the lock is solved.
    for side, name in ((-1, "cart-door-l"), (1, "cart-door-r")):
        with item(name), group((side * (w / 2 - 0.005), -d / 2 - 0.006, 0.58), rot=(0, 0, side * DOOR_SWING)):
            box(-side * w / 4, 0, 0, w / 2 - 0.012, 0.012, h - 0.1, enamel, 0.004)
            # Returns, hinge knuckles, handles, and a pair of eye plates.
            for z in (-.33,.33):
                cyl(0,0,z,.01,.072,chrome,n=16)
            for z in (-.44,.44):
                box(-side*w/4,.009,z,w/2-.019,.012,.012,enamel,.002)
            with group((-side*.376,-.007,.04)):
                # End the two curved elbows inside the straight sleeve.
                # A single Bezier tube bows out through the grip at centre.
                for end in (-1,1):
                    tube([(0,0,end*.068),(0,-.019,end*.068),(0,-.03,end*.064),
                          (0,-.035,end*.055),(0,-.035,end*.042)],.007,chrome,bezier=True)
                    cyl(0,-.035,end*.046,.0096,.003,F.rubber,n=20)
                cyl(0,-.035,0,.009,.093,grey_plastic,n=20)
            box(-side*.441,-.009,.128,.047,.008,.038,alu,.001)
            box(-side*.463,-.019,.128,.009,.022,.036,alu,.001)
            ring(-side*.463,-.04,.128,.019,.0035,chrome,(0,pi/2,0),n=28)
            for z in (.118,.138):
                cyl(-side*.426,-.013,z,.003,.002,chrome,(pi/2,0,0),n=12)
            for k in range(6):
                box(-side * w / 4, -0.007, 0.25 + k * 0.025, w / 2 - 0.12, 0.002, 0.008, black_plastic, 0)
                box(-side*w/4,-.009,.255+k*.025,w/2-.118,.007,.003,enamel,.001,rot=(.42,0,0))
    # The combination lock that holds the doors.
    with item("cart-lock"), group((0,-.358,.62)):
        workspace.combination_lock()
    # Push handle and casters.
    for s in (-1, 1):
        box(s * (w / 2 + 0.03), -0.2, h - 0.05, 0.025, 0.025, 0.08, chrome, 0.006)
    tube([(-(w / 2 + 0.03), -0.2, h - 0.01), (w / 2 + 0.03, -0.2, h - 0.01)], 0.013, chrome)
    for sx in (-1, 1):
        for sy in (-1, 1):
            caster(sx * (w / 2 - 0.06), sy * (d / 2 - 0.06))
    # A shallow blue parts bin and a spare USB lead.
    with group((.19,.071,1.085)):
        box(0,0,.008,.38,.265,.016,F.poly_blue,.005)
        for a in (-1,1):
            box(0,a*.128,.077,.38,.009,.143,F.poly_blue,.003)
            box(a*.186,0,.077,.009,.258,.143,F.poly_blue,.003)
            box(0,a*.131,.146,.398,.018,.014,F.poly_navy,.003)
            box(a*.192,0,.146,.016,.254,.014,F.poly_navy,.003)
        with group((0,0,.016)):
            workspace.spliced_cord()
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
                    if fixed and face < 0 and k == 1 and z == shelves[3]:
                        reference_set("history-",16,.863)
                    else:
                        with item(f"books-{i}-{'south' if face<0 else 'north'}"):
                            books(L / 3 - 0.05, rng.uniform(0.21, 0.27), 0.24)
    # West end panel: dark grey, a label card, a handwheel.
    ex = RANGE_X0 - 0.025
    box(ex, d / 2, RANGE_H / 2 + 0.02, 0.05, d + 0.01, RANGE_H + 0.04, enamel, 0.008)
    with group((ex-.028,d/2,1.63), rot=(0,0,-pi/2)):
        shelves_kit.index_frame()
        with item("stack-card" if i == 0 else f"range-{i}"):
            box(0,-.005,0,.212,.002,.134,paper_white,.0005)
            plane((0,-.0065,0), .212,.134,atlas,range_uv(i))
    if not fixed:
        with item(f"wheel-{i}"), group((ex-.027,d/2,1.08),rot=(0,0,-pi/2)):
            shelves_kit.handwheel()


def shelving():
    with item("building"):
        for x in (RANGE_X0 + 0.3, (RANGE_X0 + RANGE_X1) / 2, RANGE_X1 - 0.3):
            box(x, (range_south(0, 1) + FIXED_Y + RANGE_D) / 2, 0.006, 0.05, FIXED_Y + RANGE_D - range_south(0, 1) + 0.1, 0.012, silver, 0.002)
    for i in range(6):
        with item(f"range-{i}"), group((0, range_south(i, 0), 0)):
            range_unit(i, fixed=i == 5)
    with item("server"), group((RANGE_X1 - .5, FIXED_Y + .14, .129)):
        print_server("LIBSRV01")


def build():
    """Modelled in the turned frame (see shared.py)."""
    with item("desk"):
        desk()
    staff_side()
    with item("holds-truck"), group((3.11, -3.29, 0), rot=(0,0,-pi/2-.023)):
        workspace.book_truck()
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
