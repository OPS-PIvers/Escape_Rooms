import {bearing,said} from "./voice.js";
import {calls,mooringPlan,sectorName} from "./case.js";
import {button,chart,primary,quote,row} from "./instruments.js";

// The witnesses can only report what they experienced. The timed exposures
// remain the independent evidence, even when somebody offers to take blame.
export function statement(c,s){
  return quote(said(`state-${s.caller}-${c.cause}`))+quote(said("clerk-"+s.caller))+
    row(button("hear:statement","Play the statement"))+
    "<aside>The statement can go with a signed finding at the public wire.</aside>";
}

function instructions(c,s){
  const [a,b]=mooringPlan(c);
  return s.caller===0?
    "“There’s one place we can leave Moth. From our square, one square "+a.name+" on the flood or one "+b.name+" on the ebb. Give the launch the sector on the bell set.”":
    "“I’ve got the launch’s orders here. From Moth’s square, go one square "+a.name+" on an odd number of feet, one "+b.name+" on an even number. Use the last pen mark. Give them that sector on the bell set.”";
}

// What the last of the dry cell was spent on.
export function addendum(c,s){
  if(s.request==="witness")return statement(c,s);
  if(s.request==="berth")return quote(instructions(c,s))+
    "<aside>Use the last tide reading and the pilot chart at the fog bell. A sheltered mooring gives the launch a chance to save Moth.</aside>";
  if(s.signal)return "<p>The set is dead.</p>";
  return `<p>The reserve cell has enough charge for one question. Ask for evidence for the inquiry, or find a way to save Moth if you need a tow.</p>
    <div class="stack">${button("ask:witness","Ask "+calls[s.caller]+" to go on record")}${button("ask:berth","Ask about sheltered moorings")}</div>
    <aside>You can come back to this any time before you signal.</aside>`;
}

export function requestPrompt(c,s,choice){
  const who=calls[s.caller];
  return (choice==="witness"?
    "<p>"+who+" can put a statement on tape. If you file it, the inquiry will hear it in full. You can still use the fog bell, but a tow will cost Nell her boat without a berth.</p>":
    "<p>"+who+" knows the mooring plan. A sheltered berth could save the boat on a tow. You can still file the photographs, but the radio won’t hold for a statement.</p>")+
    "<p>This uses the last of the receiver’s reserve. The signal lamp has its own power.</p>"+
    primary("request:"+choice,choice==="witness"?"Record the statement":"Get the mooring plan");
}

export function towPlan(c,s){
  const known=s.seen.includes("chart");
  return quote(instructions(c,s))+
    (known?chart(c,s.caller,s.plot,"berth",s.mooring):`<div class="instrument">
      <div class="inst-label" id="berths">Mooring · one square from Moth</div>
      <div class="sectors" role="group" aria-labelledby="berths">${c.chart.map((_,i)=>i).map(n=>button("berth:"+n,sectorName(n),"",`aria-pressed="${s.mooring===n}"`)).join("")}</div>
    </div><aside>The pilot chart hangs by the receiver, and the tide pen is under the lab window.</aside>`)+
    row(primary("secure","Ask for a berth"),button("abandon","Tow without one"));
}
