"""Things a player picks up, carries and puts down somewhere else.

Each stands on z = 0 at the origin with its front toward -Y, at true size and
with full detail: it is seen from a hand's width away. art/things/stage.py
sets out the ones each room uses, and assets/js/kit/things.js carries them.

Glass that must be seen through (a lens, a lamp's tube, a lantern's globe) is
not modelled here. The game adds it, because the baked set has no clear glass.
"""

from math import cos, pi, sin, tau
from random import Random

from mathutils import Vector, noise

from forms import loft, rrect, spline
from props.boiler_room import grained, plate, swept, turned_along
from studio import (
    aged,
    ball,
    box,
    brass,
    cyl,
    ebony,
    gold,
    group,
    ink,
    iron,
    item,
    ivory,
    lathe,
    linen,
    material,
    mesh,
    oak,
    paper,
    ring,
    steel,
    text,
    tube,
    wood,
)

flat = (pi / 2, 0, 0)
side = (0, pi / 2, 0)
up = (0, 0, 0)

nickel = material("Nickel plate", "b9b6ae", 0.17, 0.96, speckle=18)
gunmetal = material("Gunmetal bar", "a07a45", 0.33, 0.9, speckle=30, micro=260)
bare_lead = material("Bare lead", "5f6468", 0.55, 0.55, speckle=26)
weight_brass = material("Weight brass", "a87b34", 0.36, 0.86, speckle=26, micro=240)
blotting = material("Blotting felt", "d9c3b4", 0.95, speckle=60)
blot_ink = material("Blotted ink", "2b3358", 0.8)
magnet_red = material("Magnet enamel", "9c2219", 0.38, 0.1, coat=0.35)
jute = material("Jute hawser", "a98652", 0.9, speckle=70, micro=300)
pail_blue = material("Pail lacquer", "38506a", 0.4, 0.25, speckle=22, coat=0.25)
tag_board = material("Cardboard", "c9ad7c", 0.8, speckle=50)
chalk_felt = material("Eraser felt", "4a4a4c", 0.96, speckle=60)
chalk_dust = material("Chalk dust plaster", "d8d6cc", 0.98)
lantern_body = material("Lantern orange lacquer", "c4511c", 0.42, coat=0.2)
soft_black = material("Soft grip rubber", "17181a", 0.78)
clear_grey = material("Lantern grey", "8e9296", 0.4, 0.2)
cell_body = material("Cell wrapper lacquer", "1a1b1e", 0.3, 0.2, coat=0.4)
cell_gold = material("Cell copper lacquer", "b06a2c", 0.3, 0.55, coat=0.4)
stapler_grey = material("Stapler lacquer", "23262b", 0.32, 0.2, coat=0.35)
tape_clear = material("Tape roll", "c9c5a8", 0.24, coat=0.4)
mug_glaze = material("Mug china glaze", "22395f", 0.2, coat=0.5)
mug_inside = material("Mug china white", "e6e3da", 0.2, coat=0.5)
bench_enamel = material("Bench enamel lacquer", "3c5650", 0.42, 0.25, speckle=22, coat=0.15)
bakelite = material("Black bakelite", "16130f", 0.28, coat=0.35)
grating_glass = material("Grating foil", "7d94a8", 0.12, 0.8)
streak_white = material("Streak plate china", "e9e6dc", 0.8)


# --- Night Shift ----------------------------------------------------------------
def magnifying_glass(r=0.046):
    """A brass reading glass on a turned handle, lying flat. The lens itself
    (radius r - 0.003, centre 0, 0.075, 0.006) is the game's."""
    with group((0, 0.075, 0.0062)):
        lathe(0, 0, 0, [(r - 0.004, -0.0045), (r + 0.001, -0.0055), (r + 0.0035, -0.003), (r + 0.004, 0), (r + 0.0035, 0.003), (r + 0.001, 0.0055), (r - 0.004, 0.0045), (r - 0.0052, 0.002), (r - 0.0052, -0.002), (r - 0.004, -0.0045)], brass, 72)
    y0 = 0.075 - r - 0.002
    with group((0, y0, 0.0062), rot=(pi / 2, 0, 0)):
        lathe(0, 0, 0, [(0, -0.002), (0.0052, -0.002), (0.0062, 0.004), (0.0046, 0.008), (0.0046, 0.014), (0.0074, 0.018), (0.0078, 0.024), (0.0066, 0.028), (0, 0.028)], brass, 32)
        lathe(0, 0, 0.0275, [(0, 0), (0.0062, 0), (0.0072, 0.004), (0.0062, 0.012), (0.0076, 0.034), (0.0086, 0.056), (0.0078, 0.075), (0.0056, 0.084), (0.0062, 0.088), (0.0046, 0.094), (0, 0.0955)], ebony, 32)


def rocker_blotter(lines=(), length=0.145, width=0.07, R=0.17):
    """A desk blotter: a curved block faced with blotting paper, a knob on
    top. `lines` are what it last blotted, printed backwards on its face the
    way ink comes off a page: only a mirror puts them right."""
    half = length / 2
    arc = lambda x: R - (R * R - x * x) ** 0.5
    top = 0.036
    n = 24
    xs = [-half + length * i / n for i in range(n + 1)]
    # The wooden block, flat on top and curved below.
    rings = []
    for x in xs:
        z = arc(x) + 0.003
        rings.append([(x, -width / 2, z), (x, width / 2, z), (x, width / 2, top), (x, -width / 2, top)])
    grained(loft(rings, ebony, smooth=False, name="Blotter block"))
    paper_rings = []
    for x in xs:
        z = arc(x)
        paper_rings.append([(x, -width / 2 + 0.001, z), (x, width / 2 - 0.001, z), (x, width / 2 - 0.001, z + 0.0031), (x, -width / 2 + 0.001, z + 0.0031)])
    loft(paper_rings, blotting, smooth=False, name="Blotting paper")
    # Clips that hold the paper at both ends, and the top board.
    for s in (-1, 1):
        box(s * (half - 0.002), 0, arc(half) + 0.006, 0.006, width + 0.002, 0.013, brass, 0.0012)
    box(0, 0, top + 0.004, length + 0.006, width + 0.006, 0.008, ebony, 0.002)
    box(0, 0, top + 0.0085, length - 0.012, width - 0.012, 0.002, brass, 0.0006)
    lathe(0, 0, top + 0.009, [(0, 0), (0.014, 0), (0.0145, 0.002), (0.008, 0.006), (0.0068, 0.013), (0.013, 0.02), (0.0165, 0.028), (0.0145, 0.036), (0.008, 0.0405), (0, 0.0415)], ebony, 40)
    ring(0, 0, top + 0.0105, 0.0145, 0.0012, brass, n=40)
    # Lines run across the block, so each lies level on its curve.
    pitch = 0.0235
    for k, line in enumerate(lines):
        x = (k - (len(lines) - 1) / 2) * pitch
        lean = x / R
        with group((x, 0, arc(x) - 0.00022), rot=(0, -lean, 0)):
            # Seen from below. Turned this way round, not mirrored by the turn:
            # scale -1 across the line is what makes it read backwards.
            with group(rot=(0, 0, pi / 2), scale=(1, 1, 1)):
                text(line, 0, 0, 0, 0.0148, blot_ink, "Serif-Italic", rot=up, spacing=1.0)


