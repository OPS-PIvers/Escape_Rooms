"""The staff office you can walk into, from the teacher's photos of his own:
a white U-shaped desk under a grey overhead hutch on the north wall, two
monitors on an arm, a desk phone, a mesh task chair and a guest chair, two
painted Don Quixote boards, a signed class banner on the back wall, roller
shades on the window and a puffer jacket on a hook behind the door.

Turned frame (see shared.py): x runs north along the office fronts, y
runs west into the office. The room is x 4.085..6.48 (partition faces),
y 6.2 (inside of the front wall) .. STUDY_Y (back wall). The door is in
the front wall's south end, hinged on its north jamb, and swings in."""

from math import cos, pi, sin

from studio import ball, box, cyl, group, item, material, plane, tube

from layout import UV, print_uv
from shared import (
    MY_DOOR,
    MY_OFFICE,
    OPEN_H,
    PART,
    SILL_IN,
    STUDY_Y,
    WALL,
    Y1,
    alu,
    atlas,
    black_plastic,
    chrome,
    chromebook,
    frame_grey,
    laminate,
    laminate_grey,
    mesh_black,
    paint,
    rubber,
    screen_dark,
    seat_fabric,
    silver,
)

X0 = MY_OFFICE[0] + PART / 2 - 0.015  # south partition face
X1 = MY_OFFICE[1]  # north partition face
YF = Y1 + WALL  # inside face of the front wall
YB = STUDY_Y  # back wall
TOP = 0.74  # desk height
D = 0.65  # depth of the run under the hutch
DL = 0.6  # depth of the leg and the peninsula
# The U: a run under the hutch along the north wall, a leg down the back
# wall and a peninsula parallel to the window wall, with room between it
# and the window for the guest chair and the door's swing.
RUN = (X1 - D, X1, 6.95, YB)
LEG = (5.0, X1 - D, YB - DL, YB)
PEN = (5.25, X1 - D, 6.95, 6.95 + DL)

hutch_grey = material("Hutch grey", "c3c4c2", 0.38)
tack = material("Grey tack fabric", "a7a9a8", 0.92, speckle=80)
paper = material("Copy paper", "f4f4f0", 0.7)
legal = material("Legal pad", "f6f2dc", 0.7)
olive = material("Olive puffer nylon", "4b5136", 0.45, coat=0.25)
olive_seam = material("Olive quilting", "343a24", 0.6)
highlighter = material("Highlighter yellow", "f2e43a", 0.4)
navy = material("Navy tumbler", "22344f", 0.3, 0.6)
teal = material("Teal bottle", "3f8f99", 0.35)
liner = material("Bin liner", "cfd2d2", 0.35, coat=0.3)
shade = material("Shade fabric", "e7e6e0", 0.8, speckle=40)
plate = material("Switch plate", "f1f0ea", 0.35)
keycap = material("Keycap", "2a2c30", 0.5)


def top(x0, x1, y0, y1):
    box((x0 + x1) / 2, (y0 + y1) / 2, TOP - 0.015, x1 - x0, y1 - y0, 0.03, laminate, 0.004)


def post(x, y):
    """Round grey leg with a little foot, at a free corner of the desk."""
    cyl(x, y, (TOP - 0.03) / 2, 0.032, TOP - 0.03, silver)
    cyl(x, y, 0.006, 0.045, 0.012, silver)


DRAWERS = ((0.6, 0.15), (0.44, 0.15), (0.18, 0.33))  # (centre z, height)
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
    # Middle drawer: index cards, a box of staples, chargers and a mug.
    box(-0.08, -0.13, 0.04, 0.13, 0.08, 0.05, paper, 0.002)
    box(0.07, -0.17, 0.025, 0.08, 0.05, 0.02, material("Staples box", "c8402e", 0.5), 0.002)
    for j in range(3):
        tube([(0.02 + 0.03 * j, -0.08, 0.025), (0.1, -0.03 + 0.02 * j, 0.03), (0.0, 0.02, 0.025), (0.11, 0.07, 0.025)], 0.004, black_plastic, bezier=True)
    cyl(0.08, -0.08, 0.05, 0.04, 0.08, material("Mug white", "f2f1ec", 0.25), rot=(0, 0, 0))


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
            with item(f"office-drawer-{k}"):
                box(0, -0.279, z, 0.39, 0.012, h - 0.008, laminate_grey, 0.003)
                box(0, -0.29, z + h / 2 - 0.035, 0.16, 0.012, 0.014, alu, 0.003)
                side = h - 0.03
                for sx in (-1, 1):
                    box(sx * 0.166, -0.03, b + side / 2, 0.01, 0.48, side, paint, 0.002)
                box(0, 0.205, b + side / 2, 0.32, 0.01, side, paint, 0.002)
                box(0, -0.03, b + 0.005, 0.32, 0.48, 0.008, paint, 0.002)
                with group((0, 0, b + 0.005)):
                    drawer_things(k, side)


