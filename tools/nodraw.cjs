// Preloaded by tools/verify.mjs (NODE_OPTIONS=--require). In every page the
// check opens, WebGL's draw calls do nothing. The page still loads the room,
// compiles its shaders and uploads everything, so those errors still show,
// but the processor doesn't paint frames that nobody looks at. A check that
// reads the picture has to run without this (`draws` in tools/checks.mjs).
const Module = require("node:module");

const quiet = () => {
  for (const C of [WebGLRenderingContext, WebGL2RenderingContext])
    for (const k of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced", "drawRangeElements"])
      if (C.prototype[k]) C.prototype[k] = function () {};
};

const load = Module._load;
let patched = false;
Module._load = function (name, ...rest) {
  const found = load.call(this, name, ...rest);
  if (name === "playwright" && !patched) {
    patched = true;
    const launch = found.chromium.launch.bind(found.chromium);
    found.chromium.launch = async (options) => {
      const browser = await launch(options);
      for (const make of ["newPage", "newContext"]) {
        const real = browser[make].bind(browser);
        browser[make] = async (o) => {
          const made = await real(o);
          await made.addInitScript(quiet);
          return made;
        };
      }
      return browser;
    };
  }
  return found;
};
