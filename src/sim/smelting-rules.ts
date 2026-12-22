import {isNewMetalKnife502,metalKnifeFacts502} from './metal-knife-content-502.ts';
import {disposalIngredientAllowed,DISPOSAL_INPUTS} from './burn-apparel-rules.ts';
import {validWeaponBiocodeField495} from './weapon-biocoding-495.ts';
import {isOrdnance402,ordnanceHasQuality402} from './ordnance-402.ts';
import {isUtilityApparel416,isPackApparel416} from './utility-apparel-content-416.ts';
import {GUNS_FACTS_342,isGun342} from './guns-342.ts';
import {isLongswordItem270,longswordMaterial270,longswordUnits270} from './longsword-content-270.ts';
import {isSpearItem272,spearMaterial272,spearUnits272} from './spear-content-272.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import {isMaceItem269,maceMaterial269,maceUnits269} from './mace-content-269.ts';
import {SCHEMA_VERSION} from './types.ts';
import { roundYield } from './cooking-statistics.ts';
import { WEAPON_QUALITIES,isWeaponItem,weaponMaxHitPoints,type WeaponItem } from './equipment-rules.ts';
import { pawnBody } from './health-rules.ts';
import type { CookingBill,SmeltFilter } from './cooking-types.ts';
import type { MaterialPile,Pawn } from './types.ts';
import { isSmeltingRecipe,isWiderSmelterInput660,SMELTING_APPAREL_INPUTS267,SMELTING_WEAPONS } from './smelting-content.ts';
import {SPECIAL_FILTERS_SCHEMA_660,specialFiltersAccept660} from './special-filters-660.ts';
import {isApparelItem} from './apparel-rules.ts';
import {APPAREL} from './apparel-definitions.ts';
import {validApparelProvenance284} from './apparel-provenance-284.ts';
import {validStartingApparelColor256} from './starting-apparel-color-256.ts';
import {validActiveApparelColor383} from './apparel-active-color-383.ts';
import {isSmithingApparel267,smithingApparelStuff267,smithingApparelUnits267,type SmithingApparel267} from './smithing-apparel-267.ts';
export { isSmeltingRecipe,SMELTING_WORK_TICKS,SMELTING_MAX_OUTPUT,SMELTING_WEAPONS,SMELTING_APPAREL_INPUTS267,SMELTING_APPAREL_MAX_OUTPUT267,smeltingProduct,type SmeltingRecipe } from './smelting-content.ts';

