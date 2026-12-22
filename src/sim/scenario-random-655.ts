import {monoThingIdHash481} from './raid-water-plan-481.ts';
import {TRAITS,type TraitId} from './traits.ts';
import {VerseRand} from './verse-rand.ts';
import {SCENARIO_CONDITIONS_655,SCENARIO_HEDIFFS_655,SCENARIO_INCIDENTS_655,SCENARIO_NEEDS_655,SCENARIO_QUESTS_655,SCENARIO_STATS_655,scenarioCatalog655,scenarioItemValue655,
 type ScenarioHediff655,type ScenarioIncident655} from './scenario-catalog-655.ts';
import {SCENARIO_COUNT_MAX_655,SCENARIO_PART_DEFS_655,SCENARIO_PART_FACTS_655,SCENARIO_SINGLE_MAX_655,mergeParts655,partsCoexist655,scenarioIssue655,
 type Scenario655,type ScenarioCategory655,type ScenarioFaction655,type ScenarioPart655,type ScenarioPartDef655} from './scenario-model-655.ts';
import type {ItemId} from './items.ts';
import type {ResearchProject} from './research.ts';
import type {StructureKind} from './types.ts';

/** ScenarioMaker.GenerateNewRandomScenario and the Randomize method of every
 * ScenPart: the same streams, counts, weights and ranges, over the content
 * that Elsewhere has. A seed always writes the same scenario. */

/** FactionDef.startingResearchTags: what each faction already knows. */
export const FACTION_RESEARCH_655:Readonly<Record<ScenarioFaction655,readonly ResearchProject[]>>=Object.freeze({
 PlayerColony:['complex-clothing','air-conditioning','stonecutting','complex-furniture','electricity','passive-cooler','nutrient-paste'],
 PlayerTribe:['psychoid-brewing','tree-sowing','passive-cooler','pemmican','recurve-bow'],
});
/** ScenPart_StartingResearch.NonRedundantResearchProjects. */
export const offeredResearch655=(faction:ScenarioFaction655):readonly ResearchProject[]=>
 scenarioCatalog655().researchList.filter(project=>!FACTION_RESEARCH_655[faction].includes(project));

const rounded=(value:number)=>Math.round(value*100)/100;
/** ScenPart_StartingAnimal.PetCountChances. */
const PET_COUNTS:readonly (readonly [number,number])[]=[[1,20],[2,10],[3,5],[4,3],[5,1],[6,1],[7,1],[8,1],[9,1],[10,.1],[11,.1],[12,.1],[13,.1],[14,.1]];
/** ScenPart_DisallowBuilding.RandomizableBuildingDefs. */
const RANDOM_BUILDINGS:readonly StructureKind[]=['wall','mini-turret','orbital-beacon','battery','spike-trap','cooler','heater'];
const RANDOM_CREATED:readonly ScenarioIncident655[]=['Eclipse','ToxicFallout','SolarFlare'];
const RANDOM_REMOVED:readonly ScenarioIncident655[]=['TraderCaravanArrival','OrbitalTraderArrival','WandererJoin','Eclipse','ToxicFallout','SolarFlare'];
const pick=<T>(random:VerseRand,list:readonly T[]):T=>random.randomElement(list)!;

