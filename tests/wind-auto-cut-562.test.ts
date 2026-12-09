import {expect,test} from 'vitest';
import {forestryCamp471} from './scenarios/forestry-v471';
import {applyCommand,stepWorld} from '../src/sim/engine';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {windClearance} from '../src/sim/wind-rules';
import {newWindTurbineState} from '../src/sim/wind';
import {newPowerState} from '../src/sim/power-rules';
import {WIND_BLOCKING_PLANTS_562,windCutsPlant562} from '../src/sim/wind-auto-cut-562';
import {plantCoreDef562} from '../src/sim/plant-core-def-562';
import {createPlantLife} from '../src/sim/plant-life';
import {FLORA_DEFINITIONS} from '../src/sim/biome-flora';
import {asNumberOnly,asOldSchema} from './scenarios/old-schema';
import type {Resource,Structure,World} from '../src/sim/types';

/* Core 1.6 CompAutoCutWindTurbine: every 2000 Core ticks (200 here) the
 * turbine designates the plants of its wind cells that CompAutoCut allows:
 * allowAutoCut, not deliberately cultivated, accepted by its filter (default:
 * the wild plants that blockWind), not already designated. */

function turbineCamp(){
  const w=forestryCamp471(false);
  if(!w.climate)expect(applyCommand(w,{type:'climate-adopt'})).toMatchObject({ok:true});
  const turbine={id:w.nextId++,kind:'wind-turbine',x:22,z:22,orientation:1,footprint:'standard',material:'steel',
    power:newPowerState('wind-turbine'),wind:newWindTurbineState()} as Structure;
  w.structures.push(turbine);
  const lane=windClearance(turbine).filter(c=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height&&!w.resources.some(r=>r.x===c.x&&r.z===c.z)&&!w.structures.some(s=>s.x===c.x&&s.z===c.z));
  return {w,turbine,lane};
}
const plantAt=(w:World,cell:{x:number;z:number},extra:Partial<Resource>)=>{
  const def=extra.species?FLORA_DEFINITIONS[extra.species]:undefined;
  const r={id:w.nextId++,kind:def?.kind??'tree',x:cell.x,z:cell.z,amount:def?.yield??12,growth:1,growthTick:w.tick,...extra} as Resource;
  r.plantLife=createPlantLife(w,r,r.sown291===true);
  w.resources=[...w.resources,r];if(r.species&&w.flora?.revision===1&&!r.sown291)w.flora.capacity++;
  return r;
};
function cycle(w:World,turbine:Structure){for(let n=0;n<201;n++){stepWorld(w);if((w.tick+turbine.id)%200===1&&n>0)break;}}
const designation=(w:World,r:Resource)=>w.jobs.find(j=>j.x===r.x&&j.z===r.z&&(j.kind==='chop'||j.kind==='cut'||j.kind==='harvest'))?.kind;

test('the default filter cuts the wind-blocking trees only; a bush and a stump stay',()=>{
  const {w,turbine,lane}=turbineCamp();expect(lane.length).toBeGreaterThanOrEqual(5);
  const wild=plantAt(w,lane[0]!,{species:'oak',growth:1});
  const generic=plantAt(w,lane[1]!,{});delete generic.growth;delete generic.growthTick;delete generic.plantLife;
  // Sown by a colonist but in no growing zone: Core no longer counts it as cultivated (tests/auto-cut-564).
  const sown=plantAt(w,lane[2]!,{species:'oak',growth:.4,sown291:true});
  const bush=plantAt(w,lane[3]!,{species:'bush'});
  const stump=plantAt(w,lane[4]!,{species:'chopped-stump'});
  expect(plantCoreDef562(stump)).toBe('ChoppedStump');expect(WIND_BLOCKING_PLANTS_562.size).toBe(15);
  expect(validateWorld(w)).toEqual([]);
  expect(applyCommand(w,{type:'wind-auto-cut',structureId:turbine.id,enabled:true})).toMatchObject({ok:true});
  cycle(w,turbine);
  expect(designation(w,wild)).toBe('cut');expect(designation(w,generic)).toBe('cut');expect(designation(w,sown)).toBe('cut');
  expect(designation(w,bush)).toBeUndefined();expect(designation(w,stump)).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
  const copy=deserializeWorld(serializeWorld(w));for(let n=0;n<30;n++){stepWorld(w);stepWorld(copy);}expect(serializeWorld(copy)).toBe(serializeWorld(w));
});

test('a turbine filter from Core is kept: it cuts the bush it allows and spares the oak it does not',()=>{
  const {w,turbine,lane}=turbineCamp();
  const oak=plantAt(w,lane[0]!,{species:'oak',growth:1});
  const bush=plantAt(w,lane[1]!,{species:'bush'});
  turbine.wind!.allowed562=['Plant_Bush','Plant_TreePoplar'];turbine.wind!.autoCut=true;
  expect(validateWorld(w)).toEqual([]);
  expect(windCutsPlant562(oak,turbine.wind!.allowed562)).toBe(false);expect(windCutsPlant562(bush,turbine.wind!.allowed562)).toBe(true);
  cycle(w,turbine);
  expect(designation(w,oak)).toBeUndefined();expect(designation(w,bush)).toBe('cut');
  const raw=serializeWorld(w);expect(serializeWorld(deserializeWorld(raw))).toBe(raw);
  // Unknown defs and duplicates are refused.
  turbine.wind!.allowed562=['Plant_Bush','Plant_Bush'];expect(validateWorld(w).length).toBeGreaterThan(0);
  turbine.wind!.allowed562=['Plant_Bush','Plant_TreePoplar'];
  // The rule as it stood at 562: trees were felled, and a sown tree was spared wherever it stood.
  const old=deserializeWorld(serializeWorld(w));(old as {schemaVersion:number}).schemaVersion=562;old.jobs=[];
  const sown=plantAt(old,lane[2]!,{species:'poplar',growth:1,sown291:true}),wild=plantAt(old,lane[3]!,{species:'poplar',growth:1});
  cycle(old,old.structures.find(s=>s.id===turbine.id)!);
  expect(designation(old,sown)).toBeUndefined();expect(designation(old,wild)).toBe('chop');
  turbine.wind!.allowed562=['Plant_Healroot'];expect(validateWorld(w).length).toBeGreaterThan(0);
});

test('a 561 save holds no turbine filter and migrates by its number',()=>{
  const {w,turbine}=turbineCamp();const raw=serializeWorld(w);
  expect(serializeWorld(deserializeWorld(asOldSchema(raw,561)))).toBe(asNumberOnly(raw,561));
  turbine.wind!.allowed562=['Plant_TreeOak'];
  expect(()=>deserializeWorld(asOldSchema(serializeWorld(w),561))).toThrow();
});
