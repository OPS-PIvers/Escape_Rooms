# The Second Copy: pictures

No picture in this room is drawn with code (CLAUDE.md). Until each one arrives, its frame holds a flat placeholder colour. There are two kinds:

- **Archival, public domain.** Real records stay real: nothing historical is generated. Each source is recorded here when it is chosen.
- **Prompts for Paul.** Paintings and views that make no claim to be a historical record. Paste the prompt into an image model, then put the file at the path given.

All files go in `art/second_copy/pictures/`. `art/second_copy/atlas.py` pastes each one, only resized, into its slot in the room's picture atlas (`assets/second_copy/materials.webp`) and the frame shows it once the set is exported again:

    /opt/escape-tools/bin/python art/second_copy/atlas.py
    /opt/escape-tools/bin/python art/kit/export.py --room art/second_copy --quality 24 --lib /opt/escape-tools/nightlight.so --out assets/second_copy/room.bin

A picture without a slot in `atlas.SLOTS` needs one added first.

## Arrived

| Where | File | Source and rights |
|---|---|---|
| Hall, west wall, near the fire doors | `hall_prairie.jpg` | From prompt 1, 2048 × 1434, supplied by Paul. |
| Hall, west wall, near the rotunda | `hall_pines.jpg` | From prompt 2, 2048 × 1434, supplied by Paul. |
| Hall, east wall, near the fire doors | `hall_north_shore.jpg` | From prompt 3, 2048 × 1434, supplied by Paul. |
| Hall, east wall, near the rotunda | `hall_river_bluffs.jpg` | From prompt 4, 2048 × 1434, supplied by Paul. |
| Gallery III, under the map table's glass | `map_cessions.jpg` | Charles C. Royce, *Indian Land Cessions in the United States*, 18th Annual Report of the Bureau of American Ethnology (1899), plates CXL and CXLI, "Minnesota 1" and "Minnesota 2" (A. Hoen & Co., lith.), set side by side and trimmed top and bottom. Library of Congress, https://www.loc.gov/item/13023487/ (images 33 and 34). Rights: "The contents of this collection are in the public domain and are free to use and reuse." |
| Timeline bay 1849 | `bay_1849.jpg` | Capt. John Pope, *Map of the Territory of Minnesota exhibiting the route of the expedition to the Red River of the North, in the summer of 1849*, drawn by P. S. Morawski (1849). Library of Congress, https://www.loc.gov/item/74696065/. Rights: free to use and reuse (no Rights Advisory on the record); a US federal work. Cropped to the title cartouche, Lake Superior and the northern territory, so it reads at the bay's small size. |
| Rotunda, west of the entrance arch | `rotunda_capitol.jpg` | *Minnesota state capitol, St. Paul, Minn.*, Detroit Publishing Co., c1908, glass negative. Library of Congress, https://www.loc.gov/item/2016814524/. Rights: "No known restrictions on publication." Border and catalogue number trimmed. |
| Rotunda, east of the entrance arch | `rotunda_falls.jpg` | *St. Anthony's Falls, Minneapolis, Minn.*, Detroit Publishing Co., c1908, glass negative. Library of Congress, https://www.loc.gov/item/2016814542/. Rights: "No known restrictions on publication." Border trimmed. |
| Gallery III, south wall | `g3_ramsey.jpg` | *Hon. Alexander Ramsey*, Brady-Handy collection, between 1855 and 1865, wet-plate negative. Library of Congress, https://www.loc.gov/item/2017896918/. Rights: "No known restrictions on publication." |
| Gallery III, north wall (frame 1.0 × 0.75 m) | `g3_capitol.jpg` | "The Capitol" (the first territorial capitol, where both 1857 conventions met), wood engraving signed J. W. Orr, in J. Fletcher Williams, *A History of the City of Saint Paul* (Minnesota Historical Society, 1876), p. 339. Internet Archive, https://archive.org/details/historyofcityofs00will. Public domain: published in the US in 1876. |
| Gallery III, west wall (frame 1.62 × 0.9 m) | `g3_treaty.jpg` | "The Treaty of Traverse des Sioux", a halftone of Frank B. Mayer's painting, in William Watts Folwell, *A History of Minnesota*, vol. 1 (Minnesota Historical Society, 1921), opposite p. 280. Internet Archive, https://archive.org/details/historyofminneso01folwuoft ("NOT_IN_COPYRIGHT"). Page margins and caption trimmed. It shows Dakota people; hung at Paul's go-ahead, so the American Indian education staff should still see it before students do. |
| Timeline bay 1948 | `bay_1948.jpg` | *[Senator Hubert Humphrey announcing that he will run for president, Washington, D.C.]*, John T. Bledsoe, 1959, U.S. News & World Report Magazine Photograph Collection. Library of Congress, https://www.loc.gov/item/2021792148/. Rights: "No known restrictions on publication." Film border trimmed. No free picture of the 1948 speech itself was found, so the bay's label card says "Photographed in 1959". |
| Gallery III, constitution case (blue copy) | `constitution_paper_blue.jpg` | From prompt 5, 2000 × 1500, supplied by Paul. Blank paper only: the 1857 words are set over it in the room (`assets/js/second_copy/props.js`). Served resized as `assets/second_copy/paper_blue.jpg`. |
| Gallery III, constitution case (white copy) | `constitution_paper_white.jpg` | From prompt 6, 2000 × 1500, supplied by Paul. Blank paper only, as above. Served resized as `assets/second_copy/paper_white.jpg`. |

## Still waiting (vertical slice)

| Where | Size in the room | Status | File |
|---|---|---|---|
| Gallery III, in the case once loaded | 0.42 × 0.56 m | The Minnesota Historical Society has full-colour scans of both handwritten 1857 copies, but its terms say display must be pre-approved. Ask the Society for permission. Until then the case shows the 1857 opening (heading, preamble, Article 1, Sections 1 to 6, as far as the two leaves hold) written in a copperplate script font (Pinyon Script, SIL Open Font License, `assets/second_copy/fonts/`), word by word with the ink of a dipped pen on the blank period paper from prompts 5 and 6. | `constitution_blue.jpg`, `constitution_white.jpg` |

Photographs of Dakota and Anishinaabe people are used only where the American Indian education staff approve them. The treaty print went up at Paul's go-ahead ahead of that review.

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

