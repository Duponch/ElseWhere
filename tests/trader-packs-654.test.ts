import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/index.ts';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots.ts';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization.ts';
import {arriveTraderCaravan332,enableVisitors,exitVisitor} from '../src/sim/visitors.ts';
import {quoteTrade,tradeGoods} from '../src/sim/trade-goods.ts';
import {tradingAtContact} from '../src/sim/trade-contact.ts';
import {applyOrbitalTrade,createOrbitalShip} from '../src/sim/orbital.ts';
import {orbitalTradeGoods,quoteOrbitalTrade} from '../src/sim/orbital-rules.ts';
import {addGroundMaterial} from '../src/sim/materials.ts';
import {structureRoomMarketValue} from '../src/sim/room-market-value.ts';
import {tradeImprovement} from '../src/sim/trade-negotiator.ts';
import {tradePriceInspirationOffset360} from '../src/sim/inspirations-360.ts';
import {POST_ART_654,POST_FURNITURE_654,POST_TELEVISIONS_654} from '../src/sim/post-extras-654.ts';
import {postPackIds654} from '../src/sim/post-extras-state-654.ts';
import {drawTraderPackKinds654,traderTakesBuilding654} from '../src/sim/trader-packs-654.ts';
import type {OrbitalKind} from '../src/sim/orbital-state.ts';
import type {CaravanTraderKind332} from '../src/sim/trader-caravans-332.ts';
import type {TradeLine} from '../src/sim/trade-state.ts';
import type {Structure,World} from '../src/sim/types.ts';
import {deconstructionCamp} from './scenarios/deconstruction.ts';
import {asOldSchema} from './scenarios/old-schema.ts';
import {visitorTradeFixture} from './scenarios/visitors.ts';
import {orbitalCamp} from './helpers/orbital-v281.ts';

const published=(w:World)=>{const r=new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,1)));if(r.status!=='applied')throw Error(`publication refusée : ${JSON.stringify(r).slice(0,300)}`);return r.world;};
/** The real arrival of a caravan of `kind`, on the first seed that sends one. */
function caravan(kind:CaravanTraderKind332):World {
  for(let seed=0;seed<200;seed++){
    const w=deconstructionCamp(2,48);w.seed+=seed;enableVisitors(w);
    if(arriveTraderCaravan332(w)&&w.visitors!.groups[0]!.caravan332!.traderKind===kind)return w;
  }
  throw Error(`Aucune caravane ${kind}.`);
}

test('the stock lines of the caravans and ships follow the ranges of Core',()=>{
  const count=(kinds:readonly string[],pool:readonly string[])=>kinds.filter(k=>pool.includes(k)).length;
  for(let seed=1;seed<=200;seed++){
    const draw=(kind:string)=>drawTraderPackKinds654(kind,{rng:seed*7919});
    const bulk=draw('outlander-bulk');expect(bulk).toHaveLength(3);expect(new Set(bulk).size).toBe(3);expect(count(bulk,POST_FURNITURE_654)).toBe(3);
    const exotic=draw('outlander-exotic'),tv=count(exotic,POST_TELEVISIONS_654);expect(tv).toBeGreaterThanOrEqual(1);expect(tv).toBeLessThanOrEqual(2);expect(exotic.length-tv).toBe(count(exotic,['telescope']));expect(exotic.length-tv).toBeLessThanOrEqual(1);
    const ship=draw('bulk');expect(new Set(ship).size).toBeLessThanOrEqual(3);expect(ship.length).toBeLessThanOrEqual(6);
    const rare=draw('exotic'),screens=count(rare,POST_TELEVISIONS_654),art=count(rare,POST_ART_654);
    expect(screens).toBeGreaterThanOrEqual(1);expect(screens).toBeLessThanOrEqual(3);expect(count(rare,['telescope'])).toBe(1);expect(art).toBeGreaterThanOrEqual(4);expect(art).toBeLessThanOrEqual(8);
    for(const kind of ['outlander-combat','outlander-slaver','tribe-bulk','tribe-shaman','combat','pirate'])expect(draw(kind)).toEqual([]);
  }
  const building=(kind:string)=>({id:1,kind,x:0,z:0,orientation:0,footprint:'standard',material:'steel',...POST_ART_654.includes(kind as Structure['kind'])?{art:{}}:{}} as Structure);
  // TraderKindDef.WillTrade: everyone buys works of art; furniture goes to the bulk traders, screens and exotic buildings to the exotic ones.
  for(const kind of ['tribe-war','combat','pirate','outlander-bulk',undefined] as const)expect(traderTakesBuilding654(654,kind,building('large-sculpture'))).toBe(true);
  expect(traderTakesBuilding654(654,'bulk',building('bed'))).toBe(true);expect(traderTakesBuilding654(654,'exotic',building('bed'))).toBe(false);
  expect(traderTakesBuilding654(654,'outlander-exotic',building('vanometric-power-cell'))).toBe(true);expect(traderTakesBuilding654(654,'outlander-bulk',building('vanometric-power-cell'))).toBe(false);
  expect(traderTakesBuilding654(654,'pirate',building('tube-television'))).toBe(false);expect(traderTakesBuilding654(653,'bulk',building('bed'))).toBe(false);
});