const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const ORDINARY_SMELT_APPAREL_FIELDS=new Set(['quality','hitPoints','material','forbidden','forced']);
export function validSmeltFilter(value:unknown):value is SmeltFilter {
  if(!record(value)||Object.keys(value).some(k=>!['hpMin','hpMax','qualityMin','qualityMax'].includes(k))
    ||!['hpMin','hpMax','qualityMin','qualityMax'].every(k=>Object.hasOwn(value,k)))return false;
  const min=WEAPON_QUALITIES.indexOf(value.qualityMin as SmeltFilter['qualityMin']),max=WEAPON_QUALITIES.indexOf(value.qualityMax as SmeltFilter['qualityMax']);
  return typeof value.hpMin==='number'&&Number.isInteger(value.hpMin)&&value.hpMin>=0
    &&typeof value.hpMax==='number'&&Number.isInteger(value.hpMax)&&value.hpMax<=100&&value.hpMin<=value.hpMax&&min>=0&&max>=min;
}
/** Core rounds the ratio to hundredths with midpoint-to-even before filtering. */
export function smeltingHitPointsPercent(hitPoints:number,maxHitPoints:number):number {
  const numerator=hitPoints*100,whole=Math.floor(numerator/maxHitPoints),remainder=numerator-whole*maxHitPoints;
  return Math.min(100,Math.max(0,whole+(remainder*2>maxHitPoints||remainder*2===maxHitPoints&&whole%2!==0?1:0)));
}
/** Ownership belongs to the caller: this same filter applies to ground and held stages. */
export function smeltingIngredientAllowed(bill:CookingBill,pile:MaterialPile,version:number=SCHEMA_VERSION):boolean {
  if(!specialFiltersAccept660(bill.refused660,pile))return false;
  // The wider catalogue shares the shape checks of the mixed recipe.
  if((bill.recipe==='smelt-weapon'&&isWeaponItem(pile.item)||bill.recipe==='smelt-apparel'&&isApparelItem(pile.item))&&isWiderSmelterInput660(pile.item))
    return version>=SPECIAL_FILTERS_SCHEMA_660&&smeltingIngredientAllowed({...bill,recipe:'smelt-or-destroy'},pile,version);
  if(bill.recipe==='smelt-or-destroy'){
    // ThingFilter ignores a quality range when the actual Thing has no
    // CompQuality. Its normalized local state may still contain 'normal'.
    const noQuality=isOrdnance402(pile.item)&&!ordnanceHasQuality402(pile.item,version)||isUtilityApparel416(pile.item)&&!isPackApparel416(pile.item);
    return pile.item!=='elephant-tusk'&&disposalIngredientAllowed({...bill,recipe:pile.kind==='weapon'?'destroy-weapon':'destroy-apparel',
      ...noQuality&&validSmeltFilter(bill.smeltFilter)?{smeltFilter:{...bill.smeltFilter,qualityMin:'awful',qualityMax:'legendary'}}:{}},pile);
  }
  if(bill.recipe==='smelt-slag')return materialAllowedForPlayer256(pile)&&pile.item==='slag-steel-chunk'&&pile.kind==='chunk'&&pile.quantity===1&&bill.filters['slag-steel-chunk']===true&&pile.weapon===undefined&&pile.apparel===undefined&&pile.corpse===undefined&&(pile.damage===undefined||Number.isSafeInteger(pile.damage)&&pile.damage>=1&&pile.damage<300);
  if(bill.recipe==='smelt-apparel'){
    if(!validSmeltFilter(bill.smeltFilter)||!materialAllowedForPlayer256(pile)||!isSmithingApparel267(pile.item)||smithingApparelStuff267(pile.item)==='wood'
      ||pile.kind!=='apparel'||pile.quantity!==1||bill.filters[pile.item]!==true||!record(pile.apparel)||pile.weapon!==undefined
      ||pile.apparel.material!==undefined||pile.apparel.forbidden!==undefined||pile.apparel.forced!==undefined)return false;
    const a=pile.apparel,max=APPAREL[pile.item].hitPoints,quality=WEAPON_QUALITIES.indexOf(a.quality);
    if(!Number.isInteger(a.hitPoints)||a.hitPoints<=0||a.hitPoints>max||quality<0)return false;
    for(const key of Object.keys(a)){
      if(ORDINARY_SMELT_APPAREL_FIELDS.has(key)
        ||key==='corpseWear284'&&validApparelProvenance284(a,SCHEMA_VERSION)
        ||key==='birthColor'&&validStartingApparelColor256(a,pile.item,SCHEMA_VERSION)
        ||key==='activeColor383'&&validActiveApparelColor383(a,SCHEMA_VERSION))continue;
      return false;
    }
    const hp=smeltingHitPointsPercent(a.hitPoints,max),filter=bill.smeltFilter;
    return hp>=filter.hpMin&&hp<=filter.hpMax&&quality>=WEAPON_QUALITIES.indexOf(filter.qualityMin)&&quality<=WEAPON_QUALITIES.indexOf(filter.qualityMax);
  }
  if(!isSmeltingRecipe(bill.recipe)||!validSmeltFilter(bill.smeltFilter)||!isWeaponItem(pile.item)||!SMELTING_WEAPONS.includes(pile.item)
    ||pile.kind!=='weapon'||pile.quantity!==1||bill.filters[pile.item]!==true||!record(pile.weapon)
    ||!Object.hasOwn(pile.weapon,'quality')||!Object.hasOwn(pile.weapon,'hitPoints')
    ||Object.keys(pile.weapon).some(k=>!['quality','hitPoints','forbidden','biocode495','art561'].includes(k))||pile.weapon.forbidden!==undefined||!validWeaponBiocodeField495(pile.weapon,SCHEMA_VERSION,pile.item))return false;
  const weapon=pile.weapon,max=weaponMaxHitPoints(pile.item),quality=WEAPON_QUALITIES.indexOf(weapon.quality);
  if(!Number.isInteger(weapon.hitPoints)||weapon.hitPoints<=0||weapon.hitPoints>max||quality<0||!billAllowsWeaponBiocode497(bill.biocodeFilter497,pile))return false;
  const hp=smeltingHitPointsPercent(weapon.hitPoints,max),filter=bill.smeltFilter;
  return hp>=filter.hpMin&&hp<=filter.hpMax&&quality>=WEAPON_QUALITIES.indexOf(filter.qualityMin)&&quality<=WEAPON_QUALITIES.indexOf(filter.qualityMax);
}
export function validSmeltingIngredients(parts:readonly {item:unknown;quantity:number}[],recipe:unknown='smelt-weapon'):boolean {
  if(recipe==='smelt-or-destroy')return parts[0]?.item!=='elephant-tusk'&&parts.length===1&&parts[0]!.quantity===1&&[...DISPOSAL_INPUTS['destroy-weapon'],...DISPOSAL_INPUTS['destroy-apparel']].some(item=>item===parts[0]!.item);
  return parts.length===1&&parts[0]!.quantity===1&&(recipe==='smelt-slag'?parts[0]!.item==='slag-steel-chunk':recipe==='smelt-apparel'?(SMELTING_APPAREL_INPUTS267 as readonly unknown[]).includes(parts[0]!.item):isWeaponItem(parts[0]!.item)&&SMELTING_WEAPONS.includes(parts[0]!.item));
}
/** Smelting has no skill or learning; delivered WorkSpeedGlobal remains neutral. */
export function smeltingSpeed(pawn:Pawn):number {
  const c=pawnBody(pawn).capacities;
  return Math.max(.1,c.manipulation*(.7+.3*Math.min(1,c.sight)));
}
/** Intricate components are excluded before rounding. Even a whole yield draws once. */
export function smeltingYield(item:WeaponItem|SmithingApparel267,random:()=>number):number {
  if(isNewMetalKnife502(item))return roundYield(metalKnifeFacts502(item).units*.25,random);
  if(isSpearItem272(item)){const material=spearMaterial272(item);if(material==='wood')throw Error('Wooden weapon is not smeltable');return roundYield(spearUnits272(material)*.25,random);}
  if(isLongswordItem270(item)){const material=longswordMaterial270(item);if(material==='wood')throw Error('Wooden weapon is not smeltable');return roundYield(longswordUnits270(material)*.25,random);}
  if(isMaceItem269(item)){const material=maceMaterial269(item);if(material==='wood')throw Error('Wooden weapon is not smeltable');return roundYield(maceUnits269(material)*.25,random);}
  if(isSmithingApparel267(item)){
    if(smithingApparelStuff267(item)==='wood')throw Error('Wooden apparel is not smeltable');
    return roundYield(smithingApparelUnits267(item)*.25,random);
  }
  // Schema 342 guns: 25 % of their own steel (GUNS_FACTS_342).
  return roundYield((isGun342(item)?GUNS_FACTS_342[item].steel:item==='bolt-action-rifle'||item==='pump-shotgun'?60:item==='emp-launcher'?75:item==='machine-pistol'?45:30)*.25,random);
}
export function validSmeltingProduct(item:unknown,quantity:unknown,recipe:unknown='smelt-weapon',version:number=SCHEMA_VERSION):boolean {
  if(recipe==='smelt-or-destroy')return version>=433&&Number.isSafeInteger(quantity)&&Number(quantity)>=1&&Number(quantity)<=425&&['steel','plasteel','uranium','silver','gold'].includes(String(item));
  // A carrier may have left part of its load on a stack that was nearly full.
  if(recipe==='smelt-apparel'&&version>=SPECIAL_FILTERS_SCHEMA_660)return Number.isSafeInteger(quantity)&&Number(quantity)>=1&&(['steel','plasteel','uranium'].includes(String(item))?Number(quantity)<=43:['silver','gold'].includes(String(item))&&Number(quantity)<=425);
  if(recipe==='smelt-weapon'&&version>=SPECIAL_FILTERS_SCHEMA_660&&item==='steel')return Number.isSafeInteger(quantity)&&Number(quantity)>=1&&Number(quantity)<=40;
  if(recipe==='smelt-apparel')return Number.isInteger(quantity)&&(['steel','plasteel','uranium'].includes(String(item))?[10,42,43].includes(Number(quantity)):['silver','gold'].includes(String(item))&&[100,425].includes(Number(quantity)));
  if(recipe==='smelt-slag')return item==='steel'&&typeof quantity==='number'&&Number.isInteger(quantity)&&quantity>=1&&quantity<=15;
  // Output can already have deposited a fraction into a partly filled stack.
  // Preserve each old metal/quantity frontier, even with no input left.
  return typeof quantity==='number'&&Number.isInteger(quantity)&&quantity>=1&&(item==='steel'?quantity<=(version>=270?25:19):item==='plasteel'?quantity<=(version>=270?25:version>=269?13:8):version>=269&&(item==='uranium'?quantity<=(version>=270?25:13):(item==='silver'||item==='gold')&&quantity<=(version>=270?250:125)));
}
import {billAllowsWeaponBiocode497} from './bill-weapon-biocode-497.ts';
