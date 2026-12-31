"""Doors that fit their frames.

    with group((wall_x, wall_y, 0), rot=(0, 0, wall_yaw)):   # wall along local x, room side -Y
        frame(x0, x1, head)
        hang(x0, x1, head, "door-a", hinge="right", swing=-1.3, into=-1)

hang() hangs a leaf in the opening x0..x1 (local x) under `head`, with
3 mm at the jambs, 6 mm at the head and 3 mm at the floor, and calls
mark("door") so art/kit/layout_check.py can test the fit, sweep the leaf
through its swing and check it opens the way it should.

swing is the angle the game opens the door to, in radians, positive
counter-clockwise seen from above in the door's own frame: hinge at the
origin, the closed leaf along +x. With hinge="left" that frame is the
wall's; with hinge="right" it is turned half round, so the wall's -Y is
the door's +Y. `into` is the side (+1 or -1, door frame) the door ought to
open toward: into an office, out of a room onto an exit route. Keep swing
the same as the game's animation (e.g. assets/js/media/view.js) or the
check passes a door the player sees swing the other way.
"""

from math import atan2, copysign, cos, hypot, pi, sin, sqrt

from studio import ball, box, brass, cyl, dark, group, iron, item, mark, tube, up_close

from props import finishes as F

GAP = 0.003


def door_closer(h, open_=0.0):
    """A surface closer near the top of a leaf hinged at x = 0, on its -Y
    face, with a jointed arm. Shut, the arm lies folded along the head. On a
    leaf that stands open the forearm reaches back to its shoe on the frame."""
    box(0.32, -0.05, h - 0.09, 0.3, 0.055, 0.065, F.alu, 0.01)
    # Open, the arm crosses over the top of the leaf.
    p, z = (0.4, -0.055), h + 0.012 if open_ else h - 0.05
    cyl(*p, (h - 0.07 + z + 0.009) / 2, 0.012, z + 0.009 - h + 0.07, F.alu, n=16)
    if open_:
        # The shoe is screwed to the face of the frame. Find it from the leaf,
        # which has turned about its knuckles (see hang), then the elbow.
        k = copysign(0.0225, open_)
        x, y = 0.5, -0.05 - k
        s = (x * cos(open_) + y * sin(open_), -x * sin(open_) + y * cos(open_) + k)
        first, second = 0.29, 0.31
        dx, dy = s[0] - p[0], s[1] - p[1]
        far = hypot(dx, dy)
        along = (first ** 2 - second ** 2 + far ** 2) / (2 * far)
        off = sqrt(max(0.0, first ** 2 - along ** 2))
        elbow = min(((p[0] + (dx * along + t * dy * off) / far, p[1] + (dy * along - t * dx * off) / far) for t in (-1, 1)))
        shoe = (*s, h + 0.03)
        with group(shoe, rot=(0, 0, -open_)):
            box(0, 0.004, 0, 0.07, 0.012, 0.03, F.alu, 0.003)
    else:
        elbow, shoe = (0.63, -0.075), (0.45, -0.032, h - 0.018)
        box(shoe[0], -0.028, shoe[2], 0.06, 0.012, 0.024, F.alu, 0.003)
    tube([(*p, z), (*elbow, z)], 0.0075, F.alu)
    cyl(*elbow, z + 0.006, 0.011, 0.03, F.alu, n=16)
    tube([(*elbow, z + 0.015), shoe], 0.006, F.alu)


