# Afterlight • mission map

In November 1978 a storm shuts in the optics laboratory on fictional Carra Sound.
You are Kit Ross, the glass technician who signed off the lens in the new tower
light. Your sister Nell is taking the last two keepers ashore aboard Moth. The
automatic light has turned over and is steering them toward a reef. The rescue
launch can follow your beam, but the outer door stays shut until a signal goes
out. The watch opens at 16:20 with Nell's call on the receiver. One line under
the clock always names the next thing to do.

There is one tower light and one signal lamp (the big stepped lens in
Projection). Nothing else is called a light.

## The watch, step by step

* **Receiver.** Four weak calls share the emergency band. The tide recorder and
  the band plan, with the day's correction, say which is Moth. Calling a wrong
  one costs a minute and gets you Solan, the harbour office or the dredger. Then
  latch Nell (landmarks from the sea) or Iona (range lines from shore). Either
  way it is the same square on the pilot chart.
* **Survey telescope.** Five lamps are on the water, each in its own square. The
  radio lost every second flash and spray hides one flash of each lamp. Only
  Moth's lamp agrees with every flash the radio caught. Logging the wrong lamp
  costs a minute.
* **Immersion bath, microscope, drawers.** Match the fluid until the shard
  vanishes, read its bubbles from the notched end, and find the twin of that
  lens in six drawers. A wrong lens fits the interlock but splits the beam into
  colours, so you have to take it out again.
* **Optical interlock.** Turn five mirrors through both gold cells to release
  Projection.
* **Signal lamp.** Point the beam at Moth's sector and send her six flashes back
  in reverse. A wrong sector or reply costs a minute and Nell only says how it
  looked from the water. Or ring the fog bell for a tow, with or without a
  sheltered berth.
* **Control film (optional).** The packet is under the island. Four frames, one
  every four minutes, stamped but out of order. The fault is the first frame
  that changed. Lightning hit the tower later, at the time logged beside the lab
  clock, and its surge left a second mark that proves nothing.
* **Proof (optional).** The film says what changed. One exhibit says how, and it
  goes down the wire with the finding. A signed statement does the same job.

  | Cause | Exhibit that proves it | What it shows |
  | --- | --- | --- |
  | Glass fault | Strain viewer on the Photometry bench, through Iona's dark glasses | At 90° the spare lens keeps a bright fork |
  | Manual inversion | Key press by the Projection door, or the day sheet | The cam crank is one turn past its tag, seal snapped, and Nell signed it out twice |
  | Trial override | Day sheet under the key press | The trial key was out when the frame changed and never came back |
* **Master tape (optional).** Measure the seven witness tubes in three colours,
  match them to the slip behind the locker picture, open Kit's locker and play
  the reel.
* Walk out through the released outer door and pull the ring on the rail. The
  last view of the Sound plays before the letter. It can be skipped.

Moth drifts closer to the Teeth as the watch goes on (`case.js::drift`). You can
see it from the window, the telescope and the gallery.

### Edition 5

The rules above are save edition 5. `makeCase(seed, version)` still rebuilds
older watches, so a saved game keeps the puzzles it began with.

## Working the instruments by hand

A panel opens beside its instrument and the camera moves to a place where both
can be seen (`hands.js::stands`). The knobs, tubes, wheels, filters, mirrors,
drawers, chart squares and film strip on the model can be dragged or pressed
directly (`hands.js::grips`), and the panel follows. Every one of them has a
button as well. The telescope fills the screen with its own live view
(`eyepiece.js`, `shoreline.js`, `horizon.js`).

The film on the negative reader is live too. `negatives.js` models the control
lens in its cassette, lights it with a flash and photographs it once for each
frame, with that frame's marks. A shader then shows the picture as colour
negative on orange film: soft and fogged until it is printed. The loupe in the
panel enlarges the same exposure.

## People and the traffic you hear

Nell is aboard Moth with the two keepers being taken off the tower, old Angus
and seventeen-year-old Ewan. Iona Hall is the third keeper, still ashore in the
tower with her foot on a shutter that won't close, so the false light keeps
sweeping until Kit signals. Director Vale wants the failure written off as
weather so the automation trial survives.

Four messages arrive while you work, each the first time you put an instrument
away after its trigger, and all are kept in the field book's radio and wire log.

* Projection opens and a caller is latched: Nell (or Iona) checks in from the
  storm and names the keepers.
* The film is developed: Vale's teleprinter message at the public wire tells
  you to report weather and leans on Nell's fitter's ticket.
* Moth is sighted: the caller notices the telescope at the window.
* Nell only, after Vale's wire: she asks you to write it down true, even if
  it's her.

The ending notes whether Vale's wire went into the record, stayed in your
pocket or was ignored. A teacher lesson that runs out of time sends the
harbour launch on its own bell (endings 1 or 8).

## Consequences (spoilers)

| Signal | Report | Outcome |
| --- | --- | --- |
| Bell without a berth | Any | A long tow, a lost boat. Both keepers survive. |
| Bell with a berth | Any | All three aboard the launch. Moth survives the storm. |
| Beam | Withheld | A family secret. The fault remains on the next watch. |
| Beam | Incorrect | A scapegoat. The wrong repair goes ahead. |
| Beam | Correct, wrong exhibit or none, no statement | Not proven. |
| Beam | Correct, equipment | Recall of the flawed glass. |
| Beam | Correct, Nell | Testimony costs Nell her ticket. |
| Beam | Correct, management | Public inquiry into the trial. |
| Beam | Correct + witness, no master | A second keeper watches the pilot trial. |
| Beam | Correct + master recording | Both sisters learn who kept them apart. |

