import {expect,test} from 'vitest';
import {evaluateInverted611,generateQuestRewards611,REWARD_VALUE_TO_GOODWILL_CURVE_611,type RewardGiver611,type RewardRequest611} from '../src/sim/quest-rewards-611.ts';
import {questRewardDifficultyFactor611} from '../src/sim/bandit-camp-offer-611.ts';
import type {ItemId} from '../src/sim/items.ts';
import type {MaterialPile} from '../src/sim/types.ts';

/* Core 1.6 QuestGen_Rewards.GiveRewards and RewardsGenerator.DoGenerate:
 * the order of the draws, the variants, the goodwill amounts and the
 * display order, on a scripted stream. */

function scripted(values:number[]){
 const queue=[...values],random={
  draw:()=>{if(!queue.length)throw Error('Unexpected draw');return queue.shift()!;},
  float:(min:number,max:number)=>Math.fround(min+(max-min)*random.draw()),
  integer:(min:number,max:number)=>min+Math.floor(random.draw()*(max-min)),
  integerInclusive:(min:number,max:number)=>min+Math.floor(random.draw()*(max-min+1)),
  left:()=>queue.length,
 };
 return random;
}
const pile=(item:ItemId,quantity:number):MaterialPile=>({id:1,kind:'resource',item,quantity,owner:{type:'world-site263',siteId:1}} as unknown as MaterialPile);
function request(over:Partial<RewardRequest611>&{random:RewardRequest611['random']}):RewardRequest611&{calls:{items:number[];fillers:[ItemId,number][]}} {
 const calls={items:[] as number[],fillers:[] as [ItemId,number][]};
 const stock:[ItemId,number][]=[['component',5],['medicine',6],['plasteel',40]];
 return {calls,rewardValue:1000,difficultyFactor:null,giver:null,allowGoodwill:true,populationIntent:0,autoAccept:false,addCampLoot:true,daysSincePsylink:1,
  items:value=>{calls.items.push(value);const [item,quantity]=stock[(calls.items.length-1)%stock.length]!;return {items:[pile(item,quantity)],value:900};},
  filler:(item,count)=>{calls.fillers.push([item,count]);return {items:[pile(item,count)],value:count};},
  pawn:()=>({name:'Ada',profile:0,age:{biologicalTicks:30*3600000,chronologicalTicks:30*3600000},background:{} as never}),
  unitValue:item=>({silver:1,gold:10,uranium:6,jade:5,plasteel:9} as Record<string,number>)[item]??1,
  ...over};
}
const neutral:RewardGiver611={factionId:2,goodwill:0,hostile:false,permanentEnemy:false,canEverGiveGoodwill:true};

test('three choices: goodwill only first, then two thing-only choices of different defs, goodwill shown last with the camp loot on each',()=>{
 // #1 thing-first roll, #2 ElementByWeight(goodwill, favor), #3 RoundRandom(20);
 // then each thing choice: #4 thing-first roll, #5 ElementByWeight(items, pawn).
 const random=scripted([.5,.5,.5,.1,.1,.1,.1]),r=request({giver:neutral,random});
 const choices=generateQuestRewards611(r);
 expect(random.left()).toBe(0);
 expect(choices.map(c=>c.map(x=>x.kind))).toEqual([['items','camp-loot'],['items','camp-loot'],['goodwill','camp-loot']]);
 expect(choices[2]![0]).toEqual({kind:'goodwill',factionId:2,amount:20});
 expect(choices.map(c=>c[0]!.kind==='items'?c[0]!.items[0]!.item:null)).toEqual(['component','medicine',null]);
 // Reward_Items reads the full value; 100 left is under the 200 of a filler.
 expect(r.calls.items).toEqual([1000,1000]);expect(r.calls.fillers).toEqual([]);
});

test('a repeated item def is drawn again (TryGenerateNonRepeatingRewards), an identical single-def choice is dropped',()=>{
 // Goodwill (3 draws), a first thing choice (2), then ten lists of two draws.
 const random=scripted([.5,.5,.5,...Array<number>(22).fill(.1)]);
 let call=0;
 const r=request({giver:neutral,random,items:()=>{call++;return {items:[pile('component',5)],value:900};}});
 const choices=generateQuestRewards611(r);
 // The third variant retries while its first item def repeats an earlier
 // choice, ten lists at most, then keeps the last one; a single Reward_Items
 // with the same defs as an earlier choice is then dropped.
 expect(random.left()).toBe(0);expect(call).toBe(11);
 expect(choices.map(c=>c.map(x=>x.kind))).toEqual([['items','camp-loot'],['goodwill','camp-loot']]);
});

