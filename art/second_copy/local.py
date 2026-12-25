"""The Second Copy's own finishes: oak and limestone in the tones the
historic wing is written about, plaster for the east galleries, and the
cloth, paint and metal its new exhibits need. Import it before the kit's
props: it retints the shared oak and trim for this room only.
"""

from pathlib import Path

import studio

# The wood swatch is this room's own oak photograph (atlas.py), levelled to
# a grey of 0.1, so a wood's multiplier is ten times its linear colour.
SHEET = Path(__file__).resolve().parents[2] / "assets/second_copy/materials.webp"
_texture = studio.texture


def texture(mat, file):
    if file != "materials.png":
        return _texture(mat, file)
    n = studio.node(mat, "TexImage")
    n.image = studio.data.images.load(str(SHEET), check_existing=True)
    return n.outputs[0]


studio.texture = texture


def tone(code):
    """A wood's multiplier for the sRGB colour it should average."""
    return tuple(round(10 * c, 3) for c in studio.color(code))


def _retint(m, code):
    m["wood"] = tone(code)
    for n in m.node_tree.nodes:
        if n.type in ("MIX_RGB", "MIX") and n.blend_type == "MULTIPLY":
            n.inputs[2].default_value = (*tone(code), 1)
        if n.type == "TEX_IMAGE":
            n.image = studio.data.images.load(str(SHEET), check_existing=True)


# Quarter-sawn oak with fumed-oak mouldings; walnut only where a piece is
# meant to be walnut.
_retint(studio.oak, "b08450")
_retint(studio.ebony, "5b3d27")
_retint(studio.wood, "8a5c37")
for _n in studio.atlas.node_tree.nodes:
    if _n.type == "TEX_IMAGE":
        _n.image = studio.data.images.load(str(SHEET), check_existing=True)

# Old brass, not copper: the shared finishes are tuned for Night Shift's
# lamplight and go orange in this wing's warm light.
for _m, _code in ((studio.brass, "bfa765"), (studio.aged, "87764a"), (studio.bronze, "45362b")):
    _m.diffuse_color = (*studio.color(_code), 1)

# Type stays ink black now that the dark trim is a lighter brown.
INK = studio.material("Printed ink", "221b15", 0.7)
_text = studio.text


def text(label, x, y, z, size, m=None, *args, **kw):
    return _text(label, x, y, z, size, INK if m is None or m is studio.ebony else m, *args, **kw)


studio.text = text

from props import finishes as F  # noqa: E402

