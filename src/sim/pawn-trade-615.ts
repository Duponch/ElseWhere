/** Schema 615: selling the colony's prisoners and animals to a merchant on
 * the map, as Core 1.6 does (TradeUtility.AllSellableColonyPawns,
 * Pawn_TraderTracker.ColonyThingsWillingToBuy, TraderKindDef.WillTrade,
 * TradeUtility.PlayerSellableNow, Pawn.PreTraded and
 * Pawn_RelationsTracker.Notify_PawnSold).
 *
 * - A prisoner of the colony who is secure (Pawn_GuestTracker.
 *   PrisonerIsSecure: not released, not leaving, not breaking out, not in an
 *   aggressive mental state), standing (the caravan skips the downed) and
 *   reachable from the trader can be sold to a trader whose kind has a
 *   StockGenerator_Slaves (the slavers). A free colonist is never offered.
 * - A colony animal, not downed, not in a mental state, not forming a
 *   caravan, whose race may live outside now (MapTemperature.
 *   SeasonAndOutdoorTemperatureAcceptableFor), reachable from the trader,
 *   can be sold to a trader whose StockGenerator_Animals handles its trade
 *   tags (tradeTagsSell or tradeTagsBuy).
 * - Price: Pawn.MarketValue × 0.6 × (1 + negotiator improvement), capped at
 *   the purchase price, as TradeUtility.GetPricePlayerSell with the human
 *   pawn factor 1 (without Ideology) and SellPriceFactor 1.
 *
 * Adaptation, declared in the lot note: the sold prisoner leaves the map at
 * once with the apparel he wears (Core makes him walk away with the caravan
 * as one of its slaves); the sold animal joins the caravan's animals for
 * sale and can be bought back, as in Core. */
import {isColonist} from './affiliation.ts';
import {joinSoldPrisonerToGroup631,soldPrisonerJoinsGroup631} from './sold-prisoner-group-631.ts';
import {noteSoldPrisonerTale634} from './thoughts-634.ts';
import {forgetLocalActorBed256} from './actor-bed-local-256.ts';
import {prisonBreakLordFor538} from './prison-break-lord-538.ts';
import {interruptAnimalHaul282} from './animal-hauling-282.ts';
import {animalCarrier,pawnServesAnimal} from './animal-rest-state.ts';
import {notifyBillWorkerUnavailable283} from './bill-worker-owners-283.ts';
import {interruptWork} from './interrupted-cargo.ts';
import {setMaterialForbidden256} from './material-permission-256.ts';
import {cancelMelee} from './melee-state.ts';
import {orderedTargetClaimant378} from './order-types.ts';
import {filterPileEntries} from './pile-identity-directory.ts';
import {removePrisonBreakMember538} from './prison-break-lord-538.ts';
import {cancelShooting} from './shooting-state.ts';
import {resetTactics} from './tactics-state.ts';
import {animalComfyRange256,isAnimalSpecies256} from './animal-core-v256.ts';
import {campaignLivingObservers} from './campaign-people.ts';
import {formingCaravanAnimalIds566} from './forming-caravan-566.ts';
import {gainGrudge} from './grudges.ts';
import {inAggroMentalState613} from './guilt-613.ts';
import {gainMoodPoolMemory350} from './mood-pool-memories-350.ts';
import {blockedCells,reachableCells,routeToJob} from './pathfinding.ts';
import {humanMarketValue,livingAnimalMarketValue} from './pawn-market-value.ts';
import {prisonBreakActive} from './prison-break-state.ts';
import {relationshipIndex} from './relationship-runtime.ts';
import {carrierOf} from './rescue-state.ts';
import {seasonalOutdoorTemperature} from './site-climate.ts';
import {outdoorTemperature} from './temperature.ts';
import {roundTradeSilver} from './trade-prices.ts';
import {CARAVAN_ANIMAL_STOCK_407,TRADER_ANIMAL_RACES_407} from './trader-animal-facts-407.ts';
import {isTradeAnimal407} from './trader-animals-407.ts';
import {spouseDeathThoughts620} from './romance-thoughts-620.ts';
import {CARAVAN_TRADER_KINDS_332,type CaravanTraderKind332} from './trader-caravans-332.ts';
import type {Cell,Pawn,World} from './types.ts';
import type {VisitorGroup} from './visitor-state.ts';
import type {WildAnimal} from './wildlife-state.ts';

