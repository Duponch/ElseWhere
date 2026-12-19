import {legacyPlanet} from './helpers/legacy-fixture-guards.ts';
import { expect,test } from 'vitest';
import { applyCommand,deserializeWorld,serializeWorld,validateWorld } from '../src/sim/index.ts';
import { stepConfirmedCaravanFixture as stepWorld } from './helpers/confirmed-caravan-fixture.ts';
import { addMaterial,refreshStock } from '../src/sim/materials.ts';
import { groupTradeQuote,groupPermission } from '../src/sim/group-authority.ts';
import { commercialCamp } from './helpers/commercial-v193.ts';
import { validCivilianPostShape } from '../src/sim/commercial-post-rules.ts';
import { postWillBuy642,postBuybackRefusal642,drawPostExotic642,POST_EXOTIC_642 } from '../src/sim/post-buyback-642.ts';
import { draftCommercialPostStock } from '../src/sim/commercial-post-stock.ts';
import { ITEM_DEFINITIONS } from '../src/sim/items.ts';
import { isPostGood631 } from '../src/sim/commercial-goods-631.ts';
import { isPostArm636 } from '../src/sim/commercial-arms-636.ts';
import { settlementTradeUnitPrice } from '../src/sim/trade-prices.ts';
import { tradeImprovement } from '../src/sim/trade-negotiator.ts';
import { bestGroupNegotiator } from '../src/sim/trade-negotiator.ts';
import { tradeCatalogueEntry } from '../src/sim/trade-catalogue.ts';
import { withWorldGroup } from '../src/sim/world-map-context.ts';
import { asOldSchema } from './scenarios/old-schema.ts';
import { SCHEMA_VERSION,type MaterialPile,type World } from '../src/sim/types.ts';

const record=(w:World)=>w.worldGroups!.groups[0];
const group=(w:World)=>record(w)?.state;
const post=(w:World)=>w.worldGroups!.posts.find(p=>p.id===(record(w)?.postId??w.worldGroups!.canonicalPostId))?.state;
const groundTotal=(w:World,item:string)=>w.piles.filter(p=>p.item===item&&p.owner.type==='ground').reduce((n,p)=>n+p.quantity,0);
function until(w:World,predicate:()=>boolean,limit=9000):void {
  for(let i=0;i<limit&&!predicate();i++)stepWorld(w);
  expect(predicate(),JSON.stringify({tick:w.tick,phase:group(w)?.phase,events:w.events.slice(-4)})).toBe(true);
}
/** Real caravan formation with a revolver, gold and medicine besides food and silver. */
function caravanAtPost(){
  const f=commercialCamp(16),w=f.world;
  for(const p of w.pawns){p.hunger=95;p.rest=95;p.state='idle';p.path=[];p.moveCooldown=0;delete p.motion;}
  addMaterial(w,'gold',20,{type:'ground',x:6,z:8},'gold');
  addMaterial(w,'medicine',3,{type:'ground',x:6,z:9},'medicine');
  const revolver:MaterialPile={id:w.nextId++,kind:'weapon',item:'revolver',quantity:1,owner:{type:'ground',x:7,z:9},weapon:{quality:'good',hitPoints:tradeCatalogueEntry('revolver')!.maxHitPoints}};
  w.piles.push(revolver);refreshStock(w);
  expect(validateWorld(w)).toEqual([]);
  const memberIds=w.pawns.slice(0,2).map(p=>p.id),pile=(item:string)=>w.piles.find(p=>p.item===item&&p.owner.type==='ground')!;
  const sources=[{pileId:f.foodId,quantity:4},...f.silverIds.map(pileId=>({pileId,quantity:w.piles.find(p=>p.id===pileId)!.quantity})),
    {pileId:pile('gold').id,quantity:20},{pileId:pile('medicine').id,quantity:3},{pileId:revolver.id,quantity:1}];
  for(const source of sources){
    const owner=w.piles.find(p=>p.id===source.pileId)!.owner;if(owner.type!=='ground')throw Error('ground source');
    const cell={x:owner.x,z:owner.z};expect(applyCommand(w,{type:'area',action:'home',from:cell,to:cell}).ok).toBe(true);
  }
  expect(applyCommand(w,{type:'planet-adopt'}).ok).toBe(true);
  const result=applyCommand(w,{type:'group-start',originMapId:w.worldMaps!.rootMapId!,memberIds,sources,destination:legacyPlanet(w).civilianTile});
  expect(result.ok,result.reason).toBe(true);
  until(w,()=>group(w)?.phase==='at-site');
  return {w,memberIds,revolverId:revolver.id};
}

