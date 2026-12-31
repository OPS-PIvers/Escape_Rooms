"""Print and audio equipment. The operator stands at -Y, base at z=0."""
from contextlib import nullcontext
from math import pi, sin, cos, tau
from studio import item, lathe, bar, box, cyl, ring, mark, group, tube, text, brass, opalescent, light
from forms import loft, rrect
from props import finishes as F

face = (pi / 2, 0, 0)


def proof_box():
    """A3 registration light box with an aluminium bed and spring clip."""
    mark("furniture", w=.64, d=.46, h=.087)
    for x in (-.265, .265):
        for y in (-.18, .18):
            cyl(x, y, .007, .019, .014, F.rubber)
    box(0, 0, .043, .64, .46, .058, F.alu, .009)
    box(0, 0, .073, .617, .436, .004, F.black_plastic)
    box(0, 0, .076, .58, .40, .004, opalescent)
    for i in range(-28, 29):
        box(i*.01, -.208, .0753, .0008, .011 if i % 5 == 0 else .005, .0006, F.copy_paper, 0)
    for s in [-1, 1]:
        cyl(.25*s, .205, .08, .006, .014, brass)
        box(.311*s, 0, .066, .013, .43, .017, F.black_plastic, .003)
        for i in range(13):
            box(s*(.22 + i*.006), -.2301, .042, .003, .001, .023, F.rubber, .0004)
    box(-.16, -.232, .04, .036, .01, .024, F.keycap)
    cyl(-.12, -.232, .04, .004, .006, F.mains_lamp, rot=face)
    text("LUX   /   420", 0, -.231, .043, .018, F.black_plastic)
    light((0, 0, .092), 1.8, "ffedd4", .4, (0, 0, 1))


def reel():
    """Front plate, three spokes and locking hub about the spindle at 0."""
    mark("furniture", w=.242, d=.035, h=.242)
    ring(0, 0, 0, .117, .004, F.alu, rot=face, n=80)
    ring(0, 0, 0, .109, .006, F.silver, rot=face, n=80)
    cyl(0, 0, 0, .047, .008, F.alu, rot=face)
    for i in range(3):
        with group(rot=(0, i*tau/3, 0)):
            box(0, 0, .072, .034, .006, .078, F.alu, .002)
            box(0, -.0035, .079, .017, .001, .039, F.black_plastic, .0004)
            cyl(0, -.005, .035, .003, .004, brass, rot=face)
    cyl(0, -.008, 0, .022, .022, F.black_plastic, rot=face)
    cyl(0, -.021, 0, .013, .006, F.silver, rot=face)
    box(0, -.026, 0, .02, .004, .004, F.keycap)


def recorder(spools=True):
    """Quarter-inch stereo recorder with walnut cheeks and VU meters.
    Without `spools` it has bare hubs, for a room that draws its reels and
    the tape on them live."""
    mark("furniture", w=.62, d=.27, h=.56)
    for s in (-1, 1):
        box(.246*s, 0, .011, .064, .19, .022, F.rubber)
        box(s*.296, 0, .288, .028, .215, .536, F.honey, .006)
    box(0, 0, .285, .565, .202, .526, F.black_plastic, .009)
    box(0, -.103, .352, .558, .008, .384, F.alu, .003)
    box(0, -.105, .091, .556, .008, .133, F.keycap)
    for s in (-1, 1):
        x = .142*s
        cyl(x, -.112, .396, .119, .008, F.keycap, rot=face, n=64)
        if spools:
            cyl(x, -.128, .396, .092 if s < 0 else .069, .025, F.rubber, rot=face, n=64)
            for r in [.048, .052, .061, .066]:
                ring(x, -.141, .396, r, .0008, F.black_plastic, rot=face)
            with group((x, -.146, .396)):
                reel()
        cyl(.19*s, -.128, .242, .019, .042, F.rubber, rot=face)
        cyl(.19*s, -.152, .242, .012, .008, F.silver, rot=face)
        box(s*.068, -.113, .108, .12, .022, .069, F.rubber, .005)
        box(s*.068, -.125, .108, .108, .004, .055, opalescent)
        for j in range(-6, 7):
            a = j*.11
            box(s*.068+.061*sin(a), -.128, .059+.061*cos(a), .0015, .001, .009 if j%3 == 0 else .005,
                F.status_red if j > 4 else F.black_plastic, .0002, rot=(0, a, 0))
        box(s*.068-.008, -.129, .099, .0018, .001, .039, F.black_plastic, 0, rot=(0, -.42, 0))
        for j in range(2):
            xx = s*(.171+j*.066)
            cyl(xx, -.12, .096, .028, .031, F.rubber, rot=face)
            cyl(xx, -.137, .096, .024, .006, F.alu, rot=face)
            box(xx, -.141, .112, .002, .002, .012, F.keycap)
    tube([(-.231, -.129, .39), (-.207, -.129, .231), (-.19, -.129, .222), (.19, -.129, .222),
          (.207, -.129, .231), (.209, -.129, .398)], .003, F.black_plastic)
    box(0, -.137, .218, .255, .068, .086, F.keycap, .009)
    text("STEREO    /    2 TRACK", 0, -.172, .217, .018, F.silver)
    for i in range(-2, 3):
        box(i*.045, -.123, .048, .042, .029, .025, F.status_red if i == -2 else F.silver)
    for i in range(19):
        box((i-9)*.022, 0, .549, .009, .125, .002, F.rubber, .0006)


