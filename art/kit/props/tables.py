"""Tables, desks and counters.

Each builds at the origin on z = 0 and calls mark("table", w=, d=, h=)
with its footprint, so layout_check.py can find which table a seat faces.
Long side along x unless noted."""

from math import atan2, cos, hypot, pi, sin, tau

from forms import loft, rrect, sheet
from studio import box, brass, cyl, group, item, lathe, mark, mesh, tube

from props import finishes as F
from props.seating import caster


def _glide(x, y, z=0.011, r=0.017):
    """A levelling foot: a black nylon disc on a threaded steel stem, holding
    the panel above it `z` off the floor."""
    cyl(x, y, 0.003, r, 0.006, F.black_plastic, n=16)
    cyl(x, y, 0.006 + z / 2, 0.005, z, F.chrome, n=10)


def _angle_bracket(x, y, z, side, w=0.05, leg=0.042):
    """A folded steel bracket screwed up under a top and against a panel
    whose inside face is at `x`; `side` is which way the open floor lies."""
    box(x + side * 0.0015, y, z - leg / 2, 0.003, w, leg, F.silver, 0.001)
    box(x + side * leg / 2, y, z - 0.0015, leg, w, 0.003, F.silver, 0.001)
    for k in (-1, 1):
        cyl(x + side * 0.0038, y + k * w * 0.27, z - leg * 0.6, 0.0045, 0.002, F.chrome, rot=(0, pi / 2, 0), n=10)


def _slab_table(w, d, h, t, top, ends, inset=0.004, gap=0.007):
    """A thick banded top carried on slab ends: a shadow gap where top and
    ends meet on steel spacers, brackets inside, and levelling feet that
    lift the slabs clear of the floor."""
    # Thinner lines than the gap (the band's own joint) draw as dashes.
    box(0, 0, h - t / 2, w, d, t, top, 0.0028)
    foot, tall = 0.012, h - t - gap - 0.012
    for s in (-1, 1):
        x = s * (w / 2 - t / 2 - inset)
        box(x, 0, foot + tall / 2, t, d - 2 * inset, tall, ends, 0.0022, along=2)
        box(x, 0, h - t - gap / 2, t - 0.012, d - 0.03, gap, F.grey_plastic, 0)
        for y in (-1, 1):
            _glide(x, y * (d / 2 - 0.07), foot)
            _angle_bracket(x - s * t / 2, y * (d / 2 - 0.12), h - t, -s)


def training_table(w=1.5, d=0.6, h=0.74, *, folding=False):
    """Flip-top training table: white top, F.silver T legs on casters, a grey
    perforated modesty panel."""
    mark("table", w=w, d=d, h=h)
    # White top over a grey edge band, as school training tables come.
    box(0, 0, h - 0.004, w, d, 0.008, F.laminate, 0.003)
    box(0, 0, h - 0.0155, w - 0.002, d - 0.002, 0.019, F.edge_band, 0.004)
    box(0, 0, h - 0.0275, w - 0.02, d - 0.02, 0.006, F.rubber, 0.001)
    # Grommet.
    if folding:
        # Recessed cable grommet with a notched cover.
        cyl(0, .08, h+.0006, .034, .002, F.rubber, n=24)
        cyl(0, .08, h+.0018, .029, .001, F.grey_plastic, n=24)
        box(0, .103, h+.0024, .019, .01, .001, F.black_plastic, 0)
        # Two nested, offset X frames. The castors remain vertical as
        # the rails scissor. Pivot heads and stops on the outside faces.
        dz, dy = h-.141, d-.147
        for side in (-1,1):
            x = side*(w/2-.12)
            box(x,0,h-.055,.077,d-.096,.044,F.silver,.007)
            for s in (-1,1):
                dx = x+side*s*.018
                box(dx,0,.075+dz/2,.034,.047,hypot(dz,dy),F.silver,.008,
                    rot=(s*atan2(dy,dz),0,0))
                cyl(dx,s*dy/2,.075,.023,.032,F.edge_band,n=12)
                caster(dx,s*dy/2,.04)
            cyl(x,0,.075+dz/2,.025,.079,F.edge_band,rot=(0,pi/2,0))
            cyl(x+.041*side,0,.075+dz/2,.014,.008,F.chrome,rot=(0,pi/2,0),n=12)
            cyl(x+side*.044,.176,h-.059,.019,.028,F.black_plastic,rot=(0,pi/2,0))
        # Flip latch, tube and a rolled edge on the perforated screen.
        box(0,.157,h-.064,w-.204,.035,.039,F.edge_band,.004)
        box(0,.171,h-.187,w-.322,.01,.21,F.panel_grey,.002)
        cyl(0,.166,h-.289,.011,w-.314,F.silver,rot=(0,pi/2,0),n=12)
        box(0,-.184,h-.05,.147,.074,.024,F.black_plastic,.006)
        return
    cyl(w * 0.28, d * 0.3, h + 0.0005, 0.03, 0.002, F.black_plastic, n=20)
    for s in (-1, 1):
        x = s * (w / 2 - 0.12)
        box(x, 0, h / 2 - 0.02, 0.05, 0.035, h - 0.08, F.silver, 0.008)
        box(x, 0, 0.065, 0.05, d - 0.05, 0.035, F.silver, 0.008)
        # Angled brace up to the top rail.
        box(x, 0, h - 0.07, 0.045, d - 0.14, 0.035, F.silver, 0.008)
        for y in (-(d / 2 - 0.05), d / 2 - 0.05):
            caster(x, y)
    box(0, d * 0.2, h - 0.25, w - 0.3, 0.008, 0.32, F.panel_grey, 0.002)


