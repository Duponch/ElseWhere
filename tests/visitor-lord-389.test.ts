import {expect,test,vi} from 'vitest';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots';
import {stepWorld} from '../src/sim/engine';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {BLOOD_UNIT} from '../src/sim/injury-rules';
import {reconcilePawnHealth} from '../src/sim/health';
import {advanceVisitors,arriveTraderCaravan332,enableVisitors,processVisitor,visitorGroupDanger} from '../src/sim/visitors';
import {peacefulRoster575} from '../src/sim/civilian-gear-575';
import {INTRO_VISITOR_TICK,visitorRandom} from '../src/sim/visitor-state';
import {notifyVisitorHarm384} from '../src/sim/visitor-hostility-384';
import {controlledInjury} from './scenarios/health';
import {deconstructionCamp} from './scenarios/deconstruction';
import {visitorTradeFixture} from './scenarios/visitors';
import {asOldSchema,numberOnlyWorld} from './scenarios/old-schema';
import type {World} from '../src/sim/types';

function until(w:World,condition:()=>boolean,maximum=500):void {
  for(let i=0;i<maximum&&!condition();i++)stepWorld(w);
  expect(condition(),JSON.stringify(w.events.slice(-4))).toBe(true);
}

function twoVisitors():World {
  const w=deconstructionCamp();
  enableVisitors(w,true);
  for(let seed=1;;seed++){
    const draw={rng:seed};
    // Schema 575: the Core Peaceful roster (one councilman at most).
    if(peacefulRoster575('outlander',draw,40+Math.floor(visitorRandom(draw)*60)).length===2){w.visitors!.rng=seed;break;}
  }
  w.tick=INTRO_VISITOR_TICK;
  if(w.corePathBudget297)w.corePathBudget297.tick=w.tick;
  if(w.deterioration)w.deterioration.lastTick=w.tick;
  advanceVisitors(w);
  return w;
}

test('a real visit settles, waits through its Core deadline and exits at a common edge',()=>{
  const w=twoVisitors(),group=w.visitors!.groups[0]!;
  until(w,()=>group.phase==='staying');
  const arrivedAt=group.arrivedAt!;
  expect(group.durationCore).toBeGreaterThanOrEqual(8000);
  expect(group.durationCore).toBeLessThan(22000);
  const boundary=structuredClone(w);
  boundary.tick=arrivedAt+Math.floor(group.durationCore/10);
  advanceVisitors(boundary);
  expect(boundary.visitors!.groups[0]!.phase).toBe('staying');
  boundary.tick++;
  advanceVisitors(boundary);
  expect(boundary.visitors!.groups[0]!.phase).toBe('leaving');
  // Keep all other clocks from the actual playthrough when qualifying the
  // physical exit. Only the prepared visit deadline moves forward.
  group.durationCore=8000;
  until(w,()=>group.phase==='leaving',801);
  until(w,()=>!w.visitors!.groups.length);
  expect(w.visitors!.departed.map(d=>d.pawn.id).sort()).toEqual([...group.members].sort());
  expect(new Set(w.visitors!.departed.map(d=>`${d.pawn.x},${d.pawn.z}`)).size).toBe(1);
});

test('a downed visitor leaves on a real carrier edge with the same possessions and deterministic continuation',()=>{
  const w=twoVisitors(),group=w.visitors!.groups[0]!;
  const [patient,carrier]=w.pawns.filter(p=>p.visitor?.group===group.id);
  expect(patient&&carrier).toBeTruthy();
  until(w,()=>group.phase==='staying');
  controlledInjury(w,patient!,'left-arm',1000);
  patient!.health!.bloodLoss=BLOOD_UNIT*.66;
  reconcilePawnHealth(w,patient!);
  expect(patient!.state).toBe('downed');
  const goods=w.piles.filter(i=>'pawnId' in i.owner&&i.owner.pawnId===patient!.id).map(i=>i.id);
  until(w,()=>carrier!.rescue?.phase==='carry'&&carrier!.moveCooldown>0);
  expect(validateWorld(w)).toEqual([]);
  const encoder=new SnapshotEncoder(),decoder=new SnapshotDecoder();
  expect(decoder.adopt(structuredClone(encoder.encode(w,0,1,true))).status).toBe('applied');
  const saved=deserializeWorld(serializeWorld(w));
  stepWorld(w,2);stepWorld(saved,2);
  expect(decoder.adopt(structuredClone(encoder.encode(w,0,1,false))).status).toBe('applied');
  until(w,()=>!w.visitors!.groups.length);
  until(saved,()=>!saved.visitors!.groups.length);
  expect(serializeWorld(saved)).toBe(serializeWorld(w));
  const departure=w.visitors!.departed.find(d=>d.pawn.id===patient!.id)!;
  expect(departure.carriedBy389).toBe(carrier!.id);
  expect(departure.pawn.state).toBe('downed');
  expect(departure.items.map(i=>i.id)).toEqual(goods);
  expect(validateWorld(w)).toEqual([]);
});

