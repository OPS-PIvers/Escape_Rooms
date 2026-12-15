import {blankTest,rangeCard,validTest,roman} from "./transit.js";
import {cutPlate, initialPlate,validPlate,marks as plateMarks} from "./plate.js";
// One watch. Store only the seed and the player's observations and settings.
// The station can regenerate every document and instrument after a reload.
export const key = "carra-afterlight-1";
export const letters = "ABCDEF";
export const causes = ["Glass fault", "Manual inversion", "Trial override"];
export const landmarks = ["Chapel", "Quarry", "Kiln"];
export const marks = ["Needle", "Arch", "Stack"];
export const bands = ["Flood", "Ebb"];
export const calls = ["Nell", "Iona"];
export const codes = ["123", "231", "312", "132", "213", "321"];

function random(seed) {
  let n = seed >>> 0;
  return limit => {
    n = (n + 0x6d2b79f5) >>> 0;
    let t = Math.imul(n ^ n >>> 15, 1 | n);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return Math.floor(((t ^ t >>> 14) >>> 0) / 4294967296 * limit);
  };
}

// The path includes one point outside each aperture. A loop or a beam
// escaping through a side can't release the lock, even with both cells lit.
export function trace(board, mirrors) {
  let x = -1, y = board.entry, dx = 1, dy = 0;
  const points = [[x,y]], lit = new Set(), seen = new Set();
  for (;;) {
    x += dx; y += dy;
    points.push([x,y]);
    if (x<0 || y<0 || x>4 || y>4) break;
    const k=y*5+x;
    const state = [k,dx,dy].join();
    if(seen.has(state)) break;
    seen.add(state);
    if(board.cells.includes(k)) lit.add(k);
    const angle=mirrors[board.posts.indexOf(k)];
    if(angle===1) [dx,dy]=[-dy,-dx];
    if(angle===2) [dx,dy]=[dy,dx];
  }
  return { points, lit, ok:x===5 && y===board.exit && lit.size===2 };
}

// Construct a bent path with a pickup on each vertical leg. The straight
// post sits between the bends. Reflect the whole plan on a fresh watch.
function layout(rand) {
  const start = rand(2) ? 0 : 4;
  const end = rand(2) ? 0 : 4;
  const middle = 2;
  const a = rand(2), b = 3+rand(2);
  const posts=[start*5+a, middle*5+a,12,middle*5+b,end*5+b];
  return { entry:start, exit:end, posts, cells:[(start/2+1)*5+a,(end/2+1)*5+b] };
}

// Construct the board from a continuous five-segment path. Both legs
// can face either way. Put a fifth, pass-through mount on a spare square.
// Generate the solution from the turns, rather than storing a static code.
function variedBoard(seed) {
  const next=random(seed^0x1bcf0713);
  const choose=values=>values[next(values.length)];
  const rows=[0,1,2,3,4];
  const middle=next(5);
  const ends=rows.filter(y=>Math.abs(y-middle)>=2);
  const entry=choose(ends),exit=choose(ends);
  const a=next(4),b=a+1+next(4-a);
  const leg=(x,start,end)=>{
    const step=Math.sign(end-start);
    const path=[];
    for(let i=start+step;i!==end;i+=step)path.push(i*5+x);
    return path;
  };
  const left=leg(a,entry,middle),right=leg(b,middle,exit);
  const cells=[choose(left),choose(right)];
  const corners=[entry*5+a,middle*5+a,middle*5+b,exit*5+b];
  const edge=[...rows.slice(0,a).map(x=>5*entry+x), ...left,
    ...rows.slice(a+1,b).map(x=>5*middle+x), ...right,
    ...rows.slice(b+1).map(x=>5*exit+x)].filter(k=>!cells.includes(k));
  const posts=[...corners,choose(edge)].sort((x,y)=>x-y);
  const angles=[entry<middle?2:1,entry<middle?2:1,exit<middle?1:2,exit<middle?1:2];
  const solution=posts.map(k=>angles[corners.indexOf(k)]||0);
  return {entry,exit,posts,cells,solution};
}