def puzzle_table(w=2.4, d=1.0, h=0.98, ends=None, top=None):
    """High-top table in whitewashed laminate, slab ends to the floor.
    `ends` is another finish for the slabs and the modesty panel, their
    front edges banded like the top. `top` is another finish for the top."""
    mark("table", w=w, d=d, h=h)
    m, t = ends or F.laminate_grey, 0.038
    _slab_table(w, d, h, t, top or F.laminate_grey, m)
    # The modesty panel hangs between the slabs, an eased edge at its foot,
    # and two steel rails run the length of the top either side of it.
    long = w - 2 * t - 0.012
    box(0, 0, h - t - 0.208, long, 0.026, 0.400, m, 0.002)
    for y in (-1, 1):
        box(0, y * d * 0.27, h - t - 0.0125, long - 0.09, 0.04, 0.025, F.silver, 0.003)
    for s in (-1, 1):
        # Where it is screwed to them.
        for z in (0.09, 0.32):
            box(s * (long / 2 - 0.021), -0.0145, h - t - z, 0.042, 0.003, 0.05, F.silver, 0.001)
            cyl(s * (long / 2 - 0.028), -0.0165, h - t - z, 0.0045, 0.002, F.chrome, rot=(pi / 2, 0, 0), n=10)


def bar_counter(w=3.25, d=0.6, h=1.0, legs=3):
    """A standing-height counter to pull stools up to: a white top on slab
    ends, open underneath, a rail along the wall side (+Y). The knees go
    in from -Y."""
    mark("table", w=w, d=d, h=h)
    t = 0.038
    box(0, 0, h - t / 2, w, d, t, F.laminate, 0.0028)
    for k in range(legs):
        x = -(w / 2 - 0.025) + (w - 0.05) * k / (legs - 1)
        if 0 < k < legs - 1:
            box(x, 0.02, (h - t + 0.012) / 2, 0.05, d - 0.1, h - t - 0.012, F.laminate, 0.003)
            deep = d - 0.1
        else:
            # A shadow gap under the top, and feet that lift it off the floor.
            box(x, 0, (h - t - 0.007 + 0.012) / 2, 0.05, d - 0.006, h - t - 0.019, F.laminate, 0.0022)
            box(x, 0, h - t - 0.0035, 0.038, d - 0.03, 0.007, F.grey_plastic, 0)
            deep = d
        for y in (-1, 1):
            _glide(x, y * (deep / 2 - 0.06), 0.012)
    box(0, d / 2 - 0.05, h - 0.14, w - 0.1, 0.03, 0.2, F.laminate, 0)
    # A steel rail under the front edge, so three metres of top don't sag.
    for k in range(legs - 1):
        x = -(w / 2 - 0.025) + (w - 0.05) * (k + 0.5) / (legs - 1)
        box(x, -d / 2 + 0.09, h - t - 0.0125, (w - 0.05) / (legs - 1) - 0.09, 0.04, 0.025, F.silver, 0.003)


