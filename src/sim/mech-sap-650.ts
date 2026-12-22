import {routeToCell} from './pathfinding.ts';
import {candidateAccess} from './candidate-access.ts';
import {mechaAssessment} from './mechanoid-health.ts';
import {mechanicalDuty256,mechanicalOrder256} from './temple-mech-duty-256.ts';
import {strikeMineable} from './mining.ts';
import {pickDuration,rockMaxHP} from './mining-rules.ts';
import {groundPile} from './ground-placement.ts';
import {setMaterialForbidden256} from './material-permission-256.ts';
import {wanderCell614} from './raid-breach-behavior-614.ts';
import {NPC_MIN_MINING_SPEED_638,SAP_EXPIRY_638,sapPost650,sapReserved650,type RaidSap638} from './raid-sapper-638.ts';
import {healthRandom} from './health.ts';
import type {Mechanoid} from './mechanoid-state.ts';
import type {SearchBudget} from './work-planner.ts';
import type {CandidateAccess} from './navigation-types.ts';
import type {Cell,World} from './types.ts';

/* Schema 650: an assaulting machine digs the natural rock closing the colony.
 * JobGiver_AISapper is in the machines' AssaultColony duty too, and nothing
 * disables their MiningSpeed: StatWorker.IsDisabledFor answers false without a
 * story, and a skill factor is 1 without skills. A machine therefore mines
 * like a raider, a hit of 80 every Round(100 / MiningSpeed) ticks, one machine
 * to a rock (DigUtility.PassBlockerJob), the others waiting nearby. A wall or
 * a door is still struck in melee (canMineNonMineables false). */
export const mechSap650=(version:unknown):boolean=>Number(version)>=650;
/** Pawn_JobTracker.Notify_DamageTaken: at most one check per 180 ticks. */
const HARM_CHECK_CORE_650=180;
/** WaitNearJob: a cell within 10 cells for 500 ticks, or 20 ticks in place. */
const WAIT_NEAR_RADIUS_650=10,WAIT_GOTO_TICKS_650=50,WAIT_TICKS_650=2;

export interface MechSap650 extends RaidSap638 {
 /** a damage asked for a new think (Pawn_JobTracker.CheckForJobOverride) */
 due?:true;
}
/** MiningSpeed of a machine: 1, times manipulation and half of sight (never
 * above 1), at least the 0.6 of a non-player miner. */
export function mechMiningSpeed650(m:Mechanoid):number {
 const {manipulation,sight}=mechaAssessment(m).capacities;
 if(manipulation<=0)return 0;
 return Math.max(NPC_MIN_MINING_SPEED_638,manipulation*(.5+.5*Math.min(1,sight)));
}
export function endMechSap650(m:Mechanoid):void {
 if(!m.sap650)return;
 delete m.sap650;m.path=[];const order=mechanicalOrder256(m);if(order)order.goal=null;
}
export function noteMechSapHarm650(m:Mechanoid,atCore:number):void {
 if(m.sap650&&atCore>=m.sap650.startCore+HARM_CHECK_CORE_650)m.sap650.due=true;
}
/** One decision of the held job: 'walk' (m.path is set), 'busy' at the rock, or
 * 'think' once it ended (the caller then thinks the duty again). */
export function advanceMechSap650(w:World,m:Mechanoid,blocked:Uint8Array,budget:SearchBudget):'walk'|'busy'|'think' {
 const job=m.sap650!,now=w.tick*10,tile=w.tiles[job.z*w.width+job.x];
 if(tile?.terrain!=='rock'||mechMiningSpeed650(m)<=0){endMechSap650(m);return 'think';}
 if(job.due||now>=job.startCore+job.interval)return 'think';
 const {post}=job;
 if(m.x!==post.x||m.z!==post.z){
  if(m.path.length)return 'walk';
  if(!budget.remaining||m.planCooldown)return 'busy';
  budget.remaining--;m.planCooldown=20;
  const route=routeToCell(w,post,candidateAccess(w,m,blocked,new Set(),true));
  if(!route?.length){endMechSap650(m);return 'busy';}
  m.path=route;const order=mechanicalOrder256(m);if(order)order.goal={...post};
  return 'walk';
 }
 m.path=[];const order=mechanicalOrder256(m);if(order)order.goal=null;
 if(job.hitAt===undefined){
  if(sapReserved650(w,m,job)){endMechSap650(m);return 'think';}
  job.hitAt=now+pickDuration(mechMiningSpeed650(m));return 'busy';
 }
 if(now<job.hitAt)return 'busy';
 // JobDriver_Mine: 80 damage to natural rock; what falls out is forbidden.
 if(strikeMineable(w,undefined,{x:job.x,z:job.z},undefined,undefined,Math.min(MECH_PICK_DAMAGE_650,rockMaxHP(tile)))){
  const pile=groundPile(w,job);if(pile)setMaterialForbidden256(pile,true);
  endMechSap650(m);return 'busy';
 }
 job.hitAt=now+pickDuration(mechMiningSpeed650(m));
 return 'busy';
}
/** JobDriver_Mine.BaseDamageToNaturalRock. */
export const MECH_PICK_DAMAGE_650=80;
/** DigUtility.PassBlockerJob for the rock on the machine's path: its job, or
 * the wait near a rock already mined. The machine's path is set in the second
 * case. `prior` is the job just thought again: the same one keeps its hit. */
