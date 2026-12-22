import {bearing,said} from "./voice.js";
import {calls,mooringPlan,sectorName} from "./case.js";
import {button,chart,primary,quote,row,tide} from "./instruments.js";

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

export function addendum(c,s,interactive=false){
  if(s.request==="witness")return statement(c,s);
  if(s.request==="berth")return quote(instructions(c,s))+
    "<aside>Use the final tide reading and the pilot chart at the fog bell. A sheltered mooring gives the launch a chance to save Moth.</aside>";
  if(!interactive||s.signal)return "";
  return `<div class="line micro">One last transmission</div>
    <p>The reserve cell has enough charge for one question. Ask for evidence for the inquiry, or find a way to save Moth if you need a tow.</p>
    <div class="stack">${button("ask:witness","Ask "+calls[s.caller]+" to go on record")}${button("ask:berth","Ask about sheltered moorings")}</div>
    <aside>You can come back before signalling.</aside>`;
}

export function requestPrompt(c,s,choice){
  const who=calls[s.caller];
  return (choice==="witness"?
    "<p>"+who+" can put a statement on tape. If you file it, the inquiry will hear it in full. You can still use the fog bell, but a tow will cost Nell her boat without a berth.</p>":
    "<p>"+who+" knows the mooring plan. A sheltered berth could save the boat on a tow. You can still file the photographs, but the radio won’t hold for a statement.</p>")+
    "<p>This uses the last of the receiver’s reserve. The pilot light has its own power.</p>"+
    primary("request:"+choice,choice==="witness"?"Record the statement":"Get the mooring plan");
}

export function towPlan(c,s){
  return quote(instructions(c,s))+
    `<div class="instrument">
      <div class="inst-label">Mooring sector · one square from Moth</div>
      <div class="doses">${c.chart.map(n=>button("berth:"+n,sectorName(n),"",`aria-pressed="${s.mooring===n}"`)).join("")}</div>
    </div>`+
    row(primary("secure","Request a berth"))+
    `<details><summary>Position report</summary>${quote(bearing(c,s.caller))}</details>
     ${s.seen.includes("chart")?`<details><summary>Pilot chart</summary>${chart(c,s.caller,s.plot)}</details>`:"<aside>Check the wall chart at Reception.</aside>"}
     ${s.seen.includes("tide")?`<details><summary>Last tide</summary>${tide(c)}</details>`:"<aside>Check the recorder at the window.</aside>"}`+
    button("abandon","Call the tow without a berth");
}
