import {addendum} from "./rescue.js";
import {note} from "./letter.js";
import {bearing,said} from "./voice.js";
import {pages} from "./exhibits.js";
import {task,watchTime,causes,letters,ending,proven} from "./case.js";
import {signals,paper,quote,button,row} from "./instruments.js";

export const names={
  "mov-locker":"Kit’s locker","mov-photo":"Locker photograph","mov-reel":"Master reel",
  feed0:"Immersion bath",feed1:"Immersion bath",feed2:"Immersion bath",
  clock:"Station clock",wash:"Wash basin","mov-focus":"Fine focus","mov-slide":"Pilot glass",scope:"Bench microscope", bath:"Immersion bath", rack:"Witness tubes", glassware:"Calibration flasks",
  slides:"Spare slides",tasklight:"Angle lamp",brief:"For Kit Ross",pencil:"Grease pencils",
  "mov-tray":"Exposure drawer","mov-film":"Film packet",tide:"Tide recorder",rolls:"Chart rolls",
  telescope:"Survey telescope",window:"The Sound",radio:"Coastal receiver",tape:"Reel recorder",
  chart:"Pilot chart",headset:"Headphones",schedule:"Band plan",index:"Glass index",cabinet:"Reference cabinet",
  optics:"Optical interlock",insert:"Reference socket",service:"Service sheet",door:"Projection door",
  notice:"Watch orders",lifering:"Cork lifebuoy",lockers:"Staff lockers",keepsake:"Locker photograph",
  viewer:"Negative reader",negative:"Contact sheet",signal:"Pilot light",report:"Public wire",
  bell:"Fog bell",exit:"Outer gallery",basket:"Watch ring",
  desk:"Laboratory island",west:"Receiver bench",east:"Photometry bench",tidebase:"Recorder cabinet",
  gallery:"Projection room",wirebase:"Wire table",
  polar:"Strain viewer",polarlamp:"Strain viewer",keypress:"Key press","mov-crank":"Key press","mov-trialkey":"Key press","mov-sealwhole":"Key press","mov-sealbroken":"Key press",register:"Key day sheet",
  telephone:"Harbour telephone",receiver:"Harbour telephone",stool:"Lab stool",oilskins:"Oilskins and boots",extinguisher:"Fire extinguisher",
};
for(const c of letters)names["mov-"+c]=names["mov-glass"+c]="Drawer "+c;
for(let i=0;i<5;i++)names["mirror"+i]="Mirror "+(i+1);
export const descriptions={
  brief:()=>paper("15:58 • left under the lamp",`<div class="hand">${note.map(lines=>"<p>"+lines.join(" ")+"</p>").join("")}</div>`),
  clock:s=>paper("Greenwich Mean Time",`<p class="flash">${watchTime(s)}</p><p>16:20 · Automatic pilot will not answer. Tide pen lifted. Watch handed to K. Ross.</p><aside>The tide trace ends at handover. Take all the time you need to read it.</aside>`),
  wash:()=>"<p>An open drain, the plug on a chain. The station cuts the water when the storm shutters fall. A cold tap clicks once in the pipe.</p><p>One of Nell’s glass-cutting wheels is still wet. The glass chip should be on the stage of the microscope.</p>",
  notice:()=>paper("Storm order • duty technician",`<p>The tower can’t close the faulty light. Storm bolts stay engaged until a pilot signal or a recall is sent.</p><p>1. Receive the stranded boat’s position on the coastal set. Plot it on the wall chart.</p><p>2. Every lens carries its maker’s pattern of bubbles in the rim. Read the chip at the microscope, find its twin and use that to align both test cells in Photometry. This releases Projection.</p><p>3. Reply to the boat’s six flashes <b>in reverse order</b>. A reply keyed by hand overrides the automatic pilot. The fog bell calls a tow if a beam is impossible.</p><p>File any evidence by public wire before signalling. The relay has one charge.</p>`),
  service:()=>paper("Maintenance • pilot assembly",`<p>If the beam wanders, look for one of three faults. The control camera takes the lens every four minutes.</p><p><b>Glass fault</b>: a forked crack opens as the lens warms. Stress from the pour starts it, and the spare will show the same stress between polarisers.</p><p><b>Manual inversion</b>: the white index triangle turns point down. Two turns of the timed cam hold the mount upright. A third carries it over about fifteen minutes later. The fitter seals the crank after setting it.</p><p><b>Trial override</b>: the two contacts beside the lens are joined. Only the trial key can close that circuit.</p><p class="hand">Fitter: N. Ross. Glass signed off by K. Ross.</p>`),
  tape:()=>`<div class="micro">16:01 · A chair scrapes</div>`+quote("Kit. "+said("tape-kit"))+
    `<div class="micro">16:03 · Another voice, close to the machine</div>`+quote("Vale. "+said("tape-vale"))+
    "<p>The tape runs on in silence. Someone has cut away the last six minutes. In the hiss you can just make out a boat engine starting.</p>",
  keepsake:()=>paper("In the locker • 1964",`<p class="letter">An old print of a ship under sail. On the back, two lines of schoolgirl handwriting.</p><p class="hand">When we have a boat, Kit can do the sums and I’ll stand up front and point at things.</p><p class="hand">We’ll call her Moth. She’ll always come to a light.</p>`),
  lockers:()=>"<p>Your name is still between Nell’s and Iona’s. A little picture is pinned above the three wheels on your locker.</p>"+button("photo","Turn over the picture"),
  window:()=>"<p>The lighthouse vanishes between gusts. Below this window the float of the tide recorder knocks against its shaft.</p>",
  glassware:()=>"<p>Thin coats of dye cling to the meniscus. Each flask has a different neck, but all are graduated in the same hand. These are retained standards. The matched fluids feed the three narrow tubes beside the microscope.</p>",
  rack:()=>"<p>Seven witness samples, one from every pour of pilot glass. You used to take two from the last pour and leave the spare at Nell’s place. One survives in the bath.</p>",
  slides:()=>"<p>A dozen coloured reference slips and a spare. One has a freshly chipped edge. The clip at the microscope already holds the damaged corner. A tiny V is cut in one end to tell you which way to read it.</p>",
  tasklight:()=>"<p>A crescent of chipped paint inside the shade. The bulb is hot. It has been burning since Nell set that clipboard down.</p>",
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
  oilskins:()=>"<p>Your duffel is under there somewhere, bone dry. Nell has hung a spare oilskin over it, too small for you and still damp at the cuffs.</p>",
  extinguisher:()=>"<p>Inspected in March. Iona’s initials on the tag, and a pressed daisy tucked behind it.</p>",
  wirebase:()=>"<p>The wire runs straight to the harbour office. Vale cannot edit a sheet once it leaves the machine.</p>",
};

