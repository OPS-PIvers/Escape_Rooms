"""The Last Lesson: Pine Hollow School's classroom and library nook.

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
from rules import Rules  # noqa: E402

# This room's art atlas replaces the kit's for the printed material. The
# walnut quadrant is copied across, so timber() is unchanged.
studio.FOLDERS.insert(0, HERE)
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
        return 52 if name in {"building", "nook", "cellar", "attic"} else 56


RULES = Lesson()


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
