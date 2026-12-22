import {raidSappers650,sapperDutyOf650,sapperReachedDest650,sappingToil650,updateSapperLord650} from './raid-sappers-650.ts';
import {advanceSap638,endSap638,sapPost650,sapReserved650,sapperMiningSpeed638,sapperPath650,startSap638,SAP_EXPIRY_638,type RaidSap638,type SapperBlocker650} from './raid-sapper-638.ts';
import {breachOwnedHumans614,wanderCell614} from './raid-breach-behavior-614.ts';
import {SAPPER_GIVER_650,advanceTrash581,endTrash581,keepTrash581,lazyAccess581,markTrashDue581,sameTrashJob581,startTrash581,thinkTrash581,trashOverrideDue581,trashStanceBusy582,type RaidTrash581,type TrashChoice581} from './raid-trash-581.ts';
import {lordInDanger574,takeCombatDrug574} from './raider-gear-574.ts';
import {lordNavigationAvoidance} from './raid-avoidance-477.ts';
import {grenadesInHand582} from './grenade-trash-582.ts';
import {regionMapFor,regionSearchKey,regionTraversal} from './regions.ts';
import {isBarrier} from './barriers.ts';
import {canStep,routeToCell} from './pathfinding.ts';
import {startTravel} from './movement.ts';
import {shiftActorPath297} from './actor-path-source-297.ts';
import {processMelee} from './melee.ts';
import {cancelMelee} from './melee-state.ts';
import {newTactics} from './tactics-state.ts';
import {processTactics} from './tactics.ts';
import {raidRoute} from './raid-space.ts';
import {healthRandom} from './health.ts';
import {distanceSquared} from './affiliation.ts';
import {moveToward} from './travel.ts';
import type {CandidateAccess} from './navigation-types.ts';
import type {RaidGroup} from './raid-state.ts';
import type {NavigationGrid,SearchBudget} from './work-planner.ts';
import type {LightReader} from './light-environment.ts';
import type {Cell,Pawn,World} from './types.ts';

/** Schema 650: the Sapper and Escort duties of a sappers' raid (Duties_Misc.xml,
 * ThinkTrees of the two DutyDefs, JobGiver_AISapper and DigUtility). */
const EMPTY:ReadonlySet<number>=new Set();
/** Sapper duty: JobGiver_AIFightEnemies within 12 cells. Escort duty:
 * JobGiver_AIDefendEscortee within 65. */
const SAPPER_FIGHT_RADIUS_650=12,ESCORT_FIGHT_RADIUS_650=65;
/** JobGiver_AISapper: the destination is reached within 10 cells and 9 regions
 * without passing a door, so in the same room. */
const REACHED_DIST_SQ_650=100,REACHED_REGIONS_650=9;
/** Goto jobs of JobGiver_AISapper and WaitNearJob: 500 ticks; Wait: 20 ticks. */
const GOTO_TICKS_650=50,WAIT_TICKS_650=2;
/** WaitNearJob: CellFinder.RandomClosewalkCellNear(cellBeforeBlocker, map, 10). */
const WAIT_NEAR_RADIUS_650=10;
const NO_COSTS={maximum:0,has:()=>false,get:()=>undefined};

const walk=(w:World,p:Pawn,getBlocked:NavigationGrid,getLight:LightReader):void=>{
 const next=p.path[0];if(!next){p.state='idle';return;}
 if(!canStep(w,p,next,getBlocked(),EMPTY)){p.path=[];p.raid!.goal=null;p.planCooldown=0;p.state='idle';return;}
 p.state='moving';if(startTravel(w,p,next,getLight))shiftActorPath297(p.path);
};
function reachedSapperDest(w:World,p:Pawn,dest:Cell,grid:Uint8Array):boolean {
 if(distanceSquared(p,dest)>=REACHED_DIST_SQ_650)return false;
 const at=Math.round(p.z)*w.width+Math.round(p.x),to=dest.z*w.width+dest.x;
 const map=regionMapFor(w,grid),traversal=regionTraversal(map,at,r=>map.doorCell[r]!<0),cells=[to];
 // A destination under a piece of furniture is read around it.
 if(map.regionOf[to]!<0)for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const x=dest.x+dx,z=dest.z+dz;if(x>=0&&z>=0&&x<w.width&&z<w.height)cells.push(z*w.width+x);}
 return regionSearchKey(map,traversal,cells,REACHED_REGIONS_650)<Infinity;
}
/** The duties of a sappers' raid. False when the raider holds the AssaultColony
 * duty (or none): the ordinary assault runs. */