def task_chair():
    """Mesh-back task chair: five-star base on casters, grey loop arms."""
    for k in range(5):
        a = k * 2 * pi / 5
        tube([(0, 0, 0.09), (0.3 * cos(a), 0.3 * sin(a), 0.07)], 0.018, black_plastic)
        cyl(0.3 * cos(a), 0.3 * sin(a), 0.03, 0.025, 0.04, rubber, rot=(pi / 2, 0, a))
    cyl(0, 0, 0.27, 0.028, 0.36, chrome)
    box(0, 0, 0.47, 0.5, 0.48, 0.07, seat_fabric, 0.025)
    with group((0, 0.27, 0.8), rot=(-0.16, 0, 0)):
        box(0, 0, 0, 0.47, 0.014, 0.52, mesh_black, 0.02)
        for s in (-1, 1):
            box(s * 0.24, 0, 0, 0.03, 0.035, 0.56, black_plastic, 0.01)
        box(0, 0, 0.27, 0.5, 0.035, 0.035, black_plastic, 0.012)
    tube([(0, 0.25, 0.47), (0, 0.27, 0.56)], 0.025, black_plastic)
    for s in (-1, 1):
        tube([(s * 0.25, 0.14, 0.48), (s * 0.27, 0.1, 0.66), (s * 0.27, -0.12, 0.66), (s * 0.25, -0.14, 0.5)], 0.016, silver, bezier=True)
        box(s * 0.27, -0.01, 0.67, 0.06, 0.22, 0.02, black_plastic, 0.008)


def monitor(w=0.54, h=0.32):
    """A slim monitor, screen to -Y, its bezel a little deeper at the chin."""
    box(0, 0, 0, w, 0.03, h, black_plastic, 0.006)
    # Asleep until someone clicks it: the lit picture is live
    # (assets/js/media/props.js, officeScreens).
    box(0, -0.0155, 0.004, w - 0.02, 0.002, h - 0.028, screen_dark, 0)
    box(0, 0.03, 0, 0.1, 0.03, 0.1, black_plastic, 0.006)


HINGE = 1.945  # top front edge of the hutch's flipper doors


def bin_things(k, yc, w):
    """Binders, a box of tissues and printer paper on the bin floors."""
    z = 1.53
    cols = (("2d4f8f", "f0efe9", "b8322c", "2d4f8f", "3a7a4a", "222222"), ("f0efe9", "e2b93b", "2d4f8f", "6c4a8a"))[k]
    y = yc - w / 2 + 0.06
    for j, col in enumerate(cols):
        t = 0.045 + 0.02 * (j % 2)
        box(X1 - 0.17, y + t / 2, z + 0.15, 0.28, t, 0.3, material(f"Binder {col}", col, 0.45), 0.006)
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
        box(X1 - 0.37, yc, 1.545, 0.02, w - 0.03, 0.03, hutch_grey, 0.004)
        bin_things(k, yc, w)
        with item(f"office-hutch-{k}"):
            box(X1 - 0.385, yc, HINGE - 0.19, 0.02, w - 0.06, 0.38, hutch_grey, 0.008)
            cyl(X1 - 0.397, yc, HINGE - 0.34, 0.012, 0.01, chrome, rot=(0, pi / 2, 0))
            if k == 1:
                with group((X1 - 0.398, y0 + w * 1.5 - 0.1, HINGE - 0.17), rot=(0, 0, -pi / 2)):
                    plane((0, 0, 0), 0.2, 0.27, atlas, UV["schedule"])
    # Tack board and standards.
    box(X1 - 0.012, mid, 1.2, 0.02, y1 - y0, 0.58, tack, 0.004)
    for y in (y0 + 0.02, mid, y1 - 0.02):
        box(X1 - 0.008, y, 1.25, 0.016, 0.025, 1.3, silver, 0.003)
    # Sticky notes and a photo pinned to the board.
    for k, (dy, dz, col) in enumerate(((0.3, 0.15, "f7e46a"), (0.42, 0.05, "f4f4ee"), (0.95, 0.12, "f7e46a"))):
        box(X1 - 0.024, y0 + dy, 1.2 + dz, 0.002, 0.08, 0.08, material(f"Sticky {k}", col, 0.7), 0)
    with group((X1 - 0.024, y0 + 0.4, 1.18), rot=(0, 0, -pi / 2)):
        plane((0, 0, 0), 0.09, 0.13, atlas, print_uv(1))


