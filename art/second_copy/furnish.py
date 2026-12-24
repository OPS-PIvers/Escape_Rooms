"""What stands in the building: the hall's benches, case, frames and the
installation partitions in the three closed doorways; the rotunda's
timeline, panels and the bench with the curator's tray; Gallery III's
document case, map table, plate rack, convention model and panels; and
collections storage with its shelving, cart, flat file, phone and crates.

Every picture is a flat placeholder until its archival image arrives
(art/second_copy/DESIGN.md, Images). Lettering is type.
"""

from contextlib import contextmanager
from functools import lru_cache
from math import atan2, cos, pi, sin

import atlas
import studio
import words
from props import entrance, exhibits, museum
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
BAY_Z, BAY_H, BAY_W, BAY_OFF = 1.2, 1.75, 1.1, 0.68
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
    pic = None
    if image in atlas.CITIES:
        pic = _cities(), atlas.uv_cities(image)
    elif image:
        pic = picture2(image) if image in atlas.SHEET2 else picture(image)
    museum.picture_frame(w, h, z, field=field, image=pic)
    if light:
        with item("lights"), group((0, 0, z + h / 2 + 0.24)):
            museum.picture_light(min(0.9, w * 0.6), 3.0, "ffe4c0")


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
        museum.picture_light(w, power, "ffe4c0")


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


def spot(at, aim, power, size=0.08):
    """A black track spot hung from the ceiling point `at`, turned to
    `aim`. Its lamp sits deep in the can, so the beam is a pool on what it
    aims at and none of it spills along the ceiling. Call it inside
    item("lights")."""
    hx, hy, tz = at
    head = (hx, hy, tz - 0.19)
    studio.bar((hx, hy, tz - 0.03), head, 0.008, studio.black)
    dx, dy, dz = (aim[k] - head[k] for k in range(3))
    flat = (dx * dx + dy * dy) ** 0.5
    ln = (flat * flat + dz * dz) ** 0.5
    r, back, mouth, deep = 0.046, -0.07, 0.12, 0.075
    can = [(0, back), (r - 0.008, back), (r, back + 0.008), (r, mouth), (r - 0.004, mouth), (r - 0.004, mouth - deep), (0, mouth - deep)]
    with item("track-heads"), group(head, rot=(0, atan2(flat, dz), atan2(dy, dx))):
        studio.lathe(0, 0, 0, can, studio.black, n=32)
        studio.lathe(0, 0, 0, [(r - 0.005, mouth - deep + 0.001), (0, mouth - deep + 0.001)], studio.opalescent, n=32)
    lamp = tuple(head[k] + (dx, dy, dz)[k] / ln * (mouth - deep + 0.004) for k in range(3))
    studio.light(lamp, power, "ffe6c4", size, aim)


# ---- Hall --------------------------------------------------------------------


def hall_wall(side):
    """The frame of a hall long wall (as shell.hall_side builds it) and
    the map from a hall y to its local u."""
    if side < 0:
        return run((-HALL_W, 0), (-HALL_W, HALL_L)), lambda y: y
    return run((HALL_W, HALL_L), (HALL_W, 0)), lambda y: HALL_L - y


# Boards between the doorways: (side, y along the hall): words.py key.
HALL_BOARDS = {(-1, 9.5): "hall-wing", (-1, 14.5): "hall-collect", (1, 9.5): "hall-whose", (1, 14.5): "hall-care"}


# The four hall paintings (IMAGES.md, prompts 1-4), 10:7.
HALL_PAINTINGS = {
    (-1, 6.5): "hall_prairie.jpg",
    (-1, 17.5): "hall_pines.jpg",
    (1, 6.5): "hall_north_shore.jpg",
    (1, 17.5): "hall_river_bluffs.jpg",
}


# What each painting shows, for its caption.
HALL_CAPTIONS = {
    (-1, 6.5): ("Tallgrass prairie", "Southwest Minnesota in late summer."),
    (-1, 17.5): ("White pines", "The north woods before the logging years."),
    (1, 6.5): ("The North Shore", "Lake Superior, Gichigami in Ojibwe."),
    (1, 17.5): ("River bluffs", "The Mississippi below the Twin Cities."),
}


# The two cities when the wing was new, on the bare wall either side of its
# old front doors, each on the side it lies: part of a panorama (IMAGES.md).
CITY_PHOTOS = {
    -1: ("hall-photo-west", "hall_minneapolis.jpg", "Minneapolis, about 1915", "The mills and the river at St. Anthony Falls."),
    1: ("hall-photo-east", "hall_saint_paul.jpg", "Saint Paul, about 1911", "The capital, seen across the Mississippi."),
}


def label(key):
    """A lectern saying what words.py says for `key`."""
    v = words.LABELS[key]
    exhibits.lectern(0.46, v["title"], v["body"], band=getattr(F, f"band_{v['g']}"))


# The credit under the scenes no camera could have taken.
PAINTED = "Imagined for this exhibit. Not a photograph."


# The wing map's and the guide rack's six galleries, in their colours.
GUIDES = [
    (numeral, name, getattr(F, f"band_{i + 1}"))
    for i, (numeral, name) in enumerate((
        ("I", "Land & First Peoples"),
        ("II", "Fur Trade & Fort Snelling"),
        ("III", "Treaties, Territory & Statehood"),
        ("IV", "1862 & the Civil War"),
        ("V", "Railroads, Immigrants & Industry"),
        ("VI", "20th Century to Today"),
    ))
]


