import {expect,test} from 'vitest';
import {advanceAssistPanic489,noteAssistLoss489} from '../src/sim/assist-panic-489.ts';
import type {AssistColonyGroup482} from '../src/sim/assist-colony-state-482.ts';
import {SCHEMA_VERSION,type Pawn,type World} from '../src/sim/types.ts';

/** These tests address ownership receipts and transition ordering without a
 * generated colony, navigation, clinical RNG or historical migration work. */
function fixture(count=4,everGained=10,violentLosses=0){
 const group:AssistColonyGroup482={id:100,factionId:2,members:Array.from({length:count},(_,i)=>i+1),origin:'rws',lordId:619,
  phase:'hunt',phaseAtCore:0,fallback:{x:4,z:4},panic489:{lordId:619,everGained,violentLosses,enabled:true,mental:[]}};
 const pawns=group.members.map(id=>({id,assist482:100,worldAffiliation259:{factionId:2},state:'idle',path:[],planCooldown:0}) as unknown as Pawn);
 const w={schemaVersion:SCHEMA_VERSION,tick:0,rng:123,events:[],pawns,assistColony482:{groups:[group]}} as unknown as World;
 return {w,group,pawns};
}
test('historical denominator survives prior peaceful removals and repeated clinical reconciliation',()=>{
 const {w,group,pawns}=fixture();
 for(const p of pawns.slice(0,3))noteAssistLoss489(w,p,'incapped',10);
 expect(group.panic489!.everGained).toBe(10);expect(group.panic489!.violentLosses).toBe(3);
 expect(group.phase).toBe('hunt');expect(group.members).toEqual([4]);
 noteAssistLoss489(w,pawns[0]!,'killed',20);
 expect(group.panic489!.violentLosses).toBe(3);expect(w.events).toHaveLength(0);
});
test('a later nonviolent PawnLost signal evaluates already accumulated losses before ordinary transitions',()=>{
 const {w,group,pawns}=fixture(2,8,6);
 expect(group.phase).toBe('hunt'); // A loaded ratio alone does not issue a signal.
 noteAssistLoss489(w,pawns[0]!,'exited',25001);
 expect(group.phase).toBe('panic');expect(group.phaseAtCore).toBe(25001);
 expect(group.panic489!.violentLosses).toBe(6);expect(group.panic489!.mental.map(row=>row.pawnId)).toEqual([2]);
 expect(w.events).toHaveLength(1);
});
test('capture is one violent loss and an unforced mental start does not wake another member',()=>{
 const {w,group,pawns}=fixture(2,8,6);pawns[1]!.state='sleeping';
 noteAssistLoss489(w,pawns[0]!,'prisoner',7);
 expect(group.phase).toBe('panic');expect(group.panic489!.violentLosses).toBe(7);
 expect(group.panic489!.mental).toEqual([]);expect(pawns[1]!.state).toBe('sleeping');
});
test('unknown historical counters remain absent after a prospective loss',()=>{
 const {w,group,pawns}=fixture(2);delete group.panic489;
 noteAssistLoss489(w,pawns[0]!,'killed',3);
 expect(group.members).toEqual([2]);expect(group.panic489).toBeUndefined();expect(group.phase).toBe('hunt');
});
test('a loss of the last member destroys the owner immediately without creating panic',()=>{
 const {w,pawns}=fixture(1,1);
 noteAssistLoss489(w,pawns[0]!,'killed',3);
 expect(w.assistColony482).toBeUndefined();expect(w.events).toEqual([]);
});
test('a speculative actor copy cannot deliver the original loss receipt',()=>{
 const {w,group,pawns}=fixture();noteAssistLoss489(w,structuredClone(pawns[0]!),'killed',3);
 expect(group.members).toHaveLength(4);expect(group.panic489!.violentLosses).toBe(0);
});
test('raw forced recovery retains the Lord panic duty and adds no mood rewards',()=>{
 const {w,group,pawns}=fixture(3,3);group.phase='panic';group.panic489!.mental=[{pawnId:3,age:30,forceRecoverAfterTicks:60}];
 advanceAssistPanic489(w,group);
 expect(group.panic489!.mental).toEqual([]);expect(group.phase).toBe('panic');expect(pawns[2]!.mental).toBeUndefined();
 expect(w.rng).toBe(123);expect(w.events).toEqual([]);
});
