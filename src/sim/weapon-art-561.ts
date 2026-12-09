import {createArtInscription408} from './art-tales-408.ts';
import {validArtProvenance,type ArtProvenance} from './art-provenance-391.ts';
import {WEAPON_QUALITIES,isWeaponItem,type WeaponState} from './equipment-rules.ts';
import type {MaterialPile,Pawn,World} from './types.ts';

/** Schema 561: Core CompProperties_Art on weapons (BaseWeapons.xml, with the
 * inheritance resolved from the installed definitions). BaseGun carries it,
 * and so do BaseMeleeWeapon_Sharp_Quality and BaseMeleeWeapon_Blunt_Quality,
 * all with minQualityForArtistic Excellent. Bows, the club, the pila,
 * grenades, the smoke launcher, tusk and horn have no art; the rocket
 * launchers have the comp but no quality, so CompQuality.SetQuality never
 * initializes their art. A crafted weapon (GenRecipe.PostProcessProduct:
 * SetQuality, then JustCreatedBy) of Excellent quality or better is art,
 * signed by its crafter. Weapons generated for other factions (context
 * Outsider) are not covered here. */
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
/** Called once, when the crafted weapon is created. The inscription has its
 * own stream (createArtInscription408): the world's random state is not used. */
export function grantWeaponArt561(world:World,crafter:Pawn,pileId:number,item:MaterialPile['item'],weapon:WeaponState):void {
  if(!weaponBecomesArt561(world.schemaVersion,item,weapon.quality))return;
  weapon.art561={authorId:crafter.id,createdAt:world.tick,inscription391:createArtInscription408(world,crafter,pileId)};
}
/** Strict save shape of WeaponState.art561. An imported Core inscription may
 * have no author identity (a weapon made elsewhere); a native one always has. */
export function validWeaponArtField561(weapon:object,version:number,item:unknown,tick:number,nextId?:number):boolean {
  if(!('art561' in weapon))return true;
  const field=Object.getOwnPropertyDescriptor(weapon,'art561'),art=field?.value as ArtProvenance|undefined;
  return !!field?.enumerable&&Object.hasOwn(field,'value')&&weaponBecomesArt561(version,item,(weapon as {quality?:unknown}).quality)
    &&validArtProvenance(art,version,tick,nextId)&&(art.authorId!==undefined||art.inscription391!==undefined);
}
