// Which pictures of a room did this branch change?
//
//   node tools/shots_diff.mjs <room> [outdir] [--since origin/main] [--only a,b] [--scale 2]
//
// Takes the poses in tools/shots.json twice, with the room as it was where
// this branch left --since and as it is now, and compares them
// (tools/compare_shots.py). Look at the changed ones; the final review still
// looks at every pose. The "before" pictures are kept for the next run.
import { spawn, spawnSync, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const args = process.argv.slice(2);
const value = (k, d) => (args.includes(k) ? args.splice(args.indexOf(k), 2)[1] : d);
const since = value("--since", "origin/main");
const extra = ["--only", "--scale", "--state"].flatMap((k) => (args.includes(k) ? [k, value(k)] : []));
const room = args[0];
const out = path.resolve(args[1] ?? path.join("/tmp/shots", room + "-diff"));
const shots = path.join(root, "tools/room_shots.cjs");
if (!room || args.some((a) => a.startsWith("--")) || !JSON.parse(readFileSync(path.join(root, "tools/shots.json")))[room]) {
  console.error("Usage: node tools/shots_diff.mjs <room in tools/shots.json> [outdir] [--since x] [--only a,b] [--scale 2]");
  process.exit(2);
}
const git = (...a) => execFileSync("git", ["-C", root, ...a], { encoding: "utf8" }).trim();
const commit = git("merge-base", since, "HEAD");
const env = { ...process.env, NODE_PATH: process.env.NODE_PATH ?? path.join(path.dirname(process.execPath), "../lib/node_modules") };

async function take(tree, dir) {
  const port = await new Promise((ok) => {
    const s = createServer().listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => ok(port));
    });
  });
  // This branch's server and camera script, on that tree's files.
  const server = spawn(process.execPath, [path.join(root, "server.js")], { cwd: tree, env: { ...env, PORT: port }, stdio: "ignore" });
  try {
    for (let i = 0; !(await fetch("http://127.0.0.1:" + port + "/index.html").then((r) => r.ok, () => false)); i++) {
      if (i > 100) throw new Error("The server didn't start");
      await new Promise((ok) => setTimeout(ok, 100));
    }
    const run = spawnSync(process.execPath, [shots, room, dir, "--base", "http://127.0.0.1:" + port + "/", ...extra], { env, stdio: ["ignore", "ignore", "inherit"] });
    if (run.status) throw new Error("tools/room_shots.cjs failed on " + tree);
  } finally {
    server.kill();
  }
}

const key = createHash("sha1").update(commit + readFileSync(shots) + readFileSync(path.join(root, "tools/shots.json")) + JSON.stringify([room, extra])).digest("hex").slice(0, 16);
const kept = path.join(tmpdir(), "escape-rooms-shots", key);
if (!existsSync(kept)) {
  console.log("Pictures of " + room + " at " + commit.slice(0, 7));
  const tmp = mkdtempSync(path.join(tmpdir(), "escape-before-"));
  git("worktree", "add", "--detach", path.join(tmp, "tree"), commit);
  try {
    await take(path.join(tmp, "tree"), path.join(tmp, "shots"));
    mkdirSync(path.dirname(kept), { recursive: true });
    renameSync(path.join(tmp, "shots"), kept);
  } finally {
    git("worktree", "remove", "--force", path.join(tmp, "tree"));
    rmSync(tmp, { recursive: true, force: true });
  }
}
console.log("Pictures of " + room + " now");
for (const dir of ["before", "after"]) {
  mkdirSync(path.join(out, dir), { recursive: true });
  for (const f of readdirSync(path.join(out, dir))) if (f.startsWith(room + "-") && f.endsWith(".png")) rmSync(path.join(out, dir, f));
}
cpSync(kept, path.join(out, "before"), { recursive: true });
await take(root, path.join(out, "after"));
const python = path.join(process.env.ESCAPE_TOOLS ?? "/opt/escape-tools", "bin/python");
process.exit(spawnSync(python, [path.join(root, "tools/compare_shots.py"), path.join(out, "before"), path.join(out, "after"), path.join(out, "changed")], { stdio: "inherit" }).status ?? 1);
