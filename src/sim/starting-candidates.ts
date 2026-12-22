import {startPlan655} from './scenario-start-655.ts';
import {scenarioAccepts655,scenarioAddictions655} from './scenario-birth-655.ts';
import {isSchema256Or257} from './schema-compatibility-257.ts';
import {WorldGenerationRandom,combineWorldSeed} from './world-generation-random.ts';
import {assessMedical,createMedicalRecord,medicalStatus} from './injury-state.ts';
import {MALNUTRITION_UNIT} from './malnutrition.ts';
import {classicStartCount436,type ClassicScenarioSelection436} from './classic-start-436.ts';
import {constructHumanConditionMind256} from './human-condition-mind-256.ts';
import { assignBackground,assignBornBackground,generateBackground } from './background-generation.ts';
import { giveCoreSkills372,isSkills372,skillStream372 } from './skill-generation-372.ts';
import { FACTION_BACKSTORY_FILTERS_370,backstoryStream370,drawCoreBackground370,isBackstories370 } from './core-backstory-draw-370.ts';
import { BACKGROUND_SKILL_IDS,backgroundSkillRefusal,backgroundWorkRefusal,violentWorkRefusal } from './colonist-backgrounds.ts';
import { HUMAN_YEAR_TICKS,crashlandedHumanAge,initialHumanAilments } from './human-age.ts';
import {drawStartingHumanBasics446,startingPawnRequest446} from './starting-candidate-age-446.ts';
import {drawStartingCandidate447,finishStartingBirthScenario496} from './starting-candidate-birth-447.ts';
import {createPawnAppearance} from './pawn-appearance.ts';
import { generateStartingCandidateRelationships } from './relationship-generation.ts';
import type { RelationshipState } from './relationship-state.ts';
import type { PawnSkills,SkillRecord } from './skills.ts';
import { startingPawn } from './starting-pawns.ts';
import { LEGACY_TRAIT_IDS,TRAITS,isTraitsSchema361,type TraitId } from './traits.ts';
import { applyTraitSkillGains361,drawCoreTraits361,traitForbidsPassion361 } from './trait-generation-361.ts';
import { traitForcedPassions362 } from './trait-links-362.ts';
import { bornWimpRecord362 } from './wimp-record-362.ts';
import {freezeStartingNameBank,equalStartingNameBank,validStartingNameContext,startingNameContext,type StartingNameBank,type StartingNameContext,type StartingNameTriple} from './starting-name-bank.ts';
import {initialStartingNameState490,STARTING_SOLID_NAMES_VERSION,type StartingNameState490} from './starting-solid-name-490.ts';
import {freezeStartingWorldNames491,type StartingWorldName491} from './starting-world-names-491.ts';
import { SCHEMA_VERSION,type MaterialPile,type Pawn,type WorkType } from './types.ts';
import {NATIVE_STARTING_HUMAN_SCHEMA_496,renameStartingHuman496} from './native-human-identity-256.ts';
import {applyStartingNameEdit515,validStartingNameEdit515,type StartingNameEdit515} from './starting-name-edit-515.ts';
import {makeStartingApparel496,makeStartingInventory496,validStartingGear496} from './starting-owned-apparel-496.ts';
import type {StartingChemical447} from './starting-addictions-447.ts';
import {STARTING_LOOSE_POSSESSIONS_SCHEMA_501,type StartingPossession501} from './starting-possessions-501.ts';
import {drawPawnStartingPossessions501,validStartingPossessionsReceipt501} from './starting-possession-defs-501.ts';

export const STARTING_CANDIDATE_COUNT=8;
/** Schema 655: a scenario offers up to ten people (ConfigPage_ConfigureStartingPawns). */
export const STARTING_CANDIDATE_MAX_655=10;
export const STARTING_PARTY_COUNT=3;
export const STARTING_CANDIDATE_NAME_MAX=80;
/** Installed Core WorkTypes.xml requireCapableColonist flags, translated to
 * the delivered work table. Doctor is not required by this particular check.
 * Required means a creation warning, never a minimum skill or a priority. */
export const STARTING_REQUIRED_WORK:readonly WorkType[]=Object.freeze(['firefight','warden','build','grow','mine','gather','craft','haul','clean']);

/** A prospective identity is a roster slot and its generation, never a Thing
 * allocation. Only the materialized Pawn enters a save; no new schema field. */
