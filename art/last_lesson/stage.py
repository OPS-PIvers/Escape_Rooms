"""The Last Lesson: Room 4 and the library nook in Pine Hollow.

    python art/last_lesson/paint.py
    /opt/escape-tools/bin/python art/kit/export.py --room art/last_lesson --quality 24 --lib /opt/escape-tools/nightlight.so --out assets/lesson/room.bin

paint.py draws materials.png (the room's art atlas) first. build() models
the whole set; RULES carries the export rules for its pieces.
"""

import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "kit"))
sys.path.insert(0, str(HERE.parent / "night_shift"))
sys.path.insert(0, str(HERE))

import studio  # noqa: E402
from props import art  # noqa: E402
from layout import UV  # noqa: E402
from rules import Rules  # noqa: E402

# This room's art atlas replaces the kit's for the printed material. The
# walnut quadrant is copied across, so timber() is unchanged.
studio.FOLDERS.insert(0, HERE)
art.register(studio.atlas, {"spines": UV["spines"]})
for node in studio.atlas.node_tree.nodes:
    if node.type == "TEX_IMAGE":
        node.image = studio.data.images.load(str(HERE / "materials.png"), check_existing=True)

desks = {f"desk-{i}" for i in range(16)} | {f"lid-{i}" for i in range(16)}
studio.fine.update(
    desks
    | {
        "teacher-desk",
        "teacher-drawer",
        "roll-book",
        "bell",
        "apple",
        "papers",
        "pencils",
        "lamp",
        "globe",
        "globe-top",
        "piano",
        "cart",
        "bookcase",
        "clock",
        "coat",
        "catalogue",
        "trunk",
        "trunk-lid",
        "floorboard",
        "ladder",
        "map",
        "chalk",
        "trapdoor",
        "padlock",
        "hatch",
        "attic-ladder",
        "bricks-loose",
        "boiler",
        "records",
        "gramophone",
        "bench-olsen",
        "scale",
        "tackle",
        "initials",
        "star",
        "dress-form",
    }
)
studio.fine_prefixes = ("drawer-", "radiator-")


class Lesson(Rules):
    # The teacher's banker's lamp glows with the lamp uniform.
    emissive = {"Emerald opaline": 5, "Lamp bulb": 6}
    switched = {"lamp"}
    zoned = {"building", "nook", "cellar", "attic"}

    def casts_shadow(self, name):
        # Lids, the map sheet and the swinging pieces move during play. The
        # pendants' opal globes enclose their bulbs, so they must not shade
        # their own light (it broke the ceiling into faceted shadows).
        return not (name.startswith("lid-") or name in {"pendant", "map", "globe-top", "trunk-lid", "teacher-drawer", "trapdoor", "padlock", "hatch", "attic-ladder", "bricks-loose"})

    def density(self, name):
        # The dim attic is seen by moonlight and torch: a coarser chart there
        # keeps the offline file under its size limit.
        if name == "attic":
            return 34
        return 52 if name in {"building", "nook", "cellar"} else 56


RULES = Lesson()


# The lesson is a split-level set. The stage is a step, the reading loft
# and its low deck are structural, and the attic and cellar sit beyond real
# openings. Test all meshes against each other in world space before making
# a separate plan of each occupied floor.
LAYOUT = dict(
    structure={
        "building", "nook", "loft", "deck", "platform", "cellar", "attic",
        "chimney", "chimney-cellar", "chimney-attic",
    },
    ceiling=3.6,
    bounds=(-7.5, -3.95, 4.3, 3.9),
    surfaces={"platform": 0.203, "trapdoor": 0.22},
    stowed={"attic-ladder"},  # slides down only after the hatch swings up
    audiences=[("chalkboard", -2.6, -2.85, 2.6, 0.68)],
    walk=[
        ("porch", 2.9, -3.0), ("east aisle", 3.01, -0.45),
        ("register", 1.25, 1.50), ("centre", 0.0, -0.15),
        ("front", -1.2, 1.45), ("library", -4.03, 1.50),
        ("west aisle", -3.0, 0.0), ("piano", -3.0, -1.54),
    ],
    levels={
        "cellar": dict(
            floor=-2.6, ceiling=-0.3, bounds=(-4.3, 0.3, 0.9, 3.9),
            pieces={"ashcan", "cellar-door", "cellar-ladder", "bench-olsen", "olsen-chair",
                    "scale", "cellar-calendar", "boiler", "bulb", "chute", "coal",
                    "gramophone", "pipes", "records"},
            walk=[("ladder", -2.18, 2.64), ("boiler", -2.11, 1.94),
                  ("yard", -1.22, 1.13), ("records", -0.43, 1.81)],
        ),
        "loft": dict(floor=1.72, ceiling=3.6, pieces={"trunk", "trunk-lid", "loft-clutter"}),
        "attic": dict(
            floor=3.86, ceiling=5.86,
            pieces={"attic-desks", "attic-trunk", "dress-form", "initials", "star",
                    "tackle", "slates", "vent-east", "vent-west", "bricks-loose"},
        ),
    },
    # The shaft goes through the dais. The steam runs and the ceiling light
    # are mounted in the joist bays. The retracting ladder hooks to the lintel.
    spans={
        "cellar-ladder": (-2.6, 0.2), "pipes": (-2.6, -0.06), "bulb": (-2.6, -0.06),
        "attic-ladder": (0, 3.86), "hatch": (0, 3.86),
    },
    # Articulated parts that meet by design. The classroom game deploys
    # the ladder and hatch sequentially and replaces the coat and trunk
    # with their moving counterparts after the bake.
    ignore=[
        "attic-ladder+hatch", "padlock+trapdoor", "coat+coathooks", "trunk+trunk-lid",
        "boiler+pipes", "chimney-cellar+pipes",
    ],
)


def build(portable=True):
    studio.portable = portable
    import classroom
    import nook
    import cellar
    import attic

    classroom.build()
    nook.build()
    cellar.build()
    attic.build()
