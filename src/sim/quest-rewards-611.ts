import {simpleCurveEvaluate,type CurvePoints} from './verse-rand.ts';
import type {QuestGenerationRandom447} from './quest-generation-random-447.ts';
import type {ItemId} from './items.ts';
import type {HumanAge} from './human-age.ts';
import type {ColonistBackground} from './colonist-backgrounds.ts';
import type {MaterialPile} from './types.ts';

/* Schema 611: Core 1.6 QuestGen_Rewards.GiveRewards and RewardsGenerator,
 * rewritten for a quest without DLC. The same parameters, branches, float
 * arithmetic, constants and order of draws as Core; the content of a thing
 * reward (Reward_Items) and the person of Reward_Pawn are built by the
 * caller with Elsewhere's own constructors. Royal favor, development points
 * and xenogerm rewards need a DLC and never appear. Facts only, no code
 * copied. */

export const QUEST_REWARD_SCHEMA_611=611;
const f=Math.fround;
/** QuestGen_Rewards.MinRewardValue (minGeneratedRewardValue). */
export const MIN_GENERATED_REWARD_VALUE_611=250;
/** RewardsGenerator.RewardValueToGoodwillCurve. */
export const REWARD_VALUE_TO_GOODWILL_CURVE_611:CurvePoints=[[100,10],[500,15],[1000,20],[2000,35],[5000,50]];
/** QuestTuning.PopIncreasingRewardWeightByPopIntentCurve. */
export const POP_INCREASING_REWARD_WEIGHT_CURVE_611:CurvePoints=[[0,.05],[1,1],[3,2]];
/** QuestTuning.DaysSincePsylinkAvailableToGuaranteedNeuroformerChance. */
export const NEUROFORMER_CHANCE_CURVE_611:CurvePoints=[[45,0],[60,1]];
/** RewardsGenerator.MarketValueFillers, in Core's order. */
export const MARKET_VALUE_FILLERS_611:readonly ItemId[]=['silver','gold','uranium','jade','plasteel'];
/** Player goodwill above which no goodwill reward is offered. */
export const GOODWILL_REWARD_CEILING_611=92;

/** Reward_Pawn: a SpaceRefugee who joins, on foot from the edge or by drop pod. */
export interface RewardPawn611 {name:string;profile:0|1|2;age:HumanAge;background:ColonistBackground;arrival:'walk-in'|'drop-pod'}
/** One reward of a QuestPart_Choice.Choice. */
export type QuestReward611=
 |{kind:'items';items:MaterialPile[];
  /** Schema 641: special buildings of the RewardStandardCore option, minified (owner a placeholder ground cell). */
  packed641?:import('./furniture-rules.ts').PackedFurniture[]}
 |{kind:'goodwill';factionId:number;amount:number}
 |{kind:'pawn';pawn:RewardPawn611}
 |{kind:'camp-loot'};
export type QuestRewardChoice611=QuestReward611[];

/** The giver (asker's faction) as RewardsGenerator reads it. */
export interface RewardGiver611 {factionId:number;goodwill:number;hostile:boolean;permanentEnemy:boolean;canEverGiveGoodwill:boolean;
 /** Schema 637: Faction.allowGoodwillRewards, absent when true. */
 allowGoodwillRewards?:false}
export interface RewardRequest611 {
 /** The slate's rewardValue, before the difficulty factor. */
 rewardValue:number;
 /** Difficulty.EffectiveQuestRewardValueFactor, or null when useDifficultyFactor is false. */
 difficultyFactor:number|null;
 giver:RewardGiver611|null;
 allowGoodwill:boolean;
 /** StorytellerUtilityPopulation.PopulationIntentForQuest. */
 populationIntent:number;
 /** QuestScriptDef.autoAccept, and an explicit variant count if any. */
 autoAccept:boolean;variants?:number;
 addCampLoot:boolean;
 /** Schema 621: no Reward_Pawn is possible (a trade request's caravan cannot take a person). */
 itemsOnly?:boolean;
 /** Days since History.lastPsylinkAvailable (Reward_Items reads it first). */
 daysSincePsylink:number;
 random:QuestGenerationRandom447;
 /** ThingSetMakerDefOf.Reward_ItemsStandard for a value: the stacks and their market value. */
 items(value:number):{items:MaterialPile[];value:number;packed641?:import('./furniture-rules.ts').PackedFurniture[]};
 /** One stack count of a market value filler (stacks split at the stack limit). */
 filler(item:ItemId,count:number):{items:MaterialPile[];value:number};
 /** PawnGenerator.GeneratePawn(SpaceRefugee) for Reward_Pawn. */
 pawn():Omit<RewardPawn611,'arrival'>;
 /** Base market value of a filler. */
 unitValue(item:ItemId):number;
}

