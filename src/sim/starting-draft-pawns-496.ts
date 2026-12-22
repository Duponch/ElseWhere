import {tribalStart655} from './scenario-start-655.ts';
import {createStartingCandidateRoster,rerollStartingCandidateForRoster,type StartingCandidateDescriptor,type StartingCandidateRules} from './starting-candidates.ts';
import {sameStartingCandidate496,startingOriginalRequestFromRoster256,validStartingOriginalRequest256,type StartingOriginalRequest256} from './starting-original-request-256.ts';
import {equalStartingNameBank,freezeStartingNameBank,validStartingNameBank,type StartingNameBank} from './starting-name-bank.ts';
import {captureStartingWorldNames491} from './starting-world-names-491.ts';
import {startPlan655} from './scenario-start-655.ts';
import type {ClassicScenarioSelection436} from './classic-start-436.ts';
import type {GeographicWorldDraft256} from './world-geographic-draft.ts';
import {bindBornHumanFaction259} from './world-affiliation-259.ts';
import {constructHumanConditionMind256} from './human-condition-mind-256.ts';
import type {StartingNameState490} from './starting-solid-name-490.ts';
import {SCHEMA_VERSION,type Pawn,type MaterialPile} from './types.ts';
import {renameStartingHuman496,validNativeBirthSurname506} from './native-human-identity-256.ts';
import {marriageNameChoice506} from './marriage-name-506.ts';
import {generateOriginRelations496,captureRepresentedOriginRelationships496,originRelatedIds496,type OriginPerson496,type OriginRelations496,type OriginRandom496} from './starting-origin-relations-496.ts';
import {drawStartingRelative496} from './starting-relative-birth-496.ts';
import {drawStartingHumanName490} from './starting-solid-name-490.ts';
import {drawStartingShuffledName,startingNameContext,type StartingNameContext} from './starting-name-bank.ts';
import {WORLD_FACTION_DEFINITIONS_256,WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import {WorldGenerationRandom} from './world-generation-random.ts';
import {STARTING_CANDIDATE_NAMES} from './starting-candidates.ts';
import {applyStartingNameEdit515,equalStartingNameEdit515,type StartingNameEdit515} from './starting-name-edit-515.ts';
import {constructStartingPawnFinder519,cloneStartingPawnFinder519,captureStartingPawnFinder519,captureStartingLandingFinder519,passStartingWorldPawn519,removeStartingFinderPawn519,retainStartingTemporaryPawn519,reorderStartingTemporaryPawns519,STARTING_PAWN_FINDER_SCHEMA_519} from './starting-pawn-finder-519.ts';
import type {RelationshipLink} from './relationship-state.ts';
import {WORLD_COUNCILMAN_BIRTH_SCHEMA_523} from './world-faction-leader-birth-523.ts';

export interface StartingPawnsPreparation496 {seed:number;capableOfViolence?:boolean;startingNames?:StartingNameBank;preferredNames?:readonly string[]}
export function validStartingPreferredNames(value:unknown):value is readonly string[] {
 if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length>256||Reflect.ownKeys(value).length!==value.length+1)return false;
 for(let i=0;i<value.length;i++){
  const field=Object.getOwnPropertyDescriptor(value,String(i));
  if(!field?.enumerable||!Object.hasOwn(field,'value')||typeof field.value!=='string'||field.value.length>240||/[\u0000-\u001f\u007f-\u009f]/u.test(field.value))return false;
 }
 return true;
}
export type StartingDraftPawnsCommand496={kind:'prepare';input:StartingPawnsPreparation496}|{kind:'reroll';roster:StartingCandidateDescriptor[];serial:number};
interface Birth496 {descriptor:StartingCandidateDescriptor;pawn:Pawn;gear:MaterialPile[];originalName:string;originalNativeName?:NonNullable<Pawn['nativeHuman']>['name']}
interface DraftBirths496 {seed:number;scenario:ClassicScenarioSelection436;rules:StartingCandidateRules;births:Map<number,Birth496>;nextId:number;sealed:boolean;stream:{end:number;nameState:StartingNameState490|undefined};origins:OriginRelations496;relatives:Map<number,OriginPerson496>;pending:Map<number,number[]>}
const drafts=new WeakMap<GeographicWorldDraft256,DraftBirths496>();
declare const capturedBirths496:unique symbol;
export interface CapturedStartingBirths496 {readonly [capturedBirths496]:true;readonly nextId:number}
const captures=new WeakMap<CapturedStartingBirths496,{state:DraftBirths496;request:StartingOriginalRequest256}>();
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
function exact(value:Record<string,unknown>,required:readonly string[],optional:readonly string[]=[]):boolean {
 return required.every(key=>Object.hasOwn(value,key))&&Reflect.ownKeys(value).every(key=>typeof key==='string'&&(required.includes(key)||optional.includes(key))&&Object.getOwnPropertyDescriptor(value,key)?.enumerable===true&&Object.hasOwn(Object.getOwnPropertyDescriptor(value,key)!,'value'));
}
export function validStartingPawnsPreparation496(value:unknown):value is StartingPawnsPreparation496 {
 if(!object(value)||!exact(value,['seed'],['capableOfViolence','startingNames','preferredNames'])||!Number.isInteger(value.seed)||Number(value.seed)<0||Number(value.seed)>0xffffffff)return false;
 if(Object.hasOwn(value,'capableOfViolence')&&typeof value.capableOfViolence!=='boolean'||Object.hasOwn(value,'startingNames')&&!validStartingNameBank(value.startingNames))return false;
 if(Object.hasOwn(value,'preferredNames')&&!validStartingPreferredNames(value.preferredNames))return false;
 return true;
}
function current(draft:GeographicWorldDraft256):DraftBirths496 {
 const state=drafts.get(draft);if(!state||state.sealed||state.nextId!==draft.nextThingId)throw Error('La préparation des personnes est perdue. Préparez le monde à nouveau.');return state;
}
/** Trusted worker observation only: the people remain owned by this draft.
 * Discovery/graph rows are copied; original Pawn references are read-only by
 * contract and must never cross the worker's compact presentation boundary. */
