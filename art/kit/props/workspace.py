"""Small library and office fittings. Operator faces local +Y, z=0 at base."""
from math import cos, pi, sin, sqrt, tau
from random import Random

from forms import loft, rrect, sheet, routed
from studio import ball, box, brass, cyl, group, item, lathe, mark, material, mesh, ring, text, tube
from props import finishes as F
from props.books import book
from props.seating import caster


def wall_banner(w, h, picture, uv):
    """A light cloth banner stretched between four metal eyelets."""
    mark("furniture", w=w, d=.045, h=h)
    u0,v0,u1,v1 = uv
    verts, coords, faces = [], [], []
    for j in range(13):
        v = j / 12
        for i in range(25):
            u = i / 24
            sag = sin(u*pi)
            fold = .007*sin(7*pi*u+v*2.3) + .005*sin(11*pi*u-3.1*v)
            verts.append((w*(u-.5), -sag*(.022+fold+.012*(1-v)), h*(v-.5)-.038*sag+.007*sin(6*u)*sag))
            coords.append((u0+(u1-u0)*u,v0+(v1-v0)*v))
            if i and j:
                n = len(verts)-1
                faces.append((n-26,n-25,n,n-1))
    mesh("Printed cloth",verts,faces,picture,smooth=True,uv=coords)
    for sx in (-1,1):
        for sz in (-1,1):
            x,z = sx*(w/2-.021),sz*(h/2-.021)-.002
            cyl(x,-.003,z,.009,.005,F.chrome,rot=(pi/2,0,0))
            cyl(x,-.006,z,.004,.002,F.keycap,rot=(pi/2,0,0))


def end_board(x, w, z0, z1, hole, m, r=.045, thick=.020, shift=0.0):
    """A book truck's end: one upright board with round shoulders and a hand
    hole routed through it. hole: (width, height, middle z)."""
    hw, hh, hz = hole
    ring = lambda a, b, c, z: [(y, z + v) for y, v, _ in rrect(a, b, c, 7)]
    with group((x, 0, 0)):
        routed(ring(w, z1 - z0, r, (z0 + z1)/2), ring(hw, hh, hh/2 - .001, hz), thick, m, name="Truck end",
               uv=lambda y, z: (.507 + .486*min(1, max(0, z/1.08)), .008 + shift + .22*(y/w + .5)))


def cup_screw(x, y, z, side, r=.0068):
    """A brass screw in a cup washer, its head toward `side` along x."""
    cyl(x + side*.0008, y, z, r, .0016, brass, rot=(0, pi/2, 0), n=18)
    cyl(x + side*.0020, y, z, r*.62, .0014, F.chrome, rot=(0, pi/2, 0), n=14)
    box(x + side*.0028, y, z, .0004, r*.9, .0011, F.rubber, 0)


def book_truck():
    """An empty two-tier truck for holds: round-shouldered ends with a hand
    hole, two deep shelves with a lip and a back stop, cup screws, steel
    corner plates and swivel casters."""
    mark("furniture", w=.87, d=.385, h=1.0)
    for s in (-1, 1):
        x = .421*s
        for y in (-.136, .136):
            caster(.384*s, y, .056)
            cyl(.384*s, y, .096, .011, .020, F.chrome, n=16)
            # The caster's plate, on four bolts under the bottom shelf.
            box(.384*s, y, .1065, .052, .060, .004, F.kick_steel, .001)
            for i in (-1, 1):
                for j in (-1, 1):
                    cyl(.384*s + .019*i, y + .023*j, .1035, .0035, .003, F.chrome, n=8)
        end_board(x, .355, .104, .989, (.215, .052, .925), F.honey, shift=.12*(s > 0))
        for height in (.131, .616):
            for y in (-.139, 0, .139):
                cup_screw(x + .010*s, y, height, s)
        for height in (.215, .700):
            cup_screw(x + .010*s, .158, height, s)
    for z in (.121, .606):
        # It stops just inside the back board. Run through to the far side,
        # its shaded back corners show as black smudges in front of it.
        box(0, -.0105, z, .82, .321, .021, F.honey, .004)
        # Well down into the shelf: its rolled edge right at the top drew as dots.
        box(0, .158, z+.085, .82, .019, .190, F.honey, .005)
        # The lip covers the shelf's whole front edge: stopping halfway down it
        # left a step of a millimetre that drew as a dotted line.
        box(0, -.163, z+.01625, .82, .016, .0565, F.honey, .005)
        # A stretcher under the shelf, set back so it stays in its shade.
        box(0, -.118, z-.030, .82, .019, .042, F.honey, .003)


