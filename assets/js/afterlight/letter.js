// One source for the physical page and its readable transcript.
export const note=[
  ["Kit —"],
  ["I took a chip from the spare rim", "before we sailed. It’s under your", "microscope. Match the bath first", "or the scratches look like stars."],
  ["I put the camera back on the pilot.", "By ten to six the film should drop", "into the drawer by your knees."],
  ["Two years is long enough to go", "without speaking to your sister.", "Try the radio."],
  ["Nell"],
];

export function handwriting(g,h) {
  g.fillStyle="#eadcb8";
  g.fillRect(0,0,1000,h);
  g.textAlign="left";
  g.fillStyle="#263c3c";
  g.font="bold 29px monospace";
  g.fillText("CARRA  /  PILOT GLASS",61,127);
  g.fillText("17:28",818,127);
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
