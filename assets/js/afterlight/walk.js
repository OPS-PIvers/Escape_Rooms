// X east, Z south. All positions are metres, like the Blender set.
const staticBounds = [
  [-4,-3.6,4,-3.18],[-4,-3.6,-3.58,3.6],[3.58,-3.6,4,3.6],
  [-3.9,-2.6,-2.95,2.58],[2.95,-2.6,3.9,2.58],
  [-1.52,-1.21,1.52,.07],
  [-2.13,-3.4,-.84,-2.53],[1.51,-3.13,2.34,-2.09],
  [-3.64,-3.4,-2.56,-2.69],[2.56,-3.4,3.64,-2.69],
  [-3.04,2.64,-1.27,3.4],[1.25,3.05,3.03,3.4],
  // The boots under the oilskin, two stools, the mop and the extinguisher.
  [-1.32,3.02,-.80,3.4],
  [-2.89,.25,-2.55,.59],[2.56,.81,2.9,1.15],[-3.9,2.52,-3.36,3.3],[3.46,2.72,3.9,3.0],
  [-4,3.23,-.64,3.76],[.64,3.23,4,3.76],
  [-4,3.4,-2.02,7.6],[2.02,3.4,4,7.6],
  [-2.11,4.14,-1.37,6.77],[1.37,4.14,2.11,6.77],
  [.86,6.57,2.2,7.6],[-2.2,6.91,-.92,7.6],
  [-4,7.32,-.64,7.8],[.64,7.32,4,7.8],
  [-4,7.8,-2.04,11],[2.04,7.8,4,11],[-4,10,4,11],
];
const radius=.207;
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function separate(p,x0,z0,x1,z1){
  const dx=p.x-clamp(p.x,x0,x1),dz=p.z-clamp(p.z,z0,z1);
  const len=Math.hypot(dx,dz);
  if(len>=radius)return;
  if(len>.000001){
    p.x+=dx*(radius/len-1);
    p.z+=dz*(radius/len-1);
  }else{
    const d=Math.min(p.x-x0,x1-p.x,p.z-z0,z1-p.z);
    if(d===p.x-x0)p.x=x0-radius;
    else if(d===x1-p.x)p.x=x1+radius;
    else if(d===p.z-z0)p.z=z0-radius;
    else p.z=z1+radius;
  }
}

export function move(p,motion,dx=0,dz=0){
  const steps=Math.max(1, Math.ceil(Math.hypot(dx,dz)/.085));
  for(let i=0;i<steps;i++){
    p.x+=dx/steps;
    p.z+=dz/steps;
    for(const rect of staticBounds)separate(p,...rect);
    if(motion.locker){
      const a=motion.locker*1.92;
      for(let k=0;k<=5;k++) {
        const x=-1.8795-.095*k*Math.cos(a),z=2.7415-.095*k*Math.sin(a);
        separate(p,x-.048,z-.04,x+.048,z+.04);
      }
    }
    if(motion.tray)separate(p,-.306,0,.306,.078+.388*motion.tray);
    if(motion.drawer>=0){
      const z=1.509-(motion.drawer%3-1)*.443;
      separate(p,2.81,z-.216,3.2,z+.216);
    }
    if(motion.door<.96)separate(p,-.69,3.28,.69,3.68);
    if(motion.exit<.96)separate(p,-.69,7.35,.69,7.75);
  }
}
