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
* One reserve transmission → ask the caller to give a statement, locate
  a sheltered mooring or help with the leading lights. A statement can be added to the public wire. On a tow,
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
* Walk through the released outer door. Watch the boat come in, use the
  private lamp if you wish, then pull the watch ring on the rail.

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
| Leading lights | Local draft only | Nell takes the channel on the two steady lights. The public wire is occupied. |

The master recording takes precedence when filed with a statement. Both
attachments still appear in the letter. A caller-specific exchange and private discoveries carry into the final letter.
A new watch changes the evidence, route, lenses, frequency and optical layout.
No real-time loss while reading. A completed watch stays available until replaced.

## Replay and continuity

From a finished watch, return to the report and signal to test the other
rescue or change the evidence you file. Return to the radio for a different
caller and reserve question. Both choices keep solved equipment, recovered
film, notes and elapsed time. Only the radio rewind drops the caller’s
statement and the previous mast sighting. The browser stores completed
endings independently of the current watch. Finishing the same seed twice
adds any new ending once and counts as one incident for case rotation.

## Branch design • the leading lights

The tower has a high lantern and the shore has a low one. A pilot steering
along their line can see when one slips sideways. Iona can hold the upper
shutter while Kit sets the relative brightness. Both need the same control
line the telegraph uses. This choice makes the fate of the public record a
practical problem for the sisters.

1. Ask either caller for the transit on the one reserve transmission. This
   closes off a statement and a winter berth. Both ordinary rescues remain
   available. Use the chart to determine which pair of readings is needed.
2. Extinguish the bench lamp. Cross the outer filters until the second meter
   reads zero. The first meter samples the beam before the last filter.
3. Try a slide from the box by the microscope between the crossed plates.
   Change its angle. The middle filter can restore light. Both readings
   follow the cosine-squared law and share a single calibration with the
   physical model. Each sector has one solution on that watch.
4. Use the pilot light in Projection to hold the two lamps steady. This
   bypasses the mast flash puzzle and needs the entire public wire. A draft
   stays in the station. It cannot reach the clerk. Keep the independent
   private lamp and both rewind points available.

No evidence, chart squares or drawer choices change on older watches.
The transit uses a separate seeded sequence. Run
`node verify_afterlight_transit.mjs` to check all settings on 4,096 watches.

## After the rescue • the private lamp

The sisters each kept half of a contact print. Find the loose plate in
the lab. Turn or reverse it over the fixed one on the gallery. Each square
contains two opaque dots and two transparent ones. Overlap determines
which squares admit light and which spell a word. A fresh watch changes
the word, the pattern and the orientation.

Once the plates line up, Kit can offer to meet Nell on the steps, discuss
the report if one was drafted, or talk about the tape if it was played.
There is time for just one message. It changes the reply, Nell’s glance
from the wheelhouse and the letter after the rescue. All ten public
outcomes remain reachable whether or not Kit sends a private message.
Both rewinds clear that message and preserve the plate.

The field glasses track the approaching boat. A successful winter tow also
lets Kit check the empty Moth at the buoy. The same hull, crew and lights
are visible from the rail and in the window telescope. The line follows
the cleat and the buoy as the two move independently with the swell.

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
g++ -O3 -std=c++17 -shared -fPIC -fopenmp art/kit/irradiance.cpp -lembree4 -o /tmp/nightlight.so
blender -b -t 2 -P art/afterlight/build.py -- 28
```

One Blender unit is one metre. North is positive Y in Blender and negative Z
in Three.js. Moving parts are exported as separate batches. Keep walk.js
and apparatus.js in sync with geometry changes. The baked studio uses
Night Shift's wood swatch, CC0 detail map, lighting pass, font and Three.js
licenses. sound.webp and quay.webp are original generated coastal artwork.
bench.webp, optics.webp and the environment reflections are game captures.


After moving large objects, serve the repository on port 3000 and run
`node tools/capture_afterlight.mjs` with Playwright installed to refresh
the two sets of reflections. Set AFTERLIGHT_URL to override the game URL.
The tool uses the checked-in maps for the first bounce, with the task lamp
off. Check both rooms at eye level and on polished curved surfaces.