interface Parms {rewardValue:number;thingRewardDisallowed:boolean;thingRewardRequired:boolean;thingRewardItemsOnly:boolean;allowGoodwill:boolean;populationIntent:number}
type Draft=QuestReward611;

/** GenMath.RoundRandom: always one draw. */
function roundRandom(random:QuestGenerationRandom447,x:number):number {
 x=f(x);const whole=Math.trunc(x);return whole+(random.draw()<f(x-whole)?1:0);
}
/** SimpleCurve.EvaluateInverted on an increasing curve. */
export function evaluateInverted611(points:CurvePoints,y:number):number {
 y=f(y);
 for(let i=0;i<points.length-1;i++){
  const a=points[i]!,b=points[i+1]!,ay=f(a[1]),by=f(b[1]);
  if(y>=ay&&y<=by||y<=ay&&y>=by){
   if(y===ay)return f(a[0]);if(y===by)return f(b[0]);
   return f(f(a[0])+f(f(f(b[0])-f(a[0]))*f(f(y-ay)/f(by-ay))));
  }
 }
 // Below every point: the x of the lowest y; above: the x of the highest.
 let best=points[0]!;
 const below=y<f(points[0]![1]);
 for(const p of points)if(below?f(p[1])<f(best[1]):f(p[1])>f(best[1]))best=p;
 return f(best[0]);
}
/** The .NET small-list sort under List.Sort (two or three elements: fixed
 * compare-and-swap steps; more: insertion sort). */
function netSort<T>(list:T[],compare:(a:T,b:T)=>number):void {
 const swap=(i:number,j:number)=>{if(compare(list[i]!,list[j]!)>0){const t=list[i]!;list[i]=list[j]!;list[j]=t;}};
 if(list.length<2)return;
 if(list.length===2){swap(0,1);return;}
 if(list.length===3){swap(0,1);swap(0,2);swap(1,2);return;}
 for(let i=0;i<list.length-1;i++){const t=list[i+1]!;let j=i;while(j>=0&&compare(t,list[j]!)<0){list[j+1]=list[j]!;j--;}list[j+1]=t;}
}
const sameSet=<T>(a:readonly T[],b:readonly T[])=>!a.length&&!b.length||!!a.length&&!!b.length&&a.every(x=>b.includes(x))&&b.every(x=>a.includes(x));
const firstItems=(list:readonly Draft[])=>list.find((r):r is Extract<Draft,{kind:'items'}>=>r.kind==='items');

