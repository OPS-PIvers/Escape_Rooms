"""Bookcases and library shelving, filled from props.books.

Each builds at the origin on z = 0, its front toward -Y (double-sided
pieces show both faces). Joinery follows The Last Lesson's swinging
bookcase and Night Shift's bookcases: real side panels with edge banding,
a recessed toe kick, a back panel let in behind the shelves, shelves with
a front lip, a top that overhangs. `wood` is any finish name in
props.finishes (maple for a modern school, honey for older oak).

Every case calls mark("furniture") with its footprint so layout_check.py
counts it in the walkway map."""

from math import pi, tau
from random import Random

from forms import loft, rrect
from studio import box, brass, cyl, group, item, lathe, linen, mark, material, mesh, paper, plane, ring, text, up_close

from props import art
from props import finishes as F
from props.books import JACKETS, bookend, books, flat, jackets, shelf_label

_rng = Random(31)
_games = []


def handwheel():
    """A geared three-arm crank for compact shelving. The axle is local -Y."""
    mark("furniture", w=.54, d=.134, h=.54)
    face = (pi/2, 0, 0)
    # Turned hub, release button and bearing. The handles have separate
    # axles so a hand can keep its grip through a full turn.
    lathe(0,0,0,[(0,0),(.068,0),(.068,.012),(.06,.017),(.041,.025),
                  (.041,.034),(.054,.04),(.054,.064),(.046,.072),(0,.072)],
          F.black_plastic, n=32, rot=face)
    ring(0,-.072,0,.030,.002,F.keycap_light,rot=face,n=30)
    cyl(0,-.074,0,.020,.008,F.grey_plastic,rot=face,n=24)
    cyl(0,-.079,0,.008,.003,F.red,rot=face,n=16)
    for i in range(3):
        with group(rot=(0,tau*i/3,0)):
            shapes = [(.022,.074,.034),(.061,.061,.035),(.206,.034,.027),
                      (.239,.042,.031),(.249,.039,.029),(.26,.027,.022),(.264,.012,.016)]
            loft([rrect(w,d,.011,5,h,cy=-.048) for h,w,d in shapes],
                 F.black_plastic, name="Tapered wheel arm")
            cyl(0,-.068,.243,.012,.019,F.chrome,rot=face,n=18)
            lathe(0,-.074,.243,[(.013,0),(.019,.003),(.021,.014),(.022,.039),
                                 (.024,.046),(.022,.055),(.015,.058),(0,.058)],
                  F.grey_plastic,n=20,rot=face)
            ring(0,-.126,.243,.022,.0018,F.rubber,rot=face,n=18)
            cyl(0,-.132,.243,.009,.002,F.black_plastic,rot=face,n=16)


def index_frame(w=.214, h=.136):
    """Painted steel library label holder with a slot along its upper edge."""
    mark("furniture", w=w+.024,d=.014,h=h+.02)
    box(0,-.001,0,w+.024,.005,h+.02,F.grey_plastic,.002)
    for s in (-1,1):
        box(s*(w/2+.004),-.007,0,.014,.012,h+.019,F.black_plastic,.002)
        cyl(s*(w/2+.004),-.013,h*.35,.0028,.001,F.silver,rot=(pi/2,0,0),n=10)
    box(0,-.007,-h/2-.003,w+.017,.012,.012,F.black_plastic,.002)


def _wood(wood):
    return F.get(wood) if isinstance(wood, str) else wood


def carcass(w, h, d, wood="maple", back=True, kick=0.075, top=0.025, flush=False):
    """Two sides, a top that overhangs a little, a back let in, a toe kick
    set back under the bottom shelf. A built-in or swinging case has a
    flush top and a matching wooden plinth. Returns the bottom shelf's top z."""
    m = _wood(wood)
    t = 0.019
    side = h if flush else h - top
    for s in (-1, 1):
        box(s * (w / 2 - t / 2), 0, side / 2, t, d, side, m, 0.002)
        # Edge banding on the front edge, a shade paler.
        box(s * (w / 2 - t / 2), -d / 2 - 0.0006, (h - top) / 2, t - 0.002, 0.0012, h - top - 0.004, F.edge_band if not flush and isinstance(wood, str) and wood != "maple" else m, 0)
    if flush:
        box(0, 0, h - top / 2, w - 2 * t, d, top, m, 0.004)
    else:
        box(0, -0.004, h - top / 2, w + 0.02, d + 0.016, top, m, 0.004)
    if back:
        box(0, d / 2 - 0.008, (h - top) / 2, w - 2 * t + 0.01, 0.006, h - top, m, 0)
    box(0, -d / 2 + 0.035, kick / 2, w - 2 * t, 0.019, kick, m if flush else F.black_plastic, 0.002)
    box(0, 0.01, kick + 0.0095, w - 2 * t, d - 0.02, 0.019, m, 0.002)
    return kick + 0.019


