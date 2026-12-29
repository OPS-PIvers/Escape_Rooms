// The one command for checking a change:
//
//   node tools/verify.mjs                 the checks your changes affect
//   node tools/verify.mjs media lesson    every check of those rooms
//   node tools/verify.mjs media_cart      just that check
//   node tools/verify.mjs --all           everything
//
//   --list      say what would run, and stop
//   --fresh     run again even what already passed on these same files
//   --draw      paint every frame (slower; a busy machine may run out of time)
//   --jobs 4    how many run at once (default: what the machine can hold)
//   --shard 2/6 only that share of the list (GitHub splits it over machines)
//   --since x   what counts as changed: since commit x (default origin/main)
//
// It starts its own server, on a free port. A check that passed is not run
// again until a file it depends on changes: its own script, the page and
// scripts of its room, and the assets folders those name.
import { spawn, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { availableParallelism, freemem, tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { browser, quick } from "./checks.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
process.chdir(root);
const args = process.argv.slice(2);
const flag = (k) => args.includes(k) && !!args.splice(args.indexOf(k), 1);
const value = (k, d) => (args.includes(k) ? args.splice(args.indexOf(k), 2)[1] : d);
const all = flag("--all"), list = flag("--list"), fresh = flag("--fresh"), draw = flag("--draw");
const since = value("--since", "origin/main");
const shard = value("--shard", "1/1").split("/").map(Number);
const jobs = Number(value("--jobs", Math.max(1, Math.min(availableParallelism(), Math.floor(freemem() / 2.5e9)))));
const unknown = args.filter((a) => a.startsWith("--"));
if (unknown.length || !(jobs >= 1) || !(shard[0] >= 1 && shard[0] <= shard[1])) {
  console.error("Can't read these options: " + (unknown.join(" ") || "--jobs or --shard"));
  process.exit(2);
}

// ---- What each check depends on ------------------------------------------------------

const pages = { archive: "archive.html", lesson: "lesson.html", afterlight: "science_lab.html", media: "media.html", second_copy: "second_copy.html", starter: "starter.html" };
const text = new Map();
const read = (f) => text.get(f) ?? text.set(f, readFileSync(f, "utf8")).get(f);
const under = (dir) => readdirSync(dir, { recursive: true }).map((f) => path.posix.join(dir, f)).filter((f) => statSync(f).isFile());

/** A page or script and everything it reaches: the scripts and styles it names
 * between quotes, and the assets folders. */
function reach(start) {
  const seen = new Set();
  const queue = [...start];
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file) || !existsSync(file)) continue;
    if (statSync(file).isDirectory()) {
      queue.push(...under(file));
      continue;
    }
    seen.add(file);
    if (!/\.(html|m?js|cjs|css)$/.test(file) || file.includes("/vendor/")) continue;
    const words = read(file);
    for (const [, to] of words.matchAll(/["'`(]\s*(\.{0,2}\/?[\w./-]+\.(?:m?js|cjs|css))\b/g))
      for (const from of [path.posix.dirname(file), "."]) queue.push(path.posix.join(from, to));
    // A check opens pages and other scripts by name, quoted or not.
    if (/^(tools\/)?verify/.test(file)) for (const [name] of words.matchAll(/[\w/-]+\.(?:html|c?js|mjs)\b/g)) queue.push(name.replace(/^\//, ""));
    // "assets/media/tape/" + name: the whole folder may be read.
    for (const [, dir] of words.matchAll(/(assets\/(?!js|css|vendor)[\w-]+)\//g)) queue.push(dir);
  }
  return seen;
}

const roomFiles = Object.fromEntries(Object.entries(pages).map(([room, page]) => [room, reach([page])]));
const always = ["server.js", "tools/verify.mjs", "tools/checks.mjs", "tools/nodraw.cjs"];
for (const c of [...quick, ...browser]) {
  c.files = new Set([...reach([c.run[0], ...(c.also ?? [])]), ...(c.browser ? always : [])]);
  for (const r of c.rooms) for (const f of roomFiles[r]) c.files.add(f);
}

// ---- Which to run --------------------------------------------------------------------

const every = [...quick, ...browser];
let chosen = every;
if (args.length) {
  const known = new Set([...Object.keys(pages), ...every.map((c) => c.name)]);
  const wrong = args.filter((a) => !known.has(a));
  if (wrong.length) {
    console.error("No room or check called " + wrong.join(", ") + ". Rooms: " + Object.keys(pages).join(", ") + ". --all --list names every check.");
    process.exit(2);
  }
  chosen = every.filter((c) => args.includes(c.name) || c.rooms.some((r) => args.includes(r)));
} else if (!all) {
  const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).split("\0").filter(Boolean);
  const from = execFileSync("git", ["merge-base", since, "HEAD"], { encoding: "utf8" }).trim();
  const changed = [...git("diff", "-z", "--name-only", "--no-renames", from), ...git("ls-files", "-z", "--others", "--exclude-standard")];
  // A deleted file is in nobody's list any more, so it could break anything.
  const gone = changed.filter((f) => !existsSync(f) && !/^(art|plans)\//.test(f) && !f.endsWith(".md"));
  chosen = gone.length ? every : every.filter((c) => changed.some((f) => c.files.has(f)));
  const loose = changed.filter((f) => existsSync(f) && !every.some((c) => c.files.has(f)));
  console.log(changed.length + " changed files, " + chosen.length + " of " + every.length + " checks affected" + (gone.length ? " (files were deleted, so all of them)" : ""));
  if (loose.length) console.log("No check here reads: " + loose.slice(0, 12).join(", ") + (loose.length > 12 ? " and " + (loose.length - 12) + " more" : ""));
  if (changed.some((f) => /^art\/.*\.py$/.test(f))) console.log("Room source changed: see art/kit/fingerprint.py and art/kit/layout_check.py too.");
}
chosen = [...chosen].sort((a, b) => b.seconds - a.seconds).filter((_, i) => i % shard[1] === shard[0] - 1);

// ---- What already passed -------------------------------------------------------------

const store = path.join(tmpdir(), "escape-rooms-verify");
mkdirSync(store, { recursive: true });
const memo = path.join(store, "passed.json");
let passed = {};
try {
  passed = JSON.parse(readFileSync(memo, "utf8"));
} catch {}
const sums = new Map();
const sum = (f) => sums.get(f) ?? sums.set(f, createHash("sha1").update(readFileSync(f)).digest("hex")).get(f);
const mark = (c) => {
  const h = createHash("sha1").update(process.version + (draw || c.draws ? "drawn" : "") + JSON.stringify([c.run, c.env]));
  for (const f of [...c.files].sort()) h.update(f + sum(f));
  return h.digest("hex");
};
for (const c of chosen) c.mark = mark(c);
const done = fresh ? [] : chosen.filter((c) => passed[c.name] === c.mark);
const todo = chosen.filter((c) => !done.includes(c));
if (done.length) console.log("Passed already on these same files: " + done.map((c) => c.name).join(", "));
if (list || !todo.length) {
  console.log(todo.length ? "Would run: " + todo.map((c) => c.name).join(", ") : "Nothing left to run.");
  process.exit(0);
}

// ---- Run them ------------------------------------------------------------------------

const port = await new Promise((ok) => {
  const s = createServer().listen(0, "127.0.0.1", () => {
    const { port } = s.address();
    s.close(() => ok(port));
  });
});
const base = "http://127.0.0.1:" + port + "/";
let server;
if (todo.some((c) => c.browser)) {
  server = spawn(process.execPath, ["server.js"], { env: { ...process.env, PORT: port }, stdio: "ignore" });
  process.on("exit", () => server.kill());
  for (let i = 0; ; i++) {
    if (await fetch(base + "server.js").then((r) => r.ok, () => false)) break;
    if (i > 100) throw new Error("The server didn't start");
    await new Promise((ok) => setTimeout(ok, 100));
  }
}
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => process.exit(130));

const fill = (s) => s.replace("BASE", base).replace("TMP", store);
const env = (c) => {
  const e = { ...process.env, ...Object.fromEntries(Object.entries(c.env ?? {}).map(([k, v]) => [k, fill(v)])) };
  // Playwright is installed for the whole machine, not in the repository.
  e.NODE_PATH ??= path.join(path.dirname(process.execPath), "../lib/node_modules");
  if (c.browser && !c.draws && !draw) e.NODE_OPTIONS = ((e.NODE_OPTIONS ?? "") + " --require " + JSON.stringify(path.join(root, "tools/nodraw.cjs"))).trim();
  return e;
};
const LIMIT = 10 * 60000;
const run = (c) =>
  new Promise((ok) => {
    const from = Date.now();
    let out = "";
    const child = spawn(process.execPath, c.run.map(fill), { env: env(c), detached: true });
    const stop = () => {
      try {
        process.kill(-child.pid, "SIGKILL");
      } catch {}
    };
    process.on("exit", stop);
    const late = setTimeout(() => ((out += "\nStopped after 10 minutes"), stop()), LIMIT);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", (code) => {
      clearTimeout(late);
      process.off("exit", stop);
      ok({ c, ok: code === 0, out, seconds: Math.round((Date.now() - from) / 1000) });
    });
  });
process.setMaxListeners(50);

const began = Date.now();
const queue = [...todo];
const failed = [];
console.log("Running " + todo.length + ", " + Math.min(jobs, todo.length) + " at a time");
await Promise.all(
  Array.from({ length: Math.min(jobs, todo.length) }, async () => {
    while (queue.length) {
      const r = await run(queue.shift());
      console.log((r.ok ? "ok    " : "FAIL  ") + r.c.name + "  " + r.seconds + " s");
      if (r.ok) {
        // Another run may have added to the list since.
        try {
          passed = JSON.parse(readFileSync(memo, "utf8"));
        } catch {}
        passed[r.c.name] = r.c.mark;
        writeFileSync(memo, JSON.stringify(passed));
      } else failed.push(r);
    }
  }),
);
for (const r of failed) console.log("\n--- " + r.c.name + " ---\n" + r.out.slice(-4000));
console.log("\n" + (todo.length - failed.length) + " of " + todo.length + " passed in " + Math.round((Date.now() - began) / 1000) + " s");
if (failed.length) console.log("Run just these again: node tools/verify.mjs " + failed.map((r) => r.c.name).join(" "));
process.exit(failed.length ? 1 : 0);
