import { violentWorkRefusal } from './colonist-backgrounds.ts';
import { pawnBody } from './health-rules.ts';
import { effectiveSkillLevel } from './work-types.ts';
import type { Pawn,World } from './types.ts';
import { isColonist } from './affiliation.ts';
import { isGuilty613 } from './guilt-613.ts';

/** Core ArrestSuccessChance for the adult, ordinary player PawnKinds delivered
 * here (acceptArrestChanceFactor=1). The DLC child curve is outside this scope. */
export function arrestSuccessChance(actor:Pawn):number {
  const social=effectiveSkillLevel(actor,'social',actor.skills.social?.level??0);
  const manipulation=Math.max(0,Math.min(1,pawnBody(actor).capacities.manipulation/.95));
  return Math.max(.6,Math.min(1,(.6+.075*social)*(.1+.9*manipulation)));
}
export const arrestAcceptChance=(actor:Pawn,patient:Pawn,w?:Pick<World,'schemaVersion'|'tick'>):number=>arrestAcceptedAutomatically(patient,w)?1:arrestSuccessChance(actor);
/** Pawn.GetAcceptArrestChance is 1 for a downed person, one incapable of
 * violence and (schema 613) a guilty colonist. */
export const arrestAcceptedAutomatically=(patient:Pawn,w?:Pick<World,'schemaVersion'|'tick'>):boolean=>patient.state==='downed'||!!violentWorkRefusal(patient)||!!w&&isColonist(patient)&&isGuilty613(w,patient);
