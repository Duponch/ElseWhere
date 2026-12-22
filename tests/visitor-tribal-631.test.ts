import {expect,test} from 'vitest';
import {validateWorld} from '../src/sim/serialization';
import {advanceVisitors,enableVisitors} from '../src/sim/visitors';
import {INTRO_VISITOR_TICK} from '../src/sim/visitor-state';
import {generateTribalVisitorStock631,isTribalVisitor631,tribeVisitSource631} from '../src/sim/visitor-tribal-631';
import {generateVisitorStock} from '../src/sim/trade-stock';
import {tradeRefusal} from '../src/sim/trade-prices';
import {tradeGoods} from '../src/sim/trade-goods';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings';
import {WorldGenerationRandom} from '../src/sim/world-generation-random';
import {deconstructionCamp} from './scenarios/deconstruction';
import type {SettlementTile} from '../src/sim/world-settlement-placement';
import {SCHEMA_VERSION,type World} from '../src/sim/types';
import {ITEM_DEFINITIONS} from '../src/sim/items';

const REFUSED='Ce visiteur ne commerce pas cette catégorie d’objets.';
/** Declared fixture: the real default world faction registry (a neutral outlander faction and a neutral tribe) on a synthetic ring. */
function colony():World {
  const w=deconstructionCamp(2,48);
  const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
  const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:2,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(77)} as never);
  if(!foreign.ok)throw Error(foreign.reason);
  const registry=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
  if(!registry.ok)throw Error(registry.reason);
  w.worldFactions=registry.registry;w.nextId=foreign.nextThingId;
  return w;
}
/** The intro visit on a chosen world seed, the colony's clock prepared like the other visitor fixtures. */
function introVisit(seed:number,version?:number):World {
  const w=colony();
  (w as {seed:number}).seed=seed;
  if(version!==undefined)(w as {schemaVersion:number}).schemaVersion=version;
  enableVisitors(w,true);w.tick=INTRO_VISITOR_TICK;
  if(w.corePathBudget297)w.corePathBudget297.tick=w.tick;
  if(w.deterioration)w.deterioration.lastTick=w.tick;
  advanceVisitors(w);
  return w;
}
const tribeSeed=(want:boolean):number=>{
  for(let seed=1;seed<400;seed++){const w=colony();(w as {seed:number}).seed=seed;w.tick=INTRO_VISITOR_TICK;if((tribeVisitSource631(w,0)!==undefined)===want)return seed;}
  throw new Error('no seed');
};

test('Visitor_Neolithic_Standard: silver 50~250, pemmican 40~80, herbal medicine 1~4, Neolithic drugs for 200~400, a bow 0~1, nothing industrial',()=>{
  const drugs=new Set(['beer','smokeleaf-joint','psychite-tea']),bows=new Set(['short-bow','pila','recurve-bow','greatbow']);
  let withDrug=0,withBow=0;
  for(let seed=1;seed<=600;seed++){
    const plan=generateTribalVisitorStock631(seed*7919,5,1000,0,631),again=generateTribalVisitorStock631(seed*7919,5,1000,0,631);
    expect(again).toEqual(plan);
    const by=(item:string)=>plan.piles.filter(p=>p.item===item).reduce((n,p)=>n+p.quantity,0);
    expect(by('silver')).toBeGreaterThanOrEqual(50);expect(by('silver')).toBeLessThanOrEqual(250);
    expect(by('pemmican')).toBeGreaterThanOrEqual(40);expect(by('pemmican')).toBeLessThanOrEqual(80);
    expect(by('herbal-medicine')).toBeGreaterThanOrEqual(1);expect(by('herbal-medicine')).toBeLessThanOrEqual(4);
    for(const p of plan.piles){
      expect(p.owner).toEqual({type:'inventory',pawnId:5});
      expect(['silver','pemmican','herbal-medicine',...drugs,...bows]).toContain(p.item);
    }
    const drugPiles=plan.piles.filter(p=>drugs.has(p.item));
    // One definition at most; more than a stack of it is carried in several.
    expect(new Set(drugPiles.map(p=>p.item)).size).toBeLessThanOrEqual(1);
    if(drugPiles.length){withDrug++;expect(drugPiles[0]!.quantity).toBeGreaterThan(0);}
    const bowPiles=plan.piles.filter(p=>bows.has(p.item));
    expect(bowPiles.length).toBeLessThanOrEqual(1);
    if(bowPiles.length){withBow++;expect(bowPiles[0]!.weapon?.quality).toBeDefined();}
    // The identities are the planned ones and run in order.
    expect(plan.piles.map(p=>p.id)).toEqual(plan.piles.map((_,i)=>1000+i));expect(plan.nextId).toBe(1000+plan.piles.length);
  }
  // -1~1 definitions: one third of the visits carry a drug; 0~1 bow: half carry one.
  expect(withDrug).toBeGreaterThan(120);expect(withDrug).toBeLessThan(280);
  expect(withBow).toBeGreaterThan(220);expect(withBow).toBeLessThan(380);
});

