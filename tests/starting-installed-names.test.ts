import {describe,expect,it} from 'vitest';
import {drawStartingShuffledName,freezeStartingNameBank,startingNameContext,validStartingNameBank,startingNameLabel} from '../src/sim/starting-name-bank';
import {readGameStartingNames} from '../src/import/rimworld/game-pawn-names';
import {readGameLoreFromHandle} from '../src/lore/game-lore-browser';
import {createRimWorldTexts} from '../src/lore/rimworld-texts';
import {fakeDirectory,handMadeRimWorld} from './helpers/hand-made-rimworld';
import {handMadeStartingNames,handMadeNameAssets} from './helpers/hand-made-starting-names';
import {createStartingCandidateRoster,previewStartingCandidate,rerollStartingCandidate,rerollStartingCandidateForRoster,validStartingCandidateDescriptor} from '../src/sim/starting-candidates';
import {constructDeliveredStartingOriginalRoster256} from '../src/sim/starting-original-roster-256';
import {startingOriginalRequestFromRoster256,validStartingOriginalRequest256} from '../src/sim/starting-original-request-256';
import {SCHEMA_VERSION} from '../src/sim/types';
import type {WorldFactionRegistry256} from '../src/sim/world-faction-state';

describe('installed shuffled names',()=>{
 it('reads all six actual TextAssets and keeps duplicate source probabilities, while a partial source stays unavailable',()=>{
  const bank={...handMadeStartingNames(),firstMale:['Varo','Varo','Liro']};
  expect(readGameStartingNames(handMadeNameAssets(bank))).toEqual(bank);
  const read=readGameStartingNames(handMadeNameAssets(bank))!;
  expect(Object.isFrozen(read)).toBe(true);expect(Object.isFrozen(read.firstMale)).toBe(true);
  expect(readGameStartingNames(handMadeNameAssets(bank,'last'))).toBeUndefined();
  let invoked=0;const accessor=Object.defineProperty({...bank},'last',{enumerable:true,get(){invoked++;throw Error('not data');}});
  expect(validStartingNameBank(accessor)).toBe(false);expect(invoked).toBe(0);
  const hole={...bank,last:new Array(1)};expect(validStartingNameBank(hole)).toBe(false);
  expect(validStartingNameBank({...bank,future:true})).toBe(false);
 });

 it('uses first, last, nickname chance, unisex chance and nickname integer in the Core branch order',()=>{
  const bank=freezeStartingNameBank(handMadeStartingNames()),calls:unknown[]=[];
  const ints=[1,2,1],values=[.1,.2];
  const random={integer:(min:number,max:number)=>{calls.push(['integer',min,max]);return ints.shift()!;},value:()=>{calls.push(['value']);return values.shift()!;}};
  const name=drawStartingShuffledName(random,'female',startingNameContext(bank,[],[]));
  expect(name).toEqual({first:'Lumi1',last:'Farn2',nick:'Toli'});
  expect(calls).toEqual([['integer',0,16],['integer',0,24],['value'],['value'],['integer',0,2]]);
  expect(startingNameLabel(name)).toBe('Lumi1 « Toli » Farn2');
  const sexValues=[.1,.9];
  expect(drawStartingShuffledName({integer:()=>0,value:()=>sexValues.shift()!},'female',startingNameContext(bank,[],[])).nick).toBe('Nela');
  const inheritedValues=[.9,.1];
  const inherited=drawStartingShuffledName({integer:()=>0,value:()=>inheritedValues.shift()!},'male',startingNameContext(bank,[],[]));
  expect(inherited.nick).toBe('Varo0');expect(startingNameLabel(inherited)).toBe('Varo0 Farn0');
 });

 it('retains the exact 51 word draws and 50 nickname attempts when every proposed name is already in use',()=>{
  const bank=freezeStartingNameBank(handMadeStartingNames());let integers=0,values=0;
  const context=startingNameContext(bank,['Varo0','Farn0'],['Varo0']);
  const name=drawStartingShuffledName({integer:()=>{integers++;return 0;},value:()=>values++%2===0?.9:.1},'male',context);
  expect(integers).toBe(102);expect(values).toBe(100);expect(name).toEqual({first:'Varo0',last:'Farn0',nick:'Varo0'});
 });

 it('reads through the existing chosen-installation handle and freezes only the next chooser catalogue',async()=>{
  const bank=handMadeStartingNames(),tree={...handMadeRimWorld(),RimWorldWin64_Data:{'resources.assets':handMadeNameAssets(bank)}};
  const directory=fakeDirectory('RimWorld',tree),writes:unknown[]=[];
  const result=await readGameLoreFromHandle(directory,'English');
  expect(result.startingNames).toEqual(bank);expect(directory.reads).toContain('RimWorldWin64_Data/resources.assets');
  const controller=createRimWorldTexts({picker:async()=>directory,store:{load:async()=>undefined,save:async value=>{writes.push(value);},clear:async()=>{writes.push('forget');}}});
  await controller.choose();expect(controller.startingNames?.()).toEqual(bank);expect(writes).toEqual([directory]);
  const roster=createStartingCandidateRoster(81337,{startingNames:controller.startingNames!()});
  const before=roster.map(descriptor=>previewStartingCandidate(81337,descriptor));
  await controller.forget();expect(controller.startingNames?.()).toBeUndefined();
  expect(roster.map(descriptor=>previewStartingCandidate(81337,descriptor))).toEqual(before);
 });

 it.each(['crashlanded','lost-tribe','rich-explorer','naked-brutality'] as const)('keeps %s catalogue, exclusions and full previews through reroll, reorder and the actual original-roster constructor',scenario=>{
  const seed=81337,source=handMadeStartingNames(),roster=createStartingCandidateRoster(seed,{scenario,startingNames:source});
  const initial=roster.map(descriptor=>previewStartingCandidate(seed,descriptor,SCHEMA_VERSION,scenario));
  (source.firstMale as string[])[0]='Changed';
  expect(roster.map(descriptor=>previewStartingCandidate(seed,descriptor,SCHEMA_VERSION,scenario))).toEqual(initial);
  expect(roster.every(descriptor=>Object.isFrozen(descriptor.nameContext)&&Object.isFrozen(descriptor.nameContext!.bank)&&Object.isFrozen(descriptor.nameContext!.usedWords))).toBe(true);
  const rerolled=rerollStartingCandidateForRoster(seed,roster,1,{scenario,startingNames:{...handMadeStartingNames(),last:['Unrelated']}});
  expect(rerolled.slice(1)).toEqual(roster.slice(1));
  for(let i=1;i<8;i++)expect(previewStartingCandidate(seed,rerolled[i]!,SCHEMA_VERSION,scenario)).toEqual(initial[i]);
  expect(rerolled[0]!.birthCounter447).toBeGreaterThan(roster[7]!.birthCounter447!);
  expect(()=>rerollStartingCandidate(roster[0]!)).toThrow(/liste capturée/);
  const reordered=[rerolled[1]!,rerolled[0]!,...rerolled.slice(2)];
  const request=structuredClone(startingOriginalRequestFromRoster256(seed,reordered,scenario));
  expect(validStartingOriginalRequest256(request)).toBe(true);
  const factions:WorldFactionRegistry256={revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:11,nextFactionId:12,nextSettlementId:1,factions:[{id:11,def:scenario==='lost-tribe'?'PlayerTribe':'PlayerColony',hidden:false,name:'Prepared player',randomKey:1,colorFromSpectrum:0,leaderOwnerId:null}],relations:[],settlements:[],leaders:[]};
  const originals=constructDeliveredStartingOriginalRoster256(request,{version:SCHEMA_VERSION,nextId:1007,factions,knownPeople:new Map(),knownThingIds:new Set(),context:{seed:123,width:250,height:250},absoluteCore:3600000});
  for(const entry of originals.all){
   const expected=previewStartingCandidate(seed,entry.descriptor,SCHEMA_VERSION,scenario);
   expect(entry.pawn).toMatchObject({...expected,id:entry.pawn.id,worldAffiliation259:{revision:1,factionId:11,hostFactionId:null,guestStatus:'Guest'}});
   expect(entry.pawn).not.toHaveProperty('nameContext');expect(JSON.stringify(entry.pawn)).not.toContain('firstMale');
  }
  // structuredClone preserves the shared catalogue alias. Detach one whole
  // context to exercise actual contradictory request data.
  const detached=structuredClone(request);detached.roster[7]={...detached.roster[7]!,nameContext:structuredClone(detached.roster[7]!.nameContext!)};
  (detached.roster[7]!.nameContext!.bank.last as string[])[0]='Other';expect(validStartingOriginalRequest256(detached)).toBe(false);
  const selected=structuredClone(request);selected.selected[0]={...selected.selected[0]!,nameContext:structuredClone(selected.selected[0]!.nameContext!)};
  (selected.selected[0].nameContext!.usedWords as string[]).push('Forged');expect(validStartingOriginalRequest256(selected)).toBe(false);
  expect(validStartingCandidateDescriptor({serial:1,generation:0})).toBe(true);
  expect(validStartingCandidateDescriptor({serial:1,generation:0,nameContext:roster[0]!.nameContext})).toBe(false);
 });
});
