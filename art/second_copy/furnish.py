"""What stands in the building: the hall's benches, case, frames and the
installation partitions in the three closed doorways; the rotunda's
timeline, panels and the bench with the curator's tray; Gallery III's
document case, map table, plate rack, convention model and panels; and
collections storage with its shelving, cart, flat file, phone and crates.

Every picture is a flat placeholder until its archival image arrives
(art/second_copy/DESIGN.md, Images). Lettering is type.
"""

from contextlib import contextmanager
from math import cos, pi, sin

import atlas
import studio
import words
from props import exhibits, museum
from props import finishes as F
from props.decor import wall_clock
from props.electronics import desk_phone
from props.tables import base_cabinets
from quay import crate
from shared import (
    COUNTER, COUNTER_D, COUNTER_H, COUNTER_W, FORT_CASE, G1, G2, GALLERY_H, G1_DIORAMA, G1_DIORAMA_DEPTH, G1_TOOLS_CASE, G3, HALL_L,
    HALL_W, RELIEF, ROT, STORE_W, STORE_Y0, STORE_Y1, TIMELINE, VOYAGEUR, face,
)
from shell import run
from studio import box, bronze, ebony, group, item, oak, text

# Hook height on the timeline bays: the game hangs the tags here.
BAY_Z, BAY_H, BAY_W, BAY_OFF = 1.2, 1.5, 1.05, 0.68
# The two bays that come filled: a picture and a museum label (title,
# caption, picture credit).
FIXED = {
    "1849": (
        "Minnesota Territory is created",
        ("Congress creates Minnesota Territory on", "March 3, 1849. Alexander Ramsey is its", "first governor."),
        ("Capt. John Pope\u2019s map of the territory, 1849.", "Library of Congress"),
    ),
    "1948": (
        "Humphrey calls for civil rights",
        ("At the Democratic National Convention,", "Minneapolis mayor Hubert H. Humphrey asks his", "party to \u201cwalk forthrightly into the bright", "sunshine of human rights.\u201d"),
        ("Senator Humphrey in Washington, D.C., 1959.", "Library of Congress"),
    ),
}


def picture(file):
    """(material, uv) for a picture in the room's atlas (atlas.py), or
    None while it hasn't arrived."""
    if file not in atlas.arrived():
        return None
    return studio.atlas, atlas.uv(file)


def framed(w, h, z, light=True, field=None, image=None):
    """A picture with a picture light over it, on a +Y wall: the image
    file once it has arrived, a flat placeholder until then."""
    pic = (picture2(image) if image in atlas.SHEET2 else picture(image)) if image else None
    museum.picture_frame(w, h, z, field=field, image=pic)
    if light:
        with item("lights"), group((0, 0, z + h / 2 + 0.24)):
            museum.picture_light(min(0.9, w * 0.6), 3.0)


def on_wall(rect, wall, u):
    """The frame of a gallery wall (shared.py's rect), `u` metres along it
    from its left end as a visitor sees it. The hall wall's plaster stands
    a centimetre proud (shell.gallery)."""
    a, b = _ends(wall, rect)
    hall = "east" if rect["x1"] < 0 else "west"
    if wall == hall:
        ux, uy = b[0] - a[0], b[1] - a[1]
        # Into the room by the plaster's thickness.
        nx, ny = uy, -ux
        ln = (nx * nx + ny * ny) ** 0.5
        a = (a[0] + nx / ln * 0.0105, a[1] + ny / ln * 0.0105)
        b = (b[0] + nx / ln * 0.0105, b[1] + ny / ln * 0.0105)
    frame = run(a, b)
    return _along(frame, u)


@contextmanager
def _along(frame, u):
    with frame, group((u, 0, 0)):
        yield


def wall_light(z, w=1.0, power=3.0):
    """A picture light on the current wall at height z."""
    with item("lights"), group((0, 0, z)):
        museum.picture_light(w, power)


def printed(key, w, size=0.06, title_size=0.1, top=2.5, light=True, fit=None):
    """A board from words.py on the current wall, with its light."""
    v = words.BOARDS[key]
    band = getattr(F, f"band_{v['g']}") if v["g"] else ebony
    with item(f"panel-{key}"):
        h = exhibits.board(w, v["title"], v["body"], v["kicker"], band, top, size, title_size, v["note"], fit=fit)
    if light:
        wall_light(top + 0.17, min(1.1, w * 0.6), 3.0)
    return h


def board_on(rect, wall, u, key, w, **kw):
    with on_wall(rect, wall, u):
        return printed(key, w, **kw)


def spot(at, aim, power, size=0.1):
    """A black track spot hung from the ceiling point `at`, turned to
    `aim`. Call it inside item("lights")."""
    hx, hy, tz = at
    head = (hx, hy, tz - 0.19)
    studio.bar((hx, hy, tz - 0.03), head, 0.008, studio.black)
    d = [aim[k] - head[k] for k in range(3)]
    ln = sum(c * c for c in d) ** 0.5
    d = [c / ln for c in d]
    back = tuple(head[k] - d[k] * 0.06 for k in range(3))
    mouth = tuple(head[k] + d[k] * 0.1 for k in range(3))
    studio.bar(back, mouth, 0.045, studio.black, n=24)
    studio.light(tuple(mouth[k] + d[k] * 0.01 for k in range(3)), power, "ffe6c4", 0.08, aim, size)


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


