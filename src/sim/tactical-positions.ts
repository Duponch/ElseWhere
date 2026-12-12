import {smartAvoidance477,smartFiringFactor477} from './raid-avoidance-477.ts';
import {smartRaid477} from './raid-smart-477.ts';
import {readsTurretAvoidance586} from './cast-position-avoid-586.ts';
import {resourceAt} from './farming.ts';
import {isAnimalTarget,isPawnTarget,type LivingTarget} from './combat-target.ts';
import {groundFire} from './fire-rules.ts';
import {captureStructureNavigation} from './structure-navigation.ts';
import {spikeTrapKnowsOf} from './spike-trap-state.ts';
import { distanceSquared } from './affiliation.ts';
import { candidateAccess } from './candidate-access.ts';
import { captureStandability } from './furniture-travel.ts';
import { findShotLine,type ShotGrid } from './combat-space.ts';
import { shotCover } from './combat-report.ts';
import { routeToCell } from './pathfinding.ts';
import { reservedServiceCells } from './service-reservations.ts';
import type { Cell,Pawn,World } from './types.ts';

/** Destination claims differ from passage permissions. Capture once per decision. */
export function tacticalClaims(world:World,pawn:Pawn):Set<number> {
  const claimed=reservedServiceCells(world,pawn.id);
  for(const other of world.pawns)if(other!==pawn&&other.state!=='dead') {
    claimed.add(other.z*world.width+other.x);
    if(other.motion&&other.motion.end>world.tick)claimed.add(other.motion.from.z*world.width+other.motion.from.x);
    const post=other.tactics?.post??other.draft?.target??(other.melee?.order?other.path.at(-1):undefined);
    if(post)claimed.add(post.z*world.width+post.x);
    // Schema 582: a grenade thrower reserves its cast position
    // (pawnDestinationReservationManager, Toils_Combat.GotoCastPosition).
    const cast=other.raid?.trash581?.post;if(cast)claimed.add(cast.z*world.width+cast.x);
  }
  return claimed;
}
export function firingPositionScore(from:Cell,target:Cell,cell:Cell,range:number,cover:number):number {
  const distance=distanceSquared(cell,target),optimal=(range*.8)**2;
  return (.3+(range>5?cover*.55:0))*Math.pow(.967,Math.sqrt(distanceSquared(from,cell)))
    *(1-.3*Math.abs(distance-optimal)/optimal)*(distance<25?.5:1);
}
/** Ranked candidates, then visibility/connectivity, then ONE weighted route.
 * No route search for every cover cell; no snapshot survives this decision. */
export function firingPosition(world:World,pawn:Pawn,target:LivingTarget,range:number,grid:ShotGrid,blocked:Uint8Array):{post:Cell;path:Cell[]}|undefined {
  const stands=captureStandability(world),claims=tacticalClaims(world,pawn),reach=candidateAccess(world,pawn,blocked,new Set());
  const available=(c:Cell)=>stands(c)&&!blocked[c.z*world.width+c.x]&&!claims.has(c.z*world.width+c.x)&&distanceSquared(c,target)>1.421**2;
  const hits=(c:Cell)=>findShotLine(grid,c,{cell:target,leans:!isAnimalTarget(target)&&!['sleeping','resting'].includes(target.state)},range).ok;
  // JobGiver_AIFightEnemy.TryGiveJob keeps the caster's cell when it can hit
  // from there with cover, or within five cells, before any search.
  const stays=()=>available(pawn)&&hits(pawn)&&(distanceSquared(pawn,target)<25||shotCover(grid,target,pawn).blockChance>.01);
  // Schema 586: every hostile human's CastPositionFinder reads the turret
  // avoid grid (TryGetAvoidGrid with onlyIfLordAllows false), Smart or not.
  if(readsTurretAvoidance586(world,pawn)){
    if(stays())return {post:{x:pawn.x,z:pawn.z},path:[]};
    const position=castPositionPost(world,pawn,target,range,grid,available,
      cell=>hits(cell)&&reach.has(cell.z*world.width+cell.x),true);
    const path=position?routeToCell(world,position,reach):null;
    return position&&path?{post:position,path}:undefined;
  }
  if(pawn.raid&&isPawnTarget(target)&&smartRaid477(world,pawn)){
    const position=castPositionPost(world,pawn,target,range,grid,available,
      cell=>hits(cell)&&reach.has(cell.z*world.width+cell.x),false);
    const path=position?routeToCell(world,position,reach):null;
    return position&&path?{post:position,path}:undefined;
  }
  if(stays())return {post:{x:pawn.x,z:pawn.z},path:[]};
  const candidates:{post:Cell;score:number;near:boolean;distance:number}[]=[];
  const radius=Math.ceil(range),dx=pawn.x-target.x,dz=pawn.z-target.z;
  for(let z=Math.max(0,target.z-radius);z<=Math.min(world.height-1,target.z+radius);z++)for(let x=Math.max(0,target.x-radius);x<=Math.min(world.width-1,target.x+radius);x++) {
    const post={x,z};if(distanceSquared(post,target)>range*range||!available(post))continue;
    candidates.push({post,score:firingPositionScore(pawn,target,post,range,shotCover(grid,target,post).blockChance),near:(x-target.x)*dx+(z-target.z)*dz>=0,distance:distanceSquared(pawn,post)});
  }
  candidates.sort((a,b)=>b.score-a.score||a.distance-b.distance||a.post.z-b.post.z||a.post.x-b.post.x);
  const valid=(c:typeof candidates[number])=>hits(c.post)&&reach.has(c.post.z*world.width+c.post.x);
  const near=candidates.find(c=>c.near&&valid(c));
  const winner=near&&near.score>.33?near:candidates.find(valid);
  if(!winner)return;
  const path=routeToCell(world,winner.post,reach);return path?{post:winner.post,path}:undefined;
}

