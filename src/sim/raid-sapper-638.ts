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
import type {CandidateAccess} from './navigation-types.ts';
import type {NavigationGrid,SearchBudget} from './work-planner.ts';
import type {LightReader} from './light-environment.ts';
import {damageStructure} from './thing-damage.ts';
import {groundPile} from './ground-placement.ts';
import {setMaterialForbidden256} from './material-permission-256.ts';
import {chooseMeleeTool,meleeTools} from './melee-statistics.ts';
import {isBreachAxeTool402} from './breach-axe-402.ts';
import {healthRandom} from './health.ts';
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
/** TicksPerMoveDiagonal of the same pawn, 18 ticks. */
const DIAGONAL_COST_650=18;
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
 /** Schema 650, a sapper of the sappers' strategy (canMineNonMineables): the
  * wall or door mined at that cell, 40 damage a hit */
 structureId?:number;
 /** Schema 650: AttackMelee on the rock by a raider who cannot mine */
 melee?:true;
}
/** Schema 650 (raid-sappers-650.ts): structures mined and rock struck in melee. */
const SAP_TARGETS_SCHEMA_650=650;
/** JobDriver_Mine: damage of a hit on anything else than natural rock. */
export const SAP_STRUCTURE_DAMAGE_650=40;

const rockCost=(hp:number)=>SAPPER_COSTS_638.wallBase+Math.round(hp*SAPPER_COSTS_638.wallPerHitPoint)+SAPPER_COSTS_638.naturalExtra;
/** The blocker, its cell on the path and the cell before it. */
export interface SapperBlocker650 {rock?:Cell;structure?:Structure;at:Cell;before:Cell}
export interface SapperPath650 {
 /** PawnPath.FirstBlockingBuilding and its cellBefore; absent on a free path */
 blocker?:SapperBlocker650;
 /** the last cell reached (the goal) */
 goal:Cell;
}
/** The PassAllDestroyableThings path from `start` to one of `goals`, natural
 * rock and breachable buildings at PathFinderCostTuning's costs. Core's eight
 * directions (13 and 18 ticks a step); a diagonal step needs both orthogonal
 * cells free of rock and buildings. `extra` adds a cell's own cost (the avoid
 * grid of a smart Lord). Null when no destroyable path exists. */
export function sapperPath650(w:World,start:Cell,goals:ReadonlySet<number>,extra?:(index:number)=>number):SapperPath650|null {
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
 // One goal: an octile estimate keeps the search on its way. Several: Dijkstra.
 const only=goals.size===1?goals.values().next().value as number:-1,gx=only%width,gz=Math.floor(only/width);
 const estimate=(i:number):number=>{if(only<0)return 0;const dx=Math.abs(i%width-gx),dz=Math.abs(Math.floor(i/width)-gz);return STEP_COST_638*Math.max(dx,dz)+(DIAGONAL_COST_650-STEP_COST_638)*Math.min(dx,dz);};
 // A binary heap of keys cost x size + cell: ties broken by the cell index.
 const heap:number[]=[];
 const push=(key:number)=>{heap.push(key);let k=heap.length-1;while(k>0){const q=(k-1)>>1;if(heap[q]!<=key)break;heap[k]=heap[q]!;k=q;}heap[k]=key;};
 const pop=():number=>{const top=heap[0]!,last=heap.pop()!;if(heap.length){let k=0;const n=heap.length;for(;;){const a=2*k+1,b=a+1;let m=k,v=last;if(a<n&&heap[a]!<v){m=a;v=heap[a]!;}if(b<n&&heap[b]!<v)m=b;if(m===k)break;heap[k]=heap[m]!;k=m;}heap[k]=last;}return top;};
 const done=new Uint8Array(size);
 dist[origin]=0;push(estimate(origin)*size+origin);let goal=-1;
 while(heap.length){
  const i=pop()%size;if(done[i])continue;done[i]=1;
  if(goals.has(i)){goal=i;break;}
  const x=i%width,z=Math.floor(i/width),c=dist[i]!;
  // A diagonal step passes between two cells: neither may hold rock, a wall or a building.
  const free=(j:number)=>blockerCost[j]===0;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dz)continue;const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=width||nz>=w.height)continue;
   const j=nz*width+nx,b=blockerCost[j]!;if(b<0||done[j]||dx&&dz&&(!free(i+dx)||!free(i+dz*width)))continue;
   const n=c+(dx&&dz?DIAGONAL_COST_650:STEP_COST_638)+b+(b?0:direct(j))+(extra?extra(j):0);
   if(n<dist[j]!){dist[j]=n;parent[j]=i;push((n+estimate(j))*size+j);}
  }
 }
 if(goal<0)return null;
 const at=(j:number):Cell=>({x:j%width,z:Math.floor(j/width)});
 const path:number[]=[];for(let j=goal;j!==origin;j=parent[j]!)path.push(j);path.push(origin);path.reverse();
 for(let k=1;k<path.length;k++){const j=path[k]!;if(blockerCost[j]!>0&&(blocked[j]||owner.has(j))){
  const before=at(path[k-1]!),s=owner.get(j);
  return {goal:at(goal),blocker:s?{structure:s,at:at(j),before}:{rock:at(j),at:at(j),before}};
 }}
 return {goal:at(goal)};
}
/** The first blocker of that path, null on a free path or without a path. */
export function sapperBlocker638(w:World,start:Cell,goals:ReadonlySet<number>):SapperBlocker650|null {
 return sapperPath650(w,start,goals)?.blocker??null;
}

