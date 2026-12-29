# Agent instructions

The full architecture guide is [CLAUDE.md](CLAUDE.md). Read it first. The rules below apply to every agent (Claude, Codex or any other).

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

Before any Blender or render work, run `bash tools/setup_tools.sh`. It readies Blender Python at `/opt/escape-tools/bin/python` and the light baker `/opt/escape-tools/nightlight.so`. Browser checks use `$CHROMIUM_PATH`.

`node tools/verify.mjs` runs the checks your changes affect, with its own server. While you work, bake with `export.py --draft`; finish with one full bake.

The verification loop is written as a skill in `.claude/skills/verify-room/SKILL.md`. Agents that don't load skills should still follow its steps in order.
