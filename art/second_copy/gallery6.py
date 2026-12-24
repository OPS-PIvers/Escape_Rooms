"""Gallery VI: the twentieth century to today. In the middle the State
Capitol, modelled; in the north-east corner a 1930s parlor with its radio,
in the south-east a 1970s den with its television, and between them the
broadcaster's desk under the program log, where six broadcasts are put in
order (case.js BROADCASTS). Along the walls: votes for women, the home
front, speaking up, new Minnesotans, and a guest book by the way out.
"""

from math import pi

import atlas
import studio
from desk import chair
from furnish import board_on, framed, on_wall, printed, spot, wall_light
from props import exhibits as X
from props import finishes as F
from props import museum, recording
from shared import G6, GALLERY_H
from studio import box, group, item

# The program log on the east wall: centre along it, size, rows. props.js
# hangs the broadcasts on it.
LOG = dict(u=3.8, w=2.3, h=1.2, z=1.78, rows=6)
CAPITOL = (7.75, 4.0)
RADIO = (10.35, 7.475)
TV = (10.95, 0.52)


def build():
    x0, x1, y0, y1 = G6["x0"], G6["x1"], G6["y0"], G6["y1"]
    # The capitol, facing the door.
    with item("capitol-case"), group((CAPITOL[0], CAPITOL[1], 0), rot=(0, 0, -pi / 2)):
        museum.vitrine(1.7, 1.02, 0.78, hood=0.86, lining=F.case_linen, glow=3.2)
        with group((0, 0, 0.798)):
            X.capitol(lawn=F.model_turf, wrap=atlas.uv2("tex_tundra.jpg"))
    with item("label-capitol"), group((6.55, 5.25, 0), rot=(0, 0, -pi / 2 - 0.35)):
        label("label-capitol")
    parlor(x1, y1)
    den(x1, y0)
    desk(x1)
    # North wall: votes for women, the home front.
    with on_wall(G6, "north", 1.3), item("frame-g6-suffrage"):
        framed(1.56, 0.906, 2.02, image="g6_suffrage.jpg")
        X.caption(1.5, "\u201cMinnesota Day,\u201d 1917", "The Scandinavian Woman Suffrage Association at the White House gates.", "Records of the National Woman\u2019s Party. Library of Congress.", top=1.41, size=0.042, title_size=0.054)
    board_on(G6, "north", 3.02, "g6-vote", 1.5, title_size=0.1, top=2.5, fit=1.24)
    with on_wall(G6, "north", 4.44), item("frame-g6-vitamins"):
        framed(0.62, 0.974, 2.02, image="g6_vitamins.jpg")
        X.caption(0.6, "War gardens for victory", "", "Library of Congress.", top=1.376, size=0.036, title_size=0.044)
    with item("suffrage-banner"), group((4.98, y1 - 0.42, 0), rot=(0, 0, 0.42)):
        X.cloth_banner(0.62, 1.42, ((F.suffrage_purple, 1), (F.suffrage_white, 2), (F.suffrage_gold, 1)), (("VOTES", 0.46, 0.1, F.suffrage_purple), ("FOR", 0.61, 0.072, F.suffrage_purple), ("WOMEN", 0.77, 0.092, F.suffrage_purple)), z=1.96)
    # South wall: speaking up, new Minnesotans' neighbour, the capitol.
    board_on(G6, "south", 4.02, "g6-rights", 1.6, title_size=0.1, top=2.5, fit=1.24)
    board_on(G6, "south", 5.72, "g6-capitol", 1.5, title_size=0.1, top=2.5, fit=1.24)
    with on_wall(G6, "south", 7.22), item("frame-g6-capitol"):
        framed(1.08, 0.8165, 2.05, image="g6_capitol.jpg")
        X.caption(1.04, "The State Capitol, 1908", "Three years after it opened.", "Detroit Publishing Co. Library of Congress.", top=1.487, size=0.042, title_size=0.054)
    with item("g6-bench"), group((7.75, 1.25, 0)):
        museum.gallery_bench(1.7)
    # Hall wall: the sign, new Minnesotans and the guest book.
    board_on(G6, "west", 1.35, "g6-sign", 1.8, title_size=0.13, top=2.5, fit=1.1)
    board_on(G6, "west", 6.1, "g6-new", 1.6, title_size=0.1, top=2.5, fit=1.24)
    with item("guest-book"), group((5.55, 5.72, 0), rot=(0, 0, pi / 2)):
        X.guest_book()
    with item("label-book"), group((4.86, 5.28, 0), rot=(0, 0, pi / 2 + 0.2)):
        label("label-book")
    with item("lights"):
        ty, tz = 4.0, GALLERY_H
        for tx in (5.95, 10.1):
            box(tx, ty, tz - 0.015, 0.04, 5.6, 0.03, studio.black, 0.004)
        for (tx, hy, aim, power) in (
            (5.95, 4.0, (CAPITOL[0], 4.0, 1.15), 20),
            (5.95, 6.3, (5.7, y1, 1.9), 14),
            (5.95, 1.6, (5.4, y0, 1.9), 12),
            (10.1, 4.0, (x1, 4.0, 1.6), 20),
            (10.1, 2.4, (TV[0], TV[1], 0.5), 14),
            (10.1, 5.6, (RADIO[0], RADIO[1], 0.6), 12),
        ):
            spot((tx, hy, tz), aim, power)


