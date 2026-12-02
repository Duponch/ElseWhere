import {expect,test} from 'vitest';
import {drawStartingBiologicalYears446,drawStartingHumanAge446,drawStartingHumanBasics446,startingPawnRequest446,type StartingAgeRandom446} from '../src/sim/starting-candidate-age-446.ts';
import {createStartingCandidateRoster,materializeStartingCandidate,previewStartingCandidate,rerollStartingCandidateForRoster,startingPartyMissingWork} from '../src/sim/starting-candidates.ts';
import {classicStartCount436,type ClassicScenarioSelection436} from '../src/sim/classic-start-436.ts';
import {HUMAN_YEAR_TICKS,validHumanAge} from '../src/sim/human-age.ts';
import {WorldGenerationRandom,combineWorldSeed} from '../src/sim/world-generation-random.ts';
import {MALNUTRITION_UNIT} from '../src/sim/malnutrition.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';

const scenarios:readonly ClassicScenarioSelection436[]=['crashlanded','lost-tribe','rich-explorer','naked-brutality'];
test('Core-only requests use actual player PawnKinds and preserve the default starter permissions',()=>{
 for(const scenario of scenarios){
  const request=startingPawnRequest446(scenario);
  expect(request.kind).toBe(scenario==='lost-tribe'?'Tribesperson':'Colonist');
  expect(request).toMatchObject({context:'PlayerStarter',mustBeCapableOfViolence:false,colonistRelationChanceFactor:20,
   allowPregnant:true,allowAddictions:true,certainlyBeenInCryptosleep:false,allowDead:false,allowDowned:false,
   developmentalStage:'Adult',forcedXenotype:null,excludeBiologicalAgeRange:null});
  expect(startingPawnRequest446(scenario,true).mustBeCapableOfViolence).toBe(true);
 }
});

test('the human curve samples both sloped and flat segments with two float draws',()=>{
 const calls:[number,number][]=[],values=[3000,0];
 const random={float:(min:number,max:number)=>{calls.push([min,max]);return values.shift()!;}};
 expect(drawStartingBiologicalYears446(random)).toBe(30);
 expect(calls).toEqual([[0,9220],[0,100]]);
 // First segment: area 50 gives offset .5; a high proposal reflects it to 1.5.
 expect(drawStartingBiologicalYears446({float:(()=>{const v=[50,40];return ()=>v.shift()!;})()})).toBe(15.5);
});

function ageRandom(values:number[],integerResult:number):StartingAgeRandom446&{calls:string[]} {
 const calls:string[]=[];let floats=0;
 return {calls,float:(min,max)=>{calls.push(`float:${min}:${max}`);return floats++===0?3000:0;},
  value:()=>{calls.push('value');return values.shift()!;},integer:(min,max)=>{calls.push(`integer:${min}:${max}`);return integerResult;}};
}
test('chronological age consumes the kind chance and the exact integer cryptosleep branch',()=>{
 const tribal=ageRandom([.1],0),age=drawStartingHumanAge446(tribal,'lost-tribe');
 expect(age).toEqual({biologicalTicks:30*HUMAN_YEAR_TICKS,chronologicalTicks:30*HUMAN_YEAR_TICKS});
 expect(tribal.calls).toEqual(['float:0:9220','float:0:100','value']);
 for(const [branch,integer,bounds] of [[.5,17,'0:100'],[.8,280,'100:1000'],[.99,3000,'1000:3444']] as const){
  const random=ageRandom([.1,branch],integer),result=drawStartingHumanAge446(random,'crashlanded');
  expect(result.chronologicalTicks-result.biologicalTicks).toBe(integer*HUMAN_YEAR_TICKS);
  expect(random.calls.at(-1)).toBe('integer:'+bounds);
 }
 const later=ageRandom([.1,.99],3000);drawStartingHumanAge446(later,'crashlanded',5507);
 expect(later.calls.at(-1)).toBe('integer:1000:3451');
});

test('the Human request consumes the sex draw before the biological and chronological age draws',()=>{
 const random=ageRandom([.5,.1],0),birth=drawStartingHumanBasics446(random,'lost-tribe');
 expect(birth.sex).toBe('female');expect(birth.age.biologicalTicks).toBe(30*HUMAN_YEAR_TICKS);
 expect(random.calls).toEqual(['value','float:0:9220','float:0:100','value']);
});

test('new candidates use the Core curve, preserve tribal chronological age and retain historical births',()=>{
 let young=false;
 for(let index=0;index<96;index++){
  const descriptor={serial:index%8+1,generation:Math.floor(index/8)},seed=Math.imul(index+1,0x9e3779b1)>>>0;
  const pawn=previewStartingCandidate(seed,descriptor,SCHEMA_VERSION,'lost-tribe'),old=previewStartingCandidate(seed,descriptor,445,'lost-tribe');
  expect(validHumanAge(pawn.age,SCHEMA_VERSION)).toBe(true);expect(validHumanAge(old.age,445)).toBe(true);
  expect(pawn.age!.biologicalTicks).toBeGreaterThanOrEqual(14*HUMAN_YEAR_TICKS);
  expect(pawn.age!.biologicalTicks).toBeLessThanOrEqual(100*HUMAN_YEAR_TICKS);
  expect(pawn.age!.chronologicalTicks).toBe(pawn.age!.biologicalTicks);
  expect(old.age!.biologicalTicks).toBeGreaterThanOrEqual(18*HUMAN_YEAR_TICKS);
  young ||= pawn.age!.biologicalTicks<18*HUMAN_YEAR_TICKS;
  const {mental:_mental,...materialized}=materializeStartingCandidate(seed,descriptor,900,2,3,SCHEMA_VERSION,'lost-tribe');
  expect(materialized).toEqual({...pawn,id:900,x:2,z:3});
 }
 expect(young).toBe(true);
});

test('tribal post-generation chance is consumed before the food-level modifier',()=>{
 const seed=343017,descriptor={serial:2,generation:5},random=new WorldGenerationRandom(combineWorldSeed(seed,combineWorldSeed(descriptor.serial,descriptor.generation)));
 const hasMalnutrition=random.value()<.5,severity=hasMalnutrition?Math.round(random.float(.2,.4)*MALNUTRITION_UNIT):undefined;
 random.value();const hunger=random.float(0,.1)*100;
 const pawn=previewStartingCandidate(seed,descriptor,SCHEMA_VERSION,'lost-tribe');
 expect(pawn.health?.malnutrition).toBe(severity);expect(pawn.hunger).toBe(hunger);
});

test('the chooser checks all and only the selected number of people for each scenario',()=>{
 for(const scenario of scenarios){
  const seed=343017,roster=createStartingCandidateRoster(seed,{scenario}),count=classicStartCount436(scenario);
  expect(roster).toHaveLength(8);
  expect(startingPartyMissingWork(seed,roster.slice(0,count),scenario)).toEqual([]);
  expect(roster.slice(count).every(d=>d.generation===0)).toBe(true);
  const rerolled=rerollStartingCandidateForRoster(seed,roster,8,{scenario});
  expect(rerolled.slice(0,7)).toEqual(roster.slice(0,7));
  expect(rerolled[7]!.generation).toBe(roster[7]!.generation+1);
 }
});
