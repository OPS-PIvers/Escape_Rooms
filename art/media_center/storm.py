"""The power cut: what lights the media center once its ceiling goes dark.

Battery units over the ways out, two lanterns Ms. Varga set out, the green
of the exit signs, and the red outlets on the generator circuit beside
everything that stays on (the copier, the catalog, the Chromebook cart and
the old print server). plan() is in the plan frame, turned() in the turned
frame (see shared.py)."""

from math import pi

from studio import group, item, light

from props.emergency import emergency_light, lantern, red_outlet
from shared import DESK_X, EAST, HALF_CAF, HALF_X, HIGHTOPS, MAIN, PLAN_X0, PLAN_Y0, PLAN_Y1


def plan():
    west = (0, 0, pi / 2)  # on a wall that faces +x
    with item("emergency"):
        # Over the office fronts, down the line of high-tops.
        with group((PLAN_X0, -8.72, 2.52), rot=west):
            emergency_light(34, ((-3.6, -3.2), (2.8, -3.4)))
        # On the half wall, across the desk and the shelving's wheels.
        with group((HALF_X, 3.75, 2.52), rot=(0, 0, -pi / 2)):
            emergency_light(32, ((-3.4, -3.3), (.9, -4.6)))
        # On the south wall, north across the sofas and booths.
        with group((1.92, PLAN_Y0, 2.52), rot=(0, 0, pi)):
            emergency_light(38, ((-5.0, -4.6), (.4, -5.2)))
        # By the classroom's emergency exit, down the rows of tables.
        with group((6.98, PLAN_Y1, 2.52)):
            emergency_light(34, ((-.6, -4.8), (3.9, -4.4)))
        # Inside the main doors, along the wall booths.
        with group((HALF_CAF[0], MAIN[1] + .62, 2.5), rot=west):
            emergency_light(27, ((-1.4, -4.2), (.9, -4.6)))
    with item("lantern"):
        hx, hy = HIGHTOPS[0]
        with group((hx, hy, 0), rot=(0, 0, pi / 2)), group((-.62, .1, .98), rot=(0, 0, .6)):
            lantern(46)
    # What the generator keeps awake glows on its surroundings: the copier's
    # panel, the catalog screen and the old server's monitor.
    with item("outlets"):
        light((1.97, 1.18, 1.2), 7, "9cc4ff", .1)
        light((-1.0, 4.3, 1.2), 7, "cfe0ff", .16)
        light((.08, 8.66, .36), 3.5, "a9c8ff", .1)
    # The exit signs run on their own batteries.
    with item("emergency"):
        light((HALF_CAF[0] + .35, (MAIN[0] + MAIN[1]) / 2, 2.5), 2.8, "3dff84", .16)
        light((6.08, PLAN_Y1 - .35, 2.45), 2.5, "3dff84", .16)


    with item("outlets"):
        # The generator circuit: on the copier's pillar and over the
        # Chromebook cart, and one low behind the last range.
        with group((1.07, 1.0, .42), rot=(0, 0, pi)):
            red_outlet()
        with group((HALF_X, 5.48, 1.22), rot=(0, 0, -pi / 2)):
            red_outlet()
        with group((.42, PLAN_Y1, .36)):
            red_outlet()


def turned():
    # Left burning on the table in Study Room A: the one warm window along
    # the office fronts.
    with item("lantern"), group((-9.84, 7.98 - EAST, .745), rot=(0, 0, -.4)):
        lantern(24)
    with item("lantern"), group((DESK_X - .12, -1.065, 1.1), rot=(0, 0, 2.2)):
        lantern(42)