def shelf(w, d, z, wood="maple"):
    """An adjustable shelf with a thicker front lip, top at z. The board
    runs on over the lip: a top of its own, a finger wide, bakes as a dark
    broken line along the front."""
    m = _wood(wood)
    box(0, 0, z - 0.0095, w, d - 0.002, 0.019, m, 0.002)
    box(0, -d / 2 + 0.009, z - 0.0245, w, 0.0156, 0.015, m, 0.002)


def fill(w, h, d, rng, bound, labels=True, once=False):
    """Books for one shelf bay w wide with h clear above the shelf,
    spines a little back from the front edge."""
    tall = min(h - 0.03, rng.uniform(0.21, 0.27))
    left = rng.random() < 0.2
    with group((0, -d / 2 + 0.03, 0)):
        if left:
            # A gap at one end held by a bookend.
            gap = rng.uniform(0.08, 0.2)
            with group((gap / 2, 0, 0)):
                books(w - gap, tall, d * 0.78, rng, bound, stack=0.15, lean=False, once=once)
            bookend(-w / 2 + gap - 0.002, min(0.16, tall * 0.7))
        else:
            books(w, tall, d * 0.78, rng, bound, stack=0.15, once=once)
    if labels:
        shelf_label(w, -0.0)


def bookcase(w=0.9, h=1.9, d=0.32, shelves=5, wood="maple", rng=None, bound=False, once=False):
    """Single-faced bookcase full of books, front to -Y. `once` keeps two
    copies of a title apart (books.books)."""
    rng = rng or _rng
    mark("furniture", w=w, d=d, h=h)
    z0 = carcass(w, h, d, wood)
    inner = w - 0.038
    step = (h - 0.025 - z0) / shelves
    for k in range(shelves):
        z = z0 + k * step
        if k:
            shelf(inner, d - 0.02, z, wood)
        with group((0, 0, z)):
            fill(inner - 0.02, step - 0.02, d, rng, bound, labels=k == 0, once=once)


def low_shelf(w=1.2, h=1.1, d=0.6, rng=None, wood="maple", bound=False, shelves=2, stock=None, once=False):
    """Double-faced low library shelving: solid end panels with a rounded
    top edge, a canopy top, books on both faces. `stock(side, k, w, h, d)`
    may fill a shelf itself (side -1 the -Y face, k from the bottom; the
    origin in the middle of that shelf, w x d, its open side toward -Y)
    and return True; otherwise it gets books as usual (once: see
    books.books)."""
    rng = rng or _rng
    m = _wood(wood)
    mark("furniture", w=w, d=d, h=h)
    t = 0.032
    for s in (-1, 1):
        box(s * (w / 2 - t / 2), 0, (h - 0.03) / 2, t, d, h - 0.03, m, 0.006)
    box(0, 0, h - 0.015, w + 0.016, d + 0.016, 0.03, m, 0.008)
    box(0, 0, (h - 0.03) / 2, w - 2 * t, 0.012, h - 0.05, m, 0)
    inner = w - 2 * t
    for side in (-1, 1):
        with group((0, side * d / 4, 0), rot=(0, 0, 0 if side < 0 else pi)):
            box(0, -d / 4 + 0.03, 0.04, inner, 0.019, 0.08, F.black_plastic, 0.002)
            z0 = 0.099
            box(0, 0, z0 - 0.0095, inner, d / 2 - 0.012, 0.019, m, 0.002)
            step = (h - 0.03 - z0) / shelves
            for k in range(shelves):
                z = z0 + k * step
                if k:
                    shelf(inner, d / 2 - 0.006, z, wood)
                with group((0, 0, z)):
                    if not (stock and stock(side, k, inner - 0.02, step - 0.03, d / 2)):
                        fill(inner - 0.02, step - 0.03, d / 2, rng, bound, once=once)


def easel(bw, back=0.0):
    """A small folded book easel for a cover `bw` wide."""
    box(0,.046+back/2,.002,bw*.74,.108+back,.004,F.grey_plastic,.001)
    box(0,.062+back,.09,bw*.6,.006,.18,F.grey_plastic,.001,rot=(-.21,0,0))
    box(0,-.009,.009,bw*.72,.005,.018,F.grey_plastic,.001)


