import {expect,it} from 'vitest';
import {adultAgeTicks} from '../src/sim/animal-life.ts';
import {applyCommand,stepWorld} from '../src/sim/engine.ts';
import {addGroundMaterial} from '../src/sim/materials.ts';
import {moodPoolMemoryThoughts350} from '../src/sim/mood-pool-memories-350.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import type {PsychicPulser405} from '../src/sim/psychic-pulser-content-405.ts';
import type {WildAnimal} from '../src/sim/wildlife-state.ts';
import {equipmentCamp} from './scenarios/equipment.ts';

function activating(item:PsychicPulser405){
  const w=equipmentCamp(1),pawn=w.pawns[0]!;
  pawn.hunger=100;pawn.rest=100;
  addGroundMaterial(w,'artifact',1,{x:5,z:5},item);
  const pile=w.piles.find(p=>p.item===item)!;
  const r=applyCommand(w,{type:'order-equipment',pawnId:pawn.id,itemId:pile.id,action:'use-pulser',queue:false});
  expect(r.ok,r.reason).toBe(true);
  return {w,pawn,pile};
}

it('resumes an artefact activation and consumes it once after 132 Core ticks of work',()=>{
  const {w,pawn,pile}=activating('psychic-soothe-pulser');
  for(let i=0;i<100&&(pawn.equipmentTask?.progress??0)<70;i++)stepWorld(w);
  expect(pawn.equipmentTask?.progress).toBe(70);
  expect(validateWorld(w)).toEqual([]);
  const resumed=deserializeWorld(serializeWorld(w)),user=resumed.pawns[0]!;
  for(let i=0;i<6;i++)stepWorld(resumed);
  expect(user.equipmentTask?.progress).toBe(130);
  expect(resumed.piles.some(p=>p.id===pile.id)).toBe(true);
  stepWorld(resumed);
  expect(resumed.piles.some(p=>p.id===pile.id)).toBe(false);
  expect(user.equipmentTask).toBeUndefined();
  expect(user.roomMemories).toContainEqual(expect.objectContaining({kind:'psychic-artifact-soothe'}));
  expect(moodPoolMemoryThoughts350(user.roomMemories!,resumed.tick,user)).toContainEqual(expect.objectContaining({offset:15}));
  expect(validateWorld(resumed)).toEqual([]);
});

it('starts ordinary manhunter on a wild animal in the native colony',()=>{
  const {w,pawn}=activating('psychic-animal-pulser');
  const a:WildAnimal={id:w.nextId++,species:'hare',sex:'male',ageTicks:adultAgeTicks('hare'),x:23,z:5,food:.2,rest:1,state:'idle',path:[],nextDecision:w.tick+70};
  w.wildlife={profile:'temperate-hares-v1',rng:811,animals:[a],eatenPlants:0,eatenNutrition:0,eatenItems:0};
  for(let i=0;i<100&&pawn.equipmentTask;i++)stepWorld(w);
  expect(a.manhunter).toBeDefined();
  expect(a.manhunter?.permanent261).toBeUndefined();
  expect(validateWorld(w)).toEqual([]);
});
