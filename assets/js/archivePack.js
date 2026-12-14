// Build a single offline Night Shift file in the browser, with a teacher's
// questions inside. The builder page calls this. No build step is needed:
// each game module becomes a data: URL and an import map links them, so the
// file opens straight from a USB stick or an email attachment.
//
// The room's binary and textures go into the same #room-assets map that
// tools/pack_archive.mjs writes, so archiveModel.js finds them the same way.

export const roomAssets = [
  ["assets/archive/office.bin", "application/octet-stream"],
  ["assets/archive/dawn.webp", "image/webp"],
  ["assets/archive/materials.webp", "image/webp"],
  ["assets/archive/thames.webp", "image/webp"],
  ["assets/archive/wood_detail.webp", "image/webp"],
  ...["ceiling", "desk", "exit", "floor", "records", "safe"].map((name) => [
    "assets/archive/env/" + name + ".webp",
    "image/webp",
  ]),
];
const licenses = [
  "assets/vendor/three-LICENSE",
  "assets/archive/fonts/goudy-bookletter-1911-LICENSE.txt",
  "assets/archive/fonts/la-belle-aurore-LICENSE.txt",
  "assets/archive/fonts/special-elite-LICENSE.txt",
];
const entry = "assets/js/archive.js";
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

// base: the folder that holds archive.html, ending in "/".
// lesson: the {config, questions} payload, or null for the plain story game.
export async function packArchive({ base, lesson, progress = () => {} }) {
  const root = new URL(base, location.href);
  const path = (url) => url.href.slice(root.href.length);
  let done = 0;
  const total = roomAssets.length + 20;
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
    const name = "night-shift/" + path(url);
    if (modules.has(name)) continue;
    modules.set(name, "");
    const code = (await get(path(url))).replace(
      specifiers,
      (_, lead, quote, spec) => {
        const target = new URL(spec, url);
        queue.push(target);
        return lead + quote + "night-shift/" + path(target) + quote;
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

  // Fonts and the desk cover go straight into the style sheet.
  let css = await get("assets/css/archive.css");
  const inline = [
    ...new Set(css.match(/\.\.\/archive\/(?:fonts\/[\w-]+\.woff2|desk\.webp)/g)),
  ];
  for (const ref of inline) {
    const type = ref.endsWith(".woff2") ? "font/woff2" : "image/webp";
    const url = await dataURL(await get(ref.replace("..", "assets"), "blob"), type);
    css = css.split(ref).join(url);
    step("Packing " + ref);
  }

  const assets = {};
  for (const [file, type] of roomAssets) {
    assets[file] = await dataURL(await get(file, "blob"), type);
    step("Packing " + file);
  }
  const notices = (
    await Promise.all(licenses.map(async (file) => file + "\n" + (await get(file))))
  ).join("\n\n");

  const html = await get("archive.html");
  const link = /<link\s+rel="stylesheet"\s+href="assets\/css\/archive.css"\s*\/?>/;
  const script = /<script\s+type="module"\s+src="assets\/js\/archive.js"><\/script>/;
  if (!link.test(html) || !script.test(html))
    throw new Error("archive.html has changed. The packer needs updating.");
  const [head, rest] = html.replace(link, () => "\u0000css\u0000").split(script);
  const [before, after] = head.split("\u0000css\u0000");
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
    lesson
      ? "<script>window.CUSTOM_GAME_DATA = " +
        escapeEnd(JSON.stringify(lesson)).replace(
          /[\u2028\u2029]/g,
          (c) => "\\u" + c.charCodeAt(0).toString(16),
        ) +
        ";</script>\n"
      : "",
    '<script type="importmap">',
    escapeEnd(JSON.stringify({ imports })),
    "</script>\n",
    '<script type="module">import "night-shift/' + entry + '";</script>',
    rest,
  ];
  progress(1, "Done");
  return new Blob(parts, { type: "text/html" });
}
