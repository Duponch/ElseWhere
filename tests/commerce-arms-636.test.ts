import { expect,test } from 'vitest';
import { applyCommand,deserializeWorld,serializeWorld,stepWorld,validateWorld } from '../src/sim/index.ts';
import { ensureCommercialPost,quoteCommercial,validateCivilianPost } from '../src/sim/commercial-post.ts';
import { draftCommercialPostStock } from '../src/sim/commercial-post-stock.ts';
import { validCivilianPostShape } from '../src/sim/commercial-post-rules.ts';
import { armorStuff636,drawPostArms636,isPostArm636 } from '../src/sim/commercial-arms-636.ts';
import { settlementTradeUnitPrice } from '../src/sim/trade-prices.ts';
import { tradeImprovement } from '../src/sim/trade-negotiator.ts';
import { ITEM_DEFINITIONS } from '../src/sim/items.ts';
import { asOldSchema } from './scenarios/old-schema.ts';
import { commercialCamp,commercialLocal } from './helpers/commercial-v193.ts';
import type { CommercialBuyLine,CommercialStockPile } from '../src/sim/commercial-state.ts';
import { SCHEMA_VERSION,type World } from '../src/sim/types.ts';
import { medicalCamp } from './scenarios/health.ts';
import { emptyGroupLedger } from '../src/sim/group-loading.ts';
import { captureGroupMass,type AwayGroup } from '../src/sim/group-capture.ts';
import { quoteGroupTrade,draftGroupTrade,type GroupTradeEnvironment } from '../src/sim/group-trade.ts';
import { validateGroupState } from '../src/sim/group-save.ts';
import { generateTribalVisitorStock631 } from '../src/sim/visitor-tribal-631.ts';
import { tradeRefusal } from '../src/sim/trade-prices.ts';
import { validWeaponShape } from '../src/sim/equipment-save.ts';
import { validApparelShape } from '../src/sim/apparel-save.ts';
import { orbitalCamp } from './helpers/orbital-v281.ts';
import { createOrbitalShip } from '../src/sim/orbital.ts';

const post=(seed:number,kind?:'outlander'|'neolithic',schemaVersion=636)=>draftCommercialPostStock({seed,tick:1000,nextId:50000,schemaVersion,...kind?{kind}:{}},undefined)!.post;
const arms=(stock:readonly CommercialStockPile[])=>stock.filter(p=>isPostArm636(p.item));
const SEEDS=Array.from({length:40},(_,i)=>i*7919+3);

test('an outlander post sells guns, melee weapons, garments, armour, implants and artefacts with their own state',()=>{
  const seen=new Set<string>();
  for(const seed of SEEDS){
    const p=post(seed),units=arms(p.stock);
    expect(validCivilianPostShape(p,1000,60000,636)).toBe(true);
    // Below 636 the same stock is refused; a 635 post holds none of these units.
    if(units.length)expect(validCivilianPostShape(p,1000,60000,635)).toBe(false);
    expect(arms(post(seed,undefined,635).stock)).toEqual([]);
    for(const u of units){
      expect(u.quantity).toBe(1);
      const kind=ITEM_DEFINITIONS[u.item].kind;
      if(kind==='weapon'){expect(u.weapon?.hitPoints).toBeGreaterThan(0);expect(['normal','good','excellent','masterwork']).toContain(u.weapon!.quality);seen.add(u.item.endsWith('-club')?'club':u.item.includes('-')&&/(knife|mace|gladius|longsword|ikwa|spear|breach-axe)$/.test(u.item)?'melee':'ranged');}
      else if(kind==='apparel'){expect(u.apparel?.hitPoints).toBeGreaterThan(0);seen.add(/plate-armor|simple-helmet|flak|marine|recon|belt|war-mask/.test(u.item)?'armour':'garment');}
      else seen.add('other');
    }
    // The 631 goods come first and keep their values: the state units are drawn after them.
    const old=post(seed,undefined,631).stock.filter(s=>!isPostArm636(s.item)),fresh=p.stock.filter(s=>!isPostArm636(s.item));
    expect(fresh).toEqual(old);
  }
  for(const family of ['ranged','melee','garment','armour','other'])expect(seen.has(family),family).toBe(true);
});

