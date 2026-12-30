import {note} from "./letter.js";
import {bearing,said,lines,letterClips} from "./voice.js";
import {pages} from "./exhibits.js";
import {task,watchTime,struckTime,causes,letters,ending,proven} from "./case.js";
import {signals,paper,quote,button,row} from "./instruments.js";

export const names={
  "mov-locker":"Kit’s locker","mov-photo":"Locker photograph","mov-reel":"Master reel",
  feed0:"Immersion bath",feed1:"Immersion bath",feed2:"Immersion bath",
  clock:"Station clock",wash:"Wash basin","mov-focus":"Fine focus","mov-slide":"Glass chip",scope:"Bench microscope", bath:"Immersion bath", rack:"Witness tubes", glassware:"Calibration flasks",
  slides:"Spare slides",tasklight:"Angle lamp",brief:"For Kit Ross",pencil:"Grease pencils",
  "mov-tray":"Exposure drawer","mov-film":"Film packet",tide:"Tide recorder",rolls:"Chart rolls",
  telescope:"Survey telescope",window:"The Sound",radio:"Coastal receiver",tape:"Reel recorder",
  chart:"Pilot chart",headset:"Headphones",schedule:"Band plan",index:"Glass index",cabinet:"Reference cabinet",
  optics:"Optical interlock",insert:"Reference socket",service:"Service sheet",door:"Projection door",
  notice:"Watch orders",lifering:"Cork lifebuoy",lockers:"Staff lockers",keepsake:"Locker photograph",
  viewer:"Negative reader",negative:"Contact sheet",signal:"Signal lamp",report:"Public wire",
  bell:"Fog bell",exit:"Outer gallery",basket:"Watch ring",
  desk:"Laboratory island",west:"Receiver bench",east:"Photometry bench",tidebase:"Recorder cabinet",
  gallery:"Projection room",wirebase:"Wire table",
  polar:"Strain viewer","mov-shades":"Dark glasses","mov-ring":"Strain viewer","mov-tune":"Coastal receiver",polarlamp:"Strain viewer",keypress:"Key press","mov-crank":"Key press","mov-trialkey":"Key press","mov-sealwhole":"Key press","mov-sealbroken":"Key press",register:"Key day sheet",
  telephone:"Harbour telephone",receiver:"Harbour telephone",stool:"Lab stool",oilskins:"Oilskins and boots",extinguisher:"Fire extinguisher",
};
for(const c of letters)names["mov-"+c]=names["mov-glass"+c]="Drawer "+c;
for(let i=0;i<5;i++)names["mirror"+i]="Mirror "+(i+1);
for(let i=0;i<4;i++)names["frame"+i]="Contact sheet";
for(let i=0;i<3;i++){names["wheel"+i]="Kit’s locker";names["filter"+i]="Witness tubes";names["gel"+i]="Negative reader"}
names["mov-held"]="Strain viewer";
export const descriptions={
  brief:()=>paper("13:25 • left under the lamp",`<div class="hand">${note.map(lines=>"<p>"+lines.join(" ")+"</p>").join("")}</div>`),
  clock:(s,c)=>paper("Station log • beside the clock",`<p class="flash">${watchTime(s)} GMT</p>
    <table><tr><td><b>${struckTime(c)}</b></td><td>Lightning on the tower. Surge on the mains.</td></tr>
    <tr><td><b>16:20</b></td><td>Tower light will not answer. Tide pen lifted. Watch handed to K. Ross.</td></tr></table>`),
  wash:()=>"<p>An open drain, the plug on a chain. The station cuts the water when the storm shutters fall. A cold tap clicks once in the pipe.</p><p>One of Nell’s glass-cutting wheels is still wet. The glass chip should be on the stage of the microscope.</p>",
  notice:()=>paper("Storm order • duty technician",`<p>If the <b>tower light</b> fails, light the boat home with the <b>signal lamp</b> in Projection. Storm bolts stay shut until you do.</p>
    <p>1. Raise the boat on the coastal set. Plot her on the wall chart.</p>
    <p>2. Every lens has its maker’s bubbles in the rim. Read the chip, find its twin and light both test cells in Photometry. That opens Projection.</p>
    <p>3. Answer her six flashes <b>in reverse order</b>. The fog bell calls a tow if you can’t send a light.</p>
    <p>File evidence by public wire first. The relay has one charge.</p>`),
  service:()=>paper("Maintenance • tower light",`<p>If the beam wanders, look for one of three faults. The control camera takes the lens every four minutes.</p><p><b>Glass fault</b>: a forked crack opens as the lens warms. Stress from the pour starts it. The spare shows the same stress between polarisers.</p><p><b>Manual inversion</b>: the index triangle turns point down. Two turns of the timed cam hold the mount upright. A third carries it over about three hours later. The fitter seals the crank.</p><p><b>Trial override</b>: the two contacts beside the lens join. Only the trial key can close them.</p><p class="hand">Fitter: N. Ross. Glass signed off by K. Ross.</p>`),
  tape:()=>`<div class="micro">This morning, 10:40 · A chair scrapes</div>`+quote("Kit. "+said("tape-kit"))+
    `<div class="micro">12:55 · Another voice, close to the machine</div>`+quote("Vale. "+said("tape-vale"))+
    "<p>The tape runs on in silence. Someone has cut away the last six minutes. In the hiss you can just make out a boat engine starting.</p>",
  keepsake:()=>paper("On the back • 1964",`<p class="hand">When we have a boat, Kit can do the sums and I’ll stand up front and point at things.</p><p class="hand">We’ll call her Moth. She’ll always come to a light.</p>`),
  lockers:()=>"<p>Your name is still between Nell’s and Iona’s. A little picture is pinned above the three wheels on your locker.</p>"+button("photo","Turn over the picture"),
  window:()=>"<p>The lighthouse vanishes between gusts. Below this window the float of the tide recorder knocks against its shaft.</p>",
  glassware:()=>"<p>Thin coats of dye cling to the meniscus. Each flask has a different neck, but all are graduated in the same hand. These are retained standards. The matched fluids feed the three narrow tubes beside the microscope.</p>",
  rack:()=>"<p>Seven witness samples, one from every pour of lighthouse glass. You used to take two from the last pour and leave the spare at Nell’s place. One survives in the bath.</p>",
  slides:()=>"<p>A dozen coloured reference slips and a spare. One has a freshly chipped edge. The clip at the microscope already holds the damaged corner. A tiny V is cut in one end to tell you which way to read it.</p>",
  tasklight:()=>"<p>A crescent of chipped paint inside the shade. The bulb is hot. It has been burning since Nell set that clipboard down at dinner time.</p>",
  pencil:()=>"<p>The red one is Nell’s. The yellow one belongs to you. Both sharpened with a knife, always flat on one side so they won’t roll off the table at sea.</p>"+button("journal","Write in field book"),
  rolls:()=>"<p>Yesterday’s tide traces, wound tight. Today’s is still on the instrument beside them.</p>",
  headset:()=>"<p>Salt has stiffened the cable. The jack is broken off in the set, so every word will come through the loudspeaker.</p>",
  lifering:()=>"<p>Three names under the new paint. Every time the station changes hands somebody paints the new name on top. The cork inside is still sound.</p>",
  desk:()=>"<p>The island is for testing optical glass. A brass label marks a shallow drawer under the clipboard. The larger cupboards below are bolted for sea weather.</p>",
  west:()=>"<p>Cables under the worktop join the receiver to a single dry cell. The band plan lies between the radio and the tape deck.</p>",
  east:()=>"<p>The bench is vibration isolated. Six drawers of reference glass and a duplex mirror board share the same heavy base.</p>",
  tidebase:()=>"<p>The cabinet surrounds a shaft cut through the rock. A float at the bottom marks the height of the water on the paper drum above.</p>",
  polar:(s,c)=>pages.polar(c,s),keypress:(s,c)=>pages.keypress(c),register:(s,c)=>pages.register(c),
  telephone:()=>"<p>No tone. The harbour line went down with the first gust. You can hear wind in it, a long way off.</p>",
  stool:()=>"<p>Three bright scrapes on the slate, a hand’s width apart. Nell never could sit still.</p>",
  oilskins:()=>"<p>Your oilskin, still running water from the walk in along the gallery. The wet prints across the floor are yours too. Nell’s hook is empty.</p>",
  extinguisher:()=>"<p>Inspected in March. Iona’s initials on the tag, and a pressed daisy tucked behind it.</p>",
  "mov-shades":()=>"<p>Iona’s dark glasses, left sitting on the telescope’s finder as if it had a nose. Look through them at the wet slate and the glare goes out, as if somebody had wiped it. Tilt your head and it comes back.</p><p>You put them in your top pocket.</p>",
  wirebase:()=>"<p>The wire runs straight to the harbour office. Vale cannot edit a sheet once it leaves the machine.</p>",
};

