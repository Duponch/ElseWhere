import type {Cell,Orientation} from './types.ts';
import {BLOCK_MATERIALS,type ConstructionMaterial} from './building-materials.ts';

/** Core OrnateDoor, built across its two adjacent passage cells. */
export const ORNATE_DOOR_414={gold:50,stuff:75,baseWork:15000,baseHitPoints:250,beauty:30} as const;
export const ornateDoorMaterials414:readonly ConstructionMaterial[]=['wood','steel','silver','gold','plasteel','uranium','jade',...BLOCK_MATERIALS];
export const ornateDoorMaterial414=(material:unknown):material is ConstructionMaterial=>ornateDoorMaterials414.includes(material as ConstructionMaterial);
const hitPoints:Partial<Record<ConstructionMaterial,number>>={wood:162,silver:175,gold:150,plasteel:700,uranium:625,jade:125,
  'granite-blocks':425,'limestone-blocks':388,'marble-blocks':300,'sandstone-blocks':350,'slate-blocks':325};
export const ornateDoorHitPoints414=(material:ConstructionMaterial|undefined):number=>hitPoints[material??'steel']??ORNATE_DOOR_414.baseHitPoints;
const sides=[[1,0],[0,-1],[-1,0],[0,1]] as const;
export function ornateDoorSecondCell414(door:Cell&{orientation?:Orientation}):Cell {
  const [dx,dz]=sides[door.orientation??0]!;
  return {x:door.x+dx,z:door.z+dz};
}
