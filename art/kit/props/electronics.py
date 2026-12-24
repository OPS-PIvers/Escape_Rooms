"""Screens, computers and their bits. The big display calls
mark("screen") so the layout check can test that its audience faces it."""


from math import cos, pi, sin, sqrt, tau

from forms import loft, rrect
from studio import ball, box, cyl, group, mark, material, text, tube

from props import finishes as F
from props.seating import caster


def slim_monitor(w=0.56, h=0.33, base=True, neck=0.2):
    """A modern slim monitor centred on the origin, screen to -Y: a thin
    panel with a narrow bezel and a deeper chin, a lofted back housing.
    With base=True it stands on a neck and a low plate, the screen's centre
    `neck + h / 2` above the plate's foot (pass the stand height)."""
    panel = rrect(w, h, 0.006, 3)
    loft([[(x, 0.004, z) for x, z, _ in panel], [(x, -0.0045, z) for x, z, _ in panel]], F.grey_plastic, name="Monitor panel")
    # Back housing: rings stepped back from the panel (+Y).
    secs = []
    for dy, sw, sh, r in ((0.0035, 0.92, 0.9, 0.02), (0.016, 0.78, 0.74, 0.04), (0.028, 0.52, 0.5, 0.05), (0.034, 0.36, 0.34, 0.04)):
        secs.append([(x, dy, z) for x, z, _ in rrect(w * sw, h * sh, r, 4)])
    loft(secs, F.grey_plastic, name="Monitor back")
    # Screen glass and the chin.
    box(0, -0.0045 - 0.0005, 0.006, w - 0.016, 0.001, h - 0.03, F.screen_dark, 0)
    box(0, -0.005, -h / 2 + 0.008, 0.012, 0.001, 0.003, F.alu, 0)
    if not base:
        return
    # Neck: a lofted column back from the housing, and the base plate.
    top = 0.0
    foot = -(neck + h / 2) + 0.016
    nk = []
    for z, sw, sd, yy in ((top - 0.02, 0.07, 0.03, -0.05), (top - 0.12, 0.068, 0.028, -0.075), (foot + 0.06, 0.064, 0.026, -0.085), (foot + 0.004, 0.07, 0.03, -0.075)):
        nk.append(rrect(sw, sd, 0.01, 3, z, 0, -yy))
    loft(nk, F.grey_plastic, name="Monitor neck")
    loft([rrect(0.25, 0.19, 0.06, 6, foot - 0.016, 0, 0.045), rrect(0.25, 0.19, 0.06, 6, foot - 0.006, 0, 0.045),
          rrect(0.23, 0.17, 0.05, 6, foot, 0, 0.045)], F.grey_plastic, name="Monitor base")
    # A cable dropping out of the back to the desk.
    tube([(0.03, 0.04, -0.06), (0.05, 0.12, -0.15), (0.08, 0.16, foot - 0.012)], 0.004, F.rubber, bezier=True)


def keyboard():
    """Full-size keyboard with separate keycaps (main block, arrows,
    number pad) on a low wedge, keys toward -Y rows."""
    u = 0.019
    rows = [
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
        [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5],
        [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25],
        [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75],
        [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25],
    ]
    width = 15 * u + 0.6 * u + 4 * u
    loft([rrect(width + 0.024, 5 * u + 0.03, 0.008, 3, 0.0), rrect(width + 0.024, 5 * u + 0.03, 0.008, 3, 0.012),
          rrect(width + 0.016, 5 * u + 0.022, 0.006, 3, 0.016)], F.grey_plastic, name="Keyboard case")
    x0 = -width / 2
    for r, keys in enumerate(rows):
        y = (2 - r) * u  # top row furthest back (+Y)
        x = x0
        for k in keys:
            box(x + k * u / 2, y, 0.021, k * u - 0.003, u - 0.003, 0.008, F.keycap, 0.0015)
            x += k * u
    # Function row above, the number pad to the right.
    for c in range(13):
        box(x0 + u / 2 + c * u * 1.15, 3.2 * u, 0.0195, u - 0.004, 0.012, 0.006, F.keycap_light, 0.0015)
    px = x0 + 15.6 * u
    for r in range(5):
        for c in range(4):
            if r == 4 and c == 1:
                continue
            kw = 2 if (r == 4 and c == 0) else 1
            box(px + (c + kw / 2) * u - (u / 2 if kw == 2 else 0) + (u / 2 if kw == 2 else 0), (2 - r) * u, 0.021, kw * u - 0.003, u - 0.003, 0.008, F.keycap, 0.0015)


