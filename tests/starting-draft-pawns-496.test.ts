import {expect,test,vi} from 'vitest';
import {prepareStartingDraftPawns496,rerollStartingDraftPawns496,captureStartingDraftBirths496,originalStartingPawn496,originalStartingRelations496,validStartingPawnsPreparation496,observeStartingDraftOrigins519} from '../src/sim/starting-draft-pawns-496.ts';
import {previewStartingCandidate} from '../src/sim/starting-candidates.ts';
import {startingOriginalRequestFromRoster256,validStartingOriginalRequest256} from '../src/sim/starting-original-request-256.ts';
import {constructDeliveredStartingOriginalRoster256} from '../src/sim/starting-original-roster-256.ts';
import {selectStartingHead447} from '../src/sim/starting-head-447.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';
import type {WorldFactionRegistry256} from '../src/sim/world-faction-state.ts';
import type {GeographicWorldDraft256} from '../src/sim/world-geographic-draft.ts';
import type {ClassicScenarioSelection436} from '../src/sim/classic-start-436.ts';
import {handMadeStartingNames} from './helpers/hand-made-starting-names.ts';
import {startingNameEdit515} from '../src/sim/starting-name-edit-515.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {addCryptosleepSickness256} from '../src/sim/cryptosleep-sickness-256.ts';
import {createMedicalRecord,medicalStatus} from '../src/sim/injury-state.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';

