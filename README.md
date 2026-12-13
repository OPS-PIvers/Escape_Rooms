# Escape Rooms

## Night Shift

London, November 1936. Twelve dockworkers are about to lose a winter’s pay. Find their original crew register and get it out of the docks before the director can destroy it.

Start a server from the repository root.

```sh
python3 -m http.server 3000 --bind 127.0.0.1
```

Open [Night Shift](http://127.0.0.1:3000/archive.html) in a recent browser with WebGL 2 and gzip decompression streams. The [room menu](http://127.0.0.1:3000/) also links to the classic office and the builder. All Night Shift models, textures, fonts and Three.js are bundled locally.

### Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | WASD or up and down arrows. Hold Shift to hurry. | Left thumb pad |
| Look | Drag, or press M for mouse look. Left and right arrows turn. Page Up and Page Down tilt. | Swipe outside the pad |
| Examine something within reach | Click it, or aim and press E or Space | Tap it, or aim and tap the hand |
| Crouch or stand | C | Crouching figure |
| Flashlight | F | Torch |
| Journal | J | Journal |
| Pause and restart | Escape or the pause button | Pause button |

Use Z or hold the right mouse button to zoom. Home levels the view. Select the speaker to mute or restore sound.

Look closely at real objects, including the contents of open drawers. There are no clue markers. The journal keeps the evidence you find and offers optional hints in stages. Several parts of the investigation can be pursued in different orders. Your choices determine which of three endings you see.

Progress and position save locally when browser storage is available. **Pause → Restart → Start over** replaces the current investigation with fresh evidence and combinations. The first-person version uses its own save slot.

### Verify the game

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
