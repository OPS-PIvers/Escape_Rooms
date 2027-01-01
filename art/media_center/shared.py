"""Sizes, materials and the tiling helper shared by the media center's parts.

Metres, Z up. The room follows the teacher's floor plan, north +Y:
offices in a column along the west side, the compact shelving against
the north wall, the circulation desk just south of it, a half wall from
the north wall down to the desk's east end and the classroom east of
that, facing a screen on the north wall. The pillar and the copier stand
side by side south of the desk; three high-top tables run down the
south-west.

Two frames. The PLAN frame (PLAN_* below) is the real one. The study
rooms, the desk and the shelving were first modelled in an older frame
turned a quarter turn from it: stage.py builds them inside
group(rot=(0, 0, pi/2)), so an old point (x, y) lands at (-y, x) in
the plan. Constants without a PLAN_ prefix (Y1, STUDY_Y, ROOM_*, DESK_*,
RANGE_*, COLUMN, CART, COPIER) are in that turned frame.
assets/js/media/walk.js mirrors both (W.plan / W.turned): change both
together.

Material names choose the game shader's close-up detail family
(see art/CATALOG.md): "plaster" gets masonry grit, "felt" gets pile."""

from math import pi
from random import Random

import studio
from layout import GAMES, UV, paper_uv
from studio import material, mesh

# --- The plan frame -------------------------------------------------------
# The offices, study rooms and their front wall are modelled with their
# fronts at turned y = Y1 and built EAST (plan metres) closer to the
# desk, as the teacher's photo out of his office door shows (stage.py).
EAST = 0.34
PLAN_X0, PLAN_X1 = -6.0 + EAST, 14.29  # office fronts .. east wall
PLAN_Y0, PLAN_Y1 = -11.15, 9.0  # the south rooms' front wall .. north wall
# The teacher's detailed plan (/mnt/project-files/media-center/
# floor-plan-detailed.png) at 41 px per metre: x = (px - 434) / 41 - 5.66,
# y = 9 - (py - 192) / 41. Its 72-inch training tables set the scale.
# South of PLAN_Y0: Conference Room B and two offices along the south wall
# (SOUTH_ROOMS), and the Half Caf to the south-west (HALF_CAF), open to the
# main floor east of the office column.
SOUTH_Y = -14.3  # the south rooms' back wall
SOUTH_ROOMS = ((1.61, 7.75), (7.75, 11.95))  # Conference Room B, an office
SE_OFFICE = (11.95, -9.71)  # the corner office: its west wall x, north wall y
HALF_CAF = (-6.0 + EAST - 3.3, 1.61, -16.15, PLAN_Y0)  # x0, x1, y0, y1
HALF_X = 4.97  # west face of the half wall
HALF_T = 0.15
HALF_Y0 = 3.41  # its south end, at the desk front
# Classroom: five rows of three 1.8 m tables, long side east-west, two
# chairs on each table's south side facing the screen on the north wall.
CLASS_COLS = (6.6, 9.5, 12.4)  # 1.1 m aisles between the columns
CLASS_ROWS = (7.15, 5.9, 4.65, 3.4, 2.15)  # a metre clear in front of the screen
SCREEN_X = 8.18
NORTH_WIN = (9.6, 13.2)  # classroom windows in the north wall, x span
# High-tops, long axis north-south, three stools a side.
HIGHTOPS = ((-2.14, -0.1), (-2.14, -4.15), (-2.14, -8.12))
# The rest of the pillar grid (plan), from the teacher's detailed plan; the
# first pillar, by the copier, is COLUMN in the turned frame (plan 1.07, 0.78).
PILLARS = ((7.51, 0.78), (13.73, 0.78), (1.07, -7.68), (7.51, -7.68), (13.73, -7.68))
# --- The turned frame (see above) ------------------------------------------
X0, X1 = -9.0, 9.0
Y0, Y1 = -6.0, 6.0
HEIGHT = 2.9
WALL = 0.2  # exterior wall thickness, built outward from the room face
PART = 0.12  # stud partitions around the study rooms
STUDY_Y = 9.3  # back wall of the study rooms and offices
STUDY_CY = 7.6  # middle of the study rooms' tables, where the game's props expect them
# The staff office you can walk into, as modelled in office.py. It is
# built MY_MOVE along turned x (south in the plan), so its door opens a
# little south of the circulation desk's front, like the real one.
MY_OFFICE = (3.3, 7.6)
MY_DOOR = (MY_OFFICE[0] + 0.15, MY_OFFICE[0] + 1.05)
MY_MOVE = -1.98
# Down the west side, north to south: an office, the walk-in office,
# Conference Room C (the game's Study Room B), two offices, Conference
# Room A (Study Room A).
ROOM_A = (-11.1, -8.77)
ROOM_B = (-1.82, 1.2)
DOOR_A = (-9.85, -8.95)
DOOR_B = (0.2, 1.1)
# The other offices along the same wall (turned x spans) and their doors.
# The second is the walk-in office, where it is built.
OFFICES = ((MY_OFFICE[1] + MY_MOVE + PART, 9.0), (MY_OFFICE[0] + MY_MOVE, MY_OFFICE[1] + MY_MOVE), (-5.33, -1.94), (-8.65, -5.45))
DOOR_NORTH = {3}  # offices whose door is at their north end
FRONT = (-11.15, PLAN_Y1)  # the office front wall's span, turned x
OPEN_H = 2.06  # head of doors and interior windows
SILL_IN = 0.86  # sill of the interior windows
WEST_SILL, WEST_HEAD = 0.78, 2.62  # the photos: nearly up to the ceiling
# Main doors in the Half Caf's west wall, from the cafeteria (plan y span).
MAIN = (-14.35, -12.45)
# The compact shelving: ranges run east-west from RANGE_X0 to RANGE_X1 and
# roll north-south on rails. Ranges 0..4 move; range 5 is fixed at the north.
RANGE_X0, RANGE_X1 = 6.15, 8.95
RANGE_D = 0.62
RANGE_H = 2.2
AISLE = 0.9
FIXED_Y = 0.07  # south face of the fixed range
# Grey vinyl behind the desk and under the shelving (plan frame).
PLAN_VINYL = (PLAN_X0, HALF_X, 4.35, PLAN_Y1)
# Circulation desk: one long counter along x = DESK_X from DESK_Y0 (its
# plan-east end, against the half wall) to DESK_Y1, staff side to +x.
DESK_X = 3.6
DESK_Y0, DESK_Y1 = -3.83, 3.0
COLUMN = (0.78, -1.07)  # centre of the square pillar
COPIER = (0.78, -1.62)  # the copier, its back on the pillar, front east in the plan
CART = (5.48, -4.64)  # the Chromebook cart, backed against the half wall
RETURNS = (5.2, 5.07)  # the returns cart and book bin by the office fronts
BOOK_BIN = (3.9, 5.07)


