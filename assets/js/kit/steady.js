// Downloads that survive school wifi. A room is 7 to 30 MB, and a whole class
// fetches it at once. When a connection drops or stalls, steady() waits a
// moment and carries on from the byte it had reached, and pictures are asked
// for again. Only after several tries in a row does a room give up.
import * as T from "../../vendor/three.module.min.js";

const WAITS = [1000, 2000, 4000, 8000, 12000, 15000];
const STALL = 20000;
const packedFile = (url) => /^(data|blob):/.test(url);

export class DownloadError extends Error {
  constructor(url) {
    super("Could not download " + url.slice(0, 120));
    this.name = "DownloadError";
  }
}
// What to tell a player when a room can't open.
export const loadMessage = (error, otherwise) =>
  error instanceof DownloadError ? "The download stopped. Check the internet connection, then try again." : otherwise;

// One line at the foot of the page while anything is waiting to reconnect.
let waiting = 0;
let line = null;
function waitNote(change) {
  waiting += change;
  if (!globalThis.document?.body) return;
  if (waiting > 0 && !line) {
    line = document.createElement("p");
    line.id = "reconnecting";
    line.setAttribute("role", "status");
    line.style.cssText = "position:fixed;z-index:99;left:50%;bottom:18px;transform:translateX(-50%);margin:0;padding:10px 18px;border-radius:8px;background:#1d2125;color:#fff;font:600 16px/1.3 system-ui,sans-serif;box-shadow:0 4px 18px #0008";
    line.textContent = "Connection lost. Reconnecting…";
    document.body.append(line);
  } else if (waiting <= 0 && line) {
    line.remove();
    line = null;
  }
}
// Waits, or carries on at once when the computer says it is back online.
async function pause(ms) {
  waitNote(1);
  await new Promise((done) => {
    const end = () => {
      clearTimeout(timer);
      globalThis.removeEventListener?.("online", end);
      done();
    };
    const timer = setTimeout(end, ms);
    globalThis.addEventListener?.("online", end);
  });
  waitNote(-1);
}

// The file as a stream. onProgress(loaded, total) as it arrives.
export async function steady(url, onProgress) {
  let loaded = 0,
    total = 0,
    tag = "",
    failed = 0,
    reader = null,
    control = null,
    skip = 0,
    coded = false;
  async function open() {
    control = new AbortController();
    const timer = setTimeout(() => control.abort(), STALL);
    try {
      const headers = loaded && !coded ? { Range: "bytes=" + loaded + "-", ...(tag ? { "If-Range": tag } : {}) } : {};
      const res = await fetch(url, packedFile(url) ? {} : { headers, signal: control.signal });
      if (!res.ok) throw Object.assign(new DownloadError(url), { gone: res.status === 404 || res.status === 403 });
      // A host that ignores the range sends the file from the start again.
      skip = res.status === 206 ? 0 : loaded;
      if (!loaded) {
        total = Number(res.headers.get("content-length")) || 0;
        tag = res.headers.get("etag")?.replace(/^W\/.*/, "") || "";
        coded = !!res.headers.get("content-encoding");
        onProgress?.(0, total);
      } else if (tag && res.headers.get("etag") && res.headers.get("etag") !== tag) {
        // The site was updated halfway through: the two halves don't match.
        throw Object.assign(new DownloadError(url), { gone: true });
      }
      // "bytes 500-999/1000": the piece asked for, of a file of the same size.
      const range = res.status === 206 && /^bytes (\d+)-\d+\/(\d+|\*)$/.exec(res.headers.get("content-range") || "");
      if (range && (Number(range[1]) !== loaded || (total && range[2] !== "*" && Number(range[2]) !== total))) throw Object.assign(new DownloadError(url), { gone: true });
      reader = res.body.getReader();
    } finally {
      clearTimeout(timer);
    }
  }
  // A computer that knows it is offline waits as long as it takes.
  const retryPause = () => (globalThis.navigator?.onLine === false ? pause(WAITS.at(-1)) : pause(WAITS[failed++]));
  // Reads the next piece, reopening the file as often as it takes.
  async function next() {
    for (;;) {
      try {
        if (!reader) await open();
        let timer;
        const stalled = new Promise((_, no) => (timer = setTimeout(() => no(new DownloadError(url)), STALL)));
        const { done, value } = await Promise.race([reader.read(), stalled]).finally(() => clearTimeout(timer));
        if (done) {
          if (total && !coded && loaded < total) throw new DownloadError(url);
          return null;
        }
        const piece = skip ? value.subarray(Math.min(skip, value.byteLength)) : value;
        skip -= value.byteLength - piece.byteLength;
        if (!piece.byteLength) continue;
        failed = 0;
        loaded += piece.byteLength;
        // A host that compresses the transfer can overshoot the total.
        onProgress?.(total ? Math.min(loaded, total) : loaded, total);
        return piece;
      } catch (error) {
        control?.abort();
        reader = null;
        if (error.gone || packedFile(url) || (failed >= WAITS.length && globalThis.navigator?.onLine !== false)) throw error instanceof DownloadError ? error : new DownloadError(url);
        await retryPause();
      }
    }
  }
  const first = await next();
  return new ReadableStream({
    start(out) {
      if (first) out.enqueue(first);
      else out.close();
    },
    async pull(out) {
      try {
        const piece = await next();
        if (piece) out.enqueue(piece);
        else out.close();
      } catch (error) {
        out.error(error);
      }
    },
    cancel() {
      control?.abort();
    },
  });
}

// Every texture in every room goes through this loader.
const load = T.ImageLoader.prototype.load;
T.ImageLoader.prototype.load = function (url, onLoad, onProgress, onError) {
  let failed = 0;
  const again = () =>
    load.call(this, url, onLoad, onProgress, async () => {
      // A picture that isn't there won't come back by waiting.
      const gone = () => fetch(url, { method: "HEAD" }).then((r) => r.status === 404 || r.status === 403, () => false);
      if (packedFile(url) || failed >= WAITS.length || (await gone())) return onError?.(new DownloadError(url));
      await pause(WAITS[failed++]);
      again();
    });
  return again();
};
