import {addBattleEntry653} from './battle-log-653.ts';
import {mechBreachDuty614,mechBreachStep614,mechFightsFirst614,mechHarmedBreach635} from './raid-breach-behavior-614.ts';
import {MECH_STAGE_REACHED_657,mechStagePoint657} from './mech-arrival-657.ts';
import {withinCrashedShipDuty462} from './crashed-ship-mechs-462.ts';
import {isHeavyMech612} from './mech-defenders-612.ts';
import {recoverWaterSpawnOnPath484} from './water-spawn-recovery-484.ts';
import {advanceMechPsychic417} from './psychic-lance-targets-417.ts';
import {shiftActorPath297} from './actor-path-source-297.ts';
import {markActorRecordSource297} from './actor-record-source-297.ts';
import {markActorMotionSource297} from './actor-motion-source-297.ts';
import {effectiveLocal297} from './core-phase-297.ts';
import {recordShipCasketFilthMovement277} from './filth.ts';
import {shipCasketCarrierOf277,syncShipCasketPassenger277} from './ship-casket-carry-277.ts';
import {mechanicalDuty256,mechanicalOrder256,sleepingTempleMech256} from './temple-mech-duty-256.ts';
import { mechanoidDefinition } from './mechanoid-definition.ts';
import { glowAppliesToMechanoids } from './glow-rules-301.ts';
import { mechanoidBodyModel } from './mechanoid-anatomy.ts';
import { bodyEfficiencies } from './body-capacities.ts';
import { HP_UNIT } from './injury-rules.ts';
import { mechaAssessment } from './mechanoid-health.ts';
import { partMissing } from './injury-state.ts';
import { chooseMeleeTool,rankMeleeTools,type MeleeTool } from './melee-statistics.ts';
import { cancelMelee } from './melee-state.ts';
import { combatTarget,combatTargetByKey,mechanoidEnemy,type LivingTarget } from './combat-target.ts';
export { mechanoidEnemy } from './combat-target.ts';
import { cancelMechanoidRanged } from './mechanoid-ranged-state.ts';
import { empMechanoidActive } from './emp-state.ts';
import { advanceMechanoidRanged,admitMechanoidRangedOrder,mechanoidGunAvailable,mechanoidRangedQueries,planMechanoidRangedPost,type MechanoidRangedQueries } from './mechanoid-ranged.ts';
import { meleeContact,meleeTargetContact,meleePlaces,structureMeleeCell,captureMeleePlaces } from './melee-space.ts';
import { captureWorldShotGrid } from './combat-world.ts';
import { clearShotSegment,type ShotGrid } from './combat-space.ts';
import { candidateAccess } from './candidate-access.ts';
import { canStep,routeToCell,blockedCells } from './pathfinding.ts';
import { raidRoute } from './raid-space.ts';
import { advanceMechSap650,endMechSap650,mechSap650,startMechSap650,type MechSap650 } from './mech-sap-650.ts';
import { damageStructure } from './thing-damage.ts';
import { isBarrier } from './barriers.ts';
import { checkMechTrash582,keepMechTrash582,mechTrash582,reviewMechRoute582,sameMechTrash582,startMechTrash582,type MechTrash582 } from './mech-trash-582.ts';
import { MECH_TRASHER_582,thinkTrashFor582,trashableBuilding581,type TrashChoice581 } from './raid-trash-581.ts';
import { distanceSquared } from './affiliation.ts';
import { healthRandom } from './health.ts';
import { strikeLivingTarget } from './living-melee.ts';
import { furnitureDelay } from './furniture-travel.ts';
import { weatherMoveFactor } from './weather-exposure.ts';
import { edgeLength,mergeSlowIntervals,travelEnd,type TravelSegment } from './travel-timing.ts';
import type { NavigationGrid,SearchBudget } from './work-planner.ts';
import type { CandidateAccess } from './navigation-types.ts';
import type { LightReader } from './light-environment.ts';
import type { Mechanoid } from './mechanoid-state.ts';
import type { Cell,Structure,World } from './types.ts';

