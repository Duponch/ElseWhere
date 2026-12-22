import type { Tool } from './layout';

/** Architect tools whose placement turns before it is placed: Core
 * ThingDef.rotatable (default true), checked against every Core ThingDef the
 * architect offers (12 December 2026). The square table is not rotatable in
 * Core. The mortar is rotatable in Core, but its 1x1 base sits under a turret
 * that aims by itself, so the designate command keeps it facing north. Every
 * other architect building has rotatable false in Core (doors, walls,
 * conduits, turrets, standing lamps, sandbags…); floors and orders are no ThingDef. */
export const ROTATABLE_TOOLS:ReadonlySet<Tool>=new Set<Tool>(['sarcophagus','long-range-scanner','marriage-spot','double-sleeping-spot','double-bedroll','wall-lamp','wall-torch','watermill-generator','ornate-door','tool-cabinet','ship-cryptosleep-casket','ship-beam','ship-engine','ship-reactor','cryptosleep-casket','fueled-smithy','electric-smithy','brewery','fermenting-barrel','vent','sleeping-spot','shelf','small-shelf','electric-crematorium','electric-smelter','biofuel-refinery','nutrient-paste-dispenser','hopper','comms-console','deep-drill','ground-scanner','vitals-monitor','drug-lab','hydroponics-basin','tube-television','flatscreen-television','art-bench','machining-table','hi-tech-research-bench','fabrication-bench','grave','wind-turbine','battery','fueled-stove','electric-stove','butcher-table','install','bedroll','bed','double-bed','royal-bed','hospital-bed','table','table-long','dining-chair','armchair','couch','end-table','dresser','campfire','stonecutter','butcher-spot','crafting-spot','research-bench','tailor-bench','electric-tailor-bench','cooler','stool','bookcase','small-bookcase','game-of-ur-board','billiards-table','pod-launcher','caravan-packing-spot']);
