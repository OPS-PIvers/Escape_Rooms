"""The media center: a high school library's main floor, its study rooms
and its compact shelving.

    python3 art/media_center/paint.py
    /opt/escape-tools/bin/python art/kit/export.py --room art/media_center --quality 48 --lib /opt/escape-tools/nightlight.so --out assets/media/room.bin

paint.py draws materials.png (the room's art atlas) first. build() models
the whole set; RULES carries the export rules for its pieces.
"""

import re
import sys
from math import cos, sin
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "kit"))
sys.path.insert(0, str(HERE))

import studio  # noqa: E402
from props import books  # noqa: E402
from rules import Rules  # noqa: E402

# This room's art atlas replaces the kit's for the printed material. The
# walnut quadrant is copied across, so timber() is unchanged.
studio.FOLDERS.insert(0, HERE)
for node in studio.atlas.node_tree.nodes:
    if node.type == "TEX_IMAGE":
        node.image = studio.data.images.load(str(HERE / "materials.png"), check_existing=True)

MOVING = {"door-a", "door-office", "door-b", "door-l", "door-r", "staff-door", "cart-door-l", "cart-door-r", "cart-lock", "drawer", "tray"} | {f"range-{i}" for i in range(6)}
# The office pedestals' drawers and the hutch's flipper doors.
OFFICE_DRAWERS = {f"office-drawer-{k}" for k in range(6)}
MOVING |= {"lab-door", "lab-shelf", "spool-0", "spool-1"}
FLAT_FILES = {f"lab-file-{i}" for i in range(1, 8)}
MOVING |= FLAT_FILES | {"lab-arm"}
MOVING |= {"tin-lid","stack-card"} | {f"wheel-{i}" for i in range(5)}
MOVING |= {f"history-{i}" for i in range(16)}
MOVING |= {f"books-{i}-{side}" for i in range(6) for side in ("north","south")}
MOVING |= {"game-key","game-lid","game-pad"}
# What the hidden jigsaw pieces are behind, in and under (lived_in.py).
SEARCHED = {"wordsmith", "wordsmith-lid", "jigsaw-lid", "jigsaw-liner", "novel-lighthouse", "yearbook-2002", "yearbook-2006"}
MOVING |= SEARCHED
MOVING |= {f"cart-device-{k}" for k in range(1,31)}
MOVING |= OFFICE_DRAWERS | {"office-hutch-0", "office-hutch-1"}
# What stands on the floor and presses a dark line into it (art/kit/grounds.py).
STANDS = re.compile(
    r"^(stool|chair|table|lounge|sofa|booth-\d|puzzle-table|hightop|copier|reams|holds-truck|returns"
    r"|shelf|games|game-chest|bin$|book-bin|conf-b$|chromebooks|dressing|office-guest|office-chair"
    r"|office-bin|lab-bin|desk$|cafe-counter)"
)
studio.fine.update(
    MOVING
    | {
        "desk", "server", "game-chest", "game-pieces", "sofa",
        "computer",
        "phone",
        "copier",
        "chromebooks",
        "returns",
        "puzzle-table",
        "games",
        "display",
        "clipboard",
        "posters",
        "keypad",
        "clock",
        "study-a",
        "study-b",
        "flag",
        "lectern",
        "hightop",
        "office-doors",
        "lab-flat-file", "lab-trimmer", "lab-proof", "lab-track",
        "booth-deck", "booth-desk", "booth-mic", "holds-truck",
        "emergency", "outlets", "dressing",
    }
)
# A quarter fewer points for a Chromebook to draw, and none of it shows.
studio.soft_edges = 0.0031
books.page_tops_only = True
studio.fine_prefixes = ("table-", "chair-", "stool-", "poster-", "shelf-", "office-", "dressing-")


# Small lettering's inks, and what the kit's finishes print as.
INKS = ("black", "navy", "white", "cream", "blue", "red", "gold")
INK = {"Black plastic": "black", "Keycap": "black", "Navy polypropylene": "navy", "Navy eggshell plaster": "navy", "Page edges": "cream",
       "Blue pen": "blue", "Sign red": "red", "Gold leaf": "gold"}