export interface StartingCandidateDescriptor {
  serial:number;
  generation:number;
  nameOverride?:string;
  nameParts515?:StartingNameEdit515;
  /** Actual private roster boundary, transient chooser/request data only. */
  birthCounter447?:number;
  /** Real Thing identity allocated by the prepared world before the birth. */
  birthId496?:number;
  /** Actual shared-stream counter after the draft has applied this birth's links. */
  relationsCounter496?:number;
  /** Actual post-gear scenario hook frontier for the presentation replay. */
  afterGearCounter496?:number;
  /** Transient view of the draft's real apparel owners. */
  birthGear496?:MaterialPile[];
  /** Def/count receipts surviving the final GeneratePossessions pass. */
  possessions501?:readonly StartingPossession501[];
  afterPossessionsCounter501?:number;
  /** Same immutable external bank and past-name inputs for every replay. */
  nameContext?:StartingNameContext;
}
export interface StartingParty {
  version:1;
  seed:number;
  selected:[StartingCandidateDescriptor,StartingCandidateDescriptor,StartingCandidateDescriptor];
}
export interface StartingPartyPreview {pawns:Pawn[];relationships:RelationshipState}

const uint32=(value:unknown):value is number=>typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<=0xffffffff;
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
  &&(Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null);
function exactKeys(value:Record<string,unknown>,required:readonly string[],optional:readonly string[]=[]):boolean {
  return required.every(key=>Object.hasOwn(value,key))&&Reflect.ownKeys(value).every(key=>{
    if(typeof key!=='string'||!required.includes(key)&&!optional.includes(key))return false;
    const field=Object.getOwnPropertyDescriptor(value,key)!;
    return field.enumerable===true&&Object.hasOwn(field,'value');
  });
}
/** `offered`: how many people the scenario offers; no serial goes past it. */
function validDescriptors(value:unknown,count:number,offered=STARTING_CANDIDATE_COUNT):value is StartingCandidateDescriptor[] {
  if(!Array.isArray(value)||value.length!==count||Reflect.ownKeys(value).length!==count+1)return false;
  for(let index=0;index<count;index++){
    const field=Object.getOwnPropertyDescriptor(value,String(index));
    if(!field||field.enumerable!==true||!Object.hasOwn(field,'value')||!validStartingCandidateDescriptor(field.value)||field.value.serial>offered)return false;
  }
  if(new Set(value.map(d=>d.serial)).size!==count)return false;
  const contexts=value.filter(d=>d.nameContext!==undefined);
  return !contexts.length||contexts.length===count&&contexts.every(d=>equalStartingNameBank(d.nameContext!.bank,contexts[0]!.nameContext!.bank));
}
export const validStartingCandidateName=(value:unknown):value is string=>typeof value==='string'&&value.length>0&&value.length<=STARTING_CANDIDATE_NAME_MAX&&value.trim()===value&&!/[\u0000-\u001f\u007f-\u009f]/u.test(value);
export function validStartingCandidateDescriptor(value:unknown):value is StartingCandidateDescriptor {
  if(!object(value)||!exactKeys(value,['serial','generation'],['nameOverride','nameParts515','birthCounter447','birthId496','relationsCounter496','afterGearCounter496','birthGear496','possessions501','afterPossessionsCounter501','nameContext'])
    ||!Number.isInteger(value.serial)||Number(value.serial)<1||Number(value.serial)>STARTING_CANDIDATE_MAX_655||!uint32(value.generation))return false;
  if(Object.hasOwn(value,'birthCounter447')&&!uint32(value.birthCounter447))return false;
  if(Object.hasOwn(value,'birthId496')&&(!Number.isSafeInteger(value.birthId496)||Number(value.birthId496)<1||!Object.hasOwn(value,'birthCounter447')))return false;
  if(Object.hasOwn(value,'relationsCounter496')&&(!Object.hasOwn(value,'birthId496')||!uint32(value.relationsCounter496)||value.relationsCounter496<=Number(value.birthCounter447)))return false;
  if(Object.hasOwn(value,'afterGearCounter496')&&(!Object.hasOwn(value,'birthGear496')||!uint32(value.afterGearCounter496)||value.afterGearCounter496<=Number(value.relationsCounter496??value.birthCounter447)))return false;
  if(Object.hasOwn(value,'birthGear496')&&(!Object.hasOwn(value,'birthId496')||!validStartingGear496(value.birthGear496,Number(value.birthId496),SCHEMA_VERSION)))return false;
  if(Object.hasOwn(value,'possessions501')!==Object.hasOwn(value,'afterPossessionsCounter501'))return false;
  if(Object.hasOwn(value,'possessions501')&&(!uint32(value.afterGearCounter496)||!uint32(value.afterPossessionsCounter501)||value.afterPossessionsCounter501<value.afterGearCounter496||!validStartingPossessionsReceipt501(value.possessions501)))return false;
  if(Object.hasOwn(value,'nameContext')&&(!Object.hasOwn(value,'birthCounter447')||!validStartingNameContext(value.nameContext)))return false;
  if(Object.hasOwn(value,'nameParts515')&&(!Object.hasOwn(value,'birthId496')||Object.hasOwn(value,'nameOverride')||!validStartingNameEdit515(value.nameParts515)))return false;
  return !Object.hasOwn(value,'nameOverride')||validStartingCandidateName(value.nameOverride);
}
function validSelection(value:unknown):value is StartingParty['selected'] {
  return validDescriptors(value,STARTING_PARTY_COUNT);
}
export function validStartingParty(value:unknown):value is StartingParty {
  return object(value)&&exactKeys(value,['version','seed','selected'])&&value.version===1&&uint32(value.seed)&&validSelection(value.selected);
}
function requireSeed(seed:number):void {if(!uint32(seed))throw new Error('La graine des candidats est invalide.');}
function requireDescriptor(descriptor:StartingCandidateDescriptor):void {
  if(!validStartingCandidateDescriptor(descriptor))throw new Error('Le candidat de départ est invalide.');
}

