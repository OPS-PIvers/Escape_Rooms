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

import studio
from layout import UV
from studio import material, mesh, timber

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
CLASS_COLS = (6.95, 9.65, 12.35)
CLASS_ROWS = (7.55, 6.2, 4.85, 3.5, 2.15)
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
WEST_SILL, WEST_HEAD = 0.78, 2.3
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


# Plastic laminates, powder coats and fabrics of a 2020s school.
laminate = material("White laminate", "eeeeea", 0.32, coat=0.15)
laminate_grey = material("Fog laminate", "c9c8c2", 0.4)
frame_grey = material("Storefront grey", "4f5357", 0.42, 0.55)
silver = material("Silver powder coat", "b7babd", 0.4, 0.55, speckle=60)
black_plastic = material("Black plastic", "1b1c1f", 0.48)
mesh_black = material("Black mesh felt", "1d1e22", 0.86, speckle=90)
seat_fabric = material("Charcoal seat felt", "26282d", 0.9, speckle=70)
red = material("Red polypropylene", "bf2a2e", 0.38, coat=0.2)
enamel = material("Shelving enamel", "5f6061", 0.5, 0.05, speckle=40)
enamel_light = material("Almond enamel", "c9c3b6", 0.5, 0.2)
paint = material("Eggshell wall plaster", "e9e8e3", 0.84, speckle=4, micro=45)
trim_grey = material("Grey vinyl base", "55585c", 0.6)
rubber = material("Black rubber", "121212", 0.7)
chrome = material("Chrome", "d8d8d8", 0.12, 1.0)
alu = material("Brushed aluminium", "a9abad", 0.3, 0.85, speckle=80)
copier_white = material("Copier white", "e6e6e2", 0.4)
copier_dark = material("Copier charcoal", "34363a", 0.45)
cardboard = material("Cardboard", "a98458", 0.86, speckle=40)
cork = material("Cork", "a77d55", 0.9, speckle=60)
bin_blue = material("Bin blue", "2f63b8", 0.4)
chromebook = material("Chromebook grey", "5d6066", 0.35, 0.4)
screen_dark = material("Dark screen", "0b0d10", 0.12, coat=0.6)
flag_red = material("Flag red", "a3212c", 0.8)
flag_blue = material("Flag blue", "1f2b5a", 0.8)
flag_white = material("Flag white", "eeeeea", 0.8)
gilt = material("Flag finial", "c9a24c", 0.3, 0.9)
# Light: the LED panels glow; the exit signs glow green.
# Library books: cloth and laminated jackets under mylar, page edges, the
# white call-number labels the media center puts on every spine.
JACKETS = (
    "7e2228", "1f3a66", "2c5536", "c39a3a", "ddd6c4", "1c1c20",
    "5a3552", "b5532c", "37718f", "8a7a5c", "4d3626", "5d6670",
)
jackets = [material(f"Book jacket {c}", c, 0.42, speckle=30, micro=200, coat=0.35) for c in JACKETS]
pages = material("Page edges", "ece6d6", 0.85, speckle=20)
led = material("LED lens", "ffffff", 0.3, emit=("fff6ea", 5.5))
exit_glow = material("Exit green", "2fd35a", 0.3, emit=("3dff74", 4.0))
screen_glow = material("Screen glow", "6aa0e8", 0.2, emit=("7fb2ff", 1.6))
# Timber for the older pieces: honey oak shelving and doors.
honey = timber("Honey oak", (4.1, 6.1, 5.8), 0.42, 0.16)
# The office and study room doors: a red-brown cherry veneer.
door_oak = timber("Door cherry", (0.95, 0.72, 0.58), 0.4, 0.2)
studio.woods.update({honey, door_oak})

atlas = studio.atlas
# The printed spines (paint.py::spines), the same picture as the atlas but
# its own material so the books can skip light charts (stage.py).
spine_art = studio.print_mat("Spine print", "materials.png", rough=0.42)
spine_art["surface"] = [0.42, 0, 0.35]


def tiled(x0, x1, y0, y1, z, size, key, *, face=1, rotate=None, offset=(0, 0)):
    """Cover the rectangle with square swatches of `size` metres, cut at the
    edges with their UVs cut to match. face=1 faces up, -1 faces down.
    `rotate(i, j)` may return quarter turns for a swatch (carpet tiles)."""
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
                mesh("Tile", verts, faces, atlas, uv=uv)
            j += 1
        i += 1


def wall_face(x0, x1, z0, z1, y, inward, key, size, offset=0.0):
    """Swatch-tiled wall face along x at y, facing -Y (inward = -1) or +Y,
    from height z0 to z1. Used for the glazed block tile."""
    u0, v0, u1, v1 = (c + e for c, e in zip(UV[key], (0.0015, 0.0015, -0.0015, -0.0015)))
    du, dv = u1 - u0, v1 - v0
    i = int((x0 - offset) // size)
    while offset + i * size < x1 - 1e-6:
        a, b = max(x0, offset + i * size), min(x1, offset + (i + 1) * size)
        j = int(z0 // size)
        while j * size < z1 - 1e-6:
            c, d = max(z0, j * size), min(z1, (j + 1) * size)
            if b - a > 1e-4 and d - c > 1e-4:
                fa, fb = (a - offset - i * size) / size, (b - offset - i * size) / size
                fc, fd = (c - j * size) / size, (d - j * size) / size
                # Counter-clockwise seen from the side the face looks to.
                if inward < 0:
                    verts = [(a, y, c), (b, y, c), (b, y, d), (a, y, d)]
                    uv = [(fa, fc), (fb, fc), (fb, fd), (fa, fd)]
                else:
                    verts = [(b, y, c), (a, y, c), (a, y, d), (b, y, d)]
                    uv = [(fb, fc), (fa, fc), (fa, fd), (fb, fd)]
                mesh("Tile", verts, [(0, 1, 2, 3)], atlas, uv=[(u0 + u * du, v0 + v * dv) for u, v in uv])
            j += 1
        i += 1


QUARTER = pi / 2
