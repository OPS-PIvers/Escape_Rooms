"""Night Shift props shown on the contact sheet (art/catalog).

label, builder[, camera direction]. Builders that take a position get the origin.
"""

import desk
import hall
import landing
import launch
import passage
import quay
import records
import room
import telephone
import vault

PROPS = [
    ("desk", lambda: (desk.base(), desk.panelling())),
    ("desk lamp", desk.lamp),
    ("spectacles", desk.spectacles),
    ("stationery", desk.stationery),
    ("chair", desk.chair),
    ("cup", desk.cup),
    ("sconce", lambda: room.sconce(0, 0)),
    ("window", room.window),
    ("curtain", lambda: room.curtain(1)),
    ("ledgers", lambda: room.ledgers(0, 0, 0, 6)),
    ("model ship", room.model_ship),
    ("bookcase", lambda: room.case(0, 1.2)),
    ("office door", hall.office_door),
    ("coat stand", hall.coatstand),
    ("console", hall.console),
    ("card catalog", records.catalog),
    ("parcels", records.parcels),
    ("ladder", records.ladder),
    ("dispatch case", records.dispatch_case),
    ("painting", lambda: vault.painting(0, 0, 1.477, 0.931, "clipper")),
    ("register", vault.register),
    ("safe cabinet", vault.safe),
    ("longcase clock", vault.clock),
    ("palm", lambda: vault.palm(0, 0)),
    ("telephone", telephone.telephone),
    ("crate", lambda: quay.crate(0, 0, 0, 0.8, 0)),
    ("pier lamp", lambda: quay.pier_lamp(0, 0)),
    ("signal", lambda: quay.signal(0, 0)),
    ("bell", quay.bell),
    ("notice", quay.notice, (-1.0, -0.62, 0.55)),
    ("launch", launch.launch),
    ("packing case", lambda: landing.crate(0, 0, 0, 0.92, 0)),
    ("cask", lambda: landing.barrel(0, 0)),
    ("brazier", lambda: landing.brazier(0, 0)),
    ("globe lamp", lambda: passage.globe_lamp(0)),
    ("pilot chart", passage.pilot_chart, (0, -1, 0.05)),
    ("masters board", passage.masters_board, (0, -1, 0.05)),
    ("notice board", lambda: passage.notice_board("Staff Notices", passage.NOTICES[:3]), (0, -1, 0.05)),
]