test('a bulk caravan brings three packed pieces of furniture on its animals and leaves with them',()=>{
  const w=caravan('outlander-bulk'),group=w.visitors!.groups[0]!,packs=w.packed;
  expect(packs).toHaveLength(3);
  for(const p of packs){expect(POST_FURNITURE_654).toContain(p.building.kind);expect(group.carrierIds390).toContain((p.owner as {pawnId:number}).pawnId);expect(p.minifiedId514).toBeDefined();}
  expect(validateWorld(w)).toEqual([]);
  const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
  expect(published(w).packed).toEqual(packs);
  const again=caravan('outlander-bulk');expect(again.packed).toEqual(packs);
  for(let i=0;i<200;i++)stepWorld(w);
  expect(validateWorld(w)).toEqual([]);
},120_000);

test('a trader who holds a package takes it away: his departure keeps the record',()=>{
  const {world:w,traderId}=visitorTradeFixture(),t=w.pawns.find(p=>p.id===traderId)!,id=w.nextId++;
  w.packed.push({building:{id,kind:'telescope',x:t.x,z:t.z,orientation:0,footprint:'standard'},owner:{type:'inventory',pawnId:traderId}});
  // Set down at the edge, at the end of the visit.
  const group=w.visitors!.groups.find(g=>g.id===t.visitor!.group)!,edge=group.entry;
  group.phase='leaving';for(const id of group.members){const q=w.pawns.find(p=>p.id===id)!;q.visitor!.phase='leaving';}
  Object.assign(t,{x:edge.x,z:edge.z,path:[],moveCooldown:0});
  if(!exitVisitor(w,t))throw Error(`Le marchand n’est pas parti : ${JSON.stringify([t.x,t.z,t.visitor,group.phase])}`);
  expect(w.packed.some(p=>p.building.id===id)).toBe(false);
  expect(w.visitors!.departed.at(-1)!.packed?.map(p=>p.building.id)).toEqual([id]);
  expect(validateWorld(w)).toEqual([]);
  const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
});

