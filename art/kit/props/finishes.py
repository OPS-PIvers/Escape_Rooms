"""Shared finishes for kit props: the plastics, powder coats, fabrics,
laminates and timbers of a modern school, plus the old rooms' woods.

Materials are made the first time a room uses one, so importing this
module costs nothing (a set may hold at most 256 materials). Use them like
any studio material: ``from props.finishes import laminate, silver``.

Names choose the game shader's close-up detail family (see
art/CATALOG.md): "felt" gets pile, "plaster" masonry grit."""

import studio
from studio import material, timber

# name: (constructor, args, kwargs). Kept in one table so the catalog can
# list them and a room can see what exists before inventing a new one.
SPECS = {
    # Laminates and powder coats.
    "laminate": (material, ("White laminate", "eeeeea", 0.32), dict(coat=0.15)),
    "laminate_grey": (material, ("Fog laminate", "c9c8c2", 0.4), {}),
    "frame_grey": (material, ("Storefront grey", "4f5357", 0.42, 0.55), {}),
    "silver": (material, ("Silver powder coat", "b7babd", 0.4, 0.55), dict(speckle=60)),
    "chrome": (material, ("Chrome", "d8d8d8", 0.12, 1.0), {}),
    # Satin, so a broad panel reads as painted steel rather than a mirror.
    "panel_grey": (material, ("Perforated grey", "7d8186", 0.62, 0.35), dict(speckle=120)),
    "alu": (material, ("Brushed aluminium", "a9abad", 0.3, 0.85), dict(speckle=80)),
    # Kick plates: satin stainless, one even tone (a mirror finish picks
    # up the room probe in patches).
    "kick_steel": (material, ("Satin stainless", "a4a7aa", 0.55, 0.3), {}),
    "black_plastic": (material, ("Black plastic", "1b1c1f", 0.48), {}),
    "grey_plastic": (material, ("Graphite plastic", "2b2d31", 0.42), {}),
    "rubber": (material, ("Black rubber", "121212", 0.7), {}),
    "edge_band": (material, ("Grey edge band", "8e9093", 0.45), {}),
    # Fabrics and seat plastics.
    "mesh_black": (material, ("Black mesh felt", "1d1e22", 0.86), dict(speckle=90)),
    "seat_fabric": (material, ("Charcoal seat felt", "26282d", 0.9), dict(speckle=70)),
    "red": (material, ("Red polypropylene", "bf2a2e", 0.38), dict(coat=0.2)),
    "poly_blue": (material, ("Chair blue polypropylene", "24386a", 0.38), dict(coat=0.15)),
    "poly_navy": (material, ("Navy polypropylene", "1c2a4f", 0.4), dict(coat=0.15, micro=300)),
    "fabric_red": (material, ("Booth weave felt", "c43a3c", 0.85), dict(speckle=40)),
    "seat_vinyl": (material, ("Bench seat grey vinyl", "8a8c8e", 0.45), dict(coat=0.1)),
    "sofa_blue": (material, ("Sectional blue felt", "2b3456", 0.85), dict(speckle=40)),
    # Screens and devices.
    "screen_dark": (material, ("Dark screen", "0b0d10", 0.12), dict(coat=0.6)),
    "chromebook": (material, ("Chromebook grey", "5d6066", 0.35, 0.4), {}),
    "keycap": (material, ("Keycap", "2a2c30", 0.5), {}),
    "keycap_light": (material, ("Keycap legend grey", "3b3e44", 0.5), {}),
    # Paper and books.
    "pages": (material, ("Page edges", "ece6d6", 0.85), dict(speckle=20)),
    "copy_paper": (material, ("Copy paper", "f4f4f0", 0.7), {}),
    "cardboard": (material, ("Cardboard", "a98458", 0.86), dict(speckle=40)),
    "label_white": (material, ("Spine label", "f3f1ea", 0.55), {}),
    "mylar": (material, ("Mylar jacket", "ffffff", 0.08), dict(coat=0.9)),
    # Odds and ends.
    "bin_blue": (material, ("Recycling blue", "1f4fa3", 0.36), dict(coat=0.1)),
    "bin_black": (material, ("Trash can black", "232427", 0.5), {}),
    "bin_liner": (material, ("Bin liner", "8d9093", 0.35), dict(coat=0.3)),
    "clock_face": (material, ("Clock dial", "f6f5f0", 0.5), {}),
    "second_red": (material, ("Second hand red", "c8262b", 0.4), {}),
    "flag_red": (material, ("Flag red", "a3212c", 0.8), {}),
    "flag_blue": (material, ("Flag blue", "1f2b5a", 0.8), {}),
    "flag_white": (material, ("Flag white", "eeeeea", 0.8), {}),
    "gilt": (material, ("Flag finial", "c9a24c", 0.3, 0.9), {}),
    "ceiling_white": (material, ("Ceiling fixture white", "f1f1ee", 0.5), {}),
    "print_white": (material, ("Moulded white print", "f2f2ee", 0.4), {}),
    "fringe_gold": (material, ("Fringe gold", "c9a24c", 0.55, 0.4), dict(speckle=40)),
    "nylon": (material, ("Olive puffer nylon", "4b5136", 0.38), dict(coat=0.3)),
    "nylon_dark": (material, ("Olive quilting", "2f3422", 0.55), {}),
    "zip_black": (material, ("Zip tape", "1a1b1d", 0.5), {}),
    "ream_wrap": (material, ("Ream wrapper", "f1efe8", 0.6), {}),
    "ream_band": (material, ("Ream band", "2f62b0", 0.5), {}),
    "toner_box": (material, ("Toner box", "e9e2d2", 0.7), {}),
    # Timbers. The kit's woods all multiply one walnut swatch (in linear
    # colour), so pale woods need large green and blue factors.
    "honey": (timber, ("Honey oak", (4.1, 6.1, 5.8), 0.42, 0.16), {}),
    "maple": (timber, ("School maple", (3.1, 5.0, 5.4), 0.38, 0.18), {}),
    "door_oak": (timber, ("Door oak", (2.0, 2.5, 2.5), 0.4, 0.2), {}),
}

_made = {}


def get(name):
    if name not in _made:
        make, args, kw = SPECS[name]
        m = make(*args, **kw)
        if make is timber:
            studio.woods.add(m)
        _made[name] = m
    return _made[name]


def __getattr__(name):
    if name in SPECS:
        return get(name)
    raise AttributeError(name)