test('Core WillTrade of the two settlement trader kinds, read from TraderKinds_Base_*.xml',()=>{
  // Outlander: weapons, apparel, implants, artefacts, shells, the barrel, AI core, drugs, raw resources, textiles, raw food.
  for(const item of ['revolver','steel-longsword','elephant-tusk','flak-vest','shield-belt','marine-armor','orbital-power-beam-targeter','cloth-parka','bionic-arm','joywire','psychic-soothe-pulser',
    'psychic-shock-lance','shell-high-explosive','reinforced-barrel','ai-core','neurotrainer-shooting','luciferium','go-juice','medicine','glitterworld-medicine','neutroamine','chemfuel','kibble','pemmican',
    'gold','steel','wood','uranium','plasteel','devilstrand','hyperweave','berries','chicken-egg-unfertilized','hops','dye','survival-meal','component','advanced-component','beer'])expect(postWillBuy642('outlander',item),item).toBe(true);
  // No single def nor BuyExpensiveSimple (medicine) for herbal medicine; fertilised eggs excluded; skull worth 5; silver is the currency; Core Buyable only.
  for(const item of ['herbal-medicine','chicken-egg-fertilized','skull','silver','granite-blocks','jade','simple-meal','wort','novel'])expect(postWillBuy642('outlander',item),item).toBe(false);
  // Neolithic: Clothing-tagged armour yes, armour-only no; tusk and horn (ExoticMisc weapons) no; industrial medicine, neutroamine and chemfuel no; herbal medicine and every BuyExpensiveSimple item yes.
  for(const item of ['revolver','charge-rifle','steel-plate-armor','steel-simple-helmet','flak-pants','flak-jacket','smokepop-belt','tornado-generator','psychic-foil-helmet','cloth-tribalwear',
    'herbal-medicine','bionic-arm','joywire','ai-core','neurotrainer-shooting','shell-high-explosive','reinforced-barrel','component','psychic-shock-lance','luciferium','pemmican','kibble','gold','hyperweave'])expect(postWillBuy642('neolithic',item),item).toBe(true);
  for(const item of ['flak-vest','flak-helmet','plasteel-flak-helmet','shield-belt','marine-armor','marine-helmet','recon-armor','recon-helmet','orbital-bombardment-targeter','elephant-tusk','thrumbo-horn',
    'medicine','glitterworld-medicine','neutroamine','chemfuel'])expect(postWillBuy642('neolithic',item),item).toBe(false);
  // Core TradeUtility.PlayerSellableNow: biocoded weapons and apparel worn by a corpse are never bought.
  const gun={id:9,kind:'weapon',item:'revolver',quantity:1,owner:{type:'inventory',pawnId:1},weapon:{quality:'normal',hitPoints:100}} as MaterialPile;
  expect(postBuybackRefusal642('outlander',gun,0)).toBeUndefined();
  expect(postBuybackRefusal642('outlander',{...gun,weapon:{...gun.weapon!,biocode495:{pawnId:1}}} as unknown as MaterialPile,0)).toMatch(/biométrique/);
});