def desk_things():
    """Monitors, phone, keyboard and the clutter of a working desk."""
    # Two monitors on a dual arm: a pole clamped to the back edge of the
    # run, a bar across behind the screens, the screens well forward of
    # the wall with their outer edges turned in toward the chair.
    with group((X1 - 0.06, 8.1, TOP), rot=(0, 0, -pi / 2)):
        cyl(0, 0, 0.005, 0.05, 0.01, black_plastic)
        cyl(0, 0, 0.17, 0.018, 0.34, black_plastic)
        box(0, -0.1, 0.33, 0.04, 0.2, 0.03, black_plastic, 0.01)
        box(0, -0.215, 0.33, 0.58, 0.03, 0.03, black_plastic, 0.01)
        with item("office-monitors"):
            for s in (-1, 1):
                with group((s * 0.3, -0.27, 0.37), rot=(0, 0, -s * 0.22)):
                    monitor(0.6, 0.35)
    # Keyboard on a wrist rest, mouse on its pad.
    with group((X1 - 0.5, 8.1, TOP), rot=(0, 0, -pi / 2)):
        box(0, 0, 0.008, 0.44, 0.15, 0.014, black_plastic, 0.005)
        # Key rows, and the gaps between them read as lines of keys.
        for r in range(5):
            for c0, c1 in ((-0.205, 0.105), (0.115, 0.205)):
                box((c0 + c1) / 2, -0.055 + r * 0.027, 0.017, c1 - c0, 0.021, 0.006, keycap, 0.002)
        box(0, -0.1, 0.008, 0.44, 0.06, 0.016, rubber, 0.008)
        box(0.36, 0.0, 0.002, 0.22, 0.2, 0.004, rubber, 0.002)
        ball(0.36, 0.0, 0.016, 0.032, 0.055, 0.018, black_plastic)
    # Desk phone, at an angle toward the chair.
    with item("office-phone"), group((X1 - 0.3, 7.68, TOP), rot=(0, 0, -pi / 2 + 0.3)):
        box(0, 0, 0.035, 0.22, 0.2, 0.05, black_plastic, 0.01, rot=(0.3, 0, 0))
        box(-0.12, 0.0, 0.05, 0.05, 0.2, 0.04, black_plastic, 0.015)
        box(0.02, -0.02, 0.064, 0.09, 0.002, 0.05, screen_dark, 0, rot=(0.3, 0, 0))
    # A chrome desk microphone on its stand.
    with group((X1 - 0.22, 7.86, TOP)):
        # A chrome USB mic in its yoke on a round base.
        cyl(0, 0, 0.008, 0.06, 0.016, chrome)
        cyl(0, 0, 0.04, 0.012, 0.05, chrome)
        for sy in (-1, 1):
            box(0, sy * 0.05, 0.1, 0.012, 0.01, 0.1, chrome, 0.003)
        box(0, 0, 0.063, 0.012, 0.11, 0.012, chrome, 0.003)
        cyl(0, 0, 0.15, 0.042, 0.11, chrome)
        ball(0, 0, 0.205, 0.042, 0.042, 0.03, chrome)
        ball(0, 0, 0.095, 0.042, 0.042, 0.02, chrome)
    # Closed laptops and a tablet.
    box(X1 - 0.35, 7.36, TOP + 0.01, 0.24, 0.3, 0.018, chromebook, 0.004)
    box(X1 - 0.33, 8.9, TOP + 0.008, 0.25, 0.33, 0.014, black_plastic, 0.004)
    box(5.4, YB - 0.3, TOP + 0.006, 0.2, 0.27, 0.01, black_plastic, 0.003)
    # Tumbler, water bottle, pencil cup, two picture frames.
    cyl(X1 - 0.5, 8.75, TOP + 0.1, 0.04, 0.2, navy)
    cyl(X1 - 0.12, 8.95, TOP + 0.13, 0.04, 0.26, teal)
    cyl(X1 - 0.18, 9.1, TOP + 0.06, 0.04, 0.12, black_plastic)
    for k, a in enumerate((0.35, -0.25)):
        with group((X1 - 0.1 - 0.05 * k, 9.05 - 0.2 * k, TOP), rot=(0, 0, -pi / 2 + a)):
            box(0, 0.01, 0.1, 0.15, 0.02, 0.2, material("Frame maple", "c9a372", 0.5), 0.004)
            plane((0, -0.001, 0.1), 0.12, 0.16, atlas, print_uv(2 + k * 3))
    # Papers, a legal pad with a highlighter and a pen.
    with item("office-papers"):
        for x, y, r, m in ((5.55, 7.3, 0.1, legal), (5.3, 9.0, 0.3, paper), (5.6, 8.85, -0.1, paper)):
            with group((x, y, TOP + 0.002), rot=(0, 0, r)):
                box(0, 0, 0.003, 0.22, 0.3, 0.006 if m is legal else 0.002, m, 0)
        cyl(5.5, 7.22, TOP + 0.015, 0.008, 0.12, highlighter, rot=(pi / 2, 0, 0.4))
        cyl(5.66, 7.42, TOP + 0.01, 0.005, 0.14, black_plastic, rot=(pi / 2, 0, -0.3))