def hall():
    # Two benches on the axis and the anniversary case between them.
    for y in (7.0, 17.0):
        with item(f"hall-bench-{int(y)}"), group((0, y, 0), rot=(0, 0, pi / 2)):
            museum.gallery_bench(2.0)
    with item("hall-case"), group((0, 12.0, 0), rot=(0, 0, pi / 2)):
        museum.vitrine(1.8, 0.85, 0.9, lining=F.case_linen, glow=2.4)
        # The anniversary display, half installed: two mounted prints and
        # an empty mount.
        for x, print_ in ((-0.56, "g5_logs.jpg"), (0.0, "g6_capitol.jpg"), (0.56, None)):
            with group((x, 0.03, 0.971), rot=(0.2, 0, 0)):
                box(0, 0, 0.0, 0.5, 0.42, 0.016, F.archival_board, 0.002)
                if print_:
                    m, uv = picture2(print_)
                    studio.plane((0, 0.012, 0.0086), 0.42, 0.316, m, uv, rot=(0, 0, 0))
                else:
                    box(0, 0.012, 0.0084, 0.42, 0.316, 0.0006, F.mount_shadow, 0)
                    # A slip says why the last mount is empty.
                    with group((0, 0.02, 0.0092), rot=(0, 0, -0.05)):
                        box(0, 0, 0, 0.27, 0.115, 0.0008, F.copy_paper, 0)
                        text("PRINT 3 OF 3", 0, 0.026, 0.0008, 0.024, ebony, "Sans-Bold", rot=(0, 0, 0))
                        text("Arrives today at 3:00", 0, -0.016, 0.0008, 0.0215, ebony, "Sans-Regular", rot=(0, 0, 0))
            box(x, 0.12, 0.948, 0.3, 0.05, 0.062, oak, 0.003)
    # The exhibits crew's work order, left on top of the glass, right way
    # up for anyone coming in from the doors (its words: story.js workOrder).
    with item("work-order"), group((0.02, 11.36, 0.9 + 0.38 + 0.0015), rot=(0, 0, 0.1)):
        box(0, 0, 0, 0.279, 0.216, 0.0012, F.copy_paper, 0)
        box(0, 0.078, 0.0008, 0.257, 0.034, 0.0004, F.date_band, 0)
        text("EXHIBITS \u00b7 WORK ORDER", 0, 0.078, 0.0012, 0.0165, F.board_field, "Sans-Bold", rot=(0, 0, 0))
        for k, line in enumerate(("Crew off site from noon to collect", "the anniversary photographs.", "Back at 3:00 to hang this case.", "Please leave everything as it is.")):
            text(line, -0.122, 0.036 - k * 0.0295, 0.0008, 0.0148, ebony, "Sans-Regular", rot=(0, 0, 0), align="LEFT")
    # Paintings and boards between the doorways.
    for s in (-1, 1):
        frame, u = hall_wall(s)
        with frame:
            for y in (6.5, 17.5):
                with item(f"hall-frame-{s}-{int(y)}"), group((u(y), 0, 0)):
                    framed(1.5, 1.05, 2.25, image=HALL_PAINTINGS[(s, y)])
                    title, line = HALL_CAPTIONS[(s, y)]
                    exhibits.caption(1.1, title, line, PAINTED, top=1.51, size=0.05, title_size=0.064)
            for y in (9.5, 14.5):
                with group((u(y), 0, 0)):
                    printed(HALL_BOARDS[(s, y)], 1.75, title_size=0.13, top=2.78, fit=1.22)
            name, file, title, line = CITY_PHOTOS[s]
            with item(name), group((u(1.55), 0, 0)):
                framed(1.3, 0.59, 2.2, image=file)
                exhibits.caption(1.3, title, line, "Part of a panorama. Library of Congress.", top=1.7, size=0.05, title_size=0.064)
    # Either side of the old front doors: a lantern, a bench with the wing's
    # map over it to the east, another with a rack of gallery guides to the
    # west. The way out itself stays clear.
    with run((HALL_W, 0), (-HALL_W, 0)):
        for s in (-1, 1):
            with item("lights"), group((HALL_W + s * 1.89, 0, 2.42)):
                entrance.wall_lantern()
            with item("door-bench-" + ("east" if s < 0 else "west")), group((HALL_W + s * 2.84, -0.135, 0)):
                entrance.hall_bench(1.3)
        with item("wing-map"), group((HALL_W - 2.86, 0, 0)):
            entrance.wing_map(GUIDES, foot="Restored 2008 with thanks to its members.")
        with item("guide-rack"), group((HALL_W + 2.86, 0, 0)):
            entrance.guide_rack(GUIDES)
        for u in (HALL_W - 2.86, HALL_W + 2.86):
            with group((u, 0, 2.79)):
                museum.picture_light(0.7, 3.2)
        # Between the doorway and the bench, where nothing stands before it.
        with item("door-extinguisher"), group((HALL_W + 1.89, -0.118, 0)):
            museum.fire_extinguisher(back=0.118)
    # The guard's clipboard beside the fire doors.
    with run((HALL_W, 0), (-HALL_W, 0)), group((HALL_W - 1.89, 0, 1.62)), item("guard-clipboard"):
        exhibits.clipboard("CLOSING CHECKLIST", ("1:30  hall clear", "1:52  floor crew out", "2:45  check every case", "2:46  lock the wing"), hand=CHALK)
    # Where the floor crew stopped: their sign. The damp marks the loaded
    # cart left are live (props.js), so they can dry as the clock runs.
    with item("wet-floor"), group((1.5, 2.55, 0), rot=(0, 0, pi + 0.35)):
        exhibits.wet_floor_sign()


# ---- Rotunda -------------------------------------------------------------------


def on_face(k):
    """The frame of rotunda face k, centred on the face (+Y wall)."""
    x, y, yaw = face(k)
    # A few millimetres proud, so nothing shares the slanted wall's plane.
    return group((x + 0.004 * (ROT[0] - x) / 6.0, y + 0.004 * (ROT[1] - y) / 6.0, 0), rot=(0, 0, yaw))


ROTUNDA_BOARDS = {3: "rot-time", 9: "rot-read", 11: "rot-today", 1: "rot-guide"}
ROTUNDA_PICTURES = {
    2: ("rotunda_capitol.jpg", "The State Capitol, St. Paul", "Photographed about 1908, three years after it opened."),
    10: ("rotunda_falls.jpg", "St. Anthony Falls, Minneapolis", "Ow\u00e1mniyomni in Dakota. Photographed about 1908."),
}


