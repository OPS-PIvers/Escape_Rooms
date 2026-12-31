"""What people left behind, and the shelves they looked things up on.

The class in the classroom was sent out with their work on the tables; the
lounge, the cafe tables and the study rooms were in use all morning. This
file also stocks the shelves that the story sends you to: the numbered
ranges, the fiction cases in order, thirty years of yearbooks, the new
books, and the games with WORDSMITH left out on top.

Small things model at the origin on z = 0 with their user toward -Y, like
the kit's. Parts the game moves by hand are items of their own (stage.py
MOVING): wordsmith, wordsmith-lid, jigsaw-lid, jigsaw-liner,
novel-lighthouse, yearbook-2002, yearbook-2006."""

from math import cos, pi, sin
from random import Random

from forms import loft, rrect, sheet, spline
from layout import COVERS, GAMES, NOTICES, YEARS, cover_uv, paper_uv, sheet_uv, year_box
from props import art
from props import books as B
from props import finishes as F
from props import shelving as S
from props import workspace
from props.decor import backpack, crumple, jigsaw_box, sign_holder, snake_plant
from props.electronics import laptop
from shared import atlas, call_print, paper_print, shelve
from studio import ball, box, cyl, group, item, lathe, mark, material, mesh, plane, text, tube

FLAT = (0, 0, 0)  # a print lying face up


# --- Small things on tables -------------------------------------------------


def worksheet(name, w=.216, h=.279):
    """One printed sheet (layout.PRINTS) lying face up."""
    box(0, 0, .0006, w, h, .0009, F.copy_paper, 0)
    plane((0, 0, .0013), w - .004, h - .004, paper_print, sheet_uv(name), FLAT)


def notebook(cover, open_=False):
    """A spiral notebook, its wire along the left edge; open, it is folded
    back on itself with a page of notes up."""
    w, h, t = .203, .267, .011
    box(0, 0, .001, w, h, .0016, F.cardboard, 0)
    box(0, 0, t / 2 + .0014, w - .006, h - .006, t - .002, F.pages, 0)
    if open_:
        plane((0, 0, t + .0006), w - .008, h - .008, paper_print, sheet_uv("notes"), FLAT)
    else:
        box(0, 0, t + .0012, w, h, .0012, cover, 0)
    top = t + (.0004 if open_ else .002)
    turns = []
    for k in range(19):
        y = -h / 2 + .012 + (h - .024) * k / 18
        turns += [(-w / 2 + .004, y - .004, top + .002), (-w / 2 - .004, y - .001, top - .001),
                  (-w / 2 - .0045, y + .002, .003), (-w / 2 + .003, y + .004, .0012)]
    tube(turns, .0009, F.silver)


def textbook(title, cloth, w=.216, d=.276, t=.034, sub=None):
    """A hardback textbook lying shut, its title in type on the board."""
    for z in (.0014, t - .0014):
        box(0, 0, z, w, d, .0028, cloth, .0006)
    box(-w / 2 + .0016, 0, t / 2, .0032, d, t - .001, cloth, .001)
    box(.001, 0, t / 2, w - .010, d - .008, t - .0056, F.pages, 0)
    text(title, 0, d * .20, t + .0004, min(.034, 1.5 * w / len(title)), F.pages, "Sans-Bold", rot=FLAT)
    if sub:
        text(sub, 0, d * .10, t + .0004, .0125, F.pages, "Sans-Regular", rot=FLAT)
    box(0, -d * .10, t + .0002, w * .72, .003, .0004, F.pages, 0)


def tablet(case):
    """A school tablet in its folding case, asleep."""
    loft([rrect(.186, .256, .012, 4, z) for z in (0, .011)], case, name="Tablet case")
    loft([rrect(.176, .246, .010, 4, z) for z in (.0108, .0128)], F.black_plastic, name="Tablet")
    box(0, 0, .0131, .158, .222, .0006, F.screen_dark, 0)
    cyl(0, -.1165, .0131, .0032, .0006, F.grey_plastic, n=12)


def bottle(m, cap, stickers=()):
    """A steel water bottle with a loop on its cap. `stickers` are
    (label, ground, ink) wrapped flat on its front."""
    lathe(0, 0, 0, [(0, 0), (.0335, 0), (.036, .003), (.036, .178), (.033, .191), (.0265, .200), (.0265, .206), (0, .206)], m, 56)
    lathe(0, 0, .205, [(0, 0), (.0285, 0), (.0285, .026), (.026, .029), (0, .029)], cap, 40)
    tube([(-.021, 0, .230), (-.019, 0, .249), (-.008, 0, .258), (.008, 0, .258), (.019, 0, .249), (.021, 0, .230)], .0042, cap, bezier=True)
    for k, (label, ground, ink) in enumerate(stickers):
        turn, z = (-.5, .46, .02)[k % 3], (.145, .118, .066)[k % 3]
        with group((0, 0, z), rot=(0, 0, turn)):
            # A strip of the cylinder, a hair proud of the steel.
            half, tall = .021, .013
            grid = [[(.0364 * sin(u), -.0364 * cos(u), v) for u in (-.58 + 1.16 * i / 8 for i in range(9))] for v in (-tall, tall)]
            sheet(grid, .0003, ground, name="Sticker")
            for i, c in enumerate(label):
                u = (i - (len(label) - 1) / 2) * (2 * half * .82 / max(1, len(label))) / .036
                with group((.0368 * sin(u), -.0368 * cos(u), 0), rot=(0, 0, u)):
                    text(c, 0, 0, 0, .0125 if len(label) < 5 else .0095, ink, "Sans-Bold")


def pencil_case(m):
    """A soft zip pouch with pens in it, lying on its side."""
    rings = []
    for k in range(21):
        # Closer together toward the ends, which round over.
        u = sin(pi * (k / 20 - .5))
        full = (1 - abs(u) ** 5) ** .5
        rings.append([(u * .106, y * (.56 + .44 * full), z * (.30 + .70 * full) + .003) for y, z, _ in rrect(.078, .046, .021, 8, 0, 0, .023)])
    loft(rings, m, name="Pencil case")
    tube([(-.098, .004, .036), (-.06, .002, .0475), (0, 0, .0495), (.06, .002, .0475), (.098, .004, .036)], .0022, F.black_plastic, bezier=True)
    tube([(.075, .001, .0475), (.088, -.004, .053), (.096, -.010, .046)], .0014, F.silver, bezier=True)


