import {afterEach,expect,test,vi} from 'vitest';
import {selectStartingHead447} from '../src/sim/starting-head-447.ts';
import * as headSelection from '../src/sim/starting-head-447.ts';
import {HEAD_TYPES} from '../src/sim/pawn-appearance.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {drawStartingCandidate447} from '../src/sim/starting-candidate-birth-447.ts';
import {drawStartingHumanBasics446} from '../src/sim/starting-candidate-age-446.ts';
import {createStartingCandidateRoster,materializeStartingCandidate,previewStartingCandidate,STARTING_CANDIDATE_NAMES} from '../src/sim/starting-candidates.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';

afterEach(()=>vi.restoreAllMocks());

test('Core heads retain installed XML definition order and the seeded reservoir results',()=>{
 const suffixes=['AverageNormal','AveragePointy','AverageWide','NarrowNormal','NarrowPointy','NarrowWide'];
 expect(HEAD_TYPES.map(head=>head.id)).toEqual(['Male','Female'].flatMap(sex=>suffixes.map(suffix=>`${sex}_${suffix}`)));
 // Independent uint32 big-integer Murmur mixing + float32 calculation,
 // reservoir over the installed six unit weights (not a single list draw).
 const vectors=[[1,'AveragePointy'],[2,'AveragePointy'],[3,'AverageWide'],[7,'NarrowPointy'],[8,'AveragePointy'],[42,'NarrowPointy'],[903,'NarrowNormal'],[2147483647,'NarrowNormal']] as const;
 for(const [identity,suffix] of vectors){
  expect(selectStartingHead447(identity,'male')).toBe(`Male_${suffix}`);
  expect(selectStartingHead447(identity,'female')).toBe(`Female_${suffix}`);
 }
});

test('head selection makes five private float proposals, leaving the caller stream intact',()=>{
 const random=new WorldGenerationRandom(750);random.value();random.integer(0,100);
 const before=random.state,draws=vi.spyOn(WorldGenerationRandom.prototype,'float');
 expect(selectStartingHead447(42,'female')).toBe('Female_NarrowPointy');
 expect(draws.mock.calls).toEqual([[0,2],[0,3],[0,4],[0,5],[0,6]]);
 expect(random.state).toEqual(before);
 for(const identity of [0,-1,.5,2147483648,NaN])expect(()=>selectStartingHead447(identity,'male')).toThrow(/identity/);
});

test('the real head call occurs after initial needs and before the biography without advancing that frontier',()=>{
 const random=WorldGenerationRandom.fromState({seed:81337,counter:231}),expected=WorldGenerationRandom.fromState(random.state);
 expected.float(.9,1);expected.float(.9,1);expected.float(.5,.6);expected.float(.5,.6);
 const basics=drawStartingHumanBasics446(expected,'crashlanded');expected.integer(20,41);expected.float(.9,1);expected.float(.5,.6);
 const original=headSelection.selectStartingHead447,observed:{counter:number;identity:number;sex:string}[]=[];
 vi.spyOn(headSelection,'selectStartingHead447').mockImplementation((identity,sex)=>{
  const before=random.state;observed.push({counter:before.counter,identity,sex});
  const result=original(identity,sex);expect(random.state).toEqual(before);return result;
 });
 const pawn=drawStartingCandidate447(random,42,'crashlanded',STARTING_CANDIDATE_NAMES);
 expect(observed).toEqual([{counter:expected.state.counter,identity:42,sex:basics.sex}]);
 expect(pawn.appearance!.headType).toBe(`${basics.sex==='male'?'Male':'Female'}_NarrowPointy`);
});

test('the chooser identity seeds its head and final allocation preserves the advertised portrait',()=>{
 const seed=343017;
 for(const descriptor of createStartingCandidateRoster(seed,{},SCHEMA_VERSION)){
  const preview=previewStartingCandidate(seed,descriptor,SCHEMA_VERSION),sex=preview.appearance!.sex;
  expect(preview.appearance!.headType).toBe(selectStartingHead447(descriptor.serial,sex));
  const renamed=previewStartingCandidate(seed,{...descriptor,nameOverride:'Identité conservée'},SCHEMA_VERSION);
  const allocated=materializeStartingCandidate(seed,descriptor,900+descriptor.serial,2,3,SCHEMA_VERSION);
  expect(renamed.appearance).toEqual(preview.appearance);expect(allocated.appearance).toEqual(preview.appearance);
 }
});
