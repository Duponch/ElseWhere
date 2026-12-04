import {BACKGROUND_ADULT_MIN_TICKS,type ColonistBackground} from '../../sim/colonist-backgrounds.ts';
import {coreBackstoryRoleAllowed370} from '../../sim/core-backstories-370.ts';
import {closestBackgrounds} from './map-pawns.ts';

/** A saved Core def is loaded directly by Pawn_StoryTracker.ExposeData, with
 * no check of PawnBioAndNameGenerator.MinAgeForAdulthood. Keep the receipt on
 * the admitted record; the normal generator and historical schemas retain
 * their former age gate. Never turn an absent/unknown story into this case. */
export function importedBackground426(child:string|undefined,adult:string|undefined,biologicalTicks:number,version:number){
  const exactAdult=coreBackstoryRoleAllowed370(adult,'adulthood',version)?adult:undefined;
  const loaded=version>=426&&biologicalTicks<BACKGROUND_ADULT_MIN_TICKS?exactAdult:undefined;
  const choice=closestBackgrounds(child,adult,biologicalTicks>=BACKGROUND_ADULT_MIN_TICKS||!!loaded,version);
  const background:ColonistBackground={childhood:choice.childhood,...choice.adulthood?{adulthood:choice.adulthood}:{},
    ...loaded?{importedAdulthood426:{def:loaded,biologicalTicks}}:{}};
  return {choice,background};
}
