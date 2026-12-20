// The rotating hardware in workspace.combination_lock. Ten flat, printed
// faces per barrel so the numbers follow the axle all the way around.
import * as T from "../../vendor/three.module.min.js";
import { add, canvasMap, mesh, printed, tau } from "./craft.js";

const tick = tau / 10;

function barrel() {
  const v = [], uv = [], triangles = [];
  for (let n = 0; n < 10; n++) {
    const end = 1-(n+1)/10;
    for (const corner of [0,1]) {
      const angle = (corner-.5-n)*tick;
      for (const x of [0,1]) {
        v.push((x-.5)*.017, Math.sin(angle)*.015, Math.cos(angle)*.015);
        uv.push(x,end+corner/10);
      }
    }
    const i = n*4;
    triangles.push(i,i+1,i+2, i+2,i+1,i+3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v,3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv,2));
  g.setIndex(triangles);
  g.computeVertexNormals();
  return g;
}

// Centre the parent on the lock body, front toward +Z. Use continuous
// detent positions to carry the short turn from 9 through 0 in either direction.
export function barrels(parent, name) {
  // Inlaid pointers identify the centre row even in shadow.
  const arrow = new T.Shape();
  arrow.moveTo(-.004,-.004);
  arrow.lineTo(.005,0);
  arrow.lineTo(-.004,.004);
  arrow.closePath();
  const shape = new T.ShapeGeometry(arrow);
  const paint = new T.MeshBasicMaterial({color:0xffbc45,toneMapped:false});
  for (const sign of [-1,1]) {
    const marker = add(parent,mesh(shape,paint),sign*.044,.003,.0342);
    if (sign>0) marker.rotation.z = Math.PI;
  }
  const map = canvasMap(96,520,(ctx,w) => {
    const shine = ctx.createLinearGradient(0,0,w,0);
    for (const [p,c] of [[0,"#665c52"],[.06,"#ddd4bb"],[.14,"#fff9e9"],[.8,"#eeeae0"],[.96,"#e0d7be"],[1,"#807463"]])
      shine.addColorStop(p,c);
    ctx.textAlign = "center";
    ctx.font = "bold 44px system-ui";
    for (let n = 0; n < 10; n++) {
      const y = n*52;
      ctx.fillStyle = shine;
      ctx.fillRect(0,y,w,52);
      ctx.fillStyle = "#918974";
      ctx.fillRect(0,y,w,1.5);
      ctx.fillStyle = "#1b1b1e";
      ctx.fillText(n,w/2,y+42);
      for (let j = 0; j < 6; j++) {
        ctx.fillStyle = "#8c887f";
        ctx.fillRect(9,y+5+j*8,8,2);
        ctx.fillRect(w-17,y+5+j*8,8,2);
      }
    }
  },2);
  const g = barrel();
  const brass = printed(map,.36,{metalness:.13,emissiveMap:map,emissive:0x525252});
  const wheels = Array.from({length:4},(_,i) => {
    const wheel = add(parent,mesh(g,brass),(i-1.5)*.019,.003,.022);
    wheel.name = name;
    return wheel;
  });
  return digits => wheels.forEach((w,i) => w.rotation.x = -digits[i]*tick);
}
