import { expect,test } from 'vitest';
import { orbitalCamp } from './helpers/orbital-v281.ts';
import { asOldSchema } from './scenarios/old-schema.ts';
import { applyOrbitalTrade,createOrbitalShip } from '../src/sim/orbital.ts';
import { orbitalTradeGoods,quoteOrbitalTrade } from '../src/sim/orbital-rules.ts';
import { ORBITAL_ANIMAL_STOCK_639,orbitalSellsSpecies639,type OrbitalPawn639 } from '../src/sim/orbital-pawns-639.ts';
import { TRADER_ANIMAL_RACES_407 } from '../src/sim/trader-animal-facts-407.ts';
import { stepWorld } from '../src/sim/engine.ts';
import { addGroundMaterial } from '../src/sim/materials.ts';
import { humanMarketValue } from '../src/sim/pawn-market-value.ts';
import { slaveBuyPrice626 } from '../src/sim/slave-trade-626.ts';
import { tradeImprovement } from '../src/sim/trade-negotiator.ts';
import { tradePriceInspirationOffset360 } from '../src/sim/inspirations-360.ts';
import { isColonist } from '../src/sim/affiliation.ts';
import { deserializeWorld,serializeWorld,validateWorld } from '../src/sim/serialization.ts';
import {generateForeignWorldFactions256,completeWorldFactionRegistry256} from '../src/sim/world-faction-generation.ts';
import {defaultWorldGenerationSettings} from '../src/sim/world-generation-settings.ts';
import {WorldGenerationRandom} from '../src/sim/world-generation-random.ts';
import type {SettlementTile} from '../src/sim/world-settlement-placement.ts';
import { WORLD_FACTION_DEFINITIONS_256 } from '../src/sim/world-faction-catalog.ts';
import type { TradeLine } from '../src/sim/trade-state.ts';
import type { OrbitalKind } from '../src/sim/orbital-state.ts';
import type { World } from '../src/sim/types.ts';

const tags=(species:string):readonly string[]=>TRADER_ANIMAL_RACES_407[species as keyof typeof TRADER_ANIMAL_RACES_407].tags;
/** A fresh ship of `kind` on a copy of the camp, its seed varied. */
function freshShip(base:World,kind:OrbitalKind,seed:number,version?:number){
  const w=deserializeWorld(serializeWorld(base));(w as {seed:number}).seed=seed;if(version!==undefined)(w as {schemaVersion:number}).schemaVersion=version;
  w.orbital!.ships=[];w.piles=w.piles.filter(p=>p.owner.type!=='orbital-ship');
  const ship=createOrbitalShip(w,kind)!;expect(ship).toBeDefined();
  return {w,ship};
}

test('Core StockGenerator_Animals and StockGenerator_Slaves of the four orbital kinds, after an unchanged item stock',()=>{
  const base=orbitalCamp('bulk').world;
  expect(ORBITAL_ANIMAL_STOCK_639.combat).toBeUndefined();
  const pairs={bulk:0,exotic:0};
  for(let seed=1;seed<=30;seed++)for(const kind of ['bulk','exotic','pirate','combat'] as const){
    const {w,ship}=freshShip(base,kind,seed*7919);
    const specs=ship.pawns639??[],animals=specs.filter(s=>s.kind==='animal'),slaves=specs.filter(s=>s.kind==='slave');
    const config=ORBITAL_ANIMAL_STOCK_639[kind];
    if(!config){expect(specs).toEqual([]);continue;}
    expect(animals.length).toBeGreaterThanOrEqual(config.count[0]);expect(animals.length).toBeLessThanOrEqual(config.count[1]);
    for(const a of animals){
      expect(config.sold.some(t=>tags(a.species).includes(t))).toBe(true);
      expect(TRADER_ANIMAL_RACES_407[a.species].wildness).toBeLessThanOrEqual(config.maxWildness);
      expect(orbitalSellsSpecies639(kind,a.species)).toBe(true);
    }
    const species=new Set(animals.map(a=>a.species));
    expect(species.size).toBeLessThanOrEqual(config.kindCount[1]+(config.pairs.length?1:0));
    // createMatingPair: the first two are a female and a male of a farm race.
    if(config.pairs.length&&animals[0]&&animals[1]&&animals[0].species===animals[1].species&&animals[0].sex==='female'&&animals[1].sex==='male'&&tags(animals[0].species).includes('AnimalFarm'))pairs[kind as 'bulk'|'exotic']++;
    if(kind==='pirate'){expect(slaves.length).toBeGreaterThanOrEqual(2);expect(slaves.length).toBeLessThanOrEqual(4);}
    else expect(slaves).toEqual([]);
    // Identities are reserved below nextId, distinct; the item stock is that of schema 638.
    const ids=specs.flatMap(s=>s.kind==='slave'?Array.from({length:s.span},(_,i)=>s.id+i):[s.id]);
    expect(new Set(ids).size).toBe(ids.length);expect(Math.max(...ids)).toBeLessThan(w.nextId);
    const old=freshShip(base,kind,seed*7919,638);
    expect(old.ship.pawns639).toBeUndefined();
    expect(JSON.stringify(old.w.piles.filter(p=>p.owner.type==='orbital-ship').map(p=>[p.item,p.quantity])))
      .toBe(JSON.stringify(w.piles.filter(p=>p.owner.type==='orbital-ship').map(p=>[p.item,p.quantity])));
    expect(validateWorld(w)).toEqual([]);
  }
  expect(pairs.bulk).toBeGreaterThan(20);expect(pairs.exotic).toBeGreaterThan(5);
},300_000);

