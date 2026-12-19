import { expect,test } from 'vitest';
import { orbitalCamp } from './helpers/orbital-v281.ts';
import { applyOrbitalTrade } from '../src/sim/orbital.ts';
import { orbitalTradeGoods,quoteOrbitalTrade } from '../src/sim/orbital-rules.ts';
import { ORBITAL_ANIMAL_TAGS_636,orbitalWillTradeAnimal636,orbitalWillTradeHuman636 } from '../src/sim/orbital-pawn-sale-636.ts';
import { stepWorld } from '../src/sim/engine.ts';
import { adoptAsColonyAnimal } from '../src/sim/animal-handling.ts';
import { interruptWork } from '../src/sim/interrupted-cargo.ts';
import { humanMarketValue,livingAnimalMarketValue } from '../src/sim/pawn-market-value.ts';
import { pawnSellPrice615 } from '../src/sim/pawn-trade-615.ts';
import { createPrisonerState } from '../src/sim/prisoner-state.ts';
import { tradeImprovement } from '../src/sim/trade-negotiator.ts';
import { tradePriceInspirationOffset360 } from '../src/sim/inspirations-360.ts';
import { prepareLiveStock407 } from '../src/sim/trader-animals-407.ts';
import { admitCarriers390 } from '../src/sim/visitor-carriers-390.ts';
import { deserializeWorld,serializeWorld,validateWorld } from '../src/sim/serialization.ts';
import type { TradeLine } from '../src/sim/trade-state.ts';
import type { OrbitalKind } from '../src/sim/orbital-state.ts';
import type { World } from '../src/sim/types.ts';
import type { WildAnimal } from '../src/sim/wildlife-state.ts';

/** The orbital camp with the negotiator ready at the console; the second
 * colonist then becomes a prisoner and a colony goose stands by the beacon. */
function camp(kind:OrbitalKind){
  const f=orbitalCamp(kind),w=f.world,p=w.pawns.find(q=>q.id===f.negotiatorId)!,ship=w.orbital!.ships.find(s=>s.id===f.shipId)!;
  const order=applyOrbitalTrade(w,{type:'order-orbital-trade',pawnId:p.id,shipId:ship.id,consoleId:f.consoleId});
  expect(order.ok,order.ok?undefined:order.reason).toBe(true);
  for(let tick=0;tick<600&&p.orbitalTrade?.phase!=='ready';tick++)stepWorld(w);
  expect(p.orbitalTrade?.phase).toBe('ready');
  const prisoner=w.pawns.find(q=>q!==p)!;
  interruptWork(w,prisoner);delete prisoner.hostilityResponse;delete prisoner.interruptedCargo;
  prisoner.orders.active=null;prisoner.orders.queue=[];
  Object.assign(prisoner,{faction:'outlaws',name:'Captif vendu',need:null,state:'idle',path:[],jobId:null});prisoner.prisoner=createPrisonerState(w,prisoner);
  const [goose]=prepareLiveStock407(w,[{species:'goose',sex:'female'}],1,w.nextId++,[{x:8,z:18}],[{x:8,z:18}]);
  admitCarriers390(w,[goose!]);delete goose!.traderCarrier390;adoptAsColonyAnimal(w,goose!);
  const errors=validateWorld(w);if(errors.length)throw Error(errors.join('\n'));
  return {w,p,ship,prisoner,goose:goose as WildAnimal};
}
function sell(w:World,pawnId:number,shipId:number,lines:TradeLine[]){
  const q=quoteOrbitalTrade(w,pawnId,shipId,lines);if(!q.ok)throw Error(q.reason);
  const result=applyOrbitalTrade(w,{type:'orbital-trade-execute',pawnId,shipId,lines,quote:q.signature,acceptShortfall:true});
  if(!result.ok)throw Error(result.reason);
  return q;
}

test('Core orbital WillTrade: only the slave ship buys people; each ship buys the animal tags of its generator',()=>{
  expect(['bulk','exotic','pirate','combat'].map(k=>orbitalWillTradeHuman636(k as OrbitalKind))).toEqual([false,false,true,false]);
  expect(ORBITAL_ANIMAL_TAGS_636.combat).toEqual([]);
  // Goose AnimalFarm, husky AnimalPet, warg AnimalFighter, alphabeaver AnimalUncommon.
  expect(orbitalWillTradeAnimal636('bulk','goose')).toBe(true);expect(orbitalWillTradeAnimal636('exotic','goose')).toBe(true);
  expect(orbitalWillTradeAnimal636('pirate','goose')).toBe(false);expect(orbitalWillTradeAnimal636('combat','goose')).toBe(false);
  expect(orbitalWillTradeAnimal636('pirate','warg')).toBe(true);expect(orbitalWillTradeAnimal636('bulk','warg')).toBe(false);
  expect(orbitalWillTradeAnimal636('exotic','alphabeaver')).toBe(true);expect(orbitalWillTradeAnimal636('bulk','husky')).toBe(true);
});

