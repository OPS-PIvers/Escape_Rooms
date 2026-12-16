// A tabletop transparency viewer. Local +Z points out into the aisle.
import * as T from "../../vendor/three.module.min.js";
import { add, mesh, softBox, standard, printed, canvasMap, contact, nameAll, paperTooth } from "../kit/craft.js";
import { asset } from "../archiveModel.js";

export function slideViewer(scene) {
  const stand = add(scene, new T.Group(), -3.755, 1.3, 2.33);
  stand.rotation.y = Math.PI / 2 - .12;
  stand.name = "viewer";
  const enamel = standard(0x34514e, .24, .32);
  const black = standard(0x201e1b, .15, .44);
  const brass = standard(0xc48a43, .54, .26);
  const ivory = standard(0xe0d4b4);
  function block(parent, mat, w, h, d, r, x, y, z) {
    return add(parent, mesh(softBox(w,h,d,r), mat), x,y,z);
  }
  contact(stand,.47,.34);
  block(stand,black,.324,.026,.216,.009,0,.013,0);
  block(stand,enamel,.342,.053,.234,.013,0,.045,0);
  block(stand,brass,.342,.004,.233,.001,0,.041,0);
  const hood = add(stand,new T.Group(),0,.173,-.003);
  hood.rotation.x = -.35;
  block(hood,enamel,.302,.224,.128,.018,0,0,-.018);
  block(hood,brass,.28,.196,.018,.006,0,0,.048);
  block(hood,black,.272,.188,.022,.008,0,0,.055);
  const film = new T.TextureLoader().load(asset("assets/lesson/proofs.webp"));
  film.colorSpace = T.SRGBColorSpace;
  film.repeat.set(.493,.493);
  const glass = new T.MeshBasicMaterial({map:film,color:0xffedd3});
  add(hood,mesh(new T.PlaneGeometry(.236,.157),glass),0,0,.067);
  for (const side of [-1,1]) {
    const wheel = add(hood,mesh(new T.CylinderGeometry(.029,.029,.027,36),black),side*.159,-.025,0);
    wheel.rotation.z = Math.PI/2;
    add(wheel,mesh(new T.CylinderGeometry(.021,.021,.03,36),brass));
    for (const y of [-.083,.083]) {
      const screw = add(hood,mesh(new T.CylinderGeometry(.003,.003,.003,12),brass),side*.129,y,.067);
      screw.rotation.x = Math.PI/2;
    }
  }
  const badge = canvasMap(350,55,(ctx,w,h)=>{
    ctx.fillStyle="#deb16a";ctx.fillRect(0,0,w,h);
    paperTooth(ctx,w,h,47,.23);
    ctx.fillStyle="#35291f"; ctx.font="bold 31px Georgia"; ctx.textAlign="center";
    ctx.fillText("P. H.   •   CAMERA CLUB",175,39);
  });
  add(stand,mesh(new T.PlaneGeometry(.209,.027),printed(badge)),0,.047,.12);
  const pilot = new T.MeshBasicMaterial({color:0xff9935});
  add(stand,mesh(new T.SphereGeometry(.009,16,10),pilot),.14,.049,.116);
  const letter = canvasMap(290,200,(ctx,w,h)=>{
    ctx.fillStyle="#eadcb9";ctx.fillRect(0,0,w,h);
    paperTooth(ctx,w,h,179,.23);
    ctx.fillStyle="#61402a";ctx.font="italic 28px Georgia";
    ctx.fillText("They got it wrong.",22,150);
    ctx.fillStyle="#912c1c";ctx.font="bold 18px monospace";
    ctx.fillText("PHOTOGRAPHS  /  1947",24,44);
    ctx.fillRect(24,58,241,2);
  });
  const papers = add(scene,new T.Group(),-3.739,1.301,3.135);
  papers.rotation.y = 1.33;
  papers.name = "viewer";
  contact(papers,.43,.3);
  block(papers,ivory,.29,.007,.2,.002,0,.004,0);
  add(papers,mesh(new T.PlaneGeometry(.29,.2),printed(letter)),0,.008,0).rotation.x=-Math.PI/2;
  for(let i=0;i<4;i++) {
    const mount = add(papers,new T.Group(),.067+.031*i,.01+.002*i,-.029);
    mount.rotation.y = .42-.23*i;
    block(mount,ivory,.053,.0018,.052,.0005,0,0,0);
    add(mount,mesh(new T.PlaneGeometry(.038,.025),black),0,.001,0).rotation.x=-Math.PI/2;
  }
  nameAll(stand);
  nameAll(papers);
  return (s) => {
    // The lamp shows the last seated slide, including on a partial reload.
    const id = s.frames.at(-1) ?? 0;
    film.offset.set(.003 + .5*(id%2), .503 - .5*Math.floor(id/2));
    pilot.color.set(s.seen.includes("developed") ? 0xb7ff91 : 0xff9935);
  };
}
