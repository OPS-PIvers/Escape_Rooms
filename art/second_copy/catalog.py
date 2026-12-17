"""The museum's reusable props (art/kit/props/museum.py) for
art/kit/contact_sheet.py. Render with:

    /opt/escape-tools/bin/python art/kit/contact_sheet.py --room art/second_copy --out art/catalog/museum
"""

from props import electronics, museum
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
        museum.makak()
    with group((0.15, 0.25, 0)):
        museum.pitch_cake()


def _bay():
    museum.timeline_bay("1858", 1.05, 1.5, 0)
    with group((0, -0.075, 0.95)):
        museum.object_tag(["Minnesota becomes", "the 32nd state."], "No. 6")


def _bay_long():
    museum.timeline_bay("ABOUT 12,000 YEARS AGO", 1.05, 1.5, 0, hook=False)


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
]
