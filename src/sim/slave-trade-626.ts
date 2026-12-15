/** Schema 626: buying people from a slaver caravan, as Core 1.6 does without
 * any expansion.
 *
 * Proof that a player without Ideology can buy slaves (decompiled Core 1.6
 * and its XML, facts only):
 * - `StockGenerator_Slaves` has no `MayRequire` in `Caravan_Neolithic_Slaver`
 *   and `Caravan_Outlander_PirateMerchant`; it draws `countRange` (2 to 4)
 *   humanlike pawns of the PawnKind Slave, each born for a random visible
 *   non-player non-temporary humanlike faction.
 * - It yields nothing when the trader's faction has an ideo that does not
 *   approve of slavery (`IdeoUtility.IdeoApprovesOfSlavery`). Without
 *   Ideology every humanlike faction is given a classic ideo by
 *   `IdeoGenerator.GenerateClassicIdeo`, which holds every classic precept,
 *   and `Slavery_Classic` (Precepts_Slavery.xml, no `MayRequire`) approves.
 * - `IncidentWorker_TraderCaravanArrival.TraderKindCommonality` applies its
 *   slaver filter only with Ideology active: the slaver kinds are drawn by
 *   their commonality (caravan-kinds already implemented at schema 332).
 * - `Pawn_GuestTracker.RandomizeJoinStatus` makes the bought person a
 *   colonist (JoinAsSlave needs Ideology), so `Pawn.PreTraded(PlayerBuys)`
 *   gives `FreedFromSlavery` and `SetFaction(Faction.OfPlayer)`.
 *
 * What this lot does: the slaves of a slaver caravan are members of its group
 * (Core's Chattel of the lord, who escort the trader), unarmed, never
 * defending; they are sold at `GetPricePlayerBuy` (market value x 1.4, the
 * negotiator's gain), and the buyer receives the person with the apparel
 * worn, everything else dropped forbidden (`DropAndForbidEverything`). */
