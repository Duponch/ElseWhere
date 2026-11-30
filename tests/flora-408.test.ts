import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {expect,it} from 'vitest';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {serializeWorld,deserializeWorld} from '../src/sim/serialization.ts';
import {createWildPlantResource256} from '../src/sim/wild-plant-acquisition-v256.ts';
import {wildPlantDefOrder408} from '../src/sim/wild-plant-generation-256.ts';
import {isPlantSpeciesInVersion} from '../src/sim/biome-flora.ts';
import {createPlantLife,advancePlantLife} from '../src/sim/plant-life.ts';
import {adoptSiteClimate} from '../src/sim/site-climate.ts';
import {beautyMapAt,worldBeautyInput} from '../src/sim/beauty-need.ts';
import {BeautyMapCache} from '../src/sim/room-beauty.ts';
import {stumpChecks408} from '../src/sim/stump-deterioration-408.ts';
import {gatherResource} from '../src/sim/gathering.ts';
import {caveLightSources256} from '../src/sim/cave-flora-256.ts';
import {extractTreeDefinition} from '../src/sim/tree-transfer-rules.ts';

it('counts the Core stump beauty indoors and outdoors in both map readers',()=>{
  const world=deconstructionCamp(1,32);
  const p=createWildPlantResource256(world,world.nextId++,11,10,'smashed-stump',.71,true)!;
  p.damage=42;world.resources.push(p);
  expect(beautyMapAt(world,[p]).things(p)).toBe(-8);
  expect(beautyMapAt(world,[p]).things(p,true)).toBe(-8);
  expect(new BeautyMapCache().read(worldBeautyInput(world)).things(p,true)).toBe(-8);
});

it('schedules visits by map slot, including the wrap of the cell cycle',()=>{
  const world=deconstructionCamp(1,32);
  const size=world.width*world.height;
  for(const cell of [0,5,511,1023]){
    expect(stumpChecks408(world,cell,3277,size)).toBe(1);
    expect(stumpChecks408(world,cell,3277,2*size)).toBe(2);
    expect(stumpChecks408(world,cell,3277,0)).toBe(0);
  }
  const old=asOldSchema(serializeWorld(world),407);
  expect(serializeWorld(deserializeWorld(old))).toBe(old.replace('"schemaVersion":407',`"schemaVersion":${SCHEMA_VERSION}`));
});

it('grows and harvests timbershroom through the cave and plant paths without a glower or stump',()=>{
  const world=deconstructionCamp(1,32);
  expect(isPlantSpeciesInVersion('timbershroom',407)).toBe(false);
  expect(wildPlantDefOrder408(407)).not.toContain('Plant_Timbershroom');
  expect(wildPlantDefOrder408(408)).toContain('Plant_Timbershroom');
  world.tick=2600;adoptSiteClimate(world);world.climate!.calendarOrigin=2600;
  const plant=createWildPlantResource256(world,world.nextId++,11,10,'timbershroom',.5,true)!;
  world.resources.push(plant);
  const cell=plant.x+plant.z*world.width;
  world.roofing={constructed:[],build:[],remove:[],cursor:0,natural:{thin:[],thick:[cell]}};
  plant.plantLife=createPlantLife(world,plant,true);
  world.tick=plant.plantLife.nextCheck;
  const layout={rooms:[],doors:[],indices:new Int32Array(world.width*world.height)};
  advancePlantLife(world,layout);
  expect(plant.growth).toBeGreaterThan(.5);
  expect(plant.growth).toBeLessThan(.502);
  const darkGrowth=plant.growth;
  world.roofing.natural!.thick=[];
  world.tick=plant.plantLife.nextCheck;
  advancePlantLife(world,layout);
  expect(plant.growth).toBe(darkGrowth);
  expect(plant.damage).toBeGreaterThan(0);
  expect(caveLightSources256(world)).toEqual([]);
  expect(extractTreeDefinition(plant)).toBeUndefined();
  plant.growth=1;delete plant.damage;
  expect(gatherResource(world,plant,'chop')).toBe(25);
  expect(world.resources).toEqual([]);
  expect(world.piles.filter(p=>p.item==='wood').reduce((n,p)=>n+p.quantity,0)).toBe(25);
});