def slim_keyboard(w=0.29, d=0.11):
    """A slim wireless keyboard, keys toward a user at -Y: a thin rounded
    deck, rows of low chiclet keys with a wide space bar, a lighter
    battery bar along the back."""
    loft([rrect(w - 0.004, d - 0.004, 0.008, 3, 0.0), rrect(w, d, 0.01, 3, 0.002), rrect(w, d, 0.01, 3, 0.008)], F.grey_plastic, name="Slim keyboard")
    box(0, d / 2 - 0.012, 0.0095, w - 0.03, 0.012, 0.003, F.black_plastic, 0.0015)
    # Every row is 14.5 keys wide, and the five of them fill the deck.
    u = (w - 0.02) / 14.5
    v = min(u * 0.95, (d - 0.026) / 5)
    y0 = d / 2 - 0.02 - v / 2
    for r, keys in enumerate(([1] * 13 + [1.5], [1.5] + [1] * 13, [1.75] + [1] * 11 + [1.75], [2.25] + [1] * 10 + [2.25], [1.25, 1, 1.25, 7.5, 1.25, 1, 1.25])):
        x = -sum(keys) * u / 2
        for k in keys:
            box(x + k * u / 2, y0 - r * v, 0.0092, k * u - 0.003, v - 0.003, 0.0018, F.keycap, 0.0008)
            x += k * u


def print_server(label="PRINT"):
    """A shelf-height print station. The LCD's glass faces -Y at y=.0295."""
    mark("furniture", w=.82, d=.276, h=.30)
    beige = material("Beige plastic", "cfc4a8", .5)
    green = F.power_led
    amber = material("Link LED", "ffb020", .3, emit=("ffb020",3.0))
    face = (pi/2,0,0)
    with group((-.175,0,0)):
        for x in (-.161,.161):
            for y in (-.082,.082):
                cyl(x,y,.005,.013,.01,F.rubber,n=12)
        box(0,0,.086,.39,.22,.152,beige,.007)
        box(0,-.111,.085,.386,.012,.141,beige,.005)
        # Recessed CD drive and eject button, air intakes and power switch.
        box(-.09,-.118,.119,.17,.004,.038,F.panel_grey,.002)
        box(-.09,-.121,.119,.166,.003,.034,beige,.001)
        box(-.096,-.123,.124,.147,.002,.014,F.laminate_grey,.001)
        box(-.032,-.124,.108,.021,.002,.005,F.panel_grey,.002)
        for i in range(20):
            box(-.172+.0084*i,-.118,.053,.004,.002,.036,F.grey_plastic,.001)
        cyl(.153,-.12,.058,.017,.009,F.panel_grey,rot=face,n=24)
        cyl(.153,-.125,.058,.014,.003,beige,rot=face,n=24)
        cyl(.117,-.119,.062,.004,.004,green,rot=face,n=12)
        box(.082,-.119,.123,.129,.003,.033,F.pages,.001,rot=(0,.034,0))
        text(label,.082,-.121,.123,.022,F.keycap,"Sans-Bold",rot=(pi/2,.034,0))
        # Network adapter with separate status lamps and plugged-in cabling.
        with group((-.015,.001,.162),rot=(0,0,.054)):
            box(0,0,.024,.188,.136,.048,F.frame_grey,.004)
            box(0,-.068,.023,.178,.005,.036,F.black_plastic,.002)
            for i in range(7):
                box(-.073+i*.014,-.071,.023,.005,.002,.005,green if i in (0,2) else amber if i == 6 else F.keycap_light,0)
        for i,wire in enumerate((F.grey_plastic,F.poly_blue)):
            tube([(-.066+i*.084,.069,.18),(.025+i*.048,.108,.194),
                  (.152,.125,.171-i*.018),(.07,.111,.122-i*.026)],.004,wire,bezier=True)
    with group((.252,.035,.184)):
        slim_monitor(.365,.24,base=False)
        box(0,.049,-.106,.056,.032,.145,F.grey_plastic,.003)
        box(0,.055,-.177,.194,.087,.014,F.black_plastic,.006)
        cyl(.155,-.005,-.11,.0027,.003,green,rot=face,n=12)
    with group((.248,-.068,0),rot=(0,0,-.015)):
        slim_keyboard(.315,.1)
    tube([(.163,-.022,.006),(.13,.042,.008),(.069,.071,.026),(.086,.114,.113),
          (.229,.115,.143),(.245,.067,.138)],.003,F.rubber,bezier=True)
    tube([(.298,.068,.134),(.186,.124,.099),(-.042,.129,.059),
          (-.08,.111,.059)],.004,F.grey_plastic,bezier=True)


