import type {ItemId} from './items.ts';

/** Schema 631: the goods a foreign settlement's post sells beyond the three
 * historical products (medicine, components, luciferium) and the two textiles
 * a player may sell. Read from Core 1.6 `TraderKinds_Base_Outlander.xml` and
 * `TraderKinds_Base_Neolithic.xml` (facts only). Only goods without a per-unit
 * state (no quality, no hit points beyond `damage`) are stocked: the post's
 * stock pile has no weapon or apparel record. Weapons, apparel, armour, implants,
 * artefacts, books, furniture, art, slaves and animals stay absent (see the note). */
export const COMMERCIAL_GOODS_SCHEMA_631=631;
export type PostKind631='outlander'|'neolithic';
/** The purchased quantities of the goods of this schema, per item. */
export type Goods631=Partial<Record<ItemId,number>>;
export const SHELLS_631=Object.freeze(['shell-high-explosive','shell-incendiary','shell-emp','shell-smoke','shell-firefoam'] as const);
export const MEALS_631=Object.freeze(['simple-meal','fine-meal','vegetarian-fine-meal','carnivore-fine-meal','lavish-meal','vegetarian-lavish-meal','carnivore-lavish-meal'] as const);
/** FoodRaw defs that have a trade price and a mass here (fertilised eggs are excluded by Core). */
export const RAW_FOOD_631=Object.freeze(['berries','rice','potato','corn','chicken-meat','goat-meat','hare-meat','red-fox-meat','alphabeaver-meat','thrumbo-meat','chicken-egg-unfertilized','goose-egg-unfertilized'] as const);
/** Textiles (Fabrics and Leathers) that have a trade price and a mass here. */
export const TEXTILES_631=Object.freeze(['cloth','synthread','hyperweave','muffalo-wool','sheep-wool','alpaca-wool','bison-wool','megasloth-wool',
  'light-leather','plainleather','dog-leather','wolf-leather','pig-leather','bird-leather','lizard-leather','elephant-leather','rhinoceros-leather','bear-leather','panthera-fur','heavy-fur',
  'guinea-pig-fur','chinchilla-fur','thrumbofur','bluefur','camelhide','foxfur'] as const);
/** ResourcesRaw defs sold to the player (silver is the currency; jade has no trade profile here). */
export const RAW_RESOURCES_631=Object.freeze(['gold','steel','plasteel','wood','uranium'] as const);
const SINGLES_631=['advanced-component','steel','wood','plasteel','uranium','cloth','gold','neutroamine','chemfuel','chocolate','beer','pemmican','herbal-medicine'] as const;
const DRUGS_631=['go-juice','yayo','flake','smokeleaf-joint','psychite-tea','wake-up','penoxycyline'] as const;
export const POST_GOODS_631:ReadonlySet<ItemId>=new Set<ItemId>([...SINGLES_631,'reinforced-barrel',...SHELLS_631,...MEALS_631,...RAW_FOOD_631,...TEXTILES_631,...RAW_RESOURCES_631,...DRUGS_631]);
/** The three products the post has sold since schema 180 keep their own counters. */
export const isLegacyProduct631=(item:unknown):boolean=>item==='medicine'||item==='component'||item==='luciferium';
export const isPostGood631=(item:unknown):item is ItemId=>typeof item==='string'&&POST_GOODS_631.has(item as ItemId);
/** Masses (grams) the commercial table lacked for these goods, from Core's
 * `Mass` of each def (ResourceBase, MealCooked and the leather and wool bases). */
export const POST_MASS_631:Readonly<Partial<Record<ItemId,number>>>=Object.freeze({
  steel:500,plasteel:250,gold:8,'advanced-component':600,'herbal-medicine':350,'glitterworld-medicine':500,
  'simple-meal':440,'fine-meal':440,'vegetarian-fine-meal':440,'carnivore-fine-meal':440,'lavish-meal':440,'vegetarian-lavish-meal':440,'carnivore-lavish-meal':440,
  berries:27,rice:30,potato:30,corn:30,'hare-meat':30,'red-fox-meat':30,
  'light-leather':30,plainleather:30,bluefur:30,camelhide:30,foxfur:30,
});
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
/** A non-empty record of positive safe integers over the goods of this schema (a group's ledger also counts luciferium). */
export function validGoods631(value:unknown,withLuciferium=false,extra?:(item:string)=>boolean):value is Goods631 {
  if(!object(value)||Object.getPrototypeOf(value)!==Object.prototype)return false;
  const keys=Object.keys(value);
  // Schema 636: `extra` admits the post's state goods (weapons, garments, implants, artefacts).
  return keys.length>0&&keys.every(k=>(isPostGood631(k)||withLuciferium&&k==='luciferium'||extra?.(k)===true)&&typeof value[k]==='number'&&Number.isSafeInteger(value[k])&&(value[k] as number)>=1);
}
export const goodsTotal631=(goods:Goods631|undefined):number=>goods?Object.values(goods).reduce((n,v)=>n+(v??0),0):0;
/** Adds `quantity` of `item` to a copy of the record. */
export function addGoods631(goods:Goods631|undefined,item:ItemId,quantity:number):Goods631 {
  return {...goods,[item]:(goods?.[item]??0)+quantity};
}
/** Sum of two records (either may be absent); absent when empty. */
export function mergeGoods631(a:Goods631|undefined,b:Goods631|undefined):Goods631|undefined {
  const out:Goods631={...a};for(const [item,n] of Object.entries(b??{}))out[item as ItemId]=(out[item as ItemId]??0)+(n??0);
  return Object.keys(out).length?out:undefined;
}
