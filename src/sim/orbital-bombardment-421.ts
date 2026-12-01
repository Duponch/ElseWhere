import type {Cell} from './types.ts';

/** Core Verb_Bombardment. A projectile spawned on warmup completion
 * loses its first lifetime tick immediately. The remaining projectiles
 * leave with the orbital owner at the end of the strike. */
export const BOMBARDMENT_WARMUP_CORE_421=60;
export const BOMBARDMENT_INTERVAL_CORE_421=18;
export const BOMBARDMENT_IMPACT_CORE_421=BOMBARDMENT_WARMUP_CORE_421+59;
export const BOMBARDMENT_END_CORE_421=BOMBARDMENT_WARMUP_CORE_421+BOMBARDMENT_INTERVAL_CORE_421*30;
export const BOMBARDMENT_IMPACTS_421=Math.ceil((BOMBARDMENT_END_CORE_421-BOMBARDMENT_IMPACT_CORE_421)/BOMBARDMENT_INTERVAL_CORE_421);
export const BOMBARDMENT_FIRES_421=Math.ceil((BOMBARDMENT_END_CORE_421-BOMBARDMENT_WARMUP_CORE_421-1)/20);
export interface OrbitalBombardment421 extends Cell {
  id:number;
  firedAtCore:number;
  instigatorKey:`pawn:${number}`;
  impactCells:number[];
  ignitionCells:number[];
}

export function bombardmentTargets421(center:Cell,width:number,height:number,radius:number,normalized:boolean,count:number,draw:()=>number):number[] {
  const cells:number[]=[],prefix:number[]=[];
  let total=0;
  for(let z=Math.max(0,center.z-radius);z<=Math.min(height-1,center.z+radius);z++){
    for(let x=Math.max(0,center.x-radius);x<=Math.min(width-1,center.x+radius);x++){
      const distance=Math.hypot(x-center.x,z-center.z);
      if(distance>radius)continue;
      total+=1-.9*Math.min(1,distance/(normalized?radius:1));
      cells.push(z*width+x);prefix.push(total);
    }
  }
  const pick=()=>{
    const ticket=draw()*total;
    let low=0,high=prefix.length-1;
    while(low<high){const mid=(low+high)>>>1;if(ticket<prefix[mid]!)high=mid;else low=mid+1;}
    return cells[low]!;
  };
  return Array.from({length:count},pick);
}
