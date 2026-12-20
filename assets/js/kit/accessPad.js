// A small weatherproof door reader. The front is +Z, the mounting
// surface z=0. All keys, including delete and confirm, can be pressed.
import * as T from "../../vendor/three.module.min.js";
import { add, canvasMap, mesh, softBox, standard, printed } from "./craft.js";

export function accessPad(group, name) {
  function place(parent, geo, mat, x,y,z, id=name) {
    const body = add(parent,mesh(geo,mat),x,y,z);
    body.name = id;
    return body;
  }
  const rubber = standard(0x191a1b,.07,.64);
  const body = standard(0x35393d,.32,.33);
  const bezel = standard(0x858785,.71,.31);
  const lit = color => new T.MeshBasicMaterial({color, toneMapped:false});
  place(group,softBox(.105,.16,.012,.004),rubber,0,0,.006);
  place(group,softBox(.102,.157,.019,.007),bezel,0,0,.013);
  place(group,softBox(.098,.154,.017,.007),body,0,0,.016);
  place(group,softBox(.09,.033,.004,.0016),rubber,0,.049,.025);
  const led = place(group,new T.SphereGeometry(.0036,16,10),lit(0xff3020),.036,.049,.027);
  led.scale.z = .53;
  const lcd = place(group,new T.PlaneGeometry(.066,.022),lit(0xffffff),-.006,.049,.0273);
  const screw = new T.CircleGeometry(.0024,16);
  const groove = new T.PlaneGeometry(.0036,.00055);
  for (const x of [-.041,.041]) {
    for (const y of [-.069,.069]) {
      place(group,screw,bezel,x,y,.0246);
      place(group,groove,rubber,x,y,.0248).rotation.z = x*30+y*4;
    }
  }
  const key = softBox(.023,.019,.008,.0028);
  const seat = softBox(.025,.021,.004,.0018);
  const keys = [];
  const face = new T.PlaneGeometry(.015,.013);
  [..."123456789⌫0✓"].forEach((glyph,i) => {
    const x = (i%3-1)*.028, y = .016-Math.floor(i/3)*.024;
    const id = name+":"+glyph;
    const dark = glyph === "⌫", confirm = glyph === "✓";
    const map = canvasMap(60,52,(ctx,w,h) => {
      ctx.font = "bold 43px system-ui";
      ctx.textAlign = "center";
      ctx.fillStyle = confirm ? "#c2ffe7" : dark ? "#fff1c7" : "#ffffff";
      ctx.fillText(glyph,w/2,h-11,w-2);
    });
    const ink = printed(map,.52,{transparent:true,emissive:0x707070,emissiveMap:map});
    place(group,seat,rubber,x,y,.025,id);
    const cap = place(group,key,standard(confirm ? 0x206b50 : dark ? 0x8c3b2f : 0x616367,.12,.45),x,y,.03,id);
    place(cap,face,ink,0,0,.0042,id);
    keys.push({glyph,cap});
  });
  let state;
  return (open, value, key, depth) => {
    for (const {cap,glyph} of keys) cap.position.z = .03 - (key===glyph ? .003*depth : 0);
    const display = open ? "OPEN" : value || "";
    if (state === display) return;
    state = display;
    led.material.color.setHex(open ? 0x5dff72 : 0xff3020);
    lcd.material.map?.dispose();
    lcd.material.map = canvasMap(240,80,(ctx,w,h) => {
      ctx.fillStyle = "#071514";
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle = open ? "#6cff98" : display === "ERROR" ? "#ff9276" : "#e2f5e7";
      ctx.font = "bold 52px monospace";
      ctx.textAlign = "center";
      ctx.fillText(display.padEnd(4,"·").split("").join(" "),w/2,57,w-22);
    },2);
    lcd.material.needsUpdate = true;
  };
}
