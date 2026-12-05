import {expect,test} from 'vitest';
import {constructStartingPawnFinder519,captureStartingPawnFinder519,captureStartingLandingFinder519,passStartingWorldPawn519,removeStartingFinderPawn519,retainStartingTemporaryPawn519,reorderStartingTemporaryPawns519,cloneStartingPawnFinder519} from '../src/sim/starting-pawn-finder-519.ts';
import {generateOriginRelations496,type OriginPerson496,type OriginRelations496} from '../src/sim/starting-origin-relations-496.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';

function person(id:number,player=false,dead=false):OriginPerson496 {
 const pawn=startingPawn(id,'Personne '+id,0,0,0,50,1);if(dead)pawn.state='dead';
 return {pawn,factionId:player?1:2,player,tech:4};
}
const ids=(finder:ReturnType<typeof constructStartingPawnFinder519>)=>captureStartingPawnFinder519(finder).map(row=>row.pawn.id);

test('Finder uses actual world and chooser ownership, with world dead after living chooser slots',()=>{
 const liveWorld=person(10,true),deadWorld=person(11,false,true),first=person(20),last=person(21,true),deadTemporary=person(22,true,true);
 const finder=constructStartingPawnFinder519([liveWorld,deadWorld]);
 retainStartingTemporaryPawn519(finder,1,first);retainStartingTemporaryPawn519(finder,2,last);retainStartingTemporaryPawn519(finder,3,deadTemporary);
 expect(ids(finder)).toEqual([10,20,21,11,22]);
 removeStartingFinderPawn519(finder,20);
 expect(ids(finder)).toEqual([10,21,11,22]);
 const replacement=person(30,true);retainStartingTemporaryPawn519(finder,1,replacement);
 expect(ids(finder)).toEqual([10,30,21,11,22]);
 reorderStartingTemporaryPawns519(finder,[2,3,1]);
 expect(ids(finder)).toEqual([10,21,30,11,22]);
});

test('retired relatives release their native world slots in LIFO order without moving chooser slots',()=>{
 const finder=constructStartingPawnFinder519([person(10),person(11),person(12)]);
 retainStartingTemporaryPawn519(finder,1,person(20,true));
 const before=cloneStartingPawnFinder519(finder);
 removeStartingFinderPawn519(finder,10);removeStartingFinderPawn519(finder,12);
 passStartingWorldPawn519(finder,person(30));passStartingWorldPawn519(finder,person(31));
 expect(ids(finder)).toEqual([31,11,30,20]);expect(ids(before)).toEqual([10,11,12,20]);
});

test('reserves are passed to world holes in chooser order before the book is born',()=>{
 const finder=constructStartingPawnFinder519([person(10),person(11),person(12),person(13,false,true)]);
 retainStartingTemporaryPawn519(finder,1,person(20,true));retainStartingTemporaryPawn519(finder,2,person(21,true));retainStartingTemporaryPawn519(finder,3,person(22,true));
 removeStartingFinderPawn519(finder,10);removeStartingFinderPawn519(finder,12);
 reorderStartingTemporaryPawns519(finder,[2,3,1]);
 expect(captureStartingLandingFinder519(finder,1).map(row=>row.pawn.id)).toEqual([20,11,22,21,13]);
 expect(ids(finder)).toEqual([11,21,22,20,13]);
});

test('schema 519 relation sampling reads fixed chooser slots; historical sampling remains unchanged',()=>{
 const first=person(20,true),second=person(21,true),replacement=person(30,true);
 second.factionId=21;replacement.factionId=30;
 const finder=constructStartingPawnFinder519([]);retainStartingTemporaryPawn519(finder,1,first);retainStartingTemporaryPawn519(finder,2,second);
 removeStartingFinderPawn519(finder,first.pawn.id);retainStartingTemporaryPawn519(finder,1,replacement);
 // Physical birth insertion differs from the fixed chooser slot order.
 const state:OriginRelations496={people:[second,replacement],links:[],finder519:finder};
 const run=(version:number)=>{
  const sampled:(number|null)[]=[];
  // The actual sample loop consults the first entry forty times. Observe
  // the hostility rule's input before choosing the no-relation outcome.
  const generated=person(40,true),people=state.people;
  generateOriginRelations496(state,generated,{factionId:1,player:true,tech:4,colonistFactor:20,allowGay:true,generateNonFamily:false,hostile:factionId=>{sampled.push(factionId);return false;},version},{integer:()=>0,value:()=>0,float:()=>0},{generateParent(){throw Error('No relation should be made');},birthName:()=>undefined});
  state.people=people;
  return sampled[0];
 };
 expect(run(518)).toBe(21);expect(run(519)).toBe(30);
});
