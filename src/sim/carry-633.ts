/** Schema 633: a drafted colonist carries a downed person, as Core 1.6 does
 * (FloatMenuOptionProvider_CarryPawn, JobDriver_CarryDownedPawn,
 * FloatMenuOptionProvider_CarryingPawn). The carry is the rescue relationship
 * with no bed (`hold633`): once the person is in the arms, the carrier moves
 * by ordinary tactical orders, then puts the person down or takes them to a
 * chosen bed. Below 633 none of these commands exists. */
import {releaseDraftForOrder346} from './drafted-orders-346.ts';
import {heldPatient633,isHolding633} from './carry-state-633.ts';
import {carrierOf,rescueClaim,syncPatient,releaseRescue,markHumanCarrierCandidatesDirty} from './rescue-state.ts';
import {patientClaimed} from './care-access.ts';
import {approachLyingPatient580,lyingPatientContacts580,lyingPatientPickupAccess580} from './lying-patient-pickup-580.ts';
import {preparePartyRelease292} from './party-release-292.ts';
import {commitMedicalGuest259} from './world-affiliation-259.ts';
import {cancelToxicVomit256} from './toxic-buildup-256.ts';
import {claimLocalActorBed256,captureActorBeds256,localBedClaimAvailable256} from './actor-bed-local-256.ts';
import {allowedAreaAllows} from './allowed-area-state.ts';
import {isColonist,isRescuableVisitor,isAdmittedVisitorGuest,hostileTo} from './affiliation.ts';
import {medicalWorkRefusal} from './health-rules.ts';
import {updatePawnHealth} from './health.ts';
import {captureReason} from './capture.ts';
import {rescueBedPlaces} from './medical-beds.ts';
import {visitorRescueRefusal,wantsRescue} from './rescue.ts';
import {blockedCells,reachableCells,routeToCell,canStopAt,type Reachability} from './pathfinding.ts';
import {clearQueuedOrders} from './player-orders.ts';
import {planCommandDrops,releaseWork} from './work-release.ts';
import {isBedKind} from './bed-kinds.ts';
import type {NeedContext} from './needs.ts';
import type {BedSlot,Cell,CommandResult,Pawn,Structure,World} from './types.ts';

export const CARRY_SCHEMA_633=633;

export type CarryCommand633=
  |{type:'order-carry633';pawnId:number;patientId:number}
  |{type:'order-carried-to-bed633';pawnId:number;bedId:number}
  |{type:'order-drop-carried633';pawnId:number};

const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
function event(world:World,message:string):void {world.events.push({tick:world.tick,type:'command',message});if(world.events.length>80)world.events.shift();}
const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;

/** Core CarryPawn: a drafted pawn able to manipulate. Recovery of a strike or
 * shot, stun and the immediate reactions keep the same refusals as the other
 * drafted services. */
export function carryActorRefusal633(world:World,actor:Pawn):string|undefined {
  if(Number(world.schemaVersion)<CARRY_SCHEMA_633)return 'Porter quelqu’un n’est pas disponible dans cette partie.';
  if(!isColonist(actor)||actor.prisoner||!actor.draft)return 'Mobilisez un colon libre pour porter quelqu’un.';
  const medical=medicalWorkRefusal(actor);if(medical)return medical;
  if(actor.mental?.crisis||actor.burning||actor.flee||actor.bombRefuge||actor.heatRefuge||actor.tactics)return 'Ce colon doit d’abord terminer sa réaction immédiate.';
  if((actor.stun?.untilCore??0)>world.tick*10||actor.melee?.strike||actor.shooting?.stance?.phase==='cooldown')return 'Attendez la fin de l’étourdissement ou de la récupération de combat.';
  if(carrierOf(world,actor.id))return 'Ce colon est transporté.';
  if(actor.interruptedCargo)return 'La cargaison doit être déposée avant de porter quelqu’un.';
}

export function carryReason633(world:World,actor:Pawn,patient:Pawn|undefined):string|undefined {
  const refusal=carryActorRefusal633(world,actor);if(refusal)return refusal;
  if(isHolding633(actor))return `Posez d’abord ${heldPatient633(world,actor)?.name??'la personne portée'}.`;
  if(!patient||patient===actor||patient.state!=='downed'||patient.health?.death)return 'Seule une personne à terre peut être portée.';
  if(patient.cryptosleepHeldAt271!==undefined||patient.shipCryptosleepHeldAt277!==undefined)return 'Cette personne est dans un caisson.';
  if(carrierOf(world,patient.id))return 'Cette personne est déjà portée.';
  if(rescueClaim(world,patient.id,actor.id)||patientClaimed(world,patient.id,actor))return 'Une autre personne a réservé cette cible.';
}

