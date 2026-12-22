import {eggSpeciesForItem256} from './animal-egg-content-v256.ts';
import {CORE_ANIMAL_DATA_256} from './animal-core-data-v256.ts';
import type {WildAnimal} from './wildlife-state.ts';
import type {ItemId} from './items.ts';
import {isAnimalMeat} from './biome-items.ts';
import {SCHEMA_VERSION} from './types.ts';
/** Numeric food categories, not a predator/herbivore inference. The source
 * composite flags are facts; actual candidates/contact remain wildlife-food. */
const dendrovore=0x1a91;
const flags:Readonly<Record<string,number>>={AnimalProduct:0x20,DendrovoreAnimal:dendrovore,VegetarianRoughAnimal:0x1f51,CarnivoreAnimal:0xb0a,CarnivoreAnimalStrict:0xa,OmnivoreAnimal:0x1f1b,OmnivoreRoughAnimal:0x1f5b,OvivoreAnimal:0xb20};
const dietBySpecies=new Map<string,number>(Object.entries(CORE_ANIMAL_DATA_256).map(([species,data])=>{
 let value=0;for(const name of data.race.foodType.split(',')){
  const key=name.trim();if(!Object.hasOwn(flags,key))throw Error('Unbound animal food category.');value|=flags[key]!;
 }
 return [species,value];
}));
export function animalDietFlags256(species:WildAnimal['species']):number|undefined {return dietBySpecies.get(species);}
export function animalPlantDiet256(a:WildAnimal,tree=false):boolean|undefined {
 const diet=animalDietFlags256(a.species)??(legacyFungusFlags256 as Readonly<Record<string,number>>)[a.species];return diet===undefined?undefined:(diet&(tree?0x80:0x40))!==0;
}
/** MapPlantGrowthRateCalculator.IsEdibleByPastureAnimals for an item. */
export const pastureFood256=(item:ItemId):boolean=>(itemDietCategory(item)&flags.VegetarianRoughAnimal!)!==0;
export function animalItemDiet256(a:WildAnimal,item:ItemId,corpse=false,version:number=SCHEMA_VERSION):boolean|undefined {
 if(item==='hops'&&version<265)return false;
 const diet=animalDietFlags256(a.species);if(diet===undefined)return;
 if(diet===dendrovore&&version<447)return false; // Historical dendrovores admitted no pile food.
 const category=itemDietCategory(item,corpse);
 return category!==0&&(diet&category)!==0;
}
const itemDietCategory=(item:ItemId,corpse=false):number=>item==='raw-fungus'?0x1001:corpse?8:isAnimalMeat(item)?2:item==='hay'||item==='hops'?0x40:item==='kibble'?0x800:item==='milk'||item==='insect-jelly'||eggSpeciesForItem256(item)?0x20:item==='pemmican'?0x200:item.endsWith('-meal')||item==='legacy-portion'?0x100:['berries','rice','corn','potato','agave-fruit'].includes(item)?1:0;

/** The resolved Core categories of the seven oldest species: they decide which
 * plants they graze (never a tree) and the Fungus item; their other historical
 * foods stay literal. */
const legacyFungusFlags256={"hare":8017,"snow-hare":8017,"deer":8017,"muffalo":8017,"gazelle":8017,"dromedary":8017,"red-fox":2826} as const;
/** Schema 593: the same Core categories for a whole interaction or training
 * ration of the seven older species; the callers hold the schema guard. */
export const legacyAnimalItemDiet593=(species:unknown,item:ItemId):boolean=>typeof species==='string'&&Object.hasOwn(legacyFungusFlags256,species)
 &&((legacyFungusFlags256 as Readonly<Record<string,number>>)[species]!&itemDietCategory(item))!==0;
export function legacyAnimalFungus256(species:unknown,version:number):boolean {
 return version>=256&&typeof species==='string'&&Object.hasOwn(legacyFungusFlags256,species)&&((legacyFungusFlags256 as Readonly<Record<string,number>>)[species]!&0x1001)!==0;
}
