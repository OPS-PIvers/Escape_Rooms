# Build plans

Written by the `improve` skill on 2026-12-26 against commit `bf6d31c`. Seven of the audit's thirteen findings became plans. Paul picked them, and chose to hide the two classic rooms instead of repairing them.

Each plan stands on its own. The person or agent doing it reads the whole plan first, follows its STOP conditions and updates the status here.

## Order and status

Do them one at a time, in this order. Merge each before starting the next, because several edit the same files.

| Plan | What it fixes | Priority | Effort | Depends on | Status |
|---|---|---|---|---|---|
| [001](001-check-every-pull-request.md) | Nothing is tested before a merge goes live, and one test already fails | P1 | S | none | DONE |
| [002](002-long-lesson-links.md) | Links for lessons of about 30 questions or more open an error page | P1 | S | 001 | DONE |
| [003](003-csv-import-honest.md) | The CSV import marks option 1 right when it can't read the answer | P1 | S | 001 | DONE |
| [004](004-endings-survive-reload.md) | A reload loses the ending, lesson report and completion code in four rooms | P1 | M | none | DONE |
| [005](005-museum-solved-drawers.md) | Three solved museum puzzles leave a student with no way on | P1 | S | none | DONE |
| [006](006-honest-lesson-reports.md) | Reports don't say how many assigned questions were never tried | P2 | S | 001, 004 | DONE |
| [007](007-hide-classic-rooms.md) | The menu offers two classic rooms that students can't finish | P2 | S | 002, 003 | DONE |

Status values: TODO, IN PROGRESS, DONE, BLOCKED (say why), REJECTED (say why).

## Dependency notes

- 001 makes the runner that 002, 003 and 006 add tests to.
- 006 adds an assertion to the browser check that 004 creates, and both edit the same rooms.
- 002, 003 and 007 all edit `builder.html`.
- To put the most urgent student-facing fix first, 005 can go at any point.

The seven were applied in this order to a throwaway copy of the repo, using only the text of the plans, and the checks they name were run there. The real build then had a fresh code review, which tightened the CSV reader (quote marks inside text) and the new menu button, so the code differs slightly from plans 003 and 004.

## Findings not planned

Real, but not picked at the time. The first five were fixed on Dec 29, 2026: storage, skipped cards and dark lights, the overwritten question, the dead menu link and slow picture detail. The last two are still open.

- **Night Shift doesn't start when the browser blocks storage.** `assets/js/archive.js:1507` and `:1515` read `localStorage` without a guard. The newer rooms guard it.
- **The Ghost Print Job can skip a card or leave the lights off.** A delayed page can open over another one (`assets/js/media/main.js:297`, `:336`), and releasing the job early leaves the classroom dark (`:1059`, `:2396`).
- **Deleting a question while editing another overwrites the wrong one.** `builder.html` keeps `editingIndex` as a position and doesn't move it when an earlier question is deleted.
- **Downloaded offline files can show a dead "Room menu" link** after an ending in The Ghost Print Job and The Second Copy (`assets/js/media/main.js`, `assets/js/second_copy/main.js`). Night Shift and The Last Lesson already hide it.
- **Picture detail drops too slowly on weak computers.** `assets/js/archiveView.js:646` and `assets/js/lesson/view.js:875`.
- **The five main rooms carry copies of the same page code** (dialogs, menu, saving). A shared module would mean fixing a bug like 004 once. Large, and worth doing only after 001.
- **Old guidance.** `CLAUDE.md` still teaches the classic engine at length, and the Python checks (`verify_*.py`, `test_*.py`) test pages that have changed.

## Considered and rejected

- **A second Esc press closes the ending for good**: three presses in a browser didn't do it.
- **Missing version numbers on scripts**: GitHub Pages tells browsers to check again after 10 minutes, so stale scripts don't last.
- **Small question pools repeat questions**: the builder already warns about it.
- **Upgrading Three.js**: high risk to five tuned rooms, with no fault to fix.
- **Rewriting git history to shrink the repo**: breaks every clone and link for a one-time saving.

## Not checked

Speed on a real Chromebook, sound by ear, and whether mail or class tools shorten very long links.
