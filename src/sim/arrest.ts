import {recordTale659} from './tales-659.ts';
import {incrementRecord652} from './pawn-records-652.ts';
import {claimLocalActorBed256,captureActorBeds256,localBedClaimAvailable256} from './actor-bed-local-256.ts';
import { allowedAreaAllows,allowedAreaReason } from './allowed-area-state.ts';
import { hostileTo,isColonist,isRescuableVisitor } from './affiliation.ts';
import { arrestAcceptedAutomatically,arrestSuccessChance } from './arrest-rules.ts';
import { planCaptureDrops,completeCapture } from './capture.ts';
import { patientClaimed } from './care-access.ts';
import { scoutOnMapId } from './caravan-trip.ts';
import { commercialOnMapId } from './commercial-trip.ts';
import { groupOnMapMember } from './group-authority.ts';
import { medicalWorkRefusal } from './health-rules.ts';
import { healthRandom,updatePawnHealth } from './health.ts';
import { biologicalYears,legacyHumanAge } from './human-age.ts';
import { rescueBedAvailable,rescueBedPlaces,medicalBedPreference } from './medical-beds.ts';
import { bedSlotCell } from './bed-slots.ts';
import { startBerserk } from './mental-break.ts';
import { resetMentalBreakForArrest } from './mental-state.ts';
import { moodFrozen } from './mood.ts';
import { cancelMelee } from './melee-state.ts';
import { cancelShooting } from './shooting-state.ts';
import { blockedCells,reachableCells,routeToCell,type Reachability } from './pathfinding.ts';
import { clearQueuedOrders } from './player-orders.ts';
import { carrierOf,rescueClaim,syncPatient,markHumanCarrierCandidatesDirty } from './rescue-state.ts';
import { planCommandDrops,releaseWork } from './work-release.ts';
import type { NeedContext } from './needs.ts';
import type { BedSlot,Cell,CommandResult,Pawn,Structure,World } from './types.ts';
import { structureById } from './structure-navigation.ts';
import {releaseDraftForOrder346} from './drafted-orders-346.ts';
import {notifyVisitorDetention384,visitorHostile384} from './visitor-hostility-384.ts';
import {downedGuiltyCapture616} from './guilty-execution-616.ts';

export interface ArrestProposal {patientId:number;bedId:number;path:Cell[];bedSlot?:BedSlot}
/** Where the detainee is laid: the bed, or its reserved place in a double one. */
export const custodyCell660=(bed:Structure,slot:BedSlot|undefined):Cell=>slot===undefined?bed:bedSlotCell(bed,slot)??bed;
const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;
const travelling=(world:World,p:Pawn)=>scoutOnMapId(world)===p.id||commercialOnMapId(world)===p.id||groupOnMapMember(world,p.id);
const settled=(world:World,p:Pawn)=>p.moveCooldown===0&&(p.motion?.end??0)<=world.tick
  &&(p.stun?.untilCore??0)<=world.tick*10&&(p.melee?.strike?.untilCore??0)<=world.tick*10
  &&!(p.shooting?.stance?.phase==='cooldown'&&p.shooting.stance.endsAtCore>world.tick*10);

/** Core FloatMenuOptionProvider_Arrest: normal humans require a drafted
 * actor. The wild-man exception has no local pawn kind in this domain.
 * Schema 616: a downed guilty colonist is captured instead, drafted or not. */
export function arrestTarget384(world:World,actor:Pawn,patient:Pawn):boolean {
 return world.schemaVersion>=384&&actor!==patient&&(!!actor.draft||downedGuiltyCapture616(world,patient))&&!patient.prisoner&&patient.state!=='dead'&&!patient.health?.death
   &&(isColonist(patient)||isRescuableVisitor(patient))&&biologicalYears(patient.age??legacyHumanAge())>=3
   &&!hostileTo(patient,actor,world)&&!hostileTo(patient,{faction:'colony'},world)&&!visitorHostile384(world,patient);
}

/** A forced local service, separate from the historical outlaw Capture. The
 * marker and an actual prisoner during carry are the saved one-shot outcome. */
