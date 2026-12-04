import {assistGroupOf482,type AssistColonyGroup482} from './assist-colony-state-482.ts';
import {effectiveCore297} from './core-phase-297.ts';
import {canStandAt} from './furniture-travel.ts';
import {cancelMelee} from './melee-state.ts';
import {cancelShooting} from './shooting-state.ts';
import {markActorRecordSource297} from './actor-record-source-297.ts';
import {humanById379} from './human-roster-379.ts';
import {VerseRand} from './verse-rand.ts';
import {visitorExit} from './visitor-navigation.ts';
import type {NeedContext} from './needs.ts';
import type {Pawn,World} from './types.ts';
import type {SearchBudget} from './work-planner.ts';

/** RangeSeeded does not consume any simulation random draw. The threshold is
 * seeded from the Lord identity, never from current strength or creation tick. */
export function assistPanicThreshold489(lordId:number):number {
 return new VerseRand().rangeFloatSeeded(.4,.7,lordId);
}
function stop(p:Pawn):void {
 cancelShooting(p);cancelMelee(p);delete p.tactics;p.path=[];p.planCooldown=0;
 markActorRecordSource297('human',p);
}
function draw(w:World):number {
 let n=w.rng;n^=n<<13;n^=n>>>17;n^=n<<5;w.rng=n>>>0;return w.rng/0x100000000;
}
const live=(p:Pawn)=>!p.prisoner&&!p.health?.death&&p.state!=='dead'&&p.state!=='downed';

/** A receipt from a committed actual-owner loss, not a scan of missing IDs.
 * Core counts Incapped/Killed/MadePrisoner regardless of damage attribution.
 * Exits/faction changes still deliver PawnLost, without a violent increment.
 * The owner is removed first, making a later downed-to-dead change idempotent. */
export function noteAssistLoss489(w:World,p:Pawn,condition:'incapped'|'killed'|'prisoner'|'exited'|'changed-faction',core=effectiveCore297(w)):void {
 if(w.schemaVersion<489||!w.pawns.includes(p))return;
 const g=assistGroupOf482(w,p);if(!g)return;
 g.members=g.members.filter(id=>id!==p.id);delete p.assist482;
 if(g.breaches)g.breaches=g.breaches.filter(row=>row.pawnId!==p.id);
 const receipt=g.panic489;
 if(receipt){
  receipt.mental=receipt.mental.filter(row=>row.pawnId!==p.id);
  if(condition==='incapped'||condition==='killed'||condition==='prisoner')receipt.violentLosses++;
 }
 // Absence is an unknown historical denominator, never current membership.
 if(!g.members.length&&!g.arrival){
  const state=w.assistColony482!;state.groups=state.groups.filter(owner=>owner!==g);
  if(!state.groups.length)delete w.assistColony482;
  return;
 }
 if(!receipt?.enabled||g.phase==='panic'||!g.members.length||
    Math.fround(receipt.violentLosses)<Math.fround(receipt.everGained)*assistPanicThreshold489(receipt.lordId))return;
 g.phase='panic';g.phaseAtCore=core;delete g.exit;delete g.defense;delete g.lastHarmAtCore;delete g.breaches;
 for(const id of g.members){
  const member=humanById379(w.pawns,id);
  if(!member||!live(member)||member.state==='sleeping'||member.medicalSleep||member.mental?.crisis)continue;
  // An unforced start cannot wake a sleeping pawn. Existing local crises are
  // retained; interruption of a non-aggro crisis remains a declared adaptation.
  receipt.mental.push({pawnId:id,age:0,forceRecoverAfterTicks:-1});stop(member);
 }
 w.events.push({tick:w.tick,type:'command',message:'Les renforts fuient en panique.'});
 if(w.events.length>80)w.events.shift();
}

/** Raw PanicFlee is not a mood break: no catharsis/reward path. The local
 * engine uses its established 30-Core hashed mental cadence and shared RNG;
 * exact Core pawn hash/global RNG stream remain import adaptations. */
export function advanceAssistPanic489(w:World,g:AssistColonyGroup482):void {
 const receipt=g.panic489;if(w.schemaVersion<489||!receipt?.mental.length)return;
 let finished:Set<number>|undefined;
 for(const row of receipt.mental){
  const p=humanById379(w.pawns,row.pawnId);
  if(!p||p.assist482!==g.id||!live(p)){(finished??=new Set()).add(row.pawnId);continue;}
  if((w.tick+p.id)%3!==0)continue;
  row.age+=30;
  const recovered=row.age>=99999999||row.age>=10000&&draw(w)<30/(Math.fround(.3)*60000)||
   row.forceRecoverAfterTicks!==-1&&row.age>=row.forceRecoverAfterTicks;
  if(recovered){(finished??=new Set()).add(row.pawnId);stop(p);}
 }
 const removed=finished;
 if(removed)receipt.mental=receipt.mental.filter(row=>!removed.has(row.pawnId));
}

/** Core mental panic uses ExitMapPanic (Best + canBash), then Jog wander;
 * recovered/refused mental starts use the ExitMapRandom duty (Walk).
 * Existing navigation is an explicit adaptation: nearest reachable edge,
 * no forced door bashing and no Core random edge sampler. Sealed actors
 * wander physically; panic never routes into the ordinary dig transition.
 * PawnUtility.TryGetAvoidGrid excludes non-hostile allies before Lord flags. */
export function processAssistPanic489(w:World,p:Pawn,ctx:NeedContext,budget:SearchBudget):void {
 const g=assistGroupOf482(w,p);if(g?.phase!=='panic')return;
 if(p.melee?.strike||p.shooting?.stance?.phase==='cooldown'){p.state='idle';return;}
 const planned=p.path.at(-1);if(planned){ctx.move(planned,true);return;}
 if(p.planCooldown||!budget.remaining)return;
 budget.remaining--;
 const edge=visitorExit(w,p);
 if(edge){ctx.move(edge,true);if(!p.path.length)p.planCooldown=20;return;}
 // Existing movement owns reachability and path costs. Failed samples remain
 // waits; there is no teleport or manufactured opening through a blocker.
 for(let i=0;i<12;i++){
  const x=p.x+Math.floor(draw(w)*15)-7,z=p.z+Math.floor(draw(w)*15)-7;
  if(x<0||z<0||x>=w.width||z>=w.height||(x-p.x)**2+(z-p.z)**2>49||!canStandAt(w,{x,z}))continue;
  ctx.move({x,z},true);if(p.path.length)return;
 }
 p.planCooldown=13+Math.floor(draw(w)*8);p.state='idle';
}
