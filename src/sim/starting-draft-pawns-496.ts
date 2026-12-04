import {createStartingCandidateRoster,rerollStartingCandidateForRoster,type StartingCandidateDescriptor,type StartingCandidateRules} from './starting-candidates.ts';
import {sameStartingCandidate496,startingOriginalRequestFromRoster256,validStartingOriginalRequest256,type StartingOriginalRequest256} from './starting-original-request-256.ts';
import {freezeStartingNameBank,validStartingNameBank,type StartingNameBank} from './starting-name-bank.ts';
import {captureStartingWorldNames491} from './starting-world-names-491.ts';
import {CLASSIC_STARTS_436,type ClassicScenarioSelection436} from './classic-start-436.ts';
import type {GeographicWorldDraft256} from './world-geographic-draft.ts';
import {bindBornHumanFaction259} from './world-affiliation-259.ts';
import {constructHumanConditionMind256} from './human-condition-mind-256.ts';
import type {StartingNameState490} from './starting-solid-name-490.ts';
import {SCHEMA_VERSION,type Pawn} from './types.ts';

export interface StartingPawnsPreparation496 {seed:number;capableOfViolence?:boolean;startingNames?:StartingNameBank;preferredNames?:readonly string[]}
export type StartingDraftPawnsCommand496={kind:'prepare';input:StartingPawnsPreparation496}|{kind:'reroll';roster:StartingCandidateDescriptor[];serial:number};
interface Birth496 {descriptor:StartingCandidateDescriptor;pawn:Pawn}
interface DraftBirths496 {seed:number;scenario:ClassicScenarioSelection436;rules:StartingCandidateRules;births:Map<number,Birth496>;nextId:number;sealed:boolean;stream:{end:number;nameState:StartingNameState490|undefined}}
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
 if(Object.hasOwn(value,'preferredNames')){
  if(!Array.isArray(value.preferredNames)||Object.getPrototypeOf(value.preferredNames)!==Array.prototype||value.preferredNames.length>256||Reflect.ownKeys(value.preferredNames).length!==value.preferredNames.length+1)return false;
  for(let i=0;i<value.preferredNames.length;i++){const field=Object.getOwnPropertyDescriptor(value.preferredNames,String(i));if(!field?.enumerable||!Object.hasOwn(field,'value')||typeof field.value!=='string'||field.value.length>240||/[\u0000-\u001f\u007f-\u009f]/u.test(field.value))return false;}
 }
 return true;
}
function current(draft:GeographicWorldDraft256):DraftBirths496 {
 const state=drafts.get(draft);if(!state||state.sealed||state.nextId!==draft.nextThingId)throw Error('La préparation des personnes est perdue. Préparez le monde à nouveau.');return state;
}
function actualRoster(state:DraftBirths496,roster:readonly StartingCandidateDescriptor[]):StartingOriginalRequest256 {
 const request=startingOriginalRequestFromRoster256(state.seed,roster,state.scenario);
 if(request.roster.some(d=>{const birth=state.births.get(d.serial);return !birth||!sameStartingCandidate496(d,birth.descriptor);}))throw Error('Le choix ne désigne plus les personnes de ce monde.');
 return request;
}
export function prepareStartingDraftPawns496(draft:GeographicWorldDraft256,scenario:ClassicScenarioSelection436,input:StartingPawnsPreparation496):StartingOriginalRequest256 {
 const random=draft.startingPawnsRandom496;
 if(drafts.has(draft)||!validStartingPawnsPreparation496(input)||!Number.isSafeInteger(draft.nextThingId)||draft.nextThingId<1
  ||!random||random.seed!==input.seed
  ||draft.factions.factions.find(f=>f.id===draft.factions.playerFactionId)?.def!==(scenario==='crashlanded'?'PlayerColony':CLASSIC_STARTS_436[scenario].faction))throw Error('Les paramètres des personnes ne correspondent pas au monde préparé.');
 const state:DraftBirths496={seed:input.seed,scenario,rules:{},births:new Map(),nextId:draft.nextThingId,sealed:false,stream:{end:random.counter,nameState:undefined}};
 const births496={
  allocate(){if(!Number.isSafeInteger(state.nextId+1)||state.nextId>2147483647)throw Error('La réserve des identités du monde est épuisée.');return state.nextId++;},
  retain(descriptor:StartingCandidateDescriptor,pawn:Pawn,end:number,nameState:StartingNameState490|undefined){
   if(!bindBornHumanFaction259({schemaVersion:SCHEMA_VERSION,worldFactions:draft.factions},pawn,draft.factions.playerFactionId))throw Error('La personne ne peut pas rejoindre la faction du départ.');
   constructHumanConditionMind256(pawn,SCHEMA_VERSION);
   state.births.set(descriptor.serial,{descriptor,pawn});state.stream={end,nameState};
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
 const nextId=state.nextId,births=new Map(state.births),stream=state.stream;
 try{
  const renewed=actualRoster(state,rerollStartingCandidateForRoster(state.seed,request.roster,serial,state.rules));
  draft.nextThingId=state.nextId;
  return structuredClone(renewed);
 }catch(error){state.nextId=nextId;state.births=births;state.stream=stream;throw error;}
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
 state.sealed=true;const proof=Object.freeze({nextId:state.nextId}) as CapturedStartingBirths496;captures.set(proof,{state,request});return proof;
}
export function originalStartingPawn496(capture:CapturedStartingBirths496,descriptor:StartingCandidateDescriptor):Pawn {
 const proof=captures.get(capture),birth=proof?.state.births.get(descriptor.serial);
 if(!proof||!birth||!sameStartingCandidate496(birth.descriptor,descriptor)||!proof.request.roster.some(row=>row.serial===descriptor.serial&&sameStartingCandidate496(row,descriptor)&&row.nameOverride===descriptor.nameOverride))throw Error('Une personne préparée a été remplacée.');
 if(descriptor.nameOverride!==undefined)birth.pawn.name=descriptor.nameOverride;
 return birth.pawn;
}