/** ScenPart_PawnFilter_Age.MakeAllowedAgeRangeValid. */
export function validAges655(min:number,max:number):{min:number;max:number} {
 const top=Math.max(19,Math.min(120,Math.round(max)));
 return {max:top,min:Math.max(15,Math.min(Math.round(min),top-4))};
}
/** ScenarioMaker.MakeScenPart then ScenPart.Randomize. */
export function randomPart655(def:ScenarioPartDef655,random:VerseRand,faction:ScenarioFaction655):ScenarioPart655 {
 const modifier=()=>({chance:rounded(random.rangeFloat(.05,1)),context:pick(random,['All','PlayerStarter','NonPlayer'] as const)});
 const thing=(chunk=false):{item:ItemId|'ship-chunk';count:number}=>{
  const catalog=scenarioCatalog655(),item=pick<ItemId|'ship-chunk'>(random,chunk?[...catalog.itemList,'ship-chunk']:catalog.itemList),wanted=Math.ceil(random.range(200,2000)/scenarioItemValue655(item));
  return {item,count:Math.max(1,Math.min(item==='ship-chunk'||catalog.single.has(item)?SCENARIO_SINGLE_MAX_655:SCENARIO_COUNT_MAX_655,Number.isFinite(wanted)?wanted:1))};
 };
 switch(def){
  case 'ConfigPage_ConfigureStartingPawns':return {def,count:random.rangeInclusive(1,6),choices:10};
  case 'PlayerPawnsArriveMethod':return {def,method:random.value<.5?'DropPods':'Standing'};
  case 'GameStartDialog':return {def,text:'Votre histoire commence ici.'};
  case 'PawnFilter_Age':{
   let min=15,max=120;const which=random.rangeInclusive(0,2);
   if(which!==1)min=random.range(20,60);
   if(which!==0)max=random.range(20,60);
   return {def,...validAges655(min,max)};
  }
  case 'OnPawnDeathExplode':return {def,radius:rounded(random.rangeInclusive(3,8)-.1),damage:pick(random,['Bomb','Flame'] as const)};
  case 'ForcedTrait':{
   const own=modifier(),kinds=new Map<string,TraitId[]>();for(const id of scenarioCatalog655().traitList){const key=TRAITS[id].def!;kinds.set(key,[...kinds.get(key)??[],id]);}
   return {def,trait:pick(random,pick(random,[...kinds.values()])),...own};
  }
  case 'ForcedHediff':{
   const own=modifier(),hediff=pick(random,Object.keys(SCENARIO_HEDIFFS_655) as ScenarioHediff655[]),top=SCENARIO_HEDIFFS_655[hediff].max,max=random.rangeFloat(top*.2,top*.95);
   return {def,hediff,max,min:max*random.rangeFloat(0,.95),...own};
  }
  case 'SetNeedLevel':{const own=modifier(),need=pick(random,SCENARIO_NEEDS_655),max=random.rangeFloat(0,1);return {def,need,max,min:max*random.rangeFloat(0,.95),...own};}
  case 'Naked':return {def,...modifier()};
  case 'StartingResearch':return {def,project:pick(random,offeredResearch655(faction))};
  case 'StartingAnimal':{const kind=random.value<.5?null:pick(random,scenarioCatalog655().animalList);return {def,kind,count:random.randomElementByWeight(PET_COUNTS,row=>row[1])![0],bond:0};}
  case 'GameCondition_Planetkiller':return {def,days:Math.round(random.rangeFloat(90,500))};
  case 'PermanentGameCondition':return {def,condition:pick(random,SCENARIO_CONDITIONS_655)};
  case 'StatFactor':return {def,stat:pick(random,SCENARIO_STATS_655),factor:rounded(random.rangeFloat(.1,3))};
  case 'CreateIncident':{const incident=pick(random,RANDOM_CREATED),interval=Math.max(0,15*random.gaussian()+30);return {def,incident,intervalDays:interval,minDays:interval,maxDays:0,repeat:random.range(0,100)<50};}
  case 'DisableIncident':return {def,incident:pick(random,RANDOM_REMOVED)};
  case 'CreateQuest':case 'DisableQuest':return {def,quest:pick(random,SCENARIO_QUESTS_655)};
  case 'Rule_DisallowBuilding':return {def,building:pick(random,RANDOM_BUILDINGS)};
  case 'StartingThing_Defined':{const own=thing();return {def,item:own.item as ItemId,count:own.count};}
  case 'ScatterThingsNearPlayerStart':{const own=thing();return {def,item:own.item as ItemId,count:own.count,roof:true};}
  case 'ScatterThingsAnywhere':return {def,...thing(true),roof:true};
  default:return {def} as ScenarioPart655;
 }
}
/** ScenarioMaker.AddableParts. */
export const addableParts655=(parts:readonly ScenarioPart655[]):readonly ScenarioPartDef655[]=>
 SCENARIO_PART_DEFS_655.filter(def=>parts.filter(part=>part.def===def).length<SCENARIO_PART_FACTS_655[def].maxUses);