/** Core StartingPawnUtility.DefaultStartingPawnRequest: in the tutorial every
 * starting or optional pawn is generated with mustBeCapableOfViolence. */
export interface StartingCandidateBirthOwner496 {
 allocate(serial?:number):number;
 names?(context:StartingNameContext|undefined):StartingNameContext|undefined;
 relations?(pawn:Pawn,scenario:ClassicScenarioSelection436,random:WorldGenerationRandom,context?:StartingNameContext):StartingNameState490|undefined;
 reject?(id:number):void;
 clearInitialTeam?():void;
 retain(descriptor:StartingCandidateDescriptor,pawn:Pawn,end:number,nameState:StartingNameState490|undefined,gear:MaterialPile[]):void;
 frontier():{end:number;nameState:StartingNameState490|undefined};
}
export interface StartingCandidateRules {capableOfViolence?:boolean;scenario?:ClassicScenarioSelection436;startingNames?:StartingNameBank;preferredNames?:readonly string[];worldNames491?:readonly StartingWorldName491[];births496?:StartingCandidateBirthOwner496}
/** PawnGenerator's own retry: a person who refuses violent work is not born;
 * the next generation of the same entry is tried instead (bounded). */
function admitted(seed:number,descriptor:StartingCandidateDescriptor,rules:StartingCandidateRules,version:number=SCHEMA_VERSION):StartingCandidateDescriptor {
  if(version>=446&&startingPawnRequest446(rules.scenario??'crashlanded',rules.capableOfViolence).mustBeCapableOfViolence){
    let current=descriptor;
    // GenerateNewPawnInternal never relaxes MustBeCapableOfViolence: its
    // 70/100-attempt escape hatches concern scenario checks and validators.
    for(let attempt=0;attempt<120;attempt++){
      if(violentWorkRefusal(previewStartingCandidate(seed,current,version,rules.scenario))===undefined)return current;
      if(attempt<119)current=rerollStartingCandidate(current);
    }
    throw Error('Aucun candidat capable de violence après 120 essais.');
  }
  let current=descriptor;
  for(let attempt=0;rules.capableOfViolence&&attempt<100&&violentWorkRefusal(previewStartingCandidate(seed,current,version,rules.scenario))!==undefined;attempt++)current=rerollStartingCandidate(current);
  return current;
}
export function createStartingCandidateRoster(seed:number,rules:StartingCandidateRules={},version:number=SCHEMA_VERSION):StartingCandidateDescriptor[] {
  requireSeed(seed);
  if(version>=447)return createStreamRoster447(seed,rules,version);
  const scenario=rules.scenario??'crashlanded',count=classicStartCount436(scenario);
  // Core generates the selected group until covered, then adds reserves.
  const roster=Array.from({length:count},(_,i)=>admitted(seed,{serial:i+1,generation:0},rules,version));
  // The first birth plus at most twenty whole-team renewals mirrors Core's
  // bounded starter-generation check. Reserves are not repeatedly regenerated.
  for(let attempt=0;attempt<20&&startingPartyMissingWork(seed,roster,scenario,version).length;attempt++){
    for(let index=0;index<count;index++)roster[index]=admitted(seed,rerollStartingCandidate(roster[index]!),rules,version);
  }
  for(let index=count;index<startPlan655(scenario).choices;index++)roster.push(admitted(seed,{serial:index+1,generation:0},rules,version));
  return roster;
}
/** One actual stream generates the chosen team, whole-team renewals, then
 * reserves. Each descriptor captures the boundary of its own admitted birth. */
