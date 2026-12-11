import {expect,test} from 'vitest';
import {applyCommand,stepWorld} from '../src/sim/index';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256';
import {visitorBreachPlan390} from '../src/sim/visitor-digging-390';
import {reconcileAnimalHealth} from '../src/sim/wildlife-health';
import {BLOOD_UNIT} from '../src/sim/injury-rules';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {tradeGoods} from '../src/sim/trade-goods';
import {arriveTraderCaravan332,enableVisitors,visitorGroupDanger} from '../src/sim/visitors';
import {deconstructionCamp} from './scenarios/deconstruction';
import {asOldSchema,numberOnlyWorld,withHistoricalVersion} from './scenarios/old-schema';
import {EXOTIC_STOCK_CARGO_SCHEMA_450,isPsychicLanceStock450} from '../src/sim/exotic-stock-cargo-450';
import {SnapshotDecoder,SnapshotEncoder} from '../src/bridge/snapshots';
import {orbitalCamp} from './helpers/orbital-v281';
import {orbitalItemRefusal338} from '../src/sim/orbital-trade-338';
import {quoteOrbitalTrade} from '../src/sim/orbital-rules';
import type {MaterialPile} from '../src/sim/types';

function caravan(multiple=false,version?:number){
  for(let seed=0;seed<32;seed++){
    const w=deconstructionCamp(2,48);
    // A projection to an older schema needs the gear its producer made.
    const current=w.schemaVersion;
    if(version!==undefined)(w as {schemaVersion:number}).schemaVersion=version;
    w.seed+=seed;
    enableVisitors(w);
    const arrived=arriveTraderCaravan332(w);(w as {schemaVersion:number}).schemaVersion=current;
    if(!arrived)continue;
    const group=w.visitors!.groups[0]!;
    if(multiple&&(group.carrierIds390?.length??0)<2)continue;
    const trader=w.pawns.find(p=>p.visitor?.role==='trader')!;
    return {w,group,trader};
  }
  throw Error('The prepared camp needs a caravan with the requested carriers.');
}
const holds=(pile:MaterialPile,id:number)=>pile.owner.type==='inventory'&&pile.owner.pawnId===id;

test('real exotic storage preserves a charged psychic lance, its carrier and strict older admission',()=>{
  const {w,group}=caravan(true),cargo=w.piles.find(p=>isPsychicLanceStock450(p.item)&&group.carrierIds390!.some(id=>holds(p,id)));
  expect(cargo?.apparel).toMatchObject({charges416:2,hitPoints:80});
  const saved=serializeWorld(w);expect(deserializeWorld(saved)).toEqual(w);
  const admitted=new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(w,0,1)));
  expect(admitted.status).toBe('applied');if(admitted.status==='applied')expect(admitted.world.piles.find(p=>p.id===cargo?.id)).toEqual(cargo);
  // Schema 575 visitors wear gear unknown to the older schema: project a 574 caravan.
  const preceding=EXOTIC_STOCK_CARGO_SCHEMA_450-1,old=asOldSchema(serializeWorld(caravan(true,574).w),preceding);
  expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));
  expect(()=>deserializeWorld(withHistoricalVersion(JSON.parse(saved),preceding))).toThrow(/apparel state for schema/i);
  const forged=JSON.parse(saved);forged.piles.find((p:MaterialPile)=>p.id===cargo!.id).apparel.charges416=3;
  expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow(/apparel state for schema/i);
});

