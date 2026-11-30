import type {RevolverProfile} from './ranged-statistics.ts';

export const isGunTurret406=(kind:unknown):kind is 'mini-turret'|'autocannon-turret'|'uranium-slug-turret'=>kind==='mini-turret'||kind==='autocannon-turret'||kind==='uranium-slug-turret';
export const turretReserveQ406=(kind:unknown):number=>kind==='autocannon-turret'?360:kind==='uranium-slug-turret'?120:240;
export const turretRefillQ406=(kind:unknown):number=>kind==='mini-turret'?3:2;
export const turretAmmoItem410=(kind:unknown):'steel'|'uranium'=>kind==='uranium-slug-turret'?'uranium':'steel';
export const AUTOCANNON_PROFILE_406:RevolverProfile=Object.freeze({
  quality:'normal',damage:27,armorPenetration:.405,accuracy:[.28,.72,.66,.50] as const,
  range:32.9,warmupCoreTicks:1,cooldownCoreTicks:210,projectileTilesPerCoreTick:.88,stoppingPower:.5,
});
export const URANIUM_TURRET_PROFILE_410:RevolverProfile=Object.freeze({
  quality:'normal',damage:55,armorPenetration:.825,accuracy:[.22,.33,.44,.95] as const,
  range:45.9,warmupCoreTicks:1,cooldownCoreTicks:192,projectileTilesPerCoreTick:2,stoppingPower:.5,
});
export const URANIUM_TURRET_MIN_RANGE_410=11.9;
export const AUTOCANNON_MIN_RANGE_406=8.9;
export const AUTOCANNON_BURST_INTERVAL_406=17;
