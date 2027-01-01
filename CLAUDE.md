# Escape Rooms - Architecture Documentation

## Overview

This project contains multiple escape room experiences built with Three.js. The codebase uses a **shared engine architecture** that allows for code reuse while keeping individual rooms easy to customize.

## Rules for every room change (all agents)

These hold for any change to a 3D room, prop or layout, whoever makes it.

1. **Reuse first.** Start from the shared prop kit (`art/kit/props/`) and the best assets in Night Shift, Afterlight and The Last Lesson. Never rebuild a prop from scratch at lower detail. A new prop that other rooms could use goes in the shared kit.
2. **Night Shift is the minimum.** Every room must look at least as good as Night Shift (`archive.html`).
3. **Loop until verified.** Follow `.claude/skills/verify-room/SKILL.md` and repeat it until every gate passes:
   - `art/kit/layout_check.py --room art/<room>` prints `layout OK`. This covers overlaps, things through walls or floors, seat facing, door fit and swing, and walkways of about 1 m. Rooms on several levels (cellar, loft, attic) are checked level by level, with the stairs, ladders and hatches between them.
   - The room's functional checks pass (`verify_*` scripts).
   - Renders are made from fixed poses (`tools/room_shots.cjs`), and you have looked at them yourself.
   - An independent reviewer compares the renders with the teacher's photos and with Night Shift, and passes them.
4. **Don't open a PR for review, or report work as done, while any gate fails.**
5. **Build from plans at true scale.** When the teacher gives a floor plan, build every part of it at its real size.
6. **Stories must be plausible for a real school day.** Use no real student faces, and keep the school unnamed.

## Images: write a prompt, don't draw with code (Claude only)

This rule is for Claude. It is not in `AGENTS.md`, so other agents such as Codex aren't bound by it.

Claude never makes raster art with code: no canvas or PIL drawing, no procedural or noise images, no SVG-to-PNG art. That covers textures and texture boards, wall art, posters, book covers, window landscapes and skies, signage art, decals, photo walls and any other picture in a room. When a room needs an image:

1. **Write a detailed prompt** that Paul can paste into an image-generation model, in a fenced code block, one per image. Include:
   - **Subject and use:** what it shows and where it goes in the room (which wall, prop or window, and how far the player stands from it).
   - **Style:** photoreal or illustrated, era, and how it should sit with the room's baked lighting.
   - **Palette:** named colours or hex values taken from the room.
   - **Lighting:** direction, time of day, warm or cool, soft or hard.
   - **Camera and framing:** straight-on or angled, lens feel, crop, and what must stay clear of the edges.
   - **Exact size and aspect ratio** in pixels (for example 2048 × 1024, 2:1), and whether it must **tile seamlessly** on one or both axes.
   - **What to avoid:** no text or lettering unless the text is spelled out in quotes, no logos, no watermarks, no real faces or recognisable people, nothing that names or identifies the school, no frames or borders unless the frame is wanted.
2. **Ask Paul for the result** and say the file path where it will go (for example `assets/media/tex/poster_a.jpg`).
3. **Use the image Paul provides.** Resize, crop or compress it as needed, but don't repaint it with code.

Until the image arrives, a plain flat-colour placeholder is fine. Name it a placeholder in the reply and the PR, and keep a list of the prompts still waiting on Paul. Text that must be exact and readable (a clock face, a label, a clue code) can still be set in code with a font, because that is type, not artwork.

## Start here for new 3D work

There are two generations of rooms:

