// One illustrated bench card, available before WebGL has loaded and on pause.
// Keep both control schemes on hybrid devices where the user can switch.
const art = {
  walk:`<circle cx="21" cy="34" r="15"/><circle class="mark" cx="24" cy="28" r="7"/>
    <path d="M21 5v9m-4-5 4-4 4 4M4 15l-1 6 6 1m29-7 1 6-6 1"/>
    <path class="mark" d="m43 45-5-5 5-5m-5 5h23l-5-5m5 5-5 5"/>`,
  keys:`<path d="M23 6h18v18H23zm-20 21h18v18H3zm20 0h18v18H23zm20 0h18v18H43z"/>
    <path class="mark" d="M28 11l2 8 2-5 2 5 2-8M9 40l3-8 3 8m-5-3h4m21-5h-4q-4 0-1 4l4 1q3 4-1 4h-4m20-9v9h3q7-4.5 0-9z"/>`,
  inspect:`<circle cx="30" cy="26" r="16"/><circle class="mark" cx="30" cy="26" r="5"/>
    <path d="M30 3v9m0 28v9M7 26h9m28 0h9"/><path class="mark" d="m41 32 17 8-8 2-3 8z"/>`,
  dial:`<rect x="4" y="4" width="56" height="44" rx="4"/>
    <path d="M12 25a20 20 0 0 1 40 0M17 14l3 3M32 5v6m15 3-3 3"/>
    <path class="mark" d="m32 26 9-14m-28 26h8m24 0h8m-4-4v8"/>
    <circle cx="32" cy="37" r="6"/><path class="mark" d="m32 37 4-5"/>`,
  record:`<path d="M6 13c6-5 16-6 26-2v34c-8-4-18-3-26 1zm52 0c-6-5-16-6-26-2v34c8-4 18-3 26 1z"/>
    <path class="mark" d="m13 22 3 3 7-8m-10 15h10m16-13h11m-11 7h11m-11 7h6"/>`
};
const sketch=(drawing)=>`<svg viewBox="0 0 64 52" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${art[drawing]}</svg>`;
const entry=(image,title,body)=>`<li>${image}<div><b>${title}</b>${body}</div></li>`;
const byInput=(key,touch)=>`<span class="keyGuide">${key}</span><span class="touchGuide">${touch}</span>`;
export function handbook(){
  return `<div class="handbook">
    <div class="bookhead">Station 06 <i></i> Watch instructions</div>
    <ol>
    ${entry(byInput(sketch("keys"),sketch("walk")),"Walk & look",
      byInput("Move with WASD. Drag to look, or turn with ← → and tilt with Page Up and Page Down.","Use the left pad to move. Swipe anywhere else to turn or look down."))}
    ${entry(sketch("inspect"),"Read Nell’s note",byInput("Click the clipboard under the red lamp. You can also aim the dot and press E.","Tap the clipboard under the red lamp, or aim the dot and tap ◎."))}
    ${entry(sketch("dial"),"Work at the bench","Use the panel or choose <strong>3D view</strong> to touch the dials and switches. <strong>Controls</strong> brings the panel back.")}
    ${entry(sketch("record"),"Find your bearings",byInput("Press J for your field book. ","Tap the book above. ")+"<strong>Plan</strong> turns you toward a station. <strong>Hints</strong> gives one clue at a time.")}
    </ol>
    <div class="keys">${byInput("Shift hurry · M mouse look · C crouch · Z zoom · F torch · Home level view · Esc pause or close","Use the top row for your book, torch, crouch, sound and pause. Tap ＋ to zoom.")}</div>
  </div>`;
}

export function briefing(){
  const byId=id=>document.getElementById(id);
  const intro=byId("intro"),help=byId("guideText"),toggle=byId("guide");
  const load=byId("preparing"),meter=byId("meshBytes"),label=byId("stage");
  help.innerHTML=handbook();
  const guide=show=>{
    toggle.setAttribute("aria-expanded",String(show));
    intro.hidden=show;
    help.hidden=!show;
    byId("cover").classList.toggle("reading",show);
    byId("guideClose").hidden=!show;
    toggle.hidden=show;
    (show?help:toggle).focus({preventScroll:true});
    byId("cover").scrollTop=0;
  };
  toggle.onclick=()=>guide(true);
  byId("guideClose").onclick=()=>guide(false);
  byId("cover").addEventListener("keydown",e=>{
    if(e.key==="Escape"&&!help.hidden)guide(false);
  });
  return {
    bytes(loaded,total){
      if(!total){meter.removeAttribute("value");return}
      meter.max=total;
      meter.value=loaded;
      const percent=Math.floor(100*loaded/total);
      const next=percent===100?"Unpacking instruments…":"Loading the laboratory · "+percent+"%";
      if(next!==label.textContent)label.textContent=next;
    },
    stage(text){
      meter.removeAttribute("value");
      label.textContent=text;
    },
    finish(){
      load.hidden=true;
      if(!help.hidden)guide(false);
    },
    ready(){
      load.hidden=true;
    }
  };
}
