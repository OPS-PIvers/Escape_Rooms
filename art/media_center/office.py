"""The staff office you can walk into, from the teacher's photos of his own:
a white U-shaped desk under a grey overhead hutch on the north wall, two
monitors on an arm, a desk phone, a mesh task chair and a guest chair, two
painted Don Quixote boards, a signed class banner on the back wall, roller
shades on the window and a puffer jacket on a hook behind the door.

Turned frame (see shared.py): x runs north along the office fronts, y
runs west into the office. The room is x 4.085..7.6 (partition faces),
y 6.2 (inside of the front wall) .. STUDY_Y (back wall), with two windows
side by side in the front wall. The door is in the front wall's south
end, hinged on its south jamb, and swings in against the south wall.
stage.py builds the whole office MY_MOVE along x."""

from math import atan2, cos, pi, sin, tau
from mathutils import Vector
from pathlib import Path

from forms import loft, rrect, sheet, spline
from props.decor import canvas, light_switch, puffer_jacket
from props import workspace, decor, finishes as F
from props.electronics import desk_phone as phone, keyboard, laptop, mouse, slim_keyboard, slim_monitor
from props.seating import task_chair
from studio import ball, box, cyl, group, item, lathe, mark, material, mesh, plane, ring, text, tube

from layout import UV, print_uv
from shared import (
    MY_DOOR,
    MY_MOVE,
    MY_OFFICE,
    ROOM_B,
    OPEN_H,
    PART,
    STUDY_Y,
    WALL,
    Y1,
    alu,
    atlas,
    black_plastic,
    cardboard,
    chrome,
    laminate,
    laminate_grey,
    paint,
    rubber,
    screen_dark,
    silver,
)

# Partition faces. Room B ends at 3.05 in the plan; the partition between
# it and this office is centred between them (shell.front), so its face
# lands here once the office is moved MY_MOVE.
X0 = (ROOM_B[1] + MY_OFFICE[0] + MY_MOVE) / 2 + PART / 2 - MY_MOVE  # south
X1 = MY_OFFICE[1]  # north partition face
YF = Y1 + WALL  # inside face of the front wall
YB = STUDY_Y  # back wall
TOP = 0.74  # desk height
D = 0.7  # depth of the run under the hutch
DL = 0.65  # depth of the leg and the peninsula
# The U: a run under the hutch along the north wall, a leg along the back
# wall and a peninsula parallel to the window wall, with room between it
# and the window for the guest chair, and the door's swing clear of it.
RUN = (X1 - D, X1, 6.85, YB)
LEG = (X1 - 2.75, X1 - D, YB - DL, YB)
PEN = (X1 - 2.2, X1 - D, 6.85, 6.85 + DL)
DOOR_HINGE = (MY_DOOR[0] + 0.003, Y1 + 0.03)  # the door's hinge line
SWITCH = (X0, 7.32, 1.22)  # light switch on the south wall, past the open door

# A darker grey laminate for the panels deep under the desk, whose light is spread
# further (stage.py softness).
laminate_shade = material("Fog laminate, under the desk", "a6a6a1", 0.42)
hutch_grey = material("Hutch grey", "c3c4c2", 0.38)
tack = material("Grey tack fabric", "a7a9a8", 0.92, speckle=80)
paper = material("Copy paper", "f4f4f0", 0.7)
legal = material("Legal pad", "f3e9b8", 0.7)
rule = material("Pad ruling", "a9bccb", 0.7)
margin = material("Pad margin", "cf8f86", 0.7)
laptop_silver = material("Laptop silver", "b9bbbe", 0.32, 0.6)
laptop_pad = material("Trackpad", "a9abae", 0.3, 0.5)
phone_grey = material("Phone graphite", "3b3d41", 0.42)
screen_glow_dim = material("Phone screen", "5d86c4", 0.2, emit=("7fa8e8", 0.6))
frame_oak = material("Frame maple", "c9a372", 0.5)
maroon = material("Maroon mug", "6e1f2a", 0.3, coat=0.4)
teal = material("Teal tumbler", "3f8f99", 0.35)
dad_white = material("White cup", "f2f1ec", 0.3, coat=0.3)
sign_red = material("Nub red", "c8262b", 0.4)
highlighter = material("Highlighter yellow", "f2e43a", 0.4)
navy = material("Navy tumbler", "22344f", 0.3, 0.6)
liner = material("Bin liner", "cfd2d2", 0.35, coat=0.3)
shade = material("Shade fabric", "e7e6e0", 0.8, speckle=40)
plate = material("Switch plate", "f1f0ea", 0.35)


def top(x0, x1, y0, y1):
    # Its rounded edge is let into the wall it stands against: left outside,
    # it caught the light as a dashed line.
    back, side = (0.005 if near else 0 for near in (x1 == X1, y1 == YB))
    box((x0 + x1 + back) / 2, (y0 + y1 + side) / 2, TOP - 0.015, x1 + back - x0, y1 + side - y0, 0.03, laminate, 0.004)
    with group(((x0 + x1) / 2, (y0 + y1) / 2, 0)):
        mark("table", w=x1 - x0, d=y1 - y0, h=TOP)


def post(x, y):
    """Round grey leg with a little foot, at a free corner of the desk."""
    cyl(x, y, (TOP - 0.03) / 2, 0.032, TOP - 0.03, silver)
    cyl(x, y, 0.006, 0.045, 0.012, silver)


