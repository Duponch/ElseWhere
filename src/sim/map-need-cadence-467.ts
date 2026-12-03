import {groupHashOffset256} from './group-core-cadence-256.ts';
import type {Pawn} from './types.ts';

export const MAP_NEED_CADENCE_SCHEMA_467=467;
export const NEED_INTERVAL_CORE_467=150;
export const LAY_DOWN_OVERRIDE_CORE_467=211;

/** A completed local tick owns Core ticks 10t−9 through 10t. The actor hash
 * and addition have the signed 32-bit wrap used by Core. Integer arithmetic
 * selects the due boundary without a checklist for each of the ten phases. */
export function mapActorIntervalDue467(id:number,tick:number,interval:number):boolean {
  if(tick===0)return false;
  const firstHash=((tick*10-9|0)+groupHashOffset256(id))|0;
  const remainder=firstHash%interval;
  const steps=remainder<=0?-remainder:interval-remainder;
  const beforeWrap=0x7fffffff-firstHash;
  if(steps<=9&&steps<=beforeWrap)return true;
  if(beforeWrap>=9)return false;
  return -(-0x80000000%interval)<=8-beforeWrap;
}

export function mapNeedLocalTicks467(version:number,id:number,tick:number):number {
  if(version<MAP_NEED_CADENCE_SCHEMA_467)return 1;
  return mapActorIntervalDue467(id,tick,NEED_INTERVAL_CORE_467)?NEED_INTERVAL_CORE_467/10:0;
}

export function hasPersonalCivilTask(pawn:Pawn):boolean {
  return !!(pawn.haul||pawn.cooking||pawn.animalRescue||pawn.animalHandling||pawn.wildManTame470||pawn.animalFeed||pawn.animalCare||pawn.hunting||pawn.burial||pawn.cleaning||pawn.brewing||pawn.deepWork||pawn.research||pawn.ward||pawn.feed||pawn.surgery||pawn.tend||pawn.rescue||pawn.firefighting);
}
