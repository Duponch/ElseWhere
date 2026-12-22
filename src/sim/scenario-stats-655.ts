import type {ScenarioStat655} from './scenario-catalog-655.ts';
import {scenarioRules655} from './scenario-rules-655.ts';
import type {World} from './types.ts';

/** Schema 655: Scenario.GetStatFactor. Core multiplies the finished statistic
 * by the factors of Find.Scenario, before its bounds. The functions that make
 * these statistics know a person, not a world: the entry points of the
 * simulation (a step, a command) and the adopted snapshot of the interface
 * bind the scenario of their world first, so a bound factor is never the one
 * of another game. Nothing is bound, and nothing multiplied, in the games
 * without such a scenario. */
let bound:ReadonlyMap<ScenarioStat655,number>|undefined;
export function bindScenarioStats655(world:Partial<Pick<World,'gameProfile'>>):void {
 const stats=world.gameProfile?.scenario655?scenarioRules655(world)!.stats:undefined;
 bound=stats?.size?stats:undefined;
}
/** Exactly 1 without a factor. */
export const scenarioStat655=(stat:ScenarioStat655):number=>bound?.get(stat)??1;
