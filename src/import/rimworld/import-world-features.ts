/** Schema 607: the save's named regions, kept as they are on a planet
 * rebuilt tile by tile (`planet.ts`): the same defs, ids, names, tiles,
 * name centres and sizes, and the next region id. Only the surface layer's
 * regions of the twenty Core defs exist in Elsewhere. */
import type {RwsSave} from './rws-save.ts';
import type {ImportNotes} from './notes.ts';
import {isWorldFeatureDef607,storedFloat607,WORLD_FEATURE_MAX_ID_607,type StoredWorldFeature607,type StoredWorldFeatures607} from '../../sim/world-features-607.ts';

const NONE=0xffff,SURFACE_LAYER='PlanetLayer_0';

/** Undefined when the save holds no region at all. */
export function importWorldFeatures607(world:NonNullable<RwsSave['world']>,tileCount:number,notes:ImportNotes):StoredWorldFeatures607|undefined {
 const saved=world.features??[],column=world.grid?.feature??null;
 if(!saved.length&&!column)return undefined;
 const features:StoredWorldFeature607[]=[],indexOf=new Map<number,number>();let dropped=0;
 for(const feature of saved){
  if(feature.layer!==undefined&&feature.layer!==SURFACE_LAYER){dropped++;continue;}
  if(!isWorldFeatureDef607(feature.def)||!Number.isSafeInteger(feature.uniqueID)||feature.uniqueID<0||feature.uniqueID>WORLD_FEATURE_MAX_ID_607||indexOf.has(feature.uniqueID)){dropped++;continue;}
  const angle=storedFloat607(feature.drawAngle);
  indexOf.set(feature.uniqueID,features.length);
  features.push({def:feature.def,id:feature.uniqueID,name:feature.name.slice(0,256),
   drawCenter:[storedFloat607(feature.drawCenter[0]),storedFloat607(feature.drawCenter[1]),storedFloat607(feature.drawCenter[2])],
   maxDrawSizeInTiles:storedFloat607(Math.max(0,feature.maxDrawSizeInTiles)),...angle!==0?{drawAngle:angle}:{}});
 }
 const tiles=new Array<number>(tileCount).fill(-1);let unknown=0;
 if(column)for(let t=0;t<tileCount&&t<column.length;t++){
  const id=column[t]!;if(id===NONE)continue;
  const index=indexOf.get(id);if(index===undefined)unknown++;else tiles[t]=index;
 }
 const highest=features.reduce((max,feature)=>Math.max(max,feature.id+1),0);
 const nextId=Math.max(highest,Number.isSafeInteger(world.nextWorldFeatureID)&&world.nextWorldFeatureID!>=0?Math.min(world.nextWorldFeatureID!,0x7fffffff):0);
 const held=tiles.filter(t=>t>=0).length;
 notes.mapped('world',`${features.length} régions du monde reprises (noms, cases, centres et tailles des noms) sur ${held} cases ; prochain numéro de région ${nextId}.`);
 if(dropped)notes.lost('world',`${dropped} régions hors de la surface ou d’une définition absente d’Elsewhere.`);
 if(unknown)notes.lost('world',`${unknown} cases rattachées à une région absente de la liste.`);
 if(!column&&features.length)notes.lost('world','Colonne des régions par case absente : régions sans cases.');
 return {revision:1,features,tiles,nextId};
}