def calculator():
    """A graphing calculator, screen away from its user."""
    loft([rrect(.084, .188, .012, 4, z) for z in (0, .017)], F.black_plastic, name="Calculator")
    box(0, .052, .0176, .064, .048, .0012, F.screen_dark, .0005)
    for r in range(8):
        for c in range(5):
            box(-.028 + c * .014, .012 - r * .0125, .0184, .0105, .0078, .0026,
                F.keycap_light if r < 6 or c == 4 else F.pages, .0008)


def novel(key, size=.78, turn=0.0):
    """One of the library's novels lying shut, its cover up."""
    w, h, t = .204 * size, .278 * size, .021
    cloth = B.jackets()[B.JACKETS.index(COVERS[key])] if key in COVERS else F.poly_navy
    with group(rot=(0, 0, turn)):
        for z in (.0012, t - .0012):
            box(0, 0, z, w, h, .0024, cloth, 0)
        box(-w / 2 + .0012, 0, t / 2, .0024, h, t - .001, cloth, 0)
        box(0, 0, t / 2, w - .008, h - .007, t - .0048, F.pages, 0)
        pic = art.get("cover." + key)
        plane((0, 0, t + .0004), w - .002, h - .002, pic[0], pic[1], FLAT)


def resting_novel(key, size=.72):
    """A paperback left open face down to keep somebody's page."""
    w, h, tilt = .204 * size, .278 * size, .14
    cloth = B.jackets()[B.JACKETS.index(COVERS[key])]
    mat, (u0, v0, u1, v1) = art.get("cover." + key)
    for side in (-1, 1):
        with group((0, 0, .0235), rot=(0, side * tilt, 0)):
            box(side * w / 2, 0, -.006, w - .006, h - .006, .0095, F.pages, 0)
            box(side * w / 2, 0, 0, w, h, .0012, cloth, 0)
            if side > 0:
                plane((w / 2 + .001, 0, .0010), w - .002, h - .002, mat, (u0, v0, u1, v1), FLAT)
    with group((0, 0, .0232)):
        box(0, 0, 0, .009, h, .0024, cloth, .001)


def lunch_tray(kind=0):
    """A cafeteria tray nobody took back. 0: milk, an apple, napkins. 1: a
    soup bowl and spoon beside the milk. 2: finished with, the carton on its
    side, a balled napkin and an empty chip bag."""
    outline = lambda w, d, z: rrect(w, d, .035, 6, z)
    loft([outline(.352, .252, 0), outline(.40, .30, .016), outline(.41, .31, .018), outline(.41, .31, .0205),
          outline(.396, .296, .0195), outline(.352, .252, .0045)], F.poly_navy, name="Tray")
    place = {0: ((-.105, .045, .0048), (0, 0, .35)), 1: ((.115, .065, .0048), (0, 0, -.5)), 2: ((-.06, .05, .0335), (0, pi / 2, .5))}[kind]
    with group(place[0], rot=place[1]):
        box(0, 0, .036, .057, .057, .072, F.copy_paper, .001)
        box(0, 0, .030, .0576, .0576, .024, F.poly_blue, .001)
        mesh("Carton top", [(-.0285, -.0285, .072), (.0285, -.0285, .072), (.0285, .0285, .072), (-.0285, .0285, .072),
                            (-.0285, 0, .094), (.0285, 0, .094)],
             [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], F.copy_paper)
        box(0, 0, .098, .057, .0022, .012, F.copy_paper, 0)
        text("MILK", 0, -.0291, .031, .017, F.copy_paper, "Sans-Bold")
    if kind == 1:
        # An empty bowl, the spoon left in it.
        lathe(-.055, .0, .0048, [(0, .0), (.034, .0), (.036, .004), (.062, .036), (.071, .046), (.0705, .0475), (.0595, .037), (.034, .007), (0, .0055)], F.label_white, 48)
        tube([(-.075, -.012, .014), (-.03, .012, .040), (.018, .036, .062), (.045, .048, .066)], .0024, F.chrome, bezier=True)
        with group((.10, -.075, .0052), rot=(0, 0, .5)):
            for k in range(2):
                box(.004 * k, .003 * k, .001 * k, .10, .062, .0009, F.copy_paper, 0)
        return
    if kind == 2:
        crumple(.075, .06, .036, .027, seed=5, m=F.copy_paper)
        # The bag: pinched at both ends, collapsed in the middle.
        with group((.045, -.055, .0052), rot=(0, 0, .22)):
            rows = []
            for i in range(13):
                u = i / 12
                fat = .013 * sin(pi * min(1, max(0, (u - .07) / .86))) ** .6
                rows.append([((u - .5) * .165, (v / 8 - .5) * (.108 - .010 * sin(pi * u)),
                              .0012 + fat * max(0, 1 - (v / 4 - 1) ** 2) * (1 + .35 * sin(5 * u + v))) for v in range(9)])
            sheet(rows, .0008, F.enamel_red, name="Chip bag")
        return
    with group((.085, -.04, .0048)):
        skin = spline([(0, .006, 0), (.012, .002, 0), (.022, .001, 0), (.032, .012, 0), (.038, .034, 0), (.035, .054, 0), (.024, .067, 0), (.012, .069, 0), (0, .062, 0)], 4, closed=False)
        lathe(0, 0, 0, [(max(0, r), z) for r, z, _ in skin], F.enamel_red, 40)
        tube([(0, 0, .062), (.002, 0, .073), (.006, .001, .082)], .0014, F.cardboard, bezier=True)
    with group((-.055, -.082, .0052), rot=(0, 0, .12)):
        for k in range(3):
            box(.003 * k, -.002 * k, .001 * k, .125, .062, .0009, F.copy_paper, 0)


