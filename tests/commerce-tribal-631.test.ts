import { expect,test } from 'vitest';
import { applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld } from '../src/sim/index.ts';
import { applyCommercialBuy,applyCommercialSell,ensureCommercialPost,quoteCommercial,quoteCommercialSell,validateCivilianPost } from '../src/sim/commercial-post.ts';
import { draftCommercialPostStock } from '../src/sim/commercial-post-stock.ts';
import { drawPostGoods631,postKindOfDef631 } from '../src/sim/commercial-stock-631.ts';
import { commercialItemMassGrams } from '../src/sim/commercial-mass.ts';
import { validCivilianPostShape } from '../src/sim/commercial-post-rules.ts';
import { ITEM_DEFINITIONS } from '../src/sim/items.ts';
import { asOldSchema } from './scenarios/old-schema.ts';
import { medicalCamp } from './scenarios/health.ts';
import { commercialCamp,commercialLocal } from './helpers/commercial-v193.ts';
import type { CommercialBuyLine } from '../src/sim/commercial-state.ts';
import type { MaterialPile,World } from '../src/sim/types.ts';

const lowest={integer:(min:number)=>min,random:()=>0},highest={integer:(_:number,max:number)=>max,random:()=>.999999};
const units=(rows:readonly {item:string;quantity:number}[],item:string)=>rows.filter(r=>r.item===item).reduce((n,r)=>n+r.quantity,0);
const stockUnits=(post:{stock:readonly {item:string;quantity:number}[]},item:string)=>units(post.stock,item);

test('the outlander post draws every Core Base_Outlander_Standard good inside its range',()=>{
  const min=drawPostGoods631('outlander',lowest,[]),max=drawPostGoods631('outlander',highest,[]);
  const singles:[string,number,number][]=[['advanced-component',1,6],['steel',500,800],['wood',400,700],['plasteel',100,250],['uranium',40,200],['cloth',400,600],['gold',100,200],['neutroamine',50,200]];
  for(const [item,lo,hi] of singles){expect(units(min,item)).toBeGreaterThanOrEqual(lo);expect(units(max,item)).toBeGreaterThanOrEqual(hi);}
  // The lowest draw of a chance of nothing (chocolate -30~70, beer -40~100, gold on the neolithic side) is nothing.
  expect(units(min,'chocolate')).toBe(0);expect(units(min,'beer')).toBe(0);expect(units(max,'chocolate')).toBe(70);expect(units(max,'beer')).toBe(100);
  expect(units(min,'reinforced-barrel')).toBe(1);expect(units(max,'reinforced-barrel')).toBe(4);
  // Two mortar-shell defs at 20~40 each, at most.
  const shells=(rows:typeof min)=>rows.filter(r=>r.item.startsWith('shell-'));
  expect(shells(min).length).toBe(1);expect(shells(min)[0]!.quantity).toBe(20);expect(shells(max).length).toBe(2);expect(shells(max).every(r=>r.quantity===40)).toBe(true);
  // Textiles, raw resources and raw food are category draws with a price budget; meals are 12~50 each.
  const meals=(rows:typeof min)=>rows.filter(r=>/meal$/.test(r.item));
  expect(meals(min)).toEqual([{item:'simple-meal',quantity:12}]);expect(meals(max).every(r=>r.quantity===50)).toBe(true);expect(meals(max).length).toBe(2);
  for(const r of [...min,...max]){expect(Object.hasOwn(ITEM_DEFINITIONS,r.item)).toBe(true);expect(Number.isSafeInteger(r.quantity)&&r.quantity>0).toBe(true);}
});