DRAWERS = ((0.6, 0.15), (0.44, 0.15), (0.18, 0.33))  # (centre z, height)
# The fronts, 4 mm apart: any wider and the folders show through the gap.
FRONTS = ((0.5995, 0.155), (0.4415, 0.153), (0.187, 0.348))
PULL = 0.28  # how far a drawer slides out (assets/js/media/view.js)
manila = material("Manila folder", "e3cf9a", 0.75)
folder_green = material("Hanging folder", "3f6b45", 0.6)
cork = material("Eraser pink", "e59aa0", 0.7)


def drawer_things(k, h):
    """What is in each drawer, in the drawer's own frame (front at -Y)."""
    if k % 3 == 2:
        # File drawer: green hanging folders on rails, manila tabs up.
        for j in range(9):
            y = -0.21 + j * 0.045
            box(0, y, h / 2 - 0.05 + 0.02, 0.3, 0.004, h - 0.1, folder_green, 0.001)
            box(-0.09 + 0.09 * (j % 3), y + 0.006, h - 0.07, 0.07, 0.003, 0.03, manila, 0.001)
            box(0.02 * ((j * 7) % 3 - 1), y + 0.012, h / 2 - 0.08, 0.28, 0.003, h - 0.18, manila, 0.001)
        return
    if k % 3 == 0:
        # Top drawer: a divided tray of pens, clips and sticky pads.
        box(0, -0.12, 0.022, 0.3, 0.2, 0.012, black_plastic, 0.003)
        for j in range(3):
            box(-0.1 + j * 0.1, -0.12, 0.034, 0.006, 0.19, 0.03, black_plastic, 0.002)
        for j, col in enumerate(("1f3f8a", "c23b31", "111111", "1f3f8a")):
            cyl(-0.12 + j * 0.012, -0.12, 0.036, 0.005, 0.14, material(f"Pen {col}", col, 0.4), rot=(pi / 2, 0, 0.05 * j))
        for j, col in enumerate(("f7e46a", "f29ab8", "8fd6ef")):
            box(0.0 + 0.004 * j, -0.17 + 0.05 * j, 0.034 + 0.008 * j, 0.076, 0.076, 0.008, material(f"Sticky pad {col}", col, 0.7), 0.001)
        box(0.12, -0.15, 0.036, 0.05, 0.03, 0.02, cork, 0.004)
        for j in range(5):
            box(0.1 + 0.01 * j, -0.07, 0.03, 0.008, 0.03, 0.003, silver, 0.001)
        box(0, 0.08, 0.04, 0.05, 0.16, 0.05, black_plastic, 0.01)  # stapler
        return
    # The AV kit rests on ruled cards in the rear pedestal. These surfaces
    # sit just above the drawer floor at local .004.
    with group((-.08,-.13,.0002)):
        workspace.index_cards()
    with group((.07,-.17,.004)):
        workspace.staples()
    with group((-.018,.037,.004),rot=(0,0,.26)):
        workspace.spliced_cord()
    with group((.08,-.063,.004)):
        cup(0,0,.039,.088,dad_white)
        tube([(.034,0,.072),(.061,0,.076),(.062,0,.037),(.035,0,.027)],.004,dad_white,bezier=True)
        ring(0,0,.087,.0375,.00185,dad_white)
        ring(0,0,.019,.035,.003,maroon)
        cyl(0,0,.012,.034,.002,maroon)


def pedestal(x, y, rot, first):
    """Three-drawer pedestal (box, box, file) hung under the top, fronts
    to local -Y. The carcass is open at the front; each drawer is its own
    piece, `office-drawer-<n>`, and slides out PULL along local -Y."""
    with group((x, y, 0), rot=(0, 0, rot)):
        for sx in (-1, 1):
            box(sx * 0.19, 0, 0.36, 0.02, 0.55, 0.66, laminate_grey, 0.003)
        box(0, 0.265, 0.36, 0.36, 0.02, 0.66, laminate_grey, 0.002)
        box(0, 0, 0.012, 0.36, 0.55, 0.012, laminate_grey, 0.002)
        box(0, 0, 0.68, 0.36, 0.55, 0.02, laminate_grey, 0.002)
        box(0, -0.27, 0.015, 0.38, 0.01, 0.03, black_plastic, 0.002)
        for j, (z, h) in enumerate(DRAWERS):
            k = first + j
            b = z - h / 2 + 0.008  # drawer box bottom
            # A rail between the drawers, so the gap over a front shows steel.
            box(0, -0.262, z + h / 2 - 0.006, 0.36, 0.012, 0.018, black_plastic, 0)
            with item(f"office-drawer-{k}"):
                box(0, -0.279, FRONTS[j][0], 0.39, 0.012, FRONTS[j][1], laminate_grey, 0.003)
                box(0, -0.29, z + h / 2 - 0.035, 0.16, 0.012, 0.014, alu, 0.003)
                side = h - 0.03
                for sx in (-1, 1):
                    box(sx * 0.166, -0.03, b + side / 2, 0.01, 0.48, side, paint, 0.002)
                box(0, 0.205, b + side / 2, 0.32, 0.01, side, paint, 0.002)
                box(0, -0.03, b + 0.005, 0.32, 0.48, 0.008, paint, 0.002)
                with group((0, 0, b + 0.005)):
                    drawer_things(k, side)


HINGE = 1.945  # top front edge of the hutch's flipper doors


