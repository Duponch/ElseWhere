import {pawnWorldGroup} from './world-map-context.ts';
import type {World} from './types.ts';

/** Someone packing, travelling or unloading: what it carries belongs to the
 * trip and is counted again at departure or arrival. */
export function heldByTravel657(world:World,pawnId:number):boolean {
 return !!pawnWorldGroup(world,pawnId)||!!world.group&&'memberIds'in world.group&&world.group.memberIds.includes(pawnId)
  ||!!world.commercialTrip&&'pawnId'in world.commercialTrip&&world.commercialTrip.pawnId===pawnId||!!world.scout&&'pawnId'in world.scout&&world.scout.pawnId===pawnId;
}
