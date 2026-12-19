"""Small library and office fittings. Operator faces local +Y, z=0 at base."""
from math import cos, pi, sin, tau
from random import Random

from studio import box, brass, cyl, group, lathe, mark, material, mesh, text, tube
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


def book_truck():
    """An empty two-tier truck for holds, with raised end stops and a hand rail."""
    mark("furniture", w=.87, d=.385, h=1.0)
    for s in (-1, 1):
        x = .421*s
        for y in (-.136, .136):
            caster(.384*s, y, .056)
            cyl(.384*s, y, .101, .018, .029, F.chrome)
        box(x, 0, .48, .023, .352, .755, F.honey, .006)
        # A broad routed opening between the handles and sides.
        for y in (-.155, .155):
            box(x, y, .905, .023, .04, .114, F.honey, .005)
        box(x, 0, .97, .027, .355, .038, F.honey, .008)
        for height in (.131, .616):
            for y in (-.139, .139):
                cyl(x + .012*s, y, height, .0065, .003, brass, rot=(0, pi/2, 0))
    for z in (.121, .606):
        box(0, 0, z, .82, .342, .021, F.honey, .004)
        box(0, .158, z+.094, .82, .024, .172, F.honey, .003)
        box(0, -.163, z+.024, .82, .018, .041, F.honey, .003)
        box(0, -.155, z-.033, .819, .019, .067, F.honey, .002)


def stack(count=3, *, seed=4):
    """A pile of bound books. Each spine at the near edge, top around 3 cm per book."""
    rnd = Random(seed)
    mark("furniture", w=.26, d=.2, h=count*.03)
    for i in range(count):
        with group((-.115 + rnd.uniform(-.009, .009), -.087, .03*i+.015), rot=(0, pi/2, rnd.uniform(-.046, .046))):
            book(.03, .231-i*.003, .167, rnd.randrange(12), rng=rnd, bound=True)


def posy():
    """A glazed vase of hand-made paper flowers for a library counter."""
    mark("furniture", w=.25, d=.22, h=.33)
    glaze = material("Red ceramic", "993039", .23, coat=.52)
    stem = material("Paper leaf", "5c7841", .75)
    blue = material("Paper blue", "55a7c5", .85)
    pink = material("Paper coral", "f78f93", .82)
    gold = material("Paper saffron", "e6b141", .77)
    lathe(0, 0, 0, [(0, 0), (.05, 0), (.056, .005), (.061, .077), (.03, .14),
                    (.026, .166), (.031, .173), (.027, .176), (.022, .17), (.021, .137)], glaze, 16)
    cyl(0, 0, .145, .023, .005, stem)
    for i in range(11):
        a = i * 2.4
        x, y = .089*cos(a), .089*sin(a)
        h = .238 + ((i * 71) % 100)*.001
        tube([(0, 0, .14), (.22*x, .22*y, .18), (x, y, h)], .0022, stem, bezier=True)
        with group((x, y, h), rot=(.72, -.23, a)):
            cyl(0, 0, 0, .012, .018, gold, n=10)
            for j in range(6):
                with group(rot=(0, 0, tau*j/6)):
                    # Folded tissue petals. The cup faces partly upwards.
                    box(0, .022, .015, .024, .032, .003, [pink, F.copy_paper, blue, gold][i%4], .0008,
                        rot=(.63, .12, .03))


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
    for j in range(-4, 5):
        box(0, j*.007, .065, .125, .00035, .0002, F.red if j == 4 else F.panel_grey, 0)


def staples():
    mark("furniture", w=.08, d=.05, h=.02)
    box(0, 0, .009, .08, .05, .018, F.red, .0012)
    box(0, 0, .017, .081, .051, .006, F.flag_red, .0006)
    box(-.029, 0, .0201, .012, .05, .0003, F.copy_paper, 0)
    for i in range(-3, 4):
        box(-.029, .002*i, .0204, .008, .0007, .0002, F.black_plastic, 0)
    text("26 / 6", .007, .008, .0203, .011, F.copy_paper, "Sans-Bold", rot=(0, 0, 0))
    text("STAPLES", .007, -.009, .0203, .008, F.copy_paper, "Sans-Bold", rot=(0, 0, 0))