test('the native exotic ship holds charged lances through save and publication',()=>{
  const {world,shipId}=orbitalCamp('exotic');
  const lances=world.piles.filter(p=>isPsychicLanceStock450(p.item));expect(lances.length).toBeGreaterThan(0);
  const tusk=world.piles.find(p=>p.item==='elephant-tusk');
  expect(tusk).toMatchObject({kind:'weapon',owner:{type:'orbital-ship',shipId},weapon:{hitPoints:150}});
  for(const lance of lances){
    expect(lance.owner).toEqual({type:'orbital-ship',shipId});expect(lance.apparel?.charges416).toBe(2);
    expect(orbitalItemRefusal338(lance,'buy',world.tick,'exotic',world.schemaVersion)).toBeUndefined();
    expect(orbitalItemRefusal338(lance,'buy',world.tick,'bulk',world.schemaVersion)).toBeDefined();
  }
  const saved=serializeWorld(world);expect(deserializeWorld(saved)).toEqual(world);
  const preceding=EXOTIC_STOCK_CARGO_SCHEMA_450-1,old=asOldSchema(saved,preceding);
  expect(deserializeWorld(old)).toEqual(numberOnlyWorld(JSON.parse(old)));
  const forged=JSON.parse(old);forged.piles.push(tusk);
  expect(()=>deserializeWorld(JSON.stringify(forged))).toThrow(/Invalid orbital state, ownership or task/);
  const published=new SnapshotDecoder().adopt(structuredClone(new SnapshotEncoder().encode(world,0,1)));
  expect(published.status).toBe('applied');if(published.status==='applied')expect(published.world.piles.filter(p=>isPsychicLanceStock450(p.item))).toEqual(lances);
});

test('a lance keeps its charges and a tusk its condition through paid orbital delivery',()=>{
  const {world,shipId,negotiatorId,consoleId}=orbitalCamp('exotic');
  const pawn=world.pawns.find(p=>p.id===negotiatorId)!;
  const lance=world.piles.find(p=>isPsychicLanceStock450(p.item))!,tusk=world.piles.find(p=>p.item==='elephant-tusk')!;
  expect(applyCommand(world,{type:'order-orbital-trade',pawnId:pawn.id,shipId,consoleId})).toEqual({ok:true});
  for(let n=0;n<150&&pawn.orbitalTrade?.phase!=='ready';n++)stepWorld(world);
  expect(pawn.orbitalTrade?.phase).toBe('ready');
  const lines=[{pileId:lance.id,quantity:1},{pileId:tusk.id,quantity:1}];
  const quote=quoteOrbitalTrade(world,pawn.id,shipId,lines);
  if(!quote.ok)throw Error(quote.reason);
  expect(applyCommand(world,{type:'orbital-trade-execute',pawnId:pawn.id,shipId,lines,quote:quote.signature,acceptShortfall:false})).toEqual({ok:true});
  const delivery=world.orbital!.pending[0]!,saved=serializeWorld(world),reloaded=deserializeWorld(saved);
  expect(reloaded).toEqual(world);
  expect(world.piles.find(p=>p.id===lance.id)).toMatchObject({owner:{type:'orbital-cargo',deliveryId:delivery.id},apparel:{charges416:2}});
  const remaining=delivery.openAt-world.tick;
  stepWorld(world,remaining);stepWorld(reloaded,remaining);expect(reloaded).toEqual(world);
  expect(world.orbital!.pending).toEqual([]);
  expect(world.piles.find(p=>p.id===lance.id)).toMatchObject({owner:{type:'ground',...delivery.cell},apparel:{charges416:2,hitPoints:80}});
  expect(world.piles.find(p=>p.item===tusk.item&&p.owner.type==='ground')).toMatchObject({quantity:1,weapon:{hitPoints:150}});
});

