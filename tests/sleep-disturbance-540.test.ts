import {expect,test} from 'vitest';
import {disturbanceEvents,REST_DISTURBANCE_SCHEMA_540} from '../src/sim/disturbance.ts';
import {createPrisonerState} from '../src/sim/prisoner-state.ts';
import {advanceRoomRest} from '../src/sim/room-experience.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import type {World} from '../src/sim/types.ts';
import {medicalCamp} from './scenarios/health.ts';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema.ts';

function sleepers(count:number){
 const w=medicalCamp(count);
 for(const [index,p] of w.pawns.entries()){
  p.x=8+index;p.z=8;p.state='sleeping';p.rest=35;
  p.need={kind:'sleep',phase:'sleep',bedId:null,target:{x:p.x,z:p.z}};
 }
 return w;
}

test('a forced wake finalizes an observed rest with the new room conditions and no rest grant',()=>{
 const w=sleepers(1),p=w.pawns[0]!,cell=p.z*w.width+p.x;
 if(p.need?.kind!=='sleep')throw Error('Missing prepared sleep');
 p.need.roomRest={nextAt:w.tick,applied:false};
 w.thermal={regions:[{cells:[cell],temperature:20}]};
 advanceRoomRest(w,p);
 expect(p.need.roomRest.applied).toBe(true);
 expect(p.roomMemories?.map(m=>m.kind)).toContain('slept-on-ground');
 expect(p.roomMemories?.map(m=>m.kind)).not.toContain('slept-in-heat');
 delete w.thermal;
 const old=asOldSchema(serializeWorld(w),REST_DISTURBANCE_SCHEMA_540-1);
 expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));
 const legacy=JSON.parse(old) as World,rest=p.rest;
 for(const world of [w,legacy]){
  const listener=world.pawns[0]!;
  world.thermal={regions:[{cells:[cell],temperature:40}]};
  expect(disturbanceEvents(world).impact({x:listener.x+1,z:listener.z},world.tick*10)).toBe(true);
  expect(listener.rest).toBe(rest);expect(listener.need).toBeNull();
  delete world.thermal;
 }
 expect(p.roomMemories?.map(m=>m.kind)).toContain('slept-in-heat');
 expect(legacy.pawns[0]!.roomMemories?.map(m=>m.kind)).not.toContain('slept-in-heat');
 expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});

test('harm wakes free same-faction listeners and leaves the hosted prisoner asleep',()=>{
 const w=sleepers(3),[source,free,hosted]=w.pawns;
 for(const p of w.pawns)p.faction='outlaws';
 hosted!.prisoner=createPrisonerState(w,hosted!);
 expect(disturbanceEvents(w).damage(source!,w.tick*10,true)).toBe(true);
 expect(source!.need).toBeNull();expect(free!.need).toBeNull();
 expect(hosted!.state).toBe('sleeping');expect(hosted!.disturbance).toBeUndefined();
 // A projectile impact is the other Core clamor category.
 expect(disturbanceEvents(w).impact(source!,w.tick*10)).toBe(true);
 expect(hosted!.need).toBeNull();
});
