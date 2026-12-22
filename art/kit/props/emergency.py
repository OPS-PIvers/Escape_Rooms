"""What a building keeps for a power cut: battery emergency lights, camping
lanterns and the red outlets that run off the generator.

emergency_light() hangs on a wall at y = 0, facing -Y. lantern() stands on
z = 0. red_outlet() is flush with a wall at y = 0, facing -Y."""

from math import atan2, cos, hypot, pi, sin, tau

from studio import box, cyl, group, light, lathe, material, ring, tube

from . import finishes as F

# Lit only while the ceiling lights are out (export kind 6.4, see
# archiveModel.js).
standby_lens = material("Standby lens", "ffffff", 0.25, emit=("fff0d2", 7.0))
lantern_glow = material("Lantern lens", "ffe9c6", 0.3, emit=("ffcf8a", 3.2))
lantern_green = material("Lantern enamel", "2d4a3b", 0.38, coat=0.35)
housing = material("Emergency housing", "eceae4", 0.42, coat=0.2)
red_plate = material("Red outlet", "b3231c", 0.35, coat=0.3)
ready_led = material("Ready lamp", "d8312a", 0.3, emit=("ff3a2c", 3.0))


def emergency_light(power=16, aim=((-1.6, -4.2), (1.6, -4.2)), drop=2.4, spread=0.26):
    """A twin-head battery unit. `aim` is where each head points on the
    floor, from the unit, in metres; `drop` is how far below that floor is."""
    box(0, -0.036, 0, 0.3, 0.072, 0.15, housing, 0.012)
    box(0, -0.074, 0, 0.274, 0.005, 0.124, F.panel_grey, 0.006)
    box(0, -0.077, 0.004, 0.252, 0.005, 0.1, housing, 0.004)
    cyl(0.095, -0.081, -0.028, 0.0045, 0.004, ready_led, rot=(pi / 2, 0, 0), n=14)
    cyl(0.075, -0.081, -0.028, 0.0045, 0.004, F.black_plastic, rot=(pi / 2, 0, 0), n=14)
    for k in range(5):
        box(-0.06, -0.08, -0.03 + k * 0.008, 0.07, 0.002, 0.003, F.black_plastic, 0)
    for side, (tx, ty) in zip((-1, 1), aim):
        x = side * 0.094
        cyl(x, -0.036, 0.085, 0.017, 0.026, housing, n=20)
        cyl(x, -0.036, 0.107, 0.011, 0.026, F.panel_grey, n=16)
        yaw = atan2(tx - x, -(ty + 0.05))
        tilt = atan2(drop, hypot(tx - x, ty))
        with group((x, -0.05, 0.146), rot=(0, 0, yaw)), group(rot=(tilt, 0, 0)):
            face = (pi / 2, 0, 0)
            cyl(0, 0.014, 0, 0.04, 0.05, housing, rot=face, n=28)
            cyl(0, -0.016, 0, 0.05, 0.022, housing, rot=face, n=32)
            ring(0, -0.028, 0, 0.0465, 0.0036, F.panel_grey, rot=face, n=32)
            cyl(0, -0.0275, 0, 0.043, 0.003, standby_lens, rot=face, n=32)
        # Traced from a little way into the room: right at the lens, the
        # wall behind it would be cut into a hard black wedge, and close
        # under the ceiling the beam's edge would be painted across it.
        # Aimed well down, or the edge of its half of the room would be drawn
        # across the ceiling too.
        light((side * 0.12, -0.95, -0.62), power * 1.2, "ffe6c2", spread, (0.35 * tx, -0.95 + 0.3 * ty, -0.62 - 0.8 * drop))
    # Stray light round the unit, so the wall behind it isn't a black hole
    # and the ceiling gets a soft pool.
    light((0, -1.1, -0.6), power * 0.3, "ffe6c2", 0.4)


def lantern(power=5.5):
    """A camping lantern: rubber foot, ribbed base with a dial, a milky
    chimney between four wire guards, a vented cap and a folding bail."""
    lathe(0, 0, 0, [(0, 0), (0.052, 0), (0.056, 0.004), (0.056, 0.012), (0.05, 0.018), (0.05, 0.052), (0.044, 0.062), (0.036, 0.066), (0, 0.066)], lantern_green)
    for k in range(24):
        a = k * tau / 24
        box(0.0503 * cos(a), 0.0503 * sin(a), 0.034, 0.003, 0.0045, 0.03, lantern_green, 0.001, rot=(0, 0, a))
    cyl(0, -0.053, 0.036, 0.012, 0.012, F.black_plastic, rot=(pi / 2, 0, 0), n=24)
    box(0, -0.06, 0.041, 0.002, 0.002, 0.009, F.copy_paper, 0)
    lathe(0, 0, 0, [(0, 0.066), (0.037, 0.066), (0.0395, 0.08), (0.04, 0.105), (0.0385, 0.135), (0.035, 0.15), (0, 0.15)], lantern_glow)
    for k in range(4):
        a = pi / 4 + k * pi / 2
        c, s = cos(a), sin(a)
        tube([(0.047 * c, 0.047 * s, 0.056), (0.052 * c, 0.052 * s, 0.085), (0.052 * c, 0.052 * s, 0.13), (0.045 * c, 0.045 * s, 0.158)], 0.0018, F.chrome, bezier=True)
    ring(0, 0, 0.108, 0.0525, 0.0015, F.chrome, n=40)
    lathe(0, 0, 0, [(0, 0.149), (0.046, 0.149), (0.052, 0.154), (0.052, 0.163), (0.043, 0.176), (0.028, 0.186), (0.012, 0.19), (0, 0.191)], lantern_green)
    for k in range(12):
        a = k * tau / 12
        cyl(0.0505 * cos(a), 0.0505 * sin(a), 0.1585, 0.0026, 0.004, F.black_plastic, rot=(0, pi / 2, a), n=8)
    tube([(-0.052, 0, 0.158), (-0.06, 0.006, 0.19), (-0.04, 0.012, 0.232), (0, 0.014, 0.246), (0.04, 0.012, 0.232), (0.06, 0.006, 0.19), (0.052, 0, 0.158)], 0.0022, F.chrome, bezier=True)
    # The flame, and what the ceiling and walls hand back of it.
    light((0, 0, 0.12), power * .55, "ffc682", 0.1)
    light((0, 0, 0.85), power * .42, "ffcf98", 0.5)


def red_outlet():
    """A duplex outlet on the emergency circuit: red plate, red sockets."""
    box(0, -0.003, 0, 0.076, 0.006, 0.12, red_plate, 0.003)
    for s in (-1, 1):
        cyl(0, -0.0065, s * 0.0225, 0.0172, 0.004, red_plate, rot=(pi / 2, 0, 0), n=28)
        for x in (-0.0062, 0.0062):
            box(x, -0.0087, s * 0.0225 + 0.003, 0.0022, 0.001, 0.0085, F.black_plastic, 0)
        cyl(0, -0.0087, s * 0.0225 - 0.0075, 0.0026, 0.001, F.black_plastic, rot=(pi / 2, 0, 0), n=12)
    cyl(0, -0.0065, 0, 0.003, 0.002, F.alu, rot=(pi / 2, 0, 0), n=12)
