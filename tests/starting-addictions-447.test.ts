import {afterEach,expect,test,vi} from 'vitest';
import {generateStartingAddictions447,STARTING_ADDICTION_CHEMICALS_447} from '../src/sim/starting-addictions-447.ts';
import * as addictions from '../src/sim/starting-addictions-447.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {createMedicalRecord} from '../src/sim/injury-state.ts';
import {validateMedicalRecord} from '../src/sim/injury-validation.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {drawStartingCandidate447} from '../src/sim/starting-candidate-birth-447.ts';
import {STARTING_CANDIDATE_NAMES} from '../src/sim/starting-candidates.ts';
import {SCHEMA_VERSION,type Pawn} from '../src/sim/types.ts';
import type {StartingBirthRandom447} from '../src/sim/starting-bio-traits-447.ts';

afterEach(()=>vi.restoreAllMocks());
function prepared():Pawn {const pawn=startingPawn(1,'Prepared starter',0,0,0,55);delete pawn.health;return pawn;}
const valid=(pawn:Pawn)=>expect(validateMedicalRecord(pawn.health,true,true,true,true,false,false,true,true,true,true,true,SCHEMA_VERSION,true)).toBeNull();
function scripted(values:number[],chosen=0,floats:number[]=[]):StartingBirthRandom447&{calls:string[]} {
 const calls:string[]=[];
 return {calls,value:()=>{calls.push('value');return values.shift()??1;},integer:(min,max)=>{calls.push(`integer:${min}:${max}`);return chosen;},float:(min,max)=>{calls.push(`float:${min}:${max}`);return Math.fround(floats.shift()??min);}};
}
test('starter addiction permissions, strict probability boundaries and teetotal abstention consume their real draws',()=>{
 const teetotal=prepared();teetotal.traits=['teetotaler'];const random=new WorldGenerationRandom(42),before=random.state;
 generateStartingAddictions447(teetotal,'crashlanded',random);expect(random.state).toEqual(before);expect(teetotal.health).toBeUndefined();
 for(const [scenario,chance] of [['crashlanded',.06],['rich-explorer',.06],['naked-brutality',.06],['lost-tribe',.05]] as const){
  const pawn=prepared(),draw=scripted([Math.fround(chance)]);
  generateStartingAddictions447(pawn,scenario,draw);expect(draw.calls).toEqual(['value']);expect(pawn.health).toBeUndefined();
 }
});
test('all reachable chemicals use installed order and the actual faction technology filter',()=>{
 expect(STARTING_ADDICTION_CHEMICALS_447).toEqual(['alcohol','ambrosia','go-juice','psychite','smokeleaf','wake-up']);
 for(const scenario of ['crashlanded','rich-explorer','naked-brutality','lost-tribe'] as const){
  const pool=scenario==='lost-tribe'?['alcohol','ambrosia','psychite','smokeleaf']:STARTING_ADDICTION_CHEMICALS_447;
  for(let index=0;index<pool.length;index++){
   const pawn=prepared(),draw=scripted([0,0,1,1,1],index);generateStartingAddictions447(pawn,scenario,draw);
   expect(draw.calls[1]).toBe(`integer:0:${pool.length}`);
   const chemical=pool[index]!;
   const addiction=chemical==='alcohol'?pawn.health!.alcohol!.addiction:chemical==='ambrosia'?pawn.health!.ambrosia382!.addiction:pawn.health!.drugs395!.addictions![chemical as 'go-juice'];
   expect(addiction).toMatchObject({severity:Math.fround(.6),need:Math.fround(.8)});valid(pawn);
   expect(pawn.health?.drugs395?.highs).toBeUndefined();expect(pawn.health?.drugs395?.taken).toBeUndefined();
   expect(pawn.health?.alcohol?.lastDoseTick??null).toBeNull();expect(pawn.health?.ambrosia382?.take383).toBeUndefined();
  }
 }
});
test('alcohol makes the real addiction, retained second need draw, tolerance and cirrhosis in Core order',()=>{
 const pawn=prepared(),draw=scripted([0,.7,.1,.4,.1,.6,1],0,[.76,.81,.91,.43]);
 generateStartingAddictions447(pawn,'crashlanded',draw);
 expect(draw.calls).toEqual(['value','integer:0:6','value','float:0.6:1','float:0.8:1','float:0.8:1','value','value','float:0.1:0.9','value','value','value']);
 expect(pawn.health!.alcohol).toEqual({bornAt:0,high:0,tolerance:Math.fround(.43),hangover:0,lastDoseTick:null,dosesToday:0,addiction:{severity:Math.fround(.76),need:Math.fround(.91)},cirrhosis:true});
 valid(pawn);
});
test('psychite events choose a real unmodified kidney, and a singleton anatomy consumes no organ draw',()=>{
 for(const missingLeft of [false,true]){
  const pawn=prepared();if(missingLeft){pawn.health=createMedicalRecord(0);pawn.health.missing.push({part:'left-kidney',bornAt:0,nonFresh:true});}
  const draw=scripted(missingLeft?[0,0,1,0,0,1]:[0,0,1,0,.9,0,1],3);
  generateStartingAddictions447(pawn,'crashlanded',draw);
  expect(pawn.health!.drugs395!.chemicalDamage397).toBe(4);valid(pawn);
  expect(draw.calls.filter(call=>call==='value')).toHaveLength(missingLeft?6:7);
 }
});
test('random addictions are distinct, capped at three and never synthesize Luciferium or dose receipts',()=>{
 const pawn=prepared(),calls:[number,number][]=[],draw:StartingBirthRandom447={value:()=>0,integer:(min,max)=>{calls.push([min,max]);return min;},float:min=>Math.fround(min)};
 generateStartingAddictions447(pawn,'crashlanded',draw);
 expect(calls).toEqual([[0,6],[0,5],[0,4]]);
 expect(pawn.health!.alcohol!.addiction).toBeDefined();expect(pawn.health!.ambrosia382!.addiction).toBeDefined();expect(pawn.health!.drugs395!.addictions?.['go-juice']).toBeDefined();
 expect(pawn.health!.drugs395!.addictions?.luciferium).toBeUndefined();valid(pawn);
});
test('the production constructor calls the addiction stage after complete skills and before tribal scenario modifiers',()=>{
 const random=new WorldGenerationRandom(81337),original=addictions.generateStartingAddictions447,seen:string[]=[];
 vi.spyOn(addictions,'generateStartingAddictions447').mockImplementation((pawn,scenario,stream)=>{
  expect(Object.keys(pawn.skills)).toHaveLength(13);expect(pawn.skills.medicine.xp).toBe(0);expect(pawn.hunger).toBe(80);
  expect(pawn.health?.malnutrition).toBeUndefined();seen.push(String(scenario));original(pawn,scenario,stream);
 });
 const pawn=drawStartingCandidate447(random,1,'lost-tribe',STARTING_CANDIDATE_NAMES);
 expect(seen).toEqual(['lost-tribe']);expect(pawn.hunger).toBeLessThanOrEqual(10);
});
