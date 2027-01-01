# Afterlight: pictures

No picture in this room is drawn with code (CLAUDE.md). These came from an image model, and `assets/js/afterlight/prints.js` lists the first two for the room and the offline file. The prompts are kept here in case a picture is ever made again. Nothing is waiting.

The chart is trimmed by 14 pixels at each side and 10 at the top and bottom, which loses its rounded corners. Its water lies between 20% and 80% of the width, so the nine squares do too (`chartGrid` in `prints.js`). The names, soundings, bearings and codes are type set over it in `apparatus.js`, clear of the shores and of the fold down the middle. A new sheet with its water elsewhere needs a new `chartGrid`.

### 1. The pilot chart

File: `assets/afterlight/chart.webp` (2048 × 1442, under 400 KB).

```
A blank antique nautical chart sheet, scanned flat, with no writing on it at all. It will hang framed on the wall of a 1970s coastal research station and be read from about 2 metres away, then close up. The game prints its own squares, soundings, names and codes over the top, so the sheet has to stay pale and quiet.

Subject: one rectangular sheet of heavy rag chart paper filling the whole picture edge to edge. Inside a plain margin lies a long sea sound seen from directly above, as a survey office would engrave it. Broken rocky shores run down the far left and far right edges, with a few small skerries and one narrow island near the top left. Fine engraved hachures and short coastline stipple show the land. Three or four thin depth contours follow each shore. The middle of the sound is open, almost empty water.

Layout: the area from 17% to 95% of the width and from 12% to 92% of the height is the water. Keep that area pale and low in contrast, with no dark mark larger than a pencil dot, because small type goes over it. Keep the shores within the outer 8% of that area.

Style: photorealistic scan of a real copperplate engraving with one flat hand-applied wash, about 1910, used daily since. Soft fold lines once down the middle and once across. Slight foxing in the margins, a faint tea ring in the bottom right corner, pinholes in the four corners, a few rubbed-out pencil marks.

Palette: paper #CBBD98, water wash #B2C1B3, engraving ink #2B3536 thinned to grey, foxing #A98F5E.

Lighting: perfectly even flatbed light, no shadows, no glare, no vignette.

Camera and framing: exactly straight on, no perspective, no table or wall visible, the paper runs off all four edges.

Size: 2048 x 1442 pixels, landscape (1.42:1). It does not need to tile.

Avoid: any letters, numbers, words, compass text, scale text, titles, logos, watermarks, signatures, ships, sea monsters, compass roses, grid lines, borders, frames, people.
```

### 2. The snapshot on Kit's locker

File: `assets/afterlight/locker_photo.webp` (1024 × 1024, under 150 KB).

```
A square amateur snapshot from the summer of 1964, printed small and pinned to a locker in a coastal research station. In the game it is 13 cm wide and seen from half a metre away. Its caption, "HOME / 1964", is printed separately below, so the picture carries no text.

Subject: a white stone lighthouse with a black lantern room on top of a dark sea cliff, taken from a small open boat about 300 metres off. The varnished wooden bow of the boat pokes into the bottom left corner with a coil of rope on it. Low keeper's cottages stand beside the tower. The tower's lamp is lit although it is early evening. Slack swell on the water, a few gulls far off.

Style: photorealistic print from a cheap medium-format box camera. Soft focus toward the corners, horizon tilted about 2 degrees, slight motion blur, gentle film grain, highlights a little blown.

Palette: faded early-sixties colour print. Warm cream highlights #E8D9B4, greenish shadows #2F3B34, washed blue-grey sea #7F8F8E, dull brown cliff #5A4C3C. Reds have nearly gone.

Lighting: low evening sun from the right, warm and hazy, long soft shadows on the cliff.

Camera and framing: eye level from a seated person in the boat. The tower stands in the upper right third and its lantern is clear of the top edge by at least 12% of the height. Keep the lighthouse and the bow at least 5% away from the edges, apart from the bow running out of the bottom left corner.

Size: 1024 x 1024 pixels, square. It does not need to tile.

Avoid: people, faces, hands, any lettering or numbers, boat names, flags, logos, watermarks, date stamps, white print border, frame, modern buildings, wind turbines, sepia monochrome.
```

### 3. The sea from the gallery

File: `assets/afterlight/sound_2.webp` (1248 × 832), from Paul on December 31, 2026, only compressed. It is the view south from the outer gallery. `weather.js` darkens it to the dusk of `sound.webp`, and sets the lighthouse of `sound.webp` on its cliffs. The prompt asked for more pixels:

```
A stormy sea and rocky coast at dusk, seen from a coastal research station. It is the view in another direction from an existing picture of the same place and the same minute, so it must match that picture's weather and light but show a different coast.

Subject: open, heavy sea with long dark swells and white crests. On the right, a line of tall black basalt cliffs steps back into mist, with surf breaking white at the foot. Left of centre, far off, stand two low rocky islets of different sizes. A low, wet headland closes the far left. A few dark wet rocks with foam running off them sit in the bottom left corner only.

Sky: heavy, torn storm cloud, darkest at the top, with slanting curtains of rain. This view faces away from the sunset, so there is no orange glow, only a thin, colder band of pale blue-grey light along the horizon with a trace of dusty rose.

Style: photorealistic, like a sharp photograph from a full-frame camera. Natural wave shapes and real rock texture, no painterly strokes.

Palette: upper sky #213854 to #1D324D, cloud #28374F, light at the horizon #514A55 to #6E7789, far sea #1A2D40, near sea #263544, foam #A9B7C6, rock #11171F.

Lighting: the last cold light of dusk from the sky, low in contrast. No sun, no moon, no lightning.

Camera and framing: eye level from about 15 metres above the water, looking straight out. The sea horizon is dead level, 52% of the way down the picture. Normal lens, no fisheye bending. Keep the outer 5% at the left and right misty and plain.

Size: 3072 x 2048 pixels, landscape (3:2). It does not need to tile.

Avoid: a lighthouse, buildings, town lights, boats, birds, people, a sunset glow, lightning, water drops on the lens, text, logos, watermarks, borders.
```
