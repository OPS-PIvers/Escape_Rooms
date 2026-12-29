---
name: verify-room
description: Verify a baked escape room (media center, Night Shift, Afterlight, Last Lesson or a new one) before showing it. Loops layout checks, functional checks, renders and an independent visual review until all pass. Use for any room, prop or layout change.
---

# Verify a room

A room task is finished only when every gate below passes in one run.
If any gate fails, fix the cause and run the gates again from the top.
Never report work as done, open a PR for review, or show Paul screenshots while a gate fails.
Never weaken a check, skip a test or loosen a threshold to get a pass. If a check is wrong, fix the check and say so in the report.

## 0. Set up (fresh container)

- Toolchain: run `bash tools/setup_tools.sh`. It checks the venv `/opt/escape-tools` (`bpy`, `numpy`, `pillow`; the cloud environment pre-installs it), installs Embree if missing and builds `/opt/escape-tools/nightlight.so`. Details in `art/kit/README.md`.
- Serve the repo: `node server.js &` (port 8081). Browser checks launch `$CHROMIUM_PATH` (the cloud environment sets `/usr/bin/google-chrome`), or Playwright's Chromium when it is unset. Checks that default to port 3000 need `ARCHIVE_URL`, `ARCHIVE_ROOT` or `AFTERLIGHT_URL` pointed at 8081.
- Paul's reference photos and plans: `/mnt/project-files/<room>/` (media center real photos: `photos-2/`, `photos-office-2/`; plans: `floor-plan*.png`). Many other images there are renders, not photos.

## While you work

The gates are for the end. Between changes, use the quick versions:

