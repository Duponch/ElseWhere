import {expect,it} from 'vitest';
import {medicalCamp} from './scenarios/health.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {animationPose,captureActorPhaseDependencies297,equalActorPhaseDependencies297} from '../src/bridge/actor-phase-dependencies-297.ts';
import {televisionBedRest446} from '../src/sim/television-bed-state-446.ts';
import {isLying,disturbanceEvents} from '../src/sim/disturbance.ts';
import type {Structure} from '../src/sim/types.ts';

it('uses the existing awake lying pose and bed dependency for an active television bed, and releases it on impact',()=>{
 const w=medicalCamp(),p=w.pawns[0]!;delete p.health;const bed:Structure=fixtureBuilding(w,'bed',12,15),tv:Structure=fixtureBuilding(w,'tube-television',12,12);bed.material='wood';tv.material='steel';
 p.bedId=bed.id;Object.assign(p,{x:bed.x,z:bed.z,state:'recreating',path:[],moveCooldown:0});p.recreation.task={activity:'watch-television',buildingId:tv.id,televisionBedId446:bed.id,target:{x:bed.x,z:bed.z},phase:'active',elapsed:100};
 const before=structuredClone(w);expect(animationPose(p,0,false,false)).toBe(1);expect(isLying(p)).toBe(true);expect(televisionBedRest446(p)).toEqual({bedId:bed.id,target:{x:bed.x,z:bed.z}});
 const held=captureActorPhaseDependencies297(w);expect(w).toEqual(before);bed.orientation=2;expect(equalActorPhaseDependencies297(held,captureActorPhaseDependencies297(w))).toBe(false);bed.orientation=0;
 expect(disturbanceEvents(w).damage(p,w.tick*10,true)).toBe(true);expect(p.recreation.task).toBeNull();expect(p.bedId).toBe(bed.id);expect(p.state).toBe('idle');expect(isLying(p)).toBe(false);
});
