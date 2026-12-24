import {handwriting,bandPlan,serviceSheet} from "./letter.js";
import {drawStrain} from "./exhibits.js";
import {prints} from "./prints.js";
import {asset} from "../archiveModel.js";
import * as T from "../../vendor/three.module.min.js";
import {fan} from "./instruments.js";
import {cranks,keyLog,frameMarks,frameTime,watchMinutes,offsets,tideHeight,trace, codes, letters, sectorName, marks, landmarks} from "./case.js";

const v = (...a) => new T.Vector3(...a);
function label(part,width,height,scale,position,rotation,paint){
  const canvas=document.createElement("canvas");
  canvas.width=Math.round(width*scale);
  canvas.height=Math.round(height*scale);
  const ctx=canvas.getContext("2d");
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}));
  mesh.position.copy(position);
  mesh.rotation.set(...rotation);
  mesh.name=part.name;
  mesh.userData.print=true;
  part.add(mesh);
  ctx.scale(canvas.width/1000,canvas.width/1000);
  ctx.textAlign="center";
  ctx.textBaseline="middle";
  paint(ctx,1000*height/width);
  return mesh;
}

function paper(ctx,h){
  ctx.fillStyle="#c9b992";
  ctx.fillRect(0,0,1000,h);
  ctx.fillStyle="#293331";
  ctx.strokeStyle="#293331";
}
function projectedFrame(g,h,c,index,printed){
  const [split,down,connected]=frameMarks(c,index);
  g.fillStyle="#312926";
  g.fillRect(0,0,1000,h);
  // Until it is printed the reader only shows which frame this is.
  g.fillStyle="#e9dab9";
  g.font="bold 83px monospace";
  g.fillText("K / "+"ABCD"[index],506,147);
  if(!printed)return;
  g.fillText(frameTime(c,index),524,h-110);
  g.translate(408,h/2);
  g.strokeStyle=g.fillStyle="#ffddb5";g.lineWidth=20;
  for(const r of [266,333]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}
  const dir=down?-1:1;
  g.beginPath();g.moveTo(0,-246*dir);g.lineTo(61,-128*dir);g.lineTo(-61,-128*dir);g.fill();
  if(split){
    g.beginPath();g.moveTo(-246,-85);g.lineTo(-53,35);g.lineTo(153,135);
    g.moveTo(-53,35);g.lineTo(127,-121);g.stroke();
  }
  for(const y of [-147,147]){g.beginPath();g.arc(460,y,47,0,Math.PI*2);g.stroke()}
  if(connected)g.fillRect(436,-147,48,294);
}

// The pilot chart on the wall, set the way a survey office would print one:
// a graduated neat line, soundings in small italics and the transits ruled
// across nine squares. The sheet itself is plain stock until its picture comes.
function pilotChart(g,h,c,picture){
  const ink="#2b3536",x0=170,y0=86,w=260,t=187,serif="Georgia, 'Liberation Serif', serif";
  g.fillStyle="#cbbd98";g.fillRect(0,0,1000,h);
  if(picture)g.drawImage(picture,0,0,1000,h);
  else{g.fillStyle="#b2c1b3";g.fillRect(x0,y0,3*w,3*t)}
  g.strokeStyle=g.fillStyle=ink;
  g.lineWidth=2.6;g.strokeRect(17,17,966,h-34);
  g.lineWidth=1;g.strokeRect(27,27,946,h-54);
  // The scale round the edge: every other division is filled.
  for(let i=0;i<48;i+=2){const q=946/48;g.fillRect(27+i*q,18.5,q,7);g.fillRect(27+i*q,h-25.5,q,7)}
  for(let i=0;i<34;i+=2){const q=(h-54)/34;g.fillRect(18.5,27+i*q,7,q);g.fillRect(974.5,27+i*q,7,q)}
  for(let i=0;i<3;i++){
    g.font=`italic bold 28px ${serif}`;
    g.fillText(landmarks[i],x0+w*(i+.5),61);
    g.fillText(marks[i],96,y0+t*(i+.5));
  }
  // Soundings, shoaling toward the west shore. Numbers only: nothing to solve.
  g.font=`italic 13.5px ${serif}`;g.fillStyle="#5d6f70";
  for(let i=0;i<17;i++)for(let j=0;j<13;j++){
    const n=Math.sin(i*12.9898+j*78.233)*43758.5453,r=n-Math.floor(n),x=x0+20+i*46.4+r*16,y=y0+20+j*44.6+((r*7.3)%1)*13;
    if(r<.17||x>x0+3*w-14)continue;
    const cx=(x-x0)%w-w/2,cy=(y-y0)%t-t/2;
    if(Math.abs(cx)<58&&Math.abs(cy)<34)continue;
    g.fillText(Math.round(4+i*2.1+6*r+3*Math.sin(j*.9)),x,y);
  }
  g.lineWidth=1.6;g.strokeStyle=ink;
  for(let i=0;i<4;i++){
    g.beginPath();g.moveTo(x0+i*w,y0);g.lineTo(x0+i*w,y0+3*t);g.stroke();
    g.beginPath();g.moveTo(x0,y0+i*t);g.lineTo(x0+3*w,y0+i*t);g.stroke();
  }
  for(let i=0;i<9;i++){
    const col=i%3,row=Math.floor(i/3),x=x0+col*w,y=y0+row*t;
    g.lineWidth=1.5;
    for(const left of [true,false]){
      g.strokeStyle=g.fillStyle=left?"#1f6460":"#a23a26";
      g.beginPath();g.moveTo(x,left?y+t:y);g.lineTo(x+w,left?y:y+t);g.stroke();
      g.font="bold 25px Arial, 'Liberation Sans', sans-serif";
      const tag=left?"R"+(col+row+1):"F"+(col-row+3),ty=y+(left?t-19:20);
      g.save();g.fillStyle="#b2c1b3";g.fillRect(x+47,ty-15,40,30);g.restore();
      g.fillText(tag,x+67,ty+1);
    }
    g.fillStyle="#cbbd98";g.fillRect(x+w/2-45,y+t/2-27,90,54);
    g.strokeStyle=ink;g.lineWidth=1.2;g.strokeRect(x+w/2-45,y+t/2-27,90,54);
    g.fillStyle="#1d2829";g.font=`bold 47px ${serif}`;
    g.fillText(sectorName(c.chart[i]),x+w/2,y+t/2+2);
  }
  g.fillStyle=ink;g.font=`italic 15px ${serif}`;
  g.fillText("Soundings in feet. North is at the top of the sheet.",560,h-40);
}