export const SCHEMA_PAWN_TRADE_615=615;
/** Schema 624: a sold prisoner walks to the exit and leaves from there (prison state `sold624`). */
export const SCHEMA_PRISONER_SOLD_624=624;
export const isPawnTrade615=(version:unknown):boolean=>Number(version)>=SCHEMA_PAWN_TRADE_615;

/** tradeTagsBuy of each caravan kind's StockGenerator_Animals
 * (Data/Core/Defs/TraderKindDefs); the sold tags are CARAVAN_ANIMAL_STOCK_407. */
const CARAVAN_ANIMAL_BUY_TAGS_615:Readonly<Record<keyof typeof CARAVAN_ANIMAL_STOCK_407,readonly string[]>>=Object.freeze({
 'outlander-bulk':['AnimalExotic'],'outlander-slaver':['AnimalUncommon','AnimalExotic'],'outlander-exotic':['AnimalExotic'],
 'tribe-bulk':['AnimalExotic'],'tribe-war':['AnimalExotic'],'tribe-shaman':['AnimalExotic'],
});
/** TraderKindDef.WillTrade for a living animal race: StockGenerator_Animals.
 * HandlesThingDef, its tags among the sold or the bought ones. */
export function caravanWillTradeAnimal615(kind:CaravanTraderKind332|undefined,species:WildAnimal['species']):boolean {
 if(!kind||!(kind in CARAVAN_ANIMAL_STOCK_407)||!isTradeAnimal407(species))return false;
 const k=kind as keyof typeof CARAVAN_ANIMAL_STOCK_407,tags:readonly string[]=TRADER_ANIMAL_RACES_407[species].tags;
 return [...CARAVAN_ANIMAL_STOCK_407[k].sold,...CARAVAN_ANIMAL_BUY_TAGS_615[k]].some(tag=>tags.includes(tag));
}
/** StockGenerator_Slaves.HandlesThingDef: a humanlike race, for the slavers. */
export const caravanWillTradeHuman615=(kind:CaravanTraderKind332|undefined):boolean=>!!kind&&Object.hasOwn(CARAVAN_TRADER_KINDS_332,kind)&&CARAVAN_TRADER_KINDS_332[kind].slaver;

/** TradeUtility.GetPricePlayerSell for a pawn, capped at GetPricePlayerBuy
 * (Tradeable.InitPriceDataIfNeeded); both rounded past 99.5 like Core. */
export function pawnSellPrice615(value:number,improvement:number):number|undefined {
 if(!Number.isFinite(value)||value<=0||!Number.isFinite(improvement)||improvement<0||improvement>.395)return undefined;
 const unit=(n:number)=>n>99.5?roundTradeSilver(n):n;
 return Math.min(unit(Math.max(.5,value*1.4*(1-improvement))),unit(Math.max(.01,value*.6*(1+improvement))));
}

export type PawnTradeGood615=
 |{kind:'prisoner';pawn:Pawn;unitPrice:number;refusal?:string}
 |{kind:'animal';animal:WildAnimal;unitPrice:number;refusal?:string};

const held=(p:Pawn)=>p.cryptosleepHeldAt271!==undefined||p.shipCryptosleepHeldAt277!==undefined;
const raidActive=(w:World,group:number)=>w.raids?.active?.id===group||!!w.raids?.extraActive261?.some(g=>g.id===group);
const ownsFurniture=(w:World,id:number)=>w.packed.some(p=>p.owner.type!=='ground'&&p.owner.pawnId===id);

/** Every colony prisoner and colony animal the trader could see, with Core's
 * refusal when this trader or this moment does not allow the sale. */