function camp(kind:OrbitalKind,factions=false){
  const f=orbitalCamp(kind),w=f.world,p=w.pawns.find(q=>q.id===f.negotiatorId)!;
  let ship=w.orbital!.ships.find(s=>s.id===f.shipId)!;
  if(factions){
    const tiles:readonly SettlementTile[]=Array.from({length:128},(_,i)=>({biome:'temperate-forest',hilliness:'flat',neighbours:[(i+127)%128,(i+1)%128]}));
    const foreign=generateForeignWorldFactions256({version:w.schemaVersion,tick:w.tick,tiles,selection:defaultWorldGenerationSettings().factions,population:2,nextFactionId:1,nextSettlementId:1,nextThingId:w.nextId,random:new WorldGenerationRandom(718)});
    if(!foreign.ok)throw Error(foreign.reason);
    const registry=completeWorldFactionRegistry256({version:w.schemaVersion,draft:foreign.draft,playerDef:'PlayerColony',name:'Colonie de contrôle',postWorldRandom:new WorldGenerationRandom(991)});
    if(!registry.ok)throw Error(registry.reason);
    w.worldFactions=registry.registry;w.nextId=foreign.nextThingId;
    w.orbital!.ships=[];w.piles=w.piles.filter(i=>i.owner.type!=='orbital-ship');ship=createOrbitalShip(w,kind)!;
  }
  w.wildlife??={profile:'temperate-hares-v1',rng:((w.seed^0x390ca77)>>>0)||1,animals:[],eatenPlants:0,eatenNutrition:0,eatenItems:0};
  addGroundMaterial(w,'silver',500,{x:11,z:17},'silver');addGroundMaterial(w,'silver',500,{x:13,z:17},'silver');
  addGroundMaterial(w,'silver',500,{x:13,z:16},'silver');addGroundMaterial(w,'silver',500,{x:10,z:16},'silver');
  const order=applyOrbitalTrade(w,{type:'order-orbital-trade',pawnId:p.id,shipId:ship.id,consoleId:f.consoleId});
  expect(order.ok,order.ok?undefined:order.reason).toBe(true);
  for(let tick=0;tick<600&&p.orbitalTrade?.phase!=='ready';tick++)stepWorld(w);
  expect(p.orbitalTrade?.phase).toBe('ready');
  return {w,p,ship};
}
function buy(w:World,pawnId:number,shipId:number,lines:TradeLine[]){
  const q=quoteOrbitalTrade(w,pawnId,shipId,lines);if(!q.ok)throw Error(q.reason);
  const result=applyOrbitalTrade(w,{type:'orbital-trade-execute',pawnId,shipId,lines,quote:q.signature,acceptShortfall:true});
  if(!result.ok)throw Error(result.reason);
  return q;
}

