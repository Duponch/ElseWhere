/** The original Core DoBill dose is still on the ground. Its future bedside
 * does not exist until the collection toil actually completes. */
import {isLocatedSurgery475,type SurgeryPickup475} from './surgery-state.ts';
import {pileById} from './pile-identity-directory.ts';
import {assignPileOwner,indexedCarriedPiles} from './pile-index.ts';
import {materialAllowedForPlayer256} from './material-permission-256.ts';
import {allowedAreaAllows} from './allowed-area-state.ts';
import {isMedicine,medicineAllowed} from './medicine-rules.ts';
import {queuedPileClaimed378,reservedSource} from './materials.ts';
import {bedInteractionCells336} from './care-access.ts';
import {currentMedicalBed} from './hospital-medical-stats.ts';
import {reservedServiceCells} from './service-reservations.ts';
import type {NeedContext} from './needs.ts';
import type {Pawn,World} from './types.ts';
import {surgicalDoseTouch476,approachSurgicalDoseTouch476} from './surgery-touch-476.ts';

/** Quantity one carries the Core exclusive whole-pile reservation exactly;
 * a merged stack, another claimant or any cargo makes the proof invalid. */
export function validSurgeryPickup475(w:World,doctor:Pawn,patient:Pawn,task:SurgeryPickup475):boolean {
 const m=task.medicine,pile=pileById(w,m.sourcePileId);
 return w.schemaVersion>=475&&(!task.touch476||w.schemaVersion>=476)&&task.phase==='pickup'&&task.progress===0&&task.workCore===0&&m.quantity===1&&m.carryPileId===null
  &&!!pile&&pile.kind==='medicine'&&pile.quantity===1&&pile.owner.type==='ground'&&isMedicine(pile.item)&&pile.item===m.item
  &&materialAllowedForPlayer256(pile)&&medicineAllowed(patient,m.item)&&allowedAreaAllows(w,doctor,pile.owner)
  &&!queuedPileClaimed378(w,pile.id,doctor.id)&&reservedSource(w,pile.id,doctor.id)===0
  &&!(indexedCarriedPiles(w,doctor.id)?.length??w.piles.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===doctor.id))
  &&!w.packed.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===doctor.id);
}

/** The resolved Core mode owns its real contact, after the paid edge ends.
 * The ordinary adjacent tend pickup cannot replace either contract. */
export function processSurgeryPickup475(w:World,doctor:Pawn,patient:Pawn,context:NeedContext):boolean {
 const task=doctor.surgery;if(!task||isLocatedSurgery475(task)||!validSurgeryPickup475(w,doctor,patient,task))return false;
 if(doctor.moveCooldown>0||(doctor.motion?.end??0)>w.tick)return true;
 const pile=pileById(w,task.medicine.sourcePileId)!;
 if(pile.owner.type!=='ground')return false;
 if(task.touch476){
  if(!surgicalDoseTouch476(w,doctor,pile.owner))return approachSurgicalDoseTouch476(w,doctor,pile.owner,context);
 }else if(doctor.x!==pile.owner.x||doctor.z!==pile.owner.z){context.move(pile.owner,true);return true;}
 // Toil 5 takes this actual identity. No health write or medicine consumption.
 assignPileOwner(pile,{type:'pawn',pawnId:doctor.id});
 const medicine={...task.medicine,carryPileId:pile.id};
 // GotoThing(A, InteractionCell) resolves the current bed only now. Core
 // chooses its first interaction cell; an unreachable first is not skipped.
 const bed=currentMedicalBed(w,patient,false),spot=bedInteractionCells336(w,patient)?.[0];
 if(!bed||!spot||!allowedAreaAllows(w,doctor,spot)||reservedServiceCells(w,doctor.id).has(spot.z*w.width+spot.x))return false;
 const {touch476:_contact,...located}=task;
 doctor.surgery={...located,bedId:bed.id,spot,phase:'approach',medicine};
 doctor.path=[];doctor.state='moving';context.move(spot,true);
 return true;
}
