"""The two rooms between A and B. Coordinates in the turned office frame.
Both are on the generator circuit (their red outlets): the door reader, the
bench light, the exposure box and the sound deck stay on in the power cut.
The shelf is baked parked (passage clear), then rolls 1.28 m at runtime.
"""
from math import pi
from studio import box, cyl, ring, brass, group, item, text, light, opalescent, tube, material
from props import finishes as F, recording, tables, shelving, museum, decor, workspace
from props.emergency import red_outlet


def resting(points, floor, n=6):
    """A smooth line through the points that never dips below `floor`: a
    cord lying on a worktop."""
    P = [points[0], *points, points[-1]]
    out = []
    for a, b, c, d in zip(P, P[1:], P[2:], P[3:]):
        for k in range(n):
            t = k / n
            x, y, z = (.5*(2*q + (r - p)*t + (2*p - 5*q + 4*r - s)*t*t + (3*q - p - 3*r + s)*t**3) for p, q, r, s in zip(a, b, c, d))
            out.append((x, y, max(z, floor)))
    return [*out, points[-1]]


def build():
    with item("lab-lock"), group((-5.31, 5.992, 1.22)):
        museum.keypad(digits=True)
    with item("lab-door"):
        box(-4.73, 6.001, 1.56, .68, .013, .18, F.poly_blue, .009)
        text("PRINT   LAB", -4.73, 5.993, 1.56, .086, F.copy_paper, "Sans-Regular")
    # Flat work bench, exposure unit and file copies.
    with item("lab-bench"), group((-3.16, 8.88, 0)):
        tables.base_cabinets(2.18, .72, top=F.honey, blind=True, fitted=True)
        with group((-.69, .03, .9), rot=(0, 0, .08)):
            for i in range(4):
                # Each lies right on the one below, over the groove round its
                # cover, which would show as a broken black line.
                with group((0, 0, .0121*i), rot=(0, 0, -.03*i)):
                    museum.folder(.45, .34)
                    if i == 3:
                        box(.08, -.085, .0135, .26, .07, .001, F.copy_paper, 0)
                        text("SPRING 06", .08, -.085, .0142, .030, F.black_plastic, "Sans-Bold", rot=(0, 0, 0))
        with group((.6, -.09, .9), rot=(0, 0, -.25)):
            museum.notepad()
        with group((0, .22, 2.32)):
            tables.wall_cabinets(2.1, .26, .54)
        box(0, .202, 1.767, 1.73, .044, .024, opalescent)
        light((0, .202, 1.746), 5, "ffdfaf", 1.61, (0, 0, .9), .045)
        # The strip's own diffuser lights the wall right behind it too.
        light((0, .16, 1.752), 1.7, "ffdfaf", 1.61, (0, .42, 1.60), .03)
    with item("outlets"):
        with group((-3.98, 9.299, 1.13)):
            red_outlet()
        with group((-5.91, 9.2062, 1.10)):
            red_outlet()
    with item("lab-proof"), group((-3.16, 8.86, .9)):
        recording.proof_box()
    # The east wall: a steel flat file of proof sheets with a trimmer on
    # top, the paper stock, a clock, and recycling by the bench.
    with item("lab-flat-file"), group((-2.43, 6.9, 0), rot=(0, 0, -pi/2)):
        museum.flat_file(1.05, .82, 7, .88, prefix="lab-file-")
        with item("lab-trimmer"), group((.08, .02, .905)):
            recording.paper_trimmer(arm="lab-arm")
        with group((-.341, .05, .905), rot=(0, 0, .12)):
            for i in range(3):
                with group((0, 0, .014*i), rot=(0, 0, .05*i)):
                    museum.folder(.28, .24)
        # Foam board for mounting prints, on edge in the gap beside the cabinet.
        with group((.698, -.057, 0), rot=(0, 0, -pi/2)):
            workspace.foam_boards()
    with item("lab-reams"), group((-2.23, 8.03, 0), rot=(0, 0, -pi/2)):
        shelving.ream_shelf(wood="honey")
    with item("lab-clock"), group((-2.0, 6.9, 2.05), rot=(0, 0, -pi/2)):
        decor.wall_clock()
    with item("lab-bin"), group((-4.58, 8.9, 0), rot=(0, 0, .1)):
        decor.recycling_bin()
    # Twin rails and the spring return live inside the header. A brass
    # square socket on the fixed stile takes the detachable crank.
    with item("lab-track"):
        for x in (-5.28, -5.045):
            box(x, 7.61, .003, .043, 2.61, .006, F.alu, .001)
        box(-5.15, 7.61, 2.242, .36, 2.65, .084, F.honey, .006)
        box(-4.97, 7.61, 2.232, .01, 2.59, .018, brass)
        # The far stile carries the drive's plate, so it is wide enough for it.
        for y, wide in ((6.34, .05), (8.9, .128)):
            box(-5.155, y, 1.10, .35, wide, 2.2, F.honey, .004)
        with group((-4.976, 8.9, 1.21), rot=(0, 0, pi/2)):
            box(0, -.015, 0, .118, .036, .205, F.black_plastic, .008)
            cyl(0, -.043, 0, .056, .024, brass, rot=recording.face)
            ring(0, -.057, 0, .042, .003, F.alu, rot=recording.face)
            box(0, -.056, 0, .031, .004, .031, F.rubber)
            for x in [-.045, .045]:
                for z in [-.083, .083]:
                    cyl(x, -.035, z, .005, .005, F.silver, rot=recording.face)
    with item("lab-shelf"), group((-5.15, 6.97, .008), rot=(0, 0, pi/2)):
        shelving.bookcase(1.16, 2.176, .324, 6, wood="honey", once=[])
    # Deep acoustic panels behind the public glazing, with a reveal and
    # felt baffles. The old outside door is still in its original frame.
    with item("booth-wall"):
        box(-7.5325, 6.265, 1.38, 2.065, .046, 2.62, F.sofa_blue, .008)
        for i in range(17):
            box(-8.53 + i*.12, 6.308, 1.39, .045, .042, 2.55, F.honey, .004)
        for i in range(6):
            box(-8.566, 6.56+i*.48, 1.45, .105, .442, 1.84, F.sofa_blue, .023)
        # Black felt behind the slats, so the gaps read as depth.
        box(-7.053, 9.276, 1.51, 2.93, .008, 2.55, material("Slat felt", "14161a", .95), 0)
        for i in range(23):
            box(-8.45+i*.127, 9.243, 1.51, .094, .073, 2.55, F.honey if i%4 == 0 else F.sofa_blue, .012)
        box(-7.06, 9.16, 1.93, 1.13, .081, .23, F.black_plastic, .012)
        text("ON    AIR", -7.06, 9.118, 1.935, .152, opalescent, "Sans-Regular")
        with group((-7.06, 9.19, 2.215)):
            museum.picture_light(.94, 11)
        light((-7.06, 8.38, 2.42), 30, "ffcf9a", .85, (-7.06, 8.9, .95))
        light((-7.07, 6.85, 2.26), 13, "a9cdff", .6, (-8.5, 7.46, 1.45))
    with item("booth-desk"), group((-7.06, 8.735, 0)):
        tables.base_cabinets(2.34, .74, top=F.honey, fitted=True)
        for side in [-1, 1]:
            with group((.77*side, .1, .9), rot=(0, 0, -side*.25)):
                recording.monitor_speaker()
            # Off the deck's back, along the worktop and up to the speaker.
            tube(resting([(.25*side, .12, .98), (.27*side, .19, .925), (.33*side, .235, .9055), (.46*side, .27, .9055),
                          (.62*side, .29, .9055), (.72*side, .3, .92), (.77*side, .28, .965), (.77*side, .19, 1.01)], .9055),
                 .005, F.rubber)
        with group((-.72, -.19, .9), rot=(0, 0, .14)):
            museum.notepad()
        with group((.56, -.19, .926), rot=(pi/2, 0, -.13)):
            recording.reel()
    with item("booth-mic"), group((-8.06,8.5,.9), rot=(0,0,.14)):
        recording.studio_mic()
    with item("booth-phones"), group((-6.326,9.188,1.81)):
        recording.headphones(9)
    with item("booth-deck"), group((-7.06, 8.735, .9)):
        recording.recorder(False)
    for k, x in enumerate([-7.202, -6.918]):
        with item("spool-" + str(k)), group((x, 8.589, 1.296)):
            recording.reel()
