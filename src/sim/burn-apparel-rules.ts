import {APPAREL,isApparelItem} from './apparel-rules.ts';
import {WEAPON_LABELS,WEAPON_QUALITIES,isWeaponItem,weaponMaxHitPoints,type WeaponItem} from './equipment-rules.ts';
import {CORE_DRUG_ITEMS_395} from './core-drugs-395.ts';
import {pileDamage,pileMaxHp} from './thing-damage-rules.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import {smeltingHitPointsPercent,validSmeltFilter} from './smelting-rules.ts';
import {BURN_APPAREL_INPUTS,isDisposalRecipe,type DisposalRecipe} from './burn-apparel-content.ts';
import type {ProductionIngredient} from './production-recipes.ts';
import type {CookingBill} from './cooking-types.ts';
import type {MaterialPile} from './types.ts';
export {BURN_APPAREL_INPUTS,BURN_APPAREL_WORK_TICKS,isDisposalRecipe,isDisposalRecipe403,isSmelterDisposal,disposalAvailable,disposalStation,type DisposalRecipe} from './burn-apparel-content.ts';
/** Ownership is checked separately for each source/held/placed stage. */
function burnApparelIngredientAllowed(bill:CookingBill,pile:MaterialPile):boolean {
  if(bill.recipe!=='burn-apparel'||!validSmeltFilter(bill.smeltFilter)||!isApparelItem(pile.item)
    ||!BURN_APPAREL_INPUTS.includes(pile.item)||pile.kind!=='apparel'||pile.quantity!==1||bill.filters[pile.item]!==true
    ||!pile.apparel||pile.apparel.forbidden!==undefined)return false;
  const state=pile.apparel,definition=APPAREL[pile.item],quality=WEAPON_QUALITIES.indexOf(state.quality);
  if(Object.keys(state).some(k=>!['quality','hitPoints','material','forbidden','forced'].includes(k))
    ||!Number.isInteger(state.hitPoints)||state.hitPoints<=0||state.hitPoints>definition.hitPoints||quality<0
    ||state.material!==undefined&&state.material!==definition.material||state.forced!==undefined&&state.forced!==true)return false;
  const hp=smeltingHitPointsPercent(state.hitPoints,definition.hitPoints),filter=bill.smeltFilter;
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
export const disposalDefaultAllowed=(recipe:DisposalRecipe,item:string)=>recipe==='burn-apparel'?false:
  recipe==='burn-drugs'?item!=='penoxycyline'&&item!=='luciferium':recipe!=='destroy-weapon'||!FIREPROOF_ORDNANCE.has(item);

export function disposalIngredientAllowed(bill:CookingBill,pile:MaterialPile):boolean {
  const recipe=bill.recipe;
  if(recipe==='burn-apparel')return burnApparelIngredientAllowed(bill,pile);
  if(!isDisposalRecipe(recipe)||!materialAllowedForPlayer256(pile)||!bill.filters[pile.item as ProductionIngredient]
    ||!(DISPOSAL_INPUTS[recipe] as readonly string[]).includes(pile.item)||!validSmeltFilter(bill.smeltFilter))return false;
  if(recipe==='burn-drugs'){
    const max=pileMaxHp(pile),hp=smeltingHitPointsPercent(max-pileDamage(pile),max);
    return pile.quantity>0&&hp>=bill.smeltFilter.hpMin&&hp<=bill.smeltFilter.hpMax;
  }
  const item=pile.item;
  const state=pile.kind==='apparel'&&isApparelItem(item)?pile.apparel:pile.kind==='weapon'&&isWeaponItem(item)?pile.weapon:undefined;
  if(!state||state.forbidden||pile.quantity!==1)return false;
  const max=isApparelItem(item)?APPAREL[item].hitPoints:isWeaponItem(item)?weaponMaxHitPoints(item):0;
  const quality=WEAPON_QUALITIES.indexOf(state.quality),filter=bill.smeltFilter;
  const hp=smeltingHitPointsPercent(state.hitPoints,max);
  return hp>=filter.hpMin&&hp<=filter.hpMax&&quality>=WEAPON_QUALITIES.indexOf(filter.qualityMin)&&quality<=WEAPON_QUALITIES.indexOf(filter.qualityMax);
}

export function validDisposalIngredients(recipe:DisposalRecipe,parts:readonly unknown[]):boolean {
  if(!Array.isArray(parts)||parts.length!==1||!parts[0]||typeof parts[0]!=='object'||Array.isArray(parts[0]))return false;
  const part=parts[0] as Record<string,unknown>;return (recipe==='burn-drugs'?Number.isSafeInteger(part.quantity)&&Number(part.quantity)>0:part.quantity===1)
    &&DISPOSAL_INPUTS[recipe].some(item=>item===part.item);
}