for(const fate of ['downed','dead'] as const)test(`a ${fate} carrier drops its exact stock and trade keeps the other carriers`,()=>{
  const {w,group,trader}=caravan(true);
  const carrier=w.wildlife!.animals.find(a=>a.id===group.carrierIds390![0])!;
  const lost=w.piles.filter(p=>holds(p,carrier.id));
  expect(lost.length).toBeGreaterThan(0);
  const stock=w.piles.filter(p=>group.carrierIds390!.some(id=>holds(p,id)));
  const otherStock=stock.filter(p=>!lost.includes(p));
  expect(otherStock.length).toBeGreaterThan(0);
  const conditions=lost.map(({owner,...pile})=>structuredClone(pile));
  carrier.health=createAnimalMedicalRecord256(w,carrier);
  if(fate==='dead'){
    carrier.health.bloodLoss=BLOOD_UNIT;
    carrier.health.death={tick:w.tick,cause:'blood-loss'};
  }
  else carrier.health.bloodLoss=Math.floor(BLOOD_UNIT*.85);
  reconcileAnimalHealth(w,carrier);
  expect(carrier.state).toBe(fate);
  expect(group.carrierIds390).not.toContain(carrier.id);
  const dropped=conditions.map(p=>w.piles.find(candidate=>candidate.id===p.id)!);
  expect(dropped.every(p=>p.owner.type==='ground')).toBe(true);
  expect(dropped.map(({owner,...pile})=>pile)).toEqual(conditions);
  const buyer=w.pawns.find(p=>!p.visitor)!;
  const goods=tradeGoods(w,buyer,trader);
  const heldIds=new Set([...goods.goods.filter(g=>g.side==='buy').map(g=>g.pile.id),...goods.merchantSilver.map(p=>p.id)]);
  expect(heldIds).toEqual(new Set(otherStock.map(p=>p.id)));
  expect(validateWorld(w)).toEqual([]);
});

test('a sealed caravan physically breaks through the rock ring and exports its owned stock',()=>{
  const {w,group,trader}=caravan();
  const actors=[...w.pawns.filter(p=>p.visitor?.group===group.id),...w.wildlife!.animals.filter(a=>a.traderCarrier390)];
  const roster=new Set(group.carrierIds390);
  w.structures=[];w.resources=[];w.jobs=[];w.stockpiles=[];
  w.tiles=w.tiles.map(()=>({terrain:'grass'}));
  for(let i=0;i<actors.length;i++){
    const actor=actors[i]!;
    Object.assign(actor,{x:11+i%5,z:11+Math.floor(i/5),path:[]});
  }
  for(let z=10;z<=17;z++)for(let x=10;x<=17;x++)if(x===10||x===17||z===10||z===17){
    w.tiles[z*w.width+x]={terrain:'rock',stone:'sandstone',miningDamage:399};
  }
  for(const p of w.pawns)if(p.visitor)p.skills.mining={level:20,xp:0,dailyXp:0,passion:0};
  visitorGroupDanger(w,trader,'blocked');
  for(let i=0;i<25&&!group.digExit390;i++)stepWorld(w);
  expect(group.digExit390).toBe(true);
  for(let i=0;i<700&&w.visitors!.groups.includes(group);i++)stepWorld(w);
  expect(w.tiles.filter(tile=>tile.terrain==='rock').length).toBeLessThan(28);
  expect(w.visitors!.groups).not.toContain(group);
  expect(new Set(w.visitors!.profile==='cassandra-visitors-v1'?w.visitors!.carrierDepartures390?.map(d=>d.animalId):[])).toEqual(roster);
});

test('a group surrounded by impassable water has no destroyable exit',()=>{
  const {w,group,trader}=caravan();
  for(let z=0;z<w.height;z++)for(let x=0;x<w.width;x++){
    const atBorder=x===0||z===0||x===w.width-1||z===w.height-1;
    w.tiles[z*w.width+x]={terrain:atBorder?'water':'grass'};
  }
  Object.assign(trader,{x:20,z:20,path:[]});
  expect(visitorBreachPlan390(w,trader)).toBeNull();
  for(let i=0;i<22;i++)stepWorld(w);
  expect(group.digExit390).toBe(true);
  expect(group.phase).toBe('leaving');
  expect(w.pawns).toContain(trader);
});

test('389 migration changes the number alone and rejects prospective carrier ownership',()=>{
  const w=deconstructionCamp(2,48);
  const plain=asOldSchema(serializeWorld(w),389);
  expect(deserializeWorld(plain)).toEqual(numberOnlyWorld(JSON.parse(plain)));
  const {w:withCaravan}=caravan();
  const future=asOldSchema(serializeWorld(withCaravan),389);
  expect(()=>deserializeWorld(future)).toThrow(/version389/);
});