def side_table(h=0.665, dia=0.42, reach=0.30):
    """A small round laptop table whose post stands to one side, so its
    foot slides under a chair: the foot runs toward +Y."""
    mark("table", w=dia, d=dia, h=h)
    # A flat sheet of veneer: turned like a cylinder, its grain would run out
    # from the middle like the spokes of a wheel.
    rim, n = dia / 2 - 0.001, 56
    rings = [(0.0, h)] + [(rim * k / 3, h) for k in (1, 2, 3)] + [(rim, h - 0.004)]
    pts = [(r * cos(i * tau / n), r * sin(i * tau / n), z) for r, z in rings[1:] for i in range(n)]
    faces = [(n * j + i, n * (j + 1) + i, n * (j + 1) + (i + 1) % n, n * j + (i + 1) % n) for j in range(3) for i in range(n)]
    faces += [(3 * n + n, i, (i + 1) % n) for i in range(n)]
    pts.append((0, 0, h))
    mesh("Side table top", pts, faces, F.door_walnut, uv=[(0.75 + 0.51 * x, 0.25 + 0.51 * y) for x, y, _ in pts])
    cyl(0, 0, h - 0.012, dia / 2, 0.016, F.black_plastic, n=56)
    cyl(0, -0.02, h - 0.024, 0.055, 0.008, F.black_plastic, n=28)
    cyl(0, -0.02, (h - 0.02) / 2, 0.016, h - 0.03, F.black_plastic, n=24)
    foot = lambda z, q: rrect(0.26 - 2 * q, reach + 0.10 - 2 * q, 0.05 - q, 6, z, 0, reach / 2 - 0.03)
    loft([foot(0.0, 0.002), foot(0.002, 0), foot(0.007, 0), foot(0.009, 0.003)], F.black_plastic, name="Side table foot")


def cafe_table():
    mark("table", w=0.8, d=0.8, h=0.75)
    box(0, 0, 0.735, 0.8, 0.8, 0.03, F.laminate, 0.004)
    cyl(0, 0, 0.36, 0.035, 0.7, F.silver)
    for a in range(4):
        r = pi / 4 + a * pi / 2
        box(0.24 * cos(r), 0.24 * sin(r), 0.03, 0.5, 0.05, 0.03, F.silver, 0.008, rot=(0, 0, r))


def booth_table(length=1.8, d=0.75, panel=None):
    """The booths' long white table on two pedestal columns with feet. With
    a `panel` finish it is the kind that stands on the open floor: a thick
    top on slab ends, and a skirt down the middle that knees clear."""
    mark("table", w=length, d=d, h=0.75)
    if panel:
        t = 0.038
        _slab_table(length, d, 0.75, t, panel, panel)
        long = length - 2 * t - 0.012
        box(0, 0, 0.75 - t - 0.17, long, 0.019, 0.33, panel, 0.0015)
        for y in (-1, 1):
            box(0, y * d * 0.3, 0.75 - t - 0.0125, long - 0.09, 0.04, 0.025, F.silver, 0.003)
        return
    if length < 1.2:
        # A table for two stands on one column.
        _banded(lambda q, z: rrect(length - 2 * q, d - 2 * q, 0.03 - q, 5, z), 0.75, 0.03)
        _star_base(0.75, reach=0.92, turn=atan2(d, length))
        return
    box(0, 0, 0.75 - 0.004, length, d, 0.008, F.laminate, 0.003)
    box(0, 0, 0.75 - 0.019, length - 0.002, d - 0.002, 0.022, F.edge_band, 0.004)
    for s in (-1, 1):
        x = s * (length / 2 - 0.35)
        cyl(x, 0, 0.37, 0.04, 0.7, F.silver, n=20)
        box(x, 0, 0.02, 0.08, d - 0.1, 0.04, F.silver, 0.01)
        box(x, 0, 0.7, 0.06, d - 0.25, 0.03, F.silver, 0.008)


