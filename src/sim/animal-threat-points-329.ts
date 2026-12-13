import {ANIMAL_SPECIES} from './animal-species.ts';
import {isAnimalSpecies256} from './animal-core-v256.ts';
import {animalTrainability593,legacyPet593} from './legacy-pets-593.ts';
import {summaryHealthPercent} from './threat-points.ts';
import type {World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/** Core StorytellerUtility.DefaultThreatPointsNow (schema 329): every colony
 * animal standing and able to learn Release (trainability Intermediate or
 * Advanced) adds 0.08 x its combat power, blended 65 % toward its health:
 * x (0.35 + 0.65 x health). Historical species without Core data add none, except the red fox from
 * schema 593, which learns Release like the fennec fox. */
export function homeAnimalThreatPoints329(w:World):number {
  if(w.schemaVersion<329)return 0;
  let total=0;
  for(const a of w.wildlife?.animals??[])total+=animalThreatPoints329(a,w.schemaVersion);
  return total;
}
/** One colony animal's share; a caravan's is then multiplied by 0.7 (schema 592). */
export function animalThreatPoints329(a:WildAnimal,version:number):number {
  if(!a.domestic||a.state==='dead'||a.state==='downed'||!isAnimalSpecies256(a.species)&&!legacyPet593(a.species,version))return 0;
  const trainability=animalTrainability593(a.species);
  if(trainability!=='Intermediate'&&trainability!=='Advanced')return 0;
  const health=a.health?summaryHealthPercent(a.health):1;
  return .08*ANIMAL_SPECIES[a.species].combatPower*(.35+.65*health);
}
