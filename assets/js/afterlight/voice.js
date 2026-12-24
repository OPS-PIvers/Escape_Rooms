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
    "I went back and gave the cam one more turn, so the light would last us a second tide. I was afraid if we missed the first he’d make them stay another winter. Put my name on what I did.",
    "Vale asked me for the trial key on the steps. He put it on the same ring as his car keys. A wee silver fish on it.",
  ],
  [
    "That spare looks sound, and it isn’t. I held my sunglasses across it once and the middle lit up like a church window.",
    "I was on the telephone to Nell when she went back to the cam. One more click. That made three. It’s only ever been two.",
    "Vale told me to keep my hand off the shutter. I could hear the contactor in his office through the phone. I wrote down the time.",
  ]
];
add("open","Nell","radio","Carra, Carra, this is Moth. The tower light’s wrong. It’s swinging us in onto the Teeth. There’s three of us aboard. Carra, is anybody there?");
add("n-hello","Nell","radio","You answered. I had a whole speech for you. I can’t remember a word of it.");
landmarks.forEach((t,i)=>add("n-north-"+i,"Nell","radio",`Kit, the ${t} is due north of us.`));
marks.forEach((t,i)=>add("n-west-"+i,"Nell","radio",`The ${t} is dead west. I can see its shadow every time that light goes round.`));
add("n-ask","Nell","radio","This set’s nearly dead. When it goes, all I’ll have is a lamp to look at, and the tower light only repeats what it sees. Get my flashes off the mast with the big scope. Send them back on your signal lamp, last one first, and I’ll know there’s a person behind it.");
add("i-hello","Iona","radio","I’ve my foot on the shutter and it won’t close. Before you ask, no, I can’t do another winter.");
add("i-plot","Iona","radio","Plot my ranges, Ross. I have three heads above the gunwale. Three.");
for(let i=1;i<6;i++){
  add("i-r-"+i,"Iona","radio",`Moth’s on the rising line R${i}.`,`Moth’s on the rising line, R ${number[i]}.`);
  add("i-f-"+i,"Iona","radio",`Falling line F${i}.`,`Falling line, F ${number[i]}.`);
}
add("i-ask","Iona","radio","Fill the gaps from her mast lamp, then answer her backwards on your signal lamp, last flash first. The tower light can only repeat. She’ll not steer for a machine tonight. If your lamp fails, ring the bell. They’ll tow the people. They won’t tow the boat.");
statements.forEach((set,k)=>set.forEach((t,i)=>add(`state-${k}-${i}`,k?"Iona":"Nell","radio",t)));
[0,1].forEach(k=>add("clerk-"+k,k?"Iona":"Nell","radio","You can give that to the clerk, Kit. Every word of it."));
add("lamp-0","Nell","radio","Kit, it’s me again. Angus is on the pump. Ewan’s holding the lamp up so you can find us. He’s seventeen, Kit. He’s never been out in weather.");
add("lamp-1","Iona","radio","Station, tower. The light’s still sweeping the wrong arc. I can see Moth’s stern light every pass. Angus is on the pump and young Ewan’s being sick over the side, poor lamb.");
add("window-0","Nell","radio","Was that you at the window just now? Something flashed up there. You always did stand too close to the glass.");
add("window-1","Iona","radio","You’ve got them in the big scope? Then you can see what I see. Nell keeps looking up at your window between waves.");
// The Projection door opens on a choice: light the lamp now, or first find
// out what happened. Whoever is on the line asks for the film.
add("door-0","Nell","radio","Kit, before you light that lamp. The camera’s been on the tower light since dinner time, and the film will have dropped by now. Once your relay fires, the wire goes dead and it’s Vale’s word for good. We can hang on a few minutes. Find out what went wrong up there.");
add("door-1","Iona","radio","Ross, before you light that lamp. There’s a film in the drawer from the tower camera. Your relay has one charge. Once it fires the wire’s dead, and it’ll be weather in the book, like always. Moth can hold a few minutes. Look at it.");
// What each of them knows about the fault, said sideways. One set for each cause.
const quiet="You’ve printed the film. I can hear it in how quiet you’ve gone. ";
[quiet+"I never trusted that glass, Kit, and I let it go out under your stamp. Whatever’s on there, write it down true.",
  quiet+"I was the last one with my hands on that mount. Whatever’s on there, write it down true. Even if it’s me.",
  quiet+"He’ll say it was the weather, and he’ll say he can have my ticket. Whatever’s on there, Kit, write it down true.",
].forEach((t,i)=>add("film-0-"+i,"Nell","radio",t));
["Is that the film out? Nell said that glass sang in the rack. I told her glass doesn’t sing. If I was wrong, you can put that down too.",
  "Is that the film out? Nell was fretting about the tide all day. People do daft things for a tide. Be fair to her, Ross, but be straight.",
  "Is that the film out? There was a contactor going in the harbour office this afternoon. I heard it down the telephone. Somebody was at something.",
].forEach((t,i)=>add("film-1-"+i,"Iona","radio",t));
// The Teeth get closer while you work.
add("near-0","Nell","radio","We’re dragging, Kit. I can hear the Teeth now, over the engine. Ewan’s stopped asking me things.");
add("near-1","Iona","radio","She’s been set down another cable since you last looked. There’s white water behind her that wasn’t behind her before.");
add("close-0","Nell","radio","I can see the weed on them. That’s how close we are. If you’re going to do it, Kit, do it.");
add("close-1","Iona","radio","I can’t see water between her and the rock now. Only when she lifts. Whatever you’re doing in there, Ross, finish it.");
// A lamp on the wrong square, or the wrong answer on the right one.
export const winds=["north","east","south","west"];
winds.forEach(w=>{
  add("wide-0-"+w,"Nell","radio",`Is that you, Kit? Your lamp’s well off to the ${w} of us.`);
  add("wide-1-"+w,"Iona","radio",`I’ve got your lamp. It’s lighting empty water, away to the ${w} of her.`);
});
add("reply-0","Nell","radio","That’s your lamp on us, but that’s not my answer. Last flash first, Kit.");
add("reply-1","Iona","radio","You’re on her, but she’s not turning. That’s not her own signal backwards.");
// Everyone else on the air tonight.
add("solan","Solan","radio","Carra? Solan here, hove to outside. You’ve got the wrong boat, and the wrong tide. They all change channels when it turns. Which way was your pen going?");
add("office","Harbour office","radio","Harbour office. Keep off this channel, please, I’ve the launch waiting on it. You’ve the tide running the right way, Carra, but not the right height. Look at your pen again.");
add("dredger","Dredger","radio","This is the dredger, at the pier. There’s nobody called Moth here. You’ve lost your place on that plan, I think. Check your tide. Which way, and how high.");
add("forecast","Forecast","radio","Weather for small craft. North west, gale eight, rising severe gale nine. Rain, then squalls. Visibility poor. All small craft should be in harbour.");
add("chess-1","Keeper","radio","Rook to king’s bishop one. Your move, Davie.");
add("chess-2","Another keeper","radio","I’ve a light to mind, Hector. Give me a minute. Knight takes pawn.");
add("tape-kit","Kit","tape","Glass cleared for one supervised crossing. Leave the keepers on the island until I’m back.");
add("tape-vale","Vale","tape","We can’t pay another winter’s wages, Kit. Those two are coming off today.");
add("master-1","Nell","tape","Kit says the automatic light needs a second pair of eyes. I won’t sail without them.");
add("master-2","Vale","tape","Your sister signed the redundancy order herself. Ask her.");
add("master-3","Kit","tape","I won’t sign. Is Nell still downstairs?");
add("master-4","Vale","tape","Gone. She asked me to tell you there was no room for you on the boat.");
add("sent-beam","Nell","radio","Moth here. I see your lamp. We’ve cleared the Teeth. Kit, you can go outside now.");
add("sent-berth","Launch","radio","Launch to Carra. Three aboard. Moth is fast to the buoy. Your sister sends her regards.");
add("sent-tow","Launch","radio","Launch to Carra. Three aboard. The line’s parted on the stone. Sorry about the boat, Kit.");
add("late-berth","Launch","radio","Harbour to Carra. We couldn’t wait any longer for your lamp. The launch went out on our own bell. Three aboard, and Moth on the buoy.");
add("late-tow","Launch","radio","Harbour to Carra. We couldn’t wait any longer for your lamp. The launch went out on our own bell. Three aboard. Moth is gone.");