def rotunda():
    # The timeline: eight bays on the four faces either side of the door.
    for i, (k, side, date) in enumerate(TIMELINE):
        with on_face(k), group((side * BAY_OFF, 0, 0)), item(f"bay-{i}"):
            fixed = FIXED.get(date)
            exhibits.timeline_bay(date, BAY_W, BAY_H, BAY_Z, hook=not fixed)
            with group((0, -0.105, BAY_Z + 0.183), scale=(1.4, 1.2, 1.4)):
                _moment(date)
            # What it is, on a card under the ledge.
            box(0, -0.0255, BAY_Z + 0.1, 0.73, 0.003, 0.07, F.label_card, 0.0006)
            text(MOMENTS[date.split()[0]], 0, -0.0276, BAY_Z + 0.1, 0.044, ebony, "Serif-Regular")
            if fixed:
                title, caption, credit = fixed
                with group((0, -0.024, 0)):
                    museum.picture_frame(0.52, 0.385, BAY_Z + 1.015, image=picture(f"bay_{date}.jpg"))
                    exhibits.caption(0.94, title, " ".join(caption), " ".join(credit), top=BAY_Z + 0.68, size=0.04, title_size=0.05, drop=0)
    # The timeline's title over the storage door.
    with on_face(6), item("timeline-title"):
        box(0, -0.012, 3.35, 2.4, 0.024, 0.3, F.sign_bronze, 0.004)
        museum.trim(0, -0.026, 3.35, 2.42, 0.32, 0.024, 0.014, F.sign_gold)
        text("MINNESOTA THROUGH TIME", 0, -0.03, 3.35, 0.14, F.sign_gold, "Serif-Bold", spacing=1.25)
    for k, key in ROTUNDA_BOARDS.items():
        with on_face(k):
            printed(key, 1.9, title_size=0.13, top=2.8, fit=1.18)
    for k, (file, title, line) in ROTUNDA_PICTURES.items():
        with on_face(k), item(f"rotunda-frame-{k}"):
            framed(1.7, 1.25, 2.25, image=file)
            exhibits.caption(1.2, title, line, "Library of Congress.", top=1.47, size=0.05, title_size=0.064)
    # The cart sign-out board by the storage door.
    with on_face(6), group((-1.03, 0, 0)), item("cart-board"):
        exhibits.whiteboard(0.62, 0.46, "CART SIGN-OUT, TODAY", (("CART", "HOME", "OUT TO"), ("1", "Exhibits", "Gallery V"), ("2", "Education", "Classroom"), ("3", "Archives", "Storage")), (0.025, 0.115, 0.36), CHALK, z=1.62)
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


MOMENTS = {
    "ABOUT": "Cobbles worn round by the ice",
    "1820": "A mason\u2019s trowel and limestone",
    "1849": "A surveyor\u2019s compass and plat",
    "1858": "A star for the 32nd state",
    "1862": "Pen, ink and a letter",
    "1890": "Iron ore from the Mesabi",
    "1948": "A radio microphone",
    "1975": "A family\u2019s one bag",
}


def _moment(date):
    """The small object on a bay's ledge: something from its moment."""
    if date.startswith("ABOUT"):
        # Cobbles rounded under the ice.
        for x, r, seed, m in ((-0.14, 0.062, 3, F.cobble_a), (0.02, 0.078, 5, F.cobble_b), (0.17, 0.05, 8, F.cobble_c)):
            with group((x, 0, 0)):
                exhibits.specimen(r, seed, m, 0.72, rough=0.3)
    elif date == "1820":
        # A block of the fort's limestone, tooled on its face, and a mason's
        # trowel stood on its handle beside it, blade up against the bay's
        # field, on a brass prop.
        exhibits.ashlar(-0.09, 0.012, 0.15, 0.11, 0.085)
        with group((0.085, -0.022, 0.1455), rot=(-pi / 2 + 0.24, 0, pi)):
            exhibits.trowel(m=F.ground_steel)
        # Its stand: a turned oak foot under the handle and a brass prop.
        studio.lathe(0.085, 0.004, 0, [(0, 0), (0.036, 0), (0.038, 0.004), (0.035, 0.012), (0.03, 0.014), (0, 0.014)], oak, n=40)
        studio.bar((0.085, 0.03, 0.01), (0.085, 0.0105, 0.1), 0.0026, studio.brass, n=10)
    elif date == "1849":
        # A surveyor's compass, its lid open, propped so the dial faces the
        # room, and a rolled plat of the new territory's townships.
        with group((-0.07, 0.0, 0.0)):
            box(0, 0.016, 0.006, 0.11, 0.05, 0.012, ebony, 0.003)
            with group((0, 0.006, 0.075), rot=(1.32, 0, 0)):
                studio.lathe(0, 0, -0.012, [(0, 0), (0.066, 0), (0.07, 0.004), (0.07, 0.018), (0.066, 0.023), (0.061, 0.023), (0.061, 0.016), (0, 0.016)], studio.brass, n=56)
                studio.lathe(0, 0, 0.0045, [(0.0605, 0), (0, 0)], F.pages, n=48)
                for k in range(32):
                    a = k * pi / 16
                    r0 = 0.049 if k % 4 else 0.0445
                    studio.bar((r0 * cos(a), r0 * sin(a), 0.0049), (0.057 * cos(a), 0.057 * sin(a), 0.0049), 0.0007 if k % 4 else 0.0011, ebony, n=5)
                for ch, a in (("N", pi / 2), ("E", 0.0), ("S", -pi / 2), ("W", pi)):
                    text(ch, 0.036 * cos(a), 0.036 * sin(a), 0.0049, 0.017, ebony, "Serif-Bold", rot=(0, 0, 0))
                with group((0, 0, 0.0085), rot=(0, 0, 0.5)):
                    for sy, m in ((1, F.flag_red), (-1, studio.iron)):
                        verts = [(-0.0052, 0, 0), (0.0052, 0, 0), (0, sy * 0.043, 0), (0, 0, 0.0022)]
                        studio.mesh("Compass needle", verts, [(0, 1, 3), (1, 2, 3), (2, 0, 3)] if sy > 0 else [(1, 0, 3), (2, 1, 3), (0, 2, 3)], m)
                studio.lathe(0, 0, 0.0085, [(0.0036, 0), (0.0036, 0.003), (0, 0.004)], studio.brass, n=16)
        with group((0.11, 0.01, 0.0)):
            studio.cyl(0, 0, 0.021, 0.02, 0.19, F.pages, rot=(0, pi / 2, 0), n=32)
            for x in (-0.035, 0.035):
                studio.ring(x, 0, 0.021, 0.0204, 0.0016, F.flag_red, rot=(0, pi / 2, 0), n=28)
    elif date == "1858":
        # A gilt star on a stand.
        studio.lathe(0, 0, 0, [(0, 0), (0.05, 0), (0.052, 0.01), (0.012, 0.024), (0.009, 0.06), (0, 0.062)], ebony, n=32)
        pts = []
        for k in range(10):
            a = pi / 2 + k * pi / 5
            r = 0.085 if k % 2 == 0 else 0.034
            pts.append((r * cos(a), 0.135 + r * sin(a)))
        for sy in (-1, 1):
            verts = [(x, 0, z) for x, z in pts] + [(0, sy * 0.016, 0.135)]
            studio.mesh("Star", verts, [((i, (i + 1) % 10, 10) if sy < 0 else ((i + 1) % 10, i, 10)) for i in range(10)], F.banner_gold)
    elif date == "1862":
        # A pen, ink and a folded letter: this moment's voices.
        studio.lathe(-0.07, 0, 0, [(0, 0), (0.034, 0), (0.036, 0.01), (0.034, 0.05), (0.016, 0.064), (0.014, 0.08), (0.019, 0.084), (0.019, 0.09), (0, 0.09)], F.cobble_c, n=32)
        # The letter has been folded in three and opened again, and still
        # half remembers it; the quill stands in the ink.
        with group((0.085, -0.004, 0.0015), rot=(0, 0, 0.2)):
            rows = []
            for j in range(13):
                v = j / 12
                z = 0.0045 * abs(sin(1.5 * pi * v)) * (1 - 0.35 * v)
                rows.append([(-0.075 + 0.15 * i / 8, -0.055 + 0.108 * v, z + 0.0015 * sin(i * 0.9 + j)) for i in range(9)])
            exhibits.grid(rows, F.pages)
            exhibits.grid([[(x, y, z - 0.0007) for x, y, z in row] for row in rows[::-1]], F.pages)
            for k in range(8):
                j = 2 + k
                v0 = rows[j]
                exhibits.grid([[(x, y + dy, z + 0.0006) for x, y, z in v0[1 : 7 + k % 2]] for dy in (-0.0007, 0.0007)], F.iron_gall)
        exhibits.quill((-0.07, 0, 0.07), (0.03, -0.02, 0.22))
    elif date == "1890":
        with group((-0.03, -0.012, 0)):
            exhibits.specimen(0.074, 2, F.ore_picture, wrap=(*atlas.uv2("tex_rock_face.jpg"), 0.42))
        with group((0.13, -0.02, 0)):
            exhibits.specimen(0.045, 12, F.ore_picture, wrap=(*atlas.uv2("tex_rock_face.jpg"), 0.42))
    elif date == "1948":
        # A radio microphone on a desk stand, clear under the caption's foot.
        with group((0, 0, 0), scale=(0.5, 0.5, 0.5)):
            exhibits.ribbon_microphone()
    else:
        with group((0, 0, 0), scale=(0.52, 0.52, 0.52)):
            exhibits.gladstone_bag()


