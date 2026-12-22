import {permanentStorm655} from './flashstorm.ts';
import {permanentToxicFallout655} from './toxic-fallout-incident-294.ts';
import {checkpointPlantGrowth} from './plant-lighting.ts';
import {VerseRand} from './verse-rand.ts';
import type {ScenarioPartOf655} from './scenario-model-655.ts';
import type {ScenarioMapState655} from './scenario-map-state-655.ts';
import {scenarioRules655} from './scenario-rules-655.ts';
import {monoThingIdHash481} from './raid-water-plan-481.ts';
import type {World} from './types.ts';

/** ScenPart_CreateIncident.RandomInterval, in Core ticks. */
export function incidentInterval655(part:ScenarioPartOf655<'CreateIncident'>,random:VerseRand):number {
 const max=part.maxDays>0&&part.maxDays>part.minDays?part.maxDays:part.minDays;
 return Math.fround(60000*random.rangeFloat(part.minDays,max));
}
/** A private stream per use, from the world's seed: Core draws these from the
 * global stream, whose state Elsewhere does not share. */
export const scenarioStream655=(world:Pick<World,'seed'>,use:string):VerseRand=>new VerseRand((world.seed^monoThingIdHash481(`scenario:${use}`))|0);

/** ScenPart_PermaGameCondition.GenerateIntoMap and ScenPart_CreateIncident
 * .PostGameStart, once, on the starting map at tick zero. */
export function installScenarioMap655(world:World):void {
 const rules=scenarioRules655(world),calendar=world.miscIncidents;
 if(!rules||!calendar||calendar.scenario655||!rules.conditions.length&&!rules.creates.length&&!rules.others.length)return;
 // The plants grown before tick zero keep the growth of an ordinary sky.
 if(rules.conditions.includes('Eclipse')||rules.conditions.includes('VolcanicWinter'))for(const plant of world.resources)checkpointPlantGrowth(world,plant);
 const random=scenarioStream655(world,'conditions'),state:ScenarioMapState655={conditions:[...rules.conditions],incidents:[]};
 for(const condition of rules.conditions){
  if(condition==='ClimateCycle')state.climateOffset=random.value<.5?0:7_200_000;
  else if(condition==='ToxicFallout')state.toxic=permanentToxicFallout655(world,random.int);
  else if(condition==='Flashstorm')state.storm=permanentStorm655(world,random.int);
 }
 const dates=scenarioStream655(world,'incidents');
 state.incidents=rules.creates.map(part=>({atCore:world.tick*10+incidentInterval655(part,dates),fired:0}));
 if(rules.others.length)state.peopleFrom=world.nextId;
 calendar.scenario655=state;
}
