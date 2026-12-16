"""The media center's reusable props for art/kit/contact_sheet.py."""

import pieces

PROPS = [
    ("bar stool", pieces.bar_stool),
    ("nesting chair", pieces.nesting_chair),
    ("slim monitor", lambda: pieces.slim_monitor()),
    ("keyboard", pieces.keyboard, (0.2, -1.0, 1.2)),
    ("recycling bin", pieces.recycling_bin, (0.1, -1.0, 0.1)),
    ("trash can", pieces.trash_can),
    ("wall clock", pieces.wall_clock, (0.1, -1.0, 0.1)),
    ("flag", pieces.flag, (1.0, -0.6, 0.2)),
    ("puffer jacket", pieces.puffer_jacket, (0.5, -1.0, 0.2)),
    ("light switch", lambda: pieces.light_switch(0, 0, 0, 0), (0.3, -1.0, 0.2)),
]


def _returns():
    import circulation

    circulation.returns_cart()


def _computer():
    import circulation
    from studio import group

    with group((-4.72, -1.0, -0.79)):
        circulation.staff_side()


PROPS += [("returns cart", _returns), ("exit door", lambda: __import__("shell").emergency_exit(), (0.3, -1.0, 0.2))]

PROPS += [
    ("booth", lambda: (pieces.booth_bench(), __import__("studio").group((0, 0.78, 0), (0, 0, 3.14159)).__enter__() and None)),
    ("booth bench", pieces.booth_bench),
    ("square table", pieces.square_table),
    ("poly chair", pieces.poly_chair),
    ("sectional", pieces.sectional, (1.0, -1.0, 0.8)),
    ("face-out shelf", pieces.face_out_shelf),
    ("lounge chair", pieces.lounge_chair),
    ("privacy chair", pieces.high_back_chair),
    ("oval table", pieces.oval_table),
    ("ream shelf", pieces.ream_shelf),
    ("round table", pieces.round_table),
    ("conference table", pieces.conference_table, (1.0, -1.0, 0.8)),
    ("base cabinets", lambda: pieces.base_cabinets(1.8)),
]
PROPS = [p for p in PROPS if p[0] != "booth"]
