// Recreate reflection maps from the same set the player walks through.
// Use a fixed seed and switch off the movable task light for the capture.
// WebGL cube faces use +S right, -T up, and a flipped X in the room shader.
import { createRequire } from "node:module";
import { existsSync,mkdirSync,writeFileSync } from "node:fs";
import { resolve } from "node:path";
const {chromium}=createRequire(import.meta.url)("playwright");
const url=process.env.AFTERLIGHT_URL||"http://127.0.0.1:3000/science_lab.html";
const dest=resolve(process.argv[2]||"assets/afterlight/env");
mkdirSync(dest,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync("/usr/bin/chromium")?"/usr/bin/chromium":undefined),args:["--enable-unsafe-swiftshader"]});
const size=512;
try{
  const page=await browser.newPage({viewport:{width:size,height:size}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  // No authoring controls or test entry points ship in the playable room.
  await page.route(url,r=>r.fulfill({contentType:"text/html",body:'<link rel="stylesheet" href="assets/css/afterlight.css"><canvas id="room"></canvas>'}));
  await page.goto(url);
  await page.evaluate(async()=>{
    const {world}=await import("./assets/js/afterlight/world.js");
    const {makeCase,newWatch}=await import("./assets/js/afterlight/case.js");
    const w=await world(document.querySelector("canvas"),makeCase(1));
    w.animate(newWatch(1),10);
    w.uniforms.lamp.value=0;
    const cam=w.camera;
    cam.fov=90;
    cam.updateProjectionMatrix();
    window.expose=([z0,x,y,z])=>{
      cam.position.set(0,1.59,z0);
      cam.up.set(0,y?0:1,-y);
      cam.lookAt(x,1.59+y,z0+z);
      w.draw(0);
      return w.renderer.domElement.toDataURL("image/webp",.91);
    };
  });
  const faces={records:[-1,0,0],safe:[1,0,0],ceiling:[0,1,0],floor:[0,-1,0],exit:[0,0,1],desk:[0,0,-1]};
  // Capture every face before changing any file, so a probe can't see
  // partial updates to itself when we regenerate it.
  const output={};
  for(const [prefix,z] of [["",.95],["relay-",5.55]]){
    for(const [name,dir] of Object.entries(faces)){
      const data=await page.evaluate(pose=>window.expose(pose),[z,...dir]);
      if(!data.startsWith("data:image/webp;base64,")||errors.length)throw Error(errors.join("\n")||"Missing WebP capture");
      output[prefix+name]=Buffer.from(data.split(",")[1],"base64");
    }
  }
  for(const [name,data] of Object.entries(output)){
    if(data.length<512)throw Error("Empty reflection map: "+name);
    writeFileSync(resolve(dest,name+".webp"),data);
  }
  console.log(Object.keys(output).length,"faces written to",dest);
}finally{await browser.close()}
