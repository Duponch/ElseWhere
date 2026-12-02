import type {ImportContext} from './convert.ts';
import {at,num,text,type XmlNode} from './xml.ts';
import {effectiveCore297} from '../../sim/core-phase-297.ts';
import {doorAt,doorOpenTicks,doorWait} from '../../sim/door-rules.ts';
import {isPowerActive} from '../../sim/power-rules.ts';
import {coreMoveDuration297,CORE_MOVE_DIAGONAL297,HUMAN_MOVE_SPEED297} from '../../sim/human-move-core-297.ts';
import {MIN_PAWN_SPEED_V87,maxPawnSpeedFactor307} from '../../sim/travel-validation.ts';
import type {Cell,Pawn} from '../../sim/types.ts';
import type {TravelSegment} from '../../sim/travel-timing.ts';

export function importedMovementCell(ctx:ImportContext,node:XmlNode|undefined,path:string):Cell|undefined {
 const match=/^\(\s*(-?\d+),\s*-?\d+,\s*(-?\d+)\s*\)$/.exec(text(node,path)??'');
 if(!match)return;const cell=ctx.coordinates.cell({x:Number(match[1]),z:Number(match[2])});return ctx.inside(cell)?cell:undefined;
}
export interface ImportedMovement {x:number;z:number;path:Cell[];moveCooldown:number;motion?:TravelSegment;detail:string}
/** Core persists a destination and one charged edge, never PawnPath's future
 * nodes. Rebuild that suffix from the retained edge when its clock fits the
 * human motor. This reader neither changes the actor nor consumes RNG. */
export function readImportedChargedEdge(ctx:ImportContext,p:Pawn,node:XmlNode|undefined,
 route:(from:Cell)=>Cell[]|null|undefined,edgeAllowed:(from:Cell,to:Cell)=>boolean):ImportedMovement&{motion:TravelSegment}|undefined {
 const from={x:p.x,z:p.z},now=effectiveCore297(ctx.w),next=importedMovementCell(ctx,node,'pather/nextCell');
 const total=num(node,'pather/nextCellCostInitial'),left=num(node,'pather/nextCellCostLeft');
 if(at(node,'pather')&&text(node,'pather/moving')!=='False'&&next&&total!==undefined&&left!==undefined
   &&Number.isFinite(total)&&total>0&&total<=450&&left>0&&left<total
   &&Math.max(Math.abs(next.x-from.x),Math.abs(next.z-from.z))===1){
  const speedFactor=60/(HUMAN_MOVE_SPEED297*total)*(next.x!==from.x&&next.z!==from.z?CORE_MOVE_DIAGONAL297:1),
   start=(now-(total-left))/10,end=(now+left)/10;
  if(start>=0&&speedFactor>=MIN_PAWN_SPEED_V87&&speedFactor<=maxPawnSpeedFactor307(ctx.w.schemaVersion)
    &&Math.abs(coreMoveDuration297(from,next,speedFactor,0,false)-total/10)<1e-7&&edgeAllowed(from,next)){
   // StartPath, also used after a Core reload, drops this edge when an
   // operable door still makes the pawn wait. Powered doors opening in at
   // most 20 Core ticks do not require that reset.
   const door=doorAt(ctx.w,next);
   if(door?.door&&(!isPowerActive(door)||doorOpenTicks(door)>2)&&doorWait(door,now/10)>0)return;
   const path=route(next);if(!path)return;
   return {...next,path,moveCooldown:left/10,motion:{from,to:next,start,end,speedFactor,coreMove297:true},
    detail:'Destination et coût restant du pas Core conservés; seule la suite du chemin, non sauvegardée par Core, est recalculée.'};
  }
 }
}
export function readImportedMovement(ctx:ImportContext,p:Pawn,node:XmlNode|undefined,
 route:(from:Cell)=>Cell[]|null|undefined,edgeAllowed:(from:Cell,to:Cell)=>boolean):ImportedMovement|undefined {
 const edge=readImportedChargedEdge(ctx,p,node,route,edgeAllowed);if(edge)return edge;
 const from={x:p.x,z:p.z};
 const path=route(from);if(!path)return;
 return {...from,path,moveCooldown:0,detail:'Destination conservée; chemin recalculé depuis la case source. Le pas Core partiel, absent ou incompatible avec le moteur humain, n’est pas repris.'};
}
export function applyImportedMovement(p:Pawn,m:ImportedMovement):void {
 p.x=m.x;p.z=m.z;p.path=m.path;p.moveCooldown=m.moveCooldown;p.state='moving';
 if(m.motion)p.motion=m.motion;else delete p.motion;
}
