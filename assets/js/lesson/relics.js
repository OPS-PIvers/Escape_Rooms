// Hero objects are shared by the walkable set and the inspection table.
import * as T from "../../vendor/three.module.min.js";
import { add, mesh, softBox, lathe, standard, printed, canvasMap, nameAll, paperTooth, contact, seeded } from "../kit/craft.js";

function label(text, sub, color, ink) {
  return canvasMap(320,110,(ctx,w,h)=>{
    ctx.fillStyle=color;
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle=ctx.strokeStyle=ink;
    ctx.lineWidth=2;
    ctx.strokeRect(6,6,w-12,h-12);
    ctx.textAlign="center";
    ctx.font="bold 31px Georgia";
    ctx.fillText(text,160,49);
    ctx.font="bold 21px Georgia";
    ctx.fillText(sub,160,84);
    paperTooth(ctx,w,h,205,.35);
  },2);
}
const curve = (path,r,mat) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))),30,r,10),mat);

export function prize() {
  const g = new T.Group();
  g.name = "trophy";
  const silver = standard(0xe7e1d5,.9,.214);
  const patina = standard(0x7a6b55,.8,.37);
  const base = standard(0x241812,.15,.24);
  const stripe = (r,y,h,mat) => add(g,mesh(new T.CylinderGeometry(r,r,h,64),mat),0,y,0);
  add(g,mesh(lathe([[0,.0],[.059,0],[.06,.004],[.06,.01],[.058,.013],[.054,.016],[.054,.021],[.051,.023],[.051,.064],[.055,.067],[.055,.071],[.052,.074],[0,.074]]),base));
  stripe(.054,.019,.002,silver);
  stripe(.054,.067,.002,patina);
  add(g,mesh(lathe([
    [0,.074],[.042,.074],[.041,.079],[.032,.081],[.029,.085],[.024,.088],[.017,.099],[.014,.117],
    [.014,.125],[.019,.129],[.019,.133],[.013,.136],[.017,.151],[.024,.158],[.042,.166],[.053,.176],
    [.059,.19],[.063,.206],[.065,.229],[.066,.255],[.068,.265],[.071,.267],[.071,.271],[.069,.273],
    [.066,.27],[.063,.256],[.062,.23],[.059,.206],[.053,.186],[.044,.174],[.028,.167],[0,.163],
  ],80),silver));
  for(const [r,y] of [[.041,.078],[.018,.13],[.063,.206],[.066,.255],[.07,.27]]) {
    add(g,mesh(new T.TorusGeometry(r,.0015,8,64),patina),0,y,0).rotation.x=Math.PI/2;
  }
  for(const s of [-1,1]) {
    const points=[[.066,.252],[.086,.272],[.108,.27],[.112,.252],[.102,.235],[.08,.211],[.071,.19],[.055,.181]];
    add(g,curve(points.map(([x,y])=>[s*x,y,0]),.0047,silver));
    add(g,curve([[s*.11,.26,0],[s*.101,.255,0],[s*.097,.26,0],[s*.102,.264,0]],.0024,patina));
    for (const [x,y] of [points[0],points.at(-1)]) {
      add(g,mesh(new T.SphereGeometry(.009,16,10),silver),s*x,y,0);
    }
  }
  // The plate wraps around the plinth instead of floating in front.
  const face = label("HOLLOW COUNTY","SPELLING   •   1947","#c9b38d","#3a281d");
  const plate = new T.CylinderGeometry(.0517,.0517,.032,32,1,true,-.95,1.9);
  add(g,mesh(plate,printed(face,.32,{metalness:.42})),0,.044,0);
  const felt = standard(0x162c24,.02,.91);
  stripe(.051,-.0005,.001,felt);
  const mark = printed(null,.46,{metalness:.27});
  const tag = add(g,mesh(new T.PlaneGeometry(.081,.029),mark),0,-.0013,0);
  tag.rotation.x=Math.PI/2;
  g.userData.stamp = code => {
    mark.map?.dispose();
    mark.map = label(code,"PROPERTY   /   P.H.S.","#b7a582","#281a11");
    mark.needsUpdate = true;
  };
  nameAll(g);
  return g;
}

export function tin() {
  const g=new T.Group();
  g.name="capsule";
  const green=standard("#354f41",.37,.42);
  const edge=standard("#766b51",.65,.38);
  const brass=standard("#c49352",.66,.31);
  const panel=new T.MeshStandardMaterial({roughness:.64,metalness:.16});
  const block=(p,m,w,h,d,x,y,z)=>add(p,mesh(softBox(w,h,d,Math.min(.004,d*.25,h*.25,w*.25)),m),x,y,z);
  block(g,green,.3,.012,.4,0,-.114,0);
  for(const sign of [-1,1]) {
    block(g,green,.01,.206,.398,sign*.145,-.009,0);
    block(g,green,.284,.206,.01,0,-.009,sign*.195);
    block(g,edge,.014,.008,.4,sign*.145,.094,0);
    block(g,edge,.284,.008,.014,0,.094,sign*.195);
    for(const x of [-.135,.135]) {
      block(g,edge,.022,.21,.005,x,-.01,sign*.201);
      for(const y of [-.096,.077]) add(g,mesh(new T.SphereGeometry(.004,10,6),brass),x,y,sign*.204);
    }
  }
  add(g,mesh(new T.PlaneGeometry(.15,.12),panel),0,-.022,.201);
  const lid=add(g,new T.Group(),0,.103,-.2);
  block(lid,green,.308,.026,.407,0,.001,.2);
  block(lid,edge,.311,.004,.409,0,-.01,.2);
  block(lid,brass,.038,.04,.007,0,-.014,.206+.2);
  add(lid,curve([[-.055,.016,.2],[-.045,.044,.2],[.045,.044,.2],[.055,.016,.2]],.005,edge));
  for(const x of [-.055,.055])block(lid,brass,.028,.007,.032,x,.017,.2);
  // A lifting tray of letters with a card in Avery's hand.
  const rand=seeded(7);
  const papers=["#d4b690","#ddd1b4","#b9af93","#c9bfa8"].map(c=>standard(c,0,.9));
  for(let i=0;i<16;i++){
    const l=add(g,mesh(new T.BoxGeometry(.223,.008,.132),papers[i%4]),(rand()-.5)*.013,.02+.008*Math.floor(i/2),(i%2?1:-1)*.082);
    l.rotation.y=(rand()-.5)*.22;
  }
  const card=add(g,mesh(new T.PlaneGeometry(.191,.068),printed(label("OPEN TOGETHER","JUNE   •   1957","#e7dbbd","#4b3923"))),0,.082,.08);
  card.rotation.set(-Math.PI/2,0,.12);
  const envelope=add(g,mesh(new T.PlaneGeometry(.18,.066),printed(label("SCORECARD","COUNTY   •   1947","#d9c798","#702812"))),0,.084,-.071);
  envelope.rotation.set(-Math.PI/2,0,-.11);
  nameAll(g);
  const shadow=contact(g,.55,.65);
  shadow.position.y=-.119;
  return { capsule:g, capsuleFront:panel, lid, envelope };
}
