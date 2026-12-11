import {materialAllowedForPlayer256} from './material-permission-256.ts';
import type {Cell,MaterialPile,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/** Schema 579: Core `Pawn.Kill` places the corpse, then calls
 * `SetForbiddenIfOutsideHomeArea` unless the body was killed by its hunter,
 * designated for hunting or for slaughter. Forbidden things are then ignored
 * by the colony's haulers (burial included) and by the colony's own animals
 * (`ForbidUtility.CaresAboutForbidden`), never by wild animals. */
export const CORPSE_FORBID_SCHEMA_579=579;
export const corpseForbidActive579=(w:{schemaVersion:unknown}):boolean=>Number(w.schemaVersion)>=CORPSE_FORBID_SCHEMA_579;

function inHomeArea(w:World,cell:Cell):boolean {
 const home=w.home;if(!home?.length)return false;
 const key=cell.z*w.width+cell.x;let lo=0,hi=home.length-1;
 while(lo<=hi){const mid=(lo+hi)>>1,v=home[mid]!;if(v===key)return true;if(v<key)lo=mid+1;else hi=mid-1;}
 return false;
}
/** A corpse just placed on its death cell (or the free cell nearest to it):
 * forbidden there when that cell is outside the home area. The pile is not
 * yet listed, so its permission is written directly. */
export function forbidPlacedCorpse579(w:World,pile:MaterialPile,cell:Cell):void {
 if(!corpseForbidActive579(w)||inHomeArea(w,cell))return;
 (pile as MaterialPile&{forbidden?:true}).forbidden=true;
}
/** `HuntJobUtility.WasKilledByHunter`, the Hunt designation and
 * `ShouldBeSlaughtered`: the colony meant to take this body, which stays allowed. */
export function animalCorpseStaysAllowed579(w:World,a:WildAnimal):boolean {
 return !!w.hunting?.targets.includes(a.id)||a.domestic?.slaughter===true||w.pawns.some(p=>p.hunting?.animalId===a.id);
}
/** Only the colony's own animals care about the player's forbidden things,
 * and not while they are in a mental state (a manhunter). */
export function animalIgnoresForbiddenFood579(w:World,a:WildAnimal,p:MaterialPile):boolean {
 return corpseForbidActive579(w)&&!!a.domestic&&!a.traderCarrier390&&!a.manhunter&&!materialAllowedForPlayer256(p);
}
