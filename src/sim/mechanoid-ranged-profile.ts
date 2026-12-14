import type { RevolverProfile } from './ranged-statistics.ts';
import type { MechanoidKind } from './mechanoid-definition.ts';

export type IntrinsicMechGunId='lancer-gun'|'pikeman-gun'|'inferno-gun'|'heavy-charge-blaster'|'mech-minigun'|'thump-cannon';
export const LANCER_GUN_PROFILE:Readonly<RevolverProfile>=Object.freeze({quality:'normal',damage:30,armorPenetration:.45,
  accuracy:Object.freeze([.65,.85,.85,.75] as const),range:32.9,warmupCoreTicks:102,cooldownCoreTicks:162,
  projectileTilesPerCoreTick:1.2,stoppingPower:1.5});
export const PIKEMAN_GUN_PROFILE:Readonly<RevolverProfile>=Object.freeze({quality:'normal',damage:15,armorPenetration:.35,
  accuracy:Object.freeze([.60,.80,.90,.85] as const),range:44.9,warmupCoreTicks:150,cooldownCoreTicks:126,
  projectileTilesPerCoreTick:.9,stoppingPower:1.5});
export const INFERNO_GUN_PROFILE_428:Readonly<RevolverProfile>=Object.freeze({quality:'normal',damage:10,armorPenetration:0,accuracy:Object.freeze([1,1,1,1] as const),range:26.9,warmupCoreTicks:75,cooldownCoreTicks:504,projectileTilesPerCoreTick:.75,stoppingPower:0});
/** Schema 612, Core Gun_ChargeBlasterHeavy: Bullet_ChargeBlasterHeavy (Bullet
 * 15, default penetration 15 × 0.015, speed 90, stopping power 0.5), warmup
 * 1.25 s, cooldown 7.4 s, range 26.9, 24 shots 5 ticks apart. */
export const HEAVY_CHARGE_BLASTER_PROFILE_612:Readonly<RevolverProfile>=Object.freeze({quality:'normal',damage:15,armorPenetration:.225,
  accuracy:Object.freeze([.18,.26,.26,.18] as const),range:26.9,warmupCoreTicks:75,cooldownCoreTicks:444,projectileTilesPerCoreTick:.9,stoppingPower:.5,
  burst:Object.freeze({shots:24,ticksBetween:5})});
/** Schema 612, Core Gun_Minigun of the centipede gunner (normal quality):
 * Bullet_Minigun (Bullet 10, penetration 0.15, speed 70), warmup 2.5 s,
 * cooldown 1.5 s, range 30.9, 25 shots 5 ticks apart. */
export const MECH_MINIGUN_PROFILE_612:Readonly<RevolverProfile>=Object.freeze({quality:'normal',damage:10,armorPenetration:.15,
  accuracy:Object.freeze([.2,.25,.25,.18] as const),range:30.9,warmupCoreTicks:150,cooldownCoreTicks:90,projectileTilesPerCoreTick:.7,stoppingPower:.5,
  burst:Object.freeze({shots:25,ticksBetween:5})});
/** Schema 612, Core Gun_ThumpCannon: Bullet_ThumpCannon (Projectile_Explosive,
 * Thump 9 over radius 1.9, Thump default penetration 0, stopping power 3,
 * speed 50), warmup 1 s, cooldown 4 s, range 24.9, forced miss radius 1.9. */
export const THUMP_CANNON_PROFILE_612:Readonly<RevolverProfile>=Object.freeze({quality:'normal',damage:9,armorPenetration:0,
  accuracy:Object.freeze([.8,.87,.77,.64] as const),range:24.9,warmupCoreTicks:60,cooldownCoreTicks:240,projectileTilesPerCoreTick:.5,stoppingPower:3});
export const THUMP_EXPLOSION_612=Object.freeze({radius:1.9,damage:9,forcedMissRadius:1.9,buildingImpassable:15,buildingPassable:7.5,plant:4});
const GUNS:Readonly<Record<IntrinsicMechGunId,{kind:MechanoidKind;profile:Readonly<RevolverProfile>;schema:number}>>=Object.freeze({
  'lancer-gun':{kind:'lancer',profile:LANCER_GUN_PROFILE,schema:197},'pikeman-gun':{kind:'pikeman',profile:PIKEMAN_GUN_PROFILE,schema:197},
  'inferno-gun':{kind:'centipede-burner',profile:INFERNO_GUN_PROFILE_428,schema:428},
  'heavy-charge-blaster':{kind:'centipede-blaster',profile:HEAVY_CHARGE_BLASTER_PROFILE_612,schema:612},
  'mech-minigun':{kind:'centipede-gunner',profile:MECH_MINIGUN_PROFILE_612,schema:612},
  'thump-cannon':{kind:'termite',profile:THUMP_CANNON_PROFILE_612,schema:612},
});
export const isIntrinsicMechGun=(item:unknown):item is IntrinsicMechGunId=>typeof item==='string'&&Object.hasOwn(GUNS,item);
/** The only mechanical race carrying this intrinsic gun. */
export const intrinsicMechGunKind=(item:IntrinsicMechGunId):MechanoidKind=>GUNS[item].kind;
export const intrinsicMechGunSchema=(item:IntrinsicMechGunId):number=>GUNS[item].schema;
export const intrinsicMechGunProfile=(item:IntrinsicMechGunId):Readonly<RevolverProfile>=>GUNS[item].profile;
export const mechanoidGunId=(kind:MechanoidKind):IntrinsicMechGunId|undefined=>(Object.keys(GUNS) as IntrinsicMechGunId[]).find(item=>GUNS[item].kind===kind);
export const mechanoidRangedProfile=(kind:MechanoidKind):Readonly<RevolverProfile>|undefined=>{const id=mechanoidGunId(kind);return id?GUNS[id].profile:undefined;};
