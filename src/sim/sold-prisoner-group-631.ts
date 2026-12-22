import {resetMedicalCare660} from './medicine-rules.ts';
import {clearActualGuest259} from './world-affiliation-259.ts';
import {forgetLocalActorBed256} from './actor-bed-local-256.ts';
import type {VisitorGroup} from './visitor-state.ts';
import type {Pawn,World} from './types.ts';

/** Schema 631: Core's Pawn_TraderTracker.AddPawnToStock. The sold prisoner takes the
 * trader's faction (SetFaction), becomes a Slave (kindDef), is noted in `soldPrisoners`
 * (so the caravan does not offer him back, unlike the slaves it brought) and joins the
 * trader's lord (lord.AddPawn): a member of the group who stays near the trader and
 * leaves the map with it. Before 631 a sold prisoner walked out alone (`sold624`); a
 * save in progress keeps that exit. */
export const SCHEMA_SOLD_GROUP_631=631;
/** Most prisoners one caravan takes along; further sales keep the lot 624 exit on foot. */
export const SOLD_PRISONERS_MAX_631=12;

/** Whether this sale can join the group (an imported captive, an unfinished raid or a full caravan cannot). */
export function soldPrisonerJoinsGroup631(w:Pick<World,'schemaVersion'>,p:Pawn,group:VisitorGroup|undefined):group is VisitorGroup {
  return Number(w.schemaVersion)>=SCHEMA_SOLD_GROUP_631&&!!group?.caravan332&&!!p.prisoner&&!p.prisoner.rwsCapture547&&!p.raid&&(group.soldIds631?.length??0)<SOLD_PRISONERS_MAX_631;
}
/** The committed sale: the person is a visitor of the trader's group from now on. */
export function joinSoldPrisonerToGroup631(w:World,p:Pawn,group:VisitorGroup,traderFactionId:number|undefined):void {
  forgetLocalActorBed256(w,p);
  p.bedId=null;
  // True SetGuestStatus(null), then SetFaction(the trader's faction): the dossier is moved, never cloned.
  if(p.worldAffiliation259){
    clearActualGuest259(p);
    p.worldAffiliation259={...p.worldAffiliation259,factionId:traderFactionId??null};
  }else delete p.prisoner;
  p.faction='outlanders';
  // A visitor is cared for at the default policy: the colony's care setting for its prisoner is left behind.
  if(Number(w.schemaVersion)>=660)resetMedicalCare660(p);else p.medicalCare='industrial';
  if(w.foodPolicies[0])p.foodPolicyId=w.foodPolicies[0].id;
  delete p.apparelPolicyId;delete p.apparelAutomation;delete p.nextApparelCheckAt;
  for(const key of Object.keys(p.priorities) as (keyof Pawn['priorities'])[])p.priorities[key]=0;
  p.orders.active=null;p.orders.queue=[];p.jobId=null;
  p.path=[];p.planCooldown=0;
  if(p.state==='sleeping'||p.state==='moving'&&!p.need)p.state='idle';
  if(p.need?.kind==='sleep'){p.need=null;p.state='idle';}
  p.visitor={group:group.id,role:'visitor',phase:group.phase,goal:null,personalFoodIds:[]};
  group.members.push(p.id);
  (group.soldIds631??=[]).push(p.id);
}
