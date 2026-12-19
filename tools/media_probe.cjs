// Rebuild the room reflection cube after a layout change.
// node tools/media_probe.cjs [http://127.0.0.1:8081/] [output directory]
const {chromium} = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const base = process.argv[2] || "http://127.0.0.1:8081/";
const out = process.argv[3] || "assets/media/env";

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH, args:["--enable-unsafe-swiftshader"]});
  try {
    const page = await browser.newPage({viewport:{width:480,height:360},reducedMotion:"reduce"});
    const errors = [];
    page.on("pageerror",e => errors.push(e.message));
    page.on("console",m => { if (m.type()==="error") errors.push(m.text()); });
    await page.goto(base+"media.html");
    await page.waitForFunction(()=>window.media?.room,null,{timeout:180000});
    await page.click("#enter");
    const images = await page.evaluate(async () => {
      const T = await import("./assets/vendor/three.module.min.js");
      const room = window.media.room;
      room.refresh();
      room.draw();
      const scene = room.camera.parent;
      const renderer = new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      renderer.setSize(384,384);
      const target = document.createElement("canvas");
      target.width = target.height = 192;
      const ctx = target.getContext("2d");
      ctx.translate(192,0);
      ctx.scale(-1,1);
      const cam = new T.PerspectiveCamera(90,1,.025,45);
      cam.position.set(4,1.6,3);
      const pics = {};
      for (const [name, x,y,z] of [
        ["records",1,0,0],["safe",-1,0,0],["desk",0,0,-1],["exit",0,0,1],
        ["ceiling",0,1,0],["floor",0,-1,0],
      ]) {
        cam.up.set(0, y ? 0 : 1, y);
        cam.lookAt(4+x,1.6+y,3+z);
        renderer.render(scene,cam);
        ctx.drawImage(renderer.domElement,0,0,192,192);
        pics[name] = target.toDataURL("image/webp",.94).split(",")[1];
      }
      renderer.dispose();
      return pics;
    });
    if (errors.length) throw Error(errors.join("\n"));
    fs.mkdirSync(out,{recursive:true});
    for (const [name,base64] of Object.entries(images))
      fs.writeFileSync(path.join(out,name+".webp"),Buffer.from(base64,"base64"));
    console.log("Rendered six 192px media center reflections");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