def chess_men():
    """A game stopped after a dozen moves: a folding board and turned
    pieces in ivory plastic and black."""
    sq = .045
    box(0, 0, .006, sq * 8 + .03, sq * 8 + .03, .012, F.honey, .002)
    for r in range(8):
        for c in range(8):
            if (r + c) % 2 == 0:
                box((c - 3.5) * sq, (r - 3.5) * sq, .0123, sq, sq, .0008, F.sign_green, 0)
            else:
                box((c - 3.5) * sq, (r - 3.5) * sq, .0123, sq, sq, .0008, F.pages, 0)
    foot = [(0, 0), (.0145, 0), (.0145, .004), (.012, .008), (.0085, .011)]
    shapes = {
        "P": foot[:1] + [(.012, 0), (.012, .004), (.009, .008), (.0055, .013), (.0048, .026), (.0082, .028), (.0048, .030), (.0074, .036), (.0066, .042), (.0036, .046), (0, .047)],
        "R": foot + [(.0075, .034), (.0105, .038), (.0105, .048), (.0072, .048), (.0068, .043), (0, .043)],
        "B": foot + [(.0055, .036), (.0092, .039), (.0054, .042), (.0084, .050), (.0064, .060), (.0022, .066), (.0026, .069), (0, .071)],
        "Q": foot + [(.0062, .046), (.0105, .050), (.0062, .053), (.0068, .062), (.0112, .073), (.0085, .074), (.0036, .076), (.0030, .080), (0, .081)],
        "K": foot + [(.0066, .050), (.0108, .054), (.0066, .057), (.0074, .068), (.0104, .080), (.0062, .082), (0, .083)],
        "N": foot + [(.0080, .016), (.0068, .020), (0, .020)],
    }
    # Files a-h run +X, ranks run +Y away from white. A quiet opening.
    white = "Pa2 Pb2 Pc3 Pd4 Pe3 Pf2 Pg2 Ph2 Ra1 Bd3 Qd1 Kg1 Rf1 Nf3 Nb1 Bc1"
    dark = "Pa7 Pb6 Pc7 Pd5 Pe6 Pf7 Pg7 Ph7 Ra8 Bb7 Qd8 Ke8 Rh8 Nf6 Nc6 Be7"
    for men, m, way in ((white, F.pages, 1), (dark, F.black_plastic, -1)):
        for man in men.split():
            kind, file, rank = man
            x, y = ("abcdefgh".index(file) - 3.5) * sq, (int(rank) - 4.5) * sq
            with group((x, y, .0128), rot=(0, 0, .3 * sin(x * 91 + y * 57))):
                lathe(0, 0, 0, shapes[kind], m, 24)
                if kind == "K":
                    box(0, 0, .0875, .0024, .0024, .010, m, 0)
                    box(0, 0, .0885, .0072, .0024, .0024, m, 0)
                if kind == "N":
                    # A turned foot under a sawn head, nose toward the other side.
                    side = [(-.006, .018), (.0065, .018), (.0078, .034), (.0045, .049), (-.001, .055), (-.0025, .051), (-.0115, .043), (-.0125, .037), (-.0085, .0355), (-.0035, .038), (-.0065, .028)]
                    loft([[(t, -way * a, z) for a, z in side] for t in (-.0038, .0038)], m, smooth=False, name="Knight")


# --- The rooms --------------------------------------------------------------

INKS = (F.poly_blue, F.red, F.flag_blue, F.black_plastic, F.poly_navy, F.enamel_red)


def seat_work(kind, k):
    """What one student left at their place. The origin is the table's
    surface in front of the chair, 0.3 m from either edge."""
    rnd = Random(700 + k)
    turn = rnd.uniform(-.16, .16)
    if kind == "sheet":
        with group((-.05, -.08, 0), rot=(0, 0, turn)):
            worksheet(f"work-{rnd.randrange(2)}")
        with group((.13, -.05, 0), rot=(0, 0, 1.1 + turn)):
            workspace.pencil()
    elif kind == "done":
        with group((-.02, -.09, 0), rot=(0, 0, turn)):
            worksheet("work-2")
        with group((-.05, .13, 0), rot=(0, 0, turn * 2)):
            pencil_case(INKS[k % len(INKS)])
    elif kind == "maths":
        with group((-.10, -.10, 0), rot=(0, 0, turn)):
            worksheet("work-3")
        with group((.10, -.08, 0), rot=(0, 0, -.2)):
            calculator()
        with group((-.02, .08, .0), rot=(0, 0, .3)):
            workspace.pencil()
    elif kind == "notes":
        with group((-.03, -.09, 0), rot=(0, 0, turn)):
            notebook(INKS[k % len(INKS)], open_=True)
        with group((.13, -.03, 0), rot=(0, 0, 1.4)):
            workspace.pencil()
        with group((.16, .15, 0)):
            bottle(F.silver if k % 2 else F.poly_blue, F.black_plastic)
    elif kind == "tablet":
        with group((-.08, -.08, 0), rot=(0, 0, turn)):
            tablet(INKS[k % len(INKS)])
        with group((.13, -.09, 0), rot=(0, 0, turn - .1)):
            worksheet("work-1", .19, .245)
    elif kind == "books":
        with group((-.03, .05, 0), rot=(0, 0, turn)):
            textbook("ALGEBRA 2" if k % 2 else "U.S. HISTORY", F.flag_blue if k % 2 else F.enamel_red)
            with group((.01, -.004, .0345), rot=(0, 0, .11)):
                notebook(INKS[(k + 2) % len(INKS)])
    elif kind == "bottle":
        with group((.10, .12, 0)):
            bottle(F.enamel_red if k % 2 else F.silver, F.black_plastic)
        with group((-.06, -.09, 0), rot=(0, 0, turn)):
            worksheet("work-0")


# Row by row from the display back, left to right: what is at each seat.
# "" is a place nobody took. The three seats with the radio club's release
# files (assets/js/media/props.js) stay clear of schoolwork.
SEATS = (
    ("tablet", "sheet", "", "notes", "bottle", ""),
    ("", "done", "", "sheet", "", "books"),
    ("notes", "", "maths", "tablet", "sheet", "done"),
    ("sheet", "books", "done", "", "notes", "bottle"),
    ("", "", "tablet", "maths", "", "sheet"),
)
# Bags on the carpet between the chairs, by table (front row first).
BAGS = {0: "33424f", 1: "3a4f2e", 4: "6b2b35", 7: "2f3a4c", 8: "33424f", 10: "2f3a4c", 11: "6b2b35", 13: "3a4f2e"}


def classroom(cols, rows):
    """The class was told to leave everything and walk."""
    with item("dressing-class"):
        for r, y in enumerate(rows):
            for c, x in enumerate(cols):
                for side in (0, 1):
                    kind = SEATS[r][c * 2 + side]
                    if kind:
                        with group((x - .45 + .9 * side, y, .7401)):
                            seat_work(kind, r * 6 + c * 2 + side)
                bag = BAGS.get(r * 3 + c)
                if bag:
                    with group((x + .012, y + .005, 0), rot=(0, 0, .05 * (-1) ** c)):
                        backpack(bag)