def parts_bin(w=.38, d=.265, h=.15, m=None, rim=None):
    """A moulded stacking bin with a rolled lip, its walls leaning out a
    little, a rib round it and a finger scoop at each end. Inside floor at
    4 mm."""
    m, rim = m or F.poly_blue, rim or F.poly_navy
    ring_at = lambda q, r, z: rrect(w - 2*q, d - 2*q, r, 5, z)
    lean = .012
    # One skin, up the outside, over under the lip and down the inside, so
    # the wall has a thickness and both its faces show.
    skin = [(lean + .006, .020, 0), (lean + .001, .024, .004), (lean, .025, .009), (.0045, .029, h - .034), (.0045, .029, h - .005),
            (.0074, .026, h - .005), (.0078, .026, h - .036), (lean + .0035, .022, .012), (lean + .007, .017, .004)]
    loft([ring_at(q, r, z) for q, r, z in skin], m, name="Bin")
    # Its rolled lip, turned down over the wall.
    lip = [(.0045, .029, h - .013), (.0010, .032, h - .012), (0, .033, h - .009), (0, .033, h - .003), (.0012, .032, h - .0008),
           (.0035, .030, h), (.0060, .028, h - .0008), (.0075, .026, h - .004)]
    loft([ring_at(q, r, z) for q, r, z in lip], rim, cap=(False, False), name="Bin rim")
    # Stiffening ribs under it.
    for x in (-.3, -.1, .1, .3):
        for s in (-1, 1):
            box(x*w, s*(d/2 - .0052), h - .028, .004, .0045, .030, m, .001)


def stack(count=3, *, seed=4):
    """A pile of bound books. Each spine at the near edge, top around 3 cm per book."""
    rnd = Random(seed)
    mark("furniture", w=.26, d=.2, h=count*.03)
    for i in range(count):
        with group((-.115 + rnd.uniform(-.009, .009), -.087, .03*i+.015), rot=(0, pi/2, rnd.uniform(-.046, .046))):
            book(.03, .231-i*.003, .167, rnd.randrange(12), rng=rnd, bound=True)


def petal(m, length, half, lift, twist=0.0):
    """A thin petal along +Y from the origin, rising at `lift` radians,
    cupped along its middle, its tip curling back out."""
    rows, y, z = [], .004, .003
    for i in range(11):
        t = i/10
        w = half*max(.2, sin(pi*(.09 + .86*t**1.15)))**.6
        slope = lift*(1.15 - 1.5*t*t)
        cup, lean = .34*w*(1 - .5*t), twist*t*.006
        across = [(-1, .55), (-.5, .12), (0, 0), (.5, .12), (1, .55)]
        top = [(w*u + lean, y, z + cup*c + .0007) for u, c in across]
        under = [(w*u + lean, y, z + cup*c) for u, c in reversed(across)]
        rows.append(top + under)
        y += length/10*cos(slope)
        z += length/10*sin(slope)
    loft(rows, m, name="Petal")


