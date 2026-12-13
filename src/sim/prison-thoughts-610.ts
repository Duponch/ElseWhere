/** Schema 610: Core 1.6 thoughts about prisoners and rescues, given where
 * Core gives them.
 * - ColonyPrisonerEscaped (Thoughts_Memory_Misc, -4, 6 days, stack 5, ×0.75,
 *   nullified by Psychopath): GuestUtility.Notify_PrisonerEscaped, called by
 *   Pawn.ExitMap for a prisoner of the colony who leaves on foot without
 *   having been released; every living colonist of every map and caravan
 *   except the prisoner. The label names nobody, so all escapes share one
 *   mood group (ThoughtToAddToAll keeps the prisoner as other pawn).
 * - WasImprisoned (-6, 12 days, stack 1): GenGuest.PrisonerRelease, for a
 *   released prisoner of the player's faction or a wild person.
 * - Rescued (+18, 30 days, stack 5, ×0.75) and RescuedMeByOfferingHelp
 *   (+25 opinion, 30 days, one per helper): Pawn_MindState.
 *   JoinColonyBecauseRescuedBy, after DoRecruit's RecruitedMe. */
import {isColonist} from './affiliation.ts';
import {campaignLivingObservers} from './campaign-people.ts';
import {gainGrudge} from './grudges.ts';
import {gainMoodPoolMemory350} from './mood-pool-memories-350.ts';
import {addSocialMemory,expireSocialMemories,socialSeed} from './social-state.ts';
import {isWildHuman470} from './wild-man-state-470.ts';
import type {Pawn,World} from './types.ts';

export const SCHEMA_PRISON_THOUGHTS_610=610;
export const isPrisonThoughts610=(version:unknown):boolean=>Number(version)>=SCHEMA_PRISON_THOUGHTS_610;

const held=(p:Pawn)=>p.cryptosleepHeldAt271!==undefined||p.shipCryptosleepHeldAt277!==undefined;

/** Pawn.ExitMap: a prisoner who walked off the map unreleased. */
export function notifyPrisonerEscaped610(w:World,prisonerId:number):void {
 if(!isPrisonThoughts610(w.schemaVersion))return;
 for(const {pawn:p} of campaignLivingObservers(w)){
  if(p.id===prisonerId||!isColonist(p)||p.visitor||p.state==='dead'||p.health?.death||held(p)||p.traits?.includes('psychopath'))continue;
  gainMoodPoolMemory350(p,'colony-prisoner-escaped',w.tick);
 }
}

/** GenGuest.PrisonerRelease: the player's own arrested people and wild
 * people remember their imprisonment. */
export function notifyWasImprisoned610(w:World,p:Pawn):void {
 if(isPrisonThoughts610(w.schemaVersion)&&(isColonist(p)||isWildHuman470(p)))gainMoodPoolMemory350(p,'was-imprisoned',w.tick);
}

/** Pawn_MindState.JoinColonyBecauseRescuedBy, once the rescued person has
 * joined: DoRecruit's RecruitedMe (kind of schema 319), then Rescued and
 * RescuedMeByOfferingHelp about the helper. */
export function notifyRescuedByOfferingHelp610(w:World,patient:Pawn,helper:Pawn):void {
 const state=patient.social??={rng:socialSeed(w.seed,patient.id),memories:[]};
 expireSocialMemories(patient,w.tick);
 addSocialMemory(state,helper.id,'recruited-me',w.tick,1,{pawn:patient,world:w});
 if(!isPrisonThoughts610(w.schemaVersion))return;
 gainMoodPoolMemory350(patient,'rescued',w.tick);
 gainGrudge(w,patient,helper.id,'rescued-me-offering-help');
}
