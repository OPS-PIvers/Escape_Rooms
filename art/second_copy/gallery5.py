"""Gallery V: railroads, immigrants and industry. A depot platform with a
baggage wagon and six families' trunks faces the door; behind it, on the
east wall, the 1891 Railroad Commissioners' map, nearly two metres tall,
where the letters found in the trunks are pinned (case.js LETTERS, TOWNS).
Round the walls: the pineries, the people arriving, a newspaper from White
Earth, flour, and the iron range.
"""

from math import pi

import atlas
import studio
from furnish import board_on, framed, on_wall, picture2, spot, wall_light
from props import exhibits as X
from props import finishes as F
from props import museum
from shared import G5, GALLERY_H
from studio import box, group, item

# The railroad map on the east wall: centre along it, height, size. props.js
# puts the town sockets on it; case.js TOWNS has where each town is printed.
MAP = dict(u=3.8, z=2.05, w=1.24, h=1.864)
# The mail drawer's cabinet under the map: the height of its foot.
MAIL_Z = 0.66
# The platform, and where each trunk stands on it: x, y, height, turn.
DEPOT = dict(x=8.35, y=11.97, w=2.5, d=3.65, h=0.12)
WAGON = (8.75, 12.0)
MILL = (12.02, 9.9)


def build():
    x0, x1, y0, y1 = G5["x0"], G5["x1"], G5["y0"], G5["y1"]
    platform()
    # East wall: the map with its lamps, the letters board, flour.
    with on_wall(G5, "east", MAP["u"]), item("rail-map"):
        X.pin_map(MAP["w"], MAP["h"], picture2("g5_railroad.jpg"), MAP["z"], ("PRAIRIE\nLINES", "NORTHERN\nLINES", "RIVER\nLINES"))
        wall_light(3.16, 1.0, 5.0)
        # Under it, the depot's mail drawer, worked by the three lamps.
        # It hangs in front of the wainscot's rails, under its cap.
        with group((0, -0.106, MAIL_Z)):
            X.wall_drawer(0.74, 0.25, 0.23, "mail-drawer", "MAIL")
    board_on(G5, "east", 1.75, "g5-letters", 1.5, title_size=0.1, top=2.5, fit=1.24)
    with on_wall(G5, "east", 5.9), item("frame-g5-flour"):
        framed(1.14, 0.752, 2.45, image="g5_flour.jpg")
        X.caption(1.1, "Packing flour, 1939", "A Minneapolis mill fills and sews its sacks.", "Farm Security Administration. Library of Congress.", top=1.919, size=0.042, title_size=0.054)
    # The mill, cut open, under it.
    with item("mill-case"), group((MILL[0], MILL[1], 0), rot=(0, 0, -pi / 2)):
        museum.vitrine(1.62, 0.78, 0.82, hood=0.76, lining=F.case_linen, glow=2.6)
        with group((-0.045, 0.02, 0.838)):
            X.mill_model(picture=(F.masonry, atlas.uv2("tex_masonry.jpg")))
    with item("label-mill"), group((11.35, 11.1, 0), rot=(0, 0, -pi / 2 + 0.3)):
        label("label-mill")
    # South wall: flour, then iron.
    board_on(G5, "south", 1.2, "g5-flour", 1.5, title_size=0.1, top=2.5, fit=1.1)
    for (x, y, turn) in ((12.2, 8.62, 0.0), (11.66, 8.58, 0.35)):
        with item("flour-barrels"), group((x, y, 0), rot=(0, 0, pi + turn)):
            X.flour_barrel()
    with item("flour-sacks"):
        for (x, y, z, turn) in ((11.12, 8.52, 0, 0.12), (10.76, 8.56, 0, -0.2), (12.2, 8.62, 0.7, 0.3)):
            with group((x, y, z), rot=(0, 0, pi + turn), scale=(0.9, 0.9, 0.9)):
                X.flour_sack()
    board_on(G5, "south", 3.05, "g5-iron", 1.5, title_size=0.1, top=2.5, fit=1.24)
    with on_wall(G5, "south", 4.62), item("frame-g5-docks"):
        framed(1.24, 0.96, 2.12, image="g5_ore_docks.jpg")
        X.caption(1.2, "The ore docks at Duluth, 1905", "Trains ran out along the top and tipped their ore into the ships.", "Detroit Publishing Co. Library of Congress.", top=1.485, size=0.041, title_size=0.053)
    with on_wall(G5, "south", 6.12), item("frame-g5-mahoning"):
        framed(1.14, 0.867, 2.12, image="g5_mahoning.jpg")
        X.caption(1.1, "The Mahoning pit, Hibbing, 1941", "Steam and electric shovels dug the Mesabi from the top down.", "Farm Security Administration. Library of Congress.", top=1.531, size=0.041, title_size=0.053)
    with item("mine-car"), group((7.22, y0 + 0.62, 0), rot=(0, 0, pi)):
        X.mine_car(m=F.ore_picture, dark=F.ore_dark_picture, wrap=(*atlas.uv2("tex_rock_face.jpg"), 0.8))
    with item("ore-case"), group((5.22, y0 + 0.62, 0), rot=(0, 0, pi)):
        museum.vitrine(0.78, 0.5, 0.92, hood=0.34, lining=F.case_linen, glow=1.2)
        # The soft ore the range began with, the hard rock it came down to,
        # the pellets that rock is ground and baked into, and a miner's lamp.
        rock = (*atlas.uv2("tex_rock_face.jpg"), 0.42)
        with group((-0.225, 0.07, 0.936), rot=(0, 0, 0.5)):
            X.specimen(0.1, 2, F.ore_picture, wrap=rock, detail=5, cuts=9)
        with group((0.0, 0.1, 0.936), rot=(0, 0, -0.6)):
            X.specimen(0.074, 12, F.taconite_picture, 0.7, wrap=(*atlas.uv2("tex_strata.jpg"), 0.16), detail=5, cuts=9)
        with group((0.1, -0.03, 0.936)):
            X.pellet_dish(0.056)
        with group((0.26, 0.07, 0.936), rot=(0, 0, 0.35), scale=(1.45, 1.45, 1.45)):
            X.carbide_lamp()
        for x, title, line in (
            (-0.245, "Hematite", "Soft red ore"),
            (-0.045, "Taconite", "Hard, low-iron rock"),
            (0.105, "Pellets", "Taconite, ground and baked"),
            (0.27, "Carbide lamp", "Worn on a miner\u2019s cap"),
        ):
            with group((x * 1.02, -0.188, 0.936)):
                X.specimen_card(title, line, 0.142)
    with item("label-ore"), group((8.75, y0 + 0.75, 0), rot=(0, 0, pi - 0.3)):
        label("label-ore")
    # North wall: the pineries, arrivals, a newspaper.
    with on_wall(G5, "north", 1.2), item("frame-g5-logs"):
        framed(1.44, 1.058, 2.2, image="g5_logs.jpg")
        X.caption(1.4, "A record load, Pine Island, 1909", "Sprinkled roads froze hard overnight, so one team could pull this.", "Library of Congress.", top=1.516, size=0.042, title_size=0.054)
    with on_wall(G5, "north", 1.2), item("crosscut-saw"), group((0, 0, 1.2)):
        X.crosscut_saw(1.7)
    with item("log-pile"), group((5.6, y1 - 0.65, 0)):
        X.log_rack(bark=F.bark_picture, wrap=atlas.uv2("tex_pine_bark.jpg"))
    board_on(G5, "north", 3.22, "g5-pine", 1.5, title_size=0.1, top=2.5, fit=1.24)
    with on_wall(G5, "north", 4.78), item("frame-g5-emigrants"):
        framed(1.1, 0.9625, 2.0, image="g5_emigrants.jpg")
        X.caption(1.06, "On the way to America, 1902", "Emigrants crowd the deck of a steamship.", "Library of Congress.", top=1.364, size=0.042, title_size=0.054)
    with on_wall(G5, "north", 5.93), item("frame-g5-progress"):
        front_page(2.02)
        wall_light(2.55, 0.6, 3.0)
    board_on(G5, "north", 7.2, "g5-progress", 1.5, title_size=0.1, top=2.5, fit=1.24)
    with item("g5-bench"), group((9.6, y1 - 0.42, 0)):
        museum.gallery_bench(1.7)
    # Hall wall.
    board_on(G5, "west", 6.02, "g5-homestead", 1.5, title_size=0.1, top=2.5, fit=1.24)
    board_on(G5, "west", 1.4, "g5-sign", 1.8, title_size=0.13, top=2.5, fit=1.1)
    with item("lights"):
        ty, tz = DEPOT["y"], GALLERY_H
        for tx in (5.7, 10.1):
            box(tx, ty, tz - 0.015, 0.04, 5.4, 0.03, studio.black, 0.004)
        for (tx, hy, aim, power) in (
            (5.7, 10.4, (7.6, 10.9, 0.5), 16),
            (5.7, 12.0, (8.4, 12.0, 1.0), 20),
            (5.7, 13.6, (7.6, 13.2, 0.5), 16),
            (10.1, 12.0, (x1, 12.0, 1.8), 22),
            (10.1, 9.8, (7.3, y0 + 0.4, 0.9), 16),
            (5.7, 14.4, (5.9, y1 - 0.4, 0.7), 14),
        ):
            spot((tx, hy, tz), aim, power)


