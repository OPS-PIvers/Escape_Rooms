// Close-range marks stay on the moving lids and clock door. Only the
// transparent marks are drawn over the baked oak, preserving its lighting.
import * as T from "../../vendor/three.module.min.js";
import { canvasMap, paperTooth, seeded, printed, standard, add, mesh, contact, softBox } from "../kit/craft.js";
import { deskLabel } from "./case.js";

export function schoolwork(scene, pivots) {
  const dial = canvasMap(300,300,(ctx,w,h)=>{
    const ivory = ctx.createRadialGradient(157,175,75,150,150,150);
    ivory.addColorStop(0,"#f4e9cd");
    ivory.addColorStop(.89,"#d8c6a0");
    ivory.addColorStop(1,"#75614a");
    ctx.fillStyle=ivory;
    ctx.fillRect(0,0,w,h);
    paperTooth(ctx,w,h,331,.21);
    ctx.translate(150,150);
    ctx.fillStyle="#241d15";
    ctx.textAlign="center";
    ctx.font="bold 11px Georgia";
    ctx.fillText("PINE HOLLOW",0,-48);
    ctx.font="9px Georgia";
    ctx.fillText("REGULATOR",0,60);
    ctx.font="bold 32px Georgia";
    for(let i=0;i<60;i++) {
      const a=i*Math.PI/30;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(-1,-139,i%5===0?4:1.4,i%5===0?12:6);
      ctx.restore();
      if(i%5===0)ctx.fillText(String(i/5||12),104*Math.sin(a),10-104*Math.cos(a));
    }
    ctx.beginPath();
    ctx.arc(0,0,9,0,2*Math.PI);
    ctx.fill();
  },2);
  const face = add(scene,mesh(new T.CircleGeometry(.193,64),printed(dial)),0,3.1,-3.469);
  face.name="clock";
  pivots.clock.attach(face);
  const spindle = add(scene,mesh(new T.SphereGeometry(.009,16,8),standard(0xd5a753,.6,.25)),0,3.1,-3.455);
  pivots.clock.attach(spindle);

  for (const [k,lid] of pivots.lids.entries()) {
    const marks = canvasMap(600,320,(ctx,w,h)=>{
      const r=seeded((k+123)*2089);
      // Pen scratches, pencil tests and ink blots differ on every seat.
      for(let i=0;i<55;i++) {
        const x=r()*w,y=r()*h;
        ctx.lineWidth=.3+r()*1.6;
        ctx.strokeStyle=i%2?"#260e0866":"#f9d69a63";
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.lineTo(x+8+36*r(),y+8*r()-4);
        ctx.stroke();
      }
      const x=430+r()*120;
      for(let j=0;j<25;j++) {
        ctx.fillStyle="rgba(23,25,47,"+(.18+r()*.5)+")";
        ctx.beginPath();
        ctx.arc(x+(r()-.5)*88,r()*70,r()**4*5+.3,0,Math.PI*2);
        ctx.fill();
      }
      if(k%3!==1){
        ctx.save();
        ctx.translate(63+r()*280,80+r()*150);
        ctx.rotate(r()-.5);
        ctx.font="italic 22px Georgia";
        const doodle=["M + J","7 × 8 = 56","P.H.S.","1946","A B C","June 6","I O U"][k%7];
        ctx.fillStyle="#ffdfaa6b";
        ctx.fillText(doodle,0,1);
        ctx.fillStyle="#2a160eac";
        ctx.fillText(doodle,0,0);
        ctx.restore();
      }
      // A small enamel seat number, readable when comparing the register.
      ctx.fillStyle="#25190f";
      ctx.fillRect(27,18,72,38);
      ctx.fillStyle="#b38a51";
      ctx.fillRect(28,19,70,35);
      ctx.fillStyle="#392410";
      ctx.font="bold 27px Georgia";
      ctx.fillText(deskLabel(k),45,46);
      for(const x of [35,91]){
        ctx.beginPath();
        ctx.arc(x,36,2.7,0,Math.PI*2);
        ctx.fill();
      }
    },1);
    const top = add(lid,mesh(new T.PlaneGeometry(.592,.312),printed(marks,.76,{transparent:true,depthWrite:false})),0,.0068,.16);
    top.rotation.x=-Math.PI/2;
    top.name="lid-"+k;
  }

  const sheet = (x,z,y,w,h,turn,name,map) => {
    const stack = add(scene,new T.Group(),x,y,z);
    stack.rotation.y=turn;
    const page=add(stack,mesh(new T.PlaneGeometry(w,h),printed(map)),0,.0007,0);
    page.rotation.x=-Math.PI/2;
    page.name=name;
    return stack;
  };
  const roll = canvasMap(300,220,(ctx,w,h)=>{
    ctx.fillStyle="#244039";ctx.fillRect(0,0,w,h);
    ctx.strokeStyle="#c7a665";ctx.lineWidth=2;ctx.strokeRect(7,7,286,206);ctx.strokeRect(12,12,276,196);
    ctx.fillStyle="#d9b978";ctx.textAlign="center";
    ctx.font="bold 15px Georgia";ctx.fillText("P I N E   H O L L O W",150,53);
    ctx.font="bold 32px Georgia";ctx.fillText("REGISTER",150,104);
    ctx.fillRect(87,118,126,1);
    ctx.font="18px Georgia";ctx.fillText("Grade VII",150,149);
    ctx.font="bold 16px Georgia";ctx.fillText("1946  –  1947",150,180);
    paperTooth(ctx,w,h,49,.4);
  });
  sheet(1.1,-2.59,.989,.301,.221,.1,"roll-book",roll);
  const note = canvasMap(215,280,(ctx,w,h)=>{
    ctx.fillStyle="#f7ecd4";ctx.fillRect(0,0,w,h);
    paperTooth(ctx,w,h,934,.26);
    ctx.fillStyle="#702c22";ctx.textAlign="center";ctx.font="bold 12px Georgia";ctx.fillText("PINE HOLLOW SCHOOL",w/2,26);
    ctx.fillRect(18,34,180,1);
    ctx.fillStyle="#392b28";ctx.textAlign="left";ctx.font="italic 12px Georgia";
    ["14 February 1957","My dear,","Thank you for staying. Ten years","ago, my class of 1947 hid a time","capsule somewhere in this building.","They were to open it together this","June. At dawn the wreckers come.","","Start at the board. My register","is here on the desk."].forEach((line,i)=>ctx.fillText(line,i?17:100,52+i*17));
    ctx.font="italic 23px Georgia";ctx.fillText("E. Avery",99,248);
  });
  sheet(1.44,-2.565,.976,.215,.28,-.06,"papers",note);
  // Pairs of wire rims, arms folded on the table, separated from the
  // register so neither their shadow nor their hit area covers the letter.
  const glasses = add(scene,new T.Group(),1.16,.96,-2.315);
  glasses.rotation.y=-.19;
  contact(glasses,.193,.093);
  const gold=standard(0xb3884e,.58,.24);
  const glass=new T.MeshBasicMaterial({color:0xb4dbea,transparent:true,opacity:.14,depthWrite:false});
  for(const side of [-1,1]){
    const rim=add(glasses,mesh(new T.TorusGeometry(.025,.0016,8,48),gold),side*.033,.012,0);
    rim.rotation.x=-1.27;
    add(rim,mesh(new T.CircleGeometry(.024,48),glass));
    const arm=add(glasses,mesh(softBox(.115,.003,.003,.001),gold),0,.003,side*.008);
    arm.rotation.y=.2*side;
  }
  add(glasses,mesh(new T.TorusGeometry(.008,.0016,8,22,Math.PI),gold),0,.012,0);
  glasses.traverse(o=>{if(o.isMesh)o.name="roll-book";});
}
