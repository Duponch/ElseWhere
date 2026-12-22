/** Schema 654: the packed buildings of the traders who come to the colony
 * (caravans, visitors, ships in orbit), as Core 1.6 (facts read from
 * `TraderKinds_Caravan_Outlander.xml`, `TraderKinds_Orbital_Misc.xml` and the
 * decompiled `StockGenerator_*`, `TraderKindDef.WillTrade`,
 * `PawnGroupKindWorker_Trader.GenerateCarriers`; rewritten here).
 *
 * - `Caravan_Outlander_BulkGoods`: BuildingsFurniture, 3 defs, one of each;
 * - `Caravan_Outlander_Exotic`: Television 1~2 defs, one of each, Telescope 0~1;
 * - `Orbital_BulkGoods`: BuildingsFurniture 0~3 defs, 1~2 of each;
 * - `Orbital_Exotic`: Television 1~3 defs, one of each, one Telescope, 4~8 works of art;
 * - every trader buys the tag Art; the exotic caravan and ship also buy
 *   ExoticBuilding (psychic emanator, vanometric cell, infinite chemreactor).
 * A trader buys whatever a line of his own stock can hold.
 *
 * The stock is drawn on a stream of its own: no earlier draw of the caravan or
 * of the ship moves. A ship keeps its packages in `packs654`, in the format of
 * a settlement's post (`PackedFurniture` without owner); a caravan's packages
 * are ordinary packages in the inventories of its animals. */
import {isFurnitureQuality,isSculptureKind} from './furniture-stats.ts';
import {structureMaxHp} from './thing-damage-rules.ts';
import {ITEM_DEFINITIONS} from './items.ts';
import {groupPackedMassGrams258} from './group-freight-mass-258.ts';
import {structureRoomMarketValue} from './room-market-value.ts';
import {mix639} from './orbital-pawns-639.ts';
import {drawArtKind654,drawPackLine654,EXOTIC_BUILDINGS_654,makeStockPack654,packTradeUnitPrice654,POST_ART_654,POST_FURNITURE_654,POST_TELEVISIONS_654} from './post-extras-654.ts';
import {postPackIds654,validPackList654,type PostPack654} from './post-extras-state-654.ts';
import {furnitureDropCell} from './furniture-transfer.ts';
import {integer} from './trade-stock.ts';
import type {CaravanTraderKind332} from './trader-caravans-332.ts';
import type {OrbitalKind,OrbitalShip} from './orbital-state.ts';
import type {TradeLedger,TradeReceiptLine} from './trade-state.ts';
import type {PackedFurniture} from './furniture-rules.ts';
import type {Cell,Structure,StructureKind,World} from './types.ts';

export const TRADER_PACKS_SCHEMA_654=654;
export const isTraderPacks654=(version:unknown):boolean=>Number(version)>=TRADER_PACKS_SCHEMA_654;
/** Countable ranges of the buildings each trader kind brings. */
export const TRADER_PACK_STOCK_654=Object.freeze({
  'outlander-bulk':{furniture:[3,3],furnitureCopies:[1,1]},
  'outlander-exotic':{televisions:[1,2],telescope:[0,1]},
  bulk:{furniture:[0,3],furnitureCopies:[1,2]},
  exotic:{televisions:[1,3],telescope:[1,1],art:[4,8]},
} as const);
type StockKind654=keyof typeof TRADER_PACK_STOCK_654;
const stockKind=(kind:string|undefined):StockKind654|undefined=>kind!==undefined&&Object.hasOwn(TRADER_PACK_STOCK_654,kind)?kind as StockKind654:undefined;
/** Every building a receipt may name, besides the works of art signed on this map. */
export const isTradedBuilding654=(kind:unknown):kind is StructureKind=>typeof kind==='string'&&(kind==='telescope'||[POST_ART_654,POST_FURNITURE_654,POST_TELEVISIONS_654,EXOTIC_BUILDINGS_654].some(pool=>(pool as readonly string[]).includes(kind)));

/** The kinds a trader brings, in the order of his stock lines, on `state`. */
export function drawTraderPackKinds654(kind:string,state:{rng:number}):StructureKind[] {
  const stock=stockKind(kind);if(!stock)return [];
  if(stock==='outlander-bulk'||stock==='bulk'){const line=TRADER_PACK_STOCK_654[stock];return drawPackLine654(POST_FURNITURE_654,line.furniture,line.furnitureCopies,state);}
  const line=TRADER_PACK_STOCK_654[stock],kinds=drawPackLine654(POST_TELEVISIONS_654,line.televisions,[1,1],state);
  for(let n=integer(state,line.telescope[0],line.telescope[1]);n>0;n--)kinds.push('telescope');
  if('art' in line)for(let n=integer(state,line.art[0],line.art[1]);n>0;n--)kinds.push(drawArtKind654(state));
  return kinds;
}
/** The stream of a caravan's packages: one per opportunity, as its wares. */
export const caravanPackStream654=(seed:number,tick:number,serial:number)=>({rng:mix639(seed,Math.imul(tick,0x2c1b3c6d)^Math.imul(serial+1,0x9e3779b1)^0x0654ca1a)});
/** The packages of a caravan, on their own identities, each given to one of
 * the pack animals (`TryAdd` on a random carrier) or to the trader when none came. */
export function makeCaravanPacks654(kinds:readonly StructureKind[],state:{rng:number},version:number,seed:number,ids:{nextId:number},holders:readonly number[]):PackedFurniture[] {
  return kinds.map(kind=>({...makeStockPack654(kind,state,version,seed,ids),owner:{type:'inventory' as const,pawnId:holders[integer(state,0,holders.length-1)]!}}));
}