def posy():
    """A glazed vase of hand-made paper flowers for a library counter."""
    mark("furniture", w=.25, d=.22, h=.33)
    glaze = material("Red ceramic", "993039", .23, coat=.52)
    stem = material("Paper leaf", "5c7841", .75)
    blue = material("Paper blue", "55a7c5", .85)
    pink = material("Paper coral", "f78f93", .82)
    gold = material("Paper saffron", "d59a2c", .77)
    saffron = material("Paper primrose", "ebc565", .82)
    white = material("Paper ivory", "ece6d8", .85)
    seed = material("Paper pollen", "9a5f1e", .85)
    lathe(0, 0, 0, [(0, 0), (.044, 0), (.0475, .002), (.0505, .008), (.055, .025), (.0585, .043),
                    (.0602, .06), (.0598, .075), (.0568, .09), (.0508, .105), (.0425, .119), (.0342, .132),
                    (.0285, .144), (.0262, .155), (.0262, .164), (.0285, .17), (.0305, .1735), (.0298, .1758),
                    (.0272, .176), (.0246, .1735), (.0226, .167), (.021, .137)], glaze, 40)
    cyl(0, 0, .145, .023, .005, stem)
    for i in range(11):
        a = i * 2.4
        x, y = .089*cos(a), .089*sin(a)
        h = .238 + ((i * 71) % 100)*.001
        tube([(0, 0, .14), (.22*x, .22*y, .18), (x, y, h)], .0022, stem, bezier=True)
        with group((x, y, h), rot=(.62 + .2*sin(i*1.7), -.23, a), scale=(1.08 - .03*(i % 5),)*3):
            ball(0, 0, .006, .0095, .0095, .006, gold, n=16)
            for j in range(14):
                b, r = j*2.4, .0024*sqrt(j)
                ball(r*cos(b), r*sin(b), .0118 - 40*r*r, .0011, .0011, .0014, seed, n=8)
            tone = [pink, white, blue, saffron][i % 4]
            for ring_ in range(2):
                for j in range(7):
                    with group(rot=(.0, 0, tau*(j + .5*ring_)/7 + .09*sin(i + 3*j))):
                        petal(tone, .038 - .007*ring_, .0125 - .001*ring_, .5 + .55*ring_ + .1*sin(2*i + 5*j), .4*sin(i*j + 1))
        if i % 3 == 0:
            with group((.5*x, .5*y, .2), rot=(0, 0, a - pi/2 + .5)):
                petal(stem, .052, .009, .75, .2)


def pen_cup():
    mark("furniture", w=.105, d=.11, h=.186)
    lathe(0, 0, 0, [(0, 0), (.036, 0), (.04, .1), (.038, .102), (.035, .1), (.031, .006), (0, .006)], F.keycap, 32)
    for i in range(9):
        a = tau*i/9
        length = .144 + .009*(i % 4)
        with group((.005*cos(a), .005*sin(a), .008), rot=(.21, .06, a)):
            col = [F.red, F.honey, F.poly_blue, F.keycap][i%4]
            cyl(0, 0, length/2, .004, length, col, n=8)
            cyl(0, 0, length-.01, .0044, .011, F.silver, n=8)
            cyl(0, 0, length+.002, .004, .007, F.red if i%4 == 1 else col, n=8)


def outlet(plate=None):
    """Duplex wall outlet centered at the origin, facing -Y."""
    mark("furniture", w=.07, d=.01, h=.114)
    plate = plate or F.print_white
    box(0, -.003, 0, .071, .006, .114, plate, .002)
    for s in (-1, 1):
        cyl(0, -.006, s*.025, .019, .004, F.laminate, n=24, rot=(pi/2, 0, 0))
        cyl(0, -.009, s*.025-.008, .0022, .001, F.keycap, n=8, rot=(pi/2, 0, 0))
        for sign in (-1, 1):
            box(sign*.0062, -.0087, s*.025+.005, .002, .001, .007, F.black_plastic, 0)
    cyl(0, -.007, 0, .0021, .002, F.alu, n=8, rot=(pi/2, 0, 0))