def lounge(xs, ovals, lower, booth_x, booths):
    """The soft seats by the windows, the cafe tables and the booths."""
    from office import cup

    with item("dressing-lounge"):
        with group((xs[1], ovals[0], .4201)):
            with group((-.52, .05, 0), rot=(0, 0, .35)):
                novel("cabin", .8)
                with group((.012, .008, .0214), rot=(0, 0, -.5)):
                    novel("court", .74)
            with group((.12, -.09, 0), rot=(0, 0, 2.7)):
                resting_novel("lake")
            with group((.66, .10, 0)):
                cup(0, 0, .036, .118, F.copy_paper, F.black_plastic)
        with group((xs[1], ovals[1], .4201)):
            with group((.42, .03, 0), rot=(0, 0, -.42)):
                novel("viaduct", .8)
            with group((-.30, -.06, 0), rot=(0, 0, .22)):
                notebook(F.enamel_red)
                with group((.03, .02, .0145), rot=(0, 0, .9)):
                    workspace.pencil()
            with group((-.70, .08, 0)):
                bottle(F.poly_blue, F.black_plastic)
        # The four square tables: a chess game, a study pair, two by the
        # south rooms.
        with group((lower[0][0], lower[0][1], .7401), rot=(0, 0, .06)):
            chess_men()
            with group((.335, .23, 0)):
                cup(0, 0, .036, .118, F.copy_paper, F.black_plastic)
        with group((lower[1][0], lower[1][1], .7401)):
            with group((-.02, -.27, 0), rot=(0, 0, .09)):
                worksheet("work-3")
            with group((.27, .02, 0), rot=(0, 0, pi / 2 - .1)):
                notebook(F.flag_blue, open_=True)
            with group((-.24, .20, 0), rot=(0, 0, .5)):
                textbook("CHEMISTRY", F.poly_navy)
        with group((lower[2][0], lower[2][1], .7401)):
            with group((0, .24, 0), rot=(0, 0, pi + .12)):
                tablet(F.poly_navy)
            with group((.25, -.05, 0)):
                bottle(F.silver, F.black_plastic)
        with group((lower[3][0], lower[3][1], .7401)):
            with group((-.05, -.22, 0), rot=(0, 0, -.14)):
                novel("teacups", .8)
        # The red booths in the middle.
        with group((booth_x, booths[0], .7501), rot=(0, 0, pi / 2)):
            with group((-.52, .24, 0), rot=(0, 0, pi + .15)):
                notebook(F.black_plastic, open_=True)
            with group((-.30, .12, 0), rot=(0, 0, .6)):
                workspace.pencil()
            with group((.38, -.18, 0), rot=(0, 0, .1)):
                tablet(F.enamel_red)
        with group((booth_x, booths[1], .7501), rot=(0, 0, pi / 2)):
            with group((.44, .20, 0), rot=(0, 0, 2.9)):
                novel("rooftops", .8)
            with group((-.35, -.16, 0)):
                cup(0, 0, .036, .118, F.copy_paper, F.black_plastic)


def napkins():
    """Napkins in a folded black holder."""
    box(0, 0, .004, .15, .10, .008, F.black_plastic, .002)
    for s in (-1, 1):
        box(0, s * .045, .055, .15, .004, .11, F.black_plastic, .001)
    for k in range(5):
        box(.001 * (k % 2), -.030 + .015 * k, .056 + .003 * (k % 3), .136, .0125, .094, F.copy_paper, .002)


def shakers():
    """Salt and pepper."""
    for x, top in ((-.026, F.silver), (.026, F.black_plastic)):
        lathe(x, 0, 0, [(0, 0), (.019, 0), (.020, .004), (.0165, .052), (0, .052)], F.print_white, 28)
        lathe(x, 0, .052, [(0, 0), (.0175, 0), (.0165, .015), (.010, .021), (0, .022)], top, 28)


def juice_bottle(m):
    """A small plastic juice bottle, half drunk, its cap back on."""
    lathe(0, 0, 0, [(0, 0), (.027, 0), (.029, .004), (.029, .082), (.026, .098), (.0145, .122), (.0145, .130), (0, .130)], m, 40)
    lathe(0, 0, .130, [(0, 0), (.0165, 0), (.0165, .014), (.015, .016), (0, .016)], F.print_white, 32)
    lathe(0, 0, .030, [(.0294, 0), (.0296, .0005), (.0296, .042), (.0294, .0425)], F.sign_green, 40)


def raceway(w, outlets):
    """A metal wiring channel along a wall (at y = 0) with `outlets` places
    to plug in, centred on the origin."""
    box(0, -.010, 0, w, .020, .086, F.print_white, .003)
    for s in (-1, 1):
        box(s * (w / 2 - .004), -.0112, 0, .008, .0224, .090, F.print_white, .003)
    for k in range(outlets):
        with group((w * ((k + .5) / outlets - .5), -.020, 0), rot=(0, pi / 2, 0)):
            workspace.outlet(F.laminate)


def rules_card(lines, w=.30, h=.40):
    """A framed notice: a navy heading and a few plain lines, facing -Y."""
    plane((0, -.0105, 0), w, h, F.copy_paper)
    box(0, -.0112, h / 2 - .052, w, .0012, .104, F.navy_paint, 0)
    text(lines[0], 0, -.0122, h / 2 - .053, .034, F.copy_paper, "Sans-Bold")
    for k, line in enumerate(lines[1:]):
        text(line, 0, -.0112, h / 2 - .160 - .058 * k, .0185, F.navy_paint, "Sans-Regular")
    for s in (-1, 1):
        box(s * (w / 2 + .008), -.008, 0, .016, .020, h + .032, F.black_plastic, .002)
        box(0, -.008, s * (h / 2 + .008), w, .020, .016, F.black_plastic, .002)


def half_caf_wall(x0, x1, y, z, card=None):
    """The wall behind the Half Caf's counter, from x0 to x1 at y, above the
    counter's height z: painted navy, the name in raised letters, a ledge
    of paperbacks to borrow, and somewhere to plug in. `card` is where on
    the wall at x0 the house rules hang."""
    from shared import HEIGHT

    w, x = x1 - x0, (x0 + x1) / 2
    with item("cafe-wall"):
        box(x, y - .001, (z - .08 + HEIGHT) / 2, w, .002, HEIGHT - z + .08, F.navy_wall, 0)
        with group((x, y - .002, 0)):
            text("HALF CAF", 0, 0, 2.34, .50, F.print_white, "Sans-Bold", spacing=1.12, raised=.018)
            with group((0, 0, 1.18)):
                raceway(2.72, 4)
            with group((0, 0, 1.58)):
                S.picture_ledge(2.32)
                stock = ("bicycle", "lamp", "path", "court", "crow", "teacups", "rooftops")
                for k, key in enumerate(stock):
                    lean = .19 + .02 * (k % 3)
                    with group((-.80 + .235 * k, -.071 + .004 * (k % 2), .0005), rot=(-lean, 0, .02 * (k % 3 - 1))):
                        S.faced_book(key, (.74, .70, .76, .72)[k % 4], COVERS)
                with group((-1.02, -.076, 0)):
                    sign_holder(["TAKE", "ONE,", "BRING", "ONE"], F.enamel_red, .115, .155, .021)
                with group((.98, -.064, 0)):
                    snake_plant(.27, .043)
        if card:
            with group((x0, card, 1.55), rot=(0, 0, pi / 2)):
                rules_card(["HALF CAF", "Clear your table when you go.", "Cans and bottles go in blue.", "Food stays on this side.", "Books can go anywhere."])