export function boardAnswer(board){
  if(board.solution)return board.solution;
  const a=board.entry===0?2:1,b=board.exit===0?1:2;
  return [a,a,0,b,b];
}

// Three passes on the same seven samples. Classify the transmission
// relatively so the puzzle never depends on colour discrimination.
function witness(next){
  const shuffle=arr=>{
    for(let n=arr.length-1;n>0;n--){
      const i=next(n+1);
      [arr[n],arr[i]]=[arr[i],arr[n]];
    }
    return arr;
  };
  const patterns=shuffle([1,2,3,4,5,6,7]);
  const reads=patterns.map(n=>[4,2,1].map(bit=>(n&bit?66:13)+next(22)));
  const lock=shuffle([1,2,3,4,5,6,7]).slice(0,3);
  const swatches=lock.map(n=>reads[n-1].map(v=>v>=50?"H":"L"));
  return {reads,lock,swatches};
}

// The station camera drops the three frames into a revolving cassette.
// The impact at 17:46 can leave another mark. Only the earlier change
// identifies the cause. Keep this stream independent of the original case.
function cassette(seed,edition,cause){
  const draw=random(seed^0x04ccdb3f);
  const first=edition<3?0:draw(3),step=edition<3?1:1+draw(2);
  const order=[0,1,2].map(n=>(first+n*step)%3);
  const later=(cause+1+draw(2))%3;
  return {order,later};
}
export function frameMarks(c,slot){
  const t=c.order[slot];
  return [0,1,2].map(i=>t>0&&i===c.cause||t===2&&i===c.later);
}
export const validEvidence=(c,slot)=>c.order[slot]===1;

export function makeCase(seed,edition=3) {
  const rand=random(seed);
  const batch = rand(6);
  const inverted = !!rand(2);
  const mix=[1+rand(3),1+rand(3),1+rand(3)];
  // The three fictional calibration fluids have independent optical offsets.
  const target=[mix[0]+mix[1],mix[1]+mix[2],mix[0]+mix[2]];
  const legacy=layout(rand);
  const board=edition===1?legacy:variedBoard(seed);
  const tide=rand(2), level=1+rand(4), trim=rand(3)-1;
  const schedule=Array.from({length:2},(_,s)=>Array.from({length:4},(_,i)=>74+7*(s*4+i)+rand(3)));
  const freq=schedule[tide][level-1]+trim;
  const col=rand(3), row=rand(3);
  const chart=Array.from({length:9},(_,i)=>i);
  for(let i=8;i>0;i--){
    const j=rand(i+1);
    [chart[i],chart[j]]=[chart[j],chart[i]];
  }
  const sector=chart[row*3+col];
  const pulse=["100101","101100","011001","110010","010011","001101"][rand(6)];
  const cause=rand(3), filter=rand(3), shift=1+rand(5);
  return {transit:rangeCard(random(seed^0xcaf61880)),privatePlate:cutPlate(random(seed^0x6c58e2f3)),...witness(random(seed^0xd0492961)),...cassette(seed,edition,cause),batch,inverted,mix,target,board,tide,level,trim,schedule,freq,col,row,chart,sector,pulse,cause,filter,shift,focus:2+rand(7)};
}

// One north/south neighbour and one east/west neighbour are always in
// bounds. The caller names two alternatives, and the recorder picks one.
export function mooringPlan(c){
  const col=c.col,row=c.row;
  const dy=row===0?1:row===2?-1:c.inverted?-1:1;
  const dx=col===0?1:col===2?-1:c.batch%2?-1:1;
  const vertical={name:dy<0?"north":"south",sector:c.chart[(row+dy)*3+col]};
  const across={name:dx<0?"west":"east",sector:c.chart[row*3+col+dx]};
  return c.filter===1?[vertical,across]:[across,vertical];
}
export function safeBerth(c,s){
  const index=s.caller===0?c.tide:1-c.level%2;
  return mooringPlan(c)[index].sector;
}

