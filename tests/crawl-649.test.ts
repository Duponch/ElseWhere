/** Schema 649: a downed but conscious person crawls (Core 1.6
 * Pawn_HealthTracker.CanCrawl, ThinkNode_CrawlInterrupt, JobGiver_FleeDanger,
 * JobGiver_PatientGoToBed, StatDef CrawlSpeed). */
import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {CRAWL_CORE_649,canCrawl649,crawlSpeedFactor649} from '../src/sim/crawl-649.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {pawnBody} from '../src/sim/health-rules.ts';
import {startFire} from '../src/sim/fire.ts';
import {fixtureBuilding} from './scenarios/deconstruction.ts';
import {medicalCamp,controlledInjury} from './scenarios/health.ts';
import {asOldSchema,withHistoricalVersion} from './scenarios/old-schema.ts';
import {SCHEMA_VERSION,type Pawn,type World} from '../src/sim/types.ts';

function downed(w:World,p:Pawn):void {
  controlledInjury(w,p,'left-leg',30000);controlledInjury(w,p,'right-leg',30000);
  expect(p.state).toBe('downed');
}
function until(w:World,done:()=>boolean,limit=4000):void {
  for(let n=0;n<limit&&!done();n++)stepWorld(w,1);
  if(!done())throw new Error(`condition not met; crawl ${JSON.stringify(w.pawns.map(p=>({id:p.id,x:p.x,z:p.z,state:p.state,crawl:p.crawl649,need:p.need})))}`);
}

test('CanCrawl: awake, manipulation at least 0.15, 8 years or more; CrawlSpeed 0.6 x manipulation',()=>{
  const w=medicalCamp(1,40),p=w.pawns[0]!;
  Object.assign(p,{x:10,z:10});downed(w,p);
  const body=pawnBody(p);
  if(!body.canBeAwake)throw new Error(`unconscious: ${JSON.stringify(body.capacities)}`);
  expect(canCrawl649(p)).toBe(true);
  expect(CRAWL_CORE_649).toMatchObject({manipulation:.15,age:8,crawlTicks:[720,1440],breakTicks:[240,480],idleTicks:2500,fleeDistance:10,dangerDistance:4});
  // 0.6 c/s against MoveSpeed 4.6: 100 Core ticks a cardinal cell at full manipulation.
  expect(crawlSpeedFactor649(w,p)*4.6).toBeCloseTo(.6*body.capacities.manipulation,6);
  p.age={biologicalTicks:7*HUMAN_YEAR_TICKS+HUMAN_YEAR_TICKS-1,chronologicalTicks:8*HUMAN_YEAR_TICKS};
  expect(canCrawl649(p)).toBe(false);
  p.age={biologicalTicks:8*HUMAN_YEAR_TICKS,chronologicalTicks:8*HUMAN_YEAR_TICKS};
  expect(canCrawl649(p)).toBe(true);
  p.medicalSleep=true;expect(canCrawl649(p)).toBe(false);delete p.medicalSleep;
  controlledInjury(w,p,'left-arm',30000);controlledInjury(w,p,'right-arm',30000);
  expect(pawnBody(p).capacities.manipulation).toBeLessThan(.15);
  expect(canCrawl649(p)).toBe(false);
});

test('a downed colonist takes a crawl break, then crawls lying down to a bed at crawl speed and lies in it',()=>{
  const w=medicalCamp(1,40),p=w.pawns[0]!;
  Object.assign(p,{x:10,z:10});
  const bed=fixtureBuilding(w,'bed',10,18);
  downed(w,p);
  stepWorld(w,1);
  // The first job found after downing is a 240-480 tick break (MakeDowned sets the flag).
  expect(p.crawl649).toMatchObject({job:'wait',breakNext:false});
  const breakEnd=p.crawl649!.untilCore,core=w.tick*10;
  expect(breakEnd-core).toBeGreaterThanOrEqual(240-10);expect(breakEnd-core).toBeLessThanOrEqual(480);
  until(w,()=>p.crawl649?.job==='bed');
  expect(p.crawl649).toMatchObject({job:'bed',bedId:bed.id,breakNext:true});
  const crawl=p.crawl649!.untilCore-w.tick*10;
  expect(crawl).toBeGreaterThanOrEqual(720-10);expect(crawl).toBeLessThanOrEqual(1440);
  // It stays downed while its position travels (the lying pose moves).
  until(w,()=>!!p.motion&&p.motion.end>w.tick,20);
  expect(p.state).toBe('downed');
  const edge=p.motion!,cardinal=edge.from.x===edge.to.x||edge.from.z===edge.to.z;
  if(cardinal)expect(edge.end-edge.start).toBeCloseTo(60/(.6*pawnBody(p).capacities.manipulation)/10,5);
  expect(validateWorld(w)).toEqual([]);
  // Save and reload mid-crawl: the same continuation.
  const restored=deserializeWorld(serializeWorld(w));
  stepWorld(w,30);stepWorld(restored,30);
  expect(serializeWorld(restored)).toBe(serializeWorld(w));
  until(w,()=>p.need?.kind==='sleep'&&p.need.phase==='sleep',6000);
  expect({x:p.x,z:p.z}).toEqual({x:bed.x,z:bed.z});
  expect(p.need).toMatchObject({kind:'sleep',phase:'sleep',bedId:bed.id});
  expect(p.crawl649).toBeUndefined();expect(p.state).toBe('downed');
  expect(validateWorld(w)).toEqual([]);
});

