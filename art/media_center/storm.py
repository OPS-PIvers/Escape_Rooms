"""The power cut: what lights the media center once its ceiling goes dark.

Battery units over the ways out, the desk, the high-tops and Study Room A,
the green of the exit signs, and the red outlets on the generator circuit beside
everything that stays on (the copier, the catalog, the Chromebook cart and
the old print server). plan() is in the plan frame, turned() in the turned
frame (see shared.py)."""

from math import pi

from studio import group, item, light

from props.emergency import emergency_light, red_outlet
from shared import COLUMN, EAST, HALF_CAF, HALF_X, MAIN, PLAN_X0, PLAN_Y0, PLAN_Y1, STUDY_Y


def plan():
    west = (0, 0, pi / 2)  # on a wall that faces +x
    with item("emergency"):
        # Over the office fronts, down the line of high-tops.
        with group((PLAN_X0, -8.72, 2.52), rot=west):
            emergency_light(34, ((-3.6, -3.2), (2.8, -3.4)))
        # Between the office windows, across the puzzle table.
        with group((PLAN_X0, -2.2, 2.52), rot=west):
            emergency_light(25, ((.9, -3.3), (3.0, -3.7)))
        # On the copier's pillar, across the front of the circulation desk.
        with group((-COLUMN[1], COLUMN[0] + .22, 2.52), rot=(0, 0, pi)):
            emergency_light(14, ((-1.7, -3.7), (1.9, -3.7)))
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
    # Inside Study Room A, over the whiteboard and down on the table: the
    # one lit window along the office fronts.
    with item("emergency"), group((-9.93, STUDY_Y - EAST, 2.42)):
        emergency_light(4.5, ((-.35, -1.5), (.5, -1.7)), stand=1.3, stray=.25)
