import {duration,slot,pulseAt} from "./signals.js";

// The weather, instruments and mechanisms use locally generated audio.
// All information in a sound is also carried by the controls or log.
export function sound(s,c){
  let ac,out,staticBuffer,wind,rain,surf,carrier,fuzz,hum,tail,drops,motor;
  let lastEnvironment=-1,lastFoot=false;
  let origin=0,pattern="",lastPulse=-1;
  let playing=[];
  function gain(to,value){
    const g=ac.createGain();g.gain.value=value;g.connect(to);return g;
  }
  function target(param,value,seconds=.135){
    param.setTargetAtTime(value,ac.currentTime,seconds);
  }
  function panner(to){
    if(!ac.createStereoPanner)return null;
    const p=ac.createStereoPanner();p.connect(to);return p;
  }
  function band(type,hz,q=.72){
    const node=ac.createBiquadFilter();
    node.type=type;node.frequency.value=hz;node.Q.value=q;return node;
  }
  function noiseSource(){
    const n=ac.createBufferSource();n.buffer=staticBuffer;return n;
  }
  function ambience(hz,level,type,q){
    const pan=panner(out);
    const volume=gain(pan||out,level);
    const filter=band(type,hz,q);filter.connect(volume);
    const src=noiseSource();
    src.loop=true;src.connect(filter);src.start(0,Math.random()*5);
    return {volume:volume.gain,freq:filter.frequency,pan:pan?.pan};
  }
  function sustained(freq,amount,wave="sine"){
    const osc=ac.createOscillator(),level=gain(out,amount);
    osc.type=wave;osc.frequency.value=freq;
    osc.connect(level);osc.start();
    return {volume:level.gain,freq:osc.frequency};
  }
  function modulate(param,freq,depth){
    const lfo=ac.createOscillator();
    lfo.frequency.value=freq;lfo.connect(gain(param,depth));lfo.start();
  }
  // A pair of asynchronous rain loops. Each small resonant impact
  // starts at a different distance from the centre of the panes. Mixing
  // them here avoids hundreds of scheduled nodes and timer drift.
  function windowRain(){
    const rate=Math.min(32000,ac.sampleRate);
    const stereo=ac.createBuffer(2,rate*11,rate);
    const l=stereo.getChannelData(0),r=stereo.getChannelData(1);
    for(let j=0;j<412;j++){
      const at=Math.floor(Math.random()*l.length),pan=.17+.66*Math.random();
      const heavy=Math.random()<.157;
      const root=heavy?452+Math.random()*806:1120+Math.random()*2980;
      const life=(heavy?.012:.0037)+Math.random()*.006;
      const force=(.013+.041*Math.random()**2)*(heavy?1.22:.79);
      const omega=2*Math.PI*root/rate;
      const decay=Math.exp(-1/(rate*life));
      const left=Math.sqrt(1-pan),right=Math.sqrt(pan);
      let envelope=force,y=0,angle=0;
      for(let n=0;n<rate*life*5;n++){
        const k=(at+n)%l.length;
        const noise=Math.random()*2-1;
        y=y*.4+.6*noise;
        angle+=omega*(1+.24*envelope/force);
        const a=envelope*Math.min(1,n/(rate*.00063))*(.65*y+.32*Math.sin(angle)+.23*Math.sin(1.43*angle));
        l[k]+=a*left;r[k]+=a*right;
        envelope*=decay;
      }
    }
    const stereoPan=panner(out),level=gain(stereoPan||out,0);
    const source=ac.createBufferSource();source.loop=true;source.buffer=stereo;
    source.connect(level);source.start();
    const echo=ac.createBufferSource();echo.loop=true;echo.buffer=stereo;echo.playbackRate.value=.791;
    echo.connect(gain(level,.42));echo.start(0,4.826);
    return {volume:level.gain,pan:stereoPan?.pan};
  }
  function start(){
    if(!window.AudioContext)return;
    if(!ac){
      try{ac=new AudioContext()}catch{return}
      const limiter=ac.createDynamicsCompressor();
      limiter.threshold.value=-13;limiter.ratio.value=5;limiter.connect(ac.destination);
      out=gain(limiter,s.muted?0:.58);
      staticBuffer=ac.createBuffer(1,ac.sampleRate*7,ac.sampleRate);
      const samples=staticBuffer.getChannelData(0);
      for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1;
      // Two short wall returns. Door rails and the bell still resonate
      // after the direct sound. The exterior rain stays outside this bus.
      tail=gain(out,1);
      for(const [time,level] of [[.043,.107],[.079,.054]]){
        const delay=ac.createDelay(.15);delay.delayTime.value=time;
        const filter=band("lowpass",2190);
        tail.connect(delay);delay.connect(filter);filter.connect(gain(out,level));
      }
      wind=ambience(306,.087,"lowpass",.95);
      surf=ambience(147,.054,"bandpass",.83);
      rain=ambience(846,.008,"lowpass",.72);
      drops=windowRain();
      // The launch idles to starboard after the tow. The smaller packet
      // has a slower, uneven tick as it makes the harbour entrance.
      motor=sustained(56,0,"triangle");
      modulate(motor.freq,4.7,1.5);
      hum=sustained(100,.0042);
      carrier=sustained(366,0);
      fuzz=ambience(1703,0,"bandpass",.89);
      modulate(wind.freq,.074,97);modulate(wind.freq,.109,47);
      modulate(surf.freq,.153,67);
      modulate(hum.freq,.2,.27);
      modulate(rain.freq,.169,170);
    }
    ac.resume().catch(()=>{});
  }

  function note(f,d,v,delay=0,type="sine",to=f,attack=.006,bus=tail,hold=0){
    if(!ac||s.muted)return;
    const when=ac.currentTime+delay;
    const osc=ac.createOscillator();osc.type=type;
    osc.frequency.setValueAtTime(f,when);
    osc.frequency.exponentialRampToValueAtTime(to,when+d);
    const g=gain(bus,0);
    g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(v,when+attack);
    if(hold)g.gain.setValueAtTime(v,when+hold);
    g.gain.exponentialRampToValueAtTime(.00001,when+d);
    osc.connect(g);osc.start(when);osc.stop(when+d+.01);
    osc.onended=()=>{osc.disconnect();g.disconnect()};
    return {osc,g};
  }
  function scrape(hz,d,v,delay=0,end=hz,attack=.012,q=.89){
    if(!ac||s.muted)return;
    const source=noiseSource(),filter=band("bandpass",hz,q);
    const g=gain(tail,0),when=ac.currentTime+delay;
    filter.frequency.setValueAtTime(hz,when);
    filter.frequency.exponentialRampToValueAtTime(end,when+d);
    g.gain.setValueAtTime(0,when);
    g.gain.linearRampToValueAtTime(v,when+attack);
    g.gain.exponentialRampToValueAtTime(.00004,when+d);
    source.connect(filter);filter.connect(g);
    source.start(when,Math.random()*4);source.stop(when+d+.01);
    source.onended=()=>{source.disconnect();filter.disconnect();g.disconnect()};
  }
  function click(at=0,amount=1){
    scrape(1740,.047,.096*amount,at,900,.002);
    note(371,.047,.042*amount,at,"triangle",153,.002);
    note(712,.043,.017*amount,at+.018,"sine",520,.002);
  }
  function play(id){
    if(!ac||s.muted||document.hidden)return;
    if(id==="bell"||id==="watch"){
      const f=id==="watch"?483:247;
      const strength=id==="watch"?.092:.18;
      // The nominal, hum and inharmonic modes have different decay times.
      scrape(2110,.13,.21,0,760,.002);
      for(const [ratio,amplitude,decay] of [[.501,.44,6.1],[1,1,5.6],[1.0027,.38,5.1],[1.196,.46,3.7],[1.514,.31,3.1],[2.01,.57,2.9],[2.675,.24,2.1],[4.087,.14,1.36],[6.02,.068,.91]]){
        note(ratio*f,decay,amplitude*strength,0,"sine",ratio*f,.002);
      }
    }else if(id==="door"){
      click(0,1.6);
      scrape(189,1.39,.49,.036,71,.38);
      scrape(1246,1.07,.082,.09,830,.43,2);
      note(63,1.16,.122,.014,"triangle",53,.24);
      for(let i=0;i<6;i++)note(148+i, .139,.031,.153*i+.097,"sine",80);
      scrape(377,.21,.42,1.012,91,.002);
      note(93,.41,.24,1.02,"triangle",48);click(1.05);
    }else if(id==="drawer"){
      scrape(738,.396,.246,0,386,.113);
      scrape(122,.43,.193,.022,177,.081);
      note(189,.143,.113,.307,"triangle",108);click(.321);
    }else if(id==="reel"){
      click(0,1.46);
      scrape(2800,2.57,.033,.23,3980,.24);
      note(84,2.76,.031,.19,"triangle",93,.217);
      for(let j=0;j<7;j++)click(.26+j*.296,.21);
    }else if(id==="glass"){
      click(0,.68);
      note(1983,.47,.034,.033);note(2417,.51,.023,.037);
    }else if(id==="success"){
      note(391,.38,.081);note(586,.54,.067,.111);
    }else if(id==="error"){
      note(123,.24,.111,0,"triangle",91);click(.126,.64);
    }else if(id==="drop"){
      click(0,.6);
      note(577,.137,.131,.21,"sine",1321);
      note(1431,.161,.046,.236,"sine",908);
    }else if(id==="step"){
      lastFoot=!lastFoot;
      const wood=s.position.z>7.34;
      const rate=.926+Math.random()*.13;
      const power=s.crouch?.47:lastFoot?.94:.77;
      note((wood?119:98)*rate,.146,.123*power,0,"triangle",54);
      scrape((wood?627:939)*rate,.175,.151*power,0,287,.004);
      scrape(2460*rate,.179,.034*power,.047,1632,.026);
      if(wood)note(183*rate,.26,.062,.043,"sine",115);
    }else if(id==="paper"){
      scrape(2651,.192,.084,0,4171,.038);
      scrape(3176,.166,.068,.081,1449,.021);
    }else click();
  }

  // Replay cancels an earlier group first. A long pulse is held level,
  // then fades just before its slot ends. A gap is silent, never shortened.
  function flashes(pulse){
    if(!pulse)return;
    const group=pulse.length>1;
    if(group){
      origin=performance.now()/1000+.048;
      pattern=pulse;lastPulse=-2;
    }
    if(!ac)return;
    for(const {osc,g} of playing){
      const now=ac.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setTargetAtTime(0,now,.006);
      osc.stop(now+.02);
    }
    playing=[];
    if(s.muted)return;
    Array.from(pulse).forEach((v,i)=>{
      const d=duration(v);
      if(!d)return;
      const voice=note(698,d,.118,.048+i*slot,"sine",698,.006,out,d-.036);
      if(voice)playing.push(voice);
    });
  }
  function update(panel,time,speed=0){
    if(pattern){
      const elapsed=time-origin;
      const now=s.reduced?-1:pulseAt(pattern,elapsed);
      if(now!==lastPulse){
        for(const el of document.querySelectorAll("[data-slots]")){
          Array.from(el.children).forEach((mark,i)=>mark.classList.toggle("sending",i===now&&el.dataset.slots[i]!=="_"));
        }
        lastPulse=now;
      }
      if(elapsed>slot*pattern.length)pattern="";
    }
    if(!ac||s.muted||ac.currentTime-lastEnvironment<.076)return;
    lastEnvironment=ac.currentTime;
    const {x,z,yaw}=s.position;
    const exterior=Math.min(1,Math.max(0,(z-6.65)/1.37));
    const lab=Math.min(1,Math.max(0,(4.48-z)/1.45));
    const nearWindow=lab*Math.min(1,Math.max(0,(2.92-z)/5.5));
    const towardsSea=exterior?9.8-z:-3.4-z;
    const pan=(-x*Math.cos(yaw)+towardsSea*Math.sin(yaw))/Math.max(.1,Math.hypot(x,towardsSea));
    if(rain.pan)target(rain.pan,pan*.51);
    if(drops.pan)target(drops.pan,pan*.65);
    if(surf.pan)target(surf.pan,-pan*.28);
    target(wind.volume,.053+.057*nearWindow+.128*exterior);
    target(rain.volume,.003+.014*nearWindow+.029*exterior);
    target(drops.volume,.71*nearWindow+.45*lab+.86*exterior);
    target(motor.freq,(s.signal==="bell"?63.1:48.8)+5.77*speed,.6);
    target(motor.volume,s.signal?.036*exterior:0,.39);
    target(surf.volume,.027+.041*lab+.149*exterior);
    target(hum.volume,.0076*(1-exterior)*(.7+.3*lab));
    const receiver=panel==="radio"&&s.caller===null;
    const diff=Math.abs(s.dial-c.freq);
    target(fuzz.volume,receiver&&diff?.063-.038/(diff+.2):0,.036);
    target(carrier.freq,173+diff*52,.029);
    target(carrier.volume,receiver&&diff>0&&diff<9?.019/(1+diff*.24):0,.045);
  }
  function volume(){
    if(out)target(out.gain,s.muted||document.hidden?0:.58,.032);
  }
  return {start,play,flashes,volume,update,signalTime:t=>t-origin};
}
