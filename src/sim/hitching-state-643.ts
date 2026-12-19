/** Schema 643: caravan hitching spot and the ropes on a spot, read-only
 * helpers without dependencies on the rope jobs (Core 1.6.4871
 * Pawn_RopeTracker, CompHitchingSpot, JobDriver_RopeRoamerToHitchingPost,
 * JobGiver_WanderRoped). The rope jobs themselves are in hitching-643.ts. */
import {structureById} from './structure-navigation.ts';
import type {Cell,Pawn,Structure,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

export const HITCHING_SCHEMA_643=643;
export const isHitchSchema643=(version:unknown):boolean=>Number(version)>=HITCHING_SCHEMA_643;
/** JobDriver_RopeRoamerToHitchingPost.HasRopeeArrived: InHorDistOf(post, 2). */
export const HITCH_ARRIVAL_RADIUS643=2;
/** ThinkNode_ForbidOutsideFlagRadius (RopedPawn subtree, = Pawn_RopeTracker.RopeLength):
 * a roped animal eats and rests within 8 cells of its spot. */
export const ROPED_NEED_RADIUS643=8;
/** JobGiver_WanderRoped: wanderRadius 6, ticksBetweenWandersRange 125~200. */
export const ROPED_WANDER_RADIUS643=6;
export const ROPED_WANDER_WAIT_MIN643=125,ROPED_WANDER_WAIT_MAX643=200;

/** Pawn_RopeTracker.ropedTo as a cell (IsRopedToSpot), with the hitching
 * spot standing there when RopeToSpot found one (hitchingSpotInt). */
export interface RopeSpot643 {x:number;z:number;spotId?:number}

/** The spot an animal is roped to, from schema 643. */
export const ropedSpot643=(world:Pick<World,'schemaVersion'>,a:WildAnimal):RopeSpot643|undefined=>isHitchSchema643(world.schemaVersion)?a.domestic?.rope643:undefined;

/** A spot structure of the colony: Core allBuildingsHitchingPosts holds the
 * CaravanPackingSpot (the hitching spot's defName). */
export function hitchingSpot643(world:World,id:number|undefined):Structure|undefined {
  const s=id===undefined?undefined:structureById(world,id);
  return s?.kind==='caravan-packing-spot'?s:undefined;
}

/** Pawn_RopeTracker.RopeToSpot: the hitching spot standing on that cell, if any. */
export function spotOn643(world:World,c:Cell):Structure|undefined {
  return world.structures.find(s=>s.kind==='caravan-packing-spot'&&s.x===c.x&&s.z===c.z);
}

/** HasRopeeArrived of the hitching job: the handler within 2 cells of the
 * spot. The district check of Core (same district for spot, handler and
 * animal) is not reproduced: the animals walk on their handler's rope. */
export function hitchArrived643(world:World,pawn:Pawn,spotId:number):boolean {
  const spot=hitchingSpot643(world,spotId);
  return !!spot&&(pawn.x-spot.x)**2+(pawn.z-spot.z)**2<=HITCH_ARRIVAL_RADIUS643**2;
}

/** Inside the roped radius of a need (food, rest). */
export function withinRope643(rope:RopeSpot643|undefined,c:Cell):boolean {
  return !rope||(c.x-rope.x)**2+(c.z-rope.z)**2<=ROPED_NEED_RADIUS643**2;
}

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const int=(v:unknown,min=0,max=Number.MAX_SAFE_INTEGER):v is number=>Number.isSafeInteger(v)&&Number(v)>=min&&Number(v)<=max;
/** Saved rope of a domestic animal: a cell, and the hitching spot standing
 * on that very cell when it names one. Refused below schema 643. */
export function validRopeSpot643(value:unknown,version:number,structures:readonly Structure[]|undefined):boolean {
  if(!isHitchSchema643(version)||!object(value))return false;
  const k=Object.keys(value);
  if(!k.every(x=>x==='x'||x==='z'||x==='spotId')||!Object.hasOwn(value,'x')||!Object.hasOwn(value,'z')||!int(value.x)||!int(value.z))return false;
  if(!Object.hasOwn(value,'spotId'))return true;
  if(!int(value.spotId,1))return false;
  return !structures||structures.some(s=>s.id===value.spotId&&s.kind==='caravan-packing-spot'&&s.x===value.x&&s.z===value.z);
}
/** Saved unroping task (JobDriver_Unrope): approach then the 30-tick work. */
export function validUnropeTask643(h:Record<string,unknown>,version:number,core:number,animal:WildAnimal|undefined):boolean {
  const keys=Object.keys(h),required=['animalId','kind','phase','sourcePileId','carryPileId','quantity','step','progress'];
  return isHitchSchema643(version)&&h.kind==='unrope643'&&required.every(x=>Object.hasOwn(h,x))&&keys.every(x=>required.includes(x)||x==='ropeUntil377')
    &&!!animal?.domestic&&h.sourcePileId===0&&h.carryPileId===null&&h.quantity===0&&h.step===0&&h.progress===0
    &&(h.phase==='approach'?h.ropeUntil377===undefined:h.phase==='interact'&&(h.ropeUntil377===undefined||int(h.ropeUntil377,0,core+30)));
}
