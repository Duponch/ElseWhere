/** Schema 604: the constants and saved shape of Core's ransom demand
 * (ransom-demand-604.ts), kept apart so the rules page reads them alone. */
export const RANSOM_SCHEMA_604=604;
/** ChoiceLetter_RansomDemand.StartTimeout(60000), in Elsewhere ticks. */
export const RANSOM_TIMEOUT_604=60000/10;
/** DiplomacyTuning.RansomFeeMarketValueFactorRange. */
export const RANSOM_FEE_FACTOR_604=Object.freeze([1.2,2.2] as const);
/** Core TechLevel.Industrial: below it the colonist walks in. */
export const RANSOM_WALK_IN_BELOW_TECH_604=4;
/** Bound for strict save validation (Core keeps no limit). */
export const RANSOM_PENDING_MAX_604=64;
export interface RansomDemand604 {id:number;pawnId:number;factionId:number;fee:number;openedAt:number;expiresAt:number}
export interface RansomDemands604 {serial:number;pending:RansomDemand604[]}
