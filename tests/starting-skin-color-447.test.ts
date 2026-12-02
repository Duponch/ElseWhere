import {afterEach,expect,test,vi} from 'vitest';
import {drawStartingSkinColor447} from '../src/sim/starting-skin-color-447.ts';
import * as skinGeneration from '../src/sim/starting-skin-color-447.ts';
import * as hairGeneration from '../src/sim/starting-hair-color-447.ts';
import * as skillGeneration from '../src/sim/skill-generation-372.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {drawStartingCandidate447} from '../src/sim/starting-candidate-birth-447.ts';
import {STARTING_CANDIDATE_NAMES,createStartingCandidateRoster,materializeStartingCandidate,previewStartingCandidate} from '../src/sim/starting-candidates.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';

afterEach(()=>vi.restoreAllMocks());

test('all nine installed Core melanin thresholds select the exact existing RGB swatches',()=>{
 // Resolved minMelanin and RGB integers from GeneDefs_Endogenes.xml.
 const swatches=[[0,0xf2ede0],[.1,0xffefd5],[.25,0xffefc9],[.45,0xffefbd],[.58,0xf9dba5],[.63,0xf2c78c],[.75,0xe49e5a],[.83,0x825b30],[.9,0x634624]] as const;
 for(const [index,[threshold,color]] of swatches.entries()){
  const at=Math.fround(threshold),calls:string[]=[];
  expect(drawStartingSkinColor447({float:(min,max)=>{calls.push(`float:${min}:${max}`);return at;},integer:(min,max)=>{calls.push(`integer:${min}:${max}`);return min;}})).toBe(color);
  expect(calls).toEqual(['float:0:1','integer:0:1']);
  if(index){
   const bits=new Uint32Array(new Float32Array([at]).buffer);bits[0]=bits[0]!-1;
   const immediatelyBefore=new Float32Array(bits.buffer)[0]!;
   expect(drawStartingSkinColor447({float:()=>immediatelyBefore,integer:()=>0})).toBe(swatches[index-1]![1]);
  }
 }
 expect(drawStartingSkinColor447({float:()=>1,integer:()=>0})).toBe(0x634624);
});

test('the real singleton gene selector consumes the second draw on the same captured stream',()=>{
 const random=WorldGenerationRandom.fromState({seed:81337,counter:231}),reference=WorldGenerationRandom.fromState(random.state);
 reference.float(0,1);reference.integer(0,1);
 drawStartingSkinColor447(random);
 expect(random.state).toEqual(reference.state);expect(random.state.counter).toBe(233);
 expect(random.integerValue()).toBe(reference.integerValue());
});

test('the production melanin substep precedes hair colour and skills, consuming exactly its two verified draws',()=>{
 const random=WorldGenerationRandom.fromState({seed:343017,counter:112}),skin=skinGeneration.drawStartingSkinColor447,hair=hairGeneration.drawStartingHairColor447,skills=skillGeneration.coreSkillRecords372;
 const order:string[]=[];let endCounter:number|undefined;
 vi.spyOn(skinGeneration,'drawStartingSkinColor447').mockImplementation(stream=>{
  const before=random.state.counter;order.push('melanin');const result=skin(stream);endCounter=random.state.counter;
  expect(endCounter-before).toBe(2);return result;
 });
 vi.spyOn(hairGeneration,'drawStartingHairColor447').mockImplementation((stream,skinColor,age)=>{
  order.push('hair');expect(random.state.counter).toBe(endCounter);
  const result=hair(stream,skinColor,age);endCounter=random.state.counter;return result;
 });
 vi.spyOn(skillGeneration,'coreSkillRecords372').mockImplementation((birth,lastResetTick)=>{
  order.push('skills');expect(random.state.counter).toBe(endCounter);return skills(birth,lastResetTick);
 });
 const pawn=drawStartingCandidate447(random,1,'crashlanded',STARTING_CANDIDATE_NAMES);
 expect(order).toEqual(['melanin','hair','skills']);expect(pawn.appearance!.skinColor).toBeGreaterThan(0);
});

test('both player factions retain the advertised melanin across names and final allocation',()=>{
 for(const scenario of ['crashlanded','lost-tribe','rich-explorer','naked-brutality'] as const){
  const seed=343017,descriptor=createStartingCandidateRoster(seed,{scenario},SCHEMA_VERSION)[0]!;
  const preview=previewStartingCandidate(seed,descriptor,SCHEMA_VERSION,scenario);
  const renamed=previewStartingCandidate(seed,{...descriptor,nameOverride:'Même personne'},SCHEMA_VERSION,scenario);
  const materialized=materializeStartingCandidate(seed,descriptor,901,2,3,SCHEMA_VERSION,scenario);
  expect(renamed.appearance!.skinColor).toBe(preview.appearance!.skinColor);
  expect(materialized.appearance!.skinColor).toBe(preview.appearance!.skinColor);
 }
});
