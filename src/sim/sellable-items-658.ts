/** Schema 658: « Montrer ce qu'il achète », read from RimWorld 1.6 Core
 * (Dialog_SellableItems, TraderKindDef.WillTrade, Settlement.GetGizmos,
 * Settlement_TraderTracker): everything the player could sell to a trader,
 * whether the colony owns any or not. Pure reads, nothing is kept. */
import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {COMMERCIAL_RESTOCK_TICKS} from './commercial-state.ts';
import {postKindOfDef631} from './commercial-stock-631.ts';
import {orbitalBuysItem658} from './orbital-trade-338.ts';
import {orbitalWillTradeAnimal636,orbitalWillTradeHuman636} from './orbital-pawn-sale-636.ts';
import {caravanWillTradeAnimal615,caravanWillTradeHuman615} from './pawn-trade-615.ts';
import {postWillBuy642} from './post-buyback-642.ts';
import {EXOTIC_BUILDINGS_654,POST_ART_654,POST_FURNITURE_654,POST_TELEVISIONS_654,postWillTradeAnimal654,postWillTradeBuilding654} from './post-extras-654.ts';
import {isPostBook654} from './post-extras-state-654.ts';
import {TRADER_ANIMAL_RACES_407} from './trader-animal-facts-407.ts';
import {caravanDealsIn332,type CaravanTraderKind332} from './trader-caravans-332.ts';
import {traderTakesBuilding654} from './trader-packs-654.ts';
import {visitorBuysItem658} from './trade-prices.ts';
import {isTribalVisitor631} from './visitor-tribal-631.ts';
import {WORLD_FACTION_DEFINITIONS_256} from './world-faction-catalog.ts';
import type {OrbitalKind} from './orbital-state.ts';
import type {PostKind631} from './commercial-goods-631.ts';
import type {Pawn,Structure,StructureKind,World} from './types.ts';
import type {CampaignState} from './world-map-state.ts';

export type SellableTrader658=
 |{kind:'post';post:PostKind631}
 |{kind:'ship';ship:OrbitalKind}
 |{kind:'visitor';caravan?:CaravanTraderKind332;merchant?:'exotic';tribal?:boolean};
export type SellableAnimal658=keyof typeof TRADER_ANIMAL_RACES_407;
export interface Sellable658 {items:ItemId[];buildings:StructureKind[];animals:SellableAnimal658[];people:boolean}
/** Minifiable buildings a trader may handle (Core refuses the others: TradeUtility.EverPlayerSellable). */
const BUILDINGS:readonly StructureKind[]=[...new Set<StructureKind>([...POST_ART_654,'telescope',...POST_FURNITURE_654,...POST_TELEVISIONS_654,...EXOTIC_BUILDINGS_654])];
export function sellable658(trader:SellableTrader658,version:number):Sellable658 {
 const deals=trader.kind==='visitor'&&trader.caravan?caravanDealsIn332(trader.caravan,version):undefined;
 const item=(id:ItemId):boolean=>id!=='silver'&&(trader.kind==='post'?postWillBuy642(trader.post,id)||isPostBook654(id)
  :trader.kind==='ship'?orbitalBuysItem658(trader.ship,id,version)
  :visitorBuysItem658(id,version,{...trader.merchant?{merchantKind:trader.merchant}:{},...deals?{caravanDeals:deals}:{},...trader.tribal?{tribal:true}:{}}));
 const building=(kind:StructureKind):boolean=>trader.kind==='post'?postWillTradeBuilding654(trader.post,kind)
  :traderTakesBuilding654(version,trader.kind==='ship'?trader.ship:trader.caravan,{kind,art:{}} as Structure);
 const animal=(species:SellableAnimal658):boolean=>trader.kind==='post'?postWillTradeAnimal654(trader.post,species)
  :trader.kind==='ship'?orbitalWillTradeAnimal636(trader.ship,species):caravanWillTradeAnimal615(trader.caravan,species);
 return {items:(Object.keys(ITEM_DEFINITIONS) as ItemId[]).filter(item),buildings:BUILDINGS.filter(building),animals:(Object.keys(TRADER_ANIMAL_RACES_407) as SellableAnimal658[]).filter(animal),
  people:trader.kind==='post'||(trader.kind==='ship'?orbitalWillTradeHuman636(trader.ship):caravanWillTradeHuman615(trader.caravan))};
}
/** The trader's kind of a visitor on the map. */
export function visitorSellable658(w:World,trader:Pawn):SellableTrader658 {
 const caravan=w.visitors?.groups.find(g=>g.id===trader.visitor?.group)?.caravan332,merchant=trader.visitor?.merchantKind;
 return {kind:'visitor',...caravan?{caravan:caravan.traderKind}:{},...merchant?{merchant}:{},...!caravan&&isTribalVisitor631(w,trader)?{tribal:true}:{}};
}
/** Settlement.GetGizmos: a foreign settlement, unless its faction is a
 * permanent enemy. `restock` as Core's three lines, in local ticks. */
export function settlementSellable658(w:Pick<CampaignState,'worldFactions'|'worldGroups'|'tick'>,settlementId:number):{trader:SellableTrader658;restock:{nextInTicks:number}|'never-visited'|'restocked'|undefined}|undefined {
 const factions=w.worldFactions,settlement=factions?.settlements.find(s=>s.id===settlementId),faction=factions?.factions.find(f=>f.id===settlement?.factionId);
 if(!factions||!settlement||!faction||faction.id===factions.playerFactionId||faction.hidden||WORLD_FACTION_DEFINITIONS_256[faction.def].permanentEnemy)return;
 const post=settlement.postId===null?undefined:w.worldGroups?.posts?.find(p=>p.id===settlement.postId)?.state;
 const left=post?post.stockedAt+COMMERCIAL_RESTOCK_TICKS-w.tick:0;
 return {trader:{kind:'post',post:postKindOfDef631(faction.def)},restock:settlement.postId===null?'never-visited':!post?undefined:left>=0?{nextInTicks:left}:'restocked'};
}