def spliced_cord():
    """Coiled cord with a moulded USB plug for a desk or drawer."""
    mark("furniture", w=.192, d=.081, h=.029)
    path = []
    for i in range(118):
        a = i*2*pi/23
        path.append((.064*cos(a), .031*sin(a), .004+i*.00017))
    path += [(.058, .034, .022), (.006, .044, .008), (-.063, .041, .006)]
    tube(path, .003, F.rubber, bezier=True, res=1)
    box(-.075, .041, .006, .024, .015, .009, F.keycap, .002)
    box(-.093, .041, .006, .013, .012, .005, F.alu, .0006)
    for y in (.038, .044):
        box(-.094, y, .0088, .002, .002, .0006, F.black_plastic, 0)
    box(0, -.03, .014, .012, .014, .027, F.grey_plastic, .003)


def index_cards():
    """A 5 × 3 inch stack on a thin backing, ruled top and visible page edges."""
    mark("furniture", w=.13, d=.08, h=.061)
    box(0, 0, .004, .13, .08, .002, F.cardboard, .0004)
    for i in range(8):
        box(0, 0, .0087+i*.0075, .13, .08, .0074, F.copy_paper if i % 3 else F.pages, .0004)
    # Broad, pale rules: hairlines broke into dashes a step away.
    for j in range(-4, 5):
        box(0, j*.007, .065, .125, .0009, .0002, F.rule_red if j == 4 else F.rule_pale, 0)


def staples():
    mark("furniture", w=.08, d=.05, h=.02)
    box(0, 0, .009, .08, .05, .018, F.red, .0012)
    box(0, 0, .017, .081, .051, .006, F.flag_red, .0006)
    box(-.029, 0, .0201, .012, .05, .0003, F.copy_paper, 0)
    for i in range(-3, 4):
        box(-.029, .002*i, .0204, .008, .0007, .0002, F.black_plastic, 0)
    text("26 / 6", .007, .008, .0203, .011, F.copy_paper, "Sans-Bold", rot=(0, 0, 0))
    text("STAPLES", .007, -.009, .0203, .008, F.copy_paper, "Sans-Bold", rot=(0, 0, 0))


def pull_handle():
    """Brushed loop pull. The two feet sit on the front of the drawer."""
    for s in (-1, 1):
        box(s*.071, -.011, 0, .012, .022, .012, F.alu, .002)
    # A flattened round bar: squared off, its few facets caught the light as
    # separate stripes.
    loft([[(x, -.025 + a, b) for a, b, _ in rrect(.012 - 2*q, .014 - 2*q, .0058 - q, 7)]
          for x, q in ((-.0805, .0022), (-.0795, .0007), (-.0775, 0), (.0775, 0), (.0795, .0007), (.0805, .0022))], F.alu, name="Pull bar")


def foam_boards(w=.914, h=.762):
    """Sheets of foam board kept on edge against a wall at y = 0 (+Y),
    centred on x = 0 and leaning back on it: full sheets, two of black and
    a couple cut down, tucked in behind the front one."""
    lean, thick, foot = .035, .0052, h * sin(.035) + .004
    sheets = ((1, 1, F.copy_paper), (1, 1, F.copy_paper), (1, .998, F.copy_paper), (.985, 1, F.black_plastic), (1, 1, F.copy_paper),
              (.80, .84, F.copy_paper), (.62, .66, F.cardboard), (.992, .997, F.black_plastic), (1, .999, F.copy_paper))
    for k, (a, b, m) in enumerate(sheets):
        with group((-w * (1 - a) / 2, -foot - k * (thick + .0007), .0004), rot=(-lean, 0, 0)):
            box(0, -thick / 2, h * b / 2, w * a, thick, h * b, m, .0007)