test('a tribal post sells only Neolithic weapons and clothing, never armour or implants',()=>{
  let bows=0,melee=0,clothes=0;
  for(const seed of SEEDS){
    const p=post(seed,'neolithic'),units=arms(p.stock);
    expect(validCivilianPostShape(p,1000,60000,636)).toBe(true);
    for(const u of units){
      expect(/(mace|gladius|longsword)$|flak|marine|recon|plate-armor|simple-helmet|revolver|rifle|pistol|shotgun|smg|lmg|bionic|prosthetic/.test(u.item),u.item).toBe(false);
      if(/bow$|^pila$/.test(u.item))bows++;else if(ITEM_DEFINITIONS[u.item].kind==='weapon')melee++;else if(ITEM_DEFINITIONS[u.item].kind==='apparel')clothes++;
    }
  }
  expect(bows).toBeGreaterThan(40);expect(melee).toBeGreaterThan(40);expect(clothes).toBeGreaterThan(20);
});

test('plate armour and simple helmets take a metal (or wood for plates) by Core commonality',()=>{
  expect(armorStuff636(0,true)).toBe('silver');expect(armorStuff636(.999,true)).toBe('uranium');
  expect(armorStuff636(.03,false)).toBe('silver');expect(armorStuff636(.5,false)).toBe('steel');expect(armorStuff636(.6,true)).toBe('wood');
  // Draw counts follow the ranges: at most 6 guns, 4 melee defs of 2, 12 + 4 garments, 4 armours, 4 implants and 4 artefacts.
  for(const seed of SEEDS.slice(0,10)){
    const units=drawPostArms636('outlander',{rng:seed},636);
    expect(units.length).toBeLessThanOrEqual(6+8+16+4+4+4);
  }
});

function journeyAtPost():World {
  const {world:w,pawnId,foodId}=commercialCamp();
  expect(applyCommand(w,{type:'commercial-start',pawnId,foodPileId:foodId,quantity:2,silver:700}).ok).toBe(true);
  for(let i=0;i<1200&&w.commercialTrip?.phase!=='at-post';i++)stepWorld(w);
  expect(w.commercialTrip?.phase).toBe('at-post');return w;
}
const trip=(w:World)=>{const t=w.commercialTrip;if(!t||t.phase!=='at-post')throw Error('Missing post visit');return t;};
/** The cheapest weapon and garment of the post, so that 700 silver pays. */
function cheapest(w:World,kind:'weapon'|'apparel'):CommercialStockPile|undefined {
  const local=commercialLocal(w),improvement=tradeImprovement(trip(local).pawn);
  return local.civilianPost!.stock.filter(p=>isPostArm636(p.item)&&ITEM_DEFINITIONS[p.item].kind===kind)
    .sort((a,b)=>settlementTradeUnitPrice(a,'buy',improvement,0,636)!-settlementTradeUnitPrice(b,'buy',improvement,0,636)!)[0];
}

test('real journey: a weapon and a garment bought at the post keep their state, come home and are set down',()=>{
  const w=journeyAtPost(),local=commercialLocal(w),weapon=cheapest(w,'weapon'),garment=cheapest(w,'apparel');
  if(!weapon||!garment)throw Error(`Post without weapon or garment: ${local.civilianPost!.stock.map(p=>p.item).join(',')}`);
  const improvement=tradeImprovement(trip(local).pawn),lines:CommercialBuyLine[]=[{pileId:weapon.id,quantity:1},{pileId:garment.id,quantity:1}];
  const quote=quoteCommercial(local,lines);if(!quote.ok)throw Error(quote.reason);
  // Each unit is priced from its own quality and hit points, as Core's TradeUtility does.
  expect(quote.selected.map(s=>s.unitPrice)).toEqual([settlementTradeUnitPrice(weapon,'buy',improvement,0,636),settlementTradeUnitPrice(garment,'buy',improvement,0,636)]);
  const weaponState=structuredClone(weapon.weapon),garmentState=structuredClone(garment.apparel);
  expect(applyCommand(w,{type:'commercial-buy',lines,quote:quote.signature}).ok).toBe(true);
  expect(validateWorld(w)).toEqual([]);
  const carried=trip(commercialLocal(w)).items;
  expect(carried.find(i=>i.id===weapon.id)?.weapon).toEqual(weaponState);expect(carried.find(i=>i.id===garment.id)?.apparel).toEqual(garmentState);
  expect(trip(commercialLocal(w)).bought.goods631).toEqual({[weapon.item]:1,...garment.item===weapon.item?{}:{[garment.item]:1}});
  expect(commercialLocal(w).civilianPost!.stock.some(p=>p.id===weapon.id||p.id===garment.id)).toBe(false);
  // Save, reload and replay at the post.
  const json=serializeWorld(w),restored=deserializeWorld(json);expect(serializeWorld(restored)).toBe(json);
  const raw=JSON.parse(json) as Record<string,unknown>;raw.schemaVersion=635;
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  expect(applyCommand(w,{type:'commercial-return'}).ok).toBe(true);
  expect(applyCommand(restored,{type:'commercial-return'}).ok).toBe(true);
  for(let i=0;i<4000&&w.commercialTrip;i++){stepWorld(w);stepWorld(restored);if(i%500===0)expect(validateWorld(w)).toEqual([]);}
  expect(w.commercialTrip).toBeUndefined();expect(serializeWorld(restored)).toBe(serializeWorld(w));
  const home=w.piles.find(i=>i.id===weapon.id),coat=w.piles.find(i=>i.id===garment.id);
  expect(home?.owner.type).toBe('ground');expect(home?.weapon).toEqual(weaponState);
  expect(coat?.owner.type).toBe('ground');expect(coat?.apparel).toEqual(garmentState);
  expect(validateWorld(w)).toEqual([]);
});

