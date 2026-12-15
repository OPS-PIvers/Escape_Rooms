// Numbers are drawing-buffer pixels. Budget changes on an ordinary GPU
// never change which objects, materials or glass passes the visitor sees.
const floors=[3150000,2180000,1490000,1000000,680000,460000];
export const nativePixels=software=>software?1000000:floors[0];
export function picture(software) {
  const still=nativePixels(software);
  let index=0,cost=0,previous="";
  return function measure(mode,motion,walking,elapsed){
    if(previous!==mode){
      index=cost=0;
      previous=mode;
    }
    if(!motion||mode==="full")return still;
    if(software)return 104000;
    if(mode==="quick")return 640000;
    // Ignore first frames, menu time and tabs coming out of suspension.
    // Require sustained missed frames. An isolated hitch costs nothing.
    if(walking&&elapsed>0&&elapsed<.39){
      cost=Math.max(0,cost+(elapsed>.056?1:-.45));
      if(cost>=6){
        index=Math.min(index+1,floors.length-1);
        cost=0;
      }
    }
    return floors[index];
  }
}

// Let movement, sound and saving proceed while a previous image finishes.
// Leave the newest pose marked for submission, including the final still.
export function queue(gl) {
  let fence;
  return {
    free(){
      if(!fence)return true;
      if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)return false;
      gl.deleteSync(fence);
      fence=null;
      return true;
    },
    submit(){
      if(gl.fenceSync)fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    }
  };
}
