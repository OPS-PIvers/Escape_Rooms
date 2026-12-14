// Moth is a scale model with a flared hull. Its roll and pitch sample the
// same swell as the vertices under it. Reuse the model on the outer gallery.
import * as T from "../../vendor/three.module.min.js";

const point=(...v)=>new T.Vector3(...v);
const up=point(0,1,0);
const tau=2*Math.PI;
function vessel(rescue=false){
  const boat=new T.Group();
  const paint=(color,shine=.64)=>new T.MeshStandardMaterial({color,roughness:shine,metalness:.17});
  const deck=paint(0x81654b),navy=paint(0x113746),stripe=paint(0xdcc795),red=paint(0xae3315),cream=paint(0xe0dbc1);
  const glass=paint(0x153e49,.14),iron=paint(0x171b21),metal=paint(0xadafa7,.39),yellow=paint(0xff8a16);
  const glow=color=>new T.MeshBasicMaterial({color});
  function mesh(g,m,x=0,y=0,z=0){
    const o=new T.Mesh(g,m);o.position.set(x,y,z);boat.add(o);return o;
  }
  function box(m,x,y,z,w,h,d){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z)}
  function rod(m,a,b,r){
    const from=point(...a),to=point(...b),v=to.clone().sub(from);
    const obj=mesh(new T.CylinderGeometry(r,r,v.length(),8),m);
    obj.position.lerpVectors(from,to,.5);
    obj.quaternion.setFromUnitVectors(up,v.normalize());
  }
  const shape=[[-2.65,.73,.12],[-1.94,.97,.05],[-.82,1,0],[.62,.981,.033],[1.52,.802,.128],[2.25,.47,.23],[2.81,.009,.457]];
  function plank(lo,hi,below,above,m){
    const pts=[],idx=[];
    for(const [x,w,rise] of shape){
      for(const [y,k] of [[lo,below],[hi,above]]){
        const h=x*(.9+.1*k);
        pts.push(h,y+rise,-k*w,h,y+rise,k*w);
      }
    }
    for(let i=0;i<shape.length-1;i++){
      const a=i*4;
      for(const [p,q] of [[0,2],[2,3],[3,1],[1,0]]){
        idx.push(a+p,a+q,a+q+4,a+p,a+q+4,a+p+4);
      }
    }
    idx.push(0,1,2,1,3,2);
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(pts,3));g.setIndex(idx);g.computeVertexNormals();
    m.side=T.DoubleSide;mesh(g,m);
  }
  plank(-.57,.065,.48,.86,red);
  plank(.065,.46,.86,.99,rescue?yellow:navy);
  plank(.46,.52,.99,1,stripe);
  plank(.52,.603,1,1.02,deck);
  box(cream,.32,.867,0,1.898,.55,1.495);
  box(navy,.39,1.453,0,1.637,.665,1.413);
  box(cream,.433,1.805,0,1.931,.117,1.665);
  box(rescue?yellow:red,.438,1.878,0,1.966,.046,1.69);
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const x=-.136+j*.519;
      box(cream,x,1.458,.708*side,.49,.533,.035);
      box(j===1?glow(0xffbd66):glass,x,1.458,.732*side,.42,.446,.033);
      box(glass,1.223,1.454,(j-1)*.458,.057,.493,.388);
    }
    for(const x of [-2.35,-1.7,-1.04,1.46]){
      const z=side*(x< -2.1?.82:.953);
      rod(metal,[x,.63,z],[x,1.036,z],.018);
    }
    for(const y of [.84,1.034]){
      rod(metal,[-2.35,y,.82*side],[-1.7,y,.953*side],.016);
      rod(metal,[-1.7,y,.953*side],[-.756,y,.953*side],.016);
      rod(metal,[1.42,y,.95*side],[2.77,y+.34,0],.016);
    }
    const ring=mesh(new T.TorusGeometry(.202,.063,8,30),yellow,-.12,.916,.812*side);
    for(let j=0;j<4;j++){
      const band=mesh(new T.TorusGeometry(.202,.067,7,5,.32),cream,...ring.position.toArray());
      band.rotation.z=j*Math.PI/2+.55;
    }
    for(const x of [-1.71,-.82,1.29]){
      rod(iron,[x,.751,side*.952],[x,.35,side*1.035],.018);
      mesh(new T.TorusGeometry(.13,.052,8,20),iron,x,.384,side*1.025);
    }
    box(glow(side===1?0xff3721:0x6effb4),.63,1.95,.708*side,.175,.103,.113);
  }
  box(deck,-1.73,.747,0,.714,.262,.843);
  rod(iron,[.237,1.85,0],[.237,3.101,0],.043);
  rod(cream,[.24,2.58,-.575],[.24,2.58,.575],.034);
  rod(metal,[.235,3.05,0],[-2.55,1.05,0],.012);
  rod(metal,[.235,3.05,0],[2.69,1.32,0],.012);
  rod(metal,[.836,1.91,0],[.914,2.739,0],.013);
  rod(iron,[-.784,.69,.212],[-.784,2.022,.212],.098);
  rod(red,[-.784,1.77,.212],[-.784,1.936,.212],.106);
  const lamp=mesh(new T.SphereGeometry(.078,12,8),glow(0xffedad),.237,3.125,0);
  const disk=document.createElement("canvas");disk.width=disk.height=128;
  const ctx=disk.getContext("2d");
  const gradient=ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,"#fffff2");gradient.addColorStop(.14,"#ffe1a885");gradient.addColorStop(1,"#ffb43200");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const halo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(disk),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  halo.position.copy(lamp.position);halo.scale.setScalar(1.47);boat.add(halo);
  const name=document.createElement("canvas");name.width=512;name.height=128;
  const brush=name.getContext("2d");brush.font="bold 96px monospace";brush.fillStyle=rescue?"#15242a":"#fff7df";brush.textAlign="center";
  brush.fillText(rescue?"CARRA":"MOTH",256,96);
  mesh(new T.PlaneGeometry(.857,.213),new T.MeshBasicMaterial({map:new T.CanvasTexture(name),transparent:true}),.585,.312,1.001);
  return {boat,halo,lamp};
}

