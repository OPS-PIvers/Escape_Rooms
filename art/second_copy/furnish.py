"""What stands in the building: the hall's benches, case, frames and the
installation partitions in the five closed doorways; the rotunda's
timeline, panels and the bench with the curator's tray; Gallery III's
document case, map table, plate rack, convention model and panels; and
collections storage with its shelving, cart, flat file, phone and crates.

Every picture is a flat placeholder until its archival image arrives
(art/second_copy/DESIGN.md, Images). Lettering is type.
"""

from math import pi, sin

import studio
from props import museum
from props import finishes as F
from props.decor import wall_clock
from props.electronics import desk_phone
from props.tables import base_cabinets
from quay import crate
from shared import (
    DOOR_HEAD, DOOR_W, DOORWAYS, G3, HALL_L, HALL_W, ROT, STORE_W, STORE_Y0, STORE_Y1, TIMELINE, face,
)
from shell import run
from studio import box, bronze, ebony, group, item, oak, text

# Hook height on the timeline bays: the game hangs the tags here.
BAY_Z, BAY_H, BAY_W, BAY_OFF = 1.2, 1.5, 1.05, 0.68
FIXED = {"1849": ("MINNESOTA TERRITORY", "IS CREATED"), "1948": ("HUMPHREY CALLS FOR", "CIVIL RIGHTS")}


def framed(w, h, z, light=True, field=None):
    """A placeholder picture with a picture light over it, on a +Y wall."""
    museum.picture_frame(w, h, z, field=field)
    if light:
        with item("lights"), group((0, 0, z + h / 2 + 0.24)):
            museum.picture_light(min(0.9, w * 0.6), 3.0)


# ---- Hall --------------------------------------------------------------------


def hall_wall(side):
    """The frame of a hall long wall (as shell.hall_side builds it) and
    the map from a hall y to its local u."""
    if side < 0:
        return run((-HALL_W, 0), (-HALL_W, HALL_L)), lambda y: y
    return run((HALL_W, HALL_L), (HALL_W, 0)), lambda y: HALL_L - y


HALL_PANELS = {
    (-1, 9.5): ("THE HISTORIC WING", ("Built of Kasota limestone and oak,", "this wing opened to the public", "with six galleries round a", "domed rotunda.")),
    (-1, 14.5): ("COLLECTING A STATE", ("Letters, maps, tools and clothing", "given by families across", "Minnesota fill these rooms.", "Most of the collection is in storage.")),
    (1, 9.5): ("WHOSE HISTORY?", ("Dakota and Anishinaabe people,", "fur traders, farmers, workers", "and new arrivals all made", "Minnesota. Every gallery asks", "whose voices we hear.")),
    (1, 14.5): ("HANDLE WITH CARE", ("Paper, cloth and leather fade", "in light. Cases are kept dim", "and documents are rotated", "between display and storage.")),
}


def hall():
    # Two benches on the axis and the anniversary case between them.
    for y in (7.0, 17.0):
        with item(f"hall-bench-{int(y)}"), group((0, y, 0), rot=(0, 0, pi / 2)):
            museum.gallery_bench(2.0)
    with item("hall-case"), group((0, 12.0, 0), rot=(0, 0, pi / 2)):
        museum.vitrine(1.8, 0.85, 0.9)
        # Half installed for the anniversary: two mounted photographs
        # and an empty mount with the installer's slip.
        for x, filled in ((-0.52, True), (0.0, True), (0.52, False)):
            with group((x, 0.02, 0.916), rot=(-0.12, 0, 0)):
                box(0, 0, 0.012, 0.44, 0.34, 0.024, F.archival_board, 0.002)
                if filled:
                    box(0, 0, 0.0245, 0.36, 0.26, 0.001, F.placeholder_print, 0)
                else:
                    box(0.06, -0.05, 0.025, 0.2, 0.08, 0.001, F.copy_paper, 0)
                    text("INSTALL MONDAY", 0.06, -0.05, 0.0258, 0.018, ebony, "Sans-Bold", rot=(0, 0, 0))
    # The five closed doorways: installation partitions.
    for key, (side, y) in DOORWAYS.items():
        if key == "G3":
            continue
        s = -1 if side == "west" else 1
        frame, u = hall_wall(s)
        with frame, item(f"partition-{key}"), group((u(y), 0.2, 0.008)):
            museum.partition(DOOR_W - 0.09, DOOR_HEAD - 0.06, ("GALLERY CLOSED", "Anniversary displays", "being installed.", "Opening soon."), sign_w=0.9)
    # Frames and panels between the doorways.
    for s in (-1, 1):
        frame, u = hall_wall(s)
        with frame:
            for y in (6.5, 17.5):
                with item(f"hall-frame-{s}-{int(y)}"), group((u(y), 0, 0)):
                    framed(1.1, 0.8, 2.15)
            for y in (9.5, 14.5):
                title, lines = HALL_PANELS[(s, y)]
                with item(f"panel-hall-{s}-{int(y)}"), group((u(y), 0, 0)):
                    museum.exhibit_panel(1.7, 1.3, title, lines, z=2.1, title_size=0.075, body_size=0.046)