def _banded(outline, h, t):
    """A white laminate sheet over a grey banded board with eased edges:
    `outline(inset, z)` gives the ring at that height."""
    loft([outline(0.0035, h - t), outline(0.0010, h - t + 0.003), outline(0.0010, h - 0.0075)], F.edge_band, cap=(True, False), name="Table edge")
    loft([outline(0.0010, h - 0.0075), outline(0.0, h - 0.0065), outline(0.0, h - 0.0015), outline(0.0015, h)], F.laminate, cap=(False, True), name="Table top")


def square_table(w=0.9, h=0.74):
    """Square white café table: a banded top on a steel spider, a round
    column and a four-star foot whose arms taper to levelling glides."""
    mark("table", w=w, d=w, h=h)
    _banded(lambda q, z: rrect(w - 2 * q, w - 2 * q, 0.03 - q, 5, z), h, 0.03)
    _star_base(h)


def _star_base(h, reach=1.0, turn=pi / 4):
    """A round column on a four-star foot with a steel spider under the top.
    reach: how long the arms are, 1 for a 0.9 m square top."""
    cyl(0, 0, h / 2, 0.033, h - 0.07, F.silver, n=28)
    # The collars where the column meets its foot and its spider.
    lathe(0, 0, 0, [(0.0, 0.028), (0.05, 0.028), (0.056, 0.036), (0.056, 0.082), (0.050, 0.092), (0.034, 0.094)], F.silver, 28)
    lathe(0, 0, 0, [(0.034, h - 0.078), (0.044, h - 0.074), (0.075, h - 0.038), (0.075, h - 0.0315), (0.0, h - 0.0315)], F.silver, 28)
    for k in range(4):
        a = turn + k * pi / 2
        with group(rot=(0, 0, a)), group(scale=(reach, 1, 1)):
            # One arm of the foot: a steel section that thins as it runs out.
            loft([[(x, y, z + c) for y, z, _ in rrect(b, 2 * e, min(b, 2 * e) * 0.36, 4)] for x, b, e, c in
                  ((0.03, 0.050, 0.026, 0.054), (0.12, 0.047, 0.021, 0.049), (0.25, 0.043, 0.016, 0.040), (0.345, 0.040, 0.013, 0.034), (0.372, 0.034, 0.008, 0.032))],
                 F.silver, name="Table foot")
            cyl(0.348, 0, 0.018, 0.0055, 0.016, F.chrome, n=10)
            cyl(0.348, 0, 0.0065, 0.021, 0.013, F.rubber, n=18)
            box(0.15, 0, h - 0.0345, 0.19, 0.034, 0.007, F.silver, 0.0015)
            for x in (0.12, 0.225):
                cyl(x, 0, h - 0.0392, 0.0045, 0.0024, F.chrome, n=10)


def round_table(dia=1.2, h=0.74):
    """A round white conference table on a F.silver disc pedestal."""
    mark("table", w=dia, d=dia, h=h, round=True)
    r = dia / 2
    _banded(lambda q, z: [((r - q) * cos(k * tau / 96), (r - q) * sin(k * tau / 96), z) for k in range(96)], h, 0.03)
    cyl(0, 0, h / 2, 0.05, h - 0.04, F.silver, n=24)
    lathe(0, 0, 0, [(0.0, 0.0), (0.32, 0.0), (0.32, 0.012), (0.2, 0.03), (0.06, 0.045)], F.silver, 32)
    cyl(0, 0, h - 0.045, 0.2, 0.02, F.silver, n=24)


