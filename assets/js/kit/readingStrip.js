// Punched blue reading guide, with a thin clear line down the middle.
// The parent is a face-up page (Y up, Z increases down the page).
import * as T from "../../vendor/three.module.min.js";
import { add, canvasMap, contact, mesh, printed, softBox, standard } from "./craft.js";

export function readingStrip(parent,name,offset) {
  const frame = add(parent,new T.Group(),0,.002,offset);
  const stock = standard("#28567c",.09,.39,{transparent:true,opacity:.89});
  const lip = standard("#5c91b3",.15,.44);
  const rail = softBox(.008,.00125,.092,.00055);
  const tab = softBox(.021,.00165,.012,.00075);
  function part(shape,mat,x,z) {
    const unit = add(frame,mesh(shape,mat),x,.0009,z);
    unit.name = name;
    return unit;
  }
  for (const s of [-1,1]) {
    part(rail,stock,.00562*s,0);
    part(tab,lip,0,.046*s);
    contact(frame,.011,.095,.006*s,0).position.y = -.00065;
  }
  const marks = canvasMap(78,416,(ctx,w,h) => {
    ctx.fillStyle = "#ffe7ad";
    for (let y=80;y<=336;y+=64) {
      for (const x of [13,48]) ctx.fillRect(x,y-1,17,2.5);
    }
    ctx.fillStyle = "#fafafa";
    for (let y=0;y<2;y++) {
      for (let i=-2;i<3;i++) ctx.fillRect(w/2+i*8,14+y*(h-47),2,19);
    }
  });
  const ink = part(new T.PlaneGeometry(.0195,.104),printed(marks,.6,{transparent:true}),0,0);
  ink.rotation.x = -Math.PI/2;
  ink.position.y = .0018;
  return frame;
}