test('a caravan sells a revolver, gold and medicine at the post at Core prices, buys the revolver back, reloads and replays identically',()=>{
  const {w,revolverId}=caravanAtPost(),at=group(w);if(!at||!('members' in at))throw Error('Visit missing');
  // The empty sale quote now lists every handled good the caravan carries, not only cloth and wool.
  const view=withWorldGroup(w,at.id,local=>groupPermission(local))!;
  const sells=new Set(view.trade!.sells.map(g=>g.pile.item));
  for(const item of ['revolver','gold','medicine','survival-meal'] as const)expect(sells.has(item),item).toBe(true);
  // The caravan sees the post's ExoticMisc goods in its basket.
  const exotics=post(w)!.stock.filter(p=>POST_EXOTIC_642.includes(p.item));
  for(const e of exotics)expect(view.trade!.buys.some(g=>g.pile.id===e.id),e.item).toBe(true);
  expect(sells.has('silver')).toBe(false);
  const negotiator=bestGroupNegotiator(at.members,w.schemaVersion)!,improvement=tradeImprovement(negotiator)+.02;
  const revolver=at.items.find(p=>p.id===revolverId)!,gold=at.items.find(p=>p.item==='gold')!,medicine=at.items.find(p=>p.item==='medicine')!;
  const weapon=structuredClone(revolver.weapon);
  // Settlement price: market value × 0.6 × sellPriceFactor (0.2 for weapons) × (1 + improvement), at most the buy price.
  for(const p of [revolver,gold,medicine])expect(view.trade!.sells.find(g=>g.pile.id===p.id)!.unitPrice).toBe(settlementTradeUnitPrice(p,'sell',improvement-.02,0,w.schemaVersion));
  const money=at.items.filter(p=>p.item==='silver').reduce((n,p)=>n+p.quantity,0);
  const sale=[{pileId:revolver.id,quantity:1},{pileId:gold.id,quantity:12},{pileId:medicine.id,quantity:2}];
  const q=withWorldGroup(w,at.id,local=>groupTradeQuote(local,'sell',sale))!;if(!q.ok)throw Error(q.reason);
  // Below 642 the same caravan may only sell its textiles.
  expect(applyCommand(w,{type:'group-sell',groupId:at.id,lines:sale,quote:q.signature}).ok).toBe(true);
  const g=group(w);if(!g||!('members' in g))throw Error('Group missing');
  expect(g.items.some(p=>p.id===revolverId)).toBe(false);
  expect(g.items.filter(p=>p.item==='gold').reduce((n,p)=>n+p.quantity,0)).toBe(8);
  expect(g.items.filter(p=>p.item==='silver').reduce((n,p)=>n+p.quantity,0)).toBe(money+q.totalSilver);
  expect(g.ledger.sold642).toEqual({revolver:1,gold:12,medicine:2});
  const p=post(w)!;
  expect(p.stock.find(s=>s.id===revolverId)).toEqual({id:revolverId,kind:'weapon',item:'revolver',quantity:1,weapon});
  expect(p.sold642).toEqual({revolver:1,gold:12,medicine:2});
  expect(p.recent.at(-1)).toMatchObject({silver:q.totalSilver,sold:{cloth:0,'muffalo-wool':0},sold642:{revolver:1,gold:12,medicine:2}});
  expect(validateWorld(w)).toEqual([]);
  // Strict refusal of the new fields below 642.
  expect(validCivilianPostShape(p,w.tick,w.nextId,SCHEMA_VERSION)).toBe(true);
  expect(validCivilianPostShape(p,w.tick,w.nextId,641)).toBe(false);
  const text=serializeWorld(w),old=JSON.parse(text);old.schemaVersion=641;
  expect(()=>deserializeWorld(JSON.stringify(old))).toThrow();
  // Save, reload and replay identically.
  const fork=deserializeWorld(text);stepWorld(w,37);stepWorld(fork,37);expect(serializeWorld(fork)).toBe(serializeWorld(w));
  // The post sells the revolver back with its state, at the post's buy price.
  const again=group(w);if(!again||!('members' in again))throw Error('Group missing');
  const back=[{pileId:revolverId,quantity:1}],bq=withWorldGroup(w,again.id,local=>groupTradeQuote(local,'buy',back))!;if(!bq.ok)throw Error(bq.reason);
  expect(applyCommand(w,{type:'group-buy',groupId:again.id,lines:back,quote:bq.signature}).ok).toBe(true);
  const home=group(w);if(!home||!('members' in home))throw Error('Group missing');
  expect(home.items.find(i=>i.id===revolverId)).toMatchObject({item:'revolver',weapon,owner:{type:'inventory'}});
  expect(home.ledger.goods631).toEqual({revolver:1});expect(validateWorld(w)).toEqual([]);
  // The caravan goes home and unloads what it kept.
  expect(applyCommand(w,{type:'group-route',groupId:home.id,destination:legacyPlanet(w).homeTile}).ok).toBe(true);
  until(w,()=>!group(w),12000);
  expect(groundTotal(w,'gold')).toBe(8);expect(groundTotal(w,'medicine')).toBe(1);
  expect(w.piles.find(i=>i.id===revolverId)).toMatchObject({owner:{type:'ground'},weapon});
  expect(validateWorld(w)).toEqual([]);
},120000);

