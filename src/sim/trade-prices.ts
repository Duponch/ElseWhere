import {isNeurotrainer400} from './neurotrainers-400.ts';
import {isStudyBookItem391,validBookState391,NOVEL_MAX_HIT_POINTS_295} from './book-state-295.ts';
import {isProstheticItem273} from './prosthetic-content-273.ts';
import {isNewApparelTrade279} from './apparel-trade-279.ts';
import { WEAPON_QUALITIES } from './equipment-rules.ts';
import { ticksUntilRot } from './food-preservation.ts';
import { tradeCatalogueEntry } from './trade-catalogue.ts';
import {drugStockCategory398} from './drug-stock-398.ts';
import {tribalVisitorDeals636,TRIBAL_VISITOR_UNHANDLED_631} from './visitor-tribal-deals-631.ts';
import {APPAREL_MARKET_SCHEMA_509,apparelBaseValue509,apparelMarketValue509} from './apparel-market-509.ts';
import type {ApparelItem} from './apparel-definitions.ts';
import {apparelMaximum525} from './apparel-durability-525.ts';
import type { MaterialPile } from './types.ts';
import type {ItemId} from './items.ts';

/** Directions are always from the player's point of view. */
export type TradeDirection='buy'|'sell';
export type TradeChannel279='visitor'|'caravan';
const qualityFactors=[.5,.75,1,1.25,1.5,2.5,5] as const;
const qualityGains=[Infinity,Infinity,Infinity,500,1000,2000,3000] as const;
/** Unity/financial reference midpoint-to-even; apply once to the net basket. */
export function roundTradeSilver(amount:number):number {
  const lower=Math.floor(amount),part=amount-lower;
  return part===.5?lower+(Math.abs(lower)%2):Math.round(amount);
}
export function tradeHealthFactor(fraction:number):number {
  const hp=Math.max(0,Math.min(1,fraction));
  if(hp<=.5)return hp*.2;
  if(hp<=.6)return .1+(hp-.5)*4;
  if(hp<.9)return .5+(hp-.6)*(5/3);
  return 1;
}
/** Core StatPart_WornByCorpse (schema 327): apparel taken from a corpse is
 * worth a tenth, after quality and before the hit-point factor. */
export const TAINTED_VALUE_FACTOR_327=.1;
const tainted327=(pile:Pick<MaterialPile,'apparel'>,version:number):boolean=>version>=327&&pile.apparel?.corpseWear284===true;
export function pileMarketValue(pile:Pick<MaterialPile,'item'|'weapon'|'apparel'|'damage'|'book'>,version:number=0):number|undefined {
  if(pile.apparel&&version>=APPAREL_MARKET_SCHEMA_509){
    const base=apparelBaseValue509(pile.item);
    if(base!==undefined)return apparelMarketValue509(pile.item as ApparelItem,pile.apparel,base);
  }
  const entry=tradeCatalogueEntry(pile.item,version);if(!entry)return undefined;
  let value=entry.baseMarketValue;
  if(!entry.hasQuality&&tainted327(pile,version))value*=TAINTED_VALUE_FACTOR_327;
  if(entry.hasQuality){
    const book=pile.item==='novel'||isStudyBookItem391(pile.item);
    if(book&&(!validBookState391(pile.book,pile.item,version||391)||pile.weapon!==undefined||pile.apparel!==undefined||pile.damage!==undefined&&(!Number.isInteger(pile.damage)||pile.damage<0||pile.damage>=NOVEL_MAX_HIT_POINTS_295)))return undefined;
    const state=pile.weapon??pile.apparel,quality=book?pile.book?.quality:state?.quality;
    const hitPoints=book?NOVEL_MAX_HIT_POINTS_295-(pile.damage??0):state?.hitPoints;
    if(quality===undefined||hitPoints===undefined||!Number.isFinite(hitPoints))return undefined;
    const index=WEAPON_QUALITIES.indexOf(quality);if(index<0)return undefined;
    value+=Math.min(value*(qualityFactors[index]!-1),qualityGains[index]!);
    if(tainted327(pile,version))value*=TAINTED_VALUE_FACTOR_327;
    if(entry.healthAffectsPrice)value*=tradeHealthFactor(hitPoints/(pile.apparel?apparelMaximum525(pile.item as ApparelItem,pile.apparel):entry.maxHitPoints));
  }
  if(pile.item==='ai-core'||isNeurotrainer400(pile.item)){const damage=pile.damage??0;if(!Number.isInteger(damage)||damage<0||damage>=entry.maxHitPoints)return undefined;if(entry.healthAffectsPrice)value*=tradeHealthFactor((entry.maxHitPoints-damage)/entry.maxHitPoints);}
  if(isProstheticItem273(pile.item)&&entry.healthAffectsPrice)value*=tradeHealthFactor((entry.maxHitPoints-(pile.damage??0))/entry.maxHitPoints);
  if(pile.item==='thrumbo-horn'||pile.item==='elephant-tusk'){if(!pile.weapon||pile.weapon.quality!=='normal'||pile.weapon.hitPoints<1||pile.weapon.hitPoints>150)return undefined;value*=tradeHealthFactor(pile.weapon.hitPoints/150);}
  if(pile.weapon?.biocode495)return 0;
  return value>200?roundTradeSilver(value/5)*5:value;
}
/** Pricing is separate from permission, source reachability and the atomic transfer.
 * The caller must also check tradeRefusal and current physical availability. */