def picture_ledge(w=2.0, d=.115, wood="maple"):
    """A shallow wall ledge for books shown face out: a back plate screwed to
    the wall (at y = 0), a shelf whose top is at z = 0, and a low lip in
    front to keep them in."""
    m = _wood(wood)
    box(0, -.008, .035, w, .016, .106, m, .003)
    box(0, -.016 - (d - .016) / 2, -.009, w, d - .016, .018, m, .002)
    box(0, -d - .006, .003, w, .012, .042, m, .003)
    for k in range(max(2, round(w / .6))):
        x = w * ((k + .5) / max(2, round(w / .6)) - .5)
        cyl(x, -.0165, .074, .0042, .002, F.silver, n=16, rot=(pi / 2, 0, 0))


def faced_book(key, size=1.0, boards=None, back=False):
    """A book standing face out, cover toward -Y: separate boards, spine,
    inset page block and the registered picture 'cover.<key>', bound in
    boards[key] (books.JACKETS). back adds the library's barcode label
    behind, for one that is seen from there too."""
    bw, bh = .204*size, .278*size
    cloth = F.poly_navy
    if boards and key in boards:
        cloth = jackets()[JACKETS.index(boards[key])]
    # The page block: top, foot and fore edge, the three sides that show.
    # Its texture coordinates give the depth between the boards in metres
    # and .25, which tells a room's shader that these leaves stand up.
    r, lo, hi = bw/2-.004, .004, bh-.004
    ring = [(-r,lo), (r,lo), (r,hi), (-r,hi)]
    mesh("Pages", [(x,y,z) for y in (.003,.029) for x,z in ring], [(0,4,5,1),(1,5,6,2),(2,6,7,3)], F.pages,
         uv=[(y,.25) for y in (.003,.029) for _ in ring])
    for side in (.001, .03):
        box(0,side,bh/2,bw,.004,bh,cloth,.001)
    box(-bw/2+.001,.016,bh/2,.004,.031,bh,cloth,.001)
    pic = art.get("cover." + key)
    if pic:
        plane((0,-.0015,bh/2),bw-.003,bh-.004,pic[0],pic[1])
    if back:
        with group((0,.0322,bh-.034), rot=(0,0,pi)):
            box(0,0,0,.062,.0006,.030,F.label_white,0)
            bars = [(-.024,.0012),(-.021,.0024),(-.0165,.0012),(-.013,.003),(-.008,.0012),(-.005,.0018),(-.001,.003),
                    (.004,.0012),(.0075,.0024),(.012,.0012),(.0145,.003),(.0195,.0018),(.0235,.0012)]
            mesh("Barcode", [(x+s*t/2,-.0005,z) for x,t in bars for s,z in ((-1,-.006),(1,-.006),(1,.010),(-1,.010))],
                 [tuple(range(4*k,4*k+4)) for k in range(len(bars))], F.black_plastic)


def cover_stand(key, size=1.0, copies=1, boards=None, back=False):
    """A book face out on its display easel, cover toward -Y. A second copy
    waits behind the first, not quite square to it."""
    easel(.204*size, .034*(copies-1))
    for c in range(copies):
        with group((.011*c,.034*c,.005+.0035*c),rot=(-.21,0,0)):
            faced_book(key, size, boards, back and c == copies-1)


