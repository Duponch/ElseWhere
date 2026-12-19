import {pawnBody} from './health-rules.ts';
import {HUMAN_MOVE_SPEED297} from './human-move-core-297.ts';
import {inRestraints301} from './restraint-rules-301.ts';
import {weatherMoveFactor} from './weather-exposure.ts';
import type {Pawn,World} from './types.ts';

/** StatDef CrawlSpeed: 0.6 cells a second, times Manipulation (weight 1). */
export const CRAWL_SPEED_649=.6;
/** Pawn.TicksPerMove of a downed person who can crawl: CrawlSpeed replaces
 * MoveSpeed (4.6), restraints multiply it by 0.35 and the weather divides the
 * step outdoors. Light, apparel and traits, MoveSpeed's parts, do not apply. */
export function crawlSpeedFactor649(w:World,p:Pawn):number {
  let speed=CRAWL_SPEED_649*pawnBody(p).capacities.manipulation;
  if(inRestraints301(w,p))speed*=.35;
  return speed*weatherMoveFactor(w,p)/HUMAN_MOVE_SPEED297;
}
