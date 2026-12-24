// Working the instruments themselves. While a panel is open beside the view,
// the thing it belongs to is still there to be turned, dripped, pulled and
// pressed. Each panel also has a place to stand, so the part you need is
// always clear of the panel.
import {clamp} from "./walk.js";

// Where the eye goes for each panel, what it looks at, and how wide it sees.
export const stands={
  radio:{eye:[-2.20,1.42,-.10],at:[-3.12,1.17,-.13],fov:47},
  schedule:{eye:[-2.72,1.52,-.66],at:[-3.234,.921,-.683],fov:38},
  chart:{eye:[-2.05,1.7,1.77],at:[-3.6,1.7,1.77],fov:48},
  tide:{eye:[-1.482,1.42,-1.86],at:[-1.482,1.14,-2.62],fov:42},
  bath:{eye:[-1.06,1.5,.16],at:[-1.1,1.33,-.8],fov:48},
  scope:{eye:[-.42,1.48,.12],at:[-.73,1.16,-.6],fov:46},
  rack:{eye:[-.09,1.36,.2],at:[-.09,1.06,-.84],fov:42},
  index:{eye:[2.36,1.62,-1.5],at:[3.12,1.08,-1.509],fov:56},
  drawer:{eye:[2.36,2.02,-1.46],at:[2.98,1.24,-1.509],fov:58},
  cabinet:{eye:[2.0,1.56,-1.5],at:[3.12,1.28,-1.509],fov:54},
  optics:{eye:[2.12,1.62,.38],at:[3.22,1.36,.38],fov:54},
  keypress:{eye:[1.02,1.69,2.56],at:[1.02,1.675,3.36],fov:46},
  polar:{eye:[2.4,1.34,1.96],at:[3.13,1.09,1.99],fov:39},
  lockers:{eye:[-2.02,1.56,1.62],at:[-2.109,1.3,2.74],fov:46},
  viewer:{eye:[-.46,1.47,5.437],at:[-1.6,1.29,5.437],fov:46},
  signal:{eye:[.2,1.68,5.437],at:[1.6,1.66,5.437],fov:50},
};
// What a hand can do there. drag: the setting a knob or strip turns and how
// many pixels make one step. tap: the button that pressing the part stands for.
const grips={
  radio:[{on:/^(mov-tune|radio)$/,drag:"dial",px:8}],
  scope:[{on:/^mov-focus$/,drag:"focus",px:15}],
  polar:[{on:/^polar/,drag:"analyser",px:24}],
  viewer:[{on:/^(negative|viewer)$/,drag:"shift",px:20,when:s=>s.loaded&&!s.developed},
    {on:/^frame\d$/,tap:(id)=>"frame:"+id.at(-1),when:s=>s.developed},
    {on:/^gel\d$/,tap:id=>"filter:"+id.at(-1),when:s=>s.loaded&&!s.developed}],
  bath:[{on:/^feed\d$/,tap:id=>"add:"+id.at(-1),when:s=>!s.matched}],
  chart:[{on:/^chart$/,tap:(id,point)=>{
    const col=Math.floor((1.77-point.z+.58-.1972)/.3016),row=Math.floor((2.1185-point.y-.0998)/.2169);
    return col>=0&&col<3&&row>=0&&row<3?"plot:"+(row*3+col):null;
  }}],
  lockers:[{on:/^wheel\d$/,tap:id=>"wheel:"+id.at(-1),when:s=>!s.locker}],
  rack:[{on:/^filter\d$/,tap:id=>"scan:"+id.at(-1)}],
};
grips.drawer=grips.index=grips.cabinet=[{on:/^mov-(glass)?[A-F]$/,tap:id=>({open:"mov-"+id.at(-1)})}];
grips.optics=[{on:/^mirror\d$/,tap:id=>({mirror:id}),when:s=>s.fitted&&!s.aligned}];

