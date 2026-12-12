import {MECH_TRASHER_582,TRASH_DAMAGE_CHECK_CORE_581,TRASH_GIVERS_581,enemiesNear582,lazyAccess581,thinkTrashFor582,trashableBuilding581,type EnemyFilter582,type TrashChoice581,type TrashGiver581} from './raid-trash-581.ts';
import {activeHiveInsect256} from './cave-hive-lord-256.ts';
import {carrierOf} from './rescue-state.ts';
import {cancelMelee} from './melee-state.ts';
import {groupPawnInterval256} from './group-core-cadence-256.ts';
import {mechanicalDuty256,mechanicalOrder256} from './temple-mech-duty-256.ts';
import {routeReviewInterval570} from './tactics.ts';
import {distanceSquared} from './affiliation.ts';
import type {Mechanoid} from './mechanoid-state.ts';
import type {NavigationGrid,SearchBudget} from './work-planner.ts';
import type {World} from './types.ts';

/** Schema 582: mechanoids that assault the colony (raids, released sites and
 * temples, crashed-ship groups) run AssaultColony's trash givers like human
 * raiders. A mechanoid trashes by melee only: Elsewhere has no termite (the
 * thump cannon is Core's only mechanical building destroyer) and Core gives
 * mechanoids no ignite verb, so it never sets fires nor burns crops. */
export const MECH_TRASH_SCHEMA_582=582;
export const mechTrash582=(version:unknown):boolean=>Number(version)>=MECH_TRASH_SCHEMA_582;

/** The AttackMelee trash job a mechanoid holds (Mechanoid.trash582); while it
 * is not due its structure melee order names the same target. */
export interface MechTrash582 {
 targetId:number;
 giver:TrashGiver581;
 /** Job.startTick and FinalizeTrashJob's expiry interval (450..500) */
 startCore:number;
 interval:number;
 /** Pawn_JobTracker damage check: the last damage that re-ran the think tree */
 damageCheckCore?:number;
 /** a new think is due: the melee order is dropped, the next decision thinks
  * the duty again and keeps this job if the think gives the same one */
 due?:true;
}

/** Thing.HostileTo for a mechanoid of the mechanoid faction: every human
 * faction (prisoners and downed people too), the player's animals and
 * turrets, manhunters, active hive insects and psychically berserk mechs. */
export const mechEnemies582:EnemyFilter582={
 pawn:()=>true,
 animal:a=>!!a.domestic||!!a.manhunter||activeHiveInsect256(a),
 mech:o=>o.psychicBerserk417!==undefined,
 turrets:true,
};
const ENEMIES_NEARBY_REGIONS_582=25;

const dropGoal=(m:Mechanoid)=>{const duty=mechanicalOrder256(m);if(duty)duty.goal=null;};
const holdsOrder=(m:Mechanoid,job:MechTrash582)=>!!m.melee?.order?.structure&&m.melee.order.targetId===job.targetId;
/** A mechanoid's trash choice is always a melee job on a building. */
export const sameMechTrash582=(job:MechTrash582,choice:TrashChoice581):boolean=>job.targetId===choice.targetId&&job.giver===choice.giver;
export function startMechTrash582(w:World,m:Mechanoid,choice:TrashChoice581):void {
 if(choice.plant||choice.act!=='melee')throw new Error('Mechanoid trash job must be melee on a building');
 m.trash582={targetId:choice.targetId,giver:choice.giver,startCore:w.tick*10,interval:choice.interval};
 m.melee={order:{targetId:choice.targetId,startedDowned:false,structure:true},strike:m.melee?.strike??null};
 m.path=[];dropGoal(m);
}
/** CheckForJobOverride found the same job: Pawn_JobTracker keeps it. */
export function keepMechTrash582(m:Mechanoid,job:MechTrash582):void {
 m.trash582=job;
 m.melee={order:{targetId:job.targetId,startedDowned:false,structure:true},strike:m.melee?.strike??null};
}
/** Ends the job and its melee order, keeping a committed edge or recovery. */
export function endMechTrash582(m:Mechanoid):void {
 const job=m.trash582;if(!job)return;
 if(holdsOrder(m,job))cancelMelee(m);
 delete m.trash582;m.path=[];dropGoal(m);
}
/** A due think found while the mech cannot think (walking an edge, melee
 * recovery, or at an impact): the melee order is dropped, so a recovery
 * ends without a new strike and a walk stops after its current edge. */
export function markMechTrashDue582(m:Mechanoid):void {
 const job=m.trash582;if(!job)return;
 job.due=true;if(holdsOrder(m,job))cancelMelee(m);
 m.path=[];dropGoal(m);
}
/** Pawn_JobTracker.Notify_DamageTaken for external violence: at most one
 * think per 180 ticks. Called by the mechanical impact transaction. */
