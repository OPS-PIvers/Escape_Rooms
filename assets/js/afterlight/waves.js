// Wavelength in metres, amplitude, direction and phase. Cross seas spread
// the energy over more than one heading. The hull, buoy and vertex shader
// share the spectrum and deep-water dispersion relation.
const swells = [
  [7.83,.114,74,1.3], [5.06,.072,126,2.41], [3.92,.062,97,.1],
  [2.81,.053,48,3.83], [2.09,.035,132,1.02], [1.64,.034,84,3.19],
  [1.33,.021,17,2.72], [1.12,.019,161,.41], [.83,.014,113,4.58],
  [.79,.012,64,2.85], [.72,.008,-26,.31]
].map(([length,a,d,p])=>{
  const k=2*Math.PI/length,theta=d*Math.PI/180;
  return {a,x:k*Math.cos(theta),z:k*Math.sin(theta),omega:Math.sqrt(9.81*k)*.72,p};
});
export function swell(x,z,t){
  let y=0;
  for(const w of swells)y+=w.a*Math.sin(x*w.x+z*w.z+t*w.omega+w.p);
  return y;
}

// Analytic tangents avoid faceted highlights between the vertices.
const terms=swells.map(w=>[w.a,w.x,w.z,w.omega,w.p].map(v=>v.toFixed(7)));
export const waves=`
void crest(inout vec3 result,vec3 position,float a,vec3 k,float start){
  float phase=dot(position,k)+start;
  result+=a*vec3(sin(phase),cos(phase)*k.xy);
}
vec3 water(vec2 q,float seconds){
  vec3 h=vec3(0.);
  vec3 p=vec3(q,seconds);
  ${terms.map(([a,x,z,w,b])=>"crest(h,p,"+a+",vec3("+x+","+z+","+w+"),"+b+");").join("\n")}
  return h;
}`;
