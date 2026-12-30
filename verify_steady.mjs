// Room downloads on a bad connection: node --test verify_steady.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { steady, DownloadError, loadMessage } from "./assets/js/kit/steady.js";

const file = Buffer.from(Array.from({ length: 300000 }, (_, i) => (i * 7 + (i >> 8)) & 255));
// A server that hangs up after `drop` bytes on each of the first `times` tries.
async function host({ drop = 0, times = 0, ranges = true, status = 200 }, run) {
  const asked = [];
  const server = createServer((req, res) => {
    asked.push(req.headers.range || "all");
    if (status !== 200) return res.writeHead(status).end();
    const from = ranges ? Number(/bytes=(\d+)/.exec(req.headers.range || "")?.[1] || 0) : 0;
    const body = file.subarray(from);
    res.writeHead(from ? 206 : 200, { "content-length": body.length, etag: '"one"' });
    if (asked.length <= times) res.write(body.subarray(0, drop), () => setTimeout(() => res.destroy(), 20));
    else res.end(body);
  });
  await new Promise((r) => server.listen(0, r));
  try {
    await run("http://127.0.0.1:" + server.address().port + "/room.bin", asked);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}
const read = async (url, progress) => Buffer.from(await new Response(await steady(url, progress)).arrayBuffer());

test("a clean download arrives whole, with its progress", () =>
  host({}, async (url) => {
    let last;
    assert.ok((await read(url, (n, total) => (last = [n, total]))).equals(file));
    assert.deepEqual(last, [file.length, file.length]);
  }));
test("a dropped connection carries on from where it stopped", () =>
  host({ drop: 90000, times: 2 }, async (url, asked) => {
    assert.ok((await read(url)).equals(file));
    assert.equal(asked.length, 3);
    assert.match(asked[1], /^bytes=\d+-$/);
  }));
test("a host without ranges starts again, and the file is still right", () =>
  host({ drop: 50000, times: 1, ranges: false }, async (url) => assert.ok((await read(url)).equals(file))));
test("a missing file fails at once, with words for the player", () =>
  host({ status: 404 }, async (url, asked) => {
    const error = await read(url).catch((e) => e);
    assert.ok(error instanceof DownloadError);
    assert.equal(asked.length, 1);
    assert.match(loadMessage(error, "other"), /internet connection/);
    assert.equal(loadMessage(new Error("x"), "other"), "other");
  }));