def monitor_speaker():
    mark("furniture", w=.235, d=.222, h=.388)
    box(0, 0, .194, .235, .222, .388, F.honey, .007)
    box(0, -.112, .194, .222, .009, .376, F.black_plastic, .003)
    for z, r in [(.127, .09), (.291, .041)]:
        cyl(0, -.119, z, r, .009, F.rubber, rot=face, n=48)
        ring(0, -.125, z, r*.96, .003, F.alu, rot=face)
        ring(0, -.126, z, r*.8, .007, F.keycap, rot=face)
        cyl(0, -.13, z, r*.35, .016, F.keycap, rot=face, b=.006)
        for i in range(4):
            a = i*pi/2 + pi/4
            cyl(r*cos(a), -.128, z+r*sin(a), .002, .003, F.silver, rot=face)


def paper_trimmer(w=0.52, d=0.38, *, arm=None):
    """A rotary-arm guillotine trimmer: a grey cutting board printed with a
    cm grid, a steel rule and squaring fence, and a blade arm hinged at the
    back right corner, raised a little. Operator at -Y."""
    mark("furniture", w=w, d=d, h=.16)
    for x in (-w/2 + .03, w/2 - .03):
        for y in (-d/2 + .03, d/2 - .03):
            cyl(x, y, .004, .012, .008, F.rubber)
    box(0, 0, .02, w, d, .024, F.cart_grey, .004)
    box(0, 0, .0325, w - .012, d - .012, .001, F.keycap)
    for i in range(1, int(w / .05)):
        box(-w/2 + i*.05, 0, .0332, .0008, d - .03, .0004, F.black_plastic, 0)
    for i in range(1, int(d / .05)):
        box(0, -d/2 + i*.05, .0332, w - .03, .0008, .0004, F.black_plastic, 0)
    # Squaring fence along the back and the steel cutting rule on the right.
    box(-.02, d/2 - .012, .041, w - .06, .014, .018, F.alu, .002)
    box(w/2 - .018, 0, .036, .022, d - .01, .008, F.silver, .001)
    for i in range(-15, 16):
        box(w/2 - .03, i*.011, .0342, .006 if i % 5 else .012, .0008, .0004, F.black_plastic, 0)
    # The blade arm, hinged at the back right corner.
    with item(arm) if arm else nullcontext(), group((w/2 - .02, d/2 - .02, .062), rot=(-.22, 0, 0)):
        cyl(0, 0, 0, .022, .03, F.black_plastic, rot=(0, pi/2, 0))
        box(0, -(d - .06)/2, .004, .03, d - .06, .016, F.alu, .003)
        box(-.017, -(d - .06)/2, -.002, .004, d - .08, .01, F.silver, .0005)
        # Its moulded grip: a waist for the fingers and a swell at the end.
        with group((0, -d + .135, .026), rot=(pi/2, 0, 0)):
            loft([rrect(a, b, min(a, b)*.48, 6, z, 0, c) for z, a, b, c in (
                (0, .020, .012, -.004), (.004, .027, .021, -.001), (.018, .030, .027, .001), (.040, .028, .025, .001),
                (.064, .027, .025, .002), (.088, .031, .030, .004), (.108, .034, .034, .006), (.121, .031, .031, .006),
                (.128, .022, .022, .006), (.130, .008, .008, .006))], F.black_plastic, name="Trimmer grip")
    # A trimmed sheet and its offcut.
    if not arm:
        box(-.06, -.02, .0345, .21, .297, .0008, F.copy_paper, 0, rot=(0, 0, .04))
    box(.18, -.05, .0345, .03, .26, .0008, F.copy_paper, 0, rot=(0, 0, -.1))