export function colonyPawnGoods615(w:World,trader:Pawn,group:VisitorGroup|undefined,improvement:number):PawnTradeGood615[] {
 if(!isPawnTrade615(w.schemaVersion))return [];
 const kind=group?.caravan332?.traderKind,goods:PawnTradeGood615[]=[];
 let reach:ReturnType<typeof reachableCells>|undefined;
 const reachable=(cell:{x:number;z:number})=>{
  if(Math.abs(cell.x-trader.x)<=1&&Math.abs(cell.z-trader.z)<=1)return true;
  reach??=reachableCells(w,trader,blockedCells(w),new Set());
  return routeToJob(w,cell,reach,true)!==null;
 };
 const humans=caravanWillTradeHuman615(kind);
 for(const p of w.pawns){
  const s=p.prisoner;if(!s||p.state==='dead'||p.health?.death||held(p)||carrierOf(w,p.id))continue;
  // AllSellableColonyPawns then the caravan's !Downed && ReachableForTrade.
  if(s.releasedAt!==undefined||s.escape||prisonBreakActive(p)||inAggroMentalState613(p)||p.state==='downed'||p.interruptedCargo||p.equipmentDropPending||!reachable(p))continue;
  const unitPrice=pawnSellPrice615(humanMarketValue(p),improvement)??0;
  const refusal=!humans?'Ce marchand n’achète pas de personnes.'
   :isColonist(p)?'Un colon arrêté ne peut pas encore être vendu.'
   :p.raid&&raidActive(w,p.raid.group)?'Le raid de ce prisonnier n’est pas terminé.'
   :prisonBreakLordFor538(w,p)?'Ce prisonnier appartient encore à une évasion.'
   :ownsFurniture(w,p.id)?'Ce prisonnier porte un meuble.'
   :unitPrice<=0?'Valeur marchande inconnue.':undefined;
  goods.push({kind:'prisoner',pawn:p,unitPrice,...refusal?{refusal}:{}});
 }
 const forming=formingCaravanAnimalIds566(w);
 let season:number|undefined,outdoors:number|undefined;
 for(const a of w.wildlife?.animals??[]){
  if(!a.domestic||a.traderCarrier390||a.state==='dead'||a.health?.death||a.state==='downed'||a.shipCryptosleepHeldAt277!==undefined||animalCarrier(w,a.id))continue;
  if(a.manhunter||a.confusion||!reachable(a))continue;
  if(isAnimalSpecies256(a.species)){
   const {minimum,maximum}=animalComfyRange256(a.species);
   season??=seasonalOutdoorTemperature(w);outdoors??=outdoorTemperature(w);
   if(!(season>minimum&&season<maximum&&outdoors>minimum&&outdoors<maximum))continue;
  }
  const value=livingAnimalMarketValue(a),unitPrice=value===undefined?0:pawnSellPrice615(value,improvement)??0;
  const refusal=!caravanWillTradeAnimal615(kind,a.species)?'Ce marchand n’achète pas cette espèce.'
   :forming?.has(a.id)?'Cet animal est réservé pour une caravane.'
   :ownsFurniture(w,a.id)?'Cet animal porte un meuble.'
   :unitPrice<=0?'Valeur marchande inconnue.':undefined;
  goods.push({kind:'animal',animal:a,unitPrice,...refusal?{refusal}:{}});
 }
 return goods;
}

/** Pawn_RelationsTracker.PotentiallyRelatedPawns: the sold pawn's connected
 * component in the direct relation graph, itself excluded. */
function relatedIds(w:World,id:number):Set<number> {
 const next=new Map<number,number[]>();
 for(const l of w.relationships?.links??[]){(next.get(l.aId)??next.set(l.aId,[]).get(l.aId)!).push(l.bId);(next.get(l.bId)??next.set(l.bId,[]).get(l.bId)!).push(l.aId);}
 const seen=new Set([id]),stack=[id];
 while(stack.length){const at=stack.pop()!;for(const other of next.get(at)??[])if(!seen.has(other)){seen.add(other);stack.push(other);}}
 seen.delete(id);return seen;
}
/** PawnRelationDefs whose soldThoughts is SoldMyLovedOne. */
const LOVED_ONE=new Set(['parent','child','sibling','half-sibling','grandparent','grandchild','nephew-or-niece','uncle-or-aunt','cousin','spouse','fiance','lover']);

/** Pawn.PreTraded (PlayerSells) for a sold prisoner: the SoldSlave history
 * event of Tradeable_Pawn.ResolveTrade when the trader is not his own
 * faction (GuestUtility.IsSellingToSlavery) gives KnowPrisonerSold to every
 * other person of the negotiator's faction on the map (IdeoUtility.
 * Notify_HistoryEvent, Slavery_Classic); then Notify_PawnSold gives
 * SoldMyLovedOne about the negotiator to each living relative whose most
 * important relation is a loved one. */