def face_out_shelf(w=1.6, h=1.05, d=0.36, keys=("lighthouse", "winter", "moons", "field", "signal"), wood="maple", rng=None, card=True,
                   rows=None, boards=None):
    """A low display case, its books facing -Y: covers to the room on small
    easels (registered pictures 'cover.<key>') beside short runs of spines,
    on grey-lined shelves over a wooden base. Each title in `keys` is on
    show once and the first stands on the top. `rows` says how many covers
    each compartment holds, bottom and top shelf by column (up to three);
    without it one each until the titles run out. `boards` names a title's
    binding colour (books.JACKETS). `card` stands a tent card on the top
    of a long case."""
    rng = rng or Random(int(w * 100) + len(keys))
    m = _wood(wood)
    mark("furniture", w=w, d=d, h=h)
    mark("display", w=w, d=d)
    base = carcass(w, h, d, wood)
    # The base runs flush with the sides, in the case's own wood.
    box(0, -d/2+.0165, (base-.021)/2, w-.038, .025, base-.021, m, .002)
    middle = (base + h) / 2
    shelf(w-.038, d-.016, middle, wood)
    # Grey laminate on the shelves, turned down over the front edge.
    for z in (base, middle):
        box(0, .001, z+.0012, w-.04, d-.018, .0024, F.frame_grey, 0)
        # Its back edge lies under the top sheet: a gap between the two is
        # a dark dashed line from across the room.
        box(0, -d/2+.0085, z-.0085, w-.04, .006, .0215, F.frame_grey, .001)
    cols = max(2, round(w/.69))
    pitch = (w-.038)/cols
    for k in range(1,cols):
        x = -(w-.038)/2 + k*pitch
        # Bays bolted side to side, one stile over the pair of panels: the
        # joint between two narrow edges broke up into dashes at a distance.
        box(x,-.001,(h-.025)/2,.0384,d-.006,h-.026,m,0)
        box(x,-d/2+.0011,(h-.025)/2,.0388,.0022,h-.026,m,.0006)
    # Each title is on show once: a library doesn't face out three copies
    # of one book. The rest of each compartment holds books, spines out.
    top, *titles = keys
    if rows is None:
        slots = [(k, row) for k in range(cols) for row in range(2) if k != 1 or row]
        rng.shuffle(slots)
        rows = [[int((k, row) in slots[:len(titles)]) for k in range(cols)] for row in range(2)]
    start = rng.randrange(2)

    def display(x, y, z, key, size=1.0, copies=1, turn=0.0, back=False):
        with group((x,y,z), rot=(0,0,turn)):
            cover_stand(key, size, copies, boards, back)

    queue = list(titles)
    for k in range(cols):
        x = (k-(cols-1)/2)*pitch
        for row,z in enumerate((base,middle)):
            z += .0024
            count = min(rows[row][k], len(queue))
            direction = 1 if (k+row+start)%2 else -1
            wide = pitch - .06
            step = .196 if count > 1 else .2
            gap = step*count + .05 if count else .07
            # Beside two covers there is a short run of spines, or an easel
            # whose book has been borrowed.
            lent = count == 2 and rng.random() < .4
            if lent:
                with group((x-direction*step, -d/2+.05, z), rot=(0,0,rng.uniform(-.12,.12))):
                    easel(.1)
            elif count < 3:
                with group((x-direction*gap/2, -d/2+.048, z)):
                    books(wide-gap, rng.uniform(.238,.285), .208, rng, lean=False)
            for i in range(count):
                at = (i-1)*step if count == 3 else direction*(step*i if lent else wide/2-step*(i+.5)-.004)
                display(x+at+rng.uniform(-.004,.004), -d/2+.036+rng.uniform(0,.014), z, queue.pop(0),
                        rng.uniform(.76,.89), 1+(rng.random()<.4), rng.uniform(-.11,.11))
    if w>1.45 and card:
        with group((0,-.106,h)):
            flat(-w/2+.25, 3, .203, rng)
        display(w/2-.26, -.046,h, top,1.04, back=True)
        # A stiff folded tent card above the book the staff picked.
        with group((.10,-.025,h)):
            with group(rot=(-.12,0,0)):
                box(0,0,.082,.225,.002,.164,F.copy_paper,0)
                box(0,-.0015,.143,.196,.0004,.018,F.flag_red,0)
                for label,z,sz in (("JUDGE",.113,.037), ("THESE BY",.082,.037), ("THEIR",.051,.037), ("COVERS",.020,.037)):
                    text(label,0,-.0018,z,sz,F.poly_navy,"Sans-Bold")
            box(0,.04,.082,.225,.002,.164,F.pages,0,rot=(.12,0,0))
    else:
        display(.18,-.05,h,top, back=True)


