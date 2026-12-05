import type {AnimalFood} from './wildlife-food.ts';
import type {Cell,World} from './types.ts';

const offsets=[[0,0],[-1,0],[1,0],[0,-1],[0,1]] as const;
const contact=(a:Cell,b:Cell)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z)<=1;
/** Private scratch of the synchronous wildlife pass. Its goals never become
 * path cells or part of the confirmed animal. */
export interface AnimalFoodContactScratch379 {readonly points:Cell[];readonly goals:Cell[]}
/** Compile one real food decision. Goal occurrence order and duplicates stay
 * literal: they break equal path-cost ties later. Preferred food uses the
 * source Manhattan score, shared by its five contact cells. Construct each
 * contact once. The preference map stores scores by cell index, and the
 * optional scratch holds only the coordinates used by the current search. */
export function foodRouting379(world:Pick<World,'width'|'height'>,animal:Cell,food:AnimalFood[],scratch?:AnimalFoodContactScratch379) {
 const goals=scratch?.goals??[],points=scratch?.points,preferred=food.some(source=>source.preference),ranks=preferred?new Map<number,number>():undefined;
 let ordinal=0;
 const score=(source:AnimalFood)=>Math.abs(animal.x-source.x)+Math.abs(animal.z-source.z)-(source.preference??0);
 for(const source of food){
  const priority=preferred?score(source):0;
  for(let i=0;i<offsets.length;i++){
   const offset=offsets[i]!,dx=offset[0],dz=offset[1];
   const x=dx===-1?source.x-1:dx===1?source.x+1:source.x,z=dz===-1?source.z-1:dz===1?source.z+1:source.z;
   const held=points?.[ordinal];
   const cell=held??{x,z};
   if(held){held.x=x;held.z=z;}else points?.push(cell);
   goals[ordinal++]=cell;
   if(!ranks||cell.x<0||cell.z<0||cell.x>=world.width||cell.z>=world.height)continue;
   const index=cell.z*world.width+cell.x,previous=ranks.get(index);
   if(previous===undefined||priority<previous)ranks.set(index,priority);
  }
 }
 goals.length=ordinal;
 return {goals,rank:ranks?(cell:Cell)=>ranks.get(cell.z*world.width+cell.x)!:undefined,
  target:(end:Cell)=>{
   if(!preferred)return food.find(source=>contact(end,source))!;
   // The previous filter/stable-sort/min left the earliest source on a tie.
   // A literal minimum uses the same score and keeps that exact occurrence,
   // without allocating or sorting the contacting subset.
   let best:AnimalFood|undefined,bestScore=Infinity;
   for(const source of food)if(contact(end,source)){
    const priority=score(source);if(!best||priority<bestScore){best=source;bestScore=priority;}
   }
   return best!;
  }};
}