def utility_drawer(front=.4):
    """40 cm pencil drawer, origin at the centre of the front. Deck at -.061.
    Pass a narrower front to set it between a cabinet's side panels."""
    mark("furniture", w=front, d=.514, h=.16)
    box(0, 0, 0, front, .02, .16, F.laminate_grey, .003)
    with group((0, -.01, .017)):
        pull_handle()
    box(0, .253, -.065, .344, .486, .008, F.laminate_grey, .002)
    for s in (-1,1):
        x = s*.175
        box(x, .255, -.008, .007, .49, .121, F.panel_grey, .001)
        box(x, .255, .053, .009, .49, .003, F.silver, .001)
        box(s*.181, .265, -.034, .005, .445, .022, F.alu, .001)
        box(s*.184, .288, -.034, .003, .394, .008, F.keycap_light, .0005)
    box(0, .495, -.008, .344, .009, .12, F.panel_grey, .001)
    # A pair of dividers bent from one piece of sheet metal.
    for x in [-.108, .106]:
        box(x, .184, -.039, .003, .348, .044, F.silver, .001)
    box(0, .358, -.038, .343, .003, .046, F.silver, .001)


def drawer_supplies():
    """The open space between these supplies takes a tin or a stack of cards."""
    mark("furniture", w=.33, d=.47, h=.081)
    # Pens, with a soft collar, clip and exposed point.
    for i, col in enumerate((F.poly_blue, F.red, F.black_plastic)):
        with group((-.16+.017*i, .126+i*.03, .0054), rot=(-pi/2, 0, -.05+.04*i)):
            cyl(0, 0, 0, .0049, .135, col, n=12)
            cyl(0, 0, .051, .0054, .031, F.grey_plastic, n=12)
            box(0, -.006, -.041, .003, .0015, .044, F.chrome, .0005)
            cyl(0, 0, -.069, .003, .006, F.silver, n=12)
            lathe(0, 0, .0675, [(.0045, 0), (.00065, .009)], F.alu, 10)
    # Stapler, with crimp plate, hinge pin, magazine and curved top.
    with group((.138, .123, 0),rot=(0,0,.04)):
        box(0, 0, .006, .042, .151, .012, F.rubber, .005)
        box(0, -.053, .0125, .031, .032, .002, F.chrome, .001)
        box(0, .055, .02, .039, .035, .027, F.grey_plastic, .003)
        cyl(0, .055, .027, .004, .043, F.alu, rot=(0,pi/2,0))
        box(0, -.004, .024, .021, .131, .01, F.alu, .002, rot=(-.047,0,0))
        loft([rrect(w,d,.013,6,z) for z,w,d in [(.031,.034,.143),(.043,.039,.15),
             (.051,.037,.143),(.054,.024,.115)]], F.black_plastic, name="Stapler hood")
    # A sealed snack bar with crimped wrapper. Printed band wraps over it.
    with group((.002,.076,0),rot=(0,0,.1)):
        box(0,0,.009,.127,.039,.018,F.flag_blue,.006)
        box(0,0,.01,.069,.0395,.019,F.cardboard,.004)
        for s in (-1,1):
            for i in range(7):
                box(s*(.062+.002*i),0,.006,.0022,.041,.0016,F.poly_blue,.0005)
        text("OAT", 0,0,.0197,.018,F.copy_paper,"Sans-Bold",rot=(0,0,0))
    # Tissue box across the back, folded edges above the slot.
    with group((-.021, .425, 0)):
        box(0,0,.028,.205,.106,.056,F.blue_board,.003)
        box(0,0,.0565,.109,.022,.001,F.panel_grey,.0003)
        for i in (-1, 0, 1):
            box(i*.019,0,.069,.065,.002,.035,F.copy_paper,.0004,rot=(i*.27,i*.21,i*.08))


def magnetic_bookmark():
    """Red book ribbon with a magnetic clasp at its origin."""
    mark("furniture", w=.046, d=.135, h=.007)
    cyl(0,0,.002,.019,.004,F.chrome,n=28)
    cyl(0,0,.004,.021,.003,F.flag_red,n=28)
    box(0,-.051,.004,.04,.105,.003,F.flag_red,.001)
    for s in (-1,1):
        box(.017*s,-.052,.00555,.0007,.095,.0002,F.pages,0)
        box(0,0,.00584,.005,.023,.0005,F.pages,0,rot=(0,0,s*.69))
    for i,letter in enumerate("K+J"):
        text(letter,0,-.041-i*.021,.00595,.018,F.pages,"Sans-Bold",rot=(0,0,0))
    for i in range(12):
        box(-.017+.0031*i,-.106,.0039,.002,.009+.005*sin(i),.0015,F.flag_red,0)


