import {expect,test} from 'vitest';
import {createWorld} from '../src/sim/engine.ts';
import {groupHashOffset256} from '../src/sim/group-core-cadence-256.ts';
import {mapActorIntervalDue467,mapNeedLocalTicks467} from '../src/sim/map-need-cadence-467.ts';
import {processNeedsDecision300,updateNeeds,type NeedContext} from '../src/sim/needs.ts';
import {releaseWork} from '../src/sim/work-release.ts';
import {advanceWildlife} from '../src/sim/wildlife.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {SCHEMA_VERSION,type Job} from '../src/sim/types.ts';
import {animalHaulingCamp459} from './scenarios/animal-hauling-v459.ts';
import {setDeclaredSubsystemTick297} from './scenarios/initial-core-clock-v492.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';

const dueTick=(id:number,interval:number,start=1):number=>{
  for(let tick=start;tick<start+interval;tick++)if(mapActorIntervalDue467(id,tick,interval))return tick;
  throw Error('Missing actor interval');
};

test('one local owner captures the exact signed Core hash crossing',()=>{
  for(const id of [1,17,4561,82_256,2_147_483_645]){
    const hash=groupHashOffset256(id),wrap=Math.round((0x7fffffff-hash)/10);
    for(const interval of [150,211])for(const start of [1,103_100,wrap-3]){
      for(let tick=start;tick<start+40;tick++){
        const phases=Array.from({length:10},(_,i)=>(tick-1)*10+i+1);
        expect(mapActorIntervalDue467(id,tick,interval)).toBe(phases.some(core=>((core+hash)|0)%interval===0));
      }
    }
  }
});

test('food, rest and joy each change once at the real pawn interval',()=>{
  const w=createWorld(63,32,32),p=w.pawns[0]!;
  p.hunger=80;p.rest=80;p.recreation.level=70;p.recreation.tolerance.solitary=20;
  const next=dueTick(p.id,150,2);
  setDeclaredSubsystemTick297(w,next-1);updateNeeds(w,p);
  expect([p.hunger,p.rest,p.recreation.level,p.recreation.tolerance.solitary]).toEqual([80,80,70,20]);
  setDeclaredSubsystemTick297(w,next);updateNeeds(w,p);
  expect(p.hunger).toBeCloseTo(79.6,10);expect(p.rest).toBeCloseTo(79.7625,10);
  expect(p.recreation.level).toBeCloseTo(69.85,10);expect(p.recreation.tolerance.solitary).toBeLessThan(20);
  const after=[p.hunger,p.rest,p.recreation.level,p.recreation.tolerance.solitary];
  setDeclaredSubsystemTick297(w,next+1);updateNeeds(w,p);
  expect([p.hunger,p.rest,p.recreation.level,p.recreation.tolerance.solitary]).toEqual(after);
});

test('ongoing work owns its reservation and ending the driver reopens the food offer',()=>{
  const w=createWorld(81,32,32),p=w.pawns[0]!;
  const job:Job={id:w.nextId++,kind:'sow',orientation:0,footprint:'standard',x:p.x+1,z:p.z,status:'pending',reservedBy:p.id,progress:1,escrow:{wood:0,food:0}};
  w.jobs.push(job);
  w.piles.push({id:w.nextId++,item:'survival-meal',kind:'food',quantity:1,owner:{type:'ground',x:p.x+2,z:p.z}});
  p.jobId=job.id;p.hunger=20;p.rest=65;p.needCooldown=0;p.state='working';
  let searches=0;
  const context:NeedContext={search:()=>{searches++;return null;},release:()=>releaseWork(w,p),move:()=>{},event:()=>{}};
  expect(processNeedsDecision300(w,p,context)).toBe('unavailable');
  expect(p.jobId).toBe(job.id);expect(job.reservedBy).toBe(p.id);expect(searches).toBe(0);
  expect(releaseWork(w,p)).toBe(true);
  expect(p.needCooldown).toBe(0);expect(job.reservedBy).toBeNull();
  expect(processNeedsDecision300(w,p,context)).toBe('handled');expect(searches).toBe(1);
});

test('the active LayDown toil retains its own 211-Core override',()=>{
  const w=createWorld(88,32,32),p=w.pawns[0]!;
  w.piles.push({id:w.nextId++,item:'survival-meal',kind:'food',quantity:1,owner:{type:'ground',x:p.x+2,z:p.z}});
  p.hunger=10;p.rest=15;p.needCooldown=0;p.state='sleeping';
  p.need={kind:'sleep',phase:'sleep',bedId:null,target:{x:p.x,z:p.z}};
  let searches=0;
  const context:NeedContext={search:()=>{searches++;return null;},release:()=>releaseWork(w,p),move:()=>{},event:()=>{}};
  const next=dueTick(p.id,211,2);
  setDeclaredSubsystemTick297(w,next-1);processNeedsDecision300(w,p,context);expect(searches).toBe(0);
  expect(p.need?.kind).toBe('sleep');
  setDeclaredSubsystemTick297(w,next);processNeedsDecision300(w,p,context);expect(searches).toBe(1);
});

test('animal meters use the same staggered interval during an uninterrupted pass',()=>{
  const {world:w,animal:a}=animalHaulingCamp459();
  const due=dueTick(a.id,150,w.tick+2),initial=[a.food,a.rest];
  setDeclaredSubsystemTick297(w,due-1);advanceWildlife(w);
  expect([a.food,a.rest]).toEqual(initial);
  setDeclaredSubsystemTick297(w,due);advanceWildlife(w);
  expect(a.food).toBeLessThan(initial[0]!);expect(a.rest).toBeLessThan(initial[1]!);
  expect(mapNeedLocalTicks467(w.schemaVersion,a.id,due)).toBe(15);
});

test('466 validates before migration and keeps every meter and clock',()=>{
  const w=createWorld(206,32,32),old=asOldSchema(serializeWorld(w),466);
  expect(serializeWorld(deserializeWorld(old))).toBe(asNumberOnly(old,466));
  const invalid=JSON.parse(old);invalid.pawns[0].rest=-10;
  expect(()=>deserializeWorld(JSON.stringify(invalid))).toThrow(/Invalid version466 save/);
  expect(deserializeWorld(old).schemaVersion).toBe(SCHEMA_VERSION);
});
