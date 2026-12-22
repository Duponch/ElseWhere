import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import type {AnimalSpeciesId} from './animal-species.ts';
import type {TraitId} from './traits.ts';
import type {ResearchProject} from './research.ts';
import type {StructureKind} from './types.ts';
import {scenarioCatalog655,SCENARIO_HEDIFFS_655,SCENARIO_NEEDS_655,SCENARIO_CONDITIONS_655,SCENARIO_INCIDENTS_655,SCENARIO_QUESTS_655,SCENARIO_STATS_655,
 type ScenarioHediff655,type ScenarioNeed655,type ScenarioCondition655,type ScenarioIncident655,type ScenarioQuest655,type ScenarioStat655} from './scenario-catalog-655.ts';

/** Schema 655: a scenario is data, as RimWorld's `Scenario`: a player faction and
 * an ordered list of typed parts, each named after its Core ScenPartDef. The four
 * classic starts are instances of it (scenario-classics-655.ts); a scenario
 * written, drawn or imported by the player is another one, kept in the profile
 * of its game. Nothing in it is ever executed: unknown parts, fields, items or
 * values are refused. */
export const SCENARIO_SCHEMA_655=655 as const;
export const isScenarioSchema655=(version:unknown):boolean=>typeof version==='number'&&Number.isSafeInteger(version)&&version>=SCENARIO_SCHEMA_655;

export type ScenarioFaction655='PlayerColony'|'PlayerTribe';
/** PawnGenerationContext. */
export type ScenarioContext655='All'|'PlayerStarter'|'NonPlayer';
/** ScenPart_PawnModifier; `hideOffMap` acts on forced health states only, as in Core. */
export interface ScenarioModifier655 {chance:number;context:ScenarioContext655;hideOffMap?:true}
export type ScenarioPart655=
 |{def:'ConfigPage_ConfigureStartingPawns';count:number;choices:number}
 |{def:'PlayerPawnsArriveMethod';method:'Standing'|'DropPods'}
 |{def:'StartingThing_Defined';item:ItemId;count:number}
 |{def:'StartingAnimal';kind:AnimalSpeciesId|null;count:number;bond:number}
 |{def:'ScatterThingsNearPlayerStart';item:ItemId;count:number;roof:boolean}
 |{def:'ScatterThingsAnywhere';item:ItemId|'ship-chunk';count:number;roof:boolean}
 |{def:'StartingResearch';project:ResearchProject}
 |{def:'GameStartDialog';text:string}
 |{def:'PawnFilter_Age';min:number;max:number}
 |({def:'ForcedTrait';trait:TraitId}&ScenarioModifier655)
 |({def:'ForcedHediff';hediff:ScenarioHediff655;min:number;max:number}&ScenarioModifier655)
 |({def:'SetNeedLevel';need:ScenarioNeed655;min:number;max:number}&ScenarioModifier655)
 |({def:'Naked'}&ScenarioModifier655)
 |{def:'NoPossessions'}
 |{def:'OnPawnDeathExplode';radius:number;damage:'Bomb'|'Flame'}
 |{def:'StatFactor';stat:ScenarioStat655;factor:number}
 |{def:'PermanentGameCondition';condition:ScenarioCondition655}
 |{def:'GameCondition_Planetkiller';days:number}
 |{def:'CreateIncident';incident:ScenarioIncident655;intervalDays:number;minDays:number;maxDays:number;repeat:boolean}
 |{def:'DisableIncident';incident:ScenarioIncident655}
 |{def:'CreateQuest';quest:ScenarioQuest655}
 |{def:'DisableQuest';quest:ScenarioQuest655}
 |{def:'Rule_DisallowBuilding';building:StructureKind}
 |{def:'Rule_DisallowDesignator_ZoneAdd_Growing'}
 |{def:'Rule_DisallowDesignator_Mine'}
 |{def:'Rule_DisallowDesignator_Hunt'}
 |{def:'Rule_DisallowDesignator_Tame'};
export type ScenarioPartDef655=ScenarioPart655['def'];
export type ScenarioPartOf655<D extends ScenarioPartDef655>=Extract<ScenarioPart655,{def:D}>;
export interface Scenario655 {name:string;summary:string;description:string;faction:ScenarioFaction655;parts:ScenarioPart655[]}

