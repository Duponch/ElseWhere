import {expect,test} from 'vitest';
import {applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index';
import {COCOA_RESEARCH_COST_395,forestSowingChoices291,growingPlantSowSkill291,isGrowingPlantInVersion291} from '../src/sim/forestry-content-291';
import {FLORA_DEFINITIONS} from '../src/sim/biome-flora';
import {choppable,harvestable} from '../src/sim/plants';
import {jobDuration} from '../src/sim/farming';
import {forestryCamp471} from './scenarios/forestry-v471';
import type {World} from '../src/sim/types';

function advance(world:World,done:()=>boolean):void {
  for(let i=0;i<2400&&!done();i++)stepWorld(world);
  expect(done(),String(world.tick)).toBe(true);
}

test('Cocoa unlocks a ground-sown tree with skill eight, and its harvest makes chocolate directly',()=>{
  const world=forestryCamp471(),pawn=world.pawns[0]!;
  const zone=world.growingZones[0]!;
  const choose={type:'growing-policy',zoneId:zone.id,plant:'cocoa',allowSow:true,allowCut:true} as const;
  expect(applyCommand(world,choose).ok).toBe(false);
  expect(forestSowingChoices291(world)).not.toContain('cocoa');
  expect(isGrowingPlantInVersion291('cocoa',394)).toBe(false);
  expect(growingPlantSowSkill291('cocoa')).toBe(8);
  expect(FLORA_DEFINITIONS.cocoa).toMatchObject({growDays:16,product:'chocolate',yield:20,persistent:false});
  expect(applyCommand(world,{type:'research-project',project:'cocoa'}).ok).toBe(true);
  world.research={...world.research!,project:null,cocoa:{points:COCOA_RESEARCH_COST_395,completedAt:world.tick}};
  expect(forestSowingChoices291(world)).toContain('cocoa');
  expect(applyCommand(world,choose).ok).toBe(true);pawn.skills.plants!.level=8;
  advance(world,()=>world.resources.some(p=>p.species==='cocoa'));
  const tree=world.resources.find(p=>p.species==='cocoa')!;
  expect(tree).toMatchObject({kind:'tree',amount:20,sown291:true});
  tree.growth=1;tree.growthTick=world.tick;
  expect(harvestable(world,tree)).toBe(true);
  expect(choppable(world,tree)).toBe(false);
  advance(world,()=>world.jobs.some(j=>j.kind==='harvest'));
  const harvest=world.jobs.find(j=>j.kind==='harvest')!;
  expect(harvest).toBeDefined();
  expect(jobDuration(world,harvest)).toBe(31);
  advance(world,()=>world.piles.some(p=>p.item==='chocolate'));
  expect(world.resources.some(p=>p.id===tree.id)).toBe(false);
  expect(world.piles.filter(p=>p.item==='chocolate').reduce((n,p)=>n+p.quantity,0)).toBeGreaterThan(0);
  expect(validateWorld(world)).toEqual([]);
  const save=serializeWorld(world);
  expect(serializeWorld(deserializeWorld(save))).toBe(save);
});
