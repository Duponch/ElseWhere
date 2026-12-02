import {expect,test} from 'vitest';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {createStartingCandidateRoster,materializeStartingCandidate,previewStartingCandidate,rerollStartingCandidateForRoster,STARTING_CANDIDATE_NAMES,validStartingCandidateDescriptor} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256,validStartingOriginalRequest256} from '../src/sim/starting-original-request-256.ts';
import {constructDeliveredStartingOriginalRoster256} from '../src/sim/starting-original-roster-256.ts';
import type {WorldFactionRegistry256} from '../src/sim/world-faction-state.ts';
import {drawStartingCandidate447} from '../src/sim/starting-candidate-birth-447.ts';
import {drawStartingShuffledBackground447,drawStartingTraits447,type StartingBirthRandom447} from '../src/sim/starting-bio-traits-447.ts';
import {FACTION_BACKSTORY_FILTERS_370} from '../src/sim/core-backstory-draw-370.ts';
import {CORE_BACKSTORIES_370,coreBackstoryBody370,isCoreBackstoryId370} from '../src/sim/core-backstories-370.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {coreSkillRecords372} from '../src/sim/skill-generation-372.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {classicStartCount436,type ClassicScenarioSelection436} from '../src/sim/classic-start-436.ts';

const scenarios:readonly ClassicScenarioSelection436[]=['crashlanded','lost-tribe','rich-explorer','naked-brutality'];
function birthEnd(seed:number,counter:number,serial:number,scenario:ClassicScenarioSelection436):number {
 const random=WorldGenerationRandom.fromState({seed,counter});
 drawStartingCandidate447(random,serial,scenario,STARTING_CANDIDATE_NAMES);return random.state.counter;
}
test('all four starting choosers capture consecutive private stream boundaries before reserves',()=>{
 for(const scenario of scenarios){
  const seed=343017,roster=createStartingCandidateRoster(seed,{scenario},SCHEMA_VERSION),count=classicStartCount436(scenario);
  expect(roster).toHaveLength(8);
  const counters=roster.map(descriptor=>descriptor.birthCounter447!);
  expect(counters.every(Number.isSafeInteger)).toBe(true);expect(new Set(counters).size).toBe(8);
  for(let index=0;index<7;index++)expect(birthEnd(seed,counters[index]!,index+1,scenario)).toBe(counters[index+1]);
  expect(roster.slice(count).every(descriptor=>descriptor.generation===0)).toBe(true);
  const request=startingOriginalRequestFromRoster256(seed,roster,scenario);
  expect(validStartingOriginalRequest256(request)).toBe(true);
 }
});
test('UI rerolls consume beyond every existing birth and leave other actual people unchanged',()=>{
 for(const scenario of scenarios){
  const seed=912,roster=createStartingCandidateRoster(seed,{scenario},SCHEMA_VERSION),before=structuredClone(roster);
  const frontier=Math.max(...roster.map(descriptor=>birthEnd(seed,descriptor.birthCounter447!,descriptor.serial,scenario)));
  // A selected entry, rather than the last reserve, exposes boundary reuse.
  const renewed=rerollStartingCandidateForRoster(seed,roster,1,{scenario});
  expect(renewed[0]!.birthCounter447).toBeGreaterThanOrEqual(frontier);
  expect(renewed[0]!.generation).toBeGreaterThan(roster[0]!.generation);
  expect(renewed.slice(1)).toEqual(roster.slice(1));expect(roster).toEqual(before);
  for(let index=1;index<8;index++)expect(previewStartingCandidate(seed,renewed[index]!,SCHEMA_VERSION,scenario)).toEqual(previewStartingCandidate(seed,roster[index]!,SCHEMA_VERSION,scenario));
  const next=rerollStartingCandidateForRoster(seed,renewed,2,{scenario});
  expect(next[1]!.birthCounter447).toBeGreaterThanOrEqual(birthEnd(seed,renewed[0]!.birthCounter447!,1,scenario));
 }
});
test('captured previews survive chooser reorder, renames, allocation and independent rereads',()=>{
 const seed=81337,roster=createStartingCandidateRoster(seed,{},SCHEMA_VERSION),descriptor=roster[6]!;
 const pawn=previewStartingCandidate(seed,descriptor,SCHEMA_VERSION),renamed=previewStartingCandidate(seed,{...descriptor,nameOverride:'Camille des Aulnes'},SCHEMA_VERSION);
 expect(renamed).toEqual({...pawn,name:'Camille des Aulnes'});
 const materialized=materializeStartingCandidate(seed,descriptor,900,2,3,SCHEMA_VERSION);
 const {mental:_mental,...identity}=materialized;expect(identity).toEqual({...pawn,id:900,x:2,z:3});
 renamed.skills.medicine.level=20;renamed.age!.biologicalTicks++;
 expect(previewStartingCandidate(seed,descriptor,SCHEMA_VERSION)).toEqual(pawn);
 const moved=[roster[6]!,...roster.filter((_,index)=>index!==6)];
 expect(startingOriginalRequestFromRoster256(seed,moved).selected[0]).toEqual(descriptor);
});
test('a captured boundary cannot be forged independently between selected identities and the roster',()=>{
 const seed=343017,roster=createStartingCandidateRoster(seed,{},SCHEMA_VERSION),request=startingOriginalRequestFromRoster256(seed,roster);
 // selected and roster intentionally reference the same entries. A clone
 // preserves that graph: detach the selected row to forge only one boundary.
 const altered=structuredClone(request);
 altered.selected[0]={...altered.selected[0]!,birthCounter447:altered.selected[0]!.birthCounter447!+1};
 expect(altered.roster[0]!.birthCounter447).toBe(request.roster[0]!.birthCounter447);
 expect(validStartingOriginalRequest256(altered)).toBe(false);
 const duplicate=structuredClone(request);duplicate.roster[7]!.birthCounter447=duplicate.roster[6]!.birthCounter447;
 expect(validStartingOriginalRequest256(duplicate)).toBe(false);
 const mixed=structuredClone(request);delete mixed.roster[7]!.birthCounter447;
 expect(validStartingOriginalRequest256(mixed)).toBe(false);
 expect(()=>rerollStartingCandidateForRoster(seed,mixed.roster,1)).toThrow(/huit/);
 for(const value of [-1,.5,4294967296,NaN])expect(validStartingCandidateDescriptor({...roster[0]!,birthCounter447:value})).toBe(false);
 let reads=0;const accessor=Object.defineProperty({...roster[0]!},'birthCounter447',{enumerable:true,get(){reads++;throw Error('not data');}});
 expect(validStartingCandidateDescriptor(accessor)).toBe(false);expect(reads).toBe(0);
 expect(()=>previewStartingCandidate(seed,roster[0]!,446)).toThrow(/ancien/);
});
test('materialization rejects distinct but overlapping birth intervals before allocating any owner',()=>{
 const seed=343017,roster=createStartingCandidateRoster(seed,{},SCHEMA_VERSION),request=startingOriginalRequestFromRoster256(seed,roster);
 request.roster[7]!.birthCounter447=request.roster[6]!.birthCounter447!+1;
 expect(validStartingOriginalRequest256(request)).toBe(true);
 const factions:WorldFactionRegistry256={revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:11,nextFactionId:12,nextSettlementId:1,factions:[{id:11,def:'PlayerColony',hidden:false,name:'Prepared actual player',randomKey:1,colorFromSpectrum:0,leaderOwnerId:null}],relations:[],settlements:[],leaders:[]};
 const before=structuredClone(factions);
 expect(()=>constructDeliveredStartingOriginalRoster256(request,{version:SCHEMA_VERSION,nextId:1007,factions,knownPeople:new Map(),knownThingIds:new Set(),context:{seed:123,width:250,height:250},absoluteCore:3600000})).toThrow(/overlap/);
 expect(factions).toEqual(before);
});
test('a historical roster validates its own interval lengths before later style draws',()=>{
 const seed=343017,version=447,descriptors=createStartingCandidateRoster(seed,{},version);
 const request=startingOriginalRequestFromRoster256(seed,descriptors);
 const factions:WorldFactionRegistry256={revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:11,nextFactionId:12,nextSettlementId:1,factions:[{id:11,def:'PlayerColony',hidden:false,name:'Prepared actual player',randomKey:1,colorFromSpectrum:0,leaderOwnerId:null}],relations:[],settlements:[],leaders:[]};
 const originals=constructDeliveredStartingOriginalRoster256(request,{version,nextId:1007,factions,knownPeople:new Map(),knownThingIds:new Set(),context:{seed:123,width:250,height:250},absoluteCore:3600000});
 expect(originals.all.map(entry=>entry.pawn.appearance)).toEqual(descriptors.map(entry=>previewStartingCandidate(seed,entry,version).appearance));
});
test('the shuffled biography sampler interleaves twenty integer proposals and nineteen reservoir draws',()=>{
 const calls:string[]=[];
 const random:StartingBirthRandom447={integer:(min,max)=>{calls.push(`integer:${min}:${max}`);return min;},value:()=>{calls.push('value');return 0;},float:(min,max)=>{calls.push(`float:${min}:${max}`);return min;}};
 const background=drawStartingShuffledBackground447(random,16*HUMAN_YEAR_TICKS,FACTION_BACKSTORY_FILTERS_370.PlayerTribe!);
 expect(isCoreBackstoryId370(background.childhood)).toBe(true);expect(background.adulthood).toBeUndefined();
 expect(calls.filter(call=>call.startsWith('integer:'))).toHaveLength(20);
 expect(calls.filter(call=>call.startsWith('float:'))).toHaveLength(19);
 expect(calls).not.toContain('value');expect(calls[0]).toMatch(/^integer/);expect(calls[1]).toMatch(/^integer/);expect(calls[2]).toMatch(/^float/);
});
test('newborn starter skills use the actual integer channel and preserve the historical channel when absent',()=>{
 const integers:[number,number][]=[],birth={ageYears:30,background:{childhood:'MedievalSlave49' as const},traits:[]};
 const skills=coreSkillRecords372({...birth,draw:()=>.5,integer:(min,max)=>{integers.push([min,max]);return min;}},-1);
 expect(integers).toHaveLength(11);expect(integers.every(([min,max])=>min===0&&max===5)).toBe(true);
 // Medicine has no background gain, age multiplier or trait gain in this
 // preparation. The integer channel's zero remains zero through the curves.
 expect(skills.medicine.level).toBe(0);
 const historical=coreSkillRecords372({...birth,draw:()=>.5},-1);expect(historical.medicine.level).toBe(2);
});
test('single-degree sexuality consumes no integer random value after the weighted choice',()=>{
 const random=new WorldGenerationRandom(9617),before=random.state.counter;
 // Below the first trait birthday only count + sexuality weight are read.
 const traits=drawStartingTraits447(random,'male',6,{childhood:'MedievalSlave49'});
 expect(random.state.counter-before).toBe(2);expect(traits.every(id=>['gay','bisexual','asexual'].includes(id))).toBe(true);
});
test('starter needs and adulthood body types are the actual generated fields',()=>{
 for(const scenario of scenarios)for(const descriptor of createStartingCandidateRoster(81337,{scenario},SCHEMA_VERSION)){
  const pawn=previewStartingCandidate(81337,descriptor,SCHEMA_VERSION,scenario);
  expect(pawn.rest).toBeGreaterThanOrEqual(90);expect(pawn.rest).toBeLessThanOrEqual(100);
  expect(pawn.mood).toBe(50);expect(pawn.comfort).toBe(50);expect(pawn.beauty).toBe(50);
  if(scenario==='lost-tribe'){expect(pawn.hunger).toBeGreaterThanOrEqual(0);expect(pawn.hunger).toBeLessThanOrEqual(10);}
  else expect(pawn.hunger).toBe(80);
  const adult=pawn.background?.adulthood;if(adult&&isCoreBackstoryId370(adult))expect(pawn.appearance!.bodyType).toBe(coreBackstoryBody370(CORE_BACKSTORIES_370[adult],pawn.appearance!.sex));
 }
});