export function observeStartingDraftOrigins519(draft:GeographicWorldDraft256):{people:readonly OriginPerson496[];links:readonly RelationshipLink[]} {
 const state=current(draft),people=state.origins.finder519?captureStartingPawnFinder519(state.origins.finder519):state.origins.people.filter(row=>!row.generating);
 return {people:Object.freeze(people.map(row=>Object.freeze({...row}))),links:Object.freeze(state.origins.links.map(link=>Object.freeze({...link})))};
}
function applyOriginalName(birth:Birth496,nameOverride:string|undefined,nameParts?:StartingNameEdit515):void {
 if(nameParts){applyStartingNameEdit515(birth.pawn,nameParts);return;}
 if(nameOverride!==undefined){renameStartingHuman496(birth.pawn,nameOverride);return;}
 birth.pawn.name=birth.originalName;
 if(birth.pawn.nativeHuman&&birth.originalNativeName)birth.pawn.nativeHuman={...birth.pawn.nativeHuman,name:birth.originalNativeName};
}
function actualRoster(state:DraftBirths496,roster:readonly StartingCandidateDescriptor[]):StartingOriginalRequest256 {
 const request=startingOriginalRequestFromRoster256(state.seed,roster,state.scenario);
 if(request.roster.some(d=>{const birth=state.births.get(d.serial);return !birth||!sameStartingCandidate496(d,birth.descriptor);}))throw Error('Le choix ne désigne plus les personnes de ce monde.');
 if(state.origins.finder519)reorderStartingTemporaryPawns519(state.origins.finder519,request.roster.map(row=>row.serial));
 for(const descriptor of request.roster)applyOriginalName(state.births.get(descriptor.serial)!,descriptor.nameOverride,descriptor.nameParts515);
 return request;
}
function originPerson(draft:GeographicWorldDraft256,pawn:Pawn):OriginPerson496 {
 const factionId=pawn.worldAffiliation259?.factionId??draft.factions.leaders.find(row=>row.pawn===pawn)?.factionId??draft.factions.playerFactionId;
 const faction=draft.factions.factions.find(row=>row.id===factionId);
 return {pawn,factionId,player:factionId===draft.factions.playerFactionId,tech:faction?WORLD_FACTION_TECH_LEVEL_259[faction.def]:0,...pawn.nativeHuman?{name:pawn.nativeHuman.name,birthLastName:pawn.nativeHuman.name.last}:{}};
}
function relatedOriginIds(state:DraftBirths496,id:number):Set<number> {
 return originRelatedIds496(state.origins,id);
}
function removeOrigin(state:DraftBirths496,id:number):void {
 if(state.origins.finder519)removeStartingFinderPawn519(state.origins.finder519,id);
 state.origins.people=state.origins.people.filter(row=>row.pawn.id!==id);
 state.origins.links=state.origins.links.filter(link=>link.aId!==id&&link.bId!==id);
 state.relatives.delete(id);state.pending.delete(id);
}
function retireOrigin(state:DraftBirths496,serial:number):void {
 const old=state.births.get(serial);if(!old)return;
 const otherCandidates=new Set([...state.births.values()].filter(row=>row!==old).map(row=>row.pawn.id));
 const family=relatedOriginIds(state,old.pawn.id);
 if(![...family].some(id=>otherCandidates.has(id)))for(const id of family)if(state.relatives.has(id))removeOrigin(state,id);
 removeOrigin(state,old.pawn.id);state.births.delete(serial);
 for(const candidate of state.births.values()){
  const relatives=relatedOriginIds(state,candidate.pawn.id);
  if([...relatives].some(id=>id!==candidate.pawn.id&&otherCandidates.has(id)))continue;
  for(const id of relatives)if(state.relatives.has(id))removeOrigin(state,id);
 }
}
function allocateOrigin(state:DraftBirths496):number {
 if(!Number.isSafeInteger(state.nextId+1)||state.nextId>2147483647)throw Error('La réserve des identités du monde est épuisée.');return state.nextId++;
}
function namesForOrigins(state:DraftBirths496,context:StartingNameContext|undefined):StartingNameContext|undefined {
 if(!context)return;
 const people=state.origins.finder519?captureStartingPawnFinder519(state.origins.finder519):state.origins.people.filter(person=>!person.generating);
 const worldNames=captureStartingWorldNames491(people.map(person=>person.pawn));
 return startingNameContext(context.bank,context.usedWords,context.usedNicknames,context.usedFullNames487,state.stream.nameState??context.nameState490,context.usedSingleNames490,worldNames);
}
export function startingRelativeFaction496(registry:GeographicWorldDraft256['factions'],existing:OriginPerson496,random:OriginRandom496):number {
 const current=registry.factions.find(row=>row.id===existing.factionId);
 if(current&&!WORLD_FACTION_DEFINITIONS_256[current.def].player&&WORLD_FACTION_DEFINITIONS_256[current.def].humanlike)return current.id;
 const medieval=!!current&&WORLD_FACTION_TECH_LEVEL_259[current.def]>=3;
 const choices=registry.factions.filter(row=>!row.hidden&&!WORLD_FACTION_DEFINITIONS_256[row.def].player&&WORLD_FACTION_DEFINITIONS_256[row.def].humanlike&&!row.lifecycle259?.temporary);
 let selected:typeof choices[number]|undefined,total=0;
 for(const faction of choices){
  const weight=Math.fround(medieval&&WORLD_FACTION_TECH_LEVEL_259[faction.def]<3?.1:1),next=Math.fround(total+weight);
  if(!selected||random.float(0,next)>=total)selected=faction;total=next;
 }
 const fallback=registry.factions.find(row=>row.def==='Ancients');
 if(!selected&&!fallback)throw Error('La faction ancienne du proche manque au monde préparé.');
 return (selected??fallback)!.id;
}
export function prepareStartingDraftPawns496(draft:GeographicWorldDraft256,scenario:ClassicScenarioSelection436,input:StartingPawnsPreparation496):StartingOriginalRequest256 {
 const random=draft.startingPawnsRandom496;
 if(drafts.has(draft)||!validStartingPawnsPreparation496(input)||!Number.isSafeInteger(draft.nextThingId)||draft.nextThingId<1
  ||!random||random.seed!==input.seed
  ||draft.factions.factions.find(f=>f.id===draft.factions.playerFactionId)?.def!==startPlan655(scenario).faction)throw Error('Les paramètres des personnes ne correspondent pas au monde préparé.');
 const leaderState=draft.leaderNameState523,preferred=input.preferredNames??[];
 const nameState=SCHEMA_VERSION>=WORLD_COUNCILMAN_BIRTH_SCHEMA_523&&leaderState&&input.startingNames&&draft.leaderNames523&&
   leaderState.preferredNames.length===preferred.length&&leaderState.preferredNames.every((name,index)=>name===preferred[index])&&
   equalStartingNameBank(draft.leaderNames523,input.startingNames)?leaderState:undefined;
 const state:DraftBirths496={seed:input.seed,scenario,rules:{},births:new Map(),nextId:draft.nextThingId,sealed:false,stream:{end:random.counter,nameState},origins:{people:draft.factions.leaders.map(row=>originPerson(draft,row.pawn)),links:[]},relatives:new Map(),pending:new Map()};
 if(SCHEMA_VERSION>=STARTING_PAWN_FINDER_SCHEMA_519)state.origins.finder519=constructStartingPawnFinder519(state.origins.people);
 const births496={
  allocate(serial?:number){if(serial!==undefined)retireOrigin(state,serial);return allocateOrigin(state);},
  reject(id:number){for(const relative of state.pending.get(id)??[])removeOrigin(state,relative);removeOrigin(state,id);},
  clearInitialTeam(){
   for(const {pawn} of state.births.values())removeOrigin(state,pawn.id);
   for(const id of state.relatives.keys())removeOrigin(state,id);
   state.births.clear();state.origins.marriageNames?.clear();
   if(state.origins.finder519)reorderStartingTemporaryPawns519(state.origins.finder519,[]);
  },
  names(context:StartingNameContext|undefined){return namesForOrigins(state,context);},
  relations(pawn:Pawn,birthScenario:ClassicScenarioSelection436,birthRandom:WorldGenerationRandom,context?:StartingNameContext){
   state.stream.nameState=context?.nameState490;
   const generated=originPerson(draft,pawn),created:number[]=[];state.pending.set(pawn.id,created);
   const hostile=(factionId:number|null)=>factionId!==null&&draft.factions.relations.some(row=>row.kind==='hostile'&&(row.aId===factionId&&row.bId===draft.factions.playerFactionId||row.bId===factionId&&row.aId===draft.factions.playerFactionId));
   const create={
    generateParent(parent:Parameters<Parameters<typeof generateOriginRelations496>[4]['generateParent']>[0]){
     const factionId=startingRelativeFaction496(draft.factions,parent.existingChild,birthRandom),id=allocateOrigin(state);
     const born=drawStartingRelative496(birthRandom,{id,sex:parent.sex,biologicalYears:parent.biologicalYears,chronologicalYears:parent.chronologicalYears,...parent.lastName!==undefined?{lastName:parent.lastName}:{},kind:tribalStart655(birthScenario)?'Tribesperson':'Colonist',factionId},{factions:draft.factions,version:SCHEMA_VERSION,names:STARTING_CANDIDATE_NAMES,nameContext:namesForOrigins(state,context),allocate:()=>allocateOrigin(state)});
     if(born.nameState)state.stream.nameState=born.nameState;
     state.relatives.set(id,born.person);created.push(id);
     if(state.origins.finder519)passStartingWorldPawn519(state.origins.finder519,born.person);
     return born.person;
    },
    birthName(person:OriginPerson496){
     const current=namesForOrigins(state,context);if(!current)return;
     const gender=person.pawn.appearance?.sex==='female'?'female':'male';
     if(current.bank.solidNames490&&current.nameState490){const name=drawStartingHumanName490(birthRandom,gender,current);state.stream.nameState=name.state;return name.name.last;}
     return drawStartingShuffledName(birthRandom,gender,current).last;
    },
   };
   generateOriginRelations496(state.origins,generated,{factionId:generated.factionId,player:true,tech:generated.tech,colonistFactor:20,allowGay:true,generateNonFamily:true,hostile,version:SCHEMA_VERSION},birthRandom,create);
   return state.stream.nameState;
  },
  retain(descriptor:StartingCandidateDescriptor,pawn:Pawn,end:number,nameState:StartingNameState490|undefined,gear:MaterialPile[]=[]){
   if(!bindBornHumanFaction259({schemaVersion:SCHEMA_VERSION,worldFactions:draft.factions},pawn,draft.factions.playerFactionId))throw Error('La personne ne peut pas rejoindre la faction du départ.');
   constructHumanConditionMind256(pawn,SCHEMA_VERSION);
   const origin=state.origins.people.find(row=>row.pawn===pawn);if(origin)delete origin.generating;
   if(origin&&state.origins.finder519)retainStartingTemporaryPawn519(state.origins.finder519,descriptor.serial,origin);
   // The chooser receipt is a birth snapshot. The original items will later
   // acquire a held clock or be delivered on the map by their actual owner.
   const receipt=descriptor.birthGear496?{...descriptor,birthGear496:structuredClone(gear)}:descriptor;
   state.births.set(descriptor.serial,{descriptor:receipt,pawn,gear,originalName:pawn.name,...pawn.nativeHuman?{originalNativeName:pawn.nativeHuman.name}:{}});state.pending.delete(pawn.id);state.stream={end,nameState};
  },
  frontier:()=>state.stream,
 };
 state.rules={scenario,...input.capableOfViolence!==undefined?{capableOfViolence:input.capableOfViolence}:{},...input.startingNames?{startingNames:freezeStartingNameBank(input.startingNames)}:{},...input.preferredNames?{preferredNames:Object.freeze([...input.preferredNames])}:{},worldNames491:captureStartingWorldNames491(draft.factions.leaders.map(owner=>owner.pawn)),births496};
 const roster=actualRoster(state,createStartingCandidateRoster(input.seed,state.rules));
 draft.nextThingId=state.nextId;drafts.set(draft,state);
 return structuredClone(roster);
}
export function rerollStartingDraftPawns496(draft:GeographicWorldDraft256,roster:readonly StartingCandidateDescriptor[],serial:number):StartingOriginalRequest256 {
 const state=current(draft),request=actualRoster(state,roster);
 const nextId=state.nextId,births=new Map(state.births),stream={...state.stream};
 const origins={people:state.origins.people.slice(),links:state.origins.links.map(link=>({...link})),...state.origins.marriageNames?{marriageNames:new Map(state.origins.marriageNames)}:{},...state.origins.finder519?{finder519:cloneStartingPawnFinder519(state.origins.finder519)}:{}};
 const originalMetadata=origins.people.map(person=>({person,value:{...person}})),relatives=new Map(state.relatives),pending=new Map([...state.pending].map(([id,rows])=>[id,[...rows]]));
 try{
  const renewed=actualRoster(state,rerollStartingCandidateForRoster(state.seed,request.roster,serial,state.rules));
  draft.nextThingId=state.nextId;
  return structuredClone(renewed);
 }catch(error){
  for(const {person,value} of originalMetadata){for(const key of Object.keys(person))delete (person as unknown as Record<string,unknown>)[key];Object.assign(person,value);}
  state.nextId=nextId;state.births=births;state.stream=stream;state.origins=origins;state.relatives=relatives;state.pending=pending;throw error;
 }
}
/** Freeze the last confirmed birth identities before terrain begins. Renaming
 * and reordering are chooser gestures. Neither can replace a generated person. */