# ---- Rotunda -------------------------------------------------------------------


def on_face(k):
    """The frame of rotunda face k, centred on the face (+Y wall)."""
    x, y, yaw = face(k)
    # A few millimetres proud, so nothing shares the slanted wall's plane.
    return group((x + 0.004 * (ROT[0] - x) / 6.0, y + 0.004 * (ROT[1] - y) / 6.0, 0), rot=(0, 0, yaw))


ROTUNDA_PANELS = {
    3: ("MINNESOTA THROUGH TIME", ("This timeline runs from the first people", "on this land to today. Each bay marks", "a turning point. Objects from every", "gallery stand for its moment.")),
    9: ("READING THE TIMELINE", ("Oldest on the left, newest on the right.", "Each object tag names an event", "and an object number. Dates are", "on the bays, not on the tags.")),
    11: ("TODAY IN THE HISTORIC WING", ("The historic wing closes at 2:00 today", "while staff change the displays for", "the museum's anniversary.", "Thank you for visiting.")),
    1: ("GALLERY GUIDE", ("I   Land & First Peoples", "II   Fur Trade & Fort Snelling", "III   Treaties, Territory & Statehood", "IV   1862 & the Civil War", "V   Railroads, Immigrants & Industry", "VI   20th Century to Today")),
}


def rotunda():
    # The timeline: eight bays on the four faces either side of the door.
    for i, (k, side, date) in enumerate(TIMELINE):
        with on_face(k), group((side * BAY_OFF, 0, 0)), item(f"bay-{i}"):
            fixed = FIXED.get(date)
            museum.timeline_bay(date, BAY_W, BAY_H, BAY_Z, hook=not fixed)
            if fixed:
                museum.picture_frame(0.46, 0.34, BAY_Z + 0.88)
                box(0, -0.03, BAY_Z + 0.42, 0.56, 0.01, 0.16, F.label_card, 0.002)
                for j, line in enumerate(fixed):
                    text(line, 0, -0.036, BAY_Z + 0.45 - j * 0.05, 0.03, ebony, "Serif-Bold")
    # The timeline's title over the storage door.
    with on_face(6), item("timeline-title"):
        box(0, -0.012, 3.35, 2.4, 0.024, 0.3, studio.bronze, 0.004)
        museum.trim(0, -0.026, 3.35, 2.42, 0.32, 0.02, 0.01, studio.aged)
        text("MINNESOTA THROUGH TIME", 0, -0.03, 3.35, 0.13, studio.gold, "Serif-Bold", spacing=1.25)
    for k, (title, lines) in ROTUNDA_PANELS.items():
        with on_face(k), item(f"panel-rotunda-{k}"):
            museum.exhibit_panel(2.3, 1.5, title, lines, z=2.05, title_size=0.08, body_size=0.05)
            with item("lights"), group((0, 0, 3.05)):
                museum.picture_light(1.2, 4.0)
    for k in (2, 10):
        with on_face(k), item(f"rotunda-frame-{k}"):
            framed(1.7, 1.25, 2.15)
    # The bench under the dome, and on it the curator's tray of tags
    # from the closed galleries, waiting to be rehung.
    cx, cy = ROT
    with item("rotunda-bench"), group((cx, cy + 0.7, 0)):
        museum.gallery_bench(2.2)
    with item("tray"), group((cx - 0.3, cy + 0.7, 0.466)):
        box(0, 0, 0.006, 0.66, 0.4, 0.012, ebony, 0.003)
        box(0, 0, 0.0125, 0.62, 0.36, 0.002, F.case_felt, 0)
        for sy in (-1, 1):
            box(0, sy * 0.19, 0.022, 0.66, 0.02, 0.032, ebony, 0.004)
        for sx in (-1, 1):
            box(sx * 0.32, 0, 0.022, 0.02, 0.36, 0.032, ebony, 0.004)
        box(0.42, -0.02, 0.0015, 0.16, 0.11, 0.003, F.copy_paper, 0.001)
        text("FOR REHANG", 0.42, -0.0, 0.0032, 0.017, ebony, "Sans-Bold", rot=(0, 0, 0))
        text("timeline, rotunda", 0.42, -0.03, 0.0032, 0.012, ebony, "Sans-Regular", rot=(0, 0, 0))