export function notifyPrisonerSold615(w:World,negotiator:Pawn,sold:Pawn,traderFactionId:number|undefined,witnesses:readonly Pawn[]=w.pawns):void {
 if(!isPawnTrade615(w.schemaVersion))return;
 // Schema 634 (Pawn.PreTraded): the seller's SoldPrisoner tale.
 noteSoldPrisonerTale634(w,negotiator,sold);
 // Schema 625 (Pawn_RelationsTracker.Notify_PawnSold): the living spouses of the sold person lose their wedding and honeymoon memories.
 spouseDeathThoughts620(w,sold);
 const home=sold.worldAffiliation259?.factionId;
 if(home===undefined||home===null||home!==traderFactionId){
  for(const p of witnesses){
   if(p===negotiator||p===sold||!isColonist(p)||p.prisoner||p.visitor||p.state==='dead'||p.health?.death||held(p)||p.traits?.includes('psychopath'))continue;
   gainMoodPoolMemory350(p,'prisoner-sold',w.tick);
  }
 }
 if(!w.relationships?.links.length)return;
 const related=relatedIds(w,sold.id);if(!related.size)return;
 const index=relationshipIndex(w);
 for(const o of campaignLivingObservers(w)){
  const p=o.pawn;
  if(!related.has(p.id)||p===sold||p.state==='dead'||p.health?.death||held(p))continue;
  const relation=index.kinds(p.id,sold.id)[0];
  if(!relation||!LOVED_ONE.has(relation))continue;
  gainMoodPoolMemory350(p,'sold-my-loved-one',w.tick,negotiator.id);
  if(p!==negotiator)gainGrudge(o.world,p,negotiator.id,'sold-my-loved-one');
 }
}
/** Notify_PawnSold for a sold animal: its bonded person loses the Bond
 * relation and gains SoldMyBondedAnimal (opinion of the negotiator) and
 * SoldMyBondedAnimalMood. */
export function notifyAnimalSold615(w:World,negotiator:Pawn,a:WildAnimal):void {
 const bond=a.startingPet?.bondedPawnId;
 if(!isPawnTrade615(w.schemaVersion)||bond===undefined)return;
 for(const o of campaignLivingObservers(w)){
  const p=o.pawn;
  if(p.id!==bond||p.state==='dead'||p.health?.death||held(p))continue;
  gainMoodPoolMemory350(p,'sold-my-bonded-animal',w.tick);
  if(p!==negotiator)gainGrudge(o.world,p,negotiator.id,'sold-my-bonded-animal');
 }
}

/** Pawn.DropAndForbidEverything on the trade draft: the sold pawn's
 * equipment, inventory and carried things go to the ground near it,
 * forbidden; the apparel stays worn. False when the ground has no room, so
 * that the whole trade is refused. */
export function dropSoldPawnGoods615(draft:World,id:number,origin:Cell,place:(pileId:number,quantity:number,origin:Cell)=>boolean):boolean {
 for(const pile of draft.piles.filter(i=>(i.owner.type==='equipment'||i.owner.type==='inventory'||i.owner.type==='pawn')&&i.owner.pawnId===id)){
  if(pile.weapon)pile.weapon={...pile.weapon};if(pile.apparel)pile.apparel={...pile.apparel};
  setMaterialForbidden256(pile,true);
  if(!place(pile.id,pile.quantity,origin))return false;
 }
 return true;
}
/** Interrupts every job and player order aimed at the sold pawn. */
function releaseClaims(w:World,kind:'pawn'|'animal',id:number,serves:(q:Pawn)=>boolean):void {
 for(const q of w.pawns)if(serves(q))interruptWork(w,q);
 for(let i=0,claimant=orderedTargetClaimant378(w,kind,id);claimant&&i<w.pawns.length;i++,claimant=orderedTargetClaimant378(w,kind,id))interruptWork(w,claimant);
}
/** Pawn.PreTraded then the trader's GiveSoldThingToTrader for a sold
 * prisoner, after the trade has been committed. */
