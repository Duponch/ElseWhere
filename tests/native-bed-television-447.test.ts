import {expect,it} from 'vitest';
import {bedSlotClaimed} from '../src/sim/bed-slots.ts';
import {effectiveCore297} from '../src/sim/core-phase-297.ts';
import {createDeteriorationState} from '../src/sim/deterioration-content.ts';
import type {NeedContext} from '../src/sim/needs.ts';
import {blockedCells,reachableCells} from '../src/sim/pathfinding.ts';
import {processPatientRest} from '../src/sim/patient-rest.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import {reconcilePower} from '../src/sim/power.ts';
import {processRecreation} from '../src/sim/recreation.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {continueSleeping300} from '../src/sim/sleeping.ts';
import {layDownReviewDue541} from '../src/sim/lay-down-541.ts';
import {thingHashOffset301} from '../src/sim/thing-interval-301.ts';
import type {Pawn,Structure,World} from '../src/sim/types.ts';
import {releaseWork} from '../src/sim/work-release.ts';
import {initializeDeclaredFixtureTick297,setDeclaredSubsystemTick297} from './scenarios/initial-core-clock-v492';
import {coreNeedPulseAt} from './scenarios/needs-cadence.ts';
import {controlledInjury,medicalCamp} from './scenarios/health.ts';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema.ts';
import {fixturePower} from './scenarios/power.ts';

function fixture(dueReview=true,coincideWithNeeds=false){
  const world=medicalCamp(2,32,0),pawn=world.pawns[0]!;
  const due=(tick:number)=>{
    const offset=((tick*10|0)+thingHashOffset301(pawn.id))|0;
    return (offset%211+211)%211<10;
  };
  let tick=3000;
  while(due(tick)!==dueReview||coincideWithNeeds&&!coreNeedPulseAt(pawn.id,tick))tick++;
  initializeDeclaredFixtureTick297(world,coincideWithNeeds?tick-1:tick);
  world.deterioration=createDeteriorationState(world.seed,world.tick);
  expect(effectiveCore297(world)).toBe(world.tick*10);
  world.structures=[];
  const bed:Structure={id:world.nextId++,kind:'hospital-bed',x:12,z:15,orientation:2,footprint:'standard',material:'steel',medical:true,quality:'normal'};
  const television:Structure={id:world.nextId++,kind:'tube-television',x:12,z:12,orientation:0,footprint:'standard',material:'steel',power:newPowerState('tube-television')};
  world.structures.push(bed,television);
  const generator=fixturePower(world,'wood-generator',8,12);
  reconcilePower(world);generator.power!.on=true;television.power!.on=true;
  Object.assign(pawn,{x:bed.x,z:bed.z,rest:90,hunger:90,state:'resting',path:[],moveCooldown:0,
    need:{kind:'sleep',bedId:bed.id,target:{x:bed.x,z:bed.z},phase:'sleep',medical:'patient'}});
  pawn.priorities.patient=1;pawn.recreation.level=10;pawn.recreation.bored.solitary=true;
  pawn.recreation.tolerance.solitary=60;pawn.schedule.fill('recreation');
  return {world,pawn,television,bed};
}

function driver(world:World,pawn:Pawn,events:string[]=[]):NeedContext {
  return {
    search:goals=>reachableCells(world,pawn,blockedCells(world),new Set(),goals),
    move(){throw Error('La personne déjà allongée a commencé un déplacement');},
    release:()=>releaseWork(world,pawn),
    event:message=>events.push(message),
  };
}