def desk():
    with item("office-desk"):
        top(*RUN)
        top(*LEG)
        top(*PEN)
        post(PEN[0] + 0.05, PEN[3] - 0.05)
        post(LEG[0] + 0.05, LEG[2] + 0.05)
        post(RUN[0] + 0.05, RUN[2] + 0.05)
        # Fronts into the U: the peninsula's to the back wall, the leg's
        # toward the window.
        pedestal(PEN[0] + 0.3, PEN[3] - 0.3, pi, 0)
        pedestal(LEG[0] + 0.55, LEG[2] + 0.3, 0, 3)
        # Modesty panels under the run and the leg, against the walls.
        box(X1 - 0.03, (RUN[2] + YB) / 2, 0.42, 0.02, YB - RUN[2] - 0.1, 0.5, laminate_grey, 0.002)
        box((LEG[0] + LEG[1]) / 2, YB - 0.03, 0.42, LEG[1] - LEG[0], 0.02, 0.5, laminate_grey, 0.002)
    hutch()
    desk_things()


def walls():
    """Shades, switches, outlets, the vent and the pictures on the walls."""
    # Two roller shades rolled up at the head of the window, inside.
    w0, w1 = MY_DOOR[1] + 0.12, MY_OFFICE[1] - 0.2
    mid = (w0 + w1) / 2
    for a, b in ((w0, mid - 0.01), (mid + 0.01, w1)):
        cyl((a + b) / 2, YF + 0.05, OPEN_H - 0.05, 0.035, b - a, shade, rot=(0, pi / 2, 0))
        box((a + b) / 2, YF + 0.06, OPEN_H - 0.1, b - a - 0.02, 0.012, 0.02, silver, 0.004)
        box(a + 0.02, YF + 0.04, OPEN_H - 0.05, 0.01, 0.03, 0.08, alu, 0.002)
    # Light switch and dimmer on the south wall by the door.
    for k, z in enumerate((1.2, 1.32)):
        box(X0 + 0.005, YF + 0.35, z - 0.12 * k + 0.06 * k, 0.008, 0.075, 0.12, plate, 0.002)
        box(X0 + 0.011, YF + 0.35, z - 0.06 * k, 0.006, 0.02, 0.035, plate, 0.002)
    # Door stop on the floor.
    cyl(5.2, YF + 0.92, 0.02, 0.018, 0.04, chrome)
    # Outlets.
    for x, y, rot in ((X0 + 0.005, 7.7, 0), (X1 - 0.005, 6.9, 0), (5.0, YB - 0.005, 1)):
        if rot:
            box(x, y, 0.4, 0.07, 0.008, 0.115, plate, 0.002)
        else:
            box(x, y, 0.4, 0.008, 0.07, 0.115, plate, 0.002)
    # Ceiling vent: a square diffuser.
    from shared import HEIGHT

    box(5.0, 8.5, HEIGHT - 0.012, 0.58, 0.58, 0.02, plate, 0.004)
    for k in range(4):
        s = 0.5 - k * 0.11
        box(5.0, 8.5, HEIGHT - 0.03 - 0.008 * k, s, s, 0.012, laminate, 0.004)
    # The class banner on the back wall, held by four grommets.
    with item("office-banner"), group(((X0 + X1) / 2 + 0.05, YB - 0.012, 1.75)):
        plane((0, 0, 0), 1.42, 0.92, atlas, UV["banner"])
        for sx in (-0.69, 0.69):
            for sz in (-0.44, 0.44):
                cyl(sx, -0.003, sz, 0.008, 0.004, chrome, rot=(pi / 2, 0, 0))
    # The two painted boards on the north wall, by the window corner.
    with item("office-quixote"):
        for key, z, w, h in (("quixote-blue", 1.72, 0.36, 0.46), ("quixote-cream", 1.15, 0.36, 0.46)):
            with group((X1 - 0.022, 6.72, z), rot=(0, 0, -pi / 2)):
                plane((0, -0.001, 0), w, h, atlas, UV[key])
                box(0, 0.01, 0, w, 0.02, h, paint, 0.002)


