import {animalComfyRange256,isAnimalSpecies256} from './animal-core-v256.ts';
import type {AnimalSpeciesId} from './animal-species.ts';
import {INITIAL_ANIMAL_FACTS_256,type InitialAnimalFact256} from './initial-animal-data-256.ts';
import {findRoamExit648,roamHourChance648} from './roaming-648.ts';
import {seasonalTemperature} from './seasonal-temperature.ts';
import {outdoorTemperature,thermalLayout} from './temperature.ts';
import type {Cell,World} from './types.ts';
import type {WildAnimal} from './wildlife-state.ts';

/* Wild animals leave the map on their own (Core 1.6.4871, ThinkTreeDefs
 * Animal.xml and SubTrees_Misc.xml), a decision taken above eating and sleeping
 * whenever a new job is chosen:
 * - LeaveIfWrongSeason: ThinkNode_ConditionalAnimalWrongSeason
 *   (MapTemperature.SeasonAcceptableFor: the seasonal temperature strictly
 *   between the race's comfortable minimum and maximum), at a walk; then
 *   ThinkNode_ConditionalDangerousTemperature (comfortable range widened by
 *   10) for an animal that stands in outdoor air, at a jog.
 * - ThinkNode_ChancePerHour_Constant, mtbDays 60: one draw an hour seeded by
 *   the animal and the hour.
 * Each one is JobGiver_ExitMapRandom: RCellFinder.TryFindRandomExitSpot (40
 * tries), then a walk that nothing but a danger or a service interrupts.
 * The state kept in a save is the ordinary exit; an animal that is not
 * starving is on its way for one of these reasons. */
export const WILD_LEAVE_SCHEMA=657;
export const wildLeaveOpen=(version:unknown):boolean=>Number(version)>=WILD_LEAVE_SCHEMA;
export const WILD_LEAVE_MTB_HOURS=60*24,SAFE_TEMPERATURE_MARGIN=10;
const HOUR_SALT=0x3c6ef372;
export interface AnimalComfort {readonly min:number;readonly max:number}
let comforts:Map<string,AnimalComfort>|undefined;

/** The race's ComfyTemperatureMin and ComfyTemperatureMax. */
export function animalComfortRange(species:AnimalSpeciesId):AnimalComfort|undefined {
  comforts??=new Map(Object.values(INITIAL_ANIMAL_FACTS_256 as Readonly<Record<string,InitialAnimalFact256>>).map(fact=>[fact.species,{min:fact.comfyMin,max:fact.comfyMax}]));
  let range=comforts.get(species);
  if(!range&&isAnimalSpecies256(species)){const r=animalComfyRange256(species);comforts.set(species,range={min:r.minimum,max:r.maximum});}
  return range;
}
/** MapTemperature.SeasonAcceptableFor. */
export const seasonSuits=(species:AnimalSpeciesId,season:number):boolean=>{const r=animalComfortRange(species);return !r||season>r.min&&season<r.max;};
export interface WildLeaveClimate {season:number;outdoor:number}
export const wildLeaveClimate=(w:World):WildLeaveClimate=>({season:seasonalTemperature(w),outdoor:outdoorTemperature(w)});
/** An animal with a lord, an owner or a quest never reaches this part of the tree. */
export const mayLeaveMap=(a:WildAnimal):boolean=>!a.domestic&&!a.hive&&!a.herdMigration463&&!a.traderCarrier390;

export type WildLeaveCause='season'|'temperature'|'chance';
export function wildLeaveCause(w:World,a:WildAnimal,climate:WildLeaveClimate):WildLeaveCause|undefined {
  if(!wildLeaveOpen(w.schemaVersion)||!mayLeaveMap(a))return;
  const comfort=animalComfortRange(a.species);
  if(comfort){
    if(!seasonSuits(a.species,climate.season))return 'season';
    if((climate.outdoor<comfort.min-SAFE_TEMPERATURE_MARGIN||climate.outdoor>comfort.max+SAFE_TEMPERATURE_MARGIN)
      &&thermalLayout(w).indices[a.z*w.width+a.x]===-1)return 'temperature';
  }
  return roamHourChance648(w.seed^HOUR_SALT,a.id,w.tick*10,WILD_LEAVE_MTB_HOURS)?'chance':undefined;
}
/** LocomotionUrgency.Jog of the dangerous temperature branch, read from the
 * current outdoor air rather than kept in the save. */
export function leavesInHaste(w:World,a:WildAnimal):boolean {
  if(!a.exiting||a.food<=0||!mayLeaveMap(a)||!wildLeaveOpen(w.schemaVersion))return false;
  const comfort=animalComfortRange(a.species),outdoor=outdoorTemperature(w);
  return !!comfort&&(outdoor<comfort.min-SAFE_TEMPERATURE_MARGIN||outdoor>comfort.max+SAFE_TEMPERATURE_MARGIN);
}
export interface WildExitSearch {canReach(c:Cell):boolean;pathTo(c:Cell):Cell[]|undefined}
/** JobGiver_ExitMapRandom: a random reachable edge cell and the way to it. */
export function randomExitPath(w:World,search:WildExitSearch,random:()=>number):Cell[]|undefined {
  const spot=findRoamExit648(w,search,random);
  return spot&&search.pathTo(spot);
}