function nextStreamCandidate447(random:WorldGenerationRandom,serial:number,generation:number,rules:StartingCandidateRules,version:number=SCHEMA_VERSION,nameContext?:StartingNameContext,onNameState490?:(state:StartingNameState490)=>void,added=false):StartingCandidateDescriptor {
 const scenario=rules.scenario??'crashlanded';
 let currentContext=nameContext;
 for(let attempt=0;attempt<120;attempt++){
  let nextState=currentContext?.nameState490,relationsCounter496:number|undefined,addictions:readonly StartingChemical447[]=[];
  const owner=rules.births496,birthCounter447=random.state.counter,birthId496=owner?.allocate(serial);
  const actualContext=owner?.names?.(currentContext)??currentContext;
  const pawn=drawStartingCandidate447(random,birthId496??serial,scenario,NAMES,version,actualContext,undefined,state=>{nextState=state;},{
   native:birthId496!==undefined,deferPostGear:birthId496!==undefined&&version>=NATIVE_STARTING_HUMAN_SCHEMA_496,beforeHealth:owner?.relations?(born,stream)=>{
    const context=actualContext&&nextState?{...actualContext,nameState490:nextState}:actualContext;
    nextState=owner.relations!(born,scenario,stream,context)??nextState;
    relationsCounter496=stream.state.counter;
   }:undefined,onAddictions:chemicals=>{addictions=chemicals;},
  });
  addictions=scenarioAddictions655(pawn,addictions,scenario);
  if(nextState)onNameState490?.(nextState);
  if(random.state.counter<=birthCounter447)throw Error('La limite du flux des candidats est atteinte.');
  // A scenario may impose a health state that puts everyone on the ground:
  // the hundredth try then keeps a living person instead of refusing the start.
  const bornHealthy=!pawn.nativeHuman||!!pawn.health&&(medicalStatus(pawn.health)==='mobile'||attempt>=100&&typeof scenario!=='string'&&!assessMedical(pawn.health).vitalFailure);
  // GenerateNewPawnInternal ignores the scenario from its seventieth try.
  if(bornHealthy&&(!rules.capableOfViolence||violentWorkRefusal(pawn)===undefined)
   &&(!owner||version<585||attempt>=70||scenarioAccepts655(pawn,scenario,random))){
   const gear=owner&&version>=NATIVE_STARTING_HUMAN_SCHEMA_496?makeStartingApparel496(pawn,scenario,random,version,()=>owner.allocate()):undefined;
   if(gear)gear.push(...makeStartingInventory496(pawn,scenario,random,addictions,()=>owner!.allocate()));
   const afterGearCounter496=gear?random.state.counter:undefined;
   if(gear)finishStartingBirthScenario496(pawn,scenario,random,gear,version);
   let possessions501:StartingPossession501[]|undefined;
   if(gear&&version>=STARTING_LOOSE_POSSESSIONS_SCHEMA_501){
    // AddNewPawn regenerates the receipt after inserting the original. A
    // replacement in an existing slot keeps NewGeneratedStartingPawn's pass.
    if(added)drawPawnStartingPossessions501(pawn,scenario,addictions,random,version);
    possessions501=drawPawnStartingPossessions501(pawn,scenario,addictions,random,version).possessions;
   }
   const descriptor={serial,generation,birthCounter447,...birthId496!==undefined?{birthId496}:{},...relationsCounter496!==undefined?{relationsCounter496}:{},...gear?{birthGear496:gear,afterGearCounter496}:{},...possessions501?{possessions501,afterPossessionsCounter501:random.state.counter}:{},...actualContext?{nameContext:actualContext}:{}};
   owner?.retain(descriptor,pawn,random.state.counter,nextState,gear??[]);return descriptor;
  }
  owner?.reject?.(pawn.id);
  if(generation===0xffffffff)throw Error('La limite de renouvellement de ce candidat est atteinte.');
  generation++;
  if(currentContext&&nextState)currentContext=Object.freeze({...currentContext,nameState490:nextState});
 }
 throw Error('Aucun candidat capable de violence après 120 essais.');
}
function createStreamRoster447(seed:number,rules:StartingCandidateRules,version:number):StartingCandidateDescriptor[] {
 const frontier=rules.births496?.frontier();
 const random=frontier?WorldGenerationRandom.fromState({seed,counter:frontier.end}):new WorldGenerationRandom(seed);
 const scenario=rules.scenario??'crashlanded',count=classicStartCount436(scenario);
 const bank=rules.startingNames?freezeStartingNameBank(rules.startingNames):undefined,roster:StartingCandidateDescriptor[]=[];
 let nameState=version>=STARTING_SOLID_NAMES_VERSION&&bank&&(bank.solidNames490||rules.preferredNames?.length)
  ?(version>=523?frontier?.nameState:undefined)??initialStartingNameState490(bank,rules.preferredNames):undefined;
 const captureState=(state:StartingNameState490)=>{nameState=state;};
 const worldNames=rules.worldNames491?freezeStartingWorldNames491(rules.worldNames491):undefined;
 const context=(serial?:number)=>bank?nameContextForRoster(seed,roster,bank,version,scenario,serial,nameState,worldNames):undefined;
 for(let index=0;index<count;index++)roster.push(nextStreamCandidate447(random,index+1,0,rules,version,context(),captureState,true));
 for(let attempt=0;attempt<20&&startingPartyMissingWork(seed,roster,scenario,version).length;attempt++){
  if(version>=STARTING_LOOSE_POSSESSIONS_SCHEMA_501&&rules.births496?.clearInitialTeam){
   const generations=roster.map(row=>row.generation);
   rules.births496.clearInitialTeam();roster.length=0;
   for(let index=0;index<count;index++)roster.push(nextStreamCandidate447(random,index+1,generations[index]!+1,rules,version,context(),captureState,true));
  }else for(let index=0;index<count;index++)roster[index]=nextStreamCandidate447(random,index+1,roster[index]!.generation+1,rules,version,context(index+1),captureState);
 }
 for(let index=count;index<startPlan655(scenario).choices;index++)roster.push(nextStreamCandidate447(random,index+1,0,rules,version,context(),captureState,true));
 return roster;
}
/** Snapshot exactly the current chooser's other names. Every birth stores
 * these inputs so a reorder or reroll can never change an existing replay.
 * Pre-map owners retain their own typed receipt, independent of the slots. */
