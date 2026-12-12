import {factionsHostile,playerCombatFaction} from './affiliation.ts';
import type {Pawn,World} from './types.ts';

/** Schema 586: the turret avoid grid (raid-avoidance-477.ts) weighs the
 * firing position of every hostile human, and the exit route of an ordinary
 * raid, as in Core. Before 586 only Smart raids and prison breaks read it. */
export const TURRET_AVOIDANCE_SCHEMA_586=586;
export const turretAvoidance586=(version:unknown):boolean=>Number(version)>=TURRET_AVOIDANCE_SCHEMA_586;

/** PawnUtility.TryGetAvoidGrid with onlyIfLordAllows false, the way
 * CastPositionFinder asks it for any caster: a spawned pawn with a faction
 * that is not the player's, hostile to the player, whose FactionDef has
 * canUseAvoidGrid (false only for Mechanoid and Insect, never a human here).
 * The faction relation, not a captive's personal hostility, decides; a
 * factionless pawn (wild man, no world faction) never reads it. */
export function readsTurretAvoidance586(world:World,pawn:Pawn):boolean {
 if(!turretAvoidance586(world.schemaVersion)||pawn.state==='dead')return false;
 const id=pawn.worldAffiliation259?.factionId;
 if(id===null)return false;
 if(id!==undefined){
  const def=world.worldFactions?.factions.find(f=>f.id===id)?.def;
  if(def==='Mechanoid'||def==='Insect')return false;
 }
 return factionsHostile(pawn,playerCombatFaction,world);
}

/** The Lord toils of an ordinary raid that set useAvoidGrid: LordToil_ExitMap
 * (timeout, colony damage), the Lord's LordToil_PanicFlee (losses) and the
 * LordJob_Kidnap toils all do, so a withdrawing or kidnapping raider of a
 * hostile faction routes around the turrets (PathFinder, TryGetAvoidGrid with
 * onlyIfLordAllows true). The assault and staging toils do not. A defended
 * trader caravan's LordJob_DefendAttackedTraderCaravan exits without it. */
export function raidExitAvoidsTurrets586(world:World,pawn:Pawn):boolean {
 if(!pawn.raid?.exiting||pawn.prisoner||!readsTurretAvoidance586(world,pawn))return false;
 // raidGroup261, inline: this module stays a leaf of the navigation layer.
 const calendar=world.raids,id=pawn.raid.group;
 const group=calendar?.active?.id===id?calendar.active:calendar?.extraActive261?.find(row=>row.id===id);
 return group?.caravan261?.kind!=='defend-caravan';
}