test('a tribal trader deals in pemmican and herbal medicine but not in components, industrial medicine, survival meals or barrels',()=>{
  const tribal=generateTribalVisitorStock631(4242,5,1000,0,631).piles,town=generateVisitorStock(4242,5,2000,0,631).piles;
  const pemmican=tribal.find(p=>p.item==='pemmican')!,herbal=tribal.find(p=>p.item==='herbal-medicine')!;
  const medicine=town.find(p=>p.item==='medicine')!,meal=town.find(p=>p.item==='survival-meal')!,barrel=town.find(p=>p.item==='reinforced-barrel')!;
  for(const side of ['buy','sell'] as const){
    // The ordinary (outlander) visitor refuses what a tribe sells, and the tribe refuses what the town sells.
    expect(tradeRefusal(pemmican,side,0,undefined,'visitor',631,undefined,true)).toBeUndefined();
    expect(tradeRefusal(herbal,side,0,undefined,'visitor',631,undefined,true)).toBeUndefined();
    expect(tradeRefusal(pemmican,side,0,undefined,'visitor',631,undefined,false)).toBe(REFUSED);
    expect(tradeRefusal(herbal,side,0,undefined,'visitor',631,undefined,false)).toBe(REFUSED);
    for(const pile of [medicine,meal,barrel]){
      expect(tradeRefusal(pile,side,0,undefined,'visitor',631,undefined,true)).toBe(REFUSED);
      expect(tradeRefusal(pile,side,0,undefined,'visitor',631,undefined,false)).toBeUndefined();
    }
  }
  // Before 631 the flag changes nothing: the visitor is the outlander one.
  expect(tradeRefusal(pemmican,'buy',0,undefined,'visitor',630,undefined,true)).toBe(REFUSED);
  expect(tradeRefusal(medicine,'buy',0,undefined,'visitor',630,undefined,true)).toBeUndefined();
});

/** A world with factions bound to people has no saved form without its geographic campaign (declared fixture); every other check of the world holds. */
const validExceptCampaign=(w:World)=>validateWorld(w).filter(e=>e!=='Faction owner requires its actual geographic campaign.');
const shape=(w:World)=>JSON.stringify({pawns:w.pawns.filter(p=>p.visitor).map(p=>[p.name,p.x,p.z,p.visitor,p.worldAffiliation259?.factionId]),piles:w.piles.filter(i=>i.owner.type==='inventory').map(i=>[i.id,i.item,i.quantity]),rng:w.visitors!.rng,serial:w.visitors!.serial});

test('a friendly tribe sends visitors born tribal, with their own wares, on a stream of their own',()=>{
  const seed=tribeSeed(true),w=introVisit(seed);
  const visitors=w.pawns.filter(p=>p.visitor);
  expect(visitors.length).toBeGreaterThan(0);
  const tribeId=w.worldFactions!.factions.find(f=>f.def==='TribeCivil')!.id;
  for(const p of visitors){
    expect(p.worldAffiliation259?.factionId).toBe(tribeId);
    expect(isTribalVisitor631(w,p)).toBe(true);
  }
  expect(w.visitors!.groups[0]!.caravan332).toBeUndefined();
  // Core Peaceful tribal group: tribal kinds only (Tribal_Warrior and the like), each with its gear and its pemmican or meal.
  expect(visitors.every(p=>p.visitor!.personalFoodIds.length===1)).toBe(true);
  expect(validExceptCampaign(w)).toEqual([]);
  // The same visit replays identically.
  expect(shape(introVisit(seed))).toBe(shape(w));
},300000);

