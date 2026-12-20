// Centimetre-scale alphabet beads threaded on a three-strand braid.
// Printed beads, spacers and the starting charm are separate pick targets.
import * as T from "../../vendor/three.module.min.js";
import { add, canvasMap, lathe, mesh, printed, standard, tau } from "./craft.js";
import { shade } from "./binding.js";

const V=(x,y,z)=>new T.Vector3(x,y,z);
export function bracelet(parent,letters,heart="♥",plain="•") {
  const ring=add(parent,new T.Group());
  const nylon=[0xe6aa94,0x95c5c0,0xd989a3].map(c=>standard(c,0,.87));
  const r=.031, n=letters.length;
  for(let j=0;j<3;j++) {
    const points=[];
    for(let i=0;i<450;i++) {
      const a=i*tau/450, twist=35*a+j*tau/3, radius=r+.00058*Math.sin(twist);
      points.push(V(radius*Math.sin(a),radius*Math.cos(a),.00245+.00058*Math.cos(twist)));
    }
    const braid=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points,true),450,.00054,5,true),nylon[j]);
    braid.name="thread";
    ring.add(braid);
    // A square knot just off the last bead and three uneven free ends.
    const tie=add(ring,new T.Group());
    tie.rotation.z=-Math.PI*(2*n-1)/n;
    const p=j-1;
    const cord=[V(-.001,r,.002),V(-.001+p*.0012,r+.002,.0026),V(.002,r+.0025,.001),
      V(.002,r,.0025),V(0,r,.004),V(-.002,r+.002,.0018),V(.001+p*.003,r+.005,.001),
      V(.011+p*.004,r+.006-p*.002,.0007),V(.015+p*.004,r+.003-p*.003,.0006)];
    const end=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(cord),45,.00065,7),nylon[j]);
    end.name="thread";
    tie.add(end);
  }
  const china=standard(0xfff4df,.04,.31);
  const pink=standard(0xdf3f5b,.04,.29);
  const blue=standard(0x479abc,.07,.27);
  const bead=lathe([[0,-.0022],[.0037,-.0022],[.0043,-.0021],[.00468,-.0017],
    [.00475,-.0011],[.00475,.0011],[.00468,.0017],[.0043,.0021],[.0037,.0022],[0,.0022]],32);
  const spacer=new T.SphereGeometry(.00265,16,10);
  const face=new T.CircleGeometry(.00385,32);
  const stamps=new Map();
  const pieces=letters.map((ch,i)=>{
    const a=i*tau/n, small=ch===plain, red=ch===heart;
    const hanger=add(ring,new T.Group(),r*Math.sin(a),r*Math.cos(a),0);
    const size=small ? .0075 : .0125;
    shade(hanger,size,size,.0002,-.0004,.00008);
    const body=add(hanger,new T.Group(),0,0,.00266);
    const clay=add(body,mesh(small ? spacer : bead,small ? blue : red ? pink : china));
    clay.rotation.x=Math.PI/2;
    if(!small) {
      if(!stamps.has(ch)) {
        const map=canvasMap(128,128,(ctx,w,h)=>{
          ctx.fillStyle=red?"#fff9ef":"#222333";
          ctx.font="bold 93px system-ui,sans-serif";
          ctx.textAlign="center";
          ctx.fillText(ch,w/2,h*.75,98);
        },1);
        stamps.set(ch,printed(map,.44,{transparent:true,depthWrite:false}));
      }
      add(body,mesh(face,stamps.get(ch)),0,0,.00224);
    }
    body.rotation.z=Math.sin(i*13)*.065;
    body.traverse(o=>{if(o.isMesh)o.name="bead-"+i;});
    return body;
  });
  return {
    ring,
    turn(theta,pressed,depth) {
      ring.rotation.z=theta;
      pieces.forEach((b,i)=>{
        b.rotation.z=Math.sin(i*13)*.065-theta;
        const lift=i===pressed ? depth : 0;
        b.rotation.x=-.18*lift;
        b.position.z=.00266+.0009*lift;
      });
    }
  };
}
