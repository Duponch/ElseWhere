import { patientClaimed } from './care-access.ts';
import { humanById379 } from './human-roster-379.ts';
import { medicallyStopped } from './health-rules.ts';
import { cancelToxicVomit256 } from './toxic-buildup-256.ts';
import { carrierOf,markHumanCarrierCandidatesDirty,releaseRescue,syncPatient } from './rescue-state.ts';
import type { NeedContext } from './needs.ts';
import type { Pawn,World } from './types.ts';
import type { VisitorGroup } from './visitor-state.ts';

export function visitorCarryPatient389(w:World,actor:Pawn):Pawn|undefined {
  const task=actor.rescue;
  if(!task?.visitorExit389||!actor.visitor||medicallyStopped(actor)||actor.burning||actor.mental?.crisis)return;
  const patient=humanById379(w.pawns,task.patientId);
  if(!patient||patient===actor||patient.visitor?.group!==actor.visitor.group||patient.state!=='downed'||patient.burning)return;
  const carrier=carrierOf(w,patient.id);
  if(carrier&&(carrier!==actor||task.phase!=='carry'))return;
  return patient;
}

export function reconcileVisitorCarry389(w:World,actor:Pawn):void {
  if(!visitorCarryPatient389(w,actor))releaseRescue(w,actor);
}

export function processVisitorPickup389(w:World,actor:Pawn,g:VisitorGroup,ctx:NeedContext):boolean {
  if(actor.rescue?.visitorExit389&&actor.rescue.phase==='carry')return false;
  if(!actor.rescue){
    if(actor.planCooldown||actor.need||actor.interruptedCargo)return true;
    for(const id of g.members){
      const patient=humanById379(w.pawns,id);
      if(patient?.state!=='downed'||patient.burning||patient.rescue||patientClaimed(w,id,actor)||carrierOf(w,id))continue;
      actor.rescue={patientId:id,bedId:0,phase:'approach',visitorExit389:true};
      markHumanCarrierCandidatesDirty();
      actor.path=[];actor.planCooldown=0;
      break;
    }
  }
  const patient=visitorCarryPatient389(w,actor);
  if(!patient)return false;
  actor.state='moving';
  if(actor.x!==patient.x||actor.z!==patient.z||patient.moveCooldown){
    ctx.move(patient,true);
    return true;
  }
  patient.need=null;delete patient.medicalSleep;patient.path=[];
  if(patient.health)cancelToxicVomit256(patient.health);
  actor.rescue!.phase='carry';actor.path=[];actor.planCooldown=0;
  syncPatient(w,actor);
  ctx.event(`${actor.name} emporte ${patient.name} hors de la carte.`);
  return false;
}