function printed(parts,c) {
  // Two scraps taped to the tiles: one about the headphones, one about the milk.
  const scrap=(part,w,h,at,turn,stock,rows)=>label(part,w,h,3600,at,[0,Math.PI/2,turn],(g,H)=>{
    g.fillStyle=stock;g.fillRect(0,0,1000,H);
    g.fillStyle="rgba(214,196,140,.55)";g.fillRect(385,0,230,92);
    g.fillStyle="#1d3a4c";g.font="150px Note, cursive";
    rows.forEach((row,i)=>g.fillText(row,500,215+i*158,900));
  });
  scrap(parts.headset,.104,.078,v(-3.7472,1.022,.985),.035,"#aea486",["Jack’s snapped in the","set. Leave it be.","Kit"]);
  scrap(parts.west,.094,.072,v(-3.7472,1.030,2.085),-.05,"#a7a690",["Whoever had the last","of the milk: I know.","Nell"]);
  label(parts.brief,.211,.304,3880,v(.093,.936,-.363),[-Math.PI/2,-.126,0,"YXZ"],handwriting);
  label(parts.schedule,.211,.304,3580,v(-3.234,.921,-.683),[-Math.PI/2,Math.PI/2+.098,0,"YXZ"],(g,h)=>bandPlan(g,h,c));
  label(parts.service,.211,.304,3580,v(3.261,.920,1.411),[-Math.PI/2,-Math.PI/2-.134,0,"YXZ"],serviceSheet);
  const chart=label(parts.chart,1.16,.817,1500,v(-3.6,1.71,1.77),[0,Math.PI/2,0],(g,h)=>pilotChart(g,h,c));
  if(prints.chart){
    const sheet=new Image();
    sheet.onload=()=>{pilotChart(chart.material.map.image.getContext("2d"),1000*.817/1.16,c,sheet);chart.material.map.needsUpdate=true};
    sheet.src=asset(prints.chart);
  }
  label(parts.index,.458,.225,1480,v(3.092,.952,-1.509),[-Math.PI/2,-Math.PI/2-.02,0,"YXZ"],(g,h)=>{
    paper(g,h);
    g.font="bold 58px monospace";
    for(let i=0;i<6;i++){
      const x=58+Math.floor(i/3)*500,y=82+i%3*160;
      g.fillText(letters[i],x,y);
      [...codes[i]].forEach((n,j)=>{
        for(let k=0;k<Number(n);k++){
          g.beginPath();g.arc(x+103+j*119+k*25,y,9,0,2*Math.PI);g.fill();
        }
      });
    }
  });
  label(parts.tide,.418,.182,1660,v(-1.482,1.132,-2.62),[0,0,0],(g,h)=>{
    paper(g,h);
    g.font="bold 26px monospace";
    for(let i=0;i<=5;i++){
      g.fillText(i,28,395-i*70);
      g.fillRect(53,395-i*70,943,2);
    }
    g.strokeStyle="#a33123";
    g.lineWidth=7;g.beginPath();
    for(let i=0;i<=900;i++){
      g.lineTo(70+i,395-70*tideHeight(c,i/900));
    }
    g.stroke();
    g.fillStyle="#293331";g.fillText("03:20",105,418);g.fillText("16:20",945,418);
    g.fillStyle="#a33123";
    g.beginPath();g.arc(970,395-70*c.level,10,0,Math.PI*2);g.fill();
  });
}