test('a bulk trader sells and buys furniture at Core’s prices, the same identity on both sides',()=>{
  const {world:w,pawnId,traderId}=visitorTradeFixture(),p=w.pawns.find(p=>p.id===pawnId)!,t=w.pawns.find(t=>t.id===traderId)!;
  const group=w.visitors!.groups.find(g=>g.id===t.visitor!.group)!;group.caravan332={traderKind:'outlander-bulk',factionId:null};group.durationCore=27000;
  expect(applyCommand(w,{type:'area',action:'home',from:{x:0,z:0},to:{x:w.width-1,z:w.height-1}}).ok).toBe(true);
  addGroundMaterial(w,'silver',500,{x:2,z:3},'silver');
  const pack=(kind:Structure['kind'],x:number,z:number,held:boolean)=>{const id=w.nextId++;w.packed.push({building:{id,kind,x,z,orientation:0,footprint:'standard',material:'wood',quality:'good'} as Structure,minifiedId514:w.nextId++,owner:held?{type:'inventory',pawnId:traderId}:{type:'ground',x,z}});return id;};
  const chair=pack('dining-chair',t.x,t.z,true),bed=pack('bed',2,5,false);
  expect(applyCommand(w,{type:'order-trade',pawnId,traderId}).ok).toBe(true);
  for(let i=0;i<1200&&!tradingAtContact(w,p,t);i++)stepWorld(w);
  const goods=tradeGoods(w,p,t).artGoods,improvement=tradeImprovement(p,tradePriceInspirationOffset360(p)),value=(id:number)=>structureRoomMarketValue(w.packed.find(x=>x.building.id===id)!.building);
  expect(goods.map(g=>[g.packed.building.id,g.side]).sort()).toEqual([[bed,'sell'],[chair,'buy']].sort());
  // SellPriceFactor 0.70 of BuildingBase, PriceFactorSell_Common 0.60, PriceFactorBuy_Common 1.40.
  expect(Math.abs(goods.find(g=>g.packed.building.id===bed)!.unitPrice-value(bed)*.6*.7*(1+improvement))).toBeLessThan(.6);
  expect(Math.abs(goods.find(g=>g.packed.building.id===chair)!.unitPrice-value(chair)*1.4*(1-improvement))).toBeLessThan(.6);
  const lines:TradeLine[]=[{packedId:chair,quantity:1},{packedId:bed,quantity:-1}],quote=quoteTrade(w,pawnId,traderId,lines);if(!quote.ok)throw Error(quote.reason);
  const done=applyCommand(w,{type:'trade-execute',pawnId,traderId,lines,quote:quote.signature,acceptShortfall:true});if(!done.ok)throw Error(done.reason);
  expect(w.packed.find(x=>x.building.id===chair)!.owner.type).toBe('ground');expect(w.packed.find(x=>x.building.id===bed)!.owner).toEqual({type:'inventory',pawnId:traderId});
  expect(w.trade).toMatchObject({artBought:{'dining-chair':1},artSold:{bed:1}});
  expect(w.trade!.recent[0]!.lines).toContainEqual(expect.objectContaining({packedId:bed,kind:'bed',material:'wood',quality:'good',quantity:-1}));
  expect(validateWorld(w)).toEqual([]);
  const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
  const raw=JSON.parse(saved);raw.schemaVersion=653;expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  expect(deserializeWorld(asOldSchema(saved,653)).trade).toBeUndefined();
});

function contact(kind:OrbitalKind){
  const f=orbitalCamp(kind),w=f.world,p=w.pawns.find(q=>q.id===f.negotiatorId)!;
  for(const cell of [{x:11,z:17},{x:13,z:17},{x:13,z:16},{x:10,z:16}])addGroundMaterial(w,'silver',500,cell,'silver');
  const ship=w.orbital!.ships.find(s=>s.id===f.shipId)!;
  return {w,p,ship,consoleId:f.consoleId};
}
function ready({w,p,ship,consoleId}:ReturnType<typeof contact>):void {
  const order=applyOrbitalTrade(w,{type:'order-orbital-trade',pawnId:p.id,shipId:ship.id,consoleId});if(!order.ok)throw Error(order.reason);
  for(let i=0;i<600&&p.orbitalTrade?.phase!=='ready';i++)stepWorld(w);
}