export function captureStartingDraftBirths496(draft:GeographicWorldDraft256,request:StartingOriginalRequest256):CapturedStartingBirths496|undefined {
 if(!drafts.has(draft)){
  if(request.roster.some(row=>row.birthId496!==undefined))throw Error('Les personnes choisies ne sont pas possédées par ce monde.');
  return;
 }
 const state=current(draft);
 if(!validStartingOriginalRequest256(request)||request.seed!==state.seed||JSON.stringify(actualRoster(state,request.roster))!==JSON.stringify(request))throw Error('Le départ ne correspond pas au choix des personnes préparées.');
 const people=new Map(state.origins.people.map(person=>[person.pawn.id,person.pawn]));
 for(const {pawn,birthLastName} of state.origins.people){
  if(pawn.nativeHuman&&birthLastName&&validNativeBirthSurname506(birthLastName))pawn.nativeHuman={...pawn.nativeHuman,birthLastName506:birthLastName};
 }
 for(const [key,roll] of state.origins.marriageNames??[]){
  const [a,b]=key.split(':').map(Number);
  if(!state.origins.links.some(link=>link.kind==='fiance'&&link.aId===a&&link.bId===b))continue;
  const first=people.get(a),second=people.get(b);
  if(first&&second)first.marriageName506=second.marriageName506=marriageNameChoice506(roll);
 }
 state.sealed=true;const proof=Object.freeze({nextId:state.nextId}) as CapturedStartingBirths496;captures.set(proof,{state,request:structuredClone(request)});return proof;
}
export function originalStartingPawn496(capture:CapturedStartingBirths496,descriptor:StartingCandidateDescriptor):Pawn {
 const proof=captures.get(capture),birth=proof?.state.births.get(descriptor.serial);
 if(!proof||!birth||!sameStartingCandidate496(birth.descriptor,descriptor)||!proof.request.roster.some(row=>row.serial===descriptor.serial&&sameStartingCandidate496(row,descriptor)&&row.nameOverride===descriptor.nameOverride&&equalStartingNameEdit515(row.nameParts515,descriptor.nameParts515)))throw Error('Une personne préparée a été remplacée.');
 applyOriginalName(birth,descriptor.nameOverride,descriptor.nameParts515);
 return birth.pawn;
}
export function originalStartingGear496(capture:CapturedStartingBirths496,descriptor:StartingCandidateDescriptor):MaterialPile[] {
 originalStartingPawn496(capture,descriptor);
 return captures.get(capture)!.state.births.get(descriptor.serial)!.gear;
}
export function originalStartingRelations496(capture:CapturedStartingBirths496,version:number):ReturnType<typeof captureRepresentedOriginRelationships496>&{relatives:readonly OriginPerson496[]} {
 const proof=captures.get(capture);if(!proof)throw Error('Le registre des proches ne correspond pas au départ choisi.');
 return {...captureRepresentedOriginRelationships496(proof.state.origins,version),relatives:[...proof.state.relatives.values()]};
}

export function originalStartingBookNames518(capture:CapturedStartingBirths496):StartingNameState490|undefined {
 const proof=captures.get(capture);
 if(!proof)throw Error('Le registre des noms ne correspond pas au départ choisi.');
 return proof.state.stream.nameState;
}

export function originalStartingLandingPeople519(capture:CapturedStartingBirths496):readonly OriginPerson496[]|undefined {
 const proof=captures.get(capture);
 if(!proof)throw Error('Le registre des proches ne correspond pas au départ choisi.');
 const finder=proof.state.origins.finder519;
 return finder?Object.freeze(captureStartingLandingFinder519(finder,proof.request.selected.length)):undefined;
}
