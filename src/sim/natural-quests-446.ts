import {VerseRand,hashCombineInt,simpleCurveEvaluate,type VerseRandState} from './verse-rand.ts';
import type {WorldQuestCalendar263} from './world-sites-state-263.ts';

export type NaturalQuest446='item-stash'|'bandit-camp'|'trade-request'|'peace-talks'|'downed-refugee'|'prisoner-joiner'|'pursued-joiner';
export interface NaturalQuestFrontier446 extends VerseRandState {readonly adoptedAtCore:number;readonly firstCycle:number}
/** World is the incident target: its ConstantRandSeed is the same persisted
 * signed value as the first argument. The settlement clock is independent. */
export interface CoreQuestCycle446 {readonly worldRandom:number;readonly settledAtCore:number}
export function validCoreQuestCycle446(value:unknown,core:number):value is CoreQuestCycle446 {
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype)return false;
 const v=value as Record<string,unknown>;
 return Object.keys(v).length===2&&Object.hasOwn(v,'worldRandom')&&Object.hasOwn(v,'settledAtCore')
  &&Number.isInteger(v.worldRandom)&&Number(v.worldRandom)>=-2147483648&&Number(v.worldRandom)<=2147483647
  &&Number.isSafeInteger(v.settledAtCore)&&Number(v.settledAtCore)>=0&&Number(v.settledAtCore)<=core;
}
/** Storyteller.InitializeStorytellerComps removes disabled DLC components.
 * Five active BaseStoryteller components precede each narrator's own list.
 * Cassandra/Phoebe own RandomQuest is index 15, hence resolved index 20.
 * A gated incident field becoming null does not disable its containing comp. */
export const CORE_RANDOM_QUEST_COMPONENT_446=20;
/** Schema 629: Randy's own RandomQuest is his index 8 (after RandomMain, two
 * Disease comps, ThreatsGenerator, RaidFriendly and three CategoryIndividualMTBByBiome),
 * hence 13, and spaces its hits by 0.2 day (12 intervals) instead of three days (180). */
export const RANDY_RANDOM_QUEST_COMPONENT_629=13;
export const RANDY_QUEST_SPACING_629=12,QUEST_SPACING_446=180;
/** Gen.HashCombineInt's FOUR-argument overload uses two alternating lanes;
 * chaining its two-argument overload produces a different seed. */
export function coreQuestCycleSeed446(worldRandom:number,cycle:number,component=CORE_RANDOM_QUEST_COMPONENT_446):number {
 const mix=(n:number,v:number)=>((n<<5)+n+(n>>27))^v;
 const a=mix(mix(352654597,worldRandom),component),b=mix(mix(352654597,worldRandom),cycle);
 return (a+Math.imul(b,1566083941))|0;
}
export function questCycleAt446(core:number,source?:CoreQuestCycle446):number {return Math.floor((core-(source?.settledAtCore??0))/600000);}
export function isQuestCycleBoundary446(core:number,source?:CoreQuestCycle446):boolean {
 return questCycleAt446(core,source)>questCycleAt446(core-1000,source);
}
export function firstNaturalQuestCycle446(core:number,source?:CoreQuestCycle446):number {
 const cycle=questCycleAt446(core,source);
 return cycle+(core<=1000||isQuestCycleBoundary446(core,source)?0:1);
}
export function canAdoptNaturalQuest446(calendar:WorldQuestCalendar263,core:number):boolean {
 if(calendar.natural446)return true;
 if(calendar.pendingCore!==null&&calendar.pendingCore>core)return false;
 return calendar.adoptedAtCore<=1000&&core<=1000||isQuestCycleBoundary446(core,calendar.coreCycle446)
  ||!!calendar.coreCycle446&&questCycleAt446(core,calendar.coreCycle446)>questCycleAt446(calendar.adoptedAtCore,calendar.coreCycle446);
}
export interface NaturalQuestInput446 {
 points:number;progress:number;daysPassed:number;adjustedPopulation:number;adaptationDays:number;recent:readonly string[];
 /** TestRun eligibility is independent from whether Elsewhere can execute
  * the selected root. An unsupported, eligible root keeps its ticket. */
 canRun:(root:NaturalQuest446)=>boolean;
}
const ROOTS:readonly {key:NaturalQuest446;weight:number;population:boolean;points?:number;progress?:number}[]=[
 {key:'bandit-camp',weight:1,population:false,points:350},
 {key:'downed-refugee',weight:1,population:true},
 {key:'item-stash',weight:1,population:false},
 {key:'peace-talks',weight:1,population:false,progress:10},
 {key:'prisoner-joiner',weight:1,population:true},
 {key:'trade-request',weight:1.1,population:false,progress:8},
 {key:'pursued-joiner',weight:.6,population:true},
];
const RECENT=[.01,.3,.5,.7,.9] as const;
/** Both NaturalRandomQuestChooser.Where and QuestNode_RandomNode's yield
 * iterator are IEnumerable, not IList: they take the reservoir path, one
 * Range per subsequent candidate (including candidates of zero weight). */
