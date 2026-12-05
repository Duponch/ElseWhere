import {expect,it} from 'vitest';
import {freezeStartingNameBank,startingNameContext,validStartingNameContext,type StartingNameTriple,type StartingSolidBio487} from '../src/sim/starting-name-bank.ts';
import {canonicalStartingName490,drawStartingHumanName490,STARTING_SOLID_NAMES_VERSION,initialStartingNameState490,parseStartingPreferredName490,type StartingNameState490} from '../src/sim/starting-solid-name-490.ts';
import {drawStartingSolidBio487} from '../src/sim/starting-solid-bio-487.ts';
import {drawStartingCandidate447} from '../src/sim/starting-candidate-birth-447.ts';
import {createStartingCandidateRoster,materializeStartingCandidate,previewStartingCandidate,rerollStartingCandidateForRoster} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256,validStartingOriginalRequest256} from '../src/sim/starting-original-request-256.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import {handMadeStartingNames} from './helpers/hand-made-starting-names.ts';
import {handMadeNameAssets} from './helpers/hand-made-starting-names.ts';
import {CORE_SOLID_BACKSTORY_FACT_LIST_487} from '../src/sim/core-solid-backstory-facts-487.ts';
import {readGameSolidContent490} from '../src/import/rimworld/game-solid-bios-487.ts';
import {readGameStartingNames} from '../src/import/rimworld/game-pawn-names.ts';

const name=(index:number):StartingNameTriple=>({first:`First${index}`,nick:`Nick${index}`,last:`Last${index}`});
const bank=()=>freezeStartingNameBank({...handMadeStartingNames(),solidNames490:{male:[name(4)],female:[name(5)],either:[name(0),name(1),name(2)]}});

it('extracts the complete name-only pool in gender/source order without putting biographies into it',()=>{
 const children=CORE_SOLID_BACKSTORY_FACT_LIST_487.filter(row=>row.solidBioRoles.includes('childhood'));
 const adults=CORE_SOLID_BACKSTORY_FACT_LIST_487.filter(row=>row.solidBioRoles.includes('adulthood'));
 expect(children).toHaveLength(308);expect(adults).toHaveLength(308);
 const bio=(index:number)=>`<PawnBio><First>First${index}</First><Nick>Nick${index}</Nick><Last>Last${index}</Last><Childhood>${children[index]!.id}</Childhood><Adulthood>${adults[index]!.id}</Adulthood></PawnBio>`;
 const onlyName=(index:number)=>`<PawnBio><First>OnlyFirst${index===3?0:index}</First>${index===0||index===3?'':`<Nick>OnlyNick${index}</Nick>`}<Last>OnlyLast${index===3?0:index}</Last><Gender>${index%3}</Gender></PawnBio>`;
 const assets={backstories:Array.from({length:299},(_,i)=>bio(i)).join(''),names:Array.from({length:16135},(_,i)=>onlyName(i)).join(''),Rare:Array.from({length:9},(_,i)=>bio(299+i)).join(''),Requested:onlyName(16135)};
 const encoder=new TextEncoder(),parts=[handMadeNameAssets()];
 for(const [label,body] of Object.entries(assets)){
  const key=encoder.encode(label),xml=encoder.encode(`<PlayerCreatedBios>${body}</PlayerCreatedBios>`),padding=(key.length+3)&~3;
  const part=new Uint8Array(8+padding+xml.length),view=new DataView(part.buffer);
  view.setInt32(0,key.length,true);part.set(key,4);view.setInt32(4+padding,xml.length,true);part.set(xml,8+padding);parts.push(part);
 }
 const resources=new Uint8Array(parts.reduce((size,part)=>size+part.length,0));let offset=0;
 for(const part of parts){resources.set(part,offset);offset+=part.length;}
 const content=readGameSolidContent490(resources)!;
 expect(content.solidBios487).toHaveLength(308);
 expect(Object.values(content.solidNames490).map(rows=>rows.length)).toEqual([5379,5379,5378]);
 expect(content.solidNames490.male[0]).toEqual(content.solidNames490.male[1]);
 expect(content.solidNames490.male[0]!.nickSet515).toBe(false);
 expect(content.solidNames490.male[2]!.first).toBe('OnlyFirst6');
 expect(content.solidNames490.female.at(-1)!.first).toBe('OnlyFirst16135');
 const installed=readGameStartingNames(resources)!;
 expect(installed.solidNames490).toEqual(content.solidNames490);expect(Object.isFrozen(installed.solidNames490!.male)).toBe(true);
 expect(readGameSolidContent490(handMadeNameAssets())).toBeUndefined();
});