function nameContextForRoster(seed:number,roster:readonly StartingCandidateDescriptor[],bank:StartingNameBank,version:number,scenario:ClassicScenarioSelection436,exceptSerial?:number,nameState?:StartingNameState490,worldNames?:readonly StartingWorldName491[]):StartingNameContext {
 const usedWords:string[]=[],usedNicknames:string[]=[],usedFullNames:[string,string][]=[],usedSingleNames:string[]=[];
 for(const descriptor of roster){
  if(descriptor.serial===exceptSerial)continue;
  if(descriptor.nameParts515){
   const name=descriptor.nameParts515;
   usedWords.push(...[name.first,name.nick,name.last].filter(Boolean));if(name.nick)usedNicknames.push(name.nick);
   usedFullNames.push([name.first,name.last]);continue;
  }
  if(descriptor.nameOverride!==undefined){
   usedWords.push(descriptor.nameOverride);
   if(nameState)usedSingleNames.push(descriptor.nameOverride);
   else if(bank.solidBios487)usedNicknames.push(descriptor.nameOverride);
   continue;
  }
  if(descriptor.birthCounter447===undefined||!descriptor.nameContext)throw Error('Le catalogue des noms doit appartenir à tous les candidats.');
  const generated:{name?:StartingNameTriple}={};
  drawStartingCandidate447(WorldGenerationRandom.fromState({seed,counter:descriptor.birthCounter447}),descriptor.birthId496??descriptor.serial,scenario,NAMES,version,descriptor.nameContext,value=>{generated.name=value;});
  if(!generated.name)throw Error('Le nom du candidat est absent du flux capturé.');
  usedWords.push(...[generated.name.first,generated.name.nick,generated.name.last].filter(Boolean));usedNicknames.push(generated.name.nick);
  usedFullNames.push([generated.name.first,generated.name.last]);
 }
 return startingNameContext(bank,usedWords,usedNicknames,usedFullNames,nameState,usedSingleNames,worldNames);
}
/** Independently addressed renewal (legacy/programmatic callers). A captured
 * roster needs rerollStartingCandidateForRoster, which owns its live counter.
 * Moving an entry or editing its label never changes a birth boundary. */
export function rerollStartingCandidate(descriptor:StartingCandidateDescriptor):StartingCandidateDescriptor {
  requireDescriptor(descriptor);
  if(descriptor.nameContext)throw Error("Renouvelez ce candidat depuis sa liste capturée.");
  if(descriptor.generation===0xffffffff)throw new Error('La limite de renouvellement de ce candidat est atteinte.');
  return {serial:descriptor.serial,generation:descriptor.generation+1};
}
/** Core RandomizePawn uses a do/while with num <= 20: one renewal is mandatory,
 * with at most twenty more attempts to cover the selected team. Renewing a
 * reserve cannot repair a missing selected skill, but remains equally bounded.
 * The rest of the roster and every caller-owned descriptor stay untouched. */