test('asOldSchema below 642 only takes the ExoticMisc goods a 641 post cannot hold out of a post that never bought from a caravan',()=>{
  const {w}=caravanAtPost(),text=serializeWorld(w),old=asOldSchema(text,641);
  const posts=JSON.parse(text).worldGroups.posts as {state:{stock:{item:string}[]}}[];
  for(const p of posts)p.state.stock=p.state.stock.filter(s=>!POST_EXOTIC_642.includes(s.item as never)||isPostGood631(s.item)||isPostArm636(s.item));
  expect(JSON.parse(old).worldGroups.posts).toEqual(posts);
  expect(()=>deserializeWorld(old)).not.toThrow();
},60000);

test('an outlander post stocks 1 to 4 ExoticMisc defs after its schema 636 units; a tribal post none',()=>{
  const stock=(seed:number,schemaVersion:number,kind?:'neolithic')=>draftCommercialPostStock({seed,tick:1000,nextId:50000,schemaVersion,...kind?{kind}:{}},undefined)!.post;
  let seen=0;
  for(let seed=3;seed<40*7919;seed+=7919){
    const now=stock(seed,SCHEMA_VERSION),before=stock(seed,641);
    // Every earlier draw is kept: the 641 stock is a prefix of the 642 stock.
    expect(now.stock.slice(0,before.stock.length)).toEqual(before.stock);
    const added=now.stock.slice(before.stock.length),defs=new Set(added.map(p=>p.item));
    expect(defs.size).toBeGreaterThanOrEqual(1);expect(defs.size).toBeLessThanOrEqual(4);
    for(const p of added){
      expect(POST_EXOTIC_642).toContain(p.item);
      if(ITEM_DEFINITIONS[p.item].kind==='weapon')expect(p.weapon).toEqual({quality:'normal',hitPoints:tradeCatalogueEntry(p.item)!.maxHitPoints});
    }
    const total=(item:string)=>added.filter(p=>p.item===item).reduce((n,p)=>n+p.quantity,0);
    if(defs.has('hyperweave')){expect(total('hyperweave')).toBeGreaterThanOrEqual(50);expect(total('hyperweave')).toBeLessThanOrEqual(200);}
    if(defs.has('glitterworld-medicine')){expect(total('glitterworld-medicine')).toBeGreaterThanOrEqual(2);expect(total('glitterworld-medicine')).toBeLessThanOrEqual(15);}
    expect(validCivilianPostShape(now,1000,60000,SCHEMA_VERSION)).toBe(true);
    if(added.some(p=>!['hyperweave'].includes(p.item)))expect(validCivilianPostShape(now,1000,60000,641)).toBe(false);
    seen+=defs.size;
    const tribal=stock(seed,SCHEMA_VERSION,'neolithic');expect(tribal).toEqual(stock(seed,641,'neolithic'));
  }
  expect(seen).toBeGreaterThan(40);
  // Equal weights over the 18 candidates: 2.5 picks a post on average.
  const counts=new Map<string,number>(),N=6000;
  for(let i=1;i<=N;i++)for(const g of drawPostExotic642({rng:(i*2654435761)>>>0||1}))counts.set(g.item,(counts.get(g.item)??0)+1);
  for(const item of POST_EXOTIC_642)expect(Math.abs((counts.get(item)??0)/N-2.5/18),item).toBeLessThan(.02);
});
