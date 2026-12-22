import {APPAREL,isApparelItem} from './apparel-rules.ts';
import {apparelMaximum525,validApparelMaximum525} from './apparel-durability-525.ts';
import {validApparelProvenance284} from './apparel-provenance-284.ts';
import {validStartingApparelColor256} from './starting-apparel-color-256.ts';
import {validActiveApparelColor383} from './apparel-active-color-383.ts';
import {validShieldState396} from './shield-belt-content-396.ts';
import {isUtilityApparel416,validUtilityApparelCharges416} from './utility-apparel-content-416.ts';
import {WEAPON_LABELS,WEAPON_QUALITIES,isWeaponItem,weaponMaxHitPoints,type WeaponItem} from './equipment-rules.ts';
import {CORE_DRUG_ITEMS_395} from './core-drugs-395.ts';
import {pileDamage,pileMaxHp} from './thing-damage-rules.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import {smeltingHitPointsPercent,validSmeltFilter} from './smelting-rules.ts';
import {BURN_APPAREL_INPUTS,isDisposalRecipe,type DisposalRecipe} from './burn-apparel-content.ts';
import type {ProductionIngredient} from './production-recipes.ts';
import type {CookingBill} from './cooking-types.ts';
import {SCHEMA_VERSION,type MaterialPile} from './types.ts';
export {BURN_APPAREL_INPUTS,BURN_APPAREL_WORK_TICKS,isDisposalRecipe,isDisposalRecipe403,isSmelterDisposal,disposalAvailable,disposalStation,type DisposalRecipe} from './burn-apparel-content.ts';
/** Ownership is checked separately for each source/held/placed stage. */
const BURNABLE_APPAREL=new Set(BURN_APPAREL_INPUTS);
const ORDINARY_BURN_FIELDS=new Set(['quality','hitPoints','material','forbidden','forced']);
function burnApparelIngredientAllowed(bill:CookingBill,pile:MaterialPile):boolean {
  if(bill.recipe!=='burn-apparel'||!validSmeltFilter(bill.smeltFilter)||!isApparelItem(pile.item)||!burnable660(pile.item)
    ||!BURNABLE_APPAREL.has(pile.item)||pile.kind!=='apparel'||pile.quantity!==1||bill.filters[pile.item]!==true
    ||!pile.apparel||pile.apparel.forbidden!==undefined)return false;
  const item=pile.item,state=pile.apparel,definition=APPAREL[item],quality=WEAPON_QUALITIES.indexOf(state.quality);
  const utility=isUtilityApparel416(item);
  if(utility&&!validUtilityApparelCharges416(item,state.quality,state.charges416))return false;
  if(!validApparelMaximum525(item,state,SCHEMA_VERSION)||!Number.isInteger(state.hitPoints)||state.hitPoints<=0||state.hitPoints>apparelMaximum525(item,state)||quality<0
    ||state.material!==undefined&&state.material!==definition.material||state.forced!==undefined&&state.forced!==true)return false;
  for(const key of Object.keys(state)){
    if(ORDINARY_BURN_FIELDS.has(key))continue;
    if(key==='corpseWear284'&&validApparelProvenance284(state,SCHEMA_VERSION)
      ||key==='birthColor'&&validStartingApparelColor256(state,pile.item,SCHEMA_VERSION)
      ||key==='activeColor383'&&validActiveApparelColor383(state,SCHEMA_VERSION)
      ||key==='shield396'&&pile.item==='shield-belt'&&validShieldState396(state.shield396,state.quality)
      ||key==='charges416'&&utility||key==='maximum525'&&validApparelMaximum525(item,state,SCHEMA_VERSION))continue;
    return false;
  }
  const hp=smeltingHitPointsPercent(state.hitPoints,apparelMaximum525(item,state)),filter=bill.smeltFilter;
  return hp>=filter.hpMin&&hp<=filter.hpMax&&quality>=WEAPON_QUALITIES.indexOf(filter.qualityMin)&&quality<=WEAPON_QUALITIES.indexOf(filter.qualityMax);
}
const WEAPONS=(Object.keys(WEAPON_LABELS) as WeaponItem[]).filter(item=>item!=='thrumbo-horn');
const FIREPROOF_ORDNANCE=new Set(['doomsday-rocket-launcher','triple-rocket-launcher']);
const BURNABLE_WEAPONS=WEAPONS.filter(item=>item==='short-bow'||item==='recurve-bow'||item==='greatbow'||item==='pila'
  ||item.startsWith('wood-'));