const observed=vi.hoisted(()=>({births:[] as {id:number;start:number;end:number;pawn:unknown}[],gear:new Map<number,unknown>()}));
vi.mock('../src/sim/starting-candidate-birth-447.ts',async original=>{
 const actual=await original<typeof import('../src/sim/starting-candidate-birth-447.ts')>();
 return {...actual,drawStartingCandidate447:(...args:Parameters<typeof actual.drawStartingCandidate447>)=>{
  const start=args[0].state.counter,pawn=actual.drawStartingCandidate447(...args);observed.births.push({id:args[1],start,end:args[0].state.counter,pawn});return pawn;
 }};
});
vi.mock('../src/sim/starting-owned-apparel-496.ts',async original=>{
 const actual=await original<typeof import('../src/sim/starting-owned-apparel-496.ts')>();
 return {...actual,makeStartingApparel496:(...args:Parameters<typeof actual.makeStartingApparel496>)=>{
  const items=actual.makeStartingApparel496(...args),born=observed.births.find(row=>row.id===args[0].id);
  if(born)born.end=args[2].state.counter;observed.gear.set(args[0].id,items);return items;
 }};
});
function draft(scenario:ClassicScenarioSelection436='crashlanded',seed=81337){
 const factions:WorldFactionRegistry256={revision:1,contentModel:'original-faction-content-v1',generatedAt:0,playerFactionId:11,nextFactionId:14,nextSettlementId:1,
  factions:[{id:11,def:scenario==='lost-tribe'?'PlayerTribe':'PlayerColony',hidden:false,name:'Colonie préparée',randomKey:1,colorFromSpectrum:0,leaderOwnerId:null},
   {id:12,def:'OutlanderCivil',hidden:false,name:'Voisins préparés',randomKey:2,colorFromSpectrum:0,leaderOwnerId:null},
   {id:13,def:'Ancients',hidden:true,name:'Anciens préparés',randomKey:3,colorFromSpectrum:0,leaderOwnerId:null}],relations:[],settlements:[],leaders:[]};
 return {revision:1,nextThingId:1007,factions,startingPawnsRandom496:{seed,counter:17}} as GeographicWorldDraft256;
}
test.each(['crashlanded','lost-tribe','rich-explorer','naked-brutality'] as const)('the prepared %s draft allocates before birth and transfers each actual generated person once',scenario=>{
 observed.births=[];const d=draft(scenario),seed=81337;
 const request=prepareStartingDraftPawns496(d,scenario,{seed,startingNames:handMadeStartingNames()});
 expect(observed.births[0]).toMatchObject({id:1007,start:17});
 expect(request.roster).toHaveLength(8);expect(validStartingOriginalRequest256(request)).toBe(true);
 const actualBirths=request.roster.map(descriptor=>observed.births.find(row=>row.id===descriptor.birthId496)!);
 expect(actualBirths.every(Boolean)).toBe(true);
 const capture=captureStartingDraftBirths496(d,request)!;
 const origin=originalStartingRelations496(capture,SCHEMA_VERSION);
 const beforeTransfer=observed.births.length;
 const originals=constructDeliveredStartingOriginalRoster256(request,{version:SCHEMA_VERSION,nextId:d.nextThingId,factions:d.factions,knownPeople:new Map(),knownThingIds:new Set(),context:{seed:123,width:250,height:250},absoluteCore:3600000,born496:capture});
 expect(observed.births).toHaveLength(beforeTransfer);
 expect(originals.nextId).toBe(d.nextThingId);
 for(const [index,entry] of originals.all.entries()){
  expect(entry.pawn).toBe(actualBirths[index]!.pawn);
  expect(entry.pawn.id).toBe(entry.descriptor.birthId496);
  const preview=previewStartingCandidate(seed,entry.descriptor,SCHEMA_VERSION,scenario);
  expect(entry.pawn.appearance?.headType).toBe(selectStartingHead447(entry.pawn.id,entry.pawn.appearance!.sex as 'male'|'female'));
  expect(entry.pawn.appearance).toEqual(preview.appearance);expect(entry.pawn.skills).toEqual(preview.skills);expect(entry.pawn.health).toEqual(preview.health);
  expect(entry.items).toBe(observed.gear.get(entry.pawn.id));
  expect(originalStartingPawn496(capture,entry.descriptor)).toBe(entry.pawn);
 }
 expect(originals.relationships).toEqual(origin.relationships);
 expect(originals.relatives.map(row=>row.actor)).toEqual(origin.relatives.map(row=>row.pawn));
 expect(()=>captureStartingDraftBirths496(d,request)).toThrow(/perdue/);
 expect(()=>rerollStartingDraftPawns496(d,request.roster,1)).toThrow(/perdue/);
});
test('reroll owns fresh real identities and reorder/name changes keep all other actual births',()=>{
 observed.births=[];const seed=343017,d=draft('crashlanded',seed),initial=prepareStartingDraftPawns496(d,'crashlanded',{seed,startingNames:handMadeStartingNames()});
 const oldBirths=new Map(initial.roster.map(descriptor=>[descriptor.serial,observed.births.find(row=>row.id===descriptor.birthId496)!.pawn]));
 const oldFrontier=d.nextThingId,selected=initial.roster[0]!,changed=initial.roster.map(row=>row.serial===2?{...row,nameOverride:'Nom choisi'}:row);
 const last=initial.roster.reduce((a,b)=>a.birthCounter447!>b.birthCounter447!?a:b);
 const lastEnd=last.afterPossessionsCounter501;
 expect(lastEnd).toBeGreaterThan(last.afterGearCounter496!);
 const renewed=rerollStartingDraftPawns496(d,changed,selected.serial);
 expect(observed.births.find(row=>row.id===oldFrontier)?.start).toBe(lastEnd);
 expect(renewed.roster[0]!.birthId496).toBeGreaterThanOrEqual(oldFrontier);expect(d.nextThingId).toBeGreaterThan(oldFrontier);
 expect(renewed.roster.slice(1)).toEqual(changed.slice(1));
 expect(renewed.roster[0]!.nameContext?.worldNames491?.find(row=>row.ownerId===changed[1]!.birthId496)).toEqual({ownerId:changed[1]!.birthId496,kind:'triple',name:{first:'Nom choisi',nick:'Nom choisi',last:''}});
 const ordered=[renewed.roster[6]!,...renewed.roster.filter((_,index)=>index!==6)],request=startingOriginalRequestFromRoster256(seed,ordered);
 const capture=captureStartingDraftBirths496(d,request)!;
 for(const descriptor of request.roster){const actual=originalStartingPawn496(capture,descriptor);if(descriptor.serial===selected.serial)expect(actual).not.toBe(oldBirths.get(descriptor.serial));else expect(actual).toBe(oldBirths.get(descriptor.serial));}
 expect(originalStartingPawn496(capture,request.roster.find(row=>row.serial===2)!).name).toBe('Nom choisi');
});
test('a forged, stale or foreign receipt cannot replace any prepared candidate',()=>{
 const d=draft(),seed=81337;
 expect(()=>prepareStartingDraftPawns496(d,'crashlanded',{seed:seed+1})).toThrow(/paramètres/);
 const initial=prepareStartingDraftPawns496(d,'crashlanded',{seed});
 const forged=structuredClone(initial);forged.roster[0]!.birthId496!+=99999;forged.roster[0]!.birthGear496=[];expect(validStartingOriginalRequest256(forged)).toBe(true);
 expect(()=>captureStartingDraftBirths496(d,forged)).toThrow(/choix|prépar/);
 const renewed=rerollStartingDraftPawns496(d,initial.roster,1);
 expect(()=>captureStartingDraftBirths496(d,initial)).toThrow(/choix|prépar/);
 expect(()=>captureStartingDraftBirths496(draft(),renewed)).toThrow(/possédées/);
 expect(()=>constructDeliveredStartingOriginalRoster256(renewed,{version:SCHEMA_VERSION,nextId:d.nextThingId,factions:d.factions,knownPeople:new Map(),knownThingIds:new Set(),context:{seed:123,width:250,height:250},absoluteCore:3600000})).toThrow(/actual world owner/);
 expect(captureStartingDraftBirths496(d,renewed)).toBeDefined();
});

