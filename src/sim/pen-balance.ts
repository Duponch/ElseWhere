import {animalBodySize} from './animal-life.ts';
import {penRegion,type PenRegion} from './animal-pens.ts';
import {structuresOfKind} from './structure-navigation.ts';
import type {Structure,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/* Core 1.6.4871 AnimalPenBalanceCalculator and the Balanced mode of
 * AnimalPenUtility.GetPenAnimalShouldBeTakenTo (WorkGiver_RebalanceAnimalsInPens):
 * a pen is better when the body size it would hold per cell, raised by a fifth,
 * stays below that of the other pen. An animal on a rope counts in the pen it is
 * being led to. */
export const PEN_DENSITY_TOLERANCE=.2;
const usablePen=(world:World,marker:Structure):PenRegion|undefined=>{const r=penRegion(world,marker.id);return r?.closed&&r.accessible?r:undefined;};
/** AnimalPenUtility.GetCurrentPenOf(allowUnenclosedPens: false): an enclosed pen
 * that accepts the animal, the lowest marker cell when several share the ground. */
export function currentPen(world:World,a:WildAnimal):Structure|undefined {
  let best:Structure|undefined;const at=a.z*world.width+a.x;
  for(const marker of structuresOfKind(world,'pen-marker')){
    if(!marker.pen?.accepted.includes(a.species)||!usablePen(world,marker)?.cells.has(at))continue;
    if(!best||marker.z*world.width+marker.x<best.z*world.width+best.x)best=marker;
  }
  return best;
}
export interface PenBalance {better(a:Structure,b:Structure,leavingB:boolean,animal:WildAnimal):boolean}
export function penBalance(world:World,livestock:(a:WildAnimal)=>boolean):PenBalance {
  const led=new Map<number,number>();
  for(const p of world.pawns)if(p.animalHandling?.kind==='lead'&&!p.animalHandling.hitch643&&p.animalHandling.markerId!==undefined)
    for(const id of p.animalHandling.ropees??[])led.set(id,p.animalHandling.markerId);
  const totals=new Map<ReadonlySet<number>,number>();
  for(const a of world.wildlife?.animals??[]){
    if(!a.domestic||a.state==='dead'||!livestock(a))continue;
    const to=led.get(a.id),marker=to===undefined?currentPen(world,a):undefined,cells=(to===undefined?marker&&penRegion(world,marker.id):penRegion(world,to))?.cells;
    if(cells)totals.set(cells,(totals.get(cells)??0)+animalBodySize(a));
  }
  return {better(a,b,leavingB,animal){
    const first=penRegion(world,a.id)?.cells,second=penRegion(world,b.id)?.cells;
    if(!first||!second||first===second)return false;
    const size=animalBodySize(animal),x=((totals.get(first)??0)+size)/first.size,y=((totals.get(second)??0)+(leavingB?-size:size))/second.size;
    return x*(1+PEN_DENSITY_TOLERANCE)<y;
  }};
}
/** Two enclosed pens of distinct ground at least: otherwise nothing to balance. */
export function severalPens(world:World):boolean {
  let first:ReadonlySet<number>|undefined;
  for(const marker of structuresOfKind(world,'pen-marker')){
    const cells=usablePen(world,marker)?.cells;if(!cells)continue;
    if(first&&first!==cells)return true;
    first=cells;
  }
  return false;
}
/** The pen this penned animal should move to, undefined when it stays. */
export function balancedPen(world:World,a:WildAnimal,current:Structure,balance:PenBalance,allowed:(marker:Structure)=>boolean,refused?:ReadonlySet<number>):Structure|undefined {
  let best:Structure|undefined;
  for(const marker of structuresOfKind(world,'pen-marker')){
    if(refused?.has(marker.id)||!marker.pen?.accepted.includes(a.species)||!usablePen(world,marker)||!allowed(marker))continue;
    if(!balance.better(marker,current,true,a))continue;
    if(!best||balance.better(marker,best,false,a))best=marker;
  }
  return best;
}
