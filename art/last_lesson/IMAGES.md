# The Last Lesson: pictures

Claude doesn't draw pictures with code (CLAUDE.md). Nothing is missing. Write the prompt for the next one here.

## In the game

### The pencil drawing in a desk

`assets/lesson/avery_sketch.webp` (1000 × 1300), from Paul on December 24, 2026, only compressed. It lies in one of the pupils' desks and shows full size on the page that opens with it. `drawing()` in `assets/js/lesson/keepsakes.js` and `.pupil-sketch` in `assets/css/lesson.css` cut the paper along the torn corners in the picture. The prompt it was made from:

```
A child's pencil drawing on one small sheet of cheap school paper from 1957, scanned flat. In the game it lies in an open wooden school desk, 20 cm wide and 26 cm tall. The player sees it from about a metre away, then picks it up to look closely.

Subject: a teacher seen from behind, standing at a blackboard and reaching up with chalk in her right hand, as a nine-year-old at the back of the class would draw her. She is a simple figure with a bun, a long-sleeved cardigan, a wide skirt to the shins and sturdy shoes. The blackboard behind her is a wobbly rectangle, shaded in with quick slanting strokes that miss the corners. Above her head someone has drawn a small oval halo and then rubbed it out, so only a faint ghost of the oval and a grey smudge are left. At the bottom edge the tops of two desks poke into the picture.

Style: a photorealistic scan of a real child's drawing. Soft graphite, uneven pressure, lines gone over twice, slightly wrong proportions, a thumb smudge near the edge. Charming and observant, not polished. No colour except the pencil.

Palette: paper #E9DFC6 with faint tan ageing toward the edges #D8C8A4, graphite from #8A8782 to #4A4844. Nothing darker.

Lighting: even flatbed light, no shadows, no vignette.

Camera and framing: exactly straight on, portrait. The paper fills the whole picture to all four edges. Keep the figure and the blackboard inside the middle 80%. One soft crease runs across the middle, and one corner is slightly dog-eared.

Size: 1000 x 1300 pixels, portrait (10:13). It does not need to tile.

Avoid: any letters, numbers, words or signature, writing on the blackboard, a visible face, colour crayon, ink outlines, cartoon or clip-art style, logos, watermarks, borders, frames, a table or hands around the paper.
```

### Four more trees for the yard

`assets/lesson/spruce_2.webp` (1728 × 576), from Paul on December 31, 2026. `sky/trees.py` makes it from `sky/evergreens.png`: it only clears a pale haze from under the trees' edges. `KINDS` in `assets/js/lesson/winter.js` lists the six trees of both sheets. This sheet has fewer pixels than the first, so its trees stand further off. The prompt asked for more:

```
Four separate winter evergreens in one row, cut out on a fully transparent background, for the edge of a snowy school yard in Minnesota.

Subject, left to right: (1) a tall, narrow balsam fir with a pointed top and short, dense branches; (2) an old white spruce, broad and a little lopsided, with a gap on its right side two thirds of the way up; (3) a young spruce, bushy to the ground and only two thirds as tall as the others; (4) a red pine with a bare straight trunk for its lower half and a loose rounded crown. Snow from last night lies thick on the upper side of the branches, with dark green needles showing underneath. No two trees share a shape.

Style: photorealistic, like a cut-out from a sharp photograph. Single needles and twigs show at the edges.

Palette: needles #24332B to #3E5145, snow in the light #EEF1F7, snow in shade #9FB2D0, bark #4C4038.

Lighting: soft, even light from an open sky in the early morning, slightly brighter from above. No direct sun, no cast shadows, no glow round the edges.

Camera and framing: straight on from far away with a long lens, each trunk upright. Each tree stands in the middle of its own quarter of the picture with empty space all round, and nothing crosses from one quarter into the next. All four trunks end on the same level line 2% above the bottom edge. The three taller trees reach 2% below the top edge.

Size: 3072 x 1024 pixels (3:1), each tree in a space 768 pixels wide. PNG with real transparency. It does not need to tile.

Avoid: ground, snow on the ground, a background, sky, haze, a white or coloured outline round the branches, blurred edges, Christmas lights or decorations, people, animals, text, logos, watermarks.
```

### The horizon

`assets/lesson/horizon.jpg` (4096 × 708) goes all the way round the yard. `sky/horizon.py` joins it from two pictures: `morning.jpg`, with the sun and the farm, and behind the school `sky/back.jpg` (2406 × 416), from Paul on December 31, 2026. `back.jpg` holds the whole circle, but at half the sharpness of `morning.jpg`, so only the part that `morning.jpg` doesn't cover is used. A picture of the whole circle at 8192 × 1416 could replace both. The prompt for it:

```
A panorama of the whole horizon, 360 degrees, round a country schoolyard in Minnesota at sunrise in February. The left and right edges join without a seam. In the game it is wrapped round the player as the far background.

Subject: flat snow fields with a line of distant woods all the way round, about half a mile off. The woods are bare cottonwoods and oaks white with frost, low frosted brush, and small dark spruces, singly and in twos and threes, and no group repeats. There is one gap with a low rise and open fields, and in it one small red barn with a grey silo, far away. No roads, poles, wires, houses or fences.

Sky: the sun has just cleared the trees, a small pale yellow disc, exactly one quarter of the way across from the left edge. Round it the sky is gold, then apricot, then rose, with thin level bands of cloud lit from below. Going away from the sun both ways the sky changes slowly and evenly to dusty pink over the trees and soft blue higher up. On the side opposite the sun it is quiet: pale blue above a thin band of mauve, with hardly any cloud.

Style: photorealistic, like a very sharp stitched photograph taken with a long lens. Twigs show against the sky. Even grain, no painterly strokes.

Palette: sky blue #91ACD2, rose #E7A3A8, apricot #F9B48A, gold #FFD27A, mauve haze #B9A3C4, woods #6F6A86 to #8C86A4, frost #D8D3E4, spruce #3F4A5E, snow #A9B5DA.

Lighting: only the low sun and the open sky. Trees near the sun are dark with bright rims. Those opposite it are lit softly from the front and a little pink.

Camera and framing: eye level, straight ahead, with no fisheye bending. The line where the snow meets the woods is dead level, 64% of the way down the picture from edge to edge. The tallest trees reach no higher than 42% of the way down. The snow in the bottom third is smooth and empty.

Size: 8192 x 1416 pixels. It must tile without a seam from left to right, not from top to bottom.

Avoid: a second sun or a second glow, lens flare, stars, birds, people, animals, vehicles, buildings other than the one barn and silo, footprints, text, logos, watermarks, borders, and mirrored or repeated trees.
```
