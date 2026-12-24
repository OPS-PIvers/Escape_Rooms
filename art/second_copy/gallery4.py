"""Gallery IV: 1862 and the Civil War. A quiet room. Its north half is five
people's accounts of 1862 along one wall, each with a listening wand, a
bench to sit on, and on the east wall the causes board, where the game's
eight cards hang (view.js, case.js). The south half is the First Minnesota:
a replica of its flag, a map of Gettysburg, the evening roll call and a
soldier's kit without weapons.

Nothing here shows violence, and no puzzle rewards it (DESIGN.md, 9).
"""

from math import pi

import atlas
import studio
from furnish import board_on, framed, on_wall, spot, wall_light
from props import exhibits as X
from props import finishes as F
from props import museum
from shared import G4, GALLERY_H
from studio import box, group, item

ACCOUNTS = ("g4-bigeagle", "g4-littlecrow", "g4-endreson", "g4-lincoln", "g4-renville")
BENCH = (8.5, 21.75)
KIT = (9.1, 18.35)
# The causes board on the east wall: centre along it (from the north), size,
# pockets. case.js CAUSES has the cards; props.js hangs them.
CAUSES = dict(u=2.35, w=3.9, h=1.12, z=1.72, slots=8)


def build():
    x0, x1, y0, y1 = G4["x0"], G4["x1"], G4["y0"], G4["y1"]
    # Five accounts, a listening post under each.
    for i, key in enumerate(ACCOUNTS):
        u = 1.02 + i * 1.545
        board_on(G4, "north", u, key, 1.42, title_size=0.1, top=2.5, fit=1.24)
        with on_wall(G4, "north", u), item(f"listen-{i + 1}"), group((0, -0.17, 0)):
            X.handset_post(str(i + 1), 0.92)
    with item("listen-bench"), group((BENCH[0], BENCH[1], 0), rot=(0, 0, pi)):
        X.listening_bench(2.6, handsets=0, drawer="bench-drawer")
        # The drawer's lock: three date wheels beside it, as the last
        # visitor left them (case.js CHARGE_START).
        with group((0.62, -0.262, 0.24)):
            box(0, 0, 0, 0.32, 0.012, 0.094, studio.brass, 0.003)
            for k, faces in enumerate((("15", "14", "13"), ("MAY", "APR", "MAR"), ("1862", "1861", "1860"))):
                box((k - 1) * 0.097, -0.007, 0, 0.082, 0.004, 0.066, studio.iron, 0.001)
                with group(((k - 1) * 0.097, 0.008, 0)):
                    museum.number_drum(faces, r=0.027, w=0.066, size=0.0225)
    # The causes board.
    with on_wall(G4, "east", CAUSES["u"]), item("cause-board"):
        X.cause_board(CAUSES["w"], CAUSES["h"], CAUSES["slots"], CAUSES["z"])
        studio.text("HOW DID IT COME TO WAR, AND WHAT CAME AFTER?", 0, -0.041, CAUSES["z"] + 0.43, 0.075, F.board_field, "Serif-Bold", spacing=1.1)
        wall_light(2.44, 2.2, 5.0)
    with item("label-causes"), group((x1 - 0.75, 19.15, 0), rot=(0, 0, pi / 2 - 0.35)):
        label("label-causes")
    board_on(G4, "east", 5.3, "g4-summer", 1.42, title_size=0.1, top=2.5, fit=1.24)
    board_on(G4, "east", 6.83, "g4-after", 1.42, title_size=0.1, top=2.5, fit=1.24)
    # The hall wall: whose voices, and today, north of the door; the
    # gallery's sign south of it.
    board_on(G4, "west", 6.3, "g4-today", 1.7, title_size=0.1, top=2.5, fit=1.1)
    board_on(G4, "west", 1.3, "g4-sign", 1.8, title_size=0.13, top=2.5, fit=1.1)
    # The First Minnesota on the south wall: the flag, the map, the roll.
    with on_wall(G4, "south", 1.35), item("flag-case"):
        X.wall_vitrine(1.72, 1.5, 0.13, 1.82, lining=F.case_felt, power=9.0)
        with group((0, -0.02, 1.82)):
            X.regimental_flag(1.5, 1.32)
    with item("label-flag"), group((10.0, y0 + 0.62, 0), rot=(0, 0, pi - 0.25)):
        label("label-flag")
    board_on(G4, "south", 3.35, "g4-first", 1.6, title_size=0.1, top=2.5, fit=1.24)
    with on_wall(G4, "south", 5.0), item("frame-g4-map"):
        framed(0.93, 1.15, 2.0, image="g4_gettysburg.jpg")
        X.caption(1.06, "The field at Gettysburg", "Three days of battle: July 1, 2 and 3, 1863.", "Map by Theodore Ditterline, 1863. Library of Congress.", top=1.27, size=0.044, title_size=0.056)
    with on_wall(G4, "south", 6.55), item("panel-g4-roll"):
        muster_roll()
    with on_wall(G4, "south", 6.55):
        wall_light(2.62, 0.7, 3.0)
    # The soldier's kit in its island case.
    with item("kit-case"), group((KIT[0], KIT[1], 0)):
        museum.vitrine(1.6, 0.8, 0.9, lining=F.case_linen, glow=2.2)
        kit()
    with item("label-kit"), group((KIT[0] + 1.25, KIT[1] - 0.35, 0), rot=(0, 0, 0.5)):
        label("label-kit")
    with item("lights"):
        ty, tz = (y0 + y1) / 2, GALLERY_H
        box((x0 + x1) / 2, ty, tz - 0.015, 6.4, 0.04, 0.03, studio.black, 0.004)
        for hx, aim, power in (
            (6.2, (6.0, y1, 1.9), 16),
            (8.5, (8.5, y1, 1.9), 16),
            (10.6, (10.9, y1, 1.9), 16),
            (9.4, (KIT[0], KIT[1], 1.0), 16),
            (11.3, (11.2, y0, 1.7), 16),
        ):
            spot((hx, ty, tz), aim, power)


