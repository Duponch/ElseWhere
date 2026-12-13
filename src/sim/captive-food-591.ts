import {SCHEMA_591} from './schema-591.ts';
import {isAdmittedGuest} from './affiliation.ts';
import {isWildHuman470} from './wild-man-state-470.ts';
import type {Pawn} from './types.ts';

/** ForbidUtility.CaresAboutForbidden and IsForbidden(Thing, Pawn), Core
 * 1.6: a pawn hosted by the player (prisoner, released prisoner, guest) on
 * the player's home map does not care about forbidden marks, and a person
 * without a faction (a wild person) is never refused a Thing by the player's
 * marks (IsForbidden(null faction) is false). JobGiver_GetFood then searches
 * with allowForbidden false, so such an eater still takes forbidden food.
 * The warden's delivery keeps the warden's own rule (WorkGiver_Warden uses
 * the warden as getter): it is not changed here. Colonists are unchanged.
 * Adaptation: Elsewhere's captives live on the colony map, so the home-map
 * condition is not tested. */
export function captiveIgnoresForbidden591(world:{readonly schemaVersion:number},pawn:Pawn):boolean {
 return world.schemaVersion>=SCHEMA_591&&(!!pawn.prisoner||isWildHuman470(pawn)||isAdmittedGuest(pawn));
}
