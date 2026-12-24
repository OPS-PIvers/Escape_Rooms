"""What a building keeps for a power cut: battery emergency lights and
the red outlets that run off the generator.

emergency_light() hangs on a wall at y = 0, facing -Y.
red_outlet() is flush with a wall at y = 0, facing -Y."""

from math import atan2, cos, hypot, pi, sin, tau

from studio import box, cyl, group, light, lathe, material, ring, tube

from . import finishes as F

# Lit only while the ceiling lights are out (export kind 6.4, see
# archiveModel.js).
standby_lens = material("Standby lens", "ffffff", 0.25, emit=("fff0d2", 7.0))
housing = material("Emergency housing", "eceae4", 0.42, coat=0.2)
red_plate = material("Red outlet", "b3231c", 0.35, coat=0.3)
ready_led = material("Ready lamp", "d8312a", 0.3, emit=("ff3a2c", 3.0))


def emergency_light(power=16, aim=((-1.6, -4.2), (1.6, -4.2)), drop=2.4, spread=0.26, stand=0.95, stray=0.08):
    """A twin-head battery unit. `aim` is where each head points on the
    floor, from the unit, in metres; `drop` is how far below that floor is.
    `stand` is how far off the wall its light is traced from, and `stray` the
    share that goes everywhere: a small room wants less of it."""
    box(0, -0.036, 0, 0.3, 0.072, 0.15, housing, 0.012)
    box(0, -0.074, 0, 0.274, 0.005, 0.124, F.frame_grey, 0.006)
    box(0, -0.077, 0.004, 0.252, 0.005, 0.1, housing, 0.004)
    cyl(0.095, -0.081, -0.028, 0.0045, 0.004, ready_led, rot=(pi / 2, 0, 0), n=14)
    cyl(0.075, -0.081, -0.028, 0.0045, 0.004, F.black_plastic, rot=(pi / 2, 0, 0), n=14)
    # Grey on grey: black slots this fine shimmer from across a room.
    box(-0.06, -0.0797, -0.014, 0.076, 0.0012, 0.042, F.edge_band, 0)
    for k in range(4):
        box(-0.06, -0.0805, -0.0275 + k * 0.009, 0.07, 0.0012, 0.0042, F.frame_grey, 0)
    for side, (tx, ty) in zip((-1, 1), aim):
        x = side * 0.094
        cyl(x, -0.036, 0.085, 0.017, 0.026, housing, n=20)
        cyl(x, -0.036, 0.107, 0.011, 0.026, F.frame_grey, n=16)
        yaw = atan2(tx - x, -(ty + 0.05))
        tilt = atan2(drop, hypot(tx - x, ty))
        with group((x, -0.05, 0.146), rot=(0, 0, yaw)), group(rot=(tilt, 0, 0)):
            face = (pi / 2, 0, 0)
            cyl(0, 0.014, 0, 0.04, 0.05, housing, rot=face, n=28)
            cyl(0, -0.016, 0, 0.05, 0.022, housing, rot=face, n=32)
            ring(0, -0.028, 0, 0.0465, 0.0036, F.frame_grey, rot=face, n=32)
            cyl(0, -0.0275, 0, 0.043, 0.003, standby_lens, rot=face, n=32)
        # Traced from a little way into the room: right at the lens, the
        # wall behind it would be cut into a hard black wedge, and close
        # under the ceiling the beam's edge would be painted across it.
        # Aimed well down, or the edge of its half of the room would be drawn
        # across the ceiling too.
        light((side * 0.12, -stand, -0.62), power * 1.2, "ffe6c2", spread, (0.35 * tx, -stand + 0.3 * ty, -0.62 - 0.8 * drop))
    # Stray light round the unit, so the wall behind it isn't a black hole
    # and the ceiling gets a soft pool.
    light((0, -stand - 0.15, -0.6), power * stray, "ffe6c2", 0.4)


def red_outlet():
    """A duplex outlet on the emergency circuit: red plate, red sockets."""
    box(0, -0.003, 0, 0.076, 0.006, 0.12, red_plate, 0.003)
    for s in (-1, 1):
        cyl(0, -0.0065, s * 0.0225, 0.0172, 0.004, red_plate, rot=(pi / 2, 0, 0), n=28)
        for x in (-0.0062, 0.0062):
            box(x, -0.0087, s * 0.0225 + 0.003, 0.0022, 0.001, 0.0085, F.black_plastic, 0)
        cyl(0, -0.0087, s * 0.0225 - 0.0075, 0.0026, 0.001, F.black_plastic, rot=(pi / 2, 0, 0), n=12)
    cyl(0, -0.0065, 0, 0.003, 0.002, F.alu, rot=(pi / 2, 0, 0), n=12)
