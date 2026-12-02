import {VerseRand,hashCombineInt,simpleCurveEvaluate,type VerseRandState} from './verse-rand.ts';
import type {WorldQuestCalendar263} from './world-sites-state-263.ts';

export type NaturalQuest446='item-stash'|'bandit-camp'|'trade-request'|'peace-talks'|'downed-refugee'|'prisoner-joiner'|'pursued-joiner';
export interface NaturalQuestFrontier446 extends VerseRandState {readonly adoptedAtCore:number;readonly firstCycle:number}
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
/** Core-only, non-Royalty NaturalRandomQuestChooser. Source order follows
 * the installed Core QuestScriptDefs. DelayedRewardDropPods has weight zero
 * and is deliberately absent. No replacement is made for unsupported roots. */
export function chooseNaturalQuest446(random:VerseRand,input:NaturalQuestInput446):NaturalQuest446|null {
 let intent=simpleCurveEvaluate([[0,8],[1,2],[4,1],[7,.35],[11,0],[20,-1]],input.adjustedPopulation);
 if(intent>0)intent=Math.fround(intent*simpleCurveEvaluate([[0,0],[8,1]],input.adaptationDays));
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
 * The supplied seed is Elsewhere's prospective private cycle seed: Core's
 * world persistentRandomValue and component index have not been imported. */
export function naturalQuestHit446(seed:number,cycle:number,acceptance:number):number|null {
 let previous=-9999999,hit:number|null=null;
 for(let index=0;index<=cycle;index++){
  const random=new VerseRand(hashCombineInt(seed,index));
  // GenMath.RoundRandom(1) consumes Value even with an integral input.
  void random.value;
  const candidate=Math.max(index*600+random.range(0,600),previous+180);
  // A single hit never needs a shuffle swap. RoundRandom also draws at 0.
  const accepted=acceptance>=1||random.value<Math.fround(acceptance);
  hit=accepted?candidate:null;
  if(hit!==null)previous=hit;
 }
 return hit===null?null:hit*1000;
}

/** Called only at the campaign's real SIM frontier, at a future cycle boundary
 * for a pre-existing calendar. Loading and migration never call it. */
export function naturalQuestOpportunity446(calendar:WorldQuestCalendar263,core:number):boolean {
 if(!calendar.natural446){
  calendar.natural446={adoptedAtCore:core,seed:calendar.rng,iterations:0,firstCycle:Math.floor(core/600000)};
  calendar.pendingCore=null;calendar.cycle=Math.floor(core/600000);
  calendar.nextCheckCore=core;
 }
 if(core<calendar.nextCheckCore)return false;
 calendar.nextCheckCore=(Math.floor(core/1000)+1)*1000;
 calendar.cycle=Math.floor(core/600000);calendar.pendingCore=null;
 if(calendar.cycle<calendar.natural446.firstCycle)return false;
 const acceptance=simpleCurveEvaluate([[8,0],[15,1]],Math.fround(core/60000));
 if(naturalQuestHit446(calendar.natural446.seed,calendar.cycle,acceptance)!==core)return false;
 calendar.previousHitInterval=core/1000;calendar.opportunities++;
 return true;
}
