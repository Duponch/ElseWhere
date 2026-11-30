import type {WeaponQuality} from './equipment-rules.ts';

/** Core 1.6.4871, Apparel_Belts, Stats_Apparel and CompProperties_Shield. */
export const SHIELD_BELT_396 = {
  item:'shield-belt',recipe:'make-shield-belt',workpiece:'unfinished-shield-belt',
  project:'shield-belts',researchPoints:1000,grams:3000,
  requirements:{steel:50,plasteel:20,component:2,skill:6},
  workTicks:1400,maxEnergy:1.1,rechargePerSecond:.13,lossPerDamage:.033,
  resetTicks:3200,energyOnReset:.2,displayTicks:1000,
} as const;

const qualityEnergy={awful:.6,poor:.8,normal:1,good:1.2,excellent:1.4,masterwork:1.7,legendary:2.1} satisfies Record<WeaponQuality,number>;
const qualityRecharge={awful:.9,poor:.95,normal:1,good:1.05,excellent:1.1,masterwork:1.2,legendary:1.3} satisfies Record<WeaponQuality,number>;
const f=Math.fround;
export const maxShieldEnergy396=(quality:WeaponQuality):number=>f(f(SHIELD_BELT_396.maxEnergy)*f(qualityEnergy[quality]));
export const shieldRechargePerTick396=(quality:WeaponQuality):number=>f(f(f(SHIELD_BELT_396.rechargePerSecond)*f(qualityRecharge[quality]))/60);

export interface ShieldBeltState396 {
  energy:number;
  resetTicks:number;
  /** Anchor on the actual map clock while worn. Resets suspend off the body. */
  atCore?:number;
  displayUntilCore?:number;
}

export function projectedShield396(state:ShieldBeltState396,quality:WeaponQuality,atCore:number):{energy:number;resetTicks:number} {
  let elapsed=state.atCore===undefined?0:Math.max(0,atCore-state.atCore),energy=state.energy;
  if(state.resetTicks){
    if(elapsed<state.resetTicks)return {energy:0,resetTicks:state.resetTicks-elapsed};
    elapsed-=state.resetTicks;
    energy=f(SHIELD_BELT_396.energyOnReset);
  }
  const max=maxShieldEnergy396(quality);
  if(energy>=max)return {energy:max,resetTicks:0};
  const gain=shieldRechargePerTick396(quality);
  // Bound the exact float32 loop even after a long absence. At these
  // magnitudes the rounding of one addition is less than 1% of one gain.
  if(elapsed*gain*.99>=max-energy)return {energy:max,resetTicks:0};
  while(elapsed-->0&&energy<max)energy=f(energy+gain);
  return {energy:Math.min(energy,max),resetTicks:0};
}

export function validShieldState396(value:unknown,quality:WeaponQuality):value is ShieldBeltState396 {
  if(!value||typeof value!=='object'||Object.getPrototypeOf(value)!==Object.prototype)return false;
  const s=value as ShieldBeltState396;
  const tick=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0;
  return Object.keys(s).every(k=>['energy','resetTicks','atCore','displayUntilCore'].includes(k))
    &&Number.isFinite(s.energy)&&s.energy>=0&&s.energy<=maxShieldEnergy396(quality)
    &&tick(s.resetTicks)&&s.resetTicks<=SHIELD_BELT_396.resetTicks&&(!s.resetTicks||s.energy===0)
    &&(!Object.hasOwn(s,'atCore')||tick(s.atCore))
    &&(!Object.hasOwn(s,'displayUntilCore')||tick(s.displayUntilCore));
}