export function tradeUnitPrice(pile:MaterialPile,direction:TradeDirection,improvement:number,priceLoss=0,version=0):number|undefined {
  if(!Number.isFinite(improvement)||improvement<0||improvement>.395)return undefined;
  return priceWithImprovement(pile,direction,improvement,priceLoss,version);
}
/** Settlement's two percentage points follow the Pawn stat clamp. This does
 * not broaden the historical visitor's admissible improvement range. */
export function settlementTradeUnitPrice(pile:Pick<MaterialPile,'item'|'weapon'|'apparel'|'damage'|'book'>,direction:TradeDirection,negotiatorImprovement:number,priceLoss=0,version=0):number|undefined {
  if(!Number.isFinite(negotiatorImprovement)||negotiatorImprovement<0||negotiatorImprovement>.395)return undefined;
  return priceWithImprovement(pile,direction,negotiatorImprovement+.02,priceLoss,version);
}
function priceWithImprovement(pile:Pick<MaterialPile,'item'|'weapon'|'apparel'|'damage'|'book'>,direction:TradeDirection,improvement:number,priceLoss:number,version:number):number|undefined {
  // The historical quote path repriced taint only in the refusal, not here.
  const marketValue=pileMarketValue(pile,pile.apparel&&version>=APPAREL_MARKET_SCHEMA_509?version:0),entry=tradeCatalogueEntry(pile.item,version);
  if(marketValue===undefined||!entry||!Number.isFinite(priceLoss)||priceLoss<0||priceLoss>1)return undefined;
  if(pile.item==='silver')return 1;
  const roundUnit=(n:number)=>n>99.5?roundTradeSilver(n):n;
  const buy=roundUnit(Math.max(.5,marketValue*1.4*(1+priceLoss)*(1-improvement)));
  if(direction==='buy')return buy;
  return Math.min(buy,roundUnit(Math.max(.01,marketValue*.6*entry.sellPriceFactor*(1-priceLoss)*(1+improvement))));
}
/** Only authored sculptures have the Art tag in the delivered visitor profile.
 * The room value routine already applies stuff, work, quality, HP and Core's
 * market-value rounding. Selling then uses the sculpture's 1.10 factor; other
 * buildings pass theirs (0.70), people and animals 1. A settlement adds its two
 * points to the negotiator's gain (`settlementGain`). */
export function sculptureTradeUnitPrice(value:number,direction:TradeDirection,negotiatorImprovement:number,sellPriceFactor=1.1,settlementGain=0):number|undefined {
  if(!Number.isFinite(negotiatorImprovement)||negotiatorImprovement<0||negotiatorImprovement>.395)return undefined;
  const improvement=negotiatorImprovement+settlementGain;
  if(!Number.isFinite(value)||value<=0)return undefined;
  const roundUnit=(n:number)=>n>99.5?roundTradeSilver(n):n;
  const buy=roundUnit(Math.max(.5,value*1.4*(1-improvement)));
  return direction==='buy'?buy:Math.min(buy,roundUnit(Math.max(.01,value*.6*sellPriceFactor*(1+improvement))));
}
/** The ordinary visitor and the V123 exotic visitor use their own finite stock;
 * category permission is checked against the merchant present at contact. */
/** Core visitor and caravan traders buy any item worth at least 15 silver a
 * unit (StockGenerator_BuyExpensiveSimple) and drugs (schema 327). */
