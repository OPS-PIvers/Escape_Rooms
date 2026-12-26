// The checks that need no browser, no server and no install, all at once:
//   node tools/check.mjs
// Exits 1 if any fails. GitHub runs this on every pull request.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const checks = [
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
];

const run = (file) =>
  new Promise((done) => {
    const from = Date.now();
    let out = "";
    const child = spawn(process.execPath, [file], { cwd: root });
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", (code) => done({ file, code, out, seconds: ((Date.now() - from) / 1000).toFixed(1) }));
  });

const results = await Promise.all(checks.map(run));
for (const r of results) console.log((r.code === 0 ? "ok    " : "FAIL  ") + r.file + "  " + r.seconds + " s");
const failed = results.filter((r) => r.code !== 0);
for (const r of failed) console.log("\n--- " + r.file + " ---\n" + r.out.slice(-4000));
process.exit(failed.length ? 1 : 0);
