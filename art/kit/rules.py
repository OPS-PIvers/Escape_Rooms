"""Default export rules. A room's stage.py can subclass Rules and set RULES."""

import numpy as np


class Rules:
    """Per-room export rules. A room's stage.py may subclass and set RULES."""

    # Materials with these names get a fixed shader kind (see archiveModel.js).
    kinds = {"Art": 2}
    # Emissive materials default to kind 4; these names get their own kind.
    emissive = {}
    # Lights inside these items switch with the desk-lamp uniform.
    switched = {"lamp"}
    # Materials left out of the export entirely.
    skipped = {"Glazing"}
    # Pieces split into 2.5 m zones for frustum culling.
    zoned = {"building"}
    # The baker's stand-in for bounce light: None keeps Night Shift's warm
    # and cool fill; a room may give (r, g, b, gain) instead.
    fill = None
    # (reach in metres, share of direct light it shades[, contact]) for the
    # openness term; contact (0-1) adds a 15 cm look that darkens where
    # things meet. None keeps Night Shift's (.29, .25). Needs `fill`.
    occlusion = None
    # Share of the fill (0-1) that goes out with the switched lights, for a
    # room that can lose its power. Needs `fill` and `occlusion`.
    fill_switched = 0.0
    # True bakes real bounced light: every surface lights its neighbours in
    # its own colour, and `fill`, `occlusion` and `fill_switched` are unused.
    # Needs FINE_LIGHT in the game. print_image is the sheet of the printed
    # finishes, for their colours, and haze a trace of light everywhere.
    bounced = False
    print_image = None
    haze = 0.0
    # With `bounced`: how much a surface darkens within 15 cm of what stands
    # on it (0 to 1), for contact finer than the light charts.
    contact = 0.0
    # Light a part's corners that sit inside a neighbour (a chair rail let
    # into its posts) from the first open spot along it, so thin parts don't
    # fade to black where they join. True looks along the corner's longest
    # edge; "every edge" takes the nearest open point on any of them, for
    # parts sunk along a whole side (a pilaster in its pedestal).
    unbury = False
    # For a plain bake (no `bounced`): chart samples that see less than this
    # share of open space are under something and take their light from beside
    # it, so nothing small wears a ragged dark hem. 0 leaves them black.
    buried = 0.0
    # Scatters the rounding of softened charts (see `softness`), so a slow
    # gradient on a dim ceiling doesn't step from one 8-bit level to the next.
    dither = False
    # Count finishes that look alike once (they share a material slot).
    merge_finishes = False
    # Pieces whose corners snap to one half-millimetre grid shared by the
    # whole room. Zones are stored with their own 16-bit ranges, so without
    # it a wall's neighbours round differently and pinholes sparkle along
    # the join.
    welded = frozenset()
    # Metres. Positions are 16-bit steps across each piece, so a keycap is
    # stored to the thousandth of a millimetre. Nothing is stored finer than
    # this, and a room file with many small pieces packs smaller for it.
    finest = 0.0
    # Evens out a tint that wavers by one step in 255 from texel to texel on
    # the light charts: rounding, not light, and a third of their size.
    settle_tint = False
    # Metres. Light charts that meet on one flat wall are traced apart, and
    # differ by a step or two at the join: a faint line in a dim room. Both
    # sides are brought to one value there, over this far. 0 leaves them.
    stitch = 0.0

    def in_preview(self, obj, name, p):
        """Whether a part is drawn while moving on slow devices."""
        size = np.sort(np.ptp(p, axis=0))
        return size[-1] > 0.057 or (size[1] > 0.03 and size[0] > 0.017)

    def charted(self, name, mat):
        """Whether large flat quads of this piece get light-atlas charts."""
        return True

    def table_top(self, obj, name, mat):
        """Whether an object's level top gets one chart of its own although
        it isn't a rectangle. Without one a round or oval table is lit at
        its corners alone, and a book on it leaves a smear."""
        return False

    def smallest_chart(self, name):
        """Square metres. Smaller flat faces get light at their corners only,
        which smears a dark corner over the whole of a short brick."""
        return 0.018

    def softness(self, name, mat):
        """How far (metres) to spread the light over a piece's upright faces,
        where a crowd of overlapping leg shadows would read as stains."""
        return 0.0

    def stands_free(self, name, mat):
        """Whether a softened piece's faces end at their own edges (a panel
        under a desk) instead of running on into the next, as a wall's do.
        Their light is then spread right up to the edge."""
        return False

    def softness_below(self, name, mat):
        """The same for faces that look down, such as a ceiling."""
        return 0.0

    def softness_top(self, name):
        """The same for a round or oval table top (see table_top), whose
        chart is coarser than the edge of a thing lying on it."""
        return 0.0

    def softness_points(self, name):
        """How far (metres) to spread the light of a piece's points, for
        padded shapes that get no light charts."""
        return 0.0

    def longest_edge(self, obj, name, mat):
        """Faces too small or too odd in shape for a light chart are lit at
        their corners. Return a length in metres to give big ones points in
        between, no further apart than that: a chair's padded panels are
        otherwise as dark as the crevice their corners meet in. 0 leaves
        the model as it is."""
        return 0.0

    def thin(self, obj, name, mat):
        """Whether an object is finer than the light charts can draw a
        shadow of (a stool's wire frame): it is lit, but casts none."""
        return False

    # True spreads the light over faces that look down as well.
    soft_overhead = False

    # Pieces whose light charts are sampled where probes() puts them too, not
    # only their corners. probes() must move each face as a whole.
    moved_charts = frozenset()

    def density_on(self, name, mat):
        """Light-chart texels a metre for one finish of a piece, where a
        room gives some of them more than the rest."""
        return self.density(name)

    def density(self, name):
        """Light-chart texels per metre."""
        return 61

    def sends_back(self, name, centres, colour):
        """The share of light a piece's triangles return, one row each, for
        a room whose shader darkens a surface or whose colours are not its
        materials' own. Used with `bounced`."""
        return colour

    def casts_shadow(self, name):
        """Pieces that move aside during play can be left out as occluders."""
        return True

    def probes(self, name, points):
        """Move light samples, e.g. to light a drawer where it opens to."""
        return points

    def touch_up(self, name, verts, light, materials):
        """Adjust baked vertex light in place after tracing."""