def half_caf(tables, counter, booths, wall):
    """The Half Caf at the end of first lunch: trays nobody took back, and
    what gets left in a row of booths. `booths` are the tables' x, `wall`
    the wall behind their far end."""
    from office import cup

    with item("dressing-caf"):
        for k, (x, y) in enumerate(tables):
            with group((x + (.34 if k else -.32), y + .10, .7401), rot=(0, 0, pi + (.12 if k else -.09))):
                lunch_tray(k)
        with group((tables[1][0] - .38, tables[1][1] + .11, .7401), rot=(0, 0, 2.98)):
            worksheet("work-3")
        x, y, z = counter
        with group((x, y, z)):
            with group((-1.05, -.05, 0)):
                cup(0, 0, .036, .118, F.copy_paper, F.black_plastic)
            with group((-.96, -.02, 0)):
                cup(0, 0, .033, .10, F.copy_paper)
            with group((.86, .06, 0), rot=(0, 0, .1)):
                napkins()
            # Somebody's fifth period, charging while they're at their locker.
            with group((-.30, -.03, 0), rot=(0, 0, .06)):
                laptop(False)
            tube([(-.17, .07, .006), (-.13, .10, .004), (-.02, .13, .004), (.12, .19, .004), (.205, .262, .010), (.228, .285, .10), (.220, .274, .165)], .0021, F.black_plastic, bezier=True)
            # In the left socket of the raceway's third outlet.
            box(.220, .282, .180, .026, .034, .026, F.black_plastic, .004)
            with group((.10, -.06, 0), rot=(0, 0, -.22)):
                notebook(F.enamel_red)
            with group((.13, -.10, .0135), rot=(0, 0, .5)):
                workspace.pencil()
            with group((.44, .02, 0), rot=(0, 0, .35)):
                resting_novel("lake")
            with group((-.62, .05, 0)):
                bottle(F.poly_blue, F.black_plastic)
        for k, x in enumerate(booths):
            with group((x, wall, .7502)):
                with group((.01 * (k % 3 - 1), .10, 0), rot=(0, 0, (.05, -.08, .03)[k % 3])):
                    napkins()
                with group(((-.15, .16, -.16)[k % 3], .115, 0), rot=(0, 0, .3 * (k % 3 - 1))):
                    shakers()
                if k == 0:
                    with group((-.17, .62, 0), rot=(0, 0, 1.4)):
                        worksheet("work-1")
                    with group((-.13, .40, 0), rot=(0, 0, 1.2)):
                        novel("lamp")
                if k == 1:
                    with group((.20, .50, 0)):
                        juice_bottle(F.enamel_red)
                    with group((.13, .62, .0005), rot=(0, 0, .7)):
                        box(0, 0, .0006, .125, .125, .0010, F.copy_paper, 0)
                if k == 2:
                    with group((-.02, .52, 0), rot=(0, 0, -1.45)):
                        lunch_tray(2)
                if k == 4:
                    with group((.18, .56, 0), rot=(0, 0, -1.7)):
                        tablet(F.poly_blue)
                    with group((-.20, .44, 0), rot=(0, 0, .6)):
                        bottle(F.poly_navy, F.black_plastic)


def study_a(ax, ay):
    """Theo's side of the round table (turned frame), clear of the
    Chromebook and page 1: a biology textbook, a pencil case, a bottle
    with stickers on it."""
    with item("study-a"), group((ax, ay, .7401)):
        with group((.17, .23, 0), rot=(0, 0, .42)):
            textbook("BIOLOGY", F.sign_green, sub="Unit 4: Enzymes")
        with group((-.14, .20, 0), rot=(0, 0, -.38)):
            pencil_case(F.poly_blue)
        with group((-.36, .06, 0), rot=(0, 0, .3)):
            bottle(F.silver, F.black_plastic, (("BIO", F.enamel_red, F.pages), ("SNOW", F.pages, F.poly_navy), ("ATP", F.sign_green, F.pages)))


def board_tray(x, y, z):
    """Markers and an eraser on a whiteboard's ledge, facing -Y."""
    for k, m in enumerate((F.poly_blue, F.red, F.black_plastic)):
        with group((x - .22 + .16 * k, y, z), rot=(0, 0, (.05, -.08, .03)[k])):
            cyl(0, 0, .0085, .0082, .115, F.pages, rot=(0, pi / 2, 0), n=16)
            cyl(.066, 0, .0085, .0087, .034, m, rot=(0, pi / 2, 0), n=16)
    with group((x + .34, y, z)):
        box(0, 0, .010, .125, .048, .016, F.seat_fabric, .002)
        box(0, 0, .023, .125, .048, .012, F.black_plastic, .003)


def study_b(bx, by, wall_y):
    """A yearbook meeting's leftovers, and the cork board's notices."""
    from office import cup

    with item("study-b"):
        with group((bx, by, .7401)):
            with group((-.42, -.26, 0), rot=(0, 0, .12)):
                workspace.stack(3, seed=34)
            with group((.40, -.24, 0), rot=(0, 0, -.10)):
                notebook(F.poly_blue, open_=True)
            with group((.56, -.05, 0), rot=(0, 0, 1.2)):
                workspace.pencil()
            with group((.36, .27, 0), rot=(0, 0, pi - .14)):
                tablet(F.black_plastic)
            with group((-.38, .27, 0), rot=(0, 0, pi + .2)):
                worksheet("work-1")
            with group((.02, .10, 0)):
                cup(0, 0, .036, .19, F.enamel_red, F.black_plastic)
        with group((bx, wall_y, 1.5)):
            for k, (x, z, key, tilt) in enumerate(((-.31, .22, "TUTORING", .03), (.0, .25, "WINTER READING", -.02), (.31, .19, "DEBATE TEAM", .025),
                                                    (-.17, -.18, "STUDY ROOMS", -.03), (.20, -.20, "LOST AND FOUND", .015))):
                with group((x, -.0140, z), rot=(0, tilt, 0)):
                    box(0, 0, 0, .216, .0008, .279, F.copy_paper, 0)
                    plane((0, -.0010, 0), .216, .279, atlas, paper_uv("notice", NOTICES.index(key)))
                    ball(0, -.006, .128, .0052, .0062, .0052, (F.red, F.poly_blue, F.flag_white)[k % 3])


