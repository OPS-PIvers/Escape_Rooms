// The terminal and the accessible search form share a result list. Only
// the player decides what goes on the small call slip for the stacks.
import * as T from "../../vendor/three.module.min.js";
import { add, canvasMap, mesh } from "../kit/craft.js";
import { catalog, esc } from "./story.js";

const w = 960, h = 540;
const screenX = -1, screenY = 1.151;
const v0 = 211, stride = 92;
const shelves = where => where.replaceAll("&nbsp;"," ");

export function callSlip(s,c) {
  if (!s.call) return "";
  const record = catalog(c).find(b => b.call === s.call);
  return record ? '<div class="call-slip"><b>'+esc(record.call)+'</b><span>'+esc(record.title)+
    '<br>'+esc(shelves(record.where))+'</span></div>' : "";
}

export function terminal(scene) {
  const map = canvasMap(w,h,()=>{},1.25);
  const crt = add(scene,mesh(new T.PlaneGeometry(.542,.3),new T.MeshBasicMaterial({map,toneMapped:false})),screenX,screenY,-4.0262);
  crt.name = "computer";
  crt.rotation.y = Math.PI;
  const ctx = map.image.getContext("2d");
  const text = (str,x,y,size=22,bold=false,colour="#173452",max=w-40) => {
    ctx.font = (bold ? "bold " : "")+size+"px system-ui";
    ctx.fillStyle = colour;
    ctx.fillText(str,x,y,max);
  };
  const box = (x,y,a,b,fill) => {ctx.fillStyle=fill;ctx.fillRect(x,y,a,b);};
  let q,records,slip;
  return (s,pose) => {
    if (q===pose.query && records===pose.results && slip===s.call) return;
    q = pose.query;
    records = pose.results;
    slip = s.call;
    box(0,0,w,h,"#f1f4f6");
    box(0,0,w,74,"#163755");
    box(0,74,w,5,"#eead4d");
    for (let i=0;i<4;i++) box(25+i*10,i===3?19:23,7,i===3?38:34,i===3?"#eead4d":"#fff");
    text("Library Catalog",86,49,34,true,"#fff");
    text("MEDIA CENTER    /    CIRCULATION",608,45,18,true,"#d5ecfb");
    box(25,102,716,55,"#98acbb");
    box(27,104,712,51,"#fff");
    text(q || "Search title, author or subject…",41,139,25,false,q?"#0e2848":"#5a6872",677);
    box(752,102,179,55,"#156a71");
    text("Search",797,139,24,true,"#fff");
    if (!Array.isArray(records)) {
      text("Find a book",30,230,28,true);
      text("Use a title word, a surname or a subject. Try at least three letters.",30,275,23);
      text("Copy the call number to find it on the shelf.",30,313,23);
      box(28,365,901,94,"#dee9eb");
      text("RESEARCH DAY",50,402,18,true,"#115a60");
      text("Local history is in the compact stacks behind the circulation desk.",50,436,23);
    } else if (!records.length) {
      text("No matches",28,239,28,true);
      text("Try a different spelling or a shorter search.",28,281);
    } else {
      text(records.length+" "+(records.length===1?"MATCH":"MATCHES")+
        (records.length>3?"   ·   first 3 shown":"")+"    /    Tap a record to copy its call number",28,194,18,true);
      records.slice(0,3).forEach((b,i) => {
        const selected = b.call === slip, y=v0+i*stride;
        box(28,y,902,stride-5,selected?"#fff4d2":"#ffffff");
        box(28,y,6,stride-5,selected?"#c68722":"#156a71");
        text(b.title,52,y+35,24,true,"#12355a",605);
        text(shelves(b.where),52,y+66,20,false,"#385969",610);
        text(b.call,674,y+34,24,true,"#113853",238);
        text(selected?"COPIED":"AVAILABLE",674,y+65,18,true,"#15625a");
      });
    }
    box(0,501,w,39,"#dde4ea");
    text("MC 01      /      Staff station",28,527,17);
    text(slip ? "Call slip     •     "+slip : "Tuesday, December 15",643,527,17,true);
    map.needsUpdate = true;
  };
}

export function tapCatalog(p) {
  if (!p) return;
  const x = (.5-(p.x-screenX)/.542)*w, y = (.5-(p.y-screenY)/.3)*h;
  if (x < 25 || x > 932) return;
  if (y >= 97 && y <= 161) return x > 747 ? "go" : "edit";
  if (y >= v0 && y < v0+3*stride) return Math.floor((y-v0)/stride);
}
