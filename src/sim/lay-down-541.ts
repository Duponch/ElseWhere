import {fallingAsleepBlocked} from './disturbance-state.ts';
import {LAY_DOWN_OVERRIDE_CORE_467,mapActorIntervalDue467} from './map-need-cadence-467.ts';
import type {Pawn,World} from './types.ts';

export const LAY_DOWN_WAKE_SCHEMA_541=541;

/** Core LayDown can keep its physical job and posture while awake. A medical
 * patient, forced sleep, and a travelling actor have their own conditions. */
export function awakeLayDown541(p:Pick<Pawn,'need'|'state'>,version:number):boolean {
 return version>=LAY_DOWN_WAKE_SCHEMA_541&&p.state==='resting'&&p.need?.kind==='sleep'&&p.need.phase==='sleep'&&!p.need.medical;
}

export function validAwakeLayDown541(p:Pawn,version:number,tick:number):boolean {
 if(!awakeLayDown541(p,version))return false;
 const task=p.need;
 return task?.kind==='sleep'&&!p.medicalSleep&&p.moveCooldown===0&&(p.motion?.end??0)<=tick
  &&p.x===task.target?.x&&p.z===task.target?.z&&Array.isArray(p.path)&&p.path.length===0;
}

export function layDownReviewDue541(w:Pick<World,'tick'>,p:Pick<Pawn,'nativeHuman'|'id'>):boolean {
 return mapActorIntervalDue467(p.nativeHuman?.sourceThingId382??p.id,w.tick,LAY_DOWN_OVERRIDE_CORE_467);
}

export function canFallAsleep541(w:World,p:Pawn):boolean {
 return p.rest<75&&p.hunger>0&&!fallingAsleepBlocked(w,p);
}

// Human Core FoodLevelPercentageWantEat (.3f), Need_Food urgent fraction (.4f).
const URGENT_FOOD_PERCENT_541=Math.fround(Math.fround(.3)*Math.fround(.4));
export function hungerOverridesSleeping541(p:Pick<Pawn,'rest'|'hunger'>):boolean {
 return Math.fround(p.rest/100)>Math.fround(.14)&&Math.fround(p.hunger/100)<URGENT_FOOD_PERCENT_541;
}
