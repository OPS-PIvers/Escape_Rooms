// Wind, rain, the transformer and the instrument cues are local synthesis.
// Every signal also has a visual equivalent.
export function sound(s){
  let ac,out,staticBuffer;
  function gain(to,value){
    const g=ac.createGain();g.gain.value=value;g.connect(to);return g;
  }
  function noise(freq,amount,type="lowpass"){
    const src=ac.createBufferSource();
    src.buffer=staticBuffer;src.loop=true;
    const filter=ac.createBiquadFilter();filter.type=type;filter.frequency.value=freq;
    src.connect(filter);filter.connect(gain(out,amount));src.start();
    return filter;
  }
  function tone(f,d,v,delay=0,type="sine",to=f){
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
  function start(){
    if(!window.AudioContext)return;
    if(!ac){
      ac=new AudioContext();
      out=gain(ac.destination,s.muted?0:.54);
      staticBuffer=ac.createBuffer(1,ac.sampleRate*6,ac.sampleRate);
      const samples=staticBuffer.getChannelData(0);
      for(let j=0;j<samples.length;j++)samples[j]=Math.random()*2-1;
      const wind=noise(395,.19);
      noise(4400,.014,"highpass");
      const lfo=ac.createOscillator();lfo.frequency.value=.092;
      lfo.connect(gain(wind.frequency,170));lfo.start();
      const hum=ac.createOscillator();hum.frequency.value=100;
      hum.connect(gain(out,.012));hum.start();
    }
    ac.resume().catch(()=>{});
  }
  function play(id){
    if(!ac||s.muted)return;
    if(id==="bell"){
      [311,622,841,1238,1605].forEach((f,i)=>tone(f,5-i*.6,.21/(i+1)));
    }else if(id==="door"){
      tone(84,.95,.4,0,"triangle",44);tone(174,.25,.17,.9,"triangle",54);tone(796,.33,.09);
    }else if(id==="drawer"){
      tone(115,.38,.16,0,"triangle",73);tone(230,.15,.16,.32,"triangle",86);
    }else if(id==="success"){
      [392,587,784].forEach((f,i)=>tone(f,.56,.12,i*.095));
    }else if(id==="error")tone(157,.29,.12,0,"triangle",94);
    else if(id==="drop")tone(570,.138,.15,0,"sine",1340);
    else if(id==="step")tone(103+Math.random()*11,.12,.091,0,"triangle",50);
    else if(id==="paper")tone(343,.09,.04,0,"sawtooth",250);
    else tone(577,.057,.056,0,"triangle",212);
  }
  function flashes(pulse){
    let at=.03;
    for(const v of pulse){
      const long=v==="1";
      if(v!=="_")tone(698,long?.61:.16,.18,at);
      at+=.5;
    }
  }
  function volume(){if(out)out.gain.setTargetAtTime(s.muted||document.hidden?0:.54,ac.currentTime,.04)}
  return {start,play,flashes,volume};
}
