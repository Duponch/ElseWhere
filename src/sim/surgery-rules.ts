import {exciseCarcinomaRequestReason460,type ExciseCarcinomaChoice460} from './excise-carcinoma-460.ts';
import {generalRemovalRequestReason459} from './general-removal-459.ts';
import {commonSurgeryRequestReason458,type CommonSurgery458} from './common-surgery-458.ts';
import {workSpeedGlobal361} from './traits.ts';
import { isColonist } from './affiliation.ts';
import type { WeaponQuality } from './equipment-rules.ts';
import { pawnBody } from './health-rules.ts';
import { biologicalYears } from './human-age.ts';
import { partMissing } from './injury-state.ts';
import { curve } from './melee-statistics.ts';
import { SURGERY_INSPIRATION_FACTOR_360,workSpeedInspirationFactor360 } from './inspirations-360.ts';
import { MEDICINES,type MedicineItem } from './medicine-rules.ts';
import { XP_SCALE } from './skills.ts';
import { SURGICAL_LIMBS,isSurgicalLimb } from './surgery-anatomy.ts';
import type { Pawn } from './types.ts';
import {medicalPartAvailable405,organForSite405,type OrganSite405} from './medical-parts-405.ts';
import {prisonBreakActive} from './prison-break-state.ts';
import {artificialPartAvailable273} from './artificial-parts-rules.ts';
import { artificialPartInstallReason,artificialPartRemovalReason273 } from './artificial-parts.ts';
import type { ArtificialPartKind } from './artificial-parts-types.ts';
import { isWithinPart } from './injury-rules.ts';
import {SCHEMA_VERSION} from './types.ts';
import {isTherapeuticCaptiveSurgery280} from './prisoner-surgery-rules-280.ts';