export function rerollStartingCandidateForRoster(seed:number,roster:readonly StartingCandidateDescriptor[],serial:number,rules:StartingCandidateRules={}):StartingCandidateDescriptor[] {
  requireSeed(seed);
  const offered=startPlan655(rules.scenario??'crashlanded').choices;
  if(!validDescriptors(roster,offered,offered))throw new Error('La liste des candidats est incomplète.');
  const result=roster.map(d=>({...d})),index=result.findIndex(d=>d.serial===serial);
  if(index<0)throw new Error('Le candidat à renouveler est absent de la liste.');
  if(roster.some(descriptor=>descriptor.birthCounter447!==undefined)&&!roster.every(descriptor=>descriptor.birthCounter447!==undefined))throw Error('Le flux doit appartenir aux huit candidats.');
  if(SCHEMA_VERSION>=447&&roster.every(descriptor=>descriptor.birthCounter447!==undefined)){
    const scenario=rules.scenario??'crashlanded',owned=rules.births496?.frontier();
    if(!owned&&roster.some(d=>d.birthId496!==undefined))throw Error('Le renouvellement exige le brouillon propriétaire.');
    let frontier=owned?.end??0,nameState=owned?.nameState;
    // Historical descriptor-only callers recover the last admitted boundary.
    for(const descriptor of owned?[]:roster){
      const random=WorldGenerationRandom.fromState({seed,counter:descriptor.birthCounter447!});
      let endState=descriptor.nameContext?.nameState490;
      drawStartingCandidate447(random,descriptor.serial,scenario,NAMES,SCHEMA_VERSION,descriptor.nameContext,undefined,state=>{endState=state;});
      if(random.state.counter<=descriptor.birthCounter447!)throw Error('La limite du flux des candidats est atteinte.');
      if(random.state.counter>frontier){frontier=random.state.counter;nameState=endState;}
    }
    const random=WorldGenerationRandom.fromState({seed,counter:frontier});
    const bank=roster[0]!.nameContext?.bank;
    let nameContext=bank?nameContextForRoster(seed,roster,bank,SCHEMA_VERSION,scenario,serial,nameState,roster[0]!.nameContext?.worldNames491):undefined;
    for(let attempt=0;attempt<21;attempt++){
      if(result[index]!.generation===0xffffffff)throw Error('La limite de renouvellement de ce candidat est atteinte.');
      result[index]=nextStreamCandidate447(random,serial,result[index]!.generation+1,rules,SCHEMA_VERSION,nameContext,state=>{nameState=state;});
      if(nameContext&&nameState)nameContext=Object.freeze({...nameContext,nameState490:nameState});
      if(!startingPartyMissingWork(seed,result.slice(0,classicStartCount436(scenario)),scenario,SCHEMA_VERSION).length)break;
    }
    return result;
  }
  for(let attempt=0;attempt<21;attempt++){
    result[index]=admitted(seed,rerollStartingCandidate(result[index]!),rules);
    const scenario=rules.scenario??'crashlanded';
    if(!startingPartyMissingWork(seed,result.slice(0,classicStartCount436(scenario)),scenario).length)break;
  }
  return result;
}
export function startingPartyFromRoster(seed:number,roster:readonly StartingCandidateDescriptor[]):StartingParty {
  requireSeed(seed);
  if(!validDescriptors(roster,STARTING_CANDIDATE_COUNT))throw new Error('La liste doit contenir huit candidats distincts.');
  return {version:1,seed,selected:roster.slice(0,STARTING_PARTY_COUNT).map(d=>({...d})) as StartingParty['selected']};
}

// Private, independently addressed birth channels. Neither preview, reroll nor
// name editing touches terrain generation or a simulation/incident RNG.
function hash(seed:number,serial:number,generation:number,salt:number):number {
  let n=(seed^Math.imul(serial,0x9e3779b1)^Math.imul(generation,0x85ebca6b)^salt)>>>0;
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
  return (n^(n>>>16))>>>0;
}
const NAMES=['Ada','Noé','Mina','Iris','Sacha','Léonie','Tao','Émile','Alma','Nils','Salomé','Basile','Rose','Marin','Lou','Camille','Jules','Léna','Maël','Inès','Alex','Charlie','Lucie','Simon','Ari','Éloïse','Robin','Gaël','Ambre','Eden','Milo','Soline'] as const;
/** Read by the lore registry (src/lore); the list is unchanged. */
export {NAMES as STARTING_CANDIDATE_NAMES};
/** The pre-361 draw ranks exactly the nine historical ids, in key order. */
const TRAIT_IDS=LEGACY_TRAIT_IDS;

/** Original bounded distributions over implemented content, not Core's full
 * pawn generator. Every skill has a real record; background gains apply once.
 * The trait subset has no imposed biography traits or skill modifiers.
 * Schema 372: the skills and passions are Core's (skill-generation-372.ts). */