test('the tribal post is Base_Neolithic_Standard: no industrial medicine, no luciferium, its own ranges',()=>{
  const min=drawPostGoods631('neolithic',lowest,[]),max=drawPostGoods631('neolithic',highest,[]);
  expect(units(min,'steel')).toBeGreaterThanOrEqual(200);expect(units(max,'steel')).toBeGreaterThanOrEqual(300);
  expect(units(min,'wood')).toBeGreaterThanOrEqual(500);expect(units(min,'cloth')).toBeGreaterThanOrEqual(200);
  expect(units(min,'pemmican')).toBe(500);expect(units(max,'pemmican')).toBe(1000);
  expect(units(min,'herbal-medicine')).toBe(15);expect(units(max,'herbal-medicine')).toBe(30);
  expect(units(max,'gold')).toBeGreaterThanOrEqual(120);
  for(const absent of ['advanced-component','neutroamine','chemfuel','reinforced-barrel','medicine','luciferium','go-juice','yayo','flake','wake-up','penoxycyline'])
    expect(units([...min,...max],absent)).toBe(0);
  for(const r of [...min,...max])if(['beer','smokeleaf-joint','psychite-tea'].includes(r.item))expect(r.quantity).toBeGreaterThan(0);
  expect(postKindOfDef631('TribeCivil')).toBe('neolithic');expect(postKindOfDef631('TribeRough')).toBe('neolithic');
  expect(postKindOfDef631('OutlanderCivil')).toBe('outlander');expect(postKindOfDef631(undefined)).toBe('outlander');
});

test('stock is versioned at 631 and keeps the three historical draws first, for both kinds',()=>{
  for(const seed of [1,2,17,0xffffffff,12345]){
    const header=(schemaVersion:number,kind?:'outlander'|'neolithic')=>({seed,tick:1000,nextId:50000,schemaVersion,...kind?{kind}:{}});
    const old=draftCommercialPostStock(header(630),undefined)!.post,fresh=draftCommercialPostStock(header(631),undefined)!.post;
    expect(old.stock.map(p=>p.item).every(i=>['silver','component','medicine','luciferium'].includes(i))).toBe(true);
    for(const item of ['silver','component','medicine','luciferium'])expect(stockUnits(fresh,item)).toBe(stockUnits(old,item));
    expect(stockUnits(fresh,'steel')).toBeGreaterThanOrEqual(500);expect(fresh.stock.length).toBeLessThan(512);
    expect(validCivilianPostShape(fresh,1000,60000,631)).toBe(true);expect(validCivilianPostShape(fresh,1000,60000,630)).toBe(false);
    const tribal=draftCommercialPostStock(header(631,'neolithic'),undefined)!.post;
    expect(stockUnits(tribal,'component')).toBeGreaterThanOrEqual(3);expect(stockUnits(tribal,'component')).toBeLessThanOrEqual(10);
    expect(stockUnits(tribal,'medicine')).toBe(0);expect(stockUnits(tribal,'luciferium')).toBe(0);expect(stockUnits(tribal,'pemmican')).toBeGreaterThanOrEqual(500);
    expect(stockUnits(tribal,'silver')).toBeGreaterThanOrEqual(800);expect(validCivilianPostShape(tribal,1000,60000,631)).toBe(true);
    // The same seed always gives the same stock.
    expect(draftCommercialPostStock(header(631,'neolithic'),undefined)!.post).toEqual(tribal);
    for(const pile of [...fresh.stock,...tribal.stock])expect(pile.quantity).toBeLessThanOrEqual(ITEM_DEFINITIONS[pile.item].stackLimit);
  }
});

test('every good of a post has a Core mass and a price',()=>{
  const post=draftCommercialPostStock({seed:7,tick:1,nextId:10,schemaVersion:631},undefined)!.post;
  for(const pile of post.stock){expect(commercialItemMassGrams(pile.item,631),pile.item).toBeGreaterThan(0);}
  expect(commercialItemMassGrams('steel',631)).toBe(500);expect(commercialItemMassGrams('plasteel',631)).toBe(250);expect(commercialItemMassGrams('steel',630)).toBeUndefined();
});