it('uses the preference branch before any pool shuffle, with canonical triple equality',()=>{
 const names=bank(),target=names.solidNames490!.either[2]!,state=initialStartingNameState490(names,[canonicalStartingName490(target)]);
 const values=[.1,.1,.1],calls:string[]=[];
 const result=drawStartingHumanName490({value:()=>{calls.push('value');return values.shift()!;},integer:()=>{throw Error('A preferred hit must not shuffle the pool');},float:()=>{throw Error('No weighted name draw');}},'male',startingNameContext(names,[],[],[],state));
 expect(result.name).toEqual(target);expect(result.state).toBe(state);expect(calls).toEqual(['value','value','value']);
 expect(parseStartingPreferredName490(canonicalStartingName490(target))).toEqual(target);
 expect(parseStartingPreferredName490('First2 Last2')).toMatchObject({first:'First2',last:'Last2'});
});

it('carries pool permutations across births while each captured input remains immutable',()=>{
 const names=bank(),initial=initialStartingNameState490(names);
 const random=()=>{const values=[.1,.1,.9];return {value:()=>values.shift()!,integer:()=>0,float:()=>0};};
 const first=drawStartingHumanName490(random(),'male',startingNameContext(names,[],[],[],initial));
 const second=drawStartingHumanName490(random(),'male',startingNameContext(names,[],[],[],first.state));
 expect(initial.order.either).toEqual([0,1,2]);expect(first.state.order.either).toEqual([1,2,0]);expect(second.state.order.either).toEqual([2,0,1]);
 expect(first.name).toEqual(name(1));expect(second.name).toEqual(name(2));
 expect(names.solidNames490!.either).toEqual([name(0),name(1),name(2)]);
 expect(Object.isFrozen(first.state.order.either)).toBe(true);
 const replay=drawStartingHumanName490(random(),'male',startingNameContext(names,[],[],[],initial));
 expect(replay).toEqual(first);
});

it('excludes a solid name for single, nickname and first/last owners without broadening shuffled nickname checks',()=>{
 const names=bank(),state=initialStartingNameState490(names),context=startingNameContext(names,[],['Nick1'],[['First2','Last2']],state,['Nick0']);
 const values=[.1,.1,.9,.9,.1];let integers=0;
 const result=drawStartingHumanName490({value:()=>values.shift()??.9,integer:()=>{integers++;return 0;},float:()=>0},'male',context);
 expect(result.state.order.either).toEqual([1,2,0]);
 expect(result.name).toEqual({first:'Varo0',nick:'Varo0',last:'Farn0'});expect(integers).toBe(4);
});

it('does not consume the preference chance or shuffle when the selected gender pool is empty',()=>{
 const names=freezeStartingNameBank({...handMadeStartingNames(),solidNames490:{male:[],female:[name(5)],either:[]}}),state=initialStartingNameState490(names);
 // Either has probability one when both eligible pools are empty.
 const values=[.1,.1,.9,.1],calls:string[]=[];
 const result=drawStartingHumanName490({value:()=>{calls.push('value');return values.shift()!;},integer:()=>{calls.push('integer');return 0;},float:()=>0},'male',startingNameContext(names,[],[],[],state));
 expect(result.state).toBe(state);expect(calls).toEqual(['value','value','integer','integer','value','value']);
});

it('applies explicit preferences to a usable SolidBio before the twenty-proposal branch',()=>{
 const bio:StartingSolidBio487={childhood:'ForestChild83',adulthood:'AIProgrammer22',gender:'female',rare:false,pirateKing:false,name:name(7)};
 const names=freezeStartingNameBank({...handMadeStartingNames(),solidBios487:[bio]}),state=initialStartingNameState490(names,[canonicalStartingName490(bio.name)]),values=[.1,.1];
 expect(drawStartingSolidBio487({value:()=>values.shift()!,integer:()=>{throw Error('Preferred biography was already found');},float:()=>0},'crashlanded','female',startingNameContext(names,[],[],[],state))).toEqual(bio);
 expect(values).toEqual([]);
});