# ---- Gallery III ------------------------------------------------------------------


CASE = (-10.0, 4.0)
MAP = (-7.6, 1.75)
RACK = (-9.85, 1.05)
MODEL = (-7.6, 6.45)
DESK = (-11.55, 6.95)
PLATE_YEARS = (1837, 1851, 1854, 1855, 1863)
# The map table's bed, in the visitor's frame (x right, y away): the map
# page on the left, the order board on the right. props.js lays the glass
# plates on the first and hangs their name slips on the second.
TREATY_MAP = dict(x=-0.4555, w=0.939, h=1.11)
ORDER = dict(x=0.475, w=0.87, h=1.05, rows=5)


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
        for y in (2.95, 4.0, 5.05):
            exhibits.rope_post(-9.0, y)
        exhibits.velvet_rope((-9.0, 2.95), (-9.0, 4.0), sag=0.12)
        exhibits.velvet_rope((-9.0, 4.0), (-9.0, 5.05), sag=0.12)
    with item("case-card"), group((-9.3, 2.52, 0), rot=(0, 0, pi / 2 + 0.2)):
        label("case-card")
    # The map table: the state's land-office map under glass plates, and
    # beside it the board where their order is set.
    with item("map-table"), group((MAP[0], MAP[1], 0), rot=(0, 0, pi)):
        museum.map_table(drawer="map-drawer", image=None, bed=oak)
        treaty_bed(0.86 - 0.026)
    with item("plate-rack"), group((RACK[0], RACK[1], 0), rot=(0, 0, pi)):
        exhibits.plate_browser()
    with item("label-map"), group((-6.1, 2.75, 0), rot=(0, 0, pi - 0.4)):
        label("label-map")
    # The 1857 convention: a model of the two parties in their own rooms.
    with item("convention-model"), group((MODEL[0], MODEL[1], 0)):
        museum.vitrine(1.6, 0.8, 0.9, lining=F.case_linen, glow=2.4)
        convention_model()
    with item("label-model"), group((-6.2, 5.8, 0), rot=(0, 0, 0.3)):
        label("label-model")
    # A delegate's desk and chair behind their own rope.
    with item("delegate-desk"), group((DESK[0], DESK[1], 0), rot=(0, 0, 0.0)):
        exhibits.delegate_desk()
    with item("delegate-chair"), group((DESK[0] - 0.12, DESK[1] - 0.78, 0), rot=(0, 0, pi + 0.3)):
        exhibits.windsor_chair()
    # Boards and pictures.
    B = dict(title_size=0.1, top=2.5, fit=1.24)
    board_on(G3, "east", 1.35, "g3-sign", 1.8, title_size=0.13, top=2.5, fit=1.1)
    board_on(G3, "east", 6.31, "g3-treaties", 2.28, title_size=0.12, top=2.7, fit=1.6)
    board_on(G3, "north", 2.85, "g3-conventions", 1.6, **B)
    board_on(G3, "north", 6.45, "g3-which", 1.6, **B)
    board_on(G3, "south", 2.6, "g3-promises", 1.7, **B)
    board_on(G3, "west", 1.4, "g3-rights", 1.7, **B)
    board_on(G3, "west", 5.85, "g3-nations", 1.5, **B)
    frames = [
        ("north", 4.62, 1.0, 0.75, "g3_capitol.jpg", ("The first capitol, St. Paul", "Both conventions met in this building in 1857.", "Library of Congress.")),
        ("south", 6.95, 1.0, 1.25, "g3_ramsey.jpg", ("Alexander Ramsey", "Territorial governor, and a signer for the United States in 1851 and 1863.", "Library of Congress.")),
        ("west", 3.68, 1.62, 0.9, "g3_treaty.jpg", ("Traverse des Sioux, 1851", "Dakota leaders and United States agents at the signing.", "Library of Congress.")),
    ]
    # Over the plate rack, the capital as the 1853 print shows it.
    with on_wall(G3, "south", 4.95), item("frame-g3-saint-paul"):
        framed(1.1, 0.838, 2.2, image="g3_saint_paul.jpg")
        exhibits.caption(1.12, "Saint Paul, August 1853", "Four years after Minnesota became a territory.", "Library of Congress.", top=1.655, size=0.042, title_size=0.054)
    for wall, u, w, h, file, (title, line, credit) in frames:
        z = 2.12
        with on_wall(G3, wall, u), item(f"frame-g3-{wall}"):
            framed(w, h, z, image=file)
            exhibits.caption(min(w + 0.02, 1.3), title, line, credit, top=z - h / 2 - 0.155, size=0.042, title_size=0.054)
    with item("lights"):
        tz = GALLERY_H
        for tx in (-7.8, -9.2):
            box(tx, 4.0, tz - 0.015, 0.04, 3.4, 0.03, studio.black, 0.004)
        for (tx, hy, aim, power) in (
            (-7.8, 2.9, (MAP[0], MAP[1], 0.9), 26),
            (-7.8, 5.1, (MODEL[0], MODEL[1], 1.0), 14),
            (-9.2, 2.9, (RACK[0], RACK[1], 0.8), 16),
            (-9.2, 5.1, (DESK[0], DESK[1], 0.8), 20),
            (-7.8, 4.0, (CASE[0] + 0.6, CASE[1], 0.6), 18),
        ):
            spot((tx, hy, tz), aim, power)


