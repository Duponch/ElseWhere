import type { ItemId } from './items.ts';
import type { ArtRecipe,ArtMaterial } from './art-rules.ts';
import type { WeaponQuality } from './equipment-rules.ts';

export interface TradeTask { traderId:number; phase:'approach'|'ready'; startedAt:number; /** Schema 657: Core JobDriver_DismissTrader, sends the caravan away at contact. */ dismiss657?:true }
export type TradeLine = {pileId:number;quantity:number;packedId?:never;animalId?:never;prisonerId?:never}
  | {packedId:number;quantity:number;pileId?:never;animalId?:never;prisonerId?:never}
  /** Quantity 1 buys a trader's animal; -1 sells a colony animal (schema 615). */
  | {animalId:number;quantity:1|-1;pileId?:never;packedId?:never;prisonerId?:never}
  /** Schema 615: sells a prisoner of the colony. */
  | {prisonerId:number;quantity:-1;pileId?:never;packedId?:never;animalId?:never}
  /** Schema 626: buys a slave of a slaver caravan. */
  | {slaveId:number;quantity:1;pileId?:never;packedId?:never;animalId?:never;prisonerId?:never};
type PackedTradeKind=import('./types.ts').StructureKind;
export type TradeReceiptLine = {item:ItemId;packedId?:never;quantity:number;unitPrice:number}
  | {item?:never;packedId:number;kind:ArtRecipe;material:ArtMaterial;quality:WeaponQuality;damage:number;art:import('./art-provenance-391.ts').ArtProvenance;quantity:1|-1;unitPrice:number}
  | {item?:never;packedId:number;kind:'telescope';damage:number;quantity:1|-1;unitPrice:number}
  /** Schema 654: any other packed building, and every one exchanged with a ship. */
  | {item?:never;packedId:number;kind:import('./types.ts').StructureKind;material?:import('./types.ts').Structure['material'];quality?:WeaponQuality;damage:number;quantity:1|-1;unitPrice:number}
  | {item?:never;packedId?:never;animalId:number;species:import('./animal-species.ts').AnimalSpeciesId;quantity:1|-1;unitPrice:number}
  | {item?:never;packedId?:never;prisonerId:number;name:string;quantity:-1;unitPrice:number}
  | {item?:never;packedId?:never;slaveId:number;name:string;quantity:1;unitPrice:number};
export interface TradeReceipt { tick:number; negotiatorId:number; traderId:number; silver:number; forgone:number; lines:TradeReceiptLine[] }
export interface TradeLedger { count:number; silverPaid:number; silverReceived:number; forgone:number; bought:Partial<Record<ItemId,number>>; sold:Partial<Record<ItemId,number>>; artBought?:Partial<Record<PackedTradeKind,number>>; artSold?:Partial<Record<PackedTradeKind,number>>; recent:TradeReceipt[] }
/** Positive quantities buy from the visitor; negative quantities sell to them. */
export type TradeCommand={type:'enable-visitors'}|{type:'order-trade';pawnId:number;traderId:number;dismiss657?:true}|{type:'cancel-trade';pawnId:number}
  |{type:'trade-execute';pawnId:number;traderId:number;lines:TradeLine[];quote:string;acceptShortfall:boolean}
  /** Schema 645: Dialog_Trade's gift mode; lines only give (negative), silver is given too. */
  |{type:'trade-gift';pawnId:number;traderId:number;lines:TradeLine[];silver:number;quote:string};
