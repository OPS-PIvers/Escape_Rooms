"""Measurements for The Second Copy, in metres, Blender frame (x east,
y north, z up). The game draws it as Three (x, z, -y): change
assets/js/second_copy/walk.js with these.

The plan, south to north:

    hall      x -4..4,  y 0..24, ceiling 7.2, fire doors in the south wall
    galleries off the hall, 8 m each along it: west G3 (y 0..8), G2, G1;
              east G6, G5, G4
    G3        x -12.6..-4.4, y 0.2..7.8, ceiling 4.5, doorway in its east wall
    G2        x -12.6..-4.4, y 8.2..15.8, the same, doorway at y 12
    G1        x -12.6..-4.4, y 16.2..23.8, the same, doorway at y 20
    G4, G5, G6  their mirror images east of the hall, x 4.4..12.6, each
              with its doorway in its west wall
    vestibule x -1.5..1.5, y 24.4..ROT_SOUTH, between hall and rotunda
    rotunda   a twelve-sided drum round ROT, circumradius ROT_R, walls to
              7.0 m and a dome to 10 m; the south face is open, the north
              face holds the keypad door to storage
    storage   x -3..3, y STORE_Y0..STORE_Y1, ceiling 3.2, exit door in the
              east wall
"""

from math import cos, pi, sin

HALL_W = 4.0  # half width
HALL_L = 24.0
HALL_H = 7.2
WALL_T = 0.4
GALLERY_H = 4.5
STRING = 4.62  # string course on the hall walls, at the galleries' roof line
CLERESTORY = (4.95, 6.6)

# Gallery doorways in the hall's long walls: centre y, width, head.
DOORWAYS = {"G3": ("west", 4.0), "G2": ("west", 12.0), "G1": ("west", 20.0), "G6": ("east", 4.0), "G5": ("east", 12.0), "G4": ("east", 20.0)}
DOOR_W = 2.2
DOOR_HEAD = 3.3
TITLES = {
    "G1": ("GALLERY I", "LAND & FIRST PEOPLES"),
    "G2": ("GALLERY II", "FUR TRADE & FORT SNELLING"),
    "G3": ("GALLERY III", "TREATIES, TERRITORY & STATEHOOD"),
    "G4": ("GALLERY IV", "1862 & THE CIVIL WAR"),
    "G5": ("GALLERY V", "RAILROADS, IMMIGRANTS & INDUSTRY"),
    "G6": ("GALLERY VI", "20TH CENTURY TO TODAY"),
}

# Gallery III.
G3 = dict(x0=-12.6, x1=-4.4, y0=0.2, y1=7.8)
# Gallery II: the trading post's counter (centre; its customers' side
# faces south), the voyageur canoe's keel centre on its trestles, and the
# Fort Snelling model's case.
G2 = dict(x0=-12.6, x1=-4.4, y0=8.2, y1=15.8)
COUNTER = (-10.2, 14.25)
COUNTER_W, COUNTER_D, COUNTER_H = 3.4, 0.72, 0.96
VOYAGEUR = (-9.0, 9.75)
FORT_CASE = (-8.0, 12.1)
# Gallery I.
G1 = dict(x0=-12.6, x1=-4.4, y0=16.2, y1=23.8)
# Its glacier diorama window in the north wall (x0, x1, sill, head), the
# recess 1.5 m deep behind it; the relief table's centre.
G1_DIORAMA = (-10.9, -7.3, 1.02, 2.47)
G1_DIORAMA_DEPTH = 1.5
RELIEF = (-8.6, 20.0)
# The canoe maker's wall case on the north wall (its centre x), 1.4 m wide.
G1_TOOLS_CASE = -5.85

# The east galleries, each opposite its neighbour across the hall.
G4 = dict(x0=4.4, x1=12.6, y0=16.2, y1=23.8)
G5 = dict(x0=4.4, x1=12.6, y0=8.2, y1=15.8)
G6 = dict(x0=4.4, x1=12.6, y0=0.2, y1=7.8)

# The rotunda: twelve faces, the first centred due south (open).
ROT = (0.0, 31.2)
ROT_R = 6.4  # circumradius
SIDES = 12
APOTHEM = ROT_R * cos(pi / SIDES)
FACE_W = 2 * ROT_R * sin(pi / SIDES)
ROT_SOUTH = ROT[1] - APOTHEM
ROT_NORTH = ROT[1] + APOTHEM
ROT_WALL = 7.0
DOME_TOP = 10.0
OCULUS = 1.3
ARCH_W = 3.0
ARCH_H = 4.6

# Collections storage, behind the rotunda's north face.
STORE_Y0 = ROT_NORTH + 0.3
STORE_Y1 = STORE_Y0 + 8.0
STORE_W = 3.0  # half width
STORE_H = 3.2
STORE_DOOR = (-0.5, 0.5, 2.15)  # keypad door opening in the north face (x0, x1, head)
EXIT_DOOR = (STORE_Y1 - 2.0, STORE_Y1 - 1.0, 2.15)  # in the storage east wall (y0, y1, head)

# Fire doors in the hall's south wall, and the half-round window over them
# (its radius and the height of its sill; view.js viewOut and backing).
FIRE = (-1.0, 1.0, 2.4)
LUNETTE = (1.45, 4.98)


def face(k):
    """Centre (x, y) and yaw of rotunda face k (0 = south, counting
    counter-clockwise seen from above: 3 = east, 6 = north, 9 = west).
    yaw turns a +Y wall (room toward -Y) onto that face."""
    a = -pi / 2 + k * 2 * pi / SIDES
    x = ROT[0] + APOTHEM * cos(a)
    y = ROT[1] + APOTHEM * sin(a)
    return x, y, a - pi / 2


# The timeline round the north half: (face, side of face, date, tag or fixed).
# Bays read left to right for someone standing in the middle facing north.
TIMELINE = [
    (8, -1, "ABOUT 12,000 YEARS AGO"),
    (8, 1, "1820"),
    (7, -1, "1849"),
    (7, 1, "1858"),
    (5, -1, "1862"),
    (5, 1, "1890"),
    (4, -1, "1948"),
    (4, 1, "1975 AND AFTER"),
]