def conference_table(w=3.0, d=1.1, h=0.74):
    """A long boat-ended conference table, white top with a grey edge, on
    two F.silver panel legs joined by a beam, a power box in the middle."""
    mark("table", w=w, d=d, h=h)
    loft([rrect(w, d, d * 0.35, 8, h - 0.032), rrect(w, d, d * 0.35, 8, h - 0.004)], F.frame_grey, name="Table edge")
    loft([rrect(w - 0.006, d - 0.006, d * 0.35 - 0.003, 8, h - 0.004), rrect(w - 0.008, d - 0.008, d * 0.35 - 0.004, 8, h)], F.laminate, name="Table top")
    for s in (-1, 1):
        box(s * (w / 2 - 0.45), 0, (h - 0.03) / 2, 0.06, d * 0.6, h - 0.03, F.silver, 0.01)
        box(s * (w / 2 - 0.45), 0, 0.015, 0.09, d * 0.7, 0.03, F.silver, 0.008)
    box(0, 0, h - 0.18, w - 0.9, 0.08, 0.06, F.silver, 0.008)
    box(0, 0, h + 0.002, 0.28, 0.12, 0.006, F.alu, 0.002)


def _racetrack(w, d, z, steps=10):
    """Rows of points over a racetrack of w x d at height z (long axis x),
    in strips across its width, so the face is quads rather than a fan of
    slivers (a fan's thin triangles light in dashes)."""
    r, c = d / 2, (w - d) / 2
    xs = []
    for k in range(steps, 0, -1):
        phi = (pi / 2) * k / (steps + 0.5)
        xs.append((-c - r * sin(phi), r * cos(phi)))
    for k in range(5):
        xs.append((-c + 2 * c * k / 4, r))
    for k in range(1, steps + 1):
        phi = (pi / 2) * k / (steps + 0.5)
        xs.append((c + r * sin(phi), r * cos(phi)))
    return [[(x, f * hw, z) for x, hw in xs] for f in (-1, -0.5, 0, 0.5, 1)]


def oval_table(w=1.3, d=0.6, h=0.42):
    """A low oval coffee table between the lounge chairs: a white
    F.laminate racetrack top over a grey edge band, on a slim F.silver
    column and a thin oval foot."""
    mark("table", w=w, d=d, h=h)
    sheet(_racetrack(w - 0.004, d - 0.004, h), 0.014, F.laminate, smooth=False, name="Oval table top")
    r = d / 2 - 0.003
    loft([rrect(w - 0.006, d - 0.006, r, 10, h - 0.03), rrect(w - 0.006, d - 0.006, r, 10, h - 0.0142)], F.edge_band,
         cap=(True, False), name="Oval table band")
    loft([rrect(0.22, 0.06, 0.029, 6, 0.012), rrect(0.22, 0.06, 0.029, 6, h - 0.03)], F.silver, name="Oval table column")
    sheet(_racetrack(w * 0.4, d * 0.45, 0.012, 6), 0.012, F.silver, smooth=False, name="Oval table foot")