// Nell's letter, read over the last view of the Sound.
add("letter-berth","Nell","letter","Kit. I’d already said goodbye to her. Next time you can put the kettle on and I’ll do the sums.");
add("letter-witness","Nell","letter","Kit. The keepers left something at your door. Careful lifting it. That’s a great many jars of marmalade.");
add("letter-tape","Nell","letter","Kit. There’s a space beside my name in the new crossing book. I’ve left it blank until you can sign it yourself. No more messages through other people.");
add("letter-nell","Nell","letter","Kit. I heard you on the set, and for a second we were back in the kitchen, fighting over the dial. Bring your coat on Sunday. We’re going for a walk.");
add("letter-iona","Nell","letter","Kit. Iona told me you stayed on the line with her. She was frightened, and she’ll never say so. Thank you for doing that.");
add("letter-key","Nell","letter","I’ve left a key under the blue pot. Nell.");
add("letter-sums","Nell","letter","You can still do the sums. I’ll stand up front and point. Nell.");

export const said=(...ids)=>"“"+ids.map(id=>lines[id].text).join(" ")+"”";
// The opening call, in the order it is heard.
export const position=(c,caller)=>caller===0?["n-north-"+c.col,"n-west-"+c.row]:["i-plot","i-r-"+(c.col+c.row+1),"i-f-"+(c.col-c.row+3)];
export const callClips=(c,caller)=>caller===0?["n-hello",...position(c,0),"n-ask"]:["i-hello",...position(c,1),"i-ask"];
export const statementClips=(c,s)=>[`state-${s.caller}-${c.cause}`,"clerk-"+s.caller];
export const letterClips=(id,s)=>["letter-"+({6:"tape",7:"berth",8:"witness"}[id]??(s.caller===1?"iona":"nell")),s.seen.includes("keepsake")?"letter-sums":"letter-key"];
export const sentClip=s=>s.signal==="beam"?"sent-beam":(s.timeout?"late-":"sent-")+(s.secured?"berth":"tow");
// Which way the beam fell from Moth, for a player who missed.
export function wideClip(c,s){
  const at=c.chart.indexOf(s.sector),dx=at%3-c.col,dy=Math.floor(at/3)-c.row;
  return `wide-${s.caller}-`+(Math.abs(dx)>=Math.abs(dy)?dx>0?"east":"west":dy>0?"south":"north");
}
export const clipPath=id=>"assets/afterlight/voice/"+id+".mp3";
export const clips=Object.keys(lines);
export const bearing=(c,caller)=>said(...position(c,caller));