export const VISITOR_EXPENSIVE_BUYS_327:ReadonlySet<string>=new Set(['gold','advanced-component','ai-core','novel','prosthetic-arm','prosthetic-leg','beer']);
/** The part of `TraderKindDef.WillTrade` that reads the def alone. `tribal`:
 * a tribal visitor (Visitor_Neolithic_Standard), schema 631. */
function visitorHandlesItem658(item:ItemId,direction:TradeDirection,merchantKind:'exotic'|undefined,channel:TradeChannel279,version:number,caravanDeals:ReadonlySet<string>|undefined,tribal:boolean):boolean {
  // Schema 624: Visitor_Outlander_Standard StockGenerator_ReinforcedBarrels handles the barrel, sold and bought.
  const visitorBarrel624=version>=624&&channel==='visitor'&&!merchantKind&&!tribal&&item==='reinforced-barrel';
  return tradeCatalogueEntry(item,version)?.visitorHandles===true&&!(tribal&&TRIBAL_VISITOR_UNHANDLED_631.has(item))||tribal&&tribalVisitorDeals636(item,version)||visitorBarrel624||caravanDeals?.has(item)===true
    ||merchantKind==='exotic'&&['gold','plasteel','uranium','advanced-component','neutroamine','recon-armor'].includes(item)||version>=327&&direction==='sell'&&VISITOR_EXPENSIVE_BUYS_327.has(item);
}
/** Schema 658, Dialog_SellableItems: would this visitor or caravan buy this kind of thing? */
export function visitorBuysItem658(item:ItemId,version:number,trader:{merchantKind?:'exotic';caravanDeals?:ReadonlySet<string>;tribal?:boolean}):boolean {
  const {merchantKind,caravanDeals}=trader,tribal=trader.tribal===true&&!caravanDeals&&!merchantKind;
  if(!tradeCatalogueEntry(item,version)?.playerCanSell)return false;
  if(!caravanDeals&&!merchantKind&&drugStockCategory398(item))return true;
  if(isNewApparelTrade279(item)&&merchantKind==='exotic')return false;
  return merchantKind==='exotic'&&item==='hyperweave'||visitorHandlesItem658(item,'sell',merchantKind,'visitor',version,caravanDeals,tribal);
}
/** `caravanDeals` (schema 332): the items a Core trader caravan's stock
 * generators handle; it sells them and buys them back. */
export function tradeRefusal(pile:MaterialPile,direction:TradeDirection,tick:number,merchantKind?:'exotic',channel:TradeChannel279='visitor',version:number=0,caravanDeals?:ReadonlySet<string>,tribalVisitor?:boolean):string|undefined {
  const entry=tradeCatalogueEntry(pile.item,version);
  // Schema 631: a tribal visitor (Visitor_Neolithic_Standard) has its own list of handled goods.
  const tribal=tribalVisitor===true&&version>=631&&channel==='visitor'&&!caravanDeals&&!merchantKind;
  if(direction==='sell'&&pile.weapon?.biocode495)return 'Personne n’achète une arme biométrique.';
  if(!entry)return 'Cet objet n’a pas de profil commercial disponible.';
  if(pile.quantity<=0||ticksUntilRot(pile,tick)<=0)return 'Cet objet n’est plus disponible.';
  if(direction==='sell'&&!entry.playerCanSell)return 'Cet objet ne peut pas être revendu.';
  // Core TradeUtility.PlayerSellableNow: no trader buys apparel worn by a corpse.
  if(direction==='sell'&&tainted327(pile,version))return 'Personne n’achète un vêtement porté par un mort.';
  if(direction==='buy'&&!entry.playerCanBuy)return 'Cet objet n’est pas vendu par les marchands.';
  if(version>=398&&channel==='visitor'&&!caravanDeals&&!merchantKind&&drugStockCategory398(pile.item)&&pileMarketValue(pile)!==undefined)return;
  if(isNewApparelTrade279(pile.item)&&(merchantKind==='exotic'||channel!=='visitor'))return 'Ces vêtements se négocient avec un visiteur ordinaire présent sur la carte.';
  if(version>=383&&merchantKind==='exotic'&&pile.item==='hyperweave'&&pileMarketValue(pile)!==undefined)return;
  if(!visitorHandlesItem658(pile.item,direction,merchantKind,channel,version,caravanDeals,tribal))return 'Ce visiteur ne commerce pas cette catégorie d’objets.';
  if(pileMarketValue(pile,pile.apparel&&version>=APPAREL_MARKET_SCHEMA_509?version:0)===undefined)return 'L’état de cet objet ne permet pas de calculer son prix.';
  return undefined;
}