def shaving_mirror(r=0.078):
    """A round swivel mirror on a nickel stand, front toward -Y. The silvered
    glass (radius r - 0.006, centre 0, -0.0062, 0.176, upright) is the game's."""
    lathe(0, 0, 0, [(0, 0), (0.058, 0), (0.0605, 0.003), (0.059, 0.007), (0.05, 0.0105), (0.03, 0.014), (0.0125, 0.021), (0.0075, 0.03), (0.0062, 0.05), (0.0085, 0.054), (0.0085, 0.058), (0.006, 0.062), (0.006, 0.078), (0, 0.078)], nickel, 64)
    # The yoke that carries the glass by two thumb screws.
    z = 0.176
    q = r + 0.0125
    swept([(q * sin(a), 0, z - q * cos(a)) for a in (pi * (k / 24 - 0.5) for k in range(25))], 0.0036, nickel, 14)
    ball(0, 0, z - q, 0.0085, 0.0085, 0.0075, nickel)
    for s in (-1, 1):
        cyl(s * (r + 0.008), 0, z, 0.0042, 0.016, nickel, side, n=20)
        with group((s * (q + 0.0075), 0, z), rot=(0, s * pi / 2, 0)):
            lathe(0, 0, -0.004, [(0, 0), (0.0075, 0), (0.0088, 0.002), (0.0088, 0.006), (0.0072, 0.0085), (0, 0.0095)], nickel, 28)
    with group((0, 0, z), rot=flat):
        lathe(0, 0, 0, [(r - 0.0065, 0.0058), (r - 0.004, 0.008), (r, 0.0085), (r + 0.0032, 0.0055), (r + 0.004, 0), (r + 0.0025, -0.005), (r - 0.004, -0.007), (0, -0.0072), (0, -0.006), (r - 0.0065, -0.0055), (r - 0.0065, 0.0058)], nickel, 80)


def sample_bar(stamp=("GUNMETAL", "7 LB")):
    """A small cast ingot with a maker's stamp in its top, long side to -Y."""
    l, w, h, t = 0.15, 0.062, 0.046, 0.009
    r = lambda k: rrect(l - 2 * t * k, w - 2 * t * k, 0.006, 5, h * k)
    rows = [rrect(l - 0.003, w - 0.003, 0.005, 5, 0), rrect(l, w, 0.006, 5, 0.0018)]
    rows += [r(k) for k in (0.3, 0.6, 0.93)]
    rows += [rrect(l - 2 * t - 0.004, w - 2 * t - 0.004, 0.005, 5, h), rrect(l - 2 * t - 0.018, w - 2 * t - 0.012, 0.004, 5, h - 0.0012)]
    loft(rows, gunmetal, name="Cast bar")
    with group((0, 0, h - 0.0011)):
        for dx, dy, bw, bd in ((0, 0.0125, 0.086, 0.0008), (0, -0.0125, 0.086, 0.0008), (0.043, 0, 0.0008, 0.0258), (-0.043, 0, 0.0008, 0.0258)):
            box(dx, dy, 0, bw, bd, 0.0006, ink, 0)
        text(stamp[0], 0, 0.0052, 0.0004, 0.0125, ink, "Serif-Bold", rot=up)
        text(stamp[1], 0, -0.0062, 0.0004, 0.0098, ink, "Serif-Bold", rot=up)


def brass_weight(pounds=1):
    """A shop's bell weight, its size true to its load (brass, 8.4 g/cc)."""
    r = 0.0235 * pounds ** (1 / 3)
    h = r * 1.42
    lathe(0, 0, 0, [(0, 0), (r - 0.0012, 0), (r, 0.0015), (r, h * 0.62), (r - 0.0012, h * 0.68), (r * 0.72, h * 0.86), (r * 0.42, h * 0.95), (r * 0.27, h * 1.0), (r * 0.24, h * 1.1), (r * 0.4, h * 1.18), (r * 0.46, h * 1.28), (r * 0.4, h * 1.38), (r * 0.2, h * 1.43), (0, h * 1.44)], weight_brass, 64)
    ring(0, 0, h * 0.6, r, 0.0007, aged, n=56)
    text(str(pounds), 0, -r - 0.0002, h * 0.33, r * 0.6, ink, "Serif-Bold")


def scale_base():
    """The fixed half of a counter balance: plinth, pillar and pointer card.
    The beam turns about (0, -0.016, 0.33)."""
    box(0, 0, 0.012, 0.17, 0.17, 0.024, ebony, 0.004)
    box(0, 0, 0.035, 0.148, 0.148, 0.024, wood, 0.004)
    for sx in (-1, 1):
        for sy in (-1, 1):
            lathe(sx * 0.068, sy * 0.068, -0.0, [(0, 0), (0.008, 0), (0.009, 0.002), (0.009, 0.004), (0, 0.004)], brass, 20)
    lathe(0, 0, 0.047, [(0, 0), (0.037, 0), (0.037, 0.005), (0.031, 0.008), (0.019, 0.018), (0.0115, 0.034), (0.0098, 0.12), (0.0125, 0.127), (0.0125, 0.133), (0.0098, 0.14), (0.0082, 0.262), (0.0125, 0.27), (0.0125, 0.276), (0.008, 0.28), (0, 0.282)], brass, 48)
    # The fork the knife edge rests in, and a finial over it.
    for s in (-1, 1):
        box(s * 0.0072, -0.009, 0.334, 0.003, 0.03, 0.03, brass, 0.0008)
    lathe(0, 0, 0.329, [(0, 0), (0.007, 0), (0.009, 0.004), (0.005, 0.01), (0.0075, 0.018), (0.005, 0.026), (0, 0.029)], brass, 28)
    # An ivory card behind the pointer's tip.
    with group((0, -0.0135, 0.17), rot=flat):
        plate([(x, -0.018 + 0.0016 * (1 - (x / 0.034) ** 2)) for x in (-0.034, -0.017, 0, 0.017, 0.034)] + [(0.034, 0.012), (-0.034, 0.012)], 0.0014, ivory, bevel=0.0003)
        for k in range(-5, 6):
            box(k * 0.0054, -0.006, 0.0016, 0.0006, 0.009 if k % 5 else 0.014, 0.0003, ink, 0)
    text("TO WEIGH 14 LB", 0, -0.0744, 0.0355, 0.0112, gold, "Serif-Bold", spacing=1.12)


def scale_beam():
    """The beam alone, its knife edge at the origin. Pans hang from
    (+-0.19, 0, -0.006)."""
    with group(rot=flat):
        plate(spline([(-0.194, 0.0), (-0.11, 0.015), (-0.03, 0.021), (0, 0.027), (0.03, 0.021), (0.11, 0.015), (0.194, 0.0), (0.194, -0.007), (0.11, -0.003), (0, -0.011), (-0.11, -0.003), (-0.194, -0.007)], 5), 0.0048, weight_brass, holes=[[(x + 0.026 * cos(a) * s, 0.006 + 0.0042 * sin(a)) for a in (k * tau / 18 for k in range(18))] for x, s in ((-0.06, 1), (0.06, 1))], bevel=0.001)
    with group((0, -0.0055, 0), rot=flat):
        plate([(-0.0024, -0.008), (0.0024, -0.008), (0.0007, -0.165), (-0.0007, -0.165)], 0.0016, weight_brass, bevel=0.0003)
    cyl(0, 0.001, 0, 0.0036, 0.026, steel, flat, n=20)
    for s in (-1, 1):
        ring(s * 0.19, -0.0024, -0.006, 0.0066, 0.0013, steel, flat, n=24)


