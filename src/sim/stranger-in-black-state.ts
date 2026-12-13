/** Schema 598: Core's StorytellerComp_Triggered for StrangerInBlackJoin
 * (Cassandra, Phoebe and Randy). Kept import-free for the validators. */
export const STRANGER_IN_BLACK_SCHEMA=598;
export const isStrangerInBlackSchema=(version:unknown):boolean=>typeof version==='number'&&Number.isSafeInteger(version)&&version>=STRANGER_IN_BLACK_SCHEMA;
/** StorytellerCompProperties_Triggered.delayTicks 180, in Elsewhere ticks. */
export const STRANGER_DELAY_TICKS=18;
/** IncidentDef.minRefireDays 60, in Elsewhere ticks. */
export const STRANGER_REFIRE_TICKS=60*6000;
/** IncidentDef.minGreatestPopulation. */
export const STRANGER_MIN_GREATEST_POPULATION=3;
/** Adaptation: a bound for strict validation (StatsRecord has none). */
export const STRANGER_POPULATION_LIMIT=100000;

export interface StrangerInBlackState {
  revision:1;
  /** The component's private stream (Core draws from its global Rand). */
  rng:number;
  /** StatsRecord.greatestPopulation. */
  greatestPopulation:number;
  /** Someone of the player stood at the end of the last step. */
  standing:boolean;
  /** StoryState.lastFireTicks[StrangerInBlackJoin], in Elsewhere ticks. */
  lastFiredTick?:number;
  /** The queued incident (IncidentQueue, RetryDurationTicks 0): one try. */
  queuedFireTick?:number;
}
