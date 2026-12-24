// One source for the physical page and its readable transcript.
export const note=[
  ["Kit —"],
  ["I don’t trust that lens. I took a", "chip off the spare’s rim. It’s under", "your microscope. Match the bath", "first or the scratches look like stars."],
  ["I’ve put the camera on the tower", "light. By twenty past four the film", "should drop in the drawer by your", "knees."],
  ["Two years is long enough to go", "without speaking to your sister.", "Try the radio."],
  ["Nell"],
];

export function handwriting(g,h) {
  g.fillStyle="#eadcb8";
  g.fillRect(0,0,1000,h);
  g.textAlign="left";
  g.fillStyle="#263c3c";
  g.font="bold 29px monospace";
  g.fillText("CARRA  /  LAMP GLASS",61,127);
  g.fillText("13:25",818,127);
  g.fillStyle="#ba4d37";
  g.fillRect(61,158,845,5);
  let y=234;
  for(const [j,lines] of note.entries()){
    for(const line of lines){
      g.save();
      g.translate(j===4?624:64+11*Math.sin(y),y);
      g.rotate(-.026+.012*Math.cos(y));
      g.fillStyle="#183d56";
      g.font=(j===4?96:61)+"px Note, cursive";
      g.fillText(line,0,0,865);
      g.restore();
      y+=72;
    }
    y+=43;
  }
}

function letterhead(g,h,title,number) {
  g.fillStyle="#dfd0ac";
  g.fillRect(0,0,1000,h);
  g.strokeStyle="#9a734e";
  g.lineWidth=3;
  g.strokeRect(45,74,910,h-122);
  g.textAlign="center";
  g.fillStyle="#223337";
  g.font="bold 26px monospace";
  g.fillText("CARRA  SOUND     /     STATION  No.  6",500,152);
  g.font="bold 68px serif";
  g.fillText(title,500,245);
  g.fillStyle="#8b3120";
  g.fillRect(90,308,820,7);
  g.font="bold 32px monospace";
  g.fillText(number,500,1340);
}

export function bandPlan(g,h,c) {
  letterhead(g,h,"Emergency band","LOG   11   /   1978");
  g.font="bold 44px monospace";
  for(let i=0;i<5;i++){
    g.fillStyle=i%2?"#c6c2a7":"#e1d6b6";
    g.fillRect(84,356+i*119,832,118);
    g.fillStyle=i?"#182627":"#87331a";
    const values=i?[i,c.schedule[0][i-1],c.schedule[1][i-1]]:["Feet","Flood ↑","Ebb ↓"];
    values.forEach((s,j)=>g.fillText(s,200+279*j,416+i*119));
  }
  g.fillStyle="#203850";
  g.font="65px Note, cursive";
  g.rotate(-.024);
  g.fillText(c.trim?"Drift today. Add "+(c.trim>0?"+":"−")+Math.abs(c.trim)+" to the dial.":"No drift today.",480,1086,790);
  g.fillText("— Iona",676,1207);
}

export function serviceSheet(g,h) {
  letterhead(g,h,"Tower light","K. ROSS   /   INSPECTION");
  g.textAlign="left";
  ["GLASS FAULT","MANUAL INVERSION","TRIAL OVERRIDE"].forEach((label,i)=>{
    const y=463+i*307;
    g.strokeStyle="#253538";
    g.fillStyle="#253538";
    g.lineWidth=6;
    g.beginPath();g.arc(185,y+15,80,0,2*Math.PI);g.stroke();
    g.font="bold 53px monospace";
    g.fillText(label,312,y-29,563);
    g.font="42px monospace";
    g.fillText(["Forked crack","Index points down","Contacts joined"][i],312,y+58,562);
    g.fillStyle="#922910";g.strokeStyle="#922910";g.lineWidth=9;
    g.beginPath();
    if(i===0){g.moveTo(114,y+9);g.lineTo(181,y+29);g.lineTo(222,y-23);g.moveTo(181,y+29);g.lineTo(252,y+48)}
    if(i===1){g.moveTo(144,y-10);g.lineTo(218,y-10);g.lineTo(181,y+56);g.fill()}
    if(i===2){g.moveTo(186,y-25);g.lineTo(186,y+55);g.fillRect(165,y-35,42,17);g.fillRect(165,y+48,42,17)}
    g.stroke();
  });
}