function generateStartingCandidate(seed:number,descriptor:StartingCandidateDescriptor,version:number,scenario:ClassicScenarioSelection436):Pawn {
  requireSeed(seed);requireDescriptor(descriptor);
  if(version<447&&descriptor.birthCounter447!==undefined)throw Error('Le flux des candidats est incompatible avec cet ancien modèle.');
  const identity=descriptor.serial,birthSeed=hash(seed,identity,descriptor.generation,0x333b17),draw=(salt:number)=>hash(seed,identity,descriptor.generation,salt)/0x100000000;
  if(version>=447){
    const random=descriptor.birthCounter447===undefined?new WorldGenerationRandom(birthSeed):WorldGenerationRandom.fromState({seed,counter:descriptor.birthCounter447});
    const pawn=drawStartingCandidate447(random,descriptor.birthId496??identity,scenario,NAMES,version,descriptor.nameContext,undefined,undefined,{
     native:descriptor.birthId496!==undefined,resumeHealthAt:descriptor.relationsCounter496,resumePostGearAt:descriptor.afterGearCounter496,
    });
    // The chooser addresses slots. The prepared world retains the real birth
    // identity, including its identity-seeded head, for final transfer.
    pawn.id=identity;
    if(descriptor.nameParts515){if(version<515)throw Error('Le nom complet du départ est incompatible avec cet ancien modèle.');applyStartingNameEdit515(pawn,descriptor.nameParts515);}
    else if(descriptor.nameOverride!==undefined)renameStartingHuman496(pawn,descriptor.nameOverride);
    return pawn;
  }
  const originalName=NAMES[Math.floor(draw(0x333a11)*NAMES.length)]!;
  const pawn=startingPawn(identity,originalName,0,0,0,55,birthSeed);
  // Name is a separately editable label. Use the birth label for the visual
  // hash so a rename cannot create a different person on final materialization.
  if(descriptor.nameOverride!==undefined)pawn.name=descriptor.nameOverride;
  if(version>=446){
    const birth=drawStartingHumanBasics446(new WorldGenerationRandom(birthSeed),scenario);
    pawn.appearance=createPawnAppearance(birthSeed,identity,originalName,birth.sex);
    pawn.age=birth.age;
    // The existing age-condition model remains an adaptation, but it must
    // read this person's actual newly drawn age rather than the old age draw.
    const ailments=initialHumanAilments(birthSeed,identity,pawn.age);
    if(pawn.health?.ageAilments)delete pawn.health.ageAilments;
    if(ailments.length)(pawn.health??=createMedicalRecord(0)).ageAilments=ailments;
    else if(pawn.health)delete pawn.health;
  }else pawn.age=crashlandedHumanAge(birthSeed,identity,pawn.age!);
  // Schema 372: Core's GenerateSkills replaces the local birth levels below
  // (their private draws are then simply not read).
  const core372=isSkills372(version);
  const skills={lastResetTick:-1} as PawnSkills;
  BACKGROUND_SKILL_IDS.forEach((skill,index)=>{
    skills[skill]={level:core372?0:Math.floor(draw(0x333510+index)*5),xp:0,dailyXp:0,passion:0};
  });
  pawn.skills=skills;
  // Schema 370: Core's draw for a Colonist of the player colony (Offworld);
  // the tutorial's violence rule is the whole-candidate retry of admitted().
  // From 372 the background adds no gain (Core's skills read it).
  const background=isBackstories370(version)?drawCoreBackground370(backstoryStream370(birthSeed,identity),pawn.age.biologicalTicks,FACTION_BACKSTORY_FILTERS_370[startPlan655(scenario).faction]!)
    :generateBackground(birthSeed,identity,pawn.age);
  if(core372)assignBornBackground(version,pawn,background);else assignBackground(pawn,background);
  // Schema 361: Core order, traits before skills and passions (their skill
  // gains change the levels the passion ranking reads; Brawler forbids a
  // shooting passion). New salts only; every pre-361 draw is unchanged.
  const core361=isTraitsSchema361(version)?drawCoreTraits361({draw:salt=>draw(salt),sex:pawn.appearance?.sex??'none',ageYears:pawn.age.biologicalTicks/HUMAN_YEAR_TICKS,background:pawn.background!,...version>=362?{schema:version}:{}}):undefined;
  if(core372&&core361){
    // Schema 372: Core's GenerateSkills (levels with the backstory and trait
    // gains, then the passions, forced and conflicting ones included) on the
    // candidate's private skill stream; a rerolled candidate has a new one.
    if(core361.length)pawn.traits=core361;
    giveCoreSkills372(pawn,skillStream372(birthSeed,identity));
    bornWimpRecord362(pawn,0);
    return pawn;
  }
  if(core361)applyTraitSkillGains361(pawn.skills,core361);
  // A finite weighted passion budget rewards stronger available skills. This
  // is a local distribution, not a claim to reproduce Core's Gaussian budget.
  const eligible=BACKGROUND_SKILL_IDS.filter(skill=>!backgroundSkillRefusal(pawn,skill)&&!(core361&&traitForbidsPassion361(core361,skill)))
    .map((skill,index)=>({skill,rank:pawn.skills[skill]!.level+draw(0x333610+index)*3}))
    .sort((a,b)=>b.rank-a.rank||BACKGROUND_SKILL_IDS.indexOf(a.skill)-BACKGROUND_SKILL_IDS.indexOf(b.skill));
  let budget=3+Math.floor(draw(0x33360f)*4);
  for(let index=0;index<eligible.length&&budget>0;index++){
    const record=pawn.skills[eligible[index]!.skill] as SkillRecord;
    const major=budget>=2&&draw(0x333650+index)<.4;
    record.passion=major?2:1;budget-=major?2:1;
  }
  if(core361){
    if(core361.length)pawn.traits=core361;
    // Schema 362: a tortured artist's forced Art passion (after the local
    // budget, no draw) and a wimp's pain shock threshold on its record.
    traitForcedPassions362(pawn);bornWimpRecord362(pawn,0);
    return pawn;
  }
  const traits:TraitId[]=[],groups=new Set<string>(),count=draw(0x333700)<.35?3:2;
  const choices=TRAIT_IDS.map((id,index)=>({id,rank:draw(0x333710+index)})).sort((a,b)=>a.rank-b.rank||a.id.localeCompare(b.id));
  for(const {id} of choices){
    const group=TRAITS[id].group;if(groups.has(group))continue;
    traits.push(id);groups.add(group);if(traits.length===count)break;
  }
  pawn.traits=traits;
  return pawn;
}

