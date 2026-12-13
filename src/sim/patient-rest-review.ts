import { isAdmittedGuest,isColonist } from './affiliation.ts';
import { layDownReviewDue541 } from './lay-down-541.ts';
import type { Pawn,World } from './types.ts';

/** Core 1.6.4871, Toils_LayDown.LayDown: every 211 ticks (hash interval) a
 * pawn lying for a job asks the main think tree again
 * (Pawn_JobTracker.CheckForJobOverride).
 * - A colonist's patient rest comes from JobGiver_Work
 *   (WorkGiver_PatientGoToBedTreatment, natural priority 1350, and
 *   WorkGiver_PatientGoToBedRecuperate, 1200). A giver ranked ahead of it by
 *   the colonist's priorities replaces it: firefighting (1400) at equal
 *   priority, doctoring (1300) ahead of bed rest, or any work the player put
 *   at a higher priority. The same bed from the patient giver is a
 *   continuation (ShouldStartJobFromThinkTree), so nothing changes.
 * - Asleep, ThinkNode_ConditionalMustKeepLyingDown keeps the pawn lying.
 * - Hunger is reviewed by its own provider first (schema 565), and in-bed
 *   recreation by JobGiver_GetJoyInBed (bed-joy-447.ts): JobGiver_GetJoy gives
 *   nothing to a pawn in bed that should seek medical rest.
 * - Prisoners and guests have JobGiver_PatientGoToBed ahead of all needs and
 *   work: the review always continues their rest. */
export function patientRestReviewDue(world:World,pawn:Pawn):boolean {
  const task=pawn.need;
  return task?.kind==='sleep'&&!!task.medical&&task.phase==='sleep'&&pawn.state==='resting'&&!pawn.medicalSleep
    &&isColonist(pawn)&&!pawn.prisoner&&!isAdmittedGuest(pawn)&&!pawn.visitor&&!pawn.mental?.crisis&&!pawn.draft
    &&layDownReviewDue541(world,pawn);
}