def label(key):
    import words

    v = words.LABELS[key]
    X.lectern(0.46, v["title"], v["body"], band=getattr(F, f"band_{v['g']}"))


def parlor(x1, y1):
    """The 1930s: a floor radio against the north wall, the good chair
    turned to it, a lamp, a table and a rag rug."""
    with item("parlor-rug"), group((10.85, 6.25, 0.001)):
        X.braided_rug(1.2, 0.86)
    with item("radio"), group((RADIO[0], RADIO[1], 0)):
        X.cabinet_radio()
    with item("parlor-chair"), group((11.72, 6.2, 0.012), rot=(0, 0, -pi / 2 - 0.62)):
        X.club_chair()
    with item("parlor-lamp"), group((12.18, 7.32, 0)):
        X.floor_lamp()
    with item("parlor-table"), group((11.42, 7.36, 0)):
        round_stand(0.23, 0.56)
        # Ration books and a tea cup.
        with group((-0.05, -0.03, 0.562), rot=(0, 0, 0.3)):
            box(0, 0, 0.002, 0.11, 0.075, 0.004, F.case_linen, 0)
            studio.text("WAR RATION", 0, 0.012, 0.0043, 0.014, studio.ink, "Sans-Bold", rot=(0, 0, 0))
            studio.text("BOOK FOUR", 0, -0.008, 0.0043, 0.014, studio.ink, "Sans-Bold", rot=(0, 0, 0))
        with group((0.09, 0.05, 0.56)):
            studio.lathe(0, 0, 0, [(0, 0), (0.05, 0.003), (0.058, 0.009), (0.05, 0.007), (0, 0.005)], F.enamel_white, n=36)
            studio.lathe(0, 0, 0.006, [(0, 0), (0.018, 0), (0.02, 0.006), (0.034, 0.026), (0.038, 0.044), (0.0365, 0.044), (0.031, 0.026), (0.016, 0.01), (0, 0.008)], F.enamel_white, n=36)
    with on_wall(G6, "north", 6.95), item("frame-g6-grow"):
        framed(0.92, 0.624, 2.06, image="g6_grow.jpg")
        X.caption(0.88, "Grow it yourself, 1941", "", "Work Projects Administration. Library of Congress.", top=1.585, size=0.036, title_size=0.046)
    board_on(G6, "east", 1.1, "g6-home", 1.4, title_size=0.1, top=2.5, fit=1.1)


def round_stand(r, h):
    """A small round occasional table on a turned stem and three feet."""
    from math import cos, sin, tau

    studio.mark("table", w=2 * r, d=2 * r, h=h, round=True)
    m = F.walnut_cabinet
    studio.lathe(0, 0, h - 0.024, [(0, 0), (r - 0.012, 0), (r, 0.008), (r, 0.018), (r - 0.006, 0.024), (r * 0.6, 0.024)], m, n=56)
    X.disc(0, 0, h - 0.0005, r * 0.985, m)
    studio.lathe(0, 0, 0.12, [(0.03, 0), (0.036, 0.03), (0.02, 0.08), (0.017, 0.2), (0.028, 0.32), (0.04, h - 0.15), (0, h - 0.144)], m, n=32)
    # Three snake feet: each a flattened bar, deep where it joins the
    # column and thin at the ankle, ending in a pad.
    for k in range(3):
        rows = []
        for i in range(15):
            t = i / 14
            out = 0.012 + 0.19 * t
            z = 0.185 - 0.17 * (t * t * (3 - 2 * t)) ** 0.9
            deep = 0.026 - 0.015 * min(1.0, t / 0.75) + 0.004 * max(0.0, t - 0.8) / 0.2
            wide = 0.0135 - 0.003 * min(1.0, t / 0.7) + 0.006 * max(0.0, t - 0.8) / 0.2
            rows.append([(out + 0.35 * deep * sin(tau * q / 14), wide * cos(tau * q / 14), max(0.0, z + deep * sin(tau * q / 14))) for q in range(14)])
        rows.append([(rows[-1][0][0] + 0.004, 0, 0.012)] * 14)
        with studio.group((0, 0, 0), rot=(0, 0, tau * k / 3 + 0.5)):
            X.grid(rows[::-1], m, closed=True)


