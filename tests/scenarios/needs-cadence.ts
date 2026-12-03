import {groupHashOffset256} from '../../src/sim/group-core-cadence-256.ts';
import {depletedHumanHunger} from '../../src/sim/human-need-rates.ts';
import type {Pawn,World} from '../../src/sim/types.ts';

/** Enumerate the ten Core phases so this oracle does not share the map scheduler. */
export function coreNeedPulseAt(id:number,tick:number):boolean {
  if(tick===0)return false;
  for(let core=10*tick-9;core<=10*tick;core++){
    if((((core|0)+groupHashOffset256(id))|0)%150===0)return true;
  }
  return false;
}

export function nextCoreNeedPulse(id:number,after:number):number {
  for(let tick=after+1;tick<=after+15;tick++){
    if(coreNeedPulseAt(id,tick))return tick;
  }
  throw Error('Expected a Core need interval within fifteen local ticks');
}

/** Between meals, for a fixture whose hunger modifiers remain constant. */
export function hungerBeforeNextMeal(world:World,pawn:Pawn,from:number,hunger:number):number {
  for(let tick=from+1;tick<=world.tick;tick++){
    if(coreNeedPulseAt(pawn.id,tick))hunger=depletedHumanHunger({...pawn,hunger},world.foodRules==='legacy',15);
  }
  return hunger;
}
