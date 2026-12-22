import type {ArchitectCategory,Tool} from './layout';
/** The build categories of the Architect, in Core's order
 * (DesignationCategories.xml, `order` descending), with their Core label. */
export type BuildCategory=Exclude<ArchitectCategory,'orders'|'zones'>;
export const BUILD_CATEGORIES:readonly (readonly [BuildCategory,string])[]=[['structure','Structure'],['production','Production'],['furniture','Mobilier'],['power','Énergie'],
  ['security','Sécurité'],['misc','Divers'],['floors','Sols'],['recreation','Loisirs'],['ship','Vaisseau'],['temperature','Température']];
/** Core shows these orders first in each category (`specialDesignatorClasses`). */
export const CATEGORY_ORDERS:Readonly<Record<BuildCategory,readonly Tool[]>>=(()=>{
  const usual:readonly Tool[]=['cancel','deconstruct'];
  return {structure:['cancel','deconstruct','smooth-wall','remove-bridge'],floors:['cancel','remove-floor','remove-bridge','smooth-floor','paint-floor','remove-floor-paint'],
    production:usual,furniture:usual,power:usual,security:usual,misc:usual,recreation:usual,ship:usual,temperature:usual};
})();
/** Buildings by `designationCategory`, sorted by `uiOrder`; equal orders keep
 * the order of the Defs. Floors keep the catalogue order. */
const BUILDINGS:Readonly<Record<Exclude<BuildCategory,'floors'>,readonly Tool[]>>={
  structure:['wall','door','autodoor','ornate-door','fence','fence-gate','column','animal-flap','build-bridge'],
  production:['crafting-spot','butcher-spot','butcher-table','fueled-stove','electric-stove','nutrient-paste-dispenser','hopper','stonecutter','brewery','electric-smelter',
    'tailor-bench','electric-tailor-bench','fueled-smithy','electric-smithy','machining-table','fabrication-bench','research-bench','hi-tech-research-bench','fermenting-barrel',
    'art-bench','drug-lab','biofuel-refinery','electric-crematorium','hydroponics-basin','deep-drill'],
  furniture:['sleeping-spot','double-sleeping-spot','bed','double-bed','royal-bed','hospital-bed','bedroll','double-bedroll','animal-sleeping-spot','animal-sleeping-box',
    'animal-bed','shelf','small-shelf','bookcase','small-bookcase','end-table','dresser','table','table-square','table-long','table-large','stool','dining-chair','armchair','couch',
    'flower-pot','torch-lamp','wall-torch','standing-lamp','wall-lamp','flood-light','sun-lamp'],
  power:['power-conduit','hidden-conduit','waterproof-conduit','power-switch','battery','wood-generator','chemfuel-generator','wind-turbine','solar-generator','watermill-generator','geothermal-generator'],
  security:['sandbags','barricade','spike-trap','ied-high-explosive','ied-incendiary','ied-emp','ied-smoke','ied-firefoam','ied-antigrain','mini-turret','autocannon-turret',
    'uranium-slug-turret','mortar','foam-turret','rocket-swarm-turret'],
  misc:['marriage-spot','party-spot','caravan-packing-spot','grave','sarcophagus','cryptosleep-casket','egg-box','pen-marker','firefoam-popper','orbital-beacon','comms-console','pod-launcher',
    'transport-pod','moisture-pump','ground-scanner','long-range-scanner','multi-analyzer','vitals-monitor','tool-cabinet','stele-large','stele-grand'],
  recreation:['horseshoes','hoopstone-ring','game-of-ur-board','chess-table','poker-table','billiards-table','tube-television','flatscreen-television'],
  ship:['ship-beam','ship-cryptosleep-casket','ship-computer','ship-reactor','ship-engine','ship-sensors'],
  temperature:['campfire','passive-cooler','heater','cooler','vent'],
};
export const CORE_BUILD_CATEGORY:ReadonlyMap<Tool,BuildCategory>=new Map([
  ...(Object.entries(BUILDINGS) as [BuildCategory,readonly Tool[]][]).flatMap(([category,tools])=>tools.map(tool=>[tool,category] as const)),
  ['smooth-wall','structure'] as const,['remove-bridge','structure'] as const]);
const RANK:ReadonlyMap<Tool,number>=new Map(BUILD_CATEGORIES.flatMap(([category])=>category==='floors'?[]:BUILDINGS[category]).map((tool,index)=>[tool,index]));
/** Stable comparison for the tools of the build categories; an unknown tool (a
 * floor) stays after the buildings, in the order of the catalogue. */
export const compareArchitectTools=(a:Tool,b:Tool):number=>(RANK.get(a)??RANK.size)-(RANK.get(b)??RANK.size);