- **Night Shift** (`archive.html`, `assets/js/archive*.js`, `art/night_shift/`): the current quality bar. It's a Blender-Python set with baked lighting, exported to a binary and drawn with a custom shader, plus live Three.js props. Its lamps, reflections, wet deck and the change from night to dawn are in `assets/js/archiveShade.js` (see `art/night_shift/README.md`), and its spoken lines and captions share one table, `archiveVoice.js`.
- **The Last Lesson** (`lesson.html`, `assets/js/lesson/`, `art/last_lesson/`) uses the Night Shift renderer for the classroom, library nook, cellar and attic. The outdoor epilogue loads on demand. Teachers can attach questions in `builder.html?room=lesson.html` and export a single offline file with `archivePack.js::packLesson` (about 28 MB). [CLASSROOM.md](CLASSROOM.md) covers the eleven endings, assignment links, tests and offline build.
- **Afterlight** (`science_lab.html`, `assets/js/afterlight/`, `art/afterlight/`): the optics laboratory, built the same way. It takes the same teacher lessons in `builder.html?room=science_lab.html` (station check cards on six instruments; `assets/js/afterlight/lesson.js`; spoken lines and their captions share one table, `voice.js`) and packs to one offline file (`archivePack.js::packAfterlight`, about 15 MB). Its checks are `node verify_afterlight_logic.mjs`, `node verify_afterlight_mesh.mjs`, `node verify_afterlight.mjs` and `node verify_afterlight_builder.cjs <url>` (the last two with a server running).
- **The Ghost Print Job** (`media.html`, `assets/js/media/`, `art/media_center/`): a high school media center in a winter power cut during 4th period, built the same way, with the same teacher question cards (as research cards) in `builder.html?room=media.html` and an offline file (`archivePack.js::packMedia`, about 32 MB). It has its own reflection probe, room lighting and packed room file (`compact.py` after every export; see `art/media_center/README.md`). Its checks are every `verify_media*` script: `node verify_media_logic.mjs`, `_draw.mjs` and `_proof.mjs`, then with `node server.js` running `node verify_media.cjs` (the whole mission), `_hands.cjs` (every hiding place with a real mouse), `_builder.cjs`, `_cart`, `_side_b`, `_postcard`, `_lounge`, `_mechanics` and `_menu`.
- **The Second Copy** (`second_copy.html`, `assets/js/second_copy/`, `art/second_copy/`): a Minnesota history museum for 6th grade Minnesota Studies, six galleries round a hall and a rotunda, built the same way. Teachers pick galleries, time and questions in `builder.html?room=second_copy.html`, and it packs to one offline file (`archivePack.js::packSecondCopy`, about 45 MB). Every text has a read-aloud button (`assets/js/kit/readAloud.js`, shared). [art/second_copy/DESIGN.md](art/second_copy/DESIGN.md) has the rules for its hard history and what is built, and [IMAGES.md](art/second_copy/IMAGES.md) every picture's source. Its text was approved for students on Dec 24, 2026 (Paul); new lines on Dakota or Anishinaabe history need the same approval before they go in. Its checks are `node verify_second_copy_logic.mjs`, `node verify_second_copy.cjs` and `node verify_second_copy_builder.cjs` (the last two with `node server.js` running).
- **Room Maker** (`maker.html` for teachers, `play.html` for students, `assets/js/maker/`): teachers write their own mission in any of the five rooms above. It opens the same rooms through their own `view.js`, so it has no model files of its own. `stages.js` lists the objects that can hold something in each room, `mission.js` is the mission format, its checks and its links (no page needed, so Node tests it), `samples.js` has one ready-made mission for each room. Locks worked by hand are 3D machines in `devices.js`, shown on the lock card by `bench.js` (one small renderer shared by all of them, with the plain forms of `locks.js` as the other way in). `signs.js` paints hidden writing, and words that join up from one place only, in the room, and `torn.js` cuts a page in pieces. `sights.js` lists what students can really read in each room and the walls that suit painted words: **if a sign, a clock or furniture in a room changes, check its lines there against a picture.** Any lock may have a `gate`, questions that come first. **After furniture moves in a room, or a spot is added, run `node tools/maker_spots.cjs <url> <room>`** to measure again where a student stands for each object. A mission comes from outside, so everything goes through `clean()` and is shown as text, never as HTML. The order and names of `spots` ids are in teachers' links: never rename one. Its checks are `node verify_maker_logic.mjs`, `node verify_maker.cjs <url>` and `node verify_maker_play.cjs <url> <room>` (add `--quiz` to play a mission made from a pasted quiz), and `node verify_maker_edges.mjs <url>` for half-done pages, hunts and machines.
- **Office, classic classroom and science lab**: the older `RoomEngine` + `prefabs.js` system described below. They are off the menu because students can't finish them; the pages stay only for old links.

For any new room or prop, **read [art/CATALOG.md](art/CATALOG.md) first**. It indexes every Night Shift prop with a thumbnail, size, function name and moving parts, plus the materials, modelling tools and live props. Reuse from there before modelling anything new, and open only the functions you need instead of reading whole files.