def bin_things(k, yc, w):
    """Binders, a box of tissues and printer paper on the bin floors."""
    z = 1.53
    cols = (("2d4f8f", "f0efe9", "b8322c", "2d4f8f", "3a7a4a", "222222"), ("f0efe9", "e2b93b", "2d4f8f", "6c4a8a"))[k]
    y = yc - w / 2 + 0.06
    names = (("MANUALS A-K", "MANUALS L-Z", "REPAIRS", "WARRANTIES", "CAMERAS", "CABLES"), ("VENDORS", "TRAINING", "PROJECTORS", "TABLETS"))[k]
    for j, (col, name) in enumerate(zip(cols, names)):
        t = 0.045 + 0.02 * (j % 2)
        with group((X1 - 0.17, y + t / 2, z)):
            standing_binder(material(f"Binder {col}", col, 0.45), t, name)
        y += t + 0.004
    if k == 0:
        box(X1 - 0.17, yc + w / 2 - 0.16, z + 0.03, 0.22, 0.28, 0.06, paper, 0.002)
        box(X1 - 0.17, yc + w / 2 - 0.16, z + 0.09, 0.22, 0.28, 0.06, material("Ream wrapper", "e9e4d6", 0.6), 0.002)
    else:
        box(X1 - 0.2, yc + w / 2 - 0.2, z + 0.06, 0.24, 0.12, 0.12, material("Tissue box", "8fb6c9", 0.6), 0.006)
        box(X1 - 0.2, yc + w / 2 - 0.2, z + 0.125, 0.06, 0.04, 0.02, paper, 0.004)


def hutch():
    """Two flipper-door bins on the north wall over the run, a grey tack
    board under them on slotted standards, the bell schedule taped on."""
    y0, y1 = RUN[2] + 0.05, YB - 0.02
    mid = (y0 + y1) / 2
    w = (y1 - y0) / 2
    # The bins sit high (tops near 2 m) and stand almost half a metre tall.
    # Each is open at the front behind a flipper door, `office-hutch-<k>`,
    # that lifts on a hinge along its top edge and slides back in over
    # the binders (assets/js/media/view.js).
    for k in range(2):
        yc = y0 + w * (k + 0.5)
        x = X1 - 0.19
        box(x, yc, 1.97, 0.38, w - 0.01, 0.02, hutch_grey, 0.006)
        box(x, yc, 1.515, 0.38, w - 0.01, 0.03, hutch_grey, 0.006)
        for sy in (-1, 1):
            box(x, yc + sy * (w / 2 - 0.014), 1.74, 0.38, 0.018, 0.48, hutch_grey, 0.004)
        box(X1 - 0.01, yc, 1.74, 0.02, w - 0.03, 0.44, hutch_grey, 0.002)
        # Laps up behind the door's lower edge, so no binder shows in the gap.
        box(X1 - 0.362, yc, 1.5545, 0.02, w - 0.03, 0.049, hutch_grey, 0.004)
        bin_things(k, yc, w)
        with item(f"office-hutch-{k}"):
            # 3 mm of air each side: more showed a black slit from the desk.
            box(X1 - 0.385, yc, HINGE - 0.187, 0.02, w - 0.052, 0.386, hutch_grey, 0.004)
            cyl(X1 - 0.397, yc, HINGE - 0.34, 0.012, 0.01, chrome, rot=(0, pi / 2, 0))
            if k == 1:
                with group((X1 - 0.398, y0 + w * 1.5 - 0.1, HINGE - 0.17), rot=(0, 0, -pi / 2)):
                    plane((0, 0, 0), 0.2, 0.27, atlas, UV["schedule"])
    # Tack board and standards.
    # The board runs a few millimetres into the corner: a gap there drew as
    # a dotted line from across the room.
    box(X1 - 0.012, (y0 + YB + 0.006) / 2, 1.2, 0.02, YB + 0.006 - y0, 0.58, tack, 0.004)
    for y in (y0 + 0.02, mid, y1 - 0.02):
        box(X1 - 0.008, y, 1.31, 0.016, 0.025, 1.12, silver, 0.003)
    # Sticky notes and a photo pinned to the board: their own piece that
    # casts no shadow, so the board's coarse light chart round them
    # doesn't smudge dark.
    with item("office-notes"):
        for k, (dy, dz, col) in enumerate(((0.3, 0.15, "f7e46a"), (0.58, 0.08, "f4f4ee"), (0.95, 0.12, "f7e46a"))):
            box(X1 - 0.024, y0 + dy, 1.2 + dz, 0.002, 0.08, 0.08, material(f"Sticky {k}", col, 0.7), 0)
            with group((X1 - 0.0255, y0 + dy, 1.2 + dz), rot=(0, 0, -pi / 2)):
                pen = material("Blue pen", "1d3468", 0.6)
                for row, line in enumerate((("return the", "2 tripods", "to gym!"), ("heater:", "work order", "is in"), ("Book Club", "Fri, lunch", "snacks??"))[k]):
                    text(line, 0, 0, 0.022 - 0.021 * row, 0.02, pen, HAND)
        with group((X1 - 0.024, y0 + 0.4, 1.18), rot=(0, 0, -pi / 2)):
            plane((0, 0, 0), 0.09, 0.13, atlas, print_uv(1))


HAND = str(Path(__file__).parent / "fonts/patrick-hand-latin-400-normal.woff")


def lock_screen(w, d):
    """A computer left locked: a padlock and a line of type on navy."""
    box(0, 0, 0, w, 0.0004, d, material("Lock screen", "1b3354", 0.25, emit=("1b3354", 0.9)), 0)
    with group((0, -0.0006, 0.022)):
        box(0, 0, 0, 0.020, 0.0004, 0.0155, paper, 0)
        ring(0, 0, 0.0085, 0.0062, 0.0013, paper, rot=(pi / 2, 0, 0), n=20)
    text("Locked", 0, -0.0006, -0.010, 0.0150, paper, "Sans-Bold")
    text("Sign in to continue", 0, -0.0006, -0.030, 0.0085, paper, "Sans-Regular")


