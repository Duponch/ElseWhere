import { test,expect } from 'vitest';
import { huntingCamp } from './scenarios/hunting.ts';
import { herdCareCamp } from './helpers/veterinary-v277.ts';
import { advanceWorldCore297 } from '../src/sim/engine.ts';
import { createMedicalRecord } from '../src/sim/injury-state.ts';
import { BLOOD_UNIT } from '../src/sim/injury-rules.ts';
import { reconcileAnimalHealth } from '../src/sim/wildlife-health.ts';
import { animalNavigation,moveAnimal } from '../src/sim/wildlife-navigation.ts';
import { animalNutritionMax } from '../src/sim/animal-life.ts';
import { processAnimalRest } from '../src/sim/animal-rest.ts';
import { refreshStock } from '../src/sim/materials.ts';
import { validateWorld } from '../src/sim/serialization.ts';
import { commercialItemMassGrams } from '../src/sim/commercial-mass.ts';
import { groupCaravanUnitMass256 } from '../src/sim/group-caravan-mass-256.ts';
import { validTradeInventoryCustody } from '../src/sim/trade-save.ts';
import { ANIMAL_EGG_ITEM_DEFINITIONS_256 } from '../src/sim/animal-egg-items-v256.ts';
import type { MaterialPile,Structure,World } from '../src/sim/types.ts';
import type { WildAnimal } from '../src/sim/wildlife-state.ts';

// Two defects met while replaying the imported witness Yes for three days:
// both left a world that could no longer be saved.
function camp(){
  const world=huntingCamp(),pawn=world.pawns[0]!,animal=world.wildlife!.animals[0]!;
  world.pawns=[pawn];world.piles=[];world.structures=[];world.resources=[];world.stockpiles=[];world.growingZones=[];
  for(const key of Object.keys(pawn.priorities) as (keyof typeof pawn.priorities)[])pawn.priorities[key]=0;
  Object.assign(pawn,{x:4,z:4});Object.assign(animal,{x:12,z:8,path:[],nextDecision:world.tick,food:animalNutritionMax(animal)*.99,rest:.2,state:'idle'});
  delete animal.motion;animal.domestic={since:world.tick,care:'herbal',tameness:5,nextDecay:world.tick+45000,lastTraining:world.tick};
  const spot:Structure={id:world.nextId++,kind:'animal-sleeping-spot',x:14,z:8,orientation:0,footprint:'standard'};world.structures.push(spot);
  refreshStock(world);expect(validateWorld(world)).toEqual([]);return {world,pawn,animal};
}
const decide=(w:World,a:WildAnimal)=>{const nav=animalNavigation(w);
  return processAnimalRest(w,a,{free:nav.free,step:nav.step,medicalRest:false,night:false,nutrition:animalNutritionMax(a),
    route:(goals,rank)=>nav.route(a,goals,rank),move:()=>{moveAnimal(w,a,nav.step);}});};

test('a male waiting for its mating route does not start resting (Core JobDriver_Mate runs to its end)',()=>{
  const control=camp();expect(decide(control.world,control.animal)).toBe(true);expect(control.animal.animalRest?.phase).toBe('travel');
  const {world,animal}=camp();animal.mating={femaleId:world.nextId++,progress:0};
  expect(decide(world,animal)).toBe(false);expect(animal.animalRest).toBeUndefined();expect(animal.path).toEqual([]);
});

test('every Core egg weighs 0.15 kg from schema 560, so a handler can carry one in a pack',()=>{
  for(const egg of Object.keys(ANIMAL_EGG_ITEM_DEFINITIONS_256) as (keyof typeof ANIMAL_EGG_ITEM_DEFINITIONS_256)[]){
    expect(commercialItemMassGrams(egg,560)).toBe(150);expect(groupCaravanUnitMass256(egg,true,560)).toBe(150);
    expect(groupCaravanUnitMass256(egg,true,559)).toBeUndefined();
  }
  expect(commercialItemMassGrams('duck-egg-unfertilized',559)).toBeUndefined();
  expect(commercialItemMassGrams('chicken-egg-unfertilized',559)).toBe(150);
  expect(groupCaravanUnitMass256('chocolate',true,560)).toBe(75);expect(groupCaravanUnitMass256('chocolate',true,559)).toBeUndefined();
  const {world,pawn}=camp();
  const eggs:MaterialPile={id:world.nextId++,kind:'food',item:'duck-egg-unfertilized',quantity:3,owner:{type:'inventory',pawnId:pawn.id},rot:{progress:0,atTick:world.tick}};
  world.piles.push(eggs);refreshStock(world);
  expect(validTradeInventoryCustody(world,eggs,559)).toBe(false);expect(validTradeInventoryCustody(world,eggs,560)).toBe(true);
  expect(validateWorld(world)).toEqual([]);
});

test('a carried animal takes each new edge of its carrier at once, even inside the physical pass',()=>{
  const {world}=herdCareCamp('muffalo'),pawn=world.pawns[0]!,animal=world.wildlife!.animals[0]!;
  world.tiles=world.tiles.map(()=>({terrain:'grass'}));world.piles=[];world.structures=[];world.stockpiles=[];world.growingZones=[];
  Object.assign(pawn,{x:4,z:4,hunger:100,rest:100});Object.assign(animal,{x:12,z:8,path:[],nextDecision:world.tick});delete animal.motion;
  animal.health={...createMedicalRecord(world.tick),body:'muffalo',bloodLoss:Math.round(BLOOD_UNIT*.65)};reconcileAnimalHealth(world,animal);
  world.structures.push({id:world.nextId++,kind:'animal-sleeping-spot',x:4,z:20,orientation:0,footprint:'standard',medical:true});
  refreshStock(world);expect(validateWorld(world)).toEqual([]);
  let carried=0,edges=new Set<number>();
  // Each physical step, not only the macro boundary: a save may fall on any of them.
  for(let n=0;n<6000&&!animal.animalRest;n++){
    advanceWorldCore297(world);
    if(pawn.animalRescue?.phase!=='carry')continue;
    carried++;if(pawn.motion)edges.add(pawn.motion.start);
    expect({x:animal.x,z:animal.z}).toEqual({x:pawn.x,z:pawn.z});
    const {snowEntryPending:_,...edge}=pawn.motion??{};expect(animal.motion??{}).toEqual(edge);
    expect(validateWorld(world)).toEqual([]);
  }
  // Several edges, most of them begun between two macro synchronisations.
  expect(carried).toBeGreaterThan(5);expect(edges.size).toBeGreaterThan(5);
  expect(animal.animalRest).toBeDefined();
});
