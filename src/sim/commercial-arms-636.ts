import {ITEM_DEFINITIONS,type ItemId} from './items.ts';
import {APPAREL,type ApparelItem} from './apparel-definitions.ts';
import {newApparelState,type ApparelState} from './apparel-rules.ts';
import {apparelBirthDurability525} from './apparel-durability-525.ts';
import {isUtilityApparel416} from './utility-apparel-content-416.ts';
import {isOrdinaryApparel279} from './apparel-trade-279.ts';
import {isOrbitalArmorItem626} from './orbital-armor-items-626.ts';
import {isSmithingApparel267} from './smithing-apparel-267.ts';
import {outsiderArtInscription570,weaponBecomesArt561} from './weapon-art-kind-561.ts';
import {tradeCatalogueEntry} from './trade-catalogue.ts';
import {commercialItemMassGrams} from './commercial-mass.ts';
import {isPostGood631} from './commercial-goods-631.ts';
import {ORBITAL_MELEE_DEFS_631,isOrbitalMelee631,meleeStuffs631,type OrbitalMeleeDef631} from './orbital-melee-631.ts';
import {ARMOR_POOL_626,isOrbitalRanged626} from './orbital-arms-626.ts';
import {TECH_HEDIFF_405,orbitalTechHediff338} from './orbital-trade-338.ts';
import {drawPulserStock405,PULSER_ITEMS_405} from './psychic-pulser-content-405.ts';
import {ALL_CLOTHING,BASIC_CLOTHING,NEOLITHIC_BASIC_CLOTHING,NEOLITHIC_CLOTHING,NEOLITHIC_RANGED,rangedItem332} from './trader-caravans-332.ts';
import {integer,random,select,traderQuality,visitorClothingFamily,visitorClothingStuff314,VISITOR_CLOTHING_POOL,VISITOR_RANGED_POOL,type StockCandidate} from './trade-stock.ts';
import type {WeaponQuality,WeaponState} from './equipment-rules.ts';
import type {PostKind631} from './commercial-goods-631.ts';

/** Schema 636: the goods with a state of their own (quality, hit points, stuff)
 * that Core 1.6 `Base_Outlander_Standard` and `Base_Neolithic_Standard` sell,
 * read from `TraderKinds_Base_*.xml` and the decompiled `StockGenerator_MarketValue`,
 * `StockGenerator_Category`, `StockGenerator_Tag` and `StockGeneratorUtility`
 * (facts only, nothing copied).
 *
 * Outlander post, in XML order: WeaponRanged by market value 3~6, WeaponsMelee
 * 3~4 defs of 1~2, BasicClothing by market value 8~12, Clothing 2~4, Armor 2~4,
 * TechHediff 2~4 defs of one, Artifact 1~4 defs of one. Neolithic post (every
 * generator capped at the Neolithic tech level): WeaponRanged 2~4, WeaponsMelee
 * 2~4 defs of 1~3, BasicClothing 3~9, Clothing 1~3, Artifact 0~3 defs.
 *
 * Draws come after the schema 631 goods, on the post's own stream, so a post
 * stocked before keeps every earlier value. A Core def this game does not
 * represent keeps its weight and yields nothing, as in the caravans. */
export const COMMERCIAL_ARMS_SCHEMA_636=636;
/** Core `BaseMeleeWeapon` defs at the Neolithic tech level (breach axe, club, knife, ikwa, spear). */
const NEOLITHIC_MELEE=new Set(['BreachAxe','Club','Knife','Ikwa','Spear']);
/** Pool entry 20 is Core's Pila (value 109.2), a Neolithic ranged weapon. */
const PILA_INDEX=20;
const PLATE_ARMOR_VALUE=459.8,SIMPLE_HELMET_VALUE=87.52;
const f=Math.fround;
/** Core def order and stuff commonality of the Metallic (and Woody) stuffs. */
const PLATE_STUFFS:readonly (readonly [string,number])[]=Object.freeze([['silver',.05],['gold',.02],['steel',1],['plasteel',.05],['wood',1],['uranium',.05]]);
/** One stuff of a plate armour (Metallic, Woody) or a simple helmet (Metallic)
 * by commonality (`TryRandomElementByWeight`), from one roll in [0,1). */
export function armorStuff636(roll:number,plate:boolean):string {
  const rows=PLATE_STUFFS.filter(([id])=>plate||id!=='wood'),total=rows.reduce((n,[,w])=>f(n+f(w)),0);
  let ticket=f(roll*total);
  for(const [id,w] of rows){ticket=f(ticket-f(w));if(ticket<0)return id;}
  return rows.at(-1)![0];
}
/** The represented item of an Armor pool entry; plate armour and the simple
 * helmet take a stuff drawn with `roll` (no roll drawn for the other entries). */