export interface MechanoidCombatBatch { blocked():Uint8Array;grid():ShotGrid;afterImpact?():void;targets?():readonly LivingTarget[];ranged?:MechanoidRangedQueries }
/** One caller-owned unchanged decision/batch; never retained across ticks. */
export function mechanoidCombatBatch(w:World,getBlocked:NavigationGrid=()=>blockedCells(w,true)):MechanoidCombatBatch {
  let grid:ShotGrid|undefined,targets:LivingTarget[]|undefined;
  const read=()=>grid??=captureWorldShotGrid(w);
  return {blocked:getBlocked,grid:read,targets:()=>targets??=[...w.pawns,...(w.wildlife?.animals??[])],ranged:mechanoidRangedQueries(w,read,getBlocked)};
}
export const readMechRaid=mechanicalDuty256;
export function mechanoidMeleeTools(m:Mechanoid):MeleeTool[] {
  const tools:MeleeTool[]=[];
  if(isHeavyMech612(m.mechKind)){
    tools.push({id:'head',damage:17,kind:'blunt',penetration:.255,cooldownCore:156,weight:17*1.255/2.6*.2});
    // Gun_ChargeBlasterHeavy, Gun_Minigun and Gun_InfernoCannon: barrel 11.7
    // Blunt; Gun_ThumpCannon: barrel 9 Blunt and Poke (schema 612).
    if(mechaAssessment(m).capacities.manipulation>0){
      if(m.mechKind==='termite')for(const [id,kind] of [['barrel','blunt'],['barrel-poke','poke']] as const)tools.push({id,damage:9,kind,penetration:.135,cooldownCore:156,weight:9*1.135/2.6});
      else tools.push({id:'barrel',damage:11.7,kind:'blunt',penetration:.1755,cooldownCore:156,weight:11.7*1.1755/2.6});
    }
    return rankMeleeTools(tools);
  }
  if(m.mechKind!=='scyther'){
    const model=mechanoidBodyModel(m.mechKind),record=m.health;
    const efficiencies=bodyEfficiencies({damage:record?.injuries.map(i=>({part:i.part,loss:i.severity/HP_UNIT}))??[],missing:record?.missing.map(p=>p.part)??[],pain:0},model);
    const add=(id:MeleeTool['id'],damage:number,kind:MeleeTool['kind'],cooldownCore=120,factor=1)=>tools.push({id,damage,kind,penetration:damage*.015,cooldownCore,weight:damage*(1+damage*.015)/(cooldownCore/60)*factor});
    for(const side of ['left','right'] as const){
      const group=m.mechKind==='lancer'?`${side}-hand`:`front-${side}-leg`;
      const parts=model.parts.filter(p=>p.groups.some(g=>g===group)&&(!record||!partMissing(record,p.id)));
      const efficiency=parts.length?parts.reduce((n,p)=>n+efficiencies[model.index[p.id]]!,0)/parts.length:0;
      if(efficiency>0)add(`${side}-fist`,12*efficiency,'blunt');
    }
    const head=mechanoidDefinition(m.mechKind).headPart;
    if(!record||!partMissing(record,head))add('head',8.5*Math.max(.4,efficiencies[model.index[head]]!),'blunt',120,.2);
    if(mechaAssessment(m).capacities.manipulation>0){const cooldown=m.mechKind==='pikeman'?156:120;
      add('barrel',9,'blunt',cooldown);add('barrel-poke',9,'poke',cooldown);}
    return rankMeleeTools(tools);
  }
  for(const side of ['left','right'] as const)if(!m.health||!partMissing(m.health,`scyther-${side}-blade`))
    for(const kind of ['cut','stab'] as const)tools.push({id:`${side}-blade-${kind}`,kind,damage:20,penetration:.3,cooldownCore:120,weight:20*1.3/2});
  // The Core head tool is always usable as a linked tool, independent of hands.
  tools.push({id:'head',kind:'blunt',damage:9,penetration:.135,cooldownCore:120,weight:9*1.135/2*.2});
  return rankMeleeTools(tools);
}
const EMPTY:ReadonlySet<number>=new Set();
function present(w:World,m:Mechanoid,core:number):LivingTarget|undefined {
  const order=m.melee?.order;if(!order||order.structure||core>=order.jobUntilCore!)return;
  const t=combatTarget(w,order.targetId);return t&&mechanoidEnemy(w,m,t)&&withinCrashedShipDuty462(m,t)&&distanceSquared(m,t)<=72**2?t:undefined;
}
/** Acquisition uses actual populations and one supplied pair/navigation budget.
 * Null means incomplete; it never commits a target or consumes randomness. */