def game_shelf(w=1.0, d=0.36, h=0.92, wood="maple", rng=None):
    """Low case of board games and jigsaw boxes."""
    rng = rng or _rng
    mark("furniture", w=w, d=d, h=h)
    z0 = carcass(w, h, d, wood)
    if not _games:
        _games.extend(material("Game box " + c, c, 0.4) for c in ("c43b2b", "2f63b8", "e8b628", "2a8a4a", "7c3e9a", "e07a2a", "d9d4c8", "1d1d1d"))
    # Printed boxes when the room has them: "game.<n>.<colour>".
    prints = sorted(art.keys("game."), key=lambda k: int(k.split(".")[1]))
    deck = []
    for k, z in enumerate((z0, z0 + 0.29, z0 + 0.58)):
        if k:
            shelf(w - 0.04, d - 0.02, z, wood)
        if prints:
            for side in (-1, 1):
                stack = z
                for _ in range(rng.randint(3, 4 if k == 2 else 5)):
                    if not deck:
                        # Every title once before any comes round again.
                        deck = rng.sample(prints, len(prints))
                    key = deck.pop()
                    bw, hh = rng.uniform(0.375, 0.41), rng.uniform(0.042, 0.049)
                    with group((side * 0.232 + rng.uniform(-0.012, 0.012), -0.03 + rng.uniform(-0.004, 0.004), stack + hh / 2 + 0.001),
                               rot=(0, 0, rng.uniform(-0.03, 0.03))):
                        box(0, 0, 0, bw, 0.255, hh, _games[int(key.split(".")[2])], 0.002)
                        plane((0, -0.1283, 0), bw, hh, *art.get(key))
                    stack += hh + 0.001
            continue
        x = -w / 2 + 0.05
        while x < w / 2 - 0.3:
            bw = rng.uniform(0.25, 0.31)
            stack = z
            for _ in range(rng.randint(2, 5)):
                hh = rng.uniform(0.04, 0.07)
                box(x + bw / 2 + rng.uniform(-0.01, 0.01), -0.02, stack + hh / 2 + 0.001, bw, 0.24, hh, rng.choice(_games), 0.003)
                stack += hh
                if stack > z + 0.22:
                    break
            x += bw + 0.03


def ream_shelf(w=0.9, h=1.1, d=0.42, wood="maple"):
    """A low shelf stacked with reams of copy paper in their wrappers, a
    box of toner on the top."""
    rng = Random(53)
    mark("furniture", w=w, d=d, h=h)
    z0 = carcass(w, h, d, wood)
    printed = art.get("ream")
    if wood == "honey":
        # The uprights' front edges in the case's own wood, over the grey.
        for s in (-1, 1):
            box(s * (w / 2 - 0.0095), -d / 2 - 0.0018, (h - 0.025) / 2, 0.0175, 0.0012, h - 0.03, F.honey, 0)
    for k, z in enumerate((z0, z0 + 0.33, z0 + 0.66)):
        if k:
            shelf(w - 0.04, d - 0.02, z, wood)
        for i in range(3):
            n = rng.randint(3, 6) if k < 2 else rng.randint(1, 4)
            for j in range(n):
                x = -w / 2 + 0.16 + i * 0.29 + rng.uniform(-0.01, 0.01)
                zz = z + 0.055 * j
                if zz > z + 0.27:
                    break
                turn = rng.uniform(-0.03, 0.03)
                box(x, 0.0, zz + 0.0275, 0.27, 0.215, 0.054, F.ream_wrap, 0.004, rot=(0, 0, turn))
                if printed:
                    # The wrapper's long side, from the room's own picture.
                    with group((x, 0, zz + 0.0275), rot=(0, 0, turn)):
                        plane((0, -0.1086, 0), 0.267, 0.0525, *printed)
                    continue
                # The wrapper's printed end: a pale label, its weight and size.
                with group((x, -0.1085, zz + 0.0275)):
                    box(-0.055, 0, 0, 0.13, 0.0012, 0.04, F.ream_band, 0)
                    text("COPY PAPER", -0.055, -0.001, 0.005, 0.0145, F.black_plastic, "Sans-Bold")
                    box(-0.055, -0.0008, -0.0095, 0.105, 0.0006, 0.0025, F.panel_grey, 0)
                    box(0.06, -0.0002, 0.004, 0.055, 0.0008, 0.018, F.panel_grey, 0)
    # The box stops short of its lid: two tops in one plane fight.
    box(0.1, 0.0, h + 0.065, 0.5, 0.3, 0.13, F.cardboard, 0.004)
    text("TONER", 0.02, -0.1512, h + 0.035, 0.026, F.black_plastic, "Sans-Bold")
    # Its telescoping lid's lip and the hand holes in each end.
    box(0.1, 0.0, h + 0.112, 0.506, 0.306, 0.056, F.cardboard, 0.003)
    # The lid's flaps meet along its middle under a strip of packing tape,
    # and its ends are folded in at the corners.
    top = h + 0.140
    box(0.1, 0.0, top + 0.0002, 0.500, 0.0012, 0.0006, F.black_plastic, 0)
    box(0.1, 0.004, top + 0.0007, 0.508, 0.048, 0.0005, F.packing_tape, 0)
    for sx in (-1, 1):
        box(0.1 + sx * 0.2536, 0.004, top - 0.022, 0.0005, 0.048, 0.044, F.packing_tape, 0)
        for y in (-0.121, 0.121):
            box(0.1 + sx * 0.2533, y, h + 0.112, 0.0008, 0.0014, 0.052, F.black_plastic, 0)
        box(0.1 + sx * 0.2515, 0.0, h + 0.09 - 0.022, 0.002, 0.09, 0.024, F.black_plastic, 0.004)
    # A shipping label, and which way up.
    with group((0.262, -0.0975, top + 0.0006), rot=(0, 0, 0.03)):
        box(0, 0, 0, 0.115, 0.074, 0.0005, F.copy_paper, 0)
        for k, long in enumerate((0.062, 0.084, 0.05, 0.072)):
            box(-0.047 + long / 2, 0.026 - k * 0.0105, 0.0004, long, 0.0032, 0.0003, F.grey_plastic, 0)
        for k in range(16):
            box(-0.045 + k * 0.0056, -0.025, 0.0004, 0.0012 + 0.0016 * ((k * 7) % 3 == 0), 0.014, 0.0003, F.black_plastic, 0)