def scale_pan(r=0.1, drop=0.27):
    """One pan on its three chains. Hangs from the origin; a load rests at
    z = -drop + 0.004."""
    ring(0, 0, -0.0075, 0.0055, 0.0011, weight_brass, side, n=20)
    for k in range(3):
        a = k * tau / 3 + pi / 2
        end = Vector((r * 0.97 * cos(a), r * 0.97 * sin(a), -drop + 0.0142))
        start = Vector((0.003 * cos(a), 0.003 * sin(a), -0.013))
        links = 26
        d = (end - start) / links
        turn = d.to_track_quat("Z", "Y").to_euler()
        for j in range(links):
            p = start + d * (j + 0.5)
            with group(p, rot=turn):
                with group(rot=(0, 0, j % 2 * pi / 2)):
                    swept([(0.0016 * cos(q), 0, 0.0046 * sin(q)) for q in (i * tau / 10 for i in range(11))], 0.00048, weight_brass, 5)
        ball(*end, 0.0022, 0.0022, 0.0022, weight_brass)
    lathe(0, 0, -drop, [(0, 0.001), (r * 0.78, 0.001), (r * 0.9, 0.004), (r * 0.975, 0.0095), (r, 0.0135), (r + 0.0012, 0.0147), (r - 0.0008, 0.0157), (r * 0.955, 0.0105), (r * 0.885, 0.0062), (r * 0.775, 0.0038), (0, 0.0036)], weight_brass, 72)


# --- The Last Lesson --------------------------------------------------------------
def horseshoe_magnet():
    """A classroom magnet lying flat, poles toward -Y, with its keeper bar."""
    R, w, t = 0.033, 0.0095, 0.0115
    path = [(-R, -0.062)] + [(-R, -0.05 + 0.05 * k / 4) for k in range(5)]
    path += [(-R * cos(a), R * sin(a)) for a in (pi * k / 22 for k in range(1, 22))]
    path += [(R, -0.05 * k / 4) for k in range(5)] + [(R, -0.062)]

    def leg(points, m, grow=0.0):
        rings = []
        for i, p in enumerate(points):
            a, b = Vector(points[max(i - 1, 0)]), Vector(points[min(i + 1, len(points) - 1)])
            d = (b - a).normalized()
            n = Vector((-d.y, d.x))
            q = Vector(p)
            hw, ht, c = w + grow, t / 2 + grow, 0.0022
            prof = [(-hw + c, -ht), (hw - c, -ht), (hw, -ht + c), (hw, ht - c), (hw - c, ht), (-hw + c, ht), (-hw, ht - c), (-hw, -ht + c)]
            rings.append([(q.x + n.x * u, q.y + n.y * u, t / 2 + v) for u, v in prof])
        loft(rings, m, name="Magnet")

    leg(path, magnet_red)
    # Bare steel poles.
    for s in (-1, 1):
        box(s * R, -0.0695, t / 2, 2 * w - 0.0006, 0.018, t - 0.0006, steel, 0.0014)
    box(0, -0.0845, t / 2, 2 * (R + w) - 0.002, 0.0115, 0.0095, iron, 0.0016)
    for s, c in ((-1, "N"), (1, "S")):
        text(c, s * R, -0.044, t + 0.0003, 0.011, ivory, "Sans-Bold", rot=up)


def twine_ball(r=0.041, seed=4):
    """A ball of jute twine with a loose end."""
    rng = Random(seed)
    ball(0, 0, r, r * 0.955, r * 0.955, r * 0.955, jute)
    for k in range(34):
        axis = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 1))).normalized()
        a = axis.orthogonal().normalized()
        b = axis.cross(a)
        off = rng.uniform(-0.5, 0.5)
        pts = []
        R = r * rng.uniform(0.965, 1.0)
        for i in range(37):
            q = i / 36 * tau
            c = off + 0.05 * sin(q * 2 + k)
            s = (1 - c * c) ** 0.5
            p = (a * cos(q) + b * sin(q)) * s + axis * c
            pts.append(tuple(p * R + Vector((0, 0, r))))
        swept(pts, 0.0013, jute, 6)
    swept(spline([(r * 0.75, -r * 0.5, r * 0.9), (r * 1.1, -r * 0.7, r * 0.35), (r * 1.35, -r * 0.8, 0.0016), (r * 1.9, -r * 0.5, 0.0014), (r * 2.3, -r * 0.9, 0.0014)], 8, False), 0.0013, jute, 8)


def tagged_key(label="W. P."):
    """A steel padlock key on a loop of string with a card tag, lying flat."""
    z = 0.0022
    with group((0, 0, z)):
        ring(0, 0.021, 0, 0.0085, 0.0018, iron, n=36)
        cyl(0, -0.009, 0, 0.0021, 0.043, iron, flat, n=18)
        box(0.0048, -0.0255, 0, 0.0078, 0.0085, 0.0018, iron, 0.0003)
        box(0.0066, -0.0255, 0, 0.0046, 0.002, 0.0022, iron, 0.0002)
        ring(0, 0.0095, 0, 0.0027, 0.0011, iron, flat, n=20)
    tube([(0.0, 0.029, 0.003), (0.01, 0.04, 0.0014), (0.024, 0.041, 0.0014), (0.034, 0.034, 0.0022)], 0.0007, linen, bezier=True)
    with group((0.052, 0.026, 0), rot=(0, 0, -0.32)):
        plate([(-0.023, -0.0045), (-0.0175, -0.0105), (0.021, -0.0105), (0.021, 0.0105), (-0.0175, 0.0105), (-0.023, 0.0045)], 0.0009, tag_board, bevel=0.0001)
        ring(-0.0165, 0, 0.0011, 0.0026, 0.0007, aged, n=20)
        text(label, 0.0035, 0, 0.00112, 0.0108, ink, "Serif-Italic", rot=up)


def dinner_pail():
    """A child's lunch pail, its lid held by a hasp and small padlock. The
    lid is a part of its own (dinner_pail_lid)."""
    w, d, h = 0.19, 0.125, 0.108
    rows = [rrect(w - 0.012, d - 0.012, 0.028, 7, 0.0015), rrect(w - 0.002, d - 0.002, 0.032, 7, 0.0), rrect(w, d, 0.033, 7, 0.004)]
    rows += [rrect(w, d, 0.033, 7, z) for z in (0.03, 0.032, 0.034, 0.075, 0.077, 0.079, h - 0.003)]
    for k, grow in ((3, 0.0), (4, 0.0016), (5, 0.0), (6, 0.0), (7, 0.0016), (8, 0.0)):
        z = rows[k][0][2]
        rows[k] = rrect(w + 2 * grow, d + 2 * grow, 0.033 + grow, 7, z)
    rows += [rrect(w, d, 0.033, 7, h), rrect(w - 0.003, d - 0.003, 0.0315, 7, h), rrect(w - 0.004, d - 0.004, 0.031, 7, h - 0.004), rrect(w - 0.004, d - 0.004, 0.031, 7, 0.006), rrect(w - 0.02, d - 0.02, 0.024, 7, 0.004)]
    loft(rows, pail_blue, name="Pail")
    # The hasp's lower half and the ears for the bail.
    box(0, -d / 2 - 0.002, 0.083, 0.02, 0.0024, 0.03, steel, 0.0006)
    ring(0, -d / 2 - 0.0068, 0.092, 0.005, 0.0011, steel, side, n=24)
    for s in (-1, 1):
        cyl(s * (w / 2 + 0.002), 0, h - 0.02, 0.0075, 0.004, steel, side, n=24)