def den(x1, y0):
    """The 1970s: walnut panelling round the corner, the console
    television, shag, a beanbag and a pole lamp."""
    with on_wall(G6, "south", 1.545), item("den-panelling"):
        X.vee_panelling(3.06, 2.62)
    with on_wall(G6, "east", 6.285), item("den-panelling"):
        X.vee_panelling(2.61, 2.62)
        # A corner bead closes the angle where the two walls' sheets meet.
        box(1.298, -0.017, 1.31, 0.034, 0.034, 2.62, F.panel_walnut, 0.007)
    with on_wall(G6, "east", 6.2), group((0, -0.016, 0)):
        printed("g6-log", 1.4, title_size=0.1, top=2.5, fit=1.24)
    with on_wall(G6, "south", 1.65), item("den-clock"), group((0, -0.014, 1.95)):
        X.starburst_clock()
    with item("tv"), group((TV[0], TV[1], 0), rot=(0, 0, pi)):
        X.console_television()
    with item("den-rug"), group((10.9, 1.62, 0.001)):
        X.shag_rug(1.9, 1.3)
    with item("den-beanbag"), group((11.65, 1.9, 0.024), rot=(0, 0, pi + 0.5)):
        X.beanbag()
    with item("den-lamp"), group((12.22, 0.62, 0), rot=(0, 0, pi / 2)):
        X.pole_lamp(1.98)


def desk(x1):
    """The announcer's desk under the program log: an oak desk with a
    drawer that opens when the log is right, a studio microphone, a tape
    machine and headphones."""
    with on_wall(G6, "east", LOG["u"]), item("log-board"):
        X.program_log(LOG["w"], LOG["h"], LOG["rows"], LOG["z"])
        studio.text("PROGRAM LOG   \u00b7   OLDEST FIRST", 0.1, -0.034, LOG["z"] + LOG["h"] / 2 - 0.105, 0.082, F.board_field, "Serif-Bold", spacing=1.08)
        wall_light(2.62, 1.6, 4.0)
    with on_wall(G6, "east", LOG["u"]), group((0, 0, 2.92)):
        with item("on-air-box"):
            X.on_air("on-air")
    w, d, h = 1.7, 0.62, 0.76
    with item("log-desk"), group((x1 - 0.42, 4.0, 0), rot=(0, 0, -pi / 2)):
        studio.mark("table", w=w, d=d, h=h)
        box(0, 0, h - 0.018, w, d, 0.036, studio.oak, 0.006)
        box(0, 0, h - 0.05, w - 0.06, d - 0.05, 0.028, studio.ebony, 0.004)
        for sx in (-1, 1):
            box(sx * (w / 2 - 0.2), 0.02, (h - 0.064) / 2 + 0.03, 0.36, d - 0.08, h - 0.13, studio.oak, 0.005)
            box(sx * (w / 2 - 0.2), 0.02, 0.035, 0.34, d - 0.12, 0.07, studio.ebony, 0.003)
            for k in range(3):
                zz = 0.18 + k * 0.19
                X.trim(sx * (w / 2 - 0.2), -d / 2 + 0.058, zz, 0.32, 0.165, 0.01, 0.01, studio.ebony)
                studio.ring(sx * (w / 2 - 0.2), -d / 2 + 0.044, zz - 0.004, 0.02, 0.003, studio.brass, rot=(pi / 2 - 0.2, 0, 0), n=24)
        box(0, d / 2 - 0.06, 0.4, w - 0.7, 0.02, 0.5, studio.oak, 0.003)
        # The centre drawer: its own item, slid by the game.
        with item("log-drawer"):
            y = -d / 2 + 0.012
            box(0, y, h - 0.115, 0.84, 0.022, 0.1, studio.oak, 0.003)
            X.trim(0, y - 0.012, h - 0.115, 0.81, 0.08, 0.007, 0.006, studio.ebony)
            for sx in (-1, 1):
                studio.ring(sx * 0.22, y - 0.022, h - 0.12, 0.018, 0.003, studio.brass, rot=(pi / 2 - 0.2, 0, 0), n=24)
            box(0, y + 0.22, h - 0.158, 0.8, 0.42, 0.008, F.pine_wood, 0)
            box(0, y + 0.22, h - 0.1535, 0.78, 0.4, 0.002, F.drawer_baize, 0)
            for sx in (-1, 1):
                box(sx * 0.396, y + 0.22, h - 0.125, 0.012, 0.42, 0.066, F.pine_wood, 0.001)
        with group((-0.52, 0.04, h), rot=(0, 0, 0.3)):
            recording.studio_mic()
        with group((0.5, 0.05, h), rot=(0, 0, 0.0)):
            recording.recorder()
        # The announcer's script.
        with group((0.0, -0.08, h), rot=(0, 0, 0.08)):
            box(0, 0, 0.0025, 0.215, 0.28, 0.005, F.pages, 0)
            studio.text("NEWS AT SIX", 0, 0.105, 0.0054, 0.022, studio.ink, "Sans-Bold", rot=(0, 0, 0))
            for k in range(8):
                box(-0.008 * (k % 3), 0.07 - k * 0.022, 0.0053, 0.17 - 0.02 * (k % 3), 0.0035, 0.0002, F.rule_blue, 0)
    with item("log-chair"), group((x1 - 1.22, 4.03, 0), rot=(0, 0, pi / 2 + 0.4)):
        chair()
