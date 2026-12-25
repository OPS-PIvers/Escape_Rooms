"""The museum's reusable props (art/kit/props/museum.py, exhibits.py and
entrance.py) for art/kit/contact_sheet.py. Render with:

    /opt/escape-tools/bin/python art/kit/contact_sheet.py --room art/second_copy --out art/catalog/museum
"""

from props import electronics, entrance, exhibits, museum
from props import finishes as F
from studio import group

WALL = (0.4, -1.0, 0.25)


def _stanchions():
    museum.stanchion(-0.6, 0)
    museum.stanchion(0.6, 0)
    museum.rope((-0.6, 0), (0.6, 0))


def _panel():
    museum.exhibit_panel(1.7, 1.3, "TWO CONVENTIONS", ["Republicans and Democrats", "would not sit together", "in 1857."], z=0.65)


def _frame():
    museum.picture_frame(1.0, 0.75, z=0.5)
    with group((0, 0, 1.08)):
        museum.picture_light(0.6, 0)


def _canoe():
    museum.canoe_stand(4.6, 0.86)
    with group((0, 0, 0.56)):
        museum.birchbark_canoe()


def _tools():
    with group((-0.25, 0, 0)):
        museum.crooked_knife()
    with group((0.0, 0, 0)):
        museum.awl()
    with group((0.25, 0, 0)):
        museum.root_coil()
    with group((-0.2, 0.25, 0)):
        museum.makak(picture=True)
    with group((0.15, 0.25, 0)):
        museum.pitch_cake()
    with group((0.45, 0.25, 0), rot=(0, 0, 0.2)):
        museum.bark_roll()


def _bay():
    museum.timeline_bay("1858", 1.05, 1.5, 0)
    with group((0, -0.075, 0.95)):
        museum.object_tag(["Minnesota becomes", "the 32nd state."], "No. 6")


def _bay_long():
    museum.timeline_bay("ABOUT 12,000 YEARS AGO", 1.05, 1.5, 0, hook=False)


def _kit():
    exhibits.haversack()
    with group((0.36, 0, 0)):
        exhibits.canteen()
    with group((0.62, 0, 0)):
        exhibits.tin_cup()
    with group((0.62, -0.18, 0)):
        exhibits.hardtack()


def _ropes():
    exhibits.rope_post(-0.75, 0)
    exhibits.rope_post(0.75, 0)
    exhibits.velvet_rope((-0.75, 0), (0.75, 0))


def _flour():
    exhibits.flour_barrel()
    with group((0.52, 0, 0)):
        exhibits.flour_sack()


def _quill():
    exhibits.quill((-0.08, 0, 0.004), (0.12, 0.03, 0.05))


def _specimens():
    exhibits.specimen(0.07)
    with group((0.2, 0, 0)):
        exhibits.pellet_dish()
    with group((0.1, -0.13, 0)):
        exhibits.specimen_card("Hematite", "Soft red ore")


def _miniatures():
    from random import Random

    rnd = Random(3)
    cast = exhibits.Casting()
    for i in range(4):
        exhibits.model_tree(cast, i * 0.07, 0, 0, 0.09, 0.026, rnd, F.model_tree, F.model_tree_dark, F.tie_wood, 130, conifer=i == 3)
    cast.emit()


def _masonry():
    exhibits.ashlar(-0.09, 0.012, 0.15, 0.11, 0.085)
    with group((0.08, 0.03, 0.0)):
        exhibits.trowel()


GUIDES = [(n, name, getattr(F, f"band_{i + 1}")) for i, (n, name) in enumerate((("I", "Land"), ("II", "Trade"), ("III", "Treaties"), ("IV", "Two wars"), ("V", "Industry"), ("VI", "Our century")))]