function atPost(): World {
  const w=medicalCamp(3,16),pawn=w.pawns[0]!;
  pawn.hunger=95;pawn.rest=95;pawn.skills.social={level:0,xp:0,dailyXp:0,passion:0};
  const items=w.piles.filter(i=>'pawnId' in i.owner&&i.owner.pawnId===pawn.id);
  w.piles=w.piles.filter(i=>!items.includes(i));w.pawns=w.pawns.filter(p=>p!==pawn);
  const add=(item:MaterialPile['item'],kind:MaterialPile['kind'],quantity:number)=>{const pile:MaterialPile={id:w.nextId++,item,kind,quantity,owner:{type:'inventory',pawnId:pawn.id}};items.push(pile);return pile;};
  const food=add('survival-meal','food',3);add('cloth','textile',60);let silver=900;
  while(silver){const q=Math.min(500,silver);add('silver','silver',q);silver-=q;}
  w.commercialTrip={phase:'at-post',pawn,items,foodPileId:food.id,foodQuantity:3,silverQuantity:900,cargo:{cloth:60,'muffalo-wool':0},sold:{cloth:0,'muffalo-wool':0},silverEarned:0,
    startedAt:w.tick-750,departedAt:w.tick-750,entry:{x:0,z:0},consumed:0,silverPaid:0,bought:{medicine:0,component:0},arrivedAt:w.tick,decisionUntil:w.tick+250};
  expect(ensureCommercialPost(w)).toBe(true);return w;
}
const trip=(w:World)=>{const t=w.commercialTrip;if(!t||t.phase!=='at-post')throw Error('Missing post visit');return t;};
const pileOf=(w:World,item:string)=>w.civilianPost!.stock.find(p=>p.item===item)!;
const holdings=(w:World,item:string)=>[...trip(w).items,...w.civilianPost!.stock].filter(i=>i.item===item).reduce((n,i)=>n+i.quantity,0);

test('a post purchase of steel, a meal and cloth is priced, carried, receipted and saved',()=>{
  const w=atPost(),steel=pileOf(w,'steel'),meal=w.civilianPost!.stock.find(p=>/meal$/.test(p.item)),cloth=pileOf(w,'cloth');
  const lines:CommercialBuyLine[]=[{pileId:steel.id,quantity:30},{pileId:cloth.id,quantity:20},...meal?[{pileId:meal.id,quantity:2}]:[]];
  const quote=quoteCommercial(w,lines);if(!quote.ok)throw Error(quote.reason);
  const totals={steel:holdings(w,'steel'),cloth:holdings(w,'cloth'),silver:holdings(w,'silver')};
  expect(applyCommercialBuy(w,{type:'commercial-buy',lines,quote:quote.signature})).toEqual({ok:true});
  const bought:Record<string,number>={steel:30,cloth:20,...meal?{[meal.item]:2}:{}};
  expect(trip(w).bought.goods631).toEqual(bought);expect(w.civilianPost!.bought.goods631).toEqual(bought);expect(w.civilianPost!.recent.at(-1)!.goods631).toEqual(bought);
  expect(trip(w).items.filter(i=>i.item==='steel').reduce((n,i)=>n+i.quantity,0)).toBe(30);
  expect(holdings(w,'steel')).toBe(totals.steel);expect(holdings(w,'cloth')).toBe(totals.cloth);expect(holdings(w,'silver')).toBe(totals.silver);
  expect(validateCivilianPost(w,w.schemaVersion)).toEqual([]);
  if(meal)expect(trip(w).items.find(i=>i.item===meal.item)?.rot).toBeDefined();
  // Cloth that was bought here is sold back through the ordinary sale, and the books still balance.
  const sale:CommercialBuyLine[]=[{pileId:trip(w).items.find(i=>i.item==='cloth'&&i.quantity===60)!.id,quantity:60}];
  const sell=quoteCommercialSell(w,sale);if(!sell.ok)throw Error(sell.reason);
  expect(applyCommercialSell(w,{type:'commercial-sell',lines:sale,quote:sell.signature})).toEqual({ok:true});
  expect(validateCivilianPost(w,w.schemaVersion)).toEqual([]);
});

