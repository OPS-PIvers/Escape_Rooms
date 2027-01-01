"""The media center's large copier and duplex feeder, in metres."""
from math import pi

from forms import loft, rrect
from props import finishes as F
from props.finishes import black_plastic, grey_plastic, copy_paper as paper_white
from props.seating import caster
from studio import box, cyl, group, item, mark, material, text

gauge_white = material("Gauge white", "dcdcd8", 0.4)
status_blue = material("Status blue", "3a7bff", 0.3, emit=("3a7bff", 1.5))
start_green = material("Start green", "3fd46a", 0.3, emit=("3fd46a", 1.5))

copier_white = material("Copier white", "e6e6e2", .4, micro=330, coat=.12)
copier_dark = material("Copier charcoal", "34363a", .45, speckle=105, micro=340)
screen_glow = material("Screen glow", "172944", .22, coat=.6)


def _scanner(x):
    """Rear-hinged platen lid and duplex feeder. The original travels
    left through the separator and returns on the lower shelf."""
    with group((x, 0, 0)):
        for z, w, d, finish in ((.944,.569,.587,F.rubber),(.95,.61,.62,copier_dark),
                                (.991,.608,.618,copier_dark),(.998,.604,.614,F.grey_plastic),
                                (1.002,.587,.598,F.rubber)):
            box(0,0,z,w,d,.009,finish,.004)
        box(0,.002,.971,.61,.617,.041,copier_dark,.009)
        # A paper gauge down the front and the lip used to lift the lid.
        box(0,-.307,.972,.503,.003,.013,F.black_plastic,.001)
        for i in range(-16,17):
            box(i*.014,-.309,.97,.0009,.001,.006 if i%4==0 else .003,F.silver,0)
        for s in (-1,1):
            cyl(s*.19,.277,1.012,.022,.069,F.black_plastic,(0,pi/2,0),n=20)
        loft([rrect(w,d,r,6,z,0,-.004) for w,d,r,z in [
            (.578,.551,.035,1.006),(.59,.569,.028,1.012),
            (.587,.568,.027,1.033),(.575,.554,.036,1.04),
            (.544,.538,.044,1.044)]],copier_dark,name="Platen cover")
        box(-.015,-.287,1.019,.204,.008,.013,F.rubber,.003)
        box(-.015,-.292,1.029,.21,.016,.009,F.grey_plastic,.004)
        # The stepped return hood cantilevers over the original slot.
        loft([rrect(w,d,r,6,z,-.193,.018) for w,d,r,z in [
            (.169,.473,.023,1.04),(.1705,.4727,.0232,1.046),(.174,.4715,.025,1.060),(.178,.47,.026,1.078),
            (.1815,.461,.0305,1.1165),(.1795,.459,.0295,1.1185)]],F.grey_plastic,name="Duplex hood")
        # The cover over the feed rollers lifts off for a jam: a dark gap
        # all round, a finger scoop with a green tab in it, and its label.
        loft([rrect(.176,.4555,.028,6,z,-.193,.018) for z in (1.116,1.124)],F.black_plastic,name="Hood gap")
        loft([rrect(w,d,r,6,z,-.193,.018) for w,d,r,z in [
            (.1800,.4590,.0300,1.1210),(.1826,.4600,.0310,1.1230),(.1850,.4510,.0350,1.156),(.176,.44,.043,1.179),
            (.162,.415,.044,1.19),(.14,.393,.047,1.194)]],F.grey_plastic,name="Hood cover")
        for z in (1.064,1.076,1.088,1.100):
            box(-.19,-.2145,z,.101,.0075,.004,F.black_plastic,.001)
        box(-.193,-.2085,1.1335,.066,.0075,.0150,F.black_plastic,.003)
        box(-.193,-.2115,1.1295,.046,.0060,.0050,F.sign_green,.0015)
        with group((-.193,.018,1.1943)):
            # Which way the originals lie: a page, face up, and an arrow.
            box(.012,-.150,.0002,.030,.040,.0006,F.silver,0)
            box(.012,-.150,.0006,.027,.037,.0004,copier_dark,0)
            for k in range(4):
                box(.012,-.139-k*.0068,.0009,.018,.0016,.0003,F.silver,0)
            box(-.020,-.150,.0004,.020,.0030,.0006,F.silver,0)
            for s in (-1,1):
                box(-.0265,-.150+s*.0032,.0004,.0105,.0028,.0006,F.silver,0,rot=(0,0,s*.72))
        box(-.102,.018,1.117,.012,.362,.029,F.rubber,.003)
        cyl(-.089,.018,1.131,.005,.335,F.alu,(pi/2,0,0))
        for y in (-.057,.018,.093):
            cyl(-.089,y,1.131,.012,.044,F.rubber,(pi/2,0,0),n=24)
        box(-.101,.018,1.165,.075,.35,.028,copier_dark,.012)
        for i in range(5):
            box(-.075,.018+(i-2)*.066,1.141,.028,.012,.024,F.grey_plastic,.003)
        # Raised ribs on the lower return shelf, rubber stop at its end.
        box(.075,.018,1.045,.344,.289,.005,F.grey_plastic,.002)
        for y in range(-3,4):
            box(.074,.018+.037*y,1.048,.33,.003,.003,copier_dark,.001)
        box(.244,.018,1.054,.007,.272,.017,F.rubber,.002)
        with group((.066,.018,1.12),rot=(0,-.117,0)):
            box(0,0,0,.333,.314,.012,F.black_plastic,.005)
            box(.14,0,-.006,.088,.202,.009,F.grey_plastic,.003)
            # Five originals under the spring fingers, against the guides.
            for k in range(5):
                box(-.008+.00045*k,0,.00642+k*.00084,.279,.216,.00084,F.copy_paper,0)
            for side in (-1,1):
                box(-.041,side*.119,.009,.166,.019,.006,copier_dark,.001)
                box(-.042,side*.112,.018,.168,.006,.022,F.grey_plastic,.002)
                for i in range(5):
                    box(-.072+i*.006,side*.12,.014,.0024,.013,.004,F.silver,.0007)
                for i in range(14):
                    box(.076+i*.005,side*.12,.0066,.001,.015 if i%5==0 else .006,.001,gauge_white,0)
            # Small moulded right-angle paper stop.
            box(.144,0,.013,.01,.115,.014,F.grey_plastic,.003)


