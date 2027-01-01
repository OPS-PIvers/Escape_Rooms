"""The working end of the media center: the circulation desk with its
photo wall, computer and phone, the copier, the Chromebook cart, the
returns cart, the book bin under the drop and the compact shelving on
its rails, with an old print server forgotten on the fixed range."""

from math import pi
from random import Random

from studio import box, cyl, group, item, lathe, mark, plane, text, tube

from layout import COVERS, POSTERS, cover_uv, novel_uv, print_uv, range_uv, sign_uv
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
    enamel,
    enamel_light,
    honey,
    laminate,
    laminate_grey,
    novels,
    range_south,
    rubber,
    shelve,
    silver,
)
from forms import loft, rrect
from props.books import book, books, reference_set
from props.decor import return_truck
from props.copier import copier, copier_white
from props.electronics import charging_device, keyboard, mouse, slim_monitor, barcode_scanner, desk_phone, print_server
from props import workspace, shelving as shelves_kit, finishes as F
from props.finishes import edge_band, grey_plastic
from props.seating import caster
from props.seating import nesting_chair as mesh_chair
from studio import brass, material, ring

rng = Random(57)
paper_white = F.copy_paper
tape = material("Clear tape", "e9e6d8", 0.3, coat=0.4)
sanitizer = material("Sanitizer bottle", "d9e8ea", 0.2, coat=0.5)
TOP = 1.07  # transaction counter
DOOR_SWING = 1.9  # the cart's doors, open (assets/js/media/view.js)
WORK = 0.76  # staff work surface
KICK = 0.10  # the desk's toe kick


def panel_run(x, y0, y1, h, face):
    """Grey laminate front panels from y0 to y1 at x, facing -X (face=-1),
    split into 1.2 m modules with dark reveals."""
    n = max(1, round((y1 - y0) / 1.2))
    step = (y1 - y0) / n
    for k in range(n):
        a = y0 + k * step
        # The panels start above a black toe kick set back under them, and
        # stop short of the counter: a shadow line, not a butt joint.
        box(x, a + step / 2, (KICK + h - 0.010) / 2, 0.05, step - 0.008, h - 0.010 - KICK, laminate_grey, 0.0025)
        # Shallow and mid grey: a deep black joint this thin draws as dashes.
        box(x - face * 0.003, a, (KICK + h) / 2, 0.038, 0.010, h - KICK, enamel, 0)
    box(x - face * 0.004, (y0 + y1) / 2, h - 0.005, 0.034, y1 - y0, 0.010, enamel, 0)
    box(x - face * 0.030, (y0 + y1) / 2, KICK / 2, 0.016, y1 - y0, KICK, black_plastic, 0.001)


def counter_bracket(y, top, reach):
    """A folded steel bracket that carries the counter's overhang."""
    x = DESK_X - 0.025
    box(x - 0.002, y, top - 0.040, 0.004, 0.034, 0.080, silver, 0.0012)
    box(x - reach / 2, y, top - 0.002, reach, 0.034, 0.004, silver, 0.0012)
    # The web between them, cut on the slant.
    loft([[(x - 0.003, y + s * 0.0018, top - 0.074), (x - 0.003, y + s * 0.0018, top - 0.003), (x - reach + 0.012, y + s * 0.0018, top - 0.003), (x - reach + 0.012, y + s * 0.0018, top - 0.012)] for s in (-1, 1)],
         silver, name="Bracket web")
    for z in (0.022, 0.060):
        cyl(x - 0.0046, y + 0.010, top - z, 0.0042, 0.002, chrome, rot=(0, pi / 2, 0), n=10)


