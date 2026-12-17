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

from math import copysign, pi

from studio import box, cyl, group, item, mark, tube

from props import finishes as F

GAP = 0.003


def door_leaf(w, h, m=None, glass=False, lever=1, closer=True):
    """A door slab hinged at local x = 0, closed along +x, its faces at
    y = ±0.0225. Glass doors get rails, stiles and push bars; solid ones a
    lever each side, a kick plate and three butt hinges on the hinge
    edge."""
    m = m or F.door_oak
    if glass:
        for x in (0.03, w - 0.03):
            box(x, 0, h / 2 + GAP, 0.06, 0.045, h - 2 * GAP, m, 0.003)
        box(w / 2, 0, h - 0.05, w, 0.045, 0.1, m, 0.003)
        box(w / 2, 0, 0.12 + GAP, w, 0.045, 0.24, m, 0.003)
        for s in (-1, 1):
            box(w / 2, s * 0.07, 1.0, w - 0.16, 0.035, 0.05, F.chrome, 0.01)
            for x in (0.1, w - 0.1):
                box(x, s * 0.045, 1.0, 0.03, 0.05, 0.06, F.chrome, 0.005)
    else:
        box(w / 2, 0, h / 2 + GAP / 2, w, 0.045, h - GAP, m, 0.003)
        for s in (-1, 1):
            # Lever on a round rose, the latch edge.
            cyl(w - 0.07, s * 0.03, 1.02, 0.028, 0.016, F.chrome, rot=(pi / 2, 0, 0))
            box(w - 0.12, s * 0.052, 1.02, 0.12, 0.018, 0.018, F.chrome, 0.008)
            cyl(w - 0.07, s * 0.04, 1.02, 0.011, 0.024, F.chrome, rot=(pi / 2, 0, 0), n=12)
            # Kick plate.
            box(w / 2, s * 0.0235, 0.13, w - 0.04, 0.002, 0.22, F.kick_steel, 0)
        for z in (0.25, 1.05, h - 0.25):
            cyl(0.0, -0.024, z, 0.0065, 0.11, F.alu, n=12)
    if closer:
        # A surface closer on the push side, its arm folded along the head.
        box(0.32, -0.05, h - 0.09, 0.3, 0.055, 0.065, F.alu, 0.01)
        tube([(0.46, -0.075, h - 0.075), (0.6, -0.09, h - 0.03)], 0.008, F.alu)


def frame(x0, x1, head, depth=0.1, m=None, w=0.05, y=-0.01):
    """A storefront-style door frame round the opening x0..x1 up to head:
    two jambs and a head, no sill to trip on. The room face is y = 0."""
    m = m or F.frame_grey
    for x in (x0 - w / 2, x1 + w / 2):
        box(x, y + depth / 2, (head + w) / 2, w, depth, head + w, m, 0.002)
    box((x0 + x1) / 2, y + depth / 2, head + w / 2, x1 - x0 + 2 * w, depth, w, m, 0.002)


def hang(x0, x1, head, leaf, *, hinge="left", y=0.03, swing=None, into=None, open_=0.0, m=None, glass=False, closer=True, h=None, build=None):
    """Hang a leaf in item `leaf` in the opening x0..x1 under `head`, its
    centre plane at y. open_ builds it standing open at that angle (a
    door the game never moves). h overrides the leaf's height (a pair of
    doors under a transom). build(w, h) models another kind of leaf in
    door_leaf's frame (e.g. props/museum.py steel_leaf)."""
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
            if build:
                build(w, hh)
            else:
                door_leaf(w, hh, m, glass, closer=closer)


def pair(x0, x1, head, leaves, *, y=0.03, swing=None, into=None, m=None, glass=True, h=None):
    """Double doors meeting in the middle of x0..x1, hinged on the outer
    jambs: leaves = (left item, right item)."""
    mid = (x0 + x1) / 2
    hang(x0, mid, head, leaves[0], hinge="left", y=y, swing=swing, into=into, m=m, glass=glass, closer=False, h=h)
    hang(mid, x1, head, leaves[1], hinge="right", y=y, swing=None if swing is None else -swing, into=None if into is None else -into, m=m, glass=glass, closer=False, h=h)
