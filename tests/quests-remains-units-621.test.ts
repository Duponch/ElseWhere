import {expect,test} from 'vitest';
import {draftTradeRequestRewards284} from '../src/sim/trade-request-rewards-284.ts';
import {draftTradeRequestRewards621} from '../src/sim/trade-request-rewards-621.ts';
import {banditPaymentLetters611} from '../src/sim/bandit-camp-offer-611.ts';
import {withSpaceRefugeeChemicals621} from '../src/sim/space-refugee-addictions-621.ts';
import {startingPawn} from '../src/sim/starting-pawns.ts';
import {tradeRequestContent284} from '../src/sim/trade-request-content-284.ts';
import {questGenerationRandom447} from '../src/sim/quest-generation-random-447.ts';
import {VerseRand} from '../src/sim/verse-rand.ts';
import {SCHEMA_VERSION} from '../src/sim/types.ts';

/* Schema 621 (quests, remains), the parts that need no prepared campaign:
 * the rewards of a trade request drawn by the generator of Core, the
 * dependencies of a refugee and the payment letters of the bandit camp. */

const giver=(goodwill:number)=>({factionId:2,goodwill,hostile:false,permanentEnemy:false,canEverGiveGoodwill:true});
const draft=(budget:number,version:number,rng:number,g=giver(0))=>draftTradeRequestRewards621({requestId:7,family:'cloth',budget,giver:g,nextId:500,tick:12000,rng:12345,schemaVersion:version,questRandom:questGenerationRandom447(new VerseRand(rng))});

test('a faction above the goodwill ceiling gives items only',()=>{
 for(let seed=1;seed<=20;seed++){
  const a=draft(2500,SCHEMA_VERSION,seed*104729,giver(95))!;
  expect(a.options.every(o=>o.goodwill===0&&o.items.length>0)).toBe(true);
 }
});

test('the rewards of a trade request come from the generator of Core: three choices of items or goodwill, never the requested thing nor a person',()=>{
 const cloth=tradeRequestContent284('cloth')!.items;
 let withGoodwill=0,withItems=0,both=0;
 for(let seed=1;seed<=60;seed++){
  const a=draft(1200+seed*40,SCHEMA_VERSION,seed*7919)!;
  expect(a.options.length).toBeGreaterThanOrEqual(1);expect(a.options.length).toBeLessThanOrEqual(3);
  expect(a.options.map(o=>o.id)).toEqual(a.options.map((_,i)=>i+1));
  const ids=new Set<number>();
  for(const o of a.options){
   expect(o.goodwill).toBeGreaterThanOrEqual(0);expect(o.goodwill).toBeLessThanOrEqual(50);
   expect(o.items.length).toBe(o.original.length);expect(o.items.length>0||o.goodwill>0).toBe(true);
   if(o.goodwill>0)withGoodwill++;if(o.items.length)withItems++;if(o.goodwill>0&&o.items.length)both++;
   for(const [i,p] of o.items.entries()){
    expect(cloth).not.toContain(p.item);expect(ids.has(p.id)).toBe(false);ids.add(p.id);
    expect(p.owner).toEqual({type:'trade-request284',requestId:7,optionId:o.id});
    expect(o.original[i]).toMatchObject({id:p.id,item:p.item,quantity:p.quantity});
   }
  }
  // The same seed, the same choices; the health stream of the world is never read.
  expect(JSON.stringify(draft(1200+seed*40,SCHEMA_VERSION,seed*7919))).toBe(JSON.stringify(a));
  expect(a.rng).toBe(12345);
 }
 expect(withGoodwill).toBeGreaterThan(0);expect(withItems).toBeGreaterThan(0);
 // Below 621 the previous adaptation answers, whatever the giver.
 const input={requestId:7,family:'cloth' as const,budget:3000,goodwill:20,allowGoodwill:true,nextId:500,tick:12000,rng:123456789};
 expect(JSON.stringify(draftTradeRequestRewards284({...input,schemaVersion:620,giverFor621:()=>giver(0)}))).toBe(JSON.stringify(draftTradeRequestRewards284({...input,schemaVersion:620})));
 expect(JSON.stringify(draftTradeRequestRewards284({...input,schemaVersion:SCHEMA_VERSION,giverFor621:()=>giver(0),questRandom:questGenerationRandom447(new VerseRand(5))})))
  .toBe(JSON.stringify(draftTradeRequestRewards621({requestId:7,family:'cloth',budget:3000,giver:giver(0),nextId:500,tick:12000,rng:123456789,schemaVersion:SCHEMA_VERSION,questRandom:questGenerationRandom447(new VerseRand(5))})));
});

test('a refugee is born with a chemical dependency at the chance of Core, its doses in the pocket after its gear, on a private stream',()=>{
 const gear={piles:[{id:11,kind:'apparel' as const,item:'cloth-shirt' as const,quantity:1,owner:{type:'apparel' as const,pawnId:1}}] as unknown as import('../src/sim/types.ts').MaterialPile[],nextId:12};
 const world={schemaVersion:SCHEMA_VERSION,tick:6000};
 let addicted=0;const total=1500;
 for(let salt=1;salt<=total;salt++){
  const pawn=startingPawn(1,'Réfugié',0,0,0,55,salt,0,SCHEMA_VERSION),result=withSpaceRefugeeChemicals621(world,pawn,salt*2654435761,gear);
  const again=withSpaceRefugeeChemicals621(world,startingPawn(1,'Réfugié',0,0,0,55,salt,0,SCHEMA_VERSION),salt*2654435761,gear);
  expect(JSON.stringify(again)).toBe(JSON.stringify(result));
  // The gear is never changed: the same list and its own ids first.
  expect(result.piles[0]).toBe(gear.piles[0]);
  if(result.piles.length===1){expect(result.nextId).toBe(12);continue;}
  addicted++;
  const doses=result.piles.slice(1);
  expect(doses.length).toBeGreaterThanOrEqual(1);expect(result.nextId).toBe(12+doses.length);
  doses.forEach((d,i)=>{expect(d.id).toBe(12+i);expect(d.owner).toEqual({type:'inventory',pawnId:1});expect(d.quantity).toBeGreaterThanOrEqual(2);expect(d.quantity).toBeLessThanOrEqual(5);});
  expect(pawnWithAddiction(pawn)).toBe(true);
  // Below 621 the gear stays as it was drawn.
  expect(withSpaceRefugeeChemicals621({schemaVersion:620,tick:6000},startingPawn(1,'Réfugié',0,0,0,55,salt,0,620),salt*2654435761,gear)).toBe(gear);
 }
 expect(addicted/total).toBeGreaterThan(.05);expect(addicted/total).toBeLessThan(.12);
});
function pawnWithAddiction(pawn:import('../src/sim/types.ts').Pawn):boolean {
 return JSON.stringify(pawn.health??{}).includes('addiction');
}

test('the payment of the bandit camp sends one letter per part that carries a reward',()=>{
 const site=(rewards:{kind:string}[])=>({bandit411:{accepted611:{rewards}}}) as unknown as Parameters<typeof banditPaymentLetters611>[0];
 expect(banditPaymentLetters611(site([{kind:'items'}]),true)).toBe(1);
 expect(banditPaymentLetters611(site([{kind:'pawn'}]),false)).toBe(1);
 expect(banditPaymentLetters611(site([{kind:'items'},{kind:'pawn'}]),true)).toBe(2);
 expect(banditPaymentLetters611(site([{kind:'goodwill'}]),false)).toBe(0);
 expect(banditPaymentLetters611({bandit411:{}} as never,true)).toBe(1);
});
