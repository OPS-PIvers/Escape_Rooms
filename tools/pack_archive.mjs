// Make a self-contained copy for players who don't run a web server.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(process.argv[2] ?? "Night-Shift.html");
const read = (path) => readFileSync(resolve(root, path));
const files = (dir, suffix) =>
  readdirSync(resolve(root, dir))
    .filter((file) => file.endsWith(suffix))
    .sort();
const dataURL = (path, type) =>
  `data:${type};base64,${read(path).toString("base64")}`;
const css = read("assets/css/archive.css")
  .toString()
  .replace(/\.\.\/archive\/(?:fonts\/[\w-]+\.woff2|desk\.webp)/g, (name) =>
    dataURL(
      name.replace("..", "assets"),
      name.endsWith(".woff2") ? "font/woff2" : "image/webp",
    ),
  );
const script = execFileSync(
  "esbuild",
  [
    "assets/js/archive.js",
    "--bundle",
    "--minify",
    "--format=iife",
    "--target=es2020",
    "--legal-comments=none",
  ],
  { cwd: root, encoding: "utf8", maxBuffer: 4 * 1024 * 1024 },
);

const maps = {
  "assets/archive/office.bin": dataURL(
    "assets/archive/office.bin",
    "application/octet-stream",
  ),
};
for (const dir of ["assets/archive", "assets/archive/env"]) {
  for (const name of files(dir, ".webp")) {
    const path = dir + "/" + name;
    if (path !== "assets/archive/desk.webp")
      maps[path] = dataURL(path, "image/webp");
  }
}
for (const name of files("assets/archive/voice", ".mp3"))
  maps["assets/archive/voice/" + name] = dataURL(
    "assets/archive/voice/" + name,
    "audio/mpeg",
  );
const licenses = [
  "assets/vendor/three-LICENSE",
  ...files("assets/archive/fonts", "-LICENSE.txt").map(
    (name) => "assets/archive/fonts/" + name,
  ),
]
  .map((file) => file + "\n" + read(file))
  .join("\n\n");
const escapeEnd = (text) => text.replace(/<\/script/gi, "<\\/script");
const html = read("archive.html")
  .toString()
  .replace(
    /<link\s+rel="stylesheet"\s+href="assets\/css\/archive.css"\s*\/?>/,
    () => `<style>${css}</style>`,
  )
  .replace(
    /<script\s+type="module"\s+src="assets\/js\/archive.js"><\/script>/,
    () => `
    <script type="text/plain" id="licenses">${escapeEnd(licenses)}</script>
    <script type="application/json" id="room-assets">${JSON.stringify(maps)}</script>
    <script>${escapeEnd(script)}</script>
  `,
  );
if (
  !html.includes('id="room-assets"') ||
  html.includes('href="assets/') ||
  css.includes("../archive/")
)
  throw new Error("Failed to inline archive.html");
writeFileSync(output, html);
console.log(
  `Wrote ${output} (${(Buffer.byteLength(html) / 1048576).toFixed(2)} MiB)`,
);