/** CastPositionFinder.TryFindCastPosition for JobGiver_AIFightEnemies
 * (maxRangeFromTarget = range, cover wanted over 5 cells): the caster's cell
 * first, then the target's square on the caster's side of the perpendicular
 * line, the far side only when no spot scored over 0.33. Ties retain the
 * last valid Core CellRect candidate. Each score is multiplied by
 * max(0.1, (37.5 - avoid) / 37.5) from the turret avoid grid. The Smart
 * raids of 477 used it alone; from 586 (core586) every hostile human does,
 * and a tree on the cell (PassThroughOnly) weighs 0.4. */
function castPositionPost(world:World,pawn:Pawn,target:Cell,range:number,shots:ShotGrid,
 available:(c:Cell)=>boolean,reachable:(c:Cell)=>boolean,core586:boolean):Cell|undefined {
 const grid=smartAvoidance477(world),geometry=captureStructureNavigation(world);
 const fire=new Set((world.fires?.items??[]).filter(groundFire).map(f=>f.z*world.width+f.x));
 const spread=Math.ceil(range),range2=Math.fround(range*range);
 const f=Math.fround,dx=pawn.x-target.x,dz=pawn.z-target.z;
 const slope=f(-1/(dx?f(dz/dx):100000000)),intercept=f(target.z-target.x*slope);
 const above=(c:Cell)=>c.z>c.x*slope+intercept;
 const casterSide=above(pawn),originRange=Math.sqrt(distanceSquared(pawn,target));
 let best:Cell|undefined,preference=f(.001);
 const evaluate=(post:Cell)=>{
  const index=post.z*world.width+post.x,toTarget=distanceSquared(post,target);
  if(toTarget>range2||!available(post)||fire.has(index))return;
  const optimal=f(range*f(.8)*(range*f(.8)));
  const cover=range>5?shotCover(shots,target,post).blockChance:0;
  const travelled=f(Math.sqrt(distanceSquared(pawn,post)));
  const effectiveDistance=originRange>100?f(Math.max(0,travelled-(originRange-100))):travelled;
  let score=f(.3+cover*.55);
  score=f(score*Math.pow(f(.967),effectiveDistance));
  const relative=f(1-f(Math.abs(toTarget-optimal)/optimal));
  score=f(score*f(f(.7)+f(.3)*relative)*(toTarget<25?.5:1));
  if(core586&&resourceAt(world,index)?.kind==='tree')score=f(score*f(.4));
  score=f(score*smartFiringFactor477(grid[index]??0));
  if(score<preference||!reachable(post)||geometry.at(post).some(s=>s.spikeTrap&&spikeTrapKnowsOf(world,pawn,s)))return;
  best={x:post.x,z:post.z};preference=score;
 };
 evaluate(pawn);
 if(preference>=1)return best;
 const scan=(side:boolean)=>{
  for(let z=Math.max(0,target.z-spread);z<=Math.min(world.height-1,target.z+spread);z++){
   for(let x=Math.max(0,target.x-spread);x<=Math.min(world.width-1,target.x+spread);x++){
    const post={x,z};if(above(post)===side)evaluate(post);
   }
  }
 };
 scan(casterSide);
 if(!best||preference<=.33)scan(!casterSide);
 return best;
}