class Media(Rules):
    # A squarer layout keeps both dimensions under the WebGL 4096 limit
    # without lowering the sampling density on furniture.
    atlas_width = 4092
    # Small lettering is .2: it pales into its card once its strokes are
    # thinner than a pixel (small_print below, daylight.js).
    kinds = {"Art": 2, "Spine print": 2, "Framed print": 2, **{f"Small print, {k}": .2 for k in INKS}}
    # Milk glass and the mains lamp are the print lab's bench light and the
    # sound booth's deck: both rooms are on the generator circuit (storm.py).
    emissive = {"LED lens": 6, "Exit green": 4, "Screen glow": 4, "Office LED lens": 6, "Milk glass": 4,
                "Standby lens": 6.4, "Ready lamp": 4,
                "Phone screen": 6, "Mains lamp": 4, "Mic light": 6, "Power white": 6}
    # The power fails during the game: everything on the lighting circuit is
    # baked apart from the daylight, the exit signs and the batteries
    # (storm.py). view.js brings it up and down, and the walk-in office also
    # has a switch by its door.
    switched = {"lights", "office-light"}
    zoned = {"building", "floor", "lights", "furniture"}
    welded = frozenset({"building"})
    moved_charts = frozenset({"cart-door-l", "cart-door-r", "lab-door", "door-office", "door-a"})
    # Light bounces for real between the walls, the tables and the carpet.
    bounced = True
    print_image = Path(__file__).with_name("materials.png")
    haze = 0.0015
    merge_finishes = True
    finest = 0.00005
    settle_tint = True
    stitch = 0.4
    # A stool's leg is a tube with points at its two ends only, the lower one
    # inside its rubber foot: light every such point from open air.
    unbury = "every edge"
    contact = 0.5

    def casts_shadow(self, name):
        # Doors and the shelving ranges move during play.
        return name not in MOVING and name not in ("lights", "office-light", "office-notes", "office-papers", "emergency", "flag")

    def probes(self, name, points):
        # Lids are lit on the outside where they lie and on the inside as
        # they are held up to be looked into.
        if name in ("jigsaw-lid", "jigsaw-liner"):
            under = points[:, 5] < .5 if name == "jigsaw-lid" else points[:, 5] < 2
            points[under, 2] += .30
            points[under, 4:6] *= -1
        if name == "wordsmith-lid":
            under = points[:, 5] < -.4
            points[under, 2] += .24
            points[under, 0] += .16
            points[under, 5] *= -1
        if name in ("novel-lighthouse", "yearbook-2002", "yearbook-2006"):
            # Lit in front of the shelf, where they are pulled out to.
            if name == "novel-lighthouse":
                points[:, 0] -= .24
            else:
                points[:, 0] += .16
                points[:, 1] += .21
        # Light each office drawer where it slides out to, not shut in
        # its pedestal. The office was modelled a quarter turn round
        # (shared.py): the peninsula's drawers (0-2) open west in the
        # turned frame, which is world -x; the leg's open toward +x.
        if name == "building":
            # The bevels up the pillars' corners are lit at their two ends
            # only, hard against the floor and ceiling: a black line from
            # one to the other. Light them from further along.
            corner = (abs(points[:, 3:5]).min(axis=1) > .3) & (abs(points[:, 5]) < .1)
            points[corner, 2] = points[corner, 2].clip(1.4, 2.5)
        if name in ("lab-door", "door-office", "door-a"):
            # A leaf's edges are baked a hair from the jamb, but only seen
            # when it stands open: light them out in front of the wall.
            edge = abs(points[:, 4]) > .6
            points[edge, 0] += .4
        if name in ("cart-door-l", "cart-door-r"):
            # Modelled standing open, but first seen shut: the outside gets
            # the light of a closed pair, the inside that of the open cart.
            # The hinges are view.js's cartL and cartR, in the plan frame.
            u, v, turn = (4.334, 5.955, 1.9) if name == "cart-door-l" else (4.334, 5.005, -1.9)
            co, si = cos(turn), sin(turn)
            nx = co * points[:, 3] - si * points[:, 4]
            out = nx < .5
            dx, dy = points[:, 0] - u, points[:, 1] - v
            shut = points.copy()
            shut[:, 0], shut[:, 1] = u + co * dx - si * dy, v + si * dx + co * dy
            shut[:, 3], shut[:, 4] = nx, si * points[:, 3] + co * points[:, 4]
            points[out] = shut[out]
        if name in FLAT_FILES:
            points[:, 1] -= .315
        if name in ("drawer", "tin-lid"):
            # Circulation faces north in the plan. The opened tray clears
            # the worktop, including the lid's hinge at the back of the tin.
            points[:, 1] += .40
        if name in ("tin-lid", "game-lid"):
            # Only the outside is seen when latched. Bake the reverse of
            # each lid at its actual open angle, position AND normal. The
            # tin's pivot rides with the drawer. Coordinates are Blender's.
            y, z, tilt = ((4.428, .55, 1.91) if name == "tin-lid"
                          else (-3.619, .416, -1.69))
            back = points[:, 5] < -.18
            # Also move the lower edges of hinges and the inside catch.
            back |= points[:, 2] < z - .001
            co, si = cos(tilt), sin(tilt)
            for a, b, u, v in ((1, 2, y, z), (4, 5, 0, 0)):
                dy = points[back, a] - u
                dz = points[back, b] - v
                points[back, a] = u + co * dy - si * dz
                points[back, b] = v + si * dy + co * dz
            # A hinge sits right on the lip. Sampling that contact for an
            # entire 62 cm panel paints a broad black band up its reverse.
            points[back,2] = points[back,2].clip(min=z + (.085 if name == "game-lid" else .014))
        if name.startswith("cart-device-"):
            # The narrow front edges face the aisle when the doors open.
            # Sample just outside the shadow of the divider comb.
            points[:,0] -= .125
        if name in OFFICE_DRAWERS:
            from office import PULL

            points[:, 0] += -PULL if int(name[-1]) < 3 else PULL
        return points

    def charted(self, name, mat):
        # A static light chart under the steel lid bakes every page black.
        # Use the open drawer's displaced vertex probes for its contents.
        if name in FLAT_FILES or name in ("drawer","tin-lid","game-lid") or name.startswith("cart-device-"):
            return False
        # Books are small and many: vertex light only, like Night Shift's.
        return not mat.name.startswith(("Book jacket", "Page edges", "Spine print", "Sticky", "Jigsaw seam"))

    def softness(self, name, mat):
        # Dozens of panels cast each stool on the white table ends.
        if name in ("hightop", "puzzle-table"):
            return 0.11
        # Daylight grazing a plain wall past the mullions comes through in
        # fine upright streaks.
        if name == "building":
            # A window's post takes one dark blot where its shade's case ends.
            if mat.name.startswith("Storefront grey"):
                return 0.14
            # The ceiling panels rake down a pillar in three narrow stripes.
            return 0.25 if mat.name.startswith("Eggshell wall plaster, pillar") else 0.05
        # The panels and legs under the desk get a few stray bounces each.
        if name == "office-desk":
            return 0.16 if mat.name.startswith("Fog laminate, under") else 0.045
        # The desk's front takes a blotch from every panel over the floor.
        return 0.07 if name == "desk" else 0.0

    def stands_free(self, name, mat):
        # Ceiling panels reach in under the desk in patches. The circulation
        # desk's front is slabs with a gap between them. A window's post is
        # two light samples wide, all rim: held there, its light stayed as
        # smoky as it was baked.
        return name == "desk" or name == "building" and mat.name.startswith("Storefront grey") or mat.name.startswith("Fog laminate, under")

    def softness_top(self, name):
        # A laptop's straight edge comes out in steps.
        return 0.007 if name == "study-a" else 0.0

    def softness_points(self, name):
        # The down jacket on the office door: light in patches on its quilting.
        if name == "door-office":
            return 0.022
        return 0.03 if name.startswith(("lounge-", "sofa", "booth-")) and not name.startswith(("lounge-table", "booth-d", "booth-m")) else 0.0

    def longest_edge(self, obj, name, mat):
        # The lounge's seats, which you walk between. Every point is one more
        # for a Chromebook to draw, so nothing else.
        if name.startswith("lounge-table") or not mat.name.split(".")[0].endswith((" felt", " vinyl", " fabric")):
            return 0.0
        return 0.12 if name.startswith("lounge-") and not name.startswith("lounge-tall") else 0.16 if name.startswith(("lounge-", "sofa", "booth-")) else 0.0

    def softness_below(self, name, mat):
        # The windows' light comes up to the ceiling past the shades' cases
        # in long smoky bands.
        # Under the top of the office's wall cabinet the light comes in blobs.
        return 0.12 if name == "building" or mat.name.startswith("Hutch grey") else 0.0

    def thin(self, obj, name, mat):
        # The counter stools' rods: each is a third of a light sample wide,
        # and six stools of them smudge the floor. A print taped flat to a
        # wall would leave a dark smear beside it.
        if name == "dressing":
            return obj.startswith("Print")
        # The cart's clipboard is 4 mm thick and the red outlets hardly more:
        # the black light samples under them leak out past their edges as
        # smudges. grounds.py draws the clipboard's shadow.
        if name in ("clipboard", "outlets"):
            return True
        return name.startswith("stool-1") and len(name) == 8 and not obj.startswith("Stool shell")

    def table_top(self, obj, name, mat):
        return "table top" in obj.lower()

    def density_on(self, name, mat):
        return 62 if mat.name.startswith("Eggshell wall plaster, near") else self.density(name)

    def density(self, name):
        # The room is big now (the teacher's plan at full scale): the shell
        # and the many repeated seats get fewer texels than the props you
        # handle up close.
        if name == "booth-desk":
            # Speakers stand on it at an angle, and you lean over it.
            return 230
        if name == "study-a":
            # A small round table under a crowd of small things.
            return 190
        if name.startswith(("lounge-table", "study-", "conf-b")):
            return 84
        if name.startswith(("lab-", "booth-deck")):
            return 100
        if name in ("building", "cafe-wall"):
            return 31
        if name in ("hightop", "puzzle-table"):
            return 84
        if name == "floor":
            return 45
        if name == "corridor":
            return 24
        if name.startswith("table-"):
            return 64
        if name.startswith(("chair-", "stool-", "lounge-", "booth-", "cafe-")):
            return 46
        # The office desk is seen up close with small things on it: finer
        # texels keep their contact shadows clean instead of jagged.
        if name in ("office-desk", "copier"):
            return 160
        return 58