function sea(){
  const surface=new T.Group();
  const clock={value:0};
  const material=new T.ShaderMaterial({
    uniforms:{clock},transparent:true,side:T.DoubleSide,
    vertexShader:`
    uniform float clock;
    varying vec3 pos;
    void main(){
      pos=position.xzy;
      pos.y=.128*sin(pos.x*1.2+pos.z*1.63+clock*1.84)+.071*sin(pos.x*2.34-pos.z*2.79+clock*2.91)
        +.033*sin(dot(pos.xz,vec2(3.7,4.85))-clock*3.67);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
    }`,
    fragmentShader:`
    uniform float clock;
    varying vec3 pos;
    void main(){
      vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
      n*=sign(n.y);
      float noise=sin(pos.z*49.-5.*clock+sin(pos.x*19.))+sin(pos.z*22.+pos.x*5.+clock*3.);
      float gleam=smoothstep(.1,.6,-n.z+.09*noise);
      vec3 c=mix(vec3(.004,.014,.029),vec3(.095,.19,.26),gleam);
      c+=vec3(.9,.85,.72)*smoothstep(.174,.237,pos.y+.025*noise)*.63;
      c+=vec3(.81,.285,.052)*exp(-abs(pos.x-.2+.47*noise)*3.)*max(0.,-n.z);
      gl_FragColor=vec4(c,(1.-smoothstep(2.,10.,length(pos.xz)))*.94);
      #include <colorspace_fragment>
    }`
  });
  surface.add(new T.Mesh(new T.PlaneGeometry(20,20,135,115),material));
  const moth=vessel(),launch=vessel(true);
  surface.add(moth.boat,launch.boat);
  const fill=new T.HemisphereLight(0xffebd3,0x6c89a8,1.6);
  const rim=new T.DirectionalLight(0xffd3a5,2.04);rim.position.set(2,4,-2);
  const front=new T.DirectionalLight(0xa2caef,1.13);front.position.set(-1,3,4);
  surface.add(fill,rim,front);
  function update(t,rescue,flash){
    const {boat,lamp,halo}=rescue?launch:moth;
    clock.value=t;
    launch.boat.visible=rescue;
    moth.boat.visible=!rescue;
    boat.position.set(.12*Math.sin(t*.79),.115*Math.sin(t*1.84)+.065*Math.sin(t*2.91),.13*Math.sin(t*1.114));
    boat.rotation.set(.106*Math.sin(t*1.84+.51),.26+.079*Math.sin(.756*t),.065*Math.cos(t*1.84));
    halo.visible=flash;lamp.material.color.setHex(flash?0xfff3c8:0x884424);
  }
  return {surface,update};
}

// The telescope has its own narrow field of view and a fixed focus plane.
// Render only when the player is actually using it.
export function soundings(scene,photo,c) {
  const exterior=sea();
  exterior.surface.rotation.y=Math.PI;
  exterior.surface.scale.setScalar(.745);
  exterior.surface.position.set(-4.55,-1.68,21.64);
  scene.add(exterior.surface);
  let viewer;
  function createView(){
    const stage=new T.Scene(), camera=new T.PerspectiveCamera(26,1.46,.05,60);
    const body=sea();
    stage.add(body.surface);
    const horizon=new T.Mesh(new T.PlaneGeometry(68,43),new T.MeshBasicMaterial({map:photo}));
    horizon.position.set(0,3.2,-19);
    stage.add(horizon);
    const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
    renderer.setSize(584,400,false);
    const canvas=renderer.domElement;
    canvas.ariaLabel="Telescope view across Carra Sound";
    camera.position.set(0,3.51,11.64);
    let prev=-1,lastMode="";
    return (mount,s,t)=>{
      const mode=[s.az,s.alt,s.reduced].join();
      if(canvas.parentNode!==mount)mount.prepend(canvas);
      if(mode===lastMode && (t===prev||t-prev<.075))return;
      prev=t;lastMode=mode;
      const x=(s.az-c.col)*8.33;
      const z=(s.alt-c.row)*7.918;
      camera.position.set(x,3.51,11.64);
      camera.lookAt(x,1.222,0);
      body.surface.position.set(0,0,z);
      body.surface.visible=c.col===s.az&&c.row===s.alt;
      horizon.position.x=(s.az-1)*-3;
      horizon.position.y=5.9+(s.alt-1)*2.19;
      const phase=Math.floor(t/.86)%8;
      body.update(t,false,s.reduced||(phase<6&&t%.86<(c.pulse[phase]==="1"?.58:.17)));
      renderer.render(stage,camera);
    };
  }
  return (s,t,showGallery)=>{
    exterior.surface.visible=showGallery&&!!s.signal;
    if(exterior.surface.visible)exterior.update(t,s.signal==="bell",s.reduced||t%1.63<.62);
    const mount=document.getElementById("finder");
    if(mount){
      viewer??=createView();
      viewer(mount,s,t);
    }
  };
}