def game_tray():
    """A divided tray with wood counters, two pencils and an elastic band."""
    mark("furniture",w=.185,d=.445,h=.049)
    box(0,0,.005,.18,.44,.01,F.honey,.002)
    for s in [-1,1]:
        box(.085*s,0,.026,.01,.44,.035,F.honey,.002)
        box(0,.215*s,.026,.16,.01,.035,F.honey,.002)
    for i in [-1,0,1]:
        box(0,.105*i,.026,.16,.008,.035,F.honey,.001)
    for i in range(3):
        for s in [-1,1]:
            for j in range(2+i%2):
                x,y=.035*s+.002*sin(7*i+j),-.157+.105*i+.009*cos(5*i+j)
                cyl(x,y,.014+j*.008,.031,.008,F.red if s<0 else F.poly_blue,n=28)
                if s<0:
                    for rot in [-.7,.7]:
                        box(x,y,.0182+j*.008,.005,.035,.0004,F.pages,0,rot=(0,0,rot+j*.24))
                else:
                    ring(x,y,.017+j*.008,.013,.003,F.pages,n=18)
    for i in range(2):
        y=.137+.038*i
        cyl(.007,y,.015,.004,.12,F.honey,rot=(0,pi/2,.05*i),n=6)
        cyl(.061,y+.003*i,.015,.0046,.012,F.silver,rot=(0,pi/2,0),n=12)
        cyl(.069,y+.003*i,.015,.004,.006,F.red,rot=(0,pi/2,0),n=12)
        lathe(-.053,y-.003*i,.015,[(.004,0),(.0005,.015)],F.pages,8,rot=(0,-pi/2,0))
    ring(.013,.158,.022,.033,.0012,F.flag_red,n=24)


def combination_lock():
    """Steel shackle, brass and rubber armour, front to -Y. Four rotating
    .017 m number barrels sit on the exposed axle (kit/combination.js).
    Origin at the body centre. The door keeps its two staples."""
    mark("furniture", w=.106, d=.053, h=.109)
    tube([(-.027,0,.027),(-.027,0,.052),(-.022,0,.064),(-.012,0,.069),
          (.012,0,.069),(.022,0,.064),(.027,0,.052),(.027,0,.027)],
         .005,F.chrome,bezier=True)
    box(0,0,0,.106,.032,.072,F.grey_plastic,.006)
    for side in (-1,1):
        cyl(.027*side,0,.036,.008,.003,brass,n=24)
        box(0,-.019,side*.023+.003,.096,.027,.016,brass,.003)
        box(0,-.034,side*.023+.003,.066,.003,.006,F.black_plastic,.001)
        for j in range(10):
            box((j-4.5)*.0066,-.0358,side*.023+.003,.0013,.0008,.005,F.grey_plastic,0)
        box(.045*side,-.019,.003,.012,.028,.037,F.grey_plastic,.002)
        for k in [-1,1]:
            box(.044*side,-.0333,.003+.0017*k,.009,.001,.0018,F.keycap_light,.0003,
                rot=(0,-side*k*.4,0))
        for off in [-.026,.026]:
            cyl(.042*side,-.0328,off+.003,.0024,.001,F.chrome,(pi/2,0,0),n=12)
    cyl(0,-.022,.003,.009,.079,F.rubber,(0,pi/2,0),n=24)
    # The boot is large enough to grip and pull without disturbing a dial.
    box(0,-.007,-.034,.104,.045,.012,F.rubber,.004)
    for k in range(3):
        box(0,-.0298,-.037+k*.003,.078,.001,.001,F.grey_plastic,.0003)