def dinner_pail_lid():
    """The pail's lid, its back edge at the origin (hinge along X)."""
    w, d = 0.196, 0.131
    c = -d / 2
    rows = [rrect(w - 0.003, d - 0.003, 0.0335, 7, -0.011, 0, c), rrect(w, d, 0.0345, 7, -0.011, 0, c), rrect(w, d, 0.0345, 7, 0.002, 0, c), rrect(w - 0.004, d - 0.004, 0.033, 7, 0.0045, 0, c), rrect(w - 0.026, d - 0.026, 0.024, 7, 0.0065, 0, c), rrect(w - 0.032, d - 0.032, 0.021, 7, 0.0052, 0, c)]
    loft(rows, pail_blue, name="Pail lid")
    under = [rrect(w - 0.004, d - 0.004, 0.0325, 7, -0.0108, 0, c), rrect(w - 0.005, d - 0.005, 0.032, 7, 0.001, 0, c)]
    loft(under[::-1], pail_blue, cap=(True, False), name="Pail lid inside")
    # Bail handle, folded flat, and the hasp's strap.
    tube([(-0.056, c + 0.004, 0.007), (-0.056, c - 0.012, 0.0145), (-0.03, c - 0.018, 0.0155), (0.03, c - 0.018, 0.0155), (0.056, c - 0.012, 0.0145), (0.056, c + 0.004, 0.007)], 0.0024, steel)
    cyl(0, c - 0.018, 0.0155, 0.0058, 0.058, wood, side, n=24, b=0.002)
    for s in (-1, 1):
        box(s * 0.056, c + 0.004, 0.0066, 0.012, 0.016, 0.0024, steel, 0.0006)
    box(0, -d - 0.0015, -0.011, 0.0165, 0.0022, 0.03, steel, 0.0006)
    text("W. PRUITT", 0, c + 0.034, 0.0055, 0.0135, ivory, "Sans-Bold", rot=up)


def small_padlock():
    """The pail's padlock. Its shackle's top is at the origin."""
    swept(spline([(-0.0075, 0, -0.019), (-0.0075, 0, -0.008), (-0.005, 0, -0.002), (0, 0, 0), (0.005, 0, -0.002), (0.0075, 0, -0.008), (0.0075, 0, -0.019)], 6, False), 0.0017, steel, 12)
    box(0, 0, -0.0295, 0.026, 0.0105, 0.0225, brass, 0.0022)
    cyl(0, -0.0055, -0.0285, 0.0036, 0.001, aged, flat, n=24)
    box(0, -0.0062, -0.0305, 0.0012, 0.0008, 0.0055, ink, 0)


def chalk_eraser():
    """A blackboard eraser, felt side down, grey with dust."""
    for k in range(7):
        box(-0.054 + 0.018 * k, 0, 0.0085, 0.0168, 0.049, 0.017, chalk_felt, 0.0018)
    for k in range(7):
        box(-0.054 + 0.018 * k, 0, 0.0013, 0.0172, 0.0494, 0.0026, chalk_dust, 0.0008)
    box(0, 0, 0.0215, 0.129, 0.051, 0.0095, wood, 0.0035)
    box(0, 0, 0.0272, 0.112, 0.036, 0.0025, wood, 0.001)


def marble_bag(m=None):
    """A drawstring bag of marbles."""
    cloth = m or material("Marble bag tarpaulin", "7b3b33", 0.9, speckle=40, micro=260)
    n = 40
    rings = []
    for z, r, lump in ((0, 0.02, 0), (0.002, 0.031, 0.05), (0.012, 0.039, 0.09), (0.027, 0.04, 0.1), (0.041, 0.031, 0.08), (0.05, 0.017, 0.1), (0.0545, 0.0105, 0.12), (0.06, 0.014, 0.22), (0.068, 0.02, 0.25), (0.0705, 0.021, 0.25)):
        rings.append([((r * (1 + lump * noise.noise(Vector((cos(a) * 2.2, sin(a) * 2.2, z * 60))) + (lump * 0.5 * cos(9 * a) if z > 0.045 else 0))) * cos(a), (r * (1 + lump * noise.noise(Vector((cos(a) * 2.2, sin(a) * 2.2, z * 60))) + (lump * 0.5 * cos(9 * a) if z > 0.045 else 0))) * sin(a), z) for a in (k * tau / n for k in range(n))])
    loft(rings, cloth, cap=(True, False), name="Marble bag")
    ring(0, 0, 0.0545, 0.0112, 0.0014, jute, n=30)
    ring(0, 0, 0.0565, 0.0112, 0.0013, jute, n=30)
    tube([(0.011, -0.002, 0.056), (0.026, -0.012, 0.045), (0.037, -0.022, 0.022), (0.05, -0.024, 0.0015), (0.066, -0.018, 0.0013)], 0.0012, jute, bezier=True)


# --- The Ghost Print Job ------------------------------------------------------------
def camp_lantern():
    """A battery lantern: rubber foot, four guards and a cap with a bail. The
    clear globe (radius 0.041 between z = 0.062 and 0.152) and its glow are
    the game's. The battery door faces -Y."""
    lathe(0, 0, 0, [(0, 0), (0.054, 0), (0.0565, 0.003), (0.0565, 0.011), (0.055, 0.0135), (0, 0.0135)], soft_black, 64)
    lathe(0, 0, 0.0132, [(0, 0), (0.0535, 0), (0.0535, 0.034), (0.051, 0.0415), (0.0445, 0.0468), (0.0445, 0.0488), (0, 0.0488)], lantern_body, 72)
    lathe(0, 0, 0, [(0, 0.1525), (0.0445, 0.1525), (0.0445, 0.155), (0.0515, 0.16), (0.053, 0.1665), (0.0485, 0.1755), (0.034, 0.1825), (0.018, 0.1855), (0, 0.186)], lantern_body, 72)
    ring(0, 0, 0.1575, 0.0502, 0.0016, soft_black, n=64)
    for k in range(4):
        a = pi / 4 + k * pi / 2
        swept([(q * cos(a), q * sin(a), z) for q, z in ((0.0475, 0.058), (0.0495, 0.072), (0.0502, 0.107), (0.0495, 0.142), (0.0475, 0.158))], 0.0032, clear_grey, 12)
    # A pillar of lamps up the middle.
    lathe(0, 0, 0.062, [(0, 0), (0.0095, 0), (0.0095, 0.066), (0.012, 0.07), (0.012, 0.074), (0, 0.075)], clear_grey, 32)
    for j in range(5):
        for k in range(6):
            a = k * tau / 6
            with group((0.0096 * cos(a), 0.0096 * sin(a), 0.07 + 0.0115 * j), rot=(0, 0, a)):
                box(0, 0, 0, 0.0014, 0.0052, 0.0052, ivory, 0.0004)
    # Bail.
    for s in (-1, 1):
        cyl(s * 0.0528, 0, 0.1665, 0.0062, 0.005, soft_black, side, n=24)
    swept(spline([(-0.054, 0, 0.1665), (-0.0525, 0, 0.196), (-0.036, 0, 0.222), (0, 0, 0.2315), (0.036, 0, 0.222), (0.0525, 0, 0.196), (0.054, 0, 0.1665)], 8, False), 0.0024, steel, 12)
    swept(spline([(-0.027, 0, 0.2265), (0, 0, 0.2315), (0.027, 0, 0.2265)], 8, False), 0.0062, soft_black, 16)
    # Switch and battery door.
    cyl(0, 0.0545, 0.036, 0.0075, 0.005, soft_black, flat, n=28)
    with group((0, -0.0522, 0.034)):
        box(0, 0, 0, 0.037, 0.0052, 0.027, soft_black, 0.0022)
        for k in range(4):
            box(0, -0.003, -0.0068 + 0.0045 * k, 0.018, 0.0012, 0.0016, clear_grey, 0.0004)