// Six standing orders on the board, and the rules inside the key press.
const orders=[
  ["STORM SHUTTERS",["Close the seaward shutters when","the glass falls below 980.","Log the time."]],
  ["WET GEAR","Oilskins on the hooks.|Boots off at the door.|Nothing dripping goes in|Projection.".split("|")],
  ["TOWER LIGHT",["No lens goes into the lamp","without a second signature on","its certificate."]],
  ["WATCHES",["Two on duty from dusk to dawn.","Nobody leaves the set while a","boat is out."]],
  ["FOG BELL",["One stroke a minute in fog.","Continuous means recall. The","launch will come."]],
  ["TRIAL",["The automatic light stays on","test until further notice.","Questions to the Director."]],
];
function notices(parts){
  orders.forEach(([title,lines],i)=>{
    const col=i%3,row=Math.floor(i/3),turn=[-.05,.03,-.02,.06,-.04,.02][i];
    label(parts.notice,.211,.303,2300,v(2.118-(col-1)*.397,1.412+.364*row,3.1835),[0,Math.PI,turn],(g,h)=>{
      g.fillStyle="#d8cfb6";g.fillRect(0,0,1000,h);
      g.fillStyle="#7d2f1f";g.font="bold 62px monospace";g.fillText("STANDING ORDER "+(i+1),500,250);
      g.fillRect(90,300,820,6);
      g.fillStyle="#232b2b";g.font="bold 80px monospace";g.fillText(title,500,400);
      g.textAlign="left";g.font="47px monospace";
      lines.forEach((t,j)=>g.fillText(t,75,540+j*82));
      g.textAlign="center";g.font="74px Note, cursive";g.fillStyle="#1a4358";g.fillText("D. Vale",690,h-330);
      g.save();g.translate(330,h-190);g.rotate(-.12);g.strokeStyle=g.fillStyle="#a23a28";g.lineWidth=7;
      g.strokeRect(-190,-50,380,100);g.font="bold 50px monospace";g.fillText("CARRA",0,4);g.restore();
    });
  });
  label(parts.keypress,.2,.25,3000,v(1.3317,1.67,3.1105),[0,Math.PI+1.02,0],(g,h)=>{
    g.fillStyle="#d8cfb6";g.fillRect(0,0,1000,h);
    g.fillStyle="#7d2f1f";g.font="bold 92px monospace";g.fillText("KEYS",500,130);g.fillRect(90,195,820,7);
    g.fillStyle="#232b2b";g.textAlign="left";g.font="54px monospace";
    ["Sign every key out.","Sign it back in.","","Red labels need the","duty technician’s","leave.","","Set the crank, then","seal it."].forEach((t,i)=>g.fillText(t,95,300+i*98));
  });
}