test('the state goods are 636 content: a fresh post is refused below it and stripped by the old-schema helper',()=>{
  const w=journeyAtPost(),local=commercialLocal(w);
  expect(arms(local.civilianPost!.stock).length).toBeGreaterThan(0);
  const fresh=serializeWorld(w),raw=JSON.parse(fresh) as Record<string,unknown>;raw.schemaVersion=635;
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  const neutral=deserializeWorld(asOldSchema(fresh,635));
  expect(arms(commercialLocal(neutral).civilianPost!.stock)).toEqual([]);
  // A forged unit with an impossible state is refused.
  const forged=structuredClone(w),pile=commercialLocal(forged).civilianPost!.stock.find(p=>p.weapon)!;
  pile.weapon!.hitPoints=1e6;expect(validateCivilianPost(commercialLocal(forged),636)).not.toEqual([]);
  // A unit cannot be bought twice.
  const unit=arms(local.civilianPost!.stock)[0]!,again=quoteCommercial(local,[{pileId:unit.id,quantity:2}]);
  expect(again.ok).toBe(false);
});

test('a caravan at the post buys a weapon with the shared kernel: state kept, ledger counts it',()=>{
  const world=medicalCamp(3,16),members=world.pawns.slice(0,2),ids=new Set(members.map(p=>p.id));
  for(const p of members){delete p.background;delete p.traits;delete p.health;p.hunger=80;p.rest=70;p.state='idle';p.path=[];p.moveCooldown=0;p.bedId=null;}
  const items=world.piles.filter(p=>'pawnId' in p.owner&&ids.has(p.owner.pawnId));
  world.piles=world.piles.filter(p=>!items.includes(p));world.pawns=world.pawns.filter(p=>!ids.has(p.id));
  const group:AwayGroup={id:1,phase:'at-site',members,items,startedAt:world.tick,departedAt:world.tick,lastPersonalTick:world.tick,
    destination:1,tile:1,route:[1],segment:null,paused:false,stop:{kind:'at-site'},entry:{x:0,z:0},ledger:emptyGroupLedger(),
    baseline:{food:0,silver:600,cargo:{cloth:0,'muffalo-wool':0},medicine:0,component:0}};
  group.items.push({id:world.nextId++,item:'silver',kind:'silver',quantity:600,owner:{type:'inventory',pawnId:members[0]!.id}});
  world.group=group;expect(ensureCommercialPost(world)).toBe(true);
  const env=():GroupTradeEnvironment=>({tick:world.tick,nextId:world.nextId,version:SCHEMA_VERSION,siteTile:1,siteOpen:true,post:world.civilianPost,mass:captureGroupMass(group.members,group.items)!,pileCountElsewhere:world.piles.length});
  const unit=world.civilianPost!.stock.filter(p=>p.weapon).sort((a,b)=>settlementTradeUnitPrice(a,'buy',0,0,636)!-settlementTradeUnitPrice(b,'buy',0,0,636)!)[0]!;
  const lines=[{pileId:unit.id,quantity:1}],q=quoteGroupTrade(group,env(),'buy',lines);if(!q.ok)throw Error(q.reason);
  const state=structuredClone(unit.weapon),draft=draftGroupTrade(group,env(),'buy',lines,q.signature);if(!draft)throw Error('No draft');
  Object.assign(group,draft.group);world.civilianPost=draft.post;world.nextId=draft.nextId;
  expect(group.items.find(i=>i.id===unit.id)).toMatchObject({item:unit.item,quantity:1,weapon:state,owner:{type:'inventory'}});
  expect(group.ledger.goods631).toEqual({[unit.item]:1});expect(world.civilianPost!.bought.goods631).toEqual({[unit.item]:1});
  expect(validateCivilianPost(world,SCHEMA_VERSION)).toEqual([]);
  expect(validateGroupState(world,SCHEMA_VERSION).filter(e=>/ledger|Ledger/.test(e))).toEqual([]);
});

