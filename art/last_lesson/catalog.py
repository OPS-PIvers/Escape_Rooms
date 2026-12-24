"""The Last Lesson's reusable props for art/kit/contact_sheet.py."""

from props import boiler_room as B
from props import theatre as S
from props import reading as R
from props import schoolroom as C
from studio import group, item  # noqa: F401
from shared import pine


def _wall():
    B.rubble_wall(2.4, 0, 1.5, [(1.0, 1.6, 0.8, 1.2)], seed=3)


def _heap():
    B.coal_heap(0.8, 0.7, lambda u, v: 0.12 + 0.5 * (1 - u) * (0.4 + 0.6 * v))


def _irons():
    for k, make in enumerate((B.poker, B.ash_rake, B.flue_hook)):
        with B.on_wall(k * 0.14, 0, 0):
            make()


PROPS = [
    ("coal boiler", B.sectional_boiler, (0.75, -1.0, 0.3)),
    ("coal boiler front", B.sectional_boiler, (0.12, -1.0, 0.08)),
    ("tool board", B.tool_board, (0.1, -1.0, 0.1)),
    ("carpenters bench", lambda: B.carpenters_bench(m=pine), (0.5, -1.0, 0.5)),
    ("bench vise", B.bench_vise, (-0.7, -1.0, 0.6)),
    ("gramophone", lambda: B.gramophone(), (0.4, -1.0, 0.4)),
    ("ash can", B.ash_can, (0.4, -1.0, 0.7)),
    ("ash can lid", B.ash_can_lid),
    ("coal heap", _heap, (0.8, -1.0, 0.7)),
    ("coal shovel", B.coal_shovel, (0.4, -1.0, 0.2)),
    ("fire irons", _irons, (0.2, -1.0, 0.1)),
    ("rubble wall", _wall, (0.4, -1.0, 0.2)),
    ("pull bulb", B.pull_bulb, (0.4, -1.0, 0.1)),
    ("oil can", B.pump_oiler),
    ("nail tin", lambda: B.tin(fill="nails")),
    ("screw tin", lambda: B.tin(0.045, 0.07, B.tin_red, None, "screws")),
    ("enamel mug", B.enamel_mug),
    ("paint can", lambda: B.paint_can(B.section_paint)),
    ("tool tote", lambda: B.tool_tote(m=pine), (0.5, -1.0, 0.7)),
    ("rag", B.folded_rag),
    ("push broom", B.push_broom),
    ("balance scale", B.balance_scale, (0.3, -1.0, 0.4)),
    ("dress form", S.dress_form, (0.4, -1.0, 0.15)),
    ("dress form crown", S.dress_form, (0.3, -1.0, 0.5)),
    ("play star", S.play_star, (0.4, -0.6, 1.0)),
    ("steamer trunk", S.steamer_trunk, (0.5, -1.0, 0.5)),
    ("enamel pendant", R.enamel_pendant, (0.4, -1.0, -0.35)),
    ("barn lantern", R.barn_lantern, (0.4, -1.0, 0.15)),
    ("open book", R.open_book, (0.3, -1.0, 0.7)),
    ("floor cushion", R.cushion, (0.4, -1.0, 0.7)),
    ("folded blanket", R.folded_blanket, (0.5, -1.0, 0.5)),
    ("rolled map", R.rolled_map, (0.4, -1.0, 0.5)),
    ("tied magazines", R.tied_magazines, (0.5, -1.0, 0.7)),
    ("carton", R.carton, (0.5, -1.0, 0.4)),
    ("column radiator", C.column_radiator, (0.5, -1.0, 0.35)),
    ("radiator valve", lambda: C.column_radiator(3), (-0.7, -1.0, 0.5)),
    ("knit scarf", C.knit_scarf, (0.3, -1.0, 0.15)),
    ("loving cup", lambda: C.loving_cup(("DISTRICT NO. 4", "SPELLING")), (0.3, -1.0, 0.25)),
    ("globe bowl", lambda: C.globe_bowl(0.21, False, 0.1), (0.3, -0.8, 1.0)),
    ("pencil jar", C.pencil_jar, (0.3, -1.0, 0.5)),
    ("apple", C.apple, (0.3, -1.0, 0.4)),
    ("school slate", lambda: C.school_slate(sums=((-0.09, 0.04, "7 x 8 = 56", 0.03),)), (0.2, -0.6, 1.0)),
    ("door snow", B.drifted_snow, (0.3, 1.0, 0.6)),
]
