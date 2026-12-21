// Weather, machinery and instrument cues are synthesised here. Voices are
// recorded clips (see voice.js) played through the station's own speaker.
// Every signal also has a visual equivalent and every voice a transcript.
import {asset} from "../archiveModel.js";
import {lines,clipPath} from "./voice.js";

export function sound(s){
  let ac,master,room,voices,hiss,weather=null,tuning=null,bed=null;
  let speaking=0,playing=null,nextGust=0,lastBolt=0;
  const clips=new Map();
  function gain(to,value){
    const g=ac.createGain();g.gain.value=value;g.connect(to);return g;
  }
  function filter(to,type,freq,q=.7){
    const f=ac.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;f.connect(to);return f;
  }
  // Two loops of the same noise at different speeds never line up.
  function noise(to,rate=1){
    const src=ac.createBufferSource();
    src.buffer=hiss;src.loop=true;src.playbackRate.value=rate;src.connect(to);
    src.start(0,Math.random()*5);return src;
  }
  function tone(f,d,v,delay=0,type="sine",to=f,out=room){
    if(!ac||s.muted)return;
    const when=ac.currentTime+delay;
    const osc=ac.createOscillator();osc.type=type;osc.frequency.setValueAtTime(f,when);
    osc.frequency.exponentialRampToValueAtTime(to,when+d);
    const g=gain(out,0);
    g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(v,when+.008);
    g.gain.exponentialRampToValueAtTime(.0001,when+d);
    osc.connect(g);osc.start(when);osc.stop(when+d+.01);
    osc.onended=()=>g.disconnect();
  }
  // A short shaped burst of noise: a footfall, a relay, a page.
  function burst(freq,d,v,delay=0,type="bandpass",q=.8,out=room){
    if(!ac||s.muted)return;
    const when=ac.currentTime+delay,g=gain(out,0),src=ac.createBufferSource();
    src.buffer=hiss;src.connect(filter(g,type,freq,q));
    g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(v,when+.004);
    g.gain.exponentialRampToValueAtTime(.0001,when+d);
    src.start(when,Math.random()*5,d+.05);src.onended=()=>g.disconnect();
  }
  function outdoors(){
    // Low pressure on the walls, a whistle in the shutters, rain on the
    // glass and the swell under everything. Doors and walls close the top.
    const shell=filter(room,"lowpass",1500,.3);
    const low=gain(shell,.5),lowTone=filter(low,"lowpass",230);
    const whistle=gain(shell,.05),whistleTone=filter(whistle,"bandpass",640,7);
    const rain=gain(shell,.09),rainTone=filter(rain,"highpass",1800);
    const patter=gain(room,.018),patterTone=filter(patter,"bandpass",3300,1.4);
    const swell=gain(shell,.24),swellTone=filter(swell,"lowpass",140);
    noise(lowTone,.8);noise(whistleTone);noise(rainTone,1.13);noise(patterTone,.7);noise(swellTone,.31);
    const lfo=ac.createOscillator();lfo.frequency.value=.105;lfo.connect(gain(swell.gain,.13));lfo.start();
    for(const [f,v] of [[50,.012],[100,.008],[150,.0026]]){
      const hum=ac.createOscillator();hum.frequency.value=f;hum.connect(gain(room,v));hum.start();
    }
    return {shell,low,lowTone,whistle,whistleTone,rain,patter};
  }
  function start(){
    if(!window.AudioContext)return;
    if(!ac){
      ac=new AudioContext();
      const limit=ac.createDynamicsCompressor();limit.threshold.value=-9;limit.ratio.value=8;limit.connect(ac.destination);
      master=gain(limit,s.muted?0:.62);
      room=gain(master,1);voices=gain(master,1.15);
      hiss=ac.createBuffer(1,ac.sampleRate*6,ac.sampleRate);
      const samples=hiss.getChannelData(0);
      for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1;
      weather=outdoors();
      bed=gain(voices,0);noise(filter(bed,"bandpass",1500,.5));
    }
    ac.resume().catch(()=>{});
  }
  // Called every frame. bolt is the lightning's brightness in the window.
  function storm({outside=false,open=false,bolt=0}={}){
    if(!ac)return;
    const now=ac.currentTime,to=(p,v,t=.6)=>p.setTargetAtTime(v,now,t);
    if(now>nextGust){
      const g=Math.random()**1.6,long=1.6+Math.random()*2.6;
      nextGust=now+long*1.3;
      to(weather.low.gain,.34+.5*g,long*.4);to(weather.lowTone.frequency,170+240*g,long*.4);
      to(weather.whistle.gain,.02+.13*g*g,long*.4);to(weather.whistleTone.frequency,480+430*g,long*.5);
      to(weather.rain.gain,.05+.09*g,long*.5);to(weather.patter.gain,.008+.03*g,long*.3);
    }
    to(weather.shell.frequency,outside?7500:open?2600:1250);
    to(room.gain,speaking?.34:outside?1.25:1,.25);
    // Sound trails the flash by a mile or two.
    if(bolt>.5&&lastBolt<=.5&&!s.muted)thunder(1.3+Math.random()*2.6,outside);
    lastBolt=bolt;
  }
  function thunder(delay,outside){
    const when=ac.currentTime+delay,v=(outside?1:.6)*(1.35-delay*.2),g=gain(room,0),f=filter(g,"lowpass",420);
    const src=noise(f,.42);
    g.gain.setValueAtTime(0,when);
    let t=when;
    for(let i=0;i<5;i++){
      const up=.05+Math.random()*.3;
      g.gain.linearRampToValueAtTime(v*(1-i*.17)*(.5+Math.random()*.5),t+=up);
      g.gain.linearRampToValueAtTime(v*.16*(1-i*.15),t+=.3+Math.random()*.6);
    }
    g.gain.exponentialRampToValueAtTime(.0001,t+2.2);
    f.frequency.setValueAtTime(420,when);f.frequency.exponentialRampToValueAtTime(70,t+2);
    src.stop(t+2.3);src.onended=()=>g.disconnect();
  }
  function play(id){
    if(!ac||s.muted)return;
    if(id==="bell"){
      [311,622,841,1238,1605].forEach((f,i)=>tone(f,5-i*.6,.21/(i+1)));
    }else if(id==="door"){
      burst(1900,.05,.3);tone(84,.95,.4,.05,"triangle",44);burst(260,1.1,.16,.06,"bandpass",2.5);
      tone(174,.25,.17,.95,"triangle",54);burst(700,.16,.4,.95,"lowpass");
    }else if(id==="drawer"){
      burst(620,.34,.12);tone(230,.13,.13,.32,"triangle",86);burst(1500,.05,.18,.32);
    }else if(id==="success"){
      [392,587,784].forEach((f,i)=>tone(f,.56,.12,i*.095));
    }else if(id==="error")tone(157,.29,.12,0,"triangle",94);
    else if(id==="drop")tone(570,.138,.15,0,"sine",1340);
    else if(id==="step"){tone(92+Math.random()*16,.1,.1,0,"sine",48);burst(520+Math.random()*350,.07,.09,.004,"bandpass",1.1);burst(2600,.03,.025,.03+Math.random()*.02)}
    else if(id==="paper"){burst(3800,.09,.07);burst(2700,.13,.05,.07)}
    else if(id==="mirror"){burst(2900,.025,.2);tone(1180,.16,.035,.01,"sine",1160)}
    else if(id==="wire")for(let i=0;i<26;i++)burst(1700+500*(i%3),.028,.13,i*.092+(i%7?0:.03));
    else if(id==="set"){burst(1400,.12,.2,0,"bandpass",.7,voices);tone(880,.07,.04,.05,"square",880,voices)}
    else{burst(2300,.02,.1);tone(577,.05,.04,.004,"triangle",212)}
  }
  function flashes(pulse){
    let at=.03;
    for(const v of pulse){
      const long=v==="1";
      if(v!=="_")tone(698,long?.61:.16,.18,at,"sine",698,voices);
      at+=.5;
    }
  }
  // ---- Tuning ------------------------------------------------------------
  // Off the station: static and a whistle that slides down as you close in.
  // On it: the whistle dies and the noise drops away. null: set put away.
  function tune(offset){
    if(!ac)return;
    const now=ac.currentTime;
    if(offset===null){
      if(!tuning)return;
      const t=tuning;tuning=null;t.out.gain.setTargetAtTime(0,now,.06);
      setTimeout(()=>{t.src.stop();t.osc.stop();t.crackle.stop();t.out.disconnect()},400);
      return;
    }
    if(!tuning){
      const out=gain(voices,0),shape=filter(out,"bandpass",1500,.6);
      const level=gain(shape,.2),src=noise(level);
      const popGain=gain(shape,.0),crackle=noise(filter(popGain,"highpass",3000),.09);
      const beat=gain(out,0),osc=ac.createOscillator();osc.type="triangle";osc.connect(beat);osc.start();
      tuning={out,level,src,popGain,crackle,beat,osc};
      out.gain.setTargetAtTime(1,now,.05);
    }
    const d=Math.abs(offset);
    tuning.level.gain.setTargetAtTime(d===0?.03:.13+.012*Math.min(d,8),now,.05);
    tuning.popGain.gain.setTargetAtTime(d===0?.05:.3,now,.05);
    tuning.osc.frequency.setTargetAtTime(d===0?60:180+d*210,now,.05);
    tuning.beat.gain.setTargetAtTime(d===0||d>9?0:.022*(1-d/11),now,.05);
  }
  // ---- Voices ------------------------------------------------------------
  function clip(id){
    if(!clips.has(id))clips.set(id,fetch(asset(clipPath(id))).then(r=>{
      if(!r.ok)throw Error(id);return r.arrayBuffer();
    }).then(b=>ac.decodeAudioData(b)).catch(()=>{clips.delete(id);return null}));
    return clips.get(id);
  }
  function hush(){
    speaking=0;
    playing?.stop();playing=null;
    bed?.gain.setTargetAtTime(0,ac.currentTime,.05);
  }
  // Read the lines in order. onLine(id, seconds) drives a caption; without
  // sound the caption still runs at reading speed. Resolves true if it
  // reached the end without being cut off.
  async function say(ids,onLine){
    hush();
    const turn=speaking=Date.now()+Math.random();
    if(ac&&!s.muted){
      ids.forEach(clip);
      if(lines[ids[0]].how==="radio")play("set");
    }
    for(const id of ids){
      const buffer=ac?await clip(id):null;
      if(speaking!==turn)return false;
      const read=lines[id].text.length*.062+.9,time=buffer?Math.max(buffer.duration,s.muted?read:0):read;
      onLine?.(id,time);
      if(buffer&&!s.muted){
        bed.gain.setTargetAtTime(lines[id].how==="radio"?.045:.018,ac.currentTime,.05);
        const src=ac.createBufferSource();src.buffer=buffer;src.connect(voices);src.start();playing=src;
      }
      await new Promise(done=>setTimeout(done,time*1000+230));
      if(speaking!==turn)return false;
    }
    hush();
    return true;
  }
  function volume(){if(master)master.gain.setTargetAtTime(s.muted||document.hidden?0:.62,ac.currentTime,.04)}
  return {start,play,flashes,volume,storm,tune,say,hush,speaking:()=>!!speaking};
}
