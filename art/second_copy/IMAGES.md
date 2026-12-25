# The Second Copy: pictures

No picture in this room is drawn with code (CLAUDE.md). Until each one arrives, its frame holds a flat placeholder colour. There are two kinds:

- **Archival, public domain.** Real records stay real: nothing historical is generated. Each source is recorded here when it is chosen.
- **Prompts for Paul.** Paintings and views that make no claim to be a historical record. Paste the prompt into an image model, then put the file at the path given.

All files go in `art/second_copy/pictures/`. `art/second_copy/atlas.py` pastes each one, only resized, into its slot in the room's picture atlas (`assets/second_copy/materials.webp`) and the frame shows it once the set is exported again:

    /opt/escape-tools/bin/python art/second_copy/atlas.py
    /opt/escape-tools/bin/python art/kit/export.py --room art/second_copy --quality 24 --lib /opt/escape-tools/nightlight.so --out assets/second_copy/room.bin
    /opt/escape-tools/bin/python art/kit/compact.py assets/second_copy/room.bin

A picture without a slot in `atlas.SLOTS` needs one added first.

## Arrived

| Where | File | Source and rights |
|---|---|---|
| Hall, west wall, near the fire doors | `hall_prairie.jpg` | From prompt 1, 2048 × 1434, supplied by Paul. |
| Hall, west wall, near the rotunda | `hall_pines.jpg` | From prompt 2, 2048 × 1434, supplied by Paul. |
| Hall, east wall, near the fire doors | `hall_north_shore.jpg` | From prompt 3, 2048 × 1434, supplied by Paul. |
| Hall, east wall, near the rotunda | `hall_river_bluffs.jpg` | From prompt 4, 2048 × 1434, supplied by Paul. |
| Gallery III, the bed of the map table | `map_minnesota2.jpg` | Charles C. Royce, *Indian Land Cessions in the United States*, 18th Annual Report of the Bureau of American Ethnology (1899), plate CXLI, "Minnesota 2" (A. Hoen & Co., lith.). Library of Congress, https://www.loc.gov/item/13023487/. Rights: "The contents of this collection are in the public domain and are free to use and reuse." Lies on its side in the atlas. Served resized as `assets/second_copy/treaty_map.jpg` for the table's close-up page. |
| Gallery III, the coloured land on the five glass plates | `assets/second_copy/cessions.json` (outlines, not a picture) | Outlines of the 1837, 1851, 1854, 1855 and 1863 cessions, simplified from *Tribal Land Cessions in the United States*, US Forest Service (digitised from Royce's plates), clipped to Minnesota and fitted to the plate above. A US federal work, public domain. |
| Timeline bay 1849 | `bay_1849.jpg` | Capt. John Pope, *Map of the Territory of Minnesota exhibiting the route of the expedition to the Red River of the North, in the summer of 1849*, drawn by P. S. Morawski (1849). Library of Congress, https://www.loc.gov/item/74696065/. Rights: free to use and reuse (no Rights Advisory on the record); a US federal work. Cropped to the title cartouche, Lake Superior and the northern territory, so it reads at the bay's small size. |
| Rotunda, west of the entrance arch | `rotunda_capitol.jpg` | *Minnesota state capitol, St. Paul, Minn.*, Detroit Publishing Co., c1908, glass negative. Library of Congress, https://www.loc.gov/item/2016814524/. Rights: "No known restrictions on publication." Border and catalogue number trimmed. |
| Rotunda, east of the entrance arch | `rotunda_falls.jpg` | *St. Anthony's Falls, Minneapolis, Minn.*, Detroit Publishing Co., c1908, glass negative. Library of Congress, https://www.loc.gov/item/2016814542/. Rights: "No known restrictions on publication." Border trimmed. |
| Hall, west wall beside the old front doors (frame 1.3 × 0.59 m) | `hall_minneapolis.jpg` | *Panoramic view of Minneapolis*, Peter Schawang, deposited May 25, 1915, photographic print, the middle of three joined sheets. Library of Congress, https://www.loc.gov/item/2007662311/. Rights: "No known restrictions on publication." Cropped inside the sheet's edges. With the next one on a small sheet of its own, `assets/second_copy/cities.webp` (shader kind 6.2 in `view.js`). |
| Hall, east wall beside the old front doors (frame 1.3 × 0.59 m) | `hall_saint_paul.jpg` | *Panoramic view of St. Paul, Minn.*, Haines Photo Co., c1911, photographic print, the left of two joined sheets. Library of Congress, https://www.loc.gov/item/2007662333/. Rights: "No known restrictions on publication." Cropped inside the sheet's edges. |
| Gallery III, south wall | `g3_ramsey.jpg` | *Hon. Alexander Ramsey*, Brady-Handy collection, between 1855 and 1865, wet-plate negative. Library of Congress, https://www.loc.gov/item/2017896918/. Rights: "No known restrictions on publication." |
| Gallery III, south wall, over the plate rack (frame 1.1 × 0.84 m) | `g3_saint_paul.jpg` | *Saint Paul, capital of Minnesota, August 1853*, daguerreotyped by J. E. Whitney, lithograph by Endicott & Co. Library of Congress, LC-DIG-ppmsca-94294, https://www.loc.gov/item/2013647342/. Rights: "No known restrictions on publication." Sheet edges trimmed. |
| Gallery III, north wall (frame 1.0 × 0.75 m) | `g3_capitol.jpg` | "The Capitol" (the first territorial capitol, where both 1857 conventions met), wood engraving signed J. W. Orr, in J. Fletcher Williams, *A History of the City of Saint Paul* (Minnesota Historical Society, 1876), p. 339. Internet Archive, https://archive.org/details/historyofcityofs00will. Public domain: published in the US in 1876. |
| Gallery III, west wall (frame 1.62 × 0.9 m) | `g3_treaty.jpg` | "The Treaty of Traverse des Sioux", a halftone of Frank B. Mayer's painting, in William Watts Folwell, *A History of Minnesota*, vol. 1 (Minnesota Historical Society, 1921), opposite p. 280. Internet Archive, https://archive.org/details/historyofminneso01folwuoft ("NOT_IN_COPYRIGHT"). Page margins and caption trimmed. It shows Dakota people; hung at Paul's go-ahead. |
| Timeline bay 1948 | `bay_1948.jpg` | *[Senator Hubert Humphrey announcing that he will run for president, Washington, D.C.]*, John T. Bledsoe, 1959, U.S. News & World Report Magazine Photograph Collection. Library of Congress, https://www.loc.gov/item/2021792148/. Rights: "No known restrictions on publication." Film border trimmed. No free picture of the 1948 speech itself was found, so the bay's label card says "Photographed in 1959". |
| Gallery III, constitution case (blue copy) | `constitution_paper_blue.jpg` | From prompt 5, 2000 × 1500, supplied by Paul. Blank paper only: the 1857 words are set over it in the room (`assets/js/second_copy/props.js`). Served resized as `assets/second_copy/paper_blue.jpg`. |
| Gallery III, constitution case (white copy) | `constitution_paper_white.jpg` | From prompt 6, 2000 × 1500, supplied by Paul. Blank paper only, as above. Served resized as `assets/second_copy/paper_white.jpg`. |
| Gallery I, glacier diorama backdrop (north wall) | `g1_diorama_sky.jpg` | From prompt 7, 3574 × 1152, supplied by Paul. Mapped across the whole curved cyclorama (`museum.diorama_window`). |
| Gallery I, west wall, south frame | `g1_prairie.jpg` | From prompt 8, 2496 × 1664, supplied by Paul. |
| Gallery I, west wall, middle frame | `g1_big_woods.jpg` | From prompt 9, 2496 × 1664, supplied by Paul. |
| Gallery I, west wall, north frame | `g1_north_woods.jpg` | From prompt 10, 2496 × 1664, supplied by Paul. |
| Gallery I, birchbark canoe hull | `canoe_bark.jpg` | From prompt 11, 2880 × 1440, supplied by Paul; stored at 2048 × 1024. Its own sheet, not in the atlas: `atlas.py` writes `assets/second_copy/bark.webp` and its average colour to `assets/js/second_copy/bark.js`, and each sewn sheet of the hull takes a window of it (`museum.birchbark_canoe`, shader kind 6 in `view.js`). |
| Gallery II, north wall (frame 1.2 × 0.68 m) | `g2_scott.jpg` | Portraits of Dred Scott and Harriet Scott, wood engravings in *Frank Leslie's Illustrated Newspaper*, June 27, 1857, p. 49. Library of Congress, https://www.loc.gov/item/2002707034/ (LC-DIG-ds-12470). Rights: "No known restrictions on publication." Cropped to the two portraits; the page's article text and captions are left out. On the second picture sheet (`atlas.SHEET2`). |
| Gallery II, east wall (frame 0.88 × 0.85 m) | `g2_fort.jpg` | *Fort Snelling--at the Junctions of the Mississippi and Minnesota, Minnesota*, Whitney & Zimmerman, stereograph, between 1865 and 1875. Library of Congress, https://www.loc.gov/item/2024722742/ (LC-DIG-stereo-1s53917). Rights: "No known restrictions on publication." The left frame only. On the second picture sheet. |
| Gallery II, west wall, captioned GRAND PORTAGE (frame 1.5 × 1.0 m) | `g2_portage.jpg` | From prompt 12, 1248 × 832, supplied by Paul. On the second picture sheet. |
| Gallery II, south wall, over the north canoe (frame 2.0 × 1.0 m) | `g2_voyageurs.jpg` | From prompt 13, 1408 × 704, supplied by Paul. On the second picture sheet. |
| Gallery II, beaver pelts (the two hooped pelts and the counter's pack) | `beaver_fur.jpg` | From prompt 14, 1024 × 1024, tiling, supplied by Paul. Its own sheet like the bark: `atlas.py` writes `assets/second_copy/fur.webp` and its average colour to `assets/js/second_copy/bark.js`; the fur sides take UVs from `museum.fur_uv` and repeat it every 0.3 m (shader kind 6.45 in `view.js`). |
| Hall, the view out of the six high windows | `hall_window_view.jpg` | From prompt 15, 2048 × 1260, supplied by Paul. `atlas.py` writes `assets/second_copy/window.webp`, and `view.js` (`viewOut`) hangs it 12 m outside the windows on both sides of the hall, 30 m wide, so the treetops shift against the sash as you walk. Seen at a slant past its edges, it repeats mirrored. |
| Gallery I, the canoe maker's rolls, sewn sheet and scrap of white bark | `birch_white.jpg` | From prompt 16, 2048 × 2048 (0.4 m square of bark), supplied by Paul; 580 × 580 on the second sheet. Its two peeled patches each appear twice, half the picture apart, so every piece takes a window under that size and no patch shows twice on one (`furnish._birch`, `museum.bark_roll`, `bark_panel`, `pitch_cake`). |
| Gallery I, glacier diorama, the ice front | `g1_ice_front.jpg` | *Hubbard Glacier*, Tongass National Forest, Susan Oehlers, US Forest Service, August 2012, https://www.flickr.com/photos/alaska_region/8141797694. A US federal work, public domain. Mirrored, cropped to the ice front and its exposure lifted; laid over the modelled cliff (`diorama.py`). The scene's label says which glacier it is modeled on. |
| Gallery IV, south wall (frame 0.93 × 1.15 m) | `g4_gettysburg.jpg` | *Field of Gettysburg, July 1st, 2nd & 3rd, 1863*, Theodore Ditterline (New York: C. A. Alvord, 1863). Library of Congress, https://www.loc.gov/item/99447499/. Public domain: published in the US in 1863. |
| Gallery V, east wall, the letters map (1.24 × 1.86 m) | `g5_railroad.jpg` | A railroad map of Minnesota, 1891. University of North Texas Libraries, The Portal to Texas History, https://texashistory.unt.edu/ark:/67531/metapth220440/. Public domain: published in the US in 1891. Served resized as `assets/second_copy/rail_map.jpg` for the puzzle page. |
| Gallery V, north wall, a load of logs | `g5_logs.jpg` | Library of Congress, https://www.loc.gov/item/90706237/. Pine Island, Minnesota, 1909. Rights: "No known restrictions on publication." |
| Gallery V, north wall, emigrants on deck | `g5_emigrants.jpg` | Library of Congress, https://www.loc.gov/item/97501632/, 1902. Rights: "No known restrictions on publication." |
| Gallery V, south wall, the ore docks | `g5_ore_docks.jpg` | The ore docks at Duluth, Detroit Publishing Co., about 1905. Library of Congress, https://www.loc.gov/item/2016795926/. Rights: "No known restrictions on publication." |
| Gallery V, south wall, the Mahoning pit | `g5_mahoning.jpg` | Hibbing, Minnesota, August 1941, Farm Security Administration. Library of Congress, https://www.loc.gov/item/2017813470/. A US federal work; no known restrictions. |
| Gallery V, east wall, packing flour | `g5_flour.jpg` | Minneapolis, September 1939, Farm Security Administration. Library of Congress, https://www.loc.gov/item/2017718951/. A US federal work; no known restrictions. |
| Gallery VI, north wall, the suffrage banner | `g6_suffrage.jpg` | "Minnesota Day" on the White House picket line, 1917. Records of the National Woman's Party, Library of Congress, https://www.loc.gov/item/mnwp000215/. No known restrictions. |
| Gallery VI, north wall, garden posters | `g6_vitamins.jpg`, `g6_grow.jpg` | Office of War Information and Work Projects Administration posters. Library of Congress, https://www.loc.gov/item/96507418/ and https://www.loc.gov/item/99400959/. US federal works, public domain. |
| Gallery VI, south wall, the capitol | `g6_capitol.jpg` | The same record as the rotunda's (`rotunda_capitol.jpg`), another crop. |
| Every wood finish | `tex_oak_veneer.jpg` | *Oak Veneer 01*, Poly Haven, CC0, https://polyhaven.com/a/oak_veneer_01. Levelled to an even grey so each wood keeps its own colour (`atlas.levelled`). |
| Every limestone finish | `tex_limestone.jpg` | *Marble 007*, ambientCG, CC0, https://ambientcg.com/a/Marble007 (scaled to 1024 x 1024). A warm mottled stone standing in for Kasota limestone, which is marked the same way by old burrows. Its own sheet, `assets/second_copy/stone.webp` (shader kind 0.3 in `view.js`). |
| Glacier diorama ground; Fort Snelling model's turf, bluff and walls | `tex_tundra.jpg`, `tex_strata.jpg`, `tex_masonry.jpg` | *Aerial Grass Rock*, *Cliff Side* and *Rock Wall 08*, Poly Haven, CC0, https://polyhaven.com/a/aerial_grass_rock, https://polyhaven.com/a/cliff_side, https://polyhaven.com/a/rock_wall_08. On the second picture sheet. |
| Gallery V, iron ore in the car and the case | `tex_rock_face.jpg` | *Rock Face*, Poly Haven, CC0, https://polyhaven.com/a/rock_face, a band across it. |
| Gallery V, the sawlogs' bark | `tex_pine_bark.jpg` | *Pine Bark*, Poly Haven, CC0, https://polyhaven.com/a/pine_bark, cropped to its left half. |
| Gallery I, the Three Waters relief | `art/second_copy/data/minnesota.json.gz`, written by `relief_data.py` (heights and outlines, not a picture) | Heights: *ETOPO 2022*, 30 arc-seconds, NOAA National Centers for Environmental Information, https://doi.org/10.25921/fd45-gt74. A US federal work, public domain. Lakes, rivers and the state's border: Natural Earth, 1:10 million, https://www.naturalearthdata.com, public domain. |

## Still waiting (vertical slice)

| Where | Size in the room | Status | File |
|---|---|---|---|
| Gallery III, in the case once loaded | 0.42 × 0.56 m | The Minnesota Historical Society has full-colour scans of both handwritten 1857 copies, but its terms say display must be pre-approved. Ask the Society for permission. Until then the case shows the 1857 opening (heading, preamble, Article 1, Sections 1 to 6, as far as the two leaves hold) written in a copperplate script font (Pinyon Script, SIL Open Font License, `assets/second_copy/fonts/`), word by word with the ink of a dipped pen on the blank period paper from prompts 5 and 6. | `constitution_blue.jpg`, `constitution_white.jpg` |

Photographs of Dakota and Anishinaabe people are used only where the American Indian education staff approve them. The treaty print went up at Paul's go-ahead.

## Prompt 1: tallgrass prairie (hall)

```
Subject and use: an oil painting of a southern Minnesota tallgrass prairie in late summer, hung in a gilt frame on a limestone museum hall wall; players see it from 2 to 5 metres away.
Style: a 19th-century American landscape oil painting, Hudson River School manner, visible brushwork, slightly aged varnish, sitting naturally under a warm brass picture light.
Palette: golden grass (#c9a24a), sage green (#7e8c5a), soft sky blue (#9fb7c9), warm cream clouds (#efe3c8), a hint of purple prairie clover.
Lighting: late afternoon sun from the left, long soft shadows, warm light.
Camera and framing: eye-level view across rolling prairie to a low horizon one third from the bottom, a few bur oaks on a distant rise; nothing important within 5 % of any edge.
Size: 2048 × 1434 pixels (10:7), landscape. Does not tile.
Avoid: no text or signature, no people, no buildings, no animals in the foreground, no frame or border, no logos or watermarks.
```

## Prompt 2: white pines (hall)

```
Subject and use: an oil painting of an old-growth white pine forest by a northern Minnesota lake, hung in a gilt frame on a limestone museum hall wall; seen from 2 to 5 metres.
Style: a 19th-century American landscape oil painting, Hudson River School manner, visible brushwork, aged varnish, warm under a brass picture light.
Palette: deep pine green (#2f4a3a), bark brown (#6a4a32), lake blue-grey (#7d93a0), morning mist white (#e6e6dc).
Lighting: early morning, low sun through mist from the right, soft and cool with warm highlights on the trunks.
Camera and framing: eye level on the shore, tall pines on the left two thirds, calm water and a far shore on the right; keep the treetops inside the top edge.
Size: 2048 × 1434 pixels (10:7), landscape. Does not tile.
Avoid: no text or signature, no people, no canoes, no buildings, no frame or border, no logos or watermarks.
```

## Prompt 3: North Shore (hall)

```
Subject and use: an oil painting of Lake Superior's rocky North Shore with a waterfall meeting the lake, hung in a gilt frame on a limestone museum hall wall; seen from 2 to 5 metres.
Style: a 19th-century American landscape oil painting, visible brushwork, aged varnish, warm under a brass picture light.
Palette: basalt grey-black (#3a3a3c), birch white (#e9e4d6), autumn orange (#c8702e), lake slate blue (#4f6b7c).
Lighting: overcast autumn day, soft even light with a brighter band on the horizon.
Camera and framing: from a rocky point looking along the shore, the waterfall on the left, open lake to a far horizon on the right; nothing important near the edges.
Size: 2048 × 1434 pixels (10:7), landscape. Does not tile.
Avoid: no text or signature, no people, no lighthouses or buildings, no ships, no frame or border, no logos or watermarks.
```

## Prompt 4: river bluffs (hall)

```
Subject and use: an oil painting of the Mississippi River valley with high wooded limestone bluffs in southeastern Minnesota, hung in a gilt frame on a limestone museum hall wall; seen from 2 to 5 metres.
Style: a 19th-century American landscape oil painting, visible brushwork, aged varnish, warm under a brass picture light.
Palette: river silver-blue (#8da3b0), bluff limestone (#c9b58e), summer green (#5d7a45), warm evening sky (#f1d29a).
Lighting: summer evening, sun low on the right, warm glow on the bluffs, cooler shadow on the water.
Camera and framing: from a high bluff looking down the river as it bends away; horizon about two fifths from the top; nothing important near the edges.
Size: 2048 × 1434 pixels (10:7), landscape. Does not tile.
Avoid: no text or signature, no people, no boats, no towns, bridges or railways, no frame or border, no logos or watermarks.
```

## Prompt 5: blank blue-tinted paper (constitution case)

Goes at `art/second_copy/pictures/constitution_paper_blue.jpg`. The 1857 text is written over it in type, so the paper must be blank.

```
Subject and use: a flat, straight-on scan of two facing pages of blank 1850s blue-tinted writing paper, the left and right leaves of an open handwritten document, lying under glass in a museum case; seen from about 1 metre.
Style: photoreal archival scan, evenly lit, no perspective.
Palette: pale blue-grey paper (#c9d6e2), slightly warmer and darker at the edges (#b9c3c9), faint brown age spots (#a8916f).
Lighting: flat and even, as on a scanner bed; no shadows except a soft fold down the exact vertical centre where the two leaves meet.
Camera and framing: exactly straight down, both leaves filling the whole image edge to edge, the fold on the vertical centre line; no table, felt or background showing.
Size: 2048 × 1536 pixels (4:3), landscape. Does not tile.
Avoid: no writing, ink, ruled lines, letters, numbers, seals or signatures of any kind; no stains bigger than a fingertip; no tears or holes; no frame or border; no logos or watermarks.
```

## Prompt 6: blank white paper (constitution case)

Goes at `art/second_copy/pictures/constitution_paper_white.jpg`.

```
Subject and use: a flat, straight-on scan of two facing pages of blank 1850s white rag writing paper, gone slightly ivory with age, the left and right leaves of an open handwritten document, lying under glass in a museum case; seen from about 1 metre.
Style: photoreal archival scan, evenly lit, no perspective.
Palette: warm ivory paper (#ece5d4), slightly darker toward the edges (#d9cdb2), faint brown age spots (#a8916f).
Lighting: flat and even, as on a scanner bed; no shadows except a soft fold down the exact vertical centre where the two leaves meet.
Camera and framing: exactly straight down, both leaves filling the whole image edge to edge, the fold on the vertical centre line; no table, felt or background showing.
Size: 2048 × 1536 pixels (4:3), landscape. Does not tile.
Avoid: no writing, ink, ruled lines, letters, numbers, seals or signatures of any kind; no stains bigger than a fingertip; no tears or holes; no frame or border; no logos or watermarks.
```

## Prompt 7: glacier diorama backdrop (Gallery I)

```
Subject and use: the painted backdrop of a museum diorama, showing the edge of the last glacier in Minnesota about 12,000 years ago. It is printed on a curved cyclorama behind a model scene: the model has a blue-white ice cliff at the left meeting a grey meltwater lake, a gravel ridge with grey boulders in front, and a flat outwash plain of gravel and low green-brown tundra moss at the right. The painting must continue that land into the distance. Players see it through glass from 1 to 3 metres away.
Style: a classic natural-history-museum diorama background painting, realistic but painterly, soft atmospheric perspective, in the manner of 1930s to 1950s museum habitat dioramas. Matte, no gloss.
Palette: glacier white (#e8f0f2) and ice blue (#8fb7c9) at the left, slate meltwater (#52707a), grey till (#8b8172), tundra olive (#6c6e47), pale cool sky (#c9d6de) fading to warm cream (#efe6d6) near the horizon.
Lighting: overcast late-summer daylight, cool and soft, light from slightly left, no hard shadows.
Camera and framing: a very wide panorama at eye level. The horizon sits 18 % up from the bottom edge across the whole width. Left quarter: the ice sheet's edge continues as a low white wall stretching away to the left horizon, with meltwater streams. Centre: a broad grey meltwater lake narrowing into the distance, low gravel ridges, small scattered icebergs. Right quarter: a flat outwash plain with braided streams, a few low dark spruce trees far away, more tundra. Sky fills the top 80 %: high thin cloud, calm. The left and right ends wrap round the diorama's sides, so keep both ends simple (sky, distant land) and the same height of horizon.
Size: 4096 × 1320 pixels (about 3.1:1), landscape. Does not tile.
Avoid: no text or signature, no people, no animals, no buildings, no trees in the left half, no strong sun or dramatic sunset, no frame or border, no logos or watermarks, no visible seams or vignettes.
```

## Prompt 8: tallgrass prairie (Gallery I biome view)

```
Subject and use: a nature photograph of native tallgrass prairie in western Minnesota in late August, framed on the wall of a museum gallery about land and ecosystems; seen from 1.5 to 4 metres away. It should read as a modern colour photograph, different from the oil paintings in the museum's hall.
Style: a fine-art landscape photograph, natural colour, printed matte, realistic, sharp foreground.
Palette: big bluestem in bronze and wine-red (#8a4b3a), Indian grass gold (#c9a24a), green (#6f8a4a), purple blazing star and yellow goldenrod accents, blue sky (#8fb3d1) with white cumulus.
Lighting: late afternoon sun from the left, warm, gentle shadows in the grass.
Camera and framing: eye level, slightly low, grass heads in sharp focus in the lower third, a gently rolling prairie to a far horizon about one third from the bottom, open sky above. Nothing important within 5 % of any edge.
Size: 1800 × 1200 pixels (3:2), landscape. Does not tile.
Avoid: no text, no people, no buildings, fences, roads, power lines or farm fields, no animals, no frame or border, no logos or watermarks.
```

## Prompt 9: Big Woods deciduous forest (Gallery I biome view)

```
Subject and use: a nature photograph inside a mature maple-basswood forest (the "Big Woods" of south-central Minnesota) in early October, framed on the wall of a museum gallery about land and ecosystems; seen from 1.5 to 4 metres away. It should read as a modern colour photograph.
Style: a fine-art landscape photograph, natural colour, printed matte, realistic.
Palette: sugar maple orange and red (#c8602a, #a83a26), basswood yellow (#d4b048), dark grey trunks (#4a4440), leaf litter brown (#7a5a3a), a little remaining green.
Lighting: soft morning light filtering through the canopy from the upper right, gentle shafts, no harsh contrast.
Camera and framing: eye level, looking along a gentle slope between tall straight trunks, the canopy filling the top third, leaf-covered ground in the lower third, depth fading into soft light. Nothing important within 5 % of any edge.
Size: 1800 × 1200 pixels (3:2), landscape. Does not tile.
Avoid: no text, no people, no trails, signs, benches or buildings, no animals, no frame or border, no logos or watermarks.
```

## Prompt 10: northern coniferous forest (Gallery I biome view)

```
Subject and use: a nature photograph of northern Minnesota's coniferous forest on the edge of a quiet lake, with red and white pine, spruce, balsam fir and a few white birch on pink-grey granite bedrock, in early summer; framed on the wall of a museum gallery about land and ecosystems; seen from 1.5 to 4 metres away. It should read as a modern colour photograph, different in mood from the hall's pine painting.
Style: a fine-art landscape photograph, natural colour, printed matte, realistic.
Palette: deep conifer green (#2f4a3a), birch white (#e9e6de), granite pink-grey (#94807a), lichen grey-green (#9aa58a), lake slate-blue (#5c7584), pale sky.
Lighting: clear early morning, low sun from the left, a little mist on the water, cool overall with warm light on the trunks.
Camera and framing: eye level from a rocky shore, bedrock and lichen in the near foreground, a shoreline of mixed conifers and a few birches across the middle, still water reflecting them. Nothing important within 5 % of any edge.
Size: 1800 × 1200 pixels (3:2), landscape. Does not tile.
Avoid: no text, no people, no canoes, docks, cabins or buildings, no animals, no frame or border, no logos or watermarks.
```

## Prompt 11: birchbark canoe hull texture (Gallery I)

```
A seamless, tileable texture photograph of the outside skin of a traditional birchbark canoe, for a 3D museum model. Use: it wraps the canoe's hull, which visitors see from 1 to 3 metres away. The image's horizontal axis runs along the canoe's length and covers about 1.5 m by 0.75 m of bark.

Subject: one continuous sheet of birch bark seen straight on and filling the whole frame. Show the warm inner face of the bark, which is the side that faces outward on these canoes. Include fine dark horizontal lenticel dashes of many lengths running left to right, faint horizontal growth bands, gentle mottling, slight papery fibre, a few small scuffs and a few darker weathered patches. The bark should be aged by years of use but whole: no holes, tears or peeling.

Style: photoreal macro surface scan, like a material library scan. Sharp detail everywhere, no depth of field.

Palette: warm golden tan to reddish brown, centred on #A2683F, ranging from #B07A4D in the light areas to #6F4529 in the dark areas. Lenticels a dark umber, #3B2A1F. No white outer birch bark.

Lighting: flat, even and shadowless, like a scanned albedo map. No highlights, no shine, no vignette and no directional shading, because the 3D scene adds its own lighting.

Camera and framing: perfectly orthographic and straight on, with no perspective and no curvature. The texture fills the frame to every edge.

Size: 2048 × 1024 pixels, 2:1. It must tile seamlessly on both axes, with no visible repeat seam when copies are placed side by side or stacked.

Avoid: stitching, seams, lacing, spruce gum, ribs, gunwales or any canoe structure (the model adds these). Also avoid cut edges, decorations, etched or scraped designs, symbols, text, lettering, logos, watermarks, borders, frames, people and hands.
```

## Prompt 12: Grand Portage interpretive map (Gallery II)

```
Subject and use: a modern museum interpretive map of the Grand Portage, the fur traders' path around the falls of the Pigeon River in far northeastern Minnesota, framed on the wall of a history gallery about the fur trade, under a caption reading "GRAND PORTAGE"; seen from 1 to 4 metres away. It is a museum-made graphic, not a historical document.
Content: Lake Superior's shore across the bottom right, with Grand Portage Bay and a small stockaded trading post at its head, labelled "Grand Portage". A dotted trail runs north-west about nine miles through forest and over ridges to the Pigeon River, ending at a second small stockade labelled "Fort Charlotte". The Pigeon River winds from the upper left down to Lake Superior at the right, with its falls marked and labelled "High Falls" and "Cascades". A small canoe symbol on the lake and another on the river above Fort Charlotte. A north arrow in the top left corner and a simple scale bar labelled "0" and "3 miles" in the bottom left.
Text: only these labels, spelled exactly: "Lake Superior", "Grand Portage", "Fort Charlotte", "Pigeon River", "High Falls", "Cascades", "0", "3 miles". Small serif capitals and lower case, dark brown ink. No title (the wall caption gives it).
Style: a hand-painted museum map in watercolour and ink, like a mid-20th-century national park interpretive map: soft relief shading on the ridges, stippled forest, calm and legible.
Palette: lake blue (#6f8fa3), forest greens (#5d6e4a, #7d8a5c), ridge grey-brown (#8a7d68), paper cream (#ece2c8), trail and label ink dark brown (#3a2a1c), stockades in warm brown (#7a5a3a).
Lighting: flat, even, like a printed map; no shadows, no paper texture creases.
Camera and framing: straight on, top-down map, filling the whole image. Keep labels and the trail at least 5 % in from every edge.
Size: 1536 × 1024 pixels (3:2), landscape. Does not tile.
Avoid: any text other than the labels listed, no people, no portraits, no modern roads, highways, towns or borders, no logos, watermarks or signatures, no frame or border.
```

## Prompt 13: voyageurs in a north canoe on Lake Superior (Gallery II)

```
Subject and use: a painting of a fur-trade north canoe paddled by a crew of eight voyageurs along the rocky north shore of Lake Superior at dawn, about 1800. It hangs in a gilt frame over a real birchbark north canoe in a museum gallery about the fur trade; seen from 1.5 to 4 metres away.
Style: a 19th-century oil painting in the documentary manner of Canadian fur-trade canoe paintings of the 1860s and 1870s: careful, quiet, realistic, slightly soft, with visible but fine brushwork and a warm varnish tone. Matte, no gloss.
Content: one long birchbark canoe, cream and tan bark with dark stitched seams and a red-painted design on the raised bow and stern, low in the water with canvas-wrapped bales and kegs amidships. The paddlers kneel in pairs, small in the scene, seen from the side and a little behind, wearing red or blue knitted caps, loose shirts and coloured sashes; a steersman stands at the stern with a long paddle. Behind them, dark spruce and pine on pink-grey granite headlands fade into morning mist; calm grey-blue water with long reflections.
Palette: lake grey-blue (#6b7e8a), mist cream (#e4ddcf), spruce green-black (#2e3a2e), granite pink-grey (#9a837a), bark tan (#c9a77c), caps and sashes in muted red (#a8402f) and blue (#3e5a7a).
Lighting: early morning, low sun hidden in mist to the left, soft warm light on the bark and paddles, cool shadows.
Camera and framing: a wide view from the water at the canoe's height. The canoe crosses the lower middle from left to right, taking about 60 % of the width, its bow pointing right. Shore and headlands across the upper middle, sky in the top third. Nothing important within 5 % of any edge.
Size: 2048 × 1024 pixels (2:1), landscape. Does not tile.
Avoid: no text, signature or date, no recognisable faces (the figures are small and seen from behind or the side), no weapons, no flags, no modern boats or buildings, no frame or border, no logos or watermarks.
```

## Prompt 14: beaver fur texture (Gallery II, optional)

```
A seamless, tileable texture photograph of the fur side of a dried, stretched beaver pelt, for 3D museum props: two pelts hung on willow hoops on a wall and a tied pack of pelts on a trading-post counter, seen from 1 to 4 metres away. The image covers about 30 cm by 30 cm of fur.
Subject: dense, short, soft underfur with longer glossy guard hairs lying flat in one direction (top to bottom of the image), slight natural partings and swirls, a few flattened patches where pelts were pressed together in a pack. Whole and clean: no holes, seams, skin edges, heads, tails or paws.
Style: photoreal macro surface scan, like a material library scan; sharp everywhere, no depth of field.
Palette: rich warm brown centred on #5a3e2a, from #7a5638 in the lighter tips to #2f2219 in the dark underfur; guard hairs with a faint golden sheen.
Lighting: flat, even and shadowless, like a scanned albedo map; no highlights or vignette, because the 3D scene adds its own lighting.
Camera and framing: perfectly orthographic, straight down onto the fur, filling the frame to every edge.
Size: 1024 × 1024 pixels, 1:1. Must tile seamlessly on both axes with no visible seam or repeat.
Avoid: no skin side, no stitching, hoops, cords or labels, no text, logos, watermarks or borders, no animals or body parts.
```

## Prompt 15: the view through the hall's high windows

```
Subject and use: the view through the high clerestory windows of an old limestone museum hall in a Minnesota city, mid-afternoon in May, seen from the floor 4 to 8 metres below, so mostly sky. It sits behind three oak sash windows on each side of the hall, each 2.6 m wide by 1.6 m high, and is seen between dark glazing bars.
Style: a photorealistic photograph, natural and unprocessed, slightly soft as if through old glass.
Content: a pale blue spring sky with thin high cloud taking the upper three quarters. Along the bottom quarter, the tops of bur oaks and elms just coming into leaf, and one plain limestone parapet of the museum's own roof in the lowest strip.
Palette: sky (#c9dcea) paling to warm white (#f4efe2) near the horizon, new leaf green (#a9b46a), limestone buff (#d9c19c).
Lighting: sun out of frame to the south-west, warm and low-angled on the treetops and parapet, no sun disc in view.
Camera and framing: looking slightly up, level horizon hidden below the frame, nothing important within 5 % of any edge. Bright overall, about one stop over a normal exposure, because it is seen from indoors.
Size: 2048 × 1260 pixels (13:8), landscape. Does not tile.
Avoid: no people, vehicles, signs, flags, towers or recognisable buildings, no text, logos or watermarks, no window frame, bars or curtains in the picture, no birds, no aircraft.
```

## Prompt 16: white birch bark

```
A seamless, tileable texture photograph of the white outer bark of a paper birch (Betula papyrifera), for 3D museum props: rolls and folded sheets of harvested bark in a glass case, seen from 0.5 to 2 metres away. The image covers about 40 cm by 40 cm of bark.
Subject: smooth chalk-white outer bark with fine dark brown horizontal lenticels of many lengths, a few thin curling layers lifting to show pale tan underneath, faint pinkish and grey patches. Clean harvested bark: no moss, branch scars, eyes, knots, holes, or cut edges.
Style: photoreal macro surface scan, like a material library scan; sharp everywhere, no depth of field.
Palette: warm white (#ece6d8), pale tan (#d9bf9c) where layers lift, lenticels in dark brown (#4a372a).
Lighting: flat, even and shadowless, like a scanned albedo map; no highlights or vignette, because the 3D scene adds its own lighting.
Camera and framing: perfectly orthographic, straight down onto the bark, lenticels running left to right, filling the frame to every edge.
Size: 1024 × 1024 pixels, 1:1. Must tile seamlessly on both axes with no visible seam or repeat.
Avoid: no carving, writing, text, logos, watermarks or borders, no hands, leaves, tools or stitching.
```
