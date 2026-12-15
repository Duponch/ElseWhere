import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {newApparelState,isApparelItem} from './apparel-rules.ts';
import {newWeaponState,isWeaponItem} from './equipment-rules.ts';
import {freshRot} from './food-preservation.ts';
import {pileMarketValue} from './trade-prices.ts';
import {healthRandom} from './health.ts';
import {tradeCatalogueEntry} from './trade-catalogue.ts';
import {tradeRequestContent284,type TradeRequestFamily284} from './trade-request-content-284.ts';
import {generateQuestRewards611,type QuestRewardChoice611,type RewardGiver611} from './quest-rewards-611.ts';
import {tradeRewardItemPool284,tradeRewardThingSummary284} from './trade-request-rewards-284.ts';
import type {QuestGenerationRandom447} from './quest-generation-random-447.ts';
import type {TradeRewardOption284} from './trade-request-state-284.ts';
import type {MaterialPile} from './types.ts';
import {TRADE_REQUEST_MAX_REWARD_STACKS_284} from './trade-request-holder-284.ts';

/* Schema 621: the rewards of a trade request come from Core's
 * QuestGen_Rewards.GiveRewards (RewardsGenerator), the generator of the
 * bandit camp offer (quest-rewards-611), instead of the adaptation of schema
 * 284. Script_TradeRequest: the reward value is the requested thing's
 * market value times the wealth factor times Rand 1.5 to 2.1 (already in the
 * request's budget), useDifficultyFactor false, allowGoodwill true, the
 * requested def disallowed, three choices (the quest is not auto-accepted).
 * Royal favor never exists without Royalty. A person who joins the caravan
 * (Reward_Pawn with giveToCaravan) is not available: a caravan cannot take a
 * new member, so every thing reward is a set of items.
 * The content of Reward_ItemsStandard is Elsewhere's finite catalogue of
 * rewards. Facts only, no code copied. */
export const TRADE_REWARD_SCHEMA_621=621;

/** The stream of the quest: its own, or the health stream of the campaign. */
function streamOf(questRandom:QuestGenerationRandom447|undefined,state:{rng:number}):QuestGenerationRandom447 {
 if(questRandom)return questRandom;
 const draw=()=>Math.min(1-Number.EPSILON,healthRandom(state));
 return {draw,float:(min,max)=>min+(max-min)*draw(),integer:(min,max)=>min+Math.floor(draw()*(max-min)),integerInclusive:(min,max)=>min+Math.floor(draw()*(max-min+1))};
}
export interface TradeRewardInput621 {
 requestId:number;family:TradeRequestFamily284;budget:number;giver:RewardGiver611|null;nextId:number;tick:number;rng:number;schemaVersion:number;
 questRandom?:QuestGenerationRandom447;aiCoreChance?:number;
}
function make(item:ItemId,quantity:number,id:number,requestId:number,tick:number,version:number):MaterialPile {
 const fresh=freshRot(item,tick);if(fresh.rot)fresh.rot.rate=0;
 return {id,item,kind:ITEM_DEFINITIONS[item].kind,quantity,owner:{type:'trade-request284',requestId,optionId:0},...fresh,
  ...isWeaponItem(item)?{weapon:newWeaponState(item)}:isApparelItem(item)?{apparel:newApparelState(item,undefined,version)}:{}};
}
/** QuestGen_Rewards.GiveRewards for a trade request. Rejected alternatives
 * only burn identities; the kept choices carry their option number. */
export function draftTradeRequestRewards621(input:TradeRewardInput621):{options:TradeRewardOption284[];nextId:number;rng:number}|undefined {
 const state={rng:input.rng},random=streamOf(input.questRandom,state),version=input.schemaVersion;
 let nextId=input.nextId;
 if(!Number.isFinite(input.budget)||input.budget>1000000||!Number.isSafeInteger(nextId)||nextId<1)return;
 const banned=tradeRequestContent284(input.family)!.items,pool=tradeRewardItemPool284(version);
 let coreMade=false;
 const value=(pile:MaterialPile)=>pileMarketValue(pile,pile.apparel?version:0);
 const items=(target:number):{items:MaterialPile[];value:number}=>{
  // Schema 559: Reward_ItemsStandard's persona core option (ai-core-reward-559).
  if(input.aiCoreChance&&input.aiCoreChance>0&&!coreMade&&random.draw()<input.aiCoreChance){
   coreMade=true;const core=make('ai-core',1,nextId++,input.requestId,input.tick,version);
   return {items:[core],value:value(core)??0};
  }
  const candidates=pool.filter(item=>!banned.includes(item)&&(value(make(item,1,nextId,input.requestId,input.tick,version))??Infinity)<=target*1.3);
  if(!candidates.length)return {items:[],value:0};
  const item=candidates[random.integer(0,candidates.length)]!,probe=make(item,1,nextId,input.requestId,input.tick,version),unit=value(probe)!;
  const count=probe.weapon||probe.apparel?1:Math.max(1,Math.floor(target*(.7+.6*random.draw())/unit)),limit=ITEM_DEFINITIONS[item].stackLimit,made:MaterialPile[]=[];
  for(let left=count;left>0&&made.length<TRADE_REQUEST_MAX_REWARD_STACKS_284;left-=limit)made.push(make(item,Math.min(limit,left),nextId++,input.requestId,input.tick,version));
  return {items:made,value:made.reduce((sum,p)=>sum+(value(p)??0),0)};
 };
 const unit=(item:ItemId)=>tradeCatalogueEntry(item,version)?.baseMarketValue??1;
 const choices:QuestRewardChoice611[]=generateQuestRewards611({
  rewardValue:input.budget,difficultyFactor:null,giver:input.giver,allowGoodwill:true,populationIntent:1,autoAccept:false,addCampLoot:false,itemsOnly:true,
  daysSincePsylink:input.tick*10/60000,random,items,
  filler:(item,count)=>{
   const limit=ITEM_DEFINITIONS[item].stackLimit,made:MaterialPile[]=[];
   for(let left=count;left>0&&made.length<TRADE_REQUEST_MAX_REWARD_STACKS_284;left-=limit)made.push(make(item,Math.min(limit,left),nextId++,input.requestId,input.tick,version));
   return {items:made,value:made.reduce((sum,p)=>sum+(value(p)??0),0)};
  },
  pawn:()=>{throw Error('A trade request cannot give a person to its caravan.');},
  unitValue:unit});
 const options:TradeRewardOption284[]=[];
 for(const choice of choices){
  const stacks=choice.flatMap(r=>r.kind==='items'?r.items:[]),goodwill=Math.min(50,choice.reduce((sum,r)=>sum+(r.kind==='goodwill'?r.amount:0),0));
  if(!stacks.length&&!goodwill||stacks.length>TRADE_REQUEST_MAX_REWARD_STACKS_284)continue;
  const id=options.length+1;
  for(const pile of stacks)pile.owner={type:'trade-request284',requestId:input.requestId,optionId:id};
  options.push({id,goodwill,original:stacks.map(tradeRewardThingSummary284),items:stacks});
 }
 return options.length?{options,nextId,rng:state.rng}:undefined;
}