def mouse(x=0.0, y=0.0):
    """A mouse for a user at -Y (like keyboard()): an egg-shaped shell that
    rises toward the palm at the back, the wheel and the split between
    the buttons at the front, +Y end, pointing away from the person."""
    secs = []
    for z, w, d, cy in ((0.0, 0.054, 0.098, 0.0), (0.004, 0.06, 0.106, 0.0), (0.014, 0.062, 0.108, -0.002), (0.024, 0.054, 0.094, -0.008),
                        (0.031, 0.04, 0.068, -0.014), (0.035, 0.018, 0.032, -0.018)):
        secs.append(rrect(w, d, min(w, d) / 2 - 0.0005, 6, z, 0, cy))
    with group((x, y, 0)):
        loft(secs, F.grey_plastic, name="Mouse")
        box(0, 0.02, 0.029, 0.006, 0.016, 0.006, F.rubber, 0.0015)
        box(0, 0.04, 0.0235, 0.0012, 0.018, 0.004, F.rubber, 0, rot=(-0.35, 0, 0))


def laptop(open_=True, lid=0.3, body=None, pad=None):
    """A thin laptop centred on the origin, keyboard toward the user at -Y
    and the hinge at +Y: a rounded base with chiclet keycaps, a recessed
    trackpad and a hinge barrel. Open, the lid leans `lid` radians back
    from upright, its screen in a bezel facing -Y. Closed (open_=False)
    the lid lies on the base with a seam, a front notch and a logo.
    body and pad default to the Chromebook greys."""
    body = body or F.chromebook
    pad = pad or F.grey_plastic
    w, d, t = 0.32, 0.22, 0.016
    # Its sides come straight down: a rounded underside left a sliver in
    # which only some of the table's light samples fell, a row of smudges.
    loft([rrect(w, d, 0.012, 3, 0.0), rrect(w, d, 0.012, 3, t)], body, name="Laptop base")
    # The hinge barrel along the back edge.
    with group((0, d / 2 - 0.006, t)):
        loft([[(z, y, x) for x, y, z in rrect(0.012, 0.012, 0.0055, 4, -0.11)], [(z, y, x) for x, y, z in rrect(0.012, 0.012, 0.0055, 4, 0.11)]], F.black_plastic, name="Laptop hinge")
    # A closed lid hides the keyboard and the trackpad completely.
    if open_:
        # Chiclet keys: a function row, four rows and a row with the space bar.
        u = 0.0188
        top = t + 0.0012
        y0 = 0.072
        for c in range(14):
            box(-6.5 * u + c * u, y0, top, u - 0.004, 0.009, 0.0016, F.keycap, 0.0008)
        for r, keys in enumerate(([1] * 13 + [1.5], [1.5] + [1] * 13, [1.75] + [1] * 11 + [1.75], [2.25] + [1] * 10 + [2.25])):
            x = -sum(keys) * u / 2
            for k in keys:
                box(x + k * u / 2, y0 - 0.016 - r * u, top, k * u - 0.0035, u - 0.0035, 0.0016, F.keycap, 0.0008)
                x += k * u
        x = -7 * u
        for k in (1, 1, 1, 1.25, 5, 1.25, 1, 1, 1):
            if x + k * u <= 7 * u + 0.0001:
                box(x + k * u / 2, y0 - 0.016 - 4 * u, top, k * u - 0.0035, u - 0.0035, 0.0016, F.keycap, 0.0008)
            x += k * u
        # The trackpad, set a hair into the palm rest.
        loft([rrect(0.105, 0.062, 0.006, 3, t - 0.0004, 0, -0.072), rrect(0.105, 0.062, 0.006, 3, t + 0.0002, 0, -0.072)], pad, name="Trackpad")
        with group((0, d / 2 - 0.006, t), rot=(-lid, 0, 0)):
            lp = rrect(w, d - 0.006, 0.01, 3)
            loft([[(x, 0.003, z + (d - 0.006) / 2 + 0.002) for x, z, _ in lp], [(x, -0.0025, z + (d - 0.006) / 2 + 0.002) for x, z, _ in lp]], body, name="Laptop lid")
            box(0, -0.0028, (d - 0.006) / 2 + 0.008, w - 0.016, 0.0008, d - 0.036, F.black_plastic, 0)
            box(0, -0.0034, (d - 0.006) / 2 + 0.009, w - 0.03, 0.0006, d - 0.05, F.screen_dark, 0)
            box(0, -0.0034, d - 0.016, 0.004, 0.0006, 0.004, F.grey_plastic, 0)
    else:
        loft([rrect(w, d - 0.004, 0.012, 6, t + 0.0015, 0, -0.002), rrect(w, d - 0.004, 0.012, 6, t + 0.0066, 0, -0.002), rrect(w - 0.003, d - 0.007, 0.0105, 6, t + 0.008, 0, -0.002)], body, name="Laptop lid")
        box(0, -d / 2 + 0.001, t + 0.004, 0.05, 0.006, 0.003, F.black_plastic, 0.001)
        ball(0, 0.01, t + 0.0082, 0.012, 0.012, 0.0006, F.alu, n=40)


