import {expect,test} from 'vitest';
import {startingSocialPreview,validStartingPawnsPreview} from '../src/sim/starting-social-preview.ts';
import {startingOriginalRequestFromRoster256,validStartingOriginalRequest256} from '../src/sim/starting-original-request-256.ts';
import {startingNameEdit515} from '../src/sim/starting-name-edit-515.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {startingSocialRows} from '../src/ui/starting-social-rows.ts';

test('creation shows actual known candidates and leaders while keeping unknown relatives in the draft only',()=>{
 const roster=Array.from({length:8},(_,index)=>({serial:index+1,generation:0,birthCounter447:index*1000,birthId496:1007+index}));
 const party=startingOriginalRequestFromRoster256(7,roster);
 const people=[{id:1007,name:'Aline'},{id:1014,name:'Luc'},{id:12,name:'Mara'},{id:1015,name:'Lison'}].map(({id,name})=>
  ({pawn:startingPawn(id,name,0,0,0,50,123),factionId:1,tech:4,player:id>=1007&&id<=1014}));
 const links=[
  {kind:'spouse',aId:1007,bId:1014,recordedAt:0},
  {kind:'parent',aId:1007,bId:12,recordedAt:0},
  {kind:'parent',aId:1007,bId:1015,recordedAt:0},
 ] as const;
 const preview=startingSocialPreview(party,people,links,[12]);
 expect(validStartingPawnsPreview(preview)).toBe(true);
 expect(validStartingOriginalRequest256(preview)).toBe(false);
 expect(preview.relations).toEqual([
  {candidateId:1007,otherId:1014,name:'Luc',kinds:['spouse']},
  {candidateId:1007,otherId:12,name:'Mara',kinds:['parent']},
  {candidateId:1014,otherId:1007,name:'Aline',kinds:['spouse']},
  // Lot 617: the parent of one's spouse is a parent-in-law (Core ParentInLaw).
  {candidateId:1014,otherId:12,name:'Mara',kinds:['parent-in-law']},
 ]);
 const edited=roster.map(row=>row.birthId496===1014?{...row,nameParts515:startingNameEdit515('Luc','Nuage','Rivage')}:row).reverse();
 expect(startingSocialRows(preview.relations,edited,1007)).toEqual([
  {id:1014,name:'Luc « Nuage » Rivage',relation:'Conjoint'},
  {id:12,name:'Mara',relation:'Parent'},
 ]);
 expect(startingSocialRows(preview.relations,roster,1008)).toEqual([]);
 expect(preview.party).toBe(party);
});
