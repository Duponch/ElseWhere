import {footprintCells} from './definitions.ts';
import {isBreachableBarrier} from './barriers.ts';
import {isRoomDoor} from './door-rules.ts';
import {structureMaxHp} from './thing-damage-rules.ts';
import {blockedCells,canStep,routeToCell} from './pathfinding.ts';
import {candidateAccess} from './candidate-access.ts';
import {startTravel} from './movement.ts';
import {shiftActorPath297} from './actor-path-source-297.ts';
import {strikeMineable} from './mining.ts';
import {pickDuration,rockMaxHP} from './mining-rules.ts';
import {miningWorkSpeed} from './mining-skills.ts';
import {backgroundWorkRefusal} from './colonist-backgrounds.ts';
import {breachDirectCosts635} from './raid-breach-635.ts';
import {RAID_ARRIVAL_SCHEMA_638} from './raid-arrival-638.ts';
import type {NavigationGrid,SearchBudget} from './work-planner.ts';
import type {LightReader} from './light-environment.ts';
import type {Cell,Pawn,Structure,World} from './types.ts';

/* Schema 638: JobGiver_AISapper of the AssaultColony duty (Core 1.6), when no
 * route reaches the colony even through its walls and doors: the path is
 * found with TraverseMode.PassAllDestroyableThings, natural rock included,
 * and the first blocking thing on it (PawnPath.FirstBlockingBuilding) is
 * opened by DigUtility.PassBlockerJob. The AssaultColony duty sets
 * canMineNonMineables false and leaves canMineMineables true: a raider who
 * can mine digs the rock with JobDriver_Mine (a pick hit every
 * Round(100 / MiningSpeed) ticks, MiningSpeed at least 0.6 for a non-player
 * pawn, 80 damage to natural rock), a wall or a door is attacked in melee as
 * before. The job expires after 450 to 550 ticks
 * (ExpiryInterval_ShooterSucceeded) and the duty is thought again. */
export const sapper638=(version:unknown):boolean=>Number(version)>=RAID_ARRIVAL_SCHEMA_638;
/** PathFinderCostTuning.DefaultTuning: costBlockedWallBase 70,
 * costBlockedWallExtraPerHitPoint 0.2, costBlockedWallExtraForNaturalWalls 0,
 * costBlockedDoor 50, costBlockedDoorPerHitPoint 0.2. */
export const SAPPER_COSTS_638=Object.freeze({wallBase:70,wallPerHitPoint:.2,naturalExtra:0,doorBase:50,doorPerHitPoint:.2});
/** A human's cardinal step for the path search (Core: TicksPerMoveCardinal of
 * a 4.6-speed pawn, 13 ticks). */
const STEP_COST_638=13;
/** JobGiver_AIFightEnemy.ExpiryInterval_ShooterSucceeded. */
export const SAP_EXPIRY_638=[450,550] as const;
/** JobDriver_Mine.MinMiningSpeedFactorForNPCs. */
export const NPC_MIN_MINING_SPEED_638=.6;

/** The pick hit a raider sapping the rock is making. */
export interface RaidSap638 {
 /** the rock cell mined */
 x:number;z:number;
 /** the cell before the rock (PawnPath.FirstBlockingBuilding's cellBefore), where the raider stands */
 post:Cell;
 /** Job.startTick and its expiry interval (Core ticks) */
 startCore:number;interval:number;
 /** the next pick hit (Core tick), once at the post */
 hitAt?:number;
}

const rockCost=(hp:number)=>SAPPER_COSTS_638.wallBase+Math.round(hp*SAPPER_COSTS_638.wallPerHitPoint)+SAPPER_COSTS_638.naturalExtra;
/** The first blocker of the PassAllDestroyableThings path from `start` to one
 * of `goals`: natural rock or a breachable building, and the cell before it.
 * Cardinal steps as the strategic graph of raid-space.ts. Null when no
 * destroyable path exists or the path has no blocker. */
