import {pickUpWeapon659} from './pick-weapon-659.ts';
import {processBreachRaider614} from './raid-breach-behavior-614.ts';
import {breachDutyOf614} from './raid-breach-614.ts';
import {shiftActorPath297} from './actor-path-source-297.ts';
import {raidStaging330} from './raid-state.ts';
import {processSiegeRaider644,siegeActive644} from './raid-siege-644.ts';
import {raidStagePoint333} from './raid-arrival-333.ts';
import {raidGroup261} from './temp-map-raids-261.ts';
import {processKidnapDuty261} from './caravan-kidnap-lord-261.ts';
import {processPhysicalKidnap261} from './caravan-kidnap-261.ts';
import {processPhysicalSteal647,processStealDuty647} from './raid-steal-647.ts';
import { isBarrier } from './barriers.ts';
import {lordInDanger574,takeCombatDrug574} from './raider-gear-574.ts';
import {advanceTrash581,endTrash581,trashStanceBusy582,trashTracker582,keepTrash581,lazyAccess581,markTrashDue581,raidTrash581,sameTrashJob581,startTrash581,thinkTrash581,trashOverrideDue581,type RaidTrash581} from './raid-trash-581.ts';
import { startTravel } from './movement.ts';
import { canStep } from './pathfinding.ts';
import { processMelee } from './melee.ts';
import { cancelMelee } from './melee-state.ts';
import { cancelShooting } from './shooting-state.ts';
import { newTactics } from './tactics-state.ts';
import { processTactics,reviewRaiderRoute570 } from './tactics.ts';
import { raidRoute } from './raid-space.ts';
import {advanceSap638,endSap638,sapper638,type RaidSap638} from './raid-sapper-638.ts';
import {passBlocker650,processSapperRaider650} from './raid-sapper-behavior-650.ts';
import {sapperDutyOf650,sappingToil650} from './raid-sappers-650.ts';
import {distanceSquared} from './affiliation.ts';
import {moveToward} from './travel.ts';
import type { Pawn,World } from './types.ts';
import type { NavigationGrid,SearchBudget } from './work-planner.ts';
import type { LightReader } from './light-environment.ts';

