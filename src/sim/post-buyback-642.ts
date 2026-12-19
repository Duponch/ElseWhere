import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {tradeCatalogueEntry} from './trade-catalogue.ts';
import {commercialItemMassGrams} from './commercial-mass.ts';
import {ticksUntilRot} from './food-preservation.ts';
import {isMetalFlakHelmet503} from './metal-flak-helmet-503.ts';
import {NEUROTRAINER_ITEMS_400} from './neurotrainers-400.ts';
import {integer,random} from './trade-stock.ts';
import type {PostKind631} from './commercial-goods-631.ts';
import type {MaterialPile} from './types.ts';

/** Schema 642: what a foreign settlement's post buys from a caravan, read from
 * Core 1.6 `TraderKindDef.WillTrade` (true when any stock generator's
 * `HandlesThingDef` accepts the def) over `Base_Outlander_Standard` and
 * `Base_Neolithic_Standard`, and the decompiled generators (facts only):
 *
 * - `StockGenerator_SingleDef` / `MultiDef`: their defs;
 * - `StockGenerator_Category`: every def of the category and its children
 *   (`maxTechLevelBuy` stays Archotech; `maxTechLevelGenerate` only limits the
 *   stock), minus `excludedThingDefs` and `excludedCategories` (fertilised eggs);
 * - `StockGenerator_MarketValue` / `Tag`: every def carrying the trade tag;
 * - `StockGenerator_BuyExpensiveSimple`: an item that is neither apparel,
 *   weapon, medicine nor drug, worth at least 15 silver per unit of volume;
 * - `StockGenerator_BuyTradeTag`: Art and MusicalInstrument (both posts),
 *   ImplantEmpireCommon/Royal and UtilitySpecial (outlander, extension defs).
 *
 * Outlander: everything this game trades except herbal medicine (no single def,
 * and medicine is excluded from BuyExpensiveSimple), fertilised eggs, the skull
 * (5 silver, ItemsMisc) and the currency. Neolithic: no armour-only apparel
 * (flak vest and helmets, shield belt, marine and recon gear) nor the two orbital
 * targeters (ExoticMisc, an apparel), no elephant tusk or thrumbo horn
 * (ExoticMisc, a weapon), no industrial or glitterworld medicine, neutroamine or
 * chemfuel (6 and 2.3 silver: below BuyExpensiveSimple); herbal medicine and
 * every prosthesis, implant, neurotrainer, shell, component, barrel and AI core
 * through BuyExpensiveSimple.
 *
 * Elsewhere's catalogue keeps blocks, jade, wort and the cooked meals unsellable
 * (Core `Buyable` or not traded here); chemfuel and kibble are opened as for the
 * orbital ships (Core tradeability All). Books keep a per-copy state the post's
 * stock does not hold: they stay unsold (see the note). */
export const POST_BUYBACK_SCHEMA_642=642;
const set=(items:readonly string[]):ReadonlySet<string>=>new Set(items);
const OUTLANDER_REFUSED=set(['silver','herbal-medicine','skull','chicken-egg-fertilized','goose-egg-fertilized']);
const NEOLITHIC_REFUSED=set([...OUTLANDER_REFUSED].filter(i=>i!=='herbal-medicine').concat(['elephant-tusk','thrumbo-horn','medicine','glitterworld-medicine','neutroamine','chemfuel',
  'flak-vest','shield-belt','marine-armor','marine-helmet','recon-armor','recon-helmet','orbital-power-beam-targeter','orbital-bombardment-targeter']));