def label(key):
    import words

    v = words.LABELS[key]
    X.lectern(0.46, v["title"], v["body"], band=getattr(F, f"band_{v['g']}"))


def platform():
    """The depot platform: a low deck of worn planks, the wagon on it, and
    the six families' trunks, each its own item (trunk-1 to trunk-6)."""
    D = DEPOT
    with item("platform"), group((D["x"], D["y"], 0)):
        studio.mark("furniture", w=D["w"], d=D["d"], h=D["h"])
        box(0, 0, 0.045, D["w"] - 0.06, D["d"] - 0.06, 0.09, F.tie_wood, 0)
        n = 20
        for i in range(n):
            box(0, -D["d"] / 2 + (i + 0.5) * D["d"] / n, 0.105, D["w"], D["d"] / n - 0.006, 0.03, F.wagon_deck, 0.004)
        # A brass strip along the edges.
        for sx in (-1, 1):
            box(sx * (D["w"] / 2 + 0.002), 0, 0.105, 0.005, D["d"], 0.03, studio.brass, 0.001)
    z = D["h"]
    face = -pi / 2
    with item("baggage-wagon"), group((WAGON[0], WAGON[1], z), rot=(0, 0, face)):
        X.baggage_wagon()
    deck = z + 0.78
    # Swedish chest and the Norwegian one on the planks; the tin trunk, the
    # steamer trunk and the bag on the wagon; the plank box between.
    with item("trunk-1"), group((7.62, 13.22, z), rot=(0, 0, face + 0.12)):
        X.emigrant_chest(name="A. LARSDOTTER", year="1869", paint=None)
    with item("trunk-2"), group((8.72, 12.62, deck), rot=(0, 0, face - 0.05)):
        X.dome_trunk()
    with item("trunk-5"), group((8.74, 11.62, deck), rot=(0, 0, face + 0.04)):
        X.steamer_trunk()
    with item("trunk-4"), group((8.7, 11.62, deck + 0.505), rot=(0, 0, face - 0.18)):
        X.gladstone_bag()
    with item("trunk-3"), group((7.55, 12.08, z), rot=(0, 0, face - 0.1)):
        X.plank_box()
    with item("trunk-6"), group((7.62, 10.86, z), rot=(0, 0, face - 0.08)):
        X.emigrant_chest(name="K. O. HAUGEN", year="1881", paint=F.trunk_red)
    with item("label-trunks"), group((6.74, 10.3, 0), rot=(0, 0, face + 0.3)):
        label("label-trunks")