export function newWatch(seed=crypto.getRandomValues(new Uint32Array(1))[0]){
  return {
    ...initialPlate,...blankTest,seed, edition:3, frame:0, proof:-1, plot:-1, az:1,alt:1,sighted:false, position:{x:.116,z:1.99,yaw:-.0098,pitch:-.293},
    request:null,statement:false,mooring:-1,secured:false,
    detail:"auto",lamp:true,scans:[],wheels:[1,1,1],locker:false,reel:false,played:false,attach:false,
    seen:[], notes:"", hints:{}, muted:false, reduced:false, torch:false, crouch:false,
    mix:[0,0,0], matched:false, focus:0, read:false, drawer:-1, glass:false, fitted:false,
    mirrors:[0,0,0,0,0], aligned:false, dial:90, caller:null, tray:false, film:false,
    loaded:false, filter:0, shift:0, developed:false, finding:null, sector:0,
    answer:"", signal:null, ended:false, elapsed:0, mistakes:0,
  };
}

export function restore(raw) {
  try {
    const s=JSON.parse(raw);
    if(!s || !Number.isInteger(s.seed) || s.seed<0 || s.seed>4294967295) return null;
    const defaults=newWatch(s.seed);
    s.detail??="auto";
    if(!["auto","full","quick"].includes(s.detail))return null;
    for(const [k,v] of Object.entries({...initialPlate,...blankTest}))s[k]??=v;
    s.edition??=1;
    if(![1,2,3].includes(s.edition))return null;
    s.plot??=-1;
    s.request??=null;
    s.statement??=false;
    s.mooring??=-1;
    s.secured??=false;
    if(![null,"berth","witness","transit"].includes(s.request)||!Number.isInteger(s.mooring)||s.mooring< -1||s.mooring>8)return null;
    if(s.request&&s.caller===null||s.statement&&(s.request!=="witness"||s.finding===null))return null;
    if(s.secured&&(s.request!=="berth"||s.mooring!==safeBerth(makeCase(s.seed,s.edition),s)))return null;
    s.frame??=0;
    s.proof??=s.developed&&s.edition<3?1:-1;
    if(![0,1,2].includes(s.frame)||![-1,0,1,2].includes(s.proof))return null;
    if(s.proof>=0&&(!s.developed||!validEvidence(makeCase(s.seed,s.edition),s.proof)))return null;
    if(!Number.isInteger(s.plot)||s.plot < -1||s.plot>8)return null;
    s.az??=1;s.alt??=1;s.sighted??=!!s.signal||s.edition===1;
    for(const k of ["lamp","scans","wheels","locker","reel","played","attach"])s[k]??=defaults[k];
    for(const [k,v] of Object.entries(defaults)){
      if(v===null)continue;
      if(Array.isArray(v)){
        if(!Array.isArray(s[k]) || (v.length && s[k].length!==v.length))return null;
      } else if(typeof s[k]!==typeof v||s[k]===null) return null;
    }
    if(!Object.keys(defaults.position).every(k=>Number.isFinite(s.position[k])))return null;
    if(!Number.isFinite(s.elapsed)||s.elapsed<0||!Number.isSafeInteger(s.mistakes)||s.mistakes<0)return null;
    const ranges={drawer:[-1,5],focus:[0,10],dial:[70,130],az:[0,2],alt:[0,2],
      sector:[0,8],filter:[0,2],shift:[0,6]};
    for(const [k,[min,max]] of Object.entries(ranges)){
      if(!Number.isInteger(s[k])||s[k]<min||s[k]>max)return null;
    }
    if(s.notes.length>3500||s.seen.length>128||
      !s.seen.every(k=>typeof k==="string"&&/^[\w-]{1,48}$/.test(k)))return null;
    if(Array.isArray(s.hints)||!Object.entries(s.hints).every(([k,n])=>/^[a-z]{1,24}$/.test(k)&&[0,1,2,3].includes(n)))return null;
    if(s.ended&&!s.signal||s.signal&&s.caller===null)return null;
    if(![null,0,1].includes(s.caller)||![null,"bell","beam","transit"].includes(s.signal)
      ||![null,0,1,2].includes(s.finding)||!/^[01]{0,6}$/.test(s.answer))return null;
    if(!s.wheels.every(n=>Number.isInteger(n)&&n>=1&&n<=7)||!s.scans.every(n=>[0,1,2].includes(n)))return null;
    if(!s.mix.every(v=>Number.isInteger(v)&&v>=0&&v<=4)
      || !s.mirrors.every(v=>[0,1,2].includes(v)))return null;
    // Early watches stored counts only. They can still drain a bath,
    // and undo any drops added since that save without underflowing it.
    if(s.drops!==undefined){
      if(!Array.isArray(s.drops)||s.drops.length>12)return null;
      const remaining=[...s.mix];
      for(const i of s.drops)if(![0,1,2].includes(i)||--remaining[i]<0)return null;
    }
    const c=makeCase(s.seed,s.edition);
    if(!validPlate(c.privatePlate,s)||!validTest(c,s))return null;
    return s;
  }catch{return null;}
}

