import {isClassicScenario436} from './classic-start-436.ts';
import {sameScenario655,validScenario655,type Scenario655} from './scenario-model-655.ts';
import {startPlan655,type ClassicScenarioId655,type StartSelection655} from './scenario-start-655.ts';
import type {World} from './types.ts';

/** Schema 655: what the creation pages, the bridge and the worker name as "the
 * scenario" of a new game: a classic id, 'tutorial' (a child of Crashlanded)
 * or the whole record of a scenario of the player's own. */
export type CreationScenario655=string|Scenario655;
export const isStartScenario655=(value:unknown):value is StartSelection655=>
 typeof value==='string'?value==='crashlanded'||isClassicScenario436(value):validScenario655(value);
/** The start of that choice; undefined for a scenario that cannot begin a colony. */
export const creationStart655=(value:CreationScenario655):StartSelection655|undefined=>
 value==='tutorial'?'crashlanded':isStartScenario655(value)?value:undefined;
export const creationFaction655=(value:CreationScenario655):'PlayerColony'|'PlayerTribe'|undefined=>{
 const start=creationStart655(value);return start===undefined?undefined:startPlan655(start).faction;
};
export const sameCreationScenario655=(a:CreationScenario655,b:CreationScenario655):boolean=>sameScenario655(a,b);
/** The scenario stamp a finished colony must carry. */
export const createdStamp655=(value:CreationScenario655):string|undefined=>{
 const start=creationStart655(value);return start===undefined?undefined:typeof start==='string'?start:'custom';
};
/** The scenario a running game was started with, for its texts and rules:
 * a player's own record, a classic id, or nothing (camps, imports, encounters). */
export function worldScenario655(w:Partial<Pick<World,'scenario'|'gameProfile'>>):Scenario655|ClassicScenarioId655|undefined {
 if(w.gameProfile?.scenario655)return w.gameProfile.scenario655;
 const id=w.scenario?.id;return id==='crashlanded'||isClassicScenario436(id)?id:undefined;
}