export function armorPoolItem636(candidate:StockCandidate&{item?:ItemId},roll:()=>number):ItemId|undefined {
  if(candidate.item)return candidate.item;
  if(candidate.value===PLATE_ARMOR_VALUE)return `${armorStuff636(roll(),true)}-plate-armor` as ItemId;
  if(candidate.value===SIMPLE_HELMET_VALUE)return `${armorStuff636(roll(),false)}-simple-helmet` as ItemId;
  return undefined;
}
const postRangedItem=(index:number,version:number):ItemId|undefined=>index===PILA_INDEX?(version>=399?'pila':undefined):rangedItem332(index,version);
let techHediffItems:ReadonlySet<ItemId>|undefined;
const TECH_HEDIFF_ITEMS=():ReadonlySet<ItemId>=>techHediffItems??=new Set<ItemId>([...TECH_HEDIFF_405.filter((i):i is ItemId=>!!i),'death-acidifier' as ItemId]);
let artifactItems:ReadonlySet<string>|undefined;
const ARTIFACT_ITEMS=():ReadonlySet<string>=>artifactItems??=new Set<string>([...PULSER_ITEMS_405,'psychic-shock-lance','psychic-insanity-lance']);
/** Every item a post may stock from this schema: guns, melee weapons, garments,
 * armour, implants and artefacts. */
export function isPostArm636(item:unknown):item is ItemId {
  if(typeof item!=='string'||!Object.hasOwn(ITEM_DEFINITIONS,item))return false;
  return isOrbitalRanged626(item as ItemId)||item==='pila'||isOrbitalMelee631(item)||isOrdinaryApparel279(item)||isOrbitalArmorItem626(item)
    ||TECH_HEDIFF_ITEMS().has(item as ItemId)||ARTIFACT_ITEMS().has(item);
}
/** A good a post may stock or a traveller may carry home, by schema. */
export const isPostGood636=(item:unknown,version:number):item is ItemId=>isPostGood631(item)||version>=COMMERCIAL_ARMS_SCHEMA_636&&isPostArm636(item);
/** The state a unit carries: a weapon or apparel record, or none (implants, pulsers). */
export type PostUnitState636={weapon?:WeaponState;apparel?:ApparelState};
export interface PostUnit636 {item:ItemId;quality?:WeaponQuality}
/** The state a post unit is born with, as the caravans and orbital ships make it. */
export function postUnitState636(item:ItemId,quality:WeaponQuality|undefined,version:number,seed:number,pileId:number):PostUnitState636 {
  const kind=ITEM_DEFINITIONS[item].kind;
  if(kind==='weapon'){
    const condition:WeaponState={quality:quality??'normal',hitPoints:tradeCatalogueEntry(item,version)!.maxHitPoints};
    return {weapon:weaponBecomesArt561(version,item,condition.quality)?{...condition,art561:{inscription391:outsiderArtInscription570(seed,pileId)}}:condition};
  }
  if(kind==='apparel'){
    if(isUtilityApparel416(item)||item==='shield-belt')return {apparel:{...newApparelState(item as ApparelItem,undefined,version),...quality?{quality}:{}}};
    return {apparel:{quality:quality??'normal',...apparelBirthDurability525(item as ApparelItem,version),material:APPAREL[item as ApparelItem].material,corpseWear284:false}};
  }
  return {};
}
/** A unit is stocked only when the game can price, weigh and hold it. */
const stockable=(item:ItemId|undefined,version:number):item is ItemId=>!!item&&Object.hasOwn(ITEM_DEFINITIONS,item)&&tradeCatalogueEntry(item,version)?.playerCanBuy===true&&commercialItemMassGrams(item,version)!==undefined;
/** `StockGenerator_Category` of WeaponsMelee: distinct defs picked uniformly,
 * then `RandomCountOf` items of each, each with its own stuff (derp stuffs left
 * out) and its trader quality (no draw for the club, which has no CompQuality). */
function meleeCategory(state:{rng:number},defs:readonly OrbitalMeleeDef631[],defRange:readonly [number,number],countRange:readonly [number,number],make:(item:string,quality:WeaponQuality|undefined)=>void):void {
  const remaining=[...defs];
  for(let n=integer(state,defRange[0],defRange[1]);n>0&&remaining.length;n--){
    const d=remaining.splice(Math.min(remaining.length-1,Math.floor(random(state)*remaining.length)),1)[0]!;
    const stuffs=meleeStuffs631(d),total=stuffs.reduce((sum,s)=>f(sum+s.weight),0);
    for(let count=integer(state,countRange[0],countRange[1]);count>0;count--){
      let ticket=f(random(state)*total),chosen=stuffs.at(-1)!;
      for(const s of stuffs){ticket=f(ticket-s.weight);if(ticket<0){chosen=s;break;}}
      make(chosen.item,d.quality?traderQuality(state):undefined);
    }
  }
}
/** Schema 639: the Core headgear and robe of the clothing pool that the posts
 * and tribal visitors now stock (same draws): Apparel_TribalHeaddress (pool 2)
 * and Apparel_WarVeil (5) of Fabric, Apparel_WarMask (4) of Woody (wood only),
 * Apparel_HatHood (8) and Apparel_Robe (21) of Fabric or Leathery. All are of
 * the base game (no MayRequire); a stuff this game does not make yields none. */