test('real journey: the goods bought off map return with the colonist and are set down in the colony',()=>{
  const {world:w,pawnId,foodId}=commercialCamp();w.pawns.find(p=>p.id===pawnId)!.hunger=90;
  expect(applyCommand(w,{type:'commercial-start',pawnId,foodPileId:foodId,quantity:2,silver:600}).ok).toBe(true);
  for(let i=0;i<1200&&w.commercialTrip?.phase!=='at-post';i++)stepWorld(w);
  expect(w.commercialTrip?.phase).toBe('at-post');
  const local=commercialLocal(w),post=local.civilianPost!,steel=post.stock.find(p=>p.item==='steel')!,wood=post.stock.find(p=>p.item==='wood')!;
  const lines:CommercialBuyLine[]=[{pileId:steel.id,quantity:25},{pileId:wood.id,quantity:30}];
  const quote=quoteCommercial(local,lines);if(!quote.ok)throw Error(quote.reason);
  expect(applyCommand(w,{type:'commercial-buy',lines,quote:quote.signature}).ok).toBe(true);
  expect(validateWorld(w)).toEqual([]);
  const steelBefore=w.piles.filter(i=>i.item==='steel').reduce((n,i)=>n+i.quantity,0),woodBefore=w.piles.filter(i=>i.item==='wood').reduce((n,i)=>n+i.quantity,0);
  expect(applyCommand(w,{type:'commercial-return'}).ok).toBe(true);
  for(let i=0;i<4000&&w.commercialTrip;i++){stepWorld(w);if(i%500===0)expect(validateWorld(w)).toEqual([]);}
  expect(w.commercialTrip).toBeUndefined();
  expect(w.piles.filter(i=>i.item==='steel').reduce((n,i)=>n+i.quantity,0)-steelBefore).toBe(25);
  expect(w.piles.filter(i=>i.item==='wood').reduce((n,i)=>n+i.quantity,0)-woodBefore).toBe(30);
  expect(validateWorld(w)).toEqual([]);expect(serializeWorld(deserializeWorld(serializeWorld(w)))).toBe(serializeWorld(w));
});

function journeyAtPost():World {
  const {world:w,pawnId,foodId}=commercialCamp();
  expect(applyCommand(w,{type:'commercial-start',pawnId,foodPileId:foodId,quantity:2,silver:600}).ok).toBe(true);
  for(let i=0;i<1200&&w.commercialTrip?.phase!=='at-post';i++)stepWorld(w);
  expect(w.commercialTrip?.phase).toBe('at-post');return w;
}
test('the goods and their counters are 631 content: refused below it, stripped by the old-schema helper, saved and resumed at it',()=>{
  const w=journeyAtPost(),local=commercialLocal(w),post=local.civilianPost!;
  // A post fresh from its generation holds goods only a 631 save may hold.
  expect(post.stock.some(p=>p.item==='steel')).toBe(true);
  const fresh=serializeWorld(w),raw=JSON.parse(fresh) as Record<string,unknown>;raw.schemaVersion=630;
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  const neutral=deserializeWorld(asOldSchema(fresh,630));
  expect(commercialLocal(neutral).civilianPost!.stock.every(p=>['silver','medicine','component','luciferium','cloth','muffalo-wool'].includes(p.item))).toBe(true);
  // After a purchase the counters exist; below 631 they are refused, never dropped.
  const steel=post.stock.find(p=>p.item==='steel')!,lines:CommercialBuyLine[]=[{pileId:steel.id,quantity:10}];
  const quote=quoteCommercial(local,lines);if(!quote.ok)throw Error(quote.reason);
  expect(applyCommand(w,{type:'commercial-buy',lines,quote:quote.signature}).ok).toBe(true);
  const json=serializeWorld(w),bought=JSON.parse(json) as Record<string,unknown>;bought.schemaVersion=630;
  expect(()=>deserializeWorld(JSON.stringify(bought))).toThrow();
  const restored=deserializeWorld(json);expect(serializeWorld(restored)).toBe(json);
  stepWorld(w,7);stepWorld(restored,7);expect(serializeWorld(restored)).toBe(serializeWorld(w));
  // The counters cannot be forged: a receipt that no stock or trip explains is refused.
  const forged=structuredClone(w);commercialLocal(forged).civilianPost!.bought.goods631={steel:99999};
  expect(validateCivilianPost(commercialLocal(forged),631)).not.toEqual([]);
});