def charging_device():
    """A closed Chromebook racked on its side, long axis along +Y, z=0
    on the shelf. A right-angle charging cable runs to a socket behind it."""
    mark("furniture",w=.026,d=.32,h=.22)
    with group((-.012,.02,.11),rot=(pi/2,0,pi/2)):
        laptop(open_=False)
    # Rubber skid pads, recessed ports, reset hole and charging LED.
    for z in (.028,.192):
        for y in (-.107,.147):
            box(-.012,y,z,.002,.017,.006,F.rubber,.0008)
    for z,h in ((.083,.013),(.107,.009)):
        box(-.002,-.1402,z,.007,.001,h+.002,F.alu,.0004)
        box(-.002,-.1409,z,.0045,.0008,h,F.rubber,.0004)
    cyl(-.002,-.1403,.154,.0013,.001,F.rubber,(pi/2,0,0),n=10)
    box(-.002,-.1404,.167,.0035,.001,.005,F.power_led,.0004)
    box(-.003,-.149,.183,.011,.018,.013,F.black_plastic,.002)
    cyl(-.003,-.154,.193,.0037,.012,F.rubber,n=12)
    tube([(-.003,-.154,.197),(-.003,-.144,.24),(.008,-.075,.278),(.008,.059,.288),
          (-.006,.218,.26),(0,.275,.214)],.0023,F.rubber,bezier=True)
    box(0,.281,.214,.014,.019,.013,F.black_plastic,.001)


