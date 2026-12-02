import {BACKGROUND_ADULT_MIN_TICKS,type ColonistBackground} from '../../sim/colonist-backgrounds.ts';
import {CORE_BACKSTORIES_370,isCoreBackstoryId370} from '../../sim/core-backstories-370.ts';
import {closestBackgrounds} from './map-pawns.ts';

/** A saved Core def is loaded directly by Pawn_StoryTracker.ExposeData, with
 * no check of PawnBioAndNameGenerator.MinAgeForAdulthood. Keep the receipt on
 * the admitted record; the normal generator and historical schemas retain
 * their former age gate. Never turn an absent/unknown story into this case. */
export function importedBackground426(child:string|undefined,adult:string|undefined,biologicalTicks:number,version:number){
  const loaded=version>=426&&biologicalTicks<BACKGROUND_ADULT_MIN_TICKS&&isCoreBackstoryId370(adult)
    &&CORE_BACKSTORIES_370[adult].slot==='adulthood';
  const choice=closestBackgrounds(child,adult,biologicalTicks>=BACKGROUND_ADULT_MIN_TICKS||loaded);
  const background:ColonistBackground={childhood:choice.childhood,...choice.adulthood?{adulthood:choice.adulthood}:{},
    ...loaded&&isCoreBackstoryId370(adult)?{importedAdulthood426:{def:adult,biologicalTicks}}:{}};
  return {choice,background};
}