def laptop_on_stand(screen_open=0.0):
    """A silver laptop open on a black aluminium riser, keyboard toward -Y."""
    # Riser: two angled side plates and a cross bar.
    for sx in (-1, 1):
        mesh("Laptop stand", [(sx * 0.12 + e, y, z) for e in (-0.004, 0.004) for y, z in ((-0.13, 0.0), (0.13, 0.0), (0.12, 0.15), (-0.1, 0.06))],
             [(3, 2, 1, 0), (4, 5, 6, 7), (1, 5, 4, 0), (2, 6, 5, 1), (3, 7, 6, 2), (0, 4, 7, 3)], black_plastic)
    box(0, 0.12, 0.14, 0.26, 0.02, 0.012, black_plastic, 0.003)
    tilt = atan2(0.09, 0.22)
    with group((0, 0.0, 0.105), rot=(tilt, 0, 0)):
        # Opened about 125 degrees from the tilted base, so the screen
        # leans a little back from upright, toward the chair.
        laptop(lid=0.6 - screen_open, body=laptop_silver, pad=laptop_pad, show=lock_screen)


def blue_mic():
    """A chrome ball USB mic on a little tripod, its grille toward -Y."""
    for k in range(3):
        a = k * tau / 3 + pi / 2
        tube([(0, 0, 0.1), (0.09 * cos(a), 0.09 * sin(a), 0.004)], 0.0035, chrome)
        cyl(0.09 * cos(a), 0.09 * sin(a), 0.003, 0.007, 0.006, rubber, n=8)
    cyl(0, 0, 0.13, 0.006, 0.07, chrome, n=12)
    # The hoop it swings in runs round the sides, clear of the grille.
    ring(0, 0.004, 0.215, 0.0735, 0.0045, chrome, rot=(pi / 2, 0, 0), n=72)
    # Two half shells meeting in a rolled seam: polished behind, and in
    # front a grille punched with rows of small round holes.
    R = 0.066
    arc = [(R * sin(t), R * cos(t)) for t in (pi / 2 * k / 24 for k in range(25))]
    lathe(0, 0, 0.215, [(max(r, 0.0), z) for r, z in arc], chrome, 72, rot=(-pi / 2, 0, 0))
    grille = material("Mic grille", "85898f", 0.34, 0.85)
    lathe(0, 0, 0.215, [(max(r, 0.0), z) for r, z in arc], grille, 72, rot=(pi / 2, 0, 0))
    ring(0, 0, 0.215, R + 0.0004, 0.0024, chrome, rot=(pi / 2, 0, 0), n=72)
    holes, sides = [], []
    rows = 19
    for row in range(rows):
        t = pi / 2 * (row + 0.35) / rows * 0.965
        count = max(1, round(tau * R * sin(t) / 0.0054))
        for k in range(count):
            a = tau * (k + 0.5 * (row % 2)) / count
            d = Vector((sin(t) * cos(a), -cos(t), sin(t) * sin(a)))
            u = d.cross(Vector((0.3, 0.2, 1))).normalized()
            v = d.cross(u)
            i = len(holes)
            holes += [tuple(d * (R + 0.00035) + Vector((0, 0, 0.215)) + (u * cos(q * tau / 6) + v * sin(q * tau / 6)) * 0.0017) for q in range(6)]
            sides.append(tuple(range(i, i + 6)))
    o = mesh("Mic holes", holes, sides, rubber)
    for poly in o.data.polygons:
        if poly.normal.dot(poly.center - Vector((0, 0, 0.215))) < 0:
            poly.flip()
    # The badge and the red light.
    box(0, -0.0655, 0.2235, 0.026, 0.005, 0.011, material("Mic badge", "c9cdd2", 0.3, 0.7), 0.004)
    ball(0, -0.0405, 0.2675, 0.0045, 0.0045, 0.0045, material("Mic light", "ff3020", 0.3, emit=("ff3020", 1.5)))


def desk_phone(note=()):
    """The grey VoIP desk phone (props.electronics.desk_phone)."""
    phone(phone_grey, screen_glow_dim, note=note)


def picture_frame(k, w=0.15, h=0.2):
    """An oak tabletop frame with a strut, the picture toward -Y."""
    for sx in (-1, 1):
        box(sx * (w / 2 - 0.01), 0, h / 2, 0.02, 0.02, h, frame_oak, 0.003)
    for sz in (0.01, h - 0.01):
        box(0, 0, sz, w, 0.02, 0.02, frame_oak, 0.003)
    plane((0, -0.004, h / 2), w - 0.04, h - 0.04, atlas, print_uv(k))
    box(0, 0.006, h / 2, w - 0.03, 0.004, h - 0.03, cardboard, 0)
    tube([(0, 0.008, h * 0.7), (0, 0.08, 0.005)], 0.004, cardboard)


def cup(x, y, r, h, m, rim=None):
    """A mug or pencil cup; with `rim`, a tumbler under a snap-on lid."""
    if not rim:
        lathe(x, y, 0, [(0, 0), (r * 0.92, 0), (r, h), (r * 0.95, h + 0.0012), (r * 0.9, h - 0.001), (r * 0.86, 0.012), (0, 0.012)], m, 48)
        return
    lathe(x, y, 0, [(0, 0), (r * 0.86, 0), (r * 0.92, 0.004), (r * 0.985, h * 0.6), (r, h - 0.012), (0, h - 0.012)], m, 56)
    e = r * 1.03
    lathe(x, y, 0, [(r * 0.98, h - 0.0145), (e, h - 0.013), (e, h + 0.004), (e - 0.0015, h + 0.0068), (e - 0.005, h + 0.008),
                    (e - 0.009, h + 0.0068), (e - 0.0115, h + 0.002), (0, h + 0.002)], rim, 56)
    # The sip slider.
    box(x, y - r * 0.45, h + 0.0045, r * 0.42, r * 0.5, 0.005, rim, 0.0018)