def door_leaf(w, h, m=None, glass=False, lever=1, closer=True, open_=0.0, rose=0.016):
    """A door slab hinged at local x = 0, closed along +x, its faces at
    y = ±0.0225. Glass doors get rails, stiles and push bars; solid ones a
    lever each side, a kick plate and three butt hinges on the hinge
    edge. rose: how thick the round plate behind the lever is."""
    m = m or F.door_oak
    if glass:
        for x in (0.03, w - 0.03):
            box(x, 0, h / 2 + GAP, 0.06, 0.045, h - 2 * GAP, m, 0.003)
        box(w / 2, 0, h - 0.05, w, 0.045, 0.1, m, 0.003)
        box(w / 2, 0, 0.12 + GAP, w, 0.045, 0.24, m, 0.003)
        for s in (-1, 1):
            box(w / 2, s * 0.07, 1.0, w - 0.16, 0.035, 0.05, F.alu, 0.008)
            for x in (0.1, w - 0.1):
                box(x, s * 0.045, 1.0, 0.03, 0.05, 0.06, F.chrome, 0.005)
    else:
        box(w / 2, 0, h / 2 + GAP / 2, w, 0.045, h - GAP, m, 0.003)
        for s in (-1, 1):
            # Lever on a round rose, the latch edge.
            cyl(w - 0.07, s * (0.03 if rose == 0.016 else 0.022 + rose / 2), 1.02, 0.028, rose, F.chrome, rot=(pi / 2, 0, 0))
            box(w - 0.12, s * 0.052, 1.02, 0.12, 0.018, 0.018, F.chrome, 0.008)
            cyl(w - 0.07, s * 0.04, 1.02, 0.011, 0.024, F.chrome, rot=(pi / 2, 0, 0), n=12)
            # Kick plate.
            box(w / 2, s * 0.0235, 0.13, w - 0.04, 0.002, 0.22, F.kick_steel, 0)
        for z in (0.25, 1.05, h - 0.25):
            cyl(0.0, -0.024, z, 0.0065, 0.11, F.alu, n=12)
    if closer:
        door_closer(h, open_)


def panelled(w, h, m, *, pane):
    """Four fielded panels, a glazed upper light and a brass mortice set.
    Hang with the inside face toward +Y. The window is 700 by 500 mm."""
    # Full-height stiles meet two rails above and below the glazing.
    stile = (w - 0.7) / 2
    for x in (stile / 2, w - stile / 2):
        box(x, 0, (h + GAP) / 2, stile, 0.05, h - GAP, m, 0.004)
    box(w / 2, 0, (h + 2.05) / 2, 0.7, 0.05, h - 2.05, m, 0.004)
    box(w / 2, 0, 1.8, 0.7, 0.01, 0.5, pane)
    box(w / 2, 0, (1.55 + GAP) / 2, 0.7, 0.034, 1.55 - GAP, m, 0.002)
    for a, b in ((GAP, 0.2), (0.86, 1.01), (1.41, 1.55)):
        box(w / 2, 0, (a + b) / 2, 0.7, 0.05, b - a, m, 0.003)
    for a, b in ((0.2, 0.86), (1.01, 1.41)):
        box(w / 2, 0, (a + b) / 2, 0.08, 0.05, b - a, m, 0.003)
        for s in (-1, 1):
            x = w / 2 + s * 0.195
            # The field's sloping margin runs in under the moulding.
            box(x, 0, (a + b) / 2, 0.2816, 0.046, b - a - 0.0284, m, 0.0105)
            for t in (-1, 1):
                box(x + t * 0.148, 0.024, (a + b) / 2, 0.014, 0.014, b - a, m, 0.004)
                box(x, 0.024, (a + b) / 2 + t * ((b - a) / 2 - 0.007), 0.29, 0.014, 0.014, m, 0.004)
    with up_close():
        x = w - 0.085
        box(x, 0.029, 0.985, 0.058, 0.009, 0.19, brass, 0.004)
        for z, r, y, d in ((1.02, 0.026, 0.036, 0.008), (1.02, 0.012, 0.05, 0.025),
                           (0.952, 0.006, 0.034, 0.002), (0.9, 0.003, 0.034, 0.002),
                           (1.07, 0.003, 0.034, 0.002)):
            cyl(x, y, z, r, d, brass if z == 1.02 else dark, (pi / 2, 0, 0), n=16)
        box(x, 0.034, 0.942, 0.006, 0.002, 0.014, dark)
        ball(x, 0.083, 1.02, 0.035, 0.03, 0.035, brass)