test('the exotic ship sells its telescope, buys a sculpture; the capsule sets the package down',()=>{
  const f=contact('exotic'),{w,p,ship}=f;
  expect(ship.packs654!.length).toBeGreaterThanOrEqual(6);
  const ids=ship.packs654!.flatMap(postPackIds654);expect(new Set(ids).size).toBe(ids.length);expect(Math.max(...ids)).toBeLessThan(w.nextId);
  const work=w.nextId++;w.packed.push({building:{id:work,kind:'small-sculpture',x:14,z:16,orientation:0,footprint:'standard',material:'wood',quality:'excellent',art:{authorId:p.id,createdAt:w.tick}} as Structure,minifiedId514:w.nextId++,owner:{type:'ground',x:14,z:16}});
  expect(validateWorld(w)).toEqual([]);
  ready(f);
  const scope=ship.packs654!.find(x=>x.building.kind==='telescope')!.building.id,stock=orbitalTradeGoods(w,p,ship);
  expect(stock.artGoods.filter(g=>g.side==='buy')).toHaveLength(ship.packs654!.length);
  expect(stock.artGoods.filter(g=>g.side==='sell').map(g=>g.packed.building.id)).toEqual([work]);
  const lines:TradeLine[]=[{packedId:scope,quantity:1},{packedId:work,quantity:-1}],q=quoteOrbitalTrade(w,p.id,ship.id,lines);if(!q.ok)throw Error(q.reason);
  // A wrong direction is refused, and nothing moves.
  expect(quoteOrbitalTrade(w,p.id,ship.id,[{packedId:scope,quantity:-1}]).ok).toBe(false);
  const done=applyOrbitalTrade(w,{type:'orbital-trade-execute',pawnId:p.id,shipId:ship.id,lines,quote:q.signature,acceptShortfall:true});if(!done.ok)throw Error(done.reason);
  expect(ship.packs654!.some(x=>x.building.id===scope)).toBe(false);expect(ship.packs654!.some(x=>x.building.id===work)).toBe(true);expect(w.packed.some(x=>x.building.id===work)).toBe(false);
  const delivery=w.orbital!.pending.at(-1)!;expect(delivery.packs654!.map(x=>x.building.id)).toEqual([scope]);
  expect(validateWorld(w)).toEqual([]);
  const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
  expect(published(w).orbital).toEqual(w.orbital);
  const raw=JSON.parse(saved);raw.schemaVersion=653;expect(()=>deserializeWorld(JSON.stringify(raw))).toThrow();
  const old=deserializeWorld(asOldSchema(saved,653));expect(old.orbital!.pending).toEqual([]);expect(old.orbital!.ships.every(s=>!s.packs654)).toBe(true);
  // Two owners of one identity are refused.
  const forged=JSON.parse(saved);forged.packed.push({...delivery.packs654![0],owner:{type:'ground',x:20,z:20}});expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow();
  const replay=deserializeWorld(saved);for(let i=0;i<30;i++){stepWorld(w);stepWorld(replay);}
  expect(serializeWorld(replay)).toBe(serializeWorld(w));
  expect(w.packed.find(x=>x.building.id===scope)?.owner.type).toBe('ground');expect(w.orbital!.pending).toEqual([]);expect(validateWorld(w)).toEqual([]);
},120_000);

test('every ship kind is a valid owner of its packages, and only the exotic ship takes a vanometric cell',()=>{
  const base=serializeWorld(orbitalCamp('bulk').world);
  for(let seed=1;seed<=6;seed++)for(const kind of ['bulk','exotic','pirate','combat'] as const){
    const w=deserializeWorld(base);(w as {seed:number}).seed=seed*7919;w.orbital!.ships=[];w.piles=w.piles.filter(p=>p.owner.type!=='orbital-ship');
    const ship=createOrbitalShip(w,kind)!;if(kind==='pirate'||kind==='combat')expect(ship.packs654).toBeUndefined();
    expect(validateWorld(w)).toEqual([]);
  }
  for(const kind of ['bulk','exotic'] as const){
    const f=contact(kind),{w,p,ship}=f,id=w.nextId++;
    w.packed.push({building:{id,kind:'vanometric-power-cell',x:14,z:16,orientation:0,footprint:'standard',material:'steel',power:{on:false,parentId:null}} as Structure,minifiedId514:w.nextId++,owner:{type:'ground',x:14,z:16}});
    expect(validateWorld(w)).toEqual([]);ready(f);
    const good=orbitalTradeGoods(w,p,ship).artGoods.find(g=>g.packed.building.id===id);
    if(kind==='bulk'){expect(good).toBeUndefined();continue;}
    expect(structureRoomMarketValue(good!.packed.building)).toBe(1200);
    const lines:TradeLine[]=[{packedId:id,quantity:-1}],q=quoteOrbitalTrade(w,p.id,ship.id,lines);if(!q.ok)throw Error(q.reason);
    const done=applyOrbitalTrade(w,{type:'orbital-trade-execute',pawnId:p.id,shipId:ship.id,lines,quote:q.signature,acceptShortfall:true});if(!done.ok)throw Error(done.reason);
    expect(w.trade!.artSold).toEqual({'vanometric-power-cell':1});expect(validateWorld(w)).toEqual([]);
    const saved=serializeWorld(w);expect(serializeWorld(deserializeWorld(saved))).toBe(saved);
  }
},120_000);