export function startMechSap650(w:World,m:Mechanoid,rock:Cell,before:Cell,access:CandidateAccess,prior?:MechSap650):boolean {
 const draw=()=>healthRandom(w);
 if(mechMiningSpeed650(m)<=0)return false;
 if(sapReserved650(w,m,rock,true)){
  const c=wanderCell614(w,m,before,access,WAIT_NEAR_RADIUS_650),path=c&&routeToCell(w,c,access);
  m.path=path??[];m.planCooldown=path?.length?WAIT_GOTO_TICKS_650:WAIT_TICKS_650;
  const order=mechanicalOrder256(m);if(order)order.goal=m.path.length?{...m.path.at(-1)!}:null;
  return true;
 }
 const post=sapPost650(w,rock,before,access);if(!post)return false;
 const [min,max]=SAP_EXPIRY_638,now=w.tick*10;
 const same=prior&&prior.x===rock.x&&prior.z===rock.z&&prior.hitAt!==undefined&&prior.hitAt>=now&&prior.post.x===post.x&&prior.post.z===post.z&&m.x===post.x&&m.z===post.z;
 m.sap650={x:rock.x,z:rock.z,post:{x:post.x,z:post.z},startCore:now,interval:min+Math.floor(draw()*(max-min+1)),...same?{hitAt:prior.hitAt!}:{}};
 m.path=[];m.planCooldown=0;const order=mechanicalOrder256(m);if(order)order.goal=null;
 return true;
}

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const integer=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
const KEYS=['x','z','post','startCore','interval'];
/** Shape of Mechanoid.sap650. */
export function validMechSapShape650(value:unknown,version:number,core:number):boolean {
 if(!mechSap650(version)||!object(value)||!KEYS.every(k=>Object.hasOwn(value,k))||!Object.keys(value).every(k=>KEYS.includes(k)||k==='hitAt'||k==='due'))return false;
 const post=value.post;
 return integer(value.x,0)&&integer(value.z,0)&&object(post)&&Object.keys(post).length===2&&integer(post.x,0)&&integer(post.z,0)
  &&Math.max(Math.abs(post.x-value.x),Math.abs(post.z-value.z))===1&&integer(value.startCore,0,core)&&integer(value.interval,SAP_EXPIRY_638[0],SAP_EXPIRY_638[1])
  &&(value.hitAt===undefined||integer(value.hitAt,Number(value.startCore),core+pickDuration(NPC_MIN_MINING_SPEED_638)))&&(value.due===undefined||value.due===true);
}
/** The job in its world: a mobile machine of an assault, on the map, without
 * another job, standing at its post while it strikes. */
export function validateMechSap650(w:World,m:Mechanoid):string[] {
 const job=m.sap650;if(!job)return [];
 const bad=job.x>=w.width||job.z>=w.height||job.post.x>=w.width||job.post.z>=w.height||m.state==='dead'||m.state==='downed'||!!m.trash582||!!m.melee?.order||!!m.ranged?.order
  ||m.psychicBerserk417!==undefined||mechanicalDuty256(w,m)?.phase!=='assault'||job.hitAt!==undefined&&(m.x!==job.post.x||m.z!==job.post.z);
 return bad?['Invalid mechanoid sapping job.']:[];
}