/** The rock at `rock`, or (schema 650) the wall or door holding that cell.
 * `prior` is the job just thought again: the same one goes on, keeping the
 * pick hit under way (JobDriver.IsContinuation). */
export function startSap638(w:World,p:Pawn,rock:Cell,post:Cell,draw:()=>number,o:{structureId?:number;melee?:true;prior?:RaidSap638}={}):void {
 const [min,max]=SAP_EXPIRY_638,q=o.prior,now=w.tick*10;
 const same=q&&q.x===rock.x&&q.z===rock.z&&q.structureId===o.structureId&&q.melee===o.melee&&q.post.x===post.x&&q.post.z===post.z&&q.hitAt!==undefined&&q.hitAt>=now&&p.x===post.x&&p.z===post.z;
 p.raid!.sap638={x:rock.x,z:rock.z,post:{x:post.x,z:post.z},startCore:now,interval:min+Math.floor(draw()*(max-min+1)),...same?{hitAt:q.hitAt}:{},
  ...o.structureId!==undefined?{structureId:o.structureId}:{},...o.melee?{melee:true as const}:{}};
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
 const wall=job.structureId===undefined?undefined:w.structures.find(s=>s.id===job.structureId);
 // FailOnDespawnedNullOrForbidden, the expiry, or a hurt raider's override check.
 if(!tile||(job.structureId===undefined?tile.terrain!=='rock':!wall)||now>=job.startCore+job.interval||p.harmAt574!==undefined&&p.harmAt574>job.startCore){endSap638(p);return false;}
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
 if(job.melee){
  // JobDriver_AttackMelee on the Mineable: a random tool, its damage, then its recovery.
  if(job.hitAt!==undefined&&now<job.hitAt){p.state='idle';return true;}
  const state={rng:w.rng},random=()=>healthRandom(state),tool=chooseMeleeTool(meleeTools(w,p),random);
  if(!tool){endSap638(p);return false;}
  const raw=Math.max(1,tool.damage*(.8+random()*.4)),floor=Math.floor(raw),damage=floor+(random()<raw-floor?1:0);w.rng=state.rng;
  p.state='working';
  const opened=strikeMineable(w,undefined,{x:job.x,z:job.z},undefined,undefined,isBreachAxeTool402(tool.id)&&tool.id.endsWith('-demolish')?Math.round(damage*10*.75):damage);
  if(opened){endSap638(p);return true;}
  job.hitAt=now+tool.cooldownCore;
  return true;
 }
 const speed=sapperMiningSpeed638(p);if(speed<=0){endSap638(p);return false;}
 // Pawn.Reserve(MineTarget): another raider already mining this target keeps it.
 if(job.hitAt===undefined&&sapReserved650(w,p,job)){p.state='idle';return true;}
 p.state='working';
 if(job.hitAt===undefined){job.hitAt=now+pickDuration(speed);return true;}
 if(now<job.hitAt)return true;
 if(wall){
  if(!damageStructure(w,wall,SAP_STRUCTURE_DAMAGE_650,'melee',w.rng,{core:now,rawAmount:SAP_STRUCTURE_DAMAGE_650,instigatorKey:`pawn:${p.id}`})){endSap638(p);return false;}
  if(!p.raid?.sap638)return true;
  if(!w.structures.includes(wall)){endSap638(p);return true;}
 }else if(strikeMineable(w,p,{x:job.x,z:job.z})){
  // Mineable.TrySpawnYield: what a miner of another faction digs out is forbidden.
  const pile=groundPile(w,job);if(pile&&p.faction==='outlaws')setMaterialForbidden256(pile,true);
  endSap638(p);return true;
 }
 job.hitAt=now+pickDuration(speed);
 return true;
}
/** Pawn.CanReserve(blocker): another raider or machine mines this target
 * already, or (`walking`) is on its way to it. AttackMelee reserves nothing. */
