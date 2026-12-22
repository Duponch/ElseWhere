import {isPsychicPulser405} from './psychic-pulser-content-405.ts';
import {EXOTIC_STOCK_CARGO_SCHEMA_450,isPsychicLanceStock450} from './exotic-stock-cargo-450.ts';
import {isMedicalPart405,medicalPartAvailable405} from './medical-parts-405.ts';
import {isNeurotrainer400} from './neurotrainers-400.ts';
import {isOrdinaryApparel279} from './apparel-trade-279.ts';
import {APPAREL_TRADE_MATERIAL_VALUES_279} from './apparel-trade-279.ts';
import {isSmithingApparel267} from './smithing-apparel-267.ts';
import {ticksUntilRot} from './food-preservation.ts';
import {tradeCatalogueEntry} from './trade-catalogue.ts';
import {drugStockCategory398} from './drug-stock-398.ts';
import {isOrbitalArmor626,isOrbitalArmsKind626,isOrbitalRanged626,orbitalArmsHandles626,orbitalMeleeHandles631} from './orbital-arms-626.ts';
import {ALL_CLOTHING,BASIC_CLOTHING} from './trader-caravans-332.ts';
import {integer,random,select,traderQuality,visitorClothingStuff314,visitorClothingFamily,VISITOR_CLOTHING_POOL} from './trade-stock.ts';
import type {WeaponQuality} from './equipment-rules.ts';
import type {ItemId} from './items.ts';
import type {OrbitalKind} from './orbital-state.ts';
import type {MaterialPile} from './types.ts';

/** Schema 338: what the two represented orbital traders trade, from Core
 * TraderKinds_Orbital_Misc.xml (Orbital_BulkGoods, Orbital_Exotic) and the
 * HandlesThingDef of each stock generator (TraderKindDef.WillTrade), applied
 * to the items this game represents. Read from the Core 1.6 Defs (thing
 * categories, trade tags, tradeability, smallVolume) and the decompiled
 * StockGenerator_* classes; facts only, nothing copied.
 *
 * Bulk goods: its SingleDefs (silver, components, steel, wood, plasteel,
 * cloth, industrial medicine, gold, neutroamine, chemfuel, beer, novel), the
 * categories ResourcesRaw without silver (uranium, and hops through
 * PlantMatter), Textiles (leathers, wools), FoodRaw, FoodMeals and Drugs,
 * the MultiDef kibble/chocolate/pemmican and the BasicClothing/Clothing
 * tags (every ordinary garment, plate armour and simple helmet carry the
 * Clothing tag). Exotic goods: its SingleDefs (silver, components, gold,
 * plasteel, glitterworld medicine, neutroamine, novel), Drugs (beer), the
 * tags TechHediff (prosthetic arm and leg) and ExoticMisc (AI persona core).
 * Both: StockGenerator_BuyExpensiveSimple, items (not apparel, weapon,
 * medicine or drug) worth at least 15 silver per unit of volume, which the
 * player can only sell: component (32), advanced component (200), gold
 * (10, small volume), AI core, novel, prosthetic arm and leg, survival meal
 * (24). Weapons and armour without the Clothing tag are refused by both. */
export const ORBITAL_TRADE_SCHEMA_338=338;
const set=(items:readonly ItemId[]):ReadonlySet<ItemId>=>Object.freeze(new Set(items)) as ReadonlySet<ItemId>;
const BULK_338=set(['silver','component','advanced-component','steel','wood','plasteel','cloth','medicine','gold','neutroamine','chemfuel','beer','novel',
 'uranium','hops','light-leather','muffalo-wool','foxfur','berries','rice','potato','corn','hare-meat','red-fox-meat',
 'survival-meal','simple-meal','fine-meal','vegetarian-fine-meal','carnivore-fine-meal','lavish-meal','vegetarian-lavish-meal','carnivore-lavish-meal','nutrient-paste-meal',
 'kibble','pemmican',
 // Schema 358: Core DevilstrandCloth is in the Textiles category this trader handles.
 'devilstrand']);