test('the tribal merchant carries the tribal wares and trades them; the town wares are not its own',()=>{
  let merchants=0;
  for(let seed=1;seed<400&&merchants<3;seed++){
    const probe=colony();(probe as {seed:number}).seed=seed;probe.tick=INTRO_VISITOR_TICK;
    if(tribeVisitSource631(probe,0)===undefined)continue;
    const w=introVisit(seed),merchant=w.pawns.find(p=>p.visitor?.role==='trader');
    if(!merchant)continue;
    merchants++;
    const wares=w.piles.filter(i=>i.owner.type==='inventory'&&i.owner.pawnId===merchant.id&&!merchant.visitor!.personalFoodIds.includes(i.id));
    expect(wares.some(i=>i.item==='silver')).toBe(true);expect(wares.some(i=>i.item==='pemmican')).toBe(true);expect(wares.some(i=>i.item==='herbal-medicine')).toBe(true);
    expect(wares.some(i=>['component','medicine','survival-meal','reinforced-barrel'].includes(i.item))).toBe(false);
    expect(isTribalVisitor631(w,merchant)).toBe(true);
    const colonist=w.pawns.find(p=>!p.visitor)!,goods=tradeGoods(w,colonist,merchant).goods;
    // What the tribe sells is on offer, without refusal.
    expect(goods.filter(g=>g.side==='buy'&&['pemmican','herbal-medicine'].includes(g.pile.item)).every(g=>!g.refusal)).toBe(true);
    expect(goods.some(g=>g.side==='buy'&&g.pile.item==='pemmican')).toBe(true);
  }
  expect(merchants).toBeGreaterThan(0);
},300000);

test('an outlander visit keeps its draws, wares and people exactly as the schemas before 631 made them',()=>{
  const seed=tribeSeed(false),now=introVisit(seed),before=introVisit(seed,630);
  const outlanderId=now.worldFactions!.factions.find(f=>f.def==='OutlanderCivil')!.id;
  expect(now.pawns.filter(p=>p.visitor).every(p=>p.worldAffiliation259?.factionId===outlanderId)).toBe(true);
  expect(shape(now)).toBe(shape(before));
});

test('before 631 a tribe never sends visitors: the same seed that is tribal at 631 is an outlander visit at 630',()=>{
  const seed=tribeSeed(true),now=introVisit(seed),old=introVisit(seed,630);
  const outlanderId=old.worldFactions!.factions.find(f=>f.def==='OutlanderCivil')!.id,tribeId=now.worldFactions!.factions.find(f=>f.def==='TribeCivil')!.id;
  expect(old.pawns.filter(p=>p.visitor).length).toBeGreaterThan(0);
  expect(old.pawns.filter(p=>p.visitor).every(p=>p.worldAffiliation259?.factionId===outlanderId)).toBe(true);
  expect(now.pawns.filter(p=>p.visitor).every(p=>p.worldAffiliation259?.factionId===tribeId)).toBe(true);
  // A 630 world played on at 631 draws no tribe for visits already in progress: the group carries its faction, not a new field.
  expect(isTribalVisitor631(old,old.pawns.find(p=>p.visitor)!)).toBe(false);
});

test('a large draw of pemmican or beer is carried in several stacks: a stack above its limit made the game impossible to save',()=>{
  let split=0;
  for(let seed=1;seed<=400;seed++){
    const {piles}=generateTribalVisitorStock631(seed,9,100,500,SCHEMA_VERSION),total=piles.filter(p=>p.item==='pemmican').reduce((sum,p)=>sum+p.quantity,0);
    expect(total>=40&&total<=80).toBe(true);if(total>75)split++;
    for(const pile of piles)expect(pile.quantity,pile.item).toBeLessThanOrEqual(ITEM_DEFINITIONS[pile.item].stackLimit);
    expect(new Set(piles.map(p=>p.id)).size).toBe(piles.length);
  }
  expect(split).toBeGreaterThan(0);
});
