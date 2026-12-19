import {campaignAuthority} from './secondary-site-context.ts';
import {tutorialMode347,type GameProfile} from './game-profile.ts';
import {DIFFICULTY_LABELS_646,isDifficultyId646,isDifficultySchema646,validCustomDifficulty646,type CoreDifficulty646,type DifficultyId646} from './difficulty-646.ts';
import type {CommandResult,World} from './types.ts';

/** Schema 646: Page_SelectStorytellerInGame (Options, "Changer de conteur").
 * The difficulty is read live by every system, so the change applies from the
 * next tick, as in Core where Storyteller.difficulty is replaced in place.
 * A change of storyteller in game is not offered yet: Elsewhere's incident
 * calendars keep storyteller-specific bounds (see the lot's note). */
export interface SetDifficultyCommand646 {type:'set-difficulty-646';difficulty:DifficultyId646;custom?:CoreDifficulty646}
export const isSetDifficultyCommand646=(c:unknown):c is SetDifficultyCommand646=>!!c&&typeof c==='object'&&(c as {type?:unknown}).type==='set-difficulty-646';
const refuse=(reason:string):CommandResult=>({ok:false,code:'invalid-command',reason});

/** The profile with another difficulty (a Custom record is copied, never shared). */
export function withDifficulty646(profile:GameProfile,difficulty:DifficultyId646,custom?:CoreDifficulty646):GameProfile {
  const next:GameProfile={...profile,difficulty};
  delete next.customDifficulty646;
  if(difficulty==='custom')next.customDifficulty646={...custom!};
  return next;
}
/** Exactly the command's fields: a preset alone, Custom with its whole record. */
export function validDifficultyChoice646(c:Record<string,unknown>,base:readonly string[]):boolean {
  const keys=Object.keys(c);
  if(!isDifficultyId646(c.difficulty))return false;
  const expected=[...base,...c.difficulty==='custom'?['custom']:[]];
  return keys.length===expected.length&&expected.every(k=>Object.hasOwn(c,k))&&(c.difficulty!=='custom'||validCustomDifficulty646(c.custom));
}

export function applySetDifficulty646(w:World,c:SetDifficultyCommand646):CommandResult {
  if(!isDifficultySchema646(w.schemaVersion))return refuse('Les réglages de difficulté n’existent pas dans cette version de la partie.');
  const root=campaignAuthority(w),profile=root.gameProfile??w.gameProfile;
  if(!profile)return refuse('Cette partie historique n’a pas de conteur à régler.');
  // TutorSystem.AllowAction("ChooseStoryteller"): only the tutorial's own handover step.
  if(tutorialMode347(w))return refuse('Pendant le tutoriel, le choix du conteur se fait à sa dernière étape.');
  if(!validDifficultyChoice646(c as unknown as Record<string,unknown>,['type','difficulty']))return refuse('Difficulté invalide.');
  const next=withDifficulty646(profile,c.difficulty,c.custom);
  root.gameProfile=next;if(w!==root)w.gameProfile=next;
  w.events.push({tick:w.tick,type:'command',message:`Difficulté : ${DIFFICULTY_LABELS_646[c.difficulty]}.`});if(w.events.length>80)w.events.splice(0,w.events.length-80);
  return {ok:true};
}