def display():
    """Interactive flat panel on a mobile stand: two posts, a base with
    casters and a shelf. The screen faces -Y. The game draws on 'screen'."""
    mark("screen", w=1.93, h=1.11, z=1.3)
    sw, sh = 1.93, 1.11
    zc = 1.3
    box(0, 0, zc, sw + 0.03, 0.08, sh + 0.03, F.black_plastic, 0.01)
    box(0, -0.041, zc, sw - 0.02, 0.002, sh - 0.02, F.screen_dark, 0)
    box(0, -0.045, zc - sh / 2 - 0.003, 0.08, 0.004, 0.012, F.alu, 0.001)
    for s in (-1, 1):
        box(s * 0.35, 0.08, 0.8, 0.06, 0.04, 1.5, F.black_plastic, 0.006)
        box(s * 0.35, 0.04, 0.05, 0.08, 0.7, 0.05, F.black_plastic, 0.006)
        for y in (-0.28, 0.36):
            caster(s * 0.35, y)
    box(0, 0.08, 0.95, 0.76, 0.04, 0.06, F.black_plastic, 0.006)
    box(0, -0.12, 0.5, 0.7, 0.35, 0.02, F.black_plastic, 0.004)
    # A tangle of cables down one post.
    tube([(0.34, 0.1, zc - 0.4), (0.37, 0.14, 0.7), (0.4, 0.12, 0.3), (0.5, 0.3, 0.004)], 0.006, F.rubber, bezier=True)


def desk_phone(body=None, screen=None, cord_back=False):
    """A grey VoIP desk phone: a sloped body with a colour screen and a
    key grid, the handset in its cradle on the left, a coiled cord.
    body and screen default to the shared phone finishes. cord_back
    coils the cord behind the body instead of out in front, for a phone
    on a narrow shelf."""
    body = body or F.phone_grey
    screen = screen or F.phone_screen
    with group(rot=(0.32, 0, 0)):
        loft([rrect(0.2, 0.2, 0.02, 4, 0), rrect(0.2, 0.2, 0.02, 4, 0.03), rrect(0.18, 0.18, 0.018, 4, 0.04)], body, name="Phone body")
        box(0.03, -0.01, 0.041, 0.085, 0.055, 0.001, screen, 0)
        for r in range(4):
            for c in range(3):
                box(0.0 + c * 0.024, -0.08 + r * 0.016 - 0.0, 0.041, 0.016, 0.01, 0.003, F.keycap, 0.001)
    loft([rrect(0.05, 0.21, 0.018, 4, 0.03, -0.12, 0.0), rrect(0.05, 0.21, 0.018, 4, 0.065, -0.12, 0.0)], body, name="Handset")
    if cord_back:
        # Out of the handset's back end, coiled along the back of the
        # body, into the base.
        pts = [(-0.12, 0.1, 0.03)]
        for k in range(18):
            a = k * 1.4
            pts.append((-0.115 + k * 0.006, 0.112 + 0.009 * cos(a), 0.016 + 0.009 * sin(a)))
        tube(pts + [(0.0, 0.1, 0.012)], 0.003, F.black_plastic, bezier=True)
        return
    # From the end of the handset, round in a loose loop on the desk and
    # back into the front of the base.
    coil([(-0.12, -0.104, 0.05), (-0.128, -0.15, 0.02), (-0.115, -0.2, 0.0105), (-0.066, -0.222, 0.0105),
          (-0.022, -0.19, 0.0105), (-0.012, -0.142, 0.0125), (-0.012, -0.1, 0.014)])