# ---- Gallery III ------------------------------------------------------------------


CASE = (-10.0, 4.0)
MAP = (-7.6, 1.75)
RACK = (-9.35, 1.5)
MODEL = (-7.6, 6.5)
PLATE_YEARS = (1837, 1851, 1854, 1855, 1863)


def gallery3():
    # The empty constitution case, facing the doorway, roped off, with
    # the curator's note taped to its glass.
    with item("case"), group((CASE[0], CASE[1], 0), rot=(0, 0, pi / 2)):
        museum.document_case(drawer="case-drawer", glow=3.0)
        h, d, tilt = 0.82, 0.86, 0.26
        rise = d * 0.9 * sin(tilt)
        # Where the copy lay: felt a shade less faded, and the four brass
        # corner mounts that held it, now holding nothing.
        with group((0, 0, h + 0.02 + rise / 2), rot=(tilt, 0, 0)):
            box(0, 0, -0.0149, 0.56, 0.42, 0.0002, F.document_felt_unfaded, 0)
            for sx in (-1, 1):
                for sy in (-1, 1):
                    x, y = sx * 0.283, sy * 0.213
                    box(x - sx * 0.016, y, -0.0138, 0.04, 0.007, 0.0024, bronze, 0.0005)
                    box(x, y - sy * 0.016, -0.0138, 0.007, 0.04, 0.0024, bronze, 0.0005)
        with item("case-note"), group((0, 0, h + 0.02 + rise / 2), rot=(tilt, 0, 0)), group((0.32, -0.12, 0.0445)):
            box(0, 0, 0.001, 0.15, 0.11, 0.002, F.lined_blue, 0)
            box(0, 0, 0.0022, 0.146, 0.106, 0.0004, F.copy_paper, 0)
            for j in range(6):
                box(-0.01 + (j % 2) * 0.008, 0.035 - j * 0.014, 0.0026, 0.1 - (j % 3) * 0.02, 0.003, 0.0002, ebony, 0)
            for sx in (-1, 1):
                box(sx * 0.07, 0.05, 0.0028, 0.04, 0.018, 0.0004, F.label_card, 0)
    with item("stanchions"):
        for y in (2.95, 5.05):
            museum.stanchion(-9.0, y)
        museum.rope((-9.0, 2.95), (-9.0, 5.05), sag=0.1)
    with item("case-card"), group((-8.55, 2.75, 0), rot=(0, 0, pi / 2 + 0.35)):
        museum.label_stand(("THE MINNESOTA CONSTITUTION, 1857", "Two conventions wrote it, meeting in", "separate rooms. Each signed its own copy.", "The copies differ in more than 300 small", "ways. On display: the Democratic copy,", "on blue-tinted paper."), w=0.46, title_size=0.022, body_size=0.0135)
    # The map table and the rack of treaty plates.
    with item("map-table"), group((MAP[0], MAP[1], 0), rot=(0, 0, pi)):
        museum.map_table(drawer="map-drawer")
    with item("plate-rack"), group((RACK[0], RACK[1], 0), rot=(0, 0, pi)):
        museum.plate_rack([f"TREATY OF {y}" for y in PLATE_YEARS], [f"plate-{y}" for y in PLATE_YEARS])
    with item("label-map"), group((-6.2, 3.05, 0), rot=(0, 0, pi - 0.5)):
        museum.label_stand(("TREATIES AND THE LAND", "Lay each plate on the map in the order", "the treaties were signed. Each shows", "land the United States took by treaty."), w=0.44, title_size=0.024, body_size=0.014)
    # The 1857 convention: a model of the two parties in their own rooms.
    with item("convention-model"), group((MODEL[0], MODEL[1], 0)):
        museum.vitrine(1.6, 0.8, 0.9)
        convention_model()
    # Wall panels and frames.
    panels = [
        ("north", 2.0, "TWO CONVENTIONS, TWO COPIES", ("Republicans and Democrats would not", "sit together in 1857. They met in", "separate rooms and agreed on one text,", "then each side signed its own copy.")),
        ("south", 3.2, "WHAT THE TREATIES SAID", ("1837, 1851, 1854, 1855 and 1863.", "Other treaties: 1847, 1858, 1864,", "1866 and 1867. Promised payments", "often came late or not at all.")),
        ("west", 1.7, "TREATY RIGHTS TODAY", ("Tribal Nations are sovereign. Treaty", "rights to hunt, fish and gather still", "hold: in 1999 the U.S. Supreme Court", "upheld the Mille Lacs Band's rights.")),
        ("west", 6.0, "ELEVEN TRIBAL NATIONS", ("Seven Anishinaabe and four Dakota", "nations share geography with Minnesota", "today, each with its own government.")),
        ("east", 1.3, "GALLERY III", ("Treaties, Territory & Statehood", "1837-1858")),
    ]
    for wall, u, title, lines in panels:
        with run(*_ends(wall)), item(f"panel-g3-{wall}-{int(u * 10)}"), group((u, -0.011 if wall == "east" else 0, 0)):
            museum.exhibit_panel(2.0 if wall != "east" else 1.5, 1.3, title, lines, z=2.05, title_size=0.075, body_size=0.046)
            with item("lights"), group((0, 0, 2.95)):
                museum.picture_light(1.0, 3.0)
    frames = [("north", 5.5, 0.8, 0.8), ("south", 6.4, 1.0, 1.25), ("west", 3.85, 1.2, 0.9)]
    for wall, u, w, h in frames:
        with run(*_ends(wall)), item(f"frame-g3-{wall}"), group((u, 0, 0)):
            framed(w, h, 2.15)