const EMPTY:ReadonlySet<number>=new Set();
export function processRaider(w:World,p:Pawn,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):void {
  const r=p.raid!;
  if(p.melee?.strike||p.shooting?.stance?.phase==='cooldown'){
    // Schema 581: Pawn_JobTracker checks the expiry and the damage override
    // during a melee recovery too. The trash melee order is dropped, so the
    // recovery ends without a new strike and the duty is thought again then.
    if(r.trash581&&!r.trash581.due&&!r.exiting&&raidTrash581(w.schemaVersion)&&(budget.remaining||trashTracker582(w.schemaVersion))&&trashOverrideDue581(w,p,r.trash581,getBlocked))markTrashDue581(p);
    p.state='idle';return;
  }
  // Schema 574: a combat drug being taken finishes first (JobDriver_Ingest).
  if(p.combatDrugIngest574&&takeCombatDrug574(w,p,()=>true))return;
  processKidnapDuty261(w,p);
  // Schema 647: LordToil_StealCover's Steal duty (JobGiver_Steal, then ExitMapBest).
  processStealDuty647(w,p);
  // Schema 581: a Lord toil change (kidnap, steal, exit) ends a held trash job.
  if(r.trash581&&(r.kidnap261||r.steal647||r.exiting))endTrash581(p);
  if(r.sap638&&(r.kidnap261||r.steal647||r.exiting))endSap638(p);
  if(processPhysicalKidnap261(w,p,getBlocked,budget,getLight)==='handled')return;
  if(processPhysicalSteal647(w,p,getBlocked,budget,getLight)==='handled')return;
  const owner=raidGroup261(w,r.group),caravan=owner?.caravan261;
  if(!r.exiting&&caravan?.kind==='defend-caravan'){
    // The original provisional non-fighters explicitly serve as carriers;
    // true trader/guard IDs came from their birth producer, never their names.
    if(p.id!==caravan.traderId&&!caravan.guardIds.includes(p.id)){
      const trader=w.pawns.find(q=>q.id===caravan.traderId&&q.state!=='dead'&&q.state!=='downed');
      if(trader&&distanceSquared(p,trader)>25){moveToward(w,p,trader,false,getBlocked,budget,false,getLight);r.goal=p.path.at(-1)??null;}
      else{p.path=[];r.goal=null;p.state='idle';}return;
    }
    // Defend: JobGiver_TakeCombatEnhancingDrug only if the Lord is in danger.
    if(takeCombatDrug574(w,p,()=>lordInDanger574(w,p,w.pawns.filter(q=>owner!.members.includes(q.id)&&q.state!=='dead'&&!q.prisoner))))return;
    p.tactics??=newTactics();
    processTactics(w,p,getBlocked,budget,getLight,{center:caravan.defendSpot,radius:28});
    if(p.tactics?.targetId!==null&&p.tactics?.targetId!==undefined)return;
    delete p.tactics;
    if(distanceSquared(p,caravan.defendSpot)>28**2){moveToward(w,p,caravan.defendSpot,false,getBlocked,budget,false,getLight);r.goal=p.path.at(-1)??null;}
    else{p.path=[];r.goal=null;p.state='idle';}return;
  }
  const group=r.exiting?undefined:owner,stage=raidStaging330(group)?group!.stage330:undefined;
  if(stage){
    // Schema 333 groups each stage at their own arrival point (Core: a Lord a group).
    const point=raidStagePoint333(group!.arrival333,group!.members,p.id)??stage.point;
    p.tactics??=newTactics();
    processTactics(w,p,getBlocked,budget,getLight,{center:point,radius:28});
    if(p.tactics?.targetId!==null&&p.tactics?.targetId!==undefined)return;
    delete p.tactics;
    if(distanceSquared(p,point)>36){moveToward(w,p,point,false,getBlocked,budget,false,getLight);r.goal=p.path.at(-1)??null;}
    else{p.path=[];r.goal=null;p.state='idle';}return;
  }
  // Schema 644: a siege Lord's travel, Build and Defend duties.
  if(group&&siegeActive644(group)&&processSiegeRaider644(w,p,group,getBlocked,budget,getLight))return;
  // Schema 614: a breach Lord's Breaching and Escort duties.
  // Schema 638: a breach duty given by the Lord ends a sapping job of the backup assault.
  if(r.sap638&&group?.breach614&&group.phase==='assault'&&(breachDutyOf614(group.breach614,p.id)?.kind??'assault')!=='assault')endSap638(p);
  if(!r.exiting&&group?.breach614&&group.phase==='assault'&&processBreachRaider614(w,p,group,getBlocked,budget,getLight))return;
  // Schema 650: the Sapper and Escort duties of a sappers' raid.
  if(!r.exiting&&group?.sapper650&&processSapperRaider650(w,p,group,getBlocked,budget,getLight))return;
  // AssaultColony: JobGiver_TakeCombatEnhancingDrug heads the duty.
  if(!r.exiting&&takeCombatDrug574(w,p,()=>true))return;
  // Schema 659: AssaultColony's constant tree, JobGiver_PickUpOpportunisticWeapon.
  if(!r.exiting&&pickUpWeapon659(w,p,getBlocked,getLight,()=>{endTrash581(p);endSap638(p);cancelShooting(p);cancelMelee(p);delete p.tactics;p.planCooldown=0;})){r.goal=p.path.at(-1)??null;return;}
  // Schema 581: a trash job runs until it ends, expires with enemies nearby
  // or the raider is hurt; then the duty is thought again from the start.
  const trashing=raidTrash581(w.schemaVersion)&&!r.exiting;
  let override:RaidTrash581|undefined;
  if(r.trash581){
    if(!trashing)endTrash581(p);
    // Schema 582: an ignite's or a throw's warmup and cooldown keep the
    // raider busy through an override; a due think waits for their end.
    else if(trashStanceBusy582(w,p)){if(!r.trash581.due&&trashOverrideDue581(w,p,r.trash581,getBlocked))markTrashDue581(p);if(advanceTrash581(w,p,getBlocked,budget,getLight))return;}
    // Schema 582: the checks themselves need no search budget; the think does.
    else if(!r.trash581.due&&!budget.remaining&&trashTracker582(w.schemaVersion)&&trashOverrideDue581(w,p,r.trash581,getBlocked)){markTrashDue581(p);p.state='idle';return;}
    // A due think waits for the search budget, keeping its job.
    else if(r.trash581.due&&!budget.remaining){p.state='idle';return;}
    else if(budget.remaining&&(r.trash581.due||trashOverrideDue581(w,p,r.trash581,getBlocked))){override=r.trash581;delete override.due;endTrash581(p);p.planCooldown=0;}
    else if(advanceTrash581(w,p,getBlocked,budget,getLight))return;
  }
  // Schema 638: JobGiver_AISapper's mining job runs until it ends or expires.
  let prior:RaidSap638|undefined;
  if(r.sap638){if(!trashing||!sapper638(w.schemaVersion))endSap638(p);else{prior=r.sap638;if(advanceSap638(w,p,getBlocked,budget,getLight))return;}}
  if(p.melee?.order?.structure){if(w.structures.some(s=>s.id===p.melee!.order!.targetId&&isBarrier(s))){processMelee(w,p,getBlocked,budget,getLight);return;}cancelMelee(p);p.path=[];r.goal=null;}
  let searched=false;
  if(!r.exiting){
    // Probe at bounded intervals without throwing away an unseen strategic route.
    if(p.tactics||!p.planCooldown&&budget.remaining){
      const route=p.tactics?[]:p.path;
      // A strategic route has no firing post. Detach it while acquiring a new
      // mandate; a failed probe restores it without touching the captured edge.
      if(!p.tactics){p.path=[];p.tactics=newTactics();}
      processTactics(w,p,getBlocked,budget,getLight,undefined,false,trashing);searched=true;
      if(p.tactics.targetId!==null){r.goal=null;return;}
      delete p.tactics;p.path=route;
    }
  }else{cancelShooting(p);cancelMelee(p);delete p.tactics;}
  if(!p.path.length){
    if(!budget.remaining||p.planCooldown&&!searched){
      // Schema 581: the combat probe used the budget; the overridden job waits
      // for the next think instead of being lost.
      if(override&&!r.trash581){r.trash581={...override,due:true};}
      p.state='idle';return;
    }
    budget.remaining--;p.planCooldown=20;
    if(trashing){
      // JobGiver_AITrashColonyClose, JobGiver_AITrashBuildingsDistant, then
      // JobGiver_AIGotoNearestHostile, the attackAllInert trash pass and
      // JobGiver_AISapper, in the duty's order.
      const access=lazyAccess581(w,p,getBlocked);
      const choice=thinkTrash581(w,p,'close-distant',access);
      if(choice){
        if(override&&sameTrashJob581(override,choice))keepTrash581(p,override);else startTrash581(w,p,choice);
        p.planCooldown=0;advanceTrash581(w,p,getBlocked,budget,getLight);return;
      }
      const reached=raidRoute(w,p,false,getBlocked(),access(),true,'reach');
      if(reached){p.path=reached.path;r.goal=reached.goal;}
      else {
        const inert=thinkTrash581(w,p,'distant-inert',access);
        if(inert){
          if(override&&sameTrashJob581(override,inert))keepTrash581(p,override);else startTrash581(w,p,inert);
          p.planCooldown=0;advanceTrash581(w,p,getBlocked,budget,getLight);return;
        }
        const breach=raidRoute(w,p,false,getBlocked(),access(),!owner?.rwsAssault480,'breach',true);if(!breach){p.state='idle';r.goal=null;return;}
        p.path=breach.path;r.goal=breach.goal;
        // DigUtility.PassBlockerJob: the rock is mined (or struck), a wall or a
        // door receives a grenade; otherwise a wall is attacked in melee.
        const blocker=breach.rock??breach.barrier;
        if(blocker&&passBlocker650(w,p,{...breach.rock?{rock:breach.rock}:{structure:breach.barrier!},at:{x:blocker.x,z:blocker.z},before:breach.goal},false,access,getBlocked,budget,getLight,{override,prior}))return;
        if(breach.rock){p.path=[];r.goal=null;p.state='idle';return;}
        if(breach.barrier){p.melee={order:{targetId:breach.barrier.id,startedDowned:false,structure:true},strike:null};r.goal=null;processMelee(w,p,getBlocked,budget,getLight);return;}
      }
    }else{
    const route=raidRoute(w,p,r.exiting,getBlocked(),undefined,!owner?.rwsAssault480);if(!route){p.state='idle';r.goal=null;return;}
    p.path=route.path;r.goal=route.goal;
    if(route.barrier){p.melee={order:{targetId:route.barrier.id,startedDowned:false,structure:true},strike:null};r.goal=null;processMelee(w,p,getBlocked,budget,getLight);return;}
    }
  }
  const next=p.path[0];if(!next){p.state='idle';return;}
  if(!canStep(w,p,next,getBlocked(),EMPTY)){p.path=[];r.goal=null;p.planCooldown=0;p.state='idle';return;}
  p.state='moving';if(startTravel(w,p,next,getLight))shiftActorPath297(p.path);
}

