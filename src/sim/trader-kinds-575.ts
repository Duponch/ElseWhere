import type {CombatKind571} from './raid-factions-331.ts';

/** Schema 575: people born outside a combat group (home visitors and
 * travelers, temporary map travelers, home and met trader caravans) get
 * the Core gear of their PawnKind, as allies and raiders already do. */
export const CIVILIAN_GEAR_SCHEMA_575=575;
/** The two Core trader PawnKinds (PawnKinds_Outlander/_Tribal.xml):
 * Town_Trader and Tribal_Trader, the latter a child of Tribal_Hunter. */
export type TraderKind575='town-trader'|'tribal-trader';
export const isTraderKind575=(v:unknown):v is TraderKind575=>v==='town-trader'||v==='tribal-trader';
export const TRADER_CORE_575:Readonly<Record<TraderKind575,string>>=Object.freeze({'town-trader':'Town_Trader','tribal-trader':'Tribal_Trader'});
/** Every kind whose gear GenerateGearFor draws as Core does. */
export type GearKind575=CombatKind571|TraderKind575;
