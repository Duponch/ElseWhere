import {eggSpeciesForItem256} from './animal-egg-content-v256.ts';
import {freshRot} from './food-preservation.ts';
import type {ItemId} from './items.ts';
import type {MaterialPile} from './types.ts';

/** Schema 655: what a new pile of any item of the scenario editor carries
 * besides its weapon or apparel state: the rot clock and an egg's progress. */
export const bornExtras655=(item:ItemId):Pick<MaterialPile,'rot'|'egg'>=>({...freshRot(item,0),
 ...eggSpeciesForItem256(item)?{egg:{progress:0,temperatureDamage:0,faction:'wild' as const,atTick:0}}:{}});