test('the slave ship sells a person and an animal at Core\'s price; a capsule brings them, the person joins the colony freed',()=>{
  const {w,p,ship}=camp('pirate');
  const slave=ship.pawns639!.find(s=>s.kind==='slave') as Extract<OrbitalPawn639,{kind:'slave'}>;
  const animal=ship.pawns639!.find(s=>s.kind==='animal') as Extract<OrbitalPawn639,{kind:'animal'}>;
  expect(slave).toBeDefined();expect(animal).toBeDefined();
  const improvement=tradeImprovement(p,tradePriceInspirationOffset360(p)),stock=orbitalTradeGoods(w,p,ship);
  const slavePrice=slaveBuyPrice626(slave.value,improvement)!;
  expect(stock.shipPawns639.find(g=>g.spec.id===slave.id)).toMatchObject({unitPrice:slavePrice});
  const animalGood=stock.shipPawns639.find(g=>g.spec.id===animal.id)!;expect(animalGood.unitPrice).toBeGreaterThan(0);
  // Below 639 such a line is refused.
  const old=deserializeWorld(serializeWorld(w));(old as {schemaVersion:number}).schemaVersion=638;
  expect(quoteOrbitalTrade(old,p.id,ship.id,[{slaveId:slave.id,quantity:1}])).toMatchObject({ok:false,reason:'Panier orbital invalide.'});
  expect(slavePrice).toBeLessThan(3000);
  const q=buy(w,p.id,ship.id,[{slaveId:slave.id,quantity:1},{animalId:animal.id,quantity:1}]);
  expect(q.paid).toBe(Math.round(slavePrice+animalGood.unitPrice));
  expect(ship.pawns639!.some(s=>s.id===slave.id||s.id===animal.id)).toBe(false);
  const delivery=w.orbital!.pending.at(-1)!;expect(delivery.pawns639!.map(s=>s.id)).toEqual([slave.id,animal.id]);
  expect(w.trade!.recent.at(-1)!.lines).toEqual([{slaveId:slave.id,name:slave.name,quantity:1,unitPrice:slavePrice},{animalId:animal.id,species:animal.species,quantity:1,unitPrice:animalGood.unitPrice}]);
  expect(validateWorld(w)).toEqual([]);
  // Strict refusal below 639, and the neutral passage of asOldSchema.
  const written=serializeWorld(w),raw=JSON.parse(written) as Record<string,unknown>;raw.schemaVersion=638;
  expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  const neutral=deserializeWorld(asOldSchema(written,638));
  expect(neutral.orbital!.ships.every(s=>s.pawns639===undefined)).toBe(true);expect(neutral.orbital!.pending.every(d=>d.pawns639===undefined)).toBe(true);
  // Save, reload and replay the fall and the opening: identical.
  const replay=deserializeWorld(written);expect(serializeWorld(replay)).toBe(written);
  for(let tick=0;tick<60;tick++){stepWorld(w);stepWorld(replay);}
  expect(serializeWorld(replay)).toBe(serializeWorld(w));
  expect(w.orbital!.pending.some(d=>d.id===delivery.id)).toBe(false);
  const person=w.pawns.find(q=>q.id===slave.id)!;
  expect(person).toBeDefined();expect(person.name).toBe(slave.name);expect(isColonist(person)).toBe(true);expect(person.visitor).toBeUndefined();
  expect(JSON.stringify(person)).toContain('freed-from-slavery');
  // His birth on the ship and in the capsule is the same person: the same value.
  expect(Math.abs(humanMarketValue(person)-slave.value)).toBeLessThan(slave.value*.05);
  const beast=w.wildlife!.animals.find(a=>a.id===animal.id)!;
  expect(beast).toMatchObject({species:animal.species,sex:animal.sex});expect(beast.domestic).toBeDefined();
  expect(validateWorld(w)).toEqual([]);
  for(let tick=0;tick<300;tick++){stepWorld(w);stepWorld(replay);}
  expect(serializeWorld(replay)).toBe(serializeWorld(w));expect(validateWorld(w)).toEqual([]);
},300_000);

test('the bulk ship sells its farm animals and no person; a bought animal alone comes in its own capsule',()=>{
  const {w,p,ship}=camp('bulk');
  const stock=orbitalTradeGoods(w,p,ship);
  expect(stock.shipPawns639.length).toBeGreaterThanOrEqual(10);expect(stock.shipPawns639.every(g=>g.spec.kind==='animal')).toBe(true);
  const cheapest=[...stock.shipPawns639].sort((a,b)=>a.unitPrice-b.unitPrice)[0]!;
  expect(()=>buy(w,p.id,ship.id,[{slaveId:cheapest.spec.id,quantity:1}])).toThrow('Cette personne n’est plus à vendre.');
  buy(w,p.id,ship.id,[{animalId:cheapest.spec.id,quantity:1}]);
  const delivery=w.orbital!.pending.at(-1)!;expect(w.piles.some(i=>i.owner.type==='orbital-cargo'&&i.owner.deliveryId===delivery.id)).toBe(false);
  expect(validateWorld(w)).toEqual([]);
  const written=serializeWorld(w);expect(serializeWorld(deserializeWorld(written))).toBe(written);
  // asOldSchema removes the capsule that carries only an animal.
  expect(deserializeWorld(asOldSchema(written,638)).orbital!.pending.some(d=>d.id===delivery.id)).toBe(false);
  for(let tick=0;tick<30;tick++)stepWorld(w);
  expect(w.wildlife!.animals.find(a=>a.id===cheapest.spec.id)?.domestic).toBeDefined();
  expect(validateWorld(w)).toEqual([]);
},300_000);

test('with the world factions (registry only) a ship slave is born for a visible humanlike faction, then joins the player\'s',()=>{
  const {w,p,ship}=camp('pirate',true);
  const slaves=ship.pawns639!.filter(s=>s.kind==='slave') as Extract<OrbitalPawn639,{kind:'slave'}>[];
  expect(slaves.length).toBeGreaterThanOrEqual(2);
  for(const s of slaves){
    const faction=w.worldFactions!.factions.find(f=>f.id===s.factionId)!;
    expect(faction).toBeDefined();expect(faction.hidden).toBe(false);
    expect(WORLD_FACTION_DEFINITIONS_256[faction.def]).toMatchObject({humanlike:true,player:false});
  }
  const slave=slaves[0]!;
  buy(w,p.id,ship.id,[{slaveId:slave.id,quantity:1}]);
  for(let tick=0;tick<30;tick++)stepWorld(w);
  const person=w.pawns.find(q=>q.id===slave.id)!;
  // (This fixture is not a geographic campaign: the faction registry alone cannot be saved here.)
  expect(isColonist(person)).toBe(true);expect(person.worldAffiliation259?.factionId).toBe(w.worldFactions!.playerFactionId);
},300_000);
