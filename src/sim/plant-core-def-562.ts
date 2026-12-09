import {DEAD_STUMP_FACTS_382,type DeadStumpSpecies382} from './native-special-plants-382.ts';
import {STARTING_PLACE_PLANTS_256} from './starting-place-facts-256.ts';
import type {Resource} from './types.ts';

const SPECIAL:Readonly<Record<string,string>>={timbershroom:'Plant_Timbershroom',cocoa:'Plant_TreeCocoa',ambrosia:'Plant_Ambrosia'};
/** Core ThingDef of a live or dead plant on the map (stumps included). */
export function plantCoreDef562(plant:Pick<Resource,'species'>):string|undefined {
  const s=plant.species;if(!s)return undefined;
  if(Object.hasOwn(SPECIAL,s))return SPECIAL[s];
  if(Object.hasOwn(DEAD_STUMP_FACTS_382,s))return DEAD_STUMP_FACTS_382[s as DeadStumpSpecies382].defId;
  return (STARTING_PLACE_PLANTS_256 as Readonly<Record<string,{defId:string}|undefined>>)[s]?.defId;
}
