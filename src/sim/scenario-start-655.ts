import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import type {AnimalSpeciesId} from './animal-species.ts';
import type {ResearchProject} from './research.ts';
import type {Scenario655,ScenarioFaction655,ScenarioModifier655,ScenarioPart655} from './scenario-model-655.ts';
import {CLASSIC_SCENARIOS_655} from './scenario-classics-655.ts';

/** The scenario a start is made with: a classic one by its id, or the whole
 * record of a scenario written by the player. */
export type ClassicScenarioId655=keyof typeof CLASSIC_SCENARIOS_655;
export type StartSelection655=ClassicScenarioId655|Scenario655;
export type StartModifier655=Extract<ScenarioPart655,ScenarioModifier655>;
export type StartThing655={readonly item:ItemId;readonly quantity:number}|{readonly animal:AnimalSpeciesId|null;readonly bond:number};
export interface StartScatter655 {readonly item:ItemId|'ship-chunk';readonly count:number;readonly near:boolean;readonly roof:boolean}
/** What the starting birth and arrival read, in part order. */
export interface StartPlan655 {
 readonly faction:ScenarioFaction655;readonly tribal:boolean;readonly standing:boolean;
 /** People who arrive, and people offered on the choice page. */
 readonly count:number;readonly choices:number;
 readonly things:readonly StartThing655[];readonly scatter:readonly StartScatter655[];
 readonly research:readonly ResearchProject[];readonly noPossessions:boolean;
 readonly modifiers:readonly StartModifier655[];
 /** Every starter arrives without clothes (Naked, chance 1). */
 readonly naked:boolean;
 readonly ages?:Readonly<{min:number;max:number}>;
}
const f=Math.fround;
/** `single` names the items whose stack limit is one: Core makes one Thing per
 * unit. The classic recipes keep their delivered single pile of two bows. */
function planOf(scenario:Readonly<Scenario655>,single?:(item:ItemId)=>boolean):StartPlan655 {
 const things:StartThing655[]=[],scatter:StartScatter655[]=[],research:ResearchProject[]=[],modifiers:StartModifier655[]=[];
 let count=1,choices=1,standing=false,noPossessions=false,naked=false,ages:StartPlan655['ages'];
 for(const part of scenario.parts)switch(part.def){
  case 'ConfigPage_ConfigureStartingPawns':count=part.count;choices=Math.max(part.count,part.choices);break;
  case 'PlayerPawnsArriveMethod':standing=part.method==='Standing';break;
  case 'StartingThing_Defined':
   if(single?.(part.item))for(let unit=0;unit<part.count;unit++)things.push({item:part.item,quantity:1});
   else things.push({item:part.item,quantity:part.count});break;
  case 'StartingAnimal':for(let unit=0;unit<part.count;unit++)things.push({animal:part.kind,bond:part.bond});break;
  case 'ScatterThingsNearPlayerStart':scatter.push({item:part.item,count:part.count,near:true,roof:part.roof});break;
  case 'ScatterThingsAnywhere':scatter.push({item:part.item,count:part.count,near:false,roof:part.roof});break;
  case 'StartingResearch':research.push(part.project);break;
  case 'NoPossessions':noPossessions=true;break;
  case 'PawnFilter_Age':ages={min:part.min,max:part.max};break;
  case 'Naked':case 'ForcedHediff':case 'ForcedTrait':case 'SetNeedLevel':
   modifiers.push(part);if(part.def==='Naked'&&f(part.chance)>=1&&part.context!=='NonPlayer')naked=true;break;
 }
 return Object.freeze({faction:scenario.faction,tribal:scenario.faction==='PlayerTribe',standing,count,choices,things:Object.freeze(things),scatter:Object.freeze(scatter),research:Object.freeze(research),noPossessions,modifiers:Object.freeze(modifiers),naked,...ages?{ages:Object.freeze(ages)}:{}});
}
const classic=new Map<string,StartPlan655>(),custom=new WeakMap<Scenario655,StartPlan655>();
const single655=(item:ItemId)=>ITEM_DEFINITIONS[item].stackLimit===1;
export function startPlan655(selection:StartSelection655):StartPlan655 {
 if(typeof selection==='string'){
  let plan=classic.get(selection);
  if(!plan){const scenario=CLASSIC_SCENARIOS_655[selection];if(!scenario)throw Error('Unknown classic scenario: '+selection);classic.set(selection,plan=planOf(scenario));}
  return plan;
 }
 let plan=custom.get(selection);
 if(!plan)custom.set(selection,plan=planOf(selection,single655));
 return plan;
}
/** Faction technology and backstories of the start. */
export const tribalStart655=(selection:StartSelection655|undefined):boolean=>selection!==undefined&&startPlan655(selection).tribal;
