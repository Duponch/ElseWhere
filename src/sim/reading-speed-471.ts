import {pawnBody} from './health-rules.ts';
import {lightSpeedFactor} from './light-environment.ts';
import {effectiveSkillLevel} from './work-types.ts';
import type {Pawn,World} from './types.ts';

/** Core1.6.4871 ReadingSpeed. Only Book.OnBookReadTick outcomes use this
 * stat; the reading driver's joy and0.1 Intellectual XP/Core tick do not. */
export function readingSpeed471(world:Pick<World,'schemaVersion'>,pawn:Pawn,glow:number):number {
  if(world.schemaVersion<471)return 1;
  const c=pawnBody(pawn).capacities,skill=effectiveSkillLevel(pawn,'intellectual',pawn.skills.intellectual?.level??0);
  return Math.max(.1,.8*(1+.02*skill)*c.consciousness*Math.min(1,c.sight)*(c.sight<=0?1:lightSpeedFactor(glow)));
}