def battery_d():
    """A D cell standing on end: 34 mm across and 61 mm tall."""
    r = 0.0168
    lathe(0, 0, 0, [(0, 0.0003), (r - 0.003, 0.0003), (r - 0.0014, 0.0), (r - 0.0002, 0.0012), (r, 0.003), (r, 0.0585), (r - 0.0014, 0.0597), (r - 0.0036, 0.0588), (0, 0.0588)], cell_body, 56)
    lathe(0, 0, 0, [(r - 0.0001, 0.04), (r + 0.00015, 0.04), (r + 0.00015, 0.0584), (r - 0.0001, 0.0584)], cell_gold, 56)
    lathe(0, 0, 0.0588, [(0, 0), (0.0125, 0), (0.0125, 0.0004), (0.0052, 0.0006), (0.0048, 0.0024), (0.0036, 0.0028), (0, 0.0028)], nickel, 40)
    text("D", 0, -r - 0.0002, 0.021, 0.02, ivory, "Sans-Bold")
    text("1.5 V", 0, -r - 0.0002, 0.0095, 0.0056, ivory, "Sans-Regular")
    text("+", 0, -r - 0.0003, 0.0492, 0.013, ivory, "Sans-Bold")


def stapler():
    """A full-strip desk stapler, its nose toward -X."""
    rows = []
    for x, w, z0, z1 in ((-0.09, 0.024, 0.001, 0.0055), (-0.0875, 0.03, 0, 0.007), (-0.05, 0.035, 0, 0.0075), (0.05, 0.036, 0, 0.0085), (0.078, 0.034, 0, 0.012), (0.083, 0.028, 0.001, 0.011)):
        rows.append([(x, y, (z0 + z1) / 2 + z) for y, z in ((p[0], p[1]) for p in rrect(w, z1 - z0, 0.0024, 4))])
    loft(rows, soft_black, name="Stapler foot")
    box(-0.074, 0, 0.0082, 0.014, 0.012, 0.0016, nickel, 0.0004)
    with group((0.07, 0, 0.022), rot=(0, 0.115, 0)):
        box(-0.072, 0, 0.0022, 0.156, 0.0155, 0.0105, nickel, 0.001)
        rows = []
        for x, w, z0, z1 in ((-0.158, 0.018, 0.007, 0.0135), (-0.1545, 0.0215, 0.0035, 0.0175), (-0.12, 0.024, 0.004, 0.0225), (-0.05, 0.025, 0.004, 0.0245), (0.0, 0.025, -0.001, 0.021), (0.013, 0.022, -0.006, 0.014), (0.0155, 0.018, -0.004, 0.0105)):
            rows.append([(x, y, (z0 + z1) / 2 + z) for y, z in ((p[0], p[1]) for p in rrect(w, z1 - z0, 0.0048, 5))])
        loft(rows, stapler_grey, name="Stapler arm")
        box(-0.148, 0, 0.0015, 0.0075, 0.0205, 0.0125, nickel, 0.001)
    for s in (-1, 1):
        cyl(0.066, s * 0.0125, 0.0215, 0.0048, 0.0032, nickel, flat, n=24)
        box(0.066, s * 0.0108, 0.0145, 0.018, 0.0014, 0.017, nickel, 0.0005)


def tape_dispenser():
    """A weighted desk tape dispenser, its cutter toward -X."""
    outline = spline([(-0.066, 0.0), (0.05, 0.0), (0.066, 0.008), (0.068, 0.03), (0.056, 0.055), (0.03, 0.062), (0.006, 0.05), (-0.012, 0.03), (-0.04, 0.0245), (-0.064, 0.03), (-0.073, 0.027), (-0.072, 0.008)], 5)
    for s in (-1, 1):
        with group((0, s * 0.0145 + 0.0025, 0), rot=flat):
            plate([(x, z) for x, z in outline], 0.005, stapler_grey, bevel=0.0014)
    box(-0.003, 0, 0.0075, 0.125, 0.026, 0.014, stapler_grey, 0.002)
    with group((0.031, 0, 0.0335), rot=flat):
        lathe(0, 0, 0, [(0.0128, -0.0095), (0.0295, -0.0095), (0.0295, 0.0095), (0.0128, 0.0095), (0.0128, -0.0095)], tape_clear, 64)
        lathe(0, 0, 0, [(0, -0.0112), (0.0125, -0.0112), (0.0128, -0.01), (0.0128, 0.01), (0.0125, 0.0112), (0, 0.0112)], clear_grey, 48)
    mesh("Tape", [(0.026, -0.0092, 0.0627), (0.026, 0.0092, 0.0627), (-0.066, 0.0092, 0.0328), (-0.066, -0.0092, 0.0328), (0.026, -0.0092, 0.0625), (0.026, 0.0092, 0.0625), (-0.066, 0.0092, 0.0326), (-0.066, -0.0092, 0.0326)], [(0, 1, 2, 3), (7, 6, 5, 4)], tape_clear)
    with group((-0.0705, 0, 0.0305), rot=(0, 0.35, 0)):
        box(0, 0, 0, 0.0085, 0.021, 0.0012, nickel, 0.0003)
        for k in range(11):
            box(-0.0048, -0.0095 + 0.0019 * k, 0.0004, 0.0013, 0.0011, 0.0009, nickel, 0, rot=(0, 0, pi / 4))


def coffee_mug(glaze=None, words=""):
    """A straight-sided stoneware mug, empty."""
    r, h = 0.0415, 0.096
    glaze = glaze or mug_glaze
    lathe(0, 0, 0, [(0, 0.0028), (r - 0.009, 0.0028), (r - 0.008, 0), (r - 0.0045, 0), (r - 0.001, 0.0035), (r, 0.009), (r, h - 0.003), (r - 0.0016, h)], glaze, 72)
    lathe(0, 0, 0, [(r - 0.0016, h), (r - 0.0036, h - 0.0012), (r - 0.0042, h - 0.004), (r - 0.0042, 0.012), (r - 0.009, 0.0062), (0, 0.0058)], mug_inside, 72)
    path = spline([(r - 0.003, 0, h - 0.018), (r + 0.014, 0, h - 0.0145), (r + 0.0285, 0, h - 0.0285), (r + 0.0295, 0, h - 0.047), (r + 0.0185, 0, 0.027), (r - 0.003, 0, 0.0195)], 7, False)
    rings = []
    P = [Vector(p) for p in path]
    for i, p in enumerate(P):
        d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        n = Vector((d.z, 0, -d.x))
        rings.append([tuple(p + n * 0.0042 * cos(q) + Vector((0, 0.0072 * sin(q), 0))) for q in (k * tau / 16 for k in range(16))])
    loft(rings, glaze, name="Mug handle")
    for k, line in enumerate(words.split("|") if words else ()):
        text(line, 0, -r - 0.0003, h * 0.62 - 0.0165 * k, 0.0128, mug_inside, "Sans-Bold")


