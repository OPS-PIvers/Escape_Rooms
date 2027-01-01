"""The media center's reusable props for art/kit/contact_sheet.py."""

from props import decor, electronics, seating, shelving, tables

PROPS = [
    ("bar stool", seating.bar_stool),
    ("nesting chair", seating.nesting_chair),
    ("slim monitor", lambda: electronics.slim_monitor()),
    ("keyboard", electronics.keyboard, (0.2, -1.0, 1.2)),
    ("recycling bin", decor.recycling_bin, (0.1, -1.0, 0.1)),
    ("backpack", lambda: decor.backpack("2f3a4c")),
    ("trash can", decor.trash_can),
    ("snake plant", decor.snake_plant),
    ("picture ledge", lambda: shelving.picture_ledge(0.9), (0.4, -1.0, 0.5)),
    ("heater cover", decor.convector, (0.6, -1.0, 0.5)),
    ("wall clock", decor.wall_clock, (0.1, -1.0, 0.1)),
    ("flag", decor.flag, (1.0, -0.6, 0.2)),
    ("puffer jacket", decor.puffer_jacket, (0.5, -1.0, 0.2)),
    ("light switch", lambda: decor.light_switch(0, 0, 0, 0), (0.3, -1.0, 0.2)),
]


def _book_bin():
    import circulation

    circulation.book_bin()


def _returns():
    import circulation

    circulation.returns_cart()


def _chromebooks():
    import circulation

    circulation.chromebook_cart()


def _computer():
    import circulation
    from studio import group

    with group((-4.72, -1.0, -0.79)):
        circulation.staff_side()


PROPS += [("returns cart", _returns), ("Chromebook cart", _chromebooks, (0.9, -1.0, 0.6)), ("return truck", _book_bin, (0.6, -1.0, 1.1)), ("exit door", lambda: __import__("shell").emergency_exit(), (0.3, -1.0, 0.2))]

PROPS += [
    ("booth", lambda: (seating.booth_bench(), __import__("studio").group((0, 0.78, 0), (0, 0, 3.14159)).__enter__() and None)),
    ("booth bench", seating.booth_bench),
    ("booth table", lambda: tables.booth_table(2.1, .9, panel=tables.F.whitewash), (.9, -.7, .5)),
    ("square table", tables.square_table),
    ("poly chair", seating.poly_chair),
    ("sectional", seating.sectional, (1.0, -1.0, 0.8)),
    ("face-out shelf", shelving.face_out_shelf),
    ("lounge chair", seating.lounge_chair),
    ("club chair", seating.club_chair),
    ("wing chair", seating.wing_chair),
    ("wing chair ash", lambda: seating.wing_chair(seating.F.chair_ash)),
    ("wing chair back", seating.wing_chair, (.9, 1.1, .75)),
    ("high back chair", seating.high_back_chair),
    ("privacy chair", seating.high_back_chair),
    ("task chair", seating.task_chair, (0.8, 1.0, 0.4)),
    ("wire stool", seating.wire_stool),
    ("bar counter", tables.bar_counter, (0.7, -1.0, 0.5)),
    ("side table", tables.side_table),
    ("lockers", lambda: __import__("props.doors", fromlist=["lockers"]).lockers(4)),
    ("sign holder", lambda: decor.sign_holder(("WINTER", "READS"), __import__("props.finishes", fromlist=["enamel_red"]).enamel_red)),
    ("oval table", tables.oval_table),
    ("ream shelf", shelving.ream_shelf),
    ("round table", tables.round_table),
    ("conference table", tables.conference_table, (1.0, -1.0, 0.8)),
    ("base cabinets", lambda: tables.base_cabinets(1.8)),
    ("fitted cabinets", lambda: tables.base_cabinets(1.8, fitted=True)),
]
import office

PROPS += [("lunch bag", office.lunch_bag), ("binder", lambda: office.binder(office.paper)), ("standing binder", lambda: office.standing_binder(__import__("props.finishes", fromlist=["x"]).poly_blue, 0.065, "REPAIRS"), (-1.0, -0.6, 0.4)), ("exit sign", lambda: __import__("shell").exit_sign(), (0.3, -1.0, 0.15)), ("ball mic", office.blue_mic)]
PROPS = [p for p in PROPS if p[0] != "booth"]

from props import recording, workspace

PROPS += [
    ("proof box", recording.proof_box, (0.2, -0.8, 0.55)),
    ("tape recorder", recording.recorder),
    ("studio speaker", recording.monitor_speaker),
    ("tape reel", recording.reel),
    ("broadcast mic", recording.studio_mic),
    ("studio headphones", recording.headphones),
    ("book truck", workspace.book_truck),
    ("parts bin", workspace.parts_bin, (.3, -1, .8)),
    ("paper flowers", workspace.posy),
    ("book stack", workspace.stack),
    ("desk pen cup", workspace.pen_cup),
    ("trimmer", recording.paper_trimmer, (.2,-.7,.7)),
    ("stack handwheel", shelving.handwheel, (.28,-1,.16)),
    ("mint tin", lambda: workspace.keepsake_tin("KAYAK","tin-lid"),(.35,-.5,1)),
    ("steel drawer", workspace.utility_drawer, (.3,-.63,.6)),
    ("print station",electronics.print_server,(.3,-1,.35)),
    ("charging Chromebook",electronics.charging_device,(.42,-1,.28)),
    ("combination lock",workspace.combination_lock,(.35,-1,.21)),
    ("magnetic bookmark", workspace.magnetic_bookmark,(.1,-.5,1)),
    ("game tray",workspace.game_tray,(.2,-.4,1)),
    ("foam boards",workspace.foam_boards,(-.6,-1,.35)),
    ("storage cube",lambda: tables.cube_table(lid="game-lid", wood="greige"),(.4,-1,.95)),
]

from props import emergency

PROPS += [
    ("emergency light", emergency.emergency_light, (.35,-1,-.1)),
    ("red outlet", emergency.red_outlet, (.3,-1,.2)),
]

PROPS += [
    ("barcode scanner", lambda: electronics.barcode_scanner([(.03,.09,.004),(.1,.12,.0035)]), (.5,-1,.45)),
    ("desk phone", electronics.desk_phone, (.4,-1,.8)),
    ("sanitizer dispenser", decor.sanitizer_dispenser, (.5,-1,.2)),
]

PROPS += [
    ("clipboard", workspace.clipboard, (.25,-.8,1)),
    ("tape dispenser", workspace.tape_dispenser, (.9,-.6,.5)),
    ("tissue box", workspace.tissue_box, (.45,-1,.5)),
    ("pencil", workspace.pencil, (.2,-.8,.9)),
    ("loose sheets", workspace.loose_sheets, (.3,-.8,.9)),
]

import lived_in

PROPS += [(f"lunch tray {k}", lambda k=k: lived_in.lunch_tray(k), (0.3, -1.0, 1.1)) for k in range(3)]
PROPS += [("high-top table", lambda: tables.puzzle_table(2.25, ends=__import__("props.finishes", fromlist=["whitewash"]).whitewash), (1.0, -0.8, 0.5))]
