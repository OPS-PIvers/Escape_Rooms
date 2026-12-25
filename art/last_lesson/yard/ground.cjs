// Fetch the parts of the yard that the game makes for itself (the snow, the
// sleigh, the sky and the sun), so the baker can light the school with them.
//   node server.js &  then  node art/last_lesson/yard/ground.cjs /tmp/yard.json
const { chromium } = require("playwright");
const { writeFileSync } = require("fs");

(async () => {
  const [out = "/tmp/yard.json", at = "http://127.0.0.1:8081"] = process.argv.slice(2);
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const page = await browser.newPage();
  // An empty page beside lesson.html, so the game's own paths work.
  await page.route("**/empty.html", (route) => route.fulfill({ contentType: "text/html", body: "" }));
  await page.goto(at + "/empty.html");
  const yard = await page.evaluate(async () => {
    const T = await import("/assets/vendor/three.module.min.js");
    const { winter } = await import("/assets/js/lesson/winter.js");
    const { sleigh } = await import("/assets/js/lesson/sleigh.js");
    const { timber } = await import("/assets/js/lesson/schoolhouse.js");
    const scene = new T.Scene();
    await winter(scene, false);
    await sleigh(scene, await timber());
    scene.updateMatrixWorld();
    const base64 = (array) => {
      const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
      let text = "";
      for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return btoa(text);
    };
    const meshes = [], trees = [];
    let sun;
    scene.traverse((o) => {
      if (o.isDirectionalLight) sun = { from: o.position.clone().normalize().toArray(), light: o.color.clone().multiplyScalar(o.intensity).toArray() };
      if (o.userData.tree) trees.push(o.userData.tree);
      if (!o.isMesh || o.material.visible === false || !(o.userData.ground || o.receiveShadow)) return;
      const { position, normal } = o.geometry.attributes;
      const p = new Float32Array(3 * position.count), n = new Float32Array(3 * position.count);
      const v = new T.Vector3(), turn = new T.Matrix3().getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld).toArray(p, 3 * i);
        v.fromBufferAttribute(normal, i).applyMatrix3(turn).normalize().toArray(n, 3 * i);
      }
      const index = o.geometry.index ? new Uint32Array(o.geometry.index.array) : Uint32Array.from({ length: position.count }, (_, i) => i);
      meshes.push({ name: o.userData.ground || "sleigh", at: base64(p), faces: base64(n), index: base64(index), colour: o.material.color.toArray() });
    });
    return { sun, trees, meshes, sky: scene.background.image.toDataURL("image/png") };
  });
  writeFileSync(out, JSON.stringify(yard));
  console.log(out, yard.meshes.length, "meshes", yard.trees.length, "trees", yard.sun);
  await browser.close();
})();
