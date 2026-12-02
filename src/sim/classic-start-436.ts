import type {ItemId} from './items.ts';

type ClassicStart436 = {
 readonly count:1|5;
 readonly faction:'PlayerColony'|'PlayerTribe';
 readonly arrival:'standing'|'pods';
 readonly supplies:readonly (readonly [ItemId,number])[];
 readonly scatter:readonly (readonly ['steel'|'wood',number])[];
 readonly pets:number;
};

/** Core Scenarios_Classic.xml, additions to the existing Crashlanded start. */
export const CLASSIC_STARTS_436 = {
 'lost-tribe':{count:5,faction:'PlayerTribe',arrival:'standing',supplies:[
  ['silver',200],['pemmican',400],['herbal-medicine',20],['wood-club',1],['steel-ikwa',1],['jade-knife',1],['short-bow',2],['pila',1],
 ],scatter:[['wood',500]],pets:3},
 'rich-explorer':{count:1,faction:'PlayerColony',arrival:'pods',supplies:[
  ['silver',2000],['gold',30],['survival-meal',40],['glitterworld-medicine',30],['component',30],['charge-rifle',1],
 ],scatter:[['steel',450],['wood',300]],pets:1},
 'naked-brutality':{count:1,faction:'PlayerColony',arrival:'pods',supplies:[],scatter:[],pets:0},
} as const satisfies Record<string,ClassicStart436>;

export type ClassicScenario436 = keyof typeof CLASSIC_STARTS_436;
export type ClassicScenarioSelection436 = 'crashlanded'|ClassicScenario436;
export const isClassicScenario436=(id:unknown):id is ClassicScenario436 =>
 typeof id==='string'&&Object.hasOwn(CLASSIC_STARTS_436,id);
export const classicStartCount436=(id:ClassicScenarioSelection436):number =>
 id==='crashlanded'?3:CLASSIC_STARTS_436[id].count;
