/** The original Core DoBill dose is still on the ground. Its future bedside
 * does not exist until the collection toil actually completes. */
import {SURGERY_STACK_SOURCE_SCHEMA,isLocatedSurgery475,type SurgeryPickup475} from './surgery-state.ts';
import {appendPileEntries,pileById} from './pile-identity-directory.ts';
import {copyPileCondition} from './pile-condition.ts';
import {markPileContentWrite379} from './ordinary-pile-source-379.ts';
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

/** DoBill owns its whole current source stack, independently of the dose it will take. */
export function validSurgeryPickup475(w:World,doctor:Pawn,patient:Pawn,task:SurgeryPickup475,version=w.schemaVersion as number):boolean {
 const m=task.medicine,pile=pileById(w,m.sourcePileId);
 return version>=475&&(!task.touch476||version>=476)&&task.phase==='pickup'&&task.progress===0&&task.workCore===0&&m.quantity===1&&m.carryPileId===null
  &&!!pile&&pile.kind==='medicine'&&Number.isSafeInteger(pile.quantity)&&(pile.quantity===1||version>=SURGERY_STACK_SOURCE_SCHEMA&&pile.quantity>1)&&pile.owner.type==='ground'&&isMedicine(pile.item)&&pile.item===m.item
  &&materialAllowedForPlayer256(pile)&&medicineAllowed(patient,m.item)&&allowedAreaAllows(w,doctor,pile.owner)
  &&!queuedPileClaimed378(w,pile.id,doctor.id)&&reservedSource(w,pile.id,doctor.id)===0
  &&!(indexedCarriedPiles(w,doctor.id)?.length??w.piles.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===doctor.id))
  &&!w.packed.some(q=>q.owner.type==='pawn'&&q.owner.pawnId===doctor.id);
}

/** The resolved Core mode owns its real contact, after the paid edge ends.
 * The ordinary adjacent tend pickup cannot replace either contract. */
export function processSurgeryPickup475(w:World,doctor:Pawn,patient:Pawn,context:NeedContext):boolean {
 const task=doctor.surgery;if(!task||isLocatedSurgery475(task)||task.collection488||!validSurgeryPickup475(w,doctor,patient,task))return false;
 if(doctor.moveCooldown>0||(doctor.motion?.end??0)>w.tick)return true;
 const pile=pileById(w,task.medicine.sourcePileId)!;
 if(pile.owner.type!=='ground')return false;
 if(task.touch476){
  if(!surgicalDoseTouch476(w,doctor,pile.owner))return approachSurgicalDoseTouch476(w,doctor,pile.owner,context);
 }else if(doctor.x!==pile.owner.x||doctor.z!==pile.owner.z){context.move(pile.owner,true);return true;}
 // A partial take leaves the original identity on the map, with its remaining doses.
 const owner={type:'pawn' as const,pawnId:doctor.id};
 let carryPileId=pile.id;
 if(pile.quantity===task.medicine.quantity)assignPileOwner(pile,owner);
 else {
  if(w.piles.length>=32768||!Number.isSafeInteger(w.nextId+1))return false;
  carryPileId=w.nextId++;
  markPileContentWrite379(pile).quantity-=task.medicine.quantity;
  appendPileEntries(w.piles,{id:carryPileId,kind:pile.kind,item:pile.item,quantity:task.medicine.quantity,owner,...copyPileCondition(pile)});
 }
 const medicine={...task.medicine,carryPileId};
 // GotoThing(A, InteractionCell) resolves the current bed only now. Core
 // chooses its first interaction cell; an unreachable first is not skipped.
 const bed=currentMedicalBed(w,patient,false),spot=bedInteractionCells336(w,patient)?.[0];
 if(!bed||!spot||!allowedAreaAllows(w,doctor,spot)||reservedServiceCells(w,doctor.id).has(spot.z*w.width+spot.x))return false;
 const {touch476:_contact,...located}=task;
 doctor.surgery={...located,bedId:bed.id,spot,phase:'approach',medicine};
 doctor.path=[];doctor.state='moving';context.move(spot,true);
 return true;
}
