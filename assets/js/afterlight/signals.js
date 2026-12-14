// A slot always contains a silent tail, including a long flash. After six
// slots the mast leaves two blank slots before repeating its identity.
export const slot=.78;
export const duration=code=>code==="1"?.53:code==="0"?.156:0;
export function pulseAt(code,time){
  if(time<0||!code)return -1;
  const period=(code.length+2)*slot;
  const elapsed=time%period,index=Math.floor(elapsed/slot);
  const length=duration(code[index]);
  return length>0&&elapsed-index*slot<length?index:-1;
}

export function logRow(code){
  const marks=Array.from(code);
  const spoken=marks.map(c=>c==="1"?"long":c==="0"?"short":"missing");
  return '<b data-slots="'+code+'" role="img" aria-label="'+spoken.join(", ")+'">'+marks.map((v,i)=>
    '<span title="'+(i+1)+' · '+spoken[i]+'">'+(v==="1"?"━":v==="0"?"•":"_")+'</span>').join("")+'</b>';
}