/** Scenario.NameMaxLength, SummaryMaxLength and DescriptionMaxLength. */
export const SCENARIO_TEXT_LIMITS_655=Object.freeze({name:55,summary:300,description:1000,dialog:2000});
/** Page_ScenarioEditor has no limit; a saved game needs one. */
export const SCENARIO_PARTS_MAX_655=80;
export const SCENARIO_CHOICES_MAX_655=10;

export type ScenarioCategory655='fixed'|'filter'|'starting-important'|'modifier'|'rule'|'starting-item'|'world-thing'|'condition'|'misc';
/** ScenPartDef: category, selectionWeight, summaryPriority, maxUses. `random`
 * is canBeRandomlyAdded, `removable` PlayerAddRemovable. */
export interface ScenarioPartFact655 {category:ScenarioCategory655;weight:number;priority:number;maxUses:number;random:boolean;removable:boolean}
const fact=(category:ScenarioCategory655,weight:number,priority:number,maxUses=9999,random=true):ScenarioPartFact655=>Object.freeze({category,weight,priority,maxUses,random:random&&category!=='fixed'&&category!=='misc',removable:category!=='fixed'});
/** ScenParts_*.xml of Core 1.6.4871, in the order of the files. */
export const SCENARIO_PART_FACTS_655:Readonly<Record<ScenarioPartDef655,ScenarioPartFact655>>=Object.freeze({
 ConfigPage_ConfigureStartingPawns:fact('fixed',0,500,1),
 PlayerPawnsArriveMethod:fact('fixed',0,470,1),
 GameStartDialog:fact('misc',0,0,1),
 PawnFilter_Age:fact('filter',1,475,1),
 OnPawnDeathExplode:fact('modifier',.7,461,1),
 ForcedTrait:fact('modifier',1,460),
 ForcedHediff:fact('modifier',1,459),
 Naked:fact('modifier',1,458),
 SetNeedLevel:fact('modifier',1,457),
 StartingResearch:fact('starting-important',.2,400),
 StartingAnimal:fact('starting-important',1,305),
 GameCondition_Planetkiller:fact('condition',.8,400,1),
 PermanentGameCondition:fact('condition',1,350),
 NoPossessions:fact('rule',.1,390,1),
 Rule_DisallowDesignator_ZoneAdd_Growing:fact('rule',.25,380,1),
 Rule_DisallowDesignator_Mine:fact('rule',.25,380,1),
 Rule_DisallowDesignator_Hunt:fact('rule',.25,380,1),
 Rule_DisallowDesignator_Tame:fact('rule',.25,380,1),
 StatFactor:fact('rule',1,379),
 CreateIncident:fact('rule',1,361),
 DisableIncident:fact('rule',1,360),
 CreateQuest:fact('rule',1,361,9999,false),
 DisableQuest:fact('rule',1,360,9999,false),
 Rule_DisallowBuilding:fact('rule',1,359),
 StartingThing_Defined:fact('starting-item',1,300),
 ScatterThingsNearPlayerStart:fact('starting-item',1,295),
 ScatterThingsAnywhere:fact('world-thing',1,100),
});
export const SCENARIO_PART_DEFS_655:readonly ScenarioPartDef655[]=Object.freeze(Object.keys(SCENARIO_PART_FACTS_655) as ScenarioPartDef655[]);
export const isScenarioModifier655=(part:ScenarioPart655):part is Extract<ScenarioPart655,ScenarioModifier655>=>Object.hasOwn(part,'context');
/** ScenPart_PawnModifier.context.Includes. */
export const modifierIncludes655=(part:ScenarioModifier655,context:'PlayerStarter'|'NonPlayer'):boolean=>part.context==='All'||part.context===context;