export function hands({s,w,controls,inspecting,reachable}){
  const dialog=document.querySelector("dialog");
  let held=null,nextLook=0;
  const outside=e=>{
    if(e.target!==dialog||!inspecting())return false;
    const r=dialog.getBoundingClientRect();
    return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
  };
  function under(e){
    const h=w.hit(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);
    if(!h)return null;
    const grip=(grips[controls.current()]||[]).find(g=>g.on.test(h.id)&&(!g.when||g.when(s)));
    return {...h,grip};
  }
  function cursor(e){
    if(performance.now()<nextLook)return;
    nextLook=performance.now()+70;
    const h=outside(e)?under(e):null;
    dialog.classList.toggle("grab",!!h?.grip?.drag);
    dialog.classList.toggle("press",!!h&&(!!h.grip?.tap||!h.grip&&reachable(h)));
  }
  dialog.addEventListener("pointerdown",e=>{
    if(e.button||!outside(e))return;
    e.preventDefault();
    const h=under(e);
    held={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0,rest:0,h};
    dialog.setPointerCapture(e.pointerId);
    dialog.classList.toggle("holding",!!h?.grip?.drag);
  });
  dialog.addEventListener("pointermove",e=>{
    if(!held)return cursor(e);
    if(held.id!==e.pointerId)return;
    const dx=e.clientX-held.x,dy=e.clientY-held.y;
    held.x=e.clientX;held.y=e.clientY;held.moved+=Math.hypot(dx,dy);
    const g=held.h?.grip;
    if(!g?.drag)return;
    held.rest+=(dx-dy*.6)/g.px;
    const n=Math.trunc(held.rest);
    if(!n)return;
    held.rest-=n;
    // One notch at a time, so each has its click and none is jumped over.
    for(let i=0;i<Math.min(6,Math.abs(n));i++)controls.turn(g.drag,Math.sign(n));
  });
  function release(e){
    if(!held||held.id!==e.pointerId)return;
    const {h,moved}=held;held=null;
    dialog.classList.remove("holding");
    if(e.type==="pointercancel"||moved>9||!h)return controls.save();
    if(h.grip?.tap){
      const what=h.grip.tap(h.id,h.point);
      if(!what)return;
      if(what.mirror)controls.mirror(what.mirror);
      else if(what.open)controls.open(what.open);
      else controls.act(what);
      controls.save();
    }else if(!h.grip&&reachable(h))controls.open(h.id);
    w.invalidate();
  }
  dialog.addEventListener("pointerup",release);
  dialog.addEventListener("pointercancel",release);
  dialog.addEventListener("close",()=>{held=null;dialog.classList.remove("grab","press","holding")});
}

// Moves the camera between the player's own eyes and a stand, and back.
export function rig(T,camera){
  const from={pos:new T.Vector3(),quat:new T.Quaternion(),fov:59,shift:0},now={pos:new T.Vector3(),quat:new T.Quaternion(),fov:59,shift:0};
  const goal={pos:new T.Vector3(),quat:new T.Quaternion(),fov:59,shift:0},look=new T.Matrix4(),up=new T.Vector3(0,1,0);
  let t=1,key="own",out=false;
  const ease=x=>x<.5?4*x*x*x:1-(2-2*x)**3/2;
  // stand: null for the player's own view, already set on the camera.
  return {
    get moving(){return t<1},get away(){return out||t<1},
    place(id,stand,shift,dt,still){
      if(id!==key){
        // Setting off from the player's own eyes, wherever they are now.
        if(key==="own"&&t===1){now.pos.copy(camera.position);now.quat.copy(camera.quaternion);now.fov=camera.fov;now.shift=0}
        from.pos.copy(now.pos);from.quat.copy(now.quat);from.fov=now.fov;from.shift=now.shift;
        key=id;t=still?1:0;
      }
      goal.pos.copy(camera.position);goal.quat.copy(camera.quaternion);goal.fov=camera.fov;goal.shift=0;
      out=!!stand;
      if(stand){
        if(stand.eye)goal.pos.set(...stand.eye);
        const at=stand.point||new T.Vector3(...stand.at);
        look.lookAt(goal.pos,at,up);goal.quat.setFromRotationMatrix(look);
        goal.fov=stand.fov??clamp(2*Math.atan(.64/Math.max(goal.pos.distanceTo(at),.36))*180/Math.PI,28,camera.fov);
        goal.shift=shift;
      }
      t=Math.min(1,t+dt/.52);
      const k=ease(t);
      now.pos.lerpVectors(from.pos,goal.pos,k);now.quat.slerpQuaternions(from.quat,goal.quat,k);
      now.fov=from.fov+(goal.fov-from.fov)*k;now.shift=from.shift+(goal.shift-from.shift)*k;
      if(!stand&&t===1)return;
      camera.position.copy(now.pos);camera.quaternion.copy(now.quat);camera.fov=now.fov;
    },
    get shift(){return now.shift},
  };
}
