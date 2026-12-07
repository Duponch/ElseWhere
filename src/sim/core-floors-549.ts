/** Schema 549: the four Core 1.6 buildable floors Elsewhere lacked.
 *
 * TerrainDefs/Terrain_Floors.xml (all FloorBase: terrainAffordanceNeeded Heavy,
 * fertility 0, no Flammability, paintable):
 * - Concrete: Steel 1, WorkToBuild 100, Beauty -1, CleaningTimeFactor .8,
 *   research Stonecutting.
 * - PavedTile: Steel 2, WorkToBuild 300, CleaningTimeFactor .8, Stonecutting.
 * - SilverTile / GoldTile (TileMetalBase): Silver 70 / Gold 70, WorkToBuild 800,
 *   Beauty 4 / 11, Cleanliness .2, CleaningTimeFactor .6, research Smithing,
 *   constructionSkillPrerequisite 3.
 * Removal returns half of the cost (RoundRandom on an odd count), as every
 * floor does. Below 549 none of them exists. */
export const CORE_FLOORS_SCHEMA_549=549 as const;
export const CORE_FLOORS_549=['concrete','paved-tile','silver-tile','gold-tile'] as const;
export type CoreFloor549=typeof CORE_FLOORS_549[number];
export const isCoreFloor549=(v:unknown):v is CoreFloor549=>v==='concrete'||v==='paved-tile'||v==='silver-tile'||v==='gold-tile';
export const isCoreFloorSchema549=(version:unknown):boolean=>typeof version==='number'&&Number.isSafeInteger(version)&&version>=CORE_FLOORS_SCHEMA_549;

export const CORE_FLOOR_FACTS_549=Object.freeze({
  'concrete':Object.freeze({defName:'Concrete',label:'Béton',item:'steel',quantity:1,coreWork:100,beauty:-1,cleanliness:0,cleaningTime:.8,skill:0,research:'stonecutting'}),
  'paved-tile':Object.freeze({defName:'PavedTile',label:'Dalles pavées',item:'steel',quantity:2,coreWork:300,beauty:0,cleanliness:0,cleaningTime:.8,skill:0,research:'stonecutting'}),
  'silver-tile':Object.freeze({defName:'SilverTile',label:'Dalles d’argent',item:'silver',quantity:70,coreWork:800,beauty:4,cleanliness:.2,cleaningTime:.6,skill:3,research:'smithing'}),
  'gold-tile':Object.freeze({defName:'GoldTile',label:'Dalles d’or',item:'gold',quantity:70,coreWork:800,beauty:11,cleanliness:.2,cleaningTime:.6,skill:3,research:'smithing'}),
} as const);
