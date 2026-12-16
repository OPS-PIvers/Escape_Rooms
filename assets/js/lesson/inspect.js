import * as T from "../../vendor/three.module.min.js";

// The inspection uses the very same geometry, hall probe and serial as the
// object on the desk. Reuse one small canvas. No continuous render loop.
export function inspection(trophy, probe) {
  let renderer, table, camera, mount;
  return (host, onRead) => {
    if (!renderer) {
      renderer = new T.WebGLRenderer({ antialias:true, alpha:true });
      renderer.setSize(900,630,false);
      table = new T.Scene();
      table.environment = probe;
      table.environmentIntensity = 1.9;
      camera = new T.PerspectiveCamera(34,10/7,.01,2);
      camera.position.z=.61;
      mount=new T.Group();
      const display=trophy.clone();
      display.visible=true;
      display.position.set(0,-.137,0);
      mount.add(display);
      table.add(mount);
      table.add(new T.HemisphereLight(0xffedd3,0x9aa6b8,1.45));
      for(const [x,y,z,color,power] of [[-1,1,1,0xffecdb,3],[1,.3,-.4,0xaaccff,3],[.2,-.5,1,0xffddaf,1.4]]) {
        const light=new T.DirectionalLight(color,power);
        light.position.set(x,y,z);
        table.add(light);
      }
    }
    const canvas=renderer.domElement;
    host.append(canvas);
    canvas.tabIndex=0;
    canvas.setAttribute("aria-label","Turn the cup with arrow keys or drag. Tip it toward you to see underneath.");
    let yaw=-.22, tilt=.13, drag;
    function turn(x,y) {
      yaw+=x;
      tilt=T.MathUtils.clamp(tilt+y,-Math.PI/2,Math.PI/2);
      mount.rotation.set(tilt,yaw,0,"XYZ");
      camera.position.z=.56-.17*T.MathUtils.smoothstep(-tilt,1.05,Math.PI/2);
      renderer.render(table,camera);
      onRead(tilt < -1.05);
    }
    canvas.onpointerdown=e=>{
      drag={id:e.pointerId,x:e.clientX,y:e.clientY};
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove=e=>{
      if(e.pointerId!==drag?.id)return;
      turn((e.clientX-drag.x)*.016,(e.clientY-drag.y)*.016);
      drag.x=e.clientX;
      drag.y=e.clientY;
    };
    canvas.onlostpointercapture=()=>{drag=null;};
    canvas.onkeydown=e=>{
      const d={ArrowUp:[0,-.23],ArrowDown:[0,.23],ArrowLeft:[-.25,0],ArrowRight:[.25,0]}[e.key];
      if(!d)return;
      e.preventDefault();
      turn(...d);
    };
    turn(0,0);
    return bottom=>{ yaw=0; tilt=bottom?-Math.PI/2:.13; turn(0,0); };
  };
}