# The four hall paintings (IMAGES.md, prompts 1-4), 10:7.
HALL_PAINTINGS = {
    (-1, 6.5): "hall_prairie.jpg",
    (-1, 17.5): "hall_pines.jpg",
    (1, 6.5): "hall_north_shore.jpg",
    (1, 17.5): "hall_river_bluffs.jpg",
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
    # Frames and panels between the doorways.
    for s in (-1, 1):
        frame, u = hall_wall(s)
        with frame:
            for y in (6.5, 17.5):
                with item(f"hall-frame-{s}-{int(y)}"), group((u(y), 0, 0)):
                    framed(1.5, 1.05, 2.15, image=HALL_PAINTINGS[(s, y)])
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
                museum.picture_frame(0.46, 0.34, BAY_Z + 0.88, image=picture(f"bay_{date}.jpg"))
                title, caption, credit = fixed
                box(0, -0.03, BAY_Z + 0.41, 0.44, 0.012, 0.24, F.label_card, 0.002)
                left = -0.18
                text(title, left, -0.0365, BAY_Z + 0.49, 0.03, ebony, "Serif-Bold", align="LEFT")
                for j, line in enumerate(caption):
                    text(line, left, -0.0365, BAY_Z + 0.452 - j * 0.024, 0.019, ebony, "Serif-Regular", align="LEFT")
                for j, line in enumerate(credit):
                    text(line, left, -0.0365, BAY_Z + 0.335 - j * 0.02, 0.015, ebony, "Serif-Italic", align="LEFT")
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
    for k, file in ((2, "rotunda_capitol.jpg"), (10, "rotunda_falls.jpg")):
        with on_face(k), item(f"rotunda-frame-{k}"):
            framed(1.7, 1.25, 2.15, image=file)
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
RACK = (-9.75, 1.5)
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
        # The staff's sticky note on the glass is live, so it can come away
        # once a copy is loaded (assets/js/second_copy/props.js).
    with item("stanchions"):
        for y in (2.95, 5.05):
            museum.stanchion(-9.0, y)
        museum.rope((-9.0, 2.95), (-9.0, 5.05), sag=0.1)
    with item("case-card"), group((-8.55, 2.75, 0), rot=(0, 0, pi / 2 + 0.35)):
        museum.label_stand(("THE MINNESOTA CONSTITUTION, 1857", "Two conventions wrote it, meeting in", "separate rooms. Each signed its own copy.", "The copies differ in more than 300 small", "ways. On display: the Democratic copy,", "on blue-tinted paper."), w=0.46, title_size=0.022, body_size=0.0135)
    # The map table and the rack of treaty plates.
    with item("map-table"), group((MAP[0], MAP[1], 0), rot=(0, 0, pi)):
        museum.map_table(drawer="map-drawer", image=None)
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
    frames = [("north", 5.5, 1.0, 0.75, "g3_capitol.jpg"), ("south", 6.4, 1.0, 1.25, "g3_ramsey.jpg"), ("west", 3.85, 1.62, 0.9, "g3_treaty.jpg")]
    for wall, u, w, h, file in frames:
        with run(*_ends(wall)), item(f"frame-g3-{wall}"), group((u, 0, 0)):
            framed(w, h, 2.15, image=file)


def _ends(wall, rect=G3):
    x0, x1, y0, y1 = rect["x0"], rect["x1"], rect["y0"], rect["y1"]
    return {
        "north": ((x0, y1), (x1, y1)),
        "south": ((x1, y0), (x0, y0)),
        "west": ((x0, y0), (x0, y1)),
        "east": ((x1, y1), (x1, y0)),
    }[wall]


def convention_model():
    """Two chambers of the old capitol in miniature on a board, a hall
    between them: Republicans in one, Democrats in the other. A cutaway
    model: tall windowed back walls stepping down to low fronts, so the
    visitor looks in on each chamber at its work."""
    from random import Random

    rnd = Random(1857)
    z = 0.916
    box(0, 0, z + 0.015, 1.36, 0.58, 0.03, oak, 0.004)
    box(0, 0, z + 0.031, 1.32, 0.54, 0.002, F.case_felt, 0)
    coats = (ebony, studio.wood, F.cart_grey, F.archive_blue, F.bench_leather)
    for cx, name in ((-0.36, "REPUBLICANS"), (0.36, "DEMOCRATS")):
        with group((cx, 0.03, z + 0.032)):
            _chamber_walls()
            # A carpeted floor, the speaker's dais and rows of desks.
            box(0, 0, 0.001, 0.488, 0.368, 0.002, F.oxblood_plaster, 0)
            box(0, 0.14, 0.008, 0.22, 0.08, 0.016, oak, 0.001)
            box(0, 0.125, 0.025, 0.12, 0.03, 0.018, oak, 0.001)
            box(0, 0.165, 0.035, 0.034, 0.012, 0.05, ebony, 0.001)
            box(0, 0.155, 0.022, 0.034, 0.03, 0.006, ebony, 0.001)
            _delegate(0, 0.155, 0.016, rnd, ebony, seated=True)
            for r in range(4):
                for c in range(5):
                    x, y = -0.16 + c * 0.08, 0.06 - r * 0.06
                    box(x, y, 0.008, 0.05, 0.025, 0.016, oak, 0.001)
                    if rnd.random() < 0.6:
                        box(x + rnd.uniform(-0.01, 0.01), y, 0.0165, 0.014, 0.01, 0.001, F.copy_paper, 0)
                    roll = rnd.random()
                    if roll < 0.1:
                        continue
                    coat = rnd.choice(coats)
                    if roll < 0.22:
                        _delegate(x + 0.03, y - 0.012, 0.002, rnd, coat, seated=False)
                    else:
                        _delegate(x, y - 0.024, 0.002, rnd, coat, seated=True)
            text(name, 0, -0.24, 0.001, 0.022, ebony, "Serif-Bold", rot=(0, 0, 0))
    # The corridor between the chambers, and a committee table where
    # members of both sides met to agree on one text.
    with group((0, 0.03, z + 0.032)):
        box(0, -0.06, 0.001, 0.2, 0.26, 0.002, F.oxblood_plaster, 0)
        box(0, -0.06, 0.012, 0.09, 0.05, 0.024, oak, 0.001)
        box(0, -0.06, 0.0245, 0.03, 0.02, 0.001, F.copy_paper, 0)
        for k, (dx, dy) in enumerate(((-0.06, -0.075), (-0.06, -0.045), (0.06, -0.075), (0.06, -0.045), (0.0, -0.1))):
            _delegate(dx, dy, 0.002, rnd, coats[k % len(coats)], seated=True)


def _chamber_walls():
    """Walls of one chamber, centred: a back wall with tall windows and a
    cornice, side walls that step down toward the front, and a low front
    wall with a doorway."""
    m, trim_m = F.limestone, F.limestone_dark
    w, d, t = 0.5, 0.38, 0.012
    tall, low = 0.13, 0.035
    box(0, d / 2, tall / 2, w + t, t, tall, m, 0.001)
    box(0, d / 2, tall - 0.004, w + t + 0.008, t + 0.008, 0.008, trim_m, 0.001)
    box(0, d / 2, 0.006, w + t + 0.006, t + 0.006, 0.012, trim_m, 0.001)
    # Tall windows, seen from inside and out.
    for k in range(5):
        x = -0.2 + k * 0.1
        for face in (-1, 1):
            box(x, d / 2 + face * 0.0065, 0.075, 0.03, 0.002, 0.07, F.slot_dark, 0)
            box(x, d / 2 + face * 0.009, 0.039, 0.036, 0.006, 0.004, trim_m, 0.001)
            box(x, d / 2 + face * 0.0075, 0.113, 0.038, 0.003, 0.006, trim_m, 0.001)
    for sx in (-1, 1):
        x = sx * w / 2
        box(x, d / 4, tall / 2, t, d / 2, tall, m, 0.001)
        box(x, d / 4, tall - 0.004, t + 0.008, d / 2 + 0.008, 0.008, trim_m, 0.001)
        box(x, -d / 4, (low + 0.03) / 2, t, d / 2, low + 0.03, m, 0.001)
        for y in (0.05, 0.13):
            box(x, y, 0.08, t + 0.002, 0.03, 0.07, F.slot_dark, 0)
    for sx in (-1, 1):
        box(sx * 0.15, -d / 2, low / 2, 0.2, t, low, m, 0.001)


def _delegate(x, y, z, rnd, coat, seated=True):
    """A tiny faceless figure: a coat, a head, and for some a dark crown
    of hair. Seated figures face the speaker (+Y)."""
    body = rnd.uniform(0.026, 0.032) if seated else rnd.uniform(0.045, 0.052)
    r = rnd.uniform(0.0085, 0.0105)
    lean = rnd.uniform(-0.12, 0.12)
    with group((x, y, z), rot=(0, 0, lean)):
        studio.cyl(0, 0, body / 2, r, body, coat, n=12)
        studio.cyl(0, 0, body - 0.002, r * 1.15, 0.006, coat, n=12)
        head = rnd.uniform(0.0095, 0.0115)
        studio.ball(0, 0.001, body + head * 0.95, head, head, head * 1.08, F.tag_buff, n=12)
        if rnd.random() < 0.7:
            studio.ball(0, -0.001, body + head * 1.3, head * 1.02, head * 1.02, head * 0.7, rnd.choice((ebony, studio.wood, F.cart_grey)), n=12)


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
            desk_phone(cord_back=True)
    # The curator's cart with both sealed folders and the rotation card.
    with item("cart"), group((CART[0], CART[1], 0)):
        museum.archive_cart()
        # Hung on the push handle by a spring clip, facing out from the end.
        with item("rotation-card"), group((0.665, 0, 0.96), rot=(0, 0, pi / 2)):
            box(0, 0, 0.0185, 0.03, 0.042, 0.003, F.alu, 0.001)
            box(0, -0.0195, -0.008, 0.03, 0.003, 0.05, F.alu, 0.001)
            box(0, 0.0195, 0.004, 0.03, 0.003, 0.026, F.alu, 0.001)
            box(0, -0.0225, -0.078, 0.13, 0.003, 0.1, F.label_card, 0.001)
            text("ROTATION", 0, -0.0245, -0.05, 0.016, ebony, "Sans-Bold")
            for k in range(3):
                box(0, -0.0242, -0.075 - k * 0.014, 0.09, 0.0004, 0.002, ebony, 0)
    for name, x, board, label in (
        ("folder-white", -0.26, F.archival_board, "REPUBLICAN COPY · 1857"),
        ("folder-blue", 0.26, F.blue_board, "DEMOCRATIC COPY · 1857"),
    ):
        with item(name), group((CART[0] + x, CART[1], 0.91)):
            museum.folder(0.48, 0.42, board, label)


# ---- Gallery I ------------------------------------------------------------------

# The relief table (shared.RELIEF is its centre): its size, and where each
# channel leaves the bed, on the apron below (relief.py).
RELIEF_TABLE = dict(w=1.86, d=1.96, h=0.86, bed_z=0.78, drawer_x=-0.3)
GATES = {
    # name: (apron, offset along it)
    "north": ("north", -0.212),
    "south": ("south", 0.432),
    "east": ("east", 0.266),
}
SEA_LABELS = ("HUDSON\nBAY", "GULF OF\nMEXICO", "ATLANTIC\nOCEAN")

G1_PANELS = [
    # (wall, u, width, title, lines)
    ("south", 7.05, 1.8, "BDOTE", ("In Dakota, bdote means a place where", "two waters come together. Where the", "Minnesota River meets the Mississippi", "is, for many Dakota people, the place", "of their beginning.")),
    ("south", 5.1, 1.8, "MNI S\u00d3TA MAKOCE", ("The Dakota homeland: the land where", "the waters reflect the skies. Dakota", "people have lived here for thousands", "of years, and live here today.")),
    ("south", 3.15, 1.8, "THE GREAT MIGRATION", ("Anishinaabe teachings tell of a", "journey west from the Atlantic shore", "to the place where food grows on", "the water: manoomin, wild rice.")),
    ("south", 1.2, 1.8, "THE SEASONAL ROUND", ("Spring: the sugar bush, tapping maples.", "Summer: fishing, gardens, birchbark.", "Late summer: ricing on the lakes.", "Winter: hunting, trapping, stories.")),
    ("north", 0.65, 1.1, "THREE WATERS", ("Rain that falls on Minnesota", "leaves for three seas: Hudson", "Bay, the Gulf of Mexico and the", "Atlantic Ocean. Near Hibbing,", "one hill sheds water to all three.")),
    ("east", 6.2, 1.5, "GALLERY I", ("Land & First Peoples", "From the ice to today")),
]
LANGUAGE = (
    "WORDS FOR THE LAND",
    (
        "DAKOTA",
        "Mni S\u00f3ta Makoce \u00b7 land where the waters reflect the skies",
        "Bdote \u00b7 where two waters come together",
        "w\u00e9tu, spring \u00b7 bdok\u00e9tu, summer \u00b7 pta\u014by\u00e9tu, fall \u00b7 wan\u00edyetu, winter",
        "",
        "OJIBWE",
        "Gichigami \u00b7 Lake Superior, the great sea",
        "Misi-ziibi \u00b7 the Mississippi, the great river",
        "ziigwan, spring \u00b7 niibin, summer \u00b7 dagwaagin, fall \u00b7 biboon, winter",
    ),
)
BIOMES = [
    # (u along the west wall, title, lines, photograph)
    (1.55, "TALLGRASS PRAIRIE", ("Grasses taller than a person once", "covered the south and west."), "g1_prairie.jpg"),
    (3.8, "DECIDUOUS FOREST", ("The Big Woods: maple, basswood and", "oak, from the southeast to the northwest."), "g1_big_woods.jpg"),
    (6.05, "CONIFEROUS FOREST", ("Pine, spruce and fir across the", "north, on thin soil over old rock."), "g1_north_woods.jpg"),
]
CANOE = (-8.6, 17.25)


def gallery1():
    import diorama
    import relief

    cx, cy = RELIEF
    T = RELIEF_TABLE
    # The Three Waters table: the relief of Minnesota in a deep tray, the
    # three gate dials on the aprons where its channels leave the bed, the
    # drawer for the tag, and a vial of water on the rim.
    with item("relief-table"):
        with group((cx, cy, 0)):
            museum.relief_table(T["w"], T["d"], T["h"], relief.BED_W, relief.BED_D, T["bed_z"], drawer="relief-drawer", drawer_x=T["drawer_x"])
        relief.build(cx, cy, T["bed_z"], dials=_gate_pivots())
        with item("vial"), group((cx + T["w"] / 2 - 0.06, cy + T["d"] / 2 - 0.12, T["h"])):
            museum.vial_stand()
    for key, (apron, off) in GATES.items():
        with item(f"gate-{key}"), group(*_apron(apron, off)):
            museum.selector_plate(SEA_LABELS, f"gate-needle-{key}")
    with item("lights"):
        studio.light((cx, cy, 4.2), 70, "ffe3bf", 0.6, (cx, cy, 0.8), 0.6)
    with item("label-relief"), group((-7.25, 18.55, 0), rot=(0, 0, pi / 2 + 0.6)):
        museum.label_stand(("THREE WATERS", "A plaster relief of Minnesota. Turn the", "dial where each river leaves the map", "to the sea its water reaches, then", "pour a drop on the Hill of Three Waters."), w=0.46, title_size=0.027, body_size=0.016)
    # The glacier diorama in the north wall.
    x0, x1, sill, head = G1_DIORAMA
    with item("diorama"), group(((x0 + x1) / 2, G1["y1"], 0)):
        museum.diorama_window(x1 - x0, head - sill, G1_DIORAMA_DEPTH, sill, image=picture("g1_diorama_sky.jpg"), light_power=10.0)
        with group((0, 0, sill)):
            diorama.build(x1 - x0, G1_DIORAMA_DEPTH)
        # The label on a low oak rail along the sill, tipped toward the
        # visitor so it reads from a step back. Kept low and shallow so it
        # doesn't hide the lake's front edge from a standing visitor.
        with group((0, -0.15, sill + 0.025), rot=(0.25, 0, 0)):
            box(0, -0.01, 0.015, 1.9, 0.17, 0.03, oak, 0.004)
            with group((0, 0, 0.0305)):
                box(0, -0.01, 0.0, 1.8, 0.15, 0.002, F.label_card, 0.0005)
                text("THE ICE MELTS \u00b7 ABOUT 12,000 YEARS AGO", 0, 0.03, 0.0014, 0.034, ebony, "Serif-Bold", rot=(0, 0, 0))
                text("A model of the last glacier\u2019s edge as it melted back, leaving", 0, -0.02, 0.0014, 0.022, ebony, "Serif-Regular", rot=(0, 0, 0))
                text("lakes, gravel ridges and boulders carried from the north.", 0, -0.055, 0.0014, 0.022, ebony, "Serif-Regular", rot=(0, 0, 0))
    # The birchbark canoe on its plinth, before the Anishinaabe panels.
    with item("canoe"), group((CANOE[0], CANOE[1], 0)):
        museum.canoe_stand()
        with group((0, 0, 0.14 + 0.42)):
            # The bark picture (canoe_bark.jpg, view.js) gives the grain.
            museum.birchbark_canoe(grain=not (atlas.HERE / "pictures" / atlas.BARK).exists())
    # Two track spots on the ceiling in front of it, each thrown along the
    # hull from one end, so the light rakes the bark and picks out the ribs
    # pressing through it, the lapped panels and the seams.
    with item("lights"):
        # Between the gallery's drum lights (y 18.1), clear of both.
        ty, tz = CANOE[1] + 1.5, GALLERY_H
        box(CANOE[0], ty, tz - 0.015, 3.0, 0.04, 0.03, studio.black, 0.004)
        for sx in (-1, 1):
            hx = CANOE[0] + sx * 1.3
            aim = (CANOE[0] - sx * 0.55, CANOE[1] + 0.32, 0.72)
            head = (hx, ty, tz - 0.19)
            studio.bar((hx, ty, tz - 0.03), head, 0.008, studio.black)
            d = [aim[k] - head[k] for k in range(3)]
            ln = sum(c * c for c in d) ** 0.5
            d = [c / ln for c in d]
            back = tuple(head[k] - d[k] * 0.06 for k in range(3))
            mouth = tuple(head[k] + d[k] * 0.1 for k in range(3))
            studio.bar(back, mouth, 0.045, studio.black, n=24)
            studio.light(tuple(mouth[k] + d[k] * 0.01 for k in range(3)), 22, "ffe6c4", 0.08, aim, 0.08)
    # Its label on the plinth by the stern, facing the visitor (north).
    with item("label-canoe"), group((CANOE[0] + 1.9, CANOE[1] + 0.36, 0.1465), rot=(0, 0, pi)):
        box(0, 0, 0.06, 0.42, 0.12, 0.12, ebony, 0.004)
        # Tipped toward the visitor (local -Y, north once turned), the
        # heading on the upper edge.
        with group((0, 0.0, 0.15), rot=(0.5, 0, 0)):
            box(0, 0, 0, 0.4, 0.1, 0.004, F.label_card, 0.001)
            text("BIRCHBARK CANOE", 0, 0.027, 0.0025, 0.02, ebony, "Serif-Bold", rot=(0, 0, 0))
            text("Bark sewn with spruce root over cedar,", 0, 0.0, 0.0025, 0.0128, ebony, "Serif-Regular", rot=(0, 0, 0))
            text("seams sealed with spruce gum.", 0, -0.02, 0.0025, 0.0128, ebony, "Serif-Regular", rot=(0, 0, 0))
    # The canoe maker's tools in a wall case.
    with item("tools-case"), group((G1_TOOLS_CASE, G1["y1"], 0)):
        museum.wall_case(1.4, 2.2, 0.42, shelves=2, light_power=6.0, shelf_m=F.case_felt, bay_power=6.0)
        _tools()
    # Panels and the biome views.
    for wall, u, w, title, lines in G1_PANELS:
        with run(*_ends(wall, G1)), item(f"panel-g1-{wall}-{int(u * 10)}"), group((u, -0.011 if wall == "east" else 0, 0)):
            # Each panel sized to its text, with the margins the hall's use.
            # A wall's panels share one height and one line, set by its
            # longest text.
            body = 0.05 if w > 1.2 else 0.042
            rows = max(len(p[4]) for p in G1_PANELS if p[0] == wall)
            h = 0.25 + rows * body * 1.6 + 0.12
            museum.exhibit_panel(w, h, title, lines, z=2.0, title_size=0.08 if w > 1.2 else 0.07, body_size=body)
            with item("lights"), group((0, 0, 2.0 + h / 2 + 0.24)):
                museum.picture_light(min(1.0, w * 0.6), 3.0)
    with run(*_ends("east", G1)), item("panel-g1-words"), group((1.35, -0.011, 0)):
        h = 0.25 + len(LANGUAGE[1]) * 0.045 * 1.6 + 0.12
        museum.exhibit_panel(2.3, h, LANGUAGE[0], LANGUAGE[1], z=2.0, title_size=0.075, body_size=0.045)
        with item("lights"), group((0, 0, 2.0 + h / 2 + 0.24)):
            museum.picture_light(1.2, 3.0)
    for u, title, lines, photo in BIOMES:
        with run(*_ends("west", G1)), item(f"frame-g1-{int(u * 10)}"), group((u, 0, 0)):
            framed(1.5, 1.0, 2.2, image=photo)
            museum.exhibit_panel(1.1, 0.28, title, lines, z=1.39, title_size=0.05, body_size=0.042, title_drop=0.065, body_drop=0.14)


def _apron(apron, off):
    """The group (pos, rot) for a selector plate on an apron face."""
    cx, cy = RELIEF
    T = RELIEF_TABLE
    z = T["h"] - 0.12
    if apron == "north":
        return (cx + off, cy + T["d"] / 2, z), (0, 0, pi)
    if apron == "south":
        return (cx + off, cy - T["d"] / 2, z), (0, 0, 0)
    return (cx + T["w"] / 2, cy + off, z), (0, 0, pi / 2)


def _gate_pivots():
    """Each gate needle's pivot and turning axis (the plate's normal, into
    the table) in the room's frame, for the game."""
    out = {}
    for key, (apron, off) in GATES.items():
        (x, y, z), (_, _, yaw) = _apron(apron, off)
        # The plate's local +Y (into its face) turned by the yaw; the
        # needle pivots 1.05 cm in front of the face, SELECT_PIVOT above the
        # plate's bottom edge (museum.selector_plate).
        ax, ay = -sin(yaw), cos(yaw)
        out[key] = dict(
            pivot=[round(x - ax * 0.0105, 4), round(y - ay * 0.0105, 4), round(z - museum.SELECT_H / 2 + museum.SELECT_PIVOT, 4)],
            axis=[round(ax, 4), round(ay, 4), 0.0],
            angle=museum.SELECT_ANGLE,
        )
    return out


def _tools():
    """The canoe maker's tools on the wall case's deck and shelves, each
    with its label card (wall case frame: the wall at y = 0)."""
    shelves = [0.24, 0.24 + 1.8 / 3, 0.24 + 3.6 / 3]
    deck, low, high = shelves[0] + 0.005, shelves[1] + 0.006, shelves[2] + 0.006
    with group((-0.38, -0.22, deck)):
        museum.makak()
    with group((0.05, -0.2, deck), rot=(0, 0, 0.15)):
        cyl_roll()
    with group((0.36, -0.2, deck), rot=(0, 0, pi / 2)):
        museum.rib_bundle(4, 0.3)
    # A length of sewn gunwale on brackets on the felt of the middle bay.
    with group((0, -0.03, (low + high) / 2 + 0.08)):
        museum.gunwale_sample(1.0)
    # A sewn bark sample on the felt above the top shelf.
    with group((0, -0.031, high + 0.1)):
        museum.bark_panel(0.8, 0.34, picture=(atlas.HERE / "pictures" / atlas.BARK).exists())
    with group((-0.34, -0.21, low), rot=(0, 0, 0.2)):
        museum.crooked_knife()
    with group((-0.08, -0.22, low + 0.008), rot=(0, 0, -0.3)):
        museum.awl()
    with group((0.2, -0.17, low)):
        museum.root_coil()
    with group((0.4, -0.25, low), rot=(0, 0, 0.7)):
        museum.root_coil(0.042, 5)
    with group((0.02, -0.12, low), rot=(0, 0, 0.1)):
        cyl_roll(0.6)
    with group((-0.2, -0.2, high)):
        museum.pitch_cake()
    with group((0.22, -0.2, high), rot=(0, 0, 0.4)):
        museum.makak(0.11, 0.08, 0.08)
    cards = [
        (deck, "Makak and bark roll", "Containers for rice and sugar."),
        (low, "Crooked knife, awl, root", "For shaping cedar and sewing bark."),
        (high, "Spruce gum, small makak", "Gum seals the canoe\u2019s seams."),
    ]
    for z, title, line in cards:
        # Tipped toward the visitor, the heading on the upper (back) edge.
        with group((0, -0.33, z + 0.017), rot=(0.35, 0, 0)):
            box(0, 0, 0.0, 0.5, 0.09, 0.003, F.label_card, 0.0008)
            text(title, 0, 0.016, 0.0018, 0.021, ebony, "Serif-Bold", rot=(0, 0, 0))
            text(line, 0, -0.018, 0.0018, 0.0155, ebony, "Serif-Regular", rot=(0, 0, 0))


def cyl_roll(s=1.0):
    """A roll of birch bark, white side out, tied with root (s scales it)."""
    r, L = 0.045 * s, 0.26 * s
    studio.cyl(0, 0, r, r, L, F.birch_white, rot=(0, pi / 2, 0), n=24)
    studio.cyl(L / 2 + 0.001, 0, r, r * 0.84, 0.004, F.birch_inner, rot=(0, pi / 2, 0), n=24)
    for x in (-0.27 * L, 0.27 * L):
        studio.ring(x, 0, r, r + 0.001, 0.002, F.spruce_root, rot=(0, pi / 2, 0), n=24)
    for k in range(8):
        a = 0.4 + k * 0.7
        studio.box(-L / 2 + 0.03 + k * (L - 0.06) / 7, -r * sin(a) * 1.01, r + r * cos(a) * 1.01, 0.02 * s, 0.0018, 0.001, F.lenticel, 0, rot=(a, 0, 0))

# ---- Gallery II ------------------------------------------------------------------

# The strongbox stands on the floor at the counter's east end, its lid
# hinged at the back (the game opens it, view.js).
STRONGBOX = (-8.15, 14.25)
# Fixed: the trader's three unsettled entries (story.js ledger) come to 3,
# 7 and 6 at the board's prices. The wheels as the last visitor left them.
STRONGBOX_DIGITS = (1, 4, 8)
PRICES = [
    ("Copper kettle", 6),
    ("Wool blanket", 4),
    ("Cloth, one fathom", 3),
    ("Steel trap", 3),
    ("Axe", 2),
    ("Knife", 1),
    ("Silver brooches, four", 1),
    ("Beads, one string", 1),
]
# The open ledger's two pages, as written (story.js has the same entries).
LEDGER_LEFT = (
    "May the 1st.",
    "The widow at the rice lake,",
    "my wife\u2019s aunt, brings 9",
    "beaver. Takes a blanket and",
    "a fathom of cloth.",
    ("Balance", "2"),
    "",
    "May the 4th.",
    "My wife\u2019s father, from the",
    "Pigeon River, brings 14",
    "beaver. Takes a kettle, a",
    "blanket and a knife.",
    ("Balance", ""),
)
LEDGER_RIGHT = (
    "May the 9th.",
    "Her brother and his son,",
    "back from the winter hunt,",
    "bring 15. Take an axe, a",
    "steel trap and a fathom",
    "of cloth.",
    ("Balance", ""),
    "",
    "May the 12th.",
    "Our partner, who winters",
    "with my wife\u2019s people,",
    "brings 21. Takes two",
    "blankets, a kettle and a",
    "string of beads.",
    ("Balance", ""),
)
HAND = str(atlas.ROOT / "assets/second_copy/fonts/PetitFormalScript-Regular.ttf")
CHALK = str(atlas.ROOT / "assets/second_copy/fonts/Kalam-Regular.ttf")
G2_PANELS = [
    # (wall, u, width, title, lines)
    ("south", 1.4, 1.7, "KINSHIP AND TRADE", ("Trade ran on relationships. Traders", "married into Dakota and Ojibwe", "families, and goods passed between", "relatives and partners as gifts and", "credit. A trader who broke faith", "soon had no one to trade with.")),
    ("west", 1.35, 1.6, "THE VOYAGEURS", ("Paddlers from Montreal carried trade", "goods west and furs east, singing to", "keep the stroke. Where rapids or land", "blocked the way, they carried every", "load on their backs in 90-pound packs.")),
    ("east", 1.35, 1.5, "GALLERY II", ("Fur Trade & Fort Snelling", "1700s to 1840s")),
]
SCOTT = ("DRED AND HARRIET SCOTT", ("In the 1830s, Dred Scott and Harriet Robinson", "were enslaved at Fort Snelling, where federal", "law banned slavery. They married at the fort.", "Years later they sued for their freedom. In 1857", "the U.S. Supreme Court ruled against them.", "The decision helped bring on the Civil War."))
FORT_PANEL = ("THE FORT AT BDOTE", ("Soldiers began the stone fort in 1820 on", "the bluff over the meeting of the rivers:", "Bdote, a sacred place for Dakota people.", "The fort guarded the fur trade and the", "United States\u2019 claim to the land."))


def picture2(file):
    """(material, uv) for a picture on the second sheet (atlas.SHEET2), or
    None while it hasn't arrived."""
    if file not in atlas.arrived2():
        return None
    return _sheet2(), atlas.uv2(file)


_sheet = []


def _sheet2():
    if not _sheet:
        _sheet.append(studio.print_mat("Art second sheet", "materials.png"))
    return _sheet[0]


def _panel(w, title, lines, body=0.046, z=2.0, title_size=0.075):
    h = 0.25 + len(lines) * body * 1.6 + 0.12
    museum.exhibit_panel(w, h, title, lines, z=z, title_size=title_size, body_size=body)
    return h


def gallery2():
    import fort
    from random import Random

    rnd = Random(1798)
    x0, x1, y0, y1 = G2["x0"], G2["x1"], G2["y0"], G2["y1"]
    cx, cy = COUNTER
    top = COUNTER_H
    # The trading post: plank shelves of goods on the north wall, the
    # counter before them, the price board and the strongbox at its east
    # end, beaver pelts hung high on the wall.
    with item("trade-shelves"), group((cx + 0.2, y1, 0)):
        museum.trade_shelves(3.6, 2.3, 0.42, levels=(0.32, 0.8, 1.26, 1.72), pegs=6)
        _shelf_goods(rnd)
    for k, x in enumerate((-11.05, -9.55)):
        with item(f"pelt-hung-{k}"), group((x, y1 - 0.03, 2.78), rot=(pi / 2, 0, 0.12 * (1 - 2 * k))):
            museum.beaver_pelt(0.27, 0.33, hoop=True, seed=4 + k)
            studio.cyl(0, 0.36, 0.0, 0.005, 0.05, studio.iron, rot=(pi / 2, 0, 0), n=8)
    # A pair of snowshoes hung in the corner west of the shelves.
    with item("snowshoes"):
        for k, (x, tilt) in enumerate(((-12.3, 0.14), (-12.08, -0.1))):
            with group((x, y1 - 0.018 * k, 1.8), rot=(0, tilt, 0)):
                museum.snowshoe(1.0, 0.3)
                studio.cyl(0, -0.021, 0.53, 0.004, 0.04, studio.iron, rot=(pi / 2, 0, 0), n=8)
    with item("counter"), group((cx, cy, 0)):
        museum.trade_counter(COUNTER_W, COUNTER_D, COUNTER_H)
    with item("ledger"), group((cx + 0.15, cy - 0.12, top), rot=(0, 0, 0.04)):
        museum.open_ledger(0.64, 0.44, LEDGER_LEFT, LEDGER_RIGHT, hand=HAND, rule_n=18)
    with item("counter-goods"):
        _counter_goods(rnd, cx, cy, top)
    with item("strongbox"), group((STRONGBOX[0], STRONGBOX[1], 0)):
        museum.strongbox(digits=STRONGBOX_DIGITS)
    with item("strongbox-lid"), group((STRONGBOX[0], STRONGBOX[1], 0)):
        museum.strongbox(lid=True)
    with run(*_ends("north", G2)), group((5.15, 0, 0)):
        with item("price-board"):
            museum.chalk_board(0.95, 1.05, "Prices in Beaver", PRICES, z=1.55, hand=CHALK, ghosts=(("Brigade due in June", -0.38, -0.47),))
    # The voyageur canoe on its trestles, loaded with bales, a kettle and
    # paddles, along the south wall.
    vx, vy = VOYAGEUR
    keel = 0.62 + 0.024
    with item("voyageur-canoe"):
        for dx in (-1.4, 1.4):
            with group((vx + dx, vy, 0)):
                museum.trestle(0.95, 0.62)
        with group((vx, vy, keel)):
            museum.birchbark_canoe(5.6, 1.1, 0.42, 0.45, grain=not (atlas.HERE / "pictures" / atlas.BARK).exists())
            for x, yaw in ((-0.75, 0.04), (0.45, -0.05)):
                with group((x, 0, 0.045), rot=(0, 0, yaw)):
                    museum.fur_bale(0.58, 0.4, 0.3, seed=3 + int(x * 10))
            with group((-1.55, 0.0, 0.05), rot=(0, 0, 0.3)):
                museum.copper_kettle(0.12, 0.14, bail=1.2)
            # Two paddles laid across the gunwales, grips toward the
            # visitors.
            for k, (x, yaw) in enumerate(((-1.32, 0.06), (-1.08, -0.05))):
                with group((x, 0.62, 0.445 + 0.014 * k), rot=(0.0, 0.0, -pi / 2 + yaw)):
                    museum.paddle(1.75)
            with group((1.4, 0.0, 0.05), rot=(0, 0, -0.2)):
                museum.folded_blanket(0.5, 0.36, 0.08, field=F.blanket_red, stripes=(F.blanket_indigo,))
    # The Fort Snelling model in its island case.
    fx, fy = FORT_CASE
    with item("fort-model"), group((fx, fy, 0)):
        museum.vitrine(1.6, 0.8, 0.9, lining=F.drawer_baize)
        # On an oak riser, so the plateau sits near the glass.
        box(0, 0, 0.916 + 0.04, 1.3, 0.52, 0.08, studio.oak, 0.004)
        box(0, 0, 0.916 + 0.004, 1.34, 0.56, 0.008, studio.oak, 0.003)
        with group((0, 0, 0.996)):
            fort.build()
    with item("label-fort"), group((fx + 1.15, fy - 0.55, 0), rot=(0, 0, 1.2)):
        museum.label_stand(("FORT SNELLING AT BDOTE, ABOUT 1825", "A model of the stone fort on its bluff", "above the meeting of the Minnesota and", "Mississippi rivers. Soldiers laid its", "cornerstone in 1820."), w=0.46, title_size=0.02, body_size=0.0145)
    with item("label-voyageur"), group((vx + 3.25, vy + 0.15, 0), rot=(0, 0, pi / 2 + 0.25)):
        museum.label_stand(("NORTH CANOE", "Smaller than the great Montreal", "canoes, north canoes carried trade", "goods and furs on the rivers west", "of Grand Portage."), w=0.44, title_size=0.024, body_size=0.0145)
    with item("label-counter"), group((cx - 1.25, cy - 0.95, 0), rot=(0, 0, -0.35)):
        museum.label_stand(("A TRADING POST", "Cloth, blankets, kettles, tools and", "silver came by canoe from Montreal.", "Families brought furs, and the trader", "kept each account in his ledger."), w=0.44, title_size=0.024, body_size=0.0145)
    # Track spots between the drum lights: on the counter, the board and
    # strongbox, the canoe and the model.
    with item("lights"):
        ty, tz = (y0 + y1) / 2, GALLERY_H
        box((x0 + x1) / 2 - 0.6, ty, tz - 0.015, 4.6, 0.04, 0.03, studio.black, 0.004)
        for hx, aim, power in (
            (-10.7, (cx, cy - 0.05, 1.0), 26),
            (-9.5, (vx, vy, 1.0), 24),
            (-8.4, (fx, fy, 1.0), 14),
            (-7.3, (-7.75, 14.4, 1.0), 18),
        ):
            head = (hx, ty, tz - 0.19)
            studio.bar((hx, ty, tz - 0.03), head, 0.008, studio.black)
            d = [aim[k] - head[k] for k in range(3)]
            ln = sum(c * c for c in d) ** 0.5
            d = [c / ln for c in d]
            back = tuple(head[k] - d[k] * 0.06 for k in range(3))
            mouth = tuple(head[k] + d[k] * 0.1 for k in range(3))
            studio.bar(back, mouth, 0.045, studio.black, n=24)
            studio.light(tuple(mouth[k] + d[k] * 0.01 for k in range(3)), power, "ffe6c4", 0.08, aim, 0.1)
    # Panels, the pictures and their captions.
    for wall, u, w, title, lines in G2_PANELS:
        with run(*_ends(wall, G2)), item(f"panel-g2-{wall}-{int(u * 10)}"), group((u, -0.011 if wall == "east" else 0, 0)):
            h = _panel(w, title, lines, body=0.046 if w > 1.55 else 0.044)
            with item("lights"), group((0, 0, 2.0 + h / 2 + 0.24)):
                museum.picture_light(min(1.0, w * 0.6), 3.0)
    # Over the canoe, the voyageur painting (prompt 13).
    with run(*_ends("south", G2)), item("frame-g2-voyageurs"), group((x1 - vx, 0, 0)):
        framed(2.0, 1.0, 2.45, image="g2_voyageurs.jpg")
    # The Grand Portage map (prompt 12) on the west wall, captioned.
    with run(*_ends("west", G2)), item("frame-g2-portage"), group((3.65, 0, 0)):
        framed(1.5, 1.0, 2.2, image="g2_portage.jpg")
        museum.exhibit_panel(1.3, 0.3, "GRAND PORTAGE", ("Nine miles round the Pigeon River\u2019s falls,", "from Lake Superior to the canoe routes west."), z=1.38, title_size=0.05, body_size=0.034, title_drop=0.065, body_drop=0.14)
    # Dred and Harriet Scott (Frank Leslie's, 1857) on the north wall's
    # east end; the fort on its bluff (about 1870) on the east wall.
    with run(*_ends("north", G2)), item("frame-g2-scott"), group((x1 - x0 - 1.25, 0, 0)):
        framed(1.2, 0.68, 2.42, image="g2_scott.jpg")
        _panel(1.5, SCOTT[0], SCOTT[1], body=0.038, z=1.42, title_size=0.062)
    with run(*_ends("east", G2)), item("frame-g2-fort"), group((6.3, -0.011, 0)):
        framed(0.88, 0.85, 2.38, image="g2_fort.jpg")
        _panel(1.45, FORT_PANEL[0], FORT_PANEL[1], body=0.04, z=1.42, title_size=0.062)


def _shelf_goods(rnd):
    """The trading post's stock on its shelves (shelf frame: the wall at
    y = 0, shelves 3.6 m wide in three bays at x -1.2, 0, 1.2)."""
    y = -0.215
    lv = [z + 0.015 for z in (0.32, 0.8, 1.26, 1.72)]
    # Bottom: blankets in stacks, nested kettles, a bale.
    for i in range(3):
        with group((-1.38 + rnd.uniform(-0.01, 0.01), y, lv[0] + i * 0.075), rot=(0, 0, rnd.uniform(-0.04, 0.04))):
            museum.folded_blanket(0.5, 0.34, 0.075)
    for i in range(2):
        with group((-0.86, y, lv[0] + i * 0.075), rot=(0, 0, rnd.uniform(-0.04, 0.04))):
            museum.folded_blanket(0.44, 0.34, 0.075, field=F.blanket_red, stripes=(F.blanket_indigo,))
    with group((-0.15, y, lv[0])):
        museum.copper_kettle(0.15, 0.17, bail=1.3)
    with group((0.28, y + 0.02, lv[0]), rot=(0, 0, 0.6)):
        museum.copper_kettle(0.12, 0.14, bail=-1.2)
    with group((1.2, y, lv[0])):
        museum.fur_bale(0.62, 0.36, 0.3)
    # Second: bolts of red and blue stroud, axes and traps.
    for i, m in enumerate((F.stroud_red, F.stroud_blue, F.stroud_red)):
        with group((-1.2 + rnd.uniform(-0.02, 0.02), y, lv[1] + i * 0.09), rot=(0, 0, rnd.uniform(-0.04, 0.04))):
            museum.cloth_bolt(m, 0.62, 0.3, 0.09, seed=i)
    for i, m in enumerate((F.stroud_blue, F.stroud_blue)):
        with group((-0.2 + i * 0.03, y, lv[1] + i * 0.09), rot=(0, 0, rnd.uniform(-0.04, 0.04))):
            museum.cloth_bolt(m, 0.62, 0.3, 0.09, seed=4 + i)
    for i in range(3):
        with group((0.66 + i * 0.02, -0.06 - i * 0.07, lv[1] + i * 0.006), rot=(0, 0, 0.05 * i)):
            museum.trade_axe()
    # Green and yellow blankets, the traps on top of them.
    for i, m in enumerate((F.blanket_green, F.blanket_yellow, F.blanket_green)):
        with group((1.45, y, lv[1] + i * 0.075), rot=(0, 0, rnd.uniform(-0.04, 0.04))):
            museum.folded_blanket(0.44, 0.34, 0.075, field=m, stripes=(F.blanket_indigo,), points=2 + i % 2)
    for i in range(2):
        with group((1.45 + 0.1 * (i - 0.5), -0.2, lv[1] + 3 * 0.075 + i * 0.004), rot=(0, 0, 0.1 - 0.5 * i)):
            museum.steel_trap()
    # A nest of kettles beside the blue cloth.
    for k, r in enumerate((0.12, 0.1, 0.08)):
        with group((0.36, y + 0.01, lv[1] + 0.05 * k), rot=(0, 0, 0.7 * k)):
            museum.copper_kettle(r, r * 1.15, bail=0.6 + 0.5 * k)
    # Third: smaller kettles, more blankets, a tray of knives as bundles.
    for i, (x, r, hh) in enumerate(((-1.46, 0.14, 1.0), (-1.12, 0.1, 1.4), (-0.84, 0.115, 0.85))):
        with group((x, y + 0.01, lv[2]), rot=(0, 0, i)):
            museum.copper_kettle(r, r * hh, bail=0.9 + 0.3 * i)
    with group((-1.46, y + 0.01, lv[2] + 0.07), rot=(0, 0, 2.0)):
        museum.copper_kettle(0.1, 0.11, bail=-0.4)
    for i, m in enumerate((None, None, F.blanket_red, None)):
        with group((0.0 + rnd.uniform(-0.015, 0.015), y, lv[2] + i * 0.075), rot=(0, 0, rnd.uniform(-0.05, 0.05))):
            museum.folded_blanket(0.5 - 0.03 * (i % 2), 0.34, 0.075, field=m, stripes=(F.blanket_indigo,), points=2 + i % 2)
    # Carrots of twist tobacco in two piles, stacked three, two, one.
    for px in (0.98, 1.36):
        for row, xs in enumerate(((-0.066, 0.0, 0.066), (-0.033, 0.033), (0.0,))):
            for dx in xs:
                with group((px + dx, -0.2 + rnd.uniform(-0.012, 0.012), lv[2] + row * 0.0565), rot=(0, 0, pi / 2 + rnd.uniform(-0.04, 0.04))):
                    museum.tobacco_carrot(0.34, 0.032)
    # Top: bolts, blankets and a nest of kettles.
    for i, m in enumerate((F.stroud_blue, F.stroud_red, F.stroud_blue)):
        with group((-1.2 + rnd.uniform(-0.03, 0.03), y, lv[3] + i * 0.09), rot=(0, 0, rnd.uniform(-0.05, 0.05))):
            museum.cloth_bolt(m, 0.62 - 0.04 * i, 0.3, 0.09, seed=7 + i)
    for i in range(2):
        with group((-0.2, y, lv[3] + i * 0.075)):
            museum.folded_blanket(0.5, 0.34, 0.075)
    with group((0.33, y + 0.01, lv[3]), rot=(0, 0, 0.4)):
        museum.copper_kettle(0.12, 0.14, bail=-0.8)
    with group((1.2, y, lv[3])):
        museum.fur_bale(0.56, 0.34, 0.28, mark_text="")
    # Hanks of beads hung from the pegs under the crown.
    for k, m in enumerate((F.bead_blue, F.bead_white, F.bead_red, F.bead_blue, F.bead_white, F.bead_red)):
        with group((-1.5 + 3.0 * k / 5, -0.5, 2.3 - 0.08)):
            museum.bead_hank(m, 0.2, seed=k)


def _counter_goods(rnd, cx, cy, top):
    """What lies on the counter top: bolts of cloth, a stack of dried
    pelts, the tray of trade silver, a kettle and the inkwell and quill."""
    for i, m in enumerate((F.stroud_red, F.stroud_blue)):
        with group((cx - 1.25 + 0.03 * i, cy + 0.02, top + i * 0.09), rot=(0, 0, 0.08 - 0.14 * i)):
            museum.cloth_bolt(m, 0.62, 0.3, 0.09, seed=11 + i)
    # A trader's pack of dried pelts, tied with rawhide.
    with group((cx - 0.64, cy + 0.06, top), rot=(0, 0, 0.12)):
        museum.pelt_pack(0.46, 0.34, 7)
    with group((cx + 0.95, cy + 0.02, top)):
        museum.trade_silver()
    with group((cx + 1.45, cy + 0.12, top), rot=(0, 0, 0.5)):
        museum.copper_kettle(0.13, 0.15)
    # The inkwell and a quill, by the ledger.
    with group((cx + 0.56, cy + 0.12, top)):
        studio.lathe(0, 0, 0, [(0, 0), (0.032, 0), (0.034, 0.008), (0.03, 0.034), (0.012, 0.042), (0.012, 0.05), (0.0, 0.05)], studio.black, n=24)
        studio.bar((0.0, 0.0, 0.045), (0.05, 0.12, 0.11), 0.0018, studio.linen, n=6)
        studio.ball(0.04, 0.095, 0.095, 0.02, 0.07, 0.003, studio.linen, rot=(0.5, 0, 0.4), n=12)


def _module(name):
    """A gallery with its own module; built only when it's wanted."""
    from importlib import import_module

    return import_module(name).build


def build(parts):
    rooms = dict(hall=hall, rotunda=rotunda, g3=gallery3, g2=gallery2, g1=gallery1, storage=storage)
    for n in (4, 5, 6):
        if f"g{n}" in parts:
            rooms[f"g{n}"] = _module(f"gallery{n}")
    for name, room in rooms.items():
        if name in parts:
            room()
