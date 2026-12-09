import {isPenCutDef407} from './pen-settings-407.ts';
import {plantCoreDef562} from './plant-core-def-562.ts';
import type {Resource} from './types.ts';

/** Schema 562: CompAutoCut as Core 1.6 runs it on wind turbines and pens.
 * - CompAutoCutWindTurbine: the fixed filter holds the map's wild plants with
 *   allowAutoCut, plus stumps; the default filter keeps those that blockWind.
 *   A turbine imported from Core keeps its own filter.
 * - CompAutoCut.CanDesignatePlant: allowAutoCut, not DeliberatelyCultivated,
 *   allowed by the filter, no designation already on the plant. Elsewhere
 *   reads "deliberately cultivated" as a plant sown by a colonist (sown291),
 *   the reading pens already use (407); canDesignate refuses a second plant
 *   designation on the cell. */
export const WIND_AUTO_CUT_SCHEMA_562=562;
/** ThingDefs with blockWind in Data/Core (all 15 are sowable trees). */
export const WIND_BLOCKING_PLANTS_562:ReadonlySet<string>=new Set([
  'Plant_SaguaroCactus','Plant_Timbershroom','Plant_TreeBamboo','Plant_TreeBirch','Plant_TreeCecropia','Plant_TreeCocoa','Plant_TreeCypress',
  'Plant_TreeDrago','Plant_TreeMaple','Plant_TreeOak','Plant_TreePalm','Plant_TreePine','Plant_TreePoplar','Plant_TreeTeak','Plant_TreeWillow',
]);
export const windCutDefault562=(def:string):boolean=>WIND_BLOCKING_PLANTS_562.has(def);
/** Whether the turbine's auto-cut designates this plant (before canDesignate). */
export function windCutsPlant562(plant:Resource,allowed:readonly string[]|undefined):boolean {
  if(plant.sown291)return false;
  const def=plantCoreDef562(plant);
  // A historical tree without a recorded species still blocks the wind.
  if(!def)return !allowed&&plant.kind==='tree';
  return isPenCutDef407(def)&&(allowed?allowed.includes(def):windCutDefault562(def));
}
/** A turbine filter differing from the default, as Core plant defs. */
export function validWindAllowed562(value:unknown,version:number):boolean {
  return version>=WIND_AUTO_CUT_SCHEMA_562&&Array.isArray(value)&&value.length<=64&&new Set(value).size===value.length&&value.every(isPenCutDef407);
}