def cube_table(s=0.62, *, lid=None, wood="maple", long=None):
    """A cube coffee table, optionally with a shallow built-in games chest,
    or, without one, `long` metres deep (along y)."""
    panel = getattr(F, wood)
    up = None if wood == "maple" else 2  # the photos' grain stands upright
    long = long or s
    mark("table", w=s, d=long, h=s * 0.7)
    h = s * .7
    for i in (-1,1):
        for j in (-1,1):
            box(i*(s/2-.072),j*(long/2-.072),.036,.068,.068,.072,F.black_plastic,.004)
    def corners(tall):
        """An eased post up each corner, a hair proud of the panels."""
        for i in (-1, 1):
            for j in (-1, 1):
                box(i*(s/2-.0105), j*(long/2-.0105), .072+tall/2, .0165, .0165, tall, panel, .0035, along=2)

    # A dark plinth the feet are screwed to, seen only as shade.
    box(0,0,.064,s-.10,long-.10,.016,F.black_plastic,0)
    for i in (-1,1):
        for j in (-1,1):
            cyl(i*(s/2-.072),j*(long/2-.072),.0025,.028,.005,F.rubber,n=18)
    if not lid:
        tall = h-.024-.072
        box(0,0,.072+tall/2,s-.036,long-.0072,tall,panel,.0015,along=up)
        box(0,0,.072+tall/2,s-.0072,long-.036,tall,panel,.0015,along=up)
        corners(tall)
        box(0,0,h-.021,s-.009,long-.009,.006,F.edge_band,.001)
        box(0,0,h-.009,s,long,.018,panel,.004)
        return
    # The recessed false bottom keeps the game pieces within reach.
    box(0,0,(h+.072-.096)/2,s-.006,s-.006,h-.096-.072,panel,.003,along=up)
    box(0,0,h-.095,s-.042,s-.042,.002,F.sofa_blue,0)
    for side in (-1,1):
        box(0,side*(s/2-.012),h-.058,s-.006,.018,.076,panel,.002,along=up)
        box(side*(s/2-.012),0,h-.058,.018,s-.042,.076,panel,.002,along=up)
        # Barrel hinges along the back and two felt bumpers at the front.
        x = side*(s/2-.099)
        cyl(x,s/2-.009,h-.018,.005,.075,brass,rot=(0,pi/2,0))
        cyl(x,-s/2+.011,h-.019,.006,.002,F.rubber)
    with item(lid):
        box(0,0,h-.009,s,s,.018,panel,.004)
        for side in (-1,1):
            x = side*(s/2-.099)
            box(x,s/2-.031,h-.019,.068,.042,.002,brass,.0005)
            for k in (-1,1):
                cyl(x+.024*k,s/2-.045,h-.020,.0028,.001,F.keycap_light,n=10)
        # Thumb recess and the keeper underneath it.
        box(0,-s/2-.001,h-.012,.084,.003,.008,F.keycap,.001)
        box(0,-s/2+.039,h-.023,.074,.022,.009,brass,.0015)
        # The lock body, spring linkage and spring-clip sockets are visible
        # under the upturned lid. A cross-bar pulls the brass strike.
        box(0,-.025,h-.022,.368,.303,.008,F.edge_band,.006)
        for x in [-.17,.17]:
            for y in [-.155,.105]:
                cyl(x,y,h-.027,.005,.003,brass,n=16)
                box(x,y,h-.0286,.005,.001,.0003,F.rubber,0)
        box(0,-.214,h-.021,.021,.082,.005,F.silver,.001)
        box(0,-.223,h-.024,.041,.017,.003,brass,.001)
        for x in [-.015,.015]:
            cyl(x,-.223,h-.026,.0026,.001,F.keycap_light,n=12)
        for x in [-.108,0,.108]:
            for y in [-.108,0,.108]:
                cyl(x,y,h+.00065,.038,.0013,F.cardboard,n=40)
                cyl(x,y,h+.0016,.035,.0016,F.alu,n=40)
                cyl(x,y,h+.0025,.031,.001,F.pages,n=36)


def base_cabinets(w, d=0.6, h=0.9, top=None, blind=False, fitted=False):
    """A run of white F.laminate base cabinets with a countertop and steel
    bar pulls, doors every 0.45 m or so, front toward -Y. blind: the last
    bay, at +x, is a fixed panel, for a run that ends in a corner behind
    other furniture. fitted: round bar pulls on posts, a lock in each door,
    a banded worktop and a splashback along the wall."""
    mark("furniture", w=w, d=d, h=h)
    n = max(1, round(w / 0.45))
    dw = w / n
    box(0, 0.01, 0.05, w - 0.02, d - 0.08, 0.1, F.black_plastic, 0.004)
    box(0, 0.02, (h - 0.04) / 2 + 0.05, w, d - 0.04, h - 0.14, F.laminate, 0.004)
    for i in range(n):
        x = -w / 2 + (i + 0.5) * dw
        # The doors sit against the carcass, and the end ones finish flush
        # with it: a gap there would draw as a dashed black line.
        left, right = (0 if i == 0 else 0.003), (0 if i == n - 1 else 0.003)
        box(x + (left - right) / 2, -d / 2 + 0.0255, 0.5, dw - left - right, 0.031, h - 0.2, F.laminate, 0.003)
        if fitted:
            if not (blind and i == n - 1):
                px, py = x + (dw / 2 - 0.05) * (1 if i % 2 else -1), -d / 2 + 0.010
                bar_pull(px, py, 0.70)
                cyl(px, py - 0.0008, h - 0.142, 0.0085, 0.004, F.chrome, rot=(pi / 2, 0, 0), n=18)
                box(px, py - 0.0030, h - 0.142, 0.0014, 0.0005, 0.007, F.rubber, 0)
        elif not (blind and i == n - 1):
            box(x + (dw / 2 - 0.06) * (1 if i % 2 else -1), -d / 2 + 0.005, 0.72, 0.012, 0.02, 0.14, F.alu, 0.003)
    box(0, 0, h - 0.015, w + 0.02, d + 0.02, 0.03, top or F.frame_grey, 0.004)
    if fitted:
        box(0, d / 2 - 0.0015, h + 0.049, w + 0.018, 0.019, 0.098, top or F.frame_grey, 0.003)


