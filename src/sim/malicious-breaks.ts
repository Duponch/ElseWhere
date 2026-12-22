import {appendInteraction407} from './history-407.ts';
import {isColonist} from './affiliation.ts';
import {freePresentColonist} from './aggressive-crisis-admission.ts';
import {processSlaughter,slaughterProposal,slaughterTargetAvailable,startSlaughter,type SlaughterTask} from './animal-slaughter.ts';
import {candidateAccess} from './candidate-access.ts';
import {groupPawnInterval256} from './group-core-cadence-256.ts';
import {pawnBody} from './health-rules.ts';
import {healthRandom} from './health.ts';
import {ownRoomRoot350} from './mental-breaks-350.ts';
import {isMaliciousSchema,slaughteredRecently,type MaliciousKind} from './malicious-state.ts';
import {captureMeleePlaces} from './melee-space.ts';
import {finishMentalBreak,type MentalCrisis} from './mental-state.ts';
import {blockedCells,hasReachableCell,routeToCell,type Reachability} from './pathfinding.ts';
import {prisonBreakActive} from './prison-break-state.ts';
import {startPrisonBreak} from './prison-break.ts';
import {carrierOf} from './rescue-state.ts';
import {learnSkill,XP_SCALE} from './skills.ts';
import {goodSocialPosition} from './social.ts';
import type {NeedContext} from './needs.ts';
import type {SearchBudget} from './work-planner.ts';
import type {Pawn,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/* The two extreme malicious breaks of Core's mood pool (MentalStates_Mood.xml),
 * in the MentalBreakDef order after Catatonic:
 * - Jailbreaker (commonality 1, 60 000 ticks exactly, colonists only, Talking):
 *   JailbreakerMentalStateUtility.FindPrisoner draws a secure, awake prisoner
 *   of the colony able to break out, reachable by touch; JobGiver_Induce-
 *   PrisonerToEscape walks to it and sparks the jailbreak (SparkJailbreak,
 *   230 Social XP), which starts the prison break and turns the break, silently,
 *   into hiding in one's room (or a sad wander, else recovery). Without a
 *   prisoner, every 500 ticks out of that job, the person recovers.
 * - Slaughterer (commonality 0.75, 8 000 to 12 000 ticks, MTB 0.033 days,
 *   colonists only): SlaughtererMentalStateUtility.FindAnimal draws an animal of
 *   the colony, not burning nor manhunting, the person can reserve and reach;
 *   JobGiver_SlaughterRandomAnimal slaughters it as JobDriver_Slaughter does,
 *   designation or not, then waits 3 750 ticks before the next one. The fourth
 *   animal ends the break; without an animal, every 600 ticks out of a
 *   slaughter, it ends too. It may end early only after one slaughter.
 * Between their jobs both wander in the colony (JobGiver_WanderColony), and
 * extreme hunger or exhaustion comes first, as for the other breaks. */

/** Core's CanReach(Touch) for each candidate: the touch cells of each
 * candidate within one search of the person's access. */
function touchable<T extends Pawn|WildAnimal>(w:World,p:Pawn,candidates:readonly T[],reach:Reachability):T[] {
  if(!candidates.length)return [];
  const places=captureMeleePlaces(w,p);
  return candidates.filter(t=>places(t).some(c=>hasReachableCell(reach,c.z*w.width+c.x)));
}
function searched(w:World,p:Pawn,budget?:SearchBudget):Reachability|null {
  if(budget&&!budget.remaining)return null;
  if(budget)budget.remaining--;
  return candidateAccess(w,p,blockedCells(w),new Set(),true);
}

/** FindPrisoner's filter before the reach: a prisoner of the colony, secure
 * (not released, not escaping, no mental state), awake, not downed nor
 * burning, able to take part in a prison break. Adaptation: an arrested
 * colonist never breaks out in Elsewhere (prison-break), so is never drawn. */
export function jailbreakCandidate(w:World,p:Pawn,t:Pawn):boolean {
  return t!==p&&w.pawns.includes(t)&&!!t.prisoner&&t.prisoner.releasedAt===undefined&&!(w.schemaVersion>=213&&isColonist(t))
    &&t.state!=='dead'&&t.state!=='downed'&&t.state!=='sleeping'&&!t.medicalSleep&&!t.health?.death&&!t.mental?.crisis&&!t.burning
    &&!t.prisoner.escape&&!prisonBreakActive(t)&&!carrierOf(w,t.id);
}
/** FindAnimal's filter before the reach: an animal of the colony the
 * slaughter job accepts (slaughterTargetAvailable for a slaughterer). */
const slaughterCandidates=(w:World,p:Pawn):WildAnimal[]=>(w.wildlife?.animals??[]).filter(a=>!!a.domestic&&slaughterTargetAvailable(w,a,p,undefined,true));
const prisonerCandidates=(w:World,p:Pawn):Pawn[]=>w.pawns.filter(t=>jailbreakCandidate(w,p,t));

/** MentalStateWorker_Jailbreaker / _Slaughterer.StateCanOccur, as the mood
 * pool reads it: undefined when the break cannot occur, null when deferred. */
export function maliciousAdmission(w:World,p:Pawn,kind:MaliciousKind,budget?:SearchBudget):true|undefined|null {
  if(!isMaliciousSchema(w.schemaVersion)||!freePresentColonist(w,p)||p.state==='downed'||p.state==='sleeping'||p.mental?.crisis||carrierOf(w,p.id))return;
  if(kind==='jailbreaker'&&!(pawnBody(p).capacities.talking>0))return;
  const candidates=kind==='jailbreaker'?prisonerCandidates(w,p):slaughterCandidates(w,p);
  if(!candidates.length)return;
  const reach=searched(w,p,budget);if(!reach)return null;
  return touchable(w,p,candidates as (Pawn|WildAnimal)[],reach).length?true:undefined;
}
export function newMaliciousCrisis(w:World,kind:MaliciousKind):MentalCrisis {
  const base={age:0,target:null,waitUntil:w.tick};
  return kind==='slaughterer'?{...base,kind,lastSlaughterCore:null,slaughtered:0}:{...base,kind,prisonerId:null};
}

/** MentalStateTick: out of its own job, the break ends when nothing is left
 * to do, every 500 (jailbreaker) or 600 (slaughterer) ticks of the person's
 * hash. False when it ended. */
export function maintainMaliciousBreak(w:World,p:Pawn,budget?:SearchBudget):boolean {
  const c=p.mental?.crisis;
  if(c?.kind!=='jailbreaker'&&c?.kind!=='slaughterer')return true;
  const jail=c.kind==='jailbreaker';
  if(!groupPawnInterval256(p.id,w.tick*10,jail?500:600,10))return true;
  if(jail?c.prisonerId!==null:p.animalHandling?.kind==='slaughter')return true;
  const candidates=jail?prisonerCandidates(w,p):slaughterCandidates(w,p);
  if(candidates.length){
    const reach=searched(w,p,budget);if(!reach)return true;
    if(touchable(w,p,candidates as (Pawn|WildAnimal)[],reach).length)return true;
  }
  finishMentalBreak(w,p);
  return false;
}

/** The break's own jobs, before its wander. False: no job, the person wanders. */
export function processMaliciousBreak(w:World,p:Pawn,context:NeedContext,candidatesReach:()=>Reachability|null):boolean {
  const c=p.mental?.crisis;
  if(c?.kind==='slaughterer')return processSlaughterer(w,p,c,context,candidatesReach);
  if(c?.kind==='jailbreaker')return processJailbreaker(w,p,c,context,candidatesReach);
  return false;
}
/** A new job is chosen when the last one ended: not while a wander step or
 * its pause runs (the think tree is read again between jobs). */
const choosing=(w:World,p:Pawn,c:MentalCrisis)=>c.target===null&&w.tick>=c.waitUntil&&p.planCooldown<=0;

function processSlaughterer(w:World,p:Pawn,c:Extract<MentalCrisis,{kind:'slaughterer'}>,context:NeedContext,candidatesReach:()=>Reachability|null):boolean {
  const task=p.animalHandling;
  if(task?.kind==='slaughter'){processSlaughter(w,p,task as SlaughterTask,context);return true;}
  if(slaughteredRecently(w,c)||!choosing(w,p,c))return false;
  const candidates=slaughterCandidates(w,p);if(!candidates.length)return false;
  const reach=candidatesReach();if(!reach)return true;
  const reachable=touchable(w,p,candidates,reach);if(!reachable.length)return false;
  // FindAnimal's RandomElement, on the mental stream.
  const animal=reachable[Math.floor(healthRandom(w)*reachable.length)]!;
  const proposal=slaughterProposal(w,p,reach,animal.id);if(!proposal)return false;
  c.target=null;startSlaughter(p,proposal);
  return true;
}

function processJailbreaker(w:World,p:Pawn,c:Extract<MentalCrisis,{kind:'jailbreaker'}>,context:NeedContext,candidatesReach:()=>Reachability|null):boolean {
  let target=c.prisonerId===null?undefined:w.pawns.find(t=>t.id===c.prisonerId);
  if(c.prisonerId!==null&&(!target||!jailbreakCandidate(w,p,target))){
    // The job fails with its target (FailOnDespawnedOrNull, or the prisoner is
    // no longer one to free): the next job is chosen at once.
    c.prisonerId=null;c.target=null;p.path=[];target=undefined;
  }
  if(!target){
    if(!choosing(w,p,c))return false;
    const candidates=prisonerCandidates(w,p);if(!candidates.length)return false;
    const reach=candidatesReach();if(!reach)return true;
    const reachable=touchable(w,p,candidates,reach);if(!reachable.length)return false;
    target=reachable[Math.floor(healthRandom(w)*reachable.length)]!;
    c.prisonerId=target.id;c.target=null;p.path=[];
  }
  // GotoInteractablePosition: within 3 cells, in a good social position.
  if((p.x-target.x)**2+(p.z-target.z)**2<=9&&goodSocialPosition(w,p,target)){
    if(p.path.length||c.target){p.path=[];c.target=null;}
    p.state='idle';
    // WaitToBeAbleToInteract: 120 ticks after the person's last interaction.
    if(p.moveCooldown>0||w.tick-(p.social?.last?.tick??-1000)<12)return true;
    sparkJailbreak(w,p,target);
    return true;
  }
  const end=p.path.at(-1);
  if(!end||!c.target||Math.max(Math.abs(end.x-target.x),Math.abs(end.z-target.z))>2){
    if(p.planCooldown>0||p.moveCooldown>0){if(c.target&&p.path.length)context.move(c.target,true);return true;}
    const reach=candidatesReach();if(!reach)return true;
    const path=routeToCell(w,{x:target.x,z:target.z},reach);
    if(!path){c.prisonerId=null;c.target=null;p.path=[];p.planCooldown=10;return true;}
    c.target={x:target.x,z:target.z};p.path=path;p.planCooldown=0;
  }
  context.move(c.target!,true);
  return true;
}

/** InteractionWorker_SparkJailbreak, then Notify_InducedPrisonerToEscape. */
function sparkJailbreak(w:World,p:Pawn,prisoner:Pawn):void {
  const c=p.mental?.crisis;if(c?.kind!=='jailbreaker')return;
  c.prisonerId=null;c.target=null;p.path=[];appendInteraction407(w,'SparkJailbreak',p,prisoner);
  p.skills.social??={level:0,xp:0,dailyXp:0,passion:0};learnSkill(p.skills.social,230*XP_SCALE,p);
  w.events.push({tick:w.tick,type:'need',message:`${p.name} pousse ${prisoner.name} à s’évader.`});
  if(w.events.length>80)w.events.splice(0,w.events.length-80);
  startPrisonBreak(w,prisoner);
  transitionToWanderOwnRoom(w,p);
}
/** MentalStateUtility.TryTransitionToWanderOwnRoom: hiding in one's room if
 * it can occur, else a sad wander, both started silently with the same
 * mood cause (no letter, no new reason); else the person recovers. */
function transitionToWanderOwnRoom(w:World,p:Pawn):void {
  const m=p.mental,c=m?.crisis;if(!m||!c)return;
  const base={age:0,target:null,waitUntil:w.tick,...c.notMood362?{notMood362:true as const}:{}};
  const root=ownRoomRoot350(w,p);
  if(root)m.crisis={...base,kind:'wander-own-room',root};
  else if(isColonist(p)&&!p.prisoner)m.crisis={...base,kind:'sad-wander'};
  else {finishMentalBreak(w,p);return;}
  p.path=[];p.planCooldown=0;
}
