// Visual shares in a pair of contact plates. Each logical pixel is a
// 2 x 2 block with two opaque dots. In registration, identical dots admit
// light in the background, complementary dots block it in each letter.
// No extra lettering is painted over the image when it is solved.
const glyphs={
  A:[14,17,17,31,17,17,17], E:[31,16,16,30,16,16,31],
  H:[17,17,17,31,17,17,17], I:[31,4,4,4,4,4,31],
  K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17], O:[14,17,17,17,17,17,14],
  R:[30,17,17,30,20,18,17], S:[15,16,16,14,1,1,30],
  T:[31,4,4,4,4,4,4], D:[30,17,17,17,17,17,30],
};
const words=["HOME","MOTH","KITE","ROSS","STAR","TIDE"];
export const channels=["steps","sheet","tape"];
export const initialPlate={card:false,mounted:false,turn:0,reverse:false,privateLine:null};

function rotate(x,y,turn,reverse=false,edge=1){
  if(reverse)x=edge-x;
  for(let j=0;j<turn;j++)[x,y]=[edge-y,x];
  return [x,y];
}

export const registered=(key,s)=>s.mounted&&s.turn===key.turn&&s.reverse===key.reverse;
export function movePlate(s,op){
  if(!s.mounted||s.privateLine)return;
  if(op==="flip"){
    s.reverse=!s.reverse;
    s.turn=(4-s.turn)%4;
  }else if(op==="turn")s.turn=(s.turn+1)%4;
}
export function marks(face){
  const edge=["top","right","bottom","left"][face.turn];
  const end=["right","bottom","left","top"][(face.turn+(face.reverse?2:0))%4];
  return "notch at the "+edge+", dot toward the "+end;
}
export function canSpeak(k,s,channel){
  return !!s.signal&&s.card&&!s.privateLine&&registered(k,s)&&
    (channel==="steps"||channel==="sheet"&&s.finding!==null||channel==="tape"&&s.played);
}
export function validPlate(k,s){
  if(!Number.isInteger(s.turn)||s.turn<0||s.turn>3||s.mounted&&!s.card)return false;
  if(s.privateLine===null)return true;
  return canSpeak(k,{...s,privateLine:null},s.privateLine);
}

const width=26,side=width*2;
export function ink(word,x,y){
  if(y===5||y===20)return x>2&&x<23;
  const i=Math.floor((x-1)/6),col=(x-1)%6;
  if(i<0||i>3||col>=5||y<9||y>=16)return false;
  return !!(glyphs[word[i]][y-9]&(16>>col));
}

export function cutPlate(random){
  // Avoid placing the loose plate in registration at first insertion.
  const home=random(7)+1;
  return {turn:home%4,reverse:home>=4,word:words[random(words.length)],grain:random(0x1000000)};
}
const films=new WeakMap();
function engraving(key){
  if(films.has(key))return films.get(key);
  const fixed=new Uint8Array(side*side),free=fixed.slice();
  let value=key.grain;
  for(let y=0;y<width;y++)for(let x=0;x<width;x++){
    value=(Math.imul(value,1664525)+1013904223)>>>0;
    const mask=[3,5,6,9,10,12][(value>>>10)%6];
    for(let j=0;j<4;j++){
      const a=x*2+j%2,b=y*2+(j>>1),index=b*side+a;
      fixed[index]=mask>>j&1;
      // Undo the intended transform to manufacture the loose plate.
      const [u,v]=rotate(a,b,(4-key.turn)%4,false,side-1);
      free[v*side+(key.reverse?side-1-u:u)]=fixed[index]^Number(ink(key.word,x,y));
    }
  }
  const pair={fixed,free};films.set(key,pair);return pair;
}

export function throughGlass(key,s){
  const {fixed,free}=engraving(key);
  const image=fixed.slice();
  if(s.mounted){
    for(let y=0;y<side;y++)for(let x=0;x<side;x++){
      const [u,v]=rotate(x,y,s.turn,s.reverse,side-1);
      image[u+side*v]|=free[x+side*y];
    }
  }
  return image;
}

export function printPlate(g,key,s,size){
  const material=throughGlass(key,s);
  g.save();g.scale(size/640,size/640);
  g.fillStyle="#0d2125";g.fillRect(0,0,640,640);
  g.fillStyle=s.privateLine?"#acfbdd":"#ffe5a2";g.fillRect(60,60,520,520);
  g.fillStyle="#081518";
  for(let y=0;y<side;y++)for(let x=0;x<side;x++)
    if(material[x+y*side])g.fillRect(x*10+60,y*10+60,10.04,10.04);
  // At the detent the ground-glass diffuser catches the light from
  // each four-dot cell. Average the actual transmission so the word
  // survives minification on the live lantern as well as in close-up.
  if(registered(key,s)){
    g.fillStyle=s.privateLine?"#a4f0d6":"#ffe1a4";
    for(let y=0;y<width;y++)for(let x=0;x<width;x++){
      const p=x*2+y*2*side;
      const clear=4-material[p]-material[p+1]-material[p+side]-material[p+side+1];
      if(!clear)continue;
      g.globalAlpha=.315*clear;
      g.fillRect(60+x*20,60+y*20,20,20);
    }
    g.globalAlpha=1;
  }
  function mark(face,solid){
    g.save();g.translate(320,320);g.rotate(face.turn*Math.PI/2);
    if(face.reverse)g.scale(-1,1);
    g.strokeStyle="#edb869";g.fillStyle="#9fefe7";g.lineWidth=5;
    g.beginPath();g.moveTo(0,-314);g.lineTo(27,-266);g.lineTo(-27,-266);g.closePath();
    if(solid)g.fill();else g.stroke();
    g.beginPath();g.arc(214,-289,18,0,Math.PI*2);
    if(solid)g.fill();else g.stroke();
    g.restore();
  }
  if(s.mounted)mark(s,true);
  mark(key,false);
  g.restore();
}