# --- Shelves ----------------------------------------------------------------


def topper(name, w=.24, h=.067):
    """A small acrylic sign standing on a shelf's top, facing -Y."""
    box(0, .012, .002, w, .05, .004, F.grey_plastic, .001)
    with group((0, 0, .003), rot=(-.16, 0, 0)):
        box(0, 0, h / 2 + .002, w + .006, .003, h + .006, F.grey_plastic, .001)
        plane((0, -.0020, h / 2 + .002), w, h, paper_print, sheet_uv(name))


def new_books():
    """The low shelf nearest the high-tops: three covers face out on top,
    toward the main floor, and a sign."""
    shelve("fic", 0, 1)
    S.low_shelf(1.2, once=[])
    with group((0, 0, 1.1), rot=(0, 0, pi)):
        for x, key, turn in ((-.40, "pilot", .10), (-.13, "wishes", -.03), (.14, "keep", .05)):
            with group((x, -.13, 0), rot=(0, 0, turn)):
                S.cover_stand(key, .92, 1, COVERS)
        with group((.42, -.12, 0), rot=(0, 0, -.12)):
            topper("top-new", .21, .058)


def graphic_novels():
    shelve("gn", 0, 1)
    S.low_shelf(1.2, once=[])
    with group((.28, .12, 1.1), rot=(0, 0, pi - .1)):
        topper("top-graphic")
    with group((-.26, .02, 1.1), rot=(0, 0, 2.6)):
        workspace.stack(3, seed=55)


# Which jacket cloth goes with each spine's ground (paint.py small_print).
YEAR_CLOTH = (1, 4, 0, 1, 5, 11)
YEAR_T, YEAR_H, YEAR_D = .0285, .285, .218


