import {isGuilty613} from './guilt-613.ts';
import {rememberDeathThought} from './death-thoughts.ts';
import {isColonist} from './affiliation.ts';
import {gainMoodPoolMemory350} from './mood-pool-memories-350.ts';
import {notifyOrganViolation405} from './visitor-hostility-384.ts';
import type {Pawn,World} from './types.ts';

/** Core ThoughtUtility organ and execution events under the classic precepts. */
export function noteOrganHarvest405(w:World,doctor:Pawn,patient:Pawn,clean:boolean,violation:boolean):void {
  if(violation)notifyOrganViolation405(w,patient);
  if(!clean)return;
  const dead=!!patient.health?.death,colonist=isColonist(patient)&&!patient.prisoner,guilty=dead&&isGuilty613(w,patient);
  if(!dead){
    gainMoodPoolMemory350(patient,'my-organ-harvested',w.tick);
    if(doctor.traits?.includes('bloodlust'))gainMoodPoolMemory350(doctor,'harvested-organ-bloodlust',w.tick);
  }
  for(const witness of w.pawns){
    if(witness===patient||!isColonist(witness)||witness.prisoner||witness.state==='dead'||witness.traits?.includes('psychopath'))continue;
    if((!dead||!colonist)&&witness.traits?.includes('bloodlust')||!colonist&&witness.traits?.includes('cannibal'))continue;
    if(dead&&witness===doctor)continue;
    // Schema 613: the death of a guilty patient is a justified execution.
    if(dead&&guilty){rememberDeathThought(witness,colonist?'colonist-executed-justified613':'guest-executed-justified613',patient.id,w.tick);continue;}
    gainMoodPoolMemory350(witness,dead
      ?colonist?'colonist-harvested-to-death':'guest-harvested-to-death'
      :colonist?'colonist-organ-harvested':'guest-organ-harvested',w.tick);
  }
}