RULES = Media()

# art/kit/layout_check.py: the plan frame, metres. Walk points are places a
# player must be able to reach along a 0.9 m wide path.
LAYOUT = dict(
    structure={"building", "floor"},
    skip={"lights", "office-light"},
    ceiling=2.9,
    bounds=(-9.6, -16.8, 14.9, 9.7),
    audiences=[("display", 5.3, 1.4, 14.2, 8.6)],
    walk=[
        ("print lab", -7.42, -3.58),
        ("recording booth", -7.12, -7.06),
        ("main doors", -8.2, -13.4),
        ("half caf", -4.6, -12.6),
        ("lunch shelves", -1.0, -9.8),
        ("high-tops", -0.5, -4.0),
        ("office fronts", -4.7, 0.5),
        ("desk front", 0.6, 2.4),
        ("copier", 2.4, -0.6),
        ("reading north", 2.45, -1.46),
        ("reading west", .24, -4.4),
        ("reading middle", 1.6, -5.0),
        ("reading south", 3.45, -8.3),
        ("reading east", 5.72, -5.1),
        ("booths", 6.7, -2.6),
        ("lounge", 10.2, -3.2),
        ("south rooms", 8.2, -9.6),
        ("classroom aisle", 8.05, 4.0),
        ("classroom front", 6.2, 8.2),
    ],
)