def copier(rng, tray="tray"):
    """Floor-standing four-drawer copier, facing -Y. The tray of static
    paper can be hidden in favour of kit/paperFeed.js. Live panel centred
    on (.404,-.19,1.037), tilted .55 rad about X (screen .25 x .15 m)."""
    mark("furniture", w=1.1, d=.645, h=1.2)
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
        box(mx,-.323,z1-.027,.227,.006,.03,F.rubber,.003)
        box(mx,-.331,z1-.014,.237,.022,.009,copier_dark,.0035)
        for s in (-1,1):
            box(mx+.114*s,-.331,z1-.019,.01,.021,.018,copier_dark,.003)
        box(mx+.21,-.324,zc-.018,.056,.004,.015,F.black_plastic,.001)
        box(mx+.21,-.3262,zc-.018,.052,.001,.009,gauge_white,0)
        box(mx+.19+.01*k,-.327,zc-.018,.006,.001,.009,F.frame_grey,0)
        box(mx-.222,-.323,zc,.069,.004,.028,gauge_white,.001)
        text(str(4-k)+"    "+("LEGAL" if not k else "LTR"),mx-.222,-.3256,zc,.012,F.black_plastic,"Sans-Bold")
    # The front door above the drawers, its seams, the label plate and
    # a status light.
    loft([rrect(W, D - 0.01, 0.02, 4, 0.56, mx, 0.005), rrect(W, D - 0.01, 0.02, 4, 0.84, mx, 0.005)], copier_dark, name="Copier engine")
    for x in (mx - W / 2 + 0.01, mx + W / 2 - 0.01):
        box(x, -D / 2 + 0.0, 0.7, 0.004, 0.006, 0.26, black_plastic, 0)
    box(mx, -D / 2 + 0.0, 0.575, W - 0.02, 0.006, 0.004, black_plastic, 0)
    # Replaceable media label under an aluminium rim, latch and access vents.
    box(mx-.06,-.312,.665,.135,.006,.066,F.alu,.002)
    box(mx-.06,-.315,.665,.126,.002,.057,gauge_white,.001)
    text("MC  /  01",mx-.06,-.3168,.675,.021,F.black_plastic,"Sans-Bold")
    text("PRINT     COPY     SCAN",mx-.06,-.3168,.652,.009,F.black_plastic,"Sans-Regular")
    cyl(mx-.06,-.312,.74,.009,.004,black_plastic,rot=(pi/2,0,0),n=20)
    cyl(mx-.06,-.315,.74,.005,.003,status_blue,rot=(pi/2,0,0),n=20)
    for i in range(6):
        box(mx+.21,-.312,.621+.011*i,.092,.004,.005,F.rubber,.001)
    box(mx+.2,-.313,.79,.089,.01,.028,F.rubber,.003)
    box(mx+.2,-.318,.8,.095,.022,.013,F.grey_plastic,.004)
    # The output bay: open at the front and left, paper on its floor.
    by0, by1 = -D / 2 + 0.01, -D / 2 + 0.34
    box(mx, 0.0, 0.845, W, D - 0.02, 0.01, copier_dark, 0.002)
    box(mx + W / 2 - 0.027, -.128, .895, .054, .326, .1, copier_dark, .006)
    box(mx, (by1 + D / 2) / 2 + 0.0, 0.895, W, D / 2 - by1, 0.1, copier_dark, 0.004)
    with item(tray):
        for k in range(6):
            box(mx - 0.02 + rng.uniform(-0.01, 0.01), -0.14, 0.852 + k * 0.003, 0.22, 0.29, 0.002, paper_white, 0, rot=(0, 0, rng.uniform(-0.04, 0.04)))
    _scanner(mx)
    # Vents at the back of the left side, and the bypass tray folded out
    # of it in front of them.
    for k in range(7):
        box(mx - W / 2 - 0.001, 0.18, 0.62 + k * 0.025, 0.003, 0.19, 0.008, black_plastic, 0)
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
    # The asset tag: machine number over a strip of bars.
    with group((tx, -D / 2 - 0.0008, 0.79)):
        box(0, 0, 0, 0.082, 0.0014, 0.046, F.alu, 0.0006)
        box(0, -0.0006, 0, 0.076, 0.0014, 0.04, F.label_white, 0)
        text("MC / 01", 0, -0.0016, 0.0085, 0.015, F.black_plastic, "Sans-Bold")
        for k, wide in enumerate((3, 1, 2, 1, 1, 3, 2, 1, 3, 1, 1, 2, 1, 3)):
            box(-0.0285 + k * 0.0044, -0.0014, -0.0095, 0.0009 * wide, 0.0004, 0.013, F.black_plastic, 0)
    # Touch panel on top of the tower, tilted up to the user.
    box(tx, 0.0, 0.955, T, D - 0.04, 0.03, copier_white, 0.008)
    with group((tx, -D / 2 + 0.12, 1.037), rot=(0.55, 0, 0)):
        loft([rrect(w,d,.015,6,z) for w,d,z in [
            (.28,.18,-.016),(.303,.2,-.01),(.303,.2,.01),(.298,.195,.012)]],
            black_plastic, name="Copier panel")
        box(0,.005,.012,.257,.157,.002,F.frame_grey,.001)
        box(0,.005,.013,.25,.15,.001,screen_glow,0)
        for x,button in ((.135,start_green),(-.135,F.rubber)):
            cyl(x,-.062,.013,.0085,.002,F.alu,n=24)
            cyl(x,-.062,.014,.0065,.003,button,n=24)
        for i in range(8):
            cyl(-.067+i*.006,-.084,.01215,.00135,.0005,F.rubber,n=10)
        text("SECURE RELEASE",.047,-.084,.0124,.008,gauge_white,"Sans-Bold",rot=(0,0,0))
    for x in (tx-.093,tx+.093):
        box(x,-.16,.997,.046,.122,.064,F.grey_plastic,.008)
        cyl(x,-.188,1.019,.019,.065,F.frame_grey,(0,pi/2,0),n=20)
    for i in range(13):
        box(tx,-.012+.012*i,.97,.221,.004,.002,F.grey_plastic,.0006)
    for x in (mx - 0.25, tx + 0.12):
        for y in (-0.26, 0.26):
            caster(x, y, 0.015)
