import type {ExciseCarcinomaChoice460} from './excise-carcinoma-460.ts';
import type {CommonSurgery458} from './common-surgery-458.ts';
import type { SurgicalLimb } from './surgery-anatomy.ts';
import type { ArtificialPartKind,ArtificialPartSite } from './artificial-parts-types.ts';
import type { MedicineItem,TendMedicine } from './medicine-rules.ts';
import type { Cell,Pawn,World } from './types.ts';
import type {SurgicalCollection488} from './surgical-collection-488.ts';

export const SURGERY_STACK_SOURCE_SCHEMA=478;

export type SurgicalPart=import('./body-definition.ts').BodyPartId;
export interface SurgicalIngredient {
  pileId:number;item:'wood'|MedicineItem|import('./prosthetic-content-273.ts').ProstheticItem273;quantity:number;
  stage:'source'|'held'|'placed';cell:Cell;
  /** A merged deposit can have a whole-stack physical claim or no claim on the surviving target. */
  claim485?:'none'|'whole';
  corePlaced488?:true;
}
/** Patient intent survives the ordinary work interruption caused by anesthesia. */
export interface SurgeryRequest {part:SurgicalPart;requestedAt:number;implant?:ArtificialPartKind;removeArtificial273?:ArtificialPartKind;harvest405?:true;cureScaria425?:true;removePart459?:true;common458?:CommonSurgery458;exciseCarcinoma460?:ExciseCarcinomaChoice460}
/** One physical medical service. Medicine is owned only before administration. */
export interface LocatedSurgeryTask {
  ledger493?:import('./mixed-surgery-ledger-493.ts').MixedSurgeryLedger493;
  touch476?:never;
  collection488?:SurgicalCollection488;
  patientId:number;part:SurgicalPart;bedId:number;spot:Cell;
  implant?:ArtificialPartKind;removeArtificial273?:ArtificialPartKind;harvest405?:true;cureScaria425?:true;removePart459?:true;common458?:CommonSurgery458;exciseCarcinoma460?:ExciseCarcinomaChoice460;ingredients?:SurgicalIngredient[];
  phase:'pickup'|'approach'|'work';
  medicine?:TendMedicine;
  consumedMedicine?:MedicineItem;
  progress:number;
  /** Actual Core time worked, independent of the dynamic speed multiplier. */
  workCore:number;
}
/** Core DoBill toil 4 has selected one dose and reserved its whole source stack, but has
 * not yet resolved the patient's InteractionCell. Absence is real state:
 * never serialize a future bed/spot simply to satisfy the located driver. */
export interface SurgeryPickup475 {
  ledger493?:never;
  patientId:number;part:SurgicalPart;phase:'pickup';medicine:TendMedicine;
  collection488?:never;
  /** The resolved Core pather mode persists; absence retains 475 OnCell. */
  touch476?:true;
  common458?:CommonSurgery458;removePart459?:true;
  bedId?:never;spot?:never;implant?:never;removeArtificial273?:never;
  harvest405?:never;cureScaria425?:never;exciseCarcinoma460?:never;
  ingredients?:never;consumedMedicine?:never;progress:number;workCore:number;
}
export interface UnlocatedSurgicalCollection488 extends Omit<LocatedSurgeryTask,'bedId'|'spot'|'phase'|'ingredients'|'collection488'> {
  bedId?:never;spot?:never;phase:'pickup';collection488:SurgicalCollection488;
  ingredients:SurgicalIngredient[];
}
export type SurgeryTask=LocatedSurgeryTask|SurgeryPickup475|UnlocatedSurgicalCollection488;
export const isLocatedSurgery475=(task:SurgeryTask):task is LocatedSurgeryTask=>
  task.bedId!==undefined&&task.spot!==undefined;
export type SurgeryCommand={type:'surgery-request';pawnId:number;part:SurgicalLimb}|{type:'surgery-cancel';pawnId:number}
  |{type:'surgery-install';pawnId:number;part:ArtificialPartSite;implant:ArtificialPartKind}
  |{type:'surgery-remove-prosthetic';pawnId:number;part:ArtificialPartSite;implant?:ArtificialPartKind}
  |{type:'surgery-excise-carcinoma';pawnId:number;part:SurgicalPart;conditionId:number}
  |{type:'surgery-remove-part';pawnId:number;part:SurgicalPart}
  |{type:'surgery-common';pawnId:number;part:'torso';operation:CommonSurgery458}
  |{type:'surgery-cure-scaria';pawnId:number;part:'torso'}
  |{type:'surgery-harvest';pawnId:number;part:import('./medical-parts-405.ts').OrganSite405};

/** Release state only; the common work release owns physical cargo drops. */
export function releaseSurgeryState(world:World,doctor:Pawn):void {
  if((doctor.animalCare?.cureScaria425||doctor.animalCare?.operation466)&&doctor.animalCare.consumedMedicine){
    const patient=world.wildlife?.animals.find(a=>a.id===doctor.animalCare!.animalId);
    if(patient&&doctor.animalCare.operation466)delete patient.surgery466;
    if(doctor.animalCare.cureScaria425&&patient?.health?.scaria261)delete patient.health.scaria261.cureRequested425;
  }
  const task=doctor.surgery;
  if(task?.consumedMedicine){const patient=world.pawns.find(p=>p.id===task.patientId);if(patient)delete patient.surgeryRequest;}
  delete doctor.surgery;
}