def treaty_bed(z):
    """What lies in the map table's bed (its local frame, visitor at -Y):
    the 1899 map page, and the order board with five dated rows."""
    T = TREATY_MAP
    m, _ = picture("map_minnesota2.jpg")
    w, h = T["w"], T["h"]
    studio.mesh("Map sheet", [(T["x"] - w / 2, -h / 2, z + 0.001), (T["x"] + w / 2, -h / 2, z + 0.001), (T["x"] + w / 2, h / 2, z + 0.001), (T["x"] - w / 2, h / 2, z + 0.001)], [(0, 1, 2, 3)], m, uv=atlas.turned_uv("map_minnesota2.jpg"))
    O = ORDER
    # A walnut bar parts the map from the board.
    a, b = T["x"] + w / 2, O["x"] - O["w"] / 2
    box((a + b) / 2, 0, z + 0.006, b - a - 0.002, O["h"], 0.014, ebony, 0.002)
    with group((O["x"], 0, z)):
        box(0, 0, 0.004, O["w"], O["h"], 0.008, F.order_green, 0.002)
        for sx in (-1, 1):
            box(sx * (O["w"] / 2 - 0.006), 0, 0.007, 0.012, O["h"], 0.012, studio.brass, 0.002)
        for sy in (-1, 1):
            box(0, sy * (O["h"] / 2 - 0.006), 0.007, O["w"], 0.012, 0.012, studio.brass, 0.002)
        text("WHEN WAS EACH ONE SIGNED?", 0, O["h"] / 2 - 0.068, 0.0086, 0.061, F.board_field, "Serif-Bold", rot=(0, 0, 0))
        for i, year in enumerate(PLATE_YEARS):
            y = order_row(i)
            box(-O["w"] / 2 + 0.125, y, 0.0095, 0.17, 0.09, 0.005, studio.brass, 0.002)
            text(str(year), -O["w"] / 2 + 0.125, y, 0.0124, 0.062, ebony, "Serif-Bold", rot=(0, 0, 0))
            box(0.1, y, 0.0085, 0.57, 0.125, 0.0012, F.slot_dark, 0)
            for sy in (-1, 1):
                box(0.1, y + sy * 0.067, 0.0125, 0.59, 0.009, 0.01, studio.brass, 0.002)