export const COMMERCIAL_CLOTHING_SCHEMA_639=639;
const POST_CLOTHING_639:Readonly<Partial<Record<number,(roll:number,version:number)=>ItemId|undefined>>>=Object.freeze({
  2:(roll,version)=>{const m=visitorClothingStuff314(roll,true,version);return m?`${m}-tribal-headdress` as ItemId:undefined;},
  4:()=>'wood-war-mask' as ItemId,
  5:(roll,version)=>{const m=visitorClothingStuff314(roll,true,version);return m?`${m}-war-veil` as ItemId:undefined;},
  8:(roll,version)=>{const m=visitorClothingStuff314(roll,false,version);return m?`${m}-hood` as ItemId:undefined;},
  21:(roll,version)=>{const m=visitorClothingStuff314(roll,false,version);return m?`${m}-robe` as ItemId:undefined;},
});
/** `StockGenerator_MarketValue` over the represented clothing pool entries. */
function clothing(state:{rng:number},pool:readonly number[],count:number,version:number,out:PostUnit636[]):void {
  const candidates=pool.map(i=>VISITOR_CLOTHING_POOL[i]!);
  for(let i=0;i<count;i++){
    const candidate=select(state,candidates),index=VISITOR_CLOTHING_POOL.indexOf(candidate),candidate639=version>=COMMERCIAL_CLOTHING_SCHEMA_639?POST_CLOTHING_639[index]:undefined;
    const roll=random(state),quality=traderQuality(state),family=candidate639?undefined:visitorClothingFamily(index,version);
    const material=family?visitorClothingStuff314(roll,family==='tuque',version):undefined;
    const item=candidate639?candidate639(roll,version):material?`${material}-${family}` as ItemId:undefined;
    if(stockable(item,version))out.push({item,quality});
  }
}
function ranged(state:{rng:number},pool:readonly number[],count:number,version:number,out:PostUnit636[]):void {
  const candidates=pool.map(i=>VISITOR_RANGED_POOL[i]!);
  for(let i=0;i<count;i++){
    const candidate=select(state,candidates),quality=traderQuality(state),item=postRangedItem(VISITOR_RANGED_POOL.indexOf(candidate),version);
    if(stockable(item,version))out.push({item,quality});
  }
}
/** The units of state goods a post stocks, one entry per unit, in Core's order. */
export function drawPostArms636(kind:PostKind631,state:{rng:number},version:number):PostUnit636[] {
  const out:PostUnit636[]=[],neolithic=kind==='neolithic';
  const melee=(item:string,quality:WeaponQuality|undefined)=>{if(stockable(item as ItemId,version))out.push({item:item as ItemId,quality:quality??'normal'});};
  if(!neolithic){
    ranged(state,VISITOR_RANGED_POOL.map((_,i)=>i),integer(state,3,6),version,out);
    meleeCategory(state,ORBITAL_MELEE_DEFS_631,[3,4],[1,2],melee);
    clothing(state,BASIC_CLOTHING,integer(state,8,12),version,out);
    clothing(state,ALL_CLOTHING,integer(state,2,4),version,out);
    for(let i=integer(state,2,4);i>0;i--){
      const candidate=select(state,ARMOR_POOL_626),item=armorPoolItem636(candidate,()=>random(state)),quality=traderQuality(state);
      if(stockable(item,version))out.push({item,quality});
    }
    for(const item of orbitalTechHediff338(state,version,[2,4]))if(stockable(item,version))out.push({item});
    for(const item of drawPulserStock405(()=>random(state),1,4,version))if(stockable(item,version))out.push({item});
  }else{
    ranged(state,NEOLITHIC_RANGED,integer(state,2,4),version,out);
    meleeCategory(state,ORBITAL_MELEE_DEFS_631.filter(d=>NEOLITHIC_MELEE.has(d.name)),[2,4],[1,3],melee);
    clothing(state,NEOLITHIC_BASIC_CLOTHING,integer(state,3,9),version,out);
    clothing(state,NEOLITHIC_CLOTHING,integer(state,1,3),version,out);
    for(const item of drawPulserStock405(()=>random(state),0,3,version))if(stockable(item,version))out.push({item});
  }
  return out;
}
/** `Visitor_Neolithic_Standard` WeaponsMelee (one Neolithic def, 0~1 item) and
 * Clothing (0~1, Neolithic), after its ranged weapon, on the visitor's stream. */
export function drawTribalVisitorArms636(state:{rng:number},version:number):PostUnit636[] {
  const out:PostUnit636[]=[];
  meleeCategory(state,ORBITAL_MELEE_DEFS_631.filter(d=>NEOLITHIC_MELEE.has(d.name)),[1,1],[0,1],(item,quality)=>{if(stockable(item as ItemId,version))out.push({item:item as ItemId,quality:quality??'normal'});});
  clothing(state,NEOLITHIC_CLOTHING,integer(state,0,1),version,out);
  return out;
}