def desk():
    """Circulation desk: one long counter facing the main floor with a
    lowered middle and a staff work surface behind it. Its far end (low
    y here) meets the half wall."""
    lo, hi = -0.25, 0.85  # the lowered (accessible) stretch
    # West face.
    panel_run(DESK_X, DESK_Y0, lo, TOP, -1)
    panel_run(DESK_X, hi, DESK_Y1, TOP, -1)
    box(DESK_X, (lo + hi) / 2, (KICK + WORK - 0.010) / 2, 0.05, hi - lo - 0.008, WORK - 0.010 - KICK, laminate_grey, 0.0025)
    box(DESK_X + 0.004, (lo + hi) / 2, WORK - 0.005, 0.034, hi - lo, 0.010, enamel, 0)
    box(DESK_X + 0.030, (lo + hi) / 2, KICK / 2, 0.016, hi - lo, KICK, black_plastic, 0.001)
    # Steel brackets under the overhang, clear of what hangs on the front.
    for y in (-3.3, -2.45, -1.6, -0.75, 1.25, 2.05, 2.85):
        if DESK_Y0 + 0.1 < y < DESK_Y1 - 0.1:
            counter_bracket(y, TOP, 0.21)
    # Transaction tops overhang toward the customer.
    for a, b in ((DESK_Y0, lo), (hi, DESK_Y1 + 0.05)):
        box(DESK_X - 0.1, (a + b) / 2, TOP + 0.015, 0.38, b - a, 0.03, laminate, 0.003)
        # A dark edge band on the customer side, as the real counter has.
        box(DESK_X - 0.2915, (a + b) / 2, TOP + 0.015, 0.003, b - a - 0.006, 0.026, edge_band, 0)
    box(DESK_X - 0.06, (lo + hi) / 2, WORK + 0.015, 0.2, hi - lo, 0.03, laminate, 0.004)
    box(DESK_X - 0.1615, (lo + hi) / 2, WORK + 0.015, 0.003, hi - lo - 0.006, 0.026, edge_band, 0)
    # End panels.
    for y in (DESK_Y0, DESK_Y1):
        box(DESK_X + 0.37, y, TOP / 2 + 0.006, 0.7, 0.05, TOP - 0.012, laminate_grey, 0.003)
    # Staff work surfaces.
    box(DESK_X + 0.38, (DESK_Y0 + DESK_Y1) / 2, WORK, 0.7, DESK_Y1 - DESK_Y0, 0.03, laminate, 0.004)
    with group((DESK_X + 0.38, (DESK_Y0 + DESK_Y1) / 2, 0)):
        mark("table", w=0.7, d=DESK_Y1 - DESK_Y0, h=WORK + 0.015)
    # The counter doubles as a gallery. The end by the offices is papered with
    # small prints, edge to edge, as in the photo (IMG_3316): the library's
    # covers and the art classes' work, longest at the corner. A few larger
    # ones hang past the low stretch. No picture appears twice.
    prints = Random(385)
    gallery = [(atlas, print_uv(i)) for i in range(6)] + [(atlas, cover_uv(key)) for key in POSTERS]
    covers = [(novels, novel_uv(key)) for key in COVERS]

    def taped(picture, y, z, w, h, edge, layer, corners):
        with group((DESK_X - .0256 - .0007 * layer, y, z), rot=(0, prints.uniform(-.014, .014), -pi / 2)):
            box(0, 0, 0, w, .0008, h, paper_white, 0)
            plane((0, -.0007, 0), w - 2 * edge, h - 2 * edge, *picture)
            for side in corners:
                box(side * (w / 2 - .009), -.0013, h / 2 - .004, .030, .0004, .011, tape, 0, rot=(0, side * .62, 0))

    small = [covers[i] for i in (0, 5, 10, 3, 14, 8, 1, 6, 11, 4, 15, 9, 2, 7, 12, 13)]
    for k, j in enumerate((2, 9, 4, 10, 1, 6, 3)):
        small.insert(1 + 3 * k, gallery[j])
    small = iter(small)
    for col, count in enumerate((4, 3, 4, 2, 2, 2, 2, 2, 1, 1)):
        y = DESK_Y1 - .115 - col * .1565
        drop = prints.uniform(0, .016)
        for row in range(count):
            taped(next(small), y + prints.uniform(-.002, .002), .872 - drop - row * .2135, .150, .207, .006, (col + 2 * row) % 4, (-1, 1) if (col + row) % 3 == 0 else ())
    for k, j in enumerate((0, 8, 5, 7)):
        taped(gallery[j], -2.28 + .43 * k + prints.uniform(-.03, .03), .855 - prints.uniform(0, .015), .226, .252, .010, 0, (-1, 1))
    # Two of the desk's own notices among the art.
    from furniture import flyer, notice, pale_blue
    for y, z, tilt, words in ((.33, .53, .014, ("RETURNS", ("Books go in the grey", "bin by the offices.", "Thank you!"), pale_blue)),
                              (1.13, .80, -.02, None)):
        with group((DESK_X - .026, y, z), rot=(0, 0, -pi / 2)), group(rot=(0, tilt, 0)):
            notice(*words) if words else flyer("LOST AND FOUND")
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
            slim_monitor(.49,.295,neck=.128,cable=False)
        # Its lead hangs behind the neck, lies along the riser and drops off it.
        tube([(.03,.034,.242),(.036,.064,.205),(.05,.118,.125),(.066,.148,.058),(.098,.150,.0302),(.150,.140,.0302),(.217,.107,.0302),(.307,.078,.031),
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
        box(0, 0.012, 0.004, 0.236, 0.062, 0.008, alu, 0.002)
        with group((0, 0, 0.007), rot=(-0.25, 0, 0)):
            box(0, 0.002, 0.029, 0.23, 0.003, 0.058, paper_white, 0.0006)
            plane((0, -0.0002, 0.031), 0.229, 0.044, atlas, sign_uv(3), rot=(pi / 2, 0, 0))
    # What the morning left on the counter: the sign-in sheet and its pencil,
    # the tape everybody borrows, slips nobody has filed.
    with group((DESK_X - .12, 1.98, TOP + .03), rot=(0, 0, -pi / 2 + .11)):
        workspace.clipboard()
        with group((.139, -.03, 0), rot=(0, 0, 1.35)):
            workspace.pencil()
    with group((DESK_X - .13, 2.38, TOP + .03), rot=(0, 0, -pi / 2 - .35)):
        workspace.tape_dispenser()
    with group((DESK_X - .115, -1.60, TOP + .03), rot=(0, 0, -pi / 2 - .16)):
        workspace.loose_sheets(6, seed=14, spread=.02)
    with group((DESK_X + .33, .36, WORK + .015), rot=(0, 0, 1.2)):
        workspace.loose_sheets(7, seed=2)
    # Sanitizer and a pencil cup on the counter.
    cyl(DESK_X - 0.15, 1.6, TOP + 0.1, 0.035, 0.17, sanitizer)
    cyl(DESK_X - 0.15, 1.6, TOP + 0.2, 0.012, 0.03, copier_white)
    box(DESK_X - .15, 1.62, TOP+.222, .014,.066,.009, copier_white, .002)


def staff_side():
    with item("computer"), group((DESK_X + 0.42, 1.0, WORK + 0.015), rot=(0, 0, pi / 2)):
        # The catalog's picture is live (assets/js/media/props.js).
        with group((0, 0, 0.37)):
            slim_monitor(0.56, 0.33, neck=0.205)
        # Both square on the worktop: its staff edge is 0.31 m from the
        # screen's middle.
        with group((-0.03, -0.215, 0)):
            keyboard()
        mouse(0.31, -0.2)
        box(0.31, -0.2, 0.001, 0.2, 0.18, 0.002, F.desk_pad, 0.001)
        # The barcode scanner, its lead run behind the monitor.
        with group((-0.36, -0.18, 0)):
            barcode_scanner([(0.03, .13, .004), (.13, .25, .0035), (.27, .3, .0035), (.37, .27, .0035)])
    with item("phone"), group((DESK_X + 0.42, -0.55, WORK + 0.015), rot=(0, 0, pi / 2 + 0.2)):
        desk_phone(cord_back=True)
    # Drawer pedestal under the counter; the top drawer slides out to +X.
    # The side panels and top run forward flush with the drawer faces, and
    # the fronts sit between them with 2 mm reveals. The top is one cap over
    # both sides: with their edges showing beside it, it read as an open box.
    px, py = DESK_X + 0.38, -1.35
    front = .376
    for side in (-1,1):
        box(px+.01, py+side*.2, .3395, .62, .02, .679, laminate_grey, .003)
    box(px+.01, py, .69, .62, .42, .02, laminate_grey, .003)
    box(px-.29, py, .35, .02, .38, .66, laminate_grey, .003)
    box(px-.01, py, .245, .56, .38, .49, laminate_grey, .003)
    box(px+.29, py, .035, .02, .38, .07, black_plastic, .002)
    with item("drawer"), group((px+.31, py, .58), rot=(0,0,pi/2)):
        workspace.utility_drawer(front)
        with group((0,0,-.061)):
            workspace.drawer_supplies()
            with group((0,.216,0)):
                workspace.keepsake_tin("KAYAK","tin-lid")
    for z in (0.38, 0.17):
        box(px + 0.31, py, z, 0.02, front, 0.2, laminate_grey, 0.003)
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


def chromebook_cart():
    """Grey steel charging cart, doors to -Y, thirty Chromebooks in slots."""
    w, d, h = 0.96, 0.6, 1.0
    # A folded metal carcass with a clear front. A solid block here
    # hides every charger and laptop when the doors are unlocked.
    for s in (-1,1):
        box(s*(w/2-.008),0,h/2+.0835,.016,d,h-.053,enamel,.004)
    # Up into the lid: light came in along the back through a gap there.
    box(0,d/2-.009,h/2+.0835,w-.032,.018,h-.053,enamel,.003)
    box(0,0,.119,w,d,.018,enamel,.003)
    # The kick panel stops short of the lower shelf's lip and its numbers.
    box(0,-d/2+.01,.158,w-.032,.018,.07,enamel,.003)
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
    # A bumper round the top's edge. The top itself stays bare: the sign-out
    # sheet on its clipboard is drawn live at a set height (loans.js).
    loft([rrect(w + 0.03 + 2 * q, d + 0.03 + 2 * q, 0.016 + q, 5, h + 0.07 + z) for q, z in ((0, -0.009), (0.005, -0.007), (0.007, 0), (0.005, 0.007), (0, 0.009))],
         F.black_plastic, name="Cart bumper")
    for s in (-1, 1):
        # Louvres pressed out of each side over a dark slot, and a second
        # set higher up where the heat leaves.
        for z0, count in ((0.28, 6), (0.80, 4)):
            for k in range(count):
                z = z0 + k * 0.034
                box(s * (w / 2 + 0.0006), 0, z, 0.002, 0.29, 0.013, black_plastic, 0)
                # Pressed out of the sheet, so each end runs back into it.
                loft([[(s * (w / 2 + 0.0003 + a * q), y, z + 0.0095 + (b - 0.0095) * (0.35 + 0.65 * q)) for a, b in ((0, 0.0120), (0.0050, 0.0072), (0.0088, -0.0010), (0.0088, -0.0026), (0.0040, 0.0050), (0, 0.0092))]
                      for y, q in ((-0.156, 0.02), (-0.152, 0.45), (-0.146, 0.82), (-0.138, 1), (0.138, 1), (0.146, 0.82), (0.152, 0.45), (0.156, 0.02))], enamel, name="Louvre")
        # Corner posts, folded, with a rubber foot bumper on each.
        for y in (-1, 1):
            box(s * (w / 2 + 0.0015), y * (d / 2 - 0.0215), h / 2 + 0.08, 0.004, 0.034, h - 0.09, enamel, 0.0012)
            box(s * (w / 2 + 0.004), y * (d / 2 - 0.0215), 0.150, 0.012, 0.044, 0.052, F.rubber, 0.005)
        # A handle recess and the maker's rating plate, unmarked.
        box(s * (w / 2 + 0.0012), 0.0, 0.62, 0.0024, 0.105, 0.052, F.kick_steel, 0.0008)
    box(0,.02,.62,w-.06,d-.1,.012,enamel_light,0)
    # The doors are modelled (and baked) swung open, so the inside of the
    # cart gets light; the game turns them shut until the lock is solved.
    for side, name in ((-1, "cart-door-l"), (1, "cart-door-r")):
        with item(name), group((side * (w / 2 - 0.005), -d / 2 - 0.006, 0.58), rot=(0, 0, side * DOOR_SWING)):
            # A pressed sheet: the middle stands back a little inside a
            # border that is folded round its edges.
            wide, tall, mid = w / 2 - 0.012, h - 0.1, -side * w / 4
            box(mid, 0.0012, 0, wide, 0.0096, tall, enamel, 0.003)
            frame = [(rrect(wide - 2 * q, tall - 2 * q, max(0.004, 0.008 - q), 4), y) for q, y in ((0, -0.0036), (0.0006, -0.0052), (0.0020, -0.0060), (0.0260, -0.0060), (0.0285, -0.0052), (0.0315, -0.0034))]
            loft([[(mid + a, y, b) for a, b, _ in ring_] for ring_, y in frame], enamel, cap=(False, False), name="Door fold")
            if side > 0:
                # A rubber lip on one leaf closes the gap between the two.
                box(-side*(w/2+.001),.0072,0,.017,.0016,tall-.01,F.rubber,0)
            # Hinge knuckles, handles, and a pair of eye plates.
            for z in (-.33,.33):
                cyl(0,0,z,.01,.072,chrome,n=16)
                for j in (-1, 0, 1):
                    box(0, 0, z + j * .0245, .0212, .0212, .0012, F.kick_steel, 0)
            for z in (-.44,.44):
                box(-side*w/4,.009,z,w/2-.019,.012,.012,enamel,.002)
            # Inside, the sheet is folded back on itself round the edges and
            # stiffened by two pressed ribs, and a rod runs up and down from
            # the lock through its guides to bolt the door at both ends.
            for x in (-side*.016,-side*(w/2-.022)):
                box(x,.0092,0,.014,.0085,.868,enamel,.002)
            for z in (-.215,.215):
                loft([[(mid+a,y,z+b) for a,b,_ in rrect(.340-2*q,.052-2*q,.012,5)] for y,q in ((.0058,0),(.0082,.004),(.0094,.0085))],enamel,name="Door rib")
            rod=-side*.405
            cyl(rod,.0135,0,.0042,.892,F.silver,n=12)
            for z in (-.400,-.110,.110,.400):
                loft([[(rod+a,y,z+b) for a,b,_ in rrect(.026-2*q,.018-2*q,.003,3)] for y,q in ((.0058,0),(.0172,0),(.0184,.0012))],F.kick_steel,name="Rod guide")
            box(rod,.0135,.128,.030,.0110,.046,F.kick_steel,.0015)
            cyl(rod,.0195,.128,.0070,.0030,F.silver,(pi/2,0,0),n=16)
            with group((-side*.376,-.007,.04)):
                # End the two curved elbows inside the straight sleeve.
                # A single Bezier tube bows out through the grip at centre.
                for end in (-1,1):
                    tube([(0,0,end*.068),(0,-.019,end*.068),(0,-.03,end*.064),
                          (0,-.035,end*.055),(0,-.035,end*.042)],.007,chrome,bezier=True)
                    cyl(0,-.035,end*.046,.0096,.003,F.rubber,n=20)
                cyl(0,-.035,0,.009,.093,grey_plastic,n=20)
            # The hasp's plate, pressed steel with its corners rounded, on
            # four round-headed screws.
            loft([[(-side*.441+a,y,.128+b) for a,b,_ in rrect(.050-2*q,.052-2*q,.007-q*.6,5)] for y,q in ((-.0036,0),(-.0062,0),(-.0072,.0012))],F.silver,name="Hasp plate")
            box(-side*.463,-.019,.128,.009,.022,.036,F.kick_steel,.001)
            ring(-side*.463,-.04,.128,.019,.0035,chrome,(0,pi/2,0),n=28)
            for x in (-side*.4245,-side*.4500):
                for z in (.1105,.1455):
                    with group((x,-.0072,z),rot=(pi/2,0,.5)):
                        lathe(0,0,0,[(.0044,0),(.0042,.0010),(.0030,.0020),(0,.0024)],F.kick_steel,14)
                        box(0,0,.0024,.0052,.0011,.0005,black_plastic,0)
            for z0, count in ((0.235, 6), (-0.375, 5)):
                for k in range(count):
                    z = z0 + k * 0.026
                    box(mid, -0.0038, z, w / 2 - 0.13, 0.0012, 0.012, black_plastic, 0)
                    loft([[(x, -0.0036 - a, z + b) for a, b in ((0, 0.0100), (0.0066, 0.0010), (0.0066, -0.0004), (0, 0.0080))] for x in (mid - w / 4 + 0.062, mid + w / 4 - 0.062)], enamel, name="Louvre")
            if side < 0:
                # A card in a steel holder says which slots are behind it.
                box(mid, -0.0050, 0.160, 0.128, 0.0030, 0.046, F.kick_steel, 0.0010)
                box(mid, -0.0068, 0.160, 0.112, 0.0008, 0.032, paper_white, 0)
                text("1 - 30", mid, -0.0074, 0.160, 0.020, black_plastic, "Sans-Bold")
    # The combination lock that holds the doors.
    with item("cart-lock"), group((0,-.358,.62)):
        workspace.combination_lock()
    # Push handle and casters.
    for s in (-1, 1):
        # Each end's handle stands on two flanges screwed to the corner posts.
        x = s * (w / 2 + 0.0035)
        tube([(x, -0.225, h - 0.11), (x + s * 0.030, -0.225, h - 0.108), (x + s * 0.046, -0.214, h - 0.106), (x + s * 0.050, -0.190, h - 0.105),
              (x + s * 0.050, 0.190, h - 0.105), (x + s * 0.046, 0.214, h - 0.106), (x + s * 0.030, 0.225, h - 0.108), (x, 0.225, h - 0.11)], 0.011, chrome)
        for y in (-0.225, 0.225):
            cyl(x + s * 0.001, y, h - 0.11, 0.021, 0.004, chrome, rot=(0, pi / 2, 0), n=20)
    for sx in (-1, 1):
        for sy in (-1, 1):
            caster(sx * (w / 2 - 0.06), sy * (d / 2 - 0.06))
    # A shallow blue parts bin and a spare USB lead.
    with group((.19,.071,1.085)):
        workspace.parts_bin(.398, .280, .152)
        with group((0,0,.004)):
            workspace.spliced_cord()
    # Sign-out clipboard on top.
    with item("clipboard"), group((-0.18, 0.05, h + 0.087), rot=(0, 0, 0.15)):
        box(0, 0, 0, 0.23, 0.32, 0.004, material("Hardboard", "6b4a2e", 0.6), 0.002)
        # A sprung wire-and-plate clip.
        box(0, 0.143, 0.0042, 0.112, 0.030, 0.0022, F.chrome, 0.0008)
        box(0, 0.132, 0.0072, 0.104, 0.020, 0.0016, F.chrome, 0.0006, rot=(0.20, 0, 0))
        cyl(0, 0.146, 0.0092, 0.0048, 0.084, F.chrome, rot=(0, pi / 2, 0), n=16)
        for s in (-1, 1):
            cyl(s * 0.047, 0.151, 0.0060, 0.0036, 0.0016, brass, n=12)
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
        workspace.end_board(x, d, base - 0.04, h, (0.125, 0.036, h - 0.055), honey, r=0.055, thick=0.022, shift=0.13 + 0.12 * (s_ > 0))
        for y, z in ((-0.165, 0.150), (0.165, 0.150), (0, 0.32), (0, 0.66), (0, 0.90)):
            workspace.cup_screw(x + s_ * 0.011, y, z, s_)
    # Centre spine.
    box(0, 0, (h + base) / 2, w - 0.04, 0.018, h - base - 0.02, honey, 0.003)
    # Bottom deck and kick rails.
    box(0, 0, base + 0.01, w - 0.04, d - 0.02, 0.02, honey, 0.003)
    for sy in (-1, 1):
        box(0, sy * (d / 2 - 0.012), base + 0.04, w - 0.04, 0.02, 0.07, honey, 0.004)
    tilt = 0.22
    titles = []
    for z in (0.17, 0.52, 0.86):
        for side in (-1, 1):
            with group((0, 0, 0), rot=(0, 0, 0 if side < 0 else pi)):
                with group((0, -d / 2 + 0.01, z + 0.05), rot=(-tilt, 0, 0)):
                    # The shelf slopes from its front lip down to the spine.
                    box(0, 0.105, -0.008, w - 0.044, 0.21, 0.016, honey, 0.003)
                    box(0, 0.0, 0.012, w - 0.044, 0.016, 0.04, honey, 0.004)
                    with group((0, 0.018, 0)):
                        books(w - 0.09, rng.uniform(0.19, 0.24), 0.175, once=titles)
    # Push handle on one end.
    hx = w / 2 + 0.06
    tube([(w / 2 - 0.01, -0.13, h - 0.1), (hx, -0.13, h - 0.08), (hx, 0.13, h - 0.08), (w / 2 - 0.01, 0.13, h - 0.1)], 0.012, chrome)
    for sx in (-1, 1):
        for sy in (-1, 1):
            caster(sx * (w / 2 - 0.07), sy * (d / 2 - 0.07), 0.07)
            box(sx * (w / 2 - 0.07), sy * (d / 2 - 0.07), base - 0.002, 0.062, 0.062, 0.004, F.kick_steel, 0.001)


def book_bin():
    """The book drop's truck, nearly empty: this morning's few returns
    lying where they slid."""
    top = return_truck()
    rng = Random(41)
    for x, y, turn, t, bh, d, j in ((-.17, .03, .35, .031, .235, .16, 3), (.02, -.07, -1.2, .024, .21, .14, 2),
                                    (.19, .06, 1.9, .038, .24, .165, 1)):
        with group((x, y, top + t / 2), rot=(0, 0, turn)), group((-bh / 2, -d / 2, 0), rot=(0, pi / 2, 0)):
            book(t, bh, d, j, rng=rng, bound=True)
    # One more, landed across the first.
    with group((-.12, -.03, top + .031 + .012), rot=(0, 0, -.5)), group((-.1, -.07, 0), rot=(0, pi / 2, 0)):
        book(.021, .2, .135, 5, rng=rng, bound=True)


def range_unit(i, fixed=False):
    """One double-faced range, south face at y = 0, from RANGE_X0 to
    RANGE_X1, its end panel and wheel facing west."""
    L = RANGE_X1 - RANGE_X0
    cx = (RANGE_X0 + RANGE_X1) / 2
    d = RANGE_D
    # Carriage and canopy.
    box(cx, d / 2, 0.06, L, d - 0.02, 0.1, enamel, 0.004)
    box(cx, d / 2, RANGE_H + 0.02, L + 0.04, d, 0.04, enamel, 0.004)
    # Uprights and the centre divider, standing on the carriage.
    for k in range(4):
        x = RANGE_X0 + k * L / 3
        box(x, d / 2, RANGE_H / 2 + 0.065, 0.025, d - 0.02, RANGE_H - 0.09, enamel_light, 0.002)
    box(cx, d / 2, RANGE_H / 2 + 0.05, L, 0.012, RANGE_H - 0.06, enamel_light, 0)
    shelves = [0.12 + k * 0.34 for k in range(6)]
    for z in shelves:
        box(cx, d / 2, z, L - 0.02, d - 0.03, 0.018, enamel_light, 0.002)
    # Books on both faces, section by section, no title twice within reach.
    titles = {-1: [], 1: []}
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
                        # In order round the range: up the north face, back
                        # down the south, each bay from its top shelf.
                        bay = k if face < 0 else 2 - k
                        place = (18 if face < 0 else 0) + 6 * bay + (5 - shelves.index(z))
                        shelve(str(i), place / 36, (place + 1) / 36, 27)
                        with item(f"books-{i}-{'south' if face<0 else 'north'}"):
                            books(L / 3 - 0.05, rng.uniform(0.21, 0.27), 0.24, once=titles[face])
    # West end panel: dark grey, a label card, a handwheel.
    ex = RANGE_X0 - 0.025
    tall = RANGE_H + 0.04 - 0.10
    box(ex, d / 2, 0.10 + tall / 2, 0.05, d - 0.044, tall, enamel, 0.002)
    # A folded edge up both sides, rounded toward the aisle and painted like
    # the panel: the real ranges are plain dark grey, so only the shape shows.
    for y, s in ((0.013, -1), (d - 0.013, 1)):
        o = [(ex + 0.025, y + s * 0.010), (ex - 0.016, y + s * 0.010), (ex - 0.0235, y + s * 0.0065), (ex - 0.0265, y), (ex - 0.0265, y - s * 0.0095), (ex + 0.025, y - s * 0.0095)]
        loft([[(a, b, z) for a, b in o] for z in (0.06, RANGE_H + 0.04)], enamel, name="Range edge")
    # The foot: a scuffed black kick plate behind a safety bar that stops
    # the carriage if it meets a shoe.
    box(ex + 0.006, d / 2, 0.060, 0.036, d - 0.046, 0.082, black_plastic, 0.002)
    if not fixed:
        box(ex - 0.020, d / 2, 0.066, 0.010, d - 0.075, 0.034, grey_plastic, 0.003)
        for y in (0.09, d - 0.09):
            cyl(ex - 0.0256, y, 0.066, 0.005, 0.002, chrome, rot=(0, pi / 2, 0), n=12)
    # A bumper down each edge, so closed ranges meet and no light shows
    # between them from the bright wall beyond.
    for y in (0.009, d - 0.009):
        box(ex + 0.010, y + (-0.006 if y < d / 2 else 0.006), RANGE_H / 2 + 0.02, 0.014, 0.012, RANGE_H + 0.02, F.rubber, 0)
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
    shelve()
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
        copier(rng)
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
