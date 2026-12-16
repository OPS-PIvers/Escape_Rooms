# Afterlight • mission map

In November 1978 a storm shutters the optics laboratory on fictional Carra Sound.
You are Kit Ross, the glass technician who signed off the new pilot lights.
Your estranged sister Nell is taking the last two keepers ashore aboard Moth.
The automated light is steering them toward a reef. The rescue launch can follow
your beam, but the station locks the storm exit until a signal goes out.

## Two independent leads, then a crossing

* Island bench → recovered prism at the microscope. Focus and read the pits from
  the notched end. Compare the ordered triplet against the brass drawer index.
  Retrieve a matching reference lens from a working drawer.
* West receiver → use the tide recorder and the radio schedule to tune the
  emergency band. The line can latch one caller. Nell reports landmarks from
  the sea. The keeper reports intersecting range lines from shore. Each path
  locates the same boat by different reasoning on the survey chart. Sight
  Moth with the window telescope to fill the missing flashes. Radio and mast
  records alternate columns. The beam reply reads the six columns backwards.
  A removable pin transfers a plotted square to the telescope.
* One reserve transmission → ask the caller to give a statement or locate
  a sheltered mooring. A statement can be added to the public wire. On a tow,
  the launch can take the hull to a berth one square from Moth. Nell chooses
  the direction by flood or ebb. Iona uses odd or even feet. A failed berth
  request is reversible. Sending a signal commits the rescue and the report.
* East optical bench → fit the reference, route the test beam through both
  pickups to release the interlock on the south projection room.
* Projection room → set the beam sector and flash group from the chart and the
  authenticated call. Arm a route, then send a signal. The human alternative
  is to shut down the false light and call the launch by fog bell.
* Optional investigation → recover the strip under the work surface, develop
  the latent frames in the viewer, cross-check the maintenance sheet and file
  a finding. The failing part, operator error and management override leave
  distinct marks. The cassette contains a clear frame at 17:38, the fault at
  17:42 and a second mark from the surge at 17:46. The time stamps determine
  the correct evidence even when the three slots change order. A family keepsake and a recorded message add context.
* Optional master tape → compare three photometer passes on the seven witness tubes against the slip on the locker. Use the matching tube numbers, retrieve the reel and play it at the receiver bench. The recording can accompany a signed finding.
* Walk through the released outer door. Nothing ends on a keypad.

## People and the traffic you hear

Nell is aboard Moth with the two keepers being taken off the tower, old Angus
and seventeen-year-old Ewan. Iona Hall is the third keeper, still ashore in the
tower with her foot on the shutter. Director Vale wants the failure written
off as weather so the automation trial survives.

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

### Rebuild

The shipped station.bin is already baked. To change the geometry, use Blender
4.3.2 with Python and NumPy, Liberation fonts, g++ with OpenMP and Embree 4
development files. From the repository root on Linux run

```sh
g++ -O3 -std=c++17 -shared -fPIC -fopenmp art/kit/irradiance.cpp -lembree4 -o /opt/escape-tools/nightlight.so
blender -b -t 2 -P art/afterlight/build.py -- 28
```

One Blender unit is one metre. North is positive Y in Blender and negative Z
in Three.js. Moving parts are exported as separate batches. Keep walk.js
and apparatus.js in sync with geometry changes. The baked studio uses
Night Shift's wood swatch, CC0 detail map, lighting pass, font and Three.js
licenses. sound.webp is original generated coastal artwork. bench.webp and
the environment reflections are game captures.


After moving large objects, serve the repository on port 3000 and run
`node tools/capture_afterlight.mjs` with Playwright installed to refresh
the two sets of reflections. Set AFTERLIGHT_URL to override the game URL.
The tool uses the checked-in maps for the first bounce, with the task lamp
off. Check both rooms at eye level and on polished curved surfaces.