export function call(c,s,interactive=false){
  const k=s.caller===0?"n":"i";
  return quote(said(k+"-hello"))+quote(bearing(c,s.caller))+quote(said(k+"-ask"))+signals(c,s)+
    (interactive?row(button("replay","Play the call"),button("listen","Hear the flashes")):"");
}

export const endings=[
  ["The long tow","A harbour launch answers the bell. All three come over the side one by one. The towline parts where it rubs against the stone, and Moth goes with it. At low water you find Moth’s painted name in a pool, still joined to the little brass cleat."],
  ["A private light","Moth slips into harbour with three people on deck. The harbour clerk writes WEATHER across the blank report. By Monday, Vale is ordering another light to the same specification. Nell asks you for the negative. You have to decide whether you can trust each other with it."],
  ["The wrong name","The three arrive safely. Your report arrives first. By the time the next test fails, a fitter has lost a week’s wages dismantling the wrong part. The harbour clerk sends you the film in a plain envelope. On it, one word in pencil. Again."],
  ["A flaw in the pour","The beam brings Moth in. By breakfast all seven lenses from the pour are back on the bench. Between the polarisers the same fork of colour runs through every one. The stamp on each certificate is yours. You sign the recall with the same pen."],
  ["Point down","Moth answers your flashes and makes the channel. Nell gives up her fitter’s ticket at the hearing. She says she went back and gave the cam one more turn, to buy the keepers a tide. You sit beside her for the whole of it."],
  ["On the public record","Moth comes in on the last of your light. A clerk pins the strip to the public board before Vale is out of his chair. The bridge on the test contacts is unmistakable. Two keepers go back to work on Monday. This time the trial has witnesses."],
  ["Both sides of the tape","Moth ties up at the stone steps. In the harbour office, the clerk threads your reel. Neither of you moves when it ends. Then Nell rewinds it and puts a pencil through the hub, the way you used to do on long crossings. “We could have asked each other,” she says."],
  ["The winter mooring","The launch takes all three aboard. At dawn you and Nell walk down to the sheltered buoy. Moth is there, stern towards the wind. A tin mug is still wedged in the scuppers. Nell empties the rain out of it and asks whether you take milk."],
  ["A watch of two","The crew make harbour under your light. At the hearing the clerk plays the statement twice. On Monday, two scratched brass nameplates reappear beside the tower door. When the new trial begins, one keeper watches the sea while the other watches the machine."],
  ["Not proven","Moth comes in under your light and your finding goes in under your name. Vale’s lawyer reads it out slowly. A mark on a film, he says, and nothing from the station to say how it got there. The clerk has no choice. He writes NOT PROVEN across the page in a neat round hand. Nell reads it twice. “You were right, though,” she says. “I know,” you say. “That’s the worst of it.”"],
];
// The words on the page are the words Nell reads.
const letterText=ids=>ids.map(id=>lines[id].text).join(" ").replace(/^Kit\. /,"Kit,<br>").replace(/ Nell\.$/,"<br>— Nell");
export function epilogue(c,s){
  const id=ending(c,s), [title,story]=endings[id], letter=letterClips(id,s);
  const wire=s.signal==="bell"&&s.finding!==null?(s.finding!==c.cause?"The inquiry rejects your finding.":proven(c,s)?"The inquiry upholds your finding.":"The inquiry records your finding as not proven."):"";
  const detail=id===6||id===8?["All seven lenses go back to the works. You sign the recall together.","Nell testifies about the inverted mount. You testify about the pressure to sail. Her ticket is suspended for a month, then restored.","The trial circuit is sealed for the inquiry. Two keepers are reinstated."][c.cause]:s.attach?"The master is heard at the inquiry.":"";
  const voice=s.statement?(s.caller===0?"Nell":"Iona")+" comes in person to sign the transcript.":"";
  const threat=!s.beats?.includes("vale")||s.signal==="bell"&&s.finding===null?"":s.finding===null?"Vale’s wire is still folded in your coat pocket. You don’t throw it away.":s.finding===c.cause&&proven(c,s)?"Vale’s wire is read into the record beside your finding.":"Vale’s wire is never mentioned again.";
  const late=s.timeout?"The harbour launch went out without your signal. It reached them with minutes to spare.":"";
  const board=s.boardRead?"Up in the lab the sodium lamp still burns in the window corner. Nell stands a long time in front of the board she painted at nine years old. “It still works,” she says.":"";
  return [title,(late?`<p>${late}</p>`:"")+`<p>${story}</p>`+([wire,detail,voice,threat].filter(Boolean).length?`<p>${[wire,detail,voice,threat].filter(Boolean).join(" ")}</p>`:"")+
    (board?`<p>${board}</p>`:"")+
    paper("Postmarked Stornoway • 24 November",`<p class="hand">${letterText(letter)}</p>`)+
    (s.played?"":"<aside>Six minutes are still missing from the tape beside the radio. Nobody has opened the middle locker since the day you left.</aside>")+
    `<div class="line micro">Ending ${id+1} of ${endings.length} · ${s.signal==="bell"?"Fog bell":"Signal lamp"}</div>
    <aside>${s.finding===null?"No report":causes[s.finding]} · ${s.caller===null?"no":s.caller===0?"Moth":"Tower"} line · ${Math.floor(s.elapsed/60)} min on watch · ${Object.values(s.hints).reduce((n,v)=>v+n,0)} hints</aside>`];
}

