/** Schema 616: executing a guilty colonist, read from RimWorld 1.6 Core.
 *
 * - CharacterCardUtility: a guilty free colonist (Pawn_GuiltTracker.IsGuilty,
 *   IsFreeColonist, not a quest lodger) has an « Exécuter » toggle on its Bio
 *   card. It flips Pawn_GuiltTracker.awaitingExecution (saved, false by
 *   default) and sends MessageColonistMarkedForExecution when it is set.
 * - Pawn_GuiltTracker.GuiltTrackerTickInterval clears awaitingExecution once
 *   the pawn is innocent again: here the mark lives on guilt613 and goes with
 *   it (guilt-613.ts expireGuilt613).
 * - WorkGiver_ExecuteGuiltyColonist (Warden, priorityInType 110 like
 *   DoExecution, Manipulation): PotentialWorkThingsGlobal is the map's free
 *   colonists; a target must be guilty, marked, a colonist, spawned, not in an
 *   aggressive mental state, not forbidden, not forming a caravan, reservable
 *   and reachable (Touch); a warden incapable of Violent work is refused
 *   (IncapableOfViolenceLower). The scanner takes the closest reachable thing
 *   (GenClosest.ClosestThing_Global_Reachable); JobGiver_Work keeps, among the
 *   givers of one priorityInType, the target nearest the worker (a later giver
 *   wins only when strictly nearer): DoExecution is listed first.
 * - JobDriver_ExecuteGuiltyColonist: Toils_Interpersonal.GotoGuiltyColonist
 *   (Touch, fails when the victim is no longer a guilty marked colonist), then
 *   ExecutionUtility.DoExecutionByCut and ThoughtUtility.GiveThoughtsForPawnExecuted
 *   (GenericBrutal; a guilty victim gives stage 0). For a colonist the
 *   classic precept turns ExecutedColonist into KnowColonistExecuted (stage 0
 *   « exécution justifiée d’un colon », -2, 6 days, stack 5, Psychopath) for
 *   the other pawns of the executioner's faction on its map.
 * The warden's task is the existing WardExecuteTask364 (same saved shape);
 * only its target may now be a marked guilty colonist. */
import {isColonist} from './affiliation.ts';
import {allowedAreaAllows} from './allowed-area-state.ts';
import {bedsideAccess,patientClaimed} from './care-access.ts';
import {groupOnMapMember} from './group-state.ts';
import {inAggroMentalState613,isGuilty613} from './guilt-613.ts';
import {carrierOf} from './rescue-state.ts';
import type {Reachability} from './pathfinding.ts';
import type {WardExecuteTask364} from './prisoner-state.ts';
import type {Cell,CommandResult,Pawn,World} from './types.ts';

export const SCHEMA_BANISH_EXECUTION_616=616;
export const isBanishExecution616=(version:unknown):boolean=>Number(version)>=SCHEMA_BANISH_EXECUTION_616;

export interface GuiltyExecutionCommand616 {type:'pawn-execute-guilty616';pawnId:number;enabled:boolean}
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype
 &&Reflect.ownKeys(v).every(k=>typeof k==='string'&&Object.hasOwn(Object.getOwnPropertyDescriptor(v,k)!,'value'));
export function validGuiltyExecutionCommand616(v:unknown):v is GuiltyExecutionCommand616 {
 return plain(v)&&Reflect.ownKeys(v).length===3&&v.type==='pawn-execute-guilty616'&&Number.isSafeInteger(v.pawnId)&&Number(v.pawnId)>0&&typeof v.enabled==='boolean';
}

const living=(p:Pawn)=>p.state!=='dead'&&!p.health?.death;
const freeColonist=(p:Pawn)=>isColonist(p)&&!p.prisoner&&!p.visitor&&living(p);
/** Spawned on this map: not carried, not held in a casket. */
const spawned=(w:World,p:Pawn)=>w.pawns.includes(p)&&!carrierOf(w,p.id)&&p.cryptosleepHeldAt271===undefined&&p.shipCryptosleepHeldAt277===undefined;
export const awaitingExecution616=(p:Pawn):boolean=>p.guilt613?.awaitingExecution616===true;

/** The Bio card button: shown for a guilty free colonist of this map. */
export function guiltyExecutionRefusal616(w:World,p:Pawn|undefined):string|undefined {
 if(!isBanishExecution616(w.schemaVersion))return 'Cette sauvegarde ne prend pas en charge l’exécution d’un colon.';
 if(!p||!w.pawns.includes(p)||!freeColonist(p))return 'Seul un colon libre de cette carte peut être exécuté.';
 if(!isGuilty613(w,p))return 'Seul un colon coupable peut être exécuté.';
}
/** CharacterCardUtility's toggle. Unmarking stops the warden at the next
 * reconciliation (JobDriver fail condition). */