const CATEGORIES:readonly (readonly [ScenarioCategory655,min:number,max:number])[]=[['filter',-1,2],['starting-important',0,2],['modifier',-1,2],['rule',-2,3],['starting-item',0,6],['world-thing',-3,6],['condition',-1,2]];
/** A made part that has not been randomized yet: Core compares those too when
 * it adds one, with their unset contents: two unset incidents name the same
 * one, two unset traits too. An unset condition coexists with anything. */
const collides=(def:ScenarioPartDef655,parts:readonly ScenarioPart655[]):boolean=>{
 const incident=(d:ScenarioPartDef655)=>d==='CreateIncident'||d==='DisableIncident',trait=def==='ForcedTrait';
 return parts.some(part=>trait&&part.def===def||incident(def)&&incident(part.def));
};

const NAMES={
 story:['Chronique','Récit','Légende','Histoire','Saga','Conte','Ballade','Épopée','Journal','Mémoires','Fable','Aventure'],
 of:['du dernier hiver','de la vallée perdue','du long voyage','des sept collines','de la pluie rouge','du ciel ouvert','de la frontière','des marcheurs','de la première moisson','du feu sacré','de la rivière noire','des naufragés','du vent d’est','de l’étoile froide','des bâtisseurs','de la nuit blanche','du grand silence','des bêtes sauvages','de la montagne creuse','du retour'],
};
/** NamerScenario, with French words of Elsewhere's own. */
export const randomScenarioName655=(random:VerseRand):string=>`${pick(random,NAMES.story)} ${pick(random,NAMES.of)}`;

export function randomScenario655(seed:string):Scenario655 {
 const outer=new VerseRand(monoThingIdHash481(seed)),first=outer.int,seeds=Array.from({length:10},()=>outer.int),last=outer.int,name=randomScenarioName655(outer);
 void first; // The two fixed pages draw nothing while they are made.
 let parts:ScenarioPart655[]=[{def:'ConfigPage_ConfigureStartingPawns',count:3,choices:10},{def:'PlayerPawnsArriveMethod',method:'Standing'}];
 for(const [index,[category,min,max]] of CATEGORIES.entries()){
  const random=new VerseRand(seeds[index]!),count=random.rangeInclusive(min,max);let added=0;
  for(let tries=0;added<count&&tries<=100;tries++){
   const allowed=addableParts655(parts).filter(def=>SCENARIO_PART_FACTS_655[def].random&&SCENARIO_PART_FACTS_655[def].category===category);if(!allowed.length)break;
   const def=random.randomElementByWeight(allowed,d=>SCENARIO_PART_FACTS_655[d].weight)!;
   if(collides(def,parts))continue;
   parts.push({def} as ScenarioPart655);added++;
  }
 }
 const random=new VerseRand(last),faction=pick(random,['PlayerColony','PlayerTribe'] as const);
 parts=parts.map(part=>randomPart655(part.def,random,faction));
 for(let j=0;j<parts.length;j++)for(let k=0;k<parts.length;k++){
  const merged=j===k?undefined:mergeParts655(parts[j]!,parts[k]!);
  if(merged){parts[j]=merged;parts.splice(k,1);k--;if(j>k)j--;}
 }
 for(let l=0;l<parts.length;l++)for(let m=0;m<parts.length;m++)if(l!==m&&!partsCoexist655(parts[l]!,parts[m]!)){parts.splice(m,1);m--;if(l>m)l--;}
 // What one landing can hold in Elsewhere (no such limit in Core).
 for(let issue=scenarioIssue655(parts);issue&&issue.part>=0;issue=scenarioIssue655(parts))parts.splice(issue.part,1);
 return {name,summary:'',description:'',faction,parts};
}