def coil(path, r=0.0068, wire=0.0024, pitch=0.0072, m=None):
    """A curly cord along `path`, straight for a centimetre at each end."""
    run = []
    for i in range(len(path) - 1):
        p0, p1, p2, p3 = path[max(i - 1, 0)], path[i], path[i + 1], path[min(i + 2, len(path) - 1)]
        for k in range(24):
            u = k / 24
            run.append([0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)
                        for a, b, c, d in zip(p0, p1, p2, p3)])
    run.append(list(path[-1]))
    far = [0.0]
    for p, q in zip(run, run[1:]):
        far.append(far[-1] + sqrt(sum((v - w) ** 2 for v, w in zip(p, q))))
    pts, step, i = [], pitch / 7, 0
    for k in range(int(far[-1] / step) + 1):
        at = k * step
        while i < len(far) - 2 and far[i + 1] < at:
            i += 1
        u = (at - far[i]) / max(1e-9, far[i + 1] - far[i])
        p = [v + (w - v) * u for v, w in zip(run[i], run[i + 1])]
        t = [w - v for v, w in zip(run[i], run[i + 1])]
        size = sqrt(sum(v * v for v in t)) or 1
        t = [v / size for v in t]
        flat = sqrt(t[0] ** 2 + t[1] ** 2) or 1e-6
        side = (-t[1] / flat, t[0] / flat, 0)
        up = (t[1] * side[2] - t[2] * side[1], t[2] * side[0] - t[0] * side[2], t[0] * side[1] - t[1] * side[0])
        grow = r * min(1, at / 0.012, (far[-1] - at) / 0.012)
        a = tau * at / pitch
        pts.append(tuple(p[n] + grow * (cos(a) * side[n] + sin(a) * up[n]) for n in range(3)))
    tube(pts, wire, m or F.black_plastic)


def barcode_scanner(cable=None):
    """A hands-free scanner looking down over the desk toward -Y: a weighted
    foot, a curved neck and a rounded head with a dark window set into it.
    `cable` is the way its lead runs, from the back of the foot."""
    loft([rrect(0.092 * k, 0.108 * k, 0.045 * k, 9, z) for z, k in
          ((0, 0.97), (0.003, 1), (0.012, 1), (0.018, 0.95), (0.0215, 0.84), (0.023, 0.6))], F.black_plastic, name="Scanner foot")
    # The neck leans back, then brings the head forward over the book.
    neck = []
    for k in range(11):
        u = k / 10
        y = 0.022 + 0.026 * sin(pi * u) - 0.012 * u
        neck.append([(x, y + v * 0.8, 0.02 + 0.105 * u) for x, v, _ in rrect(0.034 - 0.006 * sin(pi * u), 0.026, 0.011, 6)])
    loft(neck, F.black_plastic, name="Scanner neck")
    with group((0, 0.004, 0.148), rot=(-0.5, 0, 0)):
        loft([[(x, y, z) for x, z, _ in rrect(0.074 * k, 0.05 * k, 0.02 * k, 9)] for y, k in
              ((-0.046, 0.86), (-0.045, 0.94), (-0.041, 0.985), (-0.03, 1), (0.012, 0.98), (0.03, 0.9), (0.04, 0.74), (0.045, 0.5))],
             F.black_plastic, name="Scanner head")
        loft([[(x, y, z) for x, z, _ in rrect(0.056 * k, 0.034 * k, 0.012 * k, 7)] for y, k in ((-0.0455, 1), (-0.0468, 1), (-0.0468, 0.9), (-0.0462, 0.88))],
             F.grey_plastic, name="Scanner bezel")
        loft([[(x, y, z) for x, z, _ in rrect(0.049, 0.027, 0.009, 7)] for y in (-0.0455, -0.0464)],
             F.scanner_window, name="Scanner window")
        box(0, -0.0466, 0, 0.036, 0.0005, 0.0012, F.second_red, 0)
        cyl(0, 0.0, 0.0252, 0.0022, 0.0012, F.gilt, n=12)
    if cable:
        tube([(0, 0.05, 0.009), *cable], 0.0022, F.rubber, bezier=True)
