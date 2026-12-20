// A live version of the kit's bound reference volume. Like the diary in
// The Last Lesson, it has cloth boards, raised spine bands and a gilt
// imprint. The book opens at the last leaf. +Z is out of the page.
import * as T from "../../vendor/three.module.min.js";
import { add, canvasMap, contact, mesh, paperTooth, printed, softBox, standard } from "./craft.js";

export function face(parent,w,h,material,x,y,z,name="") {
  const page=add(parent,mesh(new T.PlaneGeometry(w,h),material),x,y,z);
  page.name=name;
  return page;
}

export function shade(parent,w,h,x,y,z) {
  const m=contact(parent,w,h,x);
  m.rotation.x=0;
  m.position.set(x,y,z);
  return m;
}

const block=(parent,w,h,d,r,m,x,y,z)=>add(parent,mesh(softBox(w,h,d,r),m),x,y,z);

export function boundVolume({width:w,height:h,depth,cloth,jacket,lastPage,lining}) {
  const g=new T.Group();
  const spine=standard(cloth,.03,.66);
  const gold=standard(0xc3985b,.58,.39);
  // The binding is sprung a little by the contents in the back.
  const fold=.016;
  const thickness=Math.max(.013,depth-fold-.006);
  const board=softBox(w,h,.004,.0014);
  add(g,mesh(board,spine),w/2,0,0);
  face(g,w-.007,h-.007,printed(lining),w/2,0,.00216);
  const pivot=add(g,new T.Group(),0,0,fold);
  const cut=canvasMap(112,512,(ctx,W,H)=>{
    ctx.fillStyle="#f1e2bb";
    ctx.fillRect(0,0,W,H);
    for (let i=0;i<W;i++) {
      ctx.fillStyle=i%13===0?"#512d1361":i%3===0?"#512d1321":"#f8f4e350";
      ctx.fillRect(i,0,1,H);
    }
    paperTooth(ctx,W,H,1957,.17);
  },1);
  const stock=printed(cut,.84);
  const edge=standard(0xe4cfa8,0,.84);
  block(pivot,w-.008,h-.009,thickness,.001,[edge,stock],w/2,0,thickness/2);
  add(pivot,mesh(board,spine),w/2,0,thickness+.002);
  const foil=printed(jacket,.49,{bumpMap:jacket,bumpScale:.00035});
  face(pivot,w-.002,h-.002,foil,w/2,0,thickness+.00412,"binding");
  const page = face(pivot,w-.009,h-.01,printed(lastPage),w/2,0,-.00015,"flyleaf");
  page.rotation.y = Math.PI;
  // Slightly raised shoulders and the convex head of the binding.
  block(pivot,.015,h,thickness+.006,.005,spine,.003,0,thickness/2+.001);
  for(const y of [-.412,-.38,.38,.412])
    block(pivot,.0155,.002,thickness+.0065,.00075,gold,.003,y*h,thickness/2+.001);
  const groove=standard(0x52351d,.15,.8);
  block(g,.006,h-.004,.004,.001,groove,.006,0,.002);
  return {
    group:g,
    open(t) { pivot.rotation.y=-(Math.PI-.14)*t; },
  };
}

// A small pocket envelope with a gummed, hinged triangular flap. Contents
// start inside the pocket, between the backing and the folded side panels.
export function envelope(parent,{width:w,height:h,ink,colour=0xefdab3}) {
  const g=add(parent,new T.Group());
  const d=.0117;
  const paper=standard(colour,.01,.92,{side:T.DoubleSide});
  const adhesive=standard(0xc2a77e,.03,.87,{side:T.DoubleSide});
  const base=block(g,w,h,.001,.00035,paper,0,0,0);
  base.name="envelope";
  const end=w/2, top=h/2;
  function fold(parent,points,z,m) {
    const outline=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    const sheet=add(parent,mesh(new T.ShapeGeometry(outline),m),0,0,z);
    sheet.name="envelope";
    return sheet;
  }
  for(const s of [-1,1]) {
    block(g,.0015,h,d,.0005,paper,end*s,0,d/2);
    fold(g,[[s*end,-top],[s*end,top],[s*.009,-.007]],d-.00036,adhesive);
    fold(g,[[s*end,-top],[s*end,top],[s*.01,-.008]],d-.00024,paper);
  }
  block(g,w,.0015,d,.0005,paper,0,-top,d/2);
  const front=[[-end,-top],[-.012,.002],[.012,.002],[end,-top]];
  fold(g,front,d,standard(0xe4cba3));
  face(g,w*.54,h*.32,printed(ink,.64,{transparent:true,depthWrite:false}),0,-.028,d+.0002,"envelope");
  const hinge=add(g,new T.Group(),0,top,d+.00055);
  const flap=[[-end,0],[-.008,-h*.61],[0,-h*.63],[.008,-h*.61],[end,0]];
  fold(hinge,flap,0,paper);
  const seam=add(hinge,mesh(new T.TubeGeometry(
    new T.CatmullRomCurve3(flap.map(([x,y])=>new T.Vector3(x,y,0)),false,"catmullrom",.1),
    32,.00042,6,false),adhesive));
  seam.name="envelope";
  const gum=fold(hinge,flap,-.00015,adhesive);
  gum.scale.set(.92,.85,1);
  shade(g,w*1.14,h*1.19,.001,-.003,-.00066);
  return {
    group:g,
    open(t) {
      hinge.rotation.x=-t*(Math.PI-.09);
      hinge.position.z=d+.00055-.0108*t;
    }
  };
}