def bar_pull(x, y, z, long=0.13, m=None):
    """A round steel bar on two posts, standing off a door face at `y`."""
    m = m or F.alu
    cyl(x, y - 0.026, z, 0.0055, long + 0.034, m, n=18)
    for s in (-1, 1):
        cyl(x, y - 0.012, z + s * long / 2, 0.0042, 0.026, m, rot=(pi / 2, 0, 0), n=14)
        cyl(x, y - 0.0008, z + s * long / 2, 0.0075, 0.002, m, rot=(pi / 2, 0, 0), n=16)


def wall_cabinets(w, d=0.33, h=0.7):
    """Hanging cabinets, front toward -Y, hung from their top at z = 0."""
    n = max(1, round(w / 0.45))
    dw = w / n
    box(0, 0, -h / 2, w, d - 0.02, h, F.laminate, 0.004)
    for i in range(n):
        x = -w / 2 + (i + 0.5) * dw
        box(x, -d / 2 + 0.004, -h / 2, dw - 0.007, 0.018, h - 0.01, F.laminate, 0.003)
        if i:
            # The shade in the joint, for a light straight from the front.
            box(x - dw / 2, -d / 2 + 0.0095, -h / 2, 0.0068, 0.002, h - 0.012, F.frame_grey, 0)
        bar_pull(x + (dw / 2 - 0.05) * (1 if i % 2 else -1), -d / 2 - 0.005, -h + 0.13)


def flip_table(w=1.5, d=0.75, h=0.74):
    """Nesting flip-top table from the media center's photos: a white top
    with a grey edge, on a pair of silver X legs on casters joined by a
    beam under the top."""
    mark("table", w=w, d=d, h=h)
    loft([rrect(w, d, 0.02, 3, h - 0.03), rrect(w, d, 0.02, 3, h - 0.004)], F.edge_band, name="Table edge")
    loft([rrect(w - 0.004, d - 0.004, 0.018, 3, h - 0.004), rrect(w - 0.006, d - 0.006, 0.017, 3, h)], F.laminate, name="Table top")
    for s in (-1, 1):
        x = s * (w / 2 - 0.12)
        # Two crossing legs in the y-z plane.
        for t in (-1, 1):
            tube([(x, t * (d / 2 - 0.08), 0.07), (x, -t * (d / 2 - 0.12), h - 0.05)], 0.016, F.silver)
        box(x, 0, h - 0.045, 0.04, d - 0.16, 0.03, F.silver, 0.006)
        for y in (-(d / 2 - 0.08), d / 2 - 0.08):
            caster(x, y)
    box(0, 0, h - 0.06, w - 0.26, 0.05, 0.03, F.silver, 0.006)


def reading_table(w, d, wood, h=0.76):
    """A library table with an oak apron and four turned legs."""
    m = F.get(wood) if isinstance(wood, str) else wood
    mark("table", w=w, d=d, h=h)
    box(0, 0, h - 0.02, w, d, 0.04, m, 0.01)
    for s in (-1, 1):
        box(0, s * (d / 2 - 0.07), h - 0.08, w - 0.14, 0.025, 0.08, m, 0.004)
        box(s * (w / 2 - 0.07), 0, h - 0.08, 0.025, d - 0.14, 0.08, m, 0.004)
        for t in (-1, 1):
            lathe(s * (w / 2 - 0.07), t * (d / 2 - 0.07), 0, [(0, 0), (0.03, 0),
                  (0.035, 0.08), (0.025, 0.3), (0.035, h - 0.26), (0.03, h - 0.15),
                  (0.037, h - 0.12), (0.037, h - 0.04), (0, h - 0.04)], m, 16)