def label(key):
    import words

    v = words.LABELS[key]
    X.lectern(0.46, v["title"], v["body"], band=getattr(F, f"band_{v['g']}"))


def muster_roll():
    """The evening roll call as a printed sheet in a thin oak frame."""
    import words

    v = words.BOARDS["g4-roll"]
    z, w, h = 1.92, 1.02, 1.2
    box(0, -0.012, z, w, 0.024, h, F.pages, 0.002)
    X.trim(0, -0.018, z, w + 0.05, h + 0.05, 0.03, 0.04, studio.oak)
    top = z + h / 2
    left = -w / 2 + 0.09
    lines = v["body"].split("\n")
    studio.text("EVENING ROLL CALL", 0, -0.0246, top - 0.13, 0.095, None, "Serif-Bold", spacing=1.06)
    box(0, -0.0243, top - 0.195, w - 0.18, 0.0008, 0.004, studio.ink, 0)
    studio.text(lines[0], 0, -0.0246, top - 0.255, 0.05, None, "Serif-Regular")
    studio.text(lines[1], 0, -0.0246, top - 0.325, 0.044, None, "Serif-Italic")
    for i, line in enumerate(lines[3:6]):
        what, count = line.split(": ")
        zz = top - 0.5 - i * 0.135
        studio.text(what, left, -0.0246, zz, 0.062, None, "Serif-Regular", align="LEFT")
        studio.text(count, w / 2 - 0.09 - X.width(count, 0.078, "Serif-Bold"), -0.0246, zz, 0.078, None, "Serif-Bold", align="LEFT")
        box(0, -0.0243, zz - 0.055, w - 0.18, 0.0008, 0.002, studio.ink, 0)
    X.setting(X.wrap(v["note"], w - 0.18, 0.044, "Serif-Italic"), left, -0.0246, top - 0.96, 0.044, "Serif-Italic", leading=1.4)


def kit():
    """What a Minnesota volunteer wore and carried, on the case's felt."""
    z = 0.9165
    with group((-0.46, 0.02, z), scale=(0.88, 0.88, 0.88)):
        X.field_drum(0.19, 0.27)
    with group((0.02, 0.14, z), rot=(0, 0, 0.35)):
        # On a linen-covered form that fills its crown.
        X.lathe(0, 0, 0, [(0.076, 0), (0.077, 0.004), (0.077, 0.045), (0.07, 0.052), (0, 0.056)], F.case_linen, n=40)
        with group((0, 0, 0.036)):
            X.forage_cap()
    with group((0.5, 0.08, z), rot=(0, 0, -0.25)):
        X.haversack(0.27, 0.075, 0.26)
    with group((0.19, -0.17, z), rot=(0, 0, 0.7), scale=(0.9, 0.9, 0.9)):
        X.canteen()
    with group((-0.12, -0.2, z), rot=(0, 0, 2.6)):
        X.tin_cup()
    with group((-0.06, -0.06, z), rot=(0, 0, 0.3)):
        X.hardtack()
    with group((0.56, -0.24, z), rot=(0, 0, 0.12)):
        X.folded_letter(0.19, 0.12, HAND, ("Camp near Falmouth", "Dear Mother,", "I am well and the boys", "are in good heart. Send", "socks if you can spare", "the wool."))


HAND = str(atlas.ROOT / "assets/second_copy/fonts/PetitFormalScript-Regular.ttf")
