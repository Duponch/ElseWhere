import {expect,test,vi} from 'vitest';
import {drawOriginRelation496,originRelationWeight496,createOriginRelation496,generateOriginRelations496,captureRepresentedOriginRelationships496,originRelatedIds496,ORIGIN_BLOOD_RELATIONS_496,STARTING_RETAINED_PARTNER_SCHEMA_517,type OriginPerson496,type OriginRelations496,type OriginRandom496} from '../src/sim/starting-origin-relations-496.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {HUMAN_YEAR_TICKS} from '../src/sim/human-age.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {drawStartingShuffledName} from '../src/sim/starting-name-bank.ts';
import {COMPLETE_DIRECT_RELATIONS_SCHEMA_499,relationshipLinkCompare} from '../src/sim/relationship-state.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {handMadeStartingNames} from './helpers/hand-made-starting-names.ts';
import {generateWorld} from '../src/sim/generation.ts';
import {deserializeWorld,serializeWorld} from '../src/sim/serialization.ts';
import {asOldSchema,asNumberOnly} from './scenarios/old-schema.ts';
import {STARTING_BOOK_SCHEMA_513} from '../src/sim/starting-books-513.ts';

const person=(id:number,years:number,sex:'male'|'female'='male',player=true):OriginPerson496=>{
 const pawn=startingPawn(id,'Personne '+id,0,0,0,50,123);
 pawn.age={biologicalTicks:years*HUMAN_YEAR_TICKS,chronologicalTicks:years*HUMAN_YEAR_TICKS};pawn.appearance!.sex=sex;delete pawn.health;
 return {pawn,factionId:player?1:2,player,tech:4,name:{first:'Personne'+id,nick:'Personne'+id,last:'Famille'+id}};
};
const request={factionId:1,player:true,tech:4,colonistFactor:20,allowGay:true,generateNonFamily:true,hostile:()=>false};
const noCreate={generateParent:()=>{throw Error('Une parenté existante suffit dans cet essai.');},birthName:()=>undefined};
test('Core considers a retained deceased partner before drawing a starting relationship',()=>{
 const existing=person(10,30,'female'),deceased=person(11,30),born=person(12,30);
 deceased.pawn.state='dead';
 const current={...request,version:STARTING_RETAINED_PARTNER_SCHEMA_517};
 const historical={...current,version:current.version-1};
 for(const kind of ['lover','fiance','spouse'] as const){
  const state:OriginRelations496={people:[existing,deceased],links:[{aId:10,bId:11,kind,recordedAt:0}]};
  expect(originRelationWeight496(state,born,existing,kind,historical)).toBeGreaterThan(0);
  expect(originRelationWeight496(state,born,existing,kind,current)).toBe(0);
  expect(originRelationWeight496(state,born,existing,'ex-lover',current)).toBe(originRelationWeight496(state,born,existing,'ex-lover',historical));
  const draw=recordedRandom([.99]);
  expect(drawOriginRelation496(state,born,[existing],[kind],current,draw)).toBeUndefined();
  expect(draw.integer).toHaveBeenCalledTimes(80);
  expect(draw.value).toHaveBeenCalledOnce();
 }
});
test('all starting-content schema steps migrate a neutral colony by number alone',()=>{
 const source=serializeWorld(generateWorld(224,24,24));
 for(let version=STARTING_BOOK_SCHEMA_513-1;version<STARTING_RETAINED_PARTNER_SCHEMA_517;version++){
  expect(serializeWorld(deserializeWorld(asOldSchema(source,version)))).toBe(asNumberOnly(source,version));
 }
});
function recordedRandom(values:number[],integerResult=0):OriginRandom496&{value:ReturnType<typeof vi.fn>;integer:ReturnType<typeof vi.fn>} {
 let index=0;
 return {value:vi.fn(()=>{if(index>=values.length)throw Error('Tirage inattendu');return values[index++]!;}),integer:vi.fn((min:number,max:number)=>Math.max(min,Math.min(max-1,integerResult))),float:()=>{throw Error('Tirage flottant inattendu');}};
}
test('a default Core relation draws forty independent person/definition samples before its own choice',()=>{
 const existing=person(10,48),born=person(11,18),state:OriginRelations496={people:[existing],links:[]};
 const random=recordedRandom([0]);
 expect(drawOriginRelation496(state,born,[existing],ORIGIN_BLOOD_RELATIONS_496,request,random)).toBeUndefined();
 expect(random.integer).toHaveBeenCalledTimes(80);expect(random.value).toHaveBeenCalledOnce();
 for(let index=0;index<40;index++){
  expect(random.integer.mock.calls[index*2]).toEqual([0,1]);
  expect(random.integer.mock.calls[index*2+1]).toEqual([0,3]);
 }
});
test('a successful Core relation has a separate default draw and weighted draw, with the player request factor',()=>{
 const existing=person(10,48),born=person(11,18),state:OriginRelations496={people:[existing],links:[]};
 expect(originRelationWeight496(state,born,existing,'parent',request)).toBe(20);
 const random=recordedRandom([.99,0]);
 expect(drawOriginRelation496(state,born,[existing],ORIGIN_BLOOD_RELATIONS_496,request,random)).toEqual({person:existing,kind:'parent'});
 expect(random.value).toHaveBeenCalledTimes(2);
});
test('an empty World/temporary discovery consumes no relation draws; a zero-weight pool still draws the default',()=>{
 const born=person(11,18),state:OriginRelations496={people:[],links:[]},random=recordedRandom([]);
 generateOriginRelations496(state,born,request,random,noCreate);expect(random.integer).not.toHaveBeenCalled();expect(random.value).not.toHaveBeenCalled();
 const old=person(12,18),zero=recordedRandom([.99]);
 expect(drawOriginRelation496({people:[old],links:[]},born,[old],['parent'],request,zero)).toBeUndefined();
 expect(zero.value).toHaveBeenCalledOnce();expect(zero.integer).toHaveBeenCalledTimes(80);
});
test('Sibling creates the actual missing mother then father, shares both parents and leaves the children distinct',()=>{
 const existing=person(10,28),born=person(11,25),state:OriginRelations496={people:[existing,born],links:[]};
 const calls:{sex:string;id:number;lastName:string|undefined}[]=[],random=new WorldGenerationRandom(398);
 let next=100;
 createOriginRelation496(state,born,{person:existing,kind:'sibling'},random,{
  generateParent(input){
   const made=person(next++,input.biologicalYears,input.sex,false);
   made.pawn.age!.chronologicalTicks=input.chronologicalYears*HUMAN_YEAR_TICKS;
   calls.push({sex:input.sex,id:made.pawn.id,lastName:input.lastName});return made;
  },birthName:()=>undefined,
 });
 expect(calls.map(call=>[call.sex,call.id])).toEqual([['female',100],['male',101]]);
 expect(state.people.find(row=>row.pawn.id===100)?.pawn).not.toBe(state.people.find(row=>row.pawn.id===101)?.pawn);
 expect(state.links.filter(link=>link.kind==='parent')).toEqual([
  {kind:'parent',aId:10,bId:100,recordedAt:0},{kind:'parent',aId:11,bId:100,recordedAt:0},
  {kind:'parent',aId:10,bId:101,recordedAt:0},{kind:'parent',aId:11,bId:101,recordedAt:0},
 ]);
 expect(state.links.some(link=>link.kind==='sibling')).toBe(false);
});
test('a new spouse inherits eligible children by actual parent links, while a same-gender spouse skips the child lottery',()=>{
 const mother=person(10,47,'female'),child=person(11,18),father=person(12,48),state:OriginRelations496={people:[mother,child,father],links:[{kind:'parent',aId:11,bId:10,recordedAt:0}]};
 const random=recordedRandom([0],2);
 createOriginRelation496(state,father,{person:mother,kind:'spouse'},random,noCreate);
 expect(state.links).toContainEqual({kind:'parent',aId:11,bId:12,recordedAt:0});expect(random.value).toHaveBeenCalledOnce();
 const second=person(13,49,'female'),same=recordedRandom([],2);
 createOriginRelation496(state,second,{person:mother,kind:'spouse'},same,noCreate);
 expect(same.value).not.toHaveBeenCalled();expect(same.integer).toHaveBeenCalledOnce();
});
test('a drawn consanguine couple is retained from the exact direct-relations schema only',()=>{
 const father=person(10,48),child=person(11,18),state:OriginRelations496={people:[father,child],links:[{kind:'parent',aId:11,bId:10,recordedAt:0},{kind:'ex-lover',aId:10,bId:11,recordedAt:0}]};
 const captured=captureRepresentedOriginRelationships496(state,COMPLETE_DIRECT_RELATIONS_SCHEMA_499-1);
 expect(captured.relationships.links).toEqual([{kind:'parent',aId:11,bId:10,recordedAt:0}]);
 expect(captured.adaptations).toEqual([{kind:'ex-lover',aId:10,bId:11,reason:expect.stringMatching(/consanguin/)}]);
 expect(state.links).toHaveLength(2);
 expect(captureRepresentedOriginRelationships496(state,SCHEMA_VERSION)).toEqual({relationships:{links:state.links},adaptations:[]});
});
test('a renewed Core lover keeps the current and historical links at the persistent boundary',()=>{
 const first=person(10,48),second=person(11,45,'female'),state:OriginRelations496={people:[first,second],links:[{kind:'ex-lover',aId:10,bId:11,recordedAt:0},{kind:'lover',aId:10,bId:11,recordedAt:0}]};
 const captured=captureRepresentedOriginRelationships496(state,COMPLETE_DIRECT_RELATIONS_SCHEMA_499-1);
 expect(captured.relationships.links).toEqual([{kind:'lover',aId:10,bId:11,recordedAt:0}]);
 expect(captured.adaptations).toEqual([{kind:'ex-lover',aId:10,bId:11,reason:expect.stringMatching(/ancien lien/)}]);
 expect(state.links).toHaveLength(2);
 expect(captureRepresentedOriginRelationships496(state,SCHEMA_VERSION)).toEqual({relationships:{links:[...state.links].sort(relationshipLinkCompare)},adaptations:[]});
});
test('family discovery excludes an unrelated partner of a partner and includes a real parent-in-law',()=>{
 const one=person(10,48),two=person(11,45,'female'),third=person(12,44),parent=person(13,72);
 const state:OriginRelations496={people:[one,two,third,parent],links:[{kind:'spouse',aId:10,bId:11,recordedAt:0},{kind:'ex-lover',aId:11,bId:12,recordedAt:0},{kind:'parent',aId:11,bId:13,recordedAt:0}]};
 expect([...originRelatedIds496(state,10)]).toEqual([10,11,13]);
 expect([...originRelatedIds496(state,12)]).toEqual([12,11]);
});
test('a forced family name is used without drawing another surname from the shuffled bank',()=>{
 const random=recordedRandom([.99,.2]);
 const name=drawStartingShuffledName(random,'male',{bank:handMadeStartingNames(),usedWords:[],usedNicknames:[]},'Famille choisie');
 expect(name).toEqual({first:'Varo0',nick:'Varo0',last:'Famille choisie'});
 expect(random.integer.mock.calls).toEqual([[0,16]]);
});