// The day sheet, the crank's tag and counter, and the lens in the strain
// viewer. These carry the three exhibits, so they agree with the case.
function exhibitFaces(parts,c){
  label(parts.register,.262,.312,1900,v(1.065,1.0265,3.3548),[0,Math.PI,0],(g,h)=>{
    g.fillStyle="#e6dcbf";g.fillRect(0,0,1000,h);
    g.fillStyle="#7d2f1f";g.font="bold 52px monospace";g.fillText("TOWER LIGHT / KEYS",500,150);
    g.font="bold 31px monospace";g.fillText("17 NOVEMBER 1978",500,208);
    g.strokeStyle="#6e8583";g.lineWidth=2;
    for(let i=0;i<9;i++){g.beginPath();g.moveTo(45,330+i*92);g.lineTo(955,330+i*92);g.stroke()}
    for(const x of [205,572,800]){g.beginPath();g.moveTo(x,252);g.lineTo(x,330+8*92);g.stroke()}
    g.fillStyle="#263132";g.font="bold 33px monospace";
    [["OUT",124],["KEY",388],["TAKEN BY",686],["BACK",880]].forEach(([t,x])=>g.fillText(t,x,295));
    g.fillStyle="#1a4358";g.font="57px Note, cursive";
    keyLog(c).forEach(([out,item,who,back],i)=>{
      const y=384+i*92;
      g.fillText(out,124,y);g.fillText(item,388,y,330);g.fillText(who,686,y,205);g.fillText(back,880,y);
    });
  });
  const {turns,sealed}=cranks(c);
  // The counter's drum, the maker's tag, and the lead whole or snapped.
  label(parts["mov-crank"],.0208,.0104,9000,v(.98,1.6128,3.2976),[0,Math.PI,0],(g,h)=>{
    // A drum: darker toward the top and bottom of the window.
    for(let k=0;k<20;k++){const n=Math.round(6+20*Math.sin((k+.5)/20*Math.PI));g.fillStyle=`rgb(${n},${n+2},${n+2})`;g.fillRect(0,k*h/20,1000,h/20+1)}
    g.fillStyle="#d9ceb2";g.font="bold 430px monospace";g.fillText("0",265,h*.54);g.fillText(turns,735,h*.54);
    g.fillStyle="#000";g.fillRect(492,0,16,h);
  });
  label(parts["mov-crank"],.058,.034,3600,v(.934,1.552,3.309),[0,Math.PI,.07],(g,h)=>{
    g.fillStyle="#d9c694";g.fillRect(0,0,1000,h);g.fillStyle="#1a4358";g.font="205px Note, cursive";
    g.fillText("Set 2 turns.",500,h*.33,900);g.fillText("Seal. — N.R.",500,h*.72,900);
  });
  parts["mov-sealwhole"].visible=sealed;
  parts["mov-sealbroken"].visible=!sealed;
  // The lamp behind the spare glass. Each lens of the dark glasses shows what
  // it makes of the part of that glass you see through it, so the fork moves
  // behind the lens as you do.
  const face=()=>{const map=new T.CanvasTexture(document.createElement("canvas"));map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map};
  const plain=face(),through=face(),centre=v(3.13,1.105,1.99),back=3.2465,girth=.0985;
  drawStrain(plain.image,c.cause===0,-1);
  const disc=new T.Mesh(new T.CircleGeometry(girth,72),new T.MeshBasicMaterial({map:plain}));
  disc.position.set(back,1.105,1.99);disc.rotation.y=-Math.PI/2;disc.name="polar";disc.userData.print=true;
  parts.polar.add(disc);
  const edge=new T.Shape();
  for(let i=0;i<44;i++){
    const a=i*Math.PI/22,k=Math.cos(a),q=Math.sin(a),z=.0305*Math.abs(q)**.78*Math.sign(q);
    const x=.0355*Math.abs(k)**.74*Math.sign(k)*(1+.09*z/.0305);
    edge[i?"lineTo":"moveTo"](x,z);
  }
  const film=new T.ShaderMaterial({uniforms:{map:{value:through}},transparent:true,
    vertexShader:"varying vec3 at;void main(){vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader:`uniform sampler2D map;varying vec3 at;
      void main(){
        vec3 d=at-cameraPosition;
        vec3 q=at+d*((${back}-at.x)/max(d.x,1e-4));
        vec2 r=vec2(q.z-1.99,q.y-1.105)/${girth};
        float on=1.-smoothstep(.985,1.005,length(r));
        vec3 seen=texture2D(map,.5+.5*r).rgb*vec3(.74,.78,.70);
        gl_FragColor=vec4(mix(vec3(.012,.013,.012),seen,on),mix(.80,1.,on));
        #include <colorspace_fragment>
      }`});
  const held=new T.Group();held.position.copy(centre);parts.polar.add(held);
  const glass=new T.Group();held.add(glass);
  for(const z of [0,.083]){
    const pane=new T.Mesh(new T.ShapeGeometry(edge),film);
    pane.rotation.y=-Math.PI/2;pane.position.set(-.0052,0,z);pane.name="polar";pane.userData.print=true;glass.add(pane);
  }
  // A red pointer on the divided ring shows how far the front has turned.
  const tip=new T.Mesh(new T.BoxGeometry(.004,.022,.005),new T.MeshBasicMaterial({color:0xc23a22}));
  tip.position.set(-.0065,.121,0);tip.name="polar";tip.userData.print=true;held.add(tip);
  let last="";
  return (step,shades)=>{
    if(step+"/"+shades===last)return;
    last=step+"/"+shades;
    const angle=step/6*Math.PI/2;
    held.rotation.x=angle;glass.visible=shades;
    for(const k of ["mov-ring","mov-held"])turnAbout(parts[k],centre,v(1,0,0),angle);
    if(!shades)return;
    drawStrain(through.image,c.cause===0,step);through.needsUpdate=true;
  };
}
// Turn a baked piece about a point of its own.
function turnAbout(piece,centre,axis,angle){
  piece.quaternion.setFromAxisAngle(axis,angle);
  piece.position.copy(centre).applyQuaternion(piece.quaternion).negate().add(centre);
}

// Kit's snapshot of the tower light. Until the real print arrives it is a
// crop of the view from the window, faded the way sixties prints fade.
function snapshot(parts,view){
  const mesh=new T.Mesh(new T.PlaneGeometry(.134,.134),new T.ShaderMaterial({
    uniforms:{picture:{value:view},crop:{value:prints.locker?new T.Vector4(0,0,1,1):new T.Vector4(.028,.365,.300,.450)}},
    vertexShader:"varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform sampler2D picture;uniform vec4 crop;varying vec2 at;
      void main(){
        vec3 c=texture2D(picture,crop.xy+at*crop.zw).rgb;
${prints.locker?"":`float l=pow(dot(c,vec3(.3,.55,.15)),.62);
        c=mix(vec3(l),pow(c,vec3(.7)),.30)*vec3(.98,.87,.70)*.72+vec3(.085,.062,.040);
        vec2 e=min(at,1.-at);c*=.86+.14*smoothstep(0.,.25,min(e.x,e.y));
        `}
        gl_FragColor=vec4(c*.82,1.);
        #include <colorspace_fragment>
      }`}));
  mesh.position.set(-2.1555,1.2795,2.7265);mesh.rotation.set(0,Math.PI,-.127);mesh.name="mov-photo";mesh.userData.print=true;
  parts["mov-photo"].add(mesh);
  if(prints.locker)new T.TextureLoader().load(asset(prints.locker),map=>{map.colorSpace=T.SRGBColorSpace;mesh.material.uniforms.picture.value=map});
  return mesh;
}
export function apparatus(scene,parts,c,dye,view){
  printed(parts,c);notices(parts);snapshot(parts,view);
  const strain=exhibitFaces(parts,c);
  parts["mov-trialkey"].visible=c.cause!==2;
  const exposures=c.order.length,wide=exposures===4?.158:.199,apart=exposures===4?.1755:.235;
  const frameAt=i=>5.437+((exposures-1)/2-i)*apart;
  const sheets=[false,true].map(printed=>c.order.map((_,i)=>label(parts.negative,wide,.249,1470,
    v(-1.589,1.343,frameAt(i)),[0,Math.PI/2,0],(g,h)=>projectedFrame(g,h,c,i,printed))));
  const group=new T.Group();
  group.name="optics";
  scene.add(group);
  const rayTargets=[];
  // Nothing to see, only something to press.
  const touch=(parent,w,h,d,x,y,z,name)=>{
    const obj=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial());
    obj.material.visible=false;obj.name=name;obj.position.set(x,y,z);parent.add(obj);rayTargets.push(obj);return obj;
  };
  const mount=(parent,geometry,color,x,y,z,name=parent.name)=>{
    const obj=new T.Mesh(geometry,new T.MeshBasicMaterial({color}));
    obj.name=name;
    obj.position.set(x,y,z);
    parent.add(obj);
    rayTargets.push(obj);
    return obj;
  };
  // All needle pivots sit in front of the engraved faces. The scale,
  // indicator and the focused instrument panel use the same units.
  function hand(name,centre,yaw,length,width,color){
    const mountPoint=new T.Group();
    mountPoint.name=name;
    mountPoint.position.copy(centre);
    mountPoint.rotation.y=yaw;
    parts[name].add(mountPoint);
    const axle=new T.Group();
    axle.name=name;
    mountPoint.add(axle);
    mount(axle,new T.BoxGeometry(width,length*1.18,.0012),color,0,.41*length,0);
    return angle=>{axle.rotation.z=-angle};
  }
  const hours=hand("clock",v(-3.597,1.792,.421),Math.PI/2,.093,.011,0x15272b);
  const minutes=hand("clock",v(-3.594,1.792,.421),Math.PI/2,.138,.006,0x35291b);
  const signalStrength=hand("radio",v(-3.124,1.08,-.118),Math.PI/2,.061,.0033,0xc31d16);
  const photometers=[1.643,1.385].map(y=>hand("optics",v(3.206,y,.961),-Math.PI/2,.071,.0035,0xec3e1f));
  hand("tide",v(-1.115,1.954,-3.002),0,.078,.0033,0xbd251c)((c.level-2.5)*.81);
  const pen=v(-1.482+.418*.47,1.223-.418*(395-c.level*70)/1000,-2.607);
  const arm=v(-1.685,1.203,-2.605).sub(pen);
  const stylus=mount(parts.tide,new T.CylinderGeometry(.0011,.0022,arm.length(),12),0x58655e,...pen.clone().addScaledVector(arm,.5).toArray());
  stylus.quaternion.setFromUnitVectors(v(0,1,0),arm.normalize());
  mount(parts.tide,new T.SphereGeometry(.007,12,8),0xb7311e,...pen.toArray());
  // Board XY in the puzzle maps onto the ZY plane of the east wall.
  const pos=k=>v(3.223,1.724-Math.floor(k/5)*.16,.379+(k%5-2)*.16);
  const mirrors=c.board.posts.map((k,i)=>{
    const p=pos(k);
    const obj=mount(group,new T.BoxGeometry(.018,.036,.141),0xb7ecf1,...p.toArray(),"mirror"+i);
    mount(group,new T.TorusGeometry(.064,.003,8,48),0x678181,p.x+.018,p.y,p.z).rotation.y=-Math.PI/2;
    label(group,.047,.029,1500,v(p.x-.009,p.y+.063,p.z-.05),[0,-Math.PI/2,0],(g,h)=>{
      paper(g,h);g.font="bold 478px monospace";g.fillText(i+1,500,h/2);
    });
    return obj;
  });
  const cells=c.board.cells.map(k=>{
    const obj=mount(group,new T.TorusGeometry(.045,.011,12,48),0xffb944,...pos(k).toArray());
    obj.rotation.y=-Math.PI/2;return obj;
  });
  const source=mount(group,new T.SphereGeometry(.021),0x68f9fe,3.197,1.724-c.board.entry*.16,-.078);
  const dest=mount(group,new T.SphereGeometry(.021),0xe69940,3.197,1.724-c.board.exit*.16,.836);
  const beam=new T.Group();
  group.add(beam);
  const rayMat=new T.MeshBasicMaterial({color:0x87ffff});
  const beamGeo=new T.CylinderGeometry(.005,.005,1,8);
  const glowMat=new T.MeshBasicMaterial({color:0x29d8ed,transparent:true,opacity:.21,blending:T.AdditiveBlending,depthWrite:false});
  const glowGeo=new T.CylinderGeometry(.022,.022,1,8);
  // The wrong lens lets each colour go its own way.
  const splitMat=[0xff5a48,0x63ff7f,0x5c8dff].map(color=>new T.MeshBasicMaterial({color,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false}));
  const splitGeo=new T.CylinderGeometry(.0032,.0032,1,6);
  function ray(a,b,geo,mat){
    const rod=new T.Mesh(geo,mat);
    rod.position.lerpVectors(a,b,.5);rod.scale.y=a.distanceTo(b);
    rod.quaternion.setFromUnitVectors(v(0,1,0),b.clone().sub(a).normalize());
    beam.add(rod);
  }
  let last="";
  function update(s){
    const wrong=s.fitted&&s.lens!==c.batch,key=[s.fitted,wrong,...s.mirrors].join();
    if(last===key)return;
    last=key;
    beam.clear();
    parts.insert.visible=s.fitted;
    source.material.color.setHex(s.fitted?0x92ffff:0x236479);
    mirrors.forEach((m,i)=>{
      const n=s.mirrors[i];
      m.rotation.x=[0,-Math.PI/4,Math.PI/4][n];
      m.material.color.setHex(n?0xe9feff:0x587475);
      m.scale.y=n?1:.28;
    });
    if(!s.fitted){photometers.forEach(turn=>turn(-1.87));return}
    const path=trace(c.board,s.mirrors),live=k=>!wrong&&path.lit.has(k),at=([x,y])=>v(3.206,1.724-y*.16,.379+(x-2)*.16);
    cells.forEach((m,i)=>m.material.color.setHex(live(c.board.cells[i])?0x5aff97:0xffb944));
    photometers.forEach((turn,i)=>turn(live(c.board.cells[i])?1.41:-1.63));
    dest.material.color.setHex(path.ok&&!wrong?0x5aff97:0xe69940);
    if(wrong)return [.042,0,-.042].forEach((k,n)=>{
      const points=fan(path.points,k).map(at);
      for(let i=1;i<points.length;i++)if(points[i].distanceTo(points[i-1])>.001)ray(points[i-1],points[i],splitGeo,splitMat[n]);
    });
    const points=path.points.map(at);
    for(let i=1;i<points.length;i++){
      ray(points[i-1],points[i],beamGeo,rayMat);ray(points[i-1],points[i],glowGeo,glowMat);
    }
  }
  const pin=mount(parts.chart,new T.SphereGeometry(.023,18,12),0xb9321a,-3.585,0,0);
  const needle=mount(parts.radio,new T.BoxGeometry(.004,.132,.004),0xd5301d,-3.119,1.268,0);
  // A round tube behind its clips: bright along the middle, dim at the edges
  // and toward each cap.
  const tone=new Uint8Array(64*16*4);
  for(let j=0;j<16;j++)for(let i=0;i<64;i++){
    const cap=Math.min(i,63-i),k=Math.round(255*(.42+.58*Math.sin((j+.5)/16*Math.PI)**1.4)*(1-.45*Math.exp(-cap*.55)));
    tone.set([k,k,k,255],(j*64+i)*4);
  }
  const tube=new T.DataTexture(tone,64,16);tube.colorSpace=T.SRGBColorSpace;tube.magFilter=T.LinearFilter;tube.needsUpdate=true;
  const statuses=[["door",3.241],["exit",7.311]].map(([name,z])=>{
    const lampTube=mount(parts[name],new T.PlaneGeometry(.925,.07),0xed6421,0,2.736,z);
    lampTube.rotation.y=Math.PI;lampTube.material.map=tube;return lampTube;
  });
  const cabinet=Array.from(letters,n=>[parts["mov-"+n],parts["mov-glass"+n]]);
  const motion={door:0,exit:0,tray:0,drawer:-1,locker:0};
  // The far edge of the locker door is the hinge. Rotate the photograph
  // around that same edge, leaving the master tape stationary on its shelf.
  const hinge=v(-2.35,0,2.764);
  const filters=[0xffb14e,0x81efff,0xc592ff];
  const scanner=mount(parts.rack,new T.BoxGeometry(.506,.121,.01),0xf1ecd2,-.092,1.137,-.895);
  const feeds=[parts.feed0,parts.feed1,parts.feed2];
  // In the export the microscope is already turned 0.54 radians relative
  // to the worktop. Move the knobs and the notch about their own pivots.
  const scopeAt=(x,y,z)=>v(-.714+x*Math.cos(.54)-y*Math.sin(.54),
    .925+z,-.572-x*Math.sin(.54)-y*Math.cos(.54));
  turnAbout(parts["mov-slide"],scopeAt(0,-.05,.232),v(0,1,0),c.inverted?Math.PI:0);
  const spindle=scopeAt(0,.113,.213), spindleAxis=v(Math.cos(.54),0,-Math.sin(.54));
  // The numbered wheels on the middle locker, the assay buttons and the frames
  // on the reader can all be pressed where they are.
  const wheels=[0,1,2].map(i=>{
    const x=-1.968-.088*i;let shown=0;
    const digit=label(parts["mov-locker"],.034,.044,1500,v(x,1.058,2.7035),[0,Math.PI,0],()=>{});
    const ctx=digit.material.map.image.getContext("2d");
    touch(parts["mov-locker"],.08,.10,.03,x,1.058,2.705,"wheel"+i);
    return n=>{
      if(n===shown)return;shown=n;
      ctx.setTransform(1,0,0,1,0,0);const {width:w,height:h}=ctx.canvas;
      ctx.fillStyle="#e7dcbd";ctx.fillRect(0,0,w,h);
      ctx.fillStyle="#1d2526";ctx.font=`bold ${Math.round(h*.86)}px monospace`;ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.fillText(n,w/2,h*.54);digit.material.map.needsUpdate=true;
    };
  });
  for(let i=0;i<3;i++)touch(parts.rack,.05,.05,.03,-.296+.065*i,.972,-.708,"filter"+i);
  for(let i=0;i<3;i++)touch(parts.viewer,.13,.085,.19,-1.492,.918,5.647-.21*i,"gel"+i);
  // The filter colours the light coming through the reader's opal.
  const glow=new T.Mesh(new T.PlaneGeometry(.832,.514),new T.MeshBasicMaterial({blending:T.MultiplyBlending,transparent:true,depthWrite:false,toneMapped:false}));
  glow.position.set(-1.6117,1.368,5.437);glow.rotation.y=Math.PI/2;glow.raycast=()=>{};parts.viewer.add(glow);
  c.order.forEach((_,i)=>touch(parts.negative,.01,.25,wide,-1.583,1.343,frameAt(i),"frame"+i));
  // One falling drop, and the chip standing in the flask it falls into.
  const dyes=[0xe88a1c,0xc42c4c,0x22a4b4],drop=mount(parts.bath,new T.SphereGeometry(.0058,14,10),dyes[0],-1.115,1.367,-.803);
  rayTargets.pop();drop.visible=false;
  let given=null,falling=1;
  const chip=new T.Group();parts.bath.add(chip);chip.position.set(-1.115,1.128,-.803);chip.rotation.y=.3;
  const outline=[[-.040,-.010],[-.028,.026],[-.004,.030],[.010,.014],[.033,.022],[.042,.004],[.034,-.018],[.012,-.022],[-.002,-.014],[-.020,-.026]];
  const rims=[0xff6a4d,0x6dff8d,0x6aa8ff].map(color=>{
    const m=new T.MeshBasicMaterial({color,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
    const curve=new T.CurvePath();
    outline.forEach((q,i)=>{const n=outline[(i+1)%outline.length];curve.add(new T.LineCurve3(v(...q,0),v(...n,0)))});
    const rim=new T.Mesh(new T.TubeGeometry(curve,80,.0011,6,true),m);rim.renderOrder=4;chip.add(rim);return rim;
  });
  const tuner=v(-3.141,1.058,-.323);
  function animate(s,dt) {
    turnAbout(parts["mov-focus"],spindle,spindleAxis,s.focus*.486);
    update(s);strain(s.shades?s.analyser:0,s.shades);
    turnAbout(parts["mov-tune"],tuner,v(1,0,0),-(s.dial-100)*.12);
    s.wheels.forEach((n,i)=>wheels[i](n));
    parts["mov-shades"].visible=!s.shades;
    parts["mov-held"].visible=s.shades;
    hours(watchMinutes(s)*Math.PI/360);
    minutes(watchMinutes(s)*Math.PI/30);
    signalStrength(-1.81+3.53/(1+Math.min(...c.signals.map(v=>Math.abs(v.dial-s.dial)))));
    pin.visible=s.plot>=0;
    pin.position.y=1.71+.817/2-1.16*(129+193*Math.floor(s.plot/3))/1000;
    pin.position.z=1.77-1.16*(377+260*(s.plot%3)-500)/1000;
    needle.position.z=.145-(s.dial-70)*.0086;
    let changing=false;
    function step(a,b,rate){
      const n=Math.sign(b-a)*Math.min(dt*rate,Math.abs(b-a))+a;
      if(n!==a)changing=true;
      return n;
    }
    for(const [i,name] of ["door","exit"].entries()){
      const open=i?!!s.signal:s.aligned;
      // First the wheel draws the dogs, then the leaf rolls into the wall.
      motion[name]=step(motion[name],+open,.52);
      const spin=T.MathUtils.smootherstep(motion[name],0,.34),slide=T.MathUtils.smoothstep(motion[name],.30,1);
      const plane=[3.479,7.551][i];
      turnAbout(parts["mov-"+name+"wheel"],v(0,1.045,plane),v(0,0,1),spin*4.1);
      for(const piece of ["","glass","wheel"]){
        const leaf=parts["mov-"+name+piece];
        leaf.position.x=(piece==="wheel"?leaf.position.x:0)-1.485*slide;
        // The fittings stand proud of the wall the leaf slides into, so it
        // flattens a little about its own plane on the way.
        leaf.scale.z=1-.5*Math.min(1,slide*2.4);
        leaf.position.z=plane*(1-leaf.scale.z);
      }
      statuses[i].material.color.setHex(open?0x71faca:0xff9933);
    }
    motion.locker=step(motion.locker,+s.locker,1.54);
    for(const k of ["mov-photo","mov-locker"]){
      const o=parts[k];
      o.rotation.y=1.51*motion.locker;
      o.position.copy(hinge).applyQuaternion(o.quaternion).negate().add(hinge);
    }
    parts["mov-reel"].visible=!s.reel;
    scanner.material.color.setHex(filters[s.scans.at(-1)]??0xe4deca);
    feeds.forEach((o,i)=>{
      o.scale.y=step(o.scale.y,1-.23*s.mix[i],1.65);
      o.position.y=(1-o.scale.y)*1.4475;
    });
    // Every drop tints the bath a little more.
    const inks=[[.97,.80,.52],[.97,.66,.74],[.60,.89,.94]];
    const tint=[0,1,2].map(k=>inks.reduce((v,ink,i)=>v*ink[k]**(.34*s.mix[i]),1));
    const ease=Math.min(1,dt*2.2);
    if(Math.abs(tint[0]-dye.r)+Math.abs(tint[1]-dye.g)+Math.abs(tint[2]-dye.b)<.004||dt>=1)dye.setRGB(...tint);
    else{dye.setRGB(dye.r+(tint[0]-dye.r)*ease,dye.g+(tint[1]-dye.g)*ease,dye.b+(tint[2]-dye.b)*ease);changing=true}
    const total=s.mix.join("");
    if(given!==null&&total!==given){
      const n=s.mix.findIndex((m,i)=>m>+given[i]);
      if(n>=0&&dt<1){falling=0;drop.material.color.setHex(dyes[n])}
    }
    given=total;
    if(falling<1){
      falling=Math.min(1,falling+dt/.34);changing=true;
      const k=Math.max(0,(falling-.35)/.65);
      drop.position.y=1.3665-.0035*Math.min(1,falling/.35)-.146*k*k;
      drop.scale.set(1-.18*k,Math.min(1,falling/.35)*(1+.5*k),1-.18*k);
    }
    drop.visible=falling<1;
    const miss=offsets(s.mix).map((n,i)=>n-c.target[i]);
    rims.forEach((rim,i)=>{
      const d=s.matched?0:miss[i];
      rim.visible=!!d;rim.material.opacity=.25+.5*Math.min(1,Math.abs(d)/3);
      rim.position.set(d*.0011,d*.0006,i*.0004);
    });
    motion.tray=step(motion.tray,+s.tray,2.65);
    parts["mov-tray"].position.z=parts["mov-film"].position.z=motion.tray*.388;
    parts["mov-film"].visible=!s.film;
    parts.negative.visible=s.loaded;
    glow.visible=s.loaded&&!s.developed;glow.material.color.setHex([0xffc27a,0x8fe6ee,0xc9a2f2][s.filter]);
    parts.negative.position.z=s.developed?0:-(s.shift-c.shift)*.014;
    sheets.forEach((set,n)=>set.forEach((frame,i)=>{
      frame.visible=!!n===s.developed;
      const gain=s.developed?(s.frame===i?1.25:.64):(s.filter===c.filter?.32:.07);
      frame.material.color.setHex(s.developed?0xffffff:filters[s.filter]).multiplyScalar(gain);
    }));
    cabinet.forEach(([a,b],i)=>{
      a.position.x=b.position.x=step(a.position.x,s.drawer===i?-.322:0,.91);
      b.visible=!(s.glass&&i===s.lens);
    });
    motion.drawer=s.drawer;
    return changing;
  }
  return {motion,animate,rayTargets};
}
