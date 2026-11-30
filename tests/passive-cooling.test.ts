import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { asNumberOnly } from './scenarios/old-schema';
import { expect,test } from 'vitest';
import { passiveCoolingFixture,fixtureCooler } from './scenarios/passive-cooling';
import { applyCommand,stepWorld,serializeWorld,deserializeWorld,validateWorld } from '../src/sim/index';
import { reconcileTemperature } from '../src/sim/temperature';
import { applyThermalSources } from '../src/sim/thermal-sources';
import { burnFuel,fuelCapacity,wantsFuel,PASSIVE_COOLER_CAPACITY } from '../src/sim/fuel';
import { addGroundMaterial,refreshStock } from '../src/sim/materials';
import { newDoorState } from '../src/sim/door-rules';
import { rotAge } from '../src/sim/food-preservation';
import { woodAccount } from './scenarios/colony-player';
import { queryOrderOptions } from '../src/sim/player-orders';
import { canStandAt,furnitureDelay } from '../src/sim/furniture-travel';
import { groundOccupancyAllows,storageOccupancyAllows } from '../src/sim/occupancy';
import { constructionRecipe } from '../src/sim/construction-materials';
import type { World } from '../src/sim/types';
import { coolingDecisions } from './scenarios/cooling-player';

function until(w:World,condition:()=>boolean,max=1200) {
  for(let i=0;i<max&&!condition();i++)stepWorld(w);
  const p=w.pawns[0],fuel=w.structures.find(s=>s.kind==='passive-cooler')?.fuel;
  expect(condition(),`tick ${w.tick}, ${JSON.stringify({fuel,wood:w.stock.wood,pawn:p&&{x:p.x,z:p.z,state:p.state,hunger:p.hunger,rest:p.rest,need:p.need,health:p.health,haul:p.haul}}).slice(0,800)}`).toBe(true);expect(validateWorld(w)).toEqual([]);
}

test('physical 50-wood construction, cooling without refrigeration, empty refill, interruption and deconstruction conserve matter',()=>{
  const w=passiveCoolingFixture(),pawn=w.pawns[0]!;
  // The worker can leave the warm room to sleep during the actual five-day
  // burn. Keep one real way back to the bench and the wood.
  const entrance=w.structures.find(s=>s.kind==='wall'&&s.x===14&&s.z===16)!;
  Object.assign(entrance,{kind:'door',material:'wood',door:newDoorState(w.tick)});
  const fuelWood=w.piles.find(p=>p.item==='wood')!;fuelWood.quantity=60;
  addGroundMaterial(w,'wood',15,{x:17,z:18},'wood');
  const reserve=w.piles.find(p=>p.item==='wood'&&p.id!==fuelWood.id)!;
  expect(applyCommand(w,{type:'material-forbid',pileId:reserve.id,forbidden:true}).ok).toBe(true);
  addGroundMaterial(w,'food',30,{x:pawn.x,z:pawn.z},'survival-meal');
  refreshStock(w);const initial=woodAccount(w);
  expect(constructionRecipe({kind:'passive-cooler',material:'wood'})).toMatchObject({work:20,coreWork:200,ingredients:[{item:'wood',quantity:50}]});
  expect(applyCommand(w,{type:'designate',kind:'passive-cooler',material:'wood',x:16,z:16}).ok).toBe(true);
  until(w,()=>w.jobs[0]?.construction==='frame');
  expect(w.structures.some(s=>s.kind==='passive-cooler')).toBe(false);
  const resumed=deserializeWorld(serializeWorld(w)),control=structuredClone(w);stepWorld(resumed,200);stepWorld(control,200);expect(resumed).toEqual(control);
  until(w,()=>w.structures.some(s=>s.kind==='passive-cooler'));
  const cooler=w.structures.find(s=>s.kind==='passive-cooler')!;
  expect(cooler.fuel).toEqual({ticks:30000,burned:0,autoRefuel:true});expect(cooler.bills).toBeUndefined();expect(woodAccount(w)).toBe(initial);
  const baseline=structuredClone(w);baseline.structures.find(s=>s.id===cooler.id)!.fuel!.ticks=0;baseline.structures.find(s=>s.id===cooler.id)!.fuel!.autoRefuel=false;
  stepWorld(w,500);stepWorld(baseline,500);
  expect(w.thermal!.regions[0]!.temperature).toBe(17);
  // This room has an actual entrance now. Its independent uncooled replay
  // reaches this temperature after the same 500 ticks and outside exchange.
  expect(baseline.thermal!.regions[0]!.temperature).toBeCloseTo(21.85715443,8);
  const food=w.piles.find(p=>p.item==='rice')!,other=baseline.piles.find(p=>p.id===food.id)!;
  expect(rotAge(food,w.tick)).toBe(rotAge(other,baseline.tick));expect(food.rot?.rate??1).toBe(1);
  expect(canStandAt(w,cooler)).toBe(false);expect(furnitureDelay(w,{x:15,z:16},cooler)).toBe(3);
  expect(groundOccupancyAllows(w,cooler)).toBe(false);expect(storageOccupancyAllows(w,cooler)).toBe(false);
  expect(applyCommand(w,{type:'designate',kind:'uninstall',x:16,z:16}).ok).toBe(false);
  expect(applyCommand(w,{type:'refuel-policy',structureId:cooler.id,enabled:false}).ok).toBe(true);
  // Elapse the actual remaining fuel lifetime. Burned fuel is bounded by the
  // real world clock and must still be admitted during the following refill.
  const remaining=cooler.fuel!.ticks;stepWorld(w,remaining);
  expect(cooler.fuel).toMatchObject({ticks:0,burned:30000});expect(w.structures).toContain(cooler);
  expect(fuelCapacity(w,cooler.id)).toBe(0);expect(fuelCapacity(w,cooler.id,undefined,true)).toBe(50);
  expect(applyCommand(w,{type:'refuel-policy',structureId:cooler.id,enabled:true}).ok).toBe(true);
  until(w,()=>pawn.haul?.destination.type==='fuel'&&pawn.haul.phase==='deliver',6500);
  expect(pawn.haul).toMatchObject({quantity:10,destination:{type:'fuel',structureId:cooler.id}});
  const interrupted=structuredClone(w);expect(applyCommand(interrupted,{type:'refuel-policy',structureId:cooler.id,enabled:false}).ok).toBe(true);
  expect(interrupted.pawns[0]!.haul).toBeNull();expect(woodAccount(interrupted)).toBe(initial);
  const saved=deserializeWorld(serializeWorld(w));stepWorld(saved,120);const parallel=structuredClone(w);stepWorld(parallel,120);expect(saved).toEqual(parallel);
  until(w,()=>cooler.fuel!.ticks>0);expect(woodAccount(w)).toBe(initial);
  // Manual order bypasses the automatic toggle, but retains real pickup,
  // exclusive reservation and the 24-tick refuel service.
  applyCommand(w,{type:'refuel-policy',structureId:cooler.id,enabled:false});
  expect(applyCommand(w,{type:'material-forbid',pileId:reserve.id,forbidden:false}).ok).toBe(true);
  const option=queryOrderOptions(w,pawn.id,cooler).find(o=>o.haulTarget?.type==='fuel');expect(option?.enabled).toBe(true);
  expect(applyCommand(w,{type:'order-haul',pawnId:pawn.id,target:{type:'fuel',structureId:cooler.id},queue:false}).ok).toBe(true);
  until(w,()=>!!pawn.haul?.serviceProgress);expect(cooler.fuel!.ticks).toBeLessThan(6000);
  const inService=deserializeWorld(serializeWorld(w));stepWorld(inService,50);const peer=structuredClone(w);stepWorld(peer,50);expect(inService).toEqual(peer);
  until(w,()=>pawn.haul===null);expect(cooler.fuel!.ticks).toBeGreaterThan(10000);expect(woodAccount(w)).toBe(initial);
  expect(applyCommand(w,{type:'designate',kind:'deconstruct',x:16,z:16}).ok).toBe(true);
  until(w,()=>!w.structures.some(s=>s.id===cooler.id));
  expect(w.deconstructed.fuelTicks).toBe(45000);expect(w.deconstructed.lostWood).toBe(0);expect(woodAccount(w)).toBe(initial);
},180_000);