test('a tribal visitor also carries a Neolithic melee weapon 0~1 and a garment 0~1, and buys any melee weapon',()=>{
  let melee=0,clothes=0;
  for(let seed=1;seed<=600;seed++){
    const plan=generateTribalVisitorStock631(seed*7919,5,1000,0,636),old=generateTribalVisitorStock631(seed*7919,5,1000,0,635);
    // The 631 wares keep their draws; the new units come after them.
    expect(plan.piles.slice(0,old.piles.length)).toEqual(old.piles);
    for(const p of plan.piles.slice(old.piles.length)){
      expect(p.quantity).toBe(1);expect(p.owner).toEqual({type:'inventory',pawnId:5});
      if(p.kind==='weapon'){melee++;expect(/(knife|ikwa|spear|club|breach-axe)$/.test(p.item),p.item).toBe(true);expect(validWeaponShape(p as never,636)).toBe(true);}
      else{clothes++;expect(p.kind).toBe('apparel');expect(validApparelShape(p as never,636)).toBe(true);}
    }
    expect(plan.piles.map(p=>p.id)).toEqual(plan.piles.map((_,i)=>1000+i));
  }
  // One def, 0~1 item: about half the visits carry a melee weapon; the clothing pool has one represented family of five.
  expect(melee).toBeGreaterThan(220);expect(melee).toBeLessThan(380);expect(clothes).toBeGreaterThan(20);
  const mace={id:1,kind:'weapon' as const,item:'steel-mace' as const,quantity:1,owner:{type:'ground' as const,x:0,z:0},weapon:{quality:'normal' as const,hitPoints:100}};
  expect(tradeRefusal(mace,'sell',0,undefined,'visitor',636,undefined,true)).toBeUndefined();
  expect(tradeRefusal(mace,'sell',0,undefined,'visitor',635,undefined,true)).toBe('Ce visiteur ne commerce pas cette catégorie d’objets.');
  expect(tradeRefusal(mace,'sell',0,undefined,'visitor',636,undefined,false)).toBe('Ce visiteur ne commerce pas cette catégorie d’objets.');
});

test('the orbital combat supplier now stocks plate armour and simple helmets made of a metal or wood',()=>{
  let plates=0;
  for(let seed=0;seed<40&&plates<3;seed++){
    const f=orbitalCamp('combat'),w=f.world;w.seed+=seed;w.orbital!.rng=((w.orbital!.rng^(seed*2654435761))>>>0)||1;
    w.orbital!.ships=[];w.piles=w.piles.filter(p=>p.owner.type!=='orbital-ship');
    const ship=createOrbitalShip(w,'combat')!,stock=w.piles.filter(p=>p.owner.type==='orbital-ship'&&p.owner.shipId===ship.id);
    for(const p of stock.filter(p=>/-plate-armor$|-simple-helmet$/.test(p.item))){
      plates++;expect(['silver','gold','steel','plasteel','wood','uranium'].some(m=>p.item.startsWith(`${m}-`))).toBe(true);expect(p.apparel?.quality).toBeDefined();
    }
    if(stock.some(p=>/-plate-armor$|-simple-helmet$/.test(p.item)))expect(validateWorld(w)).toEqual([]);
  }
  expect(plates).toBeGreaterThan(0);
},300_000);