/** Core 1.6.4871 RemoveBodyPart. Request/physical contacts belong to surgery.ts. */
export const SURGERY_PARTS=SURGICAL_LIMBS;
export const SURGERY_WORK=2000;
export const surgeryBaseXp=(workedCoreTicks:number):number=>Math.round(workedCoreTicks*.1*16*XP_SCALE);
export interface SurgeryPatientOptions {version?:number;allowAnesthetic?:true;implant?:ArtificialPartKind;removeArtificial273?:ArtificialPartKind;harvest405?:true;cureScaria425?:true;removePart459?:true;common458?:CommonSurgery458;exciseCarcinoma460?:ExciseCarcinomaChoice460}
export const surgeryWorkFor405=(remove:ArtificialPartKind|undefined,cureScaria425=false,common458?:CommonSurgery458,exciseCarcinoma460?:ExciseCarcinomaChoice460):number=>exciseCarcinoma460?4500:common458==='anesthetize'?0:common458==='euthanize'?500:cureScaria425?4500:remove==='painstopper'?2500:SURGERY_WORK;
const secureCaptive405=(patient:Pawn)=>!!patient.prisoner&&!patient.prisoner.escape&&!prisonBreakActive(patient)&&patient.prisoner.releasedAt===undefined;
function harvestRequestReason405(patient:Pawn,part:unknown,options:SurgeryPatientOptions):string|undefined {
  if((options.version??SCHEMA_VERSION)<405||!organForSite405(part))return 'Cet organe ne peut pas être prélevé.';
  if(!secureCaptive405(patient)&&(!isColonist(patient)||patient.prisoner||patient.visitor||patient.raid||patient.podRescue))return 'Le patient doit être un colon ou un captif détenu.';
  const health=patient.health;
  if(patient.age&&biologicalYears(patient.age)<3||patient.state==='dead'||!health||health.death||health.body!==undefined||partMissing(health,part as OrganSite405))return 'Cet organe est absent ou le patient ne peut pas être opéré.';
  if(health.anesthetic&&!options.allowAnesthetic)return 'Attendre la disparition de l’anesthésie avant une nouvelle demande.';
  return undefined;
}
export function surgeryRequestReason(patient:Pawn,part:unknown,options:SurgeryPatientOptions={}):string|undefined {
  if(options.exciseCarcinoma460)return exciseCarcinomaRequestReason460(patient,part,options.exciseCarcinoma460,options.version??SCHEMA_VERSION,!!options.allowAnesthetic);
  if(options.removePart459)return generalRemovalRequestReason459(patient,part,options.version??SCHEMA_VERSION,!!options.allowAnesthetic);
  if(options.common458!==undefined)return commonSurgeryRequestReason458(patient,part,options.common458,options.version??SCHEMA_VERSION,!!options.allowAnesthetic);
  if(options.cureScaria425){
    if((options.version??SCHEMA_VERSION)<425||part!=='torso')return 'Op\u00e9ration indisponible.';
    if(!isColonist(patient)&&!secureCaptive405(patient)||patient.state==='dead'||!patient.health?.scaria261||patient.health.death)return 'Aucun patient d\u00e9tenu ou colon atteint de scaria.';
    if(patient.state!=='downed')return 'Le patient atteint de scaria doit \u00eatre \u00e0 terre.';
    if(patient.health.anesthetic&&!options.allowAnesthetic)return 'Attendre la disparition de l\u2019anesth\u00e9sie.';
    return;
  }
  if(options.harvest405===true)return harvestRequestReason405(patient,part,options);
  if(options.removeArtificial273!==undefined)return surgeryRemoveRequestReason273(patient,part,options.removeArtificial273,options);
  if(options.implant!==undefined)return surgeryInstallRequestReason(patient,part,options.implant,options);
  if(patient.prisoner){if(!isTherapeuticCaptiveSurgery280(patient,part,{version:options.version??SCHEMA_VERSION}))return 'Ce captif adulte doit être détenu et présenter une infection directement sur ce membre pour cette opération thérapeutique.';}
  else if(!isColonist(patient)||patient.visitor||patient.raid||patient.podRescue)return 'Cette opération est réservée aux colons adultes libres.';
  if(patient.age&&biologicalYears(patient.age)<18)return 'Cette opération est réservée aux adultes.';
  if(patient.state==='dead'||patient.health?.death)return 'Ce colon est décédé.';
  if(!isSurgicalLimb(part))return 'Seuls les bras et jambes infectés peuvent être opérés.';
  const h=patient.health;
  if(!h)return 'Aucune infection présente directement sur ce membre.';
  if(h.body!==undefined||partMissing(h,part))return 'Ce membre est absent ou ne peut pas être opéré.';
  if(h.artificialParts?.some(p=>isWithinPart(p.part,part)))return 'Ce membre contient une prothèse ; son retrait chirurgical n’est pas encore disponible.';
  if(!h.infections?.cases.some(c=>c.part===part))return 'Aucune infection présente directement sur ce membre.';
  if(h.anesthetic&&!options.allowAnesthetic)return 'Attendre la disparition de l’anesthésie avant une nouvelle demande.';
  return undefined;
}

export function surgeryInstallRequestReason(patient:Pawn,part:unknown,implant:unknown,options:Pick<SurgeryPatientOptions,'version'|'allowAnesthetic'>={}):string|undefined {
  const medical=medicalPartAvailable405(implant,options.version??SCHEMA_VERSION);
  if(patient.prisoner){if(!(medical&&secureCaptive405(patient))&&!isTherapeuticCaptiveSurgery280(patient,part,{version:options.version??SCHEMA_VERSION,implant}))return 'Ce captif adulte doit être détenu et la partie sélectionnée doit être réellement manquante pour cette pose thérapeutique.';}
  else if(!isColonist(patient)||patient.visitor||patient.raid||patient.podRescue)return 'Cette opération est réservée aux colons adultes libres.';
  if(patient.age&&biologicalYears(patient.age)<(medical?3:18))return 'Le patient est trop jeune pour cette opération.';
  if(patient.state==='dead'||patient.health?.death)return 'Ce colon est décédé.';
  if(patient.health?.anesthetic&&!options.allowAnesthetic)return 'Attendre la disparition de l’anesthésie avant une nouvelle demande.';
  return artificialPartAvailable273(implant,options.version??SCHEMA_VERSION)?artificialPartInstallReason(patient.health,part,implant,options.version??SCHEMA_VERSION):'Cette prothèse est indisponible dans ce schéma.';
}
export function surgeryRemoveRequestReason273(patient:Pawn,part:unknown,kind:unknown,options:Pick<SurgeryPatientOptions,'version'|'allowAnesthetic'>={}):string|undefined {
  const captiveRemoval=kind==='painstopper'&&(options.version??SCHEMA_VERSION)>=405&&secureCaptive405(patient);
  if(!captiveRemoval&&(!isColonist(patient)||patient.prisoner||patient.visitor||patient.raid||patient.podRescue)||patient.age&&biologicalYears(patient.age)<(kind==='painstopper'?3:18))return 'Le patient ne peut pas recevoir cette opération.';
  if(patient.health?.anesthetic&&!options.allowAnesthetic)return 'Attendre la disparition de l’anesthésie avant une nouvelle demande.';
  return artificialPartRemovalReason273(patient.health,part,kind);
}

