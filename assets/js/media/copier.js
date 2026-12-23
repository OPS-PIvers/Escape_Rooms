// Secure release on the actual copier glass. Use one display both in the
// room and during inspection. Hit areas use the LCD's own texture space.
import * as T from "../../vendor/three.module.min.js";
import { add, canvasMap, mesh } from "../kit/craft.js";
import { launch } from "../kit/paperFeed.js";
import { JOB } from "./story.js";

const width=750, height=450;
const keys = [..."123456789⌫0✓"];
const left=438, top=87, dx=98, dy=86;
export function copierKey(uv) {
  if (!uv) return;
  const x=uv.x*width-left, y=(1-uv.y)*height-top;
  if (x<0 || x>=3*dx || y<0 || y>=4*dy) return;
  return keys[Math.floor(y/dy)*3+Math.floor(x/dx)];
}

export function touchDisplay(parent) {
  // Coordinates of props.copier.copier(). The display surface stands 1 mm
  // proud of the metal surround, above the glass and below the two keys.
  const panel = add(parent,new T.Group(),.404,1.037,.19);
  panel.rotation.x = .55;
  const map = canvasMap(width,height,()=>{},1.5);
  const face = new T.MeshBasicMaterial({map,toneMapped:false});
  const lcd = add(panel,mesh(new T.PlaneGeometry(.25,.15),face),0,.0145,-.005);
  lcd.name = "copier-screen";
  lcd.rotation.x = -Math.PI/2;
  for (const [x,key] of [[-.135,"⌫"],[.135,"✓"]]) {
    const glyph = canvasMap(64,64,(ctx,w,h)=>{
      ctx.font = "bold 41px system-ui";
      ctx.textAlign = "center";
      ctx.fillStyle = x>0 ? "#082f26" : "#d7e8fa";
      ctx.fillText(key,w/2,h*.72,48);
    });
    const cap = add(panel,mesh(new T.CircleGeometry(.0065,24),
      new T.MeshBasicMaterial({map:glyph,transparent:true,depthWrite:false})),x,.0159,.062);
    cap.name="copier:"+key;
    cap.rotation.x=-Math.PI/2;
  }

  const ctx=map.image.getContext("2d");
  const block=(x,y,w,h,colour,r=0)=>{
    ctx.fillStyle=colour;
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fill();
  };
  function ink(text,x,y,size,colour="#f5faff",bold=false,max=width-50) {
    ctx.fillStyle=colour;
    ctx.font=(bold?"bold ":"")+size+"px system-ui,sans-serif";
    ctx.fillText(text,x,y,max);
  }
  let last;
  return (s,pose) => {
    const count = pose.feed == null ? 0 : 1+[1,2,3].filter(i=>pose.feed>=launch(i)).length;
    const pin = pose.pin || "", pad = pose.enterPIN;
    const down = pose.copierDepth>0 ? pose.copierKey : "";
    const status = [s.released,pin,count,pad,down].join("/");
    if (last === status) return;
    last = status;
    const bg = ctx.createLinearGradient(0,0,width,height);
    bg.addColorStop(0,"#24548c");
    bg.addColorStop(1,"#0a2547");
    block(0,0,width,height,bg);
    block(0,0,width,65,"#081f39");
    for (let i=0;i<3;i++) block(27+i*12,40-i*8,8,9+i*8,"#7ddbbe");
    ink("MC  /  01",76,45,26,"#d6e7fb",true);
    ink(s.released?"PRINT":"PRIVATE PRINT",501,44,25,"#ffd986",true,225);
    if (s.released) {
      ink(count?"Printing…":"Ready",35,179,60,"#fff",true);
      ink(count?"Releasing held pages":"No held jobs",36,238,33,"#d2e8ff");
      for (let i=0;i<4;i++) block(39+i*170,301,160,22,i<count?"#91f2df":"#557294",4);
      ink(count ? "Page "+count+" of 4":"Job complete",39,375,26);
    } else {
      const warn = pin==="ERROR";
      block(24,94,176,42,"#f6c05a",4);
      ink("HELD JOB",42,124,24,"#16283b",true);
      ink(JOB,26,193,pad?34:46,"#fff",true,pad?389:690);
      ink("from LIBSRV01, not in directory",28,239,pad?26:32,"#d4e7fa");
      ink("2 printed    ·    4 held",28,281,pad?24:29);
      if (pad) {
        block(26,312,372,78,warn?"#ffddbb":"#f5faff",6);
        ink(warn?"Try again":"PIN    "+pin.padEnd(4,"_").split("").join("   "),50,365,37,
          warn?"#8c331b":"#0b3159",true,323);
        ink("Press ✓ to release",28,425,23,"#bedaf5");
        keys.forEach((k,i)=>{
          const x=left+dx*(i%3), y=top+dy*Math.floor(i/3);
          block(x,y,dx-7,dy-7,k===down?"#ffdb93":k==="✓"?"#158772":k==="⌫"?"#405e85":"#e9f2fc",7);
          ctx.textAlign="center";
          ink(k,x+(dx-7)/2,y+54,42,(i===9||i===11)&&k!==down?"#fff":"#143451",true);
          ctx.textAlign="start";
        });
      } else {
        block(24,327,700,80,"#11325a",8);
        ink("Release with PIN",50,379,35,"#ffdc9c",true);
        for (let i=0;i<4;i++) block(495+i*53,359,21,21,"#ffd782",11);
      }
    }
    map.needsUpdate=true;
  };
}