export const DISPOSAL_INPUTS={
  'burn-apparel':BURN_APPAREL_INPUTS,'destroy-apparel':Object.keys(APPAREL) as (keyof typeof APPAREL)[],
  'burn-weapon':BURNABLE_WEAPONS,'destroy-weapon':WEAPONS,
  'burn-drugs':['beer','ambrosia',...CORE_DRUG_ITEMS_395,'penoxycyline'] as const,
} as const;
/** RecipeDef.defaultIngredientFilter. Older bills to burn apparel began with
 * nothing ticked; Core begins with every garment but the two belts. */
export const disposalDefaultAllowed=(recipe:DisposalRecipe,item:string,version:number=SCHEMA_VERSION)=>recipe==='burn-apparel'?version>=SPECIAL_FILTERS_SCHEMA_660&&item!=='shield-belt'&&item!=='smokepop-belt':
  recipe==='destroy-apparel'&&version>=SPECIAL_FILTERS_SCHEMA_660?item!=='orbital-power-beam-targeter'&&item!=='orbital-bombardment-targeter':
  recipe==='burn-drugs'?item!=='penoxycyline'&&item!=='luciferium':recipe!=='destroy-weapon'||!FIREPROOF_ORDNANCE.has(item);

export function disposalIngredientAllowed(bill:CookingBill,pile:MaterialPile):boolean {
  const recipe=bill.recipe;
  if(!specialFiltersAccept660(bill.refused660,pile))return false;
  if(recipe==='burn-apparel')return burnApparelIngredientAllowed(bill,pile);
  if(!isDisposalRecipe(recipe)||!materialAllowedForPlayer256(pile)||!bill.filters[pile.item as ProductionIngredient]
    ||!(DISPOSAL_INPUTS[recipe] as readonly string[]).includes(pile.item)||!validSmeltFilter(bill.smeltFilter))return false;
  if(recipe==='burn-drugs'){
    const max=pileMaxHp(pile),hp=smeltingHitPointsPercent(max-pileDamage(pile),max);
    return pile.quantity>0&&hp>=bill.smeltFilter.hpMin&&hp<=bill.smeltFilter.hpMax;
  }
  const item=pile.item;
  const state=pile.kind==='apparel'&&isApparelItem(item)?pile.apparel:pile.kind==='weapon'&&isWeaponItem(item)?pile.weapon:undefined;
  if(!state||state.forbidden||pile.quantity!==1||!billAllowsWeaponBiocode497(bill.biocodeFilter497,pile))return false;
  if(isApparelItem(item)&&!validApparelMaximum525(item,state,SCHEMA_VERSION))return false;
  const max=isApparelItem(item)?apparelMaximum525(item,pile.apparel):isWeaponItem(item)?weaponMaxHitPoints(item):0;
  const quality=WEAPON_QUALITIES.indexOf(state.quality),filter=bill.smeltFilter;
  const hp=smeltingHitPointsPercent(state.hitPoints,max);
  return hp>=filter.hpMin&&hp<=filter.hpMax&&quality>=WEAPON_QUALITIES.indexOf(filter.qualityMin)&&quality<=WEAPON_QUALITIES.indexOf(filter.qualityMax);
}

export function validDisposalIngredients(recipe:DisposalRecipe,parts:readonly unknown[]):boolean {
  if(!Array.isArray(parts)||parts.length!==1||!parts[0]||typeof parts[0]!=='object'||Array.isArray(parts[0]))return false;
  const part=parts[0] as Record<string,unknown>;return (recipe==='burn-drugs'?Number.isSafeInteger(part.quantity)&&Number(part.quantity)>0:part.quantity===1)
    &&DISPOSAL_INPUTS[recipe].some(item=>item===part.item);
}
import {billAllowsWeaponBiocode497} from './bill-weapon-biocode-497.ts';
import {SPECIAL_FILTERS_SCHEMA_660,burnable660,specialFiltersAccept660} from './special-filters-660.ts';
