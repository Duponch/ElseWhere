import type {ScenarioCondition655} from './scenario-catalog-655.ts';
import type {ToxicFalloutActive294} from './toxic-fallout-state-294.ts';
import type {Cell,World} from './types.ts';

/** Schema 655: what a player's own scenario left on the colony's map when it
 * was generated (ScenPart.GenerateIntoMap), and the dates its CreateIncident
 * parts keep (ScenPart.PostGameStart). It lives in the map's incident calendar:
 * no other map receives a permanent condition, as in Core. */
export interface ScenarioMapState655 {
 /** Permanent conditions, in the order of the parts. */
 conditions:ScenarioCondition655[];
 /** GameCondition_ClimateCycle.ticksOffset: 0 or 7,200,000 Core ticks. */
 climateOffset?:number;
 /** The environmental stream and cursor of a permanent toxic fallout. */
 toxic?:ToxicFalloutActive294;
 storm?:ScenarioStorm655;
 /** One entry per CreateIncident part, in part order. */
 incidents:ScenarioIncidentClock655[];
 /** Modifiers of the people who arrive: the first identity not yet looked at. */
 peopleFrom?:number;
}
export interface ScenarioStorm655 {center:Cell;radius:number;rng:number;lastCoreTick:number;nextStrikeCore:number}
export interface ScenarioIncidentClock655 {atCore:number;fired:number;done?:true}

/** End of a condition that never ends, exact in Core and in local ticks. */
export const PERMANENT_END_CORE_655=9_000_000_000_000_000;
export const PERMANENT_END_655=PERMANENT_END_CORE_655/10;
export const isPermanentEnd655=(core:number):boolean=>core>=PERMANENT_END_CORE_655/2;

type MapCalendar={miscIncidents?:World['miscIncidents']};
export const scenarioMap655=(world:MapCalendar):ScenarioMapState655|undefined=>world.miscIncidents?.scenario655;
/** One property read in every other game. */
export const permanent655=(world:MapCalendar,condition:ScenarioCondition655):boolean=>
 world.miscIncidents?.scenario655?.conditions.includes(condition)===true;
/** GameCondition_ClimateCycle.TemperatureOffset: 20 °C over four years. */
export function climateCycleOffset655(world:MapCalendar,tick:number):number {
 const state=world.miscIncidents?.scenario655;
 if(!state||state.climateOffset===undefined)return 0;
 return Math.sin((tick*10/3_600_000+state.climateOffset/3_600_000)/4*Math.PI*2)*20;
}