function acquire(w:World,m:Mechanoid,budget:SearchBudget,batch:MechanoidCombatBatch):{target?:LivingTarget;path?:Cell[];access?:CandidateAccess}|{recovered484:true}|null {
  if(!budget.remaining)return null;
  const candidates:LivingTarget[]=[];
  for(const t of [...w.pawns,...(w.wildlife?.animals??[]),...m.psychicBerserk417===undefined?[]:w.mechanoids??[]]){
    if(budget.pairs<=0)return null;budget.pairs--;
    if(!mechanoidEnemy(w,m,t)||!withinCrashedShipDuty462(m,t)||distanceSquared(m,t)>65**2)continue;
    if(budget.pairs<=0)return null;budget.pairs--;
    if(clearShotSegment(batch.grid(),m,t))candidates.push(t);
  }
  if(!candidates.length)return {};
  budget.remaining--;
  candidates.sort((a,b)=>distanceSquared(m,a)-distanceSquared(m,b)||a.id-b.id);
  if(w.schemaVersion>=484&&m.waterSpawnRecovery484&&!meleeContact(w,m,candidates[0]!,batch.blocked())&&recoverWaterSpawnOnPath484(w,m,batch.blocked()))return {recovered484:true};
  const places=captureMeleePlaces(w,m),reach=candidateAccess(w,m,batch.blocked(),EMPTY,true);
  for(const target of candidates){
    if(meleeContact(w,m,target,batch.blocked()))return {target,path:[],access:reach};
    for(const cell of places(target))if(reach.has(cell.z*w.width+cell.x)){const path=routeToCell(w,cell,reach);if(path)return {target,path,access:reach};}
  }
  return {access:reach};
}
function travel(w:World,m:Mechanoid,next:Cell,getLight:LightReader,blocked:Uint8Array):boolean {
  if(w.schemaVersion>=484&&m.waterSpawnRecovery484&&recoverWaterSpawnOnPath484(w,m,blocked))return false;
  if(!canStep(w,m,next,blocked,EMPTY))return false;
  const moving=mechaAssessment(m).capacities.moving;if(moving<=.15)return false;
  const speedFactor=mechanoidDefinition(m.mechKind).moveSpeed/4.6*moving*(glowAppliesToMechanoids(w)?getLight().speedAt(m):1)*weatherMoveFactor(w,m);
  const start=m.motion&&m.motion.end>=w.tick-1?m.motion.end:w.tick,terrainDelay=furnitureDelay(w,m,next);
  const motion:TravelSegment={from:{x:m.x,z:m.z},to:{...next},start,end:start+3*edgeLength(m,next)/speedFactor+terrainDelay,speedFactor,...terrainDelay?{terrainDelay}:{}};
  if(m.stagger&&m.stagger.untilCore/10>start)motion.stagger=mergeSlowIntervals([{start:Math.max(start,m.stagger.sinceCore/10),end:m.stagger.untilCore/10}]);
  if(m.stun&&m.stun.untilCore/10>start)motion.stuns=mergeSlowIntervals([{start:Math.max(start,m.stun.sinceCore/10),end:m.stun.untilCore/10}]);
  motion.end=travelEnd(motion);m.heading=Math.atan2(next.x-m.x,next.z-m.z);m.motion=motion;m.x=next.x;m.z=next.z;
  m.moveCooldown=Math.max(0,motion.end-w.tick);shiftActorPath297(m.path);m.state='moving';markActorMotionSource297(motion);return true;
}
/** Physical decisions share the caller's terrain/light and acquisition capture. */
export function processMechanoidCombat(w:World,m:Mechanoid,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader,batch=mechanoidCombatBatch(w,getBlocked)):void {
  markActorRecordSource297('mechanical',m);
  const casketCarrier=shipCasketCarrierOf277(w,{kind:'mechanical',id:m.id});if(casketCarrier){syncShipCasketPassenger277(w,casketCarrier);return;}
  if(m.filthFeet&&m.motion&&m.motion.end>w.tick-1&&m.motion.end<=w.tick)recordShipCasketFilthMovement277(w,m);
  if(sleepingTempleMech256(m))return;
  m.moveCooldown=Math.max(0,(m.motion?.end??w.tick)-w.tick);m.planCooldown=Math.max(0,m.planCooldown-1);
  // Schema 582: a held trash job is checked on every tick, walking, striking
  // or stunned included.
  if(m.trash582&&mechTrash582(w.schemaVersion))checkMechTrash582(w,m,getBlocked);
  if(empMechanoidActive(m,w.tick*10))return;
  if(m.melee?.order&&!m.melee.order.structure&&w.tick*10>=m.melee.order.jobUntilCore!){cancelMelee(m);m.path=[];}
  if(m.ranged?.order&&w.tick*10>=m.ranged.order.jobUntilCore){cancelMechanoidRanged(m);m.path=[];if(mechanicalOrder256(m))mechanicalOrder256(m)!.goal=null;}
  // Schema 582: a mech walking its assault route reviews it (schema 570).
  if(!m.trash582&&!m.sap650&&m.moveCooldown&&mechTrash582(w.schemaVersion)&&!mechBreachDuty614(w,m))reviewMechRoute582(w,m,getBlocked,budget,()=>[...w.pawns,...(w.wildlife?.animals??[]),...m.psychicBerserk417===undefined?[]:w.mechanoids??[]]
    .some(t=>mechanoidEnemy(w,m,t)&&withinCrashedShipDuty462(m,t)&&distanceSquared(m,t)<=65**2&&clearShotSegment(batch.grid(),m,t)));
  if(m.moveCooldown)return;
  if(m.state==='dead'||m.state==='downed')return;
  const berserk=m.psychicBerserk417!==undefined,group=berserk?undefined:readMechRaid(w,m),duty=mechanicalOrder256(m);
  if(!group&&!berserk){cancelMelee(m);cancelMechanoidRanged(m);m.path=[];m.state='idle';return;}
  const core=w.tick*10;
  if(m.melee?.strike||m.stun&&m.stun.untilCore>core){m.path=[];m.state='idle';return;}
  const q=batch.ranged??mechanoidRangedQueries(w,batch.grid,batch.blocked);
  if(m.ranged?.stance){m.state='idle';return;}
  if(m.ranged?.order){
    const order=m.ranged.order,target=combatTargetByKey(w,order.targetKey),end=m.path.at(-1)??m;
    if(!target||!mechanoidEnemy(w,m,target)||distanceSquared(m,target)>72**2||!mechanoidGunAvailable(w,m,core,q)
      ||!q.stands()(end)){
      cancelMechanoidRanged(m);m.path=[];if(duty)duty.goal=null;
    }else{
      const step=m.path[0];if(step&&!travel(w,m,step,getLight,getBlocked())){cancelMechanoidRanged(m);m.path=[];if(duty)duty.goal=null;m.planCooldown=0;m.state='idle';}
      else if(!step)m.state='idle';return;
    }
  }
  // Schema 650: the rock it mines (JobGiver_AISapper) until the job expires or
  // a damage asks for a new think, which keeps the same job's hit under way.
  let priorSap:MechSap650|undefined;
  if(m.sap650){
    const step=!group||group.phase!=='assault'||m.melee?.order?'end':advanceMechSap650(w,m,batch.blocked(),budget);
    if(step==='busy'){m.state=m.sap650?.hitAt===undefined?'idle':'working';return;}
    if(step==='walk'){if(!travel(w,m,m.path[0]!,getLight,getBlocked())){m.path=[];if(duty)duty.goal=null;m.planCooldown=0;m.state='idle';}return;}
    if(m.sap650){if(!budget.remaining){m.state='idle';return;}priorSap=m.sap650;endMechSap650(m);m.planCooldown=0;}
  }
  // Schema 582: a due trash job thinks the duty again (fight, trash, goto),
  // keeping the job when the think gives the same one.
  let override:MechTrash582|undefined;
  if(m.trash582?.due){if(!budget.remaining){m.state='idle';return;}override=m.trash582;delete override.due;delete m.trash582;m.planCooldown=0;}
  const keepDue=()=>{if(override&&!m.trash582)m.trash582={...override,due:true};};
  let target:LivingTarget|Structure|undefined=m.melee?.order?.structure?w.structures.find(s=>s.id===m.melee!.order!.targetId&&(isBarrier(s)||m.trash582?.targetId===s.id&&trashableBuilding581(w,s))):present(w,m,core);
  if(m.melee?.order&&!target){cancelMelee(m);delete m.trash582;m.path=[];if(duty)duty.goal=null;}
  let searched=false,access:CandidateAccess|undefined;
  // Schema 614: a breaching machine (the termite) fights within 12 cells
  // first, then JobGiver_AIBreaching; its shot at a building keeps it standing.
  const breach=group&&!berserk&&!override?mechBreachDuty614(w,m):undefined;
  if(breach&&!target&&breach.duty.kind==='breach'&&(breach.duty.shot!==undefined||!mechFightsFirst614(w,m,[...w.pawns,...(w.wildlife?.animals??[])].filter(t=>mechanoidEnemy(w,m,t)),batch.grid(),mechHarmedBreach635(w,m)))){
    if(m.path.length&&m.planCooldown&&!breach.duty.shot){if(!travel(w,m,m.path[0]!,getLight,getBlocked())){m.path=[];m.planCooldown=0;m.state='idle';}return;}
    const step=mechBreachStep614(w,m,batch.blocked(),budget);
    if(step==='busy'){m.path=[];m.state='idle';return;}
    if(step==='walk'){m.planCooldown=20;if(duty)duty.goal=m.path.at(-1)??null;if(!travel(w,m,m.path[0]!,getLight,getBlocked())){m.path=[];m.planCooldown=0;m.state='idle';}return;}
    m.path=[];
  }
  if(m.mechKind!=='scyther'&&!target&&!m.planCooldown&&mechanoidGunAvailable(w,m,core,q)){
    const plan=planMechanoidRangedPost(w,m,budget,batch,q,reach=>{access=reach;},
      w.schemaVersion>=484&&m.waterSpawnRecovery484?()=>recoverWaterSpawnOnPath484(w,m,batch.blocked()):undefined);
    if(plan===null){keepDue();return;}
    searched=true;m.planCooldown=20;
    if(plan&&admitMechanoidRangedOrder(w,m,plan,core,q)){
      const step=m.path[0];if(step&&!travel(w,m,step,getLight,getBlocked())){cancelMechanoidRanged(m);m.path=[];if(duty)duty.goal=null;m.planCooldown=0;m.state='idle';}
      else if(!step)m.state='idle';return;
    }
  }
  if(!target&&!m.planCooldown&&!searched){
    const plan=acquire(w,m,budget,batch);
    if(plan&&'recovered484'in plan){keepDue();return;}
    if(plan!==null){searched=true;access=plan.access;m.planCooldown=20;if(plan.target){const draft={rng:w.rng};m.melee={order:{targetId:plan.target.id,startedDowned:false,jobUntilCore:core+360+Math.floor(healthRandom(draft)*121)},strike:null};w.rng=draft.rng;m.path=plan.path!;target=plan.target;if(duty)duty.goal=null;}}
  }
  /** Walks to a melee target; true when the decision ends here. An
   * unreachable target ends the order (and a trash job: ensureReachable). */
  const pursue=(t:LivingTarget|Structure,prepared?:CandidateAccess):boolean=>{
    if(meleeTargetContact(w,m,t,batch.blocked())){m.path=[];m.state='idle';return true;}
    const end=m.path.at(-1),safe=!!m.path[0]&&canStep(w,m,m.path[0],getBlocked(),EMPTY);
    if(!safe||!end||!meleeTargetContact(w,end,t,batch.blocked())){
      if(budget.remaining&&!m.planCooldown){
        if(w.schemaVersion>=484&&m.waterSpawnRecovery484&&recoverWaterSpawnOnPath484(w,m,getBlocked()))return true;
        budget.remaining--;m.planCooldown=20;const places=meleePlaces(w,m,t),reach=prepared??candidateAccess(w,m,getBlocked(),EMPTY,true);let path:Cell[]|null=null;
        for(const cell of places)if(reach.has(cell.z*w.width+cell.x)){path=routeToCell(w,cell,reach);if(path)break;}
        if(path)m.path=path;else{cancelMelee(m);delete m.trash582;m.path=[];m.state='idle';return true;}
      }else if(!safe){m.path=[];m.state='idle';return true;}
    }
    return false;
  };
  if(target){if(pursue(target))return;}
  else if(!m.path.length){
    if(!group||!duty){m.state='idle';return;}
    if(!access&&(!budget.remaining||m.planCooldown&&!searched)){keepDue();m.state='idle';return;}
    if(w.schemaVersion>=484&&m.waterSpawnRecovery484&&recoverWaterSpawnOnPath484(w,m,getBlocked())){keepDue();return;}
    if(!access)budget.remaining--;m.planCooldown=20;
    if(group.phase==='staging'){
      // Schema 657: each group's own point; close to it a machine waits (LordToil_Stage, Defend).
      const point=mechStagePoint657(group,m.id);
      if(distanceSquared(m,point)<=MECH_STAGE_REACHED_657**2){m.state='idle';duty.goal=null;return;}
      const reach=access??candidateAccess(w,m,getBlocked(),EMPTY,true),path=reach.has(point.z*w.width+point.x)?routeToCell(w,point,reach):null;
      if(!path){m.state='idle';return;}m.path=path;duty.goal={...point};
    }else if(breach){
      // Schema 614: JobGiver_AIFollowEscortee, or the breacher's wander.
      if(breach.duty.kind!=='escort'||mechBreachStep614(w,m,batch.blocked(),budget)!=='walk'){m.path=[];m.state='idle';return;}
      duty.goal=m.path.at(-1)??null;
    }else if(mechTrash582(w.schemaVersion)){
      // Schema 582, AssaultColony after JobGiver_AIFightEnemies: the close and
      // distant trash givers, JobGiver_AIGotoNearestHostile, the attackAllInert
      // trash pass, then JobGiver_AISapper.
      const reach=access??candidateAccess(w,m,getBlocked(),EMPTY,true),lazy=()=>reach;
      const take=(choice:TrashChoice581):boolean=>{
        if(override&&sameMechTrash582(override,choice))keepMechTrash582(m,override);else startMechTrash582(w,m,choice);
        m.planCooldown=0;const t=w.structures.find(s=>s.id===choice.targetId)!;return pursue(t,reach);
      };
      const choice=thinkTrashFor582(w,m,MECH_TRASHER_582,'close-distant',lazy);
      if(choice){if(take(choice))return;}
      else{
        const reached=raidRoute(w,m,false,getBlocked(),reach,true,'reach');
        if(reached){m.path=reached.path;duty.goal=reached.goal;}
        else{
          const inert=thinkTrashFor582(w,m,MECH_TRASHER_582,'distant-inert',lazy);
          if(inert){if(take(inert))return;}
          else{
            const breach=raidRoute(w,m,false,getBlocked(),reach,true,'breach',mechSap650(w.schemaVersion));if(!breach){m.state='idle';duty.goal=null;return;}
            if(breach.rock){
              if(!startMechSap650(w,m,breach.rock,breach.goal,reach,priorSap)){m.state='idle';duty.goal=null;return;}
              if(!m.path.length){m.state='idle';return;}
              if(!travel(w,m,m.path[0]!,getLight,getBlocked())){m.path=[];duty.goal=null;m.planCooldown=0;m.state='idle';}
              return;
            }
            m.path=breach.path;duty.goal=breach.goal;
            if(breach.barrier)m.melee={order:{targetId:breach.barrier.id,startedDowned:false,structure:true},strike:null};
          }
        }
      }
    }else{
      const route=raidRoute(w,m,false,getBlocked(),access);if(!route){m.state='idle';duty.goal=null;return;}
      m.path=route.path;duty.goal=route.goal;
      if(route.barrier)m.melee={order:{targetId:route.barrier.id,startedDowned:false,structure:true},strike:null};
    }
  }
  const step=m.path[0];if(step&&!travel(w,m,step,getLight,getBlocked())){m.path=[];if(duty)duty.goal=null;m.planCooldown=0;m.state='idle';}else if(!step)m.state='idle';
}
/** Called exactly once/Core by the common owner scheduler; no second clock. */
export function advanceMechanoidCombat(w:World,m:Mechanoid,core:number,batch=mechanoidCombatBatch(w)):boolean {
  if(m.motion&&w.phaseCore297!==undefined)m.moveCooldown=Math.max(0,m.motion.end-effectiveLocal297(w));
  if(m.psychicBerserk417!==undefined||m.health?.psychicShockUntil416!==undefined)advanceMechPsychic417(w,m,core);
  if(sleepingTempleMech256(m))return false;
  if(m.stun&&core>=m.stun.untilCore)delete m.stun;if(m.stagger&&core>=m.stagger.untilCore)delete m.stagger;
  const recovery=m.melee?.strike,pause=recovery?.empPause;
  if(recovery&&pause&&core>pause.lastAtCore){
    if(core!==pause.lastAtCore+1)throw new Error('Stale EMP mechanical recovery clock');
    pause.lastAtCore=core;
    if(empMechanoidActive(m,core)){recovery.untilCore++;pause.ticks++;}
  }
  if(m.melee?.strike&&core>=m.melee.strike.untilCore)m.melee.strike=null;
  if(m.melee?.order&&!m.melee.order.structure&&core>=m.melee.order.jobUntilCore!){cancelMelee(m);m.path=[];}
  advanceMechanoidRanged(w,m,core,batch.ranged??mechanoidRangedQueries(w,batch.grid,batch.blocked));
  if(m.ranged?.stance)return false;
  const melee=m.melee;if(!melee)return false;
  if(!melee.order&&!melee.strike){delete m.melee;return false;}
  if(shipCasketCarrierOf277(w,{kind:'mechanical',id:m.id})||m.state==='dead'||m.state==='downed'||m.stun&&core<m.stun.untilCore||empMechanoidActive(m,core)||melee.strike||(m.motion?.end??0)>core/10)return false;
  const group=readMechRaid(w,m);if(!group&&m.psychicBerserk417===undefined){cancelMelee(m);m.path=[];return false;}
  if(melee.order?.structure){
    const target=w.structures.find(s=>s.id===melee.order!.targetId&&(isBarrier(s)||m.trash582?.targetId===s.id&&trashableBuilding581(w,s)));
    if(!target||group?.phase!=='assault'){cancelMelee(m);m.path=[];return false;}
    const cell=structureMeleeCell(w,m,target,batch.blocked());if(!cell)return false;
    const draft={rng:w.rng},draw=()=>healthRandom(draft),tool=chooseMeleeTool(mechanoidMeleeTools(m),draw);if(!tool)return false;
    const raw=Math.max(1,tool.damage*(.8+draw()*.4)),floor=Math.floor(raw),amount=floor+Number(draw()<raw-floor);
    const order=melee.order;
    if(!damageStructure(w,target,amount,'melee',draft.rng,{core,rawAmount:amount,instigatorKey:`mech:${m.id}`}))return false;
    addBattleEntry653(w,{k:'melee',a:`mech:${m.id}`,b:`b:${target.kind}`,x:tool.kind,q:tool.id});
    if(['dead','downed'].includes(m.state))return true;
    m.melee={order:w.structures.includes(target)?order:null,strike:{targetId:target.id,structure:{...cell},atCore:core,untilCore:core+tool.cooldownCore,tool:tool.id,outcome:'hit'}};
    m.path=[];m.state='idle';batch.afterImpact?.();return true;
  }
  const target=present(w,m,core);if(!target){cancelMelee(m);m.path=[];return false;}
  if((target.motion?.end??0)>core/10||!meleeContact(w,m,target,batch.blocked()))return false;
  const draft={rng:w.rng},tool=chooseMeleeTool(mechanoidMeleeTools(m),()=>healthRandom(draft));if(!tool)return false;
  strikeLivingTarget(w,m,target,tool,core,draft);batch.afterImpact?.();return true;
}
