import {expect,test} from 'vitest';
import {drawStartingStyles448} from '../src/sim/starting-styles-448.ts';
import {createWorld,deserializeWorld,serializeWorld} from '../src/sim/index.ts';
import {createPawnAppearance} from '../src/sim/pawn-appearance.ts';
import {appearanceShape} from '../src/render/pawn-appearance-shape.ts';
import {asOldSchema,asNumberOnly} from './scenarios/old-schema.ts';

test('Core Astropolitan and Corunan tables retain known endpoints and exact draw counts',()=>{
 for(const [tribal,first,last,lastBeard] of [[false,'Lackland','Mohawk','Wizard'],[true,'ShaveTopBraid','ScorpionTail','Urist']] as const){
  for(const [value,hair,beard] of [[0,first,'NoBeard'],[1,last,lastBeard]] as const){
   let draws=0;
   const random={value:()=>{draws++;return value;}};
   expect(drawStartingStyles448(random,'female',tribal)).toEqual({hair,beard:'NoBeard'});
   expect(draws).toBe(1);
   expect(drawStartingStyles448(random,'male',tribal)).toEqual({hair,beard});
   expect(draws).toBe(3);
  }
 }
});

test('Corunan styles keep their saved identities and render through the existing shape tables',()=>{
 const w=createWorld(71,16,16),pawn=w.pawns[0]!;
 pawn.appearance=createPawnAppearance(1,pawn.id,pawn.name,'male');
 const original=serializeWorld(w);
 const legacy=asOldSchema(original,447);
 expect(serializeWorld(deserializeWorld(legacy))).toBe(asNumberOnly(original,447));
 for(const change of [{hair:'BraidedKnot'},{beard:'BeardCurly'}] as const){
  pawn.appearance={...pawn.appearance,...change};
  const saved=serializeWorld(w),loaded=deserializeWorld(saved).pawns[0]!.appearance!;
  expect(loaded).toEqual(pawn.appearance);
  expect(appearanceShape(loaded).every(Number.isFinite)).toBe(true);
  expect(()=>deserializeWorld(asOldSchema(saved,447))).toThrow(/Invalid version447 save:.*appearance\.(hair|beard): invalid/);
 }
});