export function call(c,s,interactive=false){
  const k=s.caller===0?"n":"i";
  return quote(said(k+"-hello"))+quote(bearing(c,s.caller))+signals(c,s)+quote(said(k+"-ask"))+
    (interactive?row(button("replay","Play the call again"),button("listen","Hear the flashes")):"")+addendum(c,s,interactive);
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
export function epilogue(c,s){
  const id=ending(c,s), [title,story]=endings[id];
  const wire=s.signal==="bell"&&s.finding!==null?(s.finding!==c.cause?"The inquiry rejects your finding.":proven(c,s)?"The inquiry upholds your finding.":"The inquiry records your finding as not proven."):"";
  const letter=id===7?"I’d already said goodbye to her. Next time you can put the kettle on and I’ll do the sums.":id===8?"The keepers left something at your door. Careful lifting it. That’s a great many jars of marmalade.":id===6?"There’s a space beside my name on the new crossing book. I’ve left it blank until you can sign it yourself. No more messages through other people.":s.caller===0?"I heard you on the set and for a second we were back in the kitchen, fighting over the dial. Bring your coat on Sunday. We’re going for a walk.":"Iona told me you stayed on the line with her. She was frightened and she’ll never say so. Thank you for doing that.";
  const detail=id===6||id===8?["All seven lenses go back to the works. You sign the recall together.","Nell testifies about the inverted mount. You testify about the pressure to sail. Her ticket is suspended for a month, then restored.","The trial circuit is sealed for the inquiry. Two keepers are reinstated."][c.cause]:s.attach?"The master is heard at the inquiry.":"";
  const secret=s.seen.includes("keepsake")?"You can still do the sums. I’ll stand up front and point.":"I’ve left a key under the blue pot.";
  const voice=s.statement?(s.caller===0?"Nell":"Iona")+" comes in person to sign the transcript.":"";
  const threat=!s.beats?.includes("vale")||s.signal==="bell"&&s.finding===null?"":s.finding===null?"Vale’s wire is still folded in your coat pocket. You don’t throw it away.":s.finding===c.cause&&proven(c,s)?"Vale’s wire is read into the record beside your finding.":"Vale’s wire is never mentioned again.";
  const late=s.timeout?"The harbour launch went out without your signal. It reached them with minutes to spare.":"";
  return [title,(late?`<p>${late}</p>`:"")+`<p>${story}</p>`+([wire,detail,voice,threat].filter(Boolean).length?`<p>${[wire,detail,voice,threat].filter(Boolean).join(" ")}</p>`:"")+
    paper("Postmarked Stornoway • 24 November",`<p class="hand">Kit,<br>${letter} ${secret}<br>— Nell</p>`)+
    (s.seen.includes("tape")?"<aside>The two keepers request a copy of your original recorded objection. You make them one each.</aside>":"")+
    `<div class="line micro">Ending ${id+1} of ${endings.length} · ${s.signal==="bell"?"Recall":"Pilot beam"}</div>
    <aside>${s.finding===null?"No report":causes[s.finding]} · ${s.caller===0?"Moth":"Tower"} line · ${Math.floor(s.elapsed/60)} min on watch · ${Object.values(s.hints).reduce((n,v)=>v+n,0)} hints</aside>`];
}

// Radio and wire traffic that arrives while you work. Each beat fires once,
// when you put an instrument away after its condition first holds, and is
// kept in the field book. Nell is aboard Moth with the two keepers being
// taken off, Angus and young Ewan. Iona is the third keeper, ashore in the
// tower. "open" is the call that starts the watch.
const wire=s=>"HARBOUR OFFICE "+(s.wired||watchTime(s))+" · DIRECTOR VALE TO CARRA · LIGHT FAILED IN WEATHER STOP NO FURTHER REPORT REQUIRED STOP ANY STATEMENT FROM THE STATION COMES THROUGH ME STOP THINK OF YOUR SISTER’S TICKET STOP";
export const beats=[
  {id:"open",when:()=>false,from:()=>"Moth",clip:()=>"open"},
  {id:"lamp",when:s=>s.caller!==null&&s.matched,from:s=>s.caller===0?"Moth":"Tower",clip:s=>"lamp-"+s.caller},
  {id:"vale",when:s=>s.developed,from:()=>"Harbour wire",text:wire},
  {id:"window",when:s=>s.caller!==null&&s.sighted,from:s=>s.caller===0?"Moth":"Tower",clip:s=>"window-"+s.caller},
  {id:"film",when:s=>s.caller===0&&s.developed&&s.beats.includes("vale"),from:()=>"Moth",clip:()=>"film"},
];
export const valeToast="The wire machine in Projection chatters out a message. It’s in your field book.";
export function radioLog(s){
  return beats.filter(b=>s.beats.includes(b.id)).map(b=>b.text?
    paper("Teleprinter · "+b.from(s),`<p class="wire">${b.text(s)}</p>`):
    `<div class="micro">${b.from(s)}</div>`+quote(said(b.clip(s)))).join("");
}
// The line under the watch: what to do now, in a breath.
export const goals={
  radio:"Answer Moth on the coastal receiver",
  telescope:"Find Moth through the survey telescope",
  bath:"Identify the lens that opens Projection. Start by making its chip vanish in the bath",
  scope:"Read the chip under the microscope",
  index:"Find its twin in the six drawers",
  optics:"Fit the lens and turn the mirrors to open Projection",
  signal:s=>s.finding===null?"Light Moth home, or first print the film and find out what went wrong":"Light Moth home from Projection",
  outside:"Follow the yellow lines out to the rail",
  end:"",
};
export const goalFor=s=>{const g=goals[task(s)]||"";return typeof g==="function"?g(s):g};