def standing_binder(m, t, name, d=0.28, h=0.3):
    """A ring binder on a shelf, its spine toward -X: two boards round a
    spine, the paper short of them, a typed label in a pocket and a ring to
    pull it out by."""
    for s in (-1, 1):
        box(0.003, s * (t / 2 - 0.0016), h / 2, d - 0.006, 0.0032, h, m, 0.0012)
    box(-d / 2 + 0.002, 0, h / 2, 0.004, t, h, m, 0.0016)
    box(0.004, 0, h / 2 - 0.004, d - 0.040, t - 0.010, h - 0.020, paper, 0.0008)
    with group((-d / 2 - 0.0002, 0, 0), rot=(0, 0, -pi / 2)):
        box(0, 0, 0.190, min(0.030, t - 0.012), 0.0010, 0.150, paper, 0)
        with group((0, -0.0008, 0.190), rot=(0, pi / 2, 0)):
            text(name, 0, 0, 0, 0.0145, black_plastic, "Sans-Bold")
        ring(0, -0.0010, 0.062, 0.0095, 0.0019, chrome, rot=(pi / 2, 0, 0), n=24)


def binder(m, w=0.27, d=0.3, h=0.042):
    """A ring binder lying shut, its spine toward -X: two boards round a
    rounded spine, the paper a little short of the edges, a spine label and
    the finger ring."""
    # The one it lies on is square: its lower edge would draw as dots.
    for z, soft in ((0.0015, 0), (h - 0.0015, 0.0012)):
        box(0.004, 0, z, w - 0.008, d, 0.003, m, soft)
    box(-w / 2 + 0.002, 0, h / 2, 0.004, d, h - 0.002, m, 0.0016)
    for k, (dx, a) in enumerate(((0.012, 0.0), (0.016, 0.012), (0.013, -0.008))):
        box(-dx + 0.004, 0, 0.0098 + 0.0114 * k, w - 0.045, d - 0.024, 0.0112, paper, 0.0006, rot=(0, 0, a))
    # The label on the spine.
    box(-w / 2 - 0.0002, 0.03, h / 2, 0.0008, 0.15, 0.024, paper, 0)
    with group((-w / 2 - 0.0009, 0.03, h / 2), rot=(0, 0, -pi / 2)):
        text("EQUIPMENT LOANS", 0, 0, 0.0, 0.0115, black_plastic, "Sans-Bold")
    ring(-w / 2 - 0.0004, -0.1, h / 2, 0.009, 0.0018, chrome, rot=(0, pi / 2, 0), n=24)


def lunch_bag():
    """An insulated lunch bag in black canvas: soft slumped sides, a flat
    front pocket, piped seams, a zip round the lid with its pull, and a
    webbing handle fallen to one side."""
    cloth = material("Lunch bag", "26282d", 0.85, speckle=60)

    def side(z):
        """The bag bellies out in the middle and creases near the lid."""
        t = z / 0.2
        return 1 + 0.035 * sin(pi * min(1, t)) - 0.02 * max(0, t - 0.75) * 4

    def outline(z, inset=0.0, k=1.0):
        pts = rrect(0.29 * side(z) * k - inset, 0.175 * side(z) * k - inset, 0.045 * k, 7, z)
        return [(x + 0.003 * sin(40 * y + 18 * z), y + 0.0028 * sin(26 * x + 31 * z) * (1 if y < 0 else 0.4), z) for x, y, z in pts]

    levels = [0.0, 0.006, 0.02, 0.045, 0.07, 0.095, 0.12, 0.145, 0.165, 0.18]
    loft([outline(z, 0.012 if z == 0 else 0.0) for z in levels], cloth, name="Lunch bag")
    loft([outline(0.183, 0.002), outline(0.196, 0.0), outline(0.205, 0.008), outline(0.211, 0.03), outline(0.2145, 0.08), outline(0.216, 0.14)], cloth, name="Lunch bag lid")
    # Zip tape between, and the piping above and below it.
    loft([outline(0.178, 0.007), outline(0.185, 0.007)], rubber, name="Lunch bag zip")
    for z in (0.0115, 0.176, 0.188):
        tube(outline(z, -0.001), 0.0022, rubber, closed=True, res=1)
    box(0.09, -0.092, 0.1805, 0.012, 0.004, 0.006, chrome, 0.0015)
    tube([(0.09, -0.0945, 0.179), (0.093, -0.099, 0.166), (0.091, -0.0985, 0.15)], 0.0024, rubber, bezier=True)
    # The front pocket, a flat pouch with a bound top, and its maker's tab.
    loft([[(x * k, y0 - 0.0035 * (k > 0.98) , z) for x, z, _ in rrect(0.2, 0.1, 0.014, 5, 0, 0, 0.074)] for k, y0 in ((1.0, -0.084), (1.0, -0.0905), (0.94, -0.096), (0.7, -0.0985))], cloth, name="Lunch bag pocket")
    tube([(-0.095, -0.0945, 0.1235), (0, -0.098, 0.1225), (0.095, -0.0945, 0.1235)], 0.0026, rubber, bezier=True)
    box(0.062, -0.0995, 0.045, 0.03, 0.001, 0.014, silver, 0.0004)
    # Webbing handle: a flat band sewn to the lid at both ends.
    span = []
    for k in range(25):
        a = pi * k / 24
        x, up = -0.075 * cos(a), sin(a) ** 0.75
        span.append((x, 0.012 + 0.05 * up, 0.2145 + 0.056 * up))
    lean = (0.0, 0.0125, -0.0085)
    sheet([[(x - 0, y - lean[1], z - lean[2]) for x, y, z in span], [(x, y + lean[1], z + lean[2]) for x, y, z in span]], 0.0026, rubber, name="Webbing")
    for x in (-0.078, 0.078):
        box(x, 0.0125, 0.2162, 0.026, 0.027, 0.0036, rubber, 0.0012)


