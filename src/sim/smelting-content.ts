import {NEW_METAL_KNIFE_ITEMS_502,isNewMetalKnife502,metalKnifeMaterial502} from './metal-knife-content-502.ts';
import {LONGSWORD_ITEMS_270,isLongswordItem270,longswordMaterial270} from './longsword-content-270.ts';
import {SPEAR_ITEMS_272,isSpearItem272,spearMaterial272} from './spear-content-272.ts';
import { WEAPON_LABELS,type WeaponItem } from './equipment-rules.ts';
import {APPAREL,type ApparelItem} from './apparel-definitions.ts';
import {smeltCosts433} from './smelt-or-destroy-content-433.ts';
import {MACE_ITEMS_269,isMaceItem269,maceMaterial269} from './mace-content-269.ts';
import {SMITHING_APPAREL_ITEMS267,isSmithingApparel267,smithingApparelStuff267,type SmithingApparel267,type ArmorMetal267} from './smithing-apparel-267.ts';

/** Recipe declarations must not load pawn health or learning during initialization. */
export type SmeltingRecipe='smelt-or-destroy'|'smelt-weapon'|'smelt-slag'|'smelt-apparel';
export const SMELTING_WORK_TICKS=160;
export const SMELTING_MAX_OUTPUT=250;
const FIRST_SMELTING_WEAPONS:readonly WeaponItem[]=Object.freeze([...NEW_METAL_KNIFE_ITEMS_502,'revolver','bolt-action-rifle','emp-launcher','pump-shotgun','autopistol','machine-pistol','chain-shotgun','heavy-smg','lmg','assault-rifle','sniper-rifle','plasteel-knife',...MACE_ITEMS_269.filter(item=>maceMaterial269(item)!=='wood'),...LONGSWORD_ITEMS_270.filter(item=>longswordMaterial270(item)!=='wood'),...SPEAR_ITEMS_272.filter(item=>spearMaterial272(item)!=='wood')]);
const FIRST_SMELTING_APPAREL=Object.freeze(SMITHING_APPAREL_ITEMS267.filter(item=>smithingApparelStuff267(item)!=='wood'));
/** Schema 660: Thing.Smeltable for the whole catalogue. The first lists knew
 * one metal per object; flak, power armor, belts, launchers, charge guns and
 * grenades also melt, some into two metals. */
export const SMELTING_WEAPONS:readonly WeaponItem[]=Object.freeze([...FIRST_SMELTING_WEAPONS,
  ...(Object.keys(WEAPON_LABELS) as WeaponItem[]).filter(item=>!FIRST_SMELTING_WEAPONS.includes(item)&&smeltCosts433(item)!==undefined)]);
export const SMELTING_APPAREL_INPUTS267:readonly ApparelItem[]=Object.freeze([...FIRST_SMELTING_APPAREL,
  ...(Object.keys(APPAREL) as ApparelItem[]).filter(item=>!(FIRST_SMELTING_APPAREL as readonly string[]).includes(item)&&smeltCosts433(item)!==undefined)]);
const firstSmelterInputs:ReadonlySet<unknown>=new Set<unknown>([...FIRST_SMELTING_WEAPONS,...FIRST_SMELTING_APPAREL]);
const smelterInputs:ReadonlySet<unknown>=new Set<unknown>([...SMELTING_WEAPONS,...SMELTING_APPAREL_INPUTS267]);
export const isWiderSmelterInput660=(item:unknown):boolean=>smelterInputs.has(item)&&!firstSmelterInputs.has(item);
export const SMELTING_APPAREL_MAX_OUTPUT267=425;
export const isSmeltingRecipe=(value:unknown):value is SmeltingRecipe=>value==='smelt-or-destroy'||value==='smelt-weapon'||value==='smelt-slag'||value==='smelt-apparel';
export const smeltingProduct=(item:WeaponItem|SmithingApparel267):ArmorMetal267=>{
 if(isWiderSmelterInput660(item))return smeltCosts433(item)![0]!.item;
 if(isNewMetalKnife502(item))return metalKnifeMaterial502(item);
 if(isSmithingApparel267(item)){const stuff=smithingApparelStuff267(item);if(stuff==='wood')throw Error('Wooden apparel is not smeltable');return stuff;}
 if(isSpearItem272(item)){const stuff=spearMaterial272(item);if(stuff==='wood')throw Error('Wooden weapon is not smeltable');return stuff;}
 if(isLongswordItem270(item)){const stuff=longswordMaterial270(item);if(stuff==='wood')throw Error('Wooden weapon is not smeltable');return stuff;}
 if(isMaceItem269(item)){const stuff=maceMaterial269(item);if(stuff==='wood')throw Error('Wooden weapon is not smeltable');return stuff;}
 return item==='plasteel-knife'?'plasteel':'steel';
};
