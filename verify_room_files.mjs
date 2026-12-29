// A room built with export.py --draft has coarse, quick light and must never
// ship. Each room file says in its header whether it is one.
import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const files = globSync("assets/*/{office,station,room}.bin").sort();
assert.equal(files.length, 6, "a room file is missing or has a new name: " + files);
for (const file of files) {
  const raw = gunzipSync(readFileSync(file));
  const head = JSON.parse(raw.subarray(4, 4 + raw.readUInt32LE(0)).toString());
  assert.ok(head.meshes.length, file + " has no meshes");
  assert.ok(!head.draft, file + " is a draft build: export it again without --draft");
}
console.log(files.length + " room files, none a draft");
