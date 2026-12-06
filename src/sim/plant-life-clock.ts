import {PLANT_LIFE_INTERVAL} from './plant-life.ts';
import type {PlantLife} from './plant-life.ts';

type Clock=Pick<PlantLife,'since'|'age'|'nextCheck'|'pausedTicks'|'ageTick'|'leaflessPausedTicks'>;

/** True for the ordinary clock form, whose age and next check are a pure
 * function of the tick: no replanted-tree pause field, and the relation the
 * save validator requires of every ordinary plant
 * (`age === max(0, nextCheck − interval − since)`). */
export function ordinaryPlantClock(life:Clock):boolean {
  return life.pausedTicks===undefined&&life.ageTick===undefined&&life.leaflessPausedTicks===undefined
    &&Number.isSafeInteger(life.since)&&Number.isSafeInteger(life.nextCheck)
    &&life.age===Math.max(0,life.nextCheck-PLANT_LIFE_INTERVAL-life.since);
}

/** Age (world ticks) the simulation holds at `tick` for a record copied at an
 * earlier tick. The game Worker does not publish an ordinary plant whose clock
 * alone advanced (see `SnapshotEncoder.elidesOrdinaryPlantClock`): the display
 * keeps the record of the row's last complete publication and reads its age
 * here. A check runs at `tick === nextCheck` and moves it one interval, so a
 * record at rest always has `nextCheck > tick`. Paused clocks are published in
 * full and returned as stored. */
export function plantAgeAt(life:Clock,tick:number):number {
  if(!ordinaryPlantClock(life)||!Number.isSafeInteger(tick)||tick<life.nextCheck)return life.age;
  const next=life.nextCheck+(Math.floor((tick-life.nextCheck)/PLANT_LIFE_INTERVAL)+1)*PLANT_LIFE_INTERVAL;
  return Math.max(0,next-PLANT_LIFE_INTERVAL-life.since);
}