/** QuestGen_Rewards.GiveRewards: the choices of the quest, sorted for display. */
export function generateQuestRewards611(request:RewardRequest611):QuestRewardChoice611[] {
 const random=request.random,giver=request.giver;
 let rewardValue=f(request.rewardValue);
 if(request.difficultyFactor!==null){rewardValue=f(rewardValue*f(request.difficultyFactor));rewardValue=Math.max(1,rewardValue);}
 const base:Parms={rewardValue,thingRewardDisallowed:false,thingRewardRequired:false,thingRewardItemsOnly:request.itemsOnly===true,
  allowGoodwill:request.allowGoodwill&&!!giver&&!giver.permanentEnemy,
  populationIntent:simpleCurveEvaluate(POP_INCREASING_REWARD_WEIGHT_CURVE_611,request.populationIntent)};
 const variants=base.allowGoodwill&&!!giver?.hostile?1:request.variants??(request.autoAccept?1:3);
 const generated:Draft[][]=[];

 const itemsReward=(value:number):{reward:Draft;used:number}=>{
  // Reward_Items: the neuroformer chance comes first (Royalty only, so its
  // result never adds an item, but a chance strictly between 0 and 1 draws).
  const chance=simpleCurveEvaluate(NEUROFORMER_CHANCE_CURVE_611,request.daysSincePsylink);
  if(chance>0&&chance<1)random.draw();
  const made=request.items(value);
  return {reward:{kind:'items',items:made.items,...made.packed641?{packed641:made.packed641}:{}},used:f(made.value)};
 };
 const pawnReward=(value:number):{reward:Draft;used:number}=>{
  const person=request.pawn();
  // Rand.Bool true: walk in; otherwise a drop pod.
  return {reward:{kind:'pawn',pawn:{...person,arrival:random.draw()<.5?'walk-in':'drop-pod'}},used:value};
 };
 const goodwillReward=(value:number):{reward:Draft;used:number}=>{
  const g=giver!;
  let amount=roundRandom(random,simpleCurveEvaluate(REWARD_VALUE_TO_GOODWILL_CURVE_611,value));
  amount=Math.max(Math.min(amount,100-g.goodwill),1);
  const used=evaluateInverted611(REWARD_VALUE_TO_GOODWILL_CURVE_611,amount);
  if(g.hostile){amount+=Math.min(Math.max(Math.trunc(-g.goodwill/2),0),amount);amount=Math.min(amount,100-g.goodwill);if(amount<1)amount=1;}
  return {reward:{kind:'goodwill',factionId:g.factionId,amount},used};
 };
 const thingReward=(value:number,p:Parms)=>{
  if(p.thingRewardItemsOnly)return itemsReward(value);
  const pawnWeight=Math.max(0,f(p.populationIntent)),total=f(3+pawnWeight);
  return random.draw()<f(3/total)?itemsReward(value):pawnReward(value);
 };
 const socialReward=(value:number)=>{
  // Royal favor is never allowed in Core without Royalty, so goodwill is
  // forced on: a hostile giver gives it directly, otherwise through
  // ElementByWeight(goodwill 1, favor 0), which still draws.
  if(!giver?.hostile)random.draw();
  return goodwillReward(value);
 };
 const fillers=(remaining:number,thing:Draft|null):Draft|null=>{
  const source=MARKET_VALUE_FILLERS_611.filter(x=>f(remaining/request.unitValue(x))>=15);
  if(!source.length)return null;
  let def:ItemId|undefined;
  if(thing?.kind==='items')def=source.find(x=>thing.items.some(y=>y.item===x));
  def??=source[random.integer(0,source.length)]!;
  const count=roundRandom(random,f(remaining/request.unitValue(def)));
  if(count<1)return null;
  const made=request.filler(def,count);
  if(thing?.kind==='items'){thing.items.push(...made.items);return null;}
  return {kind:'items',items:made.items};
 };
 /** RewardsGenerator.DoGenerate. */
 const doGenerate=(p:Parms):Draft[]=>{
  if(!(p.rewardValue>0)||p.thingRewardDisallowed&&p.thingRewardRequired)return [];
  const value=Math.max(p.rewardValue,MIN_GENERATED_REWARD_VALUE_611);
  const goodwillOk=p.allowGoodwill&&!!giver&&giver.canEverGiveGoodwill&&giver.allowGoodwillRewards!==false&&giver.goodwill<=GOODWILL_REWARD_CEILING_611;
  const hostile=!!giver?.hostile;
  let things:boolean,social:boolean;
  if(!p.thingRewardDisallowed&&!goodwillOk){things=true;social=false;}
  else if(p.thingRewardDisallowed&&goodwillOk){things=false;social=true;}
  else if(p.thingRewardDisallowed&&!goodwillOk)return [];
  else{
   const roll=random.draw();
   if(roll<f(.3)&&!hostile){things=true;social=false;}
   else if(p.thingRewardRequired){things=true;social=true;}
   else if(roll<f(f(.3)+f(.3))){things=false;social=true;}
   else{things=!hostile;social=true;}
  }
  let thingValue:number,socialValue:number;
  if(things&&!social){thingValue=value;socialValue=0;}
  else if(!things&&social){thingValue=0;socialValue=value;}
  else{const share=random.float(.3,.7);thingValue=f(value*share);socialValue=f(value*f(1-share));}
  let usedThing=0,usedSocial=0,thing:Draft|null=null,soc:Draft|null=null;
  if(random.draw()<f(.65)){
   if(thingValue>0){const made=thingReward(thingValue,p);thing=made.reward;usedThing=made.used;
    if(social||goodwillOk&&f(thingValue-usedThing)>=600)socialValue=f(socialValue+f(thingValue-usedThing));}
   if(socialValue>0){const made=socialReward(socialValue);soc=made.reward;usedSocial=made.used;}
  }else{
   if(socialValue>0){const made=socialReward(socialValue);soc=made.reward;usedSocial=made.used;
    if(things||!p.thingRewardDisallowed&&f(socialValue-usedSocial)>=600&&!hostile)thingValue=f(thingValue+f(socialValue-usedSocial));}
   if(thingValue>0){const made=thingReward(thingValue,p);thing=made.reward;usedThing=made.used;}
  }
  const remaining=f(f(value-usedThing)-usedSocial);
  const filler=(remaining>=200||f(usedThing+usedSocial)<MIN_GENERATED_REWARD_VALUE_611)&&!p.thingRewardDisallowed?fillers(remaining,thing):null;
  return [thing,soc,filler].filter((r):r is Draft=>r!==null);
 };
 /** TryGenerateNonRepeatingRewards: up to ten lists whose items share no def
  * with the first item reward of an earlier choice. */
 const nonRepeating=(p:Parms):Draft[]=>{
  let list:Draft[]=[];
  for(let tries=0;tries<10;tries++){
   list=doGenerate(p);
   if(list.some(r=>r.kind==='pawn'))return list;
   const items=firstItems(list);
   if(items&&generated.some(other=>{const o=firstItems(other);return !!o&&o.items.some(x=>items.items.some(y=>y.item===x.item));}))continue;
   return list;
  }
  return list;
 };
 const socialOnly=(p:Parms)=>nonRepeating({...p,thingRewardDisallowed:true});
 const thingsOnly=(p:Parms)=>p.thingRewardDisallowed?[]:nonRepeating({...p,allowGoodwill:false});
 const choices:QuestRewardChoice611[]=[];
 for(let i=0;i<variants;i++){
  const p:Parms={...base};
  if(generated.some(list=>list.some(r=>r.kind==='pawn')))p.thingRewardItemsOnly=true;
  let list:Draft[];
  if(variants>=2&&!generated.length&&p.allowGoodwill&&!p.thingRewardRequired){
   list=socialOnly(p);
   if(!list.length&&variants>=3)list=thingsOnly(p);
   if(!list.length)list=nonRepeating(p);
  }else if(variants>=2&&generated.length&&!p.thingRewardDisallowed){
   list=thingsOnly(p);
   if(!list.length)list=nonRepeating(p);
  }else list=nonRepeating(p);
  if(!list.length)continue;
  const items=firstItems(list);
  if(!items){const kinds=list.map(r=>r.kind);if(generated.some(other=>sameSet(other.map(r=>r.kind),kinds)))continue;}
  else if(list.length===1){const defs=items.items.map(x=>x.item);if(generated.some(other=>{const o=firstItems(other);return !!o&&sameSet(o.items.map(x=>x.item),defs);}))continue;}
  netSort(list,(a,b)=>Number(a.kind==='items')-Number(b.kind==='items'));
  generated.push(list);choices.push([...list]);
 }
 if(request.addCampLoot)for(const choice of choices)choice.push({kind:'camp-loot'});
 // GetDisplayPriority: a goodwill choice -1, the others 0, descending.
 const priority=(c:QuestRewardChoice611)=>c.some(r=>r.kind==='goodwill')?-1:0;
 netSort(choices,(a,b)=>priority(b)-priority(a));
 return choices;
}