// Radio and wire traffic that arrives while you work. Each beat fires once,
// when you put an instrument away after its condition first holds, and is
// kept in the field book. Nell is aboard Moth with the two keepers being
// taken off, Angus and young Ewan. Iona is the third keeper, still in the
// tower. "open" is the call that starts the watch.
const wire=s=>"HARBOUR OFFICE "+(s.wired||watchTime(s))+" · DIRECTOR VALE TO CARRA · TOWER LIGHT FAILED IN WEATHER STOP NO FURTHER REPORT REQUIRED STOP ANY STATEMENT FROM THE STATION COMES THROUGH ME STOP THINK OF YOUR SISTER’S TICKET STOP";
const line=s=>s.caller===0?"Moth":"Tower",on=s=>s.caller!==null,had=(s,id)=>s.beats.includes(id);
export const beats=[
  {id:"open",when:()=>false,from:()=>"Moth",clip:()=>"open"},
  {id:"lamp",when:s=>on(s)&&s.matched,from:line,clip:s=>"lamp-"+s.caller},
  {id:"window",when:s=>on(s)&&s.sighted,from:line,clip:s=>"window-"+s.caller},
  {id:"near",when:s=>on(s)&&s.glass&&(had(s,"lamp")||had(s,"window")),from:line,clip:s=>"near-"+s.caller},
  {id:"door",when:s=>on(s)&&s.aligned&&!s.developed,from:line,clip:s=>"door-"+s.caller},
  {id:"vale",when:s=>s.developed||s.aligned&&(had(s,"door")||!on(s)),from:()=>"Harbour wire",text:wire},
  {id:"film",when:s=>on(s)&&s.developed&&had(s,"vale"),from:line,clip:(s,c)=>`film-${s.caller}-${c.cause}`},
  {id:"close",when:s=>on(s)&&s.proof>=0&&had(s,"film"),from:line,clip:s=>"close-"+s.caller},
];
export const valeToast="The wire machine in Projection chatters out a message. It’s in your field book.";
export function radioLog(s,c){
  return beats.filter(b=>s.beats.includes(b.id)).map(b=>b.text?
    paper("Teleprinter · "+b.from(s),`<p class="wire">${b.text(s)}</p>`):
    `<div class="micro">${b.from(s)}</div>`+quote(said(b.clip(s,c)))).join("");
}
// The line under the watch: what to do now, in a breath.
export const goals={
  radio:"Answer Moth on the coastal receiver",
  telescope:"Find Moth through the survey telescope",
  bath:"Identify the lens that opens Projection. Start by making its chip vanish in the bath",
  scope:"Read the chip under the microscope",
  index:s=>s.fitted?"The beam comes apart. Wrong lens. Find the chip’s true twin in the six drawers":"Find its twin in the six drawers",
  optics:"Fit the lens and turn the mirrors to open Projection",
  signal:s=>!s.film?"The film from the tower camera is in the drawer under the lab clipboard. Or light Moth home now":!s.developed?"Print the film in Projection, or light Moth home now":s.finding===null?"Name the fault at the public wire, or light Moth home now":"Light Moth home with the signal lamp",
  outside:"Follow the yellow lines out to the rail",
  end:"",
};
export const goalFor=(s,c)=>{const g=goals[task(s,c)]||"";return typeof g==="function"?g(s):g};
