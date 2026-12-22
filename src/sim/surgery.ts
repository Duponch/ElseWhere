import {recordTale659} from './tales-659.ts';
import {noteOperation652} from './pawn-records-652.ts';
import {resolveExciseCarcinoma460,exciseCarcinomaDoctorSkill460} from './excise-carcinoma-460.ts';
import {notifyBotchedSurgery} from './grudges.ts';
import {generalRemovalOption459,prepareGeneralRemoval459} from './general-removal-459.ts';
import {commitEuthanasia458} from './common-surgery-458.ts';
import {createMedicalRecord} from './injury-state.ts';
import {finishMentalBreak} from './mental-state.ts';
import {planImplantIngredients,gatherImplantIngredient,implantIngredientsReady,consumeImplantAnestheticDose273,consumeImplantIngredients,exciseCarcinomaPotency460,placedSingleSurgicalMedicine485} from './surgery-ingredients.ts';
import {isDoubleBedKind} from './bed-kinds.ts';
import { doubleBedRoles660 } from './bed-slots.ts';
import {isSchema273OrLater} from './schema-compatibility-257.ts';
import {artificialPartAvailable273} from './artificial-parts-rules.ts';
import {notifyOrganViolation405} from './visitor-hostility-384.ts';
import {noteOrganHarvest405} from './harvest-consequences-405.ts';
import {cleanNaturalOrgan405,organHasAilment405,removeArtificialPart273} from './artificial-parts.ts';
import {medicalCivilTick271} from './suspended-human-clock-271.ts';
import { allowedAreaServicesAllowed } from './allowed-area-services.ts';
import { allowedAreaAllows,allowedAreaReason } from './allowed-area-state.ts';
import { workPriority } from './work-types.ts';
import { backgroundWorkRefusal } from './colonist-backgrounds.ts';
import { surgeryRequestReason,medicalSurgerySpeed,surgerySuccessChance,surgeryBaseXp,surgeryWorkFor405 } from './surgery-rules.ts';
import { useInspiration360 } from './inspirations-360.ts';
import { isSurgicalLimb,amputateSurgicalLimb,harvestOrgan405 } from './surgery-anatomy.ts';
import { resolveSurgeryOutcome } from './surgery-outcomes.ts';
import { administerAnesthetic,canAdministerAnesthetic } from './anesthetic.ts';
import { medicalWorkRefusal } from './health-rules.ts';
import { lyingPatient,patientClaimed,bedsideAccess,bedServicePlace339 } from './care-access.ts';
import { rescueBedAvailable } from './medical-beds.ts';
import { carrierOf } from './rescue-state.ts';
import { currentMedicalBed,bedSurgeryFactor } from './hospital-medical-stats.ts';
import { reservedServiceCells } from './service-reservations.ts';
import { canStandAt } from './furniture-travel.ts';
import { medicineTaskValid,reserveMedicalMedicine,pickupMedicalMedicine,consumeMedicine } from './medicine-logistics.ts';
import { medicineAllowed } from './medicine-rules.ts';
import { updatePawnHealth,reconcilePawnHealth,healthRandom } from './health.ts';
import { learnSkill } from './skills.ts';
import { captureCleanliness } from './filth-room.ts';
import { surgeryOutdoors } from './surgery-room.ts';
import { releaseWork } from './work-release.ts';
import { interruptWork } from './interrupted-cargo.ts';
import type { SurgeryCommand,SurgeryTask } from './surgery-state.ts';
import type { Reachability } from './pathfinding.ts';
import type { NeedContext } from './needs.ts';
import type { Cell,CommandResult,Pawn,World } from './types.ts';
import { implantSurgeryReason,implantSurgeryProposal,processImplantSurgery,planSurgeryReturns459,planArtificialRestitution273,commitArtificialRestitution273,reportRestitutionBlocked273 } from './prosthetic-surgery.ts';
import { validImplantTaskRelations } from './surgery-ingredients.ts';
import {isFreeSurgeryDoctor280} from './prisoner-surgery-rules-280.ts';
import { structureById } from './structure-navigation.ts';
import {isLocatedSurgery475} from './surgery-state.ts';
import {processSurgeryPickup475,validSurgeryPickup475} from './surgery-pickup-475.ts';
import {collectionMedicine488,collectionImplant494,medicalCollectionReason488,processMedicalCollection488} from './medical-collection-488.ts';
import {isProstheticItem273} from './prosthetic-content-273.ts';
import {bedInteractionCells336} from './care-access.ts';