/** The route to the person: its own cell, or a cell touching the bed it lies in. */
export function carryPath633(world:World,actor:Pawn,patient:Pawn,reach:Reachability):Cell[]|null {
  if(lyingPatientContacts580(world,patient))return lyingPatientPickupAccess580(world,actor,patient,reach)?.path??null;
  return canStopAt(world,patient,reach)?routeToCell(world,patient,reach):null;
}

function applyCarry633(world:World,command:{pawnId:number;patientId:number}):CommandResult {
  const actor=world.pawns.find(p=>p.id===command.pawnId),patient=world.pawns.find(p=>p.id===command.patientId);
  if(!actor||!patient)return fail('Colon ou personne introuvable.');
  const reason=carryReason633(world,actor,patient);if(reason)return fail(reason);
  const path=carryPath633(world,actor,patient,reachableCells(world,actor,blockedCells(world),new Set()));
  if(!path)return fail('Cette personne est inaccessible.');
  const drops=planCommandDrops(world,{type:'order-carry633',...command});
  if(!drops||!releaseWork(world,actor,drops))return fail('Pas de place pour déposer la cargaison.');
  clearQueuedOrders(world,actor);delete actor.priorityWork;releaseDraftForOrder346(world,actor);
  actor.rescue={patientId:patient.id,bedId:0,phase:'approach',hold633:true};
  markHumanCarrierCandidatesDirty();
  actor.orders.active='rescue';actor.path=path;actor.state='moving';actor.planCooldown=0;
  return {ok:true};
}

export interface CarriedBedProposal633 {bedId:number;path:Cell[];bedSlot?:BedSlot;capture:boolean}
/** Core CarryingPawn options on a bed: Capture toward a prison bed, else
 * "carry to bed" for a person that is not hostile. */
export function carriedToBedReason633(world:World,actor:Pawn,bed:Structure|undefined,reach?:Reachability):string|CarriedBedProposal633 {
  const patient=heldPatient633(world,actor);
  if(!patient)return 'Ce colon ne porte personne.';
  const refusal=carryActorRefusal633(world,actor);if(refusal)return refusal;
  if(!bed||!isBedKind(bed.kind))return 'Choisissez un lit.';
  const capture=!!bed.prisoner&&!patient.prisoner;
  if(capture){
    const reason=captureReason(world,actor,patient);
    if(reason)return isColonist(patient)?'Un colon s’arrête avec l’ordre d’arrestation, pas en le portant.':reason;
  }else{
    if(patient.prisoner&&!bed.prisoner)return 'Un prisonnier doit aller dans un lit de prison.';
    if(!patient.prisoner&&hostileTo(patient,actor,world))return 'Cette personne est hostile : seul un lit de prison convient.';
    if(patient.state!=='downed')return 'Cette personne s’est relevée : posez-la.';
    if(!wantsRescue(patient,true)||visitorRescueRefusal(world,patient,true))return 'Cette personne ne peut pas être couchée dans ce lit.';
  }
  const owners=Number(world.schemaVersion)>=256?captureActorBeds256(world):undefined;
  const places=rescueBedPlaces(world,bed,patient,actor.id,capture)
    .filter(place=>allowedAreaAllows(world,actor,place.cell)&&localBedClaimAvailable256(world,bed,patient,place.bedSlot,owners))
    .sort((a,b)=>(a.cell.x-patient.x)**2+(a.cell.z-patient.z)**2-(b.cell.x-patient.x)**2-(b.cell.z-patient.z)**2||(a.bedSlot??0)-(b.bedSlot??0));
  if(!places.length)return 'Ce lit est occupé, réservé ou ne convient pas.';
  const map=reach??reachableCells(world,actor,blockedCells(world),new Set());
  for(const place of places){const path=routeToCell(world,place.cell,map);if(path)return {bedId:bed.id,path,capture,...place.bedSlot!==undefined?{bedSlot:place.bedSlot}:{}};}
  return 'Ce lit est inaccessible.';
}
function applyCarriedToBed633(world:World,command:{pawnId:number;bedId:number}):CommandResult {
  const actor=world.pawns.find(p=>p.id===command.pawnId),bed=world.structures.find(s=>s.id===command.bedId);
  if(!actor)return fail('Colon introuvable.');
  const plan=carriedToBedReason633(world,actor,bed);if(typeof plan==='string')return fail(plan);
  const patient=heldPatient633(world,actor)!;
  releaseDraftForOrder346(world,actor);
  // Same rule as a rescue: the accepted destination reserves the bed, except
  // for a capture and for a visitor not yet admitted as a guest.
  if(!bed!.medical&&!plan.capture&&(!isRescuableVisitor(patient)||isAdmittedVisitorGuest(patient)))claimLocalActorBed256(world,patient,bed!,plan.bedSlot);
  actor.rescue={patientId:patient.id,bedId:plan.bedId,phase:'carry',...plan.bedSlot!==undefined?{bedSlot:plan.bedSlot}:{},...plan.capture?{capture:true as const}:{}};
  markHumanCarrierCandidatesDirty();
  actor.orders.active='rescue';actor.path=plan.path;actor.state='moving';actor.planCooldown=0;
  syncPatient(world,actor);
  return {ok:true};
}

