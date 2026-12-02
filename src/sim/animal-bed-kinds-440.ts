/** Core4871 animal beds; no runtime imports, for shared furniture catalogues. */
export const ANIMAL_FURNITURE_KINDS_440=['animal-sleeping-box','animal-bed'] as const;
export type AnimalFurnitureKind440=typeof ANIMAL_FURNITURE_KINDS_440[number];
export const isAnimalFurnitureKind440=(kind:unknown):kind is AnimalFurnitureKind440=>kind==='animal-sleeping-box'||kind==='animal-bed';
export const isAnimalBedKind440=(kind:unknown):kind is AnimalFurnitureKind440|'animal-sleeping-spot'=>kind==='animal-sleeping-spot'||isAnimalFurnitureKind440(kind);
