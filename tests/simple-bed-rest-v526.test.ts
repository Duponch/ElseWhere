import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {BED_REST_PER_TICK,CLINICAL_REST_RATE_SCHEMA_527,humanRestGain398} from '../src/sim/human-need-rates.ts';
import {installArtificialPart} from '../src/sim/artificial-parts.ts';
import {pawnBody} from '../src/sim/health-rules.ts';
import {SIMPLE_BED_QUALITY_REST_SCHEMA_526,updateRest} from '../src/sim/rest.ts';
import {continueSleeping300} from '../src/sim/sleeping.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {medicalCamp,controlledInjury} from './scenarios/health.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {coreNeedPulseAt,nextCoreNeedPulse} from './scenarios/needs-cadence.ts';
import {setDeclaredSubsystemTick297} from './scenarios/initial-core-clock-v492.ts';
import {asNumberOnly,asOldSchema,withoutSleepClamor545} from './scenarios/old-schema.ts';
import type {NeedContext} from '../src/sim/needs.ts';
import type {FurnitureQuality} from '../src/sim/furniture-stats.ts';
import type {World} from '../src/sim/types.ts';

const qualities=[
 ['awful',.86],['poor',.92],['normal',1],['good',1.08],['excellent',1.14],['masterwork',1.25],['legendary',1.6],
] as const;

function admittedSleeper(quality:FurnitureQuality,medical=false,lungsInjured=false){
 const world=medicalCamp(),pawn=world.pawns[0]!,bed=fixtureBuilding(world,'bed',10,10);
 Object.assign(bed,{material:'wood',quality,...medical?{medical:true}:{}});
 Object.assign(pawn,{x:5,z:10,rest:30,hunger:100});delete pawn.traits;
 pawn.schedule.fill('sleep');
 if(lungsInjured)controlledInjury(world,pawn,'left-lung',4000);
 if(medical){
  controlledInjury(world,pawn,'left-arm',5000,'bruise');
  pawn.priorities.patient=1;pawn.priorities.bedrest=1;
 }else expect(applyCommand(world,{type:'assign-bed',bedId:bed.id,pawnId:pawn.id}).ok).toBe(true);
 for(let ticks=0;ticks<240&&!(pawn.need?.kind==='sleep'&&pawn.need.phase==='sleep'&&pawn.moveCooldown===0);ticks++){
  const before=pawn.rest;stepWorld(world);
  if(pawn.state==='moving')expect(pawn.rest).toBeLessThanOrEqual(before);
 }
 expect(pawn.need).toMatchObject({kind:'sleep',bedId:bed.id,phase:'sleep',target:{x:bed.x,z:bed.z}});
 expect({x:pawn.x,z:pawn.z}).toEqual({x:bed.x,z:bed.z});
 expect(pawn.state).toBe(medical?'resting':'sleeping');
 expect(validateWorld(world)).toEqual([]);
 return {world,pawn,bed};
}

test.each([false,true])('composes the three independent clinical capacities at an occupied bed (medical=%s)',medical=>{
 const {world,pawn}=admittedSleeper('excellent',medical,true);
 expect(installArtificialPart(pawn.health!,'heart','bionic-heart')).toBe(true);
 expect(installArtificialPart(pawn.health!,'stomach','bionic-stomach')).toBe(true);
 pawn.traits=['quick-sleeper'];
 const before=pawn.rest,pulse=nextCoreNeedPulse(pawn.id,world.tick);
 // Aged before 545: the sleep clamor step fields did not exist yet.
 const current=withoutSleepClamor545(serializeWorld(world)),old=asOldSchema(current,CLINICAL_REST_RATE_SCHEMA_527-1);
 const migrated=deserializeWorld(old);
 expect(serializeWorld(migrated)).toBe(asNumberOnly(current,CLINICAL_REST_RATE_SCHEMA_527-1));
 while(world.tick<pulse){
  stepWorld(world);stepWorld(migrated);
  if(world.tick<pulse)expect(pawn.rest).toBe(before);
 }
 const {bloodPumping,digestion,breathing}=pawnBody(pawn).capacities;
 expect(bloodPumping).toBe(1.25);
 expect(digestion).toBe(1.12);
 expect(breathing).toBeLessThan(1);
 const factor=1.5*1.075*1.036*(1-.3*(1-breathing));
 expect(pawn.rest-before).toBeCloseTo(BED_REST_PER_TICK*1.14*factor*15,12);
 // The migrated copy starts its clamor step fields at its first walk.
 expect(withoutSleepClamor545(serializeWorld(migrated))).toBe(withoutSleepClamor545(serializeWorld(world)));
});

test.each(qualities)('a %s simple bed applies its Core quality only at the real need pulse',(quality,factor)=>{
 const {world,pawn}=admittedSleeper(quality),before=pawn.rest,pulse=nextCoreNeedPulse(pawn.id,world.tick);
 while(world.tick<pulse){
  stepWorld(world);
  if(!coreNeedPulseAt(pawn.id,world.tick))expect(pawn.rest).toBe(before);
 }
 expect(pawn.rest-before).toBeCloseTo(BED_REST_PER_TICK*factor*humanRestGain398(pawn)*15,12);
 expect(validateWorld(world)).toEqual([]);
 const saved=serializeWorld(world);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
});

test('a medical sleeper gains the quality of the actual simple bed during convalescence',()=>{
 const {world,pawn}=admittedSleeper('excellent',true),before=pawn.rest,pulse=nextCoreNeedPulse(pawn.id,world.tick);
 while(world.tick<pulse){
  stepWorld(world);
  expect(pawn.medicalSleep).toBe(true);
  if(world.tick<pulse)expect(pawn.rest).toBe(before);
 }
 expect(pawn.rest-before).toBeCloseTo(BED_REST_PER_TICK*1.14*humanRestGain398(pawn)*15,12);
 expect(pawn.need).toMatchObject({kind:'sleep',phase:'sleep',medical:'bedrest'});
 expect(validateWorld(world)).toEqual([]);
 const saved=serializeWorld(world),reloaded=deserializeWorld(saved);expect(serializeWorld(reloaded)).toBe(saved);
 stepWorld(world,15);stepWorld(reloaded,15);expect(serializeWorld(reloaded)).toBe(serializeWorld(world));
});

test('the historical sleep and medical branches retain their old factor before number-only migration',()=>{
 const previous=SIMPLE_BED_QUALITY_REST_SCHEMA_526-1;
 for(const medical of [false,true]){
  const {world}=admittedSleeper('legendary',medical),saved=withoutSleepClamor545(serializeWorld(world)),historical=asOldSchema(saved,previous);
  expect(serializeWorld(deserializeWorld(historical))).toBe(asNumberOnly(saved,previous));
  const old=JSON.parse(historical) as World,pawn=old.pawns[0]!,before=pawn.rest;
  setDeclaredSubsystemTick297(old,nextCoreNeedPulse(pawn.id,old.tick));
  if(medical)updateRest(old,pawn,15);
  else {
   const context:NeedContext={search(){throw Error('The admitted sleeper has no new search.');},move(){throw Error('The admitted sleeper is already at its bed.');},release(){throw Error('The admitted sleeper has no release.');},event(){}};
   expect(continueSleeping300(old,pawn,context)).toBe(true);
  }
  expect(pawn.rest-before).toBeCloseTo(BED_REST_PER_TICK*humanRestGain398(pawn)*15,12);
 }
});