material, timber = studio.material, studio.timber
F.SPECS.update(
    {
        # Kasota limestone is a warm buff with a pink cast; the darker
        # Mankato stone picks out its mouldings.
        "limestone": (material, ("Kasota limestone slate", "d9c19c", 0.62), dict(speckle=5, micro=60)),
        "limestone_dark": (material, ("Mankato stone slate", "bfa27c", 0.6), dict(speckle=7, micro=70)),
        # Honed, not polished: a public floor, walked on for a century.
        "marble_black": (material, ("Black marble glaze", "1f1e1c", 0.46), dict(coat=0.08, speckle=60)),
        "marble_green": (material, ("Verde marble glaze", "2c4639", 0.46), dict(coat=0.08, speckle=60)),
        "duct_zinc": (material, ("Galvanised duct paint", "9a9ea0", 0.55), dict(speckle=5, micro=40)),
        "rug_under": (material, ("Rug backing felt", "2c2320", 0.95), {}),
        "limestone_floor": (material, ("Kasota floor slate", "cdb48f", 0.34), dict(speckle=5, micro=60, coat=0.42)),
        # Painted plaster run in moulds, as domes are: no bedding in it.
        "dome_stone": (material, ("Painted dome plaster", "d3c09c", 0.72), dict(speckle=3, micro=45)),
        "museum_plaster": (material, ("Museum plaster", "ddd2ba", 0.88), dict(speckle=4, micro=45)),
        # A pale afternoon sky behind the hall's high windows.
        "clerestory_glass": (material, ("Clerestory glass", "cfdcea", 0.3), dict(emit=("b7d0ea", 1.15))),
        "ground_steel": (material, ("Ground steel metal", "c9cbca", 0.34, 0.6), dict(speckle=8, micro=120)),
        "chest_red": (timber, ("Chest red paint", tone("7e2d25"), 0.6, 0.0), {}),
        # East galleries.
        "dove_plaster": (material, ("Dove grey plaster", "757a80", 0.86), dict(speckle=4, micro=45)),
        "ochre_plaster": (material, ("Depot ochre plaster", "a5925f", 0.86), dict(speckle=4, micro=45)),
        "sage_plaster": (material, ("Celadon plaster", "71867a", 0.86), dict(speckle=4, micro=45)),
        # Printed boards: a field, and a band in each gallery's colour.
        "board_field": (material, ("Exhibit board", "f2ebdb", 0.72), {}),
        "band_1": (material, ("Pine band", "3f5638", 0.7), {}),
        "band_2": (material, ("Lake band", "31506b", 0.7), {}),
        "band_3": (material, ("Oxblood band", "7a2c24", 0.7), {}),
        "band_4": (material, ("Slate blue band", "3d4854", 0.7), {}),
        "band_5": (material, ("Ochre band", "93641d", 0.7), {}),
        "band_6": (material, ("Teal band", "24605c", 0.7), {}),
        # Metals that read as metal: hammered copper, blued steel.
        "copper": (material, ("Hammered copper metal", "e8a27a", 0.17, 0.96), dict(micro=300)),
        "tobacco": (material, ("Twist tobacco leather", "523319", 0.6), dict(speckle=60, micro=300)),
        "copper_dark": (material, ("Tarnished copper metal", "80503a", 0.36, 0.9), dict(speckle=40, micro=300)),
        # Exit signs: a green panel lit from behind, its letters brighter.
        "exit_glow": (material, ("Exit green", "28b04a", 0.4), dict(emit=("0f7a30", 0.8))),
        "exit_letters": (material, ("Exit lettering", "f4fff6", 0.5), dict(emit=("f0fff2", 1.6))),
        # The doors' kick plates: brushed, and scuffed dull at shoe height.
        "kick_steel": (material, ("Kick plate steel", "b4b6b5", 0.4, 0.5), dict(speckle=30)),
        "worn_steel": (material, ("Worn steel metal", "8d8d8a", 0.36, 0.9), dict(speckle=30)),
        "ore": (material, ("Hematite ore slate", "5e2b20", 0.82), dict(speckle=30, micro=160)),
        "ore_dark": (material, ("Dark hematite slate", "3c1f19", 0.7), dict(speckle=30, micro=160)),
        # Trunks, cloth and leather.
        "canvas_green": (material, ("Trunk canvas felt", "46553f", 0.85), dict(speckle=40, micro=200)),
        "canvas_brown": (material, ("Brown canvas felt", "6d5236", 0.86), dict(speckle=40, micro=200)),
        "canvas_khaki": (material, ("Haversack canvas felt", "8d8058", 0.9), dict(speckle=50, micro=220)),
        "trunk_blue": (material, ("Chest blue paint", "35566e", 0.62), dict(speckle=18, micro=120)),
        "honey": (timber, ("Honey oak", tone("b98a4f"), 0.45, 0.12), {}),
        # The trading post's weathered boards, and a canoe's split cedar.
        "rough_pine": (timber, ("Rough pine", tone("94714b"), 0.78, 0.0), {}),
        "cedar_sheathing": (timber, ("Cedar sheathing", tone("c69a66"), 0.85, 0.0), {}),
        "safety_yellow": (material, ("Safety yellow plastic", "e0ae12", 0.45), dict(coat=0.2)),
        "hardboard": (material, ("Hardboard brown", "6d4a2c", 0.7), dict(speckle=30, micro=200)),
        "pen_blue": (material, ("Pen blue ink", "1f3570", 0.8), {}),
        "walnut_ink": (material, ("Walnut ink", "5a4630", 0.9), {}),
        "date_band": (material, ("Timeline date band", "1c2528", 0.6), {}),
        "bay_mount": (material, ("Timeline mount felt", "3d5254", 0.95), dict(speckle=45, micro=220)),
        "order_green": (material, ("Order board green", "2f4238", 0.8), dict(speckle=8)),
        # Finishes that are a photograph on one of the picture sheets
        # (stage.py's kinds), tinted by the colour here.
        "ice_front": (material, ("Ice front", "ffffff", 0.35), {}),
        "tundra_ground": (material, ("Tundra picture", "bfc2cd", 0.95), {}),
        "model_edge": (material, ("Model cut edge", "6b5a43", 0.85), {}),
        "model_road": (material, ("Model road", "b59c72", 0.95), dict(speckle=40, micro=240)),
        "model_tree": (material, ("Model tree felt", "5f7339", 0.95), dict(speckle=60)),
        "model_tree_dark": (material, ("Model pine felt", "3f5433", 0.95), dict(speckle=60)),
        "model_turf": (material, ("Turf picture", "b9c58d", 0.95), {}),
        "foam_leaf": (material, ("Foliage picture", "a9c474", 0.95), {}),
        "foam_dark": (material, ("Dark foliage picture", "6f8a50", 0.95), {}),
        "strata": (material, ("Strata picture", "e9dcc0", 0.9), {}),
        "granite_picture": (material, ("Granite picture", "94a3b6", 0.9), {}),
        "granite_warm": (material, ("Warm granite picture", "a19faf", 0.9), {}),
        "taconite_picture": (material, ("Taconite picture", "4c5662", 0.62), {}),
        "birch_picture": (material, ("Birch bark picture", "f4efe6", 0.78), {}),
        "bark_picture": (material, ("Pine bark picture", "dcd8d2", 0.95), {}),
        "ore_picture": (material, ("Ore picture", "ffd6c6", 0.8), {}),
        "ore_dark_picture": (material, ("Dark ore picture", "b3968c", 0.7), {}),
        "masonry": (material, ("Masonry picture", "f3e8cf", 0.85), {}),
        "sign_bronze": (material, ("Sign bronze", "2b2019", 0.55), {}),
        "sign_gold": (material, ("Sign lettering", "e6bd62", 0.5), {}),
        "mount_shadow": (material, ("Empty mount", "b9b2a0", 0.9), {}),
        "cobble_a": (material, ("Cobble granite", "9a8f86", 0.8), dict(speckle=60, micro=160)),
        "cobble_b": (material, ("Cobble basalt", "5a5d60", 0.7), dict(speckle=40, micro=160)),
        "cobble_c": (material, ("Cobble agate", "9c5a40", 0.6), dict(speckle=40, micro=160)),
        "walnut_cabinet": (timber, ("Cabinet walnut", tone("6a4226"), 0.36, 0.35), {}),
        "walnut_burl": (timber, ("Burl walnut", tone("8a5a30"), 0.3, 0.45), {}),
        "panel_walnut": (timber, ("Panelling walnut", tone("7a5433"), 0.55, 0.1), {}),
        "grille_cloth": (material, ("Grille cloth", "9a7d4c", 0.9), dict(speckle=70, micro=260)),
        "dial_glow": (material, ("Radio dial glow", "f4dfae", 0.6), dict(emit=("ffcf87", 0.9))),
        "bakelite": (material, ("Brown bakelite", "2b1a12", 0.28), dict(coat=0.5)),
        "mohair": (material, ("Mohair plush", "6d3f3a", 0.95), dict(speckle=50, micro=240)),
        "mohair_dark": (material, ("Mohair piping", "5a332d", 0.9), {}),
        "silk_shade": (material, ("Silk lampshade", "ead9ae", 0.85), dict(emit=("ffd79a", 0.55))),
        "rug_a": (material, ("Rag rug wine", "6a2f33", 0.96), dict(speckle=60, micro=240)),
        "rug_b": (material, ("Rag rug oat", "b8a683", 0.96), dict(speckle=60, micro=240)),
        "rug_c": (material, ("Rag rug blue", "3f5870", 0.96), dict(speckle=60, micro=240)),
        "shag": (material, ("Harvest gold shag", "a9793a", 0.98), dict(speckle=60, micro=260)),
        "tv_mask": (material, ("Television mask", "2c2a27", 0.5), {}),
        "tv_glass": (material, ("Television glass", "2a302e", 0.12), dict(coat=0.6)),
        "vinyl_orange": (material, ("Burnt orange vinyl", "a44c1f", 0.42), dict(coat=0.25)),
        "on_air_glass": (material, ("On air glass", "8c1512", 0.4), dict(emit=("ff2a18", 0.7))),
        "on_air_type": (material, ("On air letters", "ffe9d8", 0.5), dict(emit=("ffe2c8", 1.5))),
        "log_green": (material, ("Log board green", "3a4d40", 0.8), dict(speckle=8)),
        "model_marble": (material, ("Model white marble", "e4e1d6", 0.55), dict(speckle=5)),
        "model_granite": (material, ("Model grey granite", "a9a49a", 0.8), dict(speckle=30, micro=220)),
        "model_gold": (material, ("Model gilding metal", "d9a63c", 0.3, 0.95), {}),
        "book_cover": (material, ("Guest book leather", "4a1f1e", 0.6), dict(speckle=20)),
        "model_chimney": (material, ("Model chimney", "6b4a3c", 0.9), {}),
        "model_glass": (material, ("Model window dark", "3a4448", 0.35), {}),
        "model_lawn": (material, ("Model lawn", "5e7040", 0.95), dict(speckle=50, micro=240)),
        "model_leaf": (material, ("Model leaves", "4a6233", 0.95), dict(speckle=50, micro=240)),
        "rule_blue": (material, ("Ruled line blue", "8fa3b5", 0.9), {}),
        "suffrage_purple": (material, ("Suffrage purple cloth", "4f3568", 0.9), dict(speckle=20, micro=200)),
        "suffrage_white": (material, ("Suffrage white cloth", "e9e2d0", 0.9), dict(speckle=10, micro=200)),
        "suffrage_gold": (material, ("Suffrage gold cloth", "c79a35", 0.9), dict(speckle=20, micro=200)),
        "trunk_red": (material, ("Chest red paint", "87342a", 0.62), dict(speckle=18, micro=120)),
        "tin": (material, ("Embossed tin metal", "8b8f8e", 0.45, 0.7), dict(speckle=30)),
        "strap": (material, ("Strap leather", "5a3520", 0.62), dict(speckle=25, micro=200)),
        "tan_leather": (material, ("Tan case leather", "94602f", 0.55), dict(speckle=20, micro=200, coat=0.05)),
        "wool_navy": (material, ("Union blue wool felt", "232e46", 0.93), dict(speckle=50, micro=260, velvet=0.2)),
        "wool_sky": (material, ("Sky blue kersey felt", "5d6b76", 0.97), dict(speckle=50, micro=260)),
        "drum_blue": (material, ("Drum shell blue", "2f4a6b", 0.5), dict(coat=0.25, speckle=9)),
        "drum_red": (material, ("Drum hoop red", "7d2f26", 0.5), dict(coat=0.25, speckle=9)),
        "drumhead": (material, ("Drumhead skin leather", "e6d9bd", 0.7), dict(speckle=20)),
        "rope_hemp": (material, ("Hemp rope", "b59f74", 0.9), dict(speckle=60)),
        "flag_faded_red": (material, ("Faded silk red felt", "8a4038", 0.8), dict(velvet=0.15)),
        "flag_faded_white": (material, ("Faded silk white felt", "d9ccae", 0.8), dict(velvet=0.15)),
        "flag_faded_blue": (material, ("Faded silk blue felt", "39466a", 0.8), dict(velvet=0.15)),
        "flag_gold": (material, ("Painted flag gold", "c79a3c", 0.5), {}),
        "pocket_felt": (material, ("Cause board felt", "3a444d", 0.93), dict(speckle=40)),
        "slot_board": (material, ("Empty pocket", "59636b", 0.85), {}),
        "burlap": (material, ("Flour sack felt", "ddd0b0", 0.94), dict(speckle=70, micro=260)),
        "bark_pine": (material, ("Pine bark masonry", "5b4435", 0.95), dict(speckle=30, micro=140)),
        "pine_wood": (timber, ("Sawn pine", tone("cfa56a"), 0.7, 0.05), {}),
        "pine_ring": (material, ("Pine ring", "a9763f", 0.75), {}),
        "banner_cream": (material, ("Banner silk felt", "ece2c8", 0.8), dict(velvet=0.3)),
        "banner_gold": (material, ("Suffrage gold felt", "d8a22c", 0.75), dict(velvet=0.3)),
        "banner_purple": (material, ("Suffrage purple felt", "4b2b66", 0.75), dict(velvet=0.3)),
        "moquette": (material, ("Mohair green velvet", "5a6a49", 0.8), dict(speckle=60, velvet=0.5)),
        "shag_orange": (material, ("Shag orange velvet", "b9622a", 0.95), dict(speckle=70, velvet=0.4)),
        "shag_gold": (material, ("Harvest gold velvet", "b68a35", 0.9), dict(speckle=60, velvet=0.4)),
        "rag_red": (material, ("Rag rug red felt", "8c3a33", 0.93), dict(speckle=40)),
        "rag_blue": (material, ("Rag rug blue felt", "3f5872", 0.93), dict(speckle=40)),
        "rag_cream": (material, ("Rag rug cream felt", "cdbf9f", 0.93), dict(speckle=40)),
        "rag_green": (material, ("Rag rug green felt", "5c6b4a", 0.93), dict(speckle=40)),
        "rag_brown": (material, ("Rag rug brown felt", "5f4634", 0.93), dict(speckle=40)),
        "grille_cloth": (material, ("Grille cloth felt", "8a6f45", 0.9), dict(speckle=90)),
        "floor_oak_1": (timber, ("Floor oak 1", tone("a67d50"), 0.42, 0.25), {}),
        "floor_oak_2": (timber, ("Floor oak 2", tone("9b7248"), 0.42, 0.25), {}),
        "floor_oak_3": (timber, ("Floor oak 3", tone("b08a5c"), 0.42, 0.25), {}),
        "floor_oak_4": (timber, ("Floor oak 4", tone("8e6640"), 0.42, 0.25), {}),
        "wagon_deck": (timber, ("Wagon deck", tone("8a7354"), 0.6, 0.05), {}),
        "tie_wood": (timber, ("Tarred timber", tone("4a3828"), 0.8, 0.0), {}),
        "barrel_oak": (timber, ("Barrel staves", tone("a9834f"), 0.7, 0.05), {}),
        "log_end": (material, ("Sawn log end", "d8b27a", 0.8), dict(speckle=14, micro=120)),
        "tub_steel": (material, ("Mine car steel metal", "5d4a40", 0.62, 0.45), dict(speckle=24, micro=160)),
        "trunk_red": (material, ("Trunk red enamel", "7c2c25", 0.5), dict(speckle=10, micro=90)),
        "cork": (material, ("Map cork slate", "a67c4e", 0.92), dict(speckle=60, micro=220)),
        "newsprint": (material, ("Old newsprint", "e4d8ba", 0.88), dict(speckle=16)),
        "model_ground": (material, ("Model ground slate", "7d7257", 0.92), dict(speckle=40, micro=200)),
        "model_window": (material, ("Model window light", "e8d9ae", 0.6), dict(emit=("ffe2a8", 0.45))),
        "slate_roof": (material, ("Model roof slate", "4c4f52", 0.8), dict(speckle=20, micro=160)),
        "case_linen": (material, ("Case linen felt", "a89c86", 0.93), dict(speckle=60, micro=240)),
        "walnut_veneer": (timber, ("Radio veneer", tone("7c4a28"), 0.28, 0.5), {}),
        "walnut_dark": (timber, ("Radio dark veneer", tone("45291a"), 0.28, 0.5), {}),
        "teak": (timber, ("Teak laminate", tone("966238"), 0.42, 0.2), {}),
        "wallpaper_1930": (material, ("Parlour wallpaper", "b9ac8a", 0.85), dict(speckle=6)),
        "wallpaper_1970": (material, ("Panelled den wallpaper", "7a5a35", 0.7), dict(speckle=6)),
        "bakelite": (material, ("Bakelite", "2a1711", 0.24), dict(coat=0.6)),
        "dial_glow": (material, ("Radio dial glow", "e9b866", 0.4), dict(emit=("ffc26a", 2.2))),
        "tube_glass": (material, ("Dark picture tube", "252b29", 0.08), dict(coat=0.9)),
        "on_air": (material, ("On air lens", "8a1f18", 0.3), dict(emit=("ff4a35", 1.6))),
        "lamp_shade": (material, ("Lamp shade parchment", "ecd9b0", 0.8), dict(emit=("ffd79a", 1.1))),
        "marble_white": (material, ("White Georgia marble polish", "ece8df", 0.45), dict(coat=0.15)),
        "model_gilt": (material, ("Model gilt metal", "e0b04a", 0.3, 0.9), {}),
        "granite": (material, ("Grey granite slate", "9c9892", 0.8), dict(speckle=40)),
        "millstone": (material, ("Mill limestone slate", "c9bfa8", 0.85), dict(speckle=18, micro=160)),
        "rail_steel": (material, ("Rail steel metal", "7a7570", 0.4, 0.85), dict(speckle=20)),
        "enamel_green": (material, ("Green enamel", "2f5a3c", 0.35), dict(coat=0.4)),
        "enamel_white": (material, ("White enamel", "ece8de", 0.35), dict(coat=0.4)),
        "pin_red": (material, ("Pin red", "c0392b", 0.35), dict(coat=0.4)),
        "caution_yellow": (material, ("Caution yellow", "f0b81c", 0.5), {}),
        "water_glass": (material, ("Model race glaze", "38585c", 0.26), dict(coat=0.8)),
    }
)
for _name in ("limestone", "limestone_dark", "limestone_floor", "museum_plaster", "copper", "copper_dark", "tobacco", "model_tree", "model_tree_dark"):
    F._made.pop(_name, None)
