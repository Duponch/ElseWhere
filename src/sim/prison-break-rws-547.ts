export const PRISON_BREAK_RWS_SCHEMA_547=547;

/** Core saved the Lord and its phase, not the capture date or first roll of
 * resistance. A source receipt keeps these facts distinct from native birth. */
export interface PrisonBreakSource547 {
 readonly lordId:number;
 readonly startedAtCore:number;
 readonly phaseAtCore:number;
}
