import {WORLD_FACTION_TECH_LEVEL_259} from './world-faction-catalog.ts';
import type {ResearchProject} from './research.ts';
import type {World} from './types.ts';

/** Core TechLevel: Neolithic 2, Medieval 3, Industrial 4, Spacer 5. */
export type TechLevel656=2|3|4|5;
export const TECH_LEVEL_LABELS_656:Readonly<Record<TechLevel656,string>>=Object.freeze({2:'néolithique',3:'médiéval',4:'industriel',5:'spatial'});
const LEVELS:Readonly<Partial<Record<ResearchProject,TechLevel656>>>=Object.freeze({
 'psychoid-brewing':2,'tree-sowing':2,brewing:2,'passive-cooler':2,cocoa:2,devilstrand:2,pemmican:2,'recurve-bow':2,
 'complex-furniture':3,stonecutting:3,'complex-clothing':3,'carpet-making':3,smithing:3,'long-blades':3,'plate-armor':3,greatbow:3,
 'shield-belts':5,cryptosleep:5,'recon-armor':5,'marine-armor':5,'charged-shot':5,bionics:5,'ship-basics':5,'ship-cryptosleep':5,
 'ship-reactor':5,'ship-engine':5,'ship-computer':5,'ship-sensors':5,
});
/** ResearchProjectDef.techLevel: everything outside the table is industrial. */
export const researchTechLevel656=(project:ResearchProject):TechLevel656=>LEVELS[project]??4;

/** Faction.OfPlayer.def.techLevel: a tribe is neolithic, any other colony industrial. */
export function playerTechLevel656(world:Pick<World,'worldFactions'>):TechLevel656 {
 const registry=world.worldFactions,player=registry?.factions.find(f=>f.id===registry.playerFactionId);
 return player?.def==='PlayerTribe'?WORLD_FACTION_TECH_LEVEL_259.PlayerTribe as TechLevel656:4;
}
/** ResearchProjectDef.CostFactor: half more for each level of delay, a spacer
 * project counting as an industrial one (MaxEffectiveTechLevel). */
export function researchCostFactor656(world:Pick<World,'worldFactions'>,project:ResearchProject):number {
 return 1+Math.max(0,Math.min(researchTechLevel656(project),4)-playerTechLevel656(world))*.5;
}