def keepsake_tin(letters, lid):
    """Enamel mint tin. A separate lid hinges at (0, .046, .031)."""
    mark("furniture", w=.15, d=.10, h=.035)
    teal = material("Mint enamel", "378780", .27, .25, coat=.4)
    pink = material("Faded thread", "d99b86", .92)
    # Rolled rim with a bare aluminium inner face.
    loft([rrect(.145,.091,.014,6,0),rrect(.15,.094,.014,6,.003),
          rrect(.15,.094,.014,6,.028),rrect(.146,.09,.013,6,.028),
          rrect(.146,.09,.013,6,.002)],teal, name="Mint tin")
    loft([rrect(.146,.09,.013,6,.0021),rrect(.146,.09,.013,6,.029),
          rrect(.143,.087,.012,6,.029),rrect(.143,.087,.012,6,.003)], F.silver,
         cap=(False,True), name="Tin lining")
    # Two folded lanyards, a worn, blank contact strip and a split ring.
    for i,col in enumerate((F.flag_blue, F.red)):
        for k in range(4):
            box(-.005+.006*k, (.02 if i else -.02),.005+k*.002,.095,.026,.002,col,.0009,rot=(0,0,.031*(k-1)))
    ring(.054,.019,.012,.012,.00155,F.chrome,n=24)
    with group((-.01,.009,.012),rot=(0,0,-.14)):
        box(0,0,.0005,.114,.026,.001,F.pages,.0004)
        for i in range(4):
            box((i-1.5)*.027,0,.0012,.025,.022,.0003,F.cardboard,0)
    # The letters face up. Strands continue past the knots, to frayed ends.
    for i,col in enumerate((pink,teal,F.pages)):
        tube([(-.06,.007*i-.018,.014),(-.047,-.008,.015),(-.035,-.009,.018),
              (.033,-.009,.018),(.047,-.008,.015),(.058,-.023+i*.007,.016)],.0009,col,bezier=True)
    for s in (-1,1):
        for i,col in enumerate((pink,teal,pink)):
            ball(s*(.032+.005*i),-.009,.018,.0025,.003,.003,col,n=10)
    for i,ch in enumerate(letters):
        x = .012*(i-(len(letters)-1)/2)
        cyl(x,-.009,.018,.0059,.007,F.print_white,n=20)
        text(ch,x,-.009,.02165,.011,F.black_plastic,"Sans-Bold",rot=(0,0,0))
    for x in [-.039,.039]:
        cyl(x,.046,.031,.0027,.023,F.chrome,rot=(0,pi/2,0),n=14)
    with item(lid):
        loft([rrect(.153,.097,.014,6,.027),rrect(.153,.097,.014,6,.032),
              rrect(.149,.093,.013,6,.034)],teal, name="Tin cover")
        box(0,0,.0344,.116,.053,.0008,F.pages,.0001)
        text("MINTS",0,0,.035,.034,teal,"Serif-Bold",rot=(0,0,0))
        box(0,-.047,.028,.036,.006,.005,F.chrome,.001)
        text("2006",0,0,.0266,.023,F.pages,"Serif-Regular",rot=(pi,0,0))


def loose_sheets(count=5, *, seed=3, w=.216, h=.279, spread=.03):
    """A pile of paper somebody put down: no two sheets square to each other."""
    rnd = Random(seed)
    for i in range(count):
        box(rnd.uniform(-spread, spread)*.6, rnd.uniform(-spread, spread)*.6, .0008 + i*.0011, w, h, .001,
            F.copy_paper if i % 4 != 2 else F.pages, 0, rot=(0, 0, rnd.uniform(-spread, spread)*6))