export function arrestReason(world:World,actor:Pawn,patient:Pawn|undefined,accepted=false):string|undefined {
  if(world.schemaVersion<213)return 'L’arrestation n’est pas disponible dans cette version.';
  if(!world.pawns.includes(actor)||!isColonist(actor)||actor.prisoner)return 'Seul un colon libre peut arrêter.';
  const modern=world.schemaVersion>=384;
  if(!modern&&actor.draft)return 'Démobilisez ce colon avant l’arrestation.';
  const medical=medicalWorkRefusal(actor);if(medical)return medical;
  if(actor.mental?.crisis||actor.burning||actor.flee||actor.collapsePending||world.restRules==='legacy'&&actor.rest===0)return 'Ce colon ne peut pas assurer ce transport.';
  if(actor.visitor||actor.podRescue||actor.raid||actor.tactics||travelling(world,actor)||carrierOf(world,actor.id))return 'Ce colon est déjà engagé dans un autre déplacement.';
  if(actor.interruptedCargo)return 'La cargaison doit être déposée avant l’arrestation.';
  if(modern&&actor.draft&&(actor.bombRefuge||actor.heatRefuge||!accepted&&!settled(world,actor)&&(actor.melee?.strike||actor.shooting?.stance?.phase==='cooldown'||(actor.stun?.untilCore??0)>world.tick*10)))return 'Ce colon doit terminer sa réaction immédiate avant l’arrestation.';
  if(!patient||patient===actor||!world.pawns.includes(patient)||patient.state==='dead'||patient.health?.death
    ||biologicalYears(patient.age??legacyHumanAge())<(modern?3:18))return modern?'Choisissez une personne vivante.':'Choisissez un colon adulte vivant.';
  const carrying=accepted&&actor.rescue?.arrest===true&&actor.rescue.phase==='carry'&&actor.rescue.patientId===patient.id;
  const outsider=modern&&isRescuableVisitor(patient);
  if(!isColonist(patient)&&!outsider)return 'Cette personne ne peut pas être arrêtée.';
  if(!modern&&patient.visitor||patient.podRescue||patient.raid||patient.tactics||patient.surgeryRequest||travelling(world,patient))return 'Cette personne est engagée dans un autre service ou voyage.';
  // An already accepted pre-384 undrafted local crisis order must survive a
  // number-only migration, but cannot be created by a new Core command.
  if(modern&&!actor.draft&&!(accepted&&isColonist(patient)&&(carrying||!!patient.mental?.crisis))&&!downedGuiltyCapture616(world,patient))return 'Mobilisez ce colon avant d’arrêter cette personne.';
  if(carrying){if(!patient.prisoner&&!outsider||patient.mental?.crisis)return 'Le transport ne possède plus son détenu.';}
  else if(patient.prisoner||!modern&&!patient.mental?.crisis)return modern?'Cette personne est déjà détenue.':'Choisissez un colon libre en crise mentale.';
  if(!carrying&&(hostileTo(patient,actor,world)||hostileTo(patient,{faction:'colony'},world)||visitorHostile384(world,patient)))return 'Une personne hostile ne peut pas être arrêtée de cette façon.';
  const areaReason=!carrying?allowedAreaReason(world,actor,patient):undefined;if(areaReason)return areaReason;
  const carrier=carrierOf(world,patient.id);
  if(carrier&&carrier!==actor||rescueClaim(world,patient.id,actor.id)||patientClaimed(world,patient.id,actor))return 'Une autre personne a réservé ce patient.';
  return undefined;
}

export function arrestProposal(world:World,actor:Pawn,patient:Pawn,reach:Reachability):ArrestProposal|undefined {
  if(arrestReason(world,actor,patient))return;
  const path=routeToCell(world,patient,reach);if(!path)return;
  const bedOwners=world.schemaVersion>=256?captureActorBeds256(world):undefined;
  const beds=world.structures.flatMap(b=>rescueBedPlaces(world,b,patient,actor.id,true)
    .filter(place=>allowedAreaAllows(world,actor,place.cell)&&localBedClaimAvailable256(world,b,patient,place.bedSlot,bedOwners)).map(place=>({bed:b,...place})))
    .sort((a,b)=>medicalBedPreference(a.bed)-medicalBedPreference(b.bed)||(a.cell.x-patient.x)**2+(a.cell.z-patient.z)**2-(b.cell.x-patient.x)**2-(b.cell.z-patient.z)**2||a.bed.id-b.bed.id||(a.bedSlot??0)-(b.bedSlot??0));
  for(const {bed,cell,bedSlot} of beds)if(routeToCell(world,cell,reach))return {patientId:patient.id,bedId:bed.id,path,...bedSlot!==undefined?{bedSlot}:{}};
}

export function applyArrest(world:World,command:{pawnId:number;patientId:number;queue:boolean}):CommandResult {
  const actor=world.pawns.find(p=>p.id===command.pawnId),patient=world.pawns.find(p=>p.id===command.patientId);
  const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
  if(!actor||!patient||typeof command.queue!=='boolean')return fail('Colon ou cible introuvable.');
  if(command.queue)return fail('L’arrestation directe ne peut pas encore être ajoutée à une file.');
  const reason=arrestReason(world,actor,patient);if(reason)return fail(reason);
  const proposal=arrestProposal(world,actor,patient,reachableCells(world,actor,blockedCells(world),new Set()));
  if(!proposal)return fail('Il faut un lit de prison libre dans une pièce fermée et un trajet praticable.');
  const drops=planCommandDrops(world,{type:'clear-orders',pawnId:actor.id});
  if(!drops||!releaseWork(world,actor,drops))return fail('Pas de place pour déposer la cargaison avant l’arrestation.');
  clearQueuedOrders(world,actor);delete actor.priorityWork;cancelMelee(actor);cancelShooting(actor);
  if(world.schemaVersion>=384)releaseDraftForOrder346(world,actor);
  actor.rescue={patientId:patient.id,bedId:proposal.bedId,phase:'approach',arrest:true,...proposal.bedSlot!==undefined?{bedSlot:proposal.bedSlot}:{}};
  markHumanCarrierCandidatesDirty();
  actor.path=proposal.path;actor.state='moving';actor.planCooldown=0;actor.orders.active='rescue';
  return {ok:true};
}

