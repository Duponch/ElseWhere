import type {AnimalSpeciesId} from './animal-species.ts';
import {CARAVAN_MANHUNTER_DATA_261} from './caravan-manhunter-data-261.ts';

export const HOME_PACK_SCHEMA=452;
export const HOME_PACK_KINDS=CARAVAN_MANHUNTER_DATA_261.filter(kind=>kind.canArrive&&kind.passesFences);
const speciesWithDeadline=new Set<AnimalSpeciesId>(HOME_PACK_KINDS.map(kind=>kind.species));
export const isHomePackSpecies452=(species:AnimalSpeciesId):boolean=>speciesWithDeadline.has(species);