test('the slave ship buys a secure prisoner at Core\'s price; he leaves at once with his apparel, the silver falls in a pod',()=>{
  const {w,p,ship,prisoner,goose}=camp('pirate');
  const improvement=tradeImprovement(p,tradePriceInspirationOffset360(p)),price=pawnSellPrice615(humanMarketValue(prisoner),improvement)!;
  const stock=orbitalTradeGoods(w,p,ship);
  expect(stock.pawnGoods.find(g=>g.kind==='prisoner'&&g.pawn===prisoner)).toMatchObject({unitPrice:price});
  expect(stock.pawnGoods.find(g=>g.kind==='animal'&&g.animal===goose)?.refusal).toBe('Ce vaisseau n’achète pas cette espèce.');
  // Below 636 nothing is shown and such a line is refused.
  const old=deserializeWorld(serializeWorld(w));(old as {schemaVersion:number}).schemaVersion=635;
  expect(orbitalTradeGoods(old,old.pawns.find(q=>q.id===p.id)!,old.orbital!.ships[0]!).pawnGoods).toEqual([]);
  expect(quoteOrbitalTrade(old,p.id,ship.id,[{prisonerId:prisoner.id,quantity:-1}])).toMatchObject({ok:false,reason:'Panier orbital invalide.'});
  const apparel=w.piles.filter(i=>i.owner.type==='apparel'&&i.owner.pawnId===prisoner.id).map(i=>i.id);
  const q=sell(w,p.id,ship.id,[{prisonerId:prisoner.id,quantity:-1}]);
  expect(q.paid).toBeLessThan(0);expect(q.paid).toBeGreaterThanOrEqual(-Math.ceil(price));
  expect(w.pawns.includes(prisoner)).toBe(false);
  const departure=w.prisonDepartures!.at(-1)!;
  expect(departure).toMatchObject({pawnId:prisoner.id,reason:'sold'});expect(departure.items.map(i=>i.id).sort()).toEqual(apparel.sort());
  expect(w.trade!.recent.at(-1)!.lines).toEqual([{prisonerId:prisoner.id,name:'Captif vendu',quantity:-1,unitPrice:price}]);
  expect(w.trade!.recent.at(-1)!.silver).toBeLessThan(0);
  expect(w.orbital!.pending.length).toBe(1);
  expect(w.events.some(e=>e.message.includes('a vendu Captif vendu'))).toBe(true);
  expect(validateWorld(w)).toEqual([]);
  // Save, reload and replay through the pod's fall: identical.
  const written=serializeWorld(w),replay=deserializeWorld(written);expect(serializeWorld(replay)).toBe(written);
  for(let tick=0;tick<900;tick++){stepWorld(w);stepWorld(replay);}
  expect(serializeWorld(replay)).toBe(serializeWorld(w));expect(validateWorld(w)).toEqual([]);
},300_000);

test('the bulk ship buys a colony goose (it leaves the map) and refuses people; the combat supplier refuses both',()=>{
  const {w,p,ship,prisoner,goose}=camp('bulk');
  const stock=orbitalTradeGoods(w,p,ship);
  expect(stock.pawnGoods.find(g=>g.kind==='prisoner'&&g.pawn===prisoner)?.refusal).toBe('Ce vaisseau n’achète pas de personnes.');
  const improvement=tradeImprovement(p,tradePriceInspirationOffset360(p)),price=pawnSellPrice615(livingAnimalMarketValue(goose)!,improvement)!;
  expect(stock.pawnGoods.find(g=>g.kind==='animal'&&g.animal===goose)).toMatchObject({unitPrice:price});
  expect(()=>sell(w,p.id,ship.id,[{prisonerId:prisoner.id,quantity:-1}])).toThrow('Ce vaisseau n’achète pas de personnes.');
  sell(w,p.id,ship.id,[{animalId:goose.id,quantity:-1}]);
  expect(w.wildlife!.animals.includes(goose)).toBe(false);expect(goose.domestic).toBeUndefined();
  expect(w.trade!.recent.at(-1)!.lines).toEqual([{animalId:goose.id,species:'goose',quantity:-1,unitPrice:price}]);
  expect(validateWorld(w)).toEqual([]);
  const written=serializeWorld(w);expect(serializeWorld(deserializeWorld(written))).toBe(written);
  const combat=camp('combat');
  const goods=orbitalTradeGoods(combat.w,combat.p,combat.ship).pawnGoods;
  expect(goods.find(g=>g.kind==='prisoner')?.refusal).toBe('Ce vaisseau n’achète pas de personnes.');
  expect(goods.find(g=>g.kind==='animal')?.refusal).toBe('Ce vaisseau n’achète pas cette espèce.');
},300_000);