The master recording takes precedence when filed with a statement. Both
attachments still appear in the letter. A caller-specific exchange and private discoveries carry into the final letter.
A new watch changes the evidence, route, lenses, frequency and optical layout.
No real-time loss while reading. A completed watch stays available until replaced.

## Working on the set

The laboratory has its own save and local art assets. The Blender kit
supplies the geometry format, light charts and per-vertex irradiance.
The two indoor spaces use independent reflection probes taken in the game.
Room-specific shading lives in `assets/js/afterlight/finish.js` and
`glazing.js`. The other rooms use the default lighting in `archiveModel.js`.

`finish.js` gives each family of material its own wear: enamel, tile, metal,
slate, lacquer and plaster. A few rules in it go by place instead: the reeded
boards and weathered plate of the gallery, the chequered kick plates, the wet
floor of the doorways, and the light that floor and benches send up to the roof
beams. If you move one of those things, move its rule too.

Some of what looks baked is live. `marks.js` lays the shadow and stained light
under each vessel, and the wet boot prints. `trim.js` holds the small fittings
that move, `interlock.js` the mirrors and the beam. The signal lamp lights its
own room at full power through the `beamGlow` uniform.

`stage.py` holds the room's `LAYOUT` for `art/kit/layout_check.py`. Its ignore
list names only parts that really sit inside each other, such as a lamp in its
housing. Small working props are in `fittings.py`.

The sea, rain, lightning and Moth are live (`weather.js`, `soundings.js`), not
baked. `sound.webp` is the view north from the laboratory window. `sound_2.webp` is
the view south from the gallery, brought down to the same dusk by `dusk()`; the
lighthouse on its cliffs is cut from `sound.webp` in `coast()`, and the lamp's
direction beside it has to move with it. Each covers the half of the horizon ahead. Below the rail and
overhead, where the painting runs out, `weather.js` lays its own water and cloud
out flat instead of stretching the last row of pixels. Keep the painting's
horizon at eye level in that mapping: any lower and the sea line bows and tilts
as you turn. `shoreline.js` models the near cliffs and the quarry face for the
telescope, where the painting would be too coarse. The strain viewer draws
real photoelastic colours from a stress field (`exhibits.js`), since the player
turns it.

Glass and liquids are drawn live too: `glazing.js` for vessels and `liquids.js`
for what is in them. The signal lamp's stepped lens is `lens.js`. The oilskin by
the Projection door is a cloth simulation saved in `data/coat.npz`.

The wall chart and the locker snapshot are pictures from an image model, listed in
`assets/js/afterlight/prints.js`; [IMAGES.md](IMAGES.md) keeps their prompts. The squares and
codes on the chart are type, placed by `chartGrid` in the same file.

Kit's locker door is three pieces that swing as one: `mov-locker` (the leaf), `mov-lockerfit`
(louvres, wheels and lever, which shade the leaf) and `mov-lockerback` (what shows when it is
open, lit where it swings to). Its hinge and angle are repeated in `probes()` in stage.py,
apparatus.js and walk.js: move all three together.

### Voices

`assets/js/afterlight/voice.js` is the one table of spoken lines. The captions
and the recordings both come from it, and `verify_afterlight_logic.mjs` fails
if a line has no clip. Record changed lines with

```sh
python art/afterlight/voices.py --models DIR --only open,film
```

DIR holds the Kokoro model (Apache-2.0). The 80 clips take about 1.9 MB. Every
line has a caption, and the game plays the same without them.

### Rebuild

The shipped station.bin is already baked. To change the geometry, run
`bash tools/setup_tools.sh` once, then from the repository root

```sh
/opt/escape-tools/bin/python art/kit/export.py --room art/afterlight --quality 64 \
  --lib /opt/escape-tools/nightlight.so --out assets/afterlight/station.bin
/opt/escape-tools/bin/python art/kit/compact.py assets/afterlight/station.bin
```

The second step stores the same arrays in under half the bytes (14.8 to 6.8 MB).
Quality 64 takes about two minutes. Use 12 or 16 while you work.

`stage.py` asks the baker for three things this room needs, all described in
the kit's README: `buried`, so feet and bases wear no dark hem; `softness` on
the plaster, where a dozen lamps would throw every pipe and shelf as a stain;
and `dither`, so slow gradients on the ceiling don't show as steps. `buried`
works only while nothing pokes into the inside of the object that stands there.

One Blender unit is one metre. North is positive Y in Blender and negative Z
in Three.js. Moving parts are exported as separate batches. Keep walk.js
and apparatus.js in sync with geometry changes. The baked studio uses
Night Shift's wood swatch, CC0 detail map, lighting pass, font and Three.js
licenses. sound.webp and sound_2.webp are original generated coastal artwork. bench.webp and
the environment reflections are game captures.

After every bake, serve the repository on port 3000 and run
`node tools/capture_afterlight.mjs` with Playwright installed to refresh
the two sets of reflections. Set AFTERLIGHT_URL to override the game URL.
The tool uses the checked-in maps for the first bounce, with the task lamp
off. Check both rooms at eye level and on polished curved surfaces.
