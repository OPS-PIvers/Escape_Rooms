import {coupleLens} from "./eyepiece.js";
import {handbook} from "./briefing.js";
import {hasInspection,followsVessel} from "./physical.js";
import {comparator,slideBox} from "./comparator.js";
import {sectors} from "./instruments.js";
import {matches,roman,opticalBench} from "./transit.js";
import {bearingTo,floorPlan} from "./plan.js";
import {canSpeak,printPlate,movePlate,registered} from "./plate.js";
import {photograph,lantern,confirmation} from "./home.js";
import {collection} from "./replay.js";
import {requestPrompt,towPlan,statement} from "./rescue.js";
import {contact} from "./evidence.js";
import {photo,readings,photometer,safe,master} from "./witness.js";
import {plotName,telescope,signals,board,bath,scope,indexBook,tide,chart,schedule,radio,projector,viewer,row,button,primary,quote} from "./instruments.js";
import {call,descriptions,names,epilogue} from "./story.js";
import {safeBerth,validEvidence,partial,task,hints,letters,trace,equal,offsets,codes,spectrum,causes,sectorName,rhythm,reply} from "./case.js";
import {clamp} from "./walk.js";

const $=id=>document.getElementById(id);
const topics={home:"Answer the private lamp",berth:"Save Moth on the tow",locker:"Recover the master tape",bath:"Match the immersion fluid",scope:"Read the glass",index:"Find the reference lens",optics:"Release Projection",radio:"Reach the boat",telescope:"Find Moth in the survey telescope",signal:"Send a light or call a tow",film:"Investigate the control film",outside:"Take the watch outside"};
const closeButton=button("close","Put away");
topics.transit="Set the leading lights";
const menu='<a href="index.html">All rooms</a>';
const pack=s=>[s.card&&!s.mounted?"Etched square":null,s.reel&&!s.played?"Master reel":null,s.glass&&!s.fitted?"Reference lens":null,s.film&&!s.loaded?"Film packet":null,s.developed?"Contact print":null].filter(Boolean).join(" · ");
const label=k=>names[k]||k;
const seenIds=["brief","notice","index","tide","schedule","chart","service","tape","keepsake"];
export function panels({s,c,save,audio,release,toast,invalidate,restart,book,complete,rewind,focus}){
  const dialog=document.querySelector("dialog");
  const mode=$("benchMode");
  const lens=coupleLens(dialog,c,s);
  // A tap directly after dragging a dial may not synthesize a click.
  // Accept just one fingertip released on the button and cancel the
  // browser's delayed activation, leaving mouse and keyboard clicks alone.
  mode.addEventListener("touchend",e=>{
    if(!e.cancelable||e.changedTouches.length!==1||e.touches.length)return;
    const {clientX:x,clientY:y}=e.changedTouches[0];
    e.preventDefault();
    const b=mode.getBoundingClientRect();
    if(x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom)mode.click();
  },{passive:false});
  const handling=()=>dialog.classList.contains("handling");
  function setHandling(full){
    if(handling()===full)return;
    dialog.classList.toggle("handling",full);
    mode.textContent=full?(followsVessel(current)?"Notes":"Controls"):"3D view";
    mode.setAttribute("aria-expanded",String(!full));
    if(dialog.open&&!mode.hidden)mode.focus({preventScroll:true});
    invalidate();
  }
  let current="",drawer=0,prior="",page="Record",topic="",station=0;
  const info=(msg,bad=false)=>{
    $("feedback").textContent=msg;
    $("feedback").classList.toggle("bad",bad);
  };
  const good=()=>audio.play("success");
  function error(msg){
    s.mistakes++;
    info(msg,true);
    audio.play("error");
  }
  function close(){
    if(s.ended)return;
    current="";prior="";dialog.close();setHandling(false);focus(null);release();invalidate();save();
    $("room").focus({preventScroll:true});
  }
  function show(k,title,body,section="Carra Sound  /  Laboratory",foot=button("journal","Field book")+closeButton,side=true){
    const same=k===current;
    const keepCard=same&&$("transitCard")?.open;
    const scroll=same?$("sheet").scrollTop:0;
    const active=document.activeElement?.dataset?.act;
    if(!dialog.open)release();
    current=k;
    mode.hidden=!side||!hasInspection(k);
    if(!same||mode.hidden)setHandling(false);
    $("benchName").textContent=title;
    $("category").textContent=section;
    $("title").textContent=title;
    $("body").innerHTML=body;
    if(keepCard&&$("transitCard"))$("transitCard").open=true;
    lens();
    for(const plate of $("body").querySelectorAll(".glass-plate")){
      printPlate(plate.getContext("2d"),c.privatePlate,s,plate.width);
    }
    dialog.querySelector("footer").innerHTML=foot;
    dialog.querySelector('header [data-act="close"]').hidden=s.ended;
    dialog.classList.toggle("side",side);
    info("");
    if(!dialog.open)dialog.showModal();
    if(handling())mode.focus({preventScroll:true});
    else if(same&&active)Array.from(dialog.querySelectorAll("button")).find(el=>el.dataset.act===active)?.focus({preventScroll:true});
    else $("title").focus({preventScroll:true});
    $("sheet").scrollTop=scroll;
    if(k==="journal"&&page==="Notes")$("notes").value=s.notes;
    if(!same)invalidate();
  }
  function record(k){
    if(!s.seen.includes(k))s.seen.push(k);
  }
  function pause(){
    show("pause","Watch suspended",`
      <p>Find the reference glass, plot Moth’s position and signal from Projection. Check the field book for leads and optional hints.</p>
      <div class="stack">${primary("close","Resume watch")}${button("motion",s.reduced?"Restore movement effects":"Reduce movement effects")}${button("mute",s.muted?"Restore sound":"Mute sound")}${button("restart","Restart with new evidence")}</div>
      <details id="detail"><summary>Walking detail · ${{auto:"Automatic",full:"Full",quick:"Faster"}[s.detail]}</summary>
      <p>Full keeps fine reflections while walking. Faster lowers detail in motion. Automatic adjusts to your device. All three restore full detail when you stop.</p>
      ${row(...[["auto","Automatic"],["full","Full"],["quick","Faster"]].map(([k,t])=>button("detail:"+k,t,"",`aria-pressed="${s.detail===k}"`)))}</details>
      ${collection(book)}<details><summary>How to play</summary>${handbook()}</details>`,
      "Afterlight  /  Pause",menu+button("journal","Field book"),false);
  }
  function journal(){
    const main=task(s);
    const list=[main];
    if(s.signal&&!s.privateLine)list.push("home");
    if(s.caller===null&&main!=="radio")list.push("radio");
    if(!s.signal&&s.request==="berth"&&!s.secured)list.push("berth");
    if(!s.signal&&s.request==="transit"&&!s.pairReady&&main!=="transit")list.push("transit");
    if(!s.signal&&s.proof<0)list.push("film");
    if(!s.signal&&!s.played&&(s.seen.includes("keepsake")||s.scans.length||s.seen.includes("tape")))list.push("locker");
    if(!list.includes(topic))topic=main;
    const tabs=`<div class="tabs">${["Record","Plan","Evidence","Notes","Hints"].map(t=>button("tab:"+t,t,"",`aria-pressed="${page===t}"`)).join("")}</div>`;
    let body="";
    if(page==="Record"){
      const goals=[
        [s.matched,"Match the immersion bath at the three tubes."],
        [s.read,"Record the microscope pattern."],
        [s.glass,"Retrieve a reference from the wooden drawers."],
        [s.aligned,"Align Photometry to open Projection."],
        [s.caller!==null,"Reach Moth or the tower at the radio."],
        s.request==="transit"?[s.sighted||s.pairReady||s.signal,"Calibrate the leading lights on the island or sight Moth at the telescope."]:
          [s.sighted||s.signal==="bell","Sight the mast at the telescope for a beam rescue."],
        [s.signal,"Choose a rescue from Projection."],
      ];
      body=`<div class="micro">Next · ${topics[main]}</div><div class="stack">${goals.map(([ok,t])=>`<div style="color:${ok?"var(--foam)":"inherit"}">${ok?"✓":"○"} &nbsp;${t}</div>`).join("")}</div>
      <p class="line">${s.signal?"Follow the floor lines to the gallery. Pull the ring on the outside rail.":s.finding!==null?"Report ready · "+causes[s.finding]:"Optional · Find the missing control film and file a report by wire before you signal."}</p>
      ${s.signal&&!s.privateLine?"<p>Optional · Answer Nell with the small lamp on the rail. Look behind the locker photograph for the other half of the glass.</p>":""}
      <aside>Carrying · ${pack(s)||"Field book"}</aside>`;
    }else if(page==="Plan"){
      body=floorPlan(s,station);
    }else if(page==="Evidence"){
      const entries=[];
      if(s.privateLine)entries.push(["Private lamp",lantern(c,s)]);
      if(s.caller!==null)entries.push(["Distress call",call(c,s)]);
      if(s.played)entries.push(["Master recording",master(s)]);
      if(s.seen.includes("keepsake"))entries.push(["Locker slip",photo(c)]);
      if(s.scans.length)entries.push(["Photometry",readings(c,s)]);
      if(s.read)entries.push(["Microscope",slideNote()]);
      if(s.developed)entries.push(["Control film",contact(c,s)]);
      for(const k of seenIds.filter(k=>s.seen.includes(k))){
        entries.push([label(k),({chart:()=>chart(c,s.caller,s.plot),tide:()=>tide(c),schedule:()=>schedule(c),index:()=>indexBook(c,s)})[k]?.()??descriptions[k]?.(s)]);
      }
      body=entries.map(([t,b])=>`<details><summary>${t}</summary><p></p>${b}</details>`).join("")||"<p>Examine documents, instruments and photographs to keep a copy here.</p>";
    }else if(page==="Notes"){
      body='<label for="notes">Personal notes for this watch</label><textarea id="notes" maxlength="3500" rows="8" placeholder="Sketch out a theory…"></textarea>';
    }else{
      const n=s.hints[topic]||0;
      body=`<div class="stack">${list.map(k=>button("topic:"+k,topics[k],"",`aria-pressed="${topic===k}"`)).join("")}</div>
      ${hints(c,s)[topic].slice(0,n).map(t=>`<p class="line">${t}</p>`).join("")}
      ${n<3?primary("hint",n===2?"Reveal solution":"Reveal hint "+(n+1)+" of 3"):""}`;
    }
    show("journal","Field book",tabs+body,"K. Ross  /  Laboratory notes",prior?button("return",prior==="pause"?"Back to pause":"Back to instrument")+closeButton:closeButton,false);
  }
  const slideNote=()=>`<p>As seen, from left to right · <strong>${c.inverted?[...codes[c.batch]].reverse().join(" / ")+" ◁":"▷ "+[...codes[c.batch]].join(" / ")}</strong>. The triangle marks the notch.</p>`;
  function drawerPanel(){
    const empty=s.glass&&drawer===c.batch;
    show("drawer","Drawer "+letters[drawer],
      `<p>${empty?"The felt recess is empty.":"A brass ring surrounds a blue reference lens. Its certificate lists three groups of pits."}</p>
      <div class="screen flash">${[...codes[drawer]].map(n=>"•".repeat(n)).join(" / ")}</div>`+
      (s.read?slideNote():"<aside>Take a microscope reading before removing a reference.</aside>")+
      (!empty?primary("take","Lift reference lens"):"")+button("shut","Slide drawer shut"));
  }
  function wire(){
    let content;
    if(s.signal==="transit")content="<p>The wire is carrying a steady current to the tower. No report has gone out.</p>"+
      (s.finding===null?"":"<aside>Unsent draft · "+causes[s.finding]+". The original is still in the machine.</aside>");
    else if(s.signal)content="<p>The relay has discharged. Your watch is on the record.</p>";
    else if(!s.developed||s.proof<0||!s.seen.includes("service")){
      const missing=[s.proof<0?"Clip the first altered frame at the negative reader.":"",!s.seen.includes("service")?"Read the service sheet on the Photometry worktop.":""];
      content="<p>Two things have to accompany your name.</p><p>"+missing.join(" ")+"</p>";
    }
    else content=`<p>The report goes to the harbour office with your name on it when you signal. You can revise it until then.</p>
      <div class="stack">${[...causes,"Withhold report"].map((t,i)=>button("finding:"+i,t,"",`aria-pressed="${(s.finding??3)===i}"`)).join("")}</div>
      ${s.played?button("attach",s.attach?"Remove tape from report":"Attach the master recording"):""}
      ${s.request==="witness"?button("statement",s.statement?"Remove the statement":"File the witness statement")+`<details><summary>Recorded statement</summary>${statement(c,s)}</details>`:""}
      <details><summary>Evidence · control print</summary>${contact(c,s)}</details>
      <details><summary>Service sheet</summary>${descriptions.service()}</details>`;
    show("report","Public wire",content,"Projection  /  Report");
  }
  function signaller(){
    if(s.signal)return sent();
    if(s.caller===null)return show("signal","Pilot light","<p>The launch will only trust a reply to the boat’s flashes. Receive a call at the radio first.</p>");
    if(s.request==="transit"&&!s.sighted){
      if(!s.pairReady)return show("signal","Waiting for the low light","<p>Iona has the high light. Set the brightness on the comparator beside the pencils on the island. The transit card is in your call record.</p><aside>For the ordinary beam, log Moth’s flashes at the telescope. You can also use the bell.</aside>");
      return show("signal","Set the leading lights","<p>The comparator is holding both readings. Set the pilot sector to Moth’s position. No flash group is needed.</p>"+
        '<div class="instrument">'+sectors(s)+'</div>'+primary("steady","Test the paired lights")+
        '<aside>The pair uses the public wire. For a beam with a report, log the mast flashes at the telescope.</aside>'+
        '<details><summary>Call record</summary>'+call(c,s)+'</details>',"Projection  /  Transit");
    }
    if(!s.sighted)return show("signal","Signal incomplete","<p>The radio dropped half the flashes. Sight Moth through the telescope by the lab window, or ring the fog bell here to call the tow.</p>");
    const alternative=s.request!=="transit"?"":s.pairReady?
      '<div class="line">Or keep two lamps steady on the same sector. This uses the public wire.</div>'+button("steady","Test the paired lights"):
      "<aside>For the leading lights, set the comparator at the island first.</aside>";
    show("signal","Set the pilot light",signals(c,s)+projector(s)+alternative+`<details><summary>Call record</summary>${call(c,s)}</details>`+
      (s.seen.includes("chart")?`<details><summary>Pilot chart</summary>${chart(c,s.caller,s.plot)}</details>`:"<aside>The chart hangs beside the receiver.</aside>"),"Projection  /  Return signal");
  }
  function confirm(kind){
    if(kind==="transit")return show("beamCheck","Hold both lights?",
      "<p>The shutter at the tower rises. One strip of white light falls across the water. Nell is waiting for the low light beneath it.</p>"+
      "<p>The wire must stay connected to Iona all night. <strong>No report will go out.</strong> "+
      (s.finding===null?"":"Your draft on "+causes[s.finding].toLowerCase()+" will stay here. ")+
      (s.attach?"So will the master reel.":"")+"</p>"+
      "<p class='quiet'>Holding the pair releases the outer door and commits the rescue.</p>"+
      primary("send:transit","Hold both lights & release door"),"Final transmission",button("close","Keep investigating"));
    const beam=kind==="beam";
    show(beam?"beamCheck":"bellCheck",beam?"Send the beam?":"Call the tow?",
      (beam?`<p>Reply accepted. A beam to ${sectorName(s.sector)} will guide Moth and the two keepers through the reef.</p>`:s.secured?`<p>The launch has a berth at ${sectorName(s.mooring)}. It can take all three aboard and leave Moth under shelter. The pilot light will shut down.</p>`:"<p>The launch can take all three people aboard, but the boat will have to be abandoned. The pilot light will shut down.</p>")+
      `<p>${s.finding===null?"No report will go out. To file one, use the negative reader and the public wire first.":"You will file <b>"+causes[s.finding]+"</b> under your name."} ${s.attach?"The uncut tape will become public.":""} ${s.statement?"The recorded witness statement will be filed.":""}</p>
      <p class="quiet">This discharges the relay, releases the gallery door and commits both decisions.</p>
      ${primary("send:"+kind,beam?"Transmit light & release door":"Ring bell & release door")}`,
      "Final transmission",button("close","Keep investigating"));
  }
  function sent(){
    show(s.signal==="bell"?"bellCheck":"beamCheck","Three accounted for",
      quote(s.signal==="transit"?"“There you are. One above the other, just like the kitchen window. Three of us past the reef. Don’t let go yet, Kit.”":s.signal==="bell"?s.secured?"“Launch to Carra. Three aboard. Moth is fast to the buoy. Give your sister my regards.”":"“Launch to Carra. Three aboard. We’re cutting the line. Sorry about the boat, Kit.”":"“Moth here. I see your light. We’ve cleared the teeth. Kit, you can go outside now.”")+
      "<p>Follow the yellow lines through the far door of Projection. Pull the brass ring on the outer rail to take the watch.</p><aside>Before you pull, the small lamp on the left can carry one private message to Nell.</aside>","Harbour  /  Acknowledgement",closeButton);
  }
  function end(){
    complete();
    const [title,body]=epilogue(c,s);
    const another=`<details class="retrace"><summary>Try a different decision</summary>
      <p>Keep this case, your notes and the instruments you solved. The watch log keeps every ending you’ve found.</p>
      <div class="stack">${button("replay:signal","Reconsider the report and signal")}${button("replay:radio","Go back to the first radio call")}</div>
    </details>`;
    show("end",title,body+collection(book)+another,"Afterlight  /  Watch complete",menu+primary("new","Play a new watch"),false);
  }
  function open(id){
    const k=id==="mov-focus"||id==="mov-slide"?"scope":id==="mov-locker"?"lockers":id==="mov-photo"?"keepsake":id.startsWith("feed")?"bath":id==="negative"?"viewer":id==="insert"||id.startsWith("mirror")?"optics":id.replace(/^mov-(door|exit)$/,"$1");
    if(k==="pause")return pause();
    if(k==="end")return end();
    if(k==="journal")return journal();
    if(k==="drawer")return drawerPanel();
    if(k==="signal")return signaller();
    if(k==="report")return wire();
    if(k==="bell"){
      if(s.signal)return sent();
      if(s.caller===null)return show(k,"Fog bell","<p>Confirm the number of people aboard on the receiver before calling the launch.</p>");
      if(s.request==="berth"&&!s.secured)return show("bell","Find a winter mooring",towPlan(c,s),"Launch  /  Bell set");
      return confirm("bell");
    }
    if(s.signal&&followsVessel(k)){
      const shelter=k==="moored";
      const launch=s.signal==="bell";
      const title=shelter?"Moth at the buoy":launch?"The launch":"Moth";
      const scene=shelter?"One end of the line is round the forward cleat. It comes taut on each wave. The lights are out. There’s no one left aboard.":
        launch?s.secured?"The two keepers and Nell are watching the same patch of water. Behind the launch the buoy dips. The line holds.":
          "You count the keepers through a square of yellow light. A sleeve wipes the window clear. Nell is still looking for her boat.":
        s.signal==="transit"?"Two steady lights in the wheelhouse glass. On every roll of the boat they part for an instant and come together again.":
          "The little mast lamp sends the six flashes again. Nell’s kept her hand on the key, even here in the lee of the pier.";
      const glance=!shelter&&s.privateLine?"<p>The red cap turns. Nell’s found your light.</p>":"";
      show(k,title,"<p>"+scene+"</p>"+glance,"Outer gallery  /  From the rail",button("close","Lower the glasses"));
      setHandling(true);
      return;
    }
    if(k==="basket")return show(k,"Take the watch",
      "<p>The wind takes the breath out of you. One pull tells the harbour that someone is on the gallery to see them in.</p>"+
      row(button("follow:inbound",s.signal==="bell"?"Watch the launch":"Watch Moth come in"),
          s.signal==="bell"&&s.secured?button("follow:moored","Check Moth’s line"):"")+
      (s.privateLine?"<aside>Nell’s answer is in your field book. Pulling the ring ends the watch.</aside>":"<aside>The private lamp on your left is still open. Pulling the ring ends the watch.</aside>")+primary("finish","Pull the watch ring"),"Outer gallery  /  Final watch");
    if(k==="mov-tray"){
      s.tray=!s.tray;audio.play("drawer");
      toast(s.tray?(s.film?"The drawer is empty.":"A film packet lies inside. Look down to take it."):"Drawer shut.");
      focus(null);return;
    }
    if(/^mov-(glass)?[A-F]$/.test(k)){
      drawer=letters.indexOf(k.at(-1));s.drawer=drawer;audio.play("drawer");
      return drawerPanel();
    }
    if(k==="mov-reel"){
      if(!s.locker)return;
      s.reel=true;audio.play("drawer");
      return show(k,"Master reel","<p>A label is pasted over an old date. You recognise the handwriting. Thread the reel on the recorder beside the receiver.</p>");
    }
    if(k==="mov-film"){
      if(s.tray&&!s.film){s.film=true;audio.play("paper");}
      return show(k,"Control film","<p>A sealed black envelope from the camera chute. Nell pencilled instructions on it before she left.</p>"+quote("“All three exposures. Print them in Projection. Don’t let him talk you into blaming the weather.”"));
    }
    if(k==="door"||k==="exit")return show(k,label(k),k==="door"?
      (s.aligned?"<p>The interlock is clear. Walk through to Projection.</p>":"<p>Optical interlock engaged. Two cells must register light at the board marked Photometry.</p>"):
      (s.signal?"<p>Released. Cross the threshold to the rail.</p>":"<p>Storm bolts engaged. Send a reply on the pilot light or call the tow with the fog bell.</p>"));
    if(k==="cabinet")return show(k,"Reference cabinet","<p>The six drawers are indexed in the open book directly below them. Pull a drawer by its brass plate.</p>");
    record(k);
    const special={
      slides:()=>slideBox(s),polar:()=>comparator(c,s),
      home:()=>lantern(c,s),lockers:()=>safe(c,s),keepsake:()=>descriptions.keepsake()+photograph(s)+photo(c),
      tape:()=>s.reel?master(s):descriptions.tape()+"<aside>The master copy may still be in Kit’s locker.</aside>",
      rack:()=>photometer(c,s),
      tasklight:()=>"<p>The red switch controls the light on the worktop.</p>"+button("lamp",s.lamp?"Switch off":"Switch on"),
      telescope:()=>s.signal?"<p>The boat is out of the telescope’s field. From the gallery you can see the harbour approach.</p>":telescope(c,s),
      bath:()=>bath(c,s),scope:()=>scope(c,s),index:()=>indexBook(c,s),optics:()=>board(c,s),
      tide:()=>tide(c),schedule:()=>schedule(c),chart:()=>chart(c,s.caller,s.plot,true),
      radio:()=>s.caller===null?radio(c,s):call(c,s,true),
      viewer:()=>s.developed?contact(c,s,true):viewer(c,s),
    };
    const body=special[k]?.()||descriptions[k]?.(s);
    if(body)show(k,label(k),body);
  }
  function turnFilter(stop){
    if(current!=="polar"||s.pairReady||s.crossed&&s.specimen<0)return;
    s[s.crossed?"tilt":"analyser"]=stop;
    audio.play("click");open(current);invalidate();save();
  }
  function act(action){
    const [op,arg]=action.split(":");
    const i=Number(arg);
    const refresh=(message="")=>{open(current);info(message)};
    if(op==="close")return close();
    if(op==="follow"&&current==="basket"&&s.signal&&followsVessel(arg))return open(arg);
    if(op==="handle"&&!mode.hidden)return setHandling(!handling());
    if(op==="journal"){
      prior=current&&current!=="journal"?current:"";
      page=prior&&prior!=="pause"?"Evidence":"Record";return journal();
    }
    if(op==="return"){const last=prior;prior="";return open(last)}
    if(op==="tab"){page=arg;return journal()}
    if(op==="face"){
      const {name,yaw,pitch}=bearingTo(s,station);
      Object.assign(s.position,{yaw,pitch});
      close();return toast(name,2600);
    }
    if(op==="topic"){topic=arg;return journal()}
    if(op==="hint"){s.hints[topic]=(s.hints[topic]||0)+1;return journal()}
    if(op==="detail"){
      s.detail=arg;pause();$("detail").open=true;invalidate();
      $("detail").querySelector('[aria-pressed="true"]').focus();return;
    }
    if(op==="motion"){s.reduced=!s.reduced;return pause()}
    if(op==="photo")return open("keepsake");
    if(op==="pocket"&&current==="keepsake"){
      s.card=true;audio.play("glass");return refresh("Etched square packed · Take it to the gallery.");
    }
    if(op==="mount"&&s.card&&s.signal){
      s.mounted=true;audio.play("glass");return refresh();
    }
    if(op==="turnPlate"||op==="flipPlate"){
      movePlate(s,op==="turnPlate"?"turn":"flip");
      if(registered(c.privatePlate,s)){setHandling(false);good()}
      refresh();$("sheet").scrollTop=0;return;
    }
    if(op==="lampBack")return open("home");
    if(op==="personal"&&canSpeak(c.privatePlate,s,arg))return show("consent","Send this to Nell?",confirmation(c,s,arg),"Gallery  /  Private lamp",button("lampBack","Back to the lamp"),false);
    if(op==="sendHome"&&canSpeak(c.privatePlate,s,arg)){
      s.privateLine=arg;
      audio.flashes("0011");open("home");return;
    }
    if(op==="lamp"){s.lamp=!s.lamp;return refresh()}
    if(op==="slide"&&!s.pairReady){
      s.specimen=i;audio.play("glass");
      return refresh("Slide "+roman[i]+" · "+(current==="slides"?"Take it to the comparator beside the pencils.":"Fitted between the two filters."));
    }
    if((op==="polar+"||op==="polar-")&&!s.pairReady){
      const key=s.crossed?"tilt":"analyser";
      const n=s.crossed?7:12;
      s[key]=(s[key]+(op==="polar+"?1:n-1))%n;
      return refresh();
    }
    if(op==="dark"&&!s.crossed){
      if(s.lamp)return error("The red lamp is reflecting in the plate. Switch it off first.");
      if(opticalBench(c,s)[1]!==0)return error("Light is getting through. Bring B to zero.");
      s.crossed=true;good();
      return refresh(s.specimen<0?"Zero held. Look in the slide box beside the microscope.":"Zero held. The dial now measures the middle slide. Start at 0°.");
    }
    if(op==="balance"&&s.request==="transit"&&!s.pairReady){
      if(!matches(c,s))return error("The levels don’t match Moth’s sector. Check your pin and both meters against the card.");
      s.pairReady=true;setHandling(false);good();
      return refresh("Readings held. The pilot light can now work in tandem with the tower.");
    }
    if(op==="scan"){
      s.scans=s.scans.filter(v=>v!==i).concat(i);
      audio.play("click");return refresh("Transmission saved in Evidence.");
    }
    if(op==="wheel"){s.wheels[i]=s.wheels[i]%7+1;return refresh()}
    if(op==="unlock"){
      if(!equal(s.wheels,c.lock))return error("The handle catches. Match each row on the slip to one tube.");
      s.locker=true;audio.play("drawer");close();return toast("Middle locker open · Take the reel.");
    }
    if(op==="play"){s.played=true;audio.play("reel");return refresh()}
    if(op==="ask"&&!s.request&&!s.signal&&s.caller!==null){
      return show("lastCall","Use the reserve cell?",requestPrompt(c,s,arg),"Reception  /  Last call",button("returnRadio","Back to the call"),false);
    }
    if(op==="returnRadio")return open("radio");
    if(op==="request"&&!s.request&&!s.signal&&s.caller!==null){
      s.request=arg;audio.play("click");open("radio");
      $("sheet").scrollTop=$("sheet").scrollHeight;
      return info(arg==="transit"?"Transit card saved in Evidence. Check Moth’s sector and visit the comparator on the island.":arg==="witness"?"Statement recorded. File it at the public wire.":"Mooring plan filed in Evidence. Use it at the bell.");
    }
    if(op==="statement"){
      if(s.finding===null)return error("Select a finding first.");
      s.statement=!s.statement;return wire();
    }
    if(op==="berth"){s.mooring=i;return refresh()}
    if(op==="secure"){
      if(s.mooring<0)return error("Select a mooring sector first.");
      if(s.mooring!==safeBerth(c,s))return error("No shelter there on this tide. Move one square from the boat’s position.");
      s.secured=true;good();return confirm("bell");
    }
    if(op==="abandon")return confirm("bell");
    if(op==="attach"){
      if(s.finding===null)return error("Select a finding first.");
      s.attach=!s.attach;return wire();
    }
    if(op==="restart")return show("restart","Replace this watch?","<p>This clears your notes and position and generates new evidence. Your current watch cannot be recovered.</p>"+primary("new","Start over"),"Afterlight",button("pause","Cancel"),false);
    if(op==="new")return restart();
    if(op==="replay"&&s.ended)return rewind(arg==="radio");
    if(op==="pause")return pause();
    if(op==="add"){
      if(s.mix[i]===4)return error("That tube is empty. Undo a drop or drain the bath.");
      s.mix[i]++;(s.drops??=[]).push(i);audio.play("drop");return refresh();
    }
    if(op==="undoDrop"){if(s.drops?.length)s.mix[s.drops.pop()]--;return refresh()}
    if(op==="drain"){s.mix.fill(0);s.drops=[];return refresh()}
    if(op==="match"){
      if(!equal(offsets(s.mix),c.target))return error("The shard still has a bright edge. Check each scale against its target.");
      s.matched=true;good();return refresh("Match confirmed. A slide is ready beside the bath.");
    }
    if(/^(dial|focus|shift)[+-]$/.test(op)){
      const k=op.slice(0,-1), [min,max]={dial:[70,130],focus:[0,10],shift:[0,6]}[k];
      s[k]=clamp(s[k]+(op.endsWith("+")?1:-1),min,max);return refresh();
    }
    if(op==="record"){
      if(!s.matched||s.focus!==c.focus)return error("The pits are blurred. Bring their edges into focus.");
      s.read=true;good();return refresh("Slide copied. Compare it with the index at the six drawers.");
    }
    if(op==="take"){
      if(!s.read)return error("Record the microscope pattern first.");
      if(drawer!==c.batch)return error("The pits don’t agree. Start from the notch and compare all three groups.");
      s.glass=true;good();return refresh("Lens "+letters[drawer]+" packed. Fit it at the mirror board.");
    }
    if(op==="shut"){s.drawer=-1;audio.play("drawer");return close()}
    if(op==="fit"){s.fitted=true;audio.play("glass");return refresh("Beam on. Turn the numbered mirrors.")}
    if(op==="resetMirrors"){s.mirrors.fill(0);return refresh()}
    if(op==="mirror"){
      s.mirrors[i]=(s.mirrors[i]+1)%3;
      if(trace(c.board,s.mirrors).ok){
        s.aligned=true;audio.play("door");return refresh("Both cells live. Projection has opened behind the island.");
      }
      return refresh();
    }
    if(op==="call"){
      s.caller=i;audio.flashes(partial(c,s));return refresh("Line latched. The call is in your field book.");
    }
    if(/^(az|alt)[+-]$/.test(op)){
      const k=op.slice(0,-1);
      s[k]=(s[k]+(op.endsWith("+")?1:2))%3;
      return refresh();
    }
    if(op==="plot"){
      s.plot=i;return refresh("Pinned "+plotName(c,i)+". Check the position at the telescope.");
    }
    if(op==="unpin"){s.plot=-1;return refresh()}
    if(op==="aimPin"&&s.plot>=0){
      s.az=s.plot%3;s.alt=Math.floor(s.plot/3);
      return refresh(s.az===c.col&&s.alt===c.row?"A mast lamp breaks the spray.":"Only white water here. Check the bearing or scan the next square.");
    }
    if(op==="sight"){
      if(s.az!==c.col||s.alt!==c.row)return error("Open water. Check the two bearings against your chart.");
      s.sighted=true;audio.flashes(partial(c,s,true));refresh("Mast record saved beside the radio call.");$("sheet").scrollTop=0;return;
    }
    if(op==="listen")return audio.flashes(arg==="both"&&s.sighted?c.pulse:partial(c,s));
    if(op==="load"){s.loaded=true;return refresh()}
    if(op==="filter"){s.filter=i;return refresh()}
    if(op==="develop"){
      if(s.filter!==c.filter)return error("The film is fogged. Match the filter to the printed leader.");
      if(s.shift!==c.shift)return error("The frames overlap. Centre the triangles.");
      s.developed=true;good();refresh("Print ready. Check the three time stamps.");$("sheet").scrollTop=0;return;
    }
    if(op==="frame"){
      s.frame=i;audio.play("paper");return refresh();
    }
    if(op==="clip"){
      if(!validEvidence(c,s.frame))return error(c.order[s.frame]===0?"The reference frame is still clear. Find the first change.":"The beam has already struck the reef. Check the previous exposure.");
      s.proof=s.frame;good();return refresh("Exposure clipped. Compare the mark with the service sheet.");
    }
    if(op==="finding"){
      s.finding=i===3?null:i;if(s.finding===null)s.statement=s.attach=false;wire();return info("Draft updated. The relay sends it with the signal.");
    }
    if(op==="sector"){s.sector=i;return refresh()}
    if(op==="steady"&&s.request==="transit"&&s.pairReady){
      if(s.sector!==c.sector)return error("No overlap. Check the sector against Moth’s position on the chart.");
      return confirm("transit");
    }
    if(op==="short"||op==="long"){
      if(s.answer.length===6)return error("All six positions are set. Undo the last flash to edit.");
      s.answer+=op==="long"?"1":"0";audio.flashes(s.answer.at(-1));return refresh();
    }
    if(op==="erase"){s.answer=s.answer.slice(0,-1);return refresh()}
    if(op==="arm"){
      if(s.sector!==c.sector)return error("No return in this sector. Cross the two bearings on the pilot chart.");
      if(s.answer!==reply(c))return error("Sector found. The reply must mirror the six incoming flashes, last to first.");
      return confirm("beam");
    }
    if(op==="send"){
      s.signal=arg;audio.play(arg==="bell"?"bell":"door");
      if(arg==="beam")audio.flashes(reply(c));
      return sent();
    }
    if(op==="finish"&&s.signal){s.ended=true;audio.play("watch");return end()}
  }
  $("body").addEventListener("input",e=>{
    const k=e.target.id;
    if(k==="notes"){s.notes=e.target.value;save();return;}
    if(!["focus","dial","shift"].includes(k))return;
    s[k]=Number(e.target.value);
    // Preserve pointer capture for the whole slider drag.
    e.target.previousElementSibling.querySelector("strong").textContent=s[k];
    if(k==="focus"){
      lens();
      info("");
    }
    invalidate();
  });
  $("body").addEventListener("change",e=>{
    if(e.target.id==="bearing"){
      station=Number(e.target.value);
      journal();$("bearing").focus({preventScroll:true});return;
    }
    if(!["focus","dial","shift"].includes(e.target.id))return;
    const id=e.target.id;
    // Keep the specimen and the slider in the document until the browser
    // has delivered touchend. Replacing them here swallows the next tap.
    if(id==="focus"){save();return}
    open(current);$(id)?.focus({preventScroll:true});save();
  });
  dialog.addEventListener("cancel",e=>{e.preventDefault();if(handling())setHandling(false);else close()});
  return {open,act,close,handling,turnFilter,active:()=>dialog.open,current:()=>current};
}