def order_row(i):
    """Row i's centre on the order board, from its middle toward the far
    side of the table."""
    return ORDER["h"] / 2 - 0.2 - i * 0.178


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
    between them: Republicans in one, Democrats in the other, and five
    from each round the committee's table. A cutaway model: tall windowed
    back walls stepping down to low fronts, so the visitor looks in on each
    chamber at its work."""
    from random import Random

    rnd = Random(1857)
    z = 0.916
    box(0, 0, z + 0.015, 1.36, 0.58, 0.03, oak, 0.004)
    box(0, 0, z + 0.031, 1.32, 0.54, 0.002, F.case_felt, 0)
    cast = exhibits.Casting("Convention")
    coats = (F.wool_navy, F.cart_grey, F.archive_blue, F.bench_leather, F.tie_wood)
    hairs = (F.tie_wood, F.strap, F.cart_grey, F.slot_dark)
    tall = 0.05

    def sitter(x, y, yaw, coat=None):
        exhibits.model_figure(cast, x, y, z + 0.034, yaw, tall * rnd.uniform(0.96, 1.04), rnd, coat or rnd.choice(coats), rnd.choice((F.cart_grey, F.slot_dark, F.tie_wood)), rnd.choice(hairs), F.enamel_white, F.tag_buff, True, F.barrel_oak)

    def stander(x, y, yaw):
        exhibits.model_figure(cast, x, y, z + 0.034, yaw, tall * rnd.uniform(0.98, 1.05), rnd, rnd.choice(coats), rnd.choice((F.cart_grey, F.slot_dark)), rnd.choice(hairs), F.enamel_white, F.tag_buff)

    def table(x, y, w, d):
        top = z + 0.034 + 0.0205
        box(x, y, top, w, d, 0.0024, F.walnut_cabinet, 0.0006)
        for sx in (-1, 1):
            for sy in (-1, 1):
                box(x + sx * (w / 2 - 0.004), y + sy * (d / 2 - 0.004), z + 0.044, 0.0028, 0.0028, 0.02, F.walnut_cabinet, 0)

    for cx in (-0.36, 0.36):
        with group((cx, 0.03, z + 0.032)):
            _chamber_walls()
            # A carpeted floor, and the speaker's dais and desk.
            box(0, 0, 0.001, 0.488, 0.368, 0.002, F.oxblood_plaster, 0)
            box(0, 0.145, 0.006, 0.15, 0.075, 0.012, F.walnut_cabinet, 0.001)
            box(0, 0.118, 0.024, 0.07, 0.018, 0.024, F.walnut_cabinet, 0.001)
            box(0, 0.118, 0.037, 0.078, 0.024, 0.003, F.walnut_cabinet, 0.0008)
        exhibits.model_figure(cast, cx, 0.03 + 0.15, z + 0.044, 0, tall, rnd, F.slot_dark, F.slot_dark, F.cart_grey, F.enamel_white, F.tag_buff)
        # Three rows of desks, each with its member, who faces the chair.
        for r in range(3):
            for c in range(5):
                x, y = cx - 0.17 + c * 0.085, 0.03 + 0.055 - r * 0.075
                table(x, y, 0.06, 0.026)
                if rnd.random() < 0.7:
                    box(x + rnd.uniform(-0.014, 0.014), y, z + 0.0559, 0.011, 0.014, 0.0006, F.copy_paper, 0)
                roll = rnd.random()
                if roll < 0.08:
                    continue
                if roll < 0.24:
                    stander(x + 0.012, y - 0.03, pi + rnd.uniform(-0.5, 0.5))
                else:
                    sitter(x, y - 0.026, pi + rnd.uniform(-0.12, 0.12))
    # The hall between, and the committee's table: five from each side.
    with group((0, 0.03, z + 0.032)):
        box(0, -0.03, 0.001, 0.2, 0.31, 0.002, F.oxblood_plaster, 0)
    table(0, 0.0, 0.05, 0.225)
    for k in range(5):
        y = -0.088 + k * 0.044
        for sx in (-1, 1):
            sitter(sx * 0.044, y, -sx * pi / 2 + rnd.uniform(-0.15, 0.15))
        box(rnd.uniform(-0.008, 0.008), y + 0.012, z + 0.0559, 0.014, 0.011, 0.0006, F.copy_paper, 0)
    cast.emit()
    # Ivory name plates along the front, tipped up to the visitor.
    for x, name, w in ((-0.36, "REPUBLICANS", 0.26), (0, "THE COMMITTEE", 0.27), (0.36, "DEMOCRATS", 0.26)):
        with group((x, -0.222, z + 0.043), rot=(0.62, 0, 0)):
            box(0, 0, 0, w, 0.044, 0.004, F.board_field, 0.0008)
            text(name, 0, -0.001, 0.0024, 0.0265, ebony, "Serif-Bold", rot=(0, 0, 0), spacing=1.05)
        box(x, -0.212, z + 0.037, w * 0.9, 0.022, 0.01, F.slot_dark, 0)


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
            box(0, -0.006, 1.732, 0.62, 0.012, 0.376, F.label_card, 0.002)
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
        # What an archivist sends along: moving blankets, spare folders and
        # a carton of supplies.
        with group((-0.27, 0.0, 0.562), rot=(0, 0, 0.03)):
            museum.cloth_bolt(F.wool_navy, 0.42, 0.44, 0.075, F.wool_sky, layers=3, seed=5)
        with group((-0.262, -0.008, 0.638), rot=(0, 0, -0.02)):
            museum.cloth_bolt(F.wool_navy, 0.41, 0.43, 0.07, F.wool_sky, layers=3, seed=8)
        with group((0.24, 0.01, 0.562)):
            for k, m in enumerate((F.archive_grey, F.archive_blue, F.archive_blue)):
                box(0.004 * (k % 2), -0.006 * k, 0.026 + k * 0.054, 0.44, 0.36, 0.052, m, 0.004)
                box(0.004 * (k % 2), -0.006 * k, 0.045 + k * 0.054, 0.448, 0.368, 0.016, m, 0.003)
                box(0.004 * (k % 2) - 0.08, -0.006 * k - 0.1845, 0.022 + k * 0.054, 0.1, 0.0015, 0.024, F.label_card, 0)
        with group((-0.22, 0.01, 0.212)):
            box(0, 0, 0.12, 0.46, 0.38, 0.24, F.carton_buff, 0.005)
            box(0, 0, 0.222, 0.472, 0.392, 0.045, F.carton_buff, 0.005)
            box(0, -0.1975, 0.135, 0.09, 0.0015, 0.03, F.slot_dark, 0)
            box(0, -0.1915, 0.07, 0.18, 0.0015, 0.06, F.label_card, 0)
            text("SUPPLIES", 0, -0.193, 0.07, 0.026, ebony, "Mono-Regular")
        for x, y in ((0.23, -0.09), (0.27, -0.02), (0.235, 0.06), (0.265, 0.13)):
            studio.cyl(x, y, 0.212 + 0.034, 0.034, 0.37, F.archival_board, rot=(0, pi / 2, 0.03 * (y > 0)), n=24)
            for sx in (-1, 1):
                studio.cyl(x + sx * 0.1855, y, 0.212 + 0.034, 0.0345, 0.012, F.slot_dark, rot=(0, pi / 2, 0.03 * (y > 0)), n=24)
        # Hung on the push handle by a spring clip, facing out from the end.
        with item("rotation-card"), group((0.665, 0, 0.96), rot=(0, 0, pi / 2)):
            box(0, 0, 0.0185, 0.03, 0.042, 0.003, F.alu, 0.001)
            box(0, -0.0195, -0.008, 0.03, 0.003, 0.05, F.alu, 0.001)
            box(0, 0.0195, 0.004, 0.03, 0.003, 0.026, F.alu, 0.001)
            box(0, -0.0225, -0.078, 0.13, 0.003, 0.1, F.label_card, 0.001)
            text("ROTATION", 0, -0.0245, -0.05, 0.016, ebony, "Sans-Bold")
            # Its back, seen from the cart: the form's number.
            with group((0, -0.0195, 0), rot=(0, 0, pi)):
                box(0, 0, -0.078, 0.13, 0.002, 0.1, F.label_card, 0.0008)
                text("HANDLE WITH", 0, -0.0015, -0.065, 0.013, F.flag_red, "Sans-Bold")
                text("CLEAN HANDS", 0, -0.0015, -0.088, 0.013, F.flag_red, "Sans-Bold")
            for k in range(3):
                box(0, -0.0242, -0.075 - k * 0.014, 0.09, 0.0004, 0.002, ebony, 0)
    # Two folders alike: which copy is in which is for the slips on their
    # covers to say, and props.js types those.
    for name, x in (("folder-left", -0.26), ("folder-right", 0.26)):
        with item(name), group((CART[0] + x, CART[1], 0.91)):
            museum.folder(0.48, 0.42, F.tag_buff)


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

G1_BOARDS = [
    # (wall, u, width, words.py key, height)
    ("south", 7.05, 1.8, "g1-bdote", 1.15),
    ("south", 5.1, 1.8, "g1-mni", 1.15),
    ("south", 3.15, 1.8, "g1-migration", 1.15),
    ("south", 1.2, 1.8, "g1-seasons", 1.15),
    ("north", 0.68, 1.16, "g1-waters", 1.36),
    ("east", 6.25, 1.8, "g1-sign", 1.1),
    ("east", 1.25, 2.3, "g1-words", 1.42),
]
BIOMES = [
    # (u along the west wall, title, lines, photograph)
    (1.55, "Tallgrass prairie", ("Grasses taller than a person once", "covered the south and west."), "g1_prairie.jpg"),
    (3.8, "Deciduous forest", ("The Big Woods: maple, basswood and", "oak, from the southeast to the northwest."), "g1_big_woods.jpg"),
    (6.05, "Coniferous forest", ("Pine, spruce and fir across the", "north, on thin soil over old rock."), "g1_north_woods.jpg"),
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
    with item("label-relief"), group((-7.2, 21.35, 0), rot=(0, 0, pi / 2 - 0.15)):
        label("label-relief")
    # The glacier diorama in the north wall.
    x0, x1, sill, head = G1_DIORAMA
    with item("diorama"), group(((x0 + x1) / 2, G1["y1"], 0)):
        museum.diorama_window(x1 - x0, head - sill, G1_DIORAMA_DEPTH, sill, image=picture("g1_diorama_sky.jpg"), light_power=10.0, reflect=1.25, foot=diorama.Scene(x1 - x0, G1_DIORAMA_DEPTH, 0.3).ground)
        with group((0, 0, sill)):
            diorama.build(x1 - x0, G1_DIORAMA_DEPTH)
        # The label on a low oak rail along the sill, tipped toward the
        # visitor so it reads from a step back. Kept low and shallow so it
        # doesn't hide the lake's front edge from a standing visitor.
        with group((0, -0.15, sill + 0.025), rot=(0.25, 0, 0)):
            box(0, -0.01, 0.015, 2.0, 0.2, 0.03, oak, 0.004)
            with group((0, 0, 0.0305)):
                box(0, -0.01, 0.0, 1.94, 0.18, 0.002, F.label_card, 0.0005)
                # The title on the left, the words beside it, card edge to
                # card edge.
                for k, line in enumerate(("The ice melts,", "about 12,000 years ago")):
                    text(line, -0.93, 0.027 - k * 0.062, 0.0014, 0.0515, ebony, "Serif-Bold", rot=(0, 0, 0), align="LEFT")
                box(-0.262, -0.01, 0.0012, 0.0022, 0.13, 0.0004, F.band_1, 0)
                for k, line in enumerate(("The last glacier\u2019s edge as it melted back, leaving lakes, gravel ridges and boulders", "carried from the north. The ice here is modeled on Hubbard Glacier in Alaska today.")):
                    text(line, -0.225, 0.0265 - k * 0.0575, 0.0014, 0.0415, ebony, "Serif-Regular", rot=(0, 0, 0), align="LEFT")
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
            spot((hx, ty, tz), aim, 22)
    with item("label-canoe"), group((CANOE[0] + 1.35, CANOE[1] + 1.0, 0), rot=(0, 0, pi - 0.25)):
        label("label-canoe")
    # The canoe maker's tools in a wall case.
    with item("tools-case"), group((G1_TOOLS_CASE, G1["y1"], 0)):
        museum.wall_case(1.4, 2.2, 0.42, shelves=2, light_power=6.0, shelf_m=F.case_felt, bay_power=6.0)
        _tools()
    # Boards and the biome views.
    for wall, u, w, key, h in G1_BOARDS:
        board_on(G1, wall, u, key, w, title_size=0.13 if key.endswith("sign") else 0.1, top=2.5 if w < 2 else 2.62, fit=h)
    for u, title, lines, photo in BIOMES:
        with run(*_ends("west", G1)), item(f"frame-g1-{int(u * 10)}"), group((u, 0, 0)):
            framed(1.5, 1.0, 2.2, image=photo)
            exhibits.caption(1.3, title, " ".join(lines), PAINTED, top=1.545, size=0.05, title_size=0.064)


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
        museum.makak(picture=True)
    with group((0.05, -0.2, deck), rot=(0, 0, 0.15)):
        museum.bark_roll(outer=_birch(), at=(0.12, 0.02))
    with group((0.36, -0.2, deck), rot=(0, 0, pi / 2)):
        museum.rib_bundle(4, 0.3)
    # A length of sewn gunwale on brackets on the felt of the middle bay.
    with group((0, -0.03, (low + high) / 2 + 0.08)):
        museum.gunwale_sample(1.0)
    # A sewn bark sample on the felt above the top shelf.
    with group((0, -0.031, high + 0.1)):
        museum.bark_panel(0.8, 0.34, picture=True, outer=_birch())
    with group((-0.34, -0.17, low), rot=(0, 0, 0.2)):
        museum.crooked_knife()
    with group((-0.08, -0.2, low + 0.008), rot=(0, 0, -0.3)):
        museum.awl()
    with group((0.2, -0.17, low)):
        museum.root_coil()
    with group((0.42, -0.21, low), rot=(0, 0, 0.7)):
        museum.root_coil(0.042, 5)
    with group((0.02, -0.09, low), rot=(0, 0, 0.1)):
        museum.bark_roll(0.027, 0.156, _birch(), at=(0.02, 0.2))
    with group((-0.2, -0.2, high)):
        museum.pitch_cake(_birch())
    with group((0.22, -0.2, high), rot=(0, 0, 0.4)):
        museum.makak(0.11, 0.08, 0.08, picture=True)
    cards = [
        (deck, "Makak and bark roll", "Containers for rice and sugar.", 0.42),
        # The upper shelves' cards hang from the shelves' front edges and
        # leave what's on them in the clear.
        (low - 0.082, "Crooked knife, awl, root", "For shaping cedar and sewing bark.", 1.4),
        (high - 0.082, "Birchbark, spruce gum, makak", "Gum seals the canoe\u2019s sewn seams.", 1.4),
    ]
    for z, title, line, lean in cards:
        # Tipped toward the visitor, the heading on the upper (back) edge,
        # lettered to be read through the glass from a step back.
        with group((0, -0.35 if lean < 1 else -0.378, z + 0.022), rot=(lean, 0, 0)):
            box(0, 0, 0.0, 0.64, 0.096, 0.003, F.label_card, 0.0008)
            text(title, 0, 0.02, 0.0018, 0.031, ebony, "Serif-Bold", rot=(0, 0, 0))
            text(line, 0, -0.021, 0.0018, 0.024, ebony, "Serif-Regular", rot=(0, 0, 0))


def _birch():
    """The white bark picture for museum.bark_panel, bark_roll and
    pitch_cake: its finish, and metres along and up the bark (the picture is
    0.4 m square) to UVs on the second sheet."""
    u0, v0, u1, v1 = atlas.uv2("birch_white.jpg")
    # It tiles, but a mesh can't wrap inside a sheet: every piece fits in it.
    return F.birch_picture, lambda x, z: (u0 + (u1 - u0) * min(1.0, x / 0.4), v0 + (v1 - v0) * min(1.0, z / 0.4))


# ---- Gallery II ------------------------------------------------------------------

# The strongbox stands on the floor at the counter's east end, its lid
# hinged at the back (the game opens it, view.js).
STRONGBOX = (-8.15, 14.25)
# The wheels as the last visitor left them (case.js BOX_START).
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
CHALK = str(atlas.ROOT / "assets/second_copy/fonts/Kalam-Regular.ttf")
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


@lru_cache(None)
def _cities():
    return studio.print_mat("City photographs", "materials.png")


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
                studio.cyl(0, -0.021, 0.4845, 0.004, 0.04, studio.iron, rot=(pi / 2, 0, 0), n=8)
    with item("counter"), group((cx, cy, 0)):
        museum.trade_counter(COUNTER_W, COUNTER_D, COUNTER_H)
    with item("ledger"), group((cx + 0.15, cy - 0.12, top), rot=(0, 0, 0.04)):
        # Ruled but blank: each game has its own open accounts, so props.js
        # writes the entries (case.js ledger).
        museum.open_ledger(0.64, 0.44, rule_n=18)
    with item("counter-goods"):
        _counter_goods(rnd, cx, cy, top)
    with item("strongbox"), group((STRONGBOX[0], STRONGBOX[1], 0)):
        museum.strongbox(digits=STRONGBOX_DIGITS)
    with item("strongbox-lid"), group((STRONGBOX[0], STRONGBOX[1], 0)):
        museum.strongbox(lid=True)
    with run(*_ends("north", G2)), group((5.15, 0, 0)):
        with item("price-board"):
            museum.chalk_board(0.95, 1.05, "Prices in Beaver", PRICES, z=1.55, hand=CHALK, ghosts=())
    # The voyageur canoe on its trestles, loaded with bales, a kettle and
    # paddles, along the south wall.
    vx, vy = VOYAGEUR
    keel = 0.52 + 0.024
    with item("voyageur-canoe"):
        for dx in (-1.4, 1.4):
            with group((vx + dx, vy, 0)):
                museum.trestle(0.95, 0.52)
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
        label("label-fort")
    with item("label-voyageur"), group((vx + 3.25, vy + 0.15, 0), rot=(0, 0, pi / 2 + 0.25)):
        label("label-voyageur")
    with item("label-counter"), group((cx - 1.25, cy - 0.95, 0), rot=(0, 0, -0.35)):
        label("label-counter")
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
            spot((hx, ty, tz), aim, power)
    # Boards, the pictures and their captions.
    # Hung a little higher than elsewhere, over the canoe's raised ends.
    B = dict(title_size=0.1, top=2.72, fit=1.24)
    board_on(G2, "south", 1.35, "g2-kinship", 1.75, **B)
    board_on(G2, "west", 1.35, "g2-voyageurs", 1.7, **B)
    board_on(G2, "east", 1.35, "g2-sign", 1.8, title_size=0.13, top=2.72, fit=1.1)
    # Over the canoe, the voyageur painting (prompt 13).
    with on_wall(G2, "south", x1 - vx), item("frame-g2-voyageurs"):
        framed(2.0, 1.0, 2.45, image="g2_voyageurs.jpg")
        exhibits.caption(1.5, "Voyageurs on Lake Superior", "A crew at the paddles of a big freight canoe.", PAINTED, top=1.795, size=0.05, title_size=0.064)
    # The Grand Portage map (prompt 12) on the west wall, captioned.
    with on_wall(G2, "west", 3.65), item("frame-g2-portage"):
        framed(1.5, 1.0, 2.2, image="g2_portage.jpg")
        exhibits.caption(1.4, words.BOARDS["g2-portage"]["title"], words.BOARDS["g2-portage"]["body"], "Drawn for this exhibit.", top=1.545, size=0.05, title_size=0.064)
    # Dred and Harriet Scott (Frank Leslie's, 1857) on the north wall's
    # east end; the fort on its bluff (about 1870) on the east wall.
    with on_wall(G2, "north", x1 - x0 - 1.12), item("frame-g2-scott"):
        framed(1.094, 0.62, 2.68, image="g2_scott.jpg")
    board_on(G2, "north", x1 - x0 - 1.12, "g2-scott", 1.76, title_size=0.085, top=2.17, fit=1.1, light=False)
    with on_wall(G2, "east", 6.3), item("frame-g2-fort"):
        framed(0.704, 0.68, 2.64, image="g2_fort.jpg")
    board_on(G2, "east", 6.3, "g2-fort", 1.6, title_size=0.085, top=2.1, fit=1.02, light=False)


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
    for i in range(2):
        with group((0.62 + i * 0.05, -0.09 - i * 0.16, lv[1]), rot=(0, 0, 0.04 - 0.1 * i)):
            museum.trade_axe()
    # Green and yellow blankets, the traps on top of them.
    for i, m in enumerate((F.blanket_green, F.blanket_yellow, F.blanket_green)):
        with group((1.45, y, lv[1] + i * 0.075), rot=(0, 0, rnd.uniform(-0.04, 0.04))):
            museum.folded_blanket(0.44, 0.34, 0.075, field=m, stripes=(F.blanket_indigo,), points=2 + i % 2)
    with group((1.45, -0.2, lv[1] + 3 * 0.075 + 0.002), rot=(0, 0, 0.14)):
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
    # Twists of tobacco laid lengthwise in two piles, three, two, one.
    for px in (0.98, 1.4):
        for row, ys in enumerate(((-0.066, 0.0, 0.066), (-0.033, 0.033), (0.0,))):
            for dy in ys:
                with group((px + rnd.uniform(-0.012, 0.012), -0.2 + dy, lv[2] + row * 0.0565), rot=(rnd.uniform(0, 1), 0, rnd.uniform(-0.04, 0.04))):
                    museum.tobacco_carrot(0.36, 0.032)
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
        exhibits.quill((0.004, 0.002, 0.036), (0.09, 0.09, 0.25))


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