/** `TraderKindDef.WillTrade` for a package: a line of the trader's own stock, or a tag he buys. */
export function traderTakesBuilding654(version:number,kind:CaravanTraderKind332|OrbitalKind|undefined,building:Structure):boolean {
  if(isSculptureKind(building.kind))return !!building.art;
  const exotic=kind==='outlander-exotic'||kind==='exotic';
  if(building.kind==='telescope')return exotic&&(version>=396&&kind==='outlander-exotic'||isTraderPacks654(version));
  if(!isTraderPacks654(version))return false;
  if(kind==='outlander-bulk'||kind==='bulk')return POST_FURNITURE_654.includes(building.kind);
  return exotic&&(POST_TELEVISIONS_654.includes(building.kind)||EXOTIC_BUILDINGS_654.includes(building.kind));
}
/** GetPricePlayerBuy / GetPricePlayerSell of the package, at its own sell factor. */
export const traderPackPrice654=(building:Structure,side:'buy'|'sell',improvement:number):number|undefined=>packTradeUnitPrice654(building,side,improvement);

/** Counts the package in the ledger and returns its receipt line. */
export function tradePackReceipt654(ledger:TradeLedger,building:Structure,quantity:1|-1,unitPrice:number):TradeReceiptLine {
  const totals=quantity>0?(ledger.artBought??={}):(ledger.artSold??={});totals[building.kind]=(totals[building.kind]??0)+1;
  // A telescope keeps the line it has had since schema 396.
  if(building.kind==='telescope')return {packedId:building.id,kind:'telescope',damage:building.damage??0,quantity,unitPrice};
  return {packedId:building.id,kind:building.kind,...building.material?{material:building.material}:{},...building.quality?{quality:building.quality}:{},damage:building.damage??0,quantity,unitPrice};
}
const plain=(v:Record<string,unknown>,required:readonly string[],optional:readonly string[])=>required.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>required.includes(k)||optional.includes(k));
/** A saved receipt line of that form (it carries no `art`, unlike a work signed on this map). */
export function validTradePackReceipt654(l:Record<string,unknown>,nextId:number,version:number):boolean {
  if(!isTraderPacks654(version)||l.kind==='telescope'||!plain(l,['packedId','kind','damage','quantity','unitPrice'],['material','quality'])||!isTradedBuilding654(l.kind))return false;
  if(!Number.isSafeInteger(l.packedId)||Number(l.packedId)<1||Number(l.packedId)>=nextId||!Number.isSafeInteger(l.damage)||Number(l.damage)<0||l.quantity!==1&&l.quantity!==-1)return false;
  if(typeof l.unitPrice!=='number'||!Number.isFinite(l.unitPrice)||l.unitPrice<=0||Object.hasOwn(l,'quality')&&!isFurnitureQuality(l.quality))return false;
  const maximum=structureMaxHp({id:1,x:0,z:0,orientation:0,footprint:'standard',kind:l.kind,...Object.hasOwn(l,'material')?{material:l.material}:{}} as Structure,version);
  return (!Object.hasOwn(l,'material')||typeof l.material==='string'&&Object.hasOwn(ITEM_DEFINITIONS,l.material))&&Number.isFinite(maximum)&&Number(l.damage)<maximum;
}

/** The packages of a ship, drawn at its arrival after everything else. Advances `nextId`. */
export function drawOrbitalPacks654(w:World,ship:OrbitalShip):PostPack654[] {
  if(!isTraderPacks654(w.schemaVersion))return [];
  const state={rng:mix639(w.seed,Math.imul(ship.id,0x9e3779b1)^0x0654511b)};
  return drawTraderPackKinds654(ship.kind,state).map(kind=>makeStockPack654(kind,state,w.schemaVersion,w.seed,w));
}
/** A ship's or a capsule's list: only at schema 654 and later, never empty; its identities join `ids`. */
export function validOrbitalPacks654(value:unknown,tick:number,nextId:number,version:number,ids:Set<number>,kind?:OrbitalKind):value is PostPack654[] {
  if(!isTraderPacks654(version)||!validPackList654(value,tick,nextId,version))return false;
  for(const pack of value){
    if(kind!==undefined&&!traderTakesBuilding654(version,kind,pack.building))return false;
    for(const id of postPackIds654(pack)){if(!Number.isSafeInteger(id)||id<1||id>=nextId||ids.has(id))return false;ids.add(id);}
  }
  return true;
}
/** What the colony may sell to the ship among the packages lying under a powered beacon: it must fit a hold. */
export const orbitalPackSellable654=(w:World,ship:OrbitalShip,pack:PackedFurniture):boolean=>
  traderTakesBuilding654(w.schemaVersion,ship.kind,pack.building)&&groupPackedMassGrams258(pack,w.schemaVersion)!==undefined&&structureRoomMarketValue(pack.building)>0;
/** The capsule opens: every package on its own free floor slot around it, or
 * nothing changes. The caller commits the returned list. */
export function planOrbitalPacks654(w:World,packs:readonly PostPack654[],landing:Cell):PackedFurniture[]|undefined {
  const draft:World={...w,packed:[...w.packed]};
  for(const pack of packs){
    const cell=furnitureDropCell(draft,landing);if(!cell)return;
    draft.packed.push({...pack,owner:{type:'ground',x:cell.x,z:cell.z}});
  }
  return draft.packed.slice(w.packed.length);
}