PROPS = [
    ("vitrine", lambda: museum.vitrine()),
    ("document case", lambda: museum.document_case("case-drawer")),
    ("wall case", lambda: museum.wall_case()),
    ("stanchions and rope", _stanchions),
    ("label stand", lambda: museum.label_stand(["THE TREATIES", "Five plates, oldest first."]), (0.3, -1.0, 0.5)),
    ("exhibit panel", _panel, WALL),
    ("picture frame and light", _frame, WALL),
    ("map table", lambda: museum.map_table(drawer="map-drawer")),
    ("plate rack", lambda: museum.plate_rack(["1837", "1851", "1854"], ["plate-a", "plate-b", "plate-c"])),
    ("gallery bench", lambda: museum.gallery_bench()),
    ("archive cart", lambda: museum.archive_cart()),
    ("archival folder", lambda: museum.folder(label="REPUBLICAN COPY · 1857"), (0.3, -1.0, 1.2)),
    ("flat file", lambda: museum.flat_file()),
    ("notepad", lambda: museum.notepad(), (0.2, -1.0, 1.4)),
    ("keypad", lambda: museum.keypad(), WALL),
    ("staff exit door", lambda: museum.steel_leaf(0.95, 2.1, window=True)),
    ("installation partition", lambda: museum.partition(2.1, 3.2, ["GALLERY CLOSED", "Installation in progress"]), WALL),
    ("timeline bay and tag", _bay, WALL),
    ("timeline bay, long date", _bay_long, WALL),
    ("pilaster", lambda: museum.pilaster(3.0), WALL),
    ("wainscot", lambda: museum.wainscot(2.0), WALL),
    ("desk phone", lambda: electronics.desk_phone(), (0.3, -1.0, 0.8)),
    ("wall phone shelf", lambda: museum.wall_phone_shelf(), WALL),
    ("fire extinguisher", lambda: museum.fire_extinguisher(), WALL),
    ("step stool", lambda: museum.step_stool()),
    ("archive shelving", lambda: museum.archive_shelving()),
    ("archive range, both faces", lambda: museum.archive_shelving(h=2.3, levels=5, both=True, seed=31)),
    ("dehumidifier", lambda: museum.dehumidifier()),
    ("relief table", lambda: museum.relief_table(drawer="relief-drawer", drawer_x=-0.3)),
    ("selector plate", lambda: museum.selector_plate(("HUDSON\nBAY", "GULF OF\nMEXICO", "ATLANTIC\nOCEAN"), "needle"), WALL),
    ("vial stand", lambda: museum.vial_stand(), (0.2, -1.0, 1.4)),
    ("birchbark canoe on stand", _canoe),
    ("canoe tools", _tools, (0.2, -1.0, 1.2)),
    ("bark panel", lambda: museum.bark_panel(), WALL),
    ("cedar rib bundle", lambda: museum.rib_bundle(), (0.2, -1.0, 1.2)),
    ("gunwale sample", lambda: museum.gunwale_sample(), WALL),
    ("diorama window", lambda: museum.diorama_window(3.6, 1.45, 1.5, 1.02), WALL),
    ("wall text board", lambda: exhibits.board(1.3, "The clock stops here", "Take the time you need in this gallery.", kicker="A QUIET ROOM"), WALL),
    ("reading lectern", lambda: exhibits.lectern(0.6, "The trader\u2019s ledger", "Settle each account in pelts.")),
    ("rope posts", _ropes),
    ("listening bench", lambda: exhibits.listening_bench()),
    ("handset post", lambda: exhibits.handset_post()),
    ("field drum", lambda: exhibits.field_drum()),
    ("forage cap", lambda: exhibits.forage_cap()),
    ("soldier's kit", _kit),
    ("regimental flag", lambda: exhibits.regimental_flag(), WALL),
    ("causes and effects board", lambda: exhibits.cause_board(z=0.8), WALL),
    ("steamer trunk", lambda: exhibits.steamer_trunk()),
    ("dome-top trunk", lambda: exhibits.dome_trunk()),
    ("emigrant chest", lambda: exhibits.emigrant_chest(name="A. LARSDOTTER", year="1869")),
    ("plank box", lambda: exhibits.plank_box()),
    ("traveling bag", lambda: exhibits.gladstone_bag()),
    ("baggage wagon", lambda: exhibits.baggage_wagon()),
    ("ore car", lambda: exhibits.mine_car()),
    ("broken ore", lambda: exhibits.broken_rock(0.12, 4)),
    ("carbide lamp", lambda: exhibits.carbide_lamp()),
    ("ore specimen, pellets, card", _specimens, (0.2, -1.0, 0.9)),
    ("goose quill", _quill, (0.2, -1.0, 0.9)),
    ("dressed limestone and trowel", _masonry, (0.2, -1.0, 0.7)),
    ("broadcast microphone", lambda: exhibits.ribbon_microphone(), (0.25, -1.0, 0.45)),
    ("scale-model trees", _miniatures, (0.2, -1.0, 0.6)),
    ("logs on a rack", lambda: exhibits.log_rack()),
    ("crosscut saw", lambda: exhibits.crosscut_saw()),
    ("flour barrel and sack", _flour),
    ("flour mill model", lambda: exhibits.mill_model()),
    ("state capitol model", lambda: exhibits.capitol()),
    ("cabinet radio", lambda: exhibits.cabinet_radio()),
    ("console television", lambda: exhibits.console_television()),
    ("club chair", lambda: exhibits.club_chair()),
    ("windsor chair", lambda: exhibits.windsor_chair()),
    ("tripod table", lambda: exhibits.tripod_table()),
    ("captain's chair", lambda: exhibits.captains_chair()),
    ("beanbag", lambda: exhibits.beanbag()),
    ("floor lamp", lambda: exhibits.floor_lamp()),
    ("pole lamp", lambda: exhibits.pole_lamp()),
    ("braided rug", lambda: exhibits.braided_rug(), (0.2, -1.0, 1.2)),
    ("shag rug", lambda: exhibits.shag_rug(), (0.2, -1.0, 1.2)),
    ("starburst clock", lambda: exhibits.starburst_clock(), WALL),
    ("on air lamp", lambda: exhibits.on_air(), WALL),
    ("program log", lambda: exhibits.program_log(z=0.8), WALL),
    ("cloth banner", lambda: exhibits.cloth_banner(z=1.6), WALL),
    ("guest book", lambda: exhibits.guest_book()),
    ("wet floor sign", lambda: exhibits.wet_floor_sign()),
    ("delegate desk", lambda: exhibits.delegate_desk()),
    ("plate browser", lambda: exhibits.plate_browser()),
    ("stone doorway", lambda: entrance.stone_doorway(lines=("BUILT IN 1915", "FOR EVERYONE")), WALL),
    ("entrance clock", lambda: entrance.entrance_clock(), WALL),
    ("half-round window", lambda: entrance.lunette(), WALL),
    ("wall lantern", lambda: entrance.wall_lantern(power=0), WALL),
    ("hall bench", lambda: entrance.hall_bench()),
    ("map of the wing", lambda: entrance.wing_map(GUIDES), WALL),
    ("rack of guides", lambda: entrance.guide_rack(GUIDES), WALL),
]
