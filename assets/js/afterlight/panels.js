import {requestPrompt,towPlan,statement} from "./rescue.js";
import {contact} from "./evidence.js";
import {photo,readings,photometer,safe,master} from "./witness.js";
import {defocus,plotName,telescope,signals,board,bath,scope,indexBook,tide,chart,schedule,radio,projector,viewer,row,button,primary,quote} from "./instruments.js";
import {call,descriptions,names,epilogue,beats,valeToast,radioLog} from "./story.js";
import {drawStrain,exhibitNames} from "./exhibits.js";
import {said,callClips,statementClips,sentClip} from "./voice.js";
import {view,reveal,readDelay,answer,strike,clearOthers,outstanding,report} from "../archiveQuiz.js";
import {LOCKS,FINAL,lockNames,ready,solve,screened,cardHTML,reportHTML,minutesText} from "./lesson.js";
import {watchTime,exhibits,crossed,proven,safeBerth,validEvidence,partial,task,hints,letters,trace,equal,offsets,codes,spectrum,causes,sectorName,rhythm,reply} from "./case.js";
import {clamp} from "./walk.js";
import {invertLook,setInvertLook,LOOK_NOTES} from "../kit/look.js";

const $=id=>document.getElementById(id);
const topics={berth:"Save Moth on the tow",locker:"Recover the master tape",bath:"Match the immersion fluid",scope:"Read the glass",index:"Find the reference lens",optics:"Release Projection",radio:"Reach the boat",telescope:"Find Moth in the survey telescope",signal:"Send a light or call a tow",film:"Investigate the control film",exhibit:"Back up the film",outside:"Take the watch outside"};
const closeButton=button("close","Put away");
const menu='<a href="index.html">All rooms</a>';
const pack=s=>[s.reel&&!s.played?"Master reel":null,s.glass&&!s.fitted?"Reference lens":null,s.film&&!s.loaded?"Film packet":null,s.developed?"Contact print":null].filter(Boolean).join(" · ");
const label=k=>names[k]||k;
const seenIds=["brief","notice","index","tide","schedule","chart","service","tape","keypress","register","polar","keepsake"];
const ticks=list=>`<div class="stack">${list.map(([ok,t])=>`<div style="color:${ok?"var(--foam)":"inherit"}">${ok?"✓":"○"} &nbsp;${t}</div>`).join("")}</div>`;
export function panels({s,c,lesson=null,save,audio,release,toast,invalidate,quality,restart,focus,caption}){
  const dialog=document.querySelector("dialog");
  let current="",drawer=0,prior="",page="Record",topic="";
  const info=(msg,bad=false)=>{
    $("feedback").textContent=msg;
    $("feedback").classList.toggle("bad",bad);
  };
  // Fade the bottom edge while an instrument has more below the fold, so
  // controls past a short (Chromebook) screen don't go unnoticed.
  const sheet=$("sheet");
  const more=()=>sheet.classList.toggle("more",sheet.scrollHeight-sheet.scrollTop-sheet.clientHeight>6);
  sheet.addEventListener("scroll",more,{passive:true});
  sheet.addEventListener("toggle",more,true);
  new ResizeObserver(more).observe($("body"));
  addEventListener("resize",more);
  const good=()=>audio.play("success");
  function error(msg){
    s.mistakes++;
    info(msg,true);
    audio.play("error");
  }
  // Voices always leave their words on the page or in the caption.
  const speak=(...ids)=>audio.say(ids);
  function close(){
    if(s.ended)return;
    audio.hush();audio.tune(null);caption(null);
    current="";prior="";clearTimeout(cardTimer);clearInterval(cardTimer);dialog.close();focus(null);release();invalidate();
    const beat=beats.find(b=>!s.beats.includes(b.id)&&b.when(s));
    if(beat&&!s.signal){
      s.beats.push(beat.id);
      if(beat.id==="vale")s.wired=watchTime(s);
      // Wait for any message the closing instrument leaves on screen.
      const say=()=>{
        if(dialog.open)return;
        if(beat.text){audio.play("wire");return toast(valeToast,6500)}
        audio.say([beat.clip(s)],caption).then(done=>done&&caption(null));
      };
      setTimeout(()=>$("toast").textContent?setTimeout(say,3800):say(),60);
    }
    save();
    $("room").focus({preventScroll:true});
  }
  // ---- Station check cards (teacher lessons) ----
  let cardTimer=0,ward=null;
  const quick=()=>lesson?.mode==="quick";
  // Show the card for lock, then run then() once it is answered.
  function warded(lock,then,intro=""){
    ward={lock,then,intro};
    audio.play("paper");
    renderCard();
  }
  function renderCard(note="",bad=false){
    clearTimeout(cardTimer);clearInterval(cardTimer);
    const {lock,intro}=ward,q=s.quiz;
    const v=view(q,lesson,lock);
    const wait=q.until-Date.now();
    const hidden=wait>0||!q.cards[lock].shown;
    const canStrike=!hidden&&v.answers.filter(a=>a.struck).length<2;
    const title=lock===FINAL&&q.solved[FINAL]?"One more thing":lockNames[lock]||label(lock);
    show("card:"+lock,title,intro+cardHTML(v,{hidden,lock,canStrike}),
      LOCKS.includes(lock)||lock===FINAL?"Check card  /  "+(quick()?"Answer to use it":"Answer before use"):"A card pinned here",
      button("close","Step back"));
    if(note)info(note,bad);
    const key="card:"+lock;
    if(wait>0){
      const count=()=>{
        if(current!==key)return clearInterval(cardTimer);
        const n=Math.ceil((q.until-Date.now())/1000);
        if(n<=0)return renderCard(note,bad);
        info((note?note+" ":"")+"Read the card again. The dial unlocks in "+n+" s.",true);
      };
      count();cardTimer=setInterval(count,250);
    }else if(hidden)cardTimer=setTimeout(()=>{
      if(current!==key)return;
      reveal(q,lock,Date.now());save();renderCard(note,bad);
    },readDelay);
  }
  function choose(figure){
    const q=s.quiz,{lock,then}=ward;
    if(Date.now()<q.until)return;
    const result=answer(q,lesson,lock,figure,Date.now());
    if(result.correct){
      good();
      if(quick()&&LOCKS.includes(lock))solve(lock,s,c);
      save();
      info("Dial set to "+figure+". Right. The card is stamped and filed.");
      dialog.querySelectorAll(".dial button").forEach(b=>b.disabled=true);
      const key=current;
      cardTimer=setTimeout(()=>{if(current===key)then()},850);
      return;
    }
    s.mistakes++;audio.play("error");
    // Each wrong answer in a row costs Moth time, but never all of it.
    let cost="";
    if(s.limit){s.limit=Math.max(s.elapsed+30,s.limit-result.penalty);cost=" Moth drifts "+minutesText(result.penalty)+" closer to the reef."}
    save();
    renderCard("Not that one. The card turns over to a different question."+cost+(result.flagged?" Slow down and read it properly.":""),true);
  }
  // Cards on the six instruments and on about half the ordinary things.
  function gate(lock,k,then){
    if(!lesson||!s.quiz||s.signal)return false;
    if(LOCKS.includes(lock)){
      if(s.quiz.solved[lock])return false;
      if(quick()&&!ready(lock,s))return false;
    }else if(!screened(k,s.seed)||s.quiz.solved[k])return false;
    warded(LOCKS.includes(lock)?lock:k,then);
    return true;
  }
  // Every missed card has to be put right before the relay fires.
  function finalCards(then){
    if(!lesson||!s.quiz)return then();
    const q=s.quiz;
    if(q.solved[FINAL]&&!outstanding(q))return then();
    clearOthers(q,FINAL);
    const n=outstanding(q);
    const intro=q.solved[FINAL]?`<p>The relay won’t fire with errors in the station log. ${n===1?"One card is":n+" cards are"} still wrong. Put ${n===1?"it":"them"} right first.</p>`:"<p>The relay asks for one last check before it fires.</p>";
    warded(FINAL,()=>finalCards(then),intro);
  }
  // A lesson's time runs out: the harbour sends the launch on its own.
  function timeout(){
    if(s.signal||s.ended)return;
    clearTimeout(cardTimer);clearInterval(cardTimer);
    s.signal="bell";s.timeout=true;audio.play("bell");save();
    sent();
  }
  function show(k,title,body,section="Carra Sound  /  Laboratory",foot=button("journal","Field book")+closeButton,side=true){
    const same=k===current;
    const scroll=same?$("sheet").scrollTop:0;
    const active=document.activeElement?.dataset?.act;
    if(!dialog.open)release();
    current=k;
    $("category").textContent=section;
    $("title").textContent=title;
    $("body").innerHTML=body;
    dialog.querySelector("footer").innerHTML=foot;
    dialog.querySelector("header button").hidden=s.ended;
    dialog.classList.toggle("side",side);
    info("");
    if(!dialog.open)dialog.showModal();
    if(same&&active)Array.from(dialog.querySelectorAll("button")).find(el=>el.dataset.act===active)?.focus({preventScroll:true});
    else $("title").focus({preventScroll:true});
    const glass=$("strain");
    if(glass)drawStrain(glass,c.cause===0,s.analyser);
    audio.tune(k==="radio"&&s.caller===null?s.dial-c.freq:null);
    $("sheet").scrollTop=scroll;
    if(k==="radio"&&s.dial===c.freq&&s.caller===null)$("body").querySelector('[data-act="call:0"]')?.scrollIntoView({block:"nearest"});
    if(k==="journal"&&page==="Notes")$("notes").value=s.notes;
    if(!same)invalidate();
    more();
  }
  function record(k){
    if(!s.seen.includes(k))s.seen.push(k);
  }
  function pause(){
    show("pause","Watch suspended",`
      <p>Answer Moth’s call, find the reference glass that opens Projection, and light them home. Check the field book for leads and optional hints.${s.limit&&!s.signal?` The clock stops while you’re paused. Moth has ${minutesText(Math.max(60,s.limit-s.elapsed))} before the reef.`:""}</p>
      <div class="stack">${primary("close","Resume watch")}${button("motion",s.reduced?"Restore movement effects":"Reduce movement effects")}${button("mute",s.muted?"Restore sound":"Mute sound")}${button("restart","Restart with new evidence")}</div>
      <div class="inst-label" id="picture">Picture</div>
      <div class="controls" role="group" aria-labelledby="picture">${["smooth","sharp"].map(m=>button("quality:"+m,m==="smooth"?"Smooth":"Sharp","",`aria-pressed="${quality()===m}"`)).join("")}</div>
      <aside>${quality()==="smooth"?"Smooth: on a slower computer the picture gets a little softer so walking stays fluid.":"Sharp: full resolution on any computer. Walking may be choppy on a slow one."}</aside>
      <div class="inst-label" id="look-label">Look</div>
      <div class="controls" role="group" aria-labelledby="look-label">${["normal","invert"].map(m=>button("look:"+m,m==="normal"?"Normal":"Invert","",`aria-pressed="${(invertLook()?"invert":"normal")===m}"`)).join("")}</div>
      <aside>${LOOK_NOTES[invertLook()?"invert":"normal"]}</aside>
      <details><summary>Controls</summary><p>Move with WASD or ↑ ↓. Drag to look, or turn with ← → and tilt with Page Up / Down. Home levels your view. Shift hurries. M locks mouse look. Click or use E / Space to examine. F torch, C crouch, Z zoom, J field book, Esc pause or close.</p><p>On touch screens, move with the left pad and swipe to look. Tap nearby objects or use ◎ at the centre dot. ＋ zooms.</p></details>`,
      "Afterlight  /  Pause",menu+button("journal","Field book"),false);
  }
  function journal(){
    const main=task(s);
    const list=[main];
    if(!s.signal&&s.request==="berth"&&!s.secured)list.push("berth");
    // The lens work never waits on the radio, so its leads are always there.
    if(!s.signal&&["radio","telescope"].includes(main))list.push(task({...s,caller:0,sighted:true}));
    if(!s.signal&&s.proof<0)list.push("film");
    if(!s.signal&&s.edition>3&&s.proof>=0&&!proven(c,s))list.push("exhibit");
    if(!s.signal&&!s.played&&(s.seen.includes("keepsake")||s.scans.length||s.seen.includes("tape")))list.push("locker");
    if(!list.includes(topic))topic=main;
    const tabs=`<div class="tabs">${["Record","Evidence","Notes","Hints"].map(t=>button("tab:"+t,t,"",`aria-pressed="${page===t}"`)).join("")}</div>`;
    let body="";
    if(page==="Record"){
      const goals=[
        [s.caller!==null,"Reach Moth or the tower at the radio."],
        [s.sighted||s.signal==="bell","Sight the mast at the telescope for a beam rescue."],
        [s.matched,"Match the immersion bath at the three tubes."],
        [s.read,"Record the microscope pattern."],
        [s.glass,"Retrieve a reference from the wooden drawers."],
        [s.aligned,"Align Photometry to open Projection."],
        [s.signal,"Send a beam or call a tow from Projection."],
      ];
      const mystery=[
        [s.proof>=0,"Film. Print it in Projection and clip the frame that matters."],
        [s.finding!==null,"Culprit. Name the fault at the public wire."],
        ...(s.edition>3?[[s.finding!==null&&(s.exhibit!==null||s.statement),"Proof. Back it up with one thing from the station."]]:[]),
      ];
      body=`<div class="micro">Next · ${topics[main]}</div>${ticks(goals)}
      <div class="line micro">What went wrong?</div>${ticks(mystery)}
      <p class="line">${s.signal?"Follow the floor lines to the gallery. Pull the ring on the outside rail.":s.finding!==null?"Report ready · "+causes[s.finding]+(s.edition<4||s.exhibit!==null||s.statement?"":". Nothing from the station backs it up yet."):"You can signal without a report. Once you do, it’s too late to file one."}</p>
      <aside>Carrying · ${pack(s)||"Field book"}</aside>`;
    }else if(page==="Evidence"){
      const entries=[];
      if(s.caller!==null)entries.push(["Distress call",call(c,s)]);
      if(s.beats.length)entries.push(["Radio and wire log",radioLog(s)]);
      if(s.played)entries.push(["Master recording",master(s)]);
      if(s.seen.includes("keepsake"))entries.push(["Locker slip",photo(c)]);
      if(s.scans.length)entries.push(["Photometry",readings(c,s)]);
      if(s.read)entries.push(["Microscope",slideNote()]);
      if(s.developed)entries.push(["Control film",contact(c,s)]);
      for(const k of seenIds.filter(k=>s.seen.includes(k))){
        entries.push([label(k),({chart:()=>chart(c,s.caller,s.plot),tide:()=>tide(c),schedule:()=>schedule(c),index:()=>indexBook(c,s)})[k]?.()??descriptions[k]?.(s,c)]);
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
      `<p>${empty?"The felt recess is empty.":"A brass ring surrounds a blue reference lens. Its certificate lists three groups of bubbles."}</p>
      <div class="screen flash">${[...codes[drawer]].map(n=>"•".repeat(n)).join(" / ")}</div>`+
      (s.read?slideNote():"<aside>Take a microscope reading before removing a reference.</aside>")+
      (!empty?primary("take","Lift reference lens"):"")+button("shut","Slide drawer shut"));
  }
  function wire(){
    let content;
    if(s.signal)content="<p>The relay has discharged. Your watch is on the record.</p>";
    else if(!s.developed||s.proof<0||!s.seen.includes("service")){
      const items=[[s.proof>=0,"The first altered frame, clipped at the negative reader."],[s.seen.includes("service"),"The service sheet from the Photometry worktop, read."]];
      content="<p>Two things have to go with your name.</p>"+ticks(items);
    }
    else content=(s.beats.includes("vale")?radioLog({...s,beats:["vale"]}):"")+`<p>The report goes to the harbour office with your name on it when you signal. You can revise it until then.</p>
      <div class="stack">${[...causes,"Withhold report"].map((t,i)=>button("finding:"+i,t,"",`aria-pressed="${(s.finding??3)===i}"`)).join("")}</div>
      ${s.edition>3&&s.finding!==null?exhibitChoice():""}
      ${s.played?button("attach",s.attach?"Remove tape from report":"Attach the master recording"):""}
      ${s.request==="witness"?button("statement",s.statement?"Remove the statement":"File the witness statement")+`<details><summary>Recorded statement</summary>${statement(c,s)}</details>`:""}
      <details><summary>Evidence · control print</summary>${contact(c,s)}</details>
      <details><summary>Service sheet</summary>${descriptions.service()}</details>`;
    show("report","Public wire",content,"Projection  /  Report");
  }
  // The film says what changed. One thing from the station has to say how.
  function exhibitChoice(){
    const found=exhibits.map((k,i)=>[k,i]).filter(([k])=>s.seen.includes(k));
    return `<div class="line inst-label" id="exhibit">One exhibit from the station</div>
      <p>The film shows <b>what</b> changed. Vale calls it weather. Send one thing that shows <b>how</b> it happened.</p>
      ${found.length?`<div class="stack">${found.map(([,i])=>button("exhibit:"+i,exhibitNames[i],"",`aria-pressed="${s.exhibit===i}"`)).join("")}</div>`:""}
      ${found.length<3?`<aside>${found.length?"There’s more to check. ":""}The service sheet says who had a hand on each part. Look at the ${[["polar","strain viewer in Photometry"],["keypress","key press by the Projection door"],["register","day sheet under it"]].filter(([k])=>!s.seen.includes(k)).map(v=>v[1]).join(", the ").replace(/, the ([^,]*)$/," and the $1")}.</aside>`:""}`;
  }
  function signaller(){
    if(s.signal)return sent();
    if(s.caller===null)return show("signal","Pilot light","<p>The launch will only trust a reply to the boat’s flashes. Receive a call at the radio first.</p>");
    if(!s.sighted)return show("signal","Signal incomplete","<p>The radio dropped half the flashes. Sight Moth through the telescope by the lab window, or ring the fog bell here to call the tow.</p>");
    show("signal","Set the pilot light",signals(c,s)+projector(s)+`<details><summary>Call record</summary>${call(c,s)}</details>`+
      (s.seen.includes("chart")?`<details><summary>Pilot chart</summary>${chart(c,s.caller,s.plot)}</details>`:"<aside>The chart hangs beside the receiver.</aside>"),"Projection  /  Return signal");
  }
  function confirm(kind){
    const beam=kind==="beam";
    show("confirm",beam?"Send the beam?":"Call the tow?",
      (beam?`<p>Reply accepted. A beam to ${sectorName(s.sector)} will guide Moth and the two keepers through the reef.</p>`:s.secured?`<p>The launch has a berth at ${sectorName(s.mooring)}. It can take all three aboard and leave Moth under shelter. The pilot light will shut down.</p>`:"<p>The launch can take all three people aboard, but the boat will have to be abandoned. The pilot light will shut down.</p>")+
      `<p>${s.finding===null?"No report will go out. To file one, use the negative reader and the public wire first.":"You will file <b>"+causes[s.finding]+"</b> under your name"+(s.exhibit!==null?", with the "+exhibitNames[s.exhibit].split(" · ")[0].toLowerCase()+" as your exhibit.":s.edition>3&&!s.statement?". Nothing from the station goes with it, so the harbour may call it weather.":".")} ${s.attach?"The uncut tape will become public.":""} ${s.statement?"The recorded witness statement will be filed.":""}</p>
      <p class="quiet">This discharges the relay, releases the gallery door and commits both decisions.</p>
      ${primary("send:"+kind,beam?"Transmit light & release door":"Ring bell & release door")}`,
      "Final transmission",button("close","Keep investigating"),false);
  }
  function sent(){
    speak(sentClip(s));
    show("sent","Three accounted for",
      quote(said(sentClip(s)))+
      "<p>Follow the yellow lines through the far door of Projection. Pull the brass ring on the outer rail to take the watch.</p>","Harbour  /  Acknowledgement",closeButton);
  }
  function end(){
    const [title,body]=epilogue(c,s);
    show("end",title,body+(lesson&&s.quiz?reportHTML(report(s.quiz,lesson)):""),"Afterlight  /  Watch complete",menu+primary("new","Play a new watch"),false);
  }
  function open(id){
    const k=id==="mov-focus"||id==="mov-slide"?"scope":id==="mov-locker"?"lockers":id==="mov-photo"?"keepsake":id.startsWith("feed")?"bath":id==="negative"?"viewer":id==="polarlamp"?"polar":id==="receiver"?"telephone":/^mov-(crank|trialkey|seal)/.test(id)?"keypress":id==="insert"||id.startsWith("mirror")?"optics":id.replace(/^mov-(door|exit)$/,"$1");
    if(k==="pause")return pause();
    if(k==="end")return end();
    if(k==="journal")return journal();
    if(k==="drawer")return drawerPanel();
    const lock=/^mov-(glass)?[A-F]$/.test(k)?"glass":k;
    if(gate(lock,k,()=>lock==="glass"&&quick()?open("mov-"+letters[c.batch]):open(id)))return;
    if(k==="signal")return signaller();
    if(k==="report")return wire();
    if(k==="bell"){
      if(s.signal)return sent();
      if(s.caller===null)return show(k,"Fog bell","<p>Confirm the number of people aboard on the receiver before calling the launch.</p>");
      if(s.request==="berth"&&!s.secured)return show("bell","Find a winter mooring",towPlan(c,s),"Launch  /  Bell set");
      return confirm("bell");
    }
    if(k==="basket")return show(k,"Take the watch",
      "<p>The wind takes the breath out of you. One pull tells the harbour that someone is on the gallery to see them in.</p>"+primary("finish","Pull the watch ring"),"Outer gallery  /  Final watch");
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
      return show(k,"Control film","<p>A sealed black envelope from the camera chute. Nell pencilled instructions on it before she left.</p>"+quote("“All three exposures. Print them in Projection. If it goes wrong, don’t let him blame the weather.”"));
    }
    if(k==="door"||k==="exit")return show(k,label(k),k==="door"?
      (s.aligned?"<p>The interlock is clear. Walk through to Projection.</p>":"<p>Optical interlock engaged. Two cells must register light at the board marked Photometry.</p>"):
      (s.signal?"<p>Released. Cross the threshold to the rail.</p>":"<p>Storm bolts engaged. Send a reply on the pilot light or call the tow with the fog bell.</p>"));
    if(k==="cabinet")return show(k,"Reference cabinet","<p>The six drawers are indexed in the open book directly below them. Pull a drawer by its brass plate.</p>");
    if(k==="tape"&&!s.reel&&!s.seen.includes("tape"))speak("tape-kit","tape-vale");
    if(k!=="polar"||s.analyser===crossed)record(k);
        const special={
      lockers:()=>safe(c,s),keepsake:()=>descriptions.keepsake()+photo(c),
      tape:()=>s.reel?master(s):descriptions.tape()+row(button("hear:tape","Play it again"))+"<aside>The master copy may still be in Kit’s locker.</aside>",
      rack:()=>photometer(c,s),
      tasklight:()=>"<p>The red switch controls the light on the worktop.</p>"+button("lamp",s.lamp?"Switch off":"Switch on"),
      telescope:()=>s.signal?"<p>The boat is out of the telescope’s field. From the gallery you can see the harbour approach.</p>":telescope(c,s),
      bath:()=>bath(c,s),scope:()=>scope(c,s),index:()=>indexBook(c,s),optics:()=>board(c,s),
      tide:()=>tide(c),schedule:()=>schedule(c),chart:()=>chart(c,s.caller,s.plot,true),
      radio:()=>s.caller===null?radio(c,s):call(c,s,true),
      viewer:()=>s.developed?contact(c,s,true):viewer(c,s),
    };
    const body=special[k]?.()||descriptions[k]?.(s,c);
    if(body)show(k,label(k),body);
  }
  // The call, then the flashes that go with it.
  function hear(){
    const ids=callClips(c,s.caller);
    audio.say(ids).then(done=>{if(done&&current==="radio")audio.flashes(partial(c,s))});
  }
  function turnMirror(i){
    s.mirrors[i]=(s.mirrors[i]+1)%3;
    audio.play("mirror");
    if(!trace(c.board,s.mirrors).ok)return false;
    s.aligned=true;audio.play("door");return true;
  }
  // Mirrors can be turned on the board itself once the beam is on.
  function direct(id){
    if(!id.startsWith("mirror")||!s.fitted||s.aligned)return false;
    if(lesson&&s.quiz&&!s.quiz.solved.optics)return false;
    if(turnMirror(Number(id.slice(6))))toast("Both cells live. Projection has opened behind the island.",5200);
    save();return true;
  }
  function act(action){
    const [op,arg]=action.split(":");
    const i=Number(arg);
    const refresh=(message="")=>{open(current);info(message)};
    if(op==="close")return close();
    if(op==="journal"){
      prior=current&&current!=="journal"?current:"";
      page=prior&&prior!=="pause"?"Evidence":"Record";return journal();
    }
    if(op==="return"){const last=prior;prior="";return open(last)}
    if(op==="tab"){page=arg;return journal()}
    if(op==="topic"){topic=arg;return journal()}
    if(op==="hint"){s.hints[topic]=(s.hints[topic]||0)+1;return journal()}
    if(op==="motion"){s.reduced=!s.reduced;return pause()}
    if(op==="quality"){quality(arg);invalidate();return pause()}
    if(op==="look"){setInvertLook(arg==="invert");return pause()}
    if(op==="figure"&&ward)return choose(i);
    if(op==="strike"&&ward){
      if(strike(s.quiz,lesson,ward.lock)<0)return;
      audio.play("paper");save();return renderCard();
    }
    if(op==="photo")return open("keepsake");
    if(op==="lamp"){s.lamp=!s.lamp;return refresh()}
    if(op==="scan"){
      s.scans=s.scans.filter(v=>v!==i).concat(i);
      audio.play("drop");return refresh("Transmission saved in Evidence.");
    }
    if(op==="wheel"){s.wheels[i]=s.wheels[i]%7+1;return refresh()}
    if(op==="unlock"){
      if(!equal(s.wheels,c.lock))return error("The handle catches. Match each row on the slip to one tube.");
      s.locker=true;audio.play("drawer");close();return toast("Middle locker open · Take the reel.");
    }
    if(op==="play"){s.played=true;audio.play("drawer");refresh();speak("master-1","master-2","master-3","master-4");return}
    if(op==="hear")return void speak(...{tape:["tape-kit","tape-vale"],master:["master-1","master-2","master-3","master-4"],statement:statementClips(c,s)}[arg]);
    if(op==="replay")return hear();
    if(op==="ask"&&!s.request&&!s.signal&&s.caller!==null){
      return show("lastCall","Use the reserve cell?",requestPrompt(c,s,arg),"Reception  /  Last call",button("returnRadio","Back to the call"),false);
    }
    if(op==="returnRadio")return open("radio");
    if(op==="request"&&!s.request&&!s.signal&&s.caller!==null){
      s.request=arg;audio.play("click");open("radio");
      $("sheet").scrollTop=$("sheet").scrollHeight;
      if(arg==="witness")speak(...statementClips(c,s));
      return info(arg==="witness"?"Statement recorded. File it at the public wire.":"Mooring plan filed in Evidence. Use it at the bell.");
    }
    if(op==="statement"){
      if(s.finding===null)return error("Select a finding first.");
      s.statement=!s.statement;return wire();
    }
    if(op==="exhibit"){
      if(s.finding===null)return error("Select a finding first.");
      s.exhibit=s.exhibit===i?null:i;return wire();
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
    if(/^(dial|focus|shift|analyser)[+-]$/.test(op)){
      const k=op.slice(0,-1), [min,max]={dial:[70,130],focus:[0,10],shift:[0,6],analyser:[0,crossed]}[k];
      s[k]=clamp(s[k]+(op.endsWith("+")?1:-1),min,max);return refresh();
    }
    if(op==="record"){
      if(Math.abs(s.focus-c.focus)>1)return error("The bubbles are blurred. Bring their edges into focus.");
      s.read=true;good();return refresh("Slide copied. Compare it with the index at the six drawers.");
    }
    if(op==="take"){
      if(!s.read)return error("Record the microscope pattern first.");
      if(drawer!==c.batch)return error("The bubbles don’t agree. Start from the notch and compare all three groups.");
      s.glass=true;good();return refresh("Lens "+letters[drawer]+" packed. Fit it at the mirror board.");
    }
    if(op==="shut"){s.drawer=-1;audio.play("drawer");return close()}
    if(op==="fit"){s.fitted=true;return refresh("Beam on. Turn the numbered mirrors.")}
    if(op==="resetMirrors"){s.mirrors.fill(0);return refresh()}
    if(op==="mirror"){
      if(turnMirror(i))return refresh("Both cells live. Projection has opened behind the island.");
      return refresh();
    }
    if(op==="call"){
      s.caller=i;refresh("Line latched. The call is in your field book.");return hear();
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
    if(op==="listen")return audio.flashes(partial(c,s));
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
      s.finding=i===3?null:i;if(s.finding===null){s.statement=s.attach=false;s.exhibit=null}wire();
      if(s.finding===null)return info("No report will go out.");
      if(s.edition>3&&s.exhibit===null&&!s.statement){$("exhibit").scrollIntoView({block:"start"});return info("Now choose one exhibit below.")}
      return info("Draft updated. The relay sends it with the signal.");
    }
    if(op==="sector"){s.sector=i;return refresh()}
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
    if(op==="send")return finalCards(()=>{
      s.signal=arg;audio.play(arg==="bell"?"bell":"door");save();sent();
    });
    if(op==="finish"&&s.signal){s.ended=true;audio.play("bell");return end()}
  }
  $("body").addEventListener("input",e=>{
    const k=e.target.id;
    if(k==="notes"){s.notes=e.target.value;save();return;}
    if(!["focus","dial","shift","analyser"].includes(k))return;
    s[k]=Number(e.target.value);
    // Preserve pointer capture for the whole slider drag.
    e.target.previousElementSibling.querySelector("strong").textContent=k==="analyser"?s[k]*15+"°":s[k];
    if(k==="analyser")drawStrain($("strain"),c.cause===0,s[k]);
    if(k==="dial")audio.tune(s.dial-c.freq);
    if(k==="focus")$("defocus").firstElementChild.setAttribute("stdDeviation",defocus(c,s));
    invalidate();
  });
  $("body").addEventListener("change",e=>{
    if(!["focus","dial","shift","analyser"].includes(e.target.id))return;
    const id=e.target.id;
    open(current);$(id)?.focus({preventScroll:true});save();
  });
  dialog.addEventListener("cancel",e=>{e.preventDefault();close()});
  return {open,act,close,timeout,direct,active:()=>dialog.open,current:()=>current};
}