export function sapperBlocker638(w:World,start:Cell,goals:ReadonlySet<number>):{rock?:Cell;structure?:Structure;before:Cell}|null {
 const width=w.width,size=width*w.height,blocked=blockedCells(w),direct=breachDirectCosts635(w);
 const blockerCost=new Int32Array(size).fill(-1),owner=new Map<number,Structure>();
 for(let i=0;i<size;i++){if(!blocked[i])blockerCost[i]=0;else{const t=w.tiles[i]!;if(t.terrain==='rock')blockerCost[i]=rockCost(Math.max(0,rockMaxHP(t)-(t.miningDamage??0)));}}
 for(const s of w.structures){
  if(!isBreachableBarrier(s)||s.kind!=='wall'&&s.door?.open)continue;
  const hp=Math.max(0,structureMaxHp(s,w.schemaVersion)-(s.damage??0)),door=isRoomDoor(s.kind);
  const cost=door?SAPPER_COSTS_638.doorBase+Math.round(hp*SAPPER_COSTS_638.doorPerHitPoint):SAPPER_COSTS_638.wallBase+Math.round(hp*SAPPER_COSTS_638.wallPerHitPoint);
  for(const c of footprintCells(s)){const i=c.z*width+c.x;if(i<0||i>=size||w.tiles[i]!.terrain==='rock')continue;blockerCost[i]=cost;owner.set(i,s);}
 }
 const origin=start.z*width+start.x,dist=new Float64Array(size).fill(Infinity),parent=new Int32Array(size).fill(-1);
 // A binary heap of keys cost x size + cell: ties broken by the cell index.
 const heap:number[]=[];
 const push=(key:number)=>{heap.push(key);let k=heap.length-1;while(k>0){const q=(k-1)>>1;if(heap[q]!<=key)break;heap[k]=heap[q]!;k=q;}heap[k]=key;};
 const pop=():number=>{const top=heap[0]!,last=heap.pop()!;if(heap.length){let k=0;const n=heap.length;for(;;){const a=2*k+1,b=a+1;let m=k,v=last;if(a<n&&heap[a]!<v){m=a;v=heap[a]!;}if(b<n&&heap[b]!<v)m=b;if(m===k)break;heap[k]=heap[m]!;k=m;}heap[k]=last;}return top;};
 dist[origin]=0;push(origin);let goal=-1;
 while(heap.length){
  const key=pop(),i=key%size,c=(key-i)/size;if(c>dist[i]!)continue;
  if(goals.has(i)){goal=i;break;}
  const x=i%width;
  const relax=(j:number)=>{const b=blockerCost[j]!;if(b<0)return;const n=c+STEP_COST_638+b+(b?0:direct(j));if(n<dist[j]!){dist[j]=n;parent[j]=i;push(n*size+j);}};
  if(i>=width)relax(i-width);if(x+1<width)relax(i+1);if(i+width<size)relax(i+width);if(x)relax(i-1);
 }
 if(goal<0)return null;
 const path:number[]=[];for(let j=goal;j!==origin;j=parent[j]!)path.push(j);path.push(origin);path.reverse();
 for(let k=1;k<path.length;k++){const j=path[k]!;if(blockerCost[j]!>0&&(blocked[j]||owner.has(j))){
  const before={x:path[k-1]!%width,z:Math.floor(path[k-1]!/width)},at={x:j%width,z:Math.floor(j/width)},s=owner.get(j);
  return s?{structure:s,before}:{rock:at,before};
 }}
 return null;
}

export function startSap638(w:World,p:Pawn,rock:Cell,post:Cell,draw:()=>number):void {
 const [min,max]=SAP_EXPIRY_638;
 p.raid!.sap638={x:rock.x,z:rock.z,post:{x:post.x,z:post.z},startCore:w.tick*10,interval:min+Math.floor(draw()*(max-min+1))};
}
export function endSap638(p:Pawn):void {const r=p.raid;if(!r?.sap638)return;delete r.sap638;p.path=[];r.goal=null;}
/** The raider's MiningSpeed for JobDriver_Mine, 0 when mining is disabled for
 * it (StatWorker.IsDisabledFor: an incapable background or no capacity). */
export function sapperMiningSpeed638(p:Pawn):number {
 if(backgroundWorkRefusal(p,'mine'))return 0;
 const speed=miningWorkSpeed(p);return speed>0?Math.max(NPC_MIN_MINING_SPEED_638,speed):0;
}
/** One decision of the held sapping job; false when it ended and the duty is
 * thought again. */