const EXOTIC_338=set(['silver','component','advanced-component','gold','plasteel','glitterworld-medicine','neutroamine','beer','novel','prosthetic-arm','prosthetic-leg','bionic-leg','bionic-eye','bionic-heart','bionic-arm','bionic-spine','bionic-stomach','bionic-ear','bionic-jaw','bionic-tongue','ai-core']);
/** Slave ship stock besides arms: neutroamine, chemfuel, chocolate and the TechHediff prostheses and implants of the schema 338 exotic list. */
const PIRATE_626=set(['neutroamine','chemfuel','chocolate','beer','prosthetic-arm','prosthetic-leg','bionic-leg','bionic-eye','bionic-heart','bionic-arm','bionic-spine','bionic-stomach','bionic-ear','bionic-jaw','bionic-tongue']);
const EXPENSIVE_SIMPLE_338=set(['component','advanced-component','gold','ai-core','novel','prosthetic-arm','prosthetic-leg','bionic-leg','bionic-eye','bionic-heart','bionic-arm','bionic-spine','bionic-stomach','bionic-ear','bionic-jaw','bionic-tongue','survival-meal']);
/** Core tradeability All; the shared catalogue keeps them closed elsewhere. */
const OPENED_338=set(['chemfuel','kibble']);
const clothing338=(item:ItemId):boolean=>isOrdinaryApparel279(item)||isSmithingApparel267(item);
/** Trader-side handling, both directions unless `side` is the player's sale
 * of a BuyExpensiveSimple item. */
export function orbitalWillTrade338(kind:OrbitalKind,item:ItemId,side:'buy'|'sell',version=Number.MAX_SAFE_INTEGER):boolean {
 if(item==='elephant-tusk')return version>=412&&kind==='exotic';
 // Schema 626: the combat supplier and the slave ship (Orbital_CombatSupplier, Orbital_PirateMerchant).
 if(version>=626&&isOrbitalArmsKind626(kind)){
  if(orbitalArmsHandles626(kind,item)||orbitalMeleeHandles631(kind,item,version)||item==='silver'||item==='component'||item==='medicine')return true;
  if(kind==='pirate'&&(PIRATE_626.has(item)||isPsychicPulser405(item)||version>=EXOTIC_STOCK_CARGO_SCHEMA_450&&isPsychicLanceStock450(item)||isMedicalPart405(item)&&medicalPartAvailable405(item,version)))return true;
 }
 if(version>=398&&drugStockCategory398(item))return item!=='ambrosia'||side==='sell';
 if(isPsychicPulser405(item))return version>=405&&kind==='exotic';
 if(isPsychicLanceStock450(item))return version>=EXOTIC_STOCK_CARGO_SCHEMA_450&&kind==='exotic';
 if(isMedicalPart405(item))return medicalPartAvailable405(item,version)&&(kind==='exotic'||side==='sell');
 if(isNeurotrainer400(item))return version>=400&&(kind==='exotic'||side==='sell');
 if(item==='chocolate')return version>=394&&kind==='bulk';
 if(item==='textbook'||item==='schematic')return version>=391&&(kind==='bulk'||kind==='exotic');
 if(version>=383&&(kind==='bulk'&&Object.hasOwn(APPAREL_TRADE_MATERIAL_VALUES_279,item)||kind==='exotic'&&item==='hyperweave'))return true;
 if(kind==='bulk'&&(BULK_338.has(item)||clothing338(item))||kind==='exotic'&&EXOTIC_338.has(item))return true;
 return side==='sell'&&EXPENSIVE_SIMPLE_338.has(item);
}
/** Schema 658, Dialog_SellableItems: this ship buys this kind of thing. */
export const orbitalBuysItem658=(kind:OrbitalKind,item:ItemId,version:number):boolean=>(!!tradeCatalogueEntry(item,version)?.playerCanSell||OPENED_338.has(item))&&orbitalWillTrade338(kind,item,'sell',version);
/** A pile a ship of this kind may hold: its stock or what it bought. */
export const orbitalMayHold338=(kind:OrbitalKind,item:ItemId,version=Number.MAX_SAFE_INTEGER):boolean=>orbitalWillTrade338(kind,item,'sell',version);
/** Orbital_BulkGoods StockGenerator_MarketValue BasicClothing (7~15) then
 * Clothing (3~5): the schema 332 caravan draw per garment (def by value
 * weight, stuff, quality). Unrepresented defs and stuffs keep their weight
 * and yield nothing. Same xorshift stream as the rest of the ship's stock. */
