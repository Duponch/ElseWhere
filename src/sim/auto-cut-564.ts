import {BIOME_FLORA,FLORA_DEFINITIONS,isBiomeId} from './biome-flora.ts';
import {growingZoneAt,sameGrowingPlant291} from './farming.ts';
import {localBiomeRules256} from './local-biome-rules-v256.ts';
import {isPenCutDef407,penCutDefault407} from './pen-settings-407.ts';
import {plantCoreDef562} from './plant-core-def-562.ts';
import {wildPlantDefOrder408} from './wild-plant-generation-256.ts';
import {WILD_PLANT_GENERATION_FACTS_256 as FACTS} from './wild-plant-generation-data-256.ts';
import {WIND_BLOCKING_PLANTS_562} from './wind-auto-cut-562.ts';
import type {Resource,World} from './types.ts';

/** Schema 564: the rest of Core 1.6 CompAutoCut, for wind turbines and pens.
 * - Fixed filter (what the player may tick): the wild plants of THIS map
 *   (WildPlantSpawner.AllWildPlants: its biome's plants and the cave plants)
 *   that allowAutoCut, plus the Stumps category.
 * - Default filter: of those, the plants that blockWind (turbine) or that
 *   pasture animals do not graze (pen, AnimalPenManager). Core copies it into
 *   the building when it is first spawned; the copy then follows the building.
 * - DeliberatelyCultivated: a plant standing in a growing zone set to that
 *   plant, or on a building that supports plants (hydroponics basin). A tree
 *   a colonist sowed is cut again once its zone is gone.
 * - Every plant is designated with CutPlant, saplings included. */
export const AUTO_CUT_SCHEMA_564=564;
const STUMPS=['BurnedTree','ChoppedStump','SmashedStump'] as const;
const fixedCache=new Map<string,readonly string[]>();

type Site=Pick<World,'site'|'schemaVersion'>;
function mapWildPlants(world:Site):string[] {
  const site=world.site as {revision?:number;biome?:unknown}|undefined;
  if(site?.revision===3){
    const rules=localBiomeRules256(site.biome,world.schemaVersion);if(!rules)return [];
    return [...rules.wildPlants.filter(row=>row.commonality>0).map(row=>row.defId as string),
      ...wildPlantDefOrder408(world.schemaVersion).filter(def=>FACTS[def].cavePlant&&FACTS[def].cavePlantWeight>0)];
  }
  // A map older than the sites is the temperate forest of the first generator.
  const biome=site?site.biome:'temperate-forest';
  if(!isBiomeId(biome))return [];
  return Object.entries(BIOME_FLORA[biome].weights).flatMap(([species,weight])=>{
    const def=weight!>0?plantCoreDef562({species:species as Resource['species']}):undefined;return def?[def]:[];});
}
/** The plants a turbine or a pen of this map may cut, in a stable order. */
export function autoCutFixedFilter564(world:Site):readonly string[] {
  const site=world.site as {revision?:number;biome?:unknown}|undefined,key=`${site?.revision}|${String(site?.biome)}|${world.schemaVersion>=408}`;
  let fixed=fixedCache.get(key);
  if(!fixed){fixed=Object.freeze([...new Set([...mapWildPlants(world).filter(isPenCutDef407),...STUMPS])].sort());fixedCache.set(key,fixed);}
  return fixed;
}
export const windCutDefault564=(world:Site):string[]=>autoCutFixedFilter564(world).filter(def=>WIND_BLOCKING_PLANTS_562.has(def));
export const penCutDefault564=(world:Site):string[]=>autoCutFixedFilter564(world).filter(penCutDefault407);

export function deliberatelyCultivated564(world:World,plant:Resource):boolean {
  const zone=growingZoneAt(world,plant.z*world.width+plant.x);
  return !!zone&&(zone.basinId!==undefined||sameGrowingPlant291(plant,zone));
}
/** CompAutoCut.CanDesignatePlant before the "already designated" test, which
 * the ordinary designation refuses. A historical tree without a recorded
 * species stands for the wild trees both default filters cut. */
export function autoCutDesignates564(world:World,plant:Resource,allowed:readonly string[]):boolean {
  const def=plantCoreDef562(plant);
  if(def?!isPenCutDef407(def)||!allowed.includes(def):plant.kind!=='tree')return false;
  return !deliberatelyCultivated564(world,plant);
}
/** One player edit of a filter: the named plants allowed or forbidden. */
export function editAutoCutFilter564(world:Site,current:readonly string[],defs:unknown,allow:unknown):string[]|undefined {
  const fixed=autoCutFixedFilter564(world);
  if(typeof allow!=='boolean'||!Array.isArray(defs)||!defs.length||defs.length>fixed.length||new Set(defs).size!==defs.length||!defs.every(def=>fixed.includes(def)))return undefined;
  const next=new Set(current);for(const def of defs as string[])if(allow)next.add(def);else next.delete(def);
  return [...next].sort();
}
let labels:Map<string,string>|undefined;
/** Player-facing name of a plant of the filter. */
export function autoCutPlantLabel564(def:string):string {
  if(!labels){
    labels=new Map();
    for(const [species,flora] of Object.entries(FLORA_DEFINITIONS)){
      const known=plantCoreDef562({species:species as Resource['species']});
      if(known&&!labels.has(known))labels.set(known,flora.label);
    }
  }
  return labels.get(def)??def;
}
