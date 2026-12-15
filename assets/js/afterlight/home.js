import {causes} from "./case.js";
import {canSpeak,marks,registered} from "./plate.js";
import {button,primary,quote,row,paper} from "./instruments.js";

const memories={
  HOME:"A light in the kitchen window. You used to look for it long before the ferry turned the point.",
  MOTH:"The name you painted on a biscuit tin before either of you could swim. Four letters. Just enough room.",
  KITE:"Your first distress signal. A bedsheet over the school roof. Nell came to get you with a ladder.",
  ROSS:"The word both of you had to write out a hundred times after the lamp went through the window.",
  STAR:"You promised to name a star after one another. Years later you found you had both picked the same one.",
  TIDE:"Your father kept a tide table under the clock. Nell used it to work out how late the two of you could stay out.",
};
export const privateOptions={
  steps:"Ask her to meet you on the steps",
  sheet:"Tell her what you put on the wire",
  tape:"Tell her you heard the missing recording",
};

export function photograph(s){
  if(s.card)return "<aside>The square of etched glass is "+(s.mounted?"in the private lamp.":"in your field book. Take it to the gallery rail when the storm door opens.")+"</aside>";
  return '<p>A thin square of smoked glass is taped to the back. A line of fresh pencil runs round it.</p>'+
    quote("“I left my half in the little lamp on the rail. Turn yours until the notches and the dots meet. If you see our word, I’m looking back.”")+
    primary("pocket","Take the glass square");
}

function exchange(c,s,channel){
  if(channel==="sheet"){
    if(s.signal==="transit")return ["“The wire was busy holding the lights. My draft says "+causes[s.finding].toLowerCase()+". Will you read it first?”","“Leave the envelope open. I’ll bring the pen.”"];
    const reply=s.finding!==c.cause?"“Wait. Keep the print. Please.”":
      s.finding===1?"“I’ll go in with you.”":s.finding===2?"“Make a second copy.”":"“Get the other six back.”";
    return ["“I signed it. "+causes[s.finding]+". I wanted you to hear it from me.”",reply];
  }
  if(channel==="tape"){
    return [s.attach&&s.signal!=="transit"?"“I sent the recording. You should hear my side from me. I never signed the redundancy order.”":"“I heard both sides. I thought you’d left me. Can we listen together?”",
      "“I was downstairs, Kit. I waited till they locked the door.”"];
  }
  return ["“Will you meet me on the steps? Just us.”",s.signal==="bell"&&!s.secured?
    "“Bring dry socks. I’ve lost everything else.”":"“Bottom step. I’ll save you a seat.”"];
}

export function confirmation(c,s,channel){
  const [line]=exchange(c,s,channel);
  return quote(line)+"<p>The harbour has your decision. This message goes to Nell alone. The lamp has room for one reply before the boat passes the headland.</p>"+
    primary("sendHome:"+channel,"Key the private message");
}

export function lantern(c,s){
  const key=c.privatePlate;
  const face='<canvas width="640" height="640" class="glass-plate" aria-label="Two etched plates over the lamp. Alignment marks are described below."></canvas>';
  if(!s.card)return "<p>The smaller lamp has a slot for a square of glass. Two sets of initials are scratched into the catch. K.R. and N.R.</p>"+
    "<aside>Look behind the photograph on Kit’s locker. The storm doors will stay open.</aside>";
  if(!s.mounted)return quote("“If you see our word, I’m looking back.”")+
    "<p>The square from the back of the photograph fits this gate. As children you and Nell used it to spot each other’s light in a harbour full of boats.</p>"+
    primary("mount","Slip the etched glass into the lamp");
  if(s.privateLine){
    const [line,answer]=exchange(c,s,s.privateLine);
    return '<div class="micro">Your lamp</div>'+quote(line)+
      '<div class="micro">'+(s.signal==="bell"?"Harbour launch":"Moth")+' · a light at the stern</div>'+quote(answer)+
      "<p>One last spark. The headland cuts her off. Pull the watch ring beside this lamp when you’re ready.</p>";
  }
  if(!registered(key,s))return '<p>Turn the glass to match both brass outlines. Flipping swaps the faces of the glass.</p>'+
    face+row(button("turnPlate","Turn ¼ clockwise"),button("flipPlate","Flip over"))+
    '<div class="alignment"><p><b>Brass</b> · '+marks(key)+'</p><p><b>Glass</b> · '+marks(s)+'</p></div>'+
    '<aside>The two patterns will make a word when the light passes through.</aside>';
  const choices=Object.entries(privateOptions).filter(([k])=>canSpeak(key,s,k));
  return face+'<div class="micro">Registered · '+key.word+'</div><p>'+memories[key.word]+'</p>'+
    "<p>A light answers twice. Nell has seen your mark.</p>"+
    '<div class="stack">'+choices.map(([id,text])=>button("personal:"+id,id==="sheet"&&s.signal==="transit"?"Tell her about your unsent draft":text)).join("")+'</div>'+
    '<aside>You can also leave the lamp unanswered and pull the watch ring.</aside>';
}

// A personal reply can sit alongside every rescue, including a lost boat.
// It cannot undo a finding or put a private recording on the public wire.
export function afterword(c,s){
  if(!s.privateLine)return "";
  let line;
  if(s.privateLine==="tape")line=s.attach&&s.signal!=="transit"?
    "We heard your voice in a room full of people. On Sunday let’s hear it again in my kitchen. Just us.":
    "Bring the reel on Sunday. I’ll tell you what happened downstairs. You can tell me what happened up here.";
  if(s.privateLine==="steps")line=s.signal==="bell"&&!s.secured?
    "Thank you for the socks. I lost the boat. I found you sitting in the rain with a pair of my old socks. Both things are true.":
    "I’d forgotten the tide covers that bottom step. My coat is still wet. Same time Sunday?";
  if(s.privateLine==="sheet")line=s.signal==="transit"?"We spent all morning on that one page. I found your red pencil in my pocket on the ferry. You can have it back on Sunday.":s.finding!==c.cause?
    "I’ve asked for the print. I think you’ve made a mistake. The fact you told me yourself is why I’m writing.":
    s.finding===1?"Hearing my name hurt. Then I saw you waiting outside. Thank you for waiting.":
    "Two copies. One in the harbour office and one in the biscuit tin. You remember where.";
  return paper("Postmarked Stornoway • 24 November",'<p class="hand">Kit,<br>'+line+"<br>— Nell</p>"+
    '<span class="stamp">On the flap in red pencil · '+c.privatePlate.word+'</span>');
}
