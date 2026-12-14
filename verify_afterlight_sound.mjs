// Use real Web Audio in headless Chromium. The offline context lets the test
// inspect the signal a player would hear without requiring an audio device.
import {createRequire} from "node:module";
import {existsSync} from "node:fs";
import assert from "node:assert/strict";
import {slot,duration,pulseAt} from "./assets/js/afterlight/signals.js";

const {chromium}=createRequire(import.meta.url)("playwright");
const url=process.env.AFTERLIGHT_URL||"http://127.0.0.1:3000/science_lab.html";
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync("/usr/bin/chromium")?"/usr/bin/chromium":undefined)});
try{
  const p=await browser.newPage();
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  const address=new URL("audio-check.html",url).href;
  await p.route(address,r=>r.fulfill({contentType:"text/html",body:"<main></main>"}));
  await p.goto(address);
  const groups=["10_101","0_1_1_","011001"];
  const checks=await p.evaluate(async groups=>{
    const {sound}=await import("./assets/js/afterlight/audio.js");
    const {slot,pulseAt,logRow}=await import("./assets/js/afterlight/signals.js");
    const {makeCase,newWatch}=await import("./assets/js/afterlight/case.js");
    const c=makeCase(1);
    const rate=44100;
    let context;
    window.AudioContext=function(){
      context=new OfflineAudioContext(2,rate*6,rate);
      context.resume=async()=>{};
      return context;
    };
    const res=[];
    for(const pulse of groups){
      const s=newWatch(1);
      const audio=sound(s,c);
      audio.start();
      document.querySelector("main").innerHTML=logRow(pulse);
      audio.flashes("111111");audio.flashes(pulse);
      const at=performance.now()/1000+.047;
      const columns=[];
      for(let i=0;i<6;i++){
        audio.update("radio",at+slot*i+.09);
        const marks=Array.from(document.querySelectorAll("[data-slots] span"));
        columns.push(marks.findIndex(m=>m.classList.contains("sending")));
      }
      audio.update("radio",at+slot*6.1);
      const buffer=await context.startRendering();
      const mono=buffer.getChannelData(0);
      // Detect a 698 Hz carrier above the synthesised room and sea noise.
      function amplitude(t){
        let r=0,i=0;
        for(let n=0;n<2205;n++){
          const a=n*2*Math.PI*698/rate;
          const x=mono[Math.floor(t*rate)+n];
          r+=x*Math.cos(a);i+=x*Math.sin(a);
        }
        return Math.hypot(r,i)/2205*2;
      }
      const samples=Array.from(pulse,(_,i)=>[.091,.294,.683].map(t=>amplitude(slot*i+t)));
      res.push({samples,columns});
    }
    const s=newWatch(1),fx=sound(s,c);
    fx.start();
    const cues=["click","door","drawer","step","paper","watch","bell","reel","glass","drop","success","error"];
    for(const id of cues)fx.play(id);
    for(const z of [-2.46,0,4,7.3,9.12]){
      s.position.z=z;
      fx.update("",z+3);fx.play("step");
    }
    const fxBuffer=await context.startRendering();
    const peak=fxBuffer.getChannelData(0).reduce((max,a)=>Math.max(max,Math.abs(a)),0);
    return {res,peak};
  },groups);
  assert.deepEqual(errors,[]);
  assert.ok(Number.isFinite(checks.peak)&&checks.peak>0&&checks.peak<1);
  for(const [j,code] of groups.entries()){
    for(let i=0;i<code.length;i++){
      const [start,middle,end]=checks.res[j].samples[i];
      const expected=code[i]==="_"?-1:i;
      assert.equal(checks.res[j].columns[i],expected);
      assert.equal(pulseAt(code,i*slot+.088),expected);
      assert.equal(start>.02,expected>=0);
      assert.equal(middle>.02,code[i]==="1");
      assert.ok(end<.009);
      assert.ok(duration(code[i])<slot);
    }
    assert.equal(pulseAt(code,6.1*slot),-1);
    assert.equal(pulseAt(code,7.95*slot),-1);
    assert.equal(pulseAt(code,8.1*slot),0);
  }
  console.log("Three six-slot signals, including replay and silence. Light timing, captions and rendered 698 Hz tones agree. Twelve effects peaked at",checks.peak.toFixed(3));
}finally{await browser.close()}