function applyDrop633(world:World,command:{pawnId:number}):CommandResult {
  const actor=world.pawns.find(p=>p.id===command.pawnId);
  const patient=actor&&heldPatient633(world,actor);
  if(!actor||!patient)return fail('Ce colon ne porte personne.');
  releaseRescue(world,actor);
  event(world,`${actor.name} pose ${patient.name}.`);
  return {ok:true};
}

export function applyCarryCommand633(world:World,command:CarryCommand633):CommandResult {
  if(Number(world.schemaVersion)<CARRY_SCHEMA_633)return fail('Porter quelqu’un n’est pas disponible dans cette partie.');
  return command.type==='order-carry633'?applyCarry633(world,command)
    :command.type==='order-carried-to-bed633'?applyCarriedToBed633(world,command):applyDrop633(world,command);
}

/** Put an abandoned approach back into an ordinary drafted wait. */
function abandon633(world:World,actor:Pawn):void {
  // Schema 643: the walk to a pod holds the rescue order too.
  const approach=actor.rescue?.phase==='approach'||actor.rescue?.pod643!==undefined;
  releaseRescue(world,actor);
  if(approach){actor.orders.active=null;actor.path=[];actor.state='idle';actor.planCooldown=0;}
}

export function holdBroken633(world:World,actor:Pawn,patient:Pawn|undefined):boolean {
  if(!patient||patient.state==='dead'||patient.health?.death)return true;
  if(!actor.draft||actor.prisoner||!!actor.need||!!medicalWorkRefusal(actor)||!!actor.mental?.crisis||!!actor.burning||!!actor.flee||!!actor.bombRefuge||!!actor.heatRefuge)return true;
  return actor.rescue!.phase==='approach'&&(actor.orders.active!=='rescue'||patient.state!=='downed'||!!rescueClaim(world,patient.id,actor.id)||patientClaimed(world,patient.id,actor));
}

/** Cheap relationship checks of the held person, run with the rescues. A
 * person that recovers while held stays in the arms, as in Core. */
export function reconcileCarry633(world:World,actor:Pawn):void {
  const patient=world.pawns.find(p=>p.id===actor.rescue!.patientId);
  if(holdBroken633(world,actor,patient)){abandon633(world,actor);return;}
  if(actor.rescue!.phase==='carry')syncPatient(world,actor);
}

/** JobDriver_CarryDownedPawn: go to the person, then take it in the arms. */
export function processCarry633(world:World,actor:Pawn,context:NeedContext):void {
  const task=actor.rescue!,patient=world.pawns.find(p=>p.id===task.patientId);
  if(patient?.health&&!patient.health.death&&patient.health.tick<world.tick)updatePawnHealth(world,patient);
  if(holdBroken633(world,actor,patient)){abandon633(world,actor);return;}
  if(!patient||task.phase!=='approach'){syncPatient(world,actor);return;}
  actor.state='moving';
  if(lyingPatientContacts580(world,patient)){
    const contact=approachLyingPatient580(world,actor,patient,context);
    if(contact==='unreachable'){abandon633(world,actor);return;}
    if(contact==='moving')return;
  }else if(!same(actor,patient)){context.move(patient,true);return;}
  if(patient.moveCooldown>0||actor.moveCooldown>0)return;
  // Membership must leave before the pickup changes this person's holder.
  preparePartyRelease292(world,new Set([patient.id]),{finish:world.party292?.active?.organizerId===patient.id}).commit();
  clearQueuedOrders(world,patient);delete patient.priorityWork;
  patient.need=null;delete patient.medicalSleep;patient.path=[];
  // Core CheckMakeTakeeGuest: a visitor that is not hostile becomes a guest.
  if(isRescuableVisitor(patient)&&!visitorRescueRefusal(world,patient,true)){
    patient.visitor!.medicalGuestAt??=world.tick;patient.visitor!.goal=null;commitMedicalGuest259(world,patient);
  }
  if(patient.health)cancelToxicVomit256(patient.health);
  task.phase='carry';actor.orders.active=null;actor.path=[];actor.planCooldown=0;actor.state='idle';
  syncPatient(world,actor);
  event(world,`${actor.name} prend ${patient.name} dans ses bras.`);
}