it('gives an awake patient the real WatchTelevision job at the Core review with exact reload',()=>{
  const {world,pawn,television,bed}=fixture(),events:string[]=[];
  const context=driver(world,pawn,events),level=pawn.recreation.level,search=context.search;
  context.search=goals=>{
    expect([...(goals??[])]).toEqual([television.z*world.width+television.x]);
    return search(goals);
  };
  controlledInjury(world,pawn,'left-arm',4000);
  expect(processPatientRest(world,pawn,context)).toBe(true);
  context.search=search;
  expect(pawn.recreation.task).toMatchObject({activity:'watch-television',buildingId:television.id,televisionBedId446:bed.id,phase:'active',elapsed:0});
  expect(pawn.need).toBeNull();expect(pawn.recreation.level).toBe(level);
  expect(bedSlotClaimed(world,bed,0,world.pawns[1]!.id)).toBe(true);
  expect(events).toHaveLength(1);
  expect(validateWorld(world)).toEqual([]);
  const raw=serializeWorld(world),copy=deserializeWorld(raw),copyPawn=copy.pawns[0]!;
  expect(serializeWorld(copy)).toBe(raw);
  expect(processRecreation(world,pawn,context)).toBe(true);
  expect(processRecreation(copy,copyPawn,driver(copy,copyPawn))).toBe(true);
  expect(pawn.recreation.level).toBeGreaterThan(level);expect(pawn.recreation.task?.elapsed).toBe(1);
  expect(serializeWorld(copy)).toBe(serializeWorld(world));
  television.power!.on=false;
  expect(processRecreation(world,pawn,context)).toBe(true);
  expect(pawn.recreation.task).toBeNull();expect(pawn.need).toMatchObject({kind:'sleep',phase:'sleep',bedId:bed.id,medical:'patient'});
});

it.each(['off-interval','asleep','work','enough-joy','no-power'] as const)('leaves the bed job intact when %s prevents television',reason=>{
  const {world,pawn,television}=fixture(reason!=='off-interval');controlledInjury(world,pawn,'left-arm',4000);
  if(reason==='asleep')pawn.medicalSleep=true;
  if(reason==='work')pawn.schedule.fill('work');
  if(reason==='enough-joy')pawn.recreation.level=50.01;
  if(reason==='no-power')television.power!.on=false;
  const level=pawn.recreation.level;
  expect(processPatientRest(world,pawn,driver(world,pawn))).toBe(true);
  expect(pawn.need).toMatchObject({kind:'sleep',phase:'sleep'});
  expect(pawn.recreation.task).toBeNull();expect(pawn.recreation.level).toBe(level);
});

it('gives a fully rested colonist seated in their own bed the same native job',()=>{
  const {world,pawn,bed,television}=fixture(true,true);
  delete bed.medical;pawn.bedId=bed.id;
  pawn.need={kind:'sleep',bedId:bed.id,target:{x:bed.x,z:bed.z},phase:'sleep'};
  pawn.state='sleeping';pawn.rest=99.99;
  expect(continueSleeping300(world,pawn,driver(world,pawn))).toBe(true);
  expect(pawn.rest).toBe(99.99);expect(pawn.recreation.task).toBeNull();
  setDeclaredSubsystemTick297(world,world.tick+1);
  expect(continueSleeping300(world,pawn,driver(world,pawn))).toBe(true);
  // Schema 541 (Toils_LayDown): rested, the colonist stays awake in bed until
  // the job's 211-tick review, which then gives the bed's television job.
  expect(pawn.rest).toBe(100);expect(pawn.state).toBe('resting');expect(pawn.need).toMatchObject({kind:'sleep',phase:'sleep'});expect(pawn.recreation.task).toBeNull();
  for(let n=0;n<300&&!layDownReviewDue541(world,pawn);n++){setDeclaredSubsystemTick297(world,world.tick+1);expect(continueSleeping300(world,pawn,driver(world,pawn))).toBe(true);expect(pawn.recreation.task).toBeNull();}
  expect(layDownReviewDue541(world,pawn)).toBe(true);
  expect(continueSleeping300(world,pawn,driver(world,pawn))).toBe(true);
  expect(pawn.need).toBeNull();
  expect(pawn.recreation.task).toMatchObject({activity:'watch-television',buildingId:television.id,televisionBedId446:bed.id,phase:'active'});
  expect(validateWorld(world)).toEqual([]);
});

it('migrates a strictly valid previous save by the number alone',()=>{
  const raw=serializeWorld(medicalCamp());
  expect(serializeWorld(deserializeWorld(asOldSchema(raw,446)))).toBe(asNumberOnly(raw,446));
});
