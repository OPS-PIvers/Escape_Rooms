// Build a single offline file for a baked room in the browser. No build step
// is needed: each module becomes a data: URL and an import map links them, so
// the file opens straight from a USB stick or an email attachment.
//
// packRoom() works for any page: give it the page, its entry module, the
// binaries and textures loadSet() fetches, and any licence files. The room's
// files go into the #room-assets map that archiveModel.js reads through
// asset(). packArchive() is Night Shift with a teacher's questions inside;
// the builder page calls it.

import { clips, clipPath } from "./afterlight/voice.js";
import { prints } from "./afterlight/prints.js";
import { clips as nightClips, clipPath as nightClip } from "./archiveVoice.js";

const licenses = [
  "assets/vendor/three-LICENSE",
  "assets/archive/fonts/goudy-bookletter-1911-LICENSE.txt",
  "assets/archive/fonts/la-belle-aurore-LICENSE.txt",
  "assets/archive/fonts/special-elite-LICENSE.txt",
];
// Textures and probe faces every baked room loads (see loadSet's defaults).
export const sharedAssets = [
  ["assets/archive/dawn.webp", "image/webp"],
  ["assets/archive/materials.webp", "image/webp"],
  ["assets/archive/thames.webp", "image/webp"],
  ["assets/archive/wood_detail.webp", "image/webp"],
  ...["ceiling", "desk", "exit", "floor", "records", "safe"].map((name) => [
    "assets/archive/env/" + name + ".webp",
    "image/webp",
  ]),
];
// Night Shift: its set, the recorded voices, the reflections of its corridor
// and quay, and the shared textures.
export const roomAssets = [
  ...["hall-", "quay-"].flatMap((place) =>
    ["ceiling", "desk", "exit", "floor", "records", "safe"].map((name) => [
      "assets/archive/env/" + place + name + ".webp",
      "image/webp",
    ]),
  ),
  ["assets/archive/office.bin", "application/octet-stream"],
  ["assets/archive/things.bin", "application/octet-stream"],
  // The view from the window by night and at dawn, the brick and planking of
  // the quay and the portrait of the steamer.
  ...["thames_wide", "thames_dawn_wide", "quay_brick", "quay_planks", "argosy_portrait"].map((name) => [
    "assets/archive/" + name + ".webp",
    "image/webp",
  ]),
  ...nightClips.map((id) => [nightClip(id), "audio/mpeg"]),
  // Its window has pictures of its own.
  ...sharedAssets.filter(([path]) => path !== "assets/archive/thames.webp"),
];
// The Last Lesson: its set, its atlas, the views out of the windows and the
// pictures its documents show. Only the wood grain is shared.
export const lessonAssets = [
  ["assets/lesson/room.bin", "application/octet-stream"],
  ["assets/lesson/things.bin", "application/octet-stream"],
  ...["materials", "map", "yard", "oculus", "vent-east", "vent-west", "chute", "class1947", "proofs", "farewell", "maple", "spruce", "panes", "friends", "avery_sketch"].map((name) => [
    "assets/lesson/" + name + ".webp",
    "image/webp",
  ]),
  ["assets/lesson/morning.jpg", "image/jpeg"],
  ["assets/lesson/horizon.jpg", "image/jpeg"],
  ["assets/lesson/spruce_2.webp", "image/webp"],
  ...["desk", "safe", "exit", "records", "ceiling", "floor"].map((name) => ["assets/lesson/env/" + name + ".webp", "image/webp"]),
  // The outside of the school, its photographed surfaces and its light.
  ["assets/lesson/school/school.bin", "application/octet-stream"],
  ["assets/lesson/school/ground.json", "application/json"],
  ...["light", "paint", "wood", "stone", "brick", "bead"].map((name) => ["assets/lesson/school/" + name + ".webp", "image/webp"]),
  ["assets/lesson/school/ground.jpg", "image/jpeg"],
  ...["paint", "wood", "stone", "brick", "bead", "snow"].map((name) => ["assets/lesson/school/" + name + "-relief.jpg", "image/jpeg"]),
  ["assets/lesson/record.mp3", "audio/mpeg"],
  ["assets/archive/wood_detail.webp", "image/webp"],
];
// The Ghost Print Job supplies its own atlas, window and sky. Only the
// veneer detail is shared with the office.
export const mediaAssets = [
  ...["clip0","clip1","clip2","master0","master1","tail0","tail1","waiting","live","page6-a","page6-b","page6-ferry","page6-mills","page6-depot","page6-dairy"].map(name => ["assets/media/tape/" + name + ".mp3", "audio/mpeg"]),
  // Ms. Varga on the radio.
  ...["dark","copier","letter","poem","shelf","envelope","server","lab","booth","tape","sky","lights"].map(name => ["assets/media/radio/" + name + ".mp3", "audio/mpeg"]),
  ["assets/media/room.bin", "application/octet-stream"],
  ["assets/media/things.bin", "application/octet-stream"],
  ["assets/media/materials.webp", "image/webp"],
  ["assets/media/carpet.webp", "image/webp"],
  ["assets/media/chair-cloth.webp", "image/webp"],
  ["assets/media/smudges.webp", "image/webp"],
  ["assets/media/wall.webp", "image/webp"],
  ["assets/media/covers.webp", "image/webp"],
  ["assets/media/west.webp", "image/webp"],
  ["assets/media/jigsaw.webp", "image/webp"],
  ["assets/media/jigsaw-face.webp", "image/webp"],
  ...["ceiling", "desk", "exit", "floor", "records", "safe"].map((name) => ["assets/media/env/" + name + ".webp", "image/webp"]),
  ["assets/archive/wood_detail.webp", "image/webp"],
];
// Afterlight: its set, the recorded voices, the two views of the Sound, both sets
// of reflection probes and the shared atlas and wood detail. It doesn't use the Thames or dawn.
export const afterlightAssets = [
  ...clips.map((id) => [clipPath(id), "audio/mpeg"]),
  ["assets/afterlight/station.bin", "application/octet-stream"],
  ["assets/afterlight/things.bin", "application/octet-stream"],
  ["assets/afterlight/sound.webp", "image/webp"],
  ...Object.values(prints).filter(Boolean).map((path) => [path, "image/webp"]),
  ["assets/afterlight/sound_2.webp", "image/webp"],
  ["assets/archive/materials.webp", "image/webp"],
  ["assets/archive/wood_detail.webp", "image/webp"],
  ...["ceiling", "desk", "exit", "floor", "records", "safe"].flatMap((name) => [
    ["assets/afterlight/env/" + name + ".webp", "image/webp"],
    ["assets/afterlight/env/relay-" + name + ".webp", "image/webp"],
  ]),
];
// The Second Copy: its set, two sheets of pictures, the bark, fur and stone,
// the maps its puzzles lay out, and the plans of its floor and rivers.
export const secondCopyAssets = [
  ["assets/second_copy/room.bin", "application/octet-stream"],
  ["assets/second_copy/things.bin", "application/octet-stream"],
  ...["materials", "pictures2", "bark", "fur", "stone", "window", "cities"].map((name) => ["assets/second_copy/" + name + ".webp", "image/webp"]),
  // The hands the constitution's clerks, the trader and the curator write in.
  ...["PinyonScript-Regular", "PetitFormalScript-Regular"].map((name) => ["assets/second_copy/fonts/" + name + ".ttf", "font/ttf"]),
  ["assets/archive/fonts/la-belle-aurore.woff2", "font/woff2"],
  ...["treaty_map", "rail_map", "paper_blue", "paper_white"].map((name) => ["assets/second_copy/" + name + ".jpg", "image/jpeg"]),
  ...["walk", "relief", "cessions"].map((name) => ["assets/second_copy/" + name + ".json", "application/json"]),
  ...["ceiling", "desk", "exit", "floor", "records", "safe"].map((name) => ["assets/second_copy/env/" + name + ".webp", "image/webp"]),
  ["assets/archive/wood_detail.webp", "image/webp"],
];
const types = { woff2: "font/woff2", webp: "image/webp", png: "image/png", jpg: "image/jpeg" };
// Relative module specifiers only. Bare names and URLs are left alone.
const specifiers =
  /(\bfrom\s*|\bimport\s*\(?\s*)(["'])(\.{1,2}\/[^"']+)\2/g;

const escapeEnd = (text) => text.replace(/<\/script/gi, "<\\/script");

function dataURL(blob, type) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(reader.result.replace(/^data:[^;,]*/, "data:" + type));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

// The Last Lesson with a teacher's questions inside, or the story alone.
export function packLesson({ base, lesson, progress = () => {} }) {
  return packRoom({
    base,
    page: "lesson.html",
    entry: "assets/js/lesson/main.js",
    css: ["assets/css/archive.css", "assets/css/lesson.css"],
    assets: lessonAssets,
    licenses,
    data: lesson,
    prefix: "last-lesson/",
    progress,
  });
}

// The Ghost Print Job with a teacher's questions inside, or the story alone.
export function packMedia({ base, lesson, progress = () => {} }) {
  return packRoom({
    base,
    page: "media.html",
    entry: "assets/js/media/main.js",
    css: ["assets/css/archive.css", "assets/css/lesson.css", "assets/css/media.css"],
    assets: mediaAssets,
    licenses,
    data: lesson,
    prefix: "media-center/",
    progress,
  });
}

// The Second Copy with a teacher's questions inside, or the story alone.
export function packSecondCopy({ base, lesson, progress = () => {} }) {
  return packRoom({
    base,
    page: "second_copy.html",
    entry: "assets/js/second_copy/main.js",
    css: ["assets/css/archive.css", "assets/css/lesson.css", "assets/css/media.css", "assets/css/second_copy.css"],
    assets: secondCopyAssets,
    licenses: [...licenses, "assets/second_copy/fonts/OFL-PetitFormalScript.txt", "assets/second_copy/fonts/OFL-PinyonScript.txt"],
    data: lesson,
    prefix: "second-copy/",
    progress,
  });
}

// Afterlight with a teacher's questions inside, or the story alone.
export function packAfterlight({ base, lesson, progress = () => {} }) {
  return packRoom({
    base,
    page: "science_lab.html",
    entry: "assets/js/afterlight/main.js",
    css: "assets/css/afterlight.css",
    assets: afterlightAssets,
    licenses,
    data: lesson,
    prefix: "afterlight/",
    progress,
  });
}

// base: the folder that holds the page, ending in "/".
// lesson: the {config, questions} payload, or null for the plain story game.
export function packArchive({ base, lesson, progress = () => {} }) {
  return packRoom({
    base,
    page: "archive.html",
    entry: "assets/js/archive.js",
    css: "assets/css/archive.css",
    assets: roomAssets,
    licenses,
    data: lesson,
    prefix: "night-shift/",
    progress,
  });
}

// A mission from the Room Maker, with the one room it plays in.
export function packMission({ base, mission, picture, progress = () => {} }) {
  const files = { "archive.html": roomAssets, "lesson.html": lessonAssets, "media.html": mediaAssets, "science_lab.html": afterlightAssets, "second_copy.html": secondCopyAssets }[mission.room]
    // The rooms' own recordings belong to their own stories.
    .filter(([, type]) => type !== "audio/mpeg");
  return packRoom({
    base,
    page: "play.html",
    entry: "assets/js/maker/play.js",
    css: "assets/css/play.css",
    assets: files.some(([path]) => path === picture) ? files : [...files, [picture, "image/webp"]],
    licenses: mission.room === "archive.html" ? licenses : undefined,
    data: mission,
    prefix: "maker/",
    progress,
  });
}

// page: the HTML file. entry: its module script. css: an optional linked
// style sheet, or a list of them, inlined with any fonts or images they
// refer to. assets:
// [path, type] pairs for the #room-assets map. data: optional
// window.CUSTOM_GAME_DATA. prefix: the import-map namespace for modules.
export async function packRoom({
  base,
  page,
  entry,
  css: sheet = null,
  assets: files = [],
  licenses = ["assets/vendor/three-LICENSE"],
  data = null,
  prefix = "room/",
  progress = () => {},
}) {
  const root = new URL(base, location.href);
  const path = (url) => url.href.slice(root.href.length);
  let done = 0;
  const total = files.length + 20;
  const step = (label) => progress(Math.min(1, ++done / total), label);
  async function get(file, as = "text") {
    const res = await fetch(new URL(file, root));
    if (!res.ok) throw new Error("Could not fetch " + file + " (" + res.status + ")");
    return res[as]();
  }

  // Walk the module graph from the entry and rename every module to a bare
  // name that the import map resolves.
  const modules = new Map();
  const queue = [new URL(entry, root)];
  while (queue.length) {
    const url = queue.shift();
    const name = prefix + path(url);
    if (modules.has(name)) continue;
    modules.set(name, "");
    const code = (await get(path(url))).replace(
      specifiers,
      (_, lead, quote, spec) => {
        const target = new URL(spec, url);
        queue.push(target);
        return lead + quote + prefix + path(target) + quote;
      },
    );
    modules.set(name, code);
    step("Packing " + path(url));
  }
  const imports = {};
  for (const [name, code] of modules)
    imports[name] = await dataURL(
      new Blob([code], { type: "text/javascript" }),
      "text/javascript",
    );

  // Fonts and images each style sheet refers to go straight into it.
  const sheets = sheet ? [].concat(sheet) : [];
  let css = "";
  for (const one of sheets) {
    let text = await get(one);
    if (page === "lesson.html" && one === "assets/css/archive.css") {
      text = text.replace(/--cover:\s*url\("\.\.\/archive\/desk\.webp"\);/, "");
    }
    // The media stylesheet follows both of these sheets. Its --cover
    // wins the cascade. Don't embed two other rooms' unused title images.
    if (page === "media.html" && one !== "assets/css/media.css") {
      text = text.replace(/--cover:\s*url\("[^"]+"\);/, "");
    }
    // The museum's own sheet comes last of four.
    if (page === "second_copy.html" && one !== "assets/css/second_copy.css") {
      text = text.replace(/--cover:\s*url\("[^"]+"\);/, "");
    }
    const inline = [...new Set(text.match(/\.\.\/[\w./-]+\.(?:woff2|webp|png|jpg)/g) ?? [])];
    for (const ref of inline) {
      const file = new URL(ref, new URL(one, root));
      const url = await dataURL(await get(path(file), "blob"), types[ref.split(".").pop()]);
      text = text.split(ref).join(url);
      step("Packing " + ref);
    }
    // Keep the single-file lesson under the classroom attachment limit.
    // Retain line breaks and licence comments, drop CSS indentation only.
    css += text.replace(/^[ \t]+/gm, "") + "\n";
  }

  const assets = {};
  for (const [file, type] of files) {
    assets[file] = await dataURL(await get(file, "blob"), type);
    step("Packing " + file);
  }
  const notices = (
    await Promise.all(licenses.map(async (file) => file + "\n" + (await get(file))))
  ).join("\n\n");

  let html = await get(page);
  const quote = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  // A cache version on a room entry point is only for web loads.
  const version = "(?:\\?v=[a-zA-Z0-9._-]+)?";
  const links = sheets.map(
    (one) => new RegExp(`<link\\s+rel="stylesheet"\\s+href="${quote(one)}${version}"\\s*\\/?>`),
  );
  const script = new RegExp(`<script\\s+type="module"\\s+src="${quote(entry)}${version}"><\\/script>`);
  if (links.some((link) => !link.test(html)) || !script.test(html))
    throw new Error(page + " has changed. The packer needs updating.");
  // All the sheets go where the first one was linked, in the same order.
  links.forEach((link, i) => (html = html.replace(link, () => (i ? "" : "\u0000css\u0000"))));
  const [head, rest] = html.split(script);
  const [before, after] = sheets.length ? head.split("\u0000css\u0000") : [head, ""];
  // Large strings are kept as separate Blob parts.
  const parts = [
    before,
    "<style>",
    css,
    "</style>",
    after,
    '<script type="text/plain" id="licenses">',
    escapeEnd(notices),
    "</script>\n",
    '<script type="application/json" id="room-assets">',
    JSON.stringify(assets),
    "</script>\n",
    data
      ? "<script>window.CUSTOM_GAME_DATA = " +
        escapeEnd(JSON.stringify(data)).replace(
          /[\u2028\u2029]/g,
          (c) => "\\u" + c.charCodeAt(0).toString(16),
        ) +
        ";</script>\n"
      : "",
    '<script type="importmap">',
    escapeEnd(JSON.stringify({ imports })),
    "</script>\n",
    '<script type="module">import "' + prefix + entry + '";</script>',
    rest,
  ];
  progress(1, "Done");
  return new Blob(parts, { type: "text/html" });
}
