// Self-contained release for offline play. Matches the Night Shift asset
// resolver so the packed and served game use the very same renderer.
import {execFileSync} from "node:child_process";
import {readFileSync,readdirSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const read=name=>readFileSync(resolve(root,name));
const files=(dir,ext)=>readdirSync(resolve(root,dir)).filter(n=>n.endsWith(ext)).sort().map(n=>dir+"/"+n);
const output=resolve(process.argv[2]??"Afterlight.html");
const encode=(name,type="image/webp")=>"data:"+type+";base64,"+read(name).toString("base64");
const bundle=execFileSync("esbuild",["assets/js/afterlight/main.js","--bundle","--format=iife","--minify","--legal-comments=none","--target=es2020"],{cwd:root,encoding:"utf8",maxBuffer:4096*1024});
const assets={};
const mesh="assets/afterlight/station.bin";
assets[mesh]=encode(mesh,"application/octet-stream");
for(const f of ["assets/archive/materials.webp","assets/archive/wood_detail.webp","assets/afterlight/sound.webp","assets/afterlight/sound_2.webp",...files("assets/afterlight/env",".webp")])assets[f]=encode(f);
for(const f of files("assets/afterlight/voice",".mp3"))assets[f]=encode(f,"audio/mpeg");
const css=read("assets/css/afterlight.css").toString()
  .replace(/\.\.\/(?:archive|afterlight)\/[\w./-]+\.(?:woff2|webp)/g,p=>encode(p.replace("..","assets"),p.endsWith(".woff2")?"font/woff2":"image/webp"));
const licenses=["assets/vendor/three-LICENSE",...files("assets/archive/fonts","LICENSE.txt")].map(p=>p+"\n"+read(p)).join("\n\n");
const escape=text=>text.replace(/<\/script/gi,"<\\/script");
const html=read("science_lab.html").toString()
  .replace(/<link\s+rel="stylesheet"\s+href="assets\/css\/afterlight.css"\s*\/?>/,()=>`<style>${css} a[href="index.html"]{display:none}</style>`)
  .replace(/<script\s+type="module"\s+src="assets\/js\/afterlight\/main.js"><\/script>/,()=>`
    <script type="text/plain" id="licenses">${escape(licenses)}</script>
    <script type="application/json" id="room-assets">${JSON.stringify(assets)}</script>
    <script>${escape(bundle)}</script>`);
if(!html.includes('id="room-assets"')||html.includes('href="assets/')||css.includes("../archive/")||css.includes("../afterlight/"))throw Error("Incomplete game bundle");
writeFileSync(output,html);
console.log("Wrote",output,(Buffer.byteLength(html)/1048576).toFixed(2),"MiB");