test('caravan damage while travelling persists a temporary defensive duty',()=>{
  const w=deconstructionCamp(2,48);enableVisitors(w);
  expect(arriveTraderCaravan332(w)).toBe(true);
  const group=w.visitors!.groups[0]!,member=w.pawns.find(p=>p.visitor)!;
  notifyVisitorHarm384(w,member,w.pawns[0],10);
  expect(group.lord389).toEqual({duty:'defend-arrival',lastHarmAtCore:w.tick*10});
  const saved=deserializeWorld(serializeWorld(w));
  stepWorld(w,120);stepWorld(saved,120);
  expect(serializeWorld(saved)).toBe(serializeWorld(w));
  expect(group.lord389?.duty).toBe('defend-arrival');
  stepWorld(w,1);
  expect(group.lord389?.duty).toBeUndefined();
});

test('caravan losses remain cumulative after recovery and trigger a fighting withdrawal',()=>{
  const w=deconstructionCamp(2,48);enableVisitors(w);
  expect(arriveTraderCaravan332(w)).toBe(true);
  const group=w.visitors!.groups[0]!;
  const threshold=Math.ceil(group.members.length*.2);
  const affected=w.pawns.filter(p=>p.visitor?.group===group.id&&p.visitor.role!=='trader').slice(0,threshold);
  expect(affected.length).toBe(threshold);
  for(const guard of affected){
    controlledInjury(w,guard,'left-arm',1000);
    guard.health!.bloodLoss=BLOOD_UNIT*.66;
    reconcilePawnHealth(w,guard);
    expect(guard.state).toBe('downed');
    advanceVisitors(w);
    guard.health!.bloodLoss=0;
    reconcilePawnHealth(w,guard);
  }
  expect(group.phase).toBe('leaving');
  expect(group.lord389?.duty).toBe('exit-fighting');
  expect(group.lord389?.lostMembers).toEqual(affected.map(p=>p.id));
  expect(deserializeWorld(serializeWorld(w))).toEqual(w);
});

test('without a local target, a defense review leaves the departure route available',()=>{
  const {world:w,traderId}=visitorTradeFixture();
  const visitor=w.pawns.find(p=>p.id===traderId)!,group=w.visitors!.groups[0]!;
  until(w,()=>group.phase==='staying'&&visitor.moveCooldown===0);
  visitorGroupDanger(w,visitor,'hostile');
  const move=vi.fn(()=>{visitor.state='moving';});
  const context={move,search:()=>null,release:()=>true,event:()=>{}};
  const budget={remaining:2,pairs:32768};
  processVisitor(w,visitor,context,{hasAdversary:true,budget,getBlocked:()=>new Uint8Array(w.tiles.length),
    getLight:()=>{throw Error('A missed target needs no combat lighting');}});
  expect(move).toHaveBeenCalledWith(visitor.visitor!.goal,true);
  expect(visitor.planCooldown).toBe(0);
  expect(visitor.visitor!.defenseRetryCore389).toBe(w.tick*10+200);
});

test('migration keeps the exact previous visit and rejects future lord duties on a 388 save',()=>{
  // Schema 575 visitors wear gear unknown to 388: project a 574 visit.
  const {world:w}=visitorTradeFixture(1,574),serialized=serializeWorld(w);
  const legacy=asOldSchema(serialized,388),old=JSON.parse(legacy);
  expect(deserializeWorld(legacy)).toEqual(numberOnlyWorld(old));
  old.visitors.groups[0].lord389={};
  expect(()=>deserializeWorld(JSON.stringify(old))).toThrow(/Invalid version388/);
});
