# Things to carry

Every small object a student can pick up, for all five rooms. `stage.py` lists them by room and `build.sh` exports them:

```sh
bash art/things/build.sh              # every room
bash art/things/build.sh media lesson # some rooms
```

Each room gets one file, `assets/<room>/things.bin` (0.1 to 0.4 MB). It has no baked lamps, only how open each spot is. `assets/js/kit/things.js` lights a thing by the room's own bake wherever it is.

## Add one

1. Model it in `art/kit/props/handheld.py`, standing on z = 0 with its front to -Y. It will be seen from 20 cm: round every edge a hand would touch, and give curves at least 64 sides.
2. Add it to its room in `stage.py` and run `build.sh <room>`.
3. Add a line to the room's `things.js`: `id`, `name`, `home: [x, y, z, yaw]` and `text`. `hold` and `show` turn it in the hand and close up. `parts` adds pieces that move or hide.
4. Run `node verify_things.cjs http://localhost:3000/ <room>` with `node server.js` running.

## What the reviews taught

- One object wears one finish: the exporter reads only the first. Split two-colour pieces into two objects.
- Flat pieces laid over each other flicker at a distance. Give each its own area instead (see `agate_half`).
- A photograph laid on a small rock breaks into triangles up close. Cut real bands in the shape instead (see `banded`).
- A caption may name only what the student can see. Reviewers check every word against the model.
- Judge a thing in the hand, at its home and lit by its puzzle, never in one view only.