/** Actual Glow, not the already transformed tending-light factor. */
export function medicalSurgerySpeed(doctor:Pawn,glow:number):number {
  const c=pawnBody(doctor).capacities;
  return Math.max(.1,(.4+.06*doctor.skills.medicine.level)*c.manipulation*(.3+.7*Math.min(1,c.sight))*curve(glow,[[0,.8],[.3,1]])*workSpeedInspirationFactor360(doctor)*workSpeedGlobal361(doctor));
}
const DOCTOR_CHANCE=[.1,.2,.3,.4,.5,.6,.7,.75,.8,.85,.9,.92,.94,.96,.98,1,1.02,1.04,1.06,1.08,1.1] as const;
export function medicalSurgeryDoctorChance(doctor:Pawn):number {
  const c=pawnBody(doctor).capacities;
  return Math.max(.01,DOCTOR_CHANCE[doctor.skills.medicine.level]!*c.manipulation*(.6+.4*Math.min(1,c.sight)));
}
const BED_QUALITY:Readonly<Record<WeaponQuality,number>>={awful:.9,poor:.95,normal:1,good:1.05,excellent:1.1,masterwork:1.15,legendary:1.3};
export interface SurgeryChanceInput {
  doctor:Pawn;medicine:MedicineItem;medicinePotency?:number;bedQuality?:WeaponQuality;
  /** Core surgeryIgnoreEnvironment: SurgeryOutcomeComp_BedAndRoomQuality does not apply. */
  ignoreEnvironment?:true;
  patientGlow:number;roomCleanliness:number|null;outdoors:boolean;
  /** Definition of the physically used bed, before quality and environment. */
  bedSurgeryFactor?:number;
  /** RemoveBodyPart has 1.2; wooden implantation keeps the Core base 1. */
  recipeFactor?:1|1.2;
  /** Schema 360: the surgeon spends an Inspired_Surgery on this operation. */
  inspired?:boolean;
}
/** Caller supplies the physically used bed and current captures. No topology
 * search, ownership mutation, chance draw or XP in this statistic. */
export function surgerySuccessChance(input:SurgeryChanceInput):number {
  const bed=input.ignoreEnvironment?1:(input.bedSurgeryFactor??1)*BED_QUALITY[input.bedQuality??'normal']*curve(input.patientGlow,[[0,.75],[.5,1]])*(input.outdoors?.85:1);
  const room=input.ignoreEnvironment?1:input.roomCleanliness===null?.6:curve(input.roomCleanliness,[[-5,.6],[0,1],[1,1.1],[5,1.15]]);
  const potency=input.medicinePotency??MEDICINES[input.medicine].potency;
  if(!Number.isFinite(potency)||potency<0||potency>Math.fround(1.6))throw RangeError('Invalid actual surgery medicine potency');
  const medicine=curve(potency,[[0,.7],[1,1],[2,1.3]]);
  return Math.max(0,Math.min(.98,medicalSurgeryDoctorChance(input.doctor)*bed*room*medicine*(input.recipeFactor??1.2)*(input.inspired?SURGERY_INSPIRATION_FACTOR_360:1)));
}
