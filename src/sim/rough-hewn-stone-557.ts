import {isStoneKind,type StoneKind} from './geology.ts';
import type {NaturalTerrainDefinition256} from './local-terrain-definitions-256.ts';

/** Schema 557: Core `<Stone>_RoughHewn` (TerrainDefGenerator_Stone). It is the
 * `leaveTerrain` of a natural stone rock removed while playing (Building.DeSpawn:
 * mined, or crushed by a collapsing roof). Resource rocks (ores) have none and
 * keep their substrate; generation-time Vanish (ProgramState not Playing)
 * leaves the substrate too. Smoothable into `<Stone>_Smooth`. */
export const ROUGH_HEWN_SCHEMA_557=557;
export const ROUGH_HEWN_STONE_557='rough-hewn-stone' as const;
export const ROUGH_HEWN_STONE_FACTS_557=Object.freeze({
  fertility:0,pathCostCore:1,perceivedCivilCore:0,perceivedDraftedCore:0,
  affordances:Object.freeze(['Walkable','Light','Medium','Heavy','SmoothableStone'] as const),
  water:false,river:false,ice:false,extinguishesFire:false,holdsSnow:true,
  // filthAcceptanceMask Any, unlike the Terrain|Unnatural rough stone.
  acceptsUnnaturalFilth:true,extraDeterioration:0,stone:true,supportsRock:true,
  beauty:-1,
}) satisfies NaturalTerrainDefinition256;
export const isRoughHewnStone557=(terrain:unknown):terrain is typeof ROUGH_HEWN_STONE_557=>terrain===ROUGH_HEWN_STONE_557;
const labels:Readonly<Record<StoneKind,string>>=Object.freeze({granite:'Granite dégrossi',limestone:'Calcaire dégrossi',marble:'Marbre dégrossi',sandstone:'Grès dégrossi',slate:'Ardoise dégrossie'});
export const roughHewnStoneLabel557=(stone:unknown):string=>isStoneKind(stone)?labels[stone]:'Sol rocheux dégrossi';
/** Mining a natural stone rock in play. A tile without a known stone keeps
 * the historical rough stone: no rock identity is invented. A smoothed wall
 * (SmoothedGranite..., isNaturalRock false) gets no leaveTerrain from the
 * generator: its rough substrate stays, as under an ore. */
export const leavesRoughHewn557=(version:number,tile:{readonly ore?:unknown;readonly stone?:unknown;readonly mineable?:{readonly def:string};readonly smoothedWall367?:unknown}):boolean=>
  version>=ROUGH_HEWN_SCHEMA_557&&tile.ore===undefined&&tile.smoothedWall367===undefined&&isStoneKind(tile.stone)&&(!tile.mineable||!tile.mineable.def.startsWith('Mineable'));