def range_south(i, aisle):
    """South face y of range i (0..4 mobile, 5 fixed) when the open aisle
    is gap `aisle` (0 = south of range 0, 5 = between range 4 and the
    fixed range)."""
    if i == 5:
        return FIXED_Y
    y = FIXED_Y - (5 - i) * RANGE_D
    return y - AISLE if i < aisle else y


# Plastic laminates, powder coats, fabrics and timbers of a 2020s school,
# and the library books' jackets, come from the kit (art/kit/props/);
# the room's own finishes are here.
from props import art  # noqa: E402
from props.books import jackets as _jackets  # noqa: E402
from props.finishes import (  # noqa: E402,F401
    alu, black_plastic, cardboard, chrome, chromebook, door_oak, door_walnut, flag_blue, flag_red, flag_white, frame_grey,
    gilt, honey, laminate, laminate_grey, mesh_black, pages, red, rubber, screen_dark, seat_fabric, silver, window_frame,
)

jackets = _jackets()
enamel = material("Shelving enamel", "5f6061", 0.5, 0.05, speckle=40)
enamel_light = material("Almond enamel", "c4beb1", 0.58)
paint = material("Eggshell wall plaster", "dedacb", 0.84, speckle=4, micro=45)
# The same paint, with finer light: stage.py density_on.
paint_near = material("Eggshell wall plaster, near", "dedacb", 0.84, speckle=4, micro=45)
# And for the pillars, whose light is spread further (stage.py softness).
paint_post = material("Eggshell wall plaster, pillar", "dedacb", 0.84, speckle=4, micro=45)
# The bulkhead over the Half Caf. Nothing but bounced light reaches its underside,
# where the kit's navy came out black.
navy_beam = material("Navy eggshell plaster, bulkhead", "2f3e6b", 0.7, speckle=4, micro=45)
trim_grey = material("Grey vinyl base", "55585c", 0.6)
cork = material("Cork", "a77d55", 0.9, speckle=60)
bin_blue = material("Bin blue", "2f63b8", 0.4)
# Light: the LED panels glow; the exit signs glow green.
led = material("LED lens", "ffffff", 0.3, emit=("fff6ea", 5.5))
exit_glow = material("Exit green", "0a7a34", 0.3, emit=("0fae49", 0.75))

