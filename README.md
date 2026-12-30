# Escape Rooms

## The Last Lesson · The Classroom

Minnesota, February 1957. At dawn the wreckers will tear down the old schoolhouse in Pine Hollow. Find a time capsule for the Class of ’47, work out what a newspaper photograph really shows, and choose what the foreman hears when he arrives.

Serve this folder with `python3 -m http.server 3000 --bind 127.0.0.1` and open [The Last Lesson](http://127.0.0.1:3000/lesson.html) in a recent WebGL 2 browser. Look for the supper notes and packing list on the teacher’s desk. For a shorter investigation, try the slide viewer on the piano. The school clock pauses while you read. Choose **No clock** to explore freely.

The [teacher builder](http://127.0.0.1:3000/builder.html?room=lesson.html) can attach questions to the room and download a single offline HTML file. See [the classroom guide](CLASSROOM.md) for controls, the eleven endings, the test suite and a free-play export. The walkthrough contains spoilers.

## Afterlight · The Laboratory

Carra Sound, November 1978. Three people are adrift, including your estranged sister. Your laboratory certified the light that sent them onto the reef. Work with the instruments, guide them home, and decide what goes on the record.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Enter [Afterlight](http://127.0.0.1:3000/science_lab.html) in a recent WebGL 2 browser with gzip decompression streams. Your sister calls on the receiver as the watch begins.

Teachers can add their own questions in [the builder](http://127.0.0.1:3000/builder.html?room=science_lab.html), in the same lesson format as Night Shift and The Last Lesson. Station check cards go on six instruments (immersion bath, microscope, reference drawers, receiver, pilot chart and optical interlock), on about half the ordinary things and on the final transmission, where any missed card must be put right. Layered mode asks the card before the instrument can be used. Quick mode lets the right answer do the instrument’s work. The lesson’s minutes are how long Moth has before the reef, and a wrong answer brings it closer. If time runs out the harbour sends the launch on its own. The builder downloads one offline file of about 18 MB (`archivePack.js::packAfterlight`).

Walk with WASD or the arrow keys. Drag to look, use M for mouse look, or turn with left and right and tilt with Page Up and Page Down. Click a nearby object or aim and press E or Space. Shift hurries, C crouches, Z zooms, F toggles the torch, and Home levels the view. On a phone, move with the left pad, swipe to look and tap an object or the ◎ button.

J opens your field book, with notes, copies of evidence and three tiers of optional hints per lead. Esc closes an instrument or pauses the watch. Pause also offers reduced motion and a fresh watch. Your current watch saves to this browser where storage is available. A new watch changes the evidence, glass, tide, instrument settings and location of the boat. The watch clock measures time without a forced loss. There are ten endings. The film shows what failed, and one of three exhibits in the station proves how. Radio calls and tapes are voiced and captioned. The radio can hold one caller and one follow-up. A statement and a sheltered berth lead to different possibilities.

### Tests and offline build

Run the first two checks with Node 22.7 or later. The browser walks need Playwright, Chromium and the server above. Set CHROMIUM_PATH to use your own browser executable. AFTERLIGHT_TEST=desktop, touch or lesson selects one walk (lesson plays the desktop route with a Layered teacher lesson). Pause also has a Smooth / Sharp picture choice for slower computers. AFTERLIGHT_SHOTS sets a directory for screenshots. AFTERLIGHT_ROUTE selects master, witness, tow or berth for a single walk. AFTERLIGHT_SEED fixes the case number.

```sh
node verify_afterlight_logic.mjs
node verify_afterlight_mesh.mjs
node verify_afterlight.mjs
node verify_afterlight_builder.cjs http://127.0.0.1:3000/
# With esbuild on PATH, make a single offline file
node tools/pack_afterlight.mjs ../Afterlight.html
```

The [mission map and art build](art/afterlight/README.md) contain spoilers.

## Night Shift

London, November 1936. Twelve dockworkers are about to lose a winter’s pay. You’re the new night clerk, locked in with the director’s desk. Find the crew’s original register and get it out of the docks before dawn, at 7.21.

Start a server from the repository root.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Open [Night Shift](http://127.0.0.1:3000/archive.html) in a recent browser with WebGL 2 and gzip decompression streams. The [room menu](http://127.0.0.1:3000/) also links to the builder. All Night Shift models, textures, fonts and Three.js are bundled locally.

### Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | WASD or up and down arrows. Hold Shift to hurry. | Left thumb pad |
| Look | Drag, or press M for mouse look. The view follows your hand: drag right to turn right, drag down to look down. Left and right arrows turn. Page Up and Page Down tilt. | Swipe outside the pad, the same way |
| Examine something within reach | Click it, or aim and press E or Space | Tap it, or aim and tap the hand |
| Crouch or stand | C | Crouching figure |
| Flashlight | F | Torch |
| Journal | J | Journal |
| Pause and restart | Escape or the pause button | Pause button |

Every room uses the same look controls (`assets/js/kit/look.js`). To flip up and down, choose Invert under Look in the pause menu; the choice is saved on this device for every room. Use Z or hold the right mouse button to zoom. Home levels the view. Select the speaker to mute or restore sound.

Smooth, under Picture in the pause menu, softens the picture on a slow computer until walking is fluid. Sharp keeps full detail. **Read aloud** on any card reads it in the browser's own voice.

### For teachers

`builder.html?room=<page>` is the mission builder. Paste a quiz in almost any layout (numbered questions with an answer key, starred or bold answers, true or false, a word list, or spreadsheet rows), or copy its prompt into an AI tool and paste back the result. Questions can have two to four options and an explanation, which students read after a wrong answer. A question whose right answer couldn't be found is marked, and one click in the list fixes it. A mission's questions can be copied to another room.

`guide.html?room=<page>` is a teacher guide for each room: a script to read to the class, what each step needs, every ending and questions to discuss. It prints on three or four pages and contains answers.

A teacher can add their own Google Form to a mission: a short-answer question for the code, then the link from **Get pre-filled link** with `CODE` typed in it. Students then get a **Submit score** button that opens the form with their code filled in. Rows copied from the form's response sheet paste straight into Class Results.

### Room Maker

`maker.html` lets a teacher write their own mission in any of the five rooms. They walk the room, click an object (or put down a note, envelope, poster or lockbox), and write the clue or lock that it holds. Seven locks are machines that students work by hand: number wheels, patch cables, true or false switches, a balance scale, a clock, a gauge and a control stick (each also works with plain buttons). Others send them around the room: hang tags on the right objects, or read something that is really there. There are also words, multiple choice, put in order, and an item found elsewhere. Any lock can have questions in front of it, which students answer before they can touch it.

A clue can be hidden in the room itself: writing that shows only under a UV light, words painted across the furniture that join up from one place, and pages torn in pieces. **Check** says when a mission can't be finished and where the trouble is. A mission can start from a ready-made one for each room, a pasted quiz, or an AI draft (copy the prompt into an AI tool and paste back its answer).

Missions stay in the teacher's browser. Sharing makes one link (`play.html#m=…`), a mission file, or one offline HTML file. There is an answer key to print, and the score codes from students go into the same page. Two to four students can play as a team, each on their own computer with different clues.

### Teacher results

A mission with questions gives each student a score code on the ending page, and at any time under **Pause → Score code**. Paste the codes from a class into **Class Results** in the builder to see the hardest questions and each student's answers. The code has no name in it and nothing is sent anywhere. The builder keeps missions in the teacher's browser, and opens an old one from the link students were given.

Look closely at real objects, including the contents of open drawers. There are no clue markers. The journal keeps the evidence you find and offers three hints for every step, each clearer than the last. Several parts of the investigation can be pursued in different orders. Your choices determine which of six endings you see, and a class that runs out of time can carry on without the clock.

Progress and position save locally when browser storage is available. **Pause → Restart → Start over** replaces the current investigation with fresh evidence and combinations. The first-person version uses its own save slot.

### Verify the game

`node tools/check.mjs` runs every check that needs no browser, in about 20 seconds. `node tools/verify.mjs` also plays the rooms in a browser, choosing the checks your changes affect (`--all` for every one). GitHub runs both on each pull request.

Run the logic tests with Node.js 22.7 or later. For the browser walkthroughs, keep the server running and install Playwright with Chromium.

```sh
node verify_archive_logic.mjs
node verify_archive_mesh.mjs
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node verify_archive.cjs
```

The mesh test loads the shipped geometry with Three.js, checks all 25 file drawers and the personal objects on the desk, and samples the walking area for obstacles at eye level from crouching to standing.

The browser test walks a desktop case and a touch case using public controls. It checks wrong answers, a reload, both doors, the optional cable relay, boarding and restarting. It uses reduced motion and a controlled clock for repeatable steps. Set `CHROMIUM_PATH` for a custom browser executable or `ARCHIVE_URL` for another server. Set `ARCHIVE_TEST=desktop` or `ARCHIVE_TEST=touch` to isolate a run.

### Build a single offline file

With esbuild on your PATH, run the packer. It embeds the scripts, styles, game assets and third-party licenses. The optional output path defaults to `Night-Shift.html`.

```sh
node tools/pack_archive.mjs ../Night-Shift.html
ARCHIVE_HTML=../Night-Shift.html node verify_archive.cjs
```

The packed-file test serves the HTML directly to Chromium and rejects all other network requests. [Art and lighting build instructions](art/night_shift/README.md) cover the optional Blender and Embree tools.