export function applyGuiltyExecutionMark616(w:World,c:GuiltyExecutionCommand616):CommandResult {
 const fail=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});
 if(!validGuiltyExecutionCommand616(c))return fail('Ordre d’exécution invalide.');
 const p=w.pawns.find(q=>q.id===c.pawnId);
 if(!c.enabled){
  if(!isBanishExecution616(w.schemaVersion)||!p)return fail('Colon introuvable.');
  if(p.guilt613?.awaitingExecution616){delete p.guilt613.awaitingExecution616;for(const q of w.pawns)q.planCooldown=0;}
  return {ok:true};
 }
 const reason=guiltyExecutionRefusal616(w,p);if(reason)return fail(reason);
 if(!p!.guilt613?.awaitingExecution616){
  // A pawn guilty only through its mental state has no guilty time left.
  p!.guilt613={until:p!.guilt613?.until??w.tick,awaitingExecution616:true};
  w.events.push({tick:w.tick,type:'command',message:`${p!.name} est désigné pour être exécuté.`});
  if(w.events.length>80)w.events.splice(0,w.events.length-80);
  for(const q of w.pawns)q.planCooldown=0;
 }
 return {ok:true};
}

/** WorkGiver_ExecuteGuiltyColonist.JobOnThing, target side. */
export function guiltyExecutionTarget616(w:World,actor:Pawn,p:Pawn):boolean {
 return isBanishExecution616(w.schemaVersion)&&p!==actor&&freeColonist(p)&&awaitingExecution616(p)&&isGuilty613(w,p)
  &&!inAggroMentalState613(p)&&spawned(w,p)&&!groupOnMapMember(w,p.id)&&allowedAreaAllows(w,actor,p)&&!patientClaimed(w,p.id,actor);
}
export const guiltyExecutionWanted616=(w:World,actor:Pawn):boolean=>isBanishExecution616(w.schemaVersion)&&w.pawns.some(p=>guiltyExecutionTarget616(w,actor,p));
/** GenClosest.ClosestThing_Global_Reachable: straight-line distance, then
 * identity, the first one the warden can touch. */
export function guiltyExecutionProposal616(w:World,actor:Pawn,reach:Reachability,only?:number):{task:WardExecuteTask364;path:Cell[];distance:number}|undefined {
 if(!isBanishExecution616(w.schemaVersion))return;
 const targets=w.pawns.filter(p=>(only===undefined||p.id===only)&&guiltyExecutionTarget616(w,actor,p)).map(p=>({p,d:(p.x-actor.x)**2+(p.z-actor.z)**2})).sort((a,b)=>a.d-b.d||a.p.id-b.p.id);
 for(const {p,d} of targets){
  const access=bedsideAccess(w,actor,p,reach,undefined,false,'interaction');
  if(access)return {task:{kind:'execute',patientId:p.id,spot:{...access.spot},phase:'approach'},path:access.path,distance:d};
 }
}
/** The JobDriver's fail conditions, read at each step (the actor side is
 * checked by the caller). */
export const guiltyExecutionTaskTarget616=(w:World,actor:Pawn,p:Pawn):boolean=>guiltyExecutionTarget616(w,actor,p);
/** GenAI.CanBeCaptured: a downed player pawn can be captured when it is
 * guilty. FloatMenuOptionProvider_Arrest then gives way to Capture, offered
 * to a drafted or undrafted colonist (FloatMenuOptionProvider_CapturePawn). */
export function downedGuiltyCapture616(w:Pick<World,'schemaVersion'|'tick'>,p:Pawn):boolean {
 return isBanishExecution616(w.schemaVersion)&&isColonist(p)&&!p.prisoner&&!p.visitor&&p.state==='downed'&&!p.health?.death&&isGuilty613(w,p);
}
/** Save check of a warden execution task whose patient is a colonist. */
export function validGuiltyExecutionPatient616(w:Pick<World,'schemaVersion'|'tick'>,patient:Pawn,version:number):boolean {
 return isBanishExecution616(version)&&isColonist(patient)&&!patient.prisoner&&!patient.visitor&&living(patient)&&awaitingExecution616(patient)&&isGuilty613(w,patient);
}