export function completePrisonerSale615(w:World,negotiator:Pawn,p:Pawn,traderFactionId:number|undefined,group?:VisitorGroup,orbital636=false):void {
 releaseClaims(w,'pawn',p.id,q=>q!==p&&(q.tend?.patientId===p.id||q.feed?.patientId===p.id||q.ward?.patientId===p.id||q.surgery?.patientId===p.id||q.rescue?.patientId===p.id));
 for(const actor of w.pawns)if(actor!==p){
  if(actor.melee?.order&&!actor.melee.order.structure&&actor.melee.order.targetId===p.id){cancelMelee(actor);actor.path=[];}
  if(actor.shooting?.order?.targetId===p.id)cancelShooting(actor);
  if(actor.tactics?.targetId===p.id){resetTactics(actor);actor.path=[];}
 }
 removePrisonBreakMember538(w,p);
 // Schema 631 (AddPawnToStock): he becomes a member of the trader's group, leaves with it.
 if(!orbital636&&soldPrisonerJoinsGroup631(w,p,group)){
  joinSoldPrisonerToGroup631(w,p,group,traderFactionId);
  notifyPrisonerSold615(w,negotiator,p,traderFactionId);
  return;
 }
 // Schema 624 (AddPawnToStock): the sold person joins the trader's Lord and stays on the
 // map; he walks to the exit like a released prisoner and leaves it from there, his
 // apparel on him. A prisoner imported from RWS keeps the departure at once.
 if(!orbital636&&w.schemaVersion>=SCHEMA_PRISONER_SOLD_624&&!p.prisoner!.rwsCapture547){
  const s=p.prisoner!;
  s.mode='release';s.releasedAt=w.tick;s.sold624=true;delete s.escape;delete s.breakout;
  forgetLocalActorBed256(w,p);
  p.path=[];p.planCooldown=0;if(p.state==='sleeping'||p.state==='moving'&&!p.need)p.state='idle';
  notifyPrisonerSold615(w,negotiator,p,traderFactionId);
  return;
 }
 // Schema 636 (TradeShip.GiveSoldThingToTrader): sold to a ship in orbit, he is taken up at once, apparel on.
 if(orbital636)forgetLocalActorBed256(w,p);
 const items=w.piles.filter(i=>(i.owner.type==='apparel'||i.owner.type==='equipment')&&i.owner.pawnId===p.id);
 (w.prisonDepartures??=[]).push({pawnId:p.id,name:p.name,capturedAt:p.prisoner!.capturedAt,tick:w.tick,cell:{x:p.x,z:p.z},items,reason:'sold',...p.prisoner!.rwsCapture547?{rwsCapture547:true}:{}});
 notifyBillWorkerUnavailable283(w,p.id);
 w.pawns=w.pawns.filter(q=>q!==p);w.piles=filterPileEntries(w.piles,i=>!items.includes(i));
 notifyPrisonerSold615(w,negotiator,p,traderFactionId);
}
/** Pawn.PreTraded then Pawn_TraderTracker.GiveSoldThingToTrader for a sold
 * colony animal: it leaves the colony (SetFaction to the trader's), loses
 * its master and bond, and waits with the caravan's animals for sale. */
export function completeAnimalSale615(w:World,negotiator:Pawn,a:WildAnimal,group:VisitorGroup,trader:Pawn):void {
 detachSoldAnimal615(w,negotiator,a);
 let parking:Cell={x:trader.x,z:trader.z};
 for(const id of group.carrierIds390??[]){const other=w.wildlife?.animals.find(x=>x.id===id);if(other?.traderCarrier390?.forSale407){parking={...other.traderCarrier390.parking};break;}}
 a.traderCarrier390={group:group.id,parking,forSale407:true};
 (group.carrierIds390??=[]).push(a.id);
}
/** Pawn.PreTraded (PlayerSells) for an animal: claims released, the bond's
 * thoughts, then it leaves the colony (no master, bond, zone, bed or order). */
export function detachSoldAnimal615(w:World,negotiator:Pawn,a:WildAnimal):void {
 releaseClaims(w,'animal',a.id,q=>pawnServesAnimal(q,a.id)||q.hunting?.animalId===a.id);
 notifyAnimalSold615(w,negotiator,a);
 if(a.haul)interruptAnimalHaul282(w,a);
 forgetLocalActorBed256(w,a);
 delete a.animalThermalRefuge288;delete a.animalMapAreas287;delete a.animalAreaReturn287;delete a.domestic;delete a.taming;delete a.animalRest;
 delete a.surgery466;delete a.defendMaster415;
 if(a.training){delete a.training.masterId;delete a.training.followDrafted407;delete a.training.followFieldwork407;}
 if(a.startingPet)a.startingPet={revision:1,name:a.startingPet.name,...a.startingPet.numerical?{numerical:true}:{}};
 const nuzzle=a.wander?.nuzzle350;if(nuzzle?.targetId!==undefined)a.wander!.nuzzle350={tryCore:nuzzle.tryCore};
 if(a.wander)delete a.wander.job;
 if(a.state==='moving'&&(a.motion?.end??0)<=w.tick)a.state='idle';
 a.path=[];a.nextDecision=w.tick;
}