def yearbook(year):
    """One dated yearbook standing at the origin, its spine toward -Y."""
    i = year - YEARS[0]
    j = YEAR_CLOTH[(i * 5 + i // 6) % 6]
    B.book(YEAR_T - .0012, YEAR_H, YEAR_D, j, bound=True, imprint=False)
    plane((0, .004 - .006 - .0008, YEAR_H / 2), YEAR_T - .003, YEAR_H - .003, paper_print, sheet_uv(year_box(year)))
    if year in (2002, 2006):
        # The two you can take off the shelf have a front board to show.
        ink = F.pages if j in (0, 1, 5) else F.poly_navy
        with group((YEAR_T / 2 - .0002, .004 + YEAR_D / 2, 0), rot=(0, 0, pi / 2)):
            text(str(year), 0, 0, YEAR_H * .60, .062, ink, "Sans-Bold")
            text("Then & Now" if year == 2002 else "Keep the Light On", 0, 0, YEAR_H * .43, .019, ink, "Serif-Italic")
            box(0, 0, YEAR_H * .50, .12, .0006, .0018, ink, 0)
            text("YEARBOOK", 0, 0, YEAR_H * .12, .014, ink, "Sans-Bold")


def yearbook_row(side, k, w, h, d):
    """The top shelf toward the main floor: every year since 1999."""
    if side < 0 or k == 0:
        return False
    rnd = Random(26)
    x = -w / 2 + .012
    for year in YEARS:
        out = -.028 if year == 2006 else rnd.uniform(0, .006)
        name = f"yearbook-{year}" if year in (2002, 2006) else None
        with group((x + YEAR_T / 2, -d / 2 + .032 + out, 0)):
            if name:
                with item(name):
                    yearbook(year)
            else:
                yearbook(year)
        x += YEAR_T
    B.bookend(x + .061, .17)
    return True


def yearbooks():
    shelve("fic", .2, .8)
    S.low_shelf(1.2, stock=yearbook_row, once=[])
    with group((-.02, .13, 1.1), rot=(0, 0, pi)):
        topper("top-years", .26, .072)


def fiction(w=1.1, h=1.9, d=.32, shelves=5, first=True):
    """One of the two fiction bookcases, in order by author. The first
    holds The Lighthouse at Gull Point under H, on its middle shelf."""
    rng = Random(61 if first else 62)
    mark("furniture", w=w, d=d, h=h)
    z0 = S.carcass(w, h, d)
    inner = w - .038
    step = (h - .025 - z0) / shelves
    # Shares of the alphabet by shelf, from the top.
    edges = (0, .15, .29, .45, .52, .58) if first else (.58, .67, .75, .83, .92, 1)
    titles = []
    for k in range(shelves):
        z = z0 + k * step
        if k:
            S.shelf(inner, d - .02, z)
        row = shelves - 1 - k
        a, b = edges[row], edges[row + 1]
        with group((0, 0, z)):
            if first and row == 2:
                left, gap = .50, .042
                mid = -(inner - .02) / 2 + left
                shelve("fic", a, .374, 18)
                with group((mid - left / 2, -d / 2 + .03, 0)):
                    B.books(left, .245, d * .78, rng, lean=False, once=titles)
                with item("novel-lighthouse"), group((mid + gap / 2, -d / 2 + .024, 0)):
                    lighthouse_novel()
                shelve("fic", .374, b, 18)
                right = inner - .02 - left - gap
                with group((mid + gap + right / 2, -d / 2 + .03, 0)):
                    B.books(right, .245, d * .78, rng, lean=False, once=titles)
                S.shelf_label(inner - .02)
            else:
                shelve("fic", a, b, 34)
                S.fill(inner - .02, step - .02, d, rng, False, labels=True, once=titles)


def lighthouse_novel(t=.034, bh=.240, d=.168):
    """The Lighthouse at Gull Point, FIC HOL: the picture on the puzzle."""
    B.book(t, bh, d, 1, bound=True, imprint=False)
    front = .004 - .006 - .0008
    text("THE LIGHTHOUSE AT GULL POINT", 0, front, bh * .60, .0102, F.pages, "Serif-Bold", rot=(pi / 2, pi / 2, 0), spacing=1.0)
    for z in (.052, .235):
        box(0, front + .0004, z, t - .003, .0006, .0016, F.fringe_gold, 0)
    plane((0, front - .0003, .028), .024, .030, *call_print("fic", 18))
    # Its cover, on the board that faces right.
    mat, uv = atlas, cover_uv("lighthouse")
    with group((t / 2 + .0004, .004 + d / 2, bh / 2), rot=(0, 0, pi / 2)):
        plane((0, 0, 0), d - .004, bh - .004, mat, uv)


# --- The game shelf ---------------------------------------------------------

GAME_HUES = ("c43b2b", "2f63b8", "e8b628", "2a8a4a", "7c3e9a", "e07a2a", "d9d4c8", "1d1d1d")
BOX_W, BOX_D, BOX_H = .39, .255, .052


def game_box(title, z, dx=0.0, turn=0.0):
    i = [name for name, _ in GAMES].index(title)
    hue = S._games[GAMES[i][1]]
    with group((dx, -.03, z + .023), rot=(0, 0, turn)):
        box(0, 0, 0, BOX_W, BOX_D, .0455, hue, .002)
        # The lid's edge, a shade proud of the tray under it.
        box(0, 0, .0075, BOX_W + .002, BOX_D + .002, .0305, hue, .002)
        plane((0, -BOX_D / 2 - .0016, 0), BOX_W, .0445, atlas, paper_uv("game", i))


def wordsmith():
    """WORDSMITH, left out on top: its tray with racks, tiles and a bag, and
    a lid with one corner stove in."""
    i = [name for name, _ in GAMES].index("WORDSMITH")
    hue = S._games[GAMES[i][1]]
    w, d, h = BOX_W - .006, BOX_D - .006, BOX_H - .006
    with item("wordsmith"):
        box(0, 0, .0012, w, d, .0024, F.cardboard, 0)
        # Whatever hit the lid split the tray's corner as well: its two walls
        # stop short of it there, over a low torn edge.
        gone = .062
        box(-(w / 2 - .001), 0, h / 2, .002, d, h, F.cardboard, 0)
        box(0, d / 2 - .001, h / 2, w, .002, h, F.cardboard, 0)
        box(w / 2 - .001, gone / 2, h / 2, .002, d - gone, h, F.cardboard, 0)
        box(-gone / 2, -(d / 2 - .001), h / 2, w - gone, .002, h, F.cardboard, 0)
        box(w / 2 - .001, -(d - gone) / 2, .006, .002, gone, .012, F.cardboard, 0)
        box((w - gone) / 2, -(d / 2 - .001), .006, gone, .002, .012, F.cardboard, 0)
        # The folded board along the back.
        box(-.062, .058, .0085, .235, .118, .012, F.flag_blue, .001)
        box(-.062, .058, .0149, .215, .098, .0006, F.pages, 0)
        for k in range(4):
            with group((-.075 + (k % 2) * .016, -.035 - .019 * k, .003), rot=(0, 0, (.02, -.05, .03, -.02)[k])):
                box(0, 0, .004, .19, .015, .008, F.honey, .001)
                box(0, .0045, .0115, .19, .005, .009, F.honey, .001)
        # The letter bag, slumped, and tiles that never made it back in.
        with group((.117, .045, .0025), rot=(0, 0, .5)):
            loft([rrect(.10 * a, .125 * b, .03, 5, z, cx, 0) for a, b, z, cx in
                  ((.8, .8, 0, 0), (1, 1, .012, 0), (.96, .94, .024, .002), (.7, .62, .034, .008), (.28, .22, .038, .012))], F.flag_red, name="Letter bag")
            tube([(.02, -.02, .036), (.034, -.048, .02), (.008, -.068, .012), (-.018, -.074, .006)], .0013, F.pages, bezier=True)
        rnd = Random(12)
        for k, c in enumerate("QUIXOTIC"):
            with group((.045 + .023 * (k % 5) + rnd.uniform(-.003, .003), -.055 - .028 * (k // 5) + rnd.uniform(-.004, .004), .0028), rot=(0, 0, rnd.uniform(-.6, .6))):
                box(0, 0, .0022, .019, .019, .0044, F.pages, .0008)
                text(c, 0, 0, .0047, .0125, F.black_plastic, "Serif-Bold", rot=FLAT)
    with item("wordsmith-lid"):
        # The top as a skin of quads, one front corner pushed down and in.
        W, D, H, n, m = BOX_W, BOX_D, BOX_H, 16, 11

        def skin(x, y):
            r = ((x - W / 2 + .008) ** 2 + (y + D / 2 - .010) ** 2) ** .5
            dent = max(0.0, 1 - r / .085) ** 1.6
            return (x - .012 * dent, y + .010 * dent, H - .017 * dent + .0014 * sin(r * 160) * dent)

        def patch(points, uvs, mat, name):
            rows, cols = len(points), len(points[0])
            verts = [p for row in points for p in row]
            faces = [(r * cols + c, r * cols + c + 1, (r + 1) * cols + c + 1, (r + 1) * cols + c) for r in range(rows - 1) for c in range(cols - 1)]
            mesh(name, verts, faces, mat, True, [q for row in uvs for q in row] if uvs else None)

        xs = [-W / 2 + W * c / n for c in range(n + 1)]
        ys = [-D / 2 + D * r / m for r in range(m + 1)]
        u0, v0, u1, v1 = sheet_uv("wordsmith", 3)
        patch([[skin(x, y) for x in xs] for y in ys],
              [[(u0 + (u1 - u0) * c / n, v0 + (v1 - v0) * r / m) for c in range(n + 1)] for r in range(m + 1)], paper_print, "Lid top")
        # Its underside, plain grey board.
        patch([[(p[0], p[1], p[2] - .0022) for p in (skin(x, y) for x in reversed(xs))] for y in ys], None, F.cardboard, "Lid inside")
        g0, h0, g1, h1 = paper_uv("game", i)
        front = [[skin(x, -D / 2) for x in xs], ]
        foot = [[(x, -D / 2, .004) for x in xs]]
        patch(foot + front, [[(g0 + (g1 - g0) * c / n, h0) for c in range(n + 1)], [(g0 + (g1 - g0) * c / n, h1) for c in range(n + 1)]], atlas, "Lid front")
        patch([[(x, D / 2, .004) for x in reversed(xs)], [skin(x, D / 2) for x in reversed(xs)]], None, hue, "Lid back")
        patch([[(W / 2, y, .004) for y in ys], [skin(W / 2, y) for y in ys]], None, hue, "Lid side")
        patch([[(-W / 2, y, .004) for y in reversed(ys)], [skin(-W / 2, y) for y in reversed(ys)]], None, hue, "Lid side")
        # Inside faces of the rim, seen when it is lifted.
        # They stop before the crushed corner, which has pulled away.
        gone = .092
        box(0, D / 2 - .0016, .024, W - .004, .0016, .036, F.cardboard, 0)
        box(-(W / 2 - .0016), 0, .024, .0016, D - .004, .036, F.cardboard, 0)
        box(-gone / 2, -(D / 2 - .0016), .024, W - .004 - gone, .0016, .036, F.cardboard, 0)
        box(W / 2 - .0016, gone / 2, .024, .0016, D - .004 - gone, .036, F.cardboard, 0)


def game_shelf(w=1.0, d=.36, h=.92):
    """The case by the office fronts: ten boxed games, no title twice, some
    jigsaws and a bin of cards."""
    if not S._games:
        S._games.extend(material("Game box " + c, c, .4) for c in GAME_HUES)
    mark("furniture", w=w, d=d, h=h)
    z0 = S.carcass(w, h, d)
    shelves = (z0, z0 + .29, z0 + .58)
    for z in shelves[1:]:
        S.shelf(w - .04, d - .02, z)
    rnd = Random(5)
    piles = ((0, -.232, ("CHESS", "SKYLINE", "TRADE WINDS")), (1, -.232, ("MARKET DAY", "LAST TRAIN", "MANOR HOUSE")),
             (1, .232, ("ORBIT", "FOSSIL HUNT", "QUICK THINK")), (2, -.232, ("1000 PIECES",)))
    for row, x, titles in piles:
        for k, title in enumerate(titles):
            game_box(title, shelves[row] + .0475 * k, x + rnd.uniform(-.010, .010), rnd.uniform(-.03, .03))
    # Three of the library's own jigsaws, their long sides out.
    for k, key in enumerate(("winter", "field")):
        with group((.232 + rnd.uniform(-.008, .008), .0, shelves[0] + .0515 * k), rot=(0, 0, pi / 2 + rnd.uniform(-.02, .02))):
            jigsaw_box(key, w=.30, d=.42, turn=.01)
    # The big one lives on its own shelf, with a small one on top of it.
    with group((-.232, -.02, shelves[2] + .0475), rot=(0, 0, pi / 2)):
        jigsaw_box("moons", w=.235, d=.34, turn=.015)
    # A tray of card decks and dice pots.
    with group((.235, -.02, shelves[2])):
        box(0, 0, .004, .34, .235, .008, F.poly_navy, .003)
        for s in (-1, 1):
            box(0, s * .1165, .042, .34, .006, .078, F.poly_navy, .002)
            box(s * .169, 0, .042, .006, .23, .078, F.poly_navy, .002)
        for k in range(7):
            with group((-.128 + .0265 * k, -.048, .008), rot=(0, (.03, 0, .05, .02, -.02, .04, .10)[k], 0)):
                box(0, 0, .0455, .0215, .064, .091, S._games[(0, 6, 1, 3, 7, 2, 0)[k]], .0015)
                box(0, -.0323, .055, .0125, .0008, .044, F.pages, 0)
        for x, y in ((.095, -.05), (.125, .035), (-.06, .055)):
            lathe(x, y, .008, [(0, 0), (.026, 0), (.031, .066), (.0325, .068), (.0325, .073), (.029, .073), (.025, .004), (0, .004)], F.black_plastic, 32)
    with group((-.245, -.012, h + .0002), rot=(0, 0, .045)):
        wordsmith()
    with group((.27, -.015, h), rot=(0, 0, -.12)):
        workspace.clipboard("GAMES OUT", 9, filled=3, seed=9)


# --- The puzzle table -------------------------------------------------------


def puzzle_box(crop, w=.32, d=.44, h=.05):
    """The lighthouse's box: a cardboard bottom with a bag in it, and the
    lid on top, its picture up, marked on tape by the aides who owned it.
    Inside the lid is a loose paper liner somebody wrote on."""
    from props.decor import jigsaw_print

    # A touch askew, as far as the bottom's walls let it turn.
    turn = .012
    with item("puzzle-table"):
        box(0, 0, .0012, w - .012, d - .012, .0024, F.cardboard, 0)
        for s in (-1, 1):
            box(s * (w / 2 - .007), 0, h / 2 - .003, .002, d - .012, h - .008, jigsaw_print, 0)
            box(0, s * (d / 2 - .007), h / 2 - .003, w - .012, .002, h - .008, jigsaw_print, 0)
        # The bag the pieces came in.
        rnd = Random(9)
        grid = [[(-.10 + .2 * c / 8, -.13 + .24 * r / 8, .006 + .010 * abs(sin(c * 1.3 + r * .7)) + rnd.uniform(0, .004)) for c in range(9)] for r in range(9)]
        sheet(grid, .0005, F.bin_liner, name="Bag")
    with group((.0008, -.0008, 0), rot=(0, 0, turn)):
        with item("jigsaw-lid"):
            box(0, 0, h - .001, w, d, .002, jigsaw_print, .0008)
            for s in (-1, 1):
                box(s * (w / 2 - .001), 0, h - .017, .002, d, .034, jigsaw_print, 0)
                box(0, s * (d / 2 - .001), h - .017, w, .002, .034, jigsaw_print, 0)
            m, (a, b, c, dd) = art.get("lighthouse")
            u0, v0, u1, v1 = crop
            plane((0, 0, h + .0004), w - .012, d - .012, m, (a + (c - a) * u0, dd - (dd - b) * v1, a + (c - a) * u1, dd - (dd - b) * v0), FLAT)
            for s in (-1, 1):
                with group((s * (w / 2 + .0004), 0, h - .017), rot=(0, 0, s * pi / 2)):
                    text("500 PIECES", 0, 0, 0, .013, F.pages, "Sans-Bold")
            # Masking tape across a corner of the picture.
            with group((-.055, -.178, h + .0010), rot=(0, 0, .035)):
                box(0, 0, 0, .152, .0245, .0006, F.pages, 0)
                plane((0, 0, .0006), .151, .0240, paper_print, sheet_uv("tape"), FLAT)
        with item("jigsaw-liner"):
            # Facing down inside the lid.
            with group((0, 0, h - .0034), rot=(pi, 0, 0)):
                box(0, 0, 0, w - .012, d - .012, .0006, F.pages, 0)
                plane((.03, -.10, .0008), .135, .045, paper_print, sheet_uv("pencil"), FLAT)


def puzzle_sign():
    """A folded card by the jigsaw."""
    for s in (-1, 1):
        with group((0, s * .026, 0), rot=(s * .26, 0, 0)):
            box(0, 0, .050, .150, .0012, .100, F.copy_paper, 0)
    with group((0, -.026, 0), rot=(-.26, 0, 0)):
        plane((0, -.0012, .050), .147, .097, paper_print, sheet_uv("tent"))