export function advanceSap638(w:World,p:Pawn,getBlocked:NavigationGrid,budget:SearchBudget,getLight:LightReader):boolean {
 const r=p.raid!,job=r.sap638;if(!job)return false;
 const now=w.tick*10,tile=w.tiles[job.z*w.width+job.x];
 // FailOnDespawnedNullOrForbidden, the expiry, or a hurt raider's override check.
 if(!tile||tile.terrain!=='rock'||now>=job.startCore+job.interval||p.harmAt574!==undefined&&p.harmAt574>job.startCore){endSap638(p);return false;}
 const post=job.post;
 if(p.x!==post.x||p.z!==post.z){
  if(!p.path.length){
   if(!budget.remaining||p.planCooldown){p.state='idle';return true;}
   budget.remaining--;p.planCooldown=20;
   const route=routeToCell(w,post,candidateAccess(w,p,getBlocked(),new Set()));
   if(!route?.length){endSap638(p);return true;}
   p.path=route;r.goal={...post};p.planCooldown=0;
  }
  const next=p.path[0]!;
  if(!canStep(w,p,next,getBlocked(),new Set())){p.path=[];r.goal=null;p.planCooldown=0;p.state='idle';return true;}
  p.state='moving';if(startTravel(w,p,next,getLight))shiftActorPath297(p.path);
  return true;
 }
 p.path=[];r.goal=null;
 // FailOnCannotTouch (PathEndMode.Touch from the cell before the rock).
 if(Math.max(Math.abs(post.x-job.x),Math.abs(post.z-job.z))!==1){endSap638(p);return false;}
 if(p.melee?.strike||p.shooting?.stance||(p.motion?.end??0)>w.tick){p.state='idle';return true;}
 const speed=sapperMiningSpeed638(p);if(speed<=0){endSap638(p);return false;}
 // Pawn.Reserve(MineTarget): another raider already mining this rock keeps it.
 if(w.pawns.some(q=>q.id!==p.id&&q.state!=='dead'&&q.state!=='downed'&&q.raid?.sap638?.hitAt!==undefined&&q.raid.sap638.x===job.x&&q.raid.sap638.z===job.z)&&job.hitAt===undefined){p.state='idle';return true;}
 p.state='working';
 if(job.hitAt===undefined){job.hitAt=now+pickDuration(speed);return true;}
 if(now<job.hitAt)return true;
 if(strikeMineable(w,p,{x:job.x,z:job.z})){endSap638(p);return true;}
 job.hitAt=now+pickDuration(speed);
 return true;
}
/** Schema 638: a sapping job in a save. */
export function validSap638(w:World,p:Pawn,value:unknown):boolean {
 if(!sapper638(w.schemaVersion)||!value||typeof value!=='object'||Array.isArray(value))return false;
 const v=value as Record<string,unknown>,keys=Object.keys(v);
 if(!['x','z','post','startCore','interval'].every(k=>keys.includes(k))||!keys.every(k=>['x','z','post','startCore','interval','hitAt'].includes(k)))return false;
 const int=(n:unknown,min:number,max:number)=>Number.isSafeInteger(n)&&Number(n)>=min&&Number(n)<=max;
 const now=w.tick*10,post=v.post as Record<string,unknown>|null;
 // The rock may have been opened by another hand since the sapper's last
 // decision: the job then ends at its next one (FailOnDespawnedNullOrForbidden).
 if(!int(v.x,0,w.width-1)||!int(v.z,0,w.height-1))return false;
 if(!post||typeof post!=='object'||Object.keys(post).length!==2||!int(post.x,0,w.width-1)||!int(post.z,0,w.height-1)||Math.max(Math.abs(Number(post.x)-Number(v.x)),Math.abs(Number(post.z)-Number(v.z)))!==1)return false;
 if(!int(v.startCore,0,now)||!int(v.interval,SAP_EXPIRY_638[0],SAP_EXPIRY_638[1]))return false;
 // The longest pick hit: Round(100 / 0.6).
 if(v.hitAt!==undefined&&(!int(v.hitAt,Number(v.startCore),now+pickDuration(NPC_MIN_MINING_SPEED_638))||p.x!==Number(post.x)||p.z!==Number(post.z)))return false;
 return !p.raid?.exiting&&!p.raid?.trash581;
}
