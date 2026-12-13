import {animalCore256,isAnimalSpecies256} from './animal-core-v256.ts';
import {animalHandlingSkill256,animalWildness315,PEN_ANIMALS_256} from './animal-domestic-v256.ts';
import {legacyAnimalItemDiet593} from './animal-diet-v256.ts';
import {startingPetFourNoTamenessDecay256} from './starting-pet-four-tameness-256.ts';
import {SCHEMA_593} from './schema-593.ts';
import type {ItemId} from './items.ts';
import type {WildAnimal} from './wildlife-state.ts';

type Species=WildAnimal['species'];
type Trainability='None'|'Intermediate'|'Advanced';

/** Core Hare, Snowhare and Fox_Red: the three older profiles that are pets, not
 * roaming pen animals. Wildness 0.75 for each (animalWildness315); only the
 * fox has a trainability above None (ThingBaseFox, shared with Fox_Fennec). */
const PETS:Readonly<Record<string,Trainability>>=Object.freeze({hare:'None','snow-hare':'None','red-fox':'Intermediate'});
export const legacyPet593=(species:unknown,version:number):boolean=>version>=SCHEMA_593&&typeof species==='string'&&Object.hasOwn(PETS,species);

/** RaceProperties.trainability of every species. The older herd animals keep
 * the None of AnimalThingBase. */
export const animalTrainability593=(species:Species):Trainability=>
  isAnimalSpecies256(species)?animalCore256(species).race.trainability as Trainability:PETS[species]??'None';

/** MinimumHandlingSkill: 8 at Wildness 0.75. */
export const trainerSkill593=(species:Species,version:number):number|undefined=>
  animalHandlingSkill256(species)??(legacyPet593(species,version)?8:undefined);

/** Core TrainableUtility.TamenessCanDecay: never for a roaming pen animal nor
 * below Wildness 0.101. Before 593 the fox and the snow hare kept it forever. */
export const tamenessFades593=(species:Species,version:number):boolean=>
  species==='hare'||legacyPet593(species,version)
  ||version>=256&&isAnimalSpecies256(species)&&!PEN_ANIMALS_256.includes(species)&&!startingPetFourNoTamenessDecay256(species);

const single=Math.fround;
/** Core TrainableUtility.DegradationPeriodTicks: SimpleCurve[(0,12),(1,6)] of
 * Wildness, in days, rounded to the nearest even tick. */
export function degradationPeriodCore593(species:Species):number {
  const value=single(single(single(12)+single(single(-6)*single(animalWildness315(species))))*single(60000));
  const floor=Math.floor(value),rest=value-floor;
  return rest<.5?floor:rest>.5?floor+1:floor%2===0?floor:floor+1;
}
/** The same period in local ticks for an animal without a training tracker:
 * 7.5 days for every species before 593. */
export const tamenessPeriod593=(species:Species,version:number):number=>
  version>=SCHEMA_593?Math.round(degradationPeriodCore593(species)/10):45000;

/** Foods of one interaction for the older profiles (Core RawBad and RawTasty
 * within the species' own food flags): roots, berries, mushrooms and kibble for
 * the plant eaters, meat and kibble for the fox. Hay and hops are accepted in
 * hand but never collected (the search refuses plants). */
export function legacyInteractionFood593(species:Species,item:ItemId,collect:boolean):boolean {
  if(collect&&(item==='hay'||item==='hops')||item==='pemmican'||item==='insect-jelly'||item==='legacy-portion'||item.endsWith('-meal')||item.endsWith('-fertilized'))return false;
  return legacyAnimalItemDiet593(species,item);
}
