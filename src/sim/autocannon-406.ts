import type {RevolverProfile} from './ranged-statistics.ts';

export const isGunTurret406=(kind:unknown):kind is 'mini-turret'|'autocannon-turret'=>kind==='mini-turret'||kind==='autocannon-turret';
export const turretReserveQ406=(kind:unknown):number=>kind==='autocannon-turret'?360:240;
export const turretSteelRefillQ406=(kind:unknown):number=>kind==='autocannon-turret'?2:3;
export const AUTOCANNON_PROFILE_406:RevolverProfile=Object.freeze({
  quality:'normal',damage:27,armorPenetration:.405,accuracy:[.28,.72,.66,.50] as const,
  range:32.9,warmupCoreTicks:1,cooldownCoreTicks:210,projectileTilesPerCoreTick:.88,stoppingPower:.5,
});
export const AUTOCANNON_MIN_RANGE_406=8.9;
export const AUTOCANNON_BURST_INTERVAL_406=17;