export function processSapperRaider650(w:World,p:Pawn,group:RaidGroup,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):boolean {
 if(!sappingToil650(group))return false;
 const r=p.raid!;let duty=sapperDutyOf650(group.sapper650,p.id);
 // A raider just arrived (its raid's first tick, an opened pod) is given its duty now.
 if(!duty){updateSapperLord650(w,group);duty=sapperDutyOf650(group.sapper650,p.id);}
 if(!duty||duty.kind==='assault')return false;
 const sapping=duty.kind==='sap';
 // JobGiver_TakeCombatEnhancingDrug: always for a sapper, in danger only for an escort.
 if(takeCombatDrug574(w,p,()=>sapping||lordInDanger574(w,p,breachOwnedHumans614(w,group))))return true;
 let override:RaidTrash581|undefined;
 if(r.trash581){
  if(!sapping&&r.trash581.giver===SAPPER_GIVER_650&&!trashStanceBusy582(w,p))endTrash581(p);
  else if(trashStanceBusy582(w,p)){if(!r.trash581.due&&trashOverrideDue581(w,p,r.trash581,getBlocked))markTrashDue581(p);if(advanceTrash581(w,p,getBlocked,budget,getLight))return true;}
  else if(!r.trash581.due&&!budget.remaining&&trashOverrideDue581(w,p,r.trash581,getBlocked)){markTrashDue581(p);p.state='idle';return true;}
  else if(r.trash581.due&&!budget.remaining){p.state='idle';return true;}
  else if(budget.remaining&&(r.trash581.due||trashOverrideDue581(w,p,r.trash581,getBlocked))){override=r.trash581;delete override.due;endTrash581(p);p.planCooldown=0;}
  else if(advanceTrash581(w,p,getBlocked,budget,getLight))return true;
 }
 let prior:RaidSap638|undefined;
 if(r.sap638){
  if(!sapping)endSap638(p);
  else{prior=r.sap638;if(advanceSap638(w,p,getBlocked,budget,getLight))return true;p.planCooldown=0;}
 }
 if(p.melee?.order?.structure){if(w.structures.some(s=>s.id===p.melee!.order!.targetId&&isBarrier(s))){processMelee(w,p,getBlocked,budget,getLight);return true;}cancelMelee(p);p.path=[];r.goal=null;}
 if(p.tactics){processTactics(w,p,getBlocked,budget,getLight,undefined,false,true);if(p.tactics&&p.tactics.targetId!==null)return true;delete p.tactics;}
 const fight=(center:Cell,radius:number):boolean=>{
  if(!budget.remaining)return false;
  p.planCooldown=0;p.tactics=newTactics();
  processTactics(w,p,getBlocked,budget,getLight,{center:{x:center.x,z:center.z},radius},false,true);
  if(p.tactics&&p.tactics.targetId!==null){r.goal=null;return true;}
  delete p.tactics;return false;
 };
 if(!override&&p.path.length&&p.planCooldown){
  // Pawn_JobTracker.Notify_DamageTaken: a hurt walker looks for its enemy first.
  if(sapping&&budget.remaining&&p.harmAt574!==undefined&&w.tick*10-p.harmAt574<=10){
   const path=p.path,goal=r.goal,cooldown=p.planCooldown;p.path=[];
   if(fight(p,SAPPER_FIGHT_RADIUS_650))return true;
   p.path=path;r.goal=goal;p.planCooldown=cooldown;
  }
  walk(w,p,getBlocked,getLight);return true;
 }
 if(!budget.remaining||p.planCooldown){if(override&&!r.trash581)r.trash581={...override,due:true};p.state='idle';return true;}
 const rest=(ticks:number):true=>{p.planCooldown=ticks;p.path=[];r.goal=null;p.state='idle';return true;};
 const go=(path:Cell[],ticks:number):true=>{p.path=path;r.goal={...path.at(-1)!};p.planCooldown=ticks;walk(w,p,getBlocked,getLight);return true;};
 if(!sapping){
  const escortee=w.pawns.find(q=>q.id===duty.escortee&&q.state!=='dead');
  if(fight(escortee??p,ESCORT_FIGHT_RADIUS_650))return true;
  if(escortee&&distanceSquared(p,escortee)>duty.radius!**2){moveToward(w,p,escortee,false,getBlocked,budget,false,getLight);r.goal=p.path.at(-1)??null;p.planCooldown=20;return true;}
  if(!escortee||!budget.remaining)return rest(20);
  budget.remaining--;const access=lazyAccess581(w,p,getBlocked)(),c=wanderCell614(w,p,escortee,access),path=c&&routeToCell(w,c,access);
  return path?.length?go(path,20):rest(20);
 }
 if(fight(p,SAPPER_FIGHT_RADIUS_650))return true;
 if(!budget.remaining){if(override&&!r.trash581)r.trash581={...override,due:true};p.state='idle';return true;}
 budget.remaining--;
 const access=lazyAccess581(w,p,getBlocked);
 const start=(choice:TrashChoice581):true=>{
  if(override&&sameTrashJob581(override,choice))keepTrash581(p,override);else startTrash581(w,p,choice);
  p.planCooldown=0;if(!advanceTrash581(w,p,getBlocked,budget,getLight))p.state='idle';return true;
 };
 // JobGiver_AISapper.
 const dest=group.sapper650.dest;
 if(dest&&reachedSapperDest(w,p,dest,getBlocked()))sapperReachedDest650(w,group);
 else if(dest){
  const avoid=lordNavigationAvoidance(w,p,undefined,NO_COSTS)?.floors;
  const found=sapperPath650(w,{x:Math.round(p.x),z:Math.round(p.z)},new Set([dest.z*w.width+dest.x]),avoid&&(i=>avoid.get(i)??0));
  if(found&&!found.blocker){
   const path=access().has(dest.z*w.width+dest.x)?routeToCell(w,dest,access()):null;
   if(path?.length)return go(path,GOTO_TICKS_650);
  }else if(found?.blocker){
   if(passBlocker650(w,p,found.blocker,true,access,getBlocked,budget,getLight,{override,prior}))return true;
  }
 }
 // JobGiver_AITrashColonyClose, JobGiver_AITrashBuildingsDistant, then
 // JobGiver_AIGotoNearestHostile.
 const choice=thinkTrash581(w,p,'close-distant',access);
 if(choice)return start(choice);
 const reached=raidRoute(w,p,false,getBlocked(),access(),true,'reach');
 return reached?.path.length?go(reached.path,20):rest(20);
}
/** DigUtility.PassBlockerJob for the first blocker of a sapper's path: the
 * rock is mined, or struck in melee by who cannot mine; a wall or a door
 * receives a grenade (a primary verb with ai_IsBuildingDestroyer), else the
 * pick of a Sapper duty (`mineWalls`, canMineNonMineables). A target another
 * raider mines is waited for nearby (WaitNearJob). False when none applies:
 * the wall is then attacked in melee by the caller. */
