/* Schema 638: the arrival of raids and the access to the colony as in Core
 * 1.6 (raid-colony-reach-638.ts), and a machine's ordinary gun fired at the
 * breach target (raid-breach-behavior-614.ts). The only new save shape is
 * the burst a breaching machine is firing: BreachDuty614.shot.shots. */
export const RAID_ARRIVAL_SCHEMA_638=638;
/** A breach raid's machines without a destroyer verb fire their guns at the
 * wall (LordToil_AssaultColonyBreaching's pawnsRangedGeneral), in bursts, with
 * preventFriendlyFire. */
export const mechGunBreach638=(version:unknown):boolean=>Number(version)>=RAID_ARRIVAL_SCHEMA_638;