def desk_things():
    """The working end of the U, from the teacher's photos: a laptop on a
    riser at the corner end, two monitors on a dual arm, a chrome ball mic
    on its tripod, a mini PC with a speaker on it, the desk phone, a
    keyboard on a wrist rest, a mouse on its pad and a Chromebook; picture
    frames, mugs and tumblers in the corner; binders, a lunch bag and a
    portable monitor on the back leg; papers on the peninsula."""
    x_back = X1 - 0.06
    # Dual monitor arm: a pole clamped to the back edge, the bar across.
    # The left screen (Claude) and the right (the game) are lit live
    # (assets/js/media/props.js, ARM).
    with group((x_back, ARM_Y, TOP), rot=(0, 0, -pi / 2)):
        with item("office-monitors"):
            loft([rrect(0.07, 0.1, 0.01, 3, 0.0), rrect(0.07, 0.1, 0.01, 3, 0.02)], black_plastic, name="Arm clamp")
            cyl(0, 0, 0.21, 0.016, 0.4, black_plastic, n=16)
            box(0, -0.09, 0.36, 0.04, 0.18, 0.035, black_plastic, 0.012)
            box(0, -0.18, 0.36, 0.64, 0.03, 0.03, black_plastic, 0.01)
            for sd in (-1, 1):
                with group((sd * 0.31, -0.3, 0.37), rot=(0, 0, -sd * 0.2)):
                    slim_monitor(0.6, 0.35, base=False)
                    box(0, 0.07, 0, 0.08, 0.1, 0.08, black_plastic, 0.006)
    # The laptop on its riser, at the corner end of the run.
    with group((X1 - 0.33, 8.78, TOP), rot=(0, 0, -pi / 2 - 0.25)):
        laptop_on_stand()
    # Keyboard on a gel wrist rest, mouse on its pad.
    with group((X1 - 0.5, ARM_Y + 0.25, TOP), rot=(0, 0, -pi / 2)):
        keyboard(legends=True)
        loft([rrect(0.43, 0.075, 0.03, 9, 0.0, 0, -0.108), rrect(0.43, 0.075, 0.03, 9, 0.014, 0, -0.108), rrect(0.4, 0.06, 0.025, 9, 0.02, 0, -0.108)], F.desk_pad, name="Wrist rest")
    with group((X1 - 0.5, ARM_Y - 0.3, TOP), rot=(0, 0, -pi / 2)):
        loft([rrect(0.27, 0.22, 0.03, 9, 0.0), rrect(0.27, 0.22, 0.03, 9, 0.004)], F.desk_pad, name="Mouse pad")
        with group((0.0, 0.02, 0.004)):
            mouse()
    # Chrome mic on its tripod, the mini PC with the speaker on top.
    with group((X1 - 0.55, 8.5, TOP), rot=(0, 0, -pi / 2 + 0.3)):
        blue_mic()
    with group((X1 - 0.18, 8.26, TOP), rot=(0, 0, -pi / 2)):
        loft([rrect(0.18, 0.18, 0.012, 3, 0.0), rrect(0.18, 0.18, 0.012, 3, 0.036)], black_plastic, name="Mini PC")
        box(-0.06, -0.091, 0.018, 0.012, 0.002, 0.004, material("Power white", "f0f0f0", 0.3, emit=("ffffff", 1.2)), 0)
        with group((0, 0, 0.036 + 0.091), rot=(0, pi / 2, 0)):
            loft([[(z, y, x) for x, y, z in rrect(0.07, 0.07, 0.033, 6, -0.09)], [(z, y, x) for x, y, z in rrect(0.07, 0.07, 0.033, 6, 0.09)]], black_plastic, name="Speaker")
    # The desk phone, angled toward the chair.
    with item("office-phone"), group((X1 - 0.3, ARM_Y - 0.62, TOP), rot=(0, 0, -pi / 2 + 0.25)):
        desk_phone(note=("VOICEMAIL", "1 new message", "Dale"))
    # A closed Chromebook beside it, and a tablet near the corner.
    with group((X1 - 0.45, 6.97, TOP)):
        laptop(open_=False, tag="MC-014")
    with group((X1 - 0.5, 9.0, TOP), rot=(0, 0, 0.5)):
        loft([rrect(0.252, 0.182, 0.012, 3, 0.001), rrect(0.26, 0.19, 0.015, 3, 0.004), rrect(0.26, 0.19, 0.015, 3, 0.012)], black_plastic, name="Tablet case")
        box(0, 0, 0.0125, 0.22, 0.155, 0.001, screen_dark, 0)
    # The corner: a maroon mug of pens, tumblers and framed student art.
    with group((0, 0, TOP)):
        cup(X1 - 0.12, 9.16, 0.042, 0.1, maroon)
    for k in range(6):
        tube([(X1 - 0.12, 9.16, TOP + 0.05), (X1 - 0.12 + 0.02 * cos(k), 9.16 + 0.02 * sin(k), TOP + 0.2)], 0.004, material(f"Pen {k}", ("1f3f8a", "c23b31", "111111", "f2e43a", "1f3f8a", "3a7a4a")[k], 0.4))
    with group((0, 0, TOP)):
        cup(X1 - 0.2, 9.02, 0.04, 0.2, teal, black_plastic)
        cup(X1 - 0.3, 9.18, 0.038, 0.13, dad_white, sign_red)
        cup(X1 - 0.62, 8.74, 0.042, 0.19, navy, chrome)
    for k, (dx, y, a) in enumerate(((0.15, 8.86, 0.35), (0.17, 8.64, -0.1))):
        with group((X1 - dx, y, TOP), rot=(0, 0, -pi / 2 + a)):
            picture_frame(2 + 3 * k)
    # On the back leg: a white binder, a black lunch bag, a portable
    # monitor in its sleeve, a spare keyboard and folders.
    lx = LEG[0]
    with group((lx + 0.3, YB - 0.33, TOP), rot=(0, 0, 0.08)):
        binder(material("Binder white", "f0efe9", 0.45))
    with group((lx + 0.7, YB - 0.3, TOP), rot=(0, 0, -0.12)):
        lunch_bag()
    # The portable monitor's padded sleeve, zipped round three sides.
    loft([rrect(0.35, 0.22, 0.025, 4, TOP, lx + 1.15, YB - 0.32), rrect(0.36, 0.23, 0.03, 4, TOP + 0.007, lx + 1.15, YB - 0.32),
          rrect(0.345, 0.215, 0.025, 4, TOP + 0.016, lx + 1.15, YB - 0.32)], material("Sleeve neoprene", "26282c", 0.85, speckle=90), name="Monitor sleeve")
    tube([(lx + 0.97, YB - 0.21, TOP + 0.0075), (lx + 1.33, YB - 0.21, TOP + 0.0075)], 0.0018, rubber)
    box(lx + 1.31, YB - 0.2, TOP + 0.008, 0.025, 0.008, 0.003, chrome, 0.001)
    with group((lx + 1.6, YB - 0.4, TOP)):
        slim_keyboard()
    for k in range(3):
        box(lx + 1.62, YB - 0.22, TOP + 0.002 + 0.002 * k, 0.24, 0.31, 0.002, (manila, material("Folder blue", "2d4f8f", 0.6), paper)[k], 0, rot=(0, 0, 0.1 * k - 0.1))
    with group((lx+1.14,YB-.3,TOP+.016), rot=(0,0,.23)):
        workspace.spliced_cord()
    # The monitor and USB cords fall down the back of the arm, side by side,
    # and run along the wall into the mini PC.
    for k in range(4):
        y = ARM_Y+.018*k
        away = .014 + .0075*k
        run = spline([(X1-.254,y+.13,.996),(X1-.09,ARM_Y+.07+.008*k,.93),(X1-away,ARM_Y+.085,TOP+.09),
                      (X1-away,ARM_Y+.13,TOP+.004),(X1-away,8.13,TOP+.004),(X1-away-.012,8.2+.018*k,TOP+.012),
                      (X1-.094,8.2+.028*k,TOP+.018)], 8, closed=False)
        # They lie on the desk: a smooth curve through these points dips
        # below it, and the cords looked cut off.
        tube([(a,b,max(c,TOP+.0034)) for a,b,c in run],.003,rubber)
    # Papers, a legal pad with a highlighter and a pen on the peninsula.
    with item("office-papers"):
        px = PEN[0] + 0.45
        for k, (x, y, r, m) in enumerate(((px, 7.15, 0.1, legal), (px + 0.5, 7.2, 0.3, paper), (px + 0.35, 7.25, -0.1, paper))):
            with group((x, y, TOP + 0.002 * max(1, k)), rot=(0, 0, r)):
                box(0, 0, 0.003, 0.22, 0.3, 0.006 if m is legal else 0.002, m, 0)
        with group((px,7.15,TOP+.0082),rot=(0,0,.1)):
            for j in range(19):
                box(0,-.129+j*.014,.0002,.21,.0008,.0002,rule,0)
            box(-.075,0,.0003,.0011,.289,.0002,margin,0)
            cyl(0,.14,.004,.006,.217,legal,rot=(0,pi/2,0))
    # Flat paper casts no shadow (stage.py); what lies on it does.
    with item("office-desk"):
        cyl(px - 0.05, 7.07, TOP + 0.015, 0.008, 0.12, highlighter, rot=(pi / 2, 0, 0.4))
        cyl(px + 0.11, 7.27, TOP + 0.01, 0.005, 0.14, black_plastic, rot=(pi / 2, 0, -0.3))
        box(px + 0.18, 7.0, TOP + 0.008, 0.05, 0.02, 0.012, cork, 0.003)
    with group((PEN[0] + 1.15, 7.2, TOP)):
        laptop(open_=False)