- `art/kit/export.py --draft` in place of a full bake (add the room's `compact.py` step). Never commit a draft.
- `node tools/verify.mjs` runs only the checks your changes affect and skips what already passed on the same files. After a failure, run just the failed ones by name.
- `node tools/shots_diff.mjs <room>` lists the pictures that changed, before and after side by side. `--only a,b` takes a few poses.

## 1. Reuse gate

New or changed props must come from the shared kit `art/kit/props/` (books, shelving, seating, tables, electronics, decor, doors, finishes) or be added there.
Before modelling anything, read `art/CATALOG.md` and the props package.
A room-local prop function that duplicates a kit piece fails this gate. Move it into the kit and upgrade it to the best version in any room (Night Shift, Afterlight, Last Lesson).

## 2. Layout gate (automated)

```sh
/opt/escape-tools/bin/python art/kit/layout_check.py --room art/<room> --map /tmp/shots/<room>-plan.png
```

It must print `layout OK` (exit 0). It fails on:

- objects of different pieces passing through each other, or through walls (deeper than 1.5 cm)
- anything below the floor or into the ceiling
- seats (`mark("seat")`) that don't face a table (`mark("table")`) within reach and at a usable height, or an audience screen
- doors (`props/doors.py` `hang`/`pair`) that don't fit their opening (jamb 1 to 12 mm, head 1 to 20 mm, floor 3 to 30 mm), swing the wrong way or strike something
- walkways under 0.9 m between the room's walk points, doorways under 0.8 m, seats with no 0.45 m way in
- in rooms on several levels: each level's own walkways (cut to its headroom, holes in the floor left out), and every stair, ladder or hatch between levels (reaches both floors, an opening at least 55 cm and clear, both ends on a walkway, every level reachable from the main floor)

Configure it with `LAYOUT` in the room's `stage.py` (structure pieces, walk points, audiences, ceiling, bounds).
Levels are part of the design, not an exception to the rules. A room with a cellar, loft, attic or mezzanine declares each as a level (floor, ceiling, bounds, walk points, and `posture` where people stoop, crouch or crawl) and each stair, ladder or hatch as a link. Never leave a level out, give it no walk points or hand-list pieces to dodge a failure. The docstring at the top of `layout_check.py` has the format; `art/last_lesson/stage.py` is the worked example.
Use `LAYOUT_DEBUG=x,y,r` (or `x,y,r,attic` for one level) to print the walk raster and the objects around a point.
Open the map PNG and look at it: red circles are failures, blue ticks are seats and their facing. A room with levels writes one map per level (`<room>-plan-attic.png`): pale blue is floor with no footing, orange boxes are openings.
A new kit prop must call `mark()` for what it is (seat, table, screen, door, furniture). Use `marking(free=True)` only for seats that face no table on purpose, such as lounge or privacy chairs.

When Paul gave a floor plan, also compare the map against it at true scale: every part present, nothing squeezed.

## 3. Build gate

Re-export the set at full quality, not `--draft` (command in the room's README). Keep the light charts under 4096 texels tall and under 256 materials. Re-render the room's reflection probe after big layout changes.
Changing the shared kit: `/opt/escape-tools/bin/python art/kit/fingerprint.py` must report every room you didn't mean to change as unchanged. After a change to the exporter or the light baker, a full Night Shift bake must also be byte-identical to one from before the change, made on the same machine (`art/kit/README.md`, Checking a refactor).

Then mirror any moved furniture in the room's hand-kept collision and props (media center: `assets/js/media/walk.js`, `view.js`, `props.js`).

## 4. Functional gate

Run `node tools/verify.mjs <room>` (archive, afterlight, lesson, media, second_copy). All must pass. It runs every check in the room's row below and more, with its own server.

| Room | Checks |
| --- | --- |
| Media center (`media.html`) | `node verify_media_logic.mjs`, `node verify_media.cjs`, `node verify_media_builder.cjs` |
| Night Shift (`archive.html`) | `node verify_archive_logic.mjs`, `ARCHIVE_URL=http://127.0.0.1:8081/archive.html node verify_archive.cjs`, other `verify_archive*` |
| Afterlight (`science_lab.html`) | `node verify_afterlight_logic.mjs`, `node verify_afterlight_mesh.mjs`, `AFTERLIGHT_URL=... node verify_afterlight.mjs`, `node verify_afterlight_builder.cjs <url>` |
| The Last Lesson (`lesson.html`) | `verify_classroom*.cjs` (server on 8081) |
| The Second Copy (`second_copy.html`) | `node verify_second_copy_logic.mjs`, `node verify_second_copy.cjs`, `node verify_second_copy_builder.cjs` (server on 8081). After every export run `art/second_copy/walkmap.py` first |

Every ending must still be reachable. A shared JS change (for example `archiveView.js`) needs the checks of every room that loads it.

## 5. Render gate

```sh
node tools/room_shots.cjs <room> /tmp/shots/after
node tools/room_shots.cjs archive /tmp/shots/ns   # Night Shift, the quality floor
```

Poses live in `tools/shots.json` (Three coordinates; yaw positive turns right). Add poses that frame every changed area and match the angles of Paul's reference photos. Keep the same poses for before and after so they can be compared.
`node tools/shots_diff.mjs <room>` shows which poses changed since the branch began. Use it between rounds; the last round looks at every pose, changed or not.
Look at every render yourself first. Fix what you can see before asking for a review: floating or sunk objects, blurry or blotchy light charts, z-fighting, props through walls, wrong facing, low-poly silhouettes, missing textures.

## 6. Independent visual review

Start a fresh subagent (not a fork) as the reviewer. Give it only:

- the paths of the after renders,
- the matching Night Shift renders,
- Paul's real reference photos for those areas,
- the rubric below.

Don't give it your conclusions, the diff or what you changed. Ask it to score each render and list concrete defects with where they are in the image.

Rubric (each render, 1 to 5):

1. Prop detail at least equal to Night Shift's (bevels, real thickness, believable materials, no blocky stand-ins).
2. Lighting and light charts: no blotches, seams, black patches or blurry stripes; contact shadows where things meet the floor.
3. Layout believable: chairs tucked and facing their table or screen, nothing through anything, doors fit their frames, clear walkways.
4. Matches Paul's photo of the same area: furniture type, colour, count and placement.
5. Overall, would this pass next to Night Shift in the same game menu?

Pass: every render scores at least 4 on items 1 to 4, and the reviewer names no defect it calls major.
If it fails, fix the defects, go back to step 2 and run every gate again. Start a new reviewer each round so it isn't anchored on the last one.

## 7. Report

Only after every gate passes in one run:

- before and after renders from the same poses, side by side, saved under `/mnt/project-files/<room>/` and attached to the reply,
- the layout map,
- one line per gate with its result,
- anything still imperfect, stated plainly.