test('the actual draft keeps replaced chooser slots and moves its dead world owner after living candidates',()=>{
 observed.births=[];
 const seed=343017,d=draft('crashlanded',seed),deceased=startingPawn(999,'Ancien dirigeant',0,0,0,50,123);
 deceased.state='dead';d.factions.factions.find(row=>row.id===12)!.leaderOwnerId=deceased.id;
 d.factions.leaders.push({factionId:12,clock:0,pawn:deceased,items:[],packed:[]});
 let request=prepareStartingDraftPawns496(d,'crashlanded',{seed,startingNames:handMadeStartingNames()});
 const check=()=>{
  const observation=observeStartingDraftOrigins519(d),candidateIds=new Set(request.roster.map(row=>row.birthId496!));
  expect(observation.people.filter(row=>candidateIds.has(row.pawn.id)).map(row=>row.pawn.id)).toEqual(request.roster.map(row=>row.birthId496));
  const deadIndex=observation.people.findIndex(row=>row.pawn===deceased);
  expect(deadIndex).toBeGreaterThan(Math.max(...observation.people.flatMap((row,index)=>candidateIds.has(row.pawn.id)?[index]:[])));
  expect(Object.isFrozen(observation.people)).toBe(true);expect(Object.isFrozen(observation.links)).toBe(true);
 };
 check();
 request=rerollStartingDraftPawns496(d,request.roster,request.roster[0]!.serial);check();
 const reordered=[request.roster[6]!,...request.roster.filter((_,index)=>index!==6)];
 request=rerollStartingDraftPawns496(d,reordered,request.roster[0]!.serial);check();
 const capture=captureStartingDraftBirths496(d,request)!;
 expect(originalStartingPawn496(capture,request.roster[0]!)).toBe(observed.births.find(row=>row.id===request.roster[0]!.birthId496)!.pawn);
 expect(()=>observeStartingDraftOrigins519(d)).toThrow(/perdue/);
});

