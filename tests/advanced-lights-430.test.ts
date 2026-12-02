import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {powerFixture,fixturePower} from './scenarios/power.ts';
import {applyCommand} from '../src/sim/engine.ts';
import {advancePower,reconcilePower} from '../src/sim/power.ts';
import {powerDemand,powerPotential,powerWatts,newPowerState} from '../src/sim/power-rules.ts';
import {BATTERY_ENERGY_SCALE,batteryQuanta} from '../src/sim/power-battery.ts';
import {researchCost,researchPrerequisite,readProjectProgress,RESEARCH_SCALE,addSchematicResearch391} from '../src/sim/research.ts';
import {validateResearch} from '../src/sim/research-save.ts';
import {validateWorld,serializeWorld,deserializeWorld} from '../src/sim/serialization.ts';
import {advancedLightsUnlocked430} from '../src/sim/advanced-lights-430.ts';
import {powerInspection} from '../src/ui/power-inspection.ts';
import {coreResearchNodePosition,NATIVE_RESEARCH} from '../src/ui3d/native-research-geometry.ts';
import {readRwsSave} from '../src/import/rimworld/rws-save.ts';
import {convertRwsSave} from '../src/import/rimworld/convert.ts';
import {ELECTRICITY_COST382,grantFoundationalResearch382} from '../src/sim/foundational-research-382.ts';
import type {Structure} from '../src/sim/types.ts';

function lightsFixture(){
  const w=powerFixture();
  // The legacy power sandbox has no research owner. Use the command's real
  // initialization and the same foundation grant as native ClassicStart.
  expect(applyCommand(w,{type:'research-project',project:null}).ok).toBe(true);
  grantFoundationalResearch382(w.research);
  expect(validateWorld(w)).toEqual([]);
  return w;
}

it('researches the actual Core cost after Electricity and keeps sun lamps at their ordinary demand',()=>{
  const w=lightsFixture(),lamp=fixturePower(w,'standing-lamp',20,16);
  expect(researchCost('advanced-lights')).toBe(300*RESEARCH_SCALE);
  w.research!.electricity={points:0};
  expect(researchPrerequisite(w,'advanced-lights')).toBeTruthy();
  expect(applyCommand(w,{type:'research-project',project:'advanced-lights'}).ok).toBe(false);
  w.research!.electricity={points:ELECTRICITY_COST382,completedAt:0};
  expect(applyCommand(w,{type:'research-project',project:'advanced-lights'}).ok).toBe(true);
  expect(powerDemand(lamp,w)).toBe(30);
  addSchematicResearch391(w,'advanced-lights',300,()=>{});
  expect(readProjectProgress(w.research!,'advanced-lights')).toEqual({points:300*RESEARCH_SCALE,completedAt:w.tick});
  expect(advancedLightsUnlocked430(w)).toBe(true);
  expect(powerDemand(lamp,w)).toBe(15);
  expect(powerDemand({...lamp,kind:'wall-lamp'},w)).toBe(15);
  expect(powerDemand({...lamp,kind:'sun-lamp'},w)).toBe(2900);
  expect(validateWorld(w)).toEqual([]);
});

it('uses the reduced watts in the real battery dispatch and in inspection',()=>{
  const w=lightsFixture();
  const battery:Structure={id:w.nextId++,kind:'battery',x:16,z:16,orientation:0,footprint:'standard',material:'steel',
    power:newPowerState('battery'),battery:{stored:100*BATTERY_ENERGY_SCALE}};
  w.structures.push(battery);
  const lamp=fixturePower(w,'standing-lamp',20,16);
  reconcilePower(w);lamp.power!.on=true;
  const baseline=structuredClone(w),baseLamp=baseline.structures.find(s=>s.id===lamp.id)!;
  expect(powerPotential(baseLamp,baseline)).toBe(-30);
  w.research!.advancedLights={points:300*RESEARCH_SCALE,completedAt:w.tick};
  expect(powerWatts(lamp,w)).toBe(-15);
  advancePower(baseline);advancePower(w);
  expect(batteryQuanta(battery.battery!)-batteryQuanta(baseline.structures.find(s=>s.id===battery.id)!.battery!)).toBe(300);
  expect(powerInspection(w,lamp)).toContain('15 W');
  expect(validateWorld(w)).toEqual([]);
  const text=serializeWorld(w);expect(serializeWorld(deserializeWorld(text))).toBe(text);
});

it('rejects future, malformed and unearned research without changing historical field rules',()=>{
  const w=lightsFixture();w.research!.advancedLights={points:300*RESEARCH_SCALE,completedAt:w.tick};
  expect(validateResearch(w,429)).not.toEqual([]);
  for(const progress of [{points:-1},{points:300*RESEARCH_SCALE+1},{points:300*RESEARCH_SCALE,completedAt:w.tick+1},
    {points:300*RESEARCH_SCALE,completedAt:w.tick,watts:15}]){
    w.research!.advancedLights=progress;
    expect(validateResearch(w,w.schemaVersion)).not.toEqual([]);
  }
  w.research!.advancedLights={points:300*RESEARCH_SCALE,completedAt:w.tick};w.research!.electricity={points:0};
  expect(validateResearch(w,w.schemaVersion)).not.toEqual([]);
});

it('imports ColoredLights progress as adapted and reports the missing color/floodlight features',()=>{
  const save=readRwsSave(readFileSync('tests/fixtures/rws/petite-colonie.rws','utf8'));
  save.research.progress.set('Electricity',3200);save.research.progress.set('ColoredLights',300);
  const {world,notes}=convertRwsSave(save,{planet:false});
  expect(world.research!.advancedLights).toEqual({points:300*RESEARCH_SCALE,completedAt:world.tick});
  const row=[...notes.tallies.get('research')!.values()].find(r=>r.def==='ColoredLights')!;
  expect(row.status).toBe('adapted');expect(row.origin).toBe('model');
  expect(row.note).toMatch(/15 W/);expect(row.note).toMatch(/couleurs.*projecteur/);
  expect(validateWorld(world)).toEqual([]);
  expect(coreResearchNodePosition('advanced-lights')).toEqual({x:NATIVE_RESEARCH.margin+6*NATIVE_RESEARCH.pitchX,y:NATIVE_RESEARCH.margin+2.7*NATIVE_RESEARCH.pitchY});
});