const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const exact=(v:Record<string,unknown>,keys:readonly string[],optional:readonly string[]=[]):boolean=>{
 const own=Reflect.ownKeys(v);
 return keys.every(k=>Object.hasOwn(v,k))&&own.every(k=>{
  if(typeof k!=='string'||!keys.includes(k)&&!optional.includes(k))return false;
  const d=Object.getOwnPropertyDescriptor(v,k)!;return d.enumerable===true&&Object.hasOwn(d,'value');
 });
};
const text=(v:unknown,max:number,min=0):v is string=>typeof v==='string'&&v.length>=min&&v.length<=max&&!/[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/.test(v);
const whole=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max;
const real=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const among=(v:unknown,list:readonly string[]|ReadonlySet<string>):boolean=>typeof v==='string'&&(Array.isArray(list)?list.includes(v):(list as ReadonlySet<string>).has(v));
export const SCENARIO_COUNT_MAX_655=100_000;
/** One unit per Thing: a stack limit of one makes as many Things as units. */
export const SCENARIO_SINGLE_MAX_655=60;

/** Field names of each part beyond `def` (and the modifier's own three). */
function validFields(def:ScenarioPartDef655,p:Record<string,unknown>):boolean {
 const catalog=scenarioCatalog655();
 const keys=(own:readonly string[],modifier=false)=>exact(p,['def',...own,...modifier?['chance','context']:[]],modifier?['hideOffMap']:[]);
 const modifier=()=>real(p.chance,0,1)&&(p.context==='All'||p.context==='PlayerStarter'||p.context==='NonPlayer')&&(!Object.hasOwn(p,'hideOffMap')||p.hideOffMap===true&&def==='ForcedHediff'&&p.context!=='NonPlayer');
 const range=(min:number,max:number)=>real(p.min,min,max)&&real(p.max,min,max)&&Number(p.min)<=Number(p.max);
 const quantity=(items:ReadonlySet<string>)=>among(p.item,items)&&whole(p.count,1,catalog.single.has(String(p.item))?SCENARIO_SINGLE_MAX_655:SCENARIO_COUNT_MAX_655);
 switch(def){
  case 'ConfigPage_ConfigureStartingPawns':return keys(['count','choices'])&&whole(p.count,1,SCENARIO_CHOICES_MAX_655)&&whole(p.choices,Number(p.count),SCENARIO_CHOICES_MAX_655);
  case 'PlayerPawnsArriveMethod':return keys(['method'])&&(p.method==='Standing'||p.method==='DropPods');
  case 'StartingThing_Defined':return keys(['item','count'])&&quantity(catalog.items);
  case 'ScatterThingsNearPlayerStart':return keys(['item','count','roof'])&&typeof p.roof==='boolean'&&quantity(catalog.scatter);
  case 'ScatterThingsAnywhere':return keys(['item','count','roof'])&&typeof p.roof==='boolean'&&(p.item==='ship-chunk'?whole(p.count,1,SCENARIO_SINGLE_MAX_655):quantity(catalog.scatter));
  case 'StartingAnimal':return keys(['kind','count','bond'])&&(p.kind===null||among(p.kind,catalog.animals))&&whole(p.count,1,SCENARIO_SINGLE_MAX_655)&&real(p.bond,0,1);
  case 'StartingResearch':return keys(['project'])&&among(p.project,catalog.research);
  case 'GameStartDialog':return keys(['text'])&&text(p.text,SCENARIO_TEXT_LIMITS_655.dialog,1);
  // ScenPart_PawnFilter_Age.MakeValid: 15 to 120, maximum 19 or more, four years apart.
  case 'PawnFilter_Age':return keys(['min','max'])&&whole(p.min,15,120)&&whole(p.max,19,120)&&Number(p.max)-Number(p.min)>=4;
  case 'ForcedTrait':return keys(['trait'],true)&&modifier()&&among(p.trait,catalog.traits);
  case 'ForcedHediff':return keys(['hediff','min','max'],true)&&modifier()&&typeof p.hediff==='string'&&Object.hasOwn(SCENARIO_HEDIFFS_655,p.hediff)&&range(0,SCENARIO_HEDIFFS_655[p.hediff as ScenarioHediff655].max);
  case 'SetNeedLevel':return keys(['need','min','max'],true)&&modifier()&&among(p.need,SCENARIO_NEEDS_655)&&range(0,1);
  case 'Naked':return keys([],true)&&modifier();
  case 'OnPawnDeathExplode':return keys(['radius','damage'])&&real(p.radius,.1,50)&&(p.damage==='Bomb'||p.damage==='Flame');
  case 'StatFactor':return keys(['stat','factor'])&&among(p.stat,SCENARIO_STATS_655)&&real(p.factor,0,100);
  case 'PermanentGameCondition':return keys(['condition'])&&among(p.condition,SCENARIO_CONDITIONS_655);
  case 'GameCondition_Planetkiller':return keys(['days'])&&real(p.days,.1,100_000);
  case 'CreateIncident':return keys(['incident','intervalDays','minDays','maxDays','repeat'])&&among(p.incident,SCENARIO_INCIDENTS_655)&&[p.intervalDays,p.minDays,p.maxDays].every(n=>real(n,0,100_000))&&typeof p.repeat==='boolean';
  case 'DisableIncident':return keys(['incident'])&&among(p.incident,SCENARIO_INCIDENTS_655);
  case 'CreateQuest':case 'DisableQuest':return keys(['quest'])&&among(p.quest,SCENARIO_QUESTS_655);
  case 'Rule_DisallowBuilding':return keys(['building'])&&among(p.building,catalog.buildings);
  case 'NoPossessions':case 'Rule_DisallowDesignator_ZoneAdd_Growing':case 'Rule_DisallowDesignator_Mine':case 'Rule_DisallowDesignator_Hunt':case 'Rule_DisallowDesignator_Tame':return keys([]);
 }
}
export function validScenarioPart655(value:unknown):value is ScenarioPart655 {
 return plain(value)&&typeof value.def==='string'&&Object.hasOwn(SCENARIO_PART_FACTS_655,value.def)&&validFields(value.def as ScenarioPartDef655,value);
}

const near=(a:number,b:number)=>Math.abs(a-b)<1e-9;
const sharedContext=(a:ScenarioContext655,b:ScenarioContext655)=>a==='All'||b==='All'||a===b;
/** GameConditionDef.CanCoexistWith: never itself, nor its exclusive conditions. */
export function conditionsCoexist655(a:ScenarioCondition655,b:ScenarioCondition655):boolean {
 if(a===b)return false;
 const psychic=(c:ScenarioCondition655)=>c==='PsychicDrone'||c==='PsychicSoothe';
 return !(psychic(a)&&psychic(b));
}
/** ScenPart.CanCoexistWith of the concerned classes. */
export function partsCoexist655(a:ScenarioPart655,b:ScenarioPart655):boolean {
 if(a.def==='ForcedTrait'&&b.def==='ForcedTrait')return !(a.trait===b.trait&&sharedContext(a.context,b.context));
 if(a.def==='PermanentGameCondition'&&b.def==='PermanentGameCondition')return conditionsCoexist655(a.condition,b.condition);
 if((a.def==='CreateIncident'||a.def==='DisableIncident')&&(b.def==='CreateIncident'||b.def==='DisableIncident'))return a.incident!==b.incident;
 if(a.def==='DisableQuest'&&b.def==='CreateQuest'||a.def==='CreateQuest'&&b.def==='DisableQuest')return a.quest!==b.quest;
 if(a.def==='GameCondition_Planetkiller'&&b.def==='GameCondition_Planetkiller')return false;
 return true;
}
/** GenMath.ChanceEitherHappens. */
const either=(a:number,b:number)=>Math.min(1,a+(1-a)*b);
/** ScenPart.TryMerge: `a` absorbs `b` when they say the same thing. */
export function mergeParts655(a:ScenarioPart655,b:ScenarioPart655):ScenarioPart655|undefined {
 if(a.def!==b.def){
  if((a.def==='CreateIncident'||a.def==='DisableIncident')&&(b.def==='CreateIncident'||b.def==='DisableIncident')&&a.incident===b.incident)return a;
  return undefined;
 }
 const count=(n:number,m:number,item:string)=>Math.min(n+m,scenarioCatalog655().single.has(item)||item==='ship-chunk'?SCENARIO_SINGLE_MAX_655:SCENARIO_COUNT_MAX_655);
 if((a.def==='StartingThing_Defined'||a.def==='ScatterThingsAnywhere'||a.def==='ScatterThingsNearPlayerStart')&&a.item===(b as typeof a).item)return {...a,count:count(a.count,(b as typeof a).count,a.item)} as ScenarioPart655;
 if(a.def==='StartingAnimal'&&b.def==='StartingAnimal'&&a.kind===b.kind)return {...a,count:Math.min(SCENARIO_SINGLE_MAX_655,a.count+b.count)};
 if(a.def==='ForcedHediff'&&b.def==='ForcedHediff'&&a.hediff===b.hediff||a.def==='SetNeedLevel'&&b.def==='SetNeedLevel'&&a.need===b.need)return {...a,chance:either(a.chance,(b as typeof a).chance)} as ScenarioPart655;
 if(a.def==='StatFactor'&&b.def==='StatFactor'&&a.stat===b.stat)return {...a,factor:Math.min(100,a.factor*b.factor)};
 if(a.def==='Rule_DisallowBuilding'&&b.def==='Rule_DisallowBuilding'&&a.building===b.building)return a;
 if(a.def==='StartingResearch'&&b.def==='StartingResearch'&&a.project===b.project)return a;
 return undefined;
}
/** Limits of a start in Elsewhere, absent from Core: what one landing can hold. */
export const SCENARIO_ANIMALS_MAX_655=60,SCENARIO_STACKS_MAX_655=1500;
export type ScenarioIssue655={part:number;reason:'uses'|'coexist'|'missing'|'space'};
/** Page_ScenarioEditor.CheckAllPartsCompatible: maxUses, then every pair. The
 * two fixed pages must exist once, as in every Core scenario. */
export function scenarioIssue655(parts:readonly ScenarioPart655[]):ScenarioIssue655|undefined {
 for(const def of ['ConfigPage_ConfigureStartingPawns','PlayerPawnsArriveMethod'] as const)if(!parts.some(p=>p.def===def))return {part:-1,reason:'missing'};
 const uses=new Map<ScenarioPartDef655,number>();let animals=0,stacks=0;
 for(const [index,part] of parts.entries()){
  const n=(uses.get(part.def)??0)+1;uses.set(part.def,n);if(n>SCENARIO_PART_FACTS_655[part.def].maxUses)return {part:index,reason:'uses'};
  for(let other=0;other<index;other++)if(!partsCoexist655(part,parts[other]!))return {part:index,reason:'coexist'};
  if(part.def==='StartingAnimal')animals+=part.count;
  else if(part.def==='StartingThing_Defined'||part.def==='ScatterThingsNearPlayerStart'||part.def==='ScatterThingsAnywhere')stacks+=Math.ceil(part.count/(part.item==='ship-chunk'?1:ITEM_DEFINITIONS[part.item].stackLimit));
  if(animals>SCENARIO_ANIMALS_MAX_655||stacks>SCENARIO_STACKS_MAX_655)return {part:index,reason:'space'};
 }
 return undefined;
}
/** Strict shape of a whole scenario, compatible parts included. */
export function validScenario655(value:unknown):value is Scenario655 {
 return plain(value)&&exact(value,['name','summary','description','faction','parts'])
  &&text(value.name,SCENARIO_TEXT_LIMITS_655.name,1)&&value.name.trim()===value.name&&text(value.summary,SCENARIO_TEXT_LIMITS_655.summary)&&text(value.description,SCENARIO_TEXT_LIMITS_655.description)
  &&(value.faction==='PlayerColony'||value.faction==='PlayerTribe')&&Array.isArray(value.parts)&&Object.getPrototypeOf(value.parts)===Array.prototype&&value.parts.length<=SCENARIO_PARTS_MAX_655
  &&Reflect.ownKeys(value.parts).length===value.parts.length+1&&value.parts.every(validScenarioPart655)&&scenarioIssue655(value.parts as ScenarioPart655[])===undefined;
}
export const partsOf655=<D extends ScenarioPartDef655>(scenario:Pick<Scenario655,'parts'>,def:D):ScenarioPartOf655<D>[]=>scenario.parts.filter((p):p is ScenarioPartOf655<D>=>p.def===def);
export const partOf655=<D extends ScenarioPartDef655>(scenario:Pick<Scenario655,'parts'>,def:D):ScenarioPartOf655<D>|undefined=>scenario.parts.find((p):p is ScenarioPartOf655<D>=>p.def===def);
/** Scenario.CanReorder: a fixed part never moves, and nothing passes above one. */
export function canMovePart655(parts:readonly ScenarioPart655[],index:number,step:-1|1):boolean {
 const part=parts[index],other=parts[index+step];
 return !!part&&!!other&&SCENARIO_PART_FACTS_655[part.def].removable&&SCENARIO_PART_FACTS_655[other.def].removable;
}
/** Value equality of two scenarios (a stable key order is not required). */
export function sameScenario655(a:unknown,b:unknown):boolean {
 if(a===b)return true;
 if(typeof a==='number'&&typeof b==='number')return near(a,b);
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>sameScenario655(v,b[i]));
 if(!plain(a)||!plain(b))return false;
 const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&sameScenario655(a[k],b[k]));
}