test('threshold, volume, continuous idle fuel, outside, concurrent sources and strict V39 migration',()=>{
  const w=passiveCoolingFixture(),s=fixtureCooler(w),layout=reconcileTemperature(w),room=w.thermal!.regions[0]!;
  for(const t of [-5,17,17.01,35]) {
    room.temperature=t;const fuel=s.fuel!.ticks;applyThermalSources(w,layout);burnFuel(w);
    expect(room.temperature).toBe(t<=17?t:Math.max(17,t-11/6/16));expect(s.fuel!.ticks).toBe(fuel-1);
  }
  const second=fixtureCooler(w);second.x=17;room.temperature=35;applyThermalSources(w,layout);expect(room.temperature).toBeCloseTo(35-22/6/16,12);
  w.structures.pop();s.fuel!.ticks=9001;expect(wantsFuel(w,s)).toBe(false);s.fuel!.ticks=9000;expect(wantsFuel(w,s)).toBe(true);
  const outside=structuredClone(w);outside.structures=outside.structures.filter(o=>o.kind!=='wall');const outdoors=reconcileTemperature(outside);applyThermalSources(outside,outdoors);burnFuel(outside);expect(outside.thermal?.regions??[]).toEqual([]);expect(outside.structures[0]!.fuel!.ticks).toBe(8999);
  const valid=serializeWorld(w);expect(validateWorld(w)).toEqual([]);
  for(const mutate of [(v:World)=>{delete v.structures.at(-1)!.material;},(v:World)=>v.structures.at(-1)!.orientation=1,(v:World)=>v.structures.at(-1)!.fuel!.ticks=PASSIVE_COOLER_CAPACITY+1,(v:World)=>v.structures.at(-1)!.bills=[]]) {
    const bad=JSON.parse(valid);mutate(bad);expect(()=>deserializeWorld(JSON.stringify(bad))).toThrow();
  }
  // True V39 climate fixture, from the engine and constructor at b31cc97e.
  const legacyText=gunzipSync(readFileSync(new URL('./fixtures/legacy-plant-climate-39.json.gz',import.meta.url))).toString('utf8');
  const legacy=JSON.parse(legacyText) as World;expect(legacy.schemaVersion).toBe(39);
  expect(serializeWorld(deserializeWorld(legacyText))).toBe(asNumberOnly(legacyText,39));
  legacy.structures.push({...s,id:legacy.nextId++});
  expect(()=>deserializeWorld(JSON.stringify(legacy))).toThrow(/version 39|cooler/i);
  const old=passiveCoolingFixture();
  const choices=coolingDecisions(old);expect(choices).toHaveLength(1);expect(applyCommand(old,choices[0]!.command).ok).toBe(true);expect(coolingDecisions(old)).toEqual([]);
  expect(coolingDecisions(outside)).toEqual([]);
  for(const material of [undefined,'steel','granite-blocks'] as const)expect(applyCommand(old,{type:'designate',kind:'passive-cooler',material,x:16,z:16}).ok).toBe(false);
});