ARM_Y = 7.85  # where the monitor arm clamps to the run


def desk():
    with item("office-desk"):
        top(*RUN)
        top(*LEG)
        top(*PEN)
        post(PEN[0] + 0.05, PEN[2] + 0.05)
        post(LEG[0] + 0.05, LEG[2] + 0.05)
        post(RUN[0] + 0.05, RUN[2] + 0.05)
        # Fronts into the U: the peninsula's to the back wall, the leg's
        # toward the window.
        pedestal(PEN[0] + 0.3, PEN[3] - 0.3, pi, 0)
        pedestal(LEG[0] + 0.55, LEG[2] + 0.3, 0, 3)
        # Modesty panels under the run and the leg, against the walls.
        box(X1 - 0.03, (RUN[2] + YB) / 2, 0.42, 0.02, YB - RUN[2] - 0.1, 0.5, laminate_shade, 0)
        box((LEG[0] + LEG[1]) / 2, YB - 0.03, 0.42, LEG[1] - LEG[0], 0.02, 0.5, laminate_shade, 0)
    hutch()
    # The things on the desk count as the desk: clicking one inspects it,
    # and they get the desk's finer light texels.
    with item("office-desk"):
        desk_things()


def walls():
    """Shades, the light switch, outlets, the vent and the pictures."""
    # Two roller shades rolled up at the head of the windows, inside.
    w0, w1 = MY_DOOR[1] + 0.06, MY_OFFICE[1] - 0.2
    mid = (w0 + w1) / 2
    for a, b in ((w0, mid - 0.01), (mid + 0.01, w1)):
        cyl((a + b) / 2, YF + 0.05, OPEN_H, 0.035, b - a, shade, rot=(0, pi / 2, 0))
        box((a + b) / 2, YF + 0.06, OPEN_H - 0.05, b - a - 0.02, 0.012, 0.02, silver, 0.004)
        box(a + 0.02, YF + 0.04, OPEN_H, 0.01, 0.03, 0.08, alu, 0.002)
    # Chain loops inside the roller, one at the outer end of each shade.
    for x in (w0 + .07, w1 - .07):
        tube([(x-.012, YF+.093, 2.05),(x-.012, YF+.093, 1.02),
              (x, YF+.093, .987),(x+.012, YF+.093, 1.02),(x+.012,YF+.093,2.05)],.0023,chrome)
        box(x,YF+.093,.992,.022,.012,.048,alu,.005)
    # The light switch, flush on the south wall where the open door
    # doesn't cover it. Clicking it turns the office light off and on.
    with item("office-switch"):
        light_switch(*SWITCH, pi / 2)
    # Door stop on the floor by the south wall.
    cyl(X0 + 0.16, YF + 0.86, 0.02, 0.018, 0.04, chrome)
    # Outlets, their plates flat on the walls.
    for x,y,angle in ((X0+.002,8.2,pi/2),(X1-.002,6.6,-pi/2),(LEG[0]-.3,YB-.002,0),
                      (6.35,YF+.002,pi)):
        with group((x,y,.395),rot=(0,0,angle)):
            workspace.outlet()
    # Ceiling vent: a square diffuser.
    from shared import HEIGHT

    box(5.4, 8.5, HEIGHT - 0.012, 0.58, 0.58, 0.02, plate, 0.004)
    for k in range(4):
        s = 0.5 - k * 0.11
        box(5.4, 8.5, HEIGHT - 0.03 - 0.008 * k, s, s, 0.012, laminate, 0.004)
    # The class banner on the back wall, held by four grommets.
    with item("office-banner"), group(((LEG[0] + LEG[1]) / 2, YB - 0.012, 1.75)):
        workspace.wall_banner(1.42,.92,atlas,UV["banner"])
    # The two painted canvases on the north wall, by the window corner.
    with item("office-quixote"):
        for key, z in (("quixote-blue", 1.74), ("quixote-cream", 1.13)):
            with group((X1 - 0.002, 6.6, z), rot=(0, 0, -pi / 2)):
                canvas(0.406, 0.508, (atlas, UV[key]))


