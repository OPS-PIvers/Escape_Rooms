// One screen-printed layer for the moulded caps in props.electronics.laptop.
// All dimensions here are mm, with the hinge on the far side of the base.
import * as T from "../../vendor/three.module.min.js";
import { add, canvasMap, mesh, printed } from "./craft.js";

export function keycaps(parent,x=0) {
  const map = canvasMap(288,114,(ctx,w) => {
    const unit = 18.8;
    ctx.fillStyle = "#f2f3ee";
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    function row(y, keys, sizes, scale=5) {
      const widths = keys.map((k,i) => sizes[i] ?? 1);
      let p = (w-widths.reduce((a,b)=>a+b,0)*unit)/2;
      keys.forEach((key,i) => {
        const d = unit*widths[i];
        ctx.font = "500 "+(key.length > 1 ? 3.75 : scale)+"px system-ui";
        ctx.fillText(key,p+d/2,y,d-6);
        p += d;
      });
    }
    row(8,["esc","←","→","↻","□","▤","☼","☀","−","+","F9","F10","F11","F12"],{},4);
    row(24,["~",..."1234567890-=","delete"],{13:1.5});
    row(24+unit,["tab",..."QWERTYUIOP[]","\\"],{0:1.5});
    row(24+2*unit,["search",..."ASDFGHJKL;'","enter"],{0:1.75,12:1.75});
    row(24+3*unit,["shift",..."ZXCVBNM,./","shift"],{0:2.25,11:2.25});
    // The bottom row starts a quarter of a unit earlier.
    ctx.translate(-unit/4,0);
    row(24+4*unit,["ctrl","fn","alt","◊","","alt","←","↕","→"],{3:1.25,4:5,5:1.25});
  },4);
  const ink = printed(map,.75,{transparent:true,depthWrite:false,emissive:0x686868,emissiveMap:map});
  const decal = add(parent,mesh(new T.PlaneGeometry(.288,.114),ink),x,.0182,-.023);
  decal.rotation.x = -Math.PI/2;
}