def braced(w, h, m):
    """Matchboard cellar door with a compression brace, straps and pull."""
    # Tongued boards: each eased edge drops to the tongue in the joint.
    box(w / 2, 0, (h + GAP) / 2, w - 0.02, 0.026, h - GAP - 0.004, m, 0)
    for k in range(7):
        box(w * (k + 0.5) / 7, 0, (h + GAP) / 2, w / 7 - 0.0035, 0.046, h - GAP, m, 0.0045)
    for z in (0.28, h - 0.28):
        box(w / 2, 0.038, z, w - 0.018, 0.03, 0.12, m, 0.004)
        # Forged strap hinge: real thickness, a rounded tail and domed nails.
        box(0.125, 0.059, z, 0.24, 0.011, 0.042, iron, 0.004)
        cyl(0.245, 0.059, z, 0.024, 0.011, iron, (pi / 2, 0, 0), n=16)
        for x in (0.027, 0.124, 0.237):
            ball(x, 0.066, z, 0.013, 0.008, 0.013, iron)
    dx, dz = w - 0.17, h - 0.72
    box(w / 2, 0.038, h / 2, 0.1, 0.03, hypot(dx, dz), m, 0.004, (0, atan2(dx, dz), 0))
    with up_close():
        for z in (0.92, 1.08):
            box(w - 0.1, 0.03, z, 0.045, 0.014, 0.05, iron, 0.005)
        tube([(w - 0.1, y, z) for y, z in ((0.036, 0.92), (0.078, 0.935),
                                            (0.078, 1.065), (0.036, 1.08))], 0.009, iron)


def frame(x0, x1, head, depth=0.1, m=None, w=0.05, y=-0.01):
    """A storefront-style door frame round the opening x0..x1 up to head:
    two jambs and a head, no sill to trip on. The room face is y = 0."""
    m = m or F.frame_grey
    for x in (x0 - w / 2, x1 + w / 2):
        box(x, y + depth / 2, (head + w) / 2, w, depth, head + w, m, 0.002)
    box((x0 + x1) / 2, y + depth / 2, head + w / 2, x1 - x0 + 2 * w, depth, w, m, 0.002)


def casing(x0, x1, head, m=None, accent=None, w=0.075, stop=0.045, plinth=0.2, cap=0.0):
    """A moulded architrave round the opening x0..x1 up to head, on the
    wall face at y = 0 with the room toward -Y (the same frame as frame()).
    Each leg has, from the opening outward: a rounded stop `stop` deep
    (deep enough to close the slot behind a leaf or case that stands
    proud of the wall), a flat face, a quirk in `accent` and a raised
    back-band. The legs stand on plinth blocks `plinth` tall that a
    skirting or wainscot base can butt into. Overall width w. With `cap`
    (a height) the head carries a frieze and a projecting cap moulding,
    so a picture rail at that height can die into it; the cap overhangs
    the legs by 12 mm. Returns the height of the top."""
    m = m or F.frame_grey
    accent = accent or m
    bead, band = 0.2 * w, 0.27 * w
    face = w - bead - band
    # (offset from the opening edge, width, depth, material, bevel)
    profile = [
        (0.0, bead, stop, m, 0.006),
        (bead, face, 0.6 * stop, m, 0.002),
        (bead + face - 0.003, 0.004, 0.6 * stop + 0.004, accent, 0.001),
        (bead + face, band, 0.95 * stop, m, 0.005),
    ]
    top = head + w
    for o, b, d, mm, bev in profile:
        for side, edge in ((-1, x0), (1, x1)):
            x = edge + side * (o + b / 2)
            z0 = plinth if plinth else 0
            box(x, -d / 2, (z0 + head + o + b) / 2, b, d, head + o + b - z0, mm, bev)
        box((x0 + x1) / 2, -d / 2, head + o + b / 2, x1 - x0 + 2 * o, d, b, mm, bev)
    if plinth:
        for side, edge in ((-1, x0), (1, x1)):
            box(edge + side * (w + 0.008) / 2, -(stop + 0.006) / 2, plinth / 2, w + 0.008, stop + 0.006, plinth, m, 0.004)
            box(edge + side * (w + 0.008) / 2, -(stop + 0.01) / 2, plinth - 0.006, w + 0.012, stop + 0.01, 0.012, m, 0.003)
    if cap:
        span = x1 - x0 + 2 * w
        frieze = 0.62 * cap
        box((x0 + x1) / 2, -0.95 * stop / 2, top + frieze / 2, span, 0.95 * stop, frieze, m, 0.003)
        box((x0 + x1) / 2, -(0.95 * stop + 0.004) / 2, top + frieze - 0.004, span + 0.006, 0.95 * stop + 0.004, 0.006, accent, 0.001)
        box((x0 + x1) / 2, -(stop + 0.012) / 2, top + frieze + (cap - frieze) / 2, span + 0.024, stop + 0.012, cap - frieze, m, 0.006)
        top += cap
    return top