def door_side():
    """Two coat hooks on the inside of the door, a puffer jacket on one.
    Built in the door leaf's own frame (shell.door_leaf: hinge at x = 0,
    leaf along +x, the office side toward -Y), rotated with it. ball() takes
    radii, not sizes."""
    with item("door-office"), group((MY_DOOR[1] - 0.02, Y1 + 0.03, 0), rot=(0, 0, pi)):
        for x, z in ((0.36, 1.72), (0.62, 1.5)):
            box(x, -0.03, z, 0.03, 0.01, 0.05, chrome, 0.004)
            tube([(x, -0.03, z - 0.01), (x, -0.07, z), (x, -0.075, z + 0.03)], 0.005, chrome)
        # The jacket hangs by its hood loop: a quilted body, the hood
        # bunched at the hook, one sleeve hanging in front.
        x = 0.36
        ball(x, -0.075, 1.66, 0.12, 0.05, 0.08, olive)
        box(x, -0.09, 1.3, 0.42, 0.1, 0.62, olive, 0.045)
        for k in range(5):
            box(x, -0.141, 1.08 + k * 0.11, 0.39, 0.004, 0.01, olive_seam, 0.002)
        box(x - 0.005, -0.141, 1.3, 0.012, 0.004, 0.6, olive_seam, 0.002)
        with group((x + 0.17, -0.15, 1.3), rot=(0, 0.1, 0)):
            box(0, 0, 0, 0.12, 0.09, 0.56, olive, 0.04)
            for k in range(4):
                box(0, -0.046, -0.2 + k * 0.13, 0.11, 0.004, 0.01, olive_seam, 0.002)


def build():
    desk()
    with item("office-chair"), group((5.3, 8.1, 0), rot=(0, 0, pi / 2 - 0.3)):
        task_chair()
    from furniture import backpack, mesh_chair

    with item("office-guest-chair"), group((5.55, 6.55, 0), rot=(0, 0, pi + 0.2)):
        mesh_chair()
    with group((4.45, YB - 0.3, 0), rot=(0, 0, 0.4)):
        backpack("1d1d20")
    # The wastebasket by the peninsula, a clear liner over its rim.
    with item("office-bin"):
        box(5.0, 7.25, 0.17, 0.26, 0.2, 0.34, black_plastic, 0.01)
        box(5.0, 7.25, 0.33, 0.27, 0.21, 0.04, liner, 0.012)
    walls()
    door_side()