export function previewStartingCandidate(seed:number,descriptor:StartingCandidateDescriptor,version:number=SCHEMA_VERSION,scenario:ClassicScenarioSelection436='crashlanded'):Pawn {
 const pawn=generateStartingCandidate(seed,descriptor,version,scenario);
 if(version<447&&scenario==='lost-tribe'){
  const random=new WorldGenerationRandom(combineWorldSeed(seed,combineWorldSeed(descriptor.serial,descriptor.generation)));
  if(random.value()<.5){pawn.health??=createMedicalRecord(0);pawn.health.malnutrition=Math.round(random.float(.2,.4)*MALNUTRITION_UNIT);}
  // ScenPart_PawnModifier also checks its chance in Notify_PawnGenerated,
  // even when ForcedHediff's post-generation hook is empty. SetNeedLevel
  // follows it in XML order; a chance of one itself consumes no draw.
  if(version>=446)random.value();
  pawn.hunger=random.float(0,.1)*100;
 }
 return pawn;
}
/** Only these allocation-dependent fields change. All birth data, nested
 * records and needs are freshly owned and identical to the advertised person. */
export function materializeStartingCandidate(seed:number,descriptor:StartingCandidateDescriptor,id:number,x:number,z:number,version?:number,scenario?:ClassicScenarioSelection436):Pawn {
  if(descriptor.birthId496!==undefined)throw Error('La personne déjà née appartient à son brouillon de création.');
  if(!Number.isSafeInteger(id)||id<=0||!Number.isInteger(x)||!Number.isInteger(z)||x<0||z<0)throw new Error('Placement du candidat invalide.');
  // Without a version: the current traits of the preview, and no 256 mind (the historical default 255).
  const pawn=previewStartingCandidate(seed,descriptor,version??SCHEMA_VERSION,scenario);
  pawn.id=id;pawn.x=x;pawn.z=z;if(version!==undefined&&isSchema256Or257(version))constructHumanConditionMind256(pawn,version);
  if(Number(version)>=660)delete pawn.medicalCare;// Schema 660: the default of a colonist.
  return pawn;
}
function requirePreviewSelection(seed:number,selected:readonly StartingCandidateDescriptor[],scenario:ClassicScenarioSelection436):void {
  requireSeed(seed);
  if(scenario==='crashlanded'? !validSelection(selected):selected.length!==classicStartCount436(scenario)||!selected.every(validStartingCandidateDescriptor)||new Set(selected.map(d=>d.serial)).size!==selected.length)
   throw new Error('Le nombre de candidats distincts doit correspondre au scénario.');
}
export function previewStartingParty(seed:number,selected:readonly StartingCandidateDescriptor[],version:number=SCHEMA_VERSION,scenario:ClassicScenarioSelection436='crashlanded'):StartingPartyPreview {
  requirePreviewSelection(seed,selected,scenario);
  const pawns=selected.map(d=>previewStartingCandidate(seed,d,version,scenario));
  return {pawns,relationships:selected[0]?.relationsCounter496===undefined?generateStartingCandidateRelationships(seed,pawns,version):{links:[]}};
}
/** True delivered incapacities only. The nine current traits have no work
 * disable tags; their mood, learning and social effects are not incapacities.
 * Zero skill, work priority or an initial age ailment cannot make this warning.
 * Deliberate team reordering may leave gaps; the caller may continue anyway. */
export function startingPartyMissingWork(seed:number,selected:readonly StartingCandidateDescriptor[],scenario:ClassicScenarioSelection436='crashlanded',version:number=SCHEMA_VERSION):readonly WorkType[] {
  requirePreviewSelection(seed,selected,scenario);
  const pawns=selected.map(d=>previewStartingCandidate(seed,d,version,scenario));
  return STARTING_REQUIRED_WORK.filter(work=>pawns.every(p=>backgroundWorkRefusal(p,work)!==undefined));
}
