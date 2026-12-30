// Every check in the repository, for tools/check.mjs and tools/verify.mjs.
//
//   name      what you type to run just this one
//   run       the script and its arguments. BASE is the server's address
//   rooms     the rooms it opens (their files decide when it needs a re-run)
//   also      other files it depends on
//   env       settings it reads. BASE is filled in here too
//   draws     true if it reads the 3D picture, so drawing must stay on
//   seconds   about how long it takes, longest first keeps the queue short
const plain = [
  "verify_room_files.mjs",
  "verify_archive_logic.mjs",
  "verify_archive_mesh.mjs",
  "verify_archive_quiz.mjs",
  "verify_lesson_logic.mjs",
  "verify_afterlight_logic.mjs",
  "verify_afterlight_mesh.mjs",
  "verify_media_logic.mjs",
  "verify_media_draw.mjs",
  "verify_media_proof.mjs",
  "verify_second_copy_logic.mjs",
  "verify_lesson_links.mjs",
  "verify_builder_csv.mjs",
  "verify_builder_paste.mjs",
  "verify_guides.mjs",
  "verify_score_codes.mjs",
  "verify_steady.mjs",
  "verify_maker_logic.mjs",
  "verify_things_logic.mjs",
];
const roomOf = { archive: "archive", lesson: "lesson", afterlight: "afterlight", media: "media", second: "second_copy" };

/** The checks that need no browser, no server and no install. */
export const quick = plain.map((file) => {
  const name = file.slice(7, -4);
  const room = /links|csv|paste|guides|files|score|steady|maker|things/.test(name) ? null : roomOf[name.split("_")[0]];
  return { name, run: [file], rooms: room ? [room] : [], also: /links|csv|paste/.test(name) ? ["builder.html"] : name === "guides" ? ["guide.html", "assets/js/archive.js"] : [], seconds: 4 };
});

const builder = ["builder.html", "guide.html", "assets/js/builder/page.js", "assets/js/builder/paste.js", "assets/js/archivePack.js"];
const maker = ["maker.html", "play.html", "assets/js/maker/spots.js", "assets/js/archivePack.js"];
const page = (name, seconds, rooms, more = {}) => ({ name, run: ["verify_" + name + ".cjs", "BASE"], rooms: [rooms].flat(), seconds, browser: true, ...more });
const night = { ARCHIVE_URL: "BASEarchive.html", ARCHIVE_ROOT: "BASE" };
const lab = (name, seconds, env) => ({
  name: "afterlight_" + name, run: ["verify_afterlight.mjs"], rooms: ["afterlight"], seconds, browser: true,
  env: { AFTERLIGHT_URL: "BASEscience_lab.html", ...env },
});