/** Schema 570: between two decisions a raider is walking its assault route
 * (staging, caravan guard and kidnap duties keep their own controllers). */
export function reviewRaiderOnTheMove570(w:World,p:Pawn,getBlocked:NavigationGrid,budget:SearchBudget):void {
  const r=p.raid;if(!r||r.exiting||r.kidnap261||r.steal647)return;
  // Schema 581: a trash job expires or is overridden on the move too; the
  // current edge completes and the next decision thinks the duty again.
  if(r.trash581){if(!r.trash581.due&&(budget.remaining||trashTracker582(w.schemaVersion))&&trashOverrideDue581(w,p,r.trash581,getBlocked))markTrashDue581(p);return;}
  // Schema 638: a sapper walks to the rock it digs on its own route.
  if(r.sap638)return;
  const owner=raidGroup261(w,r.group);
  if(owner?.caravan261?.kind==='defend-caravan'||raidStaging330(owner)||siegeActive644(owner))return;
  // Schema 650: a sapper's or an escort's walk is its Goto or Follow job.
  if(sappingToil650(owner)&&(sapperDutyOf650(owner.sapper650,p.id)?.kind??'assault')!=='assault')return;
  // Schema 614: a breacher's or an escort's walk is its Goto or Follow job.
  if(owner?.breach614&&owner.phase==='assault'){const duty=breachDutyOf614(owner.breach614,p.id);if(duty&&duty.kind!=='assault')return;}
  reviewRaiderRoute570(w,p,getBlocked,budget);
}
