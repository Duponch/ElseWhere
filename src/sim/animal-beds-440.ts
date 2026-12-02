import {animalBodySize} from './animal-life.ts';
import {filteredStructures} from './structure-navigation.ts';
import type {Structure,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';
/** Core4871 Buildings_Furniture.xml: all three are single, nonrotatable beds. */
import {isAnimalBedKind440,isAnimalFurnitureKind440} from './animal-bed-kinds-440.ts';
export {ANIMAL_FURNITURE_KINDS_440,isAnimalBedKind440,isAnimalFurnitureKind440,type AnimalFurnitureKind440} from './animal-bed-kinds-440.ts';
export const animalBedFits440=(s:Pick<Structure,'kind'>,a:WildAnimal):boolean=>s.kind!=='animal-sleeping-box'||animalBodySize(a)<=Math.fround(.55);
/** The family retains source order and uses the existing resident membership journal. */
export function animalBeds440(w:World):readonly Structure[] {return filteredStructures(w,w.schemaVersion>=440?'animal-beds-440':'animal-beds-historical-440',w.schemaVersion>=440?s=>isAnimalBedKind440(s.kind):s=>s.kind==='animal-sleeping-spot');}
export function validateAnimalBeds440(w:World,version:number):string[] {
 const errors:string[]=[];
 for(const s of [...w.structures,...(w.packed??[]).map(p=>p.building)])if(isAnimalFurnitureKind440(s.kind)&&(version<440||s.orientation!==0||s.footprint!=='standard'||s.prisoner!==undefined))errors.push('Invalid or future animal bed furniture.');
 for(const j of w.jobs)if(isAnimalFurnitureKind440(j.kind)&& (version<440||j.orientation!==0||j.footprint!=='standard'))errors.push('Invalid animal bed construction orientation.');
 return errors;
}

export function animalBedPreference440(s:Structure,a:WildAnimal):number {
 const kind=s.kind==='animal-sleeping-box'?0:s.kind==='animal-bed'?1:2;
 return s.medical?kind:a.domestic?.bedId===s.id?3:4+kind;
}