const release=(world:World,doctor:Pawn):void=>{if(!releaseWork(world,doctor))interruptWork(world,doctor);};

function processHumanCollection488(world:World,doctor:Pawn,patient:Pawn,task:SurgeryTask,context:NeedContext):boolean {
  const state=task.collection488,placed=task.ingredients;
  const component=world.schemaVersion>=494&&task.ledger493&&isProstheticItem273(task.implant)?task.implant:undefined;
  if(!state||!placed||!task.exciseCarcinoma460&&!component)return false;
  const canUse=component?collectionImplant494(patient,component):collectionMedicine488(patient,true);
  if(medicalCollectionReason488(world,doctor,state,placed,component?3:4,canUse,false,component))return false;
  const interaction=()=>bedInteractionCells336(world,patient)?.[0];
  const result=processMedicalCollection488(world,doctor,state,placed,canUse,context,{
    enterSource:()=>{
      const {bedId:_bed,spot:_spot,touch476:_touch,...unlocated}=doctor.surgery!;
      doctor.surgery={...unlocated,phase:'pickup',collection488:state,ingredients:placed};
    },
    enterPatient:()=>{
      const bed=currentMedicalBed(world,patient,false),spot=interaction();
      if(!bed||!spot||!allowedAreaAllows(world,doctor,spot)||reservedServiceCells(world,doctor.id).has(spot.z*world.width+spot.x))return;
      const {touch476:_touch,...located}=doctor.surgery!;
      doctor.surgery={...located,bedId:bed.id,spot,phase:'approach',collection488:state,ingredients:placed};
      return spot;
    },
    patientSpot:()=>doctor.surgery?.spot,
    currentInteractionCell:interaction,
  });
  if(result.status==='complete')delete doctor.surgery!.collection488;
  return result.status!=='refused';
}
/** Sparse pending requests cost no clinical/topology query on other pawns. */
export function surgeryReason(world:World,doctor:Pawn,patient:Pawn|undefined,accepted=false):string|undefined {
  if(!isFreeSurgeryDoctor280(doctor))return 'Seul un colon libre peut opérer.';
  if(!accepted&&patient){const reason=allowedAreaReason(world,doctor,patient);if(reason)return reason;}
  if(patient?.surgeryRequest?.implant||accepted&&doctor.surgery?.implant)return implantSurgeryReason(world,doctor,patient,accepted);
  const task=accepted?doctor.surgery:undefined;
  const refusal=backgroundWorkRefusal(doctor,'doctor');if(refusal)return refusal;
  if(medicalWorkRefusal(doctor))return medicalWorkRefusal(doctor);
  if(workPriority(doctor,'doctor')===0)return 'Médecin est désactivé.';
  if(doctor.interruptedCargo)return 'Déposer la cargaison avant l’opération.';
  if(!patient||patient===doctor||!patient.surgeryRequest)return 'Aucune demande opératoire valide pour ce patient.';
  const part=patient.surgeryRequest.part;
  const reason=surgeryRequestReason(patient,part,{version:world.schemaVersion,...task?.consumedMedicine?{allowAnesthetic:true as const}:{},...patient.surgeryRequest.removeArtificial273?{removeArtificial273:patient.surgeryRequest.removeArtificial273}:{},...patient.surgeryRequest.harvest405?{harvest405:true as const}:{},...patient.surgeryRequest.cureScaria425?{cureScaria425:true as const}:{},...patient.surgeryRequest.exciseCarcinoma460?{exciseCarcinoma460:patient.surgeryRequest.exciseCarcinoma460}:{},...patient.surgeryRequest.removePart459?{removePart459:true as const}:{},...patient.surgeryRequest.common458?{common458:patient.surgeryRequest.common458}:{}});if(reason)return reason;
  if(task&&(task.part!==part||task.removeArtificial273!==patient.surgeryRequest.removeArtificial273||task.harvest405!==patient.surgeryRequest.harvest405||task.cureScaria425!==patient.surgeryRequest.cureScaria425||task.removePart459!==patient.surgeryRequest.removePart459||task.common458!==patient.surgeryRequest.common458||task.exciseCarcinoma460?.conditionId!==patient.surgeryRequest.exciseCarcinoma460?.conditionId))return 'Le membre demandé a changé.';
  if(patient.surgeryRequest.exciseCarcinoma460&&!exciseCarcinomaDoctorSkill460(doctor))return 'Médecine 10 est requise.';
  if(patient.surgeryRequest.cureScaria425&&doctor.skills.medicine.level<8)return 'Médecine 8 est requise.';
  if(patient.surgeryRequest.removeArtificial273==='painstopper'&&doctor.skills.medicine.level<5)return 'Médecine 5 est requise.';
  if(task?.consumedMedicine&&!medicineAllowed(patient,task.consumedMedicine))return 'Le plafond médical du patient interdit ce médicament.';
  if(!lyingPatient(patient)||carrierOf(world,patient.id))return 'Le patient doit être installé dans un lit.';
  const bed=currentMedicalBed(world,patient,false);
  if(isDoubleBedKind(bed?.kind)&&!doubleBedRoles660(world.schemaVersion))return 'L’opération exige un lit simple : le lit double reste un couchage civil.';
  if(!bed||!rescueBedAvailable(world,bed,patient,doctor.id)||!isDoubleBedKind(bed.kind)&&(patient.x!==bed.x||patient.z!==bed.z)||task&&isLocatedSurgery475(task)&&task.bedId!==bed.id)return 'Le lit du patient n’est plus disponible.';
  if(patientClaimed(world,patient.id,doctor))return 'Le patient est déjà pris en charge.';
  if(task&&isLocatedSurgery475(task)&&(!(bedServicePlace339(world,patient,task.spot)||(Math.abs(task.spot.x-patient.x)+Math.abs(task.spot.z-patient.z)===1&&canStandAt(world,task.spot)))||reservedServiceCells(world,doctor.id).has(task.spot.z*world.width+task.spot.x)))return 'Le chevet n’est plus disponible.';
  return undefined;
}
export function surgeryProposal(world:World,doctor:Pawn,patient:Pawn,reach:Reachability):{task:SurgeryTask;path:Cell[]}|undefined {
  if(patient.surgeryRequest?.implant)return implantSurgeryProposal(world,doctor,patient,reach);
  if(surgeryReason(world,doctor,patient))return;
  const access=bedsideAccess(world,doctor,patient,reach,undefined,false,'interaction');if(!access)return;
  const task:SurgeryTask={patientId:patient.id,part:patient.surgeryRequest!.part,bedId:patient.need!.kind==='sleep'?patient.need!.bedId!:-1,spot:access.spot,phase:'approach',progress:0,workCore:0,...patient.surgeryRequest!.removeArtificial273?{removeArtificial273:patient.surgeryRequest!.removeArtificial273}:{},...patient.surgeryRequest!.harvest405?{harvest405:true as const}:{},...patient.surgeryRequest!.cureScaria425?{cureScaria425:true as const}:{},...patient.surgeryRequest!.exciseCarcinoma460?{exciseCarcinoma460:patient.surgeryRequest!.exciseCarcinoma460}:{},...patient.surgeryRequest!.removePart459?{removePart459:true as const}:{},...patient.surgeryRequest!.common458?{common458:patient.surgeryRequest!.common458}:{}};
  if(task.cureScaria425||task.exciseCarcinoma460){const planned=planImplantIngredients(world,doctor,patient,task.spot,reach);if(!planned)return;task.ingredients=planned.ingredients;task.phase='pickup';return {task,path:planned.path};}
  const path=reserveMedicalMedicine(world,doctor,patient,task,reach,1);if(!path)return;
  return {task,path};
}
export function startSurgery(doctor:Pawn,proposal:{task:SurgeryTask;path:Cell[]}):void {
  doctor.surgery=proposal.task;doctor.path=proposal.path;doctor.state='moving';doctor.planCooldown=0;
}
export function applySurgery(world:World,command:SurgeryCommand):CommandResult {
  const patient=world.pawns.find(p=>p.id===command.pawnId);
  const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
  if(world.schemaVersion<179||!patient)return fail('Patient ou version de partie invalide.');
  if(command.type==='surgery-cancel'){
    // Involuntary drop fallback retains each physical dose once; no refund.
    delete patient.surgeryRequest;
    for(const doctor of world.pawns)if(doctor.surgery?.patientId===patient.id)release(world,doctor);
    patient.planCooldown=0;return {ok:true};
  }
  if(command.type==='surgery-install'&&!artificialPartAvailable273(command.implant,world.schemaVersion))return fail('Cette partie ne permet pas encore la pose de prothèses.');
  if(command.type==='surgery-remove-prosthetic'&&!isSchema273OrLater(world.schemaVersion))return fail('Cette partie ne permet pas le retrait de prothèses.');
  const removed=command.type==='surgery-remove-prosthetic'?patient.health?.artificialParts?.find(p=>p.part===command.part&&(!command.implant? p.kind!=='joywire':p.kind===command.implant))?.kind:undefined;
  if(command.type==='surgery-remove-prosthetic'&&!removed)return fail('Aucune prothèse installée à retirer.');
  const reason=surgeryRequestReason(patient,command.part,{version:world.schemaVersion,...command.type==='surgery-install'?{implant:command.implant}:removed?{removeArtificial273:removed}:command.type==='surgery-harvest'?{harvest405:true as const}:command.type==='surgery-excise-carcinoma'?{exciseCarcinoma460:{conditionId:command.conditionId}}:command.type==='surgery-remove-part'?{removePart459:true as const}:command.type==='surgery-common'?{common458:command.operation}:command.type==='surgery-cure-scaria'?{cureScaria425:true as const}:{}});if(reason)return fail(reason);
  if(patient.surgeryRequest)return fail('Une opération est déjà demandée ; annulez-la pour changer de membre.');
  if(command.type==='surgery-common'||command.type==='surgery-remove-part')patient.health??=createMedicalRecord(world.tick);
  patient.surgeryRequest={part:command.part,requestedAt:world.tick,...command.type==='surgery-install'?{implant:command.implant}:removed?{removeArtificial273:removed}:command.type==='surgery-harvest'?{harvest405:true as const}:command.type==='surgery-excise-carcinoma'?{exciseCarcinoma460:{conditionId:command.conditionId}}:command.type==='surgery-remove-part'?{removePart459:true as const}:command.type==='surgery-common'?{common458:command.operation}:command.type==='surgery-cure-scaria'?{cureScaria425:true as const}:{}};patient.planCooldown=0;
  for(const doctor of world.pawns)if(workPriority(doctor,'doctor')>0)doctor.planCooldown=0;
  return {ok:true};
}
export function reconcileSurgery(world:World):void {
  for(const patient of world.pawns)if(patient.surgeryRequest){
    const administered=world.pawns.some(d=>d.surgery?.patientId===patient.id&&!!d.surgery.consumedMedicine);
    if(surgeryRequestReason(patient,patient.surgeryRequest.part,{version:world.schemaVersion,...administered?{allowAnesthetic:true as const}:{},...patient.surgeryRequest.implant?{implant:patient.surgeryRequest.implant}:{},...patient.surgeryRequest.removeArtificial273?{removeArtificial273:patient.surgeryRequest.removeArtificial273}:{},...patient.surgeryRequest.harvest405?{harvest405:true as const}:{},...patient.surgeryRequest.cureScaria425?{cureScaria425:true as const}:{},...patient.surgeryRequest.exciseCarcinoma460?{exciseCarcinoma460:patient.surgeryRequest.exciseCarcinoma460}:{},...patient.surgeryRequest.removePart459?{removePart459:true as const}:{},...patient.surgeryRequest.common458?{common458:patient.surgeryRequest.common458}:{}}))delete patient.surgeryRequest;
  }
  for(const doctor of world.pawns)if(doctor.surgery){
    const patient=world.pawns.find(p=>p.id===doctor.surgery!.patientId);
    const task=doctor.surgery;
    if(!allowedAreaServicesAllowed(world,doctor)||surgeryReason(world,doctor,patient,true)||!patient
      ||(task.collection488?!!medicalCollectionReason488(world,doctor,task.collection488,task.ingredients!,task.implant?3:4,task.implant&&isProstheticItem273(task.implant)?collectionImplant494(patient,task.implant):collectionMedicine488(patient,true),false,task.implant&&isProstheticItem273(task.implant)?task.implant:undefined)
        :!isLocatedSurgery475(task)?!validSurgeryPickup475(world,doctor,patient,task)
          :task.implant||task.cureScaria425||task.exciseCarcinoma460?!validImplantTaskRelations(world,doctor,patient,task)
            :!task.consumedMedicine&&!(task.ingredients?placedSingleSurgicalMedicine485(world,doctor,patient,task):medicineTaskValid(world,doctor,patient,task,false))))release(world,doctor);
  }
}
export function processSurgery(world:World,doctor:Pawn,context:NeedContext,doctorGlow:()=>number,patientGlow:(cell:Cell)=>number):void {
  if(!allowedAreaServicesAllowed(world,doctor)){release(world,doctor);return;}
  const task=doctor.surgery;if(!task)return;
  if(task.implant&&!task.collection488){processImplantSurgery(world,doctor,context,doctorGlow,patientGlow);return;}
  const patient=world.pawns.find(p=>p.id===task.patientId);
  if(doctor.health&&medicalCivilTick271(doctor.health)<world.tick)updatePawnHealth(world,doctor);
  if(patient?.health&&medicalCivilTick271(patient.health)<world.tick)updatePawnHealth(world,patient);
  if(doctor.surgery!==task)return;
  if(task.collection488){
    if(surgeryReason(world,doctor,patient,true)||!patient||!processHumanCollection488(world,doctor,patient,task,context))release(world,doctor);
    return;
  }
  if(!isLocatedSurgery475(task)){
    if(surgeryReason(world,doctor,patient,true)||!patient||!processSurgeryPickup475(world,doctor,patient,context))release(world,doctor);
    return;
  }
  if(surgeryReason(world,doctor,patient,true)||!patient){release(world,doctor);return;}
  const compound=task.cureScaria425||task.exciseCarcinoma460;
  const placedDose=!compound&&task.ingredients?placedSingleSurgicalMedicine485(world,doctor,patient,task):undefined;
  if(!task.consumedMedicine&&!(compound?validImplantTaskRelations(world,doctor,patient,task):task.ingredients?placedDose:medicineTaskValid(world,doctor,patient,task,false))){release(world,doctor);return;}
  if(compound&&task.ingredients?.some(i=>i.stage!=='placed')){if(!gatherImplantIngredient(world,doctor,task,context))release(world,doctor);return;}
  if(task.phase==='pickup'){pickupMedicalMedicine(world,doctor,task,context);return;}
  if(doctor.moveCooldown>0||(task.common458||task.removePart459||task.exciseCarcinoma460)&&(doctor.motion?.end??0)>world.tick)return;
  if(doctor.x!==task.spot.x||doctor.z!==task.spot.z){context.move(task.spot,true);return;}
  if(!task.consumedMedicine){
    const item=compound?implantIngredientsReady(world,doctor,patient,task):placedDose??(task.medicine?.quantity===1?task.medicine.item:undefined);
    if(!item||!canAdministerAnesthetic(patient.health!)){release(world,doctor);return;}
    if(task.removePart459&&!planSurgeryReturns459(world,doctor,generalRemovalOption459(patient.health,task.part,world.schemaVersion)!.returns)){reportRestitutionBlocked273(world,patient,context);release(world,doctor);return;}
    if((task.removeArtificial273||task.harvest405)&&!planArtificialRestitution273(world,patient,task.part,[],!!task.harvest405,task.removeArtificial273==='painstopper'?'painstopper':undefined)){reportRestitutionBlocked273(world,patient,context);release(world,doctor);return;}
    // All nonrandom guards precede this single clinical/ownership transition.
    if(!administerAnesthetic(patient.health!,()=>healthRandom(world))){release(world,doctor);return;}
    if(compound)consumeImplantAnestheticDose273(world,task);
    else if(placedDose)consumeImplantIngredients(world,task);
    else consumeMedicine(world,task);
    task.consumedMedicine=item;task.phase='work';
    reconcilePawnHealth(world,patient);
    context.event(`${doctor.name} anesthésie ${patient.name} et commence l’opération.`);
  }
  const gained=10*medicalSurgerySpeed(doctor,doctorGlow()),finishing=task.progress+gained>=surgeryWorkFor405(task.removeArtificial273,task.cureScaria425,task.common458,task.exciseCarcinoma460);
  if(finishing&&task.exciseCarcinoma460&&!implantIngredientsReady(world,doctor,patient,task)){release(world,doctor);return;}
  if(task.common458){
    doctor.state='working';doctor.path=[];task.workCore+=10;task.progress+=gained;
    if(!finishing)return;
    learnSkill(doctor.skills.medicine,surgeryBaseXp(task.workCore),doctor);noteOperation652(world,doctor,patient);
    delete patient.surgeryRequest;
    if(task.common458==='euthanize')commitEuthanasia458(world,doctor,patient,context);
    else context.event(`${doctor.name} a anesthésié ${patient.name}.`);
    release(world,doctor);return;
  }
  const restitution=task.removePart459&&finishing?planSurgeryReturns459(world,doctor,generalRemovalOption459(patient.health,task.part,world.schemaVersion)!.returns):(task.removeArtificial273||task.harvest405)&&finishing?planArtificialRestitution273(world,patient,task.part,[],!!task.harvest405,task.removeArtificial273==='painstopper'?'painstopper':undefined):[];if(!restitution){reportRestitutionBlocked273(world,patient,context);return;}
  doctor.state='working';doctor.path=[];task.workCore+=10;task.progress+=gained;
  if(!finishing)return;
  // The actual work-time XP precedes the surgery statistic in Core.
  learnSkill(doctor.skills.medicine,surgeryBaseXp(task.workCore),doctor);noteOperation652(world,doctor,patient);
  const potency=task.exciseCarcinoma460?exciseCarcinomaPotency460(task):undefined;
  if(task.exciseCarcinoma460&&potency===undefined)throw Error('Missing actual complete excision medicine ledger');
  if(task.cureScaria425||task.exciseCarcinoma460)consumeImplantIngredients(world,task);
  const bed=structureById(world,task.bedId)!;
  const capture=captureCleanliness(world);
  const chance=surgerySuccessChance({doctor,...task.exciseCarcinoma460?{recipeFactor:1 as const,medicinePotency:potency}:task.cureScaria425?{recipeFactor:1 as const}:{},medicine:task.consumedMedicine!,bedQuality:bed.quality,bedSurgeryFactor:bedSurgeryFactor(bed,world),patientGlow:patientGlow(bed),roomCleanliness:capture.cleanliness(bed),outdoors:surgeryOutdoors(world,bed,capture),inspired:useInspiration360(world,doctor,'surgery')});
  const outcome=task.exciseCarcinoma460?resolveExciseCarcinoma460(patient.health!,task.part,task.exciseCarcinoma460,chance,()=>healthRandom(world),{nativeScratch382:world.schemaVersion>=382}):resolveSurgeryOutcome(patient.health!,task.part,chance,()=>healthRandom(world),{nativeScratch382:world.schemaVersion>=382,...task.cureScaria425?{wholeBody:true as const}:{}});
  patient.health=outcome.record;
  if(outcome.kind==='fatal460'){patient.health.death={tick:outcome.fatal.atTick,cause:'surgery-failure',carcinoma460:outcome.fatal};
  }else if(outcome.kind==='success'&&task.exciseCarcinoma460){
    // The isolated native RemoveHediff result already removed its exact target.
  }else if(outcome.kind==='success'&&task.cureScaria425){delete patient.health.scaria261;if(patient.mental?.crisis?.kind==='berserk'&&patient.mental.crisis.scaria421)finishMentalBreak(world,patient,false);
  }else if(outcome.kind==='success'&&task.removePart459){
    const prepared=prepareGeneralRemoval459(patient.health,task.part,world.schemaVersion);if(!prepared)throw Error('Actual general removal target changed during surgery');
    patient.health=prepared.record;commitArtificialRestitution273(world,restitution);reconcilePawnHealth(world,patient);
    noteOrganHarvest405(world,doctor,patient,prepared.option.clean,prepared.option.intent==='harvest');
  }else if(outcome.kind==='success'&&task.harvest405){
    const clean=cleanNaturalOrgan405(patient.health,task.part),violation=!organHasAilment405(patient.health,task.part);
    if(!harvestOrgan405(patient.health,task.part))throw Error('Actual organ changed during harvest');
    commitArtificialRestitution273(world,restitution);
    reconcilePawnHealth(world,patient);
    noteOrganHarvest405(world,doctor,patient,clean,violation);
  }else if(outcome.kind==='success'){if(task.removeArtificial273){if(!removeArtificialPart273(patient.health,task.part,task.removeArtificial273))throw Error('Actual artificial root changed during removal');commitArtificialRestitution273(world,restitution);if(task.removeArtificial273==='painstopper')notifyOrganViolation405(world,patient);}else if(isSurgicalLimb(task.part))amputateSurgicalLimb(patient.health,task.part);else throw Error('Invalid legacy amputation target');}
  delete patient.surgeryRequest;
  reconcilePawnHealth(world,patient);
  if(outcome.kind==='minor'||outcome.kind==='catastrophic'||outcome.kind==='ridiculous')notifyBotchedSurgery(world,patient,doctor);
  if(outcome.kind==='success')recordTale659(world,'DidSurgery',[doctor,patient]);
  context.event(outcome.kind==='fatal460'?`L’exérèse de ${patient.name} a provoqué un décès opératoire.`:outcome.kind==='success'?(task.exciseCarcinoma460?`${doctor.name} a retiré le carcinome de ${patient.name}.`:task.removePart459?`${doctor.name} a terminé le retrait chirurgical demandé pour ${patient.name}.`:task.cureScaria425?`${doctor.name} a gu\u00e9ri la scaria de ${patient.name}.`:task.harvest405?`${doctor.name} a prélevé un organe sur ${patient.name}.`:task.removeArtificial273?`${doctor.name} a retiré et récupéré la prothèse de ${patient.name}.`:`${doctor.name} a amputé le membre infecté de ${patient.name}. Des soins postopératoires restent nécessaires.`):`L’opération de ${patient.name} a échoué (${outcome.kind}) ; les lésions nécessitent des soins.`);
  release(world,doctor);
}
