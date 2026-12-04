import {expect,it} from 'vitest';
import {captureStartingWorldNames491,freezeStartingWorldNames491,startingWorldNameUsed491,startingWorldNickUsed491,startingWorldWordUsed491,validStartingWorldNames491,type StartingWorldName491} from '../src/sim/starting-world-names-491.ts';
import {drawStartingShuffledName,startingNameContext,validStartingNameContext,type StartingNameTriple} from '../src/sim/starting-name-bank.ts';
import {createStartingCandidateRoster,previewStartingCandidate,rerollStartingCandidateForRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256,validStartingOriginalRequest256} from '../src/sim/starting-original-request-256.ts';
import {drawStartingCandidate447} from '../src/sim/starting-candidate-birth-447.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import type {Pawn} from '../src/sim/types.ts';
import {handMadeStartingNames} from './helpers/hand-made-starting-names.ts';

it('keeps actual native triples and original single names without deriving components from a label',()=>{
 const people=[{id:13,name:'Unsplit Leader'},{id:18,name:'Mara Val',nativeHuman:{name:{first:'Mara',nick:'Mara',last:'Val',nickSet:true}}}] as unknown as Pawn[];
 const receipt=captureStartingWorldNames491(people);
 expect(receipt).toEqual([{ownerId:13,kind:'single',value:'Unsplit Leader'},{ownerId:18,kind:'triple',name:{first:'Mara',nick:'Mara',last:'Val'}}]);
 people[0]!.name='Changed';(people[1]!.nativeHuman!.name as {first:string}).first='Changed';
 expect(receipt[0]).toMatchObject({value:'Unsplit Leader'});expect(receipt[1]).toMatchObject({name:{first:'Mara'}});
 expect(Object.isFrozen(receipt)).toBe(true);expect(Object.isFrozen(receipt[1]!.kind==='triple'&&receipt[1]!.name)).toBe(true);
});

it('uses the complete typed owners for Core word, nickname and solid-name equality',()=>{
 const names:StartingWorldName491[]=[{ownerId:1,kind:'single',value:'Nacre'},{ownerId:2,kind:'triple',name:{first:'Mara',nick:'Lierre',last:'Val'}}];
 expect(startingWorldWordUsed491('Mara',names)).toBe(true);expect(startingWorldWordUsed491('Nacre',names)).toBe(true);expect(startingWorldWordUsed491('nacre',names)).toBe(false);
 expect(startingWorldNickUsed491('Nacre',names)).toBe(false);expect(startingWorldNickUsed491('Lierre',names)).toBe(true);
 expect(startingWorldNameUsed491({first:'Autre',nick:'Nacre',last:'Nom'},names)).toBe(true);
 expect(startingWorldNameUsed491({first:'Mara',nick:'Autre',last:'Val'},names)).toBe(true);
 expect(startingWorldNameUsed491({first:'Nacre',nick:'Autre',last:'Nom'},names)).toBe(false);
 const malformed=structuredClone(names);malformed[1]={...malformed[1]!,ownerId:1};expect(validStartingWorldNames491(malformed)).toBe(false);
 let reads=0;const accessor=Object.defineProperty({...names[0]},'value',{enumerable:true,get(){reads++;throw Error('accessor');}});
 expect(validStartingWorldNames491([accessor])).toBe(false);expect(reads).toBe(0);
 const ownerAccessor=Object.defineProperty({...names[0]},'ownerId',{enumerable:true,get(){reads++;throw Error('accessor');}});
 expect(validStartingWorldNames491([ownerAccessor])).toBe(false);expect(reads).toBe(0);
});

it('rejects a used world word before choosing a first name without treating a single name as a shuffled nickname',()=>{
 const bank={...handMadeStartingNames(),firstMale:['Nacre','Mara'],last:['Val'],nickMale:['Lierre'],nickFemale:['Lierre'],nickUnisex:['Lierre']};
 const context=startingNameContext(bank,[],[],[],undefined,[],[{ownerId:50,kind:'single',value:'Nacre'}]);
 const integers=[0,1,0];let cursor=0;
 const random={integer:()=>integers[cursor++]!,value:()=>.9};
 expect(drawStartingShuffledName(random,'male',context)).toEqual({first:'Mara',nick:'Val',last:'Val'});expect(cursor).toBe(3);
});

it('preserves the historical candidate stream when a request carries a newer world registry',()=>{
 const seed=81337,bank=handMadeStartingNames(),plain=startingNameContext(bank,[],[]);
 let triple:StartingNameTriple|undefined;
 const old=drawStartingCandidate447(new WorldGenerationRandom(seed),1,'crashlanded',[],489,plain,found=>{triple=found;});
 expect(triple?.nick).toBeTruthy();
 const future=startingNameContext(bank,[],[],[],undefined,[],[{ownerId:400,kind:'triple',name:triple!}]);
 expect(drawStartingCandidate447(new WorldGenerationRandom(seed),1,'crashlanded',[],489,future)).toEqual(old);
});

it.each(['crashlanded','lost-tribe','rich-explorer','naked-brutality'] as const)('captures the prior world owners for %s and retains them across reorder, rename, reroll and request cloning',scenario=>{
 const seed=81337,bank=handMadeStartingNames(),before=createStartingCandidateRoster(seed,{scenario,startingNames:bank});
 const first=before[0]!,generated:{name?:{first:string;nick:string;last:string}}={};
 drawStartingCandidate447(WorldGenerationRandom.fromState({seed,counter:first.birthCounter447!}),first.serial,scenario,[],undefined,first.nameContext,name=>{generated.name=name;});
 const worldNames:StartingWorldName491[]=[{ownerId:400,kind:'triple',name:generated.name!},...Array.from({length:11},(_,i)=>({ownerId:401+i,kind:'single' as const,value:`Prior ${i}`}))];
 const roster=createStartingCandidateRoster(seed,{scenario,startingNames:bank,worldNames491:worldNames});
 expect(roster.every(row=>row.nameContext?.worldNames491?.length===12)).toBe(true);
 expect(previewStartingCandidate(seed,roster[0]!,undefined,scenario).name).not.toBe(previewStartingCandidate(seed,before[0]!,undefined,scenario).name);
 const retained=roster.map(row=>previewStartingCandidate(seed,row,undefined,scenario));
 worldNames[0]={ownerId:400,kind:'triple',name:{...generated.name!,first:'Changed'}};
 const reordered=[...roster].reverse().map(row=>({...row}));reordered[1]!.nameOverride='Nom choisi';
 const renewed=rerollStartingCandidateForRoster(seed,reordered,reordered[0]!.serial,{scenario});
 expect(renewed[0]!.nameContext!.worldNames491).toEqual(roster[0]!.nameContext!.worldNames491);
 const request=structuredClone(startingOriginalRequestFromRoster256(seed,renewed,scenario));expect(validStartingOriginalRequest256(request)).toBe(true);
 expect(roster.map(row=>previewStartingCandidate(seed,row,undefined,scenario))).toEqual(retained);
 request.roster[7]={...request.roster[7]!,nameContext:structuredClone(request.roster[7]!.nameContext!)};
 (request.roster[7]!.nameContext!.worldNames491 as StartingWorldName491[]).pop();expect(validStartingOriginalRequest256(request)).toBe(false);
 const future=Object.defineProperty({...roster[0]!.nameContext},'worldNames491',{enumerable:true,value:undefined});expect(validStartingNameContext(future)).toBe(false);
 expect(freezeStartingWorldNames491([])).toEqual([]);
});