export function passBlocker650(w:World,p:Pawn,blocker:SapperBlocker650,mineWalls:boolean,access:()=>CandidateAccess,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader,
 held:{override?:RaidTrash581|undefined;prior?:RaidSap638|undefined}={}):boolean {
 const r=p.raid!,{structure,at,before}=blocker,later=raidSappers650(w.schemaVersion),draw=()=>healthRandom(w);
 const interval=()=>{const [min,max]=SAP_EXPIRY_638;return min+Math.floor(draw()*(max-min+1));};
 if(structure&&later&&grenadesInHand582(w,p)){
  const choice:TrashChoice581={targetId:structure.id,giver:SAPPER_GIVER_650,act:'throw',interval:interval()};
  if(held.override&&sameTrashJob581(held.override,choice))keepTrash581(p,held.override);else startTrash581(w,p,choice);
  p.planCooldown=0;if(!advanceTrash581(w,p,getBlocked,budget,getLight))p.state='idle';return true;
 }
 const miner=sapperMiningSpeed638(p)>0;
 if(structure&&!(miner&&mineWalls&&later)||!miner&&!later)return false;
 if(sapReserved650(w,p,at,true)){
  const c=wanderCell614(w,p,before,access(),WAIT_NEAR_RADIUS_650),path=c&&routeToCell(w,c,access());
  p.path=path??[];r.goal=path?.length?{...path.at(-1)!}:null;p.planCooldown=path?.length?GOTO_TICKS_650:WAIT_TICKS_650;
  if(path?.length)walk(w,p,getBlocked,getLight);else p.state='idle';
  return true;
 }
 const post=sapPost650(w,at,before,access());if(!post)return false;
 startSap638(w,p,at,post,draw,{...structure?{structureId:structure.id}:{},...miner?{}:{melee:true as const},...held.prior?{prior:held.prior}:{}});
 p.planCooldown=0;if(!advanceSap638(w,p,getBlocked,budget,getLight))p.state='idle';
 return true;
}
