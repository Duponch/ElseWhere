import {expect,test} from 'vitest';
import {stepWorld} from '../src/sim/index';
import {createAnimalMedicalRecord256} from '../src/sim/animal-clinical-age-v256';
import {visitorBreachPlan390} from '../src/sim/visitor-digging-390';
import {reconcileAnimalHealth} from '../src/sim/wildlife-health';
import {BLOOD_UNIT} from '../src/sim/injury-rules';
import {deserializeWorld,serializeWorld,validateWorld} from '../src/sim/serialization';
import {tradeGoods} from '../src/sim/trade-goods';
import {arriveTraderCaravan332,enableVisitors,visitorGroupDanger} from '../src/sim/visitors';
import {deconstructionCamp} from './scenarios/deconstruction';
import type {MaterialPile} from '../src/sim/types';

function caravan(multiple=false){
  for(let seed=0;seed<32;seed++){
    const w=deconstructionCamp(2,48);
    w.seed+=seed;
    enableVisitors(w);
    if(!arriveTraderCaravan332(w))continue;
    const group=w.visitors!.groups[0]!;
    if(multiple&&(group.carrierIds390?.length??0)<2)continue;
    const trader=w.pawns.find(p=>p.visitor?.role==='trader')!;
    return {w,group,trader};
  }
  throw Error('The prepared camp needs a caravan with the requested carriers.');
}
const holds=(pile:MaterialPile,id:number)=>pile.owner.type==='inventory'&&pile.owner.pawnId===id;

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
  const plain=JSON.parse(serializeWorld(w));
  expect(JSON.parse(serializeWorld(deserializeWorld(JSON.stringify({...plain,schemaVersion:389}))))).toEqual(plain);
  const {w:withCaravan}=caravan();
  const future=JSON.parse(serializeWorld(withCaravan));
  future.schemaVersion=389;
  expect(()=>deserializeWorld(JSON.stringify(future))).toThrow(/version389/);
});