import {startingPawn} from './starting-pawns.ts';
import {generateBornBackground} from './background-generation.ts';
import {giveBornTraits361} from './trait-generation-361.ts';
import {bindBornHumanFaction259,commitJoinedPlayer259} from './world-affiliation-259.ts';
import {equipCivilian575} from './civilian-gear-575.ts';
import {ARRIVAL_NAMES} from './arrival-state.ts';
import {humanMarketValue} from './pawn-market-value.ts';
import {roundTradeSilver} from './trade-prices.ts';
import {carrierOf} from './rescue-state.ts';
import {gainMoodPoolMemory350} from './mood-pool-memories-350.ts';
import {notePopulationGain320} from './population-intent-320.ts';
import {discardBanishMemoriesOnRejoin378} from './banish-memories-378.ts';
import {enableAndInitializeWork,initializesWorkLikeCore302} from './work-initialization.ts';
import {caravanSeed332,CARAVAN_TRADER_KINDS_332} from './trader-caravans-332.ts';
import {visitorRandom} from './visitor-state.ts';
import {captiveAddictionDoses588,captiveBirthRandom588,drawCaptiveAddictions588,isCaptiveChemical588} from './captive-addictions-588.ts';
import {isWorldFactionDef256,WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import type {VillagerApparelEnvironment53} from './assist-villager-apparel-53.ts';
import type {Cell,MaterialPile,Pawn,World} from './types.ts';
import type {VisitorGroup} from './visitor-state.ts';

export const SCHEMA_SLAVE_TRADE_626=626;
export const isSlaveTrade626=(version:unknown):boolean=>Number(version)>=SCHEMA_SLAVE_TRADE_626;
/** StockGenerator_Slaves.countRange of the two slaver kinds (2~4). */
export const CARAVAN_SLAVES_MIN_626=2;
export const CARAVAN_SLAVES_MAX_626=4;
/** Whether a caravan kind sells people (a StockGenerator_Slaves in its stock). */
export const caravanKindSellsSlaves626=(kind:string):boolean=>Object.hasOwn(CARAVAN_TRADER_KINDS_332,kind)&&CARAVAN_TRADER_KINDS_332[kind as keyof typeof CARAVAN_TRADER_KINDS_332].slaver;

/** The private stream of a caravan's slaves: nothing the other draws of the
 * opportunity read is moved by it. */
export function slaveStream626(seed:number,tick:number,serial:number):()=>number {
  const state={rng:((caravanSeed332(seed,tick,serial)^0x0626a5e1)>>>0)||1};
  return ()=>visitorRandom(state);
}
/** countRange.RandomInRange of the slaver kinds. */
export const drawSlaveCount626=(draw:()=>number):number=>CARAVAN_SLAVES_MIN_626+Math.min(CARAVAN_SLAVES_MAX_626-CARAVAN_SLAVES_MIN_626,Math.floor(draw()*(CARAVAN_SLAVES_MAX_626-CARAVAN_SLAVES_MIN_626+1)));

/** One slave of a caravan: PawnKind Slave (backstories of the Outsider
 * category, no weapon, Poor IndustrialBasic apparel, pemmican), born for a
 * random non-colony humanlike faction, then given the caravan's faction
 * (PawnGroupKindWorker_Trader.GetSlavesAndAnimalsFromWares). His skills stay:
 * the colony will put him to work. */
export function makeCaravanSlave626(w:World,args:{id:number;groupId:number;name:string;site:Cell;parking:Cell;factionId:number|null;draw:()=>number;environment:VillagerApparelEnvironment53}):{pawn:Pawn;piles:MaterialPile[];nextId:number}|null {
  const p=startingPawn(args.id,args.name,args.site.x,args.site.z,0,55,w.seed,w.tick,w.schemaVersion);
  p.faction='outlanders';
  if(w.worldFactions&&(args.factionId===null||!bindBornHumanFaction259(w,p,args.factionId)))return null;
  p.foodPolicyId=w.foodPolicies[0]!.id;
  delete p.apparelPolicyId;delete p.apparelAutomation;delete p.nextApparelCheckAt;
  const birthFaction=generateBornBackground(w,p,w.seed,false,false,{kind:'Slave',faction:'random',violent:false});
  giveBornTraits361(w,p,false,w.seed,'Slave');
  // Schema 631: PawnGenerator.GenerateInitialHediffs gives the Slave kind its chemical dependencies (5 %), before the gear.
  const chemical=slaveChemicals631(w,p,birthFaction);
  for(const key of Object.keys(p.priorities) as (keyof Pawn['priorities'])[])p.priorities[key]=0;
  p.visitor={group:args.groupId,role:'visitor',phase:'arriving',goal:{...args.parking},personalFoodIds:[]};
  const gear=equipCivilian575(w,p,'slave',args.id+1,args.draw,args.environment);
  p.visitor.personalFoodIds=gear.foodIds;
  // GiveDrugsIfAddicted: doses of what he is addicted to, in his pocket after the rest (identities after the gear's).
  if(chemical){
    let next=gear.nextId;
    const doses=captiveAddictionDoses588(p,chemical.random,chemical.addictions,chemical.tech,w.tick,()=>next++);
    return {pawn:p,piles:[...gear.piles,...doses],nextId:next};
  }
  return {pawn:p,piles:gear.piles,nextId:gear.nextId};
}
/** Schema 631: the slave's dependencies on a private stream of his own (never the caravan's, so no earlier draw moves),
 * for the faction his background was born for: a faction's technology limits the chemicals, as for the 588 captives. */
function slaveChemicals631(w:World,p:Pawn,birthFaction:string|undefined):{random:ReturnType<typeof captiveBirthRandom588>;addictions:ReturnType<typeof drawCaptiveAddictions588>;tech:number}|undefined {
  if(!isCaptiveChemical588(w.schemaVersion)||Number(w.schemaVersion)<SCHEMA_SLAVE_CHEMICAL_631)return undefined;
  // Without world factions the person is of the default technology of a town (Industrial), as the starting colonists' birth takes it.
  const tech=w.worldFactions&&birthFaction!==undefined&&isWorldFactionDef256(birthFaction)?WORLD_FACTION_TECH_LEVEL_259[birthFaction]:4;
  if(tech<2||tech>5)return undefined;
  // A xorshift state differing in few bits gives near-identical first draws: mix the bits first (murmur3 finalizer).
  let h=(w.seed^Math.imul(p.id,0x9e3779b1)^0x0631a5ad)>>>0;
  h^=h>>>16;h=Math.imul(h,0x85ebca6b)>>>0;h^=h>>>13;h=Math.imul(h,0xc2b2ae35)>>>0;h^=h>>>16;
  const state={rng:h>>>0||1},random=captiveBirthRandom588(()=>visitorRandom(state));
  return {random,addictions:drawCaptiveAddictions588(p,'Slave',random,tech,w.tick),tech};
}
export const SCHEMA_SLAVE_CHEMICAL_631=631;
export const slaveName626=(draw:()=>number):string=>ARRIVAL_NAMES[Math.min(ARRIVAL_NAMES.length-1,Math.floor(draw()*ARRIVAL_NAMES.length))]!;

/** Core GetPricePlayerBuy for a person: market value x 1.4 x (1 - the
 * negotiator's gain) over a floor of 0.5, rounded above 99.5 (the price
 * type is Normal, the join-as factor 1 without Ideology). */
export function slaveBuyPrice626(value:number,improvement:number):number|undefined {
  if(!Number.isFinite(value)||value<=0||!Number.isFinite(improvement)||improvement<0||improvement>.395)return undefined;
  const price=Math.max(.5,value*1.4*(1-improvement));
  return price>99.5?roundTradeSilver(price):price;
}
export interface SlaveTradeGood626 {pawn:Pawn;unitPrice:number;refusal?:string}
const busy=(p:Pawn)=>!!p.need||!!p.interruptedCargo||!!p.equipmentDropPending||!!p.combatDrugIngest574||!!p.rescue||!!p.mental?.crisis||p.state==='sleeping';

/** Pawn_TraderTracker.Goods, the Chattel of the lord not sold by the colony:
 * the caravan's slaves still on the map, with the refusal of the moment. */
export function caravanSlaveGoods626(w:World,group:VisitorGroup|undefined,improvement:number):SlaveTradeGood626[] {
  if(!isSlaveTrade626(w.schemaVersion)||!group?.slaveIds626?.length)return [];
  const goods:SlaveTradeGood626[]=[];
  for(const id of group.slaveIds626){
    const p=w.pawns.find(q=>q.id===id);
    if(!p?.visitor||p.visitor.group!==group.id||p.state==='dead'||p.health?.death)continue;
    const unitPrice=slaveBuyPrice626(humanMarketValue(p),improvement)??0;
    const refusal=carrierOf(w,p.id)?'Cette personne est portée par quelqu’un.'
      :busy(p)?'Cette personne est occupée : réessayez dans un instant.'
      :!w.foodPolicies[0]||!w.apparelPolicies?.[0]?'La colonie n’a pas de politique de nourriture et de vêtements.'
      :unitPrice<=0?'Valeur marchande inconnue.':undefined;
    goods.push({pawn:p,unitPrice,...refusal?{refusal}:{}});
  }
  return goods;
}

/** Pawn.PreTraded (PlayerBuys) then Pawn_TraderTracker.GiveSoldThingToPlayer,
 * after the trade is committed and the slave's possessions dropped: he leaves
 * the lord (Notify_PawnLost), takes FreedFromSlavery (a colonist, never a
 * slave without Ideology) and SetFaction(Faction.OfPlayer), his mind cleared. */
export function completeSlavePurchase626(w:World,p:Pawn,group:VisitorGroup):void {
  group.members=group.members.filter(id=>id!==p.id);
  group.slaveIds626=(group.slaveIds626??[]).filter(id=>id!==p.id);
  if(!group.slaveIds626.length)delete group.slaveIds626;
  const lost=group.lord389?.lostMembers;
  if(lost?.includes(p.id)){group.lord389!.lostMembers=lost.filter(id=>id!==p.id);if(!group.lord389!.lostMembers.length)delete group.lord389!.lostMembers;}
  delete p.visitor;
  p.path=[];if(p.state==='moving'||p.state==='eating'||p.state==='working')p.state='idle';
  const food=w.foodPolicies[0]!,apparel=w.apparelPolicies![0]!;
  commitJoinedPlayer259(w,p);notePopulationGain320(w);p.faction='colony';p.foodPolicyId=food.id;p.apparelPolicyId=apparel.id;
  discardBanishMemoriesOnRejoin378(w,p);
  p.apparelAutomation=true;p.nextApparelCheckAt=w.tick;
  if(initializesWorkLikeCore302(w.schemaVersion))enableAndInitializeWork(p);
  p.planCooldown=0;p.needCooldown=0;
  gainMoodPoolMemory350(p,'freed-from-slavery',w.tick);
}
