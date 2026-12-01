/** Core Verb_PowerBeam and PowerBeam. Only an active strike owns this
 * sampling table. Reload reconstructs the weights without drawing RNG. */
export interface OrbitalBeam421 {
  x:number;z:number;firedAtCore:number;
  instigatorKey:`pawn:${number}`;
}
const BEAM_RADIUS_421=15;
export const BEAM_DURATION_CORE_421=600;
export const BEAM_PULSES_PER_TICK_421=4;
const samples=new WeakMap<OrbitalBeam421,{cells:number[];prefix:number[]}>();
export function drawOrbitalBeamCell421(beam:OrbitalBeam421,width:number,height:number,draw:()=>number):number {
  let sampled=samples.get(beam);
  if(!sampled){
    const cells:number[]=[],prefix:number[]=[];
    let cumulative=0;
    for(let z=Math.max(0,beam.z-BEAM_RADIUS_421);z<=Math.min(height-1,beam.z+BEAM_RADIUS_421);z++){
      for(let x=Math.max(0,beam.x-BEAM_RADIUS_421);x<=Math.min(width-1,beam.x+BEAM_RADIUS_421);x++){
        const distance=Math.hypot(x-beam.x,z-beam.z);
        if(distance>BEAM_RADIUS_421)continue;
        cumulative+=1-distance/BEAM_RADIUS_421+.05;
        cells.push(z*width+x);prefix.push(cumulative);
      }
    }
    sampled={cells,prefix};samples.set(beam,sampled);
  }
  const {cells,prefix}=sampled,ticket=draw()*prefix[prefix.length-1]!;
  let low=0,high=prefix.length-1;
  while(low<high){const mid=(low+high)>>>1;if(ticket<prefix[mid]!)high=mid;else low=mid+1;}
  return cells[low]!;
}
