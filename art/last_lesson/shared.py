"""Materials and atlas regions shared by the classroom and the nook.

Material names choose the game shader's close-up detail family
(see art/CATALOG.md): "plaster" and "slate" get masonry grit, "felt" and
"velvet" get pile, "Bookcloth" and "wool" keep their speckle."""

from layout import UV
import studio
from studio import material, timber

# The kit's woods all multiply one walnut swatch (in linear colour), so pale
# woods need large green and blue factors to lose the walnut's red.
maple = timber("Maple", (3.0, 5.2, 6.0), 0.55, 0.1)
# Seventy years of boots: the floor is duller than the desks.
floor_maple = timber("Floor maple", (2.7, 4.5, 5.0), 0.7, 0.04)
beadboard = timber("Varnished beadboard", (2.1, 3.3, 3.2), 0.48, 0.16)
# Golden quarter-sawn oak for the school's millwork and desks, warmer and
# yellower than the kit's walnut-based oak.
oak = timber("Golden oak", (2.5, 4.0, 4.2), 0.42, 0.2)
# Every box in these materials gets veneer UVs like the kit's woods.
studio.woods.update({maple, floor_maple, beadboard, oak})
plaster = material("Schoolroom plaster", "a7ad8f", 0.86, speckle=4, micro=45)
cream = material("Cream plaster", "d9cdb0", 0.84, speckle=4, micro=45)
slate = material("Chalk slate", "1d2a25", 0.78, speckle=6, micro=160)
chalk = material("Chalk", "ece8dc", 0.92)
felt = material("Eraser felt", "4b4038", 0.95, speckle=40)
radiator_paint = material("Silver radiator enamel", "9c9a93", 0.42, 0.62, speckle=20, micro=120)


def map_uv():
    return UV["map"]
