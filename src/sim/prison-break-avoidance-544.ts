import {factionsHostile,playerCombatFaction} from './affiliation.ts';
import {prisonBreakLordFor538} from './prison-break-lord-538.ts';
import type {Pawn,World} from './types.ts';

export const PRISON_BREAK_AVOIDANCE_SCHEMA_544=544;

/** Travel, PrisonerEscape and ordinary ExitMap all ask for the map's
 * avoidance grid. A captive's temporary personal hostility is independent
 * from the faction's permission to read that grid. */
export function prisonBreakAvoidsTurrets544(world:World,pawn:Pawn):boolean {
 if(world.schemaVersion<PRISON_BREAK_AVOIDANCE_SCHEMA_544||!pawn.prisoner?.breakout?.active?.lordId538||pawn.worldAffiliation259?.factionId===null)return false;
 const lord=prisonBreakLordFor538(world,pawn);
 return !!lord&&lord.memberIds.includes(pawn.id)&&factionsHostile(pawn,playerCombatFaction,world);
}
