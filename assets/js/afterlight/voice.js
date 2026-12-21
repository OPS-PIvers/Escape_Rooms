// Every spoken line, once. The game prints these as captions and transcripts
// and art/afterlight/voices.py reads the same table to record the clips, so
// the words on screen always match the words in the speaker.
import {landmarks,marks} from "./case.js";
const number=["","one","two","three","four","five"];
export const lines={};
const add=(id,who,how,text,spoken=text)=>{lines[id]={who,how,text,spoken}};
const statements=[
  [
    "I could hear that batch singing in the rack every time the door shut. Kit and I wrote it on the docket. Someone sent it back to us clean.",
    "I went back and gave the cam one more turn, to catch the early tide. I was afraid if we missed it he’d make them stay another winter. Put my name on what I did.",
    "Vale asked me for the trial key on the steps. He put it on the same ring as his car keys. A wee silver fish on it.",
  ],
  [
    "That spare looks sound, and it isn’t. I held my sunglasses across it once and the middle lit up like a church window.",
    "I was on the telephone to Nell when she went back to the cam. One more click. That made three. It’s only ever been two.",
    "Vale told me to keep my hand off the shutter. I could hear the contactor in his office through the phone. I wrote down the time.",
  ]
];
add("open","Nell","radio","Carra, Carra, this is Moth. Your light’s wrong. It’s swinging us in onto the Teeth. There’s three of us aboard. Carra, is anybody there?");
add("n-hello","Nell","radio","You answered. I had a whole speech for you. I can’t remember a word of it.");
landmarks.forEach((t,i)=>add("n-north-"+i,"Nell","radio",`Kit, the ${t} is due north of us.`));
marks.forEach((t,i)=>add("n-west-"+i,"Nell","radio",`The ${t} is dead west. I can see its shadow every time that light goes round.`));
add("n-ask","Nell","radio","This set’s nearly dead. When it goes, all I’ll have is your light, and the automatic pilot only repeats what it sees. Get my flashes off the mast with the big scope. Send them back last one first, and I’ll know there’s a person behind it.");
add("i-hello","Iona","radio","I’ve my foot on the shutter and it won’t close. Before you ask, no, I can’t do another winter.");
add("i-plot","Iona","radio","Plot my ranges, Ross. I have three heads above the gunwale. Three.");
for(let i=1;i<6;i++){
  add("i-r-"+i,"Iona","radio",`Moth’s on the rising line R${i}.`,`Moth’s on the rising line, R ${number[i]}.`);
  add("i-f-"+i,"Iona","radio",`Falling line F${i}.`,`Falling line, F ${number[i]}.`);
}
add("i-ask","Iona","radio","Fill the gaps from her mast lamp, then answer her backwards, last flash first. The machine can only repeat. She’ll not steer for a machine tonight. If your light fails, ring the bell. They’ll tow the people. They won’t tow the boat.");
statements.forEach((set,k)=>set.forEach((t,i)=>add(`state-${k}-${i}`,k?"Iona":"Nell","radio",t)));
[0,1].forEach(k=>add("clerk-"+k,k?"Iona":"Nell","radio","You can give that to the clerk, Kit. Every word of it."));
add("lamp-0","Nell","radio","Kit, it’s me again. Angus is on the pump. Ewan’s holding the lamp up so you can find us. He’s seventeen, Kit. He’s never been out in weather.");
add("lamp-1","Iona","radio","Station, tower. Your pilot’s still sweeping the wrong arc. I can see Moth’s stern light every pass. Angus is on the pump and young Ewan’s being sick over the side, poor lamb.");
add("window-0","Nell","radio","Was that you at the window just now? Something flashed up there. You always did stand too close to the glass.");
add("window-1","Iona","radio","You’ve got them in the big scope? Then you can see what I see. Nell keeps looking up at your window between waves.");
add("film","Nell","radio","You’ve printed the film. I can hear it in how quiet you’ve gone. Whatever’s on it, Kit, write it down true. Even if it’s me.");
add("tape-kit","Kit","tape","Glass cleared for one supervised crossing. Leave the keepers on the island until I’m back.");
add("tape-vale","Vale","tape","We can’t pay another winter’s wages, Kit. Those two are coming off today.");
add("master-1","Nell","tape","Kit says the automatic light needs a second pair of eyes. I won’t sail without them.");
add("master-2","Vale","tape","Your sister signed the redundancy order herself. Ask her.");
add("master-3","Kit","tape","I won’t sign. Is Nell still downstairs?");
add("master-4","Vale","tape","Gone. She asked me to tell you there was no room for you on the boat.");
add("sent-beam","Nell","radio","Moth here. I see your light. We’ve cleared the Teeth. Kit, you can go outside now.");
add("sent-berth","Launch","radio","Launch to Carra. Three aboard. Moth is fast to the buoy. Your sister sends her regards.");
add("sent-tow","Launch","radio","Launch to Carra. Three aboard. The line’s parted on the stone. Sorry about the boat, Kit.");
add("late-berth","Launch","radio","Harbour to Carra. We couldn’t wait any longer for your light. The launch went out on our own bell. Three aboard, and Moth on the buoy.");
add("late-tow","Launch","radio","Harbour to Carra. We couldn’t wait any longer for your light. The launch went out on our own bell. Three aboard. Moth is gone.");

export const said=(...ids)=>"“"+ids.map(id=>lines[id].text).join(" ")+"”";
// The opening call, in the order it is heard.
export const position=(c,caller)=>caller===0?["n-north-"+c.col,"n-west-"+c.row]:["i-plot","i-r-"+(c.col+c.row+1),"i-f-"+(c.col-c.row+3)];
export const callClips=(c,caller)=>caller===0?["n-hello",...position(c,0),"n-ask"]:["i-hello",...position(c,1),"i-ask"];
export const statementClips=(c,s)=>[`state-${s.caller}-${c.cause}`,"clerk-"+s.caller];
export const sentClip=s=>s.signal==="beam"?"sent-beam":(s.timeout?"late-":"sent-")+(s.secured?"berth":"tow");
export const clipPath=id=>"assets/afterlight/voice/"+id+".mp3";
export const clips=Object.keys(lines);
export const bearing=(c,caller)=>said(...position(c,caller));
