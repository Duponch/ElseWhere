import {expect,it} from 'vitest';
import {applyCommand,createWorld,deserializeWorld,serializeWorld,stepWorld,validateWorld} from '../src/sim/index.ts';
import {drawLiveStock407,prepareLiveStock407} from '../src/sim/trader-animals-407.ts';
import {admitCarriers390} from '../src/sim/visitor-carriers-390.ts';
import {addMaterial} from '../src/sim/materials.ts';
import {quoteTrade,tradeGoods} from '../src/sim/trade-goods.ts';
import {tradingAtContact} from '../src/sim/trade-contact.ts';
import {visitorTradeFixture} from './scenarios/visitors.ts';
import {advanceBreakdowns,canBreakdownNow} from '../src/sim/breakdowns.ts';
import {newPowerState} from '../src/sim/power-rules.ts';
import type {Structure} from '../src/sim/types.ts';
import type {TradeLine} from '../src/sim/trade-state.ts';

it('generates a Core bulk stock, including real geese among the animal farm kinds',()=>{
  const world=createWorld(4933,16,16);
  const stocks=Array.from({length:320},(_,seed)=>drawLiveStock407(world,'outlander-bulk',seed*4099));
  const pair=stocks.find(s=>s[0]?.species==='goose');
  expect(pair?.slice(0,2)).toEqual([{species:'goose',sex:'female'},{species:'goose',sex:'male'}]);
  expect(stocks.every(stock=>stock.length===3||stock.length===4)).toBe(true);
  expect(drawLiveStock407(world,'outlander-combat',12)).toEqual([]);
});

it('pays the negotiated sum before transferring the same live animal out of caravan stock',()=>{
  const {world:w,traderId,pawnId}=visitorTradeFixture();
  const p=w.pawns.find(p=>p.id===pawnId)!,t=w.pawns.find(p=>p.id===traderId)!;
  const g=w.visitors!.groups.find(g=>g.id===t.visitor!.group)!;
  g.caravan332={traderKind:'outlander-bulk',factionId:null};g.durationCore=30000;
  const [goose]=prepareLiveStock407(w,[{species:'goose',sex:'female'}],g.id,w.nextId++,[{x:12,z:12}],[{x:12,z:12}]);
  admitCarriers390(w,[goose!]);g.carrierIds390=[goose!.id];
  expect(applyCommand(w,{type:'area',action:'home',from:{x:0,z:0},to:{x:w.width-1,z:w.height-1}}).ok).toBe(true);
  addMaterial(w,'silver',500,{type:'ground',x:2,z:3},'silver');
  expect(applyCommand(w,{type:'order-trade',pawnId,traderId}).ok).toBe(true);
  for(let i=0;i<1200&&!tradingAtContact(w,p,t);i++)stepWorld(w);
  expect(tradingAtContact(w,p,t)).toBe(true);
  expect(tradeGoods(w,p,t).animalGoods.map(x=>x.animal.id)).toEqual([goose!.id]);
  expect(validateWorld(w)).toEqual([]);
  const lines:TradeLine[]=[{animalId:goose!.id,quantity:1}],q=quoteTrade(w,pawnId,traderId,lines);
  if(!q.ok)throw Error(q.reason);
  expect(q.paid).toBeGreaterThan(0);
  const buy={type:'trade-execute' as const,pawnId,traderId,lines,acceptShortfall:false};
  expect(applyCommand(w,{...buy,quote:'stale'}).ok).toBe(false);
  expect(goose!.domestic).toBeUndefined();
  expect(applyCommand(w,{...buy,quote:q.signature}).ok).toBe(true);
  expect(goose!.domestic?.tameness).toBe(5);
  expect(goose!.traderCarrier390).toBeUndefined();
  expect(g.carrierIds390).toBeUndefined();
  expect(w.trade?.recent.at(-1)).toMatchObject({silver:q.paid,lines:[{animalId:goose!.id,species:'goose',quantity:1}]});
  const written=serializeWorld(w);
  expect(serializeWorld(deserializeWorld(written))).toBe(written);
});

it('runs the Core powered breakdown opportunity for Foam and Autocannon from 407',()=>{
  const w=createWorld(4712,16,16);
  const turret=(kind:Structure['kind'],x:number):Structure=>({id:w.nextId++,kind,x,z:6,orientation:0,footprint:'standard',
    power:{...newPowerState(kind),on:true}});
  const foam=turret('foam-turret',5),cannon=turret('autocannon-turret',8);
  w.structures=[foam,cannon];
  expect(canBreakdownNow(foam,406)).toBe(false);
  expect(canBreakdownNow(foam,407)).toBe(true);
  cannon.power!.on=false;
  expect(canBreakdownNow(cannon,407)).toBe(false);
  w.tick=105;w.breakdown={rng:1,nextCheckCore:1041};
  advanceBreakdowns(w);
  expect(foam.breakdown).toEqual({brokenAt:105});
  expect(foam.power?.on).toBe(false);
  expect(cannon.breakdown).toBeUndefined();
  cannon.power!.on=true;
  w.tick=209;w.breakdown={rng:1,nextCheckCore:2082};
  advanceBreakdowns(w);
  expect(cannon.breakdown).toEqual({brokenAt:209});
});