def small_print(largest=.031):
    """Lettering under 3 cm: turn each word into a mesh in one of a few inks,
    and note on it (as a texture coordinate, which plain finishes don't use)
    the colour of the card behind it and the height of its letters."""
    import bpy
    import numpy as np
    from mathutils import Vector

    words = [o for o in bpy.data.objects if o.type == "FONT" and not o.hide_render and not o.data.extrude
             and o.data.size * o.matrix_world.to_scale()[0] < largest]
    deps = bpy.context.evaluated_depsgraph_get()
    inks, made = {}, []
    # Where each solid thing is, so a word's card is sought only among the
    # few things beside it and not through the whole room.
    solid = [o for o in bpy.data.objects if o.type == "MESH" and not o.hide_render and len(o.data.polygons)]
    boxes = np.array([[(*c, 1) for c in o.bound_box] for o in solid], "f4") @ np.array([o.matrix_world for o in solid], "f4").transpose(0, 2, 1)
    least, most = boxes[..., :3].min(axis=1) - .001, boxes[..., :3].max(axis=1) + .001
    for o in words:
        mat = o.active_material
        ink = INK.get(mat.name.split(".")[0], "white")
        if ink not in inks:
            inks[ink] = studio.material(f"Small print, {ink}", "ffffff", mat["surface"][0])
            inks[ink].diffuse_color = mat.diffuse_color
        away = (o.matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized()
        shape = bpy.data.meshes.new_from_object(o.evaluated_get(deps))
        corners = np.array([v.co for v in shape.vertices])
        middle = o.matrix_world @ Vector((corners.min(axis=0) + corners.max(axis=0)) / 2)
        # What they are printed on: the nearest face within 2 cm behind them.
        start, end = middle + away * .002, middle - away * .018
        lo, hi = np.minimum(start, end), np.maximum(start, end)
        near, card = 1.0, None
        for k in np.flatnonzero((least <= hi).all(axis=1) & (most >= lo).all(axis=1)):
            under, back = solid[k], solid[k].matrix_world.inverted()
            hit, at, _, _ = under.ray_cast(back @ start, (back.to_3x3() @ -away).normalized(), depsgraph=deps)
            far = ((under.matrix_world @ at) - start).length if hit else 1.0
            if far < min(near, .02):
                near, card = far, under.active_material
        dark = sum(mat.diffuse_color[:3]) < .9
        tint = [.62, .60, .55] if dark else [.03, .03, .035]
        if card and card.name not in Media.kinds and "wood" not in card:
            tint = card.diffuse_color[:3]
        r, g, b = (int(round(15 * min(1, max(0, c)) ** .5)) for c in tint)
        made.append((o, shape, inks[ink], ((r * 256 + g * 16 + b + .5) / 4096, o.data.size * o.matrix_world.to_scale()[0] / .05)))
    for o, shape, ink, note in made:
        # Worn in place: appending a finish makes Blender look through every
        # object in the file (studio.made_of).
        shape.materials[0] = ink
        layer = shape.uv_layers.active or shape.uv_layers.new(name="UVMap")
        layer.data.foreach_set("uv", np.tile(np.array(note, "f4"), len(shape.loops)))
        word = bpy.data.objects.new(o.name, shape)
        bpy.data.collections[o["piece"]].objects.link(word)
        word["piece"] = o["piece"]
        word.matrix_world = o.matrix_world
    bpy.data.batch_remove([o for o, *_ in made])


def build(portable=True):
    studio.portable = portable
    import shell
    import furniture
    import circulation

    from math import pi

    # The plan frame: walls, floors, ceiling, the classroom and the open
    # floor. Then the offices, the desk and the shelving, modelled in the
    # turned frame, a quarter turn into place (see shared.py).
    shell.build()
    c = furniture.plan_build()
    import storm

    storm.plan()
    from shared import EAST

    with studio.group(rot=(0, 0, pi / 2)):
        # The office column, moved EAST in the plan: turned -y.
        with studio.group((0, -EAST, 0)):
            shell.front()
            import lab
            lab.build()
            furniture.turned_build(c)
        shell.column()
        circulation.build()
        storm.turned()
    small_print()