atlas = studio.atlas
# The printed spines (paint.py::spines), the same picture as the atlas but
# its own material so the books can skip light charts (stage.py).
spine_art = studio.print_mat("Spine print", "materials.png", rough=0.42)
spine_art["surface"] = [0.42, 0, 0.35]
# The same prints behind glass, so frames on the wall catch the ceiling
# lights the way the real ones do.
framed_art = studio.print_mat("Framed print", "materials.png", rough=0.07)
framed_art["surface"] = [0.07, 0, 0.15]
art.glazed[atlas.name] = framed_art

# The pictures kit props look for (art/kit/props/art.py).
from layout import CALLS, COVERS, POSTERS, call_box, cover_uv, fabric_uv, novel_uv, sheet_uv  # noqa: E402
from props import books as _books  # noqa: E402

art.register(spine_art, {"spines": UV["spines"]})
art.register(atlas, {"fabric.booth": fabric_uv(0), "fabric.lounge": fabric_uv(1), "fabric.sofa": fabric_uv(2)})
art.register(atlas, {f"game.{i}.{c}": paper_uv("game", i) for i, (_, c) in enumerate(GAMES)})
art.register(atlas, {"ream": paper_uv("ream", 0)})
art.register(atlas, {key: UV[key] for key in POSTERS})
art.register(atlas, {"cover." + key: cover_uv(key) for key in POSTERS})
# The face-out novels have a texture of their own (covers.webp). The colour
# here is only what they bounce; daylight.js draws the picture.
novels = material("Novel cover", "9a8f82", 0.36, coat=0.25)
art.register(novels, {"cover." + key: novel_uv(key) for key in COVERS})
# The small printed goods on the same sheet (paint.py::small_print). Spine
# labels have a finish of their own, so books skip light charts (stage.py).
paper_print = material("Paper print", "e4e3dc", 0.72)
label_print = material("Sticky label print", "e4e3d8", 0.5)


def call_print(kind, k):
    return label_print, sheet_uv(call_box(kind, k))


# Which call numbers the books being shelved now carry: a set from
# layout.CALLS and the stretch of it, as shares, that this shelf holds.
_shelving = dict(kind=None, a=0.0, b=1.0, n=26, at=0)
_mixed = Random(17)


def shelve(kind=None, a=0.0, b=1.0, n=26):
    """The next books shelved run from share a to b of a set of call
    numbers, about n of them. With no set they carry any number at all, as
    on a returns cart or an office shelf."""
    _shelving.update(kind=kind, a=a, b=b, n=n, at=0)


LETTERS = 0.64  # the share of a label below its number


def _call_label(t):
    q = _shelving
    if q["kind"]:
        kind, count = q["kind"], dict(CALLS)[q["kind"]]
        share = q["a"] + (q["b"] - q["a"]) * min(1.0, q["at"] / q["n"])
        q["at"] += 1
    else:
        kind, count = _mixed.choice(CALLS[:-1])
        share = _mixed.random()
    place = share * (count - 1) + .5
    # The label is 24 mm wide and wraps round a thinner book.
    w = min(0.024, t - 0.002)

    def part(kind, k, lo, hi):
        mat, (u0, v0, u1, v1) = call_print(kind, k)
        trim = (u1 - u0) * (1 - w / 0.024) / 2
        return mat, (u0 + trim, v0 + (v1 - v0) * lo, u1 - trim, v0 + (v1 - v0) * hi), w, 0.030 * (hi - lo), 0.030 * lo

    if kind == "fic":
        return [part(kind, int(place), 0, 1)]
    # Many books share a number, so their authors run on through the alphabet
    # under it: the letters come from the novels' labels.
    names = dict(CALLS)["fic"]
    return [part(kind, int(place), LETTERS, 1), part("fic", int(place % 1 * names), 0, LETTERS)]