def _ends(wall):
    x0, x1, y0, y1 = G3["x0"], G3["x1"], G3["y0"], G3["y1"]
    return {
        "north": ((x0, y1), (x1, y1)),
        "south": ((x1, y0), (x0, y0)),
        "west": ((x0, y0), (x0, y1)),
        "east": ((x1, y1), (x1, y0)),
    }[wall]


def convention_model():
    """Two chambers of the old capitol in miniature on a board, a hall
    between them: Republicans in one, Democrats in the other."""
    z = 0.916
    box(0, 0, z + 0.015, 1.36, 0.58, 0.03, oak, 0.004)
    box(0, 0, z + 0.031, 1.32, 0.54, 0.002, F.limestone, 0)
    for cx, name in ((-0.36, "REPUBLICANS"), (0.36, "DEMOCRATS")):
        with group((cx, 0.03, z + 0.032)):
            for sx in (-1, 1):
                box(sx * 0.25, 0, 0.04, 0.012, 0.38, 0.08, F.museum_plaster, 0.001)
            box(0, 0.19, 0.04, 0.512, 0.012, 0.08, F.museum_plaster, 0.001)
            for sx in (-1, 1):
                box(sx * 0.15, -0.19, 0.04, 0.2, 0.012, 0.08, F.museum_plaster, 0.001)
            # A carpeted floor, the chair's dais and rows of desks facing it,
            # a delegate seated at each (tiny figures, no faces).
            box(0, 0, 0.001, 0.488, 0.368, 0.002, F.oxblood_plaster, 0)
            box(0, 0.15, 0.012, 0.18, 0.06, 0.024, oak, 0.001)
            box(0, 0.165, 0.03, 0.03, 0.025, 0.035, ebony, 0.001)
            for r in range(4):
                for c in range(5):
                    x, y = -0.16 + c * 0.08, 0.06 - r * 0.06
                    box(x, y, 0.008, 0.05, 0.025, 0.016, oak, 0.001)
                    coat = (ebony, F.cart_grey, studio.wood)[(r * 5 + c) % 3]
                    studio.cyl(x, y - 0.024, 0.016, 0.009, 0.03, coat, n=10)
                    studio.ball(x, y - 0.024, 0.036, 0.011, 0.011, 0.012, F.tag_buff, n=10)
            text(name, 0, -0.24, 0.001, 0.022, ebony, "Serif-Bold", rot=(0, 0, 0))
    # The corridor between the chambers, and a committee table where
    # members of both sides met to agree on one text.
    with group((0, 0.03, z + 0.032)):
        box(0, -0.06, 0.001, 0.2, 0.2, 0.002, F.oxblood_plaster, 0)
        box(0, -0.06, 0.012, 0.1, 0.06, 0.024, oak, 0.001)


# ---- Collections storage -------------------------------------------------------------


CART = (0.4, 41.4)