export function noteMechTrashHarm582(m:Mechanoid,core:number):void {
 const job=m.trash582;if(!job||job.due)return;
 if(job.damageCheckCore!==undefined&&core<job.damageCheckCore+TRASH_DAMAGE_CHECK_CORE_581)return;
 job.damageCheckCore=core;markMechTrashDue582(m);
}
/** The job's checks on every decision tick, walking, striking or stunned
 * included (Pawn.TickInterval runs the job tracker under a stun or an EMP).
 * The Lord toil change (crashed-ship mechs back to defend), a psychic
 * berserk, the lost Lord or the end of its melee (target destroyed or
 * unreachable) ends it; checkOverrideOnExpire with expireRequiresEnemiesNearby
 * marks it due. The check spends no search budget; the think it asks for
 * waits for one. */
export function checkMechTrash582(w:World,m:Mechanoid,getBlocked:NavigationGrid):void {
 const job=m.trash582;if(!job)return;
 if(m.state==='dead'||m.state==='downed'||m.psychicBerserk417!==undefined||mechanicalDuty256(w,m)?.phase!=='assault'){endMechTrash582(m);return;}
 if(job.due)return;
 if(!holdsOrder(m,job)){endMechTrash582(m);return;}
 const now=w.tick*10;
 if(now<job.startCore+job.interval||!groupPawnInterval256(m.id,now,job.interval,10))return;
 if(enemiesNear582(w,m,getBlocked(),ENEMIES_NEARBY_REGIONS_582,mechEnemies582))markMechTrashDue582(m);
}
/** Schema 570's review of the route for a mechanoid at the assault: the Goto
 * job of JobGiver_AIGotoNearestHostile expires (enemies nearby) and the duty
 * is thought again. JobGiver_AIFightEnemies comes first: an enemy in sight
 * within its 65 cells (`seesEnemy`) is left to the mech's own acquisition at
 * the end of its edge; otherwise the trash givers run. True on a new job. */
export function reviewMechRoute582(w:World,m:Mechanoid,getBlocked:NavigationGrid,budget:SearchBudget,seesEnemy:()=>boolean):boolean {
 if(m.trash582||!m.path.length||m.melee?.order||m.ranged?.order||m.psychicBerserk417!==undefined||!budget.remaining)return false;
 if(m.state==='dead'||m.state==='downed'||mechanicalDuty256(w,m)?.phase!=='assault')return false;
 let nearest:{x:number;z:number}|undefined,best=Infinity;
 for(const q of w.pawns){
  if(q.state==='dead'||carrierOf(w,q.id))continue;
  const d=distanceSquared(m,q);if(d<best){best=d;nearest=q;}
 }
 if(!nearest)return false;
 const now=w.tick*10,interval=routeReviewInterval570(Math.abs(Math.round(nearest.x)-m.x)+Math.abs(Math.round(nearest.z)-m.z));
 if(!groupPawnInterval256(m.id,now,interval,10))return false;
 if(!enemiesNear582(w,m,getBlocked(),ENEMIES_NEARBY_REGIONS_582,mechEnemies582)||seesEnemy())return false;
 budget.remaining--;
 const choice=thinkTrashFor582(w,m,MECH_TRASHER_582,'close-distant',lazyAccess581(w,m,getBlocked));
 if(!choice)return false;
 startMechTrash582(w,m,choice);return true;
}

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const KEYS=new Set(['targetId','giver','startCore','interval','damageCheckCore','due']);
/** Shape of Mechanoid.trash582 (schema 582 and later). */
export function validMechTrashShape582(value:unknown,version:number,core:number):boolean {
 if(version<MECH_TRASH_SCHEMA_582||!object(value)||!Object.keys(value).every(k=>KEYS.has(k)))return false;
 return integer(value.targetId,1)&&TRASH_GIVERS_581.includes(value.giver as never)&&integer(value.startCore,0,core)&&integer(value.interval,450,500)
  &&(value.damageCheckCore===undefined||integer(value.damageCheckCore,Number(value.startCore),core+10))
  &&(value.due===undefined||value.due===true);
}
/** The job in its world: a mobile assaulting mech, no ranged order; a due
 * job holds no melee order nor route, a held one its own structure order (or
 * none once its target is gone); the target, if present, may be trashed. */
export function validateMechTrash582(w:World,m:Mechanoid):string[] {
 const job=m.trash582;if(!job)return [];
 const target=w.structures.find(s=>s.id===job.targetId),order=m.melee?.order;
 const bad=job.targetId>=w.nextId||m.state==='dead'||m.state==='downed'||m.psychicBerserk417!==undefined||!!m.ranged?.order
  ||mechanicalDuty256(w,m)?.phase!=='assault'
  ||(job.due?!!order||m.path.length>0||!!mechanicalOrder256(m)?.goal:order?!order.structure||order.targetId!==job.targetId:!!target)
  ||!!target&&!trashableBuilding581(w,target);
 return bad?['Invalid mechanoid trash job.']:[];
}
