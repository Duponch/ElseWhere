import {expect,it} from 'vitest';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {constructionRecipe} from '../src/sim/construction-materials.ts';
import {newDoorState} from '../src/sim/door-rules.ts';
import {applyCommand,validateWorld} from '../src/sim/index.ts';
import {placementMaterial} from '../src/ui/construction-controls.ts';
import {createAnimalNavigationReader,moveAnimal} from '../src/sim/wildlife-navigation.ts';
import type {Structure} from '../src/sim/types.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';
import {medicalCamp} from './scenarios/health.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';

it('Architecte places its real flap blueprint in cloth or leather with an exact 25-unit bill of materials',()=>{
  const w=deconstructionCamp(0);
  const textile=placementMaterial('animal-flap','wood'),leather=placementMaterial('animal-flap','foxfur');
  expect(textile).toBe('cloth');expect(leather).toBe('foxfur');
  for(const [x,material] of [[12,textile],[14,leather]] as const){
    expect(applyCommand(w,{type:'designate',kind:'animal-flap',x,z:12,material}).ok).toBe(true);
    const job=w.jobs.find(j=>j.x===x)!;
    expect(job).toMatchObject({kind:'animal-flap',construction:'blueprint',material});
    expect(constructionRecipe(job).ingredients).toEqual([{item:material,quantity:25}]);
  }
  expect(validateWorld(w)).toEqual([]);
});

it('allows a domestic roamer to operate a closed flap and wait for the real opening',()=>{
  const w=medicalCamp();
  w.tiles=w.tiles.map(t=>({...t,terrain:'grass'}));w.structures=[];w.resources=[];
  const s:Structure={kind:'animal-flap',id:w.nextId++,x:8,z:8,material:'cloth',orientation:0,footprint:'standard',door:newDoorState(w.tick)};
  const a:WildAnimal={species:'muffalo',id:w.nextId++,x:7,z:8,sex:'female',ageTicks:adultAgeTicks('muffalo'),food:1,rest:1,state:'idle',path:[{x:8,z:8}],nextDecision:w.tick};
  a.domestic={since:w.tick,care:'herbal',tameness:5,nextDecay:w.tick+100,productFullness:0};
  w.structures.push(s);w.wildlife={profile:'temperate-hares-v1',rng:1,animals:[a],eatenPlants:0,eatenItems:0,eatenNutrition:0};
  const reader=createAnimalNavigationReader(w),nav=reader(a),step=nav.step;
  expect(constructionRecipe(s).ingredients).toEqual([{item:'cloth',quantity:25}]);
  expect(step(a,a.path[0]!)).toBe(true);
  expect(moveAnimal(w,a,step,1,nav.geometry)).toBe(false);
  expect(s.door!.open).toBe(true);
  expect(a.path).toHaveLength(1);
  w.tick+=6;
  expect(moveAnimal(w,a,step,1,nav.geometry)).toBe(true);
  expect({x:a.x,z:a.z}).toEqual({x:s.x,z:s.z});
});