export const equal=(a,b)=>a.every((v,i)=>v===b[i]);
export const offsets=([a,b,c])=>[a+b,b+c,a+c];
export const reply=c=>[...c.pulse].reverse().join("");
export const rhythm=p=>[...p].map(v=>v==="1"?"━":v==="0"?"•":"_").join(" ");
export function partial(c,s,optical=false){
  if(s.edition===1)return c.pulse;
  return [...c.pulse].map((n,i)=>((i%2===s.caller)!==optical)?n:"_").join("");
}
export const sectorName=i=>"K"+(i+1);
export const signed=n=>n>0?"+"+n:String(n);
export const spectrum=["Amber","Cyan","Violet"];
export const timeMarks=["17:38","17:42","17:46"];
export const watchMinutes=s=>1070+Math.floor(s.elapsed/60);
export const watchTime=s=>[Math.floor(watchMinutes(s)/60)%24,watchMinutes(s)%60].map(n=>String(n).padStart(2,"0")).join(":");
export const tideHeight=(c,t)=>c.level-(c.tide?-1:1)*(29/33)*Math.sin((1-t)*6.688);

export function bearing(c,caller){
  if(caller===0)return `“Kit? The ${landmarks[c.col]} is due north of us. The ${marks[c.row]} is dead west. I can see its shadow every time that light goes round.”`;
  // All nine pairs of crossing diagonals have a unique intersection.
  return `“Plot my ranges, Ross. Moth’s on the rising line R${c.col+c.row+1}, falling line F${c.col-c.row+3}. I have three heads above the gunwale. Three.”`;
}

export function task(s){
  if(s.ended)return "end";
  if(s.signal)return "outside";
  if(!s.matched)return "bath";
  if(!s.read)return "scope";
  if(!s.glass)return "index";
  if(!s.aligned)return "optics";
  if(s.caller===null)return "radio";
  if(s.request==="transit"&&!s.sighted)return s.pairReady?"signal":"transit";
  if(!s.sighted)return "telescope";
  return "signal";
}