def rubber_duck():
    """A yellow bath duck: every media center has one by the keyboard."""
    skin = material("Duck lacquer", "e0a816", 0.4, coat=0.3)
    beak = material("Duck beak lacquer", "cf5a1a", 0.42, coat=0.3)
    n = 28
    rings = []
    for x, w, z0, z1 in ((-0.031, 0.004, 0.026, 0.0295), (-0.028, 0.02, 0.014, 0.0305), (-0.021, 0.038, 0.004, 0.031), (-0.008, 0.049, 0.0, 0.0315), (0.008, 0.049, 0.0, 0.031), (0.02, 0.037, 0.0035, 0.0285), (0.0275, 0.018, 0.0095, 0.0245), (0.0305, 0.004, 0.0165, 0.0195)):
        rings.append([(x, w / 2 * cos(a), (z0 + z1) / 2 + (z1 - z0) / 2 * sin(a)) for a in (k * tau / n for k in range(n))])
    loft(rings, skin, name="Duck")
    ball(0.0125, 0, 0.0415, 0.0162, 0.0155, 0.0158, skin, n=32)
    ball(0.0288, 0, 0.0392, 0.0068, 0.0076, 0.0022, beak, n=20)
    ball(0.0278, 0, 0.0372, 0.005, 0.006, 0.0016, beak, n=20)
    for s in (-1, 1):
        ball(0.0238, s * 0.0085, 0.0455, 0.0024, 0.002, 0.0027, ink, n=16)
        with group((-0.006, s * 0.0215, 0.0205), rot=(0, 0.25, 0)):
            ball(0, 0, 0, 0.0145, 0.0055, 0.0088, skin, n=24)


# --- Afterlight ------------------------------------------------------------------
def gas_lamp(letter="A"):
    """A discharge lamp on a bakelite foot with a carrying ring. The glowing
    tube (radius 0.0085, z = 0.036 to 0.128) is the game's."""
    lathe(0, 0, 0, [(0, 0), (0.031, 0), (0.0325, 0.002), (0.0325, 0.011), (0.03, 0.0145), (0.0165, 0.019), (0.0145, 0.026), (0.0145, 0.034), (0, 0.034)], bakelite, 56)
    ring(0, 0, 0.0062, 0.0325, 0.0009, nickel, n=56)
    lathe(0, 0, 0, [(0, 0.13), (0.0125, 0.13), (0.0135, 0.132), (0.0135, 0.142), (0.0105, 0.146), (0, 0.1465)], nickel, 40)
    for s in (-1, 1):
        cyl(s * 0.0175, 0, 0.082, 0.0014, 0.108, nickel, n=14)
        ball(s * 0.0175, 0, 0.136, 0.0026, 0.0026, 0.0026, nickel, n=16)
        box(s * 0.0155, 0, 0.1385, 0.0065, 0.0046, 0.0022, nickel, 0.0005)
    ring(0, 0, 0.1555, 0.0095, 0.0014, nickel, flat, n=32)
    for s in (-1, 1):
        cyl(s * 0.0092, 0.0, -0.0015, 0.0022, 0.004, brass, n=16)
    box(0, -0.0318, 0.0062, 0.0155, 0.0018, 0.0085, ivory, 0.0004)
    text(letter, 0, -0.0329, 0.0062, 0.0078, ink, "Sans-Bold")


def lamp_holder():
    """The test stand's socket: a heavy foot, two springs and a switch, with
    a shelf in front for a card. A lamp stands at (0, 0.012, 0.03)."""
    box(0, 0, 0.0135, 0.21, 0.15, 0.027, bench_enamel, 0.004)
    box(0, 0.012, 0.0285, 0.086, 0.086, 0.004, bakelite, 0.0015)
    ring(0, 0.012, 0.0305, 0.0345, 0.0016, brass, n=48)
    for s in (-1, 1):
        cyl(s * 0.0092, 0.012, 0.0299, 0.0032, 0.0022, brass, n=18)
        lathe(s * 0.082, 0.048, 0.027, [(0, 0), (0.007, 0), (0.0075, 0.003), (0.0052, 0.006), (0.0052, 0.011), (0.0072, 0.0125), (0.0072, 0.0185), (0, 0.0195)], bakelite, 28)
    # A ledge with a lip that a card leans on.
    box(0, -0.0655, 0.0305, 0.17, 0.012, 0.008, bench_enamel, 0.0015)
    box(0, -0.0735, 0.0345, 0.17, 0.0035, 0.0155, bench_enamel, 0.0012)
    cyl(0.082, -0.0755, 0.0135, 0.0062, 0.005, nickel, flat, n=28)
    bar_ = [(0.082, -0.0775, 0.0135), (0.082, -0.0865, 0.0205)]
    swept(bar_, 0.0018, nickel, 12)
    text("TEST LAMP", -0.03, -0.0752, 0.0135, 0.0098, ivory, "Sans-Bold", spacing=1.2)


def round_text(label, r, z, size, m, style="Serif-Bold", pitch=0.72):
    """Type printed round an upright tin or can of radius `r`, facing front."""
    step = size * pitch / r
    for k, ch in enumerate(label):
        a = (k - (len(label) - 1) / 2) * step
        if ch != " ":
            with group((0, 0, z), rot=(0, 0, a)):
                text(ch, 0, -r - 0.00012, 0, size, m, style)


def tea_tin():
    """An empty tea tin with a paper label and gold bands."""
    from . import boiler_room
    r = 0.05
    boiler_room.tin(r)
    for z in (0.0375, 0.0825):
        lathe(0, 0, z, [(r - 0.0004, -0.0011), (r + 0.0002, -0.0011), (r + 0.0002, 0.0011), (r - 0.0004, 0.0011)], brass, 48)
    round_text("DOCKSIDE", r, 0.0725, 0.0105, ink)
    round_text("BREAKFAST TEA", r, 0.0592, 0.0078, ink)
    round_text("ONE POUND NETT", r, 0.0465, 0.0052, ink, "Serif-Regular")


def hand_grating():
    """A diffraction grating in a brass-bound frame on a handle, lying flat.
    Its film (0.05 x 0.036, centre 0, 0.055, 0.0052) is the game's."""
    w, d, b = 0.068, 0.054, 0.0085
    with group((0, 0.055, 0)):
        for sy in (-1, 1):
            box(0, sy * (d - b) / 2, 0.0045, w, b, 0.009, bakelite, 0.0016)
        for sx in (-1, 1):
            box(sx * (w - b) / 2, 0, 0.0045, b, d - 2 * b + 0.001, 0.009, bakelite, 0.0016)
        for sx in (-1, 1):
            for sy in (-1, 1):
                cyl(sx * 0.0295, sy * 0.0228, 0.0092, 0.0021, 0.0012, brass, n=18)
        text("300 LINES / MM", 0, -0.0228, 0.00925, 0.0039, ivory, "Sans-Bold", rot=up)
    with group((0, 0.0285, 0.0046), rot=flat):
        lathe(0, 0, 0, [(0, -0.001), (0.0058, -0.001), (0.0064, 0.004), (0.0046, 0.008), (0.0046, 0.012), (0.0078, 0.017), (0.0092, 0.04), (0.0088, 0.064), (0.0064, 0.074), (0, 0.0755)], bakelite, 32)
        lathe(0, 0, 0, [(0.0044, 0.0075), (0.0056, 0.0082), (0.0056, 0.0118), (0.0044, 0.0125)], brass, 32)


