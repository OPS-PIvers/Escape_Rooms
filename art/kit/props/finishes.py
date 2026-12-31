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
    "laminate": (material, ("White laminate", "d8d7d1", 0.36), dict(coat=0.15)),
    "laminate_grey": (material, ("Fog laminate", "c3c2bc", 0.42), {}),
    "navy_paint": (material, ("Navy eggshell plaster", "1d2747", 0.7), dict(speckle=4, micro=45)),
    "frame_grey": (material, ("Storefront grey", "4f5357", 0.55, 0.12), {}),
    "silver": (material, ("Silver powder coat", "b7babd", 0.4, 0.55), dict(speckle=60)),
    "chrome": (material, ("Chrome", "d8d8d8", 0.12, 1.0), {}),
    # Satin, so a broad panel reads as painted steel rather than a mirror.
    "panel_grey": (material, ("Perforated grey", "7d8186", 0.62, 0.35), dict(speckle=120)),
    "alu": (material, ("Brushed aluminium", "a9abad", 0.3, 0.85), dict(speckle=80)),
    # Kick plates: satin stainless, one even tone (a mirror finish picks
    # up the room probe in patches).
    "kick_steel": (material, ("Satin stainless", "a4a7aa", 0.55, 0.3), {}),
    "black_plastic": (material, ("Black plastic", "1b1c1f", 0.48), {}),
    # A standby LED that goes out with the mains (switched rooms).
    "mains_lamp": (material, ("Mains lamp", "7c1d1b", 0.3), dict(emit=("ff3030", 3.0))),
    "grey_plastic": (material, ("Graphite plastic", "2b2d31", 0.42), {}),
    "packing_tape": (material, ("Packing tape", "b08a55", 0.22), dict(coat=0.4)),
    "rubber": (material, ("Black rubber", "121212", 0.7), {}),
    "edge_band": (material, ("Grey edge band", "8e9093", 0.45), {}),
    # Fabrics and seat plastics.
    "mesh_black": (material, ("Black mesh felt", "1d1e22", 0.86), dict(speckle=90)),
    "seat_fabric": (material, ("Charcoal seat felt", "26282d", 0.9), dict(speckle=70)),
    "red": (material, ("Red polypropylene", "841d1f", 0.38), dict(coat=0.2)),
    "poly_blue": (material, ("Chair blue polypropylene", "26375c", 0.38), dict(coat=0.15)),
    "poly_navy": (material, ("Navy polypropylene", "1c2a4f", 0.4), dict(coat=0.15, micro=300)),
    "fabric_red": (material, ("Booth weave felt", "c43a3c", 0.85), dict(speckle=40)),
    "seat_vinyl": (material, ("Bench seat grey vinyl", "898985", 0.45), dict(coat=0.1)),
    "seat_taupe": (material, ("Armchair seat taupe vinyl", "51504a", 0.5), dict(coat=0.05)),
    "chair_grey": (material, ("Pale grey felt", "b4b4b0", 0.88), dict(speckle=80, micro=300)),
    # Pale cloth with charcoal triangles: a room that has the picture draws it
    # from the cushions' own coordinates, in metres (seating._lay_cloth).
    "chair_lines": (material, ("Triangle line felt", "a09f99", 0.88), dict(speckle=80, micro=300)),
    "sofa_blue": (material, ("Sectional blue felt", "2c3751", 0.85), dict(speckle=40)),
    "chair_navy": (material, ("Armchair navy felt", "2b3d5e", 0.86), dict(speckle=60, micro=300)),
    "chair_ash": (material, ("Armchair ash felt", "8a8a88", 0.88), dict(speckle=90, micro=300)),
    "chair_red": (material, ("Armchair red felt", "862e29", 0.88), dict(speckle=140, micro=300)),
    "sofa_vinyl": (material, ("Sofa seat vinyl", "172747", 0.46), dict(coat=0.05)),
    "sofa_back": (material, ("Sofa back fabric", "24395c", 0.8), {}),
    "sofa_weave": (material, ("Lounge weave felt", "35425f", 0.9), dict(speckle=90, micro=320)),
    # Screens and devices.
    "screen_dark": (material, ("Dark screen", "0b0d10", 0.12), dict(coat=0.6)),
    "chromebook": (material, ("Chromebook grey", "5d6066", 0.35, 0.4), {}),
    "power_led": (material, ("Power LED", "40ff60", .3), dict(emit=("40ff60",3.0))),
    "keycap": (material, ("Keycap", "2a2c30", 0.5), {}),
    "keycap_light": (material, ("Keycap legend grey", "3b3e44", 0.5), {}),
    # Paper and books.
    "pages": (material, ("Page edges", "ece6d6", 0.85), dict(speckle=20)),
    "scanner_window": (material, ("Scanner window", "2a0d10", 0.16), dict(coat=0.6)),
    "copy_paper": (material, ("Copy paper", "f4f4f0", 0.7), {}),
    "cardboard": (material, ("Cardboard", "a98458", 0.86), dict(speckle=40)),
    "label_white": (material, ("Spine label", "f3f1ea", 0.55), {}),
    "mylar": (material, ("Mylar jacket", "ffffff", 0.08), dict(coat=0.9)),
    # Odds and ends.
    "bin_blue": (material, ("Recycling blue", "1f4fa3", 0.36), dict(coat=0.1)),
    "bin_black": (material, ("Trash can black", "232427", 0.5), {}),
    "bin_grey": (material, ("Bin grey", "7a7d80", 0.45), {}),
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
    "nylon": (material, ("Olive puffer nylon", "4b5136", 0.6), dict(micro=420)),
    "nylon_dark": (material, ("Olive quilting", "2f3422", 0.55), {}),
    "canvas_edge": (material, ("Canvas edge", "f1ecd9", 0.85), dict(speckle=20)),
    "pack_dark": (material, ("Backpack black", "1c1e23", 0.82), dict(speckle=60, micro=300)),
    "patch_leather": (material, ("Tan patch leather", "7a5233", 0.55), dict(speckle=20, micro=220)),
    "navy_wall": (material, ("Navy eggshell wall", "26325a", 0.62), dict(speckle=4, micro=45)),
    "plant_leaf": (material, ("Snake plant leaf", "2f4a2c", 0.42), dict(speckle=26, coat=0.1)),
    "plant_edge": (material, ("Snake plant leaf edge", "a9a552", 0.45), dict(coat=0.1)),
    "potting_soil": (material, ("Potting soil", "2a211a", 0.95), dict(speckle=90, micro=200)),
    "zip_black": (material, ("Zip tape", "1a1b1d", 0.5), {}),
    "ream_wrap": (material, ("Ream wrapper", "e9e7de", 0.6), {}),
    "ream_band": (material, ("Ream band", "b9c6d2", 0.5), {}),
    "toner_box": (material, ("Toner box", "e9e2d2", 0.7), {}),
    # The old museum (props/museum.py): stone, plaster, case linings,
    # the archive's boards and steel. Names pick the shader's detail
    # family: "slate" and "plaster" are masonry, "felt" and "velvet" pile,
    # "leather" leather, "glaze" polish.
    "limestone": (material, ("Kasota limestone slate", "cbb796", 0.6), dict(speckle=5, micro=60)),
    "limestone_dark": (material, ("Mankato stone slate", "a99172", 0.58), dict(speckle=7, micro=70)),
    "limestone_floor": (material, ("Kasota floor slate", "cbb796", 0.4), dict(speckle=5, micro=60, coat=0.3)),
    "marble_black": (material, ("Black marble glaze", "1c1b1a", 0.16), dict(coat=0.55, speckle=9)),
    "marble_green": (material, ("Verde marble glaze", "2c4639", 0.18), dict(coat=0.5, speckle=11)),
    "museum_plaster": (material, ("Museum plaster", "d8cbb1", 0.86), dict(speckle=4, micro=45)),
    "ceiling_plaster": (material, ("Ceiling plaster", "e4dac6", 0.88), dict(speckle=3, micro=40)),
    "oxblood_plaster": (material, ("Oxblood plaster", "6e2a24", 0.84), dict(speckle=4, micro=45)),
    "pine_plaster": (material, ("Pine green plaster", "46543f", 0.85), dict(speckle=4, micro=45)),
    "storage_plaster": (material, ("Storage block plaster", "bdb7a9", 0.9), dict(speckle=6, micro=80)),
    "case_felt": (material, ("Case lining felt", "2f2a27", 0.93), dict(speckle=40)),
    "document_felt": (material, ("Document bed felt", "26303b", 0.93), dict(speckle=40)),
    "document_felt_unfaded": (material, ("Document bed felt, unfaded", "1b2633", 0.93), dict(speckle=40)),
    "drawer_baize": (material, ("Drawer baize felt", "4d6b52", 0.93), dict(speckle=40)),
    "rope_velvet": (material, ("Crimson rope velvet", "6a1418", 0.72), dict(velvet=0.5, speckle=8)),
    "bench_leather": (material, ("Bench leather", "3a2418", 0.46), dict(speckle=13, micro=235, coat=0.08)),
    "label_card": (material, ("Label card", "efe7d6", 0.7), {}),
    "panel_cream": (material, ("Panel cream", "e7dcc4", 0.75), {}),
    "placeholder_print": (material, ("Placeholder print", "8a7d68", 0.8), {}),
    "placeholder_map": (material, ("Placeholder map", "cdbf9c", 0.8), {}),
    "plate_glass": (material, ("Frosted plate glaze", "bcd0c8", 0.22), dict(coat=0.6)),
    "cart_grey": (material, ("Cart grey powder coat", "6b7073", 0.5, 0.15), dict(speckle=14)),
    "archival_board": (material, ("Archival board", "e9e3d3", 0.75), {}),
    "blue_board": (material, ("Blue archival board", "a9b9c8", 0.75), {}),
    "blue_paper": (material, ("Blue tinted paper", "c7d2d6", 0.7), dict(speckle=60)),
    "lined_blue": (material, ("Ruled line blue", "7da0c8", 0.6), {}),
    # Rules and handwriting meant to be seen from a step back.
    "rule_pale": (material, ("Rule pale blue", "b9cbdd", 0.7), {}),
    "rule_red": (material, ("Rule pale red", "d99a98", 0.7), {}),
    "pen_blue": (material, ("Ballpoint blue", "4a5f97", 0.7), {}),
    "pencil_yellow": (material, ("Pencil yellow lacquer", "e1a72a", 0.35), {}),
    "status_red": (material, ("Status red", "e0262a", 0.3), dict(emit=("ff3030", 3.0))),
    "enamel_red": (material, ("Red enamel", "a51b1f", 0.32), dict(coat=0.35)),
    "fire_door": (material, ("Fire door enamel glaze", "5d6a63", 0.4), dict(coat=0.3)),
    "primed_board": (material, ("Primed board", "e3ddd0", 0.82), dict(speckle=20)),
    "board_seam": (material, ("Board seam", "a39d90", 0.8), {}),
    "shelf_steel": (material, ("Powder-coated steel", "b4b8b5", 0.48), dict(speckle=6)),
    "slot_dark": (material, ("Upright slots", "2a2d2e", 0.7), {}),
    "carton_buff": (material, ("Record carton", "b7a27c", 0.7), dict(speckle=25)),
    "archive_blue": (material, ("Archival box blue-grey", "56656f", 0.62), dict(speckle=18)),
    "archive_grey": (material, ("Archival box grey", "7b7d78", 0.64), dict(speckle=18)),
    "hoarding_paint": (material, ("Hoarding paint", "3b4a53", 0.78), dict(speckle=15)),
    "hoarding_seam": (material, ("Hoarding seam", "1f282e", 0.85), {}),
    "timeline_field": (material, ("Timeline field", "2d3b46", 0.8), {}),
    "string": (material, ("Tag string", "d9cfb6", 0.85), {}),
    "tag_buff": (material, ("Tag buff", "d8c49a", 0.8), dict(speckle=30)),
    "phone_grey": (material, ("Phone graphite", "3b3d41", 0.42), {}),
    # Charcoal jersey over foam: a mouse pad, a wrist rest.
    "desk_pad": (material, ("Desk pad felt", "3d4046", 0.92), dict(speckle=90)),
    "phone_screen": (material, ("Phone screen", "5d86c4", 0.2), dict(emit=("7fa8e8", 0.6))),
    "sealed_concrete": (material, ("Sealed concrete slate", "8f8c86", 0.55), dict(speckle=10, micro=120, coat=0.15)),
    "exit_sign": (material, ("Exit sign housing", "e9ece6", 0.4), {}),
    "exit_letters": (material, ("Exit lettering", "f4fff6", 0.5), dict(emit=("eafff0", 5.0))),
    "exit_glow": (material, ("Exit green", "28b04a", 0.4), dict(emit=("3cff6a", 5.0))),
    "sign_green": (material, ("Sign green", "1d6b3a", 0.45), {}),
    "clerestory_glass": (material, ("Clerestory glass", "dfe8ef", 0.3), dict(emit=("dce8f3", 1.5))),
    "skylight_glass": (material, ("Skylight glass", "b9cfe2", 0.3), dict(emit=("a9c6e0", 1.0))),
    "lantern_glass": (material, ("Lantern milk glass", "f3dcb4", 0.35), dict(emit=("ffd49a", 1.6))),
    "fluorescent": (material, ("Fluorescent lens", "f4f7fb", 0.3), dict(emit=("f4f8ff", 3.0))),
    # Gallery I (The Second Copy): the birchbark canoe and its tools, and
    # the glacier diorama.
    "birch_bark": (material, ("Birch bark leather", "a2683f", 0.56), dict(speckle=55, micro=160)),
    "birch_inner": (material, ("Birch bark inner leather", "b7834f", 0.72), dict(speckle=40, micro=120)),
    "birch_white": (material, ("Birch bark white leather", "e4ddcc", 0.75), dict(speckle=60, micro=200)),
    "birch_dark": (material, ("Birch winter bark leather", "6f4529", 0.56), dict(speckle=55, micro=160)),
    "birch_tan": (material, ("Birch bark tan leather", "93603a", 0.56), dict(speckle=55, micro=160)),
    "birch_umber": (material, ("Birch bark umber leather", "805234", 0.56), dict(speckle=55, micro=160)),
    # The canoe hull's bark: the same tones under their own names, which a
    # room's export rules can map to its bark picture.
    "canoe_bark": (material, ("Canoe bark golden", "a87b4c", 0.56), dict(speckle=55, micro=160)),
    "canoe_tan": (material, ("Canoe bark tan", "9a6f45", 0.56), dict(speckle=55, micro=160)),
    "canoe_umber": (material, ("Canoe bark umber", "865d3a", 0.56), dict(speckle=55, micro=160)),
    "canoe_dark": (material, ("Canoe bark dark", "714b2d", 0.56), dict(speckle=55, micro=160)),
    "canoe_white": (material, ("Canoe bark white", "ddd3bf", 0.7), dict(speckle=55, micro=160)),
    "bark_streak": (material, ("Birch bark streak leather", "4b3222", 0.72), dict(speckle=20)),
    "lenticel": (material, ("Birch lenticel slate", "3b3430", 0.8), dict(speckle=20)),
    "spruce_gum": (material, ("Spruce gum glaze", "2c2119", 0.26), dict(coat=0.4, speckle=20)),
    "gum_amber": (material, ("Raw gum glaze", "b5782c", 0.22), dict(coat=0.5, speckle=60)),
    "trap_iron": (material, ("Trap iron metal", "6f6a63", 0.45, 0.6), dict(speckle=40, micro=200)),
    "visor_leather": (material, ("Visor leather", "1f1b18", 0.4), dict(coat=0.3)),
    "spruce_root": (material, ("Spruce root lashing", "6b4a2c", 0.62), dict(speckle=60)),
    "bone": (material, ("Bone handle", "d9ccb0", 0.45), dict(speckle=30)),
    "glacier_ice": (material, ("Glacier ice glaze", "cfe2ea", 0.22), dict(coat=0.5, speckle=6)),
    "glacier_dirty": (material, ("Dirty ice glaze", "8a877d", 0.5), dict(coat=0.3, speckle=40)),
    "glacier_strata": (material, ("Banded ice glaze", "86a6b4", 0.28), dict(coat=0.4, speckle=10)),
    "glacier_deep": (material, ("Crevasse blue ice glaze", "6ea3bf", 0.2), dict(coat=0.5, speckle=6)),
    "glacier_shadow": (material, ("Glacier blue ice glaze", "8fb7c9", 0.2), dict(coat=0.5, speckle=6)),
    "meltwater": (material, ("Meltwater glaze", "52707a", 0.08), dict(coat=0.7)),
    "plinth_felt": (material, ("Charcoal plinth felt", "564c43", 0.92), dict(speckle=60, micro=300, velvet=0.3)),
    "kettle_water": (material, ("Kettle pond glaze", "1f4a5c", 0.06), dict(coat=0.8)),
    "till": (material, ("Glacial till slate", "8b8172", 0.9), dict(speckle=30, micro=200)),
    "granite": (material, ("Granite slate", "7b7b79", 0.6), dict(speckle=45, micro=120)),
    "granite_pink": (material, ("Pink granite slate", "94807a", 0.6), dict(speckle=45, micro=120)),
    # Split cedar for canoe sheathing, ribs and gunwales: a plain colour,
    # since tubes and meshes carry no veneer map.
    "cedar": (material, ("Canoe cedar", "b48a62", 0.6), dict(speckle=40, micro=220)),
    "tundra": (material, ("Tundra moss felt", "6c6e47", 0.95), dict(speckle=50)),
    # Gallery II (The Second Copy): a trading post's goods, a voyageur
    # canoe's cargo and a model of Fort Snelling on its bluff.
    "lake_plaster": (material, ("Lake blue plaster", "3c4e60", 0.85), dict(speckle=4, micro=45)),
    "stroud_red": (material, ("Stroud red felt", "8e2a22", 0.9), dict(speckle=50, micro=260, velvet=0.2)),
    "stroud_blue": (material, ("Stroud blue felt", "263459", 0.9), dict(speckle=50, micro=260, velvet=0.2)),
    "stroud_list": (material, ("Stroud list felt", "d6d0bf", 0.9), dict(speckle=40)),
    "blanket_white": (material, ("Point blanket felt", "e3dccb", 0.92), dict(speckle=45, micro=240, velvet=0.15)),
    "blanket_green": (material, ("Blanket green felt", "2e6a48", 0.9), dict(speckle=40, micro=240)),
    "blanket_red": (material, ("Blanket red felt", "a5342b", 0.9), dict(speckle=40, micro=240)),
    "blanket_yellow": (material, ("Blanket yellow felt", "d3a236", 0.9), dict(speckle=40, micro=240)),
    "blanket_indigo": (material, ("Blanket indigo felt", "2c376a", 0.9), dict(speckle=40, micro=240)),
    "copper": (material, ("Copper", "b8693f", 0.32, 0.9), dict(speckle=30, micro=300)),
    "tinned": (material, ("Tinned copper lining", "a9a59c", 0.3, 0.85), dict(speckle=30, micro=300)),
    "copper_dark": (material, ("Tarnished copper", "7a4a2f", 0.45, 0.82), dict(speckle=40, micro=300)),
    "trade_silver": (material, ("Trade silver", "cfccc4", 0.24, 0.95), dict(speckle=20)),
    "beaver": (material, ("Beaver pelt velvet", "4d3727", 0.84), dict(speckle=70, micro=420, velvet=0.5)),
    "beaver_guard": (material, ("Beaver guard hair velvet", "2f2219", 0.8), dict(speckle=70, micro=420, velvet=0.6)),
    "beaver_skin": (material, ("Pelt skin leather", "a27e52", 0.72), dict(speckle=40, micro=200)),
    "willow": (material, ("Willow hoop", "7c6040", 0.62), dict(speckle=40)),
    "tobacco": (material, ("Twist tobacco leather", "553519", 0.7), dict(speckle=60, micro=300)),
    "sinew": (material, ("Sinew lacing", "c4ad86", 0.6), {}),
    "blackboard": (material, ("Blackboard slate", "282c2a", 0.8), dict(speckle=30, micro=300)),
    "chalk": (material, ("Chalk", "e6e4da", 0.92), {}),
    "chalk_ghost": (material, ("Chalk ghost", "4a4e4a", 0.9), {}),
    "rawhide": (material, ("Rawhide leather", "b89a6a", 0.7), dict(speckle=40, micro=200)),
    "bale_canvas": (material, ("Bale tarpaulin", "a8946d", 0.88), dict(speckle=60, micro=300)),
    "bale_rope": (material, ("Bale hawser", "7b6646", 0.85), dict(speckle=60)),
    "vermilion": (material, ("Paddle vermilion paint", "963024", 0.6), dict(speckle=30)),
    "bead_blue": (material, ("Bead blue glaze", "2c5fa4", 0.25), dict(coat=0.4)),
    "bead_white": (material, ("Bead white glaze", "e6e2d6", 0.25), dict(coat=0.4)),
    "bead_red": (material, ("Bead red glaze", "a3232a", 0.25), dict(coat=0.4)),
    "iron_gall": (material, ("Iron gall ink", "3a2a1c", 0.55), {}),
    # Thin printed or drawn rules: lighter than ink, so a hairline holds
    # together at a distance.
    "rule_soft": (material, ("Printed rule", "5a5854", 0.7), {}),
    "ledger_rule": (material, ("Ledger rule", "8fa3b8", 0.7), {}),
    "ledger_red": (material, ("Ledger margin red", "b0473c", 0.7), {}),
    "model_grass": (material, ("Model grass felt", "6b7444", 0.95), dict(speckle=60, micro=300)),
    "model_bluff": (material, ("Model bluff slate", "c4b28b", 0.85), dict(speckle=40, micro=200)),
    "model_flat": (material, ("Model floodplain felt", "7e7b4f", 0.95), dict(speckle=60)),
    "model_river": (material, ("Model river glaze", "3d5d67", 0.3), dict(coat=0.7)),
    "model_shallow": (material, ("Model shallows glaze", "4b6a68", 0.3), dict(coat=0.7)),
    "model_sand": (material, ("Model sand felt", "94835f", 0.95), dict(speckle=60)),
    "model_roof": (material, ("Model roof slate", "5d5048", 0.8), dict(speckle=30)),
    "model_tree": (material, ("Model tree felt", "4b5b34", 0.95), dict(speckle=60)),
    "model_tree_dark": (material, ("Model pine felt", "34452c", 0.95), dict(speckle=60)),
    "model_stone": (material, ("Model limestone slate", "d6cbb2", 0.8), dict(speckle=20, micro=200)),
    "rough_pine": (timber, ("Rough pine", (3.9, 5.0, 5.1), 0.74, 0.0), {}),
    "diorama_sky": (material, ("Diorama backdrop placeholder", "b9c6cc", 0.95), {}),
    # Timbers. The kit's woods all multiply one walnut swatch (in linear
    # colour), so pale woods need large green and blue factors.
    "honey": (timber, ("Honey oak", (3.9, 6.3, 6.7), 0.45, 0.12), {}),
    "maple": (timber, ("School maple", (3.95, 8.0, 11.0), 0.44, 0.12), {}),
    # Pale laminates with a printed ash grain: grey-beige, and whitewashed.
    "greige": (timber, ("Greige ash", (1.78, 4.95, 10.7), 0.5, 0.05), {}),
    "whitewash": (timber, ("Whitewashed ash", (5.7, 17.8, 38.0), 0.5, 0.05), {}),
    "door_walnut": (timber, ("Door walnut", (0.82, 1.5, 2.3), 0.48, 0.12), {}),
    "window_frame": (material, ("Window frame silver", "c3c6c5", 0.5, 0.25), {}),
    "door_oak": (timber, ("Door oak", (2.0, 2.5, 2.5), 0.4, 0.2), {}),
    # A canoe's split cedar sheathing: pale and warm, unvarnished.
    "cedar_sheathing": (timber, ("Cedar sheathing", (6.4, 8.4, 8.6), 0.85, 0.0), {}),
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