def door_side():
    """Two coat hooks on the office side of the door, a puffer jacket on
    one. Built in the door leaf's own frame (shell.door_leaf: hinge at
    x = 0, leaf along +x; the office is +Y), so it swings with the door."""
    with item("door-office"), group((*DOOR_HINGE, 0)):
        # Clear of the lever: a sleeve hangs 0.3 m either side of its hook.
        for x, z in ((0.38, 1.74), (0.58, 1.74)):
            box(x, 0.026, z, 0.03, 0.008, 0.06, chrome, 0.004)
            tube([(x, 0.03, z - 0.01), (x, 0.07, z), (x, 0.075, z + 0.03)], 0.005, chrome)
        with group((0.38, .03, 1.742), rot=(0, -.073, pi)):
            puffer_jacket()


def build():
    desk()
    with item("office-chair"), group((X1 - 1.2, 8.15, 0), rot=(0, 0, pi / 2 - 0.3)):
        task_chair()
    from props.decor import backpack
    from props.seating import nesting_chair as mesh_chair

    # A visitor's place: across the peninsula from the task chair, past the
    # drawers so there is knee room, pushed in with its arms under the top.
    with item("office-guest-chair"), group((PEN[0] + 0.95, 6.95, 0), rot=(0, 0, pi + 0.04)):
        mesh_chair()
    with group((LEG[0] - 0.35, YB - 0.3, 0), rot=(0, 0, 0.4)):
        backpack("2f3a4c")
    # The wastebasket by the peninsula, a clear liner over its rim.
    with item("office-bin"):
        with group((PEN[0]-.3,7.3,0)):
            sections = [rrect(.223 + .034 * f, .175 + .023 * f, .018 + .005 * f, 4, .002 + .305 * f)
                        for f in (0, .06, .25, .5, .75, .95, 1)]
            decor._hollow(sections, 1.04, liner, "Lined wastebasket")
            # A sticky note somebody thought better of, and a snack's wrapper.
            decor.crumple(-.03, -.02, .066, .022, 4, highlighter)
            with group((.035, .025, .058), rot=(.25, .2, .8)):
                sheet([[(.018 * u, .045 * v, .004 * sin(5 * v + u)) for u in (-1, -.4, .3, 1)] for v in (-1, -.6, -.2, .2, .6, 1)],
                      .0006, workspace.F.flag_blue, smooth=False, name="Snack wrapper")
    walls()
    door_side()