# --- The Second Copy ---------------------------------------------------------------
def streak_plate(w=0.1, d=0.066):
    """An unglazed porcelain tile for testing a mineral's streak."""
    box(0, 0, 0.0035, w, d, 0.007, streak_white, 0.0012)


def bar_magnet():
    """A bar magnet, half red and half bare steel, with a finger ring."""
    box(-0.0265, 0, 0.0065, 0.053, 0.0185, 0.013, magnet_red, 0.0016)
    box(0.0265, 0, 0.0065, 0.053, 0.0185, 0.013, steel, 0.0016)
    text("N", -0.043, 0, 0.0133, 0.0115, ivory, "Sans-Bold", rot=up)
    text("S", 0.043, 0, 0.0133, 0.0115, ink, "Sans-Bold", rot=up)


def specimen_tray(names, w=0.62, d=0.2):
    """An oak tray with one felt-lined place for each named rock, a printed
    label in front of each. Places are at x = (k - (n-1)/2) * w/n, z = 0.008."""
    n = len(names)
    felt = material("Tray felt", "23402f", 0.95, speckle=50)
    box(0, 0, 0.003, w, d, 0.006, oak, 0.001)
    box(0, 0.026, 0.0072, w - 0.02, d - 0.072, 0.0018, felt, 0.0004)
    for s in (-1, 1):
        box(0, s * (d / 2 - 0.005), 0.0125, w, 0.01, 0.025, oak, 0.0016)
        box(s * (w / 2 - 0.005), 0, 0.0125, 0.01, d - 0.019, 0.025, oak, 0.0016)
    for k in range(1, n):
        box((k - n / 2) * w / n, 0.02, 0.0125, 0.007, d - 0.06, 0.0235, oak, 0.0012)
    with group((0, -d / 2 + 0.036, 0.0125), rot=(0.62, 0, 0)):
        for k, name in enumerate(names):
            x = (k - (n - 1) / 2) * w / n
            box(x, 0, 0, w / n - 0.012, 0.034, 0.0024, linen, 0.0004)
            for j, line in enumerate(name):
                text(line, x, 0.0072 - 0.0135 * j, 0.0014, 0.0115 if j == 0 else 0.0078, ink, "Serif-Bold" if j == 0 else "Serif-Regular", rot=up)


# --- Rocks for the hand -------------------------------------------------------------
def hand_rock(kind="hematite", m=None, wrap=None):
    """A broken rock to pick up and test, about 9 cm across: hematite,
    taconite, limestone, or a Lake Superior agate sawn open. `m` and `wrap`
    lay a photograph of the real stone over it (exhibits.specimen)."""
    from props.exhibits import specimen

    if kind == "hematite":
        specimen(0.043, 5, m or material("Hematite iron", "4a2a26", 0.42, 0.55, speckle=24, micro=200), wrap=wrap, detail=5, cuts=12)
    elif kind == "taconite":
        specimen(0.044, 12, m or material("Taconite slate", "34363b", 0.62, 0.2, speckle=60, micro=300), 0.78, wrap=wrap, detail=5, cuts=10)
    elif kind == "limestone":
        specimen(0.045, 31, m or material("Limestone plaster", "c9a869", 0.93, speckle=60, micro=300), 0.74, wrap=wrap, detail=5, cuts=9, worn=0.12)
    else:
        agate_half()


def agate_half(r=0.04):
    """A lake agate split across: a rind worn round, and bands of red, orange
    and white one inside the other on the polished face, which leans to -Y."""
    rind = material("Agate rind slate", "6a4636", 0.72, speckle=50)
    bands = [
        material("Agate red glaze", "6f2a1c", 0.14, coat=0.45),
        material("Agate cream glaze", "cdb795", 0.14, coat=0.45),
        material("Agate rust glaze", "93522f", 0.14, coat=0.45),
        material("Agate smoke glaze", "9a8376", 0.14, coat=0.45),
        material("Agate white glaze", "ddd2c0", 0.14, coat=0.45),
        material("Agate dark glaze", "43211a", 0.14, coat=0.45),
    ]
    n = 96

    def edge(a, k):
        # Bands copy the rim's shape near it and go their own way inside.
        q = (0.13 + 0.5 * (1 - k)) * noise.noise(Vector((cos(a) * 1.3, sin(a) * 1.3, 4 + (1 - k) * 0.5)))
        q += (0.03 + 0.12 * (1 - k)) * noise.noise(Vector((cos(a) * 3.4, sin(a) * 3.4, 9 + (1 - k) * 0.7)))
        return k * (1 + q) * (1 - 0.13 * sin(a) ** 2)

    with group((0, 0, r * 0.86), rot=(pi / 2 - 0.5, 0, 0)):
        rings = []
        for j in range(15):
            t = j / 14 * pi / 2
            s, z = cos(t) ** 0.8, -r * 0.95 * sin(t)
            rings.append([(1.17 * r * s * edge(a, 1) * cos(a) * (1 + 0.03 * noise.noise(Vector((cos(a) * 3, sin(a) * 3, z * 90)))), r * s * edge(a, 1) * sin(a), z) for a in (i * tau / n for i in range(n))][::-1])
        loft(rings[:-1] + [[(0.02 * x, 0.02 * y, z) for x, y, z in rings[-1]]], rind, name="Agate rind")
        k, j, rng = 0.965, 0, Random(8)
        while k > 0.07:
            z = 0.00002 + 0.00005 * j
            # The bands close in on a point off to one side.
            off, up_ = 0.012 * (0.965 - k), -0.007 * (0.965 - k)
            loft([[(1.17 * r * edge(a, k) * cos(a) + off, r * edge(a, k) * sin(a) + up_, zz) for a in (i * tau / n for i in range(n))] for zz in (z - 0.00005, z)], bands[(5, 0, 3, 0, 2, 1, 2, 4, 3, 4, 1, 0, 2, 0, 5, 3)[j % 16]], smooth=False, name="Agate band")
            k -= rng.choice((0.012, 0.018, 0.018, 0.028, 0.04, 0.065))
            j += 1


def touch_table(w=1.1, d=0.56, h=0.8, title="PLEASE TOUCH"):
    """An oak table that says it may be touched, for things a visitor picks up."""
    from studio import dark

    box(0, 0, h - 0.0175, w, d, 0.035, oak, 0.004)
    for s in (-1, 1):
        box(0, s * (d / 2 - 0.045), h - 0.082, w - 0.13, 0.022, 0.095, oak, 0.002)
        box(s * (w / 2 - 0.045), 0, h - 0.082, 0.022, d - 0.13, 0.095, oak, 0.002)
        for q in (-1, 1):
            x, y = s * (w / 2 - 0.045), q * (d / 2 - 0.045)
            rows = [rrect(0.06, 0.06, 0.004, 3, z, x, y) for z in (h - 0.035, h - 0.15)] + [rrect(0.038, 0.038, 0.003, 3, 0.03, x, y)]
            loft(rows, oak, smooth=False, name="Table leg")
            loft([rrect(0.039, 0.039, 0.003, 3, z, x, y) for z in (0.03, 0.0)], brass, smooth=False, name="Table foot")
        box(0, s * (d / 2 - 0.045), 0.2, w - 0.1, 0.018, 0.026, oak, 0.002) if s > 0 else None
    text(title, 0, -d / 2 + 0.0335, h - 0.082, 0.034, gold, "Serif-Bold", spacing=1.25)


