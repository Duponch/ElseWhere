/** Leaf module (no simulation imports): which weapons carry Core's
 * CompArt, and the art of a weapon generated in the Outsider context. Kept
 * apart so trade stock generators can use it without an import cycle. */
import {WEAPON_QUALITIES,isWeaponItem} from './equipment-rules.ts';
import {VerseRand} from './verse-rand.ts';
import type {ArtInscription391} from './art-provenance-391.ts';

export const WEAPON_ART_SCHEMA_561=561;
const ART_GUNS_561:ReadonlySet<string>=new Set(['revolver','bolt-action-rifle','pump-shotgun','autopistol','machine-pistol','chain-shotgun',
  'heavy-smg','lmg','assault-rifle','sniper-rifle','emp-launcher','charge-rifle','charge-lance','minigun','incendiary-launcher']);
const ART_MELEE_561=/-(knife|gladius|ikwa|breach-axe|mace|longsword|spear)$/;
export const isArtWeapon561=(item:unknown):boolean=>isWeaponItem(item)&&(ART_GUNS_561.has(item)||ART_MELEE_561.test(item));
const EXCELLENT=WEAPON_QUALITIES.indexOf('excellent');
/** CompArt.CanShowArt: the quality alone decides. */
export function weaponBecomesArt561(version:number,item:unknown,quality:unknown):boolean {
  return version>=WEAPON_ART_SCHEMA_561&&isArtWeapon561(item)
    &&WEAPON_QUALITIES.indexOf(quality as (typeof WEAPON_QUALITIES)[number])>=EXCELLENT;
}

/** Schema 570: CompArt.InitializeArt(ArtGenerationContext.Outsider). The
 * outsider branch of TaleManager.GetRandomTaleReferenceForArt is taleless and
 * no author signs it (JustCreatedBy is never called on generated gear). The
 * inscription keeps its own stream, seeded by the world (or a stock plan) and
 * the object; its title is the taleless title of colony art. */
export function outsiderArtInscription570(seed:number,objectId:number):ArtInscription391 {
  const random=new VerseRand((seed^Math.imul(objectId,0x9e3779b1))|0);
  return {title:'Étude de formes',taleRef:{seed:random.range(0,2147483647)}};
}