export function orbitalClothing338(state:{rng:number},version=338):{item:ItemId;quality:WeaponQuality}[] {
 const out:{item:ItemId;quality:WeaponQuality}[]=[];
 for(const [indices,min,max] of [[BASIC_CLOTHING,7,15],[ALL_CLOTHING,3,5]] as const){
  const pool=indices.map(i=>VISITOR_CLOTHING_POOL[i]!),count=integer(state,min,max);
  for(let i=0;i<count;i++){
   const candidate=select(state,pool),roll=random(state),quality=traderQuality(state),family=visitorClothingFamily(VISITOR_CLOTHING_POOL.indexOf(candidate),version);
   const material=family?visitorClothingStuff314(roll,family==='tuque',version):undefined;
   if(family&&material)out.push({item:`${material}-${family}` as ItemId,quality});
  }
 }
 return out;
}
/** The 24 Core TechHediff things a trader can sell (no DLC), in Defs order:
 * three archotech parts, the bionic eye, arm, leg, spine, heart and stomach,
 * the death acidifier, the bionic ear, tongue and jaw, four natural organs
 * (heart, lung, kidney, liver), then the simple prosthetic leg, arm and
 * heart, cochlear implant, power claw, joywire and painstopper. Only the
 * two industrial prostheses are represented. */
const TECH_HEDIFF_338:readonly (ItemId|null)[]=Object.freeze([...Array<null>(17).fill(null),'prosthetic-leg','prosthetic-arm',null,null,null,null,null]);
/** Orbital_Exotic StockGenerator_Tag TechHediff: 3~5 distinct defs, equal
 * weight, one unit each. */
const TECH_HEDIFF_383:readonly (ItemId|null)[]=Object.freeze([null,null,null,'bionic-eye','bionic-arm','bionic-leg','bionic-spine','bionic-heart','bionic-stomach',null,'bionic-ear','bionic-tongue','bionic-jaw',...TECH_HEDIFF_338.slice(13)]);
export const TECH_HEDIFF_405:readonly (ItemId|null)[]=Object.freeze([...TECH_HEDIFF_383.slice(0,13),'heart','lung','kidney','liver','prosthetic-leg','prosthetic-arm','simple-prosthetic-heart','cochlear-implant','power-claw','joywire','painstopper']);
export function orbitalTechHediff338(state:{rng:number},version=338,range:readonly [number,number]=[3,5]):ItemId[] {
 const remaining=TECH_HEDIFF_338.map((_,i)=>i),out:ItemId[]=[];
 for(let k=integer(state,range[0],range[1]);k>0&&remaining.length;k--){
  const index=remaining.splice(Math.min(remaining.length-1,Math.floor(random(state)*remaining.length)),1)[0]!;
  const item=version>=418&&index===9?'death-acidifier':(version>=405?TECH_HEDIFF_405:version>=383?TECH_HEDIFF_383:TECH_HEDIFF_338)[index];
  if(item)out.push(item);
 }
 return out;
}
export function orbitalItemRefusal338(pile:MaterialPile,side:'buy'|'sell',tick:number,kind:OrbitalKind,version=Number.MAX_SAFE_INTEGER):string|undefined {
 const e=tradeCatalogueEntry(pile.item,version),arms=version>=626&&isOrbitalArmsKind626(kind);
 if(!e||pile.quantity<=0||ticksUntilRot(pile,tick)<=0)return 'Objet indisponible ou sans profil commercial.';
 if(pile.kind==='weapon'&&pile.item!=='elephant-tusk'&&!(arms&&isOrbitalRanged626(pile.item))&&!orbitalMeleeHandles631(kind,pile.item,version)||pile.unfinished||pile.corpse||pile.humanCorpse||pile.mechCorpse
   ||pile.kind==='apparel'&&!clothing338(pile.item)&&!(version>=EXOTIC_STOCK_CARGO_SCHEMA_450&&(kind==='exotic'||kind==='pirate'&&arms)&&isPsychicLanceStock450(pile.item))&&!(arms&&isOrbitalArmor626(pile.item)))return 'Ce profil orbital ne commerce pas cet objet.';
 const opened=OPENED_338.has(pile.item);
 if(side==='sell'&&!e.playerCanSell&&!opened||side==='buy'&&!e.playerCanBuy&&!opened)return 'Cet objet ne peut pas être échangé dans ce sens.';
 // Core TradeUtility.PlayerSellableNow: apparel worn by a corpse.
 if(side==='sell'&&pile.apparel?.corpseWear284===true)return 'Personne n’achète un vêtement porté par un mort.';
 if(!orbitalWillTrade338(kind,pile.item,side,version))return 'Ce profil orbital ne commerce pas cette catégorie.';
}
