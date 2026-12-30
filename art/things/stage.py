"""The things a player can carry in each room, laid out for export.

    THINGS=archive /opt/escape-tools/bin/python art/kit/export.py --room art/things \\
        --quality 24 --out assets/archive/things.bin
    /opt/escape-tools/bin/python art/kit/compact.py assets/archive/things.bin

or `bash art/things/build.sh` for every room. Each thing stands alone on a grid
1.2 m apart, so assets/js/kit/things.js can tell where its own origin was. No
lamp is set: the bake keeps only how open each spot is to its surroundings, and
the game adds the light of wherever the thing happens to be.
"""

import os
import sys
from math import pi
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE.parent / "kit"), str(HERE.parent / "night_shift")]

import studio  # noqa: E402
from props import boiler_room, handheld as h, schoolroom  # noqa: E402
from rules import Rules  # noqa: E402
from studio import group, item  # noqa: E402

GRID = 1.2


def rock(kind):
    """A hand rock wearing the museum's own photograph of that stone."""
    def made():
        import atlas
        from props import finishes as F

        look, sheet, metres = {
            "hematite": ("ore_dark_picture", "tex_rock_face.jpg", 0.3),
            "limestone": ("strata", "tex_strata.jpg", 0.3),
        }[kind]
        h.hand_rock(kind, getattr(F, look), (*atlas.uv2(sheet), metres))
    return made


class Things(Rules):
    # Photographs on the museum's second picture sheet (second_copy/stage.py).
    kinds = {"Dark ore picture": 6.3, "Strata picture": 6.3}
    fill = (1, 1, 1, 2.5)
    occlusion = (0.11, 0, 0.35)
    finest = 0.000004
    merge_finishes = True
    atlas_width = 4

    def charted(self, name, mat):
        return False


RULES = Things()


def lying(build, r, back=0.0):
    """Something modelled standing or hanging, laid flat along Y."""
    def made():
        with group((0, back, r), rot=(pi / 2, 0, 0)):
            build()
    return made


BLOT = ("The sample", "must never", "go on the", "scales. H.H.")

ROOMS = {
    "archive": {
        "lens": h.magnifying_glass,
        "blotter": lambda: h.rocker_blotter(BLOT),
        "mirror": h.shaving_mirror,
        "bar": h.sample_bar,
        "pound1": lambda: h.brass_weight(1),
        "pound2": lambda: h.brass_weight(2),
        "pound4": lambda: h.brass_weight(4),
        "scale": h.scale_base,
        "scale-beam": h.scale_beam,
        "scale-pan": h.scale_pan,
        "mug": boiler_room.enamel_mug,
        "oiler": boiler_room.pump_oiler,
        "tin": h.tea_tin,
    },
    "lesson": {
        "magnet": h.horseshoe_magnet,
        "keeper": h.magnet_keeper,
        "twine": h.twine_ball,
        "line": h.magnet_line,
        "key": h.tagged_key,
        "cards": h.word_cards,
        "pail": h.dinner_pail,
        "pail-lid": h.dinner_pail_lid,
        "pail-lock": h.small_padlock,
        "eraser": h.chalk_eraser,
        "marbles": h.marble_bag,
        "apple": schoolroom.apple,
        "slate": lambda: schoolroom.school_slate(0.26, 0.19),
        "hammer": lying(boiler_room.claw_hammer, 0.0165, 0.16),
        "mug": boiler_room.enamel_mug,
    },
    "media": {
        "lantern": h.camp_lantern,
        "lantern-door": h.camp_lantern_door,
        "cell1": h.battery_d,
        "cell2": h.battery_d,
        "stapler": h.stapler,
        "tape": h.tape_dispenser,
        "mug": h.coffee_mug,
        "duck": h.rubber_duck,
        "sculpture": h.shadow_sculpture,
        "jar": schoolroom.pencil_jar,
    },
    "afterlight": {
        "grating": h.hand_grating,
        "lampA": lambda: h.gas_lamp("A"),
        "lampB": lambda: h.gas_lamp("B"),
        "lampC": lambda: h.gas_lamp("C"),
        "holder": h.lamp_holder,
        "board": h.test_board,
        "card": h.lamp_card,
        "mug": boiler_room.enamel_mug,
        "driver": lying(boiler_room.screwdriver, 0.0118, 0.1),
        "wrench": lying(boiler_room.adjustable_wrench, 0.008, 0.125),
        "oiler": boiler_room.pump_oiler,
    },
    "second_copy": {
        "hematite": rock("hematite"),
        "taconite": lambda: h.hand_rock("taconite"),
        "agate": lambda: h.hand_rock("agate"),
        "limestone": rock("limestone"),
        "magnet": h.bar_magnet,
        "tile": h.streak_plate,
        "lens": h.magnifying_glass,
        "tray": lambda: h.specimen_tray((("HEMATITE", "rust-red streak"), ("TACONITE", "pulls a magnet"), ("AGATE", "bands like rings"), ("LIMESTONE", "pale and dull"))),
        "table": h.touch_table,
    },
}


def build(portable=True):
    studio.portable = portable
    room = os.environ["THINGS"]
    names = ROOMS[room]
    if room == "second_copy":
        # The museum's own oak and brass, retinted in place.
        sys.path.append(str(HERE.parent / "second_copy"))
        import local  # noqa: F401
    studio.fine.update("thing-" + name for name in names)
    for k, (name, make) in enumerate(names.items()):
        with item("thing-" + name), group((k % 5 * GRID, k // 5 * GRID, 0)):
            make()
