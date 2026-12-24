// Pictures made for this room by an image model. The prompts that asked for
// them are in art/afterlight/IMAGES.md. The offline file packs what is here.
export const prints={
  chart:"assets/afterlight/chart.webp",
  locker:"assets/afterlight/locker_photo.webp",
};

// The nine squares ruled on the wall chart, in thousandths of its width from
// the top left corner. They lie on the open water of the picture: between the
// two shores, with the fold down the middle of the middle column.
export const chartGrid={x:200,y:86,w:200,t:187};
const sheet={width:1.16,height:.817,y:1.71,z:1.77};
// Where a point of the sheet hangs on the west wall, and the square under a
// point there.
export const onChart=(u,v)=>({y:sheet.y+sheet.height/2-sheet.width*v/1000,z:sheet.z-sheet.width*(u-500)/1000});
export function chartSquare(point){
  const u=500+(sheet.z-point.z)/sheet.width*1000,v=(sheet.y+sheet.height/2-point.y)/sheet.width*1000;
  const col=Math.floor((u-chartGrid.x)/chartGrid.w),row=Math.floor((v-chartGrid.y)/chartGrid.t);
  return col>=0&&col<3&&row>=0&&row<3?row*3+col:-1;
}