/** Core tradeability All, closed by this game's shared catalogue. */
const OPENED=set(['chemfuel','kibble']);
const KINDS=set(['weapon','apparel','drug','dye','artifact','neurotrainer','ai-core','shell','component','prosthesis','food','beer','textile','medicine','chemfuel','neutroamine','advanced-component','steel','gold','uranium','plasteel','wood']);
/** The post of `kind` handles this def (Core `TraderKindDef.WillTrade`). */
export function postWillBuy642(kind:PostKind631,item:string):boolean {
  if(!Object.hasOwn(ITEM_DEFINITIONS,item))return false;
  const id=item as ItemId,e=tradeCatalogueEntry(id,POST_BUYBACK_SCHEMA_642);
  if(!e||!e.playerCanSell&&!OPENED.has(id)||!KINDS.has(ITEM_DEFINITIONS[id].kind))return false;
  if(kind==='neolithic'&&(NEOLITHIC_REFUSED.has(id)||isMetalFlakHelmet503(id)))return false;
  return kind==='neolithic'||!OUTLANDER_REFUSED.has(id);
}
/** A good a post's stock may hold after buying it, whatever the post's kind. */
export const isPostBuyback642=(item:unknown):item is ItemId=>typeof item==='string'&&(postWillBuy642('outlander',item)||postWillBuy642('neolithic',item));
/** Pile records the post's stock keeps; rot and the forbidden mark are dropped (its stock does not age). */
const KEPT=set(['id','kind','item','quantity','owner','damage','weapon','apparel','rot','forbidden']);
/** Why the post will not buy this carried pile (Core `TradeUtility.PlayerSellableNow` and `WillTrade`), or undefined. */
export function postBuybackRefusal642(kind:PostKind631,pile:MaterialPile,tick:number):string|undefined {
  if(!postWillBuy642(kind,pile.item))return 'Ce comptoir n’achète pas cette catégorie d’objets.';
  if(pile.quantity<=0||ticksUntilRot(pile,tick)<=0)return 'Cet objet n’est plus disponible.';
  if(pile.weapon?.biocode495)return 'Personne n’achète une arme biométrique.';
  if(pile.apparel?.corpseWear284===true)return 'Personne n’achète un vêtement porté par un mort.';
  if(Object.keys(pile).some(k=>!KEPT.has(k)))return 'Le comptoir ne reprend pas cet objet dans cet état.';
  if(commercialItemMassGrams(pile.item,POST_BUYBACK_SCHEMA_642)===undefined)return 'Cet objet n’a pas de masse commerciale.';
  return undefined;
}
/** The stock pile a bought unit becomes: its identity, damage, weapon or apparel record. */
export function postStockPile642(pile:MaterialPile,id:number,quantity:number):Omit<MaterialPile,'owner'> {
  return {id,kind:pile.kind,item:pile.item,quantity,...pile.damage?{damage:pile.damage}:{},...pile.weapon?{weapon:structuredClone(pile.weapon)}:{},...pile.apparel?{apparel:structuredClone(pile.apparel)}:{}};
}

/** Schema 642: `Base_Outlander_Standard` `StockGenerator_Tag` ExoticMisc, 1~4
 * distinct defs of 1~2 (customCountRanges: MedicineUltratech 2~15, Hyperweave
 * 50~200), without Luciferium and ComponentSpacer (`excludedThingDefs`). The
 * candidates are the defs with the tag that a trader can sell
 * (`Tradeability.TraderCanSell`: the AI core, mech serums, subpersona core and
 * the three orbital devices are Sellable only) and that are player acquirable,
 * in DefDatabase order: Items_Exotic.xml (thrumbo horn, elephant tusk),
 * Items_Resource_Manufactured.xml (glitterworld medicine), Items_Resource_Stuff.xml
 * (hyperweave), RangedIndustrialConsumable.xml (triple and doomsday rocket
 * launchers), then the twelve implied skill neurotrainers (ThingDefGenerator_Neurotrainer,
 * SkillDef order). Each pick has weight 1 (`SelectionWeight`). */
export const POST_EXOTIC_642:readonly ItemId[]=Object.freeze(['thrumbo-horn','elephant-tusk','glitterworld-medicine','hyperweave','triple-rocket-launcher','doomsday-rocket-launcher',...NEUROTRAINER_ITEMS_400] as ItemId[]);
const EXOTIC_COUNTS_642:Readonly<Partial<Record<ItemId,readonly [number,number]>>>=Object.freeze({'glitterworld-medicine':[2,15],hyperweave:[50,200]});
/** The ExoticMisc picks of an outlander post, drawn on its private stream after
 * the schema 636 units. Weapons come one pile a unit (the tusk stacks, as in
 * Core); the rocket launchers and the horn have no quality (BaseGun, ResourceVerbBase). */
export function drawPostExotic642(state:{rng:number}):{item:ItemId;quantity:number}[] {
  const remaining=[...POST_EXOTIC_642],out:{item:ItemId;quantity:number}[]=[];
  for(let k=integer(state,1,4);k>0&&remaining.length;k--){
    const item=remaining.splice(Math.min(remaining.length-1,Math.floor(random(state)*remaining.length)),1)[0]!;
    const [min,max]=EXOTIC_COUNTS_642[item]??[1,2];
    out.push({item,quantity:integer(state,min,max)});
  }
  return out;
}
