import {pits as pitLocations} from "./eyepiece.js";
import {printPlate} from "./plate.js";
import {relay} from "./relay.js";
import {mountComparator} from "./comparator.js";
import {immersion} from "./liquid.js";
import {handwriting,bandPlan,serviceSheet} from "./letter.js";
import * as T from "../../vendor/three.module.min.js";
import {frameMarks,timeMarks,watchMinutes,tideHeight,trace, codes, letters, sectorName, marks, landmarks} from "./case.js";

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
function projectedFrame(g,h,c,index){
  const [split,down,connected]=frameMarks(c,index);
  g.fillStyle="#312926";
  g.fillRect(0,0,1000,h);
  g.fillStyle="#e9dab9";
  g.font="bold 83px monospace";
  g.fillText(timeMarks[c.order[index]],524,h-110);
  g.fillText("K / "+"ABC"[index],506,147);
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

function printed(parts,c) {
  label(parts.brief,.211,.304,3880,v(.093,.936,-.363),[-Math.PI/2,-.126,0,"YXZ"],handwriting);
  label(parts.schedule,.211,.304,3580,v(-3.234,.921,-.683),[-Math.PI/2,Math.PI/2+.098,0,"YXZ"],(g,h)=>bandPlan(g,h,c));
  label(parts.service,.211,.304,3580,v(3.261,.920,1.411),[-Math.PI/2,-Math.PI/2-.134,0,"YXZ"],serviceSheet);
  label(parts.chart,1.16,.817,950,v(-3.6,1.71,1.77),[0,Math.PI/2,0],(g,h)=>{
    paper(g,h);
    g.font="bold 30px monospace";
    for(let i=0;i<3;i++){
      g.fillText(landmarks[i].toUpperCase(),300+i*260,57);
      g.fillText(marks[i].toUpperCase(),90,184+193*i);
    }
    for(let i=0;i<9;i++){
      const x=170+i%3*260,y=89+Math.floor(i/3)*193;
      g.fillStyle=i%2?"#a2b7ae":"#8ba19e";
      g.fillRect(x,y,260,193);
      g.strokeRect(x,y,260,193);
      g.save();
      g.lineWidth=3;
      for(const left of [true,false]){
        g.strokeStyle=g.fillStyle=left?"#255b5a":"#913d2a";
        g.beginPath();g.moveTo(x,left?y+193:y);g.lineTo(x+260,left?y:y+193);g.stroke();
        g.font="bold 27px monospace";
        const col=i%3,row=Math.floor(i/3);
        g.fillText(left?"R"+(col+row+1):"F"+(col-row+3),x+55,y+(left?168:24));
      }
      g.fillStyle="#e4dcb7";
      g.fillRect(x+83,y+67,94,58);
      g.fillStyle="#202f33";
      g.font="bold 41px monospace";
      g.fillText(sectorName(c.chart[i]),x+130,y+96);
      g.restore();
    }
  });
  label(parts.index,.458,.225,1480,v(3.071,.952,-1.509),[-Math.PI/2,-Math.PI/2-.082,0,"YXZ"],(g,h)=>{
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
    g.fillStyle="#a33123";
    g.beginPath();g.arc(970,395-70*c.level,10,0,Math.PI*2);g.fill();
  });
}

export function apparatus(scene,parts,c,roomReflection){
  printed(parts,c);
  const gate=label(parts.home,.344,.344,1860,v(1.127,1.521,9.758),[0,Math.PI,0],()=>{});
  const gatePrint=gate.material.map;
  const gateAxis=v(0,0,1), wheelCentre=v(1.208,1.238,9.766);
  let lastGate="";
  const negatives=[0,1,2].map(i=>label(parts.negative,.199,.249,1470,
    v(-1.589,1.343,5.672-i*.235),[0,Math.PI/2,0],(g,h)=>projectedFrame(g,h,c,i)));
  const group=new T.Group();
  group.name="optics";
  scene.add(group);
  const rayTargets=[];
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
  hand("tide",v(-1.115,1.954,-3.085),0,.078,.0033,0xbd251c)((c.level-2.5)*.81);
  const pen=v(-1.482+.418*.47,1.223-.418*(395-c.level*70)/1000,-2.607);
  const arm=v(-1.685,1.203,-2.605).sub(pen);
  const stylus=mount(parts.tide,new T.CylinderGeometry(.0035,.0055,arm.length(),12),0x58655e,...pen.clone().addScaledVector(arm,.5).toArray());
  stylus.quaternion.setFromUnitVectors(v(0,1,0),arm.normalize());
  mount(parts.tide,new T.SphereGeometry(.007,12,8),0xb7311e,...pen.toArray());
  // Board XY in the puzzle maps onto the ZY plane of the east wall.
  const pos=k=>v(3.191,1.724-Math.floor(k/5)*.16,.379+(k%5-2)*.16);
  const mirrors=c.board.posts.map((k,i)=>{
    const p=pos(k);
    const obj=mount(group,new T.BoxGeometry(.018,.036,.141),0xb7ecf1,...p.toArray(),"mirror"+i);
    mount(group,new T.TorusGeometry(.068,.003,6,32),0x678181,p.x+.009,p.y,p.z).rotation.y=-Math.PI/2;
    label(group,.047,.029,1500,v(p.x-.009,p.y+.063,p.z-.05),[0,-Math.PI/2,0],(g,h)=>{
      paper(g,h);g.font="bold 478px monospace";g.fillText(i+1,500,h/2);
    });
    return obj;
  });
  const cells=c.board.cells.map(k=>{
    const obj=mount(group,new T.TorusGeometry(.045,.011,8,32),0xffb944,...pos(k).toArray());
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
  let last="";
  function update(s){
    const key=[s.fitted,...s.mirrors].join();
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
    const path=trace(c.board,s.mirrors);
    cells.forEach((m,i)=>m.material.color.setHex(path.lit.has(c.board.cells[i])?0x5aff97:0xffb944));
    photometers.forEach((turn,i)=>turn(path.lit.has(c.board.cells[i])?1.41:-1.63));
    dest.material.color.setHex(path.ok?0x5aff97:0xe69940);
    let prev;
    for(const [x,y] of path.points){
      const p=v(3.174,1.724-y*.16,.379+(x-2)*.16);
      if(prev){
        for(const [geo,mat] of [[beamGeo,rayMat],[glowGeo,glowMat]]){
          const rod=new T.Mesh(geo,mat);
          rod.position.lerpVectors(prev,p,.5);
          rod.scale.y=p.distanceTo(prev);
          if(p.z!==prev.z)rod.rotation.x=Math.PI/2;
          beam.add(rod);
        }
      }
      prev=p;
    }
  }
  const pin=mount(parts.chart,new T.SphereGeometry(.023,18,12),0xb9321a,-3.585,0,0);
  const needle=mount(parts.radio,new T.BoxGeometry(.004,.132,.004),0xd5301d,-3.119,1.268,0);
  const updateRelay=relay(parts,{mount,label,hand,pivot});
  const updateComparator=mountComparator(parts,c,{v,hand,pivot,mount,roomReflection},T);
  const statuses=[["door",3.241],["exit",7.311]].map(([name,z])=>
    mount(parts[name],new T.BoxGeometry(.925,.07,.012),0xed6421,0,2.736,z));
  const cabinet=Array.from(letters,n=>[parts["mov-"+n],parts["mov-glass"+n]]);
  // Measure the physical pulls, including the fillets on each handle.
  // A changing selection can momentarily leave two drawers in motion.
  const cases=cabinet.map(([part])=>new T.Box3().setFromObject(part,true));
  const drawers=cases.map(box=>[box.min.x,box.min.z,box.max.x,box.max.z]);
  const motion={door:0,exit:0,tray:0,drawers,locker:0};
  // The far edge of the locker door is the hinge. Rotate the photograph
  // around that same edge, leaving the master tape stationary on its shelf.
  const hinge=v(-2.35,0,2.764);
  const filters=[0xffb14e,0x81efff,0xc592ff];
  const windows=Array.from({length:7},(_,i)=>
    mount(parts.rack,new T.BoxGeometry(.069,.116,.013),0xf1ecd2,-.302+i*.07,1.137,-.895));
  const register=[0,1,2].map(i=>{
    const face=label(parts["mov-locker"],.033,.033,3050,v(-1.968-i*.088,1.058,2.704),[0,Math.PI,0],()=>{});
    const g=face.material.map.image.getContext("2d");
    let last=0;
    return value=>{
      if(last===value)return;
      last=value;
      g.fillStyle="#1c2426";g.fillRect(0,0,1000,1000);
      g.fillStyle="#f8e8c3";g.font="bold 960px monospace";g.fillText(value,500,564);
      face.material.map.needsUpdate=true;
    };
  });
  const mixSolution=immersion(parts);
  const feeds=[parts.feed0,parts.feed1,parts.feed2];
  // In the export the microscope is already turned 0.54 radians relative
  // to the worktop. Move the knobs and the notch about their own pivots.
  const across=v(1,0,0),up=v(0,1,0);
  const tuning=v(-3.141,1.058,-.323),switchAt=v(1.015,.989,-.743);
  const stops=mirrors.map((_,i)=>({dial:parts["mov-dial"+i],centre:v(3.003,1.077,-.093+i*.236),angle:0}));
  const scopeAt=(x,y,z)=>v(-.714+x*Math.cos(.54)-y*Math.sin(.54),
    .925+z,-.572-x*Math.sin(.54)-y*Math.cos(.54));
  function pivot(piece,centre,axis,angle){
    piece.quaternion.setFromAxisAngle(axis,angle);
    piece.position.copy(centre).applyQuaternion(piece.quaternion).negate().add(centre);
  }
  pivot(parts["mov-slide"],scopeAt(0,-.05,.232),v(0,1,0),c.inverted?Math.PI:0);
  // The stage beneath the objectives and the magnified image share one
  // set of pits. Turning the specimen also turns the engraved marks.
  const pits=pitLocations(c).map(([x,y])=>{
    const centre=scopeAt(.001*x,-.05+.001*y,.23626);
    const dot=mount(parts["mov-slide"],new T.CircleGeometry(.0036,18),0x243d46,...centre.toArray());
    dot.rotation.x=-Math.PI/2;
    return dot;
  });
  const spindle=scopeAt(0,.113,.213), spindleAxis=v(Math.cos(.54),0,-Math.sin(.54));
  function animate(s,dt) {
    pivot(parts["mov-focus"],spindle,spindleAxis,s.focus*.486);
    parts["mov-objective"].position.y=(5-s.focus)*.00079;
    for(const dot of pits)dot.visible=s.matched;
    pivot(parts["mov-watch"],v(0,1.313,9.879),v(1,0,0),s.ended?1.17:0);
    update(s);
    hours(watchMinutes(s)*Math.PI/360);
    minutes(watchMinutes(s)*Math.PI/30);
    signalStrength(-1.81+3.53/(1+Math.abs(s.dial-c.freq)));
    pin.visible=s.plot>=0;
    pin.position.y=1.71+.817/2-1.16*(129+193*Math.floor(s.plot/3))/1000;
    pin.position.z=1.77-1.16*(377+260*(s.plot%3)-500)/1000;
    needle.position.z=.145-(s.dial-70)*.0086;
    let changing=mixSolution(s,dt);
    function step(a,b,rate){
      const n=Math.sign(b-a)*Math.min(dt*rate,Math.abs(b-a))+a;
      if(n!==a)changing=true;
      return n;
    }
    updateRelay(s,dt,step);
    updateComparator(s,dt,step);
    for(const [i,name] of ["door","exit"].entries()){
      const open=i?!!s.signal:s.aligned;
      motion[name]=step(motion[name],+open,.91);
      parts["mov-"+name].position.x=-1.485*motion[name];
      statuses[i].material.color.setHex(open?0x71faca:0xff9933);
    }
    motion.locker=step(motion.locker,+s.locker,1.54);
    for(const k of ["mov-photo","mov-locker"]){
      const o=parts[k];
      o.rotation.y=1.51*motion.locker;
      o.position.copy(hinge).applyQuaternion(o.quaternion).negate().add(hinge);
    }
    parts["mov-reel"].visible=!s.reel;
    const state=[s.mounted,s.turn,s.reverse,s.privateLine].join();
    if(lastGate!==state){
      printPlate(gatePrint.image.getContext("2d"),c.privatePlate,s,1000);
      gatePrint.needsUpdate=true;lastGate=state;
      pivot(parts["mov-home-wheel"],wheelCentre,gateAxis,s.turn*Math.PI/2);
      parts["mov-blades"].visible=!s.privateLine;
    }
    const band=s.scans.at(-1);
    for(let i=0;i<windows.length;i++){
      const display=windows[i].material.color;
      display.setHex(filters[band]??0xe4deca);
      if(band!==undefined)display.multiplyScalar(.13+.94*c.reads[i][band]/100);
    }
    for(let i=0;i<3;i++){
      register[i](s.wheels[i]);
      const key=parts["mov-key"+i];
      const pass=parts["mov-pass"+i];
      key.position.y=step(key.position.y,s.loaded&&s.filter===i?-.012:0,.13);
      pass.position.z=step(pass.position.z,band===i?-.011:0,.11);
    }
    pivot(parts["mov-tune"],tuning,across,(s.dial-100)*.084);
    pivot(parts["mov-switch"],switchAt,across,s.lamp?.212:-.212);
    for(const [i,stop] of stops.entries()){
      stop.angle=step(stop.angle,[0,-Math.PI/4,Math.PI/4][s.mirrors[i]],7.5);
      pivot(stop.dial,stop.centre,up,stop.angle);
    }
    feeds.forEach((o,i)=>{
      o.scale.y=step(o.scale.y,1-.23*s.mix[i],1.65);
      o.position.y=(1-o.scale.y)*1.4475;
    });
    motion.tray=step(motion.tray,+s.tray,2.65);
    parts["mov-tray"].position.z=parts["mov-film"].position.z=motion.tray*.388;
    parts["mov-film"].visible=!s.film;
    parts.negative.visible=s.loaded;
    parts.negative.position.z=s.developed?0:-(s.shift-c.shift)*.009;
    negatives.forEach((frame,i)=>{
      const gain=s.developed?(s.frame===i?1.25:.64):(s.filter===c.filter?.32:.07);
      frame.material.color.setHex(s.developed?0xffffff:filters[s.filter]).multiplyScalar(gain);
    });
    cabinet.forEach(([a,b],i)=>{
      a.position.x=b.position.x=step(a.position.x,s.drawer===i?-.322:0,.91);
      drawers[i][0]=cases[i].min.x+a.position.x;
      b.visible=!(s.glass&&i===c.batch);
    });
    return changing;
  }
  return {motion,animate,rayTargets};
}
