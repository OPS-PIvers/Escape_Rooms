"""The Last Lesson: Room 4 and the library nook in Pine Hollow.

    python art/last_lesson/paint.py
    /opt/escape-tools/bin/python art/kit/export.py --room art/last_lesson --quality 24 --lib /opt/escape-tools/nightlight.so --out assets/lesson/room.bin

paint.py draws materials.png (the room's art atlas) first. build() models
the whole set; RULES carries the export rules for its pieces.
"""

import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "kit"))
sys.path.insert(0, str(HERE.parent / "night_shift"))
sys.path.insert(0, str(HERE))

import studio  # noqa: E402
from props import art, books  # noqa: E402
from layout import UV  # noqa: E402
from rules import Rules  # noqa: E402

# This room's art atlas replaces the kit's for the printed material. The
# walnut quadrant is copied across, so timber() is unchanged.
studio.FOLDERS.insert(0, HERE)
art.register(studio.atlas, {"spines": UV["spines"]})
books.SPINE_ROWS = 3  # paint.py sets three rows of titles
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
        "bricks-loose-2",
        "bricks-loose-3",
        "boiler",
        "boiler-chain",
        "records",
        "gramophone",
        "scale",
        "tackle",
        "initials",
        "star",
        "dress-form",
        "dress-seams",
        "scarf",
    }
)
studio.fine_prefixes = ("drawer-", "radiator-")


class Lesson(Rules):
    # The teacher's banker's lamp glows with the lamp uniform.
    emissive = {"Emerald opaline": 5, "Lamp bulb": 6, "Cellar bulb": 6}
    # So does the bulb over the caretaker's bench, on its own pull chain: the
    # game reads the switched light below the floor as the bulb's.
    switched = {"lamp", "bulb"}
    zoned = {"building", "nook", "cellar", "attic", "attic-rafters"}
    # Light bounces for real between the floor, the walls and the furniture,
    # so nothing in the game has to paint it in afterwards.
    bounced = True
    print_image = HERE / "materials.png"
    haze = 0.0015
    contact = 0.5
    unbury = True

    def casts_shadow(self, name):
        # Lids, the map sheet and the swinging pieces (the bookcase too, or it
        # leaves a dark patch where it stood) move during play. The
        # pendants' opal globes enclose their bulbs, so they must not shade
        # their own light (it broke the ceiling into faceted shadows).
        return not (name.startswith("lid-") or name in {"pendant", "map", "globe-top", "trunk-lid", "teacher-drawer", "bookcase", "trapdoor", "padlock", "hatch", "attic-ladder", "bricks-loose", "bricks-loose-2", "bricks-loose-3", "bulb", "loft-lantern", "dress-seams", "boiler-chain"})

    def density(self, name):
        # The dim attic is seen by moonlight and torch: a coarser chart there
        # keeps the offline file under its size limit.
        if name == "attic":
            return 34
        if name == "attic-rafters":
            return 100
        if name == "cellar-door":
            return 110
        # Tools hang a finger's breadth off their board, over crisp shadows.
        if name == "bench-olsen":
            return 104
        return 52 if name in {"building", "nook", "cellar"} else 56

    def smallest_chart(self, name):
        # The half bricks where the chimney meets the wall.
        return 0.011 if name.startswith("chimney") else 0.018

    # Walls are split into zones for the camera; their corners share a grid.
    welded = frozenset({"building", "nook"})

    def softness(self, name, mat):
        # The moon comes in at the far vent, eight metres off. All the desks
        # and the dress form leave on a gable by then is a dim smudge that
        # reads as a fault: each upright board evens its own out.
        if name == "attic" and mat.name.startswith("Roof sheathing"):
            return 0.5
        # A railing's or a brace's long shadow over a wall steps from texel
        # to texel unless its edge is spread over one and a half of them.
        return {"nook": 0.028, "building": 0.02}.get(name, 0.0) if "plaster" in mat.name else {"cellar-door": 0.014, "bench-olsen": 0.007, "loft": 0.08, "platform": 0.03, "attic": 0.045}.get(name, 0.0)

    def touch_up(self, name, verts, light, materials):
        # The loft lantern's frame stands a hand's breadth from its bulb and
        # bakes far past white. The eye would stop down for it.
        if name == "loft-lantern":
            light[:] = (light * 0.55).astype(light.dtype)

    def touch_up_charts(self, at, light):
        # What is left of those far smudges on the attic's end walls. Each wall
        # follows the slow fall of its own light, fitted over the whole of it,
        # and keeps the dark it has under the roof and along the floor.
        from attic import FLOOR, GABLE, roof_z

        for end in (-1, 1):
            wall = np.flatnonzero((at[:, 3] * end < -0.95) & (np.abs(at[:, 0] - end * GABLE) < 0.09) & (at[:, 2] > FLOOR - 0.05))
            y, z = at[wall, 1], at[wall, 2] - FLOOR
            terms = np.stack([np.ones_like(y), y, z, y * y, y * z, z * z], axis=1)
            seen = light[wall].astype("f4")
            open_wall = np.ones(len(wall), bool)
            for _ in range(6):
                k = np.linalg.lstsq(terms[open_wall], seen[open_wall], rcond=None)[0]
                trend = terms @ k
                open_wall = seen[:, :3].mean(axis=1) > trend[:, :3].mean(axis=1) * 0.94
            roof = np.array([roof_z(v) for v in y]) - FLOOR - z
            free = np.clip((np.minimum(roof, z + 0.1) - 0.12) / 0.4, 0, 1)[:, None]
            light[wall] = np.rint(np.maximum(seen, seen + (trend * 0.97 - seen) * free)).clip(0, 255)


