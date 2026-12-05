import {expect,test} from 'vitest';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {newDoorState} from '../src/sim/door-rules.ts';
import {advanceWorldCore297} from '../src/sim/engine.ts';
import {MOOD_POOL_MEMORIES_350} from '../src/sim/mood-pool-memories-350.ts';
import {startTravel} from '../src/sim/movement.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {captureFootstepSound545,footstepArrival545} from '../src/sim/sleep-clamor-545.ts';
import {SLEEP_CLAMOR_SCHEMA_545} from '../src/sim/sleep-clamor-state-545.ts';
import type {Structure} from '../src/sim/types.ts';
import {deconstructionCamp,fixtureBuilding} from './scenarios/deconstruction.ts';
import {setDeclaredSubsystemTick297} from './scenarios/initial-core-clock-v492.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

function fixture(){
 const w=deconstructionCamp(2),walker=w.pawns[0]!,listener=w.pawns[1]!;
 setDeclaredSubsystemTick297(w,40);
 walker.x=8;walker.z=9;listener.x=8;listener.z=7;
 listener.state='sleeping';listener.rest=35;
 listener.need={kind:'sleep',phase:'sleep',bedId:null,target:{x:listener.x,z:listener.z}};
 return {w,walker,listener};
}

test('only the committed entry makes the first clamor and stores a complete countdown',()=>{
 const {w,walker,listener}=fixture();
 const old=asOldSchema(serializeWorld(w),SLEEP_CLAMOR_SCHEMA_545-1);
 expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));
 walker.state='moving';
 expect(startTravel(w,walker,{x:9,z:9})).toBe(true);
 expect(walker.stepsUntilClamor545).toBeUndefined();
 expect(listener.lastSleepClamorCore545).toBeUndefined();
 const arrival=Math.ceil(walker.motion!.end*10);
 while(effectiveCore297(w)<arrival-1)advanceWorldCore297(w);
 expect(walker.stepsUntilClamor545).toBeUndefined();
 const rest=listener.rest;
 advanceWorldCore297(w);
 expect(walker.moveCooldown).toBe(0);
 expect(walker.stepsUntilClamor545).toBe(12);
 expect(listener.lastSleepClamorCore545).toBe(arrival);
 expect(listener.roomMemories?.filter(memory=>memory.kind==='sleep-disturbed')).toEqual([
  {kind:'sleep-disturbed',stage:0,expiresAt:w.tick+MOOD_POOL_MEMORIES_350['sleep-disturbed'].duration},
 ]);
 expect(listener.state).toBe('sleeping');
 expect(listener.rest).toBe(rest);
 const saved=serializeWorld(w);
 expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
 expect(()=>deserializeWorld(asOldSchema(saved,SLEEP_CLAMOR_SCHEMA_545-1))).toThrow(/Invalid or future sleep clamor clock/);
 const corrupt=structuredClone(w);corrupt.pawns[0]!.stepsUntilClamor545=13;
 expect(()=>serializeWorld(corrupt)).toThrow(/sleep clamor clock/);
 expect(new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(corrupt,0,0))).status).toBe('resync');
});

test('an occupied room hears a footstep through an open door, one in twelve entries with a full 300-Core refractory interval',()=>{
 const {w,walker,listener}=fixture();
 for(let x=0;x<w.width;x++){
  const building:Structure=fixtureBuilding(w,x===8?'door':'wall',x,8);
  building.material='wood';if(x===8)building.door=newDoorState(w.tick);
 }
 const door=w.structures.find(s=>s.kind==='door')!,sound=()=>captureFootstepSound545(w);
 expect(footstepArrival545(w,walker,401,sound)).toBe(false);
 expect(walker.stepsUntilClamor545).toBe(12);
 door.door!.open=true;
 for(let i=1;i<12;i++)expect(footstepArrival545(w,walker,401+i,sound)).toBe(false);
 expect(walker.stepsUntilClamor545).toBe(1);
 expect(footstepArrival545(w,walker,413,sound)).toBe(true);
 expect(listener.lastSleepClamorCore545).toBe(413);
 walker.stepsUntilClamor545=1;
 expect(footstepArrival545(w,walker,712,sound)).toBe(false);
 walker.stepsUntilClamor545=1;
 expect(footstepArrival545(w,walker,713,sound)).toBe(true);
 expect(listener.lastSleepClamorCore545).toBe(713);
 expect(listener.roomMemories?.filter(memory=>memory.kind==='sleep-disturbed')).toHaveLength(2);
});
