// Where things stand in the survey telescope. The chart's nine squares lie on
// the water north of the station: columns under the three landmarks on the
// far shore, rows level with the three rocks in the west. Angles are radians
// from due north, and from the horizon. No drawing here, so the rules and the
// tests can use it too.
export const height=22,column=9,rows=[-64,-55,-46],shore=-70,west=-19.5;
export const bearingTo=(x,z,y=0)=>[Math.atan2(x,-z),Math.atan2(y-height,Math.hypot(x,z))];
export const reach={az:[-.45,.26],el:[-.475,-.17]};
// How high each lamp hangs above the water.
export const lampHeight={moth:3.2,launch:3.2,marker:1.35,buoy:2.75,perch:3.3};
export const place=square=>[(square%3-1)*column,rows[Math.floor(square/3)]];
// Moth is dragging. She never leaves her square, but she closes on the Teeth.
export function afloat(c,i,drift=0){
  const lamp=c.lamps[i],[x,z]=place(lamp.square);
  if(lamp.id!=="moth")return [x,z];
  const [tx,tz]=place(c.lamps.find(v=>v.id==="perch").square),d=Math.hypot(tx-x,tz-z);
  return [x+(tx-x)/d*1.3*drift,z+(tz-z)/d*1.3*drift];
}
// The cross counts as on a lamp anywhere from its waterline to just above it.
export function lampAt(c,aim,drift=0){
  let best=-1,least=1;
  c.lamps.forEach((lamp,i)=>{
    const [x,z]=afloat(c,i,drift),[az,low]=bearingTo(x,z),[,high]=bearingTo(x,z,lampHeight[lamp.id]);
    const d=Math.max(Math.abs(az-aim[0])/.024,Math.abs((low+high)/2-aim[1])/((high-low)/2+.011));
    if(d<least){least=d;best=i}
  });
  return best;
}
export const aimAt=(c,i,drift=0)=>bearingTo(...afloat(c,i,drift),lampHeight[c.lamps[i].id]*.6);
// What the cross rests on, for the caption under the view.
const names=["the Chapel","the Quarry","the Kiln"],rocks=[["the Needle",5.6],["the Arch",3.6],["the Stack",3.8]];
export const lampNames={moth:"Moth",launch:"The harbour launch",marker:"A lantern on a creel marker",buoy:"The channel buoy",perch:"The perch on the Teeth"};
export function onCross(c,aim,drift=0,logged=[]){
  const lamp=lampAt(c,aim,drift);
  if(lamp>=0)return logged.includes(lamp)?lampNames[c.lamps[lamp].id]:"A lamp";
  for(const [i,name] of names.entries()){
    const [az,el]=bearingTo((i-1)*column,shore-3,2.2);
    if(Math.abs(aim[0]-az)<.034&&Math.abs(aim[1]-el)<.035)return name[0].toUpperCase()+name.slice(1)+", on the north shore";
  }
  for(const [i,[name,tall]] of rocks.entries()){
    const [az,low]=bearingTo(west,rows[i]),[,high]=bearingTo(west,rows[i],tall);
    if(Math.abs(aim[0]-az)<.032&&aim[1]>low-.012&&aim[1]<high+.006)return name[0].toUpperCase()+name.slice(1)+", in the west";
  }
  return "";
}
export function reading([az,el]){
  const deg=n=>(Math.abs(n)*180/Math.PI).toFixed(1)+"°";
  return "N "+deg(az)+(az<0?" W":" E")+" · "+deg(el)+" down";
}