it('captures preference and permutation data, rejects malformed permutations and does not infer a triple from a renamed label',()=>{
 const names=bank(),mutable=structuredClone(initialStartingNameState490(names,[' First0 Last0 ']));
 const context=startingNameContext(names,[],[],[],mutable,['RenamedLabel']);
 (mutable.order.either as number[]).reverse();(mutable.preferredNames as string[])[0]='Changed';
 expect(context.nameState490!.order.either).toEqual([0,1,2]);expect(context.nameState490!.preferredNames).toEqual([' First0 Last0 ']);
 expect(context.usedFullNames487).toEqual([]);expect(context.usedSingleNames490).toEqual(['RenamedLabel']);
 const invalid={...context,nameState490:{...context.nameState490,order:{...context.nameState490!.order,either:[0,0,2]}}};
 expect(validStartingNameContext(invalid)).toBe(false);
 let reads=0;const accessor=Object.defineProperty({...context},'nameState490',{enumerable:true,get(){reads++;throw Error('not data');}});
 expect(validStartingNameContext(accessor)).toBe(false);expect(reads).toBe(0);
});

it('retains the pre-490 birth and counter when an optional new catalogue is present',()=>{
 const bio:StartingSolidBio487={childhood:'ForestChild83',adulthood:'AIProgrammer22',gender:'either',rare:false,pirateKing:false,name:name(7)};
 const old=freezeStartingNameBank({...handMadeStartingNames(),solidBios487:[bio]}),newer=freezeStartingNameBank({...old,solidNames490:bank().solidNames490});
 for(const seed of [0,1,2,3,4,81337]){
  const a=new WorldGenerationRandom(seed),b=new WorldGenerationRandom(seed);
  const baseline=drawStartingCandidate447(a,1,'crashlanded',[],STARTING_SOLID_NAMES_VERSION-1,startingNameContext(old,[],[]));
  const current=drawStartingCandidate447(b,1,'crashlanded',[],STARTING_SOLID_NAMES_VERSION-1,startingNameContext(newer,[],[],[],initialStartingNameState490(newer,[canonicalStartingName490(bio.name)])));
  expect(current).toEqual(baseline);expect(b.state).toEqual(a.state);
 }
});

it('replays complete chooser births and materialization after reorder, rename, reroll and request cloning',()=>{
 expect(SCHEMA_VERSION).toBeGreaterThanOrEqual(STARTING_SOLID_NAMES_VERSION);
 const seed=81337,names=bank(),options={startingNames:names,preferredNames:[canonicalStartingName490(name(2))]};
 const roster=createStartingCandidateRoster(seed,options),before=roster.map(descriptor=>previewStartingCandidate(seed,descriptor));
 expect(roster.every(descriptor=>descriptor.nameContext?.nameState490)).toBe(true);
 const reordered=[...roster].reverse().map(descriptor=>({...descriptor}));reordered[1]!.nameOverride='RenamedLabel';
 const renewed=rerollStartingCandidateForRoster(seed,reordered,reordered[0]!.serial,options);
 const other=renewed.find(descriptor=>descriptor.serial===reordered[1]!.serial)!;
 expect(previewStartingCandidate(seed,other).name).toBe('RenamedLabel');
 const request=structuredClone(startingOriginalRequestFromRoster256(seed,renewed));expect(validStartingOriginalRequest256(request)).toBe(true);
 for(const descriptor of request.roster){
  const advertised=previewStartingCandidate(seed,descriptor),materialized=materializeStartingCandidate(seed,descriptor,100+descriptor.serial,2,3);
  expect({...materialized,id:advertised.id,x:advertised.x,z:advertised.z}).toEqual(advertised);
 }
 expect(roster.map(descriptor=>previewStartingCandidate(seed,descriptor))).toEqual(before);
 const latest=roster.reduce((best,descriptor)=>descriptor.birthCounter447!>best.birthCounter447!?descriptor:best);
 let expected:StartingNameState490|undefined;
 const replay=WorldGenerationRandom.fromState({seed,counter:latest.birthCounter447!});
 drawStartingCandidate447(replay,latest.serial,'crashlanded',[],SCHEMA_VERSION,latest.nameContext,undefined,state=>{expected=state;});
 const rerolled=renewed.find(descriptor=>descriptor.serial===reordered[0]!.serial)!;
 // Replay only the renewed slot's actual intervening team retries from the
 // latest live frontier. Its captured input is the continued permutation.
 for(let retry=0;retry<21&&replay.state.counter<rerolled.birthCounter447!;retry++)
  drawStartingCandidate447(replay,rerolled.serial,'crashlanded',[],SCHEMA_VERSION,{...rerolled.nameContext!,nameState490:expected},undefined,state=>{expected=state;});
 expect(replay.state.counter).toBe(rerolled.birthCounter447);expect(rerolled.nameContext!.nameState490).toEqual(expected);
});
