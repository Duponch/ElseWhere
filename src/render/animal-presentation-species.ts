import {currentAssetSet,type AssetSet} from './asset-set';
import {KIT_ANIMAL_SPECIES} from './new-assets/animal-kit';
import {animalPresentationSpecies403} from './wildlife-presentation-groups';

/** The species whose resident model draws an animal. The historical set
 * draws chickens with the turkey's model and geese with the duck's; the new
 * set has a model of their own for every species of its kit, chickens and
 * geese included. A display choice only: the World, its groups for the
 * Worker and the clinical identity of each animal are unchanged. */
export function animalPresentationSpecies(species:string,set:AssetSet=currentAssetSet()):string {
  return set==='new'&&KIT_ANIMAL_SPECIES.has(species)?species:animalPresentationSpecies403(species);
}