/** The checks that play in a browser. */
export const browser = [
  page("lesson", 95, "lesson"),
  { ...page("second_copy", 80, "second_copy"), run: ["verify_second_copy.cjs", "BASE", "play", "endings", "visits", "reads"] },
  { ...page("second_copy", 30, "second_copy"), name: "second_copy_sight", run: ["verify_second_copy.cjs", "BASE", "sight"], draws: true },
  ...["archive", "lesson", "media", "science_lab", "second_copy"].map((r) => ({
    ...page("mouse_lock", 15, r === "science_lab" ? "afterlight" : r), name: "mouse_lock_" + r, run: ["verify_mouse_lock.cjs", "BASE", r],
  })),
  ...["archive", "lesson", "media", "afterlight", "second_copy"].map((r) => ({
    ...page("room_tools", 15, r), name: "room_tools_" + r, run: ["verify_room_tools.cjs", "BASE", r], also: ["tools/shots.json"],
  })),
  ...["archive", "lesson", "media", "second_copy"].map((r) => ({
    ...page("saved_endings", 15, r), name: "saved_endings_" + r, run: ["verify_saved_endings.cjs", "BASE", r],
  })),
  ...["desktop", "touch"].map((way) => ({
    name: "archive_" + way, run: ["verify_archive.cjs"], rooms: ["archive"], seconds: 40, browser: true, env: { ...night, ARCHIVE_TEST: way },
  })),
  { name: "archive_builder", run: ["verify_archive_builder.cjs"], rooms: ["archive"], also: builder, seconds: 5, browser: true, env: { ...night, ARCHIVE_OUT: "TMP/night-shift.html" } },
  lab("master", 30, { AFTERLIGHT_TEST: "desktop", AFTERLIGHT_ROUTE: "master" }),
  lab("witness", 30, { AFTERLIGHT_TEST: "desktop", AFTERLIGHT_ROUTE: "witness" }),
  lab("tow", 30, { AFTERLIGHT_TEST: "desktop", AFTERLIGHT_ROUTE: "tow" }),
  lab("touch", 30, { AFTERLIGHT_TEST: "touch", AFTERLIGHT_ROUTE: "berth" }),
  lab("lesson", 30, { AFTERLIGHT_TEST: "lesson" }),
  page("afterlight_builder", 10, "afterlight", { also: builder }),
  page("classroom", 32, "lesson", { also: ["classroom.html"] }),
  page("classroom_endings", 50, "lesson"),
  page("classroom_instruments", 15, "lesson"),
  page("classroom_objects", 30, "lesson"),
  page("classroom_offline", 17, "lesson", { also: [...builder, "classroom.html", "index.html", "classic_classroom.html"] }),
  page("classroom_piano", 7, "lesson"),
  page("classroom_supper", 11, "lesson"),
  page("lesson_builder", 15, "lesson", { also: builder }),
  page("media", 40, "media"),
  page("media_mechanics", 30, "media"),
  page("media_hands", 15, "media"),
  page("media_cart", 18, "media"),
  page("media_postcard", 25, "media"),
  page("media_lounge", 16, "media"),
  page("media_side_b", 10, "media"),
  page("media_menu", 7, "media"),
  page("media_builder", 17, "media", { also: builder }),
  { name: "archive_lesson", run: ["verify_archive.cjs"], rooms: ["archive"], seconds: 60, browser: true, env: { ...night, ARCHIVE_TEST: "desktop", ARCHIVE_LESSON: "layered" } },
  page("lesson_cards", 25, ["lesson", "media", "second_copy"], { also: builder }),
  page("builder_missions", 10, [], { also: builder }),
  page("second_copy_builder", 20, "second_copy", { also: builder }),
  page("maker", 60, ["media", "lesson"], { also: maker }),
  { ...page("maker_edges", 30, "media", { also: maker }), run: ["verify_maker_edges.mjs", "BASE"] },
  ...["archive", "lesson", "media", "science_lab", "second_copy"].map((r) => ({
    ...page("maker_play", 60, r === "science_lab" ? "afterlight" : r), name: "maker_play_" + r, run: ["verify_maker_play.cjs", "BASE", r], also: maker,
  })),
  ...["archive", "lesson", "media", "science_lab", "second_copy"].map((r) => ({
    ...page("maker_quiz", 60, r === "science_lab" ? "afterlight" : r), name: "maker_quiz_" + r, run: ["verify_maker_play.cjs", "BASE", r, "--quiz"], also: maker,
  })),
  ...["archive", "lesson", "media", "science_lab", "second_copy"].map((r) => ({
    ...page("maker_spots", 40, r === "science_lab" ? "afterlight" : r), name: "maker_spots_" + r, run: ["tools/maker_spots.cjs", "--check", "BASE", r], also: maker,
  })),
  ...["archive", "lesson", "media", "science_lab", "second_copy"].map((r) => ({
    ...page("things", 45, r === "science_lab" ? "afterlight" : r), name: "things_" + r, run: ["verify_things.cjs", "BASE", r], also: ["assets/js/maker/seats.js"],
  })),
  page("starter", 6, "starter", { also: ["assets/js/archivePack.js"] }),
];
