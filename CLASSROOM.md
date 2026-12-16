# The Last Lesson • The missing frames

Work branch `codex/classroom`, starting from ac83147. The primary classroom already has a baked set in lesson.html. Extend it in place and keep both the old story links and the four-digit classroom assignments working.

## Investigation plan (spoilers)

The demolition foreman was barred from borrowing books as a boy. A set of photographs tells only half the story. The Photography Club staged the disappearance **after** the theft. What was the principal doing with a cropped print?

1. On the piano, a slide viewer and four loose transparencies. Put the sequence back together. The edge marks, read in order, identify a pupil by desk and a date by reference to a school document.
2. Recover the photographer’s notes. Different nights lead to different witnesses and corroborating objects. Match the original negative to the cropped newspaper image and test its caption against the dates. Provide equivalent text for the plates and tactile controls for touch and keyboard.
3. Decide who gets the correction. A private letter gives Walter first say. A public erratum repairs the school record. A corroborated joint account needs extra evidence. Leaving the plates alone preserves the six existing outcomes. Destruction, sealing and running out of time must have consistent consequences.
4. Refresh the physical classroom, lighting and weather. Test desktop, touch, old saves, routes, replay, teacher exports and offline assets.

## Recovery

First checkpoint contains the contact sheet and pack registration. Next implement the investigation, room prop and route migration. Run node server.js, node verify_lesson_logic.mjs, node verify_lesson.cjs and node verify_lesson_builder.cjs from the repository root. Each new checkpoint updates this note.

The investigation now works in the room. The receipt varies between the teacher’s drawer, piano bench and cellar record. Returning the real trophy and keeping or destroying the scorecard modify the epilogue. The private, press and joint endings bring the total to nine. Run `CHROMIUM_PATH=/usr/bin/chromium node verify_classroom.cjs` to check all three. Logic and browser paths passed. Next address the shader, glass, desk details, clock, movement feedback and offline builder.

Lighting checkpoint. The classroom uses its own projected reflections and window illumination, morning light, glass frost, a working regulator, printed desk details and persistent flashlight state. Verified clock, viewer, desk lids, weather, paper and register in Chromium. The shared surface hook is opt-in. Next check controls and offline play.

Interaction checkpoint. The centre dot and examine use the same reach and occlusion test. Refocusing waits for movement to settle. Offline export is 13.1 MiB after removing unused London assets. Managed Chromium blocked file: URLs, so verify_lesson_builder.cjs verified the downloaded bytes through a Playwright response with network dependencies blocked. The real viewer targeting, torch persistence, evidence and replay checks pass.

The First Loan is a tenth ending. Rotate the actual prize, match the serial in catalogue P–Q, put it back on Walter’s desk and choose the ticket in the capsule. The capsule now opens on hinges, and the cup has a turned base and handles. Run verify_classroom_objects.cjs with the same CHROMIUM_PATH. Next finish replay support, visual review and regression checks.

The class album tracks ten endings and four drawings. Revisit an open capsule during untimed or unexpired free play. Replays dispose of discarded book and keepsake resources. The drawing swap, saved coda and final-decision replay passed in Chromium. Next verify the full-resolution art path, cover, end-to-end walkthrough and final offline package.

Press comparison checkpoint. Drag the right half of the slide until both halves align, or use the directional controls. The mask varies by seed. The camera club tests cover alignment, an incorrect press crop, and all three photographic outcomes.

The maple lids and physical seat plates are installed. The next part of the ending takes place in a walkable yard at first light. The landscape, snow, timber work and schoolhouse live in winter.js and schoolhouse.js. They will load on demand with the sleigh, using the same renderer and input controls as the school. The player must be able to return to the existing report without changing the saved room or clock.

The sleigh and the yard are now playable using Step into the snow after any ending. The last bell, letters, lamp and tin use the same interaction and touch controls as the school. Verified the exterior and return to the capsule in Chromium. Next refine the exterior windows and check the ten branches, replay and offline build.

The three cloth roller shades affect the room light. Draw the rear one after the viewer is sorted to screen the transparencies. Rediscover the two friends behind the clock to add the fifth slide. Checked both the in-world projection and advancing with E. The teacher file passed the offline check before the new portrait. Next exercise the globe up close and make the rigging tangible.

The globe now rotates in close-up and the attic rig is interactive. Pick a strand count, test it, then feed the line or lower steadily. Set the brake to leave the tin between floors. verify_classroom_instruments.cjs exercises the detail renderer, rings, projector, saved shades, wrong rigs and a partial descent on a small screen. Logic and reduced motion checks passed. Next check the full walk and teacher packs.

A shorter eleventh ending travels by satchel. Complete the camera club proof, unbuckle Miss Avery’s bag by her coat, read the unsent letter, and ask her to sign. In free play the evidence can leave before the tin is found, with different consequences for the letters if you have located or lowered it. In an assignment the capsule still gates the last questions. verify_classroom_endings.cjs exercises the eleven branches and the new wall target. Next connect the working upright to Mr Olsen’s whistle.

The upright has moving keys, audible whistle and touch/keyboard rehearsal. Playing the four notes gives you the matching letters to set at the trapdoor. The lock and any assigned questions still apply. verify_classroom_piano.cjs passed mixed keyboard/touch input and the wrong note path. Next check the lighting of the schoolroom, library and service spaces, along with performance and the export.
