import type {OriginPerson496} from './starting-origin-relations-496.ts';

export const STARTING_PAWN_FINDER_SCHEMA_519=519;
interface WorldSlots519 {slots:(OriginPerson496|null)[];free:number[]}
/** Private ownership during pregame only. At tick zero no mothball pass has
 * run. World membership and chooser slots are independent of faction. */
export interface StartingPawnFinder519 {
 alive:WorldSlots519;dead:WorldSlots519;
 slots:number[];temporary:Map<number,OriginPerson496>;
}
const dead=(person:OriginPerson496)=>person.pawn.state==='dead'||!!person.pawn.health?.death;
export function constructStartingPawnFinder519(world:readonly OriginPerson496[]):StartingPawnFinder519 {
 const finder:StartingPawnFinder519={alive:{slots:[],free:[]},dead:{slots:[],free:[]},slots:[],temporary:new Map()};
 for(const person of world)passStartingWorldPawn519(finder,person);
 return finder;
}
export function cloneStartingPawnFinder519(finder:StartingPawnFinder519):StartingPawnFinder519 {
 return {alive:{slots:[...finder.alive.slots],free:[...finder.alive.free]},dead:{slots:[...finder.dead.slots],free:[...finder.dead.free]},slots:[...finder.slots],temporary:new Map(finder.temporary)};
}
/** Core WorldPawns uses Mono HashSet slots: removals leave holes and later
 * members reuse their free-list in LIFO order. No sorting by Thing ID. */
export function passStartingWorldPawn519(finder:StartingPawnFinder519,person:OriginPerson496):void {
 const id=person.pawn.id;
 if([finder.alive,finder.dead].some(set=>set.slots.some(row=>row?.pawn.id===id)))return;
 const set=dead(person)?finder.dead:finder.alive;
 if(set.free.length)set.slots[set.free.pop()!]=person;else set.slots.push(person);
}
export function removeStartingFinderPawn519(finder:StartingPawnFinder519,id:number):void {
 for(const set of [finder.alive,finder.dead]){
  const index=set.slots.findIndex(row=>row?.pawn.id===id);if(index<0)continue;
  if(set.slots.length-set.free.length===1){set.slots=[];set.free=[];}
  else {set.slots[index]=null;set.free.push(index);}
 }
 for(const [serial,person] of finder.temporary)if(person.pawn.id===id)finder.temporary.delete(serial);
}
export function retainStartingTemporaryPawn519(finder:StartingPawnFinder519,serial:number,person:OriginPerson496):void {
 if(!finder.slots.includes(serial))finder.slots.push(serial);
 finder.temporary.set(serial,person);
}
/** UI reordering and replacement both keep the actual chooser slot order.
 * An empty slot while PawnGenerator runs contributes nobody to Temporary. */
export function reorderStartingTemporaryPawns519(finder:StartingPawnFinder519,serials:readonly number[]):void {
 finder.slots=[...serials];
}
/** PawnsFinder.AllMapsWorldAndTemporary_AliveOrDead, with no map before birth.
 * This snapshots the sample pool before a relation can create more relatives. */
export function captureStartingPawnFinder519(finder:StartingPawnFinder519):OriginPerson496[] {
 const world=(set:WorldSlots519)=>set.slots.filter((row):row is OriginPerson496=>row!==null&&!row.generating);
 const temporary=finder.slots.flatMap(serial=>{const row=finder.temporary.get(serial);return row&&!row.generating?[row]:[];});
 return [...world(finder.alive),...temporary.filter(row=>!dead(row)),...world(finder.dead),...temporary.filter(dead)];
}

/** GameInitData promotes the unselected slots in chooser order. Core can
 * reuse world holes during these transfers before drawing a starting book. */
export function captureStartingLandingFinder519(finder:StartingPawnFinder519,selectedCount:number):OriginPerson496[] {
 const landing=cloneStartingPawnFinder519(finder);
 for(const serial of landing.slots.slice(selectedCount)){
  const person=landing.temporary.get(serial);
  if(person)passStartingWorldPawn519(landing,person);
  landing.temporary.delete(serial);
 }
 return captureStartingPawnFinder519(landing);
}
