"""Where each picture sits in the room's art atlas (materials.png).
Shared by paint.py, which draws it, and the Blender stage, which maps it."""

# Atlas layout in UV (u0, v0, u1, v1), v up. The stage reads these.
UV = {
    "map": (0.002, 0.752, 0.498, 0.998),
    "alpha1": (0.002, 0.690, 0.498, 0.748),
    "alpha2": (0.002, 0.628, 0.498, 0.686),
    "rules": (0.002, 0.502, 0.164, 0.624),
    "table": (0.168, 0.502, 0.33, 0.624),
    "calendar": (0.334, 0.502, 0.498, 0.624),
    "honour": (0.502, 0.502, 0.748, 0.998),
    "bulletin": (0.752, 0.502, 0.998, 0.748),
    "photo": (0.752, 0.752, 0.998, 0.998),
    "spines": (0.002, 0.002, 0.498, 0.498),
}

# Notices pinned to the bulletin board, in the board picture's pixels
# (1000 x 1000, y down): x, y, width, height, tilt in degrees. paint.py draws
# them flat; the stage lifts each one off the cork at its tilt.
CARDS = [
    (40, 40, 460, 300, -2),
    (530, 50, 440, 260, 3),
    (60, 380, 420, 280, 2),
    (510, 350, 470, 320, -3),
    (170, 700, 360, 260, 4),
    (560, 710, 400, 250, -2),
]
