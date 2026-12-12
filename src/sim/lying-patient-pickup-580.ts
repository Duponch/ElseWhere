import {bedInteractionCells336,bedServicePlace339,bedsideAccess,lyingPatient} from './care-access.ts';
import type {NeedContext} from './needs.ts';
import type {Reachability} from './pathfinding.ts';
import type {Cell,Pawn,World} from './types.ts';

/** Schema 580: a downed person lying in a bed can be carried to a casket.
 * Core goes to the patient with PathEndMode.ClosestTouch
 * (JobDriver_CarryToCryptosleepCasket), then lifts it from its bed. The
 * patient's sleeping slot is a bed cell held by its own rest, so before 580
 * the carrier, which went to the patient's very cell, never found a route:
 * "Le patient est inaccessible.". From 580 the carrier stops on a free cell
 * touching the bed, chosen as a feeder chooses it (bedsideAccess 'touch');
 * Elsewhere never stands on a bed, so it does not step onto the slot as Core
 * may. Below 580, or for a patient not lying in a bed, the previous same-cell
 * pickup is kept unchanged. */
export const LYING_PATIENT_PICKUP_SCHEMA_580=580;

/** The bed contact cells of a lying human patient, or undefined (old rule). */
export function lyingPatientContacts580(w:World,patient:Pawn):Cell[]|undefined {
 if(Number(w.schemaVersion)<LYING_PATIENT_PICKUP_SCHEMA_580||!lyingPatient(patient))return;
 return bedInteractionCells336(w,patient);
}
/** Route to the cheapest free contact cell, as one admission decision. */
export function lyingPatientPickupAccess580(w:World,carrier:Pawn,patient:Pawn,reach:Reachability):{spot:Cell;path:Cell[]}|undefined {
 const access=bedsideAccess(w,carrier,patient,reach,undefined,false,'touch');
 return access&&{spot:access.spot,path:access.path};
}
/** Runtime approach of a carrier to a lying patient. The intent's route ends on
 * a contact cell and is followed; a stale or exhausted route is chosen again
 * from the carrier's settled cell. 'contact' leaves the settle wait and the
 * pickup to the caller, exactly as the same-cell rule does. */
export function approachLyingPatient580(w:World,carrier:Pawn,patient:Pawn,context:NeedContext):'contact'|'moving'|'unreachable' {
 if(bedServicePlace339(w,patient,carrier))return 'contact';
 const end=carrier.path.at(-1),cells=bedInteractionCells336(w,patient)??[];
 if(end&&cells.some(c=>c.x===end.x&&c.z===end.z)){context.move(end,true);return 'moving';}
 if(carrier.moveCooldown>0||(carrier.motion?.end??0)>w.tick)return 'moving';
 const reach=context.search();if(!reach)return 'moving';
 const access=lyingPatientPickupAccess580(w,carrier,patient,reach);if(!access)return 'unreachable';
 carrier.path=access.path;if(access.path.length)context.move(access.spot,true);
 return 'moving';
}
