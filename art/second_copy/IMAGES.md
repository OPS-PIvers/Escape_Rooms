# The Second Copy: pictures

No picture in this room is drawn with code (CLAUDE.md). Until each one arrives, its frame holds a flat placeholder colour. There are two kinds:

- **Archival, public domain.** Real records stay real: nothing historical is generated. Each source is recorded here when it is chosen.
- **Prompts for Paul.** Paintings and views that make no claim to be a historical record. Paste the prompt into an image model, then put the file at the path given.

All files go in `art/second_copy/pictures/`. `art/second_copy/atlas.py` pastes each one, only resized, into its slot in the room's picture atlas (`assets/second_copy/materials.webp`) and the frame shows it once the set is exported again:

    /opt/escape-tools/bin/python art/second_copy/atlas.py
    /opt/escape-tools/bin/python art/kit/export.py --room art/second_copy --quality 24 --lib /opt/escape-tools/nightlight.so --out assets/second_copy/room.bin

A picture without a slot in `atlas.SLOTS` needs one added first.

## Arrived

| Where | File | Notes |
|---|---|---|
| Hall, west wall, near the fire doors | `hall_prairie.jpg` | From prompt 1, 2048 × 1434, supplied by Paul. |
| Hall, west wall, near the rotunda | `hall_pines.jpg` | From prompt 2, 2048 × 1434, supplied by Paul. |
| Hall, east wall, near the fire doors | `hall_north_shore.jpg` | From prompt 3, 2048 × 1434, supplied by Paul. |
| Hall, east wall, near the rotunda | `hall_river_bluffs.jpg` | From prompt 4, 2048 × 1434, supplied by Paul. |

## Still waiting (vertical slice)

| Where | Size in the room | Kind | File |
|---|---|---|---|
| Gallery III, under the map table's glass | 1.9 × 1.15 m | Archival: Royce, *Indian Land Cessions in the United States* (1899), the Minnesota plates (Smithsonian, public domain) | `map_cessions.jpg` |
| Gallery III, in the case once loaded | 0.42 × 0.56 m | Archival: a page of each 1857 constitution, if a public-domain scan exists; otherwise blank paper in the two tints with only the heading set in type | `constitution_blue.jpg`, `constitution_white.jpg` |
| Gallery III, three frames (north, south, west) | 0.8 × 0.8, 1.0 × 1.25, 1.2 × 0.9 m | Archival: the territorial capitol in St. Paul (where both conventions met), Alexander Ramsey, a treaty signing scene from a public-domain print | `g3_capitol.jpg`, `g3_ramsey.jpg`, `g3_treaty.jpg` |
| Rotunda, two frames | 1.7 × 1.25 m | Archival: the State Capitol (Detroit Publishing Co., Library of Congress), St. Anthony Falls (Library of Congress) | `rotunda_capitol.jpg`, `rotunda_falls.jpg` |
| Timeline bay 1849 | 0.46 × 0.34 m | Archival: the 1849 territorial map or Ramsey's proclamation | `bay_1849.jpg` |
| Timeline bay 1948 | 0.46 × 0.34 m | Archival: Hubert Humphrey at the 1948 Democratic convention (public-domain source to confirm) | `bay_1948.jpg` |

Photographs of Dakota and Anishinaabe people are used only where the American Indian education staff approve them.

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
