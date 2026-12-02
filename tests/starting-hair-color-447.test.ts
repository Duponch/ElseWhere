import {afterEach,expect,test,vi} from 'vitest';
import {drawStartingHairColor447} from '../src/sim/starting-hair-color-447.ts';
import * as hairGeneration from '../src/sim/starting-hair-color-447.ts';
import * as skinGeneration from '../src/sim/starting-skin-color-447.ts';
import * as skillGeneration from '../src/sim/skill-generation-372.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {drawStartingCandidate447} from '../src/sim/starting-candidate-birth-447.ts';
import {createStartingCandidateRoster,materializeStartingCandidate,previewStartingCandidate,STARTING_CANDIDATE_NAMES} from '../src/sim/starting-candidates.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';

afterEach(()=>vi.restoreAllMocks());
function scripted(values:readonly number[]){
 const pending=[...values],calls:string[]=[];
 return {calls,value:()=>{calls.push('value');if(!pending.length)throw Error('Unexpected colour draw');return Math.fround(pending.shift()!);},integer:(min:number,max:number)=>{calls.push(`integer:${min}:${max}`);return min;}};
}
test('hair selection uses the installed gene order, real singleton selector and zero variation for white/ink',()=>{
 const white=scripted([0]),ink=scripted([.007]);
 expect(drawStartingHairColor447(white,0xf2ede0,30)).toBe(0xfafafa);
 // The gene starts at25/255; Core clamps HSV value to .1 before RGB24.
 expect(drawStartingHairColor447(ink,0xf2ede0,30)).toBe(0x1a1a1a);
 expect(white.calls).toEqual(['value','integer:0:1']);expect(ink.calls).toEqual(white.calls);
 const mid=scripted([.2,.5]);expect(drawStartingHairColor447(mid,0xf2ede0,30)).toBe(0x4f4742);
 expect(mid.calls).toEqual(['value','integer:0:1','value']);
});
test('float XML bases are varied before RGB24 projection and HSV brightness is clamped',()=>{
 // The source .25 red component is NOT the old byte64 divided by255.
 expect(drawStartingHairColor447(scripted([.35,1]),0xf2ede0,30)).toBe(0x47392b);
 expect(drawStartingHairColor447(scripted([.2,0]),0xf2ede0,30)).toBe(0x463f3a);
 expect(drawStartingHairColor447(scripted([.2,1]),0xf2ede0,30)).toBe(0x59504a);
 // Purple's top channel exceeds1 under variation; HSV value clips at.98.
 expect(drawStartingHairColor447(scripted([.973,1]),0xf2ede0,30)).toBe(0xde71fa);
});
test('the actual melanin boundary suppresses both blonde genes without removing the other weights',()=>{
 expect(drawStartingHairColor447(scripted([.92,.5]),0xffefc9,30)).toBe(0xedca9c);
 expect(drawStartingHairColor447(scripted([.92,.5]),0xffefbd,30)).toBe(0x84532f);
});
test('greying starts after forty, keeps its direct probability draw and overrides the varied gene colour',()=>{
 const young=scripted([.2,.5]);expect(drawStartingHairColor447(young,0xf2ede0,40)).toBe(0x4f4742);expect(young.calls).toHaveLength(3);
 const grey=scripted([.2,.5,0,.5]);expect(drawStartingHairColor447(grey,0xf2ede0,55)).toBe(0xbfbfbf);expect(grey.calls).toHaveLength(5);
 const unchanged=scripted([.2,.5,1]);expect(drawStartingHairColor447(unchanged,0xf2ede0,55)).toBe(0x4f4742);expect(unchanged.calls).toHaveLength(4);
 // HasGreyHair uses Value < chance directly, even when SmootherStep is1.
 expect(drawStartingHairColor447(scripted([0,1]),0xf2ede0,75)).toBe(0xfafafa);
 expect(drawStartingHairColor447(scripted([0,0,0]),0xf2ede0,75)).toBe(0xa6a6a6);
});
test('the production constructor runs melanin then hair colour then skills on the same captured stream',()=>{
 const random=new WorldGenerationRandom(343017),order:string[]=[],skin=skinGeneration.drawStartingSkinColor447,hair=hairGeneration.drawStartingHairColor447,skills=skillGeneration.coreSkillRecords372;
 let skinColour:number|undefined,hairEnd:number|undefined;
 vi.spyOn(skinGeneration,'drawStartingSkinColor447').mockImplementation(stream=>{order.push('skin');skinColour=skin(stream);return skinColour;});
 vi.spyOn(hairGeneration,'drawStartingHairColor447').mockImplementation((stream,colour,age)=>{
  expect(stream).toBe(random);expect(colour).toBe(skinColour);order.push('hair');const result=hair(stream,colour,age);hairEnd=random.state.counter;return result;
 });
 vi.spyOn(skillGeneration,'coreSkillRecords372').mockImplementation((birth,last)=>{order.push('skills');expect(random.state.counter).toBe(hairEnd);return skills(birth,last);});
 drawStartingCandidate447(random,1,'crashlanded',STARTING_CANDIDATE_NAMES);expect(order).toEqual(['skin','hair','skills']);
});
test('the persistent RGB colour preserves every advertised person through rename and final allocation in all four scenarios',()=>{
 for(const scenario of ['crashlanded','lost-tribe','rich-explorer','naked-brutality'] as const){
  const seed=343017,descriptor=createStartingCandidateRoster(seed,{scenario},SCHEMA_VERSION)[0]!;
  const preview=previewStartingCandidate(seed,descriptor,SCHEMA_VERSION,scenario),renamed=previewStartingCandidate(seed,{...descriptor,nameOverride:'Même chevelure'},SCHEMA_VERSION,scenario);
  const pawn=materializeStartingCandidate(seed,descriptor,901,2,3,SCHEMA_VERSION,scenario);
  expect(renamed.appearance!.hairColor).toBe(preview.appearance!.hairColor);expect(pawn.appearance!.hairColor).toBe(preview.appearance!.hairColor);
 }
});