# The paper's opening words, exactly as printed.
PROGRESS = (
    (
        ("SALUTATORY.", "With this number we make our bow to the public. The novelty of a newspaper published upon this reservation may cause many to be wary in their support, and this from a fear that it may be revolutionary in character. Our motto will undeceive such. We propose to remain true to this motto, true to the standard of social and individual morality it would express."),
    ),
    (
        ("", "We shall aim to advocate constantly and without reserve, what in our view, and in the view of the leading minds upon this reservation, is the best for the interests of its residents. And not only for their interests, but those of the tribe wherever they are now residing. We intend that this journal shall be the mouth-piece of the community in making known abroad and at home, what is for the best interests of the tribe."),
    ),
)


def front_page(z):
    """The Progress, reset in type: the motto and the opening words, and
    nothing invented, so the page ends where they do."""
    w, h = 0.74, 0.6
    with group((0, -0.012, z)):
        box(0, 0.005, 0, w + 0.13, 0.012, h + 0.13, F.newsprint, 0.001)
        X.trim(0, -0.006, 0, w + 0.17, h + 0.17, 0.034, 0.045, studio.ebony)
        with group((0, -0.004, 0)):
            X.newspaper(w, h, "The Progress.", "\u201cA Higher Civilization: The Maintenance of Law and Order.\u201d", "WHITE EARTH AGENCY, MINNESOTA, THURSDAY, MARCH 25, 1886.   No. 1.", PROGRESS, body=0.0262)
    X.caption(0.8, "The Progress, issue one", "The first page\u2019s motto and opening words, reset in type.", "Original: Library of Congress, Chronicling America.", top=z - h / 2 - 0.13, size=0.034, title_size=0.042)
