import {expect,test} from 'vitest';
import {drawAssistRation490,makeAssistRation490} from '../src/sim/assist-rations-490.ts';
import {openPreparedAssist490,preparedAssistPod490} from '../src/sim/assist-prepared-490.ts';
import {civilianAdmissionFits,civilianAwayCounts} from '../src/sim/civilian-away.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import type {AssistColonyGroup482} from '../src/sim/assist-colony-state-482.ts';
import {SCHEMA_VERSION,type World} from '../src/sim/types.ts';
function stream(values:number[]){let calls=0;return {draw:()=>{const value=values[calls++];if(value===undefined)throw Error('Unexpected ration draw');return value;},get calls(){return calls;}};}
test('penitent has no food budget and consumes no ration draw',()=>{
 const s=stream([]);expect(drawAssistRation490('tribal-penitent',s.draw)).toBeUndefined();expect(s.calls).toBe(0);
});
test('tribal fixed food uses one RoundRandom draw even for its integral 51 units',()=>{
 const s=stream([.999]);expect(drawAssistRation490('tribal-archer',s.draw)).toEqual({item:'pemmican',quantity:51});expect(s.calls).toBe(1);
});
test('meal choice has the Core half/three-quarter boundaries and independent stochastic quantity',()=>{
 for(const [choice,item] of [[.499,'simple-meal'],[.5,'fine-meal'],[.75,'survival-meal']] as const){
  const low=stream([choice,0]),high=stream([choice,.999]);
  expect(drawAssistRation490('town-guard',low.draw)).toEqual({item,quantity:3});
  expect(drawAssistRation490('town-guard',high.draw)).toEqual({item,quantity:2});expect(low.calls).toBe(2);expect(high.calls).toBe(2);
 }
});
test('food is a real personal inventory stack made at the departure clock',()=>{
 const s=stream([0,0]);expect(makeAssistRation490('mercenary-gunner',8,9,123,s.draw)).toEqual({id:9,kind:'food',item:'simple-meal',quantity:3,owner:{type:'inventory',pawnId:8},rot:{progress:0,atTick:123}});
});
test('a prepared capsule retains and discharges the same original, goods and already reserved population slot',()=>{
 const p=startingPawn(8,'Original',2,2,0,55,7,10,SCHEMA_VERSION),ration=makeAssistRation490('town-guard',8,9,10,()=>0)!;
 const pod={pawnId:8,cell:{x:2,z:2},landAtCore:220,openAtCore:361,roofHit:true};
 const a={mode:'edge-drop' as const,atCore:100,centers:[pod.cell],factionId:2,pods:[pod]};
 const group:AssistColonyGroup482={id:7,factionId:2,members:[8],origin:'radio',startedAtCore:100,phase:'hunt',phaseAtCore:100,fallback:pod.cell,
  arrival:a,prepared490:[{heldAtCore:100,pawn:p,items:[ration]}]};
 const occupants=Array.from({length:8},(_,i)=>startingPawn(20+i,'Other',i%3,Math.floor(i/3),0,55,7,40,SCHEMA_VERSION));
 const w={schemaVersion:SCHEMA_VERSION,tick:40,phaseCore297:0,nextId:30,width:3,height:3,pawns:occupants,piles:[],assistColony482:{groups:[group]}} as unknown as World;
 const biological=p.age!.biologicalTicks,chronological=p.age!.chronologicalTicks;
 expect(preparedAssistPod490(w,a,pod)!.pawn).toBe(p);expect(civilianAwayCounts(w)).toEqual({people:1,piles:1});
 expect(civilianAdmissionFits(w,1,0)).toBe(false);expect(civilianAdmissionFits(w,0,1)).toBe(true);
 const made=openPreparedAssist490(w,group,pod,{x:0,z:0})!;
 expect(made.pawn).toBe(p);expect(made.piles[0]).toBe(ration);expect(made.nextId).toBe(30);expect(group.prepared490).toHaveLength(1);
 expect(made.commit()).toBe(true);expect(made.commit()).toBe(false);expect(group.prepared490).toBeUndefined();
 expect(p.age!.biologicalTicks).toBe(biological);expect(p.age!.chronologicalTicks).toBe(chronological+30);expect(ration.rot!.atTick).toBe(40);
 expect(p.assist482).toBe(7);expect(p.x).toBe(0);expect(p.z).toBe(0);expect(openPreparedAssist490(w,group,pod,{x:0,z:0})).toBeNull();
});