test('three-part creation names retain their actual person and exclude their typed words during the next birth',()=>{
 const seed=343017,d=draft('crashlanded',seed);
 const startingNames={...handMadeStartingNames(),solidNames490:{male:[{first:'Louis',nick:'Loup',last:'Rosier'}],female:[],either:[]}};
 const initial=prepareStartingDraftPawns496(d,'crashlanded',{seed,startingNames});
 const descriptor=initial.roster[1]!,edit=startingNameEdit515('Aline','Lune','Rivage');
 const renamed=initial.roster.map(row=>row.serial===descriptor.serial?{...row,nameParts515:edit}:row);
 const preview=previewStartingCandidate(seed,renamed[1]!);
 expect(preview.nativeHuman!.name).toEqual(edit);expect(preview.name).toBe('Aline « Lune » Rivage');
 const renewed=rerollStartingDraftPawns496(d,renamed,initial.roster[0]!.serial);
 const next=renewed.roster[0]!;
 expect(next.nameContext!.usedWords).toEqual(expect.arrayContaining(['Aline','Lune','Rivage']));
 expect(next.nameContext!.usedFullNames487).toContainEqual(['Aline','Rivage']);
 expect(next.nameContext!.worldNames491).toContainEqual({ownerId:descriptor.birthId496,kind:'triple',name:{first:'Aline',nick:'Lune',last:'Rivage'}});
 const capture=captureStartingDraftBirths496(d,renewed)!,original=originalStartingPawn496(capture,renewed.roster[1]!);
 expect(original.id).toBe(descriptor.birthId496);expect(original.nativeHuman!.name).toEqual(edit);
 expect(original.appearance).toEqual(preview.appearance);expect(original.skills).toEqual(preview.skills);
 const forged={...renewed.roster[1]!,nameParts515:startingNameEdit515('Aline','Autre','Rivage')};
 expect(()=>originalStartingPawn496(capture,forged)).toThrow(/remplacée/);
});
test('a born relative transfers the same apparel objects to its actual off-map owner',()=>{
 for(const seed of [81337,343017,...Array.from({length:24},(_,i)=>i+1)]){
  const d=draft('crashlanded',seed),request=prepareStartingDraftPawns496(d,'crashlanded',{seed,startingNames:handMadeStartingNames()});
  const capture=captureStartingDraftBirths496(d,request)!;
  const origin=originalStartingRelations496(capture,SCHEMA_VERSION);
  const clothed=origin.relatives.find(person=>person.items500?.some(p=>p.owner.type==='apparel'));
  if(!clothed)continue;
  const born=clothed.items500!,ids=born.map(item=>item.id);
  const originals=constructDeliveredStartingOriginalRoster256(request,{version:SCHEMA_VERSION,nextId:d.nextThingId,factions:d.factions,knownPeople:new Map(),knownThingIds:new Set(),context:{seed:seed,width:250,height:250},absoluteCore:3600000,born496:capture});
  const owner=originals.worldPawns.owners.find(row=>row.actor===clothed.pawn);
  expect(owner?.items).toBe(born);
  expect(owner?.items.map(item=>item.id)).toEqual(ids);
  expect(ids.every(id=>id>clothed.pawn.id&&id<d.nextThingId)).toBe(true);
  expect(originals.all.every(row=>row.items.every(item=>!ids.includes(item.id)))).toBe(true);
  return;
 }
 throw Error('Aucun parent équipé dans les naissances de contrôle.');
});
test('preparation payloads reject fields and accessors before reading them',()=>{
 expect(validStartingPawnsPreparation496({seed:0})).toBe(true);expect(validStartingPawnsPreparation496({seed:0,births496:{}})).toBe(false);
 let reads=0;const accessor=Object.defineProperty({seed:0},'startingNames',{enumerable:true,get(){reads++;throw Error('getter');}});
 expect(validStartingPawnsPreparation496(accessor)).toBe(false);expect(reads).toBe(0);
});

/** In these three drafts one person could walk, but not with the cryptosleep
 * sickness Crashlanded may give on landing: the map was then refused. */
test.each([44,52,58])('Crashlanded turns down a person its cryptosleep sickness would put on the ground (seed %i)',seed=>{
 const d=draft('crashlanded',seed),request=prepareStartingDraftPawns496(d,'crashlanded',{seed,startingNames:handMadeStartingNames()}),capture=captureStartingDraftBirths496(d,request)!;
 expect(request.roster).toHaveLength(8);
 for(const row of request.roster){
  const pawn=originalStartingPawn496(capture,row),health=structuredClone(pawn.health??createMedicalRecord(0));
  addCryptosleepSickness256(health,new WorldGenerationRandom(1),256);
  expect([pawn.name,medicalStatus(health)]).toEqual([pawn.name,'mobile']);
  const preview=previewStartingCandidate(seed,row,SCHEMA_VERSION,'crashlanded');
  expect(preview.health).toEqual(pawn.health);expect(preview.skills).toEqual(pawn.skills);
 }
});