test('a hostile giver offers one choice of goodwill with the hostility bonus',()=>{
 // #1 DoGenerate roll (0.5 < 0.6: social only), #2 thing-first roll, #3 RoundRandom.
 const random=scripted([.5,.5,.5]);
 const choices=generateQuestRewards611(request({giver:{...neutral,goodwill:-80,hostile:true},random}));
 expect(random.left()).toBe(0);
 // 20 from the curve at 1000, plus clamp(80 / 2, 0, 20).
 expect(choices).toEqual([[{kind:'goodwill',factionId:2,amount:40},{kind:'camp-loot'}]]);
});

test('goodwill is capped at 100 minus the current goodwill, and no goodwill above 92',()=>{
 const capped=generateQuestRewards611(request({giver:{...neutral,goodwill:90},random:scripted([.5,.5,.5,.1,.1,.1,.1])}));
 expect(capped.at(-1)![0]).toEqual({kind:'goodwill',factionId:2,amount:10});
 // Above 92 the giver gives no goodwill: three thing choices.
 const high=generateQuestRewards611(request({giver:{...neutral,goodwill:95},random:scripted([.1,.1,.1,.1,.1,.1])}));
 expect(high.map(c=>c[0]!.kind)).toEqual(['items','items','items']);
});

test('the difficulty factor scales the value; a population-increasing pawn reward walks in, later choices are items only',()=>{
 expect(questRewardDifficultyFactor611({gameProfile:{difficulty:'community-builder'}} as never)).toBeCloseTo(1/.3,5);
 expect(questRewardDifficultyFactor611({gameProfile:{difficulty:'adventure-story'}} as never)).toBeCloseTo(1/.6,5);
 expect(questRewardDifficultyFactor611({gameProfile:{difficulty:'strive-to-survive'}} as never)).toBe(1);
 expect(questRewardDifficultyFactor611({} as never)).toBeCloseTo(1/.6,5);
 // No giver: no goodwill. Population intent 3 weighs the pawn 2 against 3.
 // #1 thing-first roll, #2 ElementByWeight 0.7 >= 3/5: pawn, #3 Rand.Bool walk-in;
 // then the two other variants: #4 roll, items only without the weight draw.
 const random=scripted([.1,.7,.2,.1,.1]),r=request({giver:null,random,populationIntent:3,difficultyFactor:Math.fround(1/.6),rewardValue:600});
 const choices=generateQuestRewards611(r);
 expect(random.left()).toBe(0);
 expect(choices[0]![0]).toMatchObject({kind:'pawn',pawn:{name:'Ada',arrival:'walk-in'}});
 expect(choices.slice(1).map(c=>c[0]!.kind)).toEqual(['items','items']);
 expect(r.calls.items[0]).toBeCloseTo(1000,3);
});

test('a filler tops up the remaining value with the def already in the reward, rounded at random',()=>{
 // #1 thing-first roll, #2 items; 2000 - 900 = 1100 left: plasteel (9) is
 // already given, so no def draw; #3 RoundRandom(1100 / 9).
 const random=scripted([.1,.1,.9]);
 const r=request({giver:null,autoAccept:true,addCampLoot:false,rewardValue:2000,random,items:value=>({items:[pile('plasteel',40)],value:900+0*value})});
 const choices=generateQuestRewards611(r);
 expect(random.left()).toBe(0);
 expect(r.calls.fillers).toEqual([['plasteel',122]]);
 expect(choices).toEqual([[{kind:'items',items:[pile('plasteel',40),pile('plasteel',122)]}]]);
});

test('SimpleCurve.EvaluateInverted on the goodwill curve',()=>{
 expect(evaluateInverted611(REWARD_VALUE_TO_GOODWILL_CURVE_611,20)).toBe(1000);
 expect(evaluateInverted611(REWARD_VALUE_TO_GOODWILL_CURVE_611,12.5)).toBe(300);
 expect(evaluateInverted611(REWARD_VALUE_TO_GOODWILL_CURVE_611,5)).toBe(100);
 expect(evaluateInverted611(REWARD_VALUE_TO_GOODWILL_CURVE_611,80)).toBe(5000);
});
