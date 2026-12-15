// Survey coordinates match the walkable set in metres. The arrow is a
// bearing, never a waypoint that bypasses walls, bolts or the investigation.
const rooms=["Laboratory","Projection","Outer gallery"];
const points=[
  ["Island bench",.094,.946,-.357,200,155],
  ["Tide recorder",-1.479,1.238,-2.674,120,69],
  ["Telescope",1.922,1.53,-2.38,273,70],
  ["Radio",-3.156,1.173,.012,35,197],
  ["Chart",-3.6,1.71,1.77,35,265],
  ["Lockers",-2.106,1.27,2.755,110,305],
  ["Glass index",3.079,.949,-1.509,332,115],
  ["Photometry",3.19,1.415,.379,335,228],
  ["Viewer",-1.553,1.25,5.437,48,400],
  ["Pilot light",1.53,1.4,5.437,346,400],
  ["Fog bell",-1.432,1.44,6.935,52,466],
  ["Wire",1.432,1.26,6.81,345,466],
  ["Watch ring",0,1.09,9.87,200,607],
];
const area=z=>z<3.51?0:z<7.55?1:2;
const px=x=>200+40*x;
const py=z=>186+40*z;
export const stationCount=points.length;

export function bearingTo(s,index){
  const p=s.position;
  const here=area(p.z);
  let [name,x,y,z]=points[index];
  const target=area(z);
  let blocked=false;
  if(here!==target){
    // At a bulkhead face through the doorway to avoid turning around
    // while the player crosses its centre.
    const door=Math.min(here,target<here?here-1:target);
    blocked=door===0?!s.aligned:!s.signal;
    name=rooms[here+Math.sign(target-here)]+(blocked?" · door locked":" · through the door");
    x=0;y=1.52;z=(door===0?3.51:7.55)+Math.sign(target-here)*(blocked?0:.22);
  }
  const d=Math.hypot(x-p.x,z-p.z);
  const yaw=d<.02?p.yaw:Math.atan2(x-p.x,p.z-z);
  const pitch=Math.atan2(y-(s.crouch?1.02:1.658),Math.max(.22,d));
  return {name,yaw,pitch,blocked};
}

export function floorPlan(s,index){
  const p=s.position;
  const room=area(p.z);
  const compass=["north","north-east","east","south-east","south","south-west","west","north-west"];
  const direction=compass[(Math.round(p.yaw*4/Math.PI)%8+8)%8];
  const options=points.map(([name],i)=>'<option value="'+i+'" '+(index===i?'selected':'')+'>'+name+'</option>').join("");
  const stations=points.map(([name,x,,z,tx,ty],i)=>{
    const cx=px(x),cy=py(z);
    const selected=index===i;
    const label=selected?"#922d19":"#173b42";
    return `<g fill="${label}"><path d="M${cx} ${cy} L${tx} ${ty-5}" stroke="${label}" stroke-width="1.4"/>
      <circle cx="${cx}" cy="${cy}" r="${selected?7:4}" stroke="#f8efd4" stroke-width="2"/>
      <text x="${tx}" y="${ty}" paint-order="stroke" stroke="#efe6cc" stroke-width="5">${name}</text></g>`;
  }).join("");
  const door=(y,open)=>open?`<path d="M175 ${y}h50" stroke="#449583" stroke-dasharray="5 5"/>`:
    `<path d="M175 ${y}h50" stroke="#962e20" stroke-width="6"/>
    <text x="200" y="${y-10}" fill="#962e20" stroke="none" font-size="13">Shut</text>`;
  const route=bearingTo(s,index);
  return `<p class="plan-here">${rooms[room]} · facing ${direction}</p>
    <label for="bearing">Find a station</label>
    <div class="pointing"><select id="bearing">${options}</select>
    <button data-act="face" class="primary">Face it</button></div>
    <p class="quiet">Turn in place to face ${area(points[index][3])===room?"the station":"the next door"}. ${route.blocked?"That door is still locked.":""}</p>
    <svg class="plan" viewBox="0 0 400 625" role="img" aria-label="Carra floor plan. North at the top. The red arrow marks your position and direction.">
      <defs><pattern id="plan-lines" width="20" height="20" patternUnits="userSpaceOnUse">
        <path d="M20 0H0V20" fill="none" stroke="#536d6f" stroke-width=".65" opacity=".48"/>
      </pattern></defs>
      <rect x="0" width="400" height="625" fill="url(#plan-lines)"/>
      <g fill="#496961" font-size="14" letter-spacing="2"><text x="200" y="26">CARRA  •  1978</text>
        <text x="200" y="226">LABORATORY</text>
        <text x="200" y="370">PROJECTION</text>
        <text x="200" y="541">GALLERY</text></g>
      <g fill="#aac0b2" fill-opacity=".68" stroke="#355353">
        <rect x="139" y="138" width="122" height="51" rx="3"/>
        <path d="M49 83h33v206H49ZM351 83h-33v206h33ZM79 291h70v31H79ZM115 51h51v34h-51Z"/>
        <circle cx="277" cy="81" r="13"/>
        <path d="M119 352h26v105h-26ZM281 352h-26v105h26ZM237 451h42v30h-42Z"/>
        <circle cx="143" cy="463" r="11"/>
      </g>
      <g stroke="#23444a" stroke-width="4" fill="none">
        <path d="M175 323H49V50H351V323H225M119 323V484H175M281 323V484H225M119 484V585H281V484"/>
        <path d="M98 50H302" stroke="#699eaa" stroke-width="7"/>
        <path d="M119 575H281" stroke-width="1.8"/>
        ${door(323,s.aligned)}${door(484,s.signal)}
      </g>
      <g fill="#355353"><text x="367" y="34">N</text><path d="M367 42l-8 28 8-6 8 6Z"/></g>
      ${stations}
      <g transform="translate(${px(p.x)} ${py(p.z)}) rotate(${p.yaw*180/Math.PI})">
        <circle r="15" stroke="#b53a27" stroke-width="1.5" fill="none"/>
        <path d="M0 -19L-11 12 0 6 11 12Z" stroke="#fff5dd" stroke-width="2" fill="#ad321e"/>
      </g>
    </svg>`;
}