_books.call_label = _call_label


def tiled(x0, x1, y0, y1, z, size, key, *, face=1, rotate=None, offset=(0, 0), mat=None):
    """Cover the rectangle with square swatches of `size` metres, cut at the
    edges with their UVs cut to match. face=1 faces up, -1 faces down.
    `rotate(i, j)` may return quarter turns for a swatch (carpet tiles).
    `mat` lays the squares in a plain finish instead of the picture."""
    # Inset a few texels so filtering never reaches the next picture.
    u0, v0, u1, v1 = (c + e for c, e in zip(UV[key], (0.0015, 0.0015, -0.0015, -0.0015)))
    du, dv = u1 - u0, v1 - v0
    ox, oy = offset
    i0 = int((x0 - ox) // size)
    j0 = int((y0 - oy) // size)
    i = i0
    while ox + i * size < x1 - 1e-6:
        j = j0
        while oy + j * size < y1 - 1e-6:
            a, b = max(x0, ox + i * size), min(x1, ox + (i + 1) * size)
            c, d = max(y0, oy + j * size), min(y1, oy + (j + 1) * size)
            if b - a > 1e-4 and d - c > 1e-4:
                fa = (a - ox - i * size) / size
                fb = (b - ox - i * size) / size
                fc = (c - oy - j * size) / size
                fd = (d - oy - j * size) / size
                uv = [(fa, fc), (fb, fc), (fb, fd), (fa, fd)]
                turns = rotate(i, j) if rotate else 0
                for _ in range(turns % 4):
                    uv = [(1 - v, u) for u, v in uv]
                uv = [(u0 + u * du, v0 + v * dv) for u, v in uv]
                verts = [(a, c, z), (b, c, z), (b, d, z), (a, d, z)]
                faces = [(0, 1, 2, 3)] if face > 0 else [(3, 2, 1, 0)]
                mesh("Tile", verts, faces, mat or atlas, uv=uv)
            j += 1
        i += 1


def wall_face(x0, x1, z0, z1, y, inward, key, size, offset=0.0, across=(), pins=()):
    """Swatch-tiled wall face along x at y, facing -Y (inward = -1) or +Y,
    from height z0 to z1. Used for the glazed block tile. across and pins:
    further places along x and heights where a tile gets points, so that it
    meets its neighbours corner to corner."""
    u0, v0, u1, v1 = (c + e for c, e in zip(UV[key], (0.0015, 0.0015, -0.0015, -0.0015)))
    du, dv = u1 - u0, v1 - v0

    def cuts(lo, hi, extra):
        return [lo, *sorted(v for v in extra if lo + 1e-4 < v < hi - 1e-4), hi]

    i = int((x0 - offset) // size)
    while offset + i * size < x1 - 1e-6:
        left = offset + i * size
        a, b = max(x0, left), min(x1, left + size)
        j = int(z0 // size)
        while j * size < z1 - 1e-6:
            c, d = max(z0, j * size), min(z1, (j + 1) * size)
            if b - a > 1e-4 and d - c > 1e-4:
                # Counter-clockwise seen from the side the face looks to.
                xs, zs = cuts(a, b, across)[::-inward], cuts(c, d, pins)
                k, rows = len(xs), len(zs) - 1
                verts = [(x, y, z) for z in zs for x in xs]
                uv = [(u0 + (x - left) / size * du, v0 + (z - j * size) / size * dv) for z in zs for x in xs]
                faces = [(k * r + n, k * r + n + 1, k * (r + 1) + n + 1, k * (r + 1) + n) for r in range(rows) for n in range(k - 1)]
                o = mesh("Tile", verts, faces, atlas, uv=uv)
                if len(faces) > 1:
                    o["gridded"] = (float(k - 1), float(rows), 31.0, 0.05)
            j += 1
        i += 1


QUARTER = pi / 2