# --- Added for The Last Lesson's pail -------------------------------------------------
def magnet_line():
    """What is left of the ball of twine once its end is tied to the magnet:
    three turns round the bend and the ball lying beside it."""
    for k in range(3):
        a = pi / 2 + (k - 1) * 0.1
        c, s = cos(a), sin(a)
        pts = [(0.033 * c + c * 0.0112 * cos(q), 0.033 * s + s * 0.0112 * cos(q), 0.0058 + 0.0072 * sin(q)) for q in (tau * i / 20 for i in range(21))]
        swept(pts, 0.0013, jute, 8)
    swept(spline([(0, 0.045, 0.006), (0.006, 0.056, 0.0014), (0.026, 0.06, 0.0014), (0.05, 0.05, 0.0014), (0.064, 0.03, 0.004), (0.072, 0.012, 0.014)], 8, False), 0.0013, jute, 8)
    with group((0.095, 0.0, 0)):
        twine_ball(0.027, 7)


def word_cards():
    """Spelling cards tied with twine, for the bottom of the pail."""
    rng = Random(11)
    for k in range(9):
        with group((rng.uniform(-0.002, 0.002), rng.uniform(-0.002, 0.002), 0.0008 + 0.0017 * k), rot=(0, 0, rng.uniform(-0.05, 0.05))):
            box(0, 0, 0, 0.118, 0.074, 0.0015, tag_board, 0.0003)
    z = 0.0154
    text("SPELLING", 0, 0.017, z, 0.0105, ink, "Sans-Bold", rot=up)
    text("for Ruth to win", 0, -0.0215, z, 0.0115, blot_ink, "Serif-Italic", rot=up)
    box(0, 0, z + 0.0004, 0.1185, 0.0016, 0.0016, jute, 0.0007)
    box(-0.0475, 0, z + 0.0004, 0.0016, 0.0755, 0.0016, jute, 0.0007)


# --- The Ghost Print Job: a sculpture that only its shadow can read ------------------
# Three.js numbers from assets/js/media/things.js: where the sculpture stands, the
# lamp's glow when it stands in the right place, and the wall behind.
SCULPTURE = (-7.57, 0.74, -0.365)
SCULPTURE_LAMP = (-7.42, 0.847, 0.5)
SCULPTURE_WALL = -1.2
# Each stroke on the wall (x from the left of the word, y above the table), its
# thickness and how far in front of the sculpture's back edge its piece stands.
SHADOW_STROKES = (
    ((0.02, 0.17), (0.02, 0.50), 0.044, 0.05), ((0.035, 0.335), (0.165, 0.50), 0.042, 0.29), ((0.035, 0.335), (0.17, 0.17), 0.042, 0.16),
    ((0.225, 0.17), (0.305, 0.50), 0.042, 0.33), ((0.305, 0.50), (0.385, 0.17), 0.042, 0.02), ((0.262, 0.275), (0.350, 0.275), 0.038, 0.21),
    ((0.425, 0.50), (0.505, 0.345), 0.042, 0.11), ((0.585, 0.50), (0.505, 0.345), 0.042, 0.25), ((0.505, 0.36), (0.505, 0.17), 0.044, 0.07),
)


def shadow_sculpture():
    """Nine painted tin strips on wires. From the lamp's place their shadows
    on the wall join into three letters; from anywhere else they are a tangle."""
    w, d = 0.4, 0.4
    cx, ty, cz = SCULPTURE
    lx, ly, lz = (SCULPTURE_LAMP[0] - cx, SCULPTURE_LAMP[1] - ty, SCULPTURE_LAMP[2] - cz)
    wall = SCULPTURE_WALL - cz
    box(0, 0, 0.011, w, d, 0.022, wood, 0.004)
    paints = (magnet_red, pail_blue, ivory, soft_black, steel)
    left = -0.42  # the word's left end on the wall
    for k, ((x0, y0), (x1, y1), thick, back) in enumerate(SHADOW_STROKES):
        z = -d / 2 + 0.025 + back
        t = (lz - z) / (lz - wall)
        def at(x, y):
            return (lx + (left + x - lx) * t, ly + (y - ly) * t)
        a, b = Vector(at(x0, y0)), Vector(at(x1, y1))
        run = (b - a).normalized()
        side_ = Vector((-run.y, run.x)) * thick * t / 2
        a, b = a - run * thick * t * 0.3, b + run * thick * t * 0.3
        face = [a - side_, b - side_, b + side_, a + side_]
        # A strip of tin, its face to the lamp: three's (x, y, z) is (x, -z, y) here.
        rings = [[(p.x, -z + e, p.y) for p in face] for e in (-0.0008, 0.0008)]
        loft(rings, paints[k % len(paints)], name="Tin strip")
        low = a if a.y < b.y else b
        foot = low + (b - a if low is a else a - b) * 0.12
        cyl(foot.x, -z + 0.0022, (0.02 + foot.y) / 2, 0.0011, foot.y - 0.02, steel, n=10)
        cyl(foot.x, -z + 0.0022, 0.0225, 0.004, 0.003, steel, n=16)
        ball(foot.x, -z + 0.0016, foot.y, 0.0026, 0.0016, 0.0026, steel, n=12)
    box(0, -d / 2 - 0.0006, 0.011, 0.15, 0.0012, 0.0145, brass, 0.0004)
    text("WHO’S THERE?  J. MORENO 2006", 0, -d / 2 - 0.0016, 0.011, 0.0068, ink, "Sans-Bold")


# --- Afterlight: the board that only one lamp can read --------------------------------
def test_board():
    """A colour test board on two feet. Its face, 0.4 by 0.19 centred at
    z = 0.125 and y = -0.0078, takes the game's spots of paint."""
    box(0, 0, 0.13, 0.43, 0.012, 0.236, bakelite, 0.003)
    box(0, -0.0065, 0.125, 0.404, 0.0014, 0.196, ivory, 0.0006)
    text("COLOUR BOARD 4.  ONE COLOUR OF LIGHT ONLY.", 0, -0.0068, 0.2365, 0.0095, ivory, "Sans-Bold", spacing=1.1)
    for s in (-1, 1):
        box(s * 0.15, 0, 0.006, 0.022, 0.09, 0.012, nickel, 0.003)


def lamp_card():
    """The printed card on the test stand's ledge."""
    with group((0, 0, 0), rot=(-0.22, 0, 0)):
        box(0, 0, 0.034, 0.15, 0.0011, 0.068, tag_board, 0.0003)
        for k, (line, size) in enumerate((("THROUGH THE GRATING", 0.0072), ("FILAMENT  a whole rainbow", 0.0068), ("HELIUM  six thin lines", 0.0068), ("SODIUM  one yellow line", 0.0068))):
            text(line, 0, -0.0008, 0.0575 - 0.0135 * k, size, ink, "Sans-Bold" if k == 0 else "Sans-Regular")
