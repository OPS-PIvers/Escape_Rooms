"""Screens, computers and their bits. The big display calls
mark("screen") so the layout check can test that its audience faces it."""


from math import cos, sin

from forms import loft, rrect
from studio import ball, box, group, mark, tube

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


def mouse(x=0.0, y=0.0):
    ball(x, y, 0.014, 0.031, 0.056, 0.019, F.grey_plastic)
    box(x, y - 0.03, 0.0285, 0.004, 0.012, 0.004, F.rubber, 0.001)


def laptop(open_=True):
    box(0, 0, 0.008, 0.32, 0.22, 0.016, F.chromebook, 0.004)
    box(0, -0.02, 0.0165, 0.27, 0.11, 0.001, F.black_plastic, 0)
    if open_:
        with group((0, 0.11, 0.016), rot=(-0.3, 0, 0)):
            box(0, 0, 0.11, 0.32, 0.008, 0.22, F.chromebook, 0.003)
            box(0, -0.0045, 0.11, 0.29, 0.001, 0.18, F.screen_dark, 0)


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
    pts = [(-0.12, -0.1, 0.03)]
    for k in range(18):
        a = k * 1.4
        pts.append((-0.14 + 0.012 * cos(a), -0.12 - k * 0.006, 0.02 + 0.012 * sin(a)))
    tube(pts + [(-0.1, -0.24, 0.005)], 0.003, F.black_plastic, bezier=True)