def studio_mic():
    """Cardioid mic on a counterweighted parallelogram boom with an XLR cable."""
    mark("furniture", w=.45,d=.24,h=.73)
    cyl(0,0,.016,.081,.032,F.keycap,n=48,b=.006)
    cyl(0,0,.093,.016,.165,F.alu)
    for a,b in [((0,0,.175),(-.135,0,.546)), ((-.135,0,.546),(.237,0,.638))]:
        for sign in [-1,1]:
            bar((a[0],-.012,a[2]+.012*sign),(b[0],-.012,b[2]+.012*sign),.007,F.keycap)
        bar(a,b,.003,F.alu)
        for side in (-1,1):
            cyl(a[0],.024*side,a[2],.023,.016,F.keycap,rot=face)
            cyl(a[0],.034*side,a[2],.009,.005,F.silver,rot=face)
    with group((.235,-.013,.651),rot=(0,-.227,0)):
        cyl(0,0,-.052,.011,.101,F.alu)
        lathe(0,0,-.219,[(0,0),(.024,0),(.033,.011),(.033,.087),(.024,.132),(0,.132)],F.keycap)
        for h in [-.194,-.12]:
            ring(0,0,h,.041,.003,F.chrome)
            ring(0,0,h,.05,.002,F.black_plastic)
        for i in range(6):
            a=tau*i/6
            bar((.05*sin(a),.05*cos(a),-.12),(.05*sin(a+1),.05*cos(a+1),-.194),.0017,F.rubber,n=8)
        lathe(0,0,-.291,[(0,0),(.022,.005),(.035,.014),(.039,.063),(.033,.075),(0,.075)],F.mesh_black)
        ring(0,0,-.214,.034,.002,brass)
    tube([(.235,0,.641),(.193,.04,.69),(-.136,.02,.587),(-.169,.01,.524),
          (-.073,.02,.307),(.0,.027,.046),(-.11,.028,.004),(-.198,.05,.004)],.0038,F.rubber,bezier=True)


def headphones(steps=None):
    """Monitor headphones hung on a wall peg, enclosing two stitched pads."""
    mark("furniture", w=.238,d=.162,h=.26)
    cyl(0,-.056,0,.009,.11,F.alu,rot=face)
    cyl(0,-.11,0,.017,.008,F.keycap,rot=face)
    for x in (-.018,.018):
        tube([(.104*cos(i*pi/18),-.074+x,-.104+.105*sin(i*pi/18))
              for i in range(19)],.005,F.alu)
    tube([(.105*cos(i*pi/18),-.074,-.104+.11*sin(i*pi/18))
          for i in range(3,16)],.014,F.mesh_black)
    for side in [-1,1]:
        with group((side*.098,-.074,-.171),rot=(0,side*.22,.08*side)):
            box(0,0,.053,.018,.054,.068,F.keycap,.005)
            cyl(0,0,0,.066,.041,F.black_plastic,rot=(0,pi/2,0),b=.01)
            cyl(side*.021,0,0,.047,.009,F.silver,rot=(0,pi/2,0))
            cyl(side*.028,0,0,.04,.008,F.keycap,rot=(0,pi/2,0))
            ring(-side*.033,0,0,.05,.016,F.seat_fabric,rot=(0,pi/2,0))
            ring(-side*.019,0,0,.06,.002,F.panel_grey,rot=(0,pi/2,0))
    tube([(.097,-.077,-.227),(.146,-.093,-.551),(.045,-.124,-.633),
          (-.053,-.073,-.357),(-.094,-.08,-.225)],.003,F.black_plastic,bezier=True,steps=steps)
