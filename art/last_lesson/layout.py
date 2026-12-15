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