export function reconcileArrest(world:World,actor:Pawn):boolean {
  const task=actor.rescue;if(!task?.arrest)return false;
  const patient=world.pawns.find(p=>p.id===task.patientId),bed=structureById(world,task.bedId);
  if(!task.capture&&!task.release&&actor.orders.active==='rescue'&&!arrestReason(world,actor,patient,true)
    &&patient&&bed&&allowedAreaAllows(world,actor,custodyCell660(bed,task.bedSlot))&&rescueBedAvailable(world,bed,patient,actor.id,true,task.bedSlot))return true;
  releaseWork(world,actor);return false;
}

function cancelFutureCombat(world:World,patient:Pawn):void {
  cancelMelee(patient);cancelShooting(patient);
  for(const actor of world.pawns)if(actor!==patient){
    const melee=actor.melee?.order;
    if(melee&&!melee.structure&&melee.targetId===patient.id&&(melee.auto==='draft'||melee.auto==='response')){cancelMelee(actor);actor.path=[];}
    const shot=actor.shooting?.order;
    if(shot?.targetId===patient.id&&(shot.auto?.kind==='draft'||shot.auto?.kind==='response'))cancelShooting(actor);
  }
  for(const s of world.structures)if(s.turret?.targetKey===`pawn:${patient.id}`){s.turret.targetKey=null;s.turret.warmup=null;}
}

export function processArrest(world:World,actor:Pawn,context:NeedContext):void {
  const task=actor.rescue;if(!task?.arrest)return;
  const patient=world.pawns.find(p=>p.id===task.patientId);
  if(patient?.health&&!patient.health.death&&patient.health.tick<world.tick)updatePawnHealth(world,patient);
  if(!reconcileArrest(world,actor)||!patient)return;
  const bed=structureById(world,task.bedId)!;
  if(!settled(world,actor)){syncPatient(world,actor);return;}
  actor.state='moving';
  if(task.phase==='approach'){
    if(!same(actor,patient)){context.move(patient,true);return;}
    if(!settled(world,patient))return;
    // Every temporary/equipped possession is admitted before randomness. A
    // saturated floor postpones the contact without a roll or status change.
    const drops=planCaptureDrops(world,patient);if(!drops)return;
    const visitor=world.schemaVersion>=384&&!!patient.visitor;
    if(visitor)notifyVisitorDetention384(world,patient);
    if(!arrestAcceptedAutomatically(patient,world)&&healthRandom(world)>=arrestSuccessChance(actor)){
      releaseWork(world,actor);
      context.event(`${patient.name} refuse l’arrestation par ${actor.name}.`);
      // Core can replace a non-aggressive crisis by Berserk after refusal. Our
      // starter requires an empty state, so reset only once admission is sure.
      if(patient.state!=='downed'&&patient.state!=='sleeping'&&!moodFrozen(patient)&&!carrierOf(world,patient.id)&&!visitorHostile384(world,patient)){
        resetMentalBreakForArrest(patient);startBerserk(world,patient);
      }
      return;
    }
    // Core keeps the foreign person in their faction until the deposit;
    // the accepted carry, rather than a new roll at each tick, owns custody.
    if(visitor){if(!releaseWork(world,patient,drops,true))return;}
    else if(!completeCapture(world,patient,drops))return;
    resetMentalBreakForArrest(patient);cancelFutureCombat(world,patient);delete patient.hostilityResponse;
    task.phase='carry';actor.path=[];actor.planCooldown=0;syncPatient(world,actor);
    incrementRecord652(world,actor,'PeopleCaptured');recordTale659(world,'Captured',[actor,patient]);
    context.event(`${actor.name} arrête ${patient.name} et le porte vers la prison.`);
  }
  const target=custodyCell660(bed,task.bedSlot);
  if(!same(actor,target)){context.move(target,true);syncPatient(world,actor);return;}
  if(world.schemaVersion>=384&&patient.visitor&&!completeCapture(world,patient))return;
  delete actor.rescue;actor.orders.active=null;actor.path=[];actor.state='idle';actor.planCooldown=0;
  patient.motion=null;patient.moveCooldown=0;if(!bed.medical)claimLocalActorBed256(world,patient,bed,task.bedSlot);
  if(patient.state==='downed')patient.need={kind:'sleep',phase:'sleep',bedId:bed.id,target:{x:target.x,z:target.z}};
  else {patient.need=null;patient.state='idle';patient.planCooldown=0;patient.needCooldown=0;}
  context.event(`${actor.name} a installé ${patient.name} dans un lit de prison${bed.medical?' médical':''}.`);
}