test('a crawl job expires and the next job is a break: crawling alternates with rests',()=>{
  const w=medicalCamp(1,60),p=w.pawns[0]!;
  Object.assign(p,{x:5,z:5});
  fixtureBuilding(w,'bed',5,55);
  downed(w,p);
  until(w,()=>p.crawl649?.job==='bed');
  const end=p.crawl649!.untilCore;
  until(w,()=>w.tick*10>=end+10);
  // The edge under way ends, then the expired job gives way to a break.
  until(w,()=>p.crawl649?.job==='wait',12);
  expect(p.crawl649).toMatchObject({job:'wait',breakNext:false});
  until(w,()=>p.crawl649?.job==='bed');
  expect(validateWorld(w)).toEqual([]);
});

test('a downed person crawls away from a fire within 4 cells',()=>{
  const w=medicalCamp(1,40),p=w.pawns[0]!;
  Object.assign(p,{x:20,z:20});
  downed(w,p);
  w.tiles[20*w.width+22]!.floor='wood-planks';
  expect(startFire(w,{x:22,z:20},.5)).toBe(true);
  until(w,()=>p.crawl649?.job==='flee',200);
  const target=p.crawl649!.target!;
  expect((target.x-22)**2+(target.z-20)**2).toBeGreaterThan(16);
  expect(validateWorld(w)).toEqual([]);
});

test('a downed person who cannot crawl waits (IdleForever, 2500 ticks) and keeps its place',()=>{
  const w=medicalCamp(1,40),p=w.pawns[0]!;
  Object.assign(p,{x:10,z:10});
  fixtureBuilding(w,'bed',10,18);
  downed(w,p);
  controlledInjury(w,p,'left-arm',30000);controlledInjury(w,p,'right-arm',30000);
  stepWorld(w,1);
  expect(p.crawl649).toMatchObject({job:'wait'});
  expect(p.crawl649!.untilCore-w.tick*10).toBeGreaterThan(2400);
  stepWorld(w,300);
  expect({x:p.x,z:p.z}).toEqual({x:10,z:10});
});

test('a carrier reserving the crawler stops its crawl; old schemas refuse the field',()=>{
  const w=medicalCamp(2,40),[a,p]=w.pawns as [Pawn,Pawn];
  Object.assign(a,{x:4,z:4});Object.assign(p,{x:10,z:10});
  fixtureBuilding(w,'bed',10,30);
  downed(w,p);
  stepWorld(w,1);
  expect(p.crawl649?.job).toBe('wait');
  // A break holds no route: only the crawl field itself is refused below 649.
  let refusal='';
  const crawling=JSON.parse(serializeWorld(w)) as Record<string,unknown>;delete crawling.battleLog653;
  try{deserializeWorld(withHistoricalVersion(crawling,648));}catch(error){refusal=String(error);}
  expect(refusal).toContain('Invalid or future crawl');
  until(w,()=>p.crawl649?.job==='bed');
  const save=serializeWorld(w);
  try{deserializeWorld(withHistoricalVersion(JSON.parse(save) as Record<string,unknown>,648));refusal='';}catch(error){refusal=String(error);}
  expect(refusal).toContain('648');
  // Stripped below 649, the same world is a valid schema 648 continuation.
  const old=asOldSchema(save,648);
  expect(old).not.toContain('crawl649');
  expect(()=>deserializeWorld(old)).not.toThrow();
  expect(applyCommand(w,{type:'draft',pawnIds:[a.id],enabled:true}).ok).toBe(true);
  expect(applyCommand(w,{type:'order-carry633',pawnId:a.id,patientId:p.id}).ok).toBe(true);
  until(w,()=>p.crawl649?.job==='wait'||!p.crawl649,30);
  until(w,()=>a.rescue?.phase==='carry',2000);
  stepWorld(w,1);
  expect(p.crawl649).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
  expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(649);
});