def pencil(length=.165, m=None):
    """A six-sided pencil lying along +X, sharpened at +X, rubber at -X."""
    m = m or F.pencil_yellow
    cyl(0, 0, .0036, .0036, length, m, n=6, rot=(0, pi/2, 0))
    with group((length/2, 0, .0036), rot=(0, pi/2, 0)):
        lathe(0, 0, 0, [(0, -.001), (.0036, 0), (.0012, .0135), (0, .0135)], F.honey, 12)
        lathe(0, 0, 0, [(0, .013), (.0012, .0135), (.0003, .0185), (0, .0186)], F.black_plastic, 12)
    cyl(-length/2 - .005, 0, .0036, .0038, .011, F.silver, n=16, rot=(0, pi/2, 0))
    cyl(-length/2 - .0145, 0, .0036, .0034, .009, F.red, n=16, rot=(0, pi/2, 0))


def clipboard(title="SIGN IN", rows=9, *, filled=5, seed=6):
    """A brown hardboard clipboard lying flat, its clip at +Y, with a ruled
    sheet somebody has started filling in (scribbles, no names)."""
    rnd = Random(seed)
    box(0, 0, .0016, .23, .318, .0032, F.cardboard, .001)
    box(0, -.012, .0044, .212, .275, .0022, F.copy_paper, .0003, rot=(0, 0, .012))
    text(title, 0, .083, .0057, .017, F.black_plastic, "Sans-Bold", rot=(0, 0, .012))
    for k in range(rows):
        y = .058 - k*.021
        box(0, y, .0057, .19, .0016, .0002, F.rule_pale, 0, rot=(0, 0, .012))
        if k < filled:
            for x0, reach in ((-.088, rnd.uniform(.05, .075)), (.01, rnd.uniform(.025, .04)), (.062, .022)):
                pts, n = [], int(reach/.0045)
                for i in range(n):
                    pts.append((x0 + i*.0045, y + .003 + rnd.uniform(.0, .0075)*(i % 2) + rnd.uniform(0, .002), .0059))
                tube(pts, .0008, F.pen_blue, bezier=True)
    box(0, .146, .0078, .125, .026, .009, F.silver, .003)
    box(0, .157, .0135, .05, .016, .005, F.silver, .0022)
    cyl(0, .136, .013, .0045, .118, F.silver, n=20, rot=(0, pi/2, 0))


def tape_dispenser():
    """A weighted black desk dispenser, its cutter toward -Y."""
    side = [(-.076, .004), (-.076, .027), (-.066, .035), (-.036, .038), (-.012, .049), (.02, .062), (.05, .055), (.068, .034), (.07, .004)]
    loft([[(x, y, z) for y, z in side] for x in (-.022, -.018, .018, .022)], F.black_plastic, smooth=False, name="Tape dispenser")
    cyl(0, .024, .05, .031, .019, F.pages, n=40, rot=(0, pi/2, 0))
    cyl(0, .024, .05, .014, .048, F.keycap, n=24, rot=(0, pi/2, 0))
    box(0, -.072, .035, .024, .003, .008, F.silver, .0004, rot=(.4, 0, 0))
    box(0, -.0285, .0545, .019, .079, .0005, F.pages, 0, rot=(.42, 0, 0))


def tissue_box():
    """A flat box of tissues, one pulled half out."""
    box(0, 0, .045, .235, .118, .09, F.poly_blue, .002)
    box(0, 0, .0905, .214, .098, .0008, F.copy_paper, 0)
    cyl(0, 0, .0912, .034, .0008, F.pages, n=32)
    rnd = Random(12)
    grid = []
    for k in range(7):
        t = k/6
        row = []
        for i in range(13):
            u = i/12*2 - 1
            wide = .02 + .056*t**.8
            fold = (.0085 + .008*t)*sin(i*2.1 + 2.2*t) + rnd.uniform(-.002, .002)*t
            row.append((u*wide + .014*t*t, fold + .022*t*t, .089 + .082*t - .03*u*u*t*t + rnd.uniform(-.002, .002)*t))
        grid.append(row)
    sheet(grid, .0007, F.copy_paper, name="Tissue")
