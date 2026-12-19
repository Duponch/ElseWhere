import {isColonist} from './affiliation.ts';
import {animalCarrier} from './animal-rest-state.ts';
import {formingCaravanAnimalIds566} from './forming-caravan-566.ts';
import {inAggroMentalState613} from './guilt-613.ts';
import {humanMarketValue,livingAnimalMarketValue} from './pawn-market-value.ts';
import {completePrisonerSale615,detachSoldAnimal615,pawnSellPrice615,type PawnTradeGood615} from './pawn-trade-615.ts';
import {prisonBreakActive} from './prison-break-state.ts';
import {prisonBreakLordFor538} from './prison-break-lord-538.ts';
import {carrierOf} from './rescue-state.ts';
import {TRADER_ANIMAL_RACES_407} from './trader-animal-facts-407.ts';
import {isTradeAnimal407} from './trader-animals-407.ts';
import type {OrbitalKind,OrbitalShip} from './orbital-state.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {Pawn,World} from './types.ts';

/** Schema 636: selling the colony's prisoners and animals to a ship in orbit, as
 * Core's `TradeShip` does (read from the decompiled `TradeShip`,
 * `TradeUtility.AllSellableColonyPawns`, `StockGenerator_Slaves`,
 * `StockGenerator_Animals` and `TraderKinds_Orbital_Misc.xml`; facts only).
 *
 * `TradeShip.ColonyThingsWillingToBuy` offers every sellable colony pawn of the
 * map, wherever it stands (no beacon), with `checkAcceptableTemperatureOfAnimals`
 * false: a secure prisoner (downed ones included: only a visiting caravan adds
 * `!Downed` and reachability), and a colony animal that is neither downed nor in a
 * mental state. The ship's `TraderKindDef.WillTrade` then filters: the slave ship
 * (`Orbital_PirateMerchant`) alone has `StockGenerator_Slaves`, so it alone buys
 * people; each kind's `StockGenerator_Animals` handles a race whose trade tags meet
 * its sold or bought tags. `GiveSoldThingToTrader` takes the pawn off the map at
 * once (`Pawn.PreTraded` has dropped its gear, forbidden, where it stood). */
export const ORBITAL_PAWN_SALE_SCHEMA_636=636;
/** tradeTagsSell then tradeTagsBuy of each orbital kind's StockGenerator_Animals. */
export const ORBITAL_ANIMAL_TAGS_636:Readonly<Record<OrbitalKind,readonly string[]>>=Object.freeze({
  bulk:['AnimalFarm','AnimalPet','AnimalExotic'],
  exotic:['AnimalUncommon','AnimalFighter','AnimalFarm','AnimalExotic'],
  pirate:['AnimalFighter','AnimalUncommon','AnimalExotic'],
  combat:[],
});
export const orbitalWillTradeHuman636=(kind:OrbitalKind):boolean=>kind==='pirate';
export function orbitalWillTradeAnimal636(kind:OrbitalKind,species:WildAnimal['species']):boolean {
  if(!isTradeAnimal407(species))return false;
  const tags:readonly string[]=TRADER_ANIMAL_RACES_407[species].tags;
  return ORBITAL_ANIMAL_TAGS_636[kind].some(tag=>tags.includes(tag));
}
const held=(p:Pawn)=>p.cryptosleepHeldAt271!==undefined||p.shipCryptosleepHeldAt277!==undefined;
const raidActive=(w:World,group:number)=>w.raids?.active?.id===group||!!w.raids?.extraActive261?.some(g=>g.id===group);
const ownsFurniture=(w:World,id:number)=>w.packed.some(p=>p.owner.type!=='ground'&&p.owner.pawnId===id);
/** The colony's prisoners and animals a ship in orbit is shown, each with its
 * price and, when this ship or this moment does not allow it, the refusal. */
export function orbitalPawnGoods636(w:World,ship:OrbitalShip,improvement:number):PawnTradeGood615[] {
  if(w.schemaVersion<ORBITAL_PAWN_SALE_SCHEMA_636)return [];
  const goods:PawnTradeGood615[]=[],humans=orbitalWillTradeHuman636(ship.kind);
  for(const p of w.pawns){
    const s=p.prisoner;if(!s||p.state==='dead'||p.health?.death||held(p)||carrierOf(w,p.id))continue;
    // PrisonerIsSecure: not released, not leaving, not escaping, not in an aggressive mental state.
    if(s.releasedAt!==undefined||s.escape||prisonBreakActive(p)||inAggroMentalState613(p)||p.interruptedCargo||p.equipmentDropPending)continue;
    const unitPrice=pawnSellPrice615(humanMarketValue(p),improvement)??0;
    const refusal=!humans?'Ce vaisseau n’achète pas de personnes.'
      :isColonist(p)?'Un colon arrêté ne peut pas encore être vendu.'
      :p.raid&&raidActive(w,p.raid.group)?'Le raid de ce prisonnier n’est pas terminé.'
      :prisonBreakLordFor538(w,p)?'Ce prisonnier appartient encore à une évasion.'
      :ownsFurniture(w,p.id)?'Ce prisonnier porte un meuble.'
      :unitPrice<=0?'Valeur marchande inconnue.':undefined;
    goods.push({kind:'prisoner',pawn:p,unitPrice,...refusal?{refusal}:{}});
  }
  const forming=formingCaravanAnimalIds566(w);
  for(const a of w.wildlife?.animals??[]){
    if(!a.domestic||a.traderCarrier390||a.state==='dead'||a.health?.death||a.state==='downed'||a.shipCryptosleepHeldAt277!==undefined||animalCarrier(w,a.id))continue;
    if(a.manhunter||a.confusion)continue;
    const value=livingAnimalMarketValue(a),unitPrice=value===undefined?0:pawnSellPrice615(value,improvement)??0;
    const refusal=!orbitalWillTradeAnimal636(ship.kind,a.species)?'Ce vaisseau n’achète pas cette espèce.'
      :forming?.has(a.id)?'Cet animal est réservé pour une caravane.'
      :ownsFurniture(w,a.id)?'Cet animal porte un meuble.'
      :unitPrice<=0?'Valeur marchande inconnue.':undefined;
    goods.push({kind:'animal',animal:a,unitPrice,...refusal?{refusal}:{}});
  }
  return goods;
}
/** GiveSoldThingToTrader, after the deal is committed: the prisoner leaves the
 * map with his apparel; the animal leaves the colony and the map. */
export function completeOrbitalPawnSale636(w:World,negotiator:Pawn,good:PawnTradeGood615):void {
  if(good.kind==='prisoner'){completePrisonerSale615(w,negotiator,good.pawn,undefined,undefined,true);return;}
  const a=good.animal;
  detachSoldAnimal615(w,negotiator,a);
  delete a.wander;delete a.meal;delete a.motion;a.state='idle';
  w.wildlife!.animals=w.wildlife!.animals.filter(x=>x!==a);
  if(w.hunting)w.hunting.targets=w.hunting.targets.filter(id=>id!==a.id);
}
