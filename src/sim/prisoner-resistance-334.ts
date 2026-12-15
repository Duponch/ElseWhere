import type {RaidRole} from './raid-state.ts';

/** Schema 334: Core `initialResistanceRange` of every raid pawn kind Elsewhere
 * generates (PawnKindDefs_Humanlikes, inherited values resolved). The
 * resistance of a captured raider is drawn in its kind's range, then rounded
 * at random (Pawn_GuestTracker.SetGuestStatus, GenMath.RoundRandom). */
export const RAID_KIND_RESISTANCE_334:Readonly<Record<RaidRole,readonly [number,number]>>=Object.freeze({
  drifter:[7,12],thrasher:[14,23],scavenger:[17,26],pirate:[7,12],
  'tribal-breacher':[12,19],'tribal-penitent':[10,17],'tribal-warrior':[5,9],'tribal-archer':[17,27],'tribal-hunter':[10,16],'tribal-heavy-archer':[14,22],
  'tribal-berserker':[13,20],'tribal-chief-ranged':[16,26],'tribal-chief-melee':[38,58],
  villager:[10,17],'town-guard':[15,24],'mercenary-gunner':[6,10],'town-councilman':[7,11],
  'grenadier-destructive':[10,16],'grenadier-emp':[15,24],'grenadier-smoke':[18,28],'mercenary-heavy':[14,23],
  'mercenary-slasher':[10,16],'mercenary-sniper':[13,20],'mercenary-elite':[15,23],'pirate-boss':[17,27],
});
export const isResistanceKind334=(value:unknown):value is RaidRole=>typeof value==='string'&&Object.hasOwn(RAID_KIND_RESISTANCE_334,value);
const PIRATE_KINDS_571=new Set(['grenadier-destructive','grenadier-emp','grenadier-smoke','mercenary-heavy','mercenary-slasher','mercenary-sniper','mercenary-elite','pirate-boss']);
/** The Core pirate mercenary kinds exist from schema 571 (pirate-raids-571.ts). */
export const isResistanceKindAt334=(value:unknown,version:number):value is RaidRole=>isResistanceKind334(value)&&(version>=571||!PIRATE_KINDS_571.has(value))&&(version>=622||value!=='tribal-breacher');
/** Without a recorded kind, the historical Drifter range. */
export const DEFAULT_RESISTANCE_334:readonly [number,number]=Object.freeze([7,12] as const);
/** The integer bounds of a drawn initial resistance. */
export const resistanceBounds334=(kind:unknown):readonly [number,number]=>isResistanceKind334(kind)?RAID_KIND_RESISTANCE_334[kind]:DEFAULT_RESISTANCE_334;
