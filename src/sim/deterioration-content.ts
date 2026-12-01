import {ANIMAL_ITEM_DETERIORATION_256} from './animal-items-v256.ts';
import {SMITHING_APPAREL_ITEMS267,type SmithingApparel267} from './smithing-apparel-267.ts';
import {SPECIAL_TEXTILE_FACTS_383,SPECIAL_APPAREL_ITEMS_383,type SpecialApparelItem383} from './special-textiles-383.ts';
/** Restricted prospective catalogue. Core 1.6.4871 rates in mean HP/day. */
import {NEUROTRAINER_FACTS_400,NEUROTRAINER_ITEMS_400,type NeurotrainerItem400} from './neurotrainers-400.ts';
export const DETERIORATION_RATES=Object.freeze({'elephant-tusk':.5,skull:1,'healer-mech-serum':2,'resurrector-mech-serum':2,...Object.fromEntries(NEUROTRAINER_ITEMS_400.map(item=>[item,NEUROTRAINER_FACTS_400.deteriorationRate])) as Record<NeurotrainerItem400,number>,chocolate:8,'thrumbo-horn':.5,ambrosia:4,dye:1,synthread:SPECIAL_TEXTILE_FACTS_383.synthread.deteriorationRate,hyperweave:SPECIAL_TEXTILE_FACTS_383.hyperweave.deteriorationRate,...Object.fromEntries(SPECIAL_APPAREL_ITEMS_383.map(item=>[item,2])) as Record<SpecialApparelItem383,number>,'shell-high-explosive':1.5,'shell-incendiary':1.5,novel:5,textbook:5,schematic:5,heart:4,lung:4,kidney:4,liver:4,'simple-prosthetic-heart':2,'cochlear-implant':2,'power-claw':2,'death-acidifier':2,joywire:2,painstopper:2,'prosthetic-arm':2,'prosthetic-leg':2,'bionic-leg':2,'bionic-eye':2,'bionic-heart':2,'bionic-arm':2,'bionic-spine':2,'bionic-stomach':2,'bionic-ear':2,'bionic-tongue':2,'bionic-jaw':2,...Object.fromEntries(SMITHING_APPAREL_ITEMS267.map(item=>[item,2])) as Record<SmithingApparel267,number>,hops:6,wort:1,beer:.5,devilstrand:3,'raw-fungus':6,...ANIMAL_ITEM_DETERIORATION_256,wood:.5,cloth:4,'muffalo-wool':3.4,'light-leather':2,plainleather:2,bluefur:2,camelhide:2,foxfur:2,component:2,'advanced-component':2});
export type DeteriorationItem=keyof typeof DETERIORATION_RATES;
export const isDeteriorationItem=(v:unknown):v is DeteriorationItem=>typeof v==='string'&&Object.hasOwn(DETERIORATION_RATES,v);
/** Local probability cadence, not the Core cell sampler. */
export const DETERIORATION_INTERVAL=25;
export interface DeteriorationState {revision:1;rng:number;lastTick:number}
/** New independent stream; migration never draws the campaign RNG or ages goods. */
export function createDeteriorationState(seed:number,tick:number):DeteriorationState {
 if(!Number.isSafeInteger(tick)||tick<0)throw Error('Invalid prospective deterioration tick.');
 return {revision:1,rng:((seed^0x6d369e31)>>>0)||1,lastTick:tick};
}