export function sapReserved650(w:World,actor:{id:number},at:Cell,walking=false):boolean {
 const holds=(job:RaidSap638|undefined)=>!!job&&!job.melee&&(walking||job.hitAt!==undefined)&&job.x===at.x&&job.z===at.z;
 return w.pawns.some(q=>q.id!==actor.id&&q.state!=='dead'&&q.state!=='downed'&&holds(q.raid?.sap638))
  ||(w.mechanoids??[]).some(m=>m.id!==actor.id&&m.state!=='dead'&&m.state!=='downed'&&holds(m.sap650));
}
/** Where the target is touched from: the cell before it on the path, else
 * another reachable cell around it (PathEndMode.Touch). */
export function sapPost650(w:World,at:Cell,before:Cell,access:CandidateAccess):Cell|undefined {
 const has=(c:Cell)=>c.x>=0&&c.z>=0&&c.x<w.width&&c.z<w.height&&access.has(c.z*w.width+c.x);
 return [before,...[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dz])=>({x:at.x+dx!,z:at.z+dz!}))].find(has);
}
/** Schema 638: a sapping job in a save. */
export function validSap638(w:World,p:Pawn,value:unknown):boolean {
 if(!sapper638(w.schemaVersion)||!value||typeof value!=='object'||Array.isArray(value))return false;
 const v=value as Record<string,unknown>,keys=Object.keys(v);
 const later=Number(w.schemaVersion)>=SAP_TARGETS_SCHEMA_650;
 if(!['x','z','post','startCore','interval'].every(k=>keys.includes(k))||!keys.every(k=>['x','z','post','startCore','interval','hitAt',...later?['structureId','melee']:[]].includes(k)))return false;
 const int=(n:unknown,min:number,max:number)=>Number.isSafeInteger(n)&&Number(n)>=min&&Number(n)<=max;
 const now=w.tick*10,post=v.post as Record<string,unknown>|null;
 // The rock may have been opened by another hand since the sapper's last
 // decision: the job then ends at its next one (FailOnDespawnedNullOrForbidden).
 if(!int(v.x,0,w.width-1)||!int(v.z,0,w.height-1))return false;
 if(!post||typeof post!=='object'||Object.keys(post).length!==2||!int(post.x,0,w.width-1)||!int(post.z,0,w.height-1)||Math.max(Math.abs(Number(post.x)-Number(v.x)),Math.abs(Number(post.z)-Number(v.z)))!==1)return false;
 if(!int(v.startCore,0,now)||!int(v.interval,SAP_EXPIRY_638[0],SAP_EXPIRY_638[1]))return false;
 // The longest pick hit: Round(100 / 0.6).
 if(v.hitAt!==undefined&&(!int(v.hitAt,Number(v.startCore),now+(v.melee?1000:pickDuration(NPC_MIN_MINING_SPEED_638)))||p.x!==Number(post.x)||p.z!==Number(post.z)))return false;
 if(v.melee!==undefined&&(v.melee!==true||v.structureId!==undefined)||v.structureId!==undefined&&!int(v.structureId,1,w.nextId-1))return false;
 return !p.raid?.exiting&&!p.raid?.trash581;
}
