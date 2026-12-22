/** Schema 658: a hauler loads a person who does not walk to the pod alone, a
 * downed colonist or a prisoner. LoadTransportersJobUtility offers them once
 * no thing is left to carry, to any pawn loading the pods, and
 * JobDriver_HaulToTransporter carries the person in and leaves them as they
 * are (Core 1.6 facts, rewritten here). The carry is the ordinary rescue
 * relationship without a bed (`load658` names the pod). */
import {isColonist} from './affiliation.ts';
import {patientClaimed} from './care-access.ts';
import {medicalWorkRefusal} from './health-rules.ts';
import {updatePawnHealth} from './health.ts';
import {approachLyingPatient580,lyingPatientContacts580} from './lying-patient-pickup-580.ts';
import {preparePartyRelease292} from './party-release-292.ts';
import {carrierOf,markHumanCarrierCandidatesDirty,releaseRescue,rescueClaim,syncPatient} from './rescue-state.ts';
import {cancelToxicVomit256} from './toxic-buildup-256.ts';
import {removePodLoadOrder410,type PodLoadOrder410} from './transport-load-state-410.ts';
import {usablePod410} from './transport-freight-410.ts';
import {boardCarriedPerson643,canFitPodPerson643,carriedPersonPodRefusal643} from './transport-pods-409.ts';
import {planCommandDrops,releaseWork} from './work-release.ts';
import type {NeedContext} from './needs.ts';
import type {Cell,Pawn,Structure,World} from './types.ts';

const same=(a:Cell,b:Cell)=>a.x===b.x&&a.z===b.z;
const touch=(a:Cell,b:Cell)=>Math.abs(a.x-b.x)<=1&&Math.abs(a.z-b.z)<=1;
/** Who has to be carried in: anybody but a free colonist standing up. */
export const carriedPassenger658=(p:Pawn):boolean=>!!p.prisoner||p.state==='downed';
const order=(w:World,patientId:number,podId:number):PodLoadOrder410|undefined=>w.podLoadOrders410?.find(o=>o.kind==='human'&&o.id===patientId&&o.podId===podId);

function carrierRefused(p:Pawn):boolean {
  return !isColonist(p)||!!p.prisoner||!!p.draft||p.state==='dead'||p.state==='downed'||!!p.medicalSleep||!!p.burning||!!p.mental?.crisis||!!medicalWorkRefusal(p);
}
/** What still allows this carry, checked at every step and in a save. */
export function podCarryTarget658(w:World,p:Pawn):{person:Pawn;pod:Structure;line:PodLoadOrder410}|undefined {
  const task=p.rescue;if(task?.load658===undefined||carrierRefused(p))return;
  const person=w.pawns.find(x=>x.id===task.patientId),pod=usablePod410(w,task.load658),line=order(w,task.patientId,task.load658);
  if(!person||!pod||!line||person===p||task.phase==='approach'&&!carriedPassenger658(person)||person.mental?.crisis||carriedPersonPodRefusal643(w,person)
    ||!canFitPodPerson643(w,pod,person)||rescueClaim(w,person.id,p.id))return;
  return {person,pod,line};
}
export function offerPodCarry658(w:World,p:Pawn,line:PodLoadOrder410,reachable:(c:Cell)=>boolean):boolean {
  const person=w.pawns.find(x=>x.id===line.id),pod=usablePod410(w,line.podId);
  if(!person||!pod||person===p||carrierRefused(p)||!carriedPassenger658(person)||person.mental?.crisis||carrierOf(w,person.id)||rescueClaim(w,person.id,p.id)||patientClaimed(w,person.id,p)
    ||carriedPersonPodRefusal643(w,person)||!canFitPodPerson643(w,pod,person)||!reachable(person))return false;
  p.rescue={patientId:person.id,bedId:0,phase:'approach',load658:pod.id};markHumanCarrierCandidatesDirty();
  p.state='moving';p.planCooldown=0;return true;
}
export function reconcilePodCarry658(w:World,p:Pawn):void {if(!podCarryTarget658(w,p))releaseRescue(w,p);}

export function processPodCarry658(w:World,p:Pawn,context:NeedContext):void {
  const target=podCarryTarget658(w,p);if(!target){releaseRescue(w,p);p.path=[];return;}
  const {person,pod,line}=target,task=p.rescue!;
  if(person.health&&!person.health.death&&person.health.tick<w.tick)updatePawnHealth(w,person);
  p.state='moving';
  if(task.phase==='approach'){
    if(lyingPatientContacts580(w,person)){
      const contact=approachLyingPatient580(w,p,person,context);
      if(contact==='unreachable'){releaseRescue(w,p);p.path=[];return;}
      if(contact==='moving')return;
    }else if(!same(p,person)){context.move(person,true);return;}
    if(person.moveCooldown>0||p.moveCooldown>0)return;
    // What a prisoner was doing ends at the pickup, its load stays on the floor.
    if(person.state!=='downed'){
      const drops=planCommandDrops(w,{type:'clear-orders',pawnId:person.id});
      if(!drops||!releaseWork(w,person,drops)){releaseRescue(w,p);p.path=[];return;}
    }
    preparePartyRelease292(w,new Set([person.id]),{finish:w.party292?.active?.organizerId===person.id}).commit();
    person.need=null;delete person.medicalSleep;person.path=[];
    if(person.health)cancelToxicVomit256(person.health);
    task.phase='carry';p.path=[];syncPatient(w,p);
  }
  if((p.motion?.end??0)>w.tick||p.moveCooldown>0){syncPatient(w,p);return;}
  if(!touch(p,pod)){context.move(pod,false);syncPatient(w,p);return;}
  p.path=[];syncPatient(w,p);
  if(boardCarriedPerson643(w,p,pod,person).ok){
    removePodLoadOrder410(w,line);markHumanCarrierCandidatesDirty();
    context.event(`${p.name} charge ${person.name} dans la capsule de transport.`);return;
  }
  releaseRescue(w,p);
}
