import {createArtInscription408} from './art-tales-408.ts';
import {WEAPON_QUALITIES} from './equipment-rules.ts';
import type {Pawn,Structure,World} from './types.ts';

/** Schema 558: Core CompProperties_Art on built furniture
 * (Buildings_Furniture.xml). The bed, double bed, royal bed, dining chair and
 * dresser become art from Excellent quality (minQualityForArtistic).
 * Frame.CompleteConstruction sets the quality, which initializes the art (a
 * tale and its title), then JustCreatedBy signs it with the builder. The
 * sarcophagus (mustBeFullGrave) receives its art at a burial instead, and
 * Outsider-generated furniture is not covered here. */
export const FURNITURE_ART_SCHEMA_558=558;
const FURNITURE_ART_KINDS_558:ReadonlySet<unknown>=new Set(['bed','double-bed','royal-bed','dining-chair','dresser']);
export const isFurnitureArtKind558=(kind:unknown):boolean=>FURNITURE_ART_KINDS_558.has(kind);
const EXCELLENT=WEAPON_QUALITIES.indexOf('excellent');
/** The quality alone decides, as CompArt.CanShowArt reads it. */
export function furnitureBecomesArt558(version:number,kind:unknown,quality:unknown):boolean {
  return version>=FURNITURE_ART_SCHEMA_558&&FURNITURE_ART_KINDS_558.has(kind)
    &&WEAPON_QUALITIES.indexOf(quality as (typeof WEAPON_QUALITIES)[number])>=EXCELLENT;
}
/** Called once when the frame completes. The inscription has its own stream
 * (createArtInscription408): the world's random state is not consumed. */
export function grantFurnitureArt558(world:World,builder:Pawn,built:Structure):void {
  if(!furnitureBecomesArt558(world.schemaVersion,built.kind,built.quality))return;
  built.art={authorId:builder.id,createdAt:world.tick,inscription391:createArtInscription408(world,builder,built.id)};
}
