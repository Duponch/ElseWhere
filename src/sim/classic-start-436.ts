import type {ItemId} from './items.ts';
import {startPlan655,type StartSelection655} from './scenario-start-655.ts';

/** Core Scenarios_Classic.xml, additions to the existing Crashlanded start.
 * Since schema 655 the scenarios are data (scenario-classics-655.ts); this
 * table is only a reading of their start plan. */
export type ClassicScenario436='lost-tribe'|'rich-explorer'|'naked-brutality';
interface ClassicStart436 {
 readonly count:number;
 readonly faction:'PlayerColony'|'PlayerTribe';
 readonly arrival:'standing'|'pods';
 readonly supplies:readonly (readonly [ItemId,number])[];
 readonly scatter:readonly (readonly [ItemId|'ship-chunk',number])[];
 readonly pets:number;
}
function table(id:ClassicScenario436):ClassicStart436 {
 const plan=startPlan655(id),supplies:(readonly [ItemId,number])[]=[];let pets=0;
 for(const thing of plan.things)if('item'in thing)supplies.push([thing.item,thing.quantity]);else pets++;
 return Object.freeze({count:plan.count,faction:plan.faction,arrival:plan.standing?'standing':'pods',supplies:Object.freeze(supplies),scatter:Object.freeze(plan.scatter.map(s=>[s.item,s.count] as const)),pets});
}
export const CLASSIC_STARTS_436:Readonly<Record<ClassicScenario436,ClassicStart436>>=Object.freeze({'lost-tribe':table('lost-tribe'),'rich-explorer':table('rich-explorer'),'naked-brutality':table('naked-brutality')});

/** A classic scenario by its id or, from schema 655, a player's own record. */
export type ClassicScenarioSelection436=StartSelection655;
export const isClassicScenario436=(id:unknown):id is ClassicScenario436 =>
 typeof id==='string'&&(id==='lost-tribe'||id==='rich-explorer'||id==='naked-brutality');
export const classicStartCount436=(id:ClassicScenarioSelection436):number=>startPlan655(id).count;