def card_catalogue(labels, wood, ink, rows=4, prefix="drawer-"):
    """Oak catalogue on turned legs. Labels run down each column.
    Each tray slides independently toward -Y, with a stop at 260 mm."""
    if not labels or len(labels) % rows:
        raise ValueError("The catalogue needs a label for every drawer")
    cols = len(labels) // rows
    w, d, h, z0 = cols * 0.25 + 0.03, 0.38, rows * 0.15 + 0.02, 0.62
    m = _wood(wood)
    mark("furniture", w=w, d=d, h=z0 + h + 0.04)
    # The web frames carry the runners between the trays.
    box(0, d / 2 - 0.01, z0 + h / 2, w, 0.02, h, m, 0.003)
    for s in (-1, 1):
        box(s * (w / 2 - 0.01), -0.01, z0 + h / 2, 0.02, d - 0.02, h, m, 0.003)
        for t in (-1, 1):
            lathe(s * (w / 2 - 0.05), t * (d / 2 - 0.05), 0,
                  [(0, 0), (0.025, 0), (0.03, 0.1), (0.022, 0.4), (0.03, 0.55), (0.035, z0), (0, z0)], m, 16)
    for col in range(1, cols):
        box((col - cols / 2) * 0.25, -0.01, z0 + h / 2, 0.01, d - 0.02, h, m, 0.002)
    for row in range(rows + 1):
        box(0, -0.01, z0 + 0.005 + 0.15 * row, w - 0.04, d - 0.02, 0.01, m, 0.002)
    box(0, 0, z0 + h + 0.02, w + 0.04, d + 0.04, 0.04, m, 0.01)
    box(0, 0, z0 - 0.02, w, d, 0.04, m, 0.006)
    for k, label in enumerate(labels):
        dx = (k // rows - (cols - 1) / 2) * 0.25
        dz = z0 + 0.08 + (rows - 1 - k % rows) * 0.15
        with item(f"{prefix}{k}"), group((dx, -d / 2, dz)):
            box(0, 0.148, -0.059, 0.23, 0.29, 0.012, m, 0.002)
            for s in (-1, 1):
                box(s * 0.11, 0.148, -0.013, 0.01, 0.29, 0.09, m, 0.002)
            box(0, 0.29, -0.01, 0.21, 0.01, 0.1, m, 0.002)
            # Ivory cards, with staggered buff index tabs above the pack.
            box(0, 0.143, -0.002, 0.196, 0.254, 0.102, paper, 0.001)
            for n in range(3):
                box(0.062 * (n - 1), 0.05 + n * 0.078, 0.055, 0.058, 0.003, 0.015, linen, 0.001)
            box(0, -0.004, 0, 0.235, 0.012, 0.135, m, 0.004)
            with up_close():
                box(0, -0.013, 0.03, 0.086, 0.006, 0.035, brass, 0.002)
                box(0, -0.017, 0.03, 0.072, 0.002, 0.026, linen, 0)
                text(label, 0, -0.0185, 0.03, 0.017, ink, "Serif-Bold")
                lathe(0, -0.01, -0.025, [(0, 0), (0.014, 0), (0.012, 0.005), (0.006, 0.013),
                       (0.016, 0.022), (0.013, 0.029), (0, 0.03)], brass, 16, (pi / 2, 0, 0))