RULES = Lesson()


# The lesson is a split-level set: the classroom (with the stage as a
# step), the reading loft over the nook, the boiler room under the stage
# and the attic over the classroom. Every level gets its own walkway plan,
# each piece is checked against the floor and ceiling of the level it
# stands on, and the ladders are checked as links: they reach both floors,
# their openings are clear, and both ends are on a walkway. Numbers mirror
# classroom.py, nook.py, attic.py and assets/js/lesson/walk.js.
TRAP = (-2.55, 2.72, -1.8417, 3.43)
HATCH = (2.6, -1.35, 3.45, -0.45)
LAYOUT = dict(
    structure={
        "building", "nook", "loft", "deck", "platform", "cellar", "attic", "attic-rafters",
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
            walk=[("boiler", -2.11, 1.94), ("yard", -1.22, 1.13), ("records", -0.43, 1.81)],
        ),
        # 1.88 m under the nook ceiling: upright for a student, a stoop
        # for a tall adult (walk.js lets the player stand at 1.58 m).
        "loft": dict(
            floor=1.72, ceiling=3.6, bounds=(-7.2, 2.0, -4.23, 3.6), posture="stoop",
            walk=[("trunk", -6.4, 2.55)],
        ),
        # Under the rafters: 2 m at the ridge, 0.25 m at the eaves. The
        # boards run down the middle; elsewhere it is bare joists.
        "attic": dict(
            floor=3.86, ceiling=5.86, bounds=(-4.3, -3.9, 4.3, 3.9), posture="crouch",
            walk=[("west gable", -3.4, 0.0), ("ridge", 0.0, 0.0), ("chimney", -3.71, 2.3, "crawl")],
        ),
    },
    links={
        # Fixed rungs down the trapdoor shaft from the stage.
        "cellar ladder": dict(
            piece="cellar-ladder", lower="cellar", upper="main", top=0.2, opening=TRAP,
            foot=(-2.18, 2.64), head=(-2.2, 2.4), moving={"trapdoor", "padlock", "cart"},
        ),
        # The library ladder up to the gap in the loft railing.
        "loft ladder": dict(
            piece="ladder", lower="main", upper="loft", kind="edge",
            opening=(-6.315, 1.95, -5.635, 2.1), foot=(-5.975, 1.2), head=(-5.975, 2.45),
        ),
        # The folding ladder under the attic hatch.
        "attic ladder": dict(
            piece="attic-ladder", lower="main", upper="attic", opening=HATCH,
            foot=(3.025, -2.3), head=(3.025, -0.1), moving={"hatch"},
        ),
    },
    # The steam runs and the ceiling light are mounted in the joist bays;
    # the hatch leaf hangs from its hinge into the classroom.
    spans={"pipes": (-2.6, -0.06), "bulb": (-2.6, -0.06), "hatch": (0, 3.86), "loft-lantern": (1.72, 3.6)},
    # Articulated parts that meet by design. The classroom game deploys
    # the ladder and hatch sequentially and replaces the coat and trunk
    # with their moving counterparts after the bake.
    ignore=[
        "attic-ladder+hatch", "padlock+trapdoor", "coat+coathooks", "coathooks+scarf", "dress-form+dress-seams", "trunk+trunk-lid",
        "boiler+pipes", "boiler+boiler-chain", "chimney-cellar+pipes",
    ],
)


def build(portable=True):
    studio.portable = portable
    studio.grain_span = 1.4
    import classroom
    import nook
    import cellar
    import attic

    classroom.build()
    nook.build()
    cellar.build()
    attic.build()