export function hints(c,s){
  const angles=boardAnswer(c.board).map((n,i)=>("M"+(i+1)+" "+["clear","/","\\"][n])).join(" · ");
  const pair=c.transit.orders[c.sector];
  return {
    transit:["The small comparator sits between the pencils and the flasks. Cross the filters in the dark, then try one of the three slides from the box by the microscope.",
      "Switch off the red bench lamp. Set B to zero before inserting a slide. Find Moth on the chart. Match both readings for her sector on the transit card. A falls as you turn the slide. B is strongest halfway.",
      "Set zero at "+c.transit.dark*15+"°. Choose slide "+roman[pair.specimen]+" and turn it to "+pair.tilt*15+"°. Hold the readings for "+sectorName(c.sector)+" and set that sector on the pilot light."],
    home:["The small brass lamp is on the gallery rail. The missing square of glass is taped to the print on Kit’s locker.","Fit the square. Turn it until the triangles touch. Flip to swap sides if the round dots miss. You may have to turn it again.",`With the loose glass face ${c.privatePlate.reverse?"down":"up"}, put its ${plateMarks(c.privatePlate)}. The word is ${c.privatePlate.word}. Choose what to tell Nell.`],
    bath:["The tall tubes to the left of the microscope feed the immersion bath. The glass needs to disappear in the fluid.","Each scale reads a pair of tubes. Add the first and third targets, then subtract the second. That leaves twice A.",`Dispense A × ${c.mix[0]}, B × ${c.mix[1]} and C × ${c.mix[2]}. Test the match.`],
    scope:["The black and white microscope on the island holds the shard.","Sharpen the circles. Read each cluster from the notched end of the glass, even if it’s on the right.",`Set focus to ${c.focus}. Record the pattern. From the notch it reads ${codes[c.batch]}.`],
    index:["Across from the receiver, a little book lies under six wooden drawers.","Compare the three groups in the book with your microscope record. Pull the matching drawer and lift out the lens.",`Open drawer ${letters[c.batch]} and take the reference.`],
    optics:["Fit the lens into the board beside the six drawers. A side-on mirror lets the beam pass straight through.","Begin at the blue port. Each gold cell sits between two turns. Leave one mirror clear.",`Set the five mounts to ${angles}.`],
    radio:["Check the tide recorder under the window and the paper by the radio.","Read the last mark and its direction. Use that row of the band plan and add the signed correction.",`Dial ${c.freq} on the receiver, then latch either line.`],
    telescope:["Use the telescope at the window. Plot the two bearings from the radio on the chart beside it first.","Set the column by the landmark at the top of the square and the row by the rock at its left. Log the mast flashes.",`Set the telescope to ${landmarks[c.col]} and ${marks[c.row]}. Log the sighting, then read both rows together.`],
    signal:s.request==="transit"&&s.pairReady?["Use the pilot light in Projection.","Select Moth’s sector on the dial. Testing the paired lights leaves the choice open.","Set "+sectorName(c.sector)+" and test the pair. Holding the lights uses the public wire all night."]:
      ["The chart hangs beside the receiver. In Projection, the bell is a fallback if you can’t send a light.","Use the caller’s two bearings to locate one chart square. Answer the flashes in reverse order. You can investigate the film before sending.",`Select ${sectorName(c.sector)} and send ${rhythm(reply(c))}. A dot is short, a bar is long.`],
    berth:["Ask the caller about a sheltered berth. Work from Moth’s square, not the centre of the chart.","Check the last tide reading. Nell uses flood or ebb. Iona uses odd or even feet. Go one square in the direction she gives.",`Use ${sectorName(safeBerth(c,s))} on the fog bell set. This is a mooring, not the beam sector.`],
    locker:["Turn the little picture on the middle locker. Read the hidden slip.","Use all three filters at the rack of seven tubes. Classify each percentage above or below 50 and compare each row to a dial.",`Set the middle locker to ${c.lock.join(" · ")}. Collect the reel, play it beside the radio, then attach it at the wire.`],
    film:["Look below the clipboard on the central island.","Pull EXPOSURES, collect the film and load it in the bright viewer. Match the edge marks and the filter on the leader.",`Use ${spectrum[c.filter]} at offset ${c.shift}. Clip frame ${"ABC"[c.order.indexOf(1)]} at 17:42. Compare its mark with the service sheet near Photometry before filing by wire.`],
    outside:["The far door in Projection has released.","Follow the yellow lines through the second steel door.","Walk outside and pull the ring on the rail to take the watch."],
  };
}

export function ending(c,s){
  if(!s.signal)return null;
  if(s.signal==="transit")return 9;
  if(s.signal==="bell")return s.secured?7:0;
  if(s.finding===null)return 1;
  if(s.finding!==c.cause)return 2;
  if(s.played&&s.attach)return 6;
  return s.statement&&s.request==="witness"?8:3+c.cause;
}
