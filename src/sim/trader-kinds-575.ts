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
/** Schema 576: the people who join alone are born with the Core gear of
 * their PawnKind: the wanderer (Villager) and the space refugees of the
 * refugee pod, the pursued joiner and the downed refugee Site
 * (SpaceRefugee, PawnKinds_Spacer.xml). */
export const SOLO_BIRTH_GEAR_SCHEMA_576=576;
export type RefugeeKind576='space-refugee';
export const isRefugeeKind576=(v:unknown):v is RefugeeKind576=>v==='space-refugee';
/** Schema 580: the captive who wants to join (PrisonerWillingToJoin,
 * PawnKinds_Special.xml Slave) is born with its Core gear, and the wild man
 * (WildMan) with its Core implant. */
export const BIRTH_GEAR_SCHEMA_580=580;
export type SlaveKind580='slave';
export const isSlaveKind580=(v:unknown):v is SlaveKind580=>v==='slave';
/** Every kind whose gear GenerateGearFor draws as Core does. */
export type GearKind575=CombatKind571|TraderKind575|RefugeeKind576|SlaveKind580;