def storage():
    w, y0, y1 = STORE_W, STORE_Y0, STORE_Y1
    # Steel archival shelving down the west wall, a free-standing range
    # beside it, and a bay on the east wall by the crates.
    for i in range(5):
        with item(f"shelving-{i}"), group((-w + 0.26, y0 + 0.95 + i * 1.21, 0), rot=(0, 0, pi / 2)):
            museum.archive_shelving(d=0.5, seed=11 + i, start=1 + i * 40)
    for i in range(2):
        with item(f"range-{i}"), group((-1.15, y0 + 1.88 + i * 1.21, 0), rot=(0, 0, pi / 2)):
            museum.archive_shelving(h=2.3, levels=5, seed=31 + i, both=True, start=201 + i * 60)
    with item("shelving-east"), group((w - 0.26, y0 + 2.0, 0), rot=(0, 0, -pi / 2)):
        museum.archive_shelving(d=0.5, h=2.3, levels=5, seed=41, start=321)
    # The north wall: a dehumidifier, the room's conditions, a clock.
    with item("dehumidifier"), group((2.45, y1 - 0.3, 0), rot=(0, 0, 0.1)):
        museum.dehumidifier()
    with group((1.3, y1, 0)):
        with item("storage-sign"):
            box(0, -0.006, 1.75, 0.62, 0.012, 0.34, F.label_card, 0.002)
            box(0, -0.0125, 1.88, 0.58, 0.001, 0.03, F.timeline_field, 0)
            for i, (line, size) in enumerate((("COLLECTIONS STORAGE", 0.04), ("Keep at 20 °C, 45–55 % humidity", 0.026), ("No food or drink · Gloves for metal", 0.026), ("Log every move on the rotation card", 0.026))):
                text(line, 0, -0.0125, 1.8 - i * 0.06 - (0.012 if i else 0), size, ebony, "Sans-Bold" if i == 0 else "Sans-Regular")
        with item("clock"), group((0, 0, 2.35)):
            wall_clock(hour=1, minute=52, second=10)
    # Flat file and a worktop on the north wall.
    with item("flat-file"), group((-0.9, y1 - 0.5, 0)):
        museum.flat_file()
    with item("worktop"), group((1.3, y1 - 0.32, 0)):
        base_cabinets(1.4)
    with item("notepad"), group((1.0, y1 - 0.4, 0.9), rot=(0, 0, 0.2)):
        museum.notepad()
    # Crates against the east wall by the door.
    with item("crates"):
        crate(w - 0.48, y0 + 0.6, 0, 0.8, 0.05, stencil="COLLECTIONS", stencil_sub="2008.14")
        crate(w - 0.5, y0 + 0.62, 0.77, 0.7, -0.08, stencil="FRAGILE", stencil_sub="THIS SIDE UP")
    # A fire extinguisher by the stair door, and a kick stool for the
    # top shelves.
    with run((w, y1), (w, y0)), group((2.45, 0, 0)), item("extinguisher"):
        museum.fire_extinguisher()
    with item("step-stool"), group((-2.35, y1 - 0.95, 0)):
        museum.step_stool()
    # The staff phone on its shelf, its sign above.
    with run((w, y1), (w, y0)), group((y1 - 41.0, 0, 0)):
        with item("phone-shelf"):
            museum.wall_phone_shelf()
            box(0, -0.006, 1.45, 0.32, 0.012, 0.16, F.label_card, 0.002)
            text("GUARD DESK", 0, -0.0125, 1.47, 0.03, ebony, "Sans-Bold")
            text("DIAL 0", 0, -0.0125, 1.42, 0.03, F.flag_red, "Sans-Bold")
        with item("phone"), group((0, -0.13, 0.9625 + 0.034)):
            desk_phone()
    # The curator's cart with both sealed folders and the rotation card.
    with item("cart"), group((CART[0], CART[1], 0)):
        museum.archive_cart()
        with item("rotation-card"), group((0.62, 0, 0.98), rot=(0, 0, pi / 2)):
            box(0, -0.004, -0.06, 0.13, 0.003, 0.1, F.label_card, 0.001)
            text("ROTATION", 0, -0.0062, -0.03, 0.016, ebony, "Sans-Bold")
            box(0, -0.004, 0.0, 0.06, 0.008, 0.02, F.alu, 0.002)
    for name, x, board, label in (
        ("folder-white", -0.26, F.archival_board, "REPUBLICAN COPY · 1857"),
        ("folder-blue", 0.26, F.blue_board, "DEMOCRATIC COPY · 1857"),
    ):
        with item(name), group((CART[0] + x, CART[1], 0.91)):
            museum.folder(0.48, 0.42, board, label)


def build():
    hall()
    rotunda()
    gallery3()
    storage()