export function chooseQuestStream446<T>(random:VerseRand,items:readonly T[],canRun:(item:T)=>boolean,weight:(item:T)=>number):T|undefined {
 let result:T|undefined,total=0;
 for(const item of items){
  if(!canRun(item))continue;
  const amount=Math.max(0,Math.fround(weight(item)));
  if(total===0){if(amount>0){result=item;total=amount;}continue;}
  const combined=Math.fround(total+amount);
  if(random.rangeFloat(0,combined)>=total)result=item;
  total=combined;
 }
 return result;
}
/** StorytellerUtilityPopulation.CalculatePopulationIntent of Cassandra and
 * Phoebe: the population curve, scaled by the adaptation days when positive. */
export function questPopulationIntent446(adjustedPopulation:number,adaptationDays:number):number {
 let intent=simpleCurveEvaluate([[0,8],[1,2],[4,1],[7,.35],[11,0],[20,-1]],adjustedPopulation);
 if(intent>0)intent=Math.fround(intent*simpleCurveEvaluate([[0,0],[8,1]],adaptationDays));
 return intent;
}
/** Core-only, non-Royalty NaturalRandomQuestChooser. Source order follows
 * the installed Core QuestScriptDefs. DelayedRewardDropPods has weight zero
 * and is deliberately absent. No replacement is made for unsupported roots. */
export function chooseNaturalQuest446(random:VerseRand,input:NaturalQuestInput446):NaturalQuest446|null {
 const intent=questPopulationIntent446(input.adjustedPopulation,input.adaptationDays);
 const increasing=random.chance(simpleCurveEvaluate([[0,.05],[1,.3],[3,.45]],intent));
 const choose=(population:boolean):NaturalQuest446|null=>{
  const selected=chooseQuestStream446(random,ROOTS,root=>root.population===population&&input.canRun(root.key),root=>{
   if(input.points<(root.points??0)||input.progress<(root.progress??0))return 0;
   let weight=Math.fround(root.weight);
   for(let i=0;i<input.recent.length&&i<RECENT.length;i++)if(input.recent[i]===root.key)weight=Math.fround(weight*RECENT[i]!);
   return weight;
  });
  return selected?.key??null;
 };
 return choose(increasing)??(increasing?choose(false):null);
}

/** One non-Royalty OnOffCycle opportunity per ten days, with three-day
 * spacing. IncidentCycleUtility re-seeds each cycle, reconstructs earlier
 * hits at the CURRENT acceptance fraction, and restores the global stream.
 * With an imported source, only the calendar seed is Core's. Root selection
 * remains on the distinct, explicitly private saved VerseRand frontier. */
export function naturalQuestHit446(seed:number,cycle:number,acceptance:number,source?:CoreQuestCycle446,randy=false):number|null {
 let previous=-9999999,hit:number|null=null;
 for(let index=0;index<=cycle;index++){
  const random=new VerseRand(source?coreQuestCycleSeed446(source.worldRandom,index,randy?RANDY_RANDOM_QUEST_COMPONENT_629:CORE_RANDOM_QUEST_COMPONENT_446):hashCombineInt(seed,index));
  // GenMath.RoundRandom(1) consumes Value even with an integral input.
  void random.value;
  const candidate=Math.max(index*600+random.range(0,600),previous+(randy?RANDY_QUEST_SPACING_629:QUEST_SPACING_446));
  // A single hit never needs a shuffle swap. RoundRandom also draws at 0.
  const accepted=acceptance>=1||random.value<Math.fround(acceptance);
  hit=accepted?candidate:null;
  if(hit!==null)previous=hit;
 }
 // Storyteller checks at global multiples of 1000, while QueueIntervalsPassed
 // floors ticks since settlement. Preserve a non-aligned settlement clock.
 return hit===null?null:Math.ceil(((source?.settledAtCore??0)+hit*1000)/1000)*1000;
}

/** Called only at the campaign's real SIM frontier, at a future cycle boundary
 * for a pre-existing calendar. Loading and migration never call it. */
export function naturalQuestOpportunity446(calendar:WorldQuestCalendar263,core:number,randy=false):boolean {
 if(!calendar.natural446){
  if(!canAdoptNaturalQuest446(calendar,core))return false;
  calendar.natural446={adoptedAtCore:core,seed:calendar.rng,iterations:0,firstCycle:firstNaturalQuestCycle446(core,calendar.coreCycle446)};
  calendar.pendingCore=null;calendar.cycle=Math.floor(core/600000);
  calendar.nextCheckCore=core;
 }
 if(core<calendar.nextCheckCore)return false;
 calendar.nextCheckCore=(Math.floor(core/1000)+1)*1000;
 calendar.cycle=Math.floor(core/600000);calendar.pendingCore=null;
 const cycle=questCycleAt446(core,calendar.coreCycle446);
 if(cycle<calendar.natural446.firstCycle)return false;
 const acceptance=simpleCurveEvaluate([[8,0],[15,1]],Math.fround((core-(calendar.coreCycle446?.settledAtCore??0))/60000));
 if(naturalQuestHit446(calendar.natural446.seed,cycle,acceptance,calendar.coreCycle446,randy)!==core)return false;
 calendar.previousHitInterval=core/1000;calendar.opportunities++;
 return true;
}