- **New baked room:** copy `art/starter/stage.py` (a study built only from catalog props), `starter.html` and `assets/js/starter.js`. Export with `art/kit/export.py --room art/<room>` (see [art/kit/README.md](art/kit/README.md)).
- **Toolchain:** run `bash tools/setup_tools.sh` first. Blender Python is `/opt/escape-tools/bin/python` and the light baker `/opt/escape-tools/nightlight.so`; browser checks use `$CHROMIUM_PATH`. See [art/kit/README.md](art/kit/README.md#setup).
- **Shared tools:**
  - `art/kit/` holds the Blender modelling tools, materials, exporter and light baker.
  - `assets/js/kit/craft.js` holds the canvas and geometry helpers for live props.
  - `assets/js/kit/things.js` is the **carry kit**: things a student picks up, holds, looks at closely, uses on something else and puts down anywhere. Each room lists its own in `things.js` (Night Shift: `archiveThings.js`) with homes, sockets, puzzle and text, and the models come from `art/things/` ([README](art/things/README.md)). They stay where they are left, through a reload. `outOfPlace.js` knows everything that is not where it began, so an ending or a new room can notice: `hands.outOfPlace()`. The pause menu lists it. Nobody catches the student for it yet. Room Maker opens the rooms without these things. **After furniture moves, run `node verify_things.cjs <url>/ <room>`**: it fails if a thing's home is blocked or floating.
  - `assets/js/kit/look.js` is the **look-control standard for every room**: the view follows your hand (drag or swipe right turns right, drag down looks down; locked mouse look with M the same). Wire a room's canvas with `bindLook(canvas, { active, look, tap })` instead of writing pointer handlers, and put `lookSetting()` in the pause menu for the shared "Invert" option (saved on the device for all rooms). Never flip the drag direction per room.
  - `assets/js/kit/detail.js` is the **slow-computer standard for every room**: `roomDetail(name)` finds how many pixels a computer can draw at 30 frames a second and remembers it. It times frames that were really drawn. The page's own tick stays at 60 while the picture crawls, so never tune from that. Change the canvas size just before the next frame, because a new size empties it.
  - `assets/js/kit/scoreCode.js` makes the score code students give their teacher, and reads it back. It holds an answer for every question. The order of `ROOMS` and of each room's endings is part of the code: add new ones at the end.
  - `assets/js/kit/readAloud.js` is the Read aloud button on every card, with the reading speed in the pause menu. It uses the browser's own voices. Mark text it should skip with `data-silent`.
  - `assets/js/builder/missions.js` keeps a teacher's missions in their browser and opens one again from its link. `assets/js/builder/results.js` turns a class's score codes into results by question and by student.
  - `assets/js/builder/page.js` is the mission builder's page, and `paste.js` reads pasted quizzes (`verify_builder_paste.mjs` holds a sample of each layout it knows). Both are plain scripts, so the builder opens from a folder too.
  - `assets/js/guide/guides.js` holds the teacher guide for each room (`guide.html`). When a room's steps or endings change, change its guide: `verify_guides.mjs` fails if they differ.
  - `assets/js/kit/explain.js` shows the teacher's explanation after a missed question. A question has two to four options and may have `w`, its explanation. Use `canStrike(answers)` before offering to cross one out.
  - `assets/js/kit/steady.js` downloads a room file and carries on from the same byte when the connection drops. Load every large file with `steady(url, onProgress)`, never a bare `fetch`, and show `loadMessage(error, otherwise)` when it gives up.
  - `assets/js/archiveModel.js::loadSet` loads any room's `.bin`.
  - `art/kit/compact.py <room.bin>` rewrites an exported room in less than half the bytes, with the same arrays to the byte. Run it after `export.py` (Afterlight does). `loadSet` reads both kinds.
  - `art/kit/overlaps.py --room art/<room>` lists objects from different pieces that pass through each other (exit 1 if any). Run it after moving furniture.
  - `art/kit/props/` is the shared prop library (books, shelving, seating, tables, doors, electronics, decor, finishes, museum, exhibits and entrance). `art/kit/layout_check.py --room art/<room>` must print `layout OK` before any room work is shown, and `.claude/skills/verify-room/SKILL.md` is the full verification loop (layout, functional checks, renders, independent visual review).
  - Each room needs its own reflection probe: `art/last_lesson/env.py` renders the classroom's six faces into `assets/lesson/env/` (pass `probe:` to `loadSet`). Re-run it after big model changes.
- **New prop:** build it at the origin, add it to the room's `catalog.py`, re-run `art/kit/contact_sheet.py` and add a row to the catalog.
- **Checks:** `node tools/verify.mjs` works out which checks your changes affect, starts its own server, runs them side by side and skips what already passed on the same files (`node tools/verify.mjs media` for one room, `--all` for everything, `--list` to see the choice). The lists are in `tools/checks.mjs`: add every new check there. GitHub runs the same checks on each pull request, and all of them on main. `node tools/check.mjs` runs only those that need no browser; run it before any commit.
- **Working quickly on a set:** bake with `art/kit/export.py --draft` while you work (the media center in about 3 minutes; never commit a draft, `verify_room_files.mjs` fails on one), see which pictures changed with `node tools/shots_diff.mjs <room>`, and prove a kit change left the other rooms alone with `art/kit/fingerprint.py`. One full `--quality 24` bake at the end. `verify_score_codes.mjs`, `verify_builder_missions.cjs` and `verify_room_tools.cjs` cover the shared parts above. `node verify_starter.cjs` (with `node server.js` running) loads the starter room and its offline file. For Night Shift, run the `verify_archive*` scripts. `node verify_saved_endings.cjs` checks that a finished game can be read again after a reload in four rooms.
- **Changing Night Shift's set:** unless you mean to change the set, bakes before and after your change must be byte-identical. Compare two bakes from the same machine: `assets/archive/office.bin` itself doesn't reproduce on every one (see [art/kit/README.md](art/kit/README.md#checking-a-refactor)).

## Architecture

### Core Components

#### 1. **RoomEngine** ([assets/js/roomEngine.js](assets/js/roomEngine.js))
The shared foundation for all escape rooms. Provides:
- **Camera system**: First-person camera with keyboard (WASD), mouse, and touch controls
- **Raycasting**: Object interaction via click/tap
- **Input handling**: Unified keyboard, mouse, and touch input
- **Timer system**: Countdown timer with canvas-based display
- **Door system**: Procedural door with lock, handle, and open/close animation
- **Collision detection**: Configurable room bounds
- **Animation loop**: Optimized render loop with delta time
- **Procedural room generation** (optional): Creates basic room geometry

**Configuration Options:**
```javascript
new RoomEngine({
    roomWidth: 10,           // Room width in units
    roomDepth: 10,           // Room depth in units
    wallThickness: 0.5,      // Wall thickness
    enableDoor: true,        // Enable procedural door
    enableTimer: true,       // Enable countdown timer
    enableProceduralRoom: true,  // Generate basic room geometry
    cameraX: 0,              // Initial camera X position
    cameraZ: 0,              // Initial camera Z position
    onInteract: (name, obj) => {}  // Custom interaction handler
})
```

#### 2. **Game Rooms** ([assets/js/office.js](assets/js/office.js), [assets/js/classroom.js](assets/js/classroom.js))
Room-specific implementations that:
- Create a `RoomEngine` instance with custom configuration
- Build room-specific scene content (walls, furniture, props)
- Define interactable objects
- Integrate with game logic (puzzles, clues, win conditions)

**Structure:**
```javascript
async function buildRoomScene(engine) {
    // Build walls, floor, ceiling
    // Add furniture and props
    // Register interactables with engine.interactables
}

async function initRoom() {
    const engine = new RoomEngine({ /* config */ });
    await buildRoomScene(engine);
    initGame(); // Game logic
    engine.start();
}
```

#### 3. **Blank Room Template** ([assets/js/blank_room_template.js](assets/js/blank_room_template.js))
A **self-contained** reference implementation that:
- Shows how everything works in a single file
- Serves as a learning tool and starting point
- Does NOT use RoomEngine (intentionally independent)
- Demonstrates all core concepts without dependencies

**Use this when:**
- Learning how the system works
- Creating a completely standalone room
- Understanding the underlying mechanics

#### 4. **Game Logic** ([assets/js/gameLogic.js](assets/js/gameLogic.js))
Shared puzzle and clue system:
- Question pools
- Clue distribution
- Safe/lock combinations
- Win conditions
- Multiple game modes (classic, hidden_key, etc.)

#### 5. **UI System** ([assets/js/ui.js](assets/js/ui.js))
Modal dialogs and user interface:
- Clue display
- Victory screen
- Question/answer interface
- Modal open/close management

#### 6. **Support Modules**
- **[constants.js](assets/js/constants.js)**: Shared configuration values
- **[prefabs.js](assets/js/prefabs.js)**: Procedural object generators (desk, chair, bookshelf, safe, etc.)
- **[materials.js](assets/js/materials.js)**: Reusable Three.js materials
- **[utils.js](assets/js/utils.js)**: Helper functions (createBox, etc.)
- **[touchControls.js](assets/js/touchControls.js)**: Mobile touch control system
- **[touchUtils.js](assets/js/touchUtils.js)**: Touch interaction helpers

## File Structure

```
Escape_Rooms/
├── index.html                      # Main menu/landing page
├── office.html                     # Office escape room entry
├── classroom.html                  # Routes story and assignment links
├── lesson.html                     # The Last Lesson
├── classic_classroom.html          # Four-digit classroom
├── blank_room_template.html        # Template room (standalone reference)
├── assets/
│   ├── js/
│   │   ├── roomEngine.js          # ⭐ SHARED ENGINE (classic rooms)
│   │   ├── office.js              # Office room implementation
│   │   ├── lesson/                # The Last Lesson
│   │   ├── classroom.js           # Classic classroom implementation
│   │   ├── blank_room_template.js # Standalone template (no dependencies)
│   │   ├── gameLogic.js           # Puzzle/clue system
│   │   ├── ui.js                  # Modal and UI management
│   │   ├── constants.js           # Shared constants
│   │   ├── prefabs.js             # ⭐ PROCEDURAL OBJECT GENERATORS
│   │   ├── materials.js           # Reusable materials
│   │   ├── utils.js               # Helper functions
│   │   ├── touchControls.js       # Touch controls
│   │   └── touchUtils.js          # Touch utilities
│   └── css/
│       └── main.css               # Shared styles
└── CLAUDE.md                      # This file
```

## Creating a New Room

### Method 1: Using RoomEngine (Recommended)

1. **Create HTML file** (e.g., `myroom.html`):
```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>My Escape Room</title>
    <link rel="stylesheet" href="assets/css/main.css">
</head>
<body>
    <div id="instructions">
        <h1>My Room Title</h1>
        <p><b>CLICK TO START</b></p>
        <p>WASD to Move | ARROWS to Look</p>
        <p>SPACE to Interact/Close | CLICK to Select</p>
    </div>
    <div id="crosshair"></div>
    <div id="clueModal"><!-- ... --></div>
    <div id="victoryModal"><!-- ... --></div>

    <script type="importmap">
        {
            "imports": {
                "three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js",
                "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/"
            }
        }
    </script>
    <script type="module" src="assets/js/myroom.js"></script>
</body>
</html>
```

2. **Create JavaScript file** (`assets/js/myroom.js`):
```javascript
import * as THREE from 'three';
import { RoomEngine } from './roomEngine.js';
import * as Prefabs from './prefabs.js';
import { showModal } from './ui.js';
import { initGame } from './gameLogic.js';

function buildMyRoomScene(engine) {
    const scene = engine.scene;
    const halfWidth = 5;
    const halfDepth = 5;

    // Add procedural furniture
    const desk = Prefabs.createDesk(1.5, 0.75, 0.8);
    desk.position.set(-halfWidth + 2, 0, -halfDepth + 2);
    desk.name = "desk";
    engine.interactables.push(desk);
    scene.add(desk);

    // Add more objects
    const chair = Prefabs.createChair();
    chair.position.set(-halfWidth + 2, 0, -halfDepth + 3);
    scene.add(chair);

    const safe = Prefabs.createSafe(0.8, 1.0, 0.8);
    safe.position.set(halfWidth - 1, 0, -halfDepth + 1);
    safe.children[0].name = "safe";  // The body is interactable
    engine.interactables.push(safe.children[0]);
    scene.add(safe);
}

function initMyRoom() {
    const engine = new RoomEngine({
        roomWidth: 10,
        roomDepth: 10,
        enableProceduralRoom: true,   // Use procedural room
        enableDoor: true,
        enableTimer: true,
        onInteract: (name, obj) => {
            showModal(name, {});
        }
    });

    buildMyRoomScene(engine);
    initGame();
    engine.start();
}

initMyRoom();
```

### Method 2: Standalone (Like Template)

Copy and modify [blank_room_template.html](blank_room_template.html) and [blank_room_template.js](assets/js/blank_room_template.js).

**Use this when:**
- You want complete control
- You don't need shared game logic
- You're creating a one-off experiment

## Key Design Patterns

### 1. Interactables System
Objects that can be clicked/tapped must be registered:
```javascript
// For single objects
const desk = Prefabs.createDesk(1.5, 0.75, 0.8);
desk.name = "desk";
engine.interactables.push(desk);
scene.add(desk);

// For groups (like safe), register the specific mesh
const safe = Prefabs.createSafe(0.8, 1.0, 0.8);
safe.children[0].name = "safe";  // The body mesh
engine.interactables.push(safe.children[0]);
scene.add(safe);
```

### 2. Interaction Handling
Handle clicks via the `onInteract` callback:
```javascript
new RoomEngine({
    onInteract: (name, obj) => {
        if (name === "desk") {
            showModal("desk", {});
        } else if (name === "safe") {
            // Custom logic
        }
    }
});
```

### 3. Procedural Object Creation
All objects are created using procedural generators from prefabs.js:
```javascript
function buildScene(engine) {
    // Create objects with explicit dimensions
    const desk = Prefabs.createDesk(1.5, 0.75, 0.8);  // width, height, depth
    const chair = Prefabs.createChair(0.5, 0.9);      // seatHeight, backHeight
    const bookshelf = Prefabs.createBookshelf(1.0, 2.0, 0.4, 4);  // w, h, d, shelves

    // Position and add to scene
    desk.position.set(x, y, z);
    scene.add(desk);
}
```

### 4. Available Prefabs
The prefabs.js module provides these generators:

**Furniture:**
- `createDesk(width, height, depth)` - Office/student desk with drawer
- `createChair(seatHeight, backHeight)` - Simple chair with backrest
- `createBookshelf(width, height, depth, shelves)` - Bookshelf with adjustable shelves
- `createFilingCabinet(width, height, depth, drawers)` - Metal filing cabinet
- `createSofa(width, depth, seatHeight)` - Lounge sofa with armrests
- `createCoffeeTable(width, height, depth)` - Glass-top coffee table

**Office Equipment:**
- `createComputer(screenWidth, screenHeight)` - Monitor with stand
- `createKeyboard(width, depth)` - Keyboard with keys
- `createMouse()` - Computer mouse
- `createSafe(width, height, depth)` - Safe with dial and handle

**Decorations:**
- `createGlobe(radius)` - Globe on wooden base
- `createClock(radius)` - Wall clock with hands
- `createBooks(count, stackHeight)` - Stack of books
- `createPlant(potRadius, plantHeight)` - Potted plant
- `createLamp(type)` - Desk or floor lamp ('desk' or 'floor')
- `createBriefcase(width, height, depth)` - Leather briefcase
- `createTrashCan(radius, height)` - Cylindrical trash can
- `createCoatRack(height)` - Standing coat rack
- `createChalkboard(width, height)` - Chalkboard with frame

### 5. Dynamic Bounds
RoomEngine automatically constrains camera movement. Override with:
```javascript
engine.roomBounds = {
    minX: -5, maxX: 5,
    minZ: -5, maxZ: 5
};
```

### 6. Object Orientation and Positioning

**IMPORTANT**: Always consider object orientation when placing furniture and props. Objects must face the correct direction for the scene to make sense.

#### Coordinate System
- **X-axis**: East (+) / West (-)
- **Y-axis**: Up (+) / Down (-)
- **Z-axis**: South (+) / North (-)
- **Rotation**: `rotation.y` controls horizontal facing (yaw)

#### Common Rotation Values
```javascript
0           // Facing North (default, toward -Z)
Math.PI/2   // Facing East  (90° clockwise)
Math.PI     // Facing South (180°)
-Math.PI/2  // Facing West  (90° counter-clockwise)
```

#### Wall-Mounted Objects
When placing objects against walls, consider both position AND rotation:

```javascript
// WRONG: Bookshelf perpendicular to east wall
const bookshelf = Prefabs.createBookshelf(2.5, 2.0, 0.4, 4);
bookshelf.position.set(halfWidth - 0.5, 0, z);  // Against east wall
// No rotation - faces NORTH by default (perpendicular to wall!)
scene.add(bookshelf);

// CORRECT: Bookshelf parallel to east wall, facing west
const bookshelf = Prefabs.createBookshelf(2.5, 2.0, 0.4, 4);
bookshelf.position.set(halfWidth - 0.5, 0, z);  // Against east wall
bookshelf.rotation.y = -Math.PI / 2;  // Rotate to face WEST into room
scene.add(bookshelf);
```

#### Orientation by Wall Position

**Quick Reference:**
- **North wall**: No rotation needed (`rotation.y = 0`) - objects face south by default
- **South wall**: Rotate 180° (`rotation.y = Math.PI`) - objects face north into room
- **East wall**: Rotate -90° (`rotation.y = -Math.PI/2`) - objects face west into room
- **West wall**: Rotate +90° (`rotation.y = Math.PI/2`) - objects face east into room

| Wall Position | Rotation | Faces Direction | Notes |
|--------------|----------|-----------------|-------|
| **North wall** (Z = -halfDepth) | `0` | South (into room) | Default orientation |
| **South wall** (Z = +halfDepth) | `Math.PI` | North (into room) | 180° rotation |
| **East wall** (X = +halfWidth) | `-Math.PI/2` | West (into room) | -90° rotation |
| **West wall** (X = -halfWidth) | `Math.PI/2` | East (into room) | +90° rotation |

#### Practical Examples

**North Wall Objects** (Z = -halfDepth, rotation.y = 0):
```javascript
// Desk against north wall, facing south (into room)
const desk = Prefabs.createDesk(1.5, 0.75, 0.8);
desk.position.set(0, 0, -halfDepth + 1);
desk.rotation.y = 0;  // Faces south (default - no rotation needed)
scene.add(desk);

// Bookshelf against north wall, facing south
const bookshelf = Prefabs.createBookshelf(2.5, 2.0, 0.4, 4);
bookshelf.position.set(-2, 0, -halfDepth + 0.3);
bookshelf.rotation.y = 0;  // Default orientation works for north wall
scene.add(bookshelf);

// Chalkboard on north wall
const chalkboard = Prefabs.createChalkboard(4.0, 2.0);
chalkboard.position.set(0, 1, -halfDepth + 0.1);
chalkboard.rotation.y = 0;  // Faces south (no rotation needed)
scene.add(chalkboard);
```

**South Wall Objects** (Z = +halfDepth, rotation.y = Math.PI):
```javascript
// Filing cabinet against south wall, facing north (into room)
const cabinet = Prefabs.createFilingCabinet(0.5, 1.0, 0.6, 3);
cabinet.position.set(-2, 0, halfDepth - 0.5);
cabinet.rotation.y = Math.PI;  // 180° to face north
scene.add(cabinet);

// Bookshelf against south wall, facing north
const bookshelf = Prefabs.createBookshelf(2.0, 2.0, 0.4, 4);
bookshelf.position.set(2, 0, halfDepth - 0.3);
bookshelf.rotation.y = Math.PI;  // 180° to face north into room
scene.add(bookshelf);

// Sofa against south wall
const sofa = Prefabs.createSofa(2.0, 0.9, 0.45);
sofa.position.set(0, 0, halfDepth - 1);
sofa.rotation.y = Math.PI;  // Faces north into room
scene.add(sofa);
```

**East Wall Objects** (X = +halfWidth, rotation.y = -Math.PI/2):
```javascript
// Chalkboard on east wall, facing west (into room)
const chalkboard = Prefabs.createChalkboard(4.0, 2.0);
chalkboard.position.set(halfWidth - 0.1, 1, 0);
chalkboard.rotation.y = -Math.PI/2;  // 90° counter-clockwise to face west
scene.add(chalkboard);

// Bookshelf against east wall, facing west
const bookshelf = Prefabs.createBookshelf(2.5, 2.0, 0.4, 4);
bookshelf.position.set(halfWidth - 0.3, 0, -2);
bookshelf.rotation.y = -Math.PI/2;  // Faces west into room
scene.add(bookshelf);

// Filing cabinet on east wall
const cabinet = Prefabs.createFilingCabinet(0.5, 1.0, 0.6, 3);
cabinet.position.set(halfWidth - 0.4, 0, 2);
cabinet.rotation.y = -Math.PI/2;  // Faces west
scene.add(cabinet);
```

**West Wall Objects** (X = -halfWidth, rotation.y = Math.PI/2):
```javascript
// Filing cabinet against west wall, facing east (into room)
const cabinet = Prefabs.createFilingCabinet(0.5, 1.0, 0.6, 3);
cabinet.position.set(-halfWidth + 0.5, 0, 0);
cabinet.rotation.y = Math.PI/2;  // 90° clockwise to face east
scene.add(cabinet);

// Bookshelf against west wall, facing east
const bookshelf = Prefabs.createBookshelf(2.0, 2.0, 0.4, 4);
bookshelf.position.set(-halfWidth + 0.3, 0, 3);
bookshelf.rotation.y = Math.PI/2;  // Faces east into room
scene.add(bookshelf);

// Coat rack by west wall
const coatRack = Prefabs.createCoatRack(1.8);
coatRack.position.set(-halfWidth + 0.5, 0, -3);
// No rotation needed - coat racks work from any angle
scene.add(coatRack);
```

**Center Room Objects** (no wall attachment):
```javascript
// Coffee table in center - no rotation needed unless specific facing required
const coffeeTable = Prefabs.createCoffeeTable(1.0, 0.35, 0.6);
coffeeTable.position.set(0, 0, 0);
scene.add(coffeeTable);

// Chair facing north
const chair = Prefabs.createChair(0.5, 0.9);
chair.position.set(0, 0, 2);
chair.rotation.y = Math.PI;  // Faces north
scene.add(chair);
```

#### Items on Rotated Objects
When placing items ON or IN rotated objects (like books on a rotated bookshelf), use the parent's local coordinate system:

```javascript
// Bookshelf rotated to face west
const bookshelf = Prefabs.createBookshelf(2.5, 2.0, 0.4, 4);
bookshelf.position.set(halfWidth - 0.5, 0, 0);
bookshelf.rotation.y = -Math.PI/2;
scene.add(bookshelf);

// WRONG: Using world coordinates
const books = Prefabs.createBooks(5, 0.15);
books.position.set(halfWidth - 0.3, 1.0, 0.5);  // Will be misaligned!
scene.add(books);

// CORRECT: Using parent's local space or adjust for rotation
const books = Prefabs.createBooks(5, 0.15);
books.position.set(halfWidth - 0.3, 1.0, 0.5);  // World position
books.rotation.y = -Math.PI/2;  // Match parent rotation
scene.add(books);

// OR: Add to parent's local space
const books = Prefabs.createBooks(5, 0.15);
books.position.set(0, 1.0, 0.5);  // Relative to bookshelf center
bookshelf.add(books);  // Inherits parent rotation
```

#### Debugging Orientation Issues
1. **Visualize axes**: Temporarily add axis helpers to objects
2. **Check from above**: Use browser dev tools to inspect object transforms
3. **Console log rotations**: `console.log(object.rotation.y)` to verify angles
4. **Test incrementally**: Rotate by 45° steps to find correct angle

```javascript
// Add temporary axis helper for debugging
import { AxesHelper } from 'three';
const axesHelper = new AxesHelper(1);  // Red=X, Green=Y, Blue=Z
object.add(axesHelper);
```

## Testing & Debugging

### Browser Console
Access exposed objects:
```javascript
window.engine       // RoomEngine instance
window.scene        // Three.js scene
window.camera       // Camera object
window.renderer     // Three.js renderer
window.interactables // Array of clickable objects
```

### Common Issues

**Objects not clickable:**
- Ensure object (or child mesh) is added to `engine.interactables`
- Check object has a `name` property
- Verify raycasting is working (check crosshair highlight)
- For Groups, make sure to register the specific mesh, not the group

**Objects not visible:**
- Check position is within room bounds
- Verify object is added to scene
- Check for JavaScript errors in console
- Ensure shadows are properly configured

**Controls not working:**
- Check instructions modal is dismissed
- Verify no JavaScript errors in console
- Test on different browsers/devices

## Performance Tips

1. **Reuse geometries and materials** for repeated objects:
```javascript
const deskGeometry = new THREE.BoxGeometry(1.5, 0.05, 0.8);
const deskMaterial = new THREE.MeshStandardMaterial({ color: 0x654321 });
// Reuse for multiple desks
```

2. **Limit interactables** - only add clickable objects
3. **Use fog** to hide far geometry
4. **Optimize shadow maps** - set appropriate resolution
5. **Procedural generation is fast** - no network overhead
6. **Test on mobile** - touch controls may need adjustment

## Version Control

When making changes:
1. Test thoroughly before committing
2. Update cache-busting version in HTML (`?v=hash`)
3. Document breaking changes in this file
4. Keep template standalone (don't add dependencies)

## Future Enhancements

Possible improvements:
- [ ] VR support via WebXR
- [ ] Multiplayer via WebSockets
- [ ] Save/load game state
- [ ] Audio system
- [ ] Particle effects
- [ ] Advanced lighting
- [ ] Procedural content generation

## License

[Add your license here]

## Credits

Built with [Three.js](https://threejs.org/)
