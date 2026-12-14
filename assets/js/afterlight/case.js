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

export function makeCase(seed) {
  const rand=random(seed);
  const batch = rand(6);
  const inverted = !!rand(2);
  const mix=[1+rand(3),1+rand(3),1+rand(3)];
  // The three fictional calibration fluids have independent optical offsets.
  const target=[mix[0]+mix[1],mix[1]+mix[2],mix[0]+mix[2]];
  const board=layout(rand);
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
  return {batch,inverted,mix,target,board,tide,level,trim,schedule,freq,col,row,chart,sector,pulse,cause,filter,shift,focus:2+rand(7)};
}

export function newWatch(seed=crypto.getRandomValues(new Uint32Array(1))[0]){
  return {
    seed, position:{x:.116,z:1.99,yaw:-.0098,pitch:-.293},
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
    for(const [k,v] of Object.entries(defaults)){
      if(v===null)continue;
      if(Array.isArray(v)){
        if(!Array.isArray(s[k]) || (v.length && s[k].length!==v.length))return null;
      } else if(typeof s[k]!==typeof v||s[k]===null) return null;
    }
    if(!Object.keys(defaults.position).every(k=>Number.isFinite(s.position[k])))return null;
    if(![null,0,1].includes(s.caller)||![null,"bell","beam"].includes(s.signal)
      ||![null,0,1,2].includes(s.finding)||!/^[01]{0,6}$/.test(s.answer))return null;
    if(!s.mix.every(v=>Number.isInteger(v)&&v>=0&&v<=4)
      || !s.mirrors.every(v=>[0,1,2].includes(v)))return null;
    return s;
  }catch{return null;}
}

export const equal=(a,b)=>a.every((v,i)=>v===b[i]);
export const offsets=([a,b,c])=>[a+b,b+c,a+c];
export const reply=c=>[...c.pulse].reverse().join("");
export const rhythm=p=>[...p].map(v=>v==="1"?"━":"•").join(" ");
export const sectorName=i=>"K"+(i+1);
export const signed=n=>n>0?"+"+n:String(n);
export const spectrum=["Amber","Cyan","Violet"];
export const timeMarks=["17:38","17:42","17:46"];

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
  return "signal";
}

export function hints(c,s){
  const a=c.board.entry===0?"\\":"/", b=c.board.exit===0?"/":"\\";
  return {
    bath:["The tall tubes to the left of the microscope feed the immersion bath. The glass needs to disappear in the fluid.","Each scale reads a pair of tubes. Add the first and third targets, then subtract the second. That leaves twice A.",`Dispense A × ${c.mix[0]}, B × ${c.mix[1]} and C × ${c.mix[2]}. Test the match.`],
    scope:["The black and white microscope on the island holds the shard.","Sharpen the circles. Read each cluster from the notched end of the glass, even if it’s on the right.",`Set focus to ${c.focus}. Record the pattern. From the notch it reads ${codes[c.batch]}.`],
    index:["Across from the receiver, a little book lies under six wooden drawers.","Compare the three groups in the book with your microscope record. Pull the matching drawer and lift out the lens.",`Open drawer ${letters[c.batch]} and take the reference.`],
    optics:["Fit the lens into the board beside the six drawers. A side-on mirror lets the beam pass straight through.","Start at the lit port on the left. Turn to cross the first gold ring, go straight across the middle, then through the other ring.",`In path order, set M1 to ${a}, M2 to ${a}, M3 to clear, M4 to ${b} and M5 to ${b}.`],
    radio:["Check the tide recorder under the window and the paper by the radio.","Read the last mark and its direction. Use that row of the band plan and add the signed correction.",`Dial ${c.freq} on the receiver, then latch either line.`],
    signal:["The chart hangs beside the receiver. In Projection, the bell is a fallback if you can’t send a light.","Use the caller’s two bearings to locate one chart square. Answer the flashes in reverse order. You can investigate the film before sending.",`Select ${sectorName(c.sector)} and send ${rhythm(reply(c))}. A dot is short, a bar is long.`],
    film:["Look below the clipboard on the central island.","Pull EXPOSURES, collect the film and load it in the bright viewer. Match the edge marks and the filter on the leader.",`Use ${spectrum[c.filter]} at offset ${c.shift}. Compare the frames to the service sheet near Photometry before filing by wire.`],
    outside:["The far door in Projection has released.","Follow the yellow lines through the second steel door.","Walk outside and pull the ring on the rail to take the watch."],
  };
}

export function ending(c,s){
  if(!s.signal)return null;
  if(s.signal==="bell")return 0;
  if(s.finding===null)return 1;
  return s.finding!==c.cause ? 2 : 3+c.cause;
}
