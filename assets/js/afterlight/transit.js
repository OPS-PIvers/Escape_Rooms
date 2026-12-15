// A bench comparator with two photocells. The incident intensity is
// measured after the fixed polariser. A small pick-off samples the light
// entering the analyser. The second meter reads the light leaving it.
// Both scales are normalised to the same incident beam.
export const grades=[100,75,50];
export const roman=["I","II","III"];
export const blankTest={analyser:0,crossed:false,specimen:-1,tilt:0,pairReady:false};
const projection=stops=>Math.cos(stops*Math.PI/12)**2;
const meter=x=>Math.floor(x+.50000001);

function intensity(grade,angle){
  const entering=grades[grade]*projection(angle);
  return [entering,entering*projection(6-angle)];
}

export const readings=(grade,angle)=>intensity(grade,angle).map(meter);

// The drawn needles and the source in the glass see the unrounded flux
// between detents. Only the recorded readings are rounded.
export function flux(c,s,stops){
  if(!s.crossed)return [100,100*projection(stops-c.transit.axis)];
  return s.specimen<0?[100,0]:intensity(s.specimen,stops);
}

export function opticalBench(c,s){
  return flux(c,s,s.crossed?s.tilt:s.analyser).map(meter);
}

export function rangeCard(next){
  // Nine distinct orders, three per slide. Preserve all established case
  // seeds by taking draws only from the transit's independent stream.
  const shuffle=a=>{
    for(let j=a.length-1;j>0;j--){
      const i=next(j+1);
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  };
  const orders=grades.flatMap((_,specimen)=>shuffle([1,2,3,4,5]).slice(0,3).map(tilt=>({
    specimen,tilt,meters:readings(specimen,tilt)
  })));
  const dark=1+next(11);
  return {axis:(dark+6)%12,dark,orders:shuffle(orders)};
}

export function matches(c,s){
  if(!s.crossed||s.specimen===-1)return false;
  const actual=opticalBench(c,s);
  return c.transit.orders[c.sector].meters.every((value,i)=>actual[i]===value);
}

export function validTest(c,s){
  const stop=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
  if(!stop(s.analyser,0,11)||!stop(s.tilt,0,6)||!stop(s.specimen,-1,2))return false;
  if(s.crossed&&s.analyser!==c.transit.dark)return false;
  if(s.pairReady&&!matches(c,s))return false;
  return s.signal!=="transit"||s.pairReady&&s.request==="transit"&&s.sector===c.sector;
}