def hang(x0, x1, head, leaf, *, hinge="left", y=0.03, swing=None, into=None, open_=0.0, m=None, glass=False, closer=True, h=None, builder=None, rose=0.016):
    """Hang a leaf in item `leaf` in the opening x0..x1 under `head`, its
    centre plane at y. open_ builds it standing open at that angle (a
    door the game never moves). h overrides the leaf's height (a pair of
    doors under a transom). A custom builder(width, height, material) can
    supply period joinery, or another kind of leaf (e.g. props/museum.py
    steel_leaf), with the same measured frame and swing."""
    w = x1 - x0 - 2 * GAP
    hh = h if h is not None else head - 2 * GAP
    if hinge == "left":
        at, rot = (x0 + GAP, y, 0), (0, 0, 0)
    else:
        at, rot = (x1 - GAP, y, 0), (0, 0, pi)
    with group(at, rot=rot):
        mark("door", leaf=leaf, opening=(-GAP, w + GAP, head), swing=swing, into=into, open=open_)
        # A leaf standing open turns about the knuckles on the face it
        # opens toward, not its centre plane.
        k = copysign(0.0225, open_) if open_ else 0.0
        with item(leaf), group((0, k, 0), rot=(0, 0, open_)), group((0, -k, 0)):
            if builder:
                builder(w, hh, m)
            else:
                door_leaf(w, hh, m, glass, closer=closer, open_=open_, rose=rose)


def pair(x0, x1, head, leaves, *, y=0.03, swing=None, into=None, m=None, glass=True, h=None):
    """Double doors meeting in the middle of x0..x1, hinged on the outer
    jambs: leaves = (left item, right item)."""
    mid = (x0 + x1) / 2
    hang(x0, mid, head, leaves[0], hinge="left", y=y, swing=swing, into=into, m=m, glass=glass, closer=False, h=h)
    hang(mid, x1, head, leaves[1], hinge="right", y=y, swing=None if swing is None else -swing, into=None if into is None else -into, m=m, glass=glass, closer=False, h=h)


def lockers(count, w=0.305, h=1.83, d=0.32, m=None, base=0.1):
    """A run of single-tier hallway lockers on a plinth, doors toward -Y,
    centred on x = 0: louvres high and low, a recessed latch and a number
    plate on each door, a flat top."""
    mark("furniture", w=count * w, d=d, h=base + h)
    m = m or F.edge_band
    run = count * w
    box(0, 0.015, base / 2, run - 0.01, d - 0.03, base, F.black_plastic, 0)
    box(0, 0.01, base + h / 2, run, d - 0.02, h, m, 0.002)
    for k in range(count):
        x = -run / 2 + (k + 0.5) * w
        box(x, -d / 2 + 0.006, base + h / 2, w - 0.007, 0.012, h - 0.012, m, 0.003)
        for z in (base + 0.16, base + h - 0.30):
            for j in range(5):
                box(x, -d / 2 - 0.0004, z + j * 0.03, w * 0.42, 0.001, 0.0065, F.black_plastic, 0)
        # The latch in its cup, on the side away from the hinge.
        box(x + w * 0.32, -d / 2 - 0.0005, base + h * 0.53, 0.055, 0.001, 0.13, F.black_plastic, 0)
        box(x + w * 0.32, -d / 2 - 0.006, base + h * 0.53, 0.02, 0.011, 0.07, F.alu, 0.003)
        box(x, -d / 2 - 0.0005, base + h - 0.10, 0.05, 0.001, 0.018, F.alu, 0)
